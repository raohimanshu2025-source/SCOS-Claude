// City lifelines (display only): the SCOS services are grouped into FEMA's eight community lifelines and coloured
// from today's alerts. Nothing in the SCOS method changes: the link register, trace and incidents stay the same.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { startCity } from './helpers.js';

const file = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = file('public/lifelines.js');
const load = () => { const w = {}; vm.runInNewContext(src, { window: w, Date, String, Set }); return w.lifelines; };
let c;
before(async () => { c = await startCity({ config: { cityProfile: 'kanpur', mapTileUrl: '' } }); });
after(async () => { await c.stop(); });

test('eight lifelines, with FEMA\'s names in plain words, Water systems included', () => {
  const L = load();
  assert.deepEqual([...L.LIFELINES.map(l => l.id)], ['safety', 'food', 'health', 'energy', 'comms', 'transport', 'hazmat', 'water']);
  assert.ok(L.LIFELINES.every(l => l.name && l.hi), 'English and Hindi names');
});

test('every SCOS service is either in exactly one lifeline or is a hazard; none is invented', async () => {
  const L = load();
  const codes = (await c.req('GET', '/scos/v1/services')).body.map(s => s.code);
  for (const code of codes) {
    const n = L.LIFELINES.filter(l => l.services.includes(code)).length + (L.HAZARDS.includes(code) ? 1 : 0);
    assert.equal(n, 1, code + ' is placed once');
  }
  for (const l of L.LIFELINES) for (const s of l.services) assert.ok(codes.includes(s), s + ' exists in the register');
});

test('colours: red for a red alert, yellow for other alerts, green when data comes in, grey with no feed', () => {
  const L = load(), now = Date.parse('2026-12-21T06:00:00Z'), ts = '2026-12-21T05:00:00Z', old = '2026-12-19T05:00:00Z';
  const s = Object.fromEntries(L.status([
    { domain: 'Flood', msg: 'Red: drains/drain-3 at 108% of capacity', ts },
    { domain: 'Intelligent Transit', msg: 'BUS-702 is 650 m off R-7', ts },
    { domain: 'Power', msg: 'Red: feeder down', ts: old }, // older than 24 hours: ignored
  ], ['drains', 'feeders', 'beds'], now).map(l => [l.id, l.status]));
  assert.deepEqual({ ...s }, { safety: 'grey', food: 'grey', health: 'green', energy: 'green', comms: 'grey', transport: 'yellow', hazmat: 'grey', water: 'red' });
});

test('the trace itself is unchanged: same links and order as before this display change', async () => {
  const t = await c.req('POST', '/scos/v1/trace', { body: { start: 'DRN', steps: 2 } });
  assert.equal(t.status, 200);
  assert.deepEqual(t.body.actions.slice(0, 3).map(a => a.service), ['DRN', 'ROAD', 'BLD']);
  assert.doesNotMatch(file('src/scos/scos.js'), /lifeline/i, 'no lifeline logic on the server');
});

test('shown on Today and the control-room map, honestly labelled, CSP-safe', () => {
  assert.match(file('public/console.html'), /<script src="\/lifelines\.js" defer><\/script>\n(<script src="\/[\w-]+\.js" defer><\/script>\n)*<script src="\/app\.js" defer><\/script>/, 'lifelines.js loads before app.js');
  assert.match(file('public/app.js'), /card\('City lifelines', window\.lifelines\.strip\(window\.lifelines\.status\(alerts, feeds\)\)\)/);
  assert.match(file('public/ops-map.js'), /window\.lifelines\.tag\(c\)/);
  assert.match(src, /Display only, from today's demo alerts; it changes nothing in the SCOS method or links\./);
  assert.doesNotMatch(src, /style="|<script|https?:\/\//);
  for (const k of ['grey', 'red', 'yellow', 'green']) assert.match(file('public/app.css'), new RegExp(`\\.ll-${k}\\{border-left-color:#`));
});
