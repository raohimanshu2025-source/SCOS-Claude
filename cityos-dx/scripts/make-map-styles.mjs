// Makes the four street map styles in public/map/styles/ (light and dark, English and Hindi labels) from the
// Protomaps basemap style package (@protomaps/basemaps, BSD-3). The package is not a dependency of this project:
// download its tarball from the npm registry once, unpack it, and pass the folder:
//   node scripts/make-map-styles.mjs /path/to/package
// The styles point at this server only ({origin} is filled in by the browser), so no map file, font or icon is
// fetched from another site.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const pkg = process.argv[2];
if (!pkg) { console.error('usage: node scripts/make-map-styles.mjs /path/to/@protomaps/basemaps/package'); process.exit(1); }
const { version } = JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8'));
const { layers, namedFlavor } = await import(pathToFileURL(path.join(pkg, 'dist/esm/index.js')).href);
const out = new URL('../public/map/styles/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
for (const flavor of ['light', 'dark']) for (const lang of ['en', 'hi']) {
  const style = {
    version: 8,
    name: `Protomaps basemap ${version}, ${flavor}, ${lang}`,
    sources: { protomaps: { type: 'vector', tiles: ['{origin}/api/v1/street-tile/{z}/{x}/{y}.mvt'], minzoom: 0, maxzoom: 15, attribution: '© OpenStreetMap contributors, Protomaps' } },
    glyphs: '{origin}/map/fonts/{fontstack}/{range}.pbf',
    sprite: `{origin}/map/sprites/${flavor}`,
    layers: layers('protomaps', namedFlavor(flavor), { lang }),
  };
  fs.writeFileSync(path.join(out, `${flavor}-${lang}.json`), JSON.stringify(style));
  console.log('wrote', `${flavor}-${lang}.json`, style.layers.length, 'layers');
}
