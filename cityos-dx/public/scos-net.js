// SCOS research layer (our addition, not part of the two documents): the whole link register as one interactive
// network picture. Tap a service to light up everything it can affect, step by step, and the departments that own
// those services. Uses Cytoscape.js (MIT), copied into /vendor and loaded only when this part of the page is reached.
// Reads only the public /scos/v1 API. Nothing here is validated and nothing is sent to any department.
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = async u => { const r = await fetch(u, { credentials: 'omit' }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const T = {
    en: {
      title: 'The whole map: all {l} links in one picture',
      lead: 'Each circle is a city service and each arrow is a link coded from past incidents. Thicker arrows were seen in more incidents. Amber arrows pass work from one department to another. Grey diamonds are hazards such as rain.',
      how: 'Tap a service to light up everything it can affect, step by step. Drag to move, pinch or scroll to zoom.',
      choose: 'Or choose a service', all: 'Show the whole map', strong: 'Only links seen in 2 or more incidents',
      loading: 'Loading the network picture…', fail: 'The network picture could not be loaded. The lists above show the same links.',
      ifFails: 'If {s} fails', can: 'it can affect {n} services within {k} steps:', nothing: 'No link in the register starts from {s}.',
      step: 'Step {k}', owner: 'owned by', depts: 'Departments that may need to act: {list}.',
      note: 'A suggestion from past incidents only (evidence level C1), not a prediction. The control room decides.',
      hand: 'hand-over', legendSvc: 'city service', legendHaz: 'hazard', legendHand: 'hand-over between departments', legendSame: 'same department or hazard',
      pickFirst: 'Tap a service in the picture, or choose one from the list.', label: 'Network picture of the dependency links between city services',
    },
    hi: {
      title: 'पूरा नक्शा: सभी {l} कड़ियाँ एक चित्र में',
      lead: 'हर गोला शहर की एक सेवा है और हर तीर पिछली घटनाओं से दर्ज एक कड़ी है। मोटा तीर यानी ज़्यादा घटनाओं में देखी गई। नारंगी तीर एक विभाग से दूसरे विभाग तक काम पहुँचाते हैं। धूसर हीरे बारिश जैसे ख़तरे हैं।',
      how: 'कोई सेवा छुएँ और देखें कि वह एक-एक कदम में किन सेवाओं को प्रभावित कर सकती है। खींचकर हिलाएँ, ज़ूम के लिए पिंच या स्क्रॉल करें।',
      choose: 'या सेवा चुनें', all: 'पूरा नक्शा दिखाएँ', strong: 'सिर्फ़ 2 या अधिक घटनाओं में देखी गई कड़ियाँ',
      loading: 'नेटवर्क चित्र लोड हो रहा है…', fail: 'नेटवर्क चित्र लोड नहीं हो सका। ऊपर की सूचियाँ यही कड़ियाँ दिखाती हैं।',
      ifFails: 'अगर {s} विफल हो', can: 'तो यह {k} कदमों में {n} सेवाओं को प्रभावित कर सकती है:', nothing: '{s} से रजिस्टर में कोई कड़ी शुरू नहीं होती।',
      step: 'कदम {k}', owner: 'ज़िम्मेदार', depts: 'जिन विभागों को कार्रवाई करनी पड़ सकती है: {list}।',
      note: 'सिर्फ़ पिछली घटनाओं से बना सुझाव (साक्ष्य स्तर C1), भविष्यवाणी नहीं। फ़ैसला कंट्रोल रूम करता है।',
      hand: 'हैंड-ओवर', legendSvc: 'शहर की सेवा', legendHaz: 'ख़तरा', legendHand: 'एक विभाग से दूसरे तक', legendSame: 'वही विभाग या ख़तरा',
      pickFirst: 'चित्र में कोई सेवा छुएँ, या सूची से चुनें।', label: 'शहर की सेवाओं के बीच निर्भरता कड़ियों का नेटवर्क चित्र',
    },
  };
  const lang = () => (document.documentElement.lang === 'hi' ? 'hi' : 'en');
  const t = (k, v) => { let s = T[lang()][k] ?? T.en[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = s.split('{' + a + '}').join(b); return s; };
  const S = { about: null, services: [], links: [], cy: null, sel: null, strong: false };

  // Everything reachable from one service, step by step (breadth first), using the links currently shown.
  function reach(code) {
    const shown = S.links.filter(l => !S.strong || l.incidents >= 2), seen = new Set([code]), steps = [];
    let front = [code];
    while (front.length) {
      const next = [];
      for (const f of front) for (const l of shown) if (l.from === f && !seen.has(l.to)) { seen.add(l.to); next.push(l.to); }
      if (next.length) steps.push(next);
      front = next;
    }
    return steps;
  }
  const svc = c => S.services.find(s => s.code === c) || { code: c, name: c, owner: '' };

  function renderText() {
    $('#sn-title').textContent = t('title', { l: S.about.counts.links });
    $('#sn-lead').textContent = t('lead'); $('#sn-how').textContent = t('how');
    $('#sn-choose-l').textContent = t('choose'); $('#sn-all').textContent = t('all'); $('#sn-strong-l').textContent = t('strong');
    $('#sn-graph').setAttribute('aria-label', t('label'));
    $('#sn-legend').innerHTML = `<span><i class="sn-k svc"></i>${esc(t('legendSvc'))}</span><span><i class="sn-k haz"></i>${esc(t('legendHaz'))}</span><span><i class="sn-k hand"></i>${esc(t('legendHand'))}</span><span><i class="sn-k same"></i>${esc(t('legendSame'))}</span>`;
    const sel = $('#sn-choose');
    sel.innerHTML = `<option value="">—</option>` + S.services.filter(s => s.linksOut > 0).map(s => `<option value="${esc(s.code)}"${s.code === S.sel ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
    renderPanel();
  }

  function renderPanel() {
    const box = $('#sn-panel');
    if (!S.sel) { box.innerHTML = `<p class="muted">${esc(t('pickFirst'))}</p>`; return; }
    const s = svc(S.sel), steps = reach(S.sel), n = steps.reduce((a, x) => a + x.length, 0);
    if (!n) { box.innerHTML = `<p><b>${esc(t('nothing', { s: s.name }))}</b></p>`; return; }
    const depts = [...new Set(steps.flat().map(c => svc(c).owner).filter(o => o && !/no owner/i.test(o)).flatMap(o => o.split(/;\s*/)))];
    box.innerHTML = `<p class="sn-h">${esc(t('ifFails', { s: s.name }))}, ${esc(t('can', { n, k: steps.length }))}</p>
      <ol class="sn-steps">${steps.map((st, i) => `<li><b>${esc(t('step', { k: i + 1 }))}</b><ul>${st.map(c => { const x = svc(c); return `<li>${esc(x.name)}${x.owner ? ` <span class="muted small">(${esc(t('owner'))} ${esc(x.owner)})</span>` : ''}</li>`; }).join('')}</ul></li>`).join('')}</ol>
      ${depts.length ? `<p>${esc(t('depts', { list: depts.join(', ') }))}</p>` : ''}<p class="small muted">${esc(t('note'))}</p>`;
  }

  function highlight() {
    const cy = S.cy; if (!cy) return;
    cy.batch(() => {
      cy.elements().removeClass('faded hit start');
      cy.edges().forEach(e => e.toggleClass('weak', S.strong && e.data('n') < 2));
      if (!S.sel) return;
      const steps = reach(S.sel), on = new Set([S.sel, ...steps.flat()]);
      cy.nodes().forEach(n => n.addClass(on.has(n.id()) ? 'hit' : 'faded'));
      cy.$id(S.sel).addClass('start');
      cy.edges().forEach(e => e.addClass(on.has(e.data('source')) && on.has(e.data('target')) && !e.hasClass('weak') ? 'hit' : 'faded'));
    });
  }
  function select(code) { S.sel = code || null; const sel = $('#sn-choose'); if (sel) sel.value = S.sel || ''; highlight(); renderPanel(); }

  function css(name, fallback) { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fallback; }
  function draw() {
    const ink = css('--ink', '#1a1a1a'), panel = css('--panel', '#ffffff'), info = css('--info', '#2f6fb0'), warn = '#e8961f', line = css('--muted', '#8795a3');
    const hazards = S.services.filter(s => s.trigger).map(s => s.code);
    const elements = [
      ...S.services.map(s => ({ data: { id: s.code, label: s.name.split(/[\/(]/)[0].trim(), size: 26 + 4 * Math.sqrt(s.linksIn + s.linksOut) * 3, haz: s.trigger ? 1 : 0 } })),
      ...S.links.map(l => ({ data: { id: l.linkId, source: l.from, target: l.to, n: l.incidents, w: 1.5 + Math.min(7, l.incidents * 0.6), hand: l.crossBoundary ? 1 : 0 } })),
    ];
    S.cy = window.cytoscape({
      container: $('#sn-graph'), elements, wheelSensitivity: 0.3, minZoom: 0.3, maxZoom: 3, boxSelectionEnabled: false,
      layout: { name: 'breadthfirst', directed: true, roots: hazards, spacingFactor: 1.05, padding: 20, animate: false },
      style: [
        { selector: 'node', style: { width: 'data(size)', height: 'data(size)', 'background-color': info, 'border-width': 2, 'border-color': panel, label: 'data(label)', color: ink, 'font-size': 13, 'text-valign': 'bottom', 'text-margin-y': 4, 'text-wrap': 'wrap', 'text-max-width': 110, 'text-background-color': panel, 'text-background-opacity': 0.75, 'text-background-padding': 2 } },
        { selector: 'node[haz = 1]', style: { shape: 'diamond', 'background-color': line } },
        { selector: 'edge', style: { width: 'data(w)', 'line-color': line, 'target-arrow-color': line, 'target-arrow-shape': 'triangle', 'curve-style': 'bezier', opacity: 0.75, 'arrow-scale': 0.9 } },
        { selector: 'edge[hand = 1]', style: { 'line-color': warn, 'target-arrow-color': warn } },
        { selector: 'edge.weak', style: { opacity: 0.12 } },
        { selector: '.faded', style: { opacity: 0.12 } },
        { selector: 'node.hit', style: { 'border-color': warn, 'border-width': 3 } },
        { selector: 'node.start', style: { 'border-color': '#d93a2b', 'border-width': 5 } },
        { selector: 'edge.hit', style: { opacity: 1 } },
      ],
    });
    // Spread the layered picture a little with a force layout started from the layers (no random start, so the
    // picture is the same every time and edges between services of one layer no longer run behind the circles).
    S.cy.layout({ name: 'cose', randomize: false, animate: false, fit: true, padding: 20, nodeRepulsion: () => 12000, idealEdgeLength: () => 95, numIter: 1500 }).run();
    S.cy.on('tap', 'node', e => select(e.target.id()));
    S.cy.on('tap', e => { if (e.target === S.cy) select(null); });
    highlight();
  }

  function loadLib() {
    if (window.cytoscape) return Promise.resolve();
    // Cytoscape adds an inline <style> unless an element with this id exists; the content security policy would block
    // that style (and log an error). scos.css already gives the picture's box position: relative, which is all it sets.
    if (!document.getElementById('__________cytoscape_stylesheet')) { const m = document.createElement('meta'); m.id = '__________cytoscape_stylesheet'; document.head.append(m); }
    return new Promise((ok, bad) => { const s = document.createElement('script'); s.src = '/vendor/cytoscape.min.js'; s.onload = ok; s.onerror = bad; document.head.append(s); });
  }
  async function start() {
    $('#sn-graph').innerHTML = `<p class="muted sn-msg">${esc(t('loading'))}</p>`;
    try { await loadLib(); $('#sn-graph').innerHTML = ''; draw(); }
    catch { $('#sn-graph').innerHTML = `<p class="muted sn-msg">${esc(t('fail'))}</p>`; }
    const want = new URLSearchParams(location.search).get('net'); // a link such as /?net=PWR#deps opens with that service lit up
    if (want && S.services.some(x => x.code === want)) select(want);
  }

  async function init() {
    const root = $('#scos-net'); if (!root) return;
    try { S.about = await get('/scos/v1'); } catch { return; }
    if (!S.about.counts.links) return; // no SCOS register for this city
    [S.services, S.links] = await Promise.all([get('/scos/v1/services'), get('/scos/v1/links')]);
    root.hidden = false; renderText();
    $('#sn-choose').addEventListener('change', e => select(e.target.value));
    $('#sn-all').addEventListener('click', () => { select(null); S.cy?.fit(undefined, 20); });
    $('#sn-strong').addEventListener('change', e => { S.strong = e.target.checked; highlight(); renderPanel(); });
    new MutationObserver(renderText).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    // The library (about 440 KB) is fetched only when the picture comes near the screen.
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '300px' });
    io.observe($('#sn-graph'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
