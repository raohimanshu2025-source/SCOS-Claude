// Charts with Apache ECharts (Apache-2.0), copied unchanged into /vendor and loaded only when a chart comes near the
// screen. Three uses:
//   1. SCOS research layer (our addition): which department hands work to which other department, from the link register.
//   2. Past incidents: how many incidents each month of the year, by type (news reports, not checked by hand).
//   3. Dashboards: the small trend lines become charts with times and values on hover or tap.
// Reads only data the page already shows (public APIs). Tooltips are drawn on the chart itself (richText), so nothing
// needs inline styles and the content security policy stays 'self'. If the library cannot load, the page keeps its
// simple pictures and lists.
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = async u => { const r = await fetch(u, { credentials: 'omit' }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const T = {
    en: {
      flowTitle: 'Hand-overs between departments',
      flowLead: 'Left: the department whose service failed first. Right: the department that had to act next. A wider band means the hand-over was seen in more incidents.',
      flowNote: 'Counted from the {n} hand-over links in the register (evidence level C1, news reports). One incident can add to more than one band. Not a prediction; the control room decides.',
      flowTable: 'Show as a table', from: 'Service failed (department)', to: 'Must act next (department)', times: 'Seen in incidents',
      flowLabel: 'Flow chart of hand-overs between departments', failed: 'failed', acts: 'acts',
      histTitle: 'When incidents happened: by month of the year',
      histNote: '{n} incidents from news reports, all years together. {r} of them happened in July, August or September (the monsoon).',
      histLabel: 'Bar chart of past incidents by month and type', incidents: 'incidents',
      loading: 'Loading the chart…', fail: 'The chart could not be loaded.',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      types: { Flood: 'Flood', Water: 'Water', Fire: 'Fire', Power: 'Power', Road: 'Road', Other: 'Other' },
    },
    hi: {
      flowTitle: 'विभागों के बीच हैंड-ओवर',
      flowLead: 'बाएँ: वह विभाग जिसकी सेवा पहले विफल हुई। दाएँ: वह विभाग जिसे आगे कार्रवाई करनी पड़ी। चौड़ी पट्टी यानी यह हैंड-ओवर ज़्यादा घटनाओं में देखा गया।',
      flowNote: 'रजिस्टर की {n} हैंड-ओवर कड़ियों से गिना गया (साक्ष्य स्तर C1, समाचार रिपोर्ट)। एक घटना एक से अधिक पट्टियों में गिनी जा सकती है। भविष्यवाणी नहीं; फ़ैसला कंट्रोल रूम करता है।',
      flowTable: 'तालिका के रूप में देखें', from: 'विफल सेवा (विभाग)', to: 'आगे कार्रवाई (विभाग)', times: 'घटनाओं में देखा गया',
      flowLabel: 'विभागों के बीच हैंड-ओवर का प्रवाह चार्ट', failed: 'विफल', acts: 'कार्रवाई',
      histTitle: 'घटनाएँ कब हुईं: साल के महीने अनुसार',
      histNote: 'समाचार रिपोर्टों से {n} घटनाएँ, सभी वर्ष एक साथ। इनमें से {r} जुलाई, अगस्त या सितंबर (मानसून) में हुईं।',
      histLabel: 'महीने और प्रकार अनुसार पिछली घटनाओं का बार चार्ट', incidents: 'घटनाएँ',
      loading: 'चार्ट लोड हो रहा है…', fail: 'चार्ट लोड नहीं हो सका।',
      months: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
      types: { Flood: 'बाढ़', Water: 'पानी', Fire: 'आग', Power: 'बिजली', Road: 'सड़क', Other: 'अन्य' },
    },
  };
  const lang = () => (document.documentElement.lang === 'hi' ? 'hi' : 'en');
  const t = (k, v) => { let s = T[lang()][k] ?? T.en[k] ?? k; if (v) for (const [a, b] of Object.entries(v)) s = String(s).split('{' + a + '}').join(b); return s; };
  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const theme = () => ({ ink: css('--ink', '#1a1a1a'), muted: css('--muted', '#5b6875'), line: css('--line', '#d9dee3'), panel: css('--panel', '#ffffff'), info: css('--info', '#2f6fb0') });
  const TYPES = [['Flood', '#2f7fc8'], ['Water', '#12a4b6'], ['Fire', '#d93a2b'], ['Power', '#e8961f'], ['Road', '#8e44ad'], ['Other', '#6b7785']]; // same colours as the incident chips
  const typeOf = x => (TYPES.find(([k]) => String(x.type).startsWith(k)) || TYPES[5])[0];

  // ---- loading the library once, only when needed ----
  let libP = null;
  const loadLib = () => libP || (libP = window.echarts ? Promise.resolve() : new Promise((ok, bad) => {
    const s = document.createElement('script'); s.src = '/vendor/echarts.min.js'; s.onload = ok; s.onerror = () => { libP = null; bad(); }; document.head.append(s);
  }));
  const charts = new Map(); // element -> chart
  function chartOn(el, option, desc) { // desc: what a screen reader says instead of the chart
    let c = charts.get(el);
    if (!c || c.isDisposed()) { c = window.echarts.init(el, null, { renderer: 'svg' }); charts.set(el, c); }
    c.setOption({ aria: { enabled: true, label: { description: desc } }, animation: !matchMedia('(prefers-reduced-motion: reduce)').matches, textStyle: { fontFamily: 'inherit' }, ...option }, true);
    return c;
  }
  function sweep() { for (const [el, c] of charts) if (!el.isConnected) { c.dispose(); charts.delete(el); } } // the dashboard is redrawn every minute
  addEventListener('resize', () => { for (const c of charts.values()) c.resize(); });
  // Draw when near the screen; redraw on language or theme change.
  function whenVisible(el, draw) {
    const go = () => loadLib().then(draw, () => { el.innerHTML = `<p class="muted small">${esc(t('fail'))}</p>`; });
    if (!('IntersectionObserver' in window)) return go();
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '300px' });
    io.observe(el);
  }
  const tip = th => ({ renderMode: 'richText', backgroundColor: th.panel, borderColor: th.line, textStyle: { color: th.ink } });

  // ---- 1. Hand-overs between departments (SCOS research layer) ----
  const F = { links: null, drawn: false };
  const dept = o => String(o || '').split(';')[0].trim();
  function flowRows() {
    const m = new Map();
    for (const l of F.links.filter(x => x.crossBoundary)) {
      const a = dept(l.ownerFrom), b = dept(l.ownerTo); if (!a || !b || a === b) continue;
      const k = a + '\u0000' + b; m.set(k, (m.get(k) || 0) + l.incidents);
    }
    return [...m].map(([k, v]) => { const [a, b] = k.split('\u0000'); return { a, b, v }; }).sort((x, y) => y.v - x.v);
  }
  function renderFlowText() {
    const rows = flowRows(), n = F.links.filter(x => x.crossBoundary).length;
    $('#sf-title').textContent = t('flowTitle'); $('#sf-lead').textContent = t('flowLead'); $('#sf-note').textContent = t('flowNote', { n });
    $('#sf-chart').setAttribute('aria-label', t('flowLabel'));
    $('#sf-table').innerHTML = `<summary>${esc(t('flowTable'))}</summary><div class="tbl-wrap"><table class="tbl"><tr><th>${esc(t('from'))}</th><th>${esc(t('to'))}</th><th>${esc(t('times'))}</th></tr>${rows.map(r => `<tr><td>${esc(r.a)}</td><td>${esc(r.b)}</td><td class="n">${r.v}</td></tr>`).join('')}</table></div>`;
  }
  function drawFlow() {
    const el = $('#sf-chart'), th = theme(), rows = flowRows(), L = ' (' + t('failed') + ')', R = ' (' + t('acts') + ')';
    const names = [...new Set(rows.map(r => r.a + L)), ...new Set(rows.map(r => r.b + R))];
    el.style.height = Math.max(320, 30 * Math.max(new Set(rows.map(r => r.a)).size, new Set(rows.map(r => r.b)).size)) + 'px';
    chartOn(el, {
      tooltip: { trigger: 'item', ...tip(th), formatter: p => (p.dataType === 'edge' ? `${p.data.source.slice(0, -L.length)} → ${p.data.target.slice(0, -R.length)}: ${p.data.value}` : `${p.name}: ${p.value}`) },
      series: [{
        type: 'sankey', left: 8, right: 8, top: 8, bottom: 8, nodeWidth: 14, nodeGap: 10, nodeAlign: 'justify', layoutIterations: 64, draggable: false,
        emphasis: { focus: 'adjacency' },
        data: names.map(n => ({ name: n, itemStyle: { color: n.endsWith(L) ? th.info : '#e8961f', borderWidth: 0 } })),
        links: rows.map(r => ({ source: r.a + L, target: r.b + R, value: r.v })),
        lineStyle: { color: 'source', opacity: 0.35, curveness: 0.5 },
        label: { color: th.ink, fontSize: 12, formatter: p => p.name.replace(L, '').replace(R, '') },
        levels: [{ depth: 0, label: { position: 'right' } }, { depth: 1, label: { position: 'left' } }],
      }],
    }, t('flowTitle') + ': ' + rows.map(r => `${r.a} → ${r.b} (${r.v})`).join('; ') + '.');
    F.drawn = true;
  }
  async function initFlow() {
    const root = $('#scos-flow'); if (!root) return;
    try { const about = await get('/scos/v1'); if (!about.counts?.crossBoundary) return; F.links = await get('/scos/v1/links'); F.links = F.links.results || F.links; } catch { return; }
    if (!flowRows().length) return;
    root.hidden = false; renderFlowText();
    $('#sf-chart').innerHTML = `<p class="muted small sn-msg">${esc(t('loading'))}</p>`;
    whenVisible($('#sf-chart'), () => { $('#sf-chart').innerHTML = ''; drawFlow(); });
  }

  // ---- 2. Past incidents by month of the year ----
  const H = { inc: null, drawn: false };
  function renderHistText() {
    $('#hc-title').textContent = t('histTitle'); $('#hc-note').textContent = t('histNote', { n: H.inc.length, r: H.inc.filter(x => /^\d{4}-0[789]/.test(String(x.date))).length });
    $('#hc-chart').setAttribute('aria-label', t('histLabel'));
  }
  function drawHist() {
    const th = theme(), dated = H.inc.filter(x => /^\d{4}-\d{2}/.test(String(x.date)));
    const per = TYPES.map(([k]) => Array.from({ length: 12 }, (_, m) => dated.filter(x => typeOf(x) === k && +String(x.date).slice(5, 7) === m + 1).length));
    chartOn($('#hc-chart'), {
      color: TYPES.map(x => x[1]),
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...tip(th) },
      legend: { top: 0, textStyle: { color: th.ink }, itemWidth: 14, itemHeight: 10 },
      grid: { left: 36, right: 12, top: 40, bottom: 28 },
      xAxis: { type: 'category', data: t('months'), axisLabel: { color: th.muted }, axisLine: { lineStyle: { color: th.line } } },
      yAxis: { type: 'value', minInterval: 1, name: t('incidents'), nameTextStyle: { color: th.muted, align: 'left' }, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.line } } },
      series: TYPES.map(([k], i) => ({ name: T[lang()].types[k], type: 'bar', stack: 'all', data: per[i], barMaxWidth: 34 })).filter(s => s.data.some(Boolean)),
    }, t('histTitle') + ': ' + t('months').map((m, i) => `${m} ${per.reduce((a, x) => a + x[i], 0)}`).join(', ') + '.');
    H.drawn = true;
  }
  function onHistory(incidents) {
    const root = $('#hist-chart'); if (!root || !incidents?.length) return;
    const first = !H.inc; H.inc = incidents; root.hidden = false; renderHistText();
    if (first) { $('#hc-chart').innerHTML = `<p class="muted small sn-msg">${esc(t('loading'))}</p>`; whenVisible($('#hc-chart'), () => { $('#hc-chart').innerHTML = ''; drawHist(); }); }
    else if (H.drawn) drawHist();
  }

  // ---- 3. Dashboard trend lines ----
  // portal.js draws each trend as a small picture with its numbers in data-vals; once the library is here, each
  // picture is swapped for a chart that shows the time and value under the finger or mouse.
  function upgradeSparks() {
    sweep();
    const svgs = [...document.querySelectorAll('svg.spark[data-vals]')]; if (!svgs.length) return;
    const draw = () => {
      const th = theme();
      for (const svg of svgs) {
        if (!svg.isConnected) continue;
        let vals, labels; try { vals = JSON.parse(svg.dataset.vals); labels = JSON.parse(svg.dataset.labels || '[]'); } catch { continue; }
        const unit = svg.dataset.unit || '', el = document.createElement('div');
        el.className = 'spark-chart'; el.setAttribute('role', 'img');
        svg.replaceWith(el);
        chartOn(el, {
          grid: { left: 34, right: 8, top: 8, bottom: 22 },
          tooltip: { trigger: 'axis', ...tip(th), valueFormatter: v => (Number.isFinite(v) ? (Math.round(v * 10) / 10) + (unit ? ' ' + unit : '') : '–') },
          xAxis: { type: 'category', boundaryGap: false, data: labels.length === vals.length ? labels : vals.map((_, i) => String(i + 1)), axisLabel: { color: th.muted, fontSize: 10, hideOverlap: true }, axisLine: { lineStyle: { color: th.line } }, axisTick: { show: false } },
          yAxis: { type: 'value', scale: true, splitNumber: 2, axisLabel: { color: th.muted, fontSize: 10 }, splitLine: { lineStyle: { color: th.line } } },
          series: [{ type: 'line', data: vals, smooth: true, showSymbol: false, lineStyle: { color: th.info, width: 2 }, itemStyle: { color: th.info }, areaStyle: { color: th.info, opacity: 0.12 } }],
        }, svg.getAttribute('aria-label') || '');
      }
    };
    if (window.echarts) return draw();
    const dash = $('#dashgrid') || svgs[0];
    whenVisible(dash, draw);
  }

  // ---- wiring ----
  let pending = false;
  addEventListener('portal:render', e => { // sent by portal.js each time it draws the page (first load, every minute, language change)
    onHistory(e.detail?.incidents);
    if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; upgradeSparks(); }); }
  });
  const redraw = () => { if (F.links) renderFlowText(); if (F.drawn) drawFlow(); if (H.inc) renderHistText(); if (H.drawn) drawHist(); };
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-theme', 'data-contrast'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initFlow); else initFlow();
})();
