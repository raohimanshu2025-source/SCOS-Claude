// Street map tiles for the public portal (our addition, not part of the two documents).
// The server fetches OpenStreetMap tiles once, keeps them on disk and serves them from its own address, so
// visitors' browsers never contact a third party and the page's content security policy stays 'self'.
// Only tiles inside the configured area and zoom range are served, so the endpoint cannot be used as an open proxy.
import fs from 'node:fs';
import path from 'node:path';
import { fail, need } from '../util.js';

export const OSM_ATTRIBUTION = '© OpenStreetMap contributors';
const tileX = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const tileY = (lat, z) => { const r = (lat * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z); };

export function makeMapTiles(cfg) {
  const on = !!cfg.mapTileUrl;
  const [w, s, e, n] = cfg.mapBbox;
  const dir = path.join(cfg.dataDir, 'tiles');
  const pending = new Map(); // one upstream fetch per tile at a time
  return {
    info: () => (on ? { tiles: '/api/v1/map-tile/{z}/{x}/{y}.png', minZoom: cfg.mapMinZoom, maxZoom: cfg.mapMaxZoom, bbox: cfg.mapBbox, attribution: OSM_ATTRIBUTION } : null),
    async tile(z, x, y) {
      need(on, 404, 'street map tiles are switched off (DX_MAP_TILES)');
      need(z >= cfg.mapMinZoom && z <= cfg.mapMaxZoom, 404, 'zoom outside the allowed range');
      need(x >= tileX(w, z) && x <= tileX(e, z) && y >= tileY(n, z) && y <= tileY(s, z), 404, 'tile outside the city area');
      const file = path.join(dir, String(z), String(x), y + '.png');
      if (fs.existsSync(file)) return fs.readFileSync(file);
      const key = `${z}/${x}/${y}`;
      if (!pending.has(key)) pending.set(key, (async () => {
        try {
          const url = cfg.mapTileUrl.replace('{z}', z).replace('{x}', x).replace('{y}', y);
          const r = await fetch(url, { headers: { 'user-agent': 'cityos-dx research demo (map tile cache)' }, signal: AbortSignal.timeout(8000) });
          if (!r.ok) fail(502, 'map tile server answered ' + r.status);
          const buf = Buffer.from(await r.arrayBuffer());
          need(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 502, 'map tile server did not send a PNG');
          fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf);
          return buf;
        } catch (err) { if (err.status) throw err; fail(502, 'map tile server not reachable'); }
        finally { pending.delete(key); }
      })());
      return pending.get(key);
    },
  };
}
