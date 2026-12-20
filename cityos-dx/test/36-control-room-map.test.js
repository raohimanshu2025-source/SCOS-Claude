// Control-room map (our addition): one console screen with the city map, today's alerts, sensors and the 52 past
// incidents, and for a picked alert the SCOS "who acts next" order. It must use only this site's data and APIs,
// keep the strict content security policy, and say plainly that the suggestions are research and not sent anywhere.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startCity } from './helpers.js';

const file = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = file('public/ops-map.js');
let c;
before(async () => { c = await startCity({ config: { cityProfile: 'kanpur', mapTileUrl: '' } }); });
after(async () => { await c.stop(); });

test('the console loads the map screen, second in the menu, for every role', () => {
  assert.match(file('public/console.html'), /<script src="\/ops-map\.js" defer><\/script>/);
  const app = file('public/app.js');
  assert.match(app, /\['home', 'Today', 'all'\],\n  \['opsmap', 'Control-room map', 'all'\],/);
  assert.match(app, /window\.opsMap\.render\(m, \{ ist, csrf: \(\) => CSRF, go, canScos:/);
  assert.match(app, /data-go="opsmap"/, 'the alerts tile on Today opens the map');
});

test('strict CSP: no inline styles or scripts, no other sites, colours as classes', () => {
  assert.doesNotMatch(js, /style="|<script|https?:\/\/(?!127)/);
  for (const k of ['red', 'amber', 'alert', 'inc', 'sensor']) assert.match(file('public/app.css'), new RegExp(`\\.om-c-${k}\\{background:#`));
  assert.match(js, /import\('\/vendor\/maplibre\/maplibre-gl\.mjs'\)/, 'same vendored MapLibre as the portal');
  assert.match(js, /svgMap\(box\)/, 'a drawn map when there is no street map file or no WebGL');
});

test('alert kinds and incident types map only onto services that exist in the link register', async () => {
  const codes = new Set((await c.req('GET', '/scos/v1/services')).body.map(s => s.code));
  const used = [...js.matchAll(/'([A-Z]{3,5})'/g)].map(m => m[1]).filter(x => !['GET', 'POST'].includes(x));
  assert.ok(used.length >= 7);
  for (const k of used) assert.ok(codes.has(k), k + ' is a SCOS service');
  for (const start of ['DRN', 'RAIN', 'FIRE']) {
    const t = await c.req('POST', '/scos/v1/trace', { body: { start, steps: 2 } });
    assert.equal(t.status, 200); assert.ok(t.body.actions.length >= 2, start + ' gives an order of departments');
  }
});

test('the data it reads is public or the signed-in officer\'s, and the alerts name catalogue items with places', async () => {
  const al = (await c.req('GET', '/cil/v1/alerts')).body;
  assert.ok(Array.isArray(al));
  const cat = (await c.req('GET', '/catalogue/v1/search?limit=500')).body.results;
  const placed = cat.filter(i => i.location?.value);
  assert.ok(placed.length >= 20, 'sensors have positions in the catalogue');
  for (const g of ['gis', 'incidents']) assert.ok(cat.some(i => i.id.split(':')[2]?.startsWith(g + '/') && i.accessPolicyLabel?.value === 'public'), g + ' is public');
});

test('honest wording: suggestions only, research addition, demo data vs real incidents', () => {
  for (const s of ['Suggestions only: nothing is sent to any department', 'Research addition, not in the two documents', 'real event from news reports, place approximate', 'demo data', 'the zones are a synthetic grid, not real boundaries', 'has no suggestion'])
    assert.ok(js.includes(s), 'says: ' + s);
});
