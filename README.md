# Frameye

Chrome extension that visualizes all frames, iframes, embeds, and objects on a page. Shows frame attributes, origin status, sandbox analysis, and CSP headers — all from a dedicated DevTools panel.

## Features

- **DevTools panel** — Lists every frame on the inspected page in a tree view
- **Frame attributes** — Expand any frame to see src, name, id, sandbox, allow, dimensions, etc.
- **Origin detection** — Badges show same-origin, cross-origin, or special scheme (about:, data:, blob:)
- **Sandbox analysis** — Flags weak sandbox configurations (allow-scripts + allow-same-origin)
- **CSP inspection** — Fetch and display Content-Security-Policy and X-Frame-Options headers per frame
- **Highlight** — Click to outline a frame in red on the page; click again to remove
- **Copy path** — One-click copy of the frame accessor (e.g. `window.frames[0]`)
- **Badge count** — Popup badge shows total frame count on the current tab
- **Enable/disable** — Toggle the extension on/off from the popup

## Install

```sh
npm install
npm run build
```

Then load `dist/` as an unpacked extension in `chrome://extensions`.

## Development

```sh
npm run dev
```

Rebuild and reload the extension after changes.

## Stack

- React 19, TypeScript, Tailwind CSS v4
- Vite + esbuild for content/background scripts
- Chrome Extension Manifest V3
