# Codex Baba Ji: simple Telegram page

A one-screen page with the channel name, one line of text and a blue **Join Telegram** button that opens https://t.me/codexbabaji.

There is no JavaScript, no web fonts and no build step. The whole page is one `index.html` of about 6 KB, plus `favicon.svg`.
It follows the phone's light or dark mode automatically.

```
index.html     the page, with its CSS inside
favicon.svg    browser tab icon
vercel.json    Vercel settings
.vercelignore  keeps the .md files off the live site
```

## Change things

All of these are in `index.html`:

- **Telegram link:** search for `https://t.me/codexbabaji`. For a private invite link, paste the `https://t.me/+XXXX` link there instead.
- **Channel name:** the text inside `<h1>`.
- **Avatar letters:** `CB` inside `<div class="avatar">`.
- **Handle under the name:** `@codexbabaji` inside `<p class="handle">`.

## Run locally

```bash
cd codexbabaji-simple
python3 -m http.server 5179
# open http://localhost:5179
```
