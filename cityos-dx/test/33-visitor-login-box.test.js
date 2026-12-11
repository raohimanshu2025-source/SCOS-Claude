// Found by the click-through test (Dec 2026): a new visitor login was shown to the admin as raw JSON.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('a new visitor login is shown as plain site, username and password lines', () => {
  const js = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const h = js.slice(js.indexOf("$('#vif').onsubmit"), js.indexOf("$('#vif').onsubmit") + 900);
  assert.match(h, /Username: <code>\$\{esc\(r\.body\.username\)\}/);
  assert.match(h, /Password: <code>\$\{esc\(r\.body\.password\)\}/);
  assert.match(h, /if \(!r\.ok\) return out\(/, 'errors still show the server message');
});
