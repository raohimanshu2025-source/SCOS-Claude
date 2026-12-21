// Incident workflow (our addition, pilot feature): report -> assign -> department updates -> resolve -> close.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startCity } from './helpers.js';
import { orgOfOwner } from '../src/scos/cases.js';

let c, op, kjs, kesco, aud;
before(async () => {
  c = await startCity({ config: { cityProfile: 'kanpur' } });
  [op, kjs, kesco, aud] = await Promise.all(['control', 'officer.kjs', 'officer.kesco', 'auditor'].map(u => c.login(u)));
});
after(async () => { await c.stop(); });

test('owner text in the link register maps to the lead department', () => {
  assert.equal(orgOfOwner('KESCO'), 'kesco');
  assert.equal(orgOfOwner('Kanpur Jal Sansthan (Jalkal); UP Jal Nigam (mains, new works)'), 'kjs');
  assert.equal(orgOfOwner('Traffic Police (traffic); KNN / PWD (road surface)'), 'traffic');
  assert.equal(orgOfOwner('KNN / KDA (buildings); Fire Service, SDRF, NDRF (rescue)'), 'knn');
  assert.equal(orgOfOwner('IMD (warning); no owner'), null);
});

test('only the control room reports; SCOS suggests departments in trace order; nothing is assigned by itself', async () => {
  const body = { title: 'Feeder trip cuts water pumping', area: 'Kidwai Nagar', description: 'Power cut at the pumping station, low water pressure.', start: 'PWR', priority: 'high' };
  assert.equal((await kjs.as('POST', '/scos/v1/cases', { body })).status, 403);
  assert.equal((await aud.as('POST', '/scos/v1/cases', { body })).status, 403);
  const r = await op.as('POST', '/scos/v1/cases', { body });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.id, 'INC-0001');
  assert.equal(r.body.stage, 'reported');
  assert.equal(r.body.tasks.length, 0, 'no department is assigned without the operator deciding');
  const orgs = r.body.suggestions.map(s => s.org);
  assert.equal(orgs[0], 'kesco', 'the first failed service owner comes first');
  assert.ok(orgs.includes('kjs'), 'power to water supply hand-over is suggested');
  assert.match(r.body.note, /suggestion/);
});

test('assign, department acknowledges and finishes, control room resolves and closes; all audited', async () => {
  assert.equal((await kjs.as('POST', '/scos/v1/case/assign', { body: { id: 'INC-0001', org: 'kjs' } })).status, 403);
  let r = await op.as('POST', '/scos/v1/case/assign', { body: { id: 'INC-0001', org: 'kesco' } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  r = await op.as('POST', '/scos/v1/case/assign', { body: { id: 'INC-0001', org: 'kjs', note: 'Run standby pumps' } });
  assert.equal(r.body.stage, 'assigned');
  assert.equal((await op.as('POST', '/scos/v1/case/assign', { body: { id: 'INC-0001', org: 'kjs' } })).status, 409, 'no second open task for the same department');
  const tk = r.body.tasks.find(t => t.org === 'kjs'), te = r.body.tasks.find(t => t.org === 'kesco');
  assert.equal(tk.suggested, 1);
  assert.ok(Date.parse(tk.ack_due) - Date.parse(tk.ts) === 30 * 6e4, 'high priority: acknowledge in 30 minutes');

  // A department sees only incidents with a task for it, and only its own tasks.
  const mine = (await kjs.as('GET', '/scos/v1/cases')).body;
  assert.equal(mine.length, 1); assert.deepEqual(mine[0].tasks.map(t => t.org), ['kjs']);
  assert.equal((await kesco.as('POST', '/scos/v1/case/task', { body: { task: tk.id, action: 'acknowledge' } })).status, 403, 'KESCO cannot update the Jal Sansthan task');
  r = await kjs.as('POST', '/scos/v1/case/task', { body: { task: tk.id, action: 'acknowledge', note: 'Team sent' } });
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(r.body.stage, 'in progress');
  assert.equal((await kjs.as('POST', '/scos/v1/case/task', { body: { task: tk.id, action: 'note' } })).status, 400, 'a note needs text');
  await kjs.as('POST', '/scos/v1/case/task', { body: { task: tk.id, action: 'done', note: 'Pressure back to normal' } });

  r = await op.as('POST', '/scos/v1/case/status', { body: { id: 'INC-0001', action: 'resolve' } });
  assert.equal(r.status, 400, 'KESCO task is still open: resolving needs a reason');
  assert.equal((await op.as('POST', '/scos/v1/case/status', { body: { id: 'INC-0001', action: 'close' } })).status, 409, 'close only after resolve');
  await kesco.as('POST', '/scos/v1/case/task', { body: { task: te.id, action: 'done' } });
  r = await op.as('POST', '/scos/v1/case/status', { body: { id: 'INC-0001', action: 'resolve' } });
  assert.equal(r.body.stage, 'resolved');
  r = await op.as('POST', '/scos/v1/case/status', { body: { id: 'INC-0001', action: 'close', note: 'Checked with both departments' } });
  assert.equal(r.body.stage, 'closed');
  assert.equal((await kjs.as('POST', '/scos/v1/case/task', { body: { task: tk.id, action: 'note', note: 'late note' } })).status, 409);
  assert.deepEqual(r.body.updates.map(u => u.kind), ['reported', 'assigned', 'assigned', 'acknowledge', 'done', 'done', 'resolved', 'closed']);

  const log = (await aud.as('GET', '/ops/v1/audit?limit=200')).body;
  const rows = Array.isArray(log) ? log : log.entries || log.rows || [];
  for (const a of ['Incident reported', 'Incident task assigned', 'Incident task acknowledged', 'Incident task done', 'Incident resolved', 'Incident closed'])
    assert.ok(JSON.stringify(rows).includes(a), `audit has "${a}"`);
  assert.equal((await aud.as('GET', '/scos/v1/cases?status=closed')).body.length, 1, 'the auditor reads every incident');
});

test('a task past its time limit is flagged late; visitors and anonymous users cannot change anything', async () => {
  const r = await op.as('POST', '/scos/v1/cases', { body: { title: 'Drain overflow', description: 'Water on road', start: 'DRN', priority: 'low' } });
  const a = await op.as('POST', '/scos/v1/case/assign', { body: { id: r.body.id, org: 'knn' } });
  const t = a.body.tasks[0];
  c.app.db.prepare('UPDATE scos_case_tasks SET ack_due = ? WHERE id = ?').run('2000-01-01T00:00:00Z', t.id);
  const g = (await op.as('GET', '/scos/v1/case?id=' + r.body.id)).body;
  assert.equal(g.tasks[0].late, 'late to acknowledge'); assert.equal(g.late, 1);
  assert.equal((await c.req('GET', '/scos/v1/cases')).status, 401);
  assert.equal((await kjs.as('GET', '/scos/v1/case?id=' + r.body.id)).status, 403, 'no task for Jal Sansthan on this incident');
});
