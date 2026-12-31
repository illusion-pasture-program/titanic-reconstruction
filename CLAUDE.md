# openTitanic Public Release & Deployment Repo

## STOP — Where Work Happens

- **DO NOT do primary engine, ship-building, lighting, or flood development in this repo.**
- All active development happens in the private working repo: **`D:\ai\2026\titanic-engine-fresh`** (never pushed to GitHub).
- **This repo (`D:\ai\2026\titanic-reconstruction-public`) is the public mirror and `opentitanic.org` deployment repo**, used for:
  1. Syncing finished, tested code from `D:\ai\2026\titanic-engine-fresh` and pushing public releases to `origin` (`https://github.com/illusion-pasture-program/titanic-reconstruction.git`).
  2. The `opentitanic.org` landing page (`index.html`, `docs/pictures/*`) and Cloudflare Pages Functions (`functions/fresh-notes.ts`).
  3. Building and deploying the live web bundle to Cloudflare Pages:
     ```powershell
     npm run build:web
     node D:\ai\2026\cloudFlaretest\node_modules\wrangler\bin\wrangler.js pages deploy dist-web --project-name=opentitanic --branch=main
     ```
     (Public build env vars `VITE_ASSET_BASE`, `VITE_DEFAULT_PACK`, and `VITE_TURNSTILE_SITE_KEY` live in `.env.production`.)
  4. Pulling visitor `F` reports from the private `opentitanic-reports` R2 bucket:
     ```powershell
     node fresh/pull-reports.mjs
     ```
