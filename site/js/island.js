// Draws a utopia as an island. Everything drawn comes from the utopia's answers to the shared questions
// (schema/shared-questions.json). An unanswered question draws nothing distinctive; describe() says so.
// Structure carries meaning (boundaries, repetition, layout). Colour comes from CSS variables, so a theme can change it.
(function (root) {
  const SHARED = {};
  const ANYWHERE = 'anywhere, from a city to the open road';
  function answers(doc) {
    const out = {};
    for (const [slot, s] of Object.entries(doc.slots || {}))
      for (const d of s.decisions || []) {
        const q = SHARED[slot];
        if (q && d.question === q.question && d.parameter && q.options.includes(d.parameter.value))
          out[slot] = { index: q.options.indexOf(d.parameter.value), value: d.parameter.value, decision: d };
      }
    // A utopia for every kind of place has no single answer to the shared question, so it is drawn as a city with camps beyond it.
    if (!out.settlement) { const d = (doc.slots?.settlement?.decisions || []).find(x => x.parameter?.value === ANYWHERE); if (d) out.settlement = { index: 5, value: ANYWHERE, decision: d }; }
    return out;
  }
  function setQuestions(qs) { for (const q of qs) SHARED[q.slot] = q; }

  function rng(seed) {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  let uid = 0;
  const f = n => (Math.round(n * 10) / 10).toString();

  // What each answer looks like, in words. Used for the key beside the map and by screen readers.
  const SEEN = {
    membership_scale: ['a few houses', 'a small settlement', 'a good-sized settlement', 'many houses', 'houses by the hundred', 'an island filled to its shores'],
    settlement: ['houses scattered across the island', 'separate villages', 'one town with country around it', 'a dense, tall city', 'tents and wagons on a trail', 'a tall city, with camps and wagons beyond it'],
    property: ['hedged plots, every one different', 'one regular grid of identical plots, with flags', 'one open field with no boundaries', 'one fence and gate around the whole estate, with marker posts', 'open grassland with no fences', 'plots with the town\u2019s notice on each, and no fence'],
    allocation: ['striped market stalls', 'one large depot', 'an open hall with goods laid out', 'a storehouse with a queue', 'an open hall beside a market stall'],
    governance: ['a ring of seats in the open', 'an assembly hall with a flag', 'a tall tower', 'a palace', null, 'a few seats around a ballot urn'],
    kinship_care: [null, 'a small school', 'a children\u2019s house', 'a large children\u2019s house'],
    nature: ['deep forest', 'groves beside the fields', 'orchards in rows and no wild land'],
    mobility_outside: ['a harbour with boats leaving', 'a harbour behind a gatehouse', 'a high wall with towers along the coast'],
    meaning_culture: ['several different shrines', 'one temple with small shrines nearby', 'one great temple'],
  };
  const SLOTS = Object.keys(SEEN);

  function describe(doc) {
    const a = answers(doc);
    return SLOTS.map(slot => ({ slot, answer: a[slot] || null, sign: !a[slot] && doc.slots[slot]?.status === 'stated', seen: a[slot] ? SEEN[slot][a[slot].index] : null }));
  }

  function island(doc, opts = {}) {
    const a = answers(doc), seed = opts.seed || doc.id || 'x'; let R = rng(seed);
    const layer = name => { R = rng(seed + name); }; // each layer has its own dice, so changing one answer does not move the rest
    const ix = s => (a[s] ? a[s].index : -1);
    const own = ix('property'), place = ix('settlement'), size = ix('membership_scale'), wild = ix('nature');
    const W = 400, H = 300, P = (x, y) => [200 + x * 196, 150 + y * 128];
    const pt = (x, y) => P(x, y).map(f).join(' ');
    const base = [0.7, 0.78, 0.85, 0.91, 0.96, 1][size] || 0.86;
    const ph = [R() * 6.3, R() * 6.3, R() * 6.3];
    const coast = t => base * (0.9 + 0.055 * Math.sin(2 * t + ph[0]) + 0.04 * Math.sin(3 * t + ph[1]) + 0.025 * Math.sin(7 * t + ph[2]));
    const inside = (x, y, k = 0.93) => Math.hypot(x, y) < coast(Math.atan2(y, x)) * k;
    const poly = (k, dy = 0) => { let s = ''; for (let i = 0; i < 72; i++) { const t = (i / 72) * Math.PI * 2, r = coast(t) * k, p = P(r * Math.cos(t), r * Math.sin(t)); s += (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1] + dy); } return s + 'Z'; };
    const inWood = (x, y) => { const t = Math.atan2(y, x); return wild !== 2 && wild >= 0 && t > -2.75 && t < (wild === 0 ? -0.35 : -1.35) && Math.hypot(x, y) > (place === 3 ? 0.62 : place === 1 || place === 0 || place === 4 ? 0.36 : 0.5) * base; };
    const core = 0.25;

    const cid = 'c' + (++uid), ground = [`<clipPath id="${cid}"><path d="${poly(0.93)}"/></clipPath>`], things = []; // things: {y, slot, svg}
    const put = (slot, x, y, svg) => { const p = P(x, y); things.push({ y: p[1], slot, svg: `<g transform="translate(${f(p[0])} ${f(p[1])})">${svg}</g>` }); };

    // ---- where people live
    layer('homes');
    let houses = []; const n = [6, 14, 26, 40, 52, 62][size] || 26;
    const far = (x, y, d) => houses.every(h => Math.hypot(h[0] - x, h[1] - y) > d);
    const tryPut = (fn, count, d, k = 0.9) => { for (let i = 0; i < count * 40 && houses.length < count; i++) { const [x, y] = fn(); if (inside(x, y, k) && Math.hypot(x, y) > core && !inWood(x, y) && far(x, y, d)) houses.push([x, y]); } };
    const disc = (cx, cy, r) => () => { const t = R() * 6.283, q = Math.sqrt(R()) * r; return [cx + q * Math.cos(t), cy + q * Math.sin(t)]; };
    let villages = [], built = 0.44;
    if (place === 0) { tryPut(disc(0, 0, 1), Math.min(n, 34), 0.15); built = 0; }
    else if (place === 1) {
      villages = [[-0.6, 0.12], [0.58, 0.16], [0.05, 0.58], [0.45, -0.42]].map(([x, y]) => [x * base, y * base]).filter(([x, y]) => !inWood(x, y));
      const per = Math.max(2, Math.round(Math.min(n, 44) / villages.length));
      villages.forEach(([x, y], i) => tryPut(disc(x, y, 0.15), per * (i + 1), 0.062)); built = 0;
    } else if (place === 3) { built = 0.56; for (let y = -0.5; y <= 0.56; y += 0.15) for (let x = -0.57; x <= 0.57; x += 0.095) if (Math.hypot(x, y) < built && Math.hypot(x, y) > core && inside(x, y, 0.86)) houses.push([x, y]); }
    else if (place === 4) {
      built = 0; villages = [[-0.52, 0.2], [0.5, -0.1], [0.12, 0.6]].map(([x, y]) => [x * base, y * base]);
      villages.forEach(([x, y], i) => { const m = Math.min(4 + i * 2, 7); for (let k = 0; k < m; k++) { const t = (k / m) * 6.283; houses.push([x + 0.12 * Math.cos(t), y + 0.13 * Math.sin(t)]); } });
    } else if (place === 5) {
      built = 0; villages = [[0.6, 0.02], [0.2, 0.6]].map(([x, y]) => [x * base, y * base]);
      for (let y = -0.5; y <= 0.5; y += 0.15) for (let x = -0.68; x <= -0.05; x += 0.095) if (Math.hypot(x + 0.4, y + 0.08) < 0.36 && Math.hypot(x, y) > core && inside(x, y, 0.86)) houses.push([x, y, 'tall']);
      villages.forEach(([x, y], i) => { for (let k = 0; k < 4 + i; k++) { const t = (k / (4 + i)) * 6.283; houses.push([x + 0.12 * Math.cos(t), y + 0.13 * Math.sin(t), 'tent']); } });
    } else {
      const rings = n > 30 ? 3 : 2; built = 0.3 + rings * 0.085;
      for (let r = 0; r < rings; r++) { const q = 0.33 + r * 0.095, m = Math.round((n / rings) * (0.75 + r * 0.25)); for (let k = 0; k < m; k++) { const t = (k / m) * 6.283 + r * 0.2; if (inside(q * Math.cos(t), q * Math.sin(t), 0.9)) houses.push([q * Math.cos(t), q * Math.sin(t)]); } }
    }

    // ---- land: ownership is shown only by boundaries and repetition
    layer('land');
    const clear = (x, y) => Math.hypot(x, y) > Math.max(built, core) - 0.02 && villages.every(v => Math.hypot(v[0] - x, v[1] - y) > 0.14);
    const c = 0.2, fieldOK = (x, y) => inside(x, y, 0.93) && Math.hypot(x, y) > Math.max(built, core) + 0.07 && !inWood(x, y) && villages.every(v => Math.hypot(v[0] - x, v[1] - y) > 0.2);
    if (own === 2) {
      ground.push(`<path class="field" d="${poly(0.9)}"/>`);
      for (let i = 0; i < 60; i++) { const x = R() * 2 - 1, y = R() * 2 - 1; if (fieldOK(x, y) && far(x, y, 0.09)) put('property', x, y, '<path class="ink-fill" d="M-4 -4h6l2 -2 2 1-1 2v3h-1v3h-1.200v-3h-4v3h-1.200v-3z"/><path class="wool" d="M-4 -5h6v3h-6z"/>'); }
    } else if (own >= 0 && own !== 4) {
      const jit = own === 0 ? 0.075 : 0, V = {};
      const v = (i, j) => (V[i + ',' + j] ||= [i * c + (R() - 0.5) * 2 * jit, j * c + (R() - 0.5) * 2 * jit]);
      let id = 0;
      for (let j = -6; j < 6; j++) for (let i = -6; i < 6; i++) {
        const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], cx = (i + 0.5) * c, cy = (j + 0.5) * c;
        if (!q.some(p => inside(p[0], p[1], 0.93)) || q.every(p => !clear(p[0], p[1]))) continue;
        id++;
        const d = 'M' + q.map(p => pt(p[0], p[1])).join('L') + 'Z';
        if (own === 0) {
          const kind = Math.floor(R() * 4);
          ground.push(`<path class="plot plot-${kind}" d="${d}"/>`);
          const lerp = (p, r, t) => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t];
          if (kind < 3) { let s = ''; const m = 3 + kind; for (let k = 1; k < m; k++) { const e = kind === 1 ? [lerp(q[0], q[3], k / m), lerp(q[1], q[2], k / m)] : [lerp(q[0], q[1], k / m), lerp(q[3], q[2], k / m)]; s += 'M' + pt(...e[0]) + 'L' + pt(...e[1]); } ground.push(`<path class="furrow" d="${s}"/>`); }
          ground.push(`<path class="hedge" d="${d}"/>`);
          if (place < 3 && R() < 0.4 && fieldOK(cx, cy) && far(cx, cy, 0.1)) houses.push([cx, cy + 0.03]);
        } else if (own === 1) {
          let s = ''; for (let k = 1; k < 4; k++) s += 'M' + pt(q[0][0] + (c * k) / 4, q[0][1]) + 'L' + pt(q[3][0] + (c * k) / 4, q[3][1]);
          ground.push(`<path class="plot plot-0" d="${d}"/><path class="furrow" d="${s}"/><path class="gridline" d="${d}"/>`);
          if ((i + j) % 2 === 0 && fieldOK(cx, cy)) put('property', cx, cy + 0.03, '<path class="ink" d="M0 0V-15"/><path class="accent" d="M0 -15h9l-2.500 3 2.500 3h-9z"/>');
        } else {
          ground.push(`<path class="plot plot-0" d="${d}"/>`);
          if (fieldOK(cx, cy)) put('property', cx, cy + 0.02, `<path class="ink" d="M0 0V-7"/><path class="paper" d="M-5 -13h10v7h-10z"/><path class="ink" d="M-2.500 -9.500h5"/>`);
        }
      }
      const cut = ground.splice(1).join(''); ground.push(`<g clip-path="url(#${cid})">${cut}</g>`);
      if (own === 3) {
        ground.push(`<path class="fence" d="${poly(0.86)}"/><path class="fence-posts" d="${poly(0.86)}"/>`);
        const g = [0, 0.86 * coast(Math.PI / 2)]; put('property', g[0], g[1] + 0.02, '<path class="wall" d="M-13 0v-14h5v14zM8 0v-14h5v14z"/><path class="accent" d="M-15 -19h30v6h-30z"/>');
      }
    } else if (own === 4) {
      let s = ''; for (let i = 0; i < 70; i++) { const x = R() * 2 - 1, y = R() * 2 - 1; if (fieldOK(x, y)) { const p = P(x, y); s += `M${f(p[0] - 3)} ${f(p[1])}l1 -4M${f(p[0])} ${f(p[1])}v-5M${f(p[0] + 3)} ${f(p[1])}l-1 -4`; } }
      ground.push(`<path class="furrow" d="${s}"/>`);
    }

    // ---- cleared ground where people live, then paths
    layer('paths');
    const blob = (x, y, r, k) => { const p = P(x, y); ground.push(`<ellipse class="${k}" clip-path="url(#${cid})" cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(r * 196)}" ry="${f(r * 128)}"/>`); };
    if (own >= 0) { if (built) blob(0, 0, built + 0.02, 'cleared'); villages.forEach(v => blob(v[0], v[1], 0.2, 'cleared')); }
    const road = (x1, y1, x2, y2, cls = 'road') => { const m = [(x1 + x2) / 2 + (R() - 0.5) * 0.14, (y1 + y2) / 2 + (R() - 0.5) * 0.14]; ground.push(`<path class="${cls}" d="M${pt(x1, y1)}Q${pt(...m)} ${pt(x2, y2)}"/>`); };
    if (place === 4) villages.forEach((v, i) => road(v[0], v[1], ...villages[(i + 1) % 3], 'trail'));
    else villages.forEach(v => road(0, 0, v[0], v[1]));
    ground.push(`<ellipse class="square" cx="200" cy="154" rx="${f(core * 196)}" ry="${f(core * 128)}"/>`);

    // ---- houses
    layer('houses');
    const uniform = own === 1 || own === 3;
    for (const [x, y, kind = place === 3 ? 'tall' : place === 4 ? 'tent' : ''] of houses) {
      const s0 = kind === 'tall' ? 0.82 : 1; if (kind === 'tent') { put('settlement', x, y, '<path class="tent" d="M0 -15L9 0H-9z"/><path class="ink" d="M0 -15L0 0M-2 -18L0 -15L2 -18"/>'); continue; }
      const v = [R(), R(), R(), R()], w = (uniform ? 9 : 7 + v[0] * 5) * s0, tall = kind === 'tall' ? 12 + (uniform ? 4 : v[1] * 11) : uniform ? 7 : 5 + v[1] * 4, r = (uniform ? 5 : 4 + v[2] * 3) * s0;
      const roof = own === 0 || own === 4 || own === -1 ? Math.floor(v[3] * 3) : 0;
      put('settlement', x, y, `<path class="wall" d="M${f(-w / 2)} 0v${f(-tall)}h${f(w)}v${f(tall)}z"/><path class="roof roof-${roof}" d="M${f(-w / 2 - 1.5)} ${f(-tall)}L0 ${f(-tall - r)}L${f(w / 2 + 1.5)} ${f(-tall)}z"/>${kind === 'tall' ? `<path class="ink thin" d="M${f(-w / 4)} ${f(-tall + 4)}h${f(w / 2)}M${f(-w / 4)} ${f(-tall + 8)}h${f(w / 2)}"/>` : ''}`);
    }
    if (place >= 4) put('settlement', 0.3 * base, 0.32 * base, '<path class="wall" d="M-10 -11q10 -8 20 0v6h-20z"/><circle class="paper" cx="-6" cy="-3" r="3.500"/><circle class="paper" cx="6" cy="-3" r="3.500"/>');

    // ---- the middle: how goods move, who rules, who raises children, what people believe
    const G = ix('allocation');
    if (G === 0) put('allocation', -0.15, 0.09, [-13, 0, 13].map(x => `<path class="paper" d="M${x - 5} 0v-7h10v7z"/><path class="accent" d="M${x - 6} -7l2 -6h8l2 6z"/><path class="stripe" d="M${x - 2} -7l1 -6M${x + 2} -7l-1 -6"/>`).join(''));
    if (G === 1) put('allocation', -0.15, 0.09, '<path class="wall" d="M-17 0v-13h34v13z"/><path class="roof roof-0" d="M-19 -13h38l-4 -6h-30z"/><path class="ink-fill" d="M-13 0v-8h7v8zM-3.500 0v-8h7v8zM6 0v-8h7v8z"/>');
    if (G === 2) put('allocation', -0.15, 0.09, '<path class="roof roof-0" d="M-19 -13L0 -21L19 -13z"/><path class="ink" d="M-16 0v-13M-5 0v-13M5 0v-13M16 0v-13"/><path class="accent" d="M-14 -4h7v4h-7zM-3 -4h6v4h-6zM7 -4h7v4h-7z"/>');
    if (G === 3) put('allocation', -0.15, 0.09, '<path class="wall" d="M-18 0v-15h17v15z"/><path class="roof roof-0" d="M-20 -15h21l-4 -6h-13z"/><path class="ink-fill" d="M-12 0v-8h6v8z"/>' + [3, 8, 13, 18].map(x => `<circle class="ink-fill" cx="${x}" cy="-7" r="1.700"/><path class="ink-fill" d="M${x - 1.8} 0l.6 -5h2.400l.6 5z"/>`).join(''));
    if (G === 4) put('allocation', -0.15, 0.09, '<path class="roof roof-0" d="M-22 -13L-9 -21L4 -13z"/><path class="ink" d="M-19 0v-13M-9 0v-13M1 0v-13"/><path class="accent" d="M-17 -4h6v4h-6zM-7 -4h6v4h-6z"/><path class="paper" d="M9 0v-7h10v7z"/><path class="accent" d="M8 -7l2 -6h8l2 6z"/><path class="stripe" d="M12 -7l1 -6M16 -7l-1 -6"/>');
    const V = ix('governance');
    if (V === 0) put('governance', 0, -0.1, '<ellipse class="paper" cx="0" cy="-3" rx="16" ry="8"/>' + Array.from({ length: 11 }, (_, i) => { const t = (i / 11) * 6.283; return `<circle class="accent" cx="${f(16 * Math.cos(t))}" cy="${f(-3 + 8 * Math.sin(t))}" r="2.200"/>`; }).join(''));
    if (V === 1) put('governance', 0, -0.1, '<path class="wall" d="M-14 0v-11h28v11z"/><path class="roof roof-0" d="M-9 -11a9 9 0 0 1 18 0z"/><path class="ink" d="M-9 0v-11M-3 0v-11M3 0v-11M9 0v-11M0 -20v-11"/><path class="accent" d="M0 -31h9v5h-9z"/>');
    if (V === 2) put('governance', 0, -0.1, '<path class="wall" d="M-5 0l1.500 -34h7l1.500 34z"/><path class="roof roof-0" d="M-6 -34h12l-2 -5h-8z"/><circle class="accent" cx="0" cy="-42" r="3"/><path class="ink-fill" d="M-1.500 -26h3v5h-3zM-1.500 -15h3v5h-3z"/>');
    if (V === 3) put('governance', 0, -0.1, '<path class="wall" d="M-16 0v-17h6v5h20v-5h6v17zM-6 -12v-12h12v12z"/><path class="roof roof-0" d="M-18 -17l5 -9 5 9zM8 -17l5 -9 5 9zM-8 -24l8 -11 8 11z"/><path class="ink-fill" d="M-3 0v-6a3 3 0 0 1 6 0v6z"/>');
    if (V === 5) put('governance', 0, -0.1, Array.from({ length: 6 }, (_, i) => { const t = (i / 6) * 6.283; return `<circle class="paper" cx="${f(15 * Math.cos(t))}" cy="${f(-3 + 8 * Math.sin(t))}" r="2.600"/>`; }).join('') + '<path class="accent" d="M-6 -14q-3 9 2 14h8q5 -5 2 -14z"/><path class="ink" d="M-8 -14h16"/><path class="paper" d="M-2 -21h6v6h-6z"/>');
    const B = ix('meaning_culture');
    const shrine = [x => `<path class="wall" d="M${x - 4} 0v-7h8v7z"/><path class="roof roof-1" d="M${x - 4} -7a4 5 0 0 1 8 0z"/>`, x => `<path class="wall" d="M${x - 2.5} 0v-9h5v9z"/><path class="roof roof-0" d="M${x - 3.5} -9l3.500 -9 3.500 9z"/>`, x => `<path class="roof roof-2" d="M${x - 5} 0l5 -11 5 11z"/>`];
    if (B === 0) put('meaning_culture', 0.15, 0.09, shrine[0](-10) + shrine[1](0) + shrine[2](10));
    if (B === 1) put('meaning_culture', 0.15, 0.09, '<path class="wall" d="M-9 0v-9h16v9z"/><path class="roof roof-0" d="M-11 -9l10 -8 10 8z"/>' + shrine[0](14));
    if (B === 2) put('meaning_culture', 0.16, 0.09, '<path class="paper" d="M-19 0h38v-3h-38z"/><path class="wall" d="M-15 -3v-14h30v14z"/><path class="roof roof-0" d="M-18 -17L0 -31L18 -17z"/><path class="ink" d="M-10 -3v-14M-3.500 -3v-14M3.500 -3v-14M10 -3v-14"/><circle class="accent" cx="0" cy="-22" r="2.800"/>');
    const K = ix('kinship_care');
    if (K > 0) { const w = [0, 6, 12, 18][K]; put('kinship_care', 0, 0.2, `<path class="wall" d="M${-w} 0v-9h${2 * w}v9z"/><path class="roof roof-1" d="M${-w - 2} -9h${2 * w + 4}l-3 -5h${-2 * w + 2}z"/><path class="ink-fill" d="${Array.from({ length: K + 1 }, (_, i) => `M${f(-w + (2 * w * (i + 0.5)) / (K + 1) - 1.5)} 0v-5h3v5z`).join('')}"/>${K > 1 ? `<path class="ink" d="M${w + 4} 0l4 -8 4 8M${w + 8} -8v5"/>` : ''}`); }

    // ---- a signpost for each rule that no fixed drawing fits
    describe(doc).filter(x => x.sign).forEach((x, i) => { const t = 0.5 + i * 0.8, q = core + 0.045; put(x.slot, q * Math.cos(t), q * Math.sin(t), '<path class="ink" d="M0 0v-19"/><path class="accent" d="M-9 -19h15l4 4-4 4h-15z"/>'); });

    // ---- wild land
    layer('wild');
    const tree = (x, y, s, k) => put('nature', x, y, k ? `<path class="tree" d="M0 ${f(-17 * s)}L${f(6 * s)} ${f(-3 * s)}H${f(-6 * s)}z"/><path class="ink" d="M0 0V${f(-3 * s)}"/>` : `<path class="ink" d="M0 0V${f(-5 * s)}"/><circle class="tree" cx="0" cy="${f(-9 * s)}" r="${f(5.5 * s)}"/>`);
    if (wild === 0 || wild === 1) { const T = [], want = wild === 0 ? 90 : 26, gap = wild === 0 ? 0.075 : 0.085; for (let i = 0; i < 4000 && T.length < want; i++) { const x = R() * 2 - 1, y = R() * 2 - 1; if (inside(x, y, 0.92) && inWood(x, y) && T.every(t => Math.hypot(t[0] - x, t[1] - y) > gap)) { T.push([x, y]); tree(x, y, 0.8 + R() * 0.45, R() < 0.6); } } }
    if (wild === 2) for (let j = 0; j < 3; j++) for (let i = -4; i <= 4; i++) { const x = i * 0.085, y = -0.52 * base - j * 0.09; if (inside(x, y, 0.9) && Math.hypot(x, y) > built + 0.03) tree(x, y, 0.55, false); }

    // ---- coast: may people leave?
    const M = ix('mobility_outside'), th = 1.15, q = coast(th), hx = q * Math.cos(th), hy = q * Math.sin(th), [px, py] = P(hx, hy);
    let shore = '';
    const boat = (x, y, s = 1) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><path class="wall" d="M-9 0h18l-4 5h-10z"/><path class="ink" d="M0 0v-15"/><path class="paper" d="M1 -14l8 11h-8z"/></g>`;
    if (M === 0 || M === 1) shore += `<path class="jetty" d="M${f(px)} ${f(py - 6)}l14 22"/>`;
    if (M === 0) shore += `<path class="wake" d="M${f(px + 20)} ${f(py + 18)}q30 14 78 4M${f(px + 8)} ${f(py + 20)}q-30 14 -90 6"/>` + boat(px + 34, py + 12) + boat(px + 78, py + 8, 0.8) + boat(px - 34, py + 21, 0.9);
    if (M === 1) shore += `<path class="wall" d="M${f(px - 13)} ${f(py + 1)}v-15h7v15zM${f(px + 5)} ${f(py + 1)}v-15h7v15z"/><path class="barrier" d="M${f(px - 6)} ${f(py - 6)}h11"/>` + boat(px + 30, py + 14, 0.8);
    if (M === 2) shore += `<path class="seawall" d="${poly(0.99)}"/><path class="seawall-top" d="${poly(0.99)}"/>` + [0.4, 1.2, 2, 2.8, 3.7, 4.7, 5.7].map(t => { const k = coast(t) * 0.99, w = P(k * Math.cos(t), k * Math.sin(t)); return `<path class="wall" transform="translate(${f(w[0])} ${f(w[1] + 4)})" d="M-6 0v-15h2v2h2.600v-2h2.800v2h2.600v-2h2v15z"/>`; }).join('');

    // ---- assemble, back to front; group neighbours of one slot so they can be tapped
    things.sort((p, r) => p.y - r.y);
    const wrap = (slot, svg) => `<g data-slot="${slot}">${svg}</g>`;
    let body = ''; for (const t of things) body += wrap(t.slot, t.svg);
    const label = opts.label ? `role="img" aria-label="${opts.label.replace(/[&"<]/g, c2 => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' })[c2])}"` : 'aria-hidden="true"';
    return `<svg class="island" viewBox="0 6 ${W} ${H - 8}" ${label}>` +
      `<path class="shoal" d="${poly(1.1, 5)}"/><path class="shoal2" d="${poly(1.05, 4)}"/><path class="cliff" d="${poly(1, 7)}"/><path class="land" d="${poly(1)}"/>` +
      wrap('property', ground.join('')) + (M === 2 ? wrap('mobility_outside', shore) : '') + body + (M !== 2 && shore ? wrap('mobility_outside', shore) : '') + '</svg>';
  }
  root.Island = { draw: island, describe, answers, setQuestions, SLOTS };
})(typeof window !== 'undefined' ? window : globalThis);
