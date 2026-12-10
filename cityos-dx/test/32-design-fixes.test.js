// Design critique fixes (our addition, Dec 2026): plain wording that an official reads first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const pub = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');

test('new page texts exist in English and Hindi', () => {
  const js = pub('portal.js');
  for (const k of ['aboutScosTitle', 'aboutScos', 'how5', 'navHistShort', 'ctaDeps']) {
    assert.strictEqual(js.split(`${k}: '`).length - 1, 2, `${k} should be in both languages`);
    assert.match(pub('index.html'), new RegExp(`data-i18n="${k}"`), `${k} used on the page`);
  }
});

test('About page says the 52 incidents are real and the rest is demo data', () => {
  const html = pub('index.html');
  assert.match(html, /The 52 past incidents are real events/);
  assert.doesNotMatch(html, /All data here is synthetic/);
});

test('map note leaves the map credit to the street map itself', () => {
  // The drawn backup map is not OpenStreetMap, so the note must not claim it; MapLibre shows the credit from the style.
  assert.doesNotMatch(pub('index.html'), /mapNote">Street map ©/);
  assert.doesNotMatch(pub('portal.js'), /mapNote: '(Street map ©|सड़क नक्शा ©)/);
  const style = JSON.parse(pub('map/styles/light-en.json'));
  assert.match(style.sources.protomaps.attribution, /OpenStreetMap/);
});

test('one wording for how incident summaries were made', () => {
  for (const f of ['portal.js', 'incident.js', 'info.html']) assert.doesNotMatch(pub(f), /automated tool|स्वचालित टूल/, f);
});
