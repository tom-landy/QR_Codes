# QR Code Workshop

A standalone QR code generator app for websites, plain text, email actions, and Wi-Fi credentials.

## Run locally

```sh
cd /Users/tomlandy/Documents/Playground/QR_Codes
npm start
```

Then open `http://127.0.0.1:3000`.

## Features

- Generate QR codes for URLs, text, email, and Wi-Fi
- Switch between multiple visual QR styles including classic, rounded, dots, and ticket
- Adjust size, margin, and colors
- Download the current QR code as a PNG
- Save recent QR payloads in local browser storage

## Notes

- Run `npm install` before `npm start` so the local QR rendering library is available.
- QR codes are rendered locally in the browser canvas and downloaded as PNG files.
