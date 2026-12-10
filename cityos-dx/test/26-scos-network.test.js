// SCOS network picture (our addition, not part of the two documents): the vendored Cytoscape.js file is served from
// our own address, unchanged, and the page wires the picture to the public link register.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { startCity } from './helpers.js';

const CYTOSCAPE_SHA256 = '01f8eb13651e2ab576d59b3757006707a916e460828707de37a34b40b7a0ff06'; // cytoscape@3.35.1 dist/cytoscape.min.js
const pub = f => new URL('../public/' + f, import.meta.url);
let c;
before(async () => { c = await startCity({ config: { cityProfile: 'kanpur' } }); });
after(async () => { await c.stop(); });

test('Cytoscape.js is served from our own address, unchanged, with its MIT licence', async () => {
  const r = await c.req('GET', '/vendor/cytoscape.min.js', { raw: true });
  assert.equal(r.status, 200); assert.match(r.headers['content-type'], /javascript/);
  assert.match(r.headers['content-security-policy'], /script-src 'self'/, 'no outside script hosts are allowed');
  const file = fs.readFileSync(pub('vendor/cytoscape.min.js'));
  assert.equal(crypto.createHash('sha256').update(file).digest('hex'), CYTOSCAPE_SHA256, 'the vendored file matches the recorded release');
  assert.match(fs.readFileSync(pub('vendor/LICENSE-cytoscape.txt'), 'utf8'), /Permission is hereby granted, free of charge/);
  assert.match(fs.readFileSync(pub('vendor/README.md'), 'utf8'), /3\.35\.1/);
});

test('the portal has the network picture, loads its script from our address only, and reads the public link register', async () => {
  const html = fs.readFileSync(pub('index.html'), 'utf8');
  assert.match(html, /id="scos-net"/); assert.match(html, /<script src="\/scos-net\.js" defer><\/script>/);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/, 'no script from another site');
  const js = fs.readFileSync(pub('scos-net.js'), 'utf8');
  assert.match(js, /'\/vendor\/cytoscape\.min\.js'/); assert.doesNotMatch(js, /https?:\/\//, 'nothing fetched from another site');
  assert.match(js, /C1/, 'the picture keeps the evidence-level warning');
  const links = await c.req('GET', '/scos/v1/links'); const svc = await c.req('GET', '/scos/v1/services');
  assert.equal(links.status, 200); assert.equal(links.body.length, 39);
  const codes = new Set(svc.body.map(s => s.code));
  assert.ok(links.body.every(l => codes.has(l.from) && codes.has(l.to)), 'every arrow joins two services the picture draws');
});
