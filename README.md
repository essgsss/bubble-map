# Interactive Bubble Map

## GitHub Pages edition (v1.2)

This edition includes the v1.1 sharing repair and an automated GitHub Pages workflow. Keep your existing Supabase database and maps. No schema change is required for an existing installation. Start with [DEPLOY_GITHUB_PAGES.md](DEPLOY_GITHUB_PAGES.md) for the complete one-time setup.

GitHub Actions detects the Pages address, builds the application, and publishes it every time you push to your repository's default branch. You do not need Vercel, a purchased domain, or a manually configured public URL.

A visual concept-mapping tool. You build maps from circles and connections in **Edit** mode, with descriptions, photos and hierarchy-level colours. You present them in **Explore** mode, which shows one concept at a time with its direct subtopics and a details panel. Maps are saved to your account, and each map can be shared as a **read-only link** that anyone can open without signing in.

React + Vite + TypeScript, with **Supabase** for sign-in (email magic link), the database, photo storage and share links.

---

## Contents
1. [Set it up, step by step](#set-it-up-step-by-step)
2. [Using the app](#using-the-app)
3. [Share links (read-only)](#share-links-read-only)
4. [Export and import a project](#export-and-import-a-project)
5. [How access is enforced](#how-access-is-enforced)
6. [Troubleshooting](#troubleshooting)
7. [Project structure](#project-structure)

---

## Set it up, step by step

Use **GitHub Pages + Supabase**. See the complete step-by-step setup in [DEPLOY_GITHUB_PAGES.md](DEPLOY_GITHUB_PAGES.md). GitHub Pages serves the React/Vite frontend; Supabase keeps your account, maps, uploaded images and encrypted share snapshots.

1. Extract this release. Copy the contents of the `bubble-map` directory into the root of your existing GitHub repository, including the hidden `.github` folder. For a fresh project, create a public repository named `bubble-map` (public GitHub repositories can use GitHub Pages on the free plan).
2. Keep your existing Supabase project. If installing for the first time, run `supabase/migrations/20261217130000_bubble_map_initial.sql` in the Supabase SQL Editor.
3. Under GitHub repository **Settings → Secrets and variables → Actions → Variables**, create `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with your Supabase Project URL and publishable/anon key. Never provide the service-role or secret key.
4. Under **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**.
5. Go to **Actions → Deploy Bubble Map to GitHub Pages → Run workflow**, select your default branch, and run it once. After deployment the workflow summary and Pages settings will show your website address. The workflow automatically configures the canonical share URL.
6. In Supabase **Authentication → URL Configuration**, set **Site URL** and add a **Redirect URL** equal to the deployed Pages address including the repository path and trailing slash. If using local development, also keep `http://localhost:5173/` allowed.
7. Open the live address plus `#status` and check the connection. Sign in and create a read-only share link, then open it in a private browser window.

For local development, use Node.js 22 or newer. Copy `.env.example` to `.env.local` and fill in the two public Supabase values:

```bash
npm ci
npm run dev
```

Leave `VITE_PUBLIC_SITE_URL` unset locally. The deployed workflow sets it automatically. GitHub Pages builds on each push to the default branch; changes to maps themselves are saved in Supabase and do not require a source-code deployment.

The app uses email magic links. Enable the Email provider under Supabase Authentication. Supabase's built-in email sender may be restricted to project team members and have low rate limits. Configure custom SMTP if you need other people to create accounts. Guests opening shared maps do not need to sign in.

---

## Using the app

### Home page (your maps)
- **Create new map**: type a title and click Create new map. An empty map opens in the editor.
- Each map has a card with its title, a small preview, the last-edited date and the number of concepts. The cards offer **Open**, **Rename**, **Share** (opens the map with its Share dialog) and **Delete** (click twice to confirm; deleting a map also turns off its share link).
- **Import a project file** adds a map from a project ZIP or JSON, including files exported from the earlier version of the app.
- Every map is saved automatically to Supabase. Refreshing while editing reopens the same map (the address ends in `#map-<id>`). **My maps** in the editor toolbar returns here.
- Your email address and **Sign out** are at the top right. A new account starts with a sample map.

### Edit mode
- **Selecting a circle shows a blue “+” at its edge**: tap or click it to add a connected child on that side, in the right level colour, ready to name. It works with touch and mouse, and hides while dragging and in Explore mode.
- **Add Node** adds a circle. When a circle is selected, it adds a child of that circle. **Connect** links two circles: Hierarchical (parent → child) or Associative.
- Select a circle to edit it in the panel:
  - **Title** and **Description**.
  - **Photos**: add one or several at a time (up to 24), **Replace**, **Remove**, and an optional **caption** for each.
  - **Colour**: give the circle its own colour, or **Reset to level colour**.
  - **Size**, **Duplicate**, **Delete**, **Add child**.
- **Colours** (palette button in the toolbar) sets hierarchy colours:
  - one colour per level (main concept, level 1, level 2, level 3, and up to 12 levels with Add level), each with a colour picker and a HEX field;
  - six preset palettes, and Reset to default colours.

  Circles follow their level's colour unless you gave them their own. Deeper levels use the last colour.
- Undo/redo covers every change, including photos and colours.
- Large photos are scaled down so the longest side is at most 2000 px.

### Explore mode
- Opens with **only the main topics** (concepts with no parent) and the map title. A map with a single main concept therefore starts with that one bubble.
- Clicking a topic moves it to the centre with only its immediate subtopics around it. Clicking a subtopic does the same, at any depth.
- **Back** returns to the previous level, **Main topics** to the first view. Once you are inside a topic, the path next to these buttons can be clicked to jump to an earlier level. Keyboard: Esc goes back, Home goes to the main topics, F fits the map to the screen.
- The **details panel** on the right shows the concept's title, description, photos and captions. You can collapse it to a tab. On narrow tablets it becomes a bottom sheet. The map never sits under it. Clicking a photo opens it full size.
- Explore never changes the map. Hidden concepts are only hidden from view.


### Signing in
- Owners sign in with an email magic link: enter your email, open the link in **the same browser**, and you're in. Your maps are then available on every device where you sign in.
- If a link has expired, was already used, or was opened in another browser, the sign-in screen says so: request a new one.
- People who open a share link never sign in.

---

## Share links (read-only)

Each map has at most one active link. Click **Share map** in the editor toolbar, or on a map's home-page card, then **Create share link** → **Copy link**.

- **What visitors see:** the map opens in Explore mode showing its main topics. They can navigate, read descriptions and view photos. There are no editing controls, no Edit mode, no sign-in, and nothing is saved.
- **Updates:** visitors see a snapshot. After you edit, the dialog says "Unpublished edits"; click **Update shared map** to publish them.
- **Turn off link:** the link stops working at once, and its shared copy and photo copies are deleted.
- **Replace link:** turns the current link off and creates a different one, with a new ID and key.
- **Any device:** the link is stored with your account, so you can copy, update or turn it off from any device where you're signed in. Maps with a link show a **Shared** chip on the home page.
- **Deleting a map** also deletes its link.

**Treat the link like a key:** anyone who has it can view the map. If it reaches the wrong people, use **Replace link** or **Turn off link**.

---

project.json           the complete map (below)
assets/<photoId>.jpg   every photo, as the original image file
references/<id>.png    imported reference boards
README.txt
```

`project.json` holds:
- the title, and `settings.levelColors`;
- `edges` (all connections; hierarchical edges define parent and child);
- `refs`;
- `nodes`, each with:
  - `id`, `label`, `description`;
  - `parentId` and `childIds`;
  - `x`, `y` and `r` (size);
  - `color` and `colorOverride`;
  - `images: [{id, caption, file}]`.

Photos are linked to their concept by ID inside the node, so they stay attached however the map is rearranged.

**Import → choose the ZIP** restores everything as an editable project. It replaces the current map; Undo brings the old one back.
- If the ZIP is damaged, or isn't a project, a clear error is shown.
- If individual photos are missing or corrupt, the rest is imported and each problem is listed.

Other imports still work: CSV, SVG, PNG/JPG/PDF as reference layers, and JSON. **Map data (JSON)** export now embeds the photos too.

---

## Share links (read-only)

Each map has its own link. Click **Share** in the editor, or on a map's home-page card, then **Create read-only link** → **Copy link**.

- **What recipients see:** the map opens in Explore mode showing only its main topics, and they can navigate, read descriptions and view photos. They have no editing controls, cannot enter Edit mode, and nothing is saved in their browser.
- **Updates:** recipients see a snapshot. After editing, the dialog says "Unpublished edits"; click **Update shared map** to publish them.

---

## How access is enforced

All rules are enforced **in the database** by Row Level Security, not by hiding buttons.

| Who | Can | Cannot |
|---|---|---|
| Owner (signed in) | Read and change their own maps, photos and links | See or change anyone else's |
| Another signed-in user | Their own data only | Read, list, change or delete your maps, links or files |
| Visitor with a link (not signed in) | Call `get_shared_map(link id)`, which returns that one encrypted snapshot, and load its photos by exact address | Read, list or change any table; upload or delete files |

- **Snapshot:** the shared snapshot is encrypted (AES-GCM 256), and the key travels in the link: `#view-<id>-<key>`. The part after `#` is never sent to any server. The owner's copy of the key is in `map_shares`, which only the owner can read; `get_shared_map` never returns it.
- **Photo copies** for links are stored under random names in the `shared-assets` bucket. Those names appear only inside the encrypted snapshot.
- **Keys:** the website contains only the public anon / publishable key. No secret or service-role key is needed, and the build refuses to include one.

### Environment variables

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | the anon key, or the publishable key (`sb_publishable_…`) |

Set them in `.env.local` locally, and in GitHub repository Settings → Secrets and variables → Actions → Variables. Without both, `npm run build` fails on purpose. `npm run dev` shows the connection check page instead.

---

## Troubleshooting

Start with the connection check: `<your site>/#status`.

| What you see | Cause and fix |
|---|---|
| GitHub Actions build fails with **"Build stopped: Supabase is not configured correctly"** | A variable is missing, mistyped, or is a secret key. Fix the repository variables and rerun the Pages workflow. |
| Connection check: **Database setup — Not set up yet** | Run the migration (step 3). |
| **"Email address not authorized"** when sending a link | Supabase's built-in email only sends to your Supabase team. Set up custom SMTP (step 4.3). |
| **"The sign-in email limit has been reached"** | The built-in email service sends only a few per hour. Wait, or set up custom SMTP and raise **Authentication → Rate Limits → emails**. |
| The magic link opens the wrong site, or localhost | Site URL / Redirect URLs (step 4.2) don't include this address. |
| **"Open the sign-in link in the same browser…"** | The link was opened in a different browser or app (for example a mail app's built-in browser). Copy it into the browser where you asked for it, or request a new link there. |
| **"That sign-in link has expired or was already used"** | Links work once and expire. Request a new one. |
| A share link says **"This link is no longer active"** | It was turned off, replaced with **Replace link**, or its map was deleted. |
| **"Not saved yet … Retrying…"** | Supabase couldn't be reached. Your changes stay in the page and are retried; the browser asks before you leave with unsaved changes. |
| Supabase project paused | Free projects pause after a period of inactivity. Restore it in the Supabase dashboard. |

---

## Project structure

```
index.html
vite.config.ts                  build guard (refuses to build without valid Supabase variables)
supabase/migrations/            the SQL to run once in Supabase
src/
  main.tsx, App.tsx             renders the interface once
  boot.ts                       decides what a visit is: share link, connection check, sign-in or the app
  engine/bubbleMap.ts           canvas engine: drawing, editing, Explore, import/export, home page, Share dialog
  engine/model.ts               map data model: types, validation, hierarchy levels, colours, sample map
  lib/supabase.ts               Supabase client (PKCE magic link), readable error messages
  lib/auth.ts                   sign-in, sign-out, magic-link return handling
  lib/mapStore.ts               maps and photos in Supabase
  lib/shareLinks.ts             share links: encryption, create / update / turn off, visitor access
  lib/health.ts                 the connection check
  lib/assetCache.ts             local photo cache (IndexedDB) for speed; Supabase holds the real copy
  lib/projectZip.ts, images.ts  project ZIP format, photo resizing
  lib/download.ts               file downloads
  components/                   Header, ToolRail, ExploreNav, MapCanvas, PropertiesPanel, DetailsPanel, LabelEditor,
                                CanvasOverlays, ImportDialog, ShareDialog, HomePage, SignIn, StatusPage, Gate
  styles/app.css
```

React renders the interface once; then the engine updates the canvas and controls directly, which keeps dragging and animation smooth. TypeScript runs with `noImplicitAny` and `strictNullChecks` off for the engine's DOM code.

## Known limitations
- **Reference layers** (imported boards) are editing aids, and aren't included in share links.
- **Share link snapshots:** visitors see the version you last shared until you click **Update shared map**.
- **Email delivery** for people other than you needs custom SMTP (step 4.3).
- **Offline:** without a connection, changes are kept in the open page and retried, but nothing is saved while offline.

## Sharing regression tests (v1.1)

A browser integration test is included in `tests/share-flow.mjs` for Chromium. It exercises the real browser clipboard, a clipboard-denied fallback, the encrypted snapshot in a new anonymous browser context, updates preserving the URL, replacement failures, successful replacement, revocation and a small-screen layout. This test uses an in-memory mock of the Supabase HTTP API rather than your live project. Never enter real credentials into the test environment.

```bash
npm ci
npm install --no-save playwright
npx playwright install chromium
```

Start the isolated test server in one terminal:

```bash
# Bash / macOS / Linux
VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_ANON_KEY=sb_publishable_testing npm run dev
```

On Windows PowerShell:
```powershell
$env:VITE_SUPABASE_URL = "https://example.supabase.co"
$env:VITE_SUPABASE_ANON_KEY = "sb_publishable_testing"
npm run dev
```

In a second terminal:
```bash
npm run test:share
```

For a live acceptance check, configure the GitHub repository variables, enable Pages, deploy, and follow DEPLOY_GITHUB_PAGES.md. Do not deploy the mock test values. The encrypted share snapshot stays private without the full URL, but linked photo copies remain public by unguessable storage URLs; turning off a link cannot erase content already downloaded by a visitor.

### Test the hosted project path without publishing

The browser regression test also supports loading the compiled `dist` site at an intercepted, simulated GitHub Pages URL. It uses mock Supabase data and never contacts a live project. Install Playwright and Chromium as above, then run in Bash:

```bash
npm run test:pages
VITE_PUBLIC_SITE_URL=https://example.github.io/bubble-map/ VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_ANON_KEY=sb_publishable_testing npm run build
TEST_APP_URL=https://example.github.io/bubble-map TEST_STATIC_DIR=dist npm run test:share
```

The test asserts that the link includes the repository subpath and opens the compiled app in a separate anonymous context. The test address and test key are examples only; they are never intended for live deployment.
