// The city map drawn as a real, zoomable street map (our addition). MapLibre GL JS (BSD-3) draws streets, water,
// buildings and place names from vector tiles that our own server reads out of one map file (src/ops/street-map.js,
// data © OpenStreetMap contributors through Protomaps). The demo points from portal.js are drawn on top.
// Everything comes from this site: the library, its worker, the styles, fonts and icons (CSP stays 'self').
// If the server has no map file, or the device cannot draw WebGL maps, portal.js keeps its simple drawn map.
'use strict';
(() => {
  const S = { lib: null, map: null, box: null, styleKey: '', pts: [], zones: [], marks: null, onPick: null, failed: false, fitted: false, markers: [] };
  const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const lang = () => (document.documentElement.lang === 'hi' ? 'hi' : 'en');
  const css = (n, f) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || f;
  const SHIFT = { wx: [0, -22], beds: [-16, 14], traffic: [16, -12] }; // keeps points at the same place apart, as on the drawn map

  async function loadLib() {
    if (S.lib) return S.lib;
    if (!document.querySelector('link[data-maplibre]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/vendor/maplibre/maplibre-gl.css'; l.dataset.maplibre = '1'; document.head.append(l); }
    S.lib = await import('/vendor/maplibre/maplibre-gl.mjs');
    return S.lib;
  }
  async function style() {
    const r = await fetch(`/map/styles/${theme()}-${lang()}.json`); if (!r.ok) throw new Error('style ' + r.status);
    return JSON.parse((await r.text()).split('{origin}').join(location.origin)); // the styles name only this site
  }
  // Point shapes as small single-colour pictures (circle, square, triangle, plus), coloured per point.
  function shapes(map) {
    const draw = (name, fn) => {
      if (map.hasImage(name)) return;
      const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#000'; g.beginPath(); fn(g); g.fill();
      map.addImage(name, g.getImageData(0, 0, 40, 40), { sdf: true, pixelRatio: 2 });
    };
    draw('c', g => g.arc(20, 20, 14, 0, 2 * Math.PI));
    draw('s', g => g.roundRect(7, 7, 26, 26, 4));
    draw('t', g => { g.moveTo(20, 5); g.lineTo(36, 34); g.lineTo(4, 34); g.closePath(); });
    draw('p', g => { g.rect(14, 4, 12, 32); g.rect(4, 14, 32, 12); });
  }
  const fc = features => ({ type: 'FeatureCollection', features });
  function pointData() {
    return fc(S.pts.map((p, i) => ({ type: 'Feature', id: i, geometry: { type: 'Point', coordinates: p.c }, properties: { kind: p.kind, shape: p.shape || 'c', fill: p.fill, size: p.r / 10, label: p.label || '', title: p.title } })));
  }
  function zoneData() {
    return fc(S.zones.filter(z => z.boundary?.coordinates).map(z => ({ type: 'Feature', geometry: z.boundary, properties: { name: String(z.wardId || z.zone || '') } })));
  }
  function addOverlay() {
    const map = S.map, ink = css('--ink', '#1a1a1a'), panel = css('--panel', '#ffffff');
    shapes(map);
    map.addSource('demo-zones', { type: 'geojson', data: zoneData() });
    map.addLayer({ id: 'demo-zones', type: 'line', source: 'demo-zones', paint: { 'line-color': theme() === 'dark' ? '#9fb3c8' : '#4a5d72', 'line-width': 1.2, 'line-dasharray': [3, 2], 'line-opacity': 0.8 } });
    map.addLayer({ id: 'demo-zones-l', type: 'symbol', source: 'demo-zones', layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'symbol-placement': 'point' }, paint: { 'text-color': ink, 'text-halo-color': panel, 'text-halo-width': 1.5, 'text-opacity': 0.75 } });
    map.addSource('demo-pts', { type: 'geojson', data: pointData() });
    for (const k of ['wx', 'beds', 'traffic', 'aq', 'bus']) {
      map.addLayer({ id: 'pts-' + k, type: 'symbol', source: 'demo-pts', filter: ['==', ['get', 'kind'], k],
        layout: { 'icon-image': ['get', 'shape'], 'icon-size': ['get', 'size'], 'icon-allow-overlap': true, 'icon-offset': (SHIFT[k] || [0, 0]).map(v => v * 2), 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'text-offset': [(SHIFT[k]?.[0] || 0) / 12 + 1.2, (SHIFT[k]?.[1] || 0) / 12], 'text-anchor': 'left', 'text-allow-overlap': true },
        paint: { 'icon-color': ['get', 'fill'], 'icon-halo-color': '#ffffff', 'icon-halo-width': 1.5, 'text-color': ink, 'text-halo-color': panel, 'text-halo-width': 1.5 } });
      map.on('click', 'pts-' + k, e => { const f = e.features?.[0]; if (f) S.onPick?.(f.properties.title); });
      map.on('mouseenter', 'pts-' + k, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'pts-' + k, () => { map.getCanvas().style.cursor = ''; });
    }
  }
  // Photo pins and a picked landmark (smart.js) as page elements on the map.
  function drawMarks() {
    for (const m of S.markers) m.remove(); S.markers = [];
    const marks = window.smartMarks?.(); if (!marks) return;
    for (const p of marks.photos) {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'ml-photo'; el.setAttribute('aria-label', p.label); el.title = p.label;
      el.onclick = e => { e.stopPropagation(); window.openPhoto?.(p.i); };
      S.markers.push(new S.lib.Marker({ element: el }).setLngLat(p.at).addTo(S.map));
    }
    if (marks.focus) {
      const el = document.createElement('div'); el.className = 'ml-focus'; el.textContent = marks.focus.label;
      S.markers.push(new S.lib.Marker({ element: el, anchor: 'bottom' }).setLngLat(marks.focus.at).addTo(S.map));
      S.map.easeTo({ center: marks.focus.at, zoom: Math.max(S.map.getZoom(), 14) });
    }
  }
  function fit() {
    const all = [...S.pts.map(p => p.c), ...S.zones.flatMap(z => z.boundary?.coordinates?.[0] || [])];
    if (!all.length || !S.map.getContainer().clientWidth) return; // fitted later, once the map page is shown
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    S.map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 24, animate: false });
    S.fitted = true;
  }
  async function create(box, info) {
    const lib = await loadLib();
    const el = document.createElement('div'); el.className = 'ml-map'; box.prepend(el);
    const [w, s, e, n] = info.bounds, padX = (e - w) * 0.2, padY = (n - s) * 0.2;
    S.styleKey = theme() + lang();
    S.map = new lib.Map({ container: el, style: await style(), minZoom: Math.max(info.minZoom, 9), maxZoom: 18, maxBounds: [[w - padX, s - padY], [e + padX, n + padY]],
      attributionControl: { compact: true }, cooperativeGestures: matchMedia('(pointer: coarse)').matches, dragRotate: false, pitchWithRotate: false, touchPitch: false });
    S.map.touchZoomRotate.disableRotation();
    S.map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
    S.map.getCanvas().setAttribute('aria-label', box.dataset.label || 'City map');
    S.map.on('style.load', () => { addOverlay(); drawMarks(); });
    fit(); // the constructor throws when the device cannot draw WebGL maps; tile errors later are only logged
  }

  window.streetMap = {
    // True when the server has a street map file and this device can draw it.
    wanted(D) { return !S.failed && !!D?.info?.streetMap && !!window.WebGLRenderingContext; },
    // box: the map box; pts: [{kind, c, r, fill, title, label, shape}]; zones: demo zone polygons.
    async draw(box, info, pts, zones, onPick) {
      S.pts = pts; S.zones = zones; S.onPick = onPick;
      try {
        if (!S.map || !box.contains(S.map.getContainer())) { S.map?.remove(); S.map = null; S.box = box; await create(box, info); return; }
        if (S.styleKey !== theme() + lang()) { S.styleKey = theme() + lang(); S.map.setStyle(await style()); return; } // overlay is added again on style.load
        S.map.resize(); // the map page may just have been shown
        S.map.getSource('demo-pts')?.setData(pointData()); S.map.getSource('demo-zones')?.setData(zoneData()); drawMarks();
        if (!S.fitted) fit();
      } catch (e) {
        console.warn('Street map not available on this device, using the drawn map:', e?.message || e);
        S.failed = true; S.map?.remove(); S.map = null; box.querySelector('.ml-map')?.remove(); window.renderMap?.();
      }
    },
  };
})();
