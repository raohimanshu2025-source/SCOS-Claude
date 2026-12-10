// A small MADE-UP street map file for tests: a few straight "Test road" lines, a "Test river" band and two place
// names over the Kanpur area, as vector tiles in the Protomaps layer names. Real streets come only from
// scripts/get-street-map.js on a server with internet access; nothing here is a real road.
import zlib from 'node:zlib';
import { writePMTiles, lonToX, latToY } from '../src/ops/pmtiles.js';

// ---- a tiny Mapbox Vector Tile (protobuf) writer ----
const varint = (out, v) => { do { let b = v % 128; v = Math.floor(v / 128); if (v) b |= 0x80; out.push(b); } while (v); };
const zz = n => (n << 1) ^ (n >> 31);
const key = (out, field, wire) => varint(out, field * 8 + wire);
const bytesField = (out, field, bytes) => { key(out, field, 2); varint(out, bytes.length); out.push(...bytes); };
const str = s => [...Buffer.from(s, 'utf8')];
function packed(nums) { const o = []; for (const n of nums) varint(o, n); return o; }
function geometry(type, parts) { // parts: arrays of [x, y] in tile units
  const g = []; let cx = 0, cy = 0;
  for (const ring of parts) {
    const pts = type === 3 ? ring.slice(0, -1) : ring;
    g.push((1 & 7) | (1 << 3)); g.push(zz(pts[0][0] - cx), zz(pts[0][1] - cy)); [cx, cy] = pts[0];
    if (pts.length > 1) { g.push((2 & 7) | ((pts.length - 1) << 3)); for (const [x, y] of pts.slice(1)) { g.push(zz(x - cx), zz(y - cy)); cx = x; cy = y; } }
    if (type === 3) g.push((7 & 7) | (1 << 3));
  }
  return g;
}
function layer(name, features) {
  const keys = [], values = [], out = [];
  bytesField(out, 1, str(name));
  for (const f of features) {
    const tags = [];
    for (const [k, v] of Object.entries(f.props)) {
      let ki = keys.indexOf(k); if (ki < 0) { keys.push(k); ki = keys.length - 1; }
      let vi = values.findIndex(x => x === v); if (vi < 0) { values.push(v); vi = values.length - 1; }
      tags.push(ki, vi);
    }
    const fo = []; bytesField(fo, 2, packed(tags)); key(fo, 3, 0); varint(fo, f.type); bytesField(fo, 4, packed(geometry(f.type, f.parts)));
    bytesField(out, 2, fo);
  }
  for (const k of keys) bytesField(out, 3, str(k));
  for (const v of values) { const vo = []; if (typeof v === 'number') { key(vo, 4, 0); varint(vo, v); } else bytesField(vo, 1, str(String(v))); bytesField(out, 4, vo); }
  key(out, 5, 0); varint(out, 4096); key(out, 15, 0); varint(out, 2);
  return out;
}
function tileBytes(layers) { const out = []; for (const l of layers) bytesField(out, 3, l); return Buffer.from(out); }

// ---- made-up test features in longitude/latitude ----
const ROADS = [
  { name: 'Test Road 1', kind: 'major_road', line: [[80.20, 26.40], [80.45, 26.52]] },
  { name: 'Test Road 2', kind: 'major_road', line: [[80.25, 26.55], [80.40, 26.38]] },
  { name: 'Test Lane 3', kind: 'minor_road', line: [[80.28, 26.44], [80.36, 26.48]] },
];
const RIVER = [[80.22, 26.545], [80.31, 26.512], [80.38, 26.468], [80.425, 26.42]];
const PLACES = [{ name: 'Test Place A', at: [80.33, 26.46] }, { name: 'Test Place B', at: [80.27, 26.50] }];

export function makeTestStreetMap({ bbox = [80.15, 26.33, 80.50, 26.60], minZoom = 10, maxZoom = 13 } = {}) {
  const tiles = [];
  for (let z = minZoom; z <= maxZoom; z++) {
    const n = 2 ** z, px = (lon, x) => Math.round((((lon + 180) / 360) * n - x) * 4096);
    const py = (lat, y) => { const r = (lat * Math.PI) / 180; return Math.round((((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n - y) * 4096); };
    for (let x = lonToX(bbox[0], z); x <= lonToX(bbox[2], z); x++) for (let y = latToY(bbox[3], z); y <= latToY(bbox[1], z); y++) {
      const P = ([lon, lat]) => [px(lon, x), py(lat, y)];
      const river = RIVER.map(P), riverPoly = [...river.map(([a, b]) => [a, b - 60]), ...river.slice().reverse().map(([a, b]) => [a, b + 60])];
      tiles.push({ z, x, y, data: zlib.gzipSync(tileBytes([
        layer('earth', [{ type: 3, props: { kind: 'earth' }, parts: [[[-64, -64], [4160, -64], [4160, 4160], [-64, 4160], [-64, -64]]] }]),
        layer('water', [{ type: 3, props: { kind: 'water', name: 'Test river' }, parts: [[...riverPoly, riverPoly[0]]] }]),
        layer('roads', ROADS.map(r => ({ type: 2, props: { kind: r.kind, name: r.name, min_zoom: 8 }, parts: [r.line.map(P)] }))),
        layer('places', PLACES.map(p => ({ type: 1, props: { kind: 'locality', name: p.name, min_zoom: 8, population_rank: 10 }, parts: [[P(p.at)]] }))),
      ])) });
    }
  }
  return writePMTiles({ tiles, bounds: bbox, centerZoom: minZoom + 1, metadata: { name: 'MADE-UP test street map (not real roads)' } });
}
