// The console's first screen is for officers, not for developers: today's alerts and the SCOS research part come
// first, times read in Indian time, and BIS / City OS requirement codes show only when someone asks for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const file = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const js = file('public/app.js');

// Load just the small helpers from the console script, without a browser.
function helpers() {
  const pick = (start, end) => js.slice(js.indexOf(start), js.indexOf(end, js.indexOf(start)));
  const src = pick('const ISO =', 'function table(') + '\n;({ ISO, ist, plain })';
  return vm.runInNewContext(src, { Date, String, isNaN });
}

test('times read in Indian time and in words; the exact value stays in the tooltip', () => {
  const { ISO, ist } = helpers();
  assert.ok(ISO.test('2026-12-20T16:45:24Z') && ISO.test('2026-12-20T16:45:24.123Z') && !ISO.test('2026-12-20') && !ISO.test('Zone 5'));
  const y = new Date().getUTCFullYear();
  const t = ist(`${y}-12-20T16:45:24Z`);
  assert.match(t, /^20 Dec,? 10:15 pm$/, 'UTC 16:45 is 10:15 pm in India: ' + t);
  assert.match(ist('2025-01-02T03:30:00Z'), /2025/, 'another year shows the year');
  assert.match(js, /if \(typeof v === 'string' && ISO\.test\(v\)\) return `<td title="\$\{esc\(v\)\}">\$\{esc\(ist\(v\)\)\}<\/td>`/);
});

test('alert text for people drops the long catalogue ids', () => {
  const { plain } = helpers();
  assert.equal(plain('Red: urn:demo-cat:drains/drain-3 at 108% of capacity'), 'Red: drains/drain-3 at 108% of capacity');
  assert.equal(plain('BUS-702 is 650 m off R-7'), 'BUS-702 is 650 m off R-7');
  assert.match(js, /alert: plain\(a\.msg\)/);
});

test('the first screen is "Today", with the control-room map, incidents and SCOS tasks right after it', () => {
  const screens = [...js.matchAll(/^  \['(\w+)', '([^']+)'/gm)].map(m => m[1]);
  assert.deepEqual(screens.slice(0, 4), ['home', 'opsmap', 'cases', 'scos']);
  assert.match(js, /\['home', 'Today', 'all'\]/);
  const home = js.slice(js.indexOf('  async home(m) {'), js.indexOf('  async catalogue(m) {'));
  for (const s of ['alerts in the last 24 hours, on the control-room map', 'SCOS scenarios ready to walk through', '/incident.html?id=KI-045', '/#deps', 'Suggestions only:', 'Research addition; the two documents do not ask for it', '<details class="sys">'])
    assert.ok(home.includes(s), 'Today screen has ' + s);
  assert.match(home, /\['operator', 'admin', 'auditor'\]\.includes\(ME\.role\)/, 'SCOS data is fetched only for the roles that may see it');
});

test('requirement codes are hidden until asked; the choice is remembered', () => {
  assert.match(file('public/app.css'), /body:not\(\.show-refs\) \.meets\{display:none\}/);
  assert.match(js, /localStorage\.getItem\('dx-refs'\) === '1'/);
  assert.match(js, /' document references'/);
});

test('short console header, still honest about what it is', () => {
  const h = file('public/console.html');
  assert.match(h, /<h1>ICCC console <span class="pill demo">demo<\/span><\/h1>/);
  assert.match(h, /City OS Data Exchange Console/);
  assert.match(h, /Not an official, certified or live city system\./);
  assert.match(file('public/sky.css'), /:root\[data-wx="rain"\] \.sky-fx\{opacity:\.45\}/);
});
