# Codex Baba Ji — landing page

Static landing page for the Telegram channel https://t.me/codexbabaji.
No build step and no dependencies: just HTML, CSS and JS.

```
index.html        page markup and copy
styles.css        all styling and CSS animations
main.js           flight-curve canvas, starfield, scroll effects, chat preview, FAQ
assets/favicon.svg
```

## Run locally

```bash
cd codexbabaji-landing
python3 -m http.server 5178
# open http://localhost:5178
```

## Deploy

Upload the whole folder to any static host: Netlify (drag and drop), Vercel, Cloudflare Pages, GitHub Pages or plain nginx.

## Editing

- Telegram link: search for `t.me/codexbabaji` in `index.html`.
- Hero flight demo settings: `RATE`, `WAIT`, `END` and `TARGETS` in `initFlight()` in `main.js`.
- Chat preview messages: `msgs` in `initChat()` in `main.js`.
- Colours: CSS variables at the top of `styles.css`.

The flight card is a decorative demo. It is labelled "not live game data", so keep that label if you change it.
Visitors who turn on "reduce motion" get a still version of every animation.
