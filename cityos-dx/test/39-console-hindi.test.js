// Hindi for the whole officer console (our addition): a switch in the header, and a word list for the interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const app = read('app.js'), html = read('console.html');
const ctx = { window: {}, localStorage: { getItem: () => 'hi', setItem() {} }, document: {}, NodeFilter: {}, MutationObserver: class {}, requestAnimationFrame() {} };
vm.runInNewContext(read('i18n-hi.js'), ctx);
const hi = ctx.window.consoleHi;

test('the word list loads before the console script and the header has an English / हिंदी switch', () => {
  assert.ok(html.indexOf('/i18n-hi.js') > 0 && html.indexOf('/i18n-hi.js') < html.indexOf('/app.js'), 'i18n-hi.js is loaded (deferred) before app.js');
  assert.match(app, /id="lang"/);
  assert.match(app, /window\.consoleHi\.set\(/);
  assert.match(app, /data-no-hi>/, 'the switch button itself is never translated');
});

test('every menu item and every screen heading of the main officer screens has Hindi', () => {
  const screens = [...app.matchAll(/^  \['(\w+)', '([^']+)'/gm)].map(m => m[2]);
  assert.ok(screens.length >= 14);
  for (const s of screens) assert.ok(hi.HI[s], `menu item "${s}" has Hindi`);
  for (const s of ['Report an incident', 'Department tasks', 'Acknowledge', 'Done', 'Add note', 'Assign', 'Mark resolved', 'Close incident', 'Latest alerts', 'If something fails, who acts next?', 'Write an alert', 'Send for approval', 'Log out', 'Officer login'])
    assert.ok(hi.HI[s], `"${s}" has Hindi`);
  for (const v of Object.values(hi.HI)) assert.match(v, /[\u0900-\u097F]|^[A-Z0-9 .,:()·/-]+$/, `"${v}" is Hindi`);
});

test('sentences with numbers are translated; data and unknown words stay as they are', () => {
  assert.equal(hi.word('Good evening, DX administrator'), 'शुभ संध्या, DX administrator');
  assert.equal(hi.word('1 of 2 tasks done'), '2 में से 1 कार्य पूरे');
  assert.equal(hi.word('· Zone 6 · 3 min ago'), '· Zone 6 · 3 मिनट पहले');
  assert.equal(hi.word('  Today '), '  आज ', 'spaces around a word are kept');
  assert.equal(hi.word('Red: drains/drain-3 at 111% of capacity'), null, 'alert text is data and is not changed');
  assert.equal(hi.word('Kanpur Jal Sansthan'), null, 'department names are not changed');
});
