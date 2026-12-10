# Vendored browser libraries

The server itself uses no npm packages. These browser files are copied in unchanged and served from our own
address, so visitors' browsers never load code from another site (the content security policy stays `'self'`).

| File | Library | Version | Licence | Source | Check |
|---|---|---|---|---|---|
| `cytoscape.min.js` | Cytoscape.js (network picture of the SCOS links) | 3.35.1 | MIT, see `LICENSE-cytoscape.txt` | npm `cytoscape@3.35.1`, `dist/cytoscape.min.js` (tarball integrity `sha512-Eq7vF+RzjDVmUrfm/FpgVHHhnHKEjHLhbLlvbLfsUnDYgQHZ3WoQzMUWPz5F5OCDSBmoobMmL5xGqvrPOmzcAg==`) | SHA-256 of the file is checked by `test/26-scos-network.test.js` |
| `echarts.min.js` | Apache ECharts (hand-over flow chart, incidents by month, dashboard trends) | 6.1.0 | Apache-2.0, see `LICENSE-echarts.txt` and `NOTICE-echarts.txt` | npm `echarts@6.1.0`, `dist/echarts.min.js` (tarball integrity `sha512-q0yaFPggC9FUdsWH4blavRWFmxdrIodbkoKNAjJudAI6CA9gNPxHtV2RcZNEepZVlk4yvBYkOkbk6HIVpIyHZA==`) | SHA-256 of the file is checked by `test/28-charts.test.js` |
| (no file: SVG paths in `portal.js` and `index.html`) | Lucide icons (wind, thermometer, cloud-rain, droplet, bed, car, bus, traffic-cone, waves, zap, flame, megaphone, map-pin, database, contrast, user, search, house, camera, history) | 1.89.0 | ISC, see `LICENSE-lucide.txt` | npm `lucide-static@1.89.0`, `icons/*.svg` (tarball integrity `sha512-bYYyGCTr49WMpv920sv8hs1YyQquQBi5gnNMfozJXJaSl4N2K7Qa0VYgOYXgar2rqZuIVy3vwB+JY7hXSOXmqw==`) | Paths copied unchanged; checked by `test/31-icons.test.js` |
| `maplibre/maplibre-gl.mjs`, `maplibre/maplibre-gl-worker.mjs`, `maplibre/maplibre-gl.css` | MapLibre GL JS (street map on the city map page) | 6.21.0 | BSD-3-Clause, see `maplibre/LICENSE-maplibre.txt` | npm `maplibre-gl@6.21.0`, `dist/` (tarball integrity `sha512-mjMFzw99R1kvuWo3xj6XKcFFbVpwTPhO7g2TeyJyT5DdM1E6zKIC/uWG17WpXO6dnRFZ/3un9k44+KtDNjD2Hw==`) | SHA-256 of each file is checked by `test/29-street-map.test.js` |

To update: download the new tarball from the npm registry, check its integrity value, copy the `dist/` file named
above (and the licence files), and update the version and SHA-256 here and in the test.

The ECharts file is the full build (about 1.1 MB; the server sends it gzip-compressed, about 370 KB). It is fetched
only when a chart comes near the screen. Its one `new Function` is for map files given as text, which we never use,
so the policy needs no `unsafe-eval`.

## Street map files (`public/map/`)

| Folder | What | Licence | Source |
|---|---|---|---|
| `map/styles/` | Four map styles (light/dark, English/Hindi labels), made by `scripts/make-map-styles.mjs` from npm `@protomaps/basemaps@5.7.2` (tarball integrity `sha512-K1Yk6bWdULulYg+R2QRVXx4NzJZan5YQhpejEG0c1/sXruJrfPIPZuakpf3jwAgVmjIRVQwAv+yRafDeN0aaUQ==`) | BSD-3-Clause | They point only at this server (`{origin}` is filled in by the browser) |
| `map/fonts/` | Noto Sans Regular, Medium, Italic (letter blocks 0-511 and 8192-8447) and Noto Sans Devanagari Regular v1 (blocks 62720-63743), as map glyph files | SIL Open Font License 1.1, see `map/fonts/OFL.txt` | github.com/protomaps/basemaps-assets, `fonts/`, copied 10 Dec 2026 |
| `map/sprites/` | Map icons, light and dark, 1x and 2x | MIT (Mapzen tangrams/icons), see `map/sprites/LICENSE-icons.txt` | github.com/protomaps/basemaps-assets, `sprites/v4/`, copied 10 Dec 2026 |

The streets themselves are not in this repository: `scripts/get-street-map.js` cuts the city area out of the Protomaps
daily build of OpenStreetMap on the server (data © OpenStreetMap contributors, ODbL) and saves it in the data folder.
