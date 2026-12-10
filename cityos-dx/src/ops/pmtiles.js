// Reading and writing PMTiles version 3 files with Node built-ins only (spec: github.com/protomaps/PMTiles, BSD-3).
// A PMTiles file holds every map tile of an area in one file: a 127-byte header, a directory that says where each
// tile is, and the tiles. Used to serve the city's street map from our own server (src/ops/street-map.js) and to cut
// the city out of the public Protomaps daily build (scripts/get-street-map.js).
import zlib from 'node:zlib';

export const COMPRESSION = { unknown: 0, none: 1, gzip: 2, brotli: 3, zstd: 4 };
export const TILE_TYPE = { unknown: 0, mvt: 1, png: 2, jpeg: 3, webp: 4, avif: 5 };
const MAGIC = Buffer.from('PMTiles');

// Tile id: tiles are numbered zoom level by zoom level, and within a level along a Hilbert curve.
export function zxyToTileId(z, x, y) {
  if (z > 26) throw new Error('zoom too high');
  const n = 2 ** z; if (x < 0 || y < 0 || x >= n || y >= n) throw new Error('tile outside the zoom level');
  let acc = (n * n - 1) / 3, tx = x, ty = y;
  for (let s = n / 2; s >= 1; s /= 2) {
    const rx = tx & s ? 1 : 0, ry = ty & s ? 1 : 0;
    acc += ((3 * rx) ^ ry) * s * s;
    if (ry === 0) { if (rx === 1) { tx = s - 1 - tx; ty = s - 1 - ty; } [tx, ty] = [ty, tx]; }
  }
  return acc;
}

export const lonToX = (lon, z) => Math.min(2 ** z - 1, Math.max(0, Math.floor(((lon + 180) / 360) * 2 ** z)));
export const latToY = (lat, z) => { const r = (lat * Math.PI) / 180; return Math.min(2 ** z - 1, Math.max(0, Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z))); };

function readVarint(p) {
  let val = 0, mul = 1, b;
  do { if (p.pos >= p.buf.length) throw new Error('directory ends early'); b = p.buf[p.pos++]; val += (b & 0x7f) * mul; mul *= 128; } while (b & 0x80);
  return val;
}
function writeVarint(out, v) { do { let b = v % 128; v = Math.floor(v / 128); if (v > 0) b |= 0x80; out.push(b); } while (v > 0); }

export function parseHeader(buf) {
  if (buf.length < 127 || !buf.subarray(0, 7).equals(MAGIC)) throw new Error('not a PMTiles file');
  if (buf[7] !== 3) throw new Error('only PMTiles version 3 is supported');
  const u64 = o => Number(buf.readBigUInt64LE(o)), e7 = o => buf.readInt32LE(o) / 1e7;
  return {
    rootOffset: u64(8), rootLength: u64(16), metadataOffset: u64(24), metadataLength: u64(32), leafOffset: u64(40), leafLength: u64(48),
    tileDataOffset: u64(56), tileDataLength: u64(64), addressedTiles: u64(72), tileEntries: u64(80), tileContents: u64(88),
    clustered: buf[96] === 1, internalCompression: buf[97], tileCompression: buf[98], tileType: buf[99], minZoom: buf[100], maxZoom: buf[101],
    bounds: [e7(102), e7(106), e7(110), e7(114)], centerZoom: buf[118], center: [e7(119), e7(123)],
  };
}

function decompress(buf, how) {
  if (how === COMPRESSION.none || how === COMPRESSION.unknown) return buf;
  if (how === COMPRESSION.gzip) return zlib.gunzipSync(buf);
  if (how === COMPRESSION.brotli) return zlib.brotliDecompressSync(buf);
  throw new Error('unsupported directory compression ' + how);
}

export function parseDirectory(raw) {
  const p = { buf: raw, pos: 0 }, n = readVarint(p), entries = [];
  let last = 0;
  for (let i = 0; i < n; i++) { last += readVarint(p); entries.push({ tileId: last, offset: 0, length: 0, runLength: 1 }); }
  for (const e of entries) e.runLength = readVarint(p);
  for (const e of entries) e.length = readVarint(p);
  for (let i = 0; i < n; i++) { const v = readVarint(p); entries[i].offset = v === 0 && i > 0 ? entries[i - 1].offset + entries[i - 1].length : v - 1; }
  return entries;
}

function findEntry(entries, id) {
  let lo = 0, hi = entries.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1; const d = id - entries[m].tileId; if (d > 0) lo = m + 1; else if (d < 0) hi = m - 1; else return entries[m]; }
  if (hi >= 0 && (entries[hi].runLength === 0 || id - entries[hi].tileId < entries[hi].runLength)) return entries[hi];
  return null;
}

