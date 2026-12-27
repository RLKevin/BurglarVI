# Leonida House Log

An unofficial GTA VI neighborhood tracker. Choose a region on the atlas to zoom in, then select a neighborhood and mark it cleared. You can also use the list. Pinch or use +/− to zoom, drag to move the map, and tap the zoom level to reset. Each area and the full atlas show how many neighborhoods are cleared.

Progress stays in the current browser. This release does not read or overwrite the old house-level data, and those checkoffs do not count as cleared neighborhoods. The Rockstar-hosted atlas is a poster, not the in-game UI; map markers indicate approximate locations, not boundaries. A local schematic is available if the poster cannot load.

## Run locally

From the app directory: `python -m http.server 8765 --bind 127.0.0.1`. Open `http://127.0.0.1:8765/`. A service worker caches the app after the first visit. Use HTTPS for a hosted install.

## Deploy on GitHub Pages

Push to `main`. In **Settings → Pages**, select **Deploy from a branch → main → / (root)**. No build step is required. The poster image is requested directly from Rockstar; it is not redistributed in this repository.

## Checks

`npm test` runs the model tests. For the browser test, install Playwright with `npm install --prefix "$TMPDIR/leonida-qa" playwright`, install Chromium via that package’s `playwright install chromium` command, and run `TEST_URL=http://127.0.0.1:8765/ node neighborhood.test.cjs` with the local server running. The test exercises zoom controls, two-finger pinch, map selection, checkoffs, legacy-save preservation, and offline reload in an emulated phone viewport.

Map reference: [Rockstar Games: GTA VI media and Leonida map poster](https://www.rockstargames.com/VI/media).
