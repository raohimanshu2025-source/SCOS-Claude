// Icons (our addition): Lucide icons (ISC) copied in as inline SVG paths, so the page loads no icon font or outside file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const pub = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');

test('the portal icons are Lucide icons drawn inline, with the licence kept', () => {
  const js = pub('portal.js'), html = pub('index.html');
  const ic = js.slice(js.indexOf('const IC = {'), js.indexOf('};', js.indexOf('const IC = {')));
  const names = [...ic.matchAll(/\/\/ lucide: ([a-z-]+)/g)].map(m => m[1]);
  assert.equal(names.length, 14, 'every icon in the table comes from Lucide');
  assert.match(js, /stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"/, 'drawn as Lucide expects, hidden from screen readers');
  const svgs = html.match(/<svg viewBox="0 0 24 24"[^>]*>/g);
  assert.equal(svgs.length, 9);
  for (const s of svgs) assert.match(s, /aria-hidden="true"/);
  assert.doesNotMatch(html + js, /lucide\.dev\/|unpkg|jsdelivr/, 'no icon file from another site');
  assert.match(pub('vendor/LICENSE-lucide.txt'), /ISC License/);
  assert.match(pub('vendor/README.md'), /lucide-static@1\.89\.0/);
});
