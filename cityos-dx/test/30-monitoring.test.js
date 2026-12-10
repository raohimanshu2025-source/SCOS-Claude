// Optional uptime monitor (Uptime Kuma) for the public demo: its page must stay off the internet, and the setup
// script starts it only when asked. The checks it is told to run (docs/MONITORING.md) must exist on the server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startCity } from './helpers.js';

const file = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let c;
before(async () => { c = await startCity({ config: { cityProfile: 'kanpur', mapTileUrl: '' } }); });
after(async () => { await c.stop(); });

test('the monitor listens on the machine only, on a pinned major version, as a separate project', () => {
  const y = file('deploy/docker-compose.monitor.yml');
  assert.match(y, /image: louislam\/uptime-kuma:2\n/, 'major version 2, not :latest');
  assert.match(y, /ports: \["127\.0\.0\.1:3001:3001"\]/, 'not open to the internet');
  assert.doesNotMatch(y, /"3001:3001"|0\.0\.0\.0/);
  const sh = file('deploy/setup-public-demo.sh');
  assert.match(sh, /if \[ "\$\{DX_MONITOR:-\}" = 1 \]; then\n  docker compose -p cityos-monitor -f deploy\/docker-compose\.monitor\.yml up -d/);
});

test('the checks in MONITORING.md answer as described', async () => {
  const doc = file('docs/MONITORING.md');
  for (const p of ['/status/v1/heartbeat', '/api']) assert.ok(doc.includes('https://<site>' + p), p);
  const hb = await c.req('GET', '/status/v1/heartbeat', { raw: true });
  assert.equal(hb.status, 200); assert.doesNotMatch(hb.body, /"down"/, 'a healthy server never says "down"');
  assert.match(hb.body, /"up"/);
  assert.equal((await c.req('GET', '/', { raw: true })).status, 200);
});
