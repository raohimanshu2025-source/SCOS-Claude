// Speed check before showing the demo: N people open the public portal at the same time.
// Each simulated person loads the page files, the same public API calls the portal makes, and the street map tiles.
//   node scripts/load-check.js https://<your-site> [people=10] [rounds=3]
// Add --insecure only for a local test server with the demo CA. Prints response times and any errors.
import https from 'node:https';

const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const base = new URL(args[0] || 'https://localhost:8443');
const people = Number(args[1] || 10), rounds = Number(args[2] || 3);
const agent = new https.Agent({ keepAlive: true, maxSockets: 6 * people, rejectUnauthorized: !process.argv.includes('--insecure') });

function get(p, method = 'GET', body) {
  const t0 = performance.now();
  return new Promise(resolve => {
    const r = https.request(new URL(p, base), { method, agent, headers: body ? { 'content-type': 'application/json' } : {} }, res => {
      const chunks = []; res.on('data', d => chunks.push(d));
      res.on('end', () => resolve({ p, status: res.statusCode, ms: performance.now() - t0, body: Buffer.concat(chunks) }));
    });
    r.on('error', e => resolve({ p, status: 0, ms: performance.now() - t0, error: e.message }));
    if (body) r.write(JSON.stringify(body)); r.end();
  });
}
const V = x => (x && typeof x === 'object' && 'value' in x ? x.value : x);

async function onePerson() {
  const res = [];
  const run = async (list, conc = 6) => { const q = [...list]; await Promise.all(Array.from({ length: conc }, async () => { while (q.length) { const [p, m, b] = q.shift(); res.push(await get(p, m, b)); } })); };
  await run(['/', '/portal.css', '/modern.css', '/sky.css', '/scos.css', '/portal.js', '/smart.js', '/sky-theme.js', '/scos.js'].map(p => [p]));
  const first = await Promise.all(['/api', '/catalogue/v1/search?limit=500', '/status/v1', '/cil/v1/alerts?limit=20', '/cil/v1/citizen-alerts', '/ops/v1/transparency'].map(p => get(p)));
  first.push(await get('/cil/v1/publictransit/fleetPerformance', 'POST', {})); res.push(...first);
  let items = [], map = null;
  try { map = JSON.parse(first[0].body).map; } catch { /* no map */ }
  try { items = JSON.parse(first[1].body).results.filter(d => V(d.itemType) === 'resourceItem' && V(d.accessPolicyLabel) === 'public').map(d => d.id); } catch { /* none */ }
  await run(items.map(id => ['/resource/v1/latest?id=' + encodeURIComponent(id)]).concat(items.map(id => ['/resource/v1/search?id=' + encodeURIComponent(id)])));
  if (map) { // the tiles a 720-pixel wide map at zoom 13 needs over the demo zones
    const z = 13, N = 2 ** z, tx = lon => Math.floor(((lon + 180) / 360) * N), ty = lat => { const r = lat * Math.PI / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * N); };
    const t = []; for (let x = tx(80.22); x <= tx(80.42); x++) for (let y = ty(26.54); y <= ty(26.38); y++) t.push([`/api/v1/map-tile/${z}/${x}/${y}.png`]);
    await run(t);
  }
  await run([['/scos/v1'], ['/scos/v1/scenarios'], ['/scos/v1/incidents'], ['/scos/v1/trace', 'POST', { start: 'RAIN' }]]);
  return res;
}

const all = [];
for (let r = 1; r <= rounds; r++) {
  const t0 = performance.now();
  const out = (await Promise.all(Array.from({ length: people }, onePerson))).flat();
  all.push(...out);
  const page = (performance.now() - t0) / 1000;
  const bad = out.filter(x => x.status !== 200);
  console.log(`round ${r}: ${people} people, ${out.length} requests (${Math.round(out.length / people)} each), whole page ready for everyone in ${page.toFixed(1)} s, ${bad.length} not OK${bad.length ? ' ' + JSON.stringify([...new Set(bad.map(b => b.status + ' ' + b.p.split('?')[0]))].slice(0, 6)) : ''}`);
}
const ms = all.map(x => x.ms).sort((a, b) => a - b), pct = k => ms[Math.min(ms.length - 1, Math.floor(ms.length * k))].toFixed(0);
console.log(`all requests: median ${pct(0.5)} ms, 95% under ${pct(0.95)} ms, slowest ${ms.at(-1).toFixed(0)} ms`);
agent.destroy();
