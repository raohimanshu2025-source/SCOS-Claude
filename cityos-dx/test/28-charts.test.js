// Charts with Apache ECharts (our addition): the vendored file is served from our own address, unchanged, with its
// Apache-2.0 licence and NOTICE; the page wires three charts to public data only; page files are sent compressed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { startCity } from './helpers.js';

const ECHARTS_SHA256 = 'b66b25aeb4df84e33199dc21694014d336d222cbd9deb0e5a7c14bd6aa0d0fd0'; // echarts@6.1.0 dist/echarts.min.js
const pub = f => new URL('../public/' + f, import.meta.url);
let c;
before(async () => { c = await startCity({ config: { cityProfile: 'kanpur' } }); });
after(async () => { await c.stop(); });

test('Apache ECharts is served from our own address, unchanged, with its licence and NOTICE', async () => {
  const r = await c.req('GET', '/vendor/echarts.min.js', { raw: true });
  assert.equal(r.status, 200); assert.match(r.headers['content-type'], /javascript/);
  assert.match(r.headers['content-security-policy'], /script-src 'self'/);
  assert.doesNotMatch(r.headers['content-security-policy'], /unsafe-eval|unsafe-inline/, 'the charts need no relaxed policy');
  const file = fs.readFileSync(pub('vendor/echarts.min.js'));
  assert.equal(crypto.createHash('sha256').update(file).digest('hex'), ECHARTS_SHA256, 'the vendored file matches the recorded release');
  assert.match(fs.readFileSync(pub('vendor/LICENSE-echarts.txt'), 'utf8'), /Apache License\s+Version 2\.0/);
  assert.match(fs.readFileSync(pub('vendor/NOTICE-echarts.txt'), 'utf8'), /Apache ECharts/);
  assert.match(fs.readFileSync(pub('vendor/README.md'), 'utf8'), /echarts@6\.1\.0/);
});

test('the portal has the three charts, loads them from our address only, and keeps the research warnings', async () => {
  const html = fs.readFileSync(pub('index.html'), 'utf8');
  for (const id of ['scos-flow', 'sf-chart', 'sf-table', 'hist-chart', 'hc-chart']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /<script src="\/scos-charts\.js" defer><\/script>/);
  const js = fs.readFileSync(pub('scos-charts.js'), 'utf8');
  assert.match(js, /'\/vendor\/echarts\.min\.js'/); assert.doesNotMatch(js, /https?:\/\//, 'nothing fetched from another site');
  assert.match(js, /C1/, 'the hand-over chart keeps the evidence-level warning');
  assert.match(js, /renderMode: 'richText'/, 'tooltips are drawn on the chart, so no inline styles are needed');
  assert.match(fs.readFileSync(pub('portal.js'), 'utf8'), /portal:render/, 'portal.js tells the charts when it has drawn the page');
  assert.match(fs.readFileSync(pub('sw.js'), 'utf8'), /'\/scos-charts\.js'/);
  // the hand-over chart is built from the public register: every hand-over link names both departments
  const links = await c.req('GET', '/scos/v1/links');
  const hand = links.body.filter(l => l.crossBoundary);
  assert.ok(hand.length > 0);
  assert.ok(hand.every(l => l.ownerFrom && l.ownerTo && Number.isInteger(l.incidents) && l.incidents > 0));
});

test('page files are sent compressed when the browser accepts it, and unchanged files answer 304', async () => {
  const plain = await c.req('GET', '/vendor/echarts.min.js', { raw: true });
  assert.equal(plain.headers['content-encoding'], undefined);
  const gz = await c.req('GET', '/vendor/echarts.min.js', { raw: true, headers: { 'accept-encoding': 'gzip, deflate, br' } });
  assert.equal(gz.status, 200); assert.equal(gz.headers['content-encoding'], 'gzip'); assert.match(gz.headers.vary, /accept-encoding/i);
  assert.ok(+gz.headers['content-length'] < fs.statSync(pub('vendor/echarts.min.js')).size / 2, 'less than half the size');
  assert.ok(plain.headers.etag);
  const again = await c.req('GET', '/vendor/echarts.min.js', { raw: true, headers: { 'if-none-match': plain.headers.etag } });
  assert.equal(again.status, 304);
  const missing = await c.req('GET', '/vendor/nothing-here.js');
  assert.equal(missing.status, 404);
});
