# Deploy Bubble Map 1.2 to GitHub Pages

## What this release does

- Includes all v1.1 sharing fixes.
- Deploys the application with GitHub Actions.
- Automatically discovers the public GitHub Pages address (including the repository path), so there is no website URL to purchase or configure at build time.
- Builds on updates to your repository's default branch (usually `main`). Editing/creating maps in the website does not require a code deployment: they save directly to Supabase.
- Retains the existing database and map IDs. Existing share links with an old hostname will only work if that old hostname still serves the same app.

## One-time setup

### 1. Use your existing project

Extract the ZIP. Inside `bubble-map` you will find `package.json`, `src/`, `supabase/`, `scripts/`, `tests/`, and the hidden `.github/workflows/deploy-pages.yml`.

**If you already have a GitHub repository and Supabase database, keep them.** Back up or branch your existing code before copying the new files. Copy the *contents* of the extracted `bubble-map` folder into the repository root, including the hidden `.github` folder. Do not delete `.git`, `.env.local`, or your existing database. Do not commit your local env file or `node_modules`.

If creating a new repository, name it `bubble-map` and choose Public if you are using GitHub Free Pages. Only code is public; the app's database remains governed by Supabase policies. Do not put personal research or exported private maps into a public repository.

If you are using Git on Windows PowerShell:
```powershell
# Run within the existing cloned repository after copying the new files.
git status
git add .
git commit -m "Upgrade Bubble Map with automatic GitHub Pages deployment"
git push
```

If the repo is completely new and empty, first run:
```powershell
git init -b main
git add .
git commit -m "Initial Bubble Map GitHub Pages release"
git remote add origin https://github.com/YOUR_USERNAME/bubble-map.git
git push -u origin main
```

Replace YOUR_USERNAME with your GitHub username. If using the GitHub web uploader, verify that `.github/workflows/deploy-pages.yml` was uploaded (hidden folders can be missed). If absent, create it using the repository's Add file → Create new file and paste the supplied workflow.

### 2. Configure Supabase (existing project)

In your existing Supabase dashboard, locate your Project URL and **publishable key** (`sb_publishable_...`) or legacy **anon key**. These frontend values are intentionally public, while RLS policies control access. **Never use the service_role or secret key.**

If your existing app already works with Supabase, do NOT create another project or rerun the initial migration. If this is a new empty project, open the SQL Editor, paste the entire file `supabase/migrations/20261217130000_bubble_map_initial.sql`, and execute once.

### 3. Add two GitHub repository variables

In your GitHub repository:
**Settings → Secrets and variables → Actions → Variables → New repository variable**.

| Variable name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Your real Supabase Project URL, e.g. `https://your-project-ref.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Your real Supabase publishable key or legacy anon key |

These are repository **variables**, not secrets. The browser needs them. Never put a privileged Supabase key here. The build checks the key type and fails rather than publishing with a privileged key.

Do NOT add `VITE_PUBLIC_SITE_URL` manually. The deployment workflow automatically receives your Pages URL from GitHub and normalizes it to an HTTPS address with a trailing slash.

### 4. Turn on GitHub Pages

Open GitHub repository **Settings → Pages**.
In **Build and deployment**, set Source = **GitHub Actions** (not Deploy from a branch). If the repo is empty, push the code first, then enable Pages. Use **Enforce HTTPS** when available.
If asked to pick a suggested workflow, you do not need a second workflow: the release already includes one.

### 5. Run the first deployment

Open the **Actions** tab → **Deploy Bubble Map to GitHub Pages** → **Run workflow**.
Choose your default branch (usually main), and click Run workflow. If Actions were disabled, enable them in the repository before running.

The build installs the locked npm dependencies, tests the Pages URL configuration, checks TypeScript, builds `dist`, and deploys that output. The final green deployment job will show the real URL. **Settings → Pages** will also show it.

Example (not your actual website address): `https://YOUR_USERNAME.github.io/bubble-map/`.

If a run started before setting repository variables or enabling Pages and failed, rerun it after completing those steps.

### 6. Finish Supabase Auth configuration

Copy your actual deployed GitHub Pages URL from Settings → Pages. Open Supabase → Authentication → URL Configuration.

- **Site URL**: paste your real deployed address, including the repository path and trailing slash.
- **Redirect URLs**: add exactly the same deployed address, with its trailing slash.
- Keep your local dev redirect (`http://localhost:5173/`) if you still use local development.
- Ensure Email sign-in provider is enabled.

For example, if your public address is `https://example.github.io/bubble-map/`, both Site URL and an allowed Redirect URL must include `/bubble-map/`. The app sends users back to the same document and uses the hash for editor and viewer navigation.

### 7. Test your live website

1. Open the actual Pages address and append `#status`. Verify the browser reports successful Supabase connection, schema, and public share address checks.
2. Sign in and open an existing map or create a test map.
3. Click Share map → Create share link → Copy link.
4. Paste the link into a private window or another device. You should open the read-only map without login.
5. Make an edit and select Update shared map. Reload the same URL; it should show the updated snapshot.
6. Test replacing or turning off a link only on a disposable test map.

## From now on: automatic deployment

Every push/merge to the default branch triggers the Pages workflow. Just edit the code, commit and push. GitHub publishes on successful builds:

```powershell
git add .
git commit -m "Improve Bubble Map"
git push
```

The live URL remains the same; you do not need a new link for each code deployment. Branches other than the default branch do not deploy. If you change the GitHub repository variables alone, manually run the workflow again; changing variables is not a code push.

## Troubleshooting

| Problem | Action |
| --- | --- |
| No Pages website yet | Confirm Settings → Pages → Source is GitHub Actions and run the included workflow. |
| Workflow missing | Verify the workflow file exists at `.github/workflows/deploy-pages.yml` at the repository root. |
| Supabase build error | Check both exact repository variable names; never use a secret/service role key. |
| Workflow skipped | Push or manually run on the repository's default branch. |
| Login email redirects to localhost | Fix the Supabase Site URL and allowed Redirect URLs using the actual Pages address with trailing slash. |
| Browser opens local URL from old link | Copy the active link again from the deployed website; links copied on localhost were never public. |
| Guests asked to sign in | Check that the entire `#view-...` part was copied, the share link is active, and the URL points at the public Pages deployment. |
| Share not opening | Open the Pages URL plus `#status` and check the public address, RPC, browser encryption and database details. |
| Page works on desktop but not mobile | Paste the same HTTPS link on mobile. A private network address is not public. |

## Deployment implementation

Workflow: `.github/workflows/deploy-pages.yml`. It uses GitHub's official Pages actions, gives deployment privileges only to the publishing job, and automatically detects the complete canonical HTTPS URL. Vite uses relative asset paths; the editor and visitor use URL hash navigation, so paths such as `/bubble-map/#view-...` require no rewrite server. The app uses only the public Supabase key and preserves the existing SQL migration.

The release can be verified with `npm run test:pages` and `npm run build` (with valid frontend build variables). Tests use simulated project values rather than your real database. Live deployment requires access to your own GitHub/Supabase accounts, and should be confirmed using the checklist above.

References: [Vite static site deployment](https://vite.dev/guide/static-deploy#github-pages), [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [Supabase Auth redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).
