// Street map from one file on our own server (our addition, not part of the two documents).
// The city's streets, buildings, water and place names come from OpenStreetMap through the Protomaps daily build,
// cut down to the city's area by scripts/get-street-map.js and kept as one PMTiles file. This server reads the tiles
// out of that file, so visitors' browsers draw the map with MapLibre GL JS and never contact another site, and the
// map keeps working when outside map servers are slow or refuse us. When the file is missing, the portal falls back
// to the cached picture tiles of src/ops/map-tiles.js.
import fs from 'node:fs';
import { openPMTiles, COMPRESSION, TILE_TYPE } from './pmtiles.js';
import { need } from '../util.js';

export const STREET_MAP_ATTRIBUTION = '© OpenStreetMap contributors, Protomaps';

export function makeStreetMap(cfg) {
  const file = cfg.streetMapFile;
  let state = null; // { stamp, pm, fd }
  async function open() {
    let st; try { st = fs.statSync(file); } catch { state = null; return null; }
    const stamp = st.size + ':' + st.mtimeMs;
    if (state?.stamp === stamp) return state.pm;
    if (state) try { fs.closeSync(state.fd); } catch { /* already closed */ }
    const fd = fs.openSync(file, 'r');
    const read = async (offset, length) => { const b = Buffer.alloc(length); const n = fs.readSync(fd, b, 0, length, offset); return n === length ? b : b.subarray(0, n); };
    try {
      const pm = await openPMTiles(read);
      if (pm.header.tileType !== TILE_TYPE.mvt) throw new Error('the street map file must hold vector tiles');
      state = { stamp, pm, fd }; return pm;
    } catch (e) { fs.closeSync(fd); state = null; console.error('street map file not usable:', e.message); return null; }
  }
  return {
    async info() {
      const pm = await open(); if (!pm) return null;
      const h = pm.header;
      return { tiles: '/api/v1/street-tile/{z}/{x}/{y}.mvt', styles: '/map/styles/', minZoom: h.minZoom, maxZoom: h.maxZoom, bounds: h.bounds, center: h.center, attribution: STREET_MAP_ATTRIBUTION };
    },
    // { body, headers } for one tile; an empty answer (204) where the file has no tile, as map viewers expect.
    async tile(z, x, y) {
      const pm = await open(); need(pm, 404, 'no street map file on this server (see scripts/get-street-map.js)');
      need(x < 2 ** z && y < 2 ** z, 404, 'tile outside the zoom level');
      const body = await pm.tile(z, x, y);
      if (!body) return { status: 204, body: '', headers: {} };
      const enc = pm.header.tileCompression === COMPRESSION.gzip ? { 'content-encoding': 'gzip' } : {};
      return { status: 200, body, headers: { ...enc, 'cache-control': 'public, max-age=86400' } };
    },
  };
}
