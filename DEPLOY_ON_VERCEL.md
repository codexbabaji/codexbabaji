# Deploy the Codex Baba Ji landing page on Vercel

This is a plain static website: HTML, CSS and JS only.
There is no `npm install` and no build step, so Vercel only has to upload the files.

## What's in the zip

```
codexbabaji-landing/
├── index.html          the page
├── styles.css          styling and animations
├── main.js             animations and interactions
├── assets/favicon.svg  site icon
├── vercel.json         Vercel settings (clean URLs, security headers, caching)
├── .vercelignore       keeps the .md files from being published
├── README.md           how to edit the page
└── DEPLOY_ON_VERCEL.md this file
```

**Note:** `.vercelignore` starts with a dot, so Finder and Explorer may hide it. It is still in the folder.

## What you need

- A Vercel account: https://vercel.com/signup (free, Hobby plan is fine)
- Node.js 18 or newer, for the Vercel command line tool. Check with `node -v`.

## Option A: deploy straight from the zip (Vercel CLI)

Vercel's website has no "upload a zip" button, so a manual deploy goes through its command line tool.

1. **Unzip** `codexbabaji-landing.zip`. You get a folder called `codexbabaji-landing`.

2. **Open a terminal inside that folder:**
   ```bash
   cd path/to/codexbabaji-landing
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
   - Want to modify the detected settings? → **No**. Vercel detects "Other" with no build command, and that is correct.

   At the end it prints a **Preview** URL. Open it and check the page.

5. **Make the production deploy:**
   ```bash
   npx vercel --prod
   ```
   This prints the live URL, for example `https://codexbabaji.vercel.app`.

To update the site later, edit the files and run `npx vercel --prod` again from the same folder.

## Option B: deploy through GitHub

Use this if you'd rather click through the Vercel website. Every later `git push` then redeploys the site automatically.

1. Create a new GitHub repository and upload the **contents** of the `codexbabaji-landing` folder to it. Upload the files themselves, not the zip.
2. Go to https://vercel.com/new and click **Import** next to that repository.
3. Set **Framework Preset** to **Other**. Leave Build Command and Output Directory empty, and keep Root Directory as `./`.
4. Click **Deploy**.

## Add a custom domain (optional)

1. In Vercel, open the project and go to **Settings → Domains**.
2. Type the domain, for example `codexbabaji.com`, and click **Add**.
3. Vercel then shows the DNS records to create: usually an **A record** for the root domain and a **CNAME** for `www`.
   Add exactly those records at your domain registrar (GoDaddy, Hostinger, Namecheap and so on).
4. DNS can take from a few minutes to a few hours to update. Vercel issues the HTTPS certificate automatically.

## Check after deploying

- The page loads, with a short logo intro and then the hero.
- In the hero card, the plane flies and the multiplier counts up.
- Every **Join** button opens https://t.me/codexbabaji.
- On a phone, a sticky **Join** bar appears at the bottom after you scroll past the hero.

## Common problems

| Problem | Fix |
|---|---|
| `npx: command not found` | Install Node.js from https://nodejs.org (LTS version), then open a new terminal. |
| Vercel asks for a build command | Leave it empty. This site has nothing to build. |
| 404 on the live URL | The files were deployed from the wrong folder. Deploy from the folder that directly contains `index.html`. |
| Old version still showing | Hard refresh with Ctrl+Shift+R (Cmd+Shift+R on Mac). |
| Fonts look plain | The fonts load from Google Fonts. Check that the network isn't blocking `fonts.googleapis.com`. |
