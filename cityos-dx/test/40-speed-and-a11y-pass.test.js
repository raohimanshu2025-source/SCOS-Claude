// Speed and accessibility pass (Lighthouse, 21 Dec 2026): compressed JSON, no jumping layout, map library on demand,
// and the two accessibility findings on the portal fixed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { startCity } from './helpers.js';

const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
let c;
before(async () => { c = await startCity({ config: { cityProfile: 'kanpur' } }); });
after(async () => { await c.stop(); });

test('large JSON answers are gzip-compressed when the client accepts it; small ones and other clients get plain JSON', async () => {
  const z = await c.req('GET', '/catalogue/v1/search?limit=500', { headers: { 'accept-encoding': 'gzip' }, raw: true });
  assert.equal(z.headers['content-encoding'], 'gzip');
  const plain = await c.req('GET', '/catalogue/v1/search?limit=500');
  assert.equal(plain.headers['content-encoding'], undefined);
  assert.ok(Array.isArray(plain.body) || typeof plain.body === 'object');
  const small = await c.req('GET', '/status/v1/heartbeat', { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(small.headers['content-encoding'], undefined, 'tiny answers are not worth compressing');
});

test('the portal reserves space for parts filled in after load, and loads the map library only near the map', () => {
  const css = read('portal.css'), js = read('portal.js');
  assert.match(css, /#greet-line\{min-height/);
  assert.match(css, /#pulse\{min-height:\d+px\}/);
  assert.match(css, /#quick\{min-height:\d+px\}/);
  assert.match(read('scos.css'), /#ip\{min-height:85vh\}/, 'the incident page keeps its footer below the screen while loading');
  assert.match(js, /new IntersectionObserver\([^]*streetMap\.draw/);
});

test('accessibility: no status role on alert cards, the theme button name contains its visible text, console headings in order', () => {
  assert.doesNotMatch(read('portal.js'), /<article class="calert[^>]*role="status"/);
  const idx = read('index.html');
  assert.doesNotMatch(idx, /id="theme" aria-label=/);
  assert.match(idx, /id="theme"[^>]*><span class="sr-only" data-i18n="thName">/);
  assert.match(read('smart.js'), /thName: 'Colour theme:'/);
  assert.match(read('app.js'), /<h2 class="sr-only">Sign in<\/h2>/);
  assert.match(read('console.html'), /<meta name="description"/);
});
