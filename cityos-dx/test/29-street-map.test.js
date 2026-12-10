// Street map (our addition): one PMTiles map file on our own server, drawn in the browser with MapLibre GL JS.
// Uses a small MADE-UP test map (test/street-map-fixture.js); real streets come from scripts/get-street-map.js.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { startCity } from './helpers.js';
import { makeTestStreetMap } from './street-map-fixture.js';
import { zxyToTileId, writePMTiles, openPMTiles, lonToX, latToY } from '../src/ops/pmtiles.js';

const SHA256 = { // maplibre-gl@6.21.0 dist files, copied unchanged
  'maplibre-gl.mjs': '4e2ae64b895d3e7830fafb50b17a3ef4a11ccd648e5ddcc7c35d6263a4e4b8f1',
  'maplibre-gl-worker.mjs': 'ca8f8620e73ccfbb761624c9a54773630c7e2cff6ce1d2db52839a801aaddba8',
  'maplibre-gl.css': 'a90798a1953017790e590f7e1bd35ff103a8a4263972cb47290b78adf86f8c20',
};
const pub = f => new URL('../public/' + f, import.meta.url);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cityos-street-'));
const mapFile = path.join(tmp, 'city.pmtiles');
let c, bare;
before(async () => {
  fs.writeFileSync(mapFile, makeTestStreetMap());
  c = await startCity({ config: { cityProfile: 'kanpur', mapTileUrl: '', streetMapFile: mapFile } });
  bare = await startCity({ config: { cityProfile: 'kanpur', mapTileUrl: '', streetMapFile: path.join(tmp, 'missing.pmtiles') } });
});
after(async () => { await c.stop(); await bare.stop(); fs.rmSync(tmp, { recursive: true, force: true }); });

test('PMTiles tile ids follow the specification (checked against the reference library)', () => {
  assert.deepEqual([zxyToTileId(0, 0, 0), zxyToTileId(1, 0, 0), zxyToTileId(1, 0, 1), zxyToTileId(1, 1, 1), zxyToTileId(1, 1, 0)], [0, 1, 2, 3, 4]);
  assert.equal(zxyToTileId(3, 5, 2), 76);
  assert.equal(zxyToTileId(12, 2961, 1735), 19296403);
  assert.equal(zxyToTileId(15, 23700, 13900), 1234970399);
});

test('a written PMTiles file reads back tile by tile, also with leaf directories', async () => {
  const tiles = [];
  for (let z = 0; z <= 5; z++) for (let x = 0; x < Math.min(2 ** z, 6); x++) for (let y = 0; y < Math.min(2 ** z, 6); y++) tiles.push({ z, x, y, data: zlib.gzipSync(Buffer.from(z >= 4 && x === 0 ? 'same tile' : `${z}/${x}/${y}`)) });
  for (const leafSize of [4096, 7]) {
    const buf = writePMTiles({ tiles, bounds: [-180, -85, 180, 85], leafSize });
    const pm = await openPMTiles(async (o, l) => buf.subarray(o, o + l));
    if (leafSize === 7) assert.ok(pm.header.leafLength > 0, 'leaf directories were written');
    for (const t of tiles) assert.equal(zlib.gunzipSync(await pm.tile(t.z, t.x, t.y)).toString(), zlib.gunzipSync(t.data).toString());
    assert.equal(await pm.tile(5, 31, 31), null);
  }
});

test('the server serves the street map tiles from its own file, and says when it has none', async () => {
  const api = await c.req('GET', '/api');
  assert.equal(api.body.streetMap.tiles, '/api/v1/street-tile/{z}/{x}/{y}.mvt');
  assert.deepEqual(api.body.streetMap.bounds, [80.15, 26.33, 80.5, 26.6]);
  assert.match(api.body.streetMap.attribution, /OpenStreetMap/);
  const x = lonToX(80.33, 12), y = latToY(26.46, 12);
  const t = await c.req('GET', `/api/v1/street-tile/12/${x}/${y}.mvt`, { raw: true });
  assert.equal(t.status, 200); assert.equal(t.headers['content-type'], 'application/vnd.mapbox-vector-tile'); assert.equal(t.headers['content-encoding'], 'gzip');
  assert.equal((await c.req('GET', '/api/v1/street-tile/12/0/0.mvt', { raw: true })).status, 204, 'no tile there: empty answer');
  assert.equal((await c.req('GET', '/api/v1/street-tile/3/9/9.mvt')).status, 404, 'outside the zoom level');
  assert.equal((await bare.req('GET', '/api')).body.streetMap, null, 'no file: the portal keeps its drawn map');
  assert.equal((await bare.req('GET', `/api/v1/street-tile/12/${x}/${y}.mvt`)).status, 404);
});

