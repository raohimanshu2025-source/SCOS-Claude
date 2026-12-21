// Control-room map (our addition): one screen with the city map, today's alerts, the sensors that raised them and
// the 52 past incidents, and for a picked alert or incident the SCOS "who acts next" order from the link register.
// Like city operations centres (Rio COR, India's ICCCs), the map is the shared picture and a side panel says what
// to do. Suggestions only: nothing is sent to any department. Street map when the server has one (MapLibre, same
// files as the portal); otherwise a simple drawn map of the demo zones. Everything comes from this site.
'use strict';
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const V = x => (x && typeof x === 'object' && 'value' in x ? x.value : x);
  const get = async u => { const r = await fetch(u, { credentials: 'same-origin' }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
  const soft = p => p.catch(() => null);

  // Which city service an alert starts from, for the SCOS trace. Alerts with no service in the register get none.
  const START = { Flood: 'DRN', 'Intelligent Transit': 'ROAD', Power: 'PWR', Water: 'WAT', Fire: 'FIRE' };
  const START_INC = [[/flood|water ?log|rain/i, 'RAIN'], [/fire/i, 'FIRE'], [/power/i, 'PWR'], [/pipe|water/i, 'WAT'], [/road|traffic/i, 'ROAD'], [/river/i, 'RIVER']];
  const COL = { red: '#e5484d', amber: '#f5a524', alert: '#3b82f6', inc: '#a78bfa', sensor: '#7c8a9a' };
  const ago = ts => { const m = Math.round((Date.now() - new Date(ts)) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const level = msg => (/^Red\b/.test(msg) ? 'red' : /^Amber\b/.test(msg) ? 'amber' : 'alert');

  const S = { el: null, ctx: null, info: null, zones: [], sensors: new Map(), incidents: [], alerts: [], pts: [], show: { alert: true, inc: true, sensor: true }, pick: null, map: null, lib: null, timer: null, feeds: [] };

  function centroid(z) { const c = z.boundary.coordinates[0]; const xs = c.map(p => p[0]), ys = c.map(p => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; }
  function placeAlert(a, k) {
    const id = (String(a.msg).match(/urn:[\w-]+:[\w-]+\/[\w.-]+/) || [])[0];
    if (id && S.sensors.has(id)) return { at: S.sensors.get(id).at, exact: true };
    const z = S.zones.find(z => z.wardId === a.ward); if (!z) return null;
    const c = centroid(z), r = 0.004 * (1 + (k % 5)), t = k * 2.4; // spread alerts of the same zone in a small ring
    return { at: [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)], exact: false };
  }
  function points() {
    const pts = [];
    const day = S.alerts.filter(a => Date.now() - new Date(a.ts) < 864e5), seen = {};
    // newest alert per place and message kind only, so a repeating alert is one point
    for (const a of day) {
      const key = (a.msg.match(/urn:\S+/) || [a.ward + a.source])[0]; if (seen[key]) continue; seen[key] = 1;
      const p = placeAlert(a, Object.keys(seen).length); if (!p) continue;
      pts.push({ id: 'a' + a.id, kind: 'alert', c: p.at, color: COL[level(a.msg)], ck: level(a.msg), size: level(a.msg) === 'red' ? 9 : 7, title: a.domain, ref: a });
    }
    for (const x of S.incidents) if (x.location?.coordinates) pts.push({ id: 'i' + x.incidentId, kind: 'inc', c: x.location.coordinates, color: COL.inc, ck: 'inc', size: 5, title: x.incidentId, ref: x });
    for (const [id, s] of S.sensors) pts.push({ id: 's' + id, kind: 'sensor', c: s.at, color: COL.sensor, ck: 'sensor', size: 4, title: s.name, ref: s });
    return pts;
  }
  const visible = () => S.pts.filter(p => S.show[p.kind]);

  // Colours are classes in app.css as well (no inline styles: the content security policy is 'self').
  // ---- drawn map (no street map file, or no WebGL) ----
  function svgMap(box) {
    const all = S.zones.flatMap(z => z.boundary.coordinates[0]); if (!all.length) { box.innerHTML = '<p class="hint">No zone map in this city.</p>'; return; }
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]), padX = (Math.max(...xs) - Math.min(...xs)) * 0.06, padY = (Math.max(...ys) - Math.min(...ys)) * 0.06;
    const w = Math.min(...xs) - padX, e = Math.max(...xs) + padX, s = Math.min(...ys) - padY, n = Math.max(...ys) + padY;
    const W = 1000, H = Math.round(W * (n - s) / ((e - w) * Math.cos(((s + n) / 2) * Math.PI / 180)));
    const X = x => ((x - w) / (e - w)) * W, Y = y => H - ((y - s) / (n - s)) * H;
    const zones = S.zones.map(z => { const c = z.boundary.coordinates[0], m = centroid(z); return `<path d="M${c.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('L')}Z" class="om-zone"/><text x="${X(m[0])}" y="${Y(m[1])}" class="om-zl">${esc(z.wardId)}</text>`; }).join('');
    const dots = visible().map(p => `<circle cx="${X(p.c[0]).toFixed(1)}" cy="${Y(p.c[1]).toFixed(1)}" r="${p.size * 1.3}" fill="${p.color}" class="om-pt om-${p.kind}${S.pick === p.id ? ' on' : ''}" data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(label(p))}"><title>${esc(label(p))}</title></circle>`).join('');
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="om-svg" role="img" aria-label="Control-room map of the demo zones">${zones}${dots}</svg><p class="om-note">Drawn map: the zones are a synthetic grid, not real boundaries. Points are approximate.</p>`;
    box.querySelectorAll('[data-id]').forEach(c => { c.onclick = () => pick(c.dataset.id); c.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(c.dataset.id); } }; });
  }
  const label = p => (p.kind === 'alert' ? `${p.ref.domain}: ${plainMsg(p.ref.msg)}` : p.kind === 'inc' ? `${p.ref.incidentId} ${p.ref.summary}` : `Sensor: ${p.ref.name}`);
  const plainMsg = t => String(t ?? '').replace(/urn:[\w-]+:([\w-]+\/[\w.-]+)/g, '$1');

  // ---- street map ----
  const fc = pts => ({ type: 'FeatureCollection', features: pts.map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p.c }, properties: { id: p.id, color: p.color, size: p.size, kind: p.kind, on: S.pick === p.id ? 1 : 0 } })) });
  async function streetMap(box) {
    if (!S.lib) {
      if (!document.querySelector('link[data-maplibre]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/vendor/maplibre/maplibre-gl.css'; l.dataset.maplibre = '1'; document.head.append(l); }
      S.lib = await import('/vendor/maplibre/maplibre-gl.mjs');
    }
    const dark = matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light';
    const style = JSON.parse((await (await fetch(`/map/styles/${dark ? 'dark' : 'light'}-en.json`)).text()).split('{origin}').join(location.origin));
    const el = document.createElement('div'); el.className = 'om-ml'; box.replaceChildren(el);
    const [w, s, e, n] = S.info.bounds;
    S.map = new S.lib.Map({ container: el, style, bounds: [[w, s], [e, n]], minZoom: Math.max(S.info.minZoom || 9, 9), maxZoom: 18, attributionControl: { compact: true }, dragRotate: false, cooperativeGestures: matchMedia('(pointer: coarse)').matches });
    S.map.addControl(new S.lib.NavigationControl({ showCompass: false }), 'top-right');
    S.map.getCanvas().setAttribute('aria-label', 'Control-room street map');
    S.map.on('load', () => {
      S.map.addSource('om-zones', { type: 'geojson', data: { type: 'FeatureCollection', features: S.zones.map(z => ({ type: 'Feature', geometry: z.boundary, properties: { name: z.wardId } })) } });
      S.map.addLayer({ id: 'om-zones', type: 'line', source: 'om-zones', paint: { 'line-color': '#7c8a9a', 'line-width': 1, 'line-dasharray': [3, 2] } });
      S.map.addSource('om-pts', { type: 'geojson', data: fc(visible()) });
      S.map.addLayer({ id: 'om-pts', type: 'circle', source: 'om-pts', paint: { 'circle-color': ['get', 'color'], 'circle-radius': ['+', ['get', 'size'], ['*', 4, ['get', 'on']]], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': ['+', 1, ['*', 2, ['get', 'on']]] } });
      S.map.on('click', 'om-pts', ev => { const f = ev.features?.[0]; if (f) pick(f.properties.id); });
      S.map.on('mouseenter', 'om-pts', () => { S.map.getCanvas().style.cursor = 'pointer'; });
      S.map.on('mouseleave', 'om-pts', () => { S.map.getCanvas().style.cursor = ''; });
    });
  }
  function redraw() {
    const box = S.el.querySelector('#om-map');
    if (S.map) { S.map.getSource('om-pts')?.setData(fc(visible())); return; }
    svgMap(box);
  }

  // ---- side panel ----
  function list() {
    const day = S.pts.filter(p => p.kind === 'alert').slice(0, 12);
    return day.length ? `<ul class="om-list">${day.map(p => `<li><button type="button" data-id="${esc(p.id)}" class="${S.pick === p.id ? 'on' : ''}"><i class="om-c-${p.ck}"></i><span><b>${esc(p.ref.domain)}</b> · ${esc(p.ref.ward || '')} · ${esc(ago(p.ref.ts))}<br>${esc(plainMsg(p.ref.msg))}</span></button></li>`).join('')}</ul>` : '<p class="hint">No alerts in the last 24 hours.</p>';
  }
  async function whoNext(start, title) {
    const csrf = S.ctx.csrf();
    const r = await fetch('/scos/v1/trace', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', ...(csrf ? { 'x-csrf-token': csrf } : {}) }, body: JSON.stringify({ start, steps: 2 }) });
    if (!r.ok) return '<p class="hint">SCOS could not trace this service.</p>';
    const t = await r.json(), L = new Map(t.links.map(l => [l.linkId, l]));
    const tag = c => (window.lifelines ? window.lifelines.tag(c) : '');
    const rows = t.actions.map(a => { const l = a.via ? L.get(a.via) : null; return `<li class="${l?.crossBoundary ? 'hand' : ''}"><b>${a.order}. ${esc(a.department)} ${tag(a.service)}</b><span>${esc(a.serviceName)}${l ? ` · via ${esc(l.linkId)}, seen in ${l.incidents} past incidents${l.crossBoundary ? ' · hand-over' : ''}` : ' · first failure'}</span></li>`; }).join('');
    return `<h4>${esc(title)}</h4><ol class="om-who">${rows}</ol><p class="hint">From ${t.incidents.length} past Kanpur incidents in the link register; links seen in 2 or more. Suggestions only: nothing is sent to any department; the control room decides. Research addition, not in the two documents.</p>`;
  }
  async function panel() {
    const box = S.el.querySelector('#om-side'), p = S.pts.find(x => x.id === S.pick);
    if (!p) { box.innerHTML = `<h3>Alerts in the last 24 hours</h3>${list()}<p class="hint">Pick an alert or a point on the map.</p>`; wireList(box); return; }
    const back = '<button type="button" class="btn sm" id="om-back">All alerts</button>';
    if (p.kind === 'alert') {
      const a = p.ref, start = START[a.domain];
      box.innerHTML = `${back}<h3>${esc(a.domain)} alert</h3><p class="om-msg"><i class="om-c-${p.ck}"></i>${esc(plainMsg(a.msg))}</p><p class="hint">${esc(a.ward || '')} · ${esc(S.ctx.ist(a.ts))} (${esc(ago(a.ts))}) · raised by ${esc(a.source)} · demo data</p><div id="om-who">${start ? '<p class="hint">Tracing…</p>' : '<p class="hint">The 52 past incidents have no links for this kind of alert, so SCOS has no suggestion. It follows only what was seen.</p>'}</div>${S.ctx.canScos ? '<button type="button" class="btn" id="om-scos">Open SCOS tasks</button>' : ''}`;
      if (start) box.querySelector('#om-who').innerHTML = await whoNext(start, 'If this spreads, who acts next (SCOS)');
    } else if (p.kind === 'inc') {
      const x = p.ref, start = (START_INC.find(([re]) => re.test(x.type)) || [])[1];
      box.innerHTML = `${back}<h3>${esc(x.incidentId)} · ${esc(x.type)}</h3><p>${esc(x.summary)}</p><p class="hint">${esc(x.date)} · ${esc(x.area || '')} · real event from news reports, place approximate</p><p><a class="btn" href="/incident.html?id=${encodeURIComponent(x.incidentId)}">Open the incident page</a></p><div id="om-who">${start ? '<p class="hint">Tracing…</p>' : ''}</div>`;
      if (start) box.querySelector('#om-who').innerHTML = await whoNext(start, `When ${x.type.toLowerCase()} starts, who usually acts next (SCOS)`);
    } else {
      const s = p.ref;
      box.innerHTML = `${back}<h3>${esc(s.name)}</h3><p class="hint">Sensor · ${esc(s.group)} · demo data</p><p>${esc(s.desc || '')}</p>`;
    }
    box.querySelector('#om-back').onclick = () => { S.pick = null; redraw(); panel(); };
    const sb = box.querySelector('#om-scos'); if (sb) sb.onclick = () => S.ctx.go('scos');
  }
  function wireList(box) { box.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => pick(b.dataset.id); }); }
  function pick(id) { S.pick = id; redraw(); panel(); const p = S.pts.find(x => x.id === id); if (p && S.map) S.map.easeTo({ center: p.c, zoom: Math.max(S.map.getZoom(), 13) }); }

  // Lifeline colours above the map (public/lifelines.js); display only.
  function lifelineStrip() { const b = S.el?.querySelector('#om-ll'); if (b && window.lifelines) b.innerHTML = window.lifelines.strip(window.lifelines.status(S.alerts, S.feeds)); }
  async function refresh() {
    if (!S.el?.isConnected) { clearInterval(S.timer); return; }
    const al = await soft(get('/cil/v1/alerts')); if (!al) return;
    S.alerts = al; S.pts = points(); redraw(); lifelineStrip(); if (!S.pick) panel();
    const n = S.el.querySelector('#om-count'); if (n) n.textContent = String(S.pts.filter(p => p.kind === 'alert').length);
  }

  window.opsMap = {
    // ctx: { ist(ts), csrf(), go(view), canScos }
    async render(el, ctx) {
      S.el = el; S.ctx = ctx; S.pick = null; S.map?.remove(); S.map = null; clearInterval(S.timer);
      const [api, cat, al] = await Promise.all([soft(get('/api')), get('/catalogue/v1/search?limit=500'), soft(get('/cil/v1/alerts'))]);
      const items = cat.results.filter(d => V(d.itemType) === 'resourceItem');
      const byGroup = g => items.find(i => i.id.split(':')[2]?.split('/')[0] === g && V(i.accessPolicyLabel) === 'public');
      S.sensors = new Map(items.filter(i => V(i.location)).map(i => { const l = V(i.location); return [i.id, { name: V(i.name), desc: V(i.itemDescription), group: i.id.split(':')[2].split('/')[0], at: l.geometry?.coordinates || l.coordinates }]; }).filter(([, s]) => Array.isArray(s.at)));
      const [zones, inc] = await Promise.all([byGroup('gis') ? soft(get('/resource/v1/search?id=' + encodeURIComponent(byGroup('gis').id))) : null, byGroup('incidents') ? soft(get('/resource/v1/search?id=' + encodeURIComponent(byGroup('incidents').id))) : null]);
      S.zones = (zones?.results || []).filter(z => z.boundary?.coordinates); S.incidents = inc?.results || []; S.alerts = al || [];
      S.info = api?.streetMap || null; S.pts = points();
      const n = k => S.pts.filter(p => p.kind === k).length;
      el.innerHTML = `<div class="view om"><div class="view-head"><h2>Control-room map <span class="pill demo">our addition</span></h2><p>One picture for the control room: today's alerts where they happened, the sensors, and the 52 past incidents. Pick an alert to see which departments acted next when the same failure happened before in Kanpur.</p></div>
        <div class="om-bar" role="group" aria-label="Layers">
          <label><input type="checkbox" data-k="alert" checked> <i class="om-c-red"></i> Alerts, last 24 h: <b id="om-count">${n('alert')}</b></label>
          <label><input type="checkbox" data-k="inc" checked> <i class="om-c-inc"></i> Past incidents, real (${n('inc')})</label>
          <label><input type="checkbox" data-k="sensor" checked> <i class="om-c-sensor"></i> Sensors, demo (${n('sensor')})</label>
          <span class="hint">Updates every minute.</span></div>
        <div id="om-ll"></div>
        <div class="om-grid"><div id="om-map" class="om-map"></div><aside id="om-side" class="om-side card" aria-live="polite"></aside></div></div>`;
      S.feeds = [...new Set(items.map(i => i.id.split(':')[2]?.split('/')[0]).filter(Boolean))]; lifelineStrip();
      el.querySelectorAll('.om-bar input').forEach(c => { c.onchange = () => { S.show[c.dataset.k] = c.checked; redraw(); }; });
      const box = el.querySelector('#om-map');
      if (S.info && window.WebGLRenderingContext) { try { await streetMap(box); } catch (e) { console.warn('Street map not available, using the drawn map:', e?.message || e); S.map?.remove(); S.map = null; svgMap(box); } } else svgMap(box);
      panel();
      S.timer = setInterval(refresh, 60000);
    },
  };
})();
