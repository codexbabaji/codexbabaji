# Deploy the Codex Baba Ji Telegram page on Vercel

This is a single static page: one HTML file and an icon.
There is no `npm install` and no build step, so Vercel only has to upload the files.

## What's in the zip

```
codexbabaji-simple/
├── index.html          the page
├── favicon.svg         browser tab icon
├── vercel.json         Vercel settings (clean URLs, security headers)
├── .vercelignore       keeps the .md files off the live site
├── README.md           how to edit the page
└── DEPLOY_ON_VERCEL.md this file
```

**Note:** `.vercelignore` starts with a dot, so Finder and Explorer may hide it. It is still in the folder.

## What you need

- A Vercel account: https://vercel.com/signup. The free Hobby plan is enough.
- Node.js 18 or newer, for the Vercel command line tool. Check your version with `node -v`.

## Option A: deploy straight from the zip (Vercel CLI)

Vercel's website has no "upload a zip" button, so a manual deploy uses its command line tool.

1. **Unzip** `codexbabaji-simple.zip`. You get a folder called `codexbabaji-simple`.

2. **Open a terminal inside that folder:**
   ```bash
   cd path/to/codexbabaji-simple
   ```

3. **Log in to Vercel.** A browser window opens; approve the login there.
   ```bash
   npx vercel login
   ```

4. **Make a first deploy.** This creates the project and gives you a preview link.
   ```bash
   npx vercel
   ```
   Answer the questions like this:
   - Set up and deploy? → **Yes**
   - Which scope / team? → your own account
   - Link to an existing project? → **No**
   - Project name? → `codexbabaji` (or any name you like)
   - In which directory is your code located? → `./`
   - Want to modify the detected settings? → **No**. Vercel detects "Other" with no build command, which is correct.

   At the end it prints a **Preview** URL. Open it and check the page.

5. **Make the production deploy:**
   ```bash
   npx vercel --prod
   ```
   This prints the live URL, for example `https://codexbabaji.vercel.app`.

To update the site later, edit the files and run `npx vercel --prod` again from the same folder.

## Option B: deploy through GitHub

Use this if you'd rather click through the Vercel website. After setup, every `git push` redeploys the site automatically.

1. Create a new GitHub repository. Upload the **contents** of the `codexbabaji-simple` folder to it: the files themselves, not the zip.
2. Go to https://vercel.com/new and click **Import** next to that repository.
3. Set **Framework Preset** to **Other**. Leave Build Command and Output Directory empty, and keep Root Directory as `./`.
4. Click **Deploy**.

## Add a custom domain (optional)

1. In Vercel, open the project and go to **Settings → Domains**.
2. Type the domain, for example `codexbabaji.com`, and click **Add**.
3. Vercel then shows the DNS records to create, usually an **A record** for the root domain and a **CNAME** for `www`.
   Add exactly those records at your domain registrar, such as GoDaddy, Hostinger or Namecheap.
4. DNS changes can take a few minutes to a few hours to take effect. Vercel sets up HTTPS automatically.

## Check after deploying

- The page shows **Codex Baba Ji**, the line "Join our Telegram channel and stay connected!" and a blue **Join Telegram** button, all centered.
- Tapping **Join Telegram** opens https://t.me/codexbabaji. On a phone with Telegram installed, it opens the channel in the app.
- On a phone the page fits on one screen in portrait and landscape, with no sideways scrolling.

## Common problems

| Problem | Fix |
|---|---|
| `npx: command not found` | Install the LTS version of Node.js from https://nodejs.org, then open a new terminal. |
| Vercel asks for a build command | Leave it empty. This site has nothing to build. |
| 404 on the live URL | The files were deployed from the wrong folder. Deploy from the folder that directly contains `index.html`. |
| Old version still showing | Hard refresh with Ctrl+Shift+R (Cmd+Shift+R on a Mac). |
