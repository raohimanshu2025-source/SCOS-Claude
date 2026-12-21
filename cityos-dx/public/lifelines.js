// City lifelines (display only; our addition). Groups the city services of the SCOS link register into the eight
// community lifelines used by FEMA (Community Lifelines; Water Systems added in 2023) and colours each one from
// today's alerts: grey = no information, red = broken and no fix yet, yellow = affected, being watched or fixed,
// green = reporting and no alert. This only changes how things are shown. The SCOS method, the 52 incidents, the
// 39 links and the trace are unchanged. With demo data the colours come from demo alerts, not from any assessment.
'use strict';
(() => {
  const LIFELINES = [
    { id: 'safety', name: 'Safety and security', hi: 'सुरक्षा', services: ['FIRE', 'ORDER', 'EMS', 'BLD', 'EDU'] },
    { id: 'food', name: 'Food, water to drink, shelter', hi: 'भोजन, पानी, आश्रय', services: ['IND'] },
    { id: 'health', name: 'Health and medical', hi: 'स्वास्थ्य', services: ['HOSP'] },
    { id: 'energy', name: 'Energy (power and fuel)', hi: 'ऊर्जा', services: ['PWR'] },
    { id: 'comms', name: 'Communications', hi: 'संचार', services: [] },
    { id: 'transport', name: 'Transportation', hi: 'परिवहन', services: ['ROAD', 'RAIL'] },
    { id: 'hazmat', name: 'Hazardous materials', hi: 'ख़तरनाक पदार्थ', services: [] },
    { id: 'water', name: 'Water systems', hi: 'जल व्यवस्था', services: ['WAT', 'DRN', 'SEW'] },
  ];
  // Hazards start failures; they are not lifelines.
  const HAZARDS = ['RAIN', 'RIVER', 'HEAT', 'WORKS'];
  // Which lifeline an alert belongs to (by the alert's domain), and which data feeds show a lifeline is reporting.
  const ALERT_LIFELINE = { Flood: 'water', 'Intelligent Transit': 'transport', 'Air Quality': 'hazmat', Power: 'energy', Water: 'water', Fire: 'safety', Health: 'health' };
  const FEED_LIFELINE = { drains: 'water', pumps: 'water', floodalert: 'water', water: 'water', feeders: 'energy', outages: 'energy', junctions: 'transport', itms: 'transport', roadworks: 'transport', railtt: 'transport', stops: 'transport', beds: 'health', occupancy: 'health', firecalls: 'safety', aqm: 'hazmat' };
  const ofService = code => LIFELINES.find(l => l.services.includes(code)) || null;

  // alerts: [{domain, msg, ts}]; feeds: catalogue group names that exist in this city; now: ms
  function status(alerts, feeds, now = Date.now()) {
    const day = (alerts || []).filter(a => now - new Date(a.ts) < 864e5);
    const has = new Set((feeds || []).map(g => FEED_LIFELINE[g]).filter(Boolean));
    return LIFELINES.map(l => {
      const mine = day.filter(a => ALERT_LIFELINE[a.domain] === l.id);
      const red = mine.filter(a => /^Red\b/.test(a.msg)).length;
      const s = red ? 'red' : mine.length ? 'yellow' : has.has(l.id) ? 'green' : 'grey';
      const why = s === 'red' ? `${red} red alert${red > 1 ? 's' : ''} in the last 24 hours`
        : s === 'yellow' ? `${mine.length} alert${mine.length > 1 ? 's' : ''} in the last 24 hours, none red`
          : s === 'green' ? 'data coming in, no alert in the last 24 hours' : 'no data feed in this city yet';
      return { ...l, status: s, why, alerts: mine.length };
    });
  }
  const WORD = { grey: 'unknown', red: 'broken', yellow: 'affected', green: 'OK' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function strip(list) {
    return `<div class="ll-strip" role="list" aria-label="City lifelines">${list.map(l => `<div class="ll ll-${l.status}" role="listitem" title="${esc(l.why)}"><b>${esc(l.name)}</b><span>${WORD[l.status]}</span><small>${esc(l.why)}</small></div>`).join('')}</div>
      <p class="hint ll-note">Lifeline colours follow FEMA's community lifelines: grey unknown, red broken, yellow affected, green OK. Display only, from today's demo alerts; it changes nothing in the SCOS method or links.</p>`;
  }
  const tag = code => { const l = ofService(code); return l ? `<span class="ll-tag">${esc(l.name)}</span>` : HAZARDS.includes(code) ? '<span class="ll-tag hz">hazard</span>' : ''; };

  window.lifelines = { LIFELINES, HAZARDS, ALERT_LIFELINE, FEED_LIFELINE, ofService, status, strip, tag };
})();
