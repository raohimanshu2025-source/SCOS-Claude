# Vendored browser libraries

The server itself uses no npm packages. These browser files are copied in unchanged and served from our own
address, so visitors' browsers never load code from another site (the content security policy stays `'self'`).

| File | Library | Version | Licence | Source | Check |
|---|---|---|---|---|---|
| `cytoscape.min.js` | Cytoscape.js (network picture of the SCOS links) | 3.35.1 | MIT, see `LICENSE-cytoscape.txt` | npm `cytoscape@3.35.1`, `dist/cytoscape.min.js` (tarball integrity `sha512-Eq7vF+RzjDVmUrfm/FpgVHHhnHKEjHLhbLlvbLfsUnDYgQHZ3WoQzMUWPz5F5OCDSBmoobMmL5xGqvrPOmzcAg==`) | SHA-256 of the file is checked by `test/26-scos-network.test.js` |
| `echarts.min.js` | Apache ECharts (hand-over flow chart, incidents by month, dashboard trends) | 6.1.0 | Apache-2.0, see `LICENSE-echarts.txt` and `NOTICE-echarts.txt` | npm `echarts@6.1.0`, `dist/echarts.min.js` (tarball integrity `sha512-q0yaFPggC9FUdsWH4blavRWFmxdrIodbkoKNAjJudAI6CA9gNPxHtV2RcZNEepZVlk4yvBYkOkbk6HIVpIyHZA==`) | SHA-256 of the file is checked by `test/28-charts.test.js` |

To update: download the new tarball from the npm registry, check its integrity value, copy the `dist/` file named
above (and the licence files), and update the version and SHA-256 here and in the test.

The ECharts file is the full build (about 1.1 MB; the server sends it gzip-compressed, about 370 KB). It is fetched
only when a chart comes near the screen. Its one `new Function` is for map files given as text, which we never use,
so the policy needs no `unsafe-eval`.
