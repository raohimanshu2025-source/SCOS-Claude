// Accessibility check with axe-core (our addition): the public pages are opened in headless Chrome and checked
// against WCAG 2.1 A and AA rules, which GIGW 3.0 asks government websites to meet. An automatic check finds only
// part of the problems (about a third to a half); a manual check with people is still needed before real use.
// Skipped when no Chrome or Chromium is installed; the GitHub workflow has one.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startCity } from './helpers.js';
import { findChrome, launch } from './browser.js';
import { makeTestStreetMap } from './street-map-fixture.js';

const AXE = fs.readFileSync(new URL('./vendor/axe.min.js', import.meta.url), 'utf8');
const AXE_SHA256 = '29348999450cdf2849a8e70b7912fc2da85a849da39c0d0d5394f51d4a9ed95c'; // axe-core@4.14.1 axe.min.js
const chrome = findChrome();
const PAGES = ['/', '/#map', '/?net=PWR#deps', '/#dash', '/#history', '/info.html', '/incident.html?id=KI-045', '/developers.html', '/console'];
let c, b;
const mapDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cityos-a11y-map-'));
before(async () => {
  if (!chrome) return;
  fs.writeFileSync(path.join(mapDir, 'city.pmtiles'), makeTestStreetMap()); // made-up test streets, so the street map is checked too
  c = await startCity({ config: { cityProfile: 'kanpur', mapTileUrl: '', streetMapFile: path.join(mapDir, 'city.pmtiles') } }); b = await launch(chrome);
});
after(async () => { await b?.close(); await c?.stop(); fs.rmSync(mapDir, { recursive: true, force: true }); });

test('the vendored axe-core file is the recorded release', () => {
  assert.equal(crypto.createHash('sha256').update(AXE).digest('hex'), AXE_SHA256);
});

for (const [theme, label] of [['light', 'light'], ['dark', 'dark']]) {
  test(`public pages have no WCAG 2.1 A/AA problems that axe-core can find (${label} theme)`, { skip: !chrome && 'no Chrome or Chromium installed' }, async () => {
    const found = [];
    for (const p of PAGES) {
      await b.open(`https://localhost:${c.port}${p}`);
      await b.evaluate(`localStorage.setItem('portal-theme', '${theme}'); document.documentElement.dataset.theme = '${theme}'; true`);
      await b.open(`https://localhost:${c.port}${p}`);
      // bring each chart into view so it is drawn (charts load only near the screen), then check the page as drawn
      await b.evaluate(`(async () => { for (const id of ['sf-chart', 'hc-chart', 'dashgrid', 'mapsvg']) { const e = document.getElementById(id); if (e && e.offsetParent) { e.scrollIntoView(); await new Promise(r => setTimeout(r, 1500)); } } return true; })()`);
      if (!(await b.evaluate('typeof axe'))?.includes('object')) await b.evaluate(AXE + ';true');
      const r = await b.evaluate(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }).then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, where: v.nodes.slice(0, 3).map(x => x.target.join(' ')) })))`);
      for (const v of r) found.push(`${p}: ${v.id} (${v.impact}, ${v.n}x) ${v.help} at ${v.where.join(' | ')}`);
    }
    assert.deepEqual(found, [], '\n' + found.join('\n'));
  });
}
