// Cuts the city's street map out of the public Protomaps daily build of OpenStreetMap and saves it as one PMTiles
// file that this server then serves (src/ops/street-map.js). Run once on the server, and again every few months to
// refresh the streets:
//   node --no-warnings scripts/get-street-map.js
// Options: --bbox=west,south,east,north (default DX_MAP_BBOX, the Kanpur area), --maxzoom=15, --out=<file>
// (default DX_STREET_MAP, i.e. <data dir>/map/city.pmtiles), --source=<URL of a .pmtiles build>.
// Only the tiles of the city area are fetched (with HTTP range requests, about 1,000 tiles and 10 to 40 MB for
// Kanpur), never the whole planet file. Map data © OpenStreetMap contributors (ODbL), through Protomaps.
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { openPMTiles, writePMTiles, lonToX, latToY } from '../src/ops/pmtiles.js';

const arg = (name, dflt) => { const a = process.argv.find(x => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : dflt; };
const cfg = loadConfig();
const bbox = arg('bbox', cfg.mapBbox.join(',')).split(',').map(Number);
const maxZoom = Number(arg('maxzoom', 15));
const out = path.resolve(arg('out', cfg.streetMapFile));
if (bbox.length !== 4 || bbox.some(v => !Number.isFinite(v)) || bbox[0] >= bbox[2] || bbox[1] >= bbox[3]) { console.error('bad --bbox (west,south,east,north)'); process.exit(1); }

async function rangeReader(url) {
  return async (offset, length) => {
    for (let attempt = 1; ; attempt++) {
      try {
        const r = await fetch(url, { headers: { range: `bytes=${offset}-${offset + length - 1}`, 'user-agent': 'cityos-dx research demo (street map download)' }, signal: AbortSignal.timeout(30000) });
        if (r.status !== 206 && !(r.status === 200 && offset === 0 && Number(r.headers.get('content-length')) === length)) throw new Error('the map server did not answer the range request (HTTP ' + r.status + ')');
        return Buffer.from(await r.arrayBuffer());
      } catch (e) { if (attempt >= 4) throw e; await new Promise(ok => setTimeout(ok, 1000 * 2 ** attempt)); }
    }
  };
}

// The newest daily build that is there (builds of the last week are kept).
async function newestBuild() {
  for (let back = 0; back < 10; back++) {
    const d = new Date(Date.now() - back * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
    const url = `https://build.protomaps.com/${d}.pmtiles`;
    try { const r = await fetch(url, { headers: { range: 'bytes=0-126' }, signal: AbortSignal.timeout(15000) }); if (r.status === 206) return url; } catch { /* try the day before */ }
  }
  throw new Error('no Protomaps daily build found in the last 10 days; give one with --source=<URL>');
}

const source = arg('source', '') || await newestBuild();
console.log('Source:', source);
const pm = await openPMTiles(await rangeReader(source));
const top = Math.min(maxZoom, pm.header.maxZoom);
const want = [];
for (let z = pm.header.minZoom; z <= top; z++) for (let x = lonToX(bbox[0], z); x <= lonToX(bbox[2], z); x++) for (let y = latToY(bbox[3], z); y <= latToY(bbox[1], z); y++) want.push({ z, x, y });
console.log(`Fetching up to ${want.length} tiles, zoom ${pm.header.minZoom} to ${top}, area ${bbox.join(',')}`);

const tiles = []; let next = 0, done = 0;
async function worker() {
  while (next < want.length) {
    const t = want[next++];
    const data = await pm.tile(t.z, t.x, t.y);
    if (data) tiles.push({ ...t, data });
    if (++done % 100 === 0) console.log(`  ${done} of ${want.length}`);
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
if (!tiles.length) { console.error('No tiles found for this area.'); process.exit(1); }

const meta = await pm.metadata().catch(() => ({}));
const file = writePMTiles({
  tiles, tileType: pm.header.tileType, tileCompression: pm.header.tileCompression, bounds: bbox, centerZoom: Math.min(top, 12),
  metadata: { name: 'City street map', attribution: '© OpenStreetMap contributors, Protomaps', source, basemapVersion: meta['planetiler:version'] || meta.version || '', vector_layers: meta.vector_layers || [], made: new Date().toISOString() },
});
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out + '.part', file); fs.renameSync(out + '.part', out); // the server never sees a half-written file
console.log(`Saved ${tiles.length} tiles, ${(file.length / 1e6).toFixed(1)} MB, to ${out}`);
