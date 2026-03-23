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
- Adjust size, margin, and colors
- Download the current QR code as a PNG
- Save recent QR payloads in local browser storage

## Notes

- The app uses the QuickChart QR endpoint to render images, so the browser needs internet access to load the generated code image.
- The local server itself has no external dependencies.
