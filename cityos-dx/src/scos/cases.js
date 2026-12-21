// Incident workflow (our addition, pilot feature on top of the SCOS layer; not part of the BIS Data Exchange draft or
// the City OS paper, and not counted in docs/requirements.json).
//
//   report  ->  assign departments  ->  departments acknowledge and update  ->  control room resolves  ->  closes
//
// - The ICCC operator (control room) reports an incident and picks the service that failed first. SCOS traces the
//   frozen dependency map from there and SUGGESTS which departments act, in order. The operator chooses which of them
//   to assign (or assigns another department); nothing is assigned without a person deciding.
// - Each assigned department sees its own tasks after login (officer or staff of that organisation) and records
//   acknowledge, working, done, or a note. Each task carries a time limit (SLA) from the incident priority.
// - The control room resolves and closes the incident (or reopens it). Every step is written to the signed audit log.
// - Read-only roles (auditor, visitor login) see everything; nothing is sent outside the system, and the incident is
//   never added to the dependency map or the past-incident register (the map stays frozen for the thesis test).
import { q } from '../db.js';
import { iso, need } from '../util.js';
import { actorOf } from '../identity/identity.js';

// Time limits by priority, in minutes: acknowledge within `ack`, finish the task within `done`. Demo values; a city sets
// its own in its standard operating procedures.
export const SLA = {
  high: { ack: 30, done: 4 * 60, label: 'High: acknowledge in 30 min, finish in 4 h' },
  medium: { ack: 2 * 60, done: 24 * 60, label: 'Medium: acknowledge in 2 h, finish in 24 h' },
  low: { ack: 8 * 60, done: 72 * 60, label: 'Low: acknowledge in 8 h, finish in 72 h' },
};
// Which DX organisation owns a service, read from the owner text in the link register (Kanpur departments).
// The first department named in the owner text is the lead (e.g. "Traffic Police; KNN / PWD" -> traffic).
const ORG_OF_OWNER = [['knn', /Nagar Nigam|\bKNN\b/i], ['kjs', /Jal Sansthan|Jalkal/i], ['kesco', /KESCO/], ['traffic', /Traffic Police/i],
  ['fire', /Fire Service/i], ['cmo', /\bCMO\b/], ['kda', /\bKDA\b/], ['pwd', /\bPWD\b/], ['iccc', /ICCC/]];
export function orgOfOwner(owner) {
  let best = null;
  for (const [org, re] of ORG_OF_OWNER) { const m = re.exec(String(owner || '')); if (m && (!best || m.index < best.i)) best = { org, i: m.index }; }
  return best?.org || null;
}
const TASK_ACTIONS = { acknowledge: 'acknowledged', working: 'working', done: 'done', note: null };
const CASE_ACTIONS = { resolve: 'resolved', close: 'closed', reopen: 'open' };
export const CASE_NOTE = 'Incident workflow (our addition, pilot feature). The SCOS order of departments is a suggestion; the control room decides whom to assign. Nothing is sent outside this system, and incidents here are never added to the dependency map.';

