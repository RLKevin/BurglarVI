# BurglarVI

Live app: [BurglarVI](https://rlkevin.github.io/BurglarVI/).

An unofficial GTA VI neighborhood tracker built with Svelte 5, Vite, and Leaflet. Choose a region on the atlas to zoom in, then select a neighborhood and mark it cleared. You can also use the list. Pinch or use +/− to zoom, drag to move the map, and tap the zoom level to reset.

The app displays Rockstar’s Leonida map with interactive neighborhood pins on top. The poster loads directly from Rockstar and is cached after it loads; a bundled schematic keeps the map usable if the poster is unavailable. Pins are approximate locations, not neighborhood boundaries. Neighborhood progress stays in this browser.

## Develop and verify

Use Node 22.12+ and `npm ci`. Run `npm run dev` for development or `npm run build && npm run preview` for the installable/offline production bundle. `npm test` runs the model tests.

The browser checks use Playwright installed at `$TMPDIR/leonida-qa` (`npm install --prefix "$TMPDIR/leonida-qa" playwright`, then run its `playwright install chromium`). Point `TEST_URL` at the production preview and run `node map-reliability.test.cjs` and `node neighborhood.test.cjs`. They check dense-area pins, touch navigation, checkoffs, and reload while offline with external artwork blocked.

## Deploy on GitHub Pages

Source lives on `main`. Build with `npm ci && npm run build`, then publish **the contents of `dist/`**, including `.nojekyll`, to the root of `gh-pages`. GitHub Pages serves `gh-pages` from `/`. The generated service worker precaches the exact build assets. No browser build step or external runtime dependencies are required.

Map reference: [Rockstar Games: GTA VI media and Leonida map poster](https://www.rockstargames.com/VI/media). See [Geographic coverage and online sources](GEOGRAPHY.md) for what the 152 checkable places cover. Regions open on **All**, with optional Areas & towns, Landmarks, and Water filters. Search always looks across all three.
