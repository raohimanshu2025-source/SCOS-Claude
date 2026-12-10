# Test-only vendored files

| File | Library | Version | Licence | Source |
|---|---|---|---|---|
| `axe.min.js` | axe-core, the accessibility rules engine used by `test/27-accessibility.test.js` | 4.14.1 | MPL-2.0, see `LICENSE-axe-core.txt` and `LICENSE-axe-core-3RD-PARTY.txt` | npm `axe-core@4.14.1` (tarball integrity `sha512-FHfa+lmNjQZfJz1q8wKqIDwC6DExcHt/pkjNQb09a3NPjCKg2rhu5qb2S4r76ASyFNNtuFooJpZe37OgudVGtQ==`); SHA-256 of `axe.min.js` is pinned in the test |

Used only by the tests, never served to visitors. The test drives headless Chrome or Chromium through the DevTools
protocol (`test/browser.js`, Node built-ins only) and is skipped when neither is installed. Set `CHROME_PATH` to use a
particular browser.
