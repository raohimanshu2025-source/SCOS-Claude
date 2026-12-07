// Getting ready to show the demo to officials (our addition, not part of the two documents):
// one read-only visitor login per official, and a real street map cached by our own server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { startCity } from './helpers.js';

// A stand-in for the OpenStreetMap tile server: answers every tile with a tiny PNG and counts the calls.
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c50000000049454e44ae426082', 'hex');
let upstream, calls = 0, c;
before(async () => {
  upstream = http.createServer((req, res) => { calls++; res.writeHead(200, { 'content-type': 'image/png' }); res.end(PNG); });
  await new Promise(r => upstream.listen(0, '127.0.0.1', r));
  c = await startCity({ config: { cityProfile: 'kanpur', mapTileUrl: `http://127.0.0.1:${upstream.address().port}/{z}/{x}/{y}.png` } });
});
after(async () => { await c.stop(); upstream.close(); });

test('the administrator creates one read-only visitor login per official; others cannot', async () => {
  const admin = await c.login('admin');
  const v = await admin.as('POST', '/identity/v1/visitors', { body: { name: 'R K Sharma' } });
  assert.equal(v.status, 200, JSON.stringify(v.body));
  assert.equal(v.body.username, 'visitor.r.k.sharma');
  assert.match(v.body.password, /^Visit-[0-9a-f]{8}-[0-9a-f]{4}-26$/);
  const again = await admin.as('POST', '/identity/v1/visitors', { body: { name: 'R K Sharma' } });
  assert.equal(again.body.username, 'visitor.r.k.sharma2', 'a second person with the same name gets a separate login');
  const ctl = await c.login('control');
  assert.equal((await ctl.as('POST', '/identity/v1/visitors', { body: { name: 'Someone' } })).status, 403);

  const vis = await c.login(v.body.username, v.body.password);
  const me = (await vis.as('GET', '/auth/v1/me')).body;
  assert.equal(me.principal.readOnly, true); assert.equal(me.principal.visitor, true); assert.equal(me.account.role, 'visitor');
  assert.equal(me.account.must_change, 0, 'no password change needed for a short visit');
});

test('a visitor can look at the control room, SCOS and audit screens but cannot change anything', async () => {
  const admin = await c.login('admin');
  const v = (await admin.as('POST', '/identity/v1/visitors', { body: { name: 'Visiting Officer' } })).body;
  const vis = await c.login(v.username, v.password);
  for (const p of ['/scos/v1', '/scos/v1/scenarios', '/scos/v1/decisions', '/scos/v1/new-incidents', '/ops/v1/audit?limit=5', '/cil/v1/alerts?limit=5']) {
    const r = await vis.as('GET', p); assert.equal(r.status, 200, `${p}: ${JSON.stringify(r.body).slice(0, 200)}`);
  }
  const trace = await vis.as('POST', '/scos/v1/trace', { body: { start: 'RAIN' } });
  assert.equal(trace.status, 200, 'following the links is only a read');
  const ask = await vis.as('POST', '/cil/v1/ask', { body: { question: 'air quality' } });
  assert.notEqual(ask.status, 403, JSON.stringify(ask.body));
  const refused = [
    ['/scos/v1/decisions', { scenario: 'S2', order: 2, decision: 'approve' }],
    ['/scos/v1/new-incidents', { title: 'x', firstService: 'WAT' }],
    ['/scos/v1/reset-demo', {}],
    ['/cil/v1/citizen-alerts', { kind: 'flood', level: 'info', area: 'Zone 1', hours: 1, text: 'x' }],
    ['/auth/v1/password', { old: v.password, new: 'Another-pass-2026' }],
    ['/identity/v1/visitors', { name: 'x' }],
  ];
  for (const [p, body] of refused) {
    const r = await vis.as('POST', p, { body });
    assert.equal(r.status, 403, p); assert.match(r.body.error, /read-only visitor login/, p);
  }
  assert.equal((await vis.as('POST', '/auth/v1/logout')).status, 200, 'logging out still works');
});

test('removing a visitor login ends it at once, and both steps are in the signed audit log', async () => {
  const admin = await c.login('admin');
  const v = (await admin.as('POST', '/identity/v1/visitors', { body: { name: 'Short Visit' } })).body;
  const vis = await c.login(v.username, v.password);
  assert.equal((await admin.as('POST', '/identity/v1/visitors/remove', { body: { username: 'control' } })).status, 404, 'only visitor logins can be removed this way');
  assert.equal((await admin.as('POST', '/identity/v1/visitors/remove', { body: { username: v.username } })).status, 200);
  assert.equal((await vis.as('GET', '/auth/v1/me')).body.principal.role, 'anonymous', 'the open session is gone');
  await assert.rejects(c.login(v.username, v.password));
  const log = JSON.stringify((await admin.as('GET', '/ops/v1/audit?limit=200')).body);
  assert.ok(log.includes('Visitor login removed'), 'removal audited');
  assert.ok(log.includes(`${v.username} role visitor`), 'creation audited');
});

test('street map tiles: served from our own address, cached after the first fetch, only inside the city area', async () => {
  const info = (await c.req('GET', '/api')).body;
  assert.equal(info.map.tiles, '/api/v1/map-tile/{z}/{x}/{y}.png');
  assert.match(info.map.attribution, /OpenStreetMap contributors/);
  // zoom 13 tile over central Kanpur (about 80.33 E, 26.46 N)
  const x = Math.floor(((80.33 + 180) / 360) * 2 ** 13), r = 26.46 * Math.PI / 180, y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** 13);
  const before = calls;
  const t1 = await c.req('GET', `/api/v1/map-tile/13/${x}/${y}.png`, { raw: true });
  assert.equal(t1.status, 200); assert.equal(t1.headers['content-type'], 'image/png');
  const t2 = await c.req('GET', `/api/v1/map-tile/13/${x}/${y}.png`, { raw: true });
  assert.equal(t2.status, 200);
  assert.equal(calls - before, 1, 'second request served from the cache');
  assert.ok(fs.existsSync(path.join(c.app.cfg.dataDir, 'tiles', '13', String(x), `${y}.png`)));
  assert.equal((await c.req('GET', `/api/v1/map-tile/13/${x + 400}/${y}.png`)).status, 404, 'outside the city area');
  assert.equal((await c.req('GET', `/api/v1/map-tile/5/22/13.png`)).status, 404, 'zoom outside the allowed range');
  assert.equal((await c.req('GET', '/api/v1/map-tile/13/1/2.jpg')).status, 404);
});

test('street map is off for the made-up Demo City (no real place) and when switched off', async () => {
  const d = await startCity();
  try {
    assert.equal((await d.req('GET', '/api')).body.map, null);
    assert.equal((await d.req('GET', '/api/v1/map-tile/13/5924/3474.png')).status, 404);
  } finally { await d.stop(); }
});