// read(offset, length) -> Promise<Buffer> reads part of the file, from disk or over HTTP range requests.
export async function openPMTiles(read) {
  const header = parseHeader(await read(0, 127));
  const dirs = new Map(); // offset -> entries (the root and the few leaf directories in use)
  const dir = async (offset, length) => {
    const key = offset + ':' + length;
    if (!dirs.has(key)) { if (dirs.size > 64) dirs.clear(); dirs.set(key, parseDirectory(decompress(await read(offset, length), header.internalCompression))); }
    return dirs.get(key);
  };
  return {
    header,
    async metadata() { return header.metadataLength ? JSON.parse(decompress(await read(header.metadataOffset, header.metadataLength), header.internalCompression).toString('utf8')) : {}; },
    // The tile bytes as stored (still compressed with header.tileCompression), or null when the file has no such tile.
    async tile(z, x, y) {
      if (z < header.minZoom || z > header.maxZoom) return null;
      const id = zxyToTileId(z, x, y);
      let entries = await dir(header.rootOffset, header.rootLength);
      for (let depth = 0; depth < 4; depth++) {
        const e = findEntry(entries, id); if (!e) return null;
        if (e.runLength > 0) return read(header.tileDataOffset + e.offset, e.length);
        entries = await dir(header.leafOffset + e.offset, e.length);
      }
      throw new Error('directory too deep');
    }
  };
}

// Writes a PMTiles file from tiles given as [{ z, x, y, data }] (data already compressed as tileCompression says).
// Identical tiles are stored once. A city has a few thousand tiles, so the directory usually fits in the root.
export function writePMTiles({ tiles, tileType = TILE_TYPE.mvt, tileCompression = COMPRESSION.gzip, bounds, center, centerZoom, metadata = {}, leafSize = 4096 }) {
  const list = tiles.map(t => ({ id: zxyToTileId(t.z, t.x, t.y), z: t.z, data: t.data })).sort((a, b) => a.id - b.id);
  const chunks = [], seen = new Map(), entries = [];
  let size = 0;
  for (const t of list) {
    const key = t.data.toString('base64');
    let at = seen.get(key);
    if (at === undefined) { at = size; seen.set(key, at); chunks.push(t.data); size += t.data.length; }
    const prev = entries[entries.length - 1];
    if (prev && prev.offset === at && prev.tileId + prev.runLength === t.id) prev.runLength++; // a run of identical tiles (for example open water)
    else entries.push({ tileId: t.id, offset: at, length: t.data.length, runLength: 1 });
  }
  const encode = es => {
    const out = []; writeVarint(out, es.length);
    let last = 0; for (const e of es) { writeVarint(out, e.tileId - last); last = e.tileId; }
    for (const e of es) writeVarint(out, e.runLength);
    for (const e of es) writeVarint(out, e.length);
    es.forEach((e, i) => writeVarint(out, i > 0 && e.offset === es[i - 1].offset + es[i - 1].length ? 0 : e.offset + 1));
    return zlib.gzipSync(Buffer.from(out));
  };
  // A big directory is split into leaf directories that the root points to (runLength 0), as the spec allows.
  let root, leaves = Buffer.alloc(0);
  if (entries.length <= leafSize) root = encode(entries);
  else {
    const parts = [], rootEntries = [];
    let at = 0;
    for (let i = 0; i < entries.length; i += leafSize) { const leaf = encode(entries.slice(i, i + leafSize)); rootEntries.push({ tileId: entries[i].tileId, offset: at, length: leaf.length, runLength: 0 }); parts.push(leaf); at += leaf.length; }
    root = encode(rootEntries); leaves = Buffer.concat(parts);
  }
  const meta = zlib.gzipSync(Buffer.from(JSON.stringify(metadata)));
  const h = Buffer.alloc(127); MAGIC.copy(h, 0); h[7] = 3;
  const put = (o, v) => h.writeBigUInt64LE(BigInt(v), o);
  put(8, 127); put(16, root.length); put(24, 127 + root.length); put(32, meta.length); put(40, 127 + root.length + meta.length); put(48, leaves.length);
  put(56, 127 + root.length + meta.length + leaves.length); put(64, size); put(72, list.length); put(80, entries.length); put(88, chunks.length);
  h[96] = 1; h[97] = COMPRESSION.gzip; h[98] = tileCompression; h[99] = tileType;
  h[100] = list.length ? Math.min(...list.map(t => t.z)) : 0; h[101] = list.length ? Math.max(...list.map(t => t.z)) : 0;
  const [w, s, e, n] = bounds; h.writeInt32LE(Math.round(w * 1e7), 102); h.writeInt32LE(Math.round(s * 1e7), 106); h.writeInt32LE(Math.round(e * 1e7), 110); h.writeInt32LE(Math.round(n * 1e7), 114);
  const c = center || [(w + e) / 2, (s + n) / 2]; h[118] = centerZoom ?? h[100]; h.writeInt32LE(Math.round(c[0] * 1e7), 119); h.writeInt32LE(Math.round(c[1] * 1e7), 123);
  return Buffer.concat([h, root, meta, leaves, ...chunks]);
}