export function makeCases({ db, audit, identity, scos }) {
  q.run(db, `CREATE TABLE IF NOT EXISTS scos_cases (id TEXT PRIMARY KEY, title TEXT NOT NULL, area TEXT, zone TEXT, description TEXT NOT NULL,
    source TEXT, start TEXT NOT NULL, priority TEXT NOT NULL, status TEXT NOT NULL, reported_by TEXT NOT NULL, ts TEXT NOT NULL,
    resolved_at TEXT, closed_at TEXT, updated_at TEXT NOT NULL)`);
  q.run(db, `CREATE TABLE IF NOT EXISTS scos_case_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, org TEXT NOT NULL,
    department TEXT NOT NULL, service TEXT, step INTEGER, via TEXT, suggested INTEGER NOT NULL, status TEXT NOT NULL,
    ack_due TEXT NOT NULL, done_due TEXT NOT NULL, assigned_by TEXT NOT NULL, ts TEXT NOT NULL, acknowledged_at TEXT, done_at TEXT, updated_at TEXT NOT NULL)`);
  q.run(db, `CREATE TABLE IF NOT EXISTS scos_case_updates (id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, task_id INTEGER,
    actor TEXT NOT NULL, org TEXT, kind TEXT NOT NULL, text TEXT, ts TEXT NOT NULL)`);

  const isOp = p => p.role === 'operator';
  const readsAll = p => ['operator', 'admin', 'auditor'].includes(p.role);
  const deny = p => (p.role === 'anonymous' ? 401 : 403);
  const orgName = id => identity.orgs().find(o => o.id === id)?.name || id;
  const shortName = id => orgName(id).replace(/\s*\(demo\)\s*$/, '');
  const getCase = id => q.get(db, 'SELECT * FROM scos_cases WHERE id = ?', String(id || ''));
  const note = (caseId, taskId, p, kind, text, ts) =>
    q.run(db, 'INSERT INTO scos_case_updates (case_id, task_id, actor, org, kind, text, ts) VALUES (?,?,?,?,?,?,?)', caseId, taskId, actorOf(p), p.orgId || null, kind, text || '', ts);
  const txt = (body, k, max, req) => { const v = String(body[k] ?? '').trim().slice(0, max); if (req) need(v, 400, `give ${k}`); return v; };
  // A task is late when its time limit has passed and it is not yet acknowledged (or not yet done).
  const lateness = (t, now) => (t.status === 'done' ? null : now > Date.parse(t.done_due) ? 'overdue' : t.status === 'assigned' && now > Date.parse(t.ack_due) ? 'late to acknowledge' : null);
  const view = (c, tasks, now = Date.now()) => {
    const ts = tasks.map(t => ({ ...t, departmentShort: shortName(t.org), late: lateness(t, now) }));
    const stage = c.status !== 'open' ? c.status : !ts.length ? 'reported' : ts.every(t => t.status === 'done') ? 'tasks done' : ts.some(t => t.status !== 'assigned') ? 'in progress' : 'assigned';
    return { ...c, stage, sla: SLA[c.priority].label, tasks: ts, late: ts.filter(t => t.late).length, open: ts.filter(t => t.status !== 'done').length };
  };
  const tasksOf = id => q.all(db, 'SELECT * FROM scos_case_tasks WHERE case_id = ? ORDER BY id', id);
  // Which incidents a login may read: the control room, administrator and auditor see all; a department officer or
  // staff member sees the incidents that have a task for their own organisation.
  const mayRead = (p, c) => readsAll(p) || (p.orgId && q.get(db, 'SELECT 1 FROM scos_case_tasks WHERE case_id = ? AND org = ?', c.id, p.orgId));
  // SCOS suggestion: departments in the order the trace reaches their service, one per department, mapped to DX organisations.
  function suggest(p, start) {
    const t = scos.trace(p, { start });
    const seen = new Set(), out = [];
    for (const a of t.actions) {
      const org = orgOfOwner(a.department); if (!org || seen.has(org) || !identity.orgs().some(o => o.id === org)) continue; seen.add(org);
      out.push({ order: a.order, org, department: shortName(org), service: a.service, serviceName: a.serviceName, step: a.step, via: a.via });
    }
    return out;
  }

  return {
    about() { return { note: CASE_NOTE, sla: SLA, stages: ['reported', 'assigned', 'in progress', 'tasks done', 'resolved', 'closed'] }; },
    departments(p) {
      need(p.role !== 'anonymous', 401, 'log in to see departments');
      return identity.orgs().map(o => ({ id: o.id, name: o.name.replace(/\s*\(demo\)\s*$/, '') }));
    },
    create(p, body = {}) {
      need(isOp(p), deny(p), 'only the ICCC operator (control room) may report an incident');
      const title = txt(body, 'title', 160, true), description = txt(body, 'description', 2000, true), area = txt(body, 'area', 120), zone = txt(body, 'zone', 60), source = txt(body, 'source', 300);
      const priority = String(body.priority || 'medium'); need(SLA[priority], 400, 'priority must be high, medium or low');
      const start = String(body.start || '').toUpperCase(); need(scos.services(p).some(s => s.code === start), 400, 'start: pick the first failed service from /scos/v1/services');
      const n = q.get(db, 'SELECT COUNT(*) AS n FROM scos_cases').n + 1, id = 'INC-' + String(n).padStart(4, '0');
      const ts = iso(Date.now()), actor = actorOf(p);
      q.run(db, 'INSERT INTO scos_cases (id, title, area, zone, description, source, start, priority, status, reported_by, ts, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        id, title, area, zone, description, source, start, priority, 'open', actor, ts, ts);
      note(id, null, p, 'reported', `${title} (first failure ${start}, priority ${priority})`, ts);
      audit.log('SCOS', actor, 'Incident reported', `${id} ${priority} first failure ${start}: ${title}`);
      return this.get(p, { id });
    },
    list(p, query = {}) {
      need(readsAll(p) || p.orgId, deny(p), 'incidents are for the control room, the departments, administrators and auditors');
      const st = String(query.status || 'active'); need(['active', 'all', 'closed'].includes(st), 400, 'status must be active, all or closed');
      const rows = q.all(db, `SELECT * FROM scos_cases ${st === 'active' ? "WHERE status != 'closed'" : st === 'closed' ? "WHERE status = 'closed'" : ''} ORDER BY ts DESC LIMIT 200`);
      const now = Date.now();
      return rows.filter(c => mayRead(p, c)).map(c => {
        const v = view(c, tasksOf(c.id), now);
        if (readsAll(p)) return v;
        const own = v.tasks.filter(t => t.org === p.orgId); // a department's list counts only its own tasks
        return { ...v, tasks: own, late: own.filter(t => t.late).length, open: own.filter(t => t.status !== 'done').length, mine: true };
      });
    },
    get(p, query = {}) {
      const c = getCase(String(query.id || '').toUpperCase()); need(c, 404, 'no such incident');
      need(mayRead(p, c), deny(p), 'this incident has no task for your department');
      const v = view(c, tasksOf(c.id));
      const updates = q.all(db, 'SELECT * FROM scos_case_updates WHERE case_id = ? ORDER BY id', c.id);
      const assigned = new Set(v.tasks.map(t => t.org));
      return { note: CASE_NOTE, ...v, updates, suggestions: c.status === 'open' ? suggest(p, c.start).map(s => ({ ...s, assigned: assigned.has(s.org) })) : [] };
    },
    assign(p, body = {}) {
      need(isOp(p), deny(p), 'only the ICCC operator (control room) may assign a department');
      const c = getCase(body.id); need(c, 404, 'no such incident'); need(c.status === 'open', 409, `incident ${c.id} is ${c.status}; reopen it first`);
      const org = String(body.org || ''); need(identity.orgs().some(o => o.id === org), 400, 'org: pick a department from /scos/v1/case-departments');
      need(!q.get(db, "SELECT 1 FROM scos_case_tasks WHERE case_id = ? AND org = ? AND status != 'done'", c.id, org), 409, `${shortName(org)} already has an open task on ${c.id}`);
      const s = suggest(p, c.start).find(x => x.org === org);
      const now = Date.now(), ts = iso(now), sla = SLA[c.priority], actor = actorOf(p), text = txt(body, 'note', 500);
      const r = q.run(db, `INSERT INTO scos_case_tasks (case_id, org, department, service, step, via, suggested, status, ack_due, done_due, assigned_by, ts, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, c.id, org, orgName(org), s?.service || null, s?.step ?? null, s?.via || null, s ? 1 : 0, 'assigned',
        iso(now + sla.ack * 6e4), iso(now + sla.done * 6e4), actor, ts, ts);
      const id = Number(r.lastInsertRowid);
      note(c.id, id, p, 'assigned', `${shortName(org)}${s ? ` (SCOS suggestion #${s.order}, ${s.serviceName})` : ' (not in the SCOS suggestion)'}${text ? ': ' + text : ''}`, ts);
      q.run(db, 'UPDATE scos_cases SET updated_at = ? WHERE id = ?', ts, c.id);
      audit.log('SCOS', actor, 'Incident task assigned', `${c.id} task ${id} -> ${shortName(org)}${s ? ' (SCOS suggestion)' : ''}`);
      return this.get(p, { id: c.id });
    },
    // A department records progress on its own task; the control room may record on any task.
    task(p, body = {}) {
      const t = q.get(db, 'SELECT * FROM scos_case_tasks WHERE id = ?', Number(body.task)); need(t, 404, 'no such task');
      need(isOp(p) || (p.orgId === t.org && ['provider', 'consumer'].includes(p.role)), deny(p), 'only the assigned department or the control room may update this task');
      const c = getCase(t.case_id); need(c.status === 'open', 409, `incident ${c.id} is ${c.status}`);
      const action = String(body.action || ''); need(action in TASK_ACTIONS, 400, 'action must be acknowledge, working, done or note');
      const text = txt(body, 'note', 1000, action === 'note'), ts = iso(Date.now()), actor = actorOf(p), to = TASK_ACTIONS[action];
      if (to) {
        need(t.status !== 'done', 409, 'this task is already done');
        q.run(db, `UPDATE scos_case_tasks SET status = ?, updated_at = ?${t.acknowledged_at ? '' : ', acknowledged_at = ?'}${to === 'done' ? ', done_at = ?' : ''} WHERE id = ?`,
          ...[to, ts, ...(t.acknowledged_at ? [] : [ts]), ...(to === 'done' ? [ts] : []), t.id]);
      }
      note(c.id, t.id, p, action, text, ts);
      q.run(db, 'UPDATE scos_cases SET updated_at = ? WHERE id = ?', ts, c.id);
      audit.log('SCOS', actor, `Incident task ${to || 'note'}`, `${c.id} task ${t.id} ${shortName(t.org)}${text ? ': ' + text : ''}`);
      return this.get(p, { id: c.id });
    },
    status(p, body = {}) {
      need(isOp(p), deny(p), 'only the ICCC operator (control room) may resolve, close or reopen an incident');
      const c = getCase(body.id); need(c, 404, 'no such incident');
      const action = String(body.action || ''); need(action in CASE_ACTIONS, 400, 'action must be resolve, close or reopen');
      const text = txt(body, 'note', 1000), ts = iso(Date.now()), to = CASE_ACTIONS[action];
      const open = tasksOf(c.id).filter(t => t.status !== 'done').length;
      if (action === 'resolve') { need(c.status === 'open', 409, `incident ${c.id} is ${c.status}`); need(!open || text, 400, `${open} task(s) are not done: give a reason to resolve anyway`); }
      if (action === 'close') need(c.status === 'resolved', 409, 'resolve the incident before closing it');
      if (action === 'reopen') { need(c.status !== 'open', 409, 'the incident is already open'); need(text, 400, 'give a reason to reopen'); }
      q.run(db, `UPDATE scos_cases SET status = ?, updated_at = ?${action === 'resolve' ? ', resolved_at = ?' : action === 'close' ? ', closed_at = ?' : ''} WHERE id = ?`,
        ...[to, ts, ...(action === 'reopen' ? [] : [ts]), c.id]);
      note(c.id, null, p, action === 'reopen' ? 'reopened' : to, text, ts);
      audit.log('SCOS', actorOf(p), `Incident ${action === 'reopen' ? 'reopened' : to}`, `${c.id}${text ? ': ' + text : ''}`);
      return this.get(p, { id: c.id });
    },
  };
}
