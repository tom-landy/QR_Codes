const STORAGE_KEY = "qr-workshop-recents-v1";

const state = {
  mode: "url",
  style: "classic",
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
const styleSwitch = document.querySelector("#style-switch");
const heroSummary = document.querySelector("#hero-summary");
const previewCanvas = document.querySelector("#qr-preview");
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
  styleSwitch.addEventListener("click", handleStyleChange);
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

function handleStyleChange(event) {
  const chip = event.target.closest("[data-style]");

  if (!chip) {
    return;
  }

  applyStyle(chip.dataset.style);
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

function applyStyle(style) {
  state.style = style;

  document.querySelectorAll(".style-chip").forEach((button) => {
    const isActive = button.dataset.style === style;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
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
  const qr = qrcode(0, "H");
  const size = Number(sizeInput.value);
  const margin = Number(document.querySelector("#margin-input").value) * 8;
  const dark = document.querySelector("#dark-input").value;
  const light = document.querySelector("#light-input").value;

  qr.addData(payload);
  qr.make();

  drawQrToCanvas({
    qr,
    canvas: previewCanvas,
    size,
    margin,
    dark,
    light,
    style: state.style,
  });

  payloadLabel.textContent = payload;
  downloadLink.href = previewCanvas.toDataURL("image/png");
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

function saveCurrentPayload() {
  const payload = buildPayload();
  const entry = {
    id: crypto.randomUUID(),
    mode: state.mode,
    style: state.style,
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
  applyStyle(entry.style || "classic");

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

function drawQrToCanvas({ qr, canvas, size, margin, dark, light, style }) {
  const count = qr.getModuleCount();
  const totalSize = size;
  const context = canvas.getContext("2d");
  const drawableSize = totalSize - margin * 2;
  const cellSize = drawableSize / count;

  canvas.width = totalSize;
  canvas.height = totalSize;

  context.clearRect(0, 0, totalSize, totalSize);
  context.fillStyle = light;
  context.fillRect(0, 0, totalSize, totalSize);

  if (style === "ticket") {
    drawTicketBackground(context, totalSize, light, dark);
  }

  context.fillStyle = dark;

  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (!qr.isDark(row, column)) {
        continue;
      }

      const x = margin + column * cellSize;
      const y = margin + row * cellSize;
      const finder = getFinderType(row, column, count);

      if (finder) {
        drawFinder(context, x, y, cellSize, finder, dark, light, style);
        continue;
      }

      drawModule(context, x, y, cellSize, style);
    }
  }
}

function drawModule(context, x, y, cellSize, style) {
  const inset = cellSize * 0.12;
  const size = cellSize - inset * 2;

  if (style === "dots") {
    context.beginPath();
    context.arc(x + cellSize / 2, y + cellSize / 2, cellSize * 0.28, 0, Math.PI * 2);
    context.fill();
    return;
  }

  if (style === "rounded") {
    drawRoundedRect(context, x + inset, y + inset, size, size, cellSize * 0.22);
    return;
  }

  if (style === "ticket") {
    drawRoundedRect(context, x + inset, y + inset, size, size, cellSize * 0.08);
    return;
  }

  context.fillRect(x, y, cellSize, cellSize);
}

function drawFinder(context, x, y, cellSize, finder, dark, light, style) {
  if (finder !== "outer") {
    return;
  }

  const outerSize = cellSize * 7;
  const middleSize = cellSize * 5;
  const innerSize = cellSize * 3;
  const middleOffset = cellSize;
  const innerOffset = cellSize * 2;
  const radius = style === "classic" ? 0 : cellSize * (style === "rounded" ? 1.6 : 1.2);

  context.fillStyle = dark;
  if (radius > 0) {
    drawRoundedRect(context, x, y, outerSize, outerSize, radius);
  } else {
    context.fillRect(x, y, outerSize, outerSize);
  }

  context.fillStyle = light;
  if (radius > 0) {
    drawRoundedRect(context, x + middleOffset, y + middleOffset, middleSize, middleSize, radius * 0.8);
  } else {
    context.fillRect(x + middleOffset, y + middleOffset, middleSize, middleSize);
  }

  context.fillStyle = dark;
  if (style === "dots") {
    context.beginPath();
    context.arc(x + outerSize / 2, y + outerSize / 2, innerSize / 2, 0, Math.PI * 2);
    context.fill();
    return;
  }

  if (radius > 0) {
    drawRoundedRect(context, x + innerOffset, y + innerOffset, innerSize, innerSize, radius * 0.6);
  } else {
    context.fillRect(x + innerOffset, y + innerOffset, innerSize, innerSize);
  }
}

function getFinderType(row, column, count) {
  const topLeft = normalizeFinderCoordinates(row, column, 0, 0);
  const topRight = normalizeFinderCoordinates(row, column, 0, count - 7);
  const bottomLeft = normalizeFinderCoordinates(row, column, count - 7, 0);
  const local = topLeft || topRight || bottomLeft;

  if (!local) {
    return null;
  }

  if (
    local.row === 0 ||
    local.row === 6 ||
    local.column === 0 ||
    local.column === 6 ||
    (local.row >= 2 &&
      local.row <= 4 &&
      local.column >= 2 &&
      local.column <= 4)
  ) {
    return "outer";
  }

  return "inner";
}

function normalizeFinderCoordinates(row, column, startRow, startColumn) {
  const localRow = row - startRow;
  const localColumn = column - startColumn;

  if (localRow < 0 || localRow > 6 || localColumn < 0 || localColumn > 6) {
    return null;
  }

  return {
    row: localRow,
    column: localColumn,
  };
}

function drawRoundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fill();
}

function drawTicketBackground(context, size, light, dark) {
  context.fillStyle = light;
  context.fillRect(0, 0, size, size);

  context.save();
  context.strokeStyle = `${dark}20`;
  context.lineWidth = 2;
  context.setLineDash([10, 10]);
  context.strokeRect(12, 12, size - 24, size - 24);
  context.restore();
}