test('MapLibre, the map styles, fonts and icons are all served from our own address', async () => {
  for (const [f, sum] of Object.entries(SHA256)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(pub('vendor/maplibre/' + f))).digest('hex'), sum, f + ' matches the recorded release');
    const r = await c.req('GET', '/vendor/maplibre/' + f, { raw: true });
    assert.equal(r.status, 200); assert.match(r.headers['content-type'], f.endsWith('.css') ? /css/ : /javascript/);
  }
  assert.match(fs.readFileSync(pub('vendor/maplibre/LICENSE-maplibre.txt'), 'utf8'), /Redistribution and use in source and binary forms/);
  assert.match(fs.readFileSync(pub('vendor/README.md'), 'utf8'), /maplibre-gl@6\.21\.0/);
  for (const s of ['light-en', 'light-hi', 'dark-en', 'dark-hi']) {
    const text = fs.readFileSync(pub(`map/styles/${s}.json`), 'utf8'), style = JSON.parse(text);
    assert.doesNotMatch(text, /https?:\/\//, s + ': nothing from another site');
    assert.equal(style.sources.protomaps.tiles[0], '{origin}/api/v1/street-tile/{z}/{x}/{y}.mvt');
    const fonts = new Set(); JSON.stringify(style.layers, (k, v) => { if (k === 'text-font') for (const f of JSON.stringify(v).match(/Noto Sans[^"]*/g)) fonts.add(f); return v; });
    for (const f of fonts) assert.ok(fs.existsSync(pub(`map/fonts/${f}`)), `${s}: font ${f} is here`);
    assert.ok(fs.existsSync(pub(style.sprite.replace('{origin}/', '') + '.png')));
  }
  assert.equal((await c.req('GET', '/map/fonts/Noto%20Sans%20Regular/0-255.pbf', { raw: true })).status, 200);
  const empty = await c.req('GET', '/map/fonts/Noto%20Sans%20Regular/40960-41215.pbf', { raw: true });
  assert.equal(empty.status, 200); assert.equal(empty.body, '', 'a letter block the city does not need is empty, not an error');
  assert.equal((await c.req('GET', '/map/fonts/No%20Such%20Font/0-255.pbf')).status, 404);
  assert.match(fs.readFileSync(pub('map/fonts/OFL.txt'), 'utf8'), /SIL Open Font License/);
  const html = fs.readFileSync(pub('index.html'), 'utf8'), js = fs.readFileSync(pub('street-map.js'), 'utf8');
  assert.match(html, /<script src="\/street-map\.js" defer><\/script>/);
  assert.match(js, /'\/vendor\/maplibre\/maplibre-gl\.mjs'/); assert.doesNotMatch(js, /https?:\/\//);
});

test('get-street-map.js cuts only the city area out of a bigger map file, with range requests', async () => {
  const big = makeTestStreetMap({ bbox: [80.0, 26.2, 80.7, 26.8], minZoom: 10, maxZoom: 12 });
  const srv = http.createServer((req, res) => {
    const m = /bytes=(\d+)-(\d+)/.exec(req.headers.range || '');
    if (!m) { res.writeHead(200, { 'content-length': big.length }); return res.end(big); }
    const a = +m[1], b = Math.min(+m[2], big.length - 1);
    res.writeHead(206, { 'content-range': `bytes ${a}-${b}/${big.length}`, 'content-length': b - a + 1 }); res.end(big.subarray(a, b + 1));
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const out = path.join(tmp, 'cut.pmtiles'), area = [80.28, 26.42, 80.36, 26.48];
  try {
    const { stdout } = await promisify(execFile)(process.execPath, ['--no-warnings', new URL('../scripts/get-street-map.js', import.meta.url).pathname,
      `--source=http://127.0.0.1:${srv.address().port}/build.pmtiles`, `--bbox=${area.join(',')}`, '--maxzoom=12', `--out=${out}`], { env: { ...process.env, DX_DATA_DIR: tmp } });
    assert.match(stdout, /Saved \d+ tiles/);
  } finally { srv.close(); }
  const buf = fs.readFileSync(out), pm = await openPMTiles(async (o, l) => buf.subarray(o, o + l));
  let inside = 0;
  for (let z = 10; z <= 12; z++) for (let x = lonToX(area[0], z); x <= lonToX(area[2], z); x++) for (let y = latToY(area[3], z); y <= latToY(area[1], z); y++) { assert.ok(await pm.tile(z, x, y)); inside++; }
  assert.equal(pm.header.addressedTiles, inside, 'only the tiles of the area');
  assert.deepEqual(pm.header.bounds, area);
});
