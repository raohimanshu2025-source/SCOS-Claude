# Vendored browser libraries

The server itself uses no npm packages. These browser files are copied in unchanged and served from our own
address, so visitors' browsers never load code from another site (the content security policy stays `'self'`).

| File | Library | Version | Licence | Source | Check |
|---|---|---|---|---|---|
| `cytoscape.min.js` | Cytoscape.js (network picture of the SCOS links) | 3.35.1 | MIT, see `LICENSE-cytoscape.txt` | npm `cytoscape@3.35.1`, `dist/cytoscape.min.js` (tarball integrity `sha512-Eq7vF+RzjDVmUrfm/FpgVHHhnHKEjHLhbLlvbLfsUnDYgQHZ3WoQzMUWPz5F5OCDSBmoobMmL5xGqvrPOmzcAg==`) | SHA-256 of the file is checked by `test/26-scos-network.test.js` |

To update: download the new tarball from the npm registry, check its integrity value, copy `dist/cytoscape.min.js`,
and update the version and SHA-256 here and in the test.
