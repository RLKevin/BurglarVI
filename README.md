# Leonida House Log

An unofficial, local-first GTA VI companion. Pick a region on the atlas, filter by neighborhood, and check off the houses you've cleared. Add houses and notes as you find them. Switch to **Screenshot** to use an in-game map image and add your own exact pins. Pins belong to the map you placed them on. Importing a new screenshot replaces the old screenshot and its pins, not your progress.

The official atlas is a Rockstar-hosted poster, not the in-game UI. The built-in schematic is an area selector when the poster is unavailable. Starter entries are reported leads, not verified robbable houses or a complete database. They have no seeded coordinates.

## Run locally

From the app directory: `python -m http.server 8765 --bind 127.0.0.1`. Open `http://127.0.0.1:8765/`. A service worker caches the app after the first visit. Use HTTPS for a hosted install. Select **Install** in the app for browser-specific instructions.

## Deploy on GitHub Pages

Push the project files to `main` in a GitHub repository. In **Settings → Pages**, select **Deploy from a branch → main → / (root)**. No build step or secrets are required. The manifest, service worker, and file links use relative paths so repo-based Pages URLs work. Progress and imported images are stored locally, not committed to GitHub or uploaded to a server. Export backups to move progress across devices or from localhost to the hosted app. The atlas image is requested directly from Rockstar; it is not redistributed in this repository.

## Checks

`node --test app.test.mjs` runs the model tests. For Chromium integration coverage, install Playwright with `npm install --prefix "$TMPDIR/leonida-qa" playwright`, install Chromium via that package's `playwright install chromium` command, and run `TEST_URL=http://127.0.0.1:8765/ node browser.test.cjs` with the local server running. The test exercises filtering, checkoffs, persistence, screenshot import, pin placement, backup validation and restore, and offline reload in an emulated phone viewport.

## Sources

1. [Rockstar Games: GTA VI media and Leonida map poster](https://www.rockstargames.com/VI/media) — map labels and regional layout.
2. [GTA6Activities: House Robbery](https://www.gta6activities.com/activities/house-robbery) — Little Cuba flat and Belville card collector's house.
3. [GTAPlaybook: House Robbery](https://gtaplaybook.com/gta6/answers/house-robbery/) — other starter locations and community map links.
