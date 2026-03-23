const STORAGE_KEY = "qr-workshop-recents-v1";
const API_BASE = "https://quickchart.io/qr";

const state = {
  mode: "url",
  recents: [],
};

const modeLabels = {
  url: "Website QR ready",
  text: "Text QR ready",
  email: "Email QR ready",
  wifi: "Wi-Fi QR ready",
};

const form = document.querySelector("#qr-form");
const modeSwitch = document.querySelector("#mode-switch");
const heroSummary = document.querySelector("#hero-summary");
const previewImage = document.querySelector("#qr-preview");
const payloadLabel = document.querySelector("#payload-label");
const downloadLink = document.querySelector("#download-link");
const historyList = document.querySelector("#history-list");
const saveButton = document.querySelector("#save-button");
const sizeInput = document.querySelector("#size-input");
const sizeValue = document.querySelector("#size-value");

initialize();

function initialize() {
  loadRecents();
  bindEvents();
  applyMode(state.mode);
  seedDefaults();
  generateQr();
  renderHistory();
}

function bindEvents() {
  modeSwitch.addEventListener("click", handleModeChange);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    generateQr();
  });

  form.addEventListener("input", () => {
    updateSizeLabel();
    generateQr();
  });

  saveButton.addEventListener("click", saveCurrentPayload);
}

function handleModeChange(event) {
  const chip = event.target.closest("[data-mode]");

  if (!chip) {
    return;
  }

  applyMode(chip.dataset.mode);
  generateQr();
}

function applyMode(mode) {
  state.mode = mode;
  heroSummary.textContent = modeLabels[mode];

  document.querySelectorAll(".mode-chip").forEach((button) => {
    const isActive = button.dataset.mode === mode;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  document.querySelectorAll(".mode-panel").forEach((panel) => {
    const isActive = panel.dataset.panel === mode;
    panel.classList.toggle("active", isActive);
    panel.hidden = !isActive;
  });
}

function seedDefaults() {
  document.querySelector("#url-input").value = "https://example.com";
  document.querySelector("#text-input").value = "Scan to read the welcome message.";
  document.querySelector("#email-address").value = "hello@example.com";
  document.querySelector("#email-subject").value = "Let us connect";
  document.querySelector("#email-body").value = "Hi there, I scanned your QR code.";
  document.querySelector("#wifi-ssid").value = "Studio Guest";
  document.querySelector("#wifi-password").value = "coffeeandideas";
  updateSizeLabel();
}

function generateQr() {
  const payload = buildPayload();
  const url = buildQrUrl(payload);

  previewImage.src = url;
  payloadLabel.textContent = payload;
  downloadLink.href = url;
  downloadLink.setAttribute("download", `${state.mode}-qr-code.png`);
}

function buildPayload() {
  switch (state.mode) {
    case "text":
      return readValue("#text-input", "Type the message you want encoded.");
    case "email":
      return buildEmailPayload();
    case "wifi":
      return buildWifiPayload();
    case "url":
    default:
      return normalizeUrl(readValue("#url-input", "https://example.com"));
  }
}

function buildEmailPayload() {
  const address = readValue("#email-address", "hello@example.com");
  const subject = document.querySelector("#email-subject").value.trim();
  const body = document.querySelector("#email-body").value.trim();
  const params = new URLSearchParams();

  if (subject) {
    params.set("subject", subject);
  }

  if (body) {
    params.set("body", body);
  }

  const suffix = params.toString() ? `?${params.toString()}` : "";
  return `mailto:${address}${suffix}`;
}

function buildWifiPayload() {
  const ssid = escapeWifiValue(readValue("#wifi-ssid", "Studio Guest"));
  const password = escapeWifiValue(document.querySelector("#wifi-password").value.trim());
  const security = document.querySelector("#wifi-security").value;
  const hidden = document.querySelector("#wifi-hidden").checked ? "true" : "false";
  const passwordSegment = security === "nopass" ? "" : `P:${password};`;

  return `WIFI:T:${security};S:${ssid};${passwordSegment}H:${hidden};;`;
}

function buildQrUrl(payload) {
  const size = Number(sizeInput.value);
  const margin = Number(document.querySelector("#margin-input").value);
  const dark = document.querySelector("#dark-input").value.replace("#", "");
  const light = document.querySelector("#light-input").value.replace("#", "");
  const params = new URLSearchParams({
    text: payload,
    size: String(size),
    margin: String(margin),
    dark,
    light,
    format: "png",
  });

  return `${API_BASE}?${params.toString()}`;
}

function saveCurrentPayload() {
  const payload = buildPayload();
  const entry = {
    id: crypto.randomUUID(),
    mode: state.mode,
    payload,
    createdAt: new Date().toISOString(),
  };

  state.recents = [entry, ...state.recents].slice(0, 6);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.recents));
  renderHistory();
}

function renderHistory() {
  if (!state.recents.length) {
    historyList.innerHTML = `
      <article class="history-card">
        <strong>No saved codes yet</strong>
        <p>Generate a QR code and use "Save to recent" to keep a quick shortlist here.</p>
      </article>
    `;
    return;
  }

  historyList.replaceChildren(
    ...state.recents.map((entry) => {
      const card = document.createElement("article");
      card.className = "history-card";

      const title = document.createElement("strong");
      title.textContent = formatMode(entry.mode);

      const payload = document.createElement("p");
      payload.textContent = entry.payload;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "secondary-button";
      button.textContent = "Load";
      button.addEventListener("click", () => loadEntry(entry));

      card.append(title, payload, button);
      return card;
    }),
  );
}

function loadEntry(entry) {
  applyMode(entry.mode);

  if (entry.mode === "url") {
    document.querySelector("#url-input").value = entry.payload;
  }

  if (entry.mode === "text") {
    document.querySelector("#text-input").value = entry.payload;
  }

  if (entry.mode === "email") {
    hydrateEmail(entry.payload);
  }

  if (entry.mode === "wifi") {
    hydrateWifi(entry.payload);
  }

  generateQr();
}

function hydrateEmail(payload) {
  const [addressPart, query = ""] = payload.replace("mailto:", "").split("?");
  const params = new URLSearchParams(query);

  document.querySelector("#email-address").value = addressPart || "";
  document.querySelector("#email-subject").value = params.get("subject") || "";
  document.querySelector("#email-body").value = params.get("body") || "";
}

function hydrateWifi(payload) {
  const segments = payload.replace(/^WIFI:/, "").split(";");
  const values = Object.fromEntries(
    segments
      .filter(Boolean)
      .map((segment) => {
        const [key, ...rest] = segment.split(":");
        return [key, rest.join(":")];
      }),
  );

  document.querySelector("#wifi-security").value = values.T || "WPA";
  document.querySelector("#wifi-ssid").value = unescapeWifiValue(values.S || "");
  document.querySelector("#wifi-password").value = unescapeWifiValue(values.P || "");
  document.querySelector("#wifi-hidden").checked = values.H === "true";
}

function loadRecents() {
  try {
    state.recents = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    state.recents = [];
  }
}

function updateSizeLabel() {
  sizeValue.textContent = `${sizeInput.value} px`;
}

function normalizeUrl(value) {
  if (!value) {
    return "https://example.com";
  }

  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function readValue(selector, fallback) {
  const value = document.querySelector(selector).value.trim();
  return value || fallback;
}

function escapeWifiValue(value) {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

function unescapeWifiValue(value) {
  return value.replace(/\\([\\;,:"])/g, "$1");
}

function formatMode(mode) {
  return mode.charAt(0).toUpperCase() + mode.slice(1);
}
