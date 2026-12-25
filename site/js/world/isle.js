// Turns a utopia into a 3D island. The layout follows the same answers, with the same meanings, as the flat drawing in island.js.
(function () {
  const T = window.THREE, K = window.WorldKit; if (!T) return;
  const S = 10; // island radius in world units
  const rng = seed => { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const CORE = 0.25;

  // works: how it treats technology, as an index into K.works, where known.
  // detail: 1 for the island being visited, 0.5 for one seen from the sea, 0 for the same on a phone.
  // hours: the length of a working day, if the utopia gives one. before: the island this one replaces, so only what changed rises again.
  function build(doc, { seed, hours, detail = 1, before = null, works = -1 }) {
    const a = window.Island.answers(doc), ix = s => (a[s] ? a[s].index : -1), st = K.styleOf(seed);
    let R = rng(seed); const layer = n => (R = rng(seed + n));
    const own = ix('property'), place = ix('settlement'), size = ix('membership_scale'), wild = ix('nature'), travel = ix('mobility_outside');
    const base = [0.7, 0.78, 0.85, 0.91, 0.96, 1][size] || 0.86, ph = [R() * 6.3, R() * 6.3, R() * 6.3];
    const coast = t => base * (0.9 + 0.055 * Math.sin(2 * t + ph[0]) + 0.04 * Math.sin(3 * t + ph[1]) + 0.025 * Math.sin(7 * t + ph[2]));
    const inside = (x, y, k = 0.93) => Math.hypot(x, y) < coast(Math.atan2(y, x)) * k;
    const inWood = (x, y) => { const t = Math.atan2(y, x); return wild !== 2 && wild >= 0 && t > -2.75 && t < (wild === 0 ? -0.35 : -1.35) && Math.hypot(x, y) > (place === 3 ? 0.62 : place === 1 || place === 0 || place === 4 ? 0.36 : 0.5) * base; };
    const far = (list, x, y, d) => list.every(h => Math.hypot(h[0] - x, h[1] - y) > d);

    // ---- the shape of the ground
    const hx = Math.cos(1.15), hy = Math.sin(1.15);
    const height = (x, y) => {
      const t = Math.atan2(y, x), r = Math.hypot(x, y), q = r / coast(t), cliff = smooth(-0.1, 0.5, Math.sin(t * 2 + ph[1]) * 0.6 - y * 0.9 / base) * (1 - smooth(0.8, 0.98, (x * hx + y * hy) / (r || 1)));
      let h = 0.62 + 0.1 * Math.sin(x * 5 + ph[0]) * Math.cos(y * 4 + ph[2]) * smooth(0.45, 0.8, r);
      const back = smooth(0.42, 0.75, r / base) * smooth(0.1, 0.75, -y / (r || 1)); // hills behind the town, where the wild land is
      h += back * (wild === 0 ? 2.3 : wild === 1 ? 1.2 : 0.35) * (0.75 + 0.35 * Math.sin(x * 9 + ph[2]) + 0.18 * Math.sin(x * 21 + y * 13)) * (1 - smooth(0.86, 1, q) * 0.45);
      const edge = q < 0.8 ? 1 : 1 - (cliff * smooth(0.955, 1.02, q) + (1 - cliff) * smooth(0.8, 1.04, q));
      return h * edge - (1 - edge) * (q > 1 ? 0.35 + (q - 1) * 6 : 0.12) ;
    };
    const Y = (x, y) => height(x, y);

    // ---- where people live (the same rules as the flat drawing)
    layer('homes'); let houses = []; const n = [6, 14, 26, 40, 52, 62][size] || 26;
    const tryPut = (fn, count, d, k = 0.86) => { for (let i = 0; i < count * 40 && houses.length < count; i++) { const [x, y] = fn(); if (inside(x, y, k) && Math.hypot(x, y) > CORE + 0.03 && !inWood(x, y) && far(houses, x, y, d)) houses.push([x, y]); } };
    const disc = (cx, cy, r) => () => { const t = R() * 6.283, q = Math.sqrt(R()) * r; return [cx + q * Math.cos(t), cy + q * Math.sin(t)]; };
    let villages = [], built = 0.44;
    if (place === 0) { tryPut(disc(0, 0, 1), Math.min(n, 34), 0.13); built = 0; }
    else if (place === 1) { villages = [[-0.58, 0.12], [0.56, 0.16], [0.05, 0.56], [0.45, -0.42]].map(([x, y]) => [x * base, y * base]).filter(([x, y]) => !inWood(x, y)); const per = Math.max(2, Math.round(Math.min(n, 44) / villages.length)); villages.forEach(([x, y], i) => tryPut(disc(x, y, 0.16), per * (i + 1), 0.066)); built = 0; }
    else if (place === 3) { built = 0.58; for (let r = 0; r < 4; r++) { const q = 0.32 + r * 0.075, m = Math.round(20 + r * 5); for (let k = 0; k < m; k++) { const t = (k / m) * 6.283 + r * 0.1; if (k % 5 !== 4 && inside(q * Math.cos(t), q * Math.sin(t), 0.84)) houses.push([q * Math.cos(t), q * Math.sin(t), t]); } } }
    else if (place === 4) { built = 0; villages = [[-0.52, 0.2], [0.5, -0.1], [0.12, 0.55]].map(([x, y]) => [x * base, y * base]); villages.forEach(([x, y], i) => { const m = Math.min(4 + i * 2, 7); for (let k = 0; k < m; k++) { const t = (k / m) * 6.283; houses.push([x + 0.12 * Math.cos(t), y + 0.12 * Math.sin(t)]); } }); }
    else if (place === 5) { built = 0; villages = [[0.6, 0.02], [0.2, 0.58]].map(([x, y]) => [x * base, y * base]); for (let r = 0; r < 4; r++) { const q = 0.32 + r * 0.085, m = Math.round(20 + r * 5); for (let k = 0; k < m; k++) { const t = (k / m) * 6.283 + r * 0.1; if (t > 2.5 && t < 4.9 && k % 5 !== 4 && inside(q * Math.cos(t), q * Math.sin(t), 0.84)) houses.push([q * Math.cos(t), q * Math.sin(t), t, 'tall']); } } villages.forEach(([x, y], i) => { for (let k = 0; k < 4 + i; k++) { const t = (k / (4 + i)) * 6.283; houses.push([x + 0.12 * Math.cos(t), y + 0.12 * Math.sin(t), undefined, 'tent']); } }); }
    else { const rings = n > 30 ? 3 : 2; built = 0.32 + rings * 0.085; for (let r = 0; r < rings; r++) { const q = 0.33 + r * 0.09, m = Math.round((n / rings) * (0.75 + r * 0.25)); for (let k = 0; k < m; k++) { const t = (k / m) * 6.283 + r * 0.2; if (inside(q * Math.cos(t), q * Math.sin(t), 0.86)) houses.push([q * Math.cos(t), q * Math.sin(t), t]); } } }
    // the clearest spot between the town and the shore, for the building that shows its technology
    let shop = null; if (K.works[works]) for (let i = 0; i < 40; i++) { const t = (i / 40) * 6.283, x = Math.cos(t) * 0.68 * base, y = Math.sin(t) * 0.68 * base; if (inWood(x, y) || y < -0.25 || Math.abs(t - 1.15) < 0.4) continue; const d = Math.min(...houses.map(h => Math.hypot(h[0] - x, h[1] - y)), 0.4) + (y > 0 ? 0.03 : 0); if (!shop || d > shop[2]) shop = [x, y, d]; }
    const clear = (x, y, g = 0) => (!shop || Math.hypot(shop[0] - x, shop[1] - y) > 0.16 + g) && Math.hypot(x, y) > Math.max(built, CORE) + g && villages.every(v => Math.hypot(v[0] - x, v[1] - y) > 0.2 + g);
    const fieldOK = (x, y, g = 0.03) => inside(x, y, 0.82) && clear(x, y, g) && !inWood(x, y) && far(houses, x, y, 0.06);

    // ---- the ground, painted once onto a texture: grass, sand, fields, paths
    const N = detail ? 1024 : 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), px = v => (v * 0.5 + 0.5) * N, u = N / 1024;
    layer('ground'); g.fillStyle = st.grass; g.fillRect(0, 0, N, N);
    const shade = (c, k) => { const q = new T.Color(c); q.offsetHSL(0, 0, k); return '#' + q.getHexString(); };
    for (let i = 0; i < 420; i++) { g.globalAlpha = 0.16; g.fillStyle = shade(st.grass, (R() - 0.5) * 0.16); g.beginPath(); g.ellipse(R() * N, R() * N, (12 + R() * 46) * u, (8 + R() * 24) * u, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    const outline = (k, w = 0) => { g.beginPath(); for (let i = 0; i <= 90; i++) { const t = (i / 90) * 6.2832, r = coast(t) * (k + w * Math.sin(t * 11 + ph[0]) * 0.012); g.lineTo(px(r * Math.cos(t)), px(r * Math.sin(t))); } g.closePath(); };
    if (wild === 0 || wild === 1) { g.fillStyle = shade(st.leaf[0], 0.05); for (let i = 0; i < 1500; i++) { const x = R() * 2 - 1, y = R() * 2 - 1; if (inWood(x, y) && inside(x, y, 0.98)) { g.globalAlpha = 0.28; g.beginPath(); g.arc(px(x), px(y), 20 * u, 0, 7); g.fill(); } } g.globalAlpha = 1; }
    const plots = []; const cell = 0.2;
    if (own >= 0 && own !== 4) {
      const jit = own === 0 ? 0.075 : 0, V = {}, vtx = (i, j) => (V[i + ',' + j] ||= [i * cell + (R() - 0.5) * 2 * jit, j * cell + (R() - 0.5) * 2 * jit]);
      g.save(); outline(0.84); g.clip();
      if (own === 2) { g.fillStyle = st.field[0]; g.globalAlpha = 0.55; g.fillRect(0, 0, N, N); g.globalAlpha = 0.5; g.strokeStyle = st.field[1] || st.field[0]; g.lineWidth = 6 * u; for (let i = -10; i < 60; i++) { g.beginPath(); for (let k = 0; k <= 20; k++) g.lineTo((k / 20) * N, i * 22 * u + Math.sin(k * 0.5 + 1) * 30 * u + k * 4 * u); g.stroke(); } g.globalAlpha = 1; }
      else for (let j = -5; j < 5; j++) for (let i = -5; i < 5; i++) {
        const q = [vtx(i, j), vtx(i + 1, j), vtx(i + 1, j + 1), vtx(i, j + 1)], cx = (i + 0.5) * cell, cy = (j + 0.5) * cell; if (!q.some(p => inside(p[0], p[1], 0.84)) || !clear(cx, cy, -0.02) || inWood(cx, cy)) continue;
        const kind = own === 0 ? Math.floor(R() * 4) : (i + j) & 1; plots.push({ q, cx, cy });
        g.save(); g.beginPath(); q.forEach(p => g.lineTo(px(p[0]), px(p[1]))); g.closePath(); g.clip(); g.fillStyle = kind === 3 ? shade(st.grass, 0.05) : shade(st.field[own === 0 ? kind % st.field.length : 0], own === 0 ? (R() - 0.5) * 0.06 : 0); g.fill();
        if (kind < 3) { g.strokeStyle = 'rgba(70,50,20,.25)'; g.lineWidth = 3.5 * u; const flip = own === 0 && kind === 1; for (let k = 0; k < 12; k++) { g.beginPath(); const o = -0.12 + k * 0.03; if (flip) { g.moveTo(px(cx - 0.2), px(cy + o * 1.4)); g.lineTo(px(cx + 0.2), px(cy + o * 1.4)); } else { g.moveTo(px(cx + o * 1.4), px(cy - 0.2)); g.lineTo(px(cx + o * 1.4), px(cy + 0.2)); } g.stroke(); } }
        g.restore(); if (own !== 0) { g.strokeStyle = 'rgba(255,250,230,.55)'; g.lineWidth = 4 * u; g.beginPath(); q.forEach(p => g.lineTo(px(p[0]), px(p[1]))); g.closePath(); g.stroke(); }
      }
      g.restore();
    }
    const soft = (x, y, r, c, al = 0.9) => { const q = g.createRadialGradient(px(x), px(y), r * N * 0.3, px(x), px(y), r * N * 0.5); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.globalAlpha = al; g.fillStyle = q; g.beginPath(); g.arc(px(x), px(y), r * N * 0.5, 0, 7); g.fill(); g.globalAlpha = 1; };
    if (built) soft(0, 0, built + 0.09, shade(st.grass, 0.06)); villages.forEach(v => soft(v[0], v[1], 0.23, shade(st.grass, 0.07)));
    const PATH = '#dcc79a', roads = [], road = (x1, y1, x2, y2) => { const mx = (x1 + x2) / 2 + (R() - 0.5) * 0.12, my = (y1 + y2) / 2 + (R() - 0.5) * 0.12, pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, k = 1 - t; pts.push([k * k * x1 + 2 * k * t * mx + t * t * x2, k * k * y1 + 2 * k * t * my + t * t * y2]); } roads.push(pts); for (const [w, c] of [[20, 'rgba(120,95,55,.35)'], [14, PATH]]) { g.strokeStyle = c; g.lineWidth = w * u; g.lineCap = 'round'; g.beginPath(); pts.forEach(p => g.lineTo(px(p[0]), px(p[1]))); g.stroke(); } };
    layer('paths'); if (place === 4) villages.forEach((v, i) => road(v[0], v[1], ...villages[(i + 1) % 3])); else villages.forEach(v => road(0, 0, v[0], v[1]));
    if (shop) road(0, 0, shop[0], shop[1]);
    const hk = coast(1.15), harbour = [hx * hk, hy * hk]; road(0, CORE * 0.6, harbour[0] * 0.93, harbour[1] * 0.93);
    if (built) { road(-CORE, 0, -0.68 * base, 0.12); road(CORE, 0, 0.68 * base, 0.05); g.strokeStyle = PATH; g.lineWidth = 11 * u; for (let r = CORE + 0.035; r < built; r += 0.088) { g.beginPath(); g.arc(px(0), px(0), r * N * 0.5, 0, 7); g.stroke(); } }
    soft(0, 0, CORE + 0.06, '#e7d9b6', 1); g.strokeStyle = 'rgba(140,110,70,.22)'; g.lineWidth = 2 * u; for (let r = 0.05; r < CORE; r += 0.045) { g.beginPath(); g.arc(px(0), px(0), r * N * 0.5, 0, 7); g.stroke(); }
    // sand, over everything near the sea
    g.save(); g.beginPath(); g.rect(0, 0, N, N); for (let i = 90; i >= 0; i--) { const t = (i / 90) * 6.2832, r = coast(t) * (0.885 + 0.014 * Math.sin(t * 13 + ph[1])); g.lineTo(px(r * Math.cos(t)), px(r * Math.sin(t))); } g.fillStyle = '#ecd9ab'; g.shadowColor = '#e6d29f'; g.shadowBlur = 16 * u; g.fill('evenodd'); g.restore();
    for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,230,.12)' : 'rgba(40,50,10,.12)'; g.fillRect(R() * N, R() * N, 3 * u, 3 * u); }
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.flipY = false;

    // ---- the ground as a surface
    const A = detail === 1 ? 144 : 96, B = detail === 1 ? 40 : 26, pos = [], uv = [], col = [], idx = [], rock = new T.Color('#8f8574'), white = new T.Color('#ffffff'), c0 = new T.Color();
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const k = Math.pow(j / B, 0.8) * 1.13, t = (i / A) * 6.28319, r = coast(t) * k, x = r * Math.cos(t), y = r * Math.sin(t), h = Y(x, y), e = 0.015, sl = Math.hypot(Y(x + e, y) - h, Y(x, y + e) - h) / (e * S); pos.push(x * S, h, y * S); uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5); c0.copy(white).lerp(rock, smooth(0.75, 1.5, sl)); if (h < 0.12) c0.multiplyScalar(0.72 + Math.max(-0.4, h) * 0.6); col.push(c0.r, c0.g, c0.b); }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i, q = p + A + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const land = new T.BufferGeometry(); land.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); land.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); land.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); land.setIndex(idx); land.computeVertexNormals();
    // shallow water and surf around the coast: 0 at the shore, 1 where it is deep
    const sp = [], sk = [], si = []; for (let j = 0; j <= 6; j++) for (let i = 0; i <= 96; i++) { const t = (i / 96) * 6.28319, r = coast(t) * (0.93 + (j / 6) * 0.42); sp.push(r * Math.cos(t) * S, 0.03, r * Math.sin(t) * S); sk.push(j / 6, t); } for (let j = 0; j < 6; j++) for (let i = 0; i < 96; i++) { const p = j * 97 + i, q = p + 97; si.push(p, p + 1, q, p + 1, q + 1, q); }
    const shoal = new T.BufferGeometry(); shoal.setAttribute('position', new T.BufferAttribute(new Float32Array(sp), 3)); shoal.setAttribute('k', new T.BufferAttribute(new Float32Array(sk), 2)); shoal.setIndex(si);

    // ---- everything that stands on it
    const b = new K.Builder(detail < 1), anchors = {}, sig = {}; const kept = before && before.sig;
    const stand = (slot, x, y, fn, { ry = 0, s = 1, late = 0, h } = {}) => { const y0 = h ?? Y(x, y); b.base = y0; b.delay = kept && kept[slot] === sig[slot] ? -9 : late + Math.hypot(x, y) * 0.5; b.at(x * S, y0, y * S, ry, s); fn(b); b.end(); };
    const mark = (slot, x, y, up = 1, r = 6) => { anchors[slot] = { x: x * S, y: Y(x, y) + up, z: y * S, dist: r }; };
    const layout = [size, place, own].join(); Object.assign(sig, { settlement: layout, property: [layout, wild].join(), nature: [wild, size, place].join(), allocation: ix('allocation') + '|' + size, governance: ix('governance') + '|' + size, kinship_care: ix('kinship_care') + '|' + size, meaning_culture: ix('meaning_culture') + '|' + size, mobility_outside: travel + '|' + size, signs: window.Island.describe(doc).filter(x => x.sign).map(x => x.slot).join() + size });

    if (shop) { sig.tech = works + '|' + size; stand('tech', shop[0], shop[1], q => K.works[works](q, st), { s: 1.15 }); mark('tech', shop[0], shop[1], works < 2 ? 2 : 1.2, 7); }
    layer('houses'); const uniform = own === 1 || own === 3;
    for (const [x, y, t, kind = place === 3 ? 'tall' : place === 4 ? 'tent' : ''] of houses) stand('settlement', x, y, q => (kind === 'tent' ? K.tent(q, R) : K.house(q, R, st, kind === 'tall' ? { w: 0.5, d: 0.46, h: uniform ? 0.95 : 0.7 + R() * 0.75, plain: uniform, tall: true } : { w: uniform ? 0.55 : 0.46 + R() * 0.2, h: uniform ? 0.4 : 0.34 + R() * 0.16, plain: uniform })), { ry: t !== undefined ? Math.PI / 2 - t : (R() - 0.5) * (uniform ? 0 : 1.6), late: 0.1 });
    if (place >= 4) stand('settlement', 0.28 * base, 0.3 * base, K.wagon, { s: 1.1, ry: 0.4 });
    if (size >= 0 || place >= 0) mark('settlement', ...(villages[0] || houses[Math.floor(houses.length * 0.3)] || [0.35, 0.2]).slice(0, 2), 1.2, 7);

    const G = ix('allocation'), V = ix('governance'), C = ix('meaning_culture'), H = ix('kinship_care');
    if (G >= 0) { stand('allocation', -0.155, 0.055, q => K.allocation[G](q, st), { ry: 0.35, s: 0.95 }); mark('allocation', -0.155, 0.055, 1.1, 5); }
    if (K.governance[V]) { stand('governance', 0, -0.13, q => K.governance[V](q, st)); mark('governance', 0, -0.13, V === 2 ? 2.3 : 1.4, 6); }
    if (C >= 0) { stand('meaning_culture', 0.16, 0.055, q => K.meaning_culture[C](q, st), { ry: -0.35, s: 0.9 }); mark('meaning_culture', 0.16, 0.055, 1.4, 5); }
    if (H > 0) { stand('kinship_care', 0, 0.19, q => K.kinship_care[H](q, st)); mark('kinship_care', 0, 0.19, 0.9, 4.5); }
    window.Island.describe(doc).filter(x => x.sign).forEach((x, i) => { const t = 0.5 + i * 0.8, q = CORE + 0.02, X = q * Math.cos(t), Z = q * Math.sin(t); sig[x.slot] = 'sign'; stand('signs', X, Z, K.signpost, { s: 0.9 }); mark(x.slot, X, Z, 0.9, 4); });

    // fields and what marks who owns them
    layer('fields'); const spots = [];
    if (own === 0) { const seen = new Set(); for (const p of plots) p.q.forEach((v, i) => { const w = p.q[(i + 1) % 4], k = [v, w].map(z => z.map(m => m.toFixed(3)).join()).sort().join('|'); if (seen.has(k)) return; seen.add(k); const m = Math.max(2, Math.round((Math.hypot(w[0] - v[0], w[1] - v[1]) * S) / 0.34)); for (let e = 0; e < m; e++) { const t = (e + 0.5) / m, x = v[0] + (w[0] - v[0]) * t, y = v[1] + (w[1] - v[1]) * t; if (inside(x, y, 0.84) && clear(x, y) && !inWood(x, y)) stand('property', x, y, q => q.add('ball', 0, 0.08, 0, 0.4, 0.3 + R() * 0.1, 0.26, K.styleOf(seed).leaf[0], { soft: true, shade: 0.5, ry: -Math.atan2(w[1] - v[1], w[0] - v[0]) }), { late: 0.2 }); } }); }
    for (const p of plots) if (fieldOK(p.cx, p.cy)) {
      spots.push([p.cx, p.cy]);
      if (own === 0 && R() < 0.4) { const k = Math.floor(R() * 3); for (let i = 0; i < 4; i++) { const x = p.cx + (R() - 0.5) * 0.11, y = p.cy + (R() - 0.5) * 0.11; stand('property', x, y, q => (k === 0 ? q.add('cone', 0, 0, 0, 0.3, 0.32, 0.3, '#e0bc55') : k === 1 ? K.sheep(q) : K.tree(q, R, st, 0.45, 'oak')), { ry: R() * 6, late: 0.3 }); } }
      if (own === 1) stand('property', p.cx, p.cy, q => K.flagpole(q, 0, 0, 0.9, '#2f6ea3'), { late: 0.2 });
      if (own === 3 || own === 5) stand('property', p.cx, p.cy, q => { q.add('post', 0, 0, 0, 0.05, 0.4, 0.05, '#6b4a33'); q.add('box', 0, 0.36, 0, 0.36, 0.24, 0.04, own === 3 ? '#f7efdc' : '#e58a35'); q.add('box', 0, 0.45, 0.025, 0.24, 0.025, 0.01, '#4a4338'); }, { late: 0.2 });
      if (own !== 0) for (let i = 0; i < 6; i++) stand('property', p.cx - 0.06 + (i % 3) * 0.06, p.cy + (i > 2 ? 0.05 : -0.05), q => q.add('ball', 0, 0.05, 0, 0.2, 0.18, 0.2, i % 2 ? st.leaf[1] : st.field[1] || st.leaf[0], { soft: true, shade: 0.4 }), { late: 0.2 });
    }
    if (own === 2) for (let i = 0; i < 90 && spots.length < 34; i++) { const x = R() * 2 - 1, y = R() * 2 - 1; if (fieldOK(x, y) && far(spots, x, y, 0.075)) { spots.push([x, y]); stand('property', x, y, i % 4 ? K.sheep : q => q.add('cone', 0, 0, 0, 0.42, 0.42, 0.42, '#e0bc55'), { ry: R() * 6, late: 0.2 }); } }
    if (own === 4 || own === -1) for (let i = 0; i < 400 && spots.length < 60; i++) { const x = R() * 2 - 1, y = R() * 2 - 1; if (fieldOK(x, y) && far(spots, x, y, 0.05)) { spots.push([x, y]); if (own === 4) stand('property', x, y, q => { for (let k = 0; k < 4; k++) q.add('cone', (R() - 0.5) * 0.25, 0, (R() - 0.5) * 0.25, 0.05, 0.3 + R() * 0.15, 0.05, st.leaf[k % 2], { sway: 0.04 }); }, { late: 0.2 }); } }
    if (own === 3) { for (let i = 0; i < 88; i++) { const t = (i / 88) * 6.283, r = coast(t) * 0.8, x = r * Math.cos(t), y = r * Math.sin(t); if (Math.abs(t - 1.15) < 0.06) continue; stand('property', x, y, q => { q.add('box', 0, -0.1, 0, 0.07, 0.45, 0.07, '#f7efdc'); q.add('box', 0, 0.2, 0, 0.62, 0.05, 0.04, '#f7efdc'); q.add('box', 0, 0.08, 0, 0.62, 0.05, 0.04, '#f7efdc'); }, { ry: Math.PI / 2 - t, late: 0.2 }); } const k = coast(1.15) * 0.8; stand('property', hx * k, hy * k, q => { for (const x of [-0.4, 0.4]) q.add('box', x, 0, 0, 0.16, 0.8, 0.16, K.STONE); q.add('gable', 0, 0.8, 0, 1.15, 0.2, 0.34, '#e58a35'); }, { ry: Math.PI / 2 - 1.15 }); }
    if (own >= 0) mark('property', ...((spots.filter(p => p[1] > -0.1)[0]) || spots[0] || [-0.5, 0.3]), 0.7, 8);

    // wild land
    layer('wild'); const trees = [];
    if (wild === 0 || wild === 1) { const want = wild === 0 ? 100 : 30, gap = wild === 0 ? 0.062 : 0.08; for (let i = 0; i < 5000 && trees.length < want; i++) { const x = R() * 2 - 1, y = R() * 2 - 1; if (inside(x, y, 0.87) && inWood(x, y) && far(trees, x, y, gap) && far(houses, x, y, 0.06)) { trees.push([x, y]); stand('nature', x, y, q => K.tree(q, R, st, 0.95 + R() * 0.7), { ry: R() * 6, late: 0.1 }); } } }
    if (wild === 2) for (let j = 0; j < 4; j++) for (let i = -5; i <= 5; i++) { const x = i * 0.085, y = -0.52 * base - j * 0.085; if (inside(x, y, 0.84) && Math.hypot(x, y) > built + 0.03) { trees.push([x, y]); stand('nature', x, y, q => K.tree(q, R, st, 0.6, 'oak')); } }
    if (wild >= 0) mark('nature', ...(trees[Math.floor(trees.length / 2)] || [0, -0.6]), 1.6, 9);
    // a few trees along streets and shore, on every island; they carry no meaning, so they keep away from the wild land
    layer('street'); for (let i = 0; i < 40; i++) { const t = R() * 6.283, r = R() < 0.5 ? CORE + 0.02 : 0.72 + R() * 0.08, x = r * Math.cos(t) * (r > 0.5 ? coast(t) : 1), y = r * Math.sin(t) * (r > 0.5 ? coast(t) : 1); if (y > -0.2 && far(houses, x, y, 0.05) && far(trees, x, y, 0.09) && (r > 0.5 || i % 4 === 0) && trees.length < 160) { trees.push([x, y]); stand('settlement', x, y, q => K.tree(q, R, st, 0.55 + R() * 0.2), { late: 0.3 }); } }
    layer('rocks'); for (let i = 0; i < 26; i++) { const t = R() * 6.283, r = coast(t) * (0.95 + R() * 0.09), x = r * Math.cos(t), y = r * Math.sin(t), s = 0.2 + R() * 0.45; if (Math.abs(((t - 1.15 + 9.42) % 6.283) - 3.14) < 0.35) continue; sig.rocks = size; stand('rocks', x, y, q => q.add('ball', 0, 0.05, 0, s, s * 0.8, s * 0.8, R() < 0.5 ? '#9a907f' : '#857c6c', { ry: R() * 6 }), { h: -0.05 }); }

    // the coast: may people leave?
    const quay = (x, y) => Math.PI / 2 - Math.atan2(y, x);
    if (travel >= 0) mark('mobility_outside', harbour[0] * 1.02, harbour[1] * 1.02, 1, 7);
    if (travel === 0 || travel === 1) stand('mobility_outside', harbour[0], harbour[1], q => { q.add('box', 0, 0.2, 1.1, 0.5, 0.07, 2.9, '#a07850'); for (let i = 0; i < 5; i++) for (const x of [-0.23, 0.23]) q.add('post', x, -0.6, -0.1 + i * 0.6, 0.07, 1.02, 0.07, '#6b4a33'); q.add('box', 0.1, 0.27, 2.2, 0.16, 0.16, 0.16, '#c5a05a'); }, { ry: quay(...harbour), h: 0.05 });
    if (travel === 1) stand('mobility_outside', harbour[0] * 0.9, harbour[1] * 0.9, q => K.gate(q, st), { ry: quay(...harbour) });
    if (travel === 2) for (let i = 0; i < 84; i++) { const t = ((i + 0.5) / 84) * 6.283, r = coast(t) * 0.94, x = r * Math.cos(t), y = r * Math.sin(t), len = r * S * 0.0762, tower = i % 12 === 6; stand('mobility_outside', x, y, q => { q.add('box', 0, -0.6, 0, len, 1.9, 0.26, '#d8ceb9'); for (const m of [-0.3, 0.1]) q.add('box', m * len, 1.3, 0, len * 0.22, 0.14, 0.28, '#d8ceb9'); if (tower) { q.add('cyl', 0, -0.6, 0, 0.75, 2.6, 0.75, '#c9bea7'); q.add('cone', 0, 2, 0, 0.95, 0.6, 0.95, st.roof[0]); } }, { ry: Math.PI / 2 - t, h: Math.max(0.05, Math.min(0.5, Y(x, y))) }); }

    const things = b.geometry(); things.computeBoundingSphere();
    const at = (x, y) => new T.Vector3(x * S, Y(x, y), y * S);
    const chimneys = place === 4 ? villages.map(v => at(...v)) : houses.filter((_, i) => i % 4 === 0).slice(0, 14).map(h => at(h[0], h[1]).add(new T.Vector3(0, 0.75, 0)));
    return { doc, seed, sig, st, land, map, shoal, things, anchors, at, Y, coast, S, houses: houses.map(h => [h[0], h[1]]), spots, villages, harbour, chimneys, travel, works, place, hours, radius: base * 0.98 * S, town: !!built,
      dispose() { land.dispose(); shoal.dispose(); things.dispose(); map.dispose(); } };
  }
  window.WorldIsle = { build, S, rng, smooth };
})();
