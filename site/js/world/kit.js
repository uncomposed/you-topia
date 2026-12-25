// Building blocks for the 3D world: a mesh builder, and the houses, trees, halls and boats made with it.
// A whole island becomes one mesh, so a whole sea of them can be drawn at once on a phone.
(function () {
  const T = window.THREE; if (!T) return;
  const K = (window.WorldKit = {});

  // Unit shapes, as plain triangle lists.
  const tri = (...v) => v, quad = (a, b, c, d) => [a, b, c, a, c, d];
  const SHAPES = {
    box: (() => { const p = (x, y, z) => [x - 0.5, y, z - 0.5]; return [quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)), quad(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0)), quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1)), quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)), quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0))].flat(); })(),
    gable: (() => { const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 0, -0.5], d = [-0.5, 0, -0.5], e = [-0.5, 1, 0], f = [0.5, 1, 0]; return [quad(a, b, f, e), quad(c, d, e, f), tri(b, c, f), tri(d, a, e), quad(d, c, b, a)].flat(); })(),
    hip: (() => { const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 0, -0.5], d = [-0.5, 0, -0.5], e = [-0.2, 1, 0], f = [0.2, 1, 0]; return [quad(a, b, f, e), quad(c, d, e, f), tri(b, c, f), tri(d, a, e), quad(d, c, b, a)].flat(); })(),
    flag: [...quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]), ...quad([0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0])],
  };
  const round = (n, top, cap = true) => { const out = [], at = (i, r, y) => { const t = (i / n) * Math.PI * 2; return [r * Math.cos(t), y, -r * Math.sin(t)]; }; for (let i = 0; i < n; i++) { if (top > 0) out.push(...quad(at(i, 0.5, 0), at(i + 1, 0.5, 0), at(i + 1, top / 2, 1), at(i, top / 2, 1))); else out.push(at(i, 0.5, 0), at(i + 1, 0.5, 0), [0, 1, 0]); if (cap && top > 0) out.push(at(i, top / 2, 1), at(i + 1, top / 2, 1), [0, 1, 0]); } return out; };
  SHAPES.cyl = round(10, 1); SHAPES.post = round(5, 1, false); SHAPES.cone = round(10, 0); SHAPES.taper = round(10, 0.7);
  const ball = detail => { // an icosahedron, split once or twice, centred on the origin with radius 0.5
    const p = (1 + Math.sqrt(5)) / 2, v = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]], f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const n = q => { const l = Math.hypot(...q) * 2; return q.map(x => x / l); }, mid = (a, b) => n(a.map((x, i) => x + b[i])); let t = f.map(q => q.map(i => n(v[i])));
    for (let k = 0; k < detail; k++) t = t.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), g = mid(c, a); return [[a, d, g], [d, b, e], [g, e, c], [d, e, g]]; }); return t.flat();
  };
  const dome = b => b.map(([x, y, z]) => [x, Math.max(0, y) * 2, z]); SHAPES.ball = ball(1); SHAPES.dome = dome(SHAPES.ball);
  // The same shapes with fewer sides, for islands seen from far off.
  const LIGHT = { ball: ball(0), cyl: round(6, 1), post: round(4, 1, false), cone: round(6, 0), taper: round(6, 0.7) }; LIGHT.dome = dome(LIGHT.ball);

  const lin = {}; const colour = c => (lin[c] ||= new T.Color(c));
  // Collects triangles. Each vertex also carries: window glow, sway in the wind, the ground height it stands on, and when it rises.
  class Builder {
    constructor(light = false) { this.light = light; this.p = []; this.n = []; this.c = []; this.x = []; this.m = new T.Matrix4(); this.stack = []; this.base = 0; this.delay = 0; }
    at(x, y, z, ry = 0, s = 1, sy = s) { this.stack.push(this.m.clone()); this.m.multiply(new T.Matrix4().makeTranslation(x, y, z)).multiply(new T.Matrix4().makeRotationY(ry)).multiply(new T.Matrix4().makeScale(s, sy, s)); return this; }
    end() { this.m = this.stack.pop(); return this; }
    add(shape, x, y, z, w, h, d, col, o = {}) {
      const M = this.m.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)); if (o.ry) M.multiply(new T.Matrix4().makeRotationY(o.ry)); if (o.rx) M.multiply(new T.Matrix4().makeRotationX(o.rx)); if (o.rz) M.multiply(new T.Matrix4().makeRotationZ(o.rz)); M.multiply(new T.Matrix4().makeScale(w, h, d));
      const e = M.elements, c = colour(col), P = (this.light && LIGHT[shape]) || SHAPES[shape], soft = o.soft, lo = shape === 'ball' ? -0.5 : 0, shade = o.shade ?? 0.22;
      const cx = e[12], cy = e[13], cz = e[14];
      for (let i = 0; i < P.length; i += 3) {
        const v = [0, 1, 2].map(k => { const [a, b, q] = P[i + k]; return [e[0] * a + e[4] * b + e[8] * q + e[12], e[1] * a + e[5] * b + e[9] * q + e[13], e[2] * a + e[6] * b + e[10] * q + e[14]]; });
        const u = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], w2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]]; let nx = u[1] * w2[2] - u[2] * w2[1], ny = u[2] * w2[0] - u[0] * w2[2], nz = u[0] * w2[1] - u[1] * w2[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        for (let k = 0; k < 3; k++) {
          const q = v[k]; this.p.push(...q); const t = P[i + k][1] - lo, dark = 1 - shade * (1 - Math.min(1, t)); // darker near the ground, as if light were blocked there
          if (soft) { let a = q[0] - cx, b = q[1] - cy + 0.02, g = q[2] - cz; const r = Math.hypot(a, b, g) || 1; this.n.push(a / r, b / r, g / r); } else this.n.push(nx, ny, nz);
          this.c.push(c.r * dark, c.g * dark, c.b * dark); this.x.push(o.glow || 0, (o.sway || 0) * (o.swayAt === 'x' ? P[i + k][0] : 1), this.base, this.delay);
        }
      }
      return this;
    }
    geometry() { const g = new T.BufferGeometry(), f = (a, n) => new T.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aux', f(this.x, 4)); return g; }
  }
  K.Builder = Builder;

  // The look of each place. Decoration only: what a rule means is always shown by shape and layout, never by colour.
  const S = (wall, roof, grass, field, tree, leaf, more = {}) => ({ wall, roof, grass, field, tree, leaf, ...more });
  K.STYLES = {
    'plato-republic': S(['#f4ecda', '#efe4cc', '#f8f3e6'], ['#c9693c', '#bd5c34'], '#a9ad5e', ['#d8bd6c', '#b7b060', '#c9a457'], 'cypress', ['#4e6b3a', '#5d7a44'], { columns: true }),
    'more-utopia': S(['#e9dcc0', '#c98a6b', '#dccaa6'], ['#50637d', '#5d7088'], '#7fa552', ['#d9c06a', '#93b356', '#b9b45c'], 'oak', ['#4d7f3c', '#6a9440'], { timber: true }),
    'campanella-city-of-the-sun': S(['#ecc583', '#e3b36c', '#f1d49b'], ['#b84a2a', '#a8411f'], '#a3a653', ['#dcb75f', '#bca951', '#cfa14e'], 'cypress', ['#4b6a35', '#59763c']),
    'rousseau-republic': S(['#dfd8c8', '#cfc6b2', '#e8e2d5'], ['#5b6b7c', '#6a7787'], '#86a857', ['#d3bd69', '#9bb35a', '#c4b562'], 'poplar', ['#5c8a3f', '#74a046']),
    'marx-engels-manifesto': S(['#b25a43', '#a34f3a', '#bf6b52'], ['#4b4f58', '#5a5d66'], '#84994f', ['#c6ae60', '#a3a354'], 'oak', ['#527a3b', '#668a3f'], { chimney: true }),
    'george-single-tax': S(['#f5f1e7', '#e6d9bd', '#d6e0e2'], ['#54708c', '#8a5a44', '#6a6f78'], '#93ab55', ['#e2c363', '#c2b155', '#a5b35a'], 'oak', ['#5d8b40', '#749b48']),
    'bellamy-looking-backward': S(['#e9dfca', '#dccfb4', '#f0e9da'], ['#4f8f8b', '#5a9b95'], '#7daa5a', ['#cfc068', '#9ab55b'], 'poplar', ['#4f8a4a', '#66a052'], { columns: true }),
    'morris-nowhere': S(['#f0e4c9', '#ead9b5', '#f4ecd8'], ['#c69c52', '#b88d47'], '#79ad4f', ['#dcc25f', '#a0bd57', '#c8bd62'], 'oak', ['#5a9340', '#7bab49'], { timber: true }),
    'kropotkin-commune': S(['#b98a5e', '#a87a50', '#c89a6d'], ['#6d4637', '#7b5140'], '#83a354', ['#d6bb62', '#a5b059'], 'pine', ['#3d6b4a', '#4d7d55']),
    'howard-garden-city': S(['#f6efe0', '#efe3cb', '#fbf6ea'], ['#bd4c30', '#ab4229'], '#74ab52', ['#d6c465', '#94b957', '#b9bd5e'], 'oak', ['#4e8f42', '#6fa64a']),
    'gilman-herland': S(['#f3c9b2', '#f1d7bf', '#eab69e'], ['#a94f62', '#b8606e'], '#76b356', ['#c9c860', '#90bf55'], 'palm', ['#4f9a4a', '#6cb050']),
    'nozick-framework': S(['#f1e6d0', '#c4d3dc', '#dba98a', '#e8cf8e'], ['#40618a', '#b5542f', '#6b5a86', '#4d5560'], '#8cab56', ['#dcbf62', '#9cb258', '#c3a354'], 'pine', ['#4b7b49', '#64914c']),
    'summer-camp-forever': S(['#f4f0e6', '#e9e2d2', '#dfe6e6'], ['#e07b2c', '#f0a03c', '#3e7ca6'], '#86a559', ['#c9b765', '#a2ae5c'], 'pine', ['#3c6c4c', '#4c7f57']),
    'bacon-new-atlantis': S(['#a9b7c6', '#9aabbd', '#c3ccd4'], ['#4a5c78', '#56698a'], '#7ea763', ['#d2c169', '#9db45c', '#bfb765'], 'oak', ['#47784a', '#5f9156']),
    'cavendish-blazing-world': S(['#f0d9a0', '#e3b9c8', '#b9d3dd'], ['#7a4b8f', '#2f7f98', '#c58a2c'], '#8fb765', ['#e0c668', '#b3c46a'], 'palm', ['#3f8f6a', '#62ab73'], { columns: true }),
    'winstanley-law-of-freedom': S(['#dccda8', '#cdb98d', '#e6dabb'], ['#a98a55', '#98794a'], '#80a24c', ['#d8bd5a', '#a9b153'], 'oak', ['#55803a', '#6f9645'], { timber: true }),
    'harrington-oceana': S(['#e3d7bf', '#c78f73', '#ece2cf'], ['#6b4a3e', '#7c5747'], '#7faa58', ['#cdbb61', '#97b458', '#ddc76d'], 'poplar', ['#4c7a3e', '#668f48']),
    'andreae-christianopolis': S(['#c9775a', '#be6c50', '#d48a6c'], ['#5a6470', '#66717e'], '#8aa858', ['#cfb95f', '#a2ae55'], 'poplar', ['#4f7d42', '#69954f']),
    'mercier-year-2440': S(['#f2ead9', '#e7dcc6', '#dfe3df'], ['#7d9c58', '#8eab66'], '#7cab57', ['#ddc566', '#a4b95c'], 'poplar', ['#4a8646', '#64a053']),
    'fourier-phalanx': S(['#f3e3bd', '#ecd6a6', '#f7ecd2'], ['#4b6d9a', '#587ba8'], '#82b052', ['#e2c45c', '#aabd57', '#d08f6a'], 'oak', ['#4d8b41', '#6da64b'], { columns: true }),
    'owen-villages': S(['#cfc7b4', '#c1b8a3', '#dad3c2'], ['#5b6470', '#4e5762'], '#789f55', ['#b99a5a', '#93a955'], 'pine', ['#3f7046', '#54865a']),
    'wells-modern-utopia': S(['#eef0ea', '#d5dde0', '#e9e0d0'], ['#5f7f8c', '#8c5a46'], '#86ad60', ['#cdbd68', '#a1b560'], 'pine', ['#3b7050', '#52875f']),
    'hossain-sultanas-dream': S(['#f7ead0', '#f0d6c4', '#e2ead8'], ['#b4623f', '#3f8a80'], '#6fb457', ['#e3bf5c', '#9cc05a', '#d77f9a'], 'palm', ['#3f9648', '#5fb053']),
  };
  const spare = ['more-utopia', 'morris-nowhere', 'howard-garden-city', 'george-single-tax', 'rousseau-republic', 'gilman-herland', 'campanella-city-of-the-sun', 'kropotkin-commune'];
  K.styleOf = seed => { if (K.STYLES[seed]) return K.STYLES[seed]; let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; return K.STYLES[spare[h % spare.length]]; };

  const WIN = '#5b6f80', DOOR = '#5a4030', STONE = '#cfc7b8', DARK = '#4a4338';
  const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

  K.house = (b, R, st, { w = 0.55, d = 0.48, h = 0.42, plain = false, tall = false }) => {
    const wall = plain ? st.wall[0] : pick(st.wall, R()), roof = plain ? st.roof[0] : pick(st.roof, R());
    b.add('box', 0, -0.25, 0, w + 0.05, 0.3, d + 0.05, STONE);
    b.add('box', 0, 0, 0, w, h, d, wall);
    if (tall) { b.add('hip', 0, h, 0, w + 0.08, 0.2, d + 0.08, roof, { shade: 0.1 }); for (let y = 0.16; y < h - 0.12; y += 0.24) for (const x of [-w / 4, w / 4]) { b.add('box', x, y, d / 2, 0.08, 0.11, 0.012, WIN, { glow: R() < 0.7 ? 1 : 0 }); b.add('box', x, y, -d / 2, 0.08, 0.11, 0.012, WIN, { glow: R() < 0.7 ? 1 : 0 }); } }
    else {
      const rh = 0.26 + (plain ? 0 : R() * 0.12); b.add('gable', 0, h - 0.01, 0, w + 0.14, rh, d + 0.18, roof, { shade: 0.16 });
      b.add('box', 0, 0, d / 2, 0.12, 0.24, 0.016, DOOR); for (const x of [-w * 0.3, w * 0.3]) { b.add('box', x, 0.14, d / 2, 0.09, 0.11, 0.014, WIN, { glow: 1 }); b.add('box', x, 0.14, -d / 2, 0.09, 0.11, 0.014, WIN, { glow: 1 }); }
      if (plain || R() < 0.6) b.add('box', w * 0.26, h + rh * 0.3, -d * 0.12, 0.09, rh * 0.95, 0.09, STONE);
      if (st.timber) { for (const x of [-w / 2 + 0.03, 0.1, w / 2 - 0.03]) b.add('box', x, 0, d / 2, 0.026, h, 0.02, '#6b4a33'); b.add('box', 0, h * 0.58, d / 2, w, 0.026, 0.02, '#6b4a33'); }
      if (!plain && R() < 0.35) b.add('box', w * 0.5 + 0.1, 0, 0, 0.24, h * 0.6, d * 0.7, wall).add('gable', w * 0.5 + 0.1, h * 0.58, 0, 0.3, 0.14, d * 0.8, roof);
    }
  };
  K.tent = (b, R) => { const c = pick(['#f3ead6', '#e8a04a', '#d9e3e4', '#e9d3a8'], R()); b.add('cone', 0, 0, 0, 0.75, 0.68, 0.75, c, { shade: 0.3 }); b.add('box', 0, 0, 0.27, 0.13, 0.3, 0.12, DARK, { glow: 0.8 }); b.add('post', 0, 0.6, 0, 0.03, 0.2, 0.03, DARK); };
  K.wagon = b => { b.add('box', 0, 0.16, 0, 0.8, 0.12, 0.42, '#8c5c3a'); b.add('cyl', -0.36, 0.42, 0, 0.44, 0.74, 0.44, '#f0e6d0', { rz: -Math.PI / 2 }); for (const x of [-0.26, 0.26]) for (const z of [-0.24, 0.24]) b.add('cyl', x, 0.15, z, 0.3, 0.04, 0.3, DARK, { rx: Math.PI / 2 }); };

  K.tree = (b, R, st, s = 1, kind = st.tree) => {
    const g = pick(st.leaf, R()), g2 = pick(st.leaf, R()), w = 0.02;
    if (kind === 'pine') { b.add('post', 0, 0, 0, 0.09 * s, 0.3 * s, 0.09 * s, '#6b4c36'); [[0.62, 0.22, 0.55], [0.48, 0.5, 0.48], [0.32, 0.78, 0.42]].forEach(([r, y, h], i) => b.add('cone', 0, y * s, 0, r * s, h * s, r * s, i % 2 ? g : g2, { sway: w * i, shade: 0.35 })); }
    else if (kind === 'cypress') { b.add('post', 0, 0, 0, 0.07 * s, 0.2 * s, 0.07 * s, '#6b4c36'); b.add('ball', 0, 0.72 * s, 0, 0.32 * s, 1.25 * s, 0.32 * s, g, { soft: true, sway: w, shade: 0.45 }); }
    else if (kind === 'poplar') { b.add('post', 0, 0, 0, 0.07 * s, 0.35 * s, 0.07 * s, '#7a5a40'); b.add('ball', 0, 0.75 * s, 0, 0.42 * s, 1 * s, 0.42 * s, g, { soft: true, sway: w, shade: 0.45 }); }
    else if (kind === 'palm') { b.add('post', 0, 0, 0, 0.07 * s, 0.85 * s, 0.07 * s, '#8d6b48', { rz: 0.08 }); for (let i = 0; i < 7; i++) { const t = (i / 7) * 6.283; b.add('gable', Math.cos(t) * 0.24 * s, 0.84 * s, -Math.sin(t) * 0.24 * s, 0.52 * s, 0.05 * s, 0.12 * s, i % 2 ? g : g2, { ry: t, rz: -0.35, sway: w * 1.5 }); } }
    else { b.add('post', 0, 0, 0, 0.1 * s, 0.4 * s, 0.1 * s, '#6b4c36'); b.add('ball', 0, 0.62 * s, 0, 0.72 * s, 0.62 * s, 0.72 * s, g, { soft: true, sway: w, shade: 0.5 }); b.add('ball', 0.17 * s, 0.86 * s, 0.05 * s, 0.46 * s, 0.42 * s, 0.46 * s, g2, { soft: true, sway: w * 1.4, shade: 0.35 }); }
  };
  K.sheep = b => { b.add('ball', 0, 0.14, 0, 0.24, 0.17, 0.16, '#f6f1e6', { soft: true, shade: 0.35 }); b.add('ball', 0.13, 0.17, 0, 0.09, 0.09, 0.08, '#3c3631'); for (const x of [-0.06, 0.06]) for (const z of [-0.04, 0.04]) b.add('post', x, 0, z, 0.022, 0.1, 0.022, '#3c3631'); };
  K.bench = (b, x, z, ry) => b.add('box', x, 0, z, 0.3, 0.09, 0.12, STONE, { ry });
  K.flagpole = (b, x, z, h, c) => { b.add('post', x, 0, z, 0.035, h, 0.035, '#e9e1cf'); b.add('flag', x, h - 0.27, z, 0.46, 0.25, 1, c, { sway: 0.13, swayAt: 'x', shade: 0 }); };
  const colonnade = (b, w, d, h, n) => { for (let i = 0; i < n; i++) for (const z of [-d / 2, d / 2]) b.add('cyl', -w / 2 + (w * i) / (n - 1), 0, z, 0.085, h, 0.085, '#f7f1e3'); };
  const stall = (b, x, z, c, ry = 0) => { b.at(x, 0, z, ry); b.add('box', 0, 0, 0, 0.42, 0.17, 0.24, '#a8764a'); b.add('box', 0, 0.17, 0, 0.34, 0.05, 0.18, pick(['#e58a35', '#d9c24d', '#7aa24f'], Math.abs(x * 7.3) % 1)); for (const a of [-0.2, 0.2]) for (const q of [-0.13, 0.13]) b.add('post', a, 0, q, 0.022, 0.42, 0.022, DARK); for (let i = 0; i < 4; i++) b.add('box', -0.18 + i * 0.12, 0.4, 0, 0.12, 0.03, 0.4, i % 2 ? '#f7f0e0' : c, { rx: 0.18 }); b.end(); };
  const crates = (b, x, z, n) => { for (let i = 0; i < n; i++) b.add('box', x + (i % 3) * 0.17, i > 2 ? 0.14 : 0, z + (i % 2) * 0.05, 0.14, 0.14, 0.14, i % 2 ? '#e0963f' : '#c5a05a', { ry: i }); };

  K.allocation = [
    (b, st) => { [['#d9622b', -0.55, 0.1, 0.1], ['#2f6ea3', 0, 0.22, 0], ['#d9622b', 0.55, 0.1, -0.1], ['#2f6ea3', -0.3, -0.35, 0.2], ['#d9622b', 0.3, -0.35, -0.2]].forEach(([c, x, z, r]) => stall(b, x, z, c, r)); },
    (b, st) => { b.add('box', 0, 0, 0, 1.5, 0.52, 0.8, st.wall[0]); b.add('gable', 0, 0.51, 0, 1.64, 0.34, 0.98, st.roof[0]); for (const x of [-0.5, 0, 0.5]) b.add('box', x, 0, 0.4, 0.3, 0.36, 0.02, '#6b4a33', { glow: 0.4 }); crates(b, -0.2, 0.62, 5); },
    (b, st) => { b.add('box', 0, -0.05, 0, 1.6, 0.09, 1, STONE); colonnade(b, 1.4, 0.8, 0.6, 5); b.add('gable', 0, 0.6, 0, 1.7, 0.36, 1.12, st.roof[0]); for (const x of [-0.5, 0, 0.5]) { b.add('box', x, 0.04, 0, 0.36, 0.16, 0.4, '#a8764a'); crates(b, x - 0.12, 0, 3); b.add('box', x, 0.2, 0, 0.3, 0.06, 0.3, '#e58a35'); } },
    (b, st) => { b.add('box', -0.3, 0, 0, 0.95, 0.62, 0.8, st.wall[0]); b.add('hip', -0.3, 0.61, 0, 1.08, 0.3, 0.94, st.roof[0]); b.add('box', -0.3, 0, 0.41, 0.26, 0.38, 0.02, DOOR); for (let i = 0; i < 6; i++) { b.add('taper', 0.02 + i * 0.17, 0, 0.6 + Math.sin(i) * 0.03, 0.11, 0.2, 0.11, ['#40618a', '#b5542f', '#d8b75c'][i % 3]); b.add('ball', 0.02 + i * 0.17, 0.25, 0.6 + Math.sin(i) * 0.03, 0.08, 0.09, 0.08, ['#e8b98f', '#8d5b3c', '#c98f63'][i % 3]); } },
    (b, st) => { b.at(-0.4, 0, 0); b.add('box', 0, -0.05, 0, 0.95, 0.09, 0.85, STONE); colonnade(b, 0.8, 0.66, 0.52, 4); b.add('gable', 0, 0.52, 0, 1.02, 0.3, 0.95, st.roof[0]); crates(b, -0.2, 0, 5); b.end(); stall(b, 0.45, 0.15, '#d9622b'); stall(b, 0.5, -0.32, '#2f6ea3', 0.2); },
  ];
  K.governance = [
    b => { b.add('cyl', 0, -0.04, 0, 1.7, 0.07, 1.7, '#e6dcc4'); for (let r = 0; r < 2; r++) for (let i = 0; i < 12 + r * 4; i++) { const t = (i / (12 + r * 4)) * 6.283; b.add('box', Math.cos(t) * (0.55 + r * 0.22), 0.02 + r * 0.07, -Math.sin(t) * (0.55 + r * 0.22), 0.09, 0.09, 0.2, i % 2 ? '#e58a35' : '#f3e7cb', { ry: t }); } b.add('cyl', 0, 0.02, 0, 0.3, 0.1, 0.3, '#e58a35'); },
    (b, st) => { b.add('box', 0, -0.05, 0, 1.7, 0.14, 1.1, STONE); b.add('box', 0, 0.09, 0, 1.4, 0.5, 0.75, st.wall[0]); for (let i = 0; i < 6; i++) b.add('cyl', -0.6 + i * 0.24, 0.09, 0.48, 0.085, 0.5, 0.085, '#f7f1e3'); b.add('box', 0, 0.59, 0.06, 1.5, 0.08, 1.05, '#f1e8d4'); b.add('dome', 0, 0.67, 0, 0.8, 0.45, 0.8, st.roof[0], { soft: true }); K.flagpole(b, 0, 0, 1.7, '#e58a35'); },
    (b, st) => { b.add('cyl', 0, -0.05, 0, 0.95, 0.14, 0.95, STONE); b.add('taper', 0, 0.09, 0, 0.6, 1.9, 0.6, st.wall[0]); for (let i = 0; i < 5; i++) b.add('box', 0, 0.3 + i * 0.34, 0.27 - i * 0.02, 0.09, 0.15, 0.03, WIN, { glow: 1 }); b.add('cyl', 0, 1.99, 0, 0.58, 0.1, 0.58, STONE); b.add('cyl', 0, 2.09, 0, 0.36, 0.26, 0.36, '#ffe3a0', { glow: 1.6 }); b.add('cone', 0, 2.35, 0, 0.54, 0.36, 0.54, st.roof[0]); },
    (b, st) => { b.add('box', 0, 0, 0, 1.3, 0.55, 0.9, st.wall[0]); b.add('box', 0, 0.5, 0, 0.62, 0.62, 0.6, st.wall[0]); b.add('hip', 0, 1.12, 0, 0.72, 0.42, 0.7, st.roof[0]); for (const x of [-0.65, 0.65]) for (const z of [-0.45, 0.45]) { b.add('cyl', x, 0, z, 0.34, 0.95, 0.34, st.wall[0]); b.add('cone', x, 0.95, z, 0.44, 0.44, 0.44, st.roof[0]); } b.add('box', 0, 0, 0.46, 0.28, 0.4, 0.03, DOOR); for (const x of [-0.35, 0.35]) b.add('box', x, 0.25, 0.46, 0.1, 0.15, 0.02, WIN, { glow: 1 }); K.flagpole(b, 0, 0, 2.1, '#d9622b'); },
    null,
    b => { b.add('cyl', 0, -0.04, 0, 1.5, 0.07, 1.5, '#e6dcc4'); for (let i = 0; i < 7; i++) { const t = (i / 7) * 6.283; b.add('box', Math.cos(t) * 0.58, 0, -Math.sin(t) * 0.58, 0.16, 0.12, 0.24, '#f3e7cb', { ry: t }); } b.add('cyl', 0, 0.02, 0, 0.34, 0.12, 0.34, STONE); b.add('taper', 0, 0.62, 0, 0.44, 0.48, 0.44, '#e58a35', { rz: Math.PI }); b.add('cyl', 0, 0.6, 0, 0.5, 0.05, 0.5, '#c96f22'); b.add('box', 0.05, 0.68, 0, 0.16, 0.12, 0.02, '#fffaf0', { rz: 0.4 }); },
  ];
  const shrine = [(b, x, z, st) => { b.add('box', x, 0, z, 0.32, 0.3, 0.32, '#f4ecdc'); b.add('dome', x, 0.3, z, 0.34, 0.24, 0.34, '#3f7fb0', { soft: true }); }, (b, x, z, st) => { b.add('box', x, 0, z, 0.24, 0.42, 0.3, '#e3d6bd'); b.add('cone', x, 0.42, z, 0.32, 0.62, 0.32, '#c9572f'); }, (b, x, z) => { b.add('cyl', x, 0, z, 0.34, 0.14, 0.34, STONE); b.add('cone', x, 0.14, z, 0.36, 0.42, 0.36, '#e0a13c'); b.add('ball', x, 0.62, z, 0.1, 0.1, 0.1, '#fff1c0', { glow: 1 }); }];
  K.meaning_culture = [
    (b, st) => { shrine[0](b, -0.45, 0.1, st); shrine[1](b, 0.05, -0.15, st); shrine[2](b, 0.5, 0.12, st); },
    (b, st) => { b.at(-0.15, 0, 0); b.add('box', 0, 0, 0, 0.75, 0.5, 0.6, st.wall[0]); b.add('gable', 0, 0.5, 0, 0.87, 0.34, 0.75, st.roof[0]); b.add('box', 0, 0, 0.31, 0.2, 0.32, 0.02, DOOR); b.end(); shrine[0](b, 0.52, 0.15, st); shrine[2](b, 0.55, -0.35, st); },
    (b, st) => { for (let i = 0; i < 3; i++) b.add('box', 0, -0.05 + i * 0.07, 0, 1.6 - i * 0.14, 0.08, 1.25 - i * 0.14, '#efe6d2'); b.add('box', 0, 0.16, 0, 0.85, 0.7, 0.62, st.wall[0]); colonnade(b.at(0, 0.16, 0), 1.18, 0.88, 0.7, 6); b.end(); b.add('box', 0, 0.86, 0, 1.36, 0.08, 1.06, '#efe6d2'); b.add('gable', 0, 0.94, 0, 1.42, 0.4, 1.12, st.roof[0]); b.add('ball', 0, 1.42, 0, 0.2, 0.2, 0.2, '#ffd36a', { soft: true, glow: 1.2 }); },
  ];
  K.kinship_care = [null, ...[0.62, 0.95, 1.4].map((w, k) => (b, st) => { b.add('box', 0, 0, 0, w, 0.36, 0.5, '#f7eed9'); b.add('gable', 0, 0.35, 0, w + 0.14, 0.26, 0.66, '#3f7fb0'); for (let i = 0; i <= k + 1; i++) b.add('box', -w / 2 + (w * (i + 0.5)) / (k + 2), 0.08, 0.25, 0.12, 0.18, 0.02, WIN, { glow: 1 }); if (k) { const x = w / 2 + 0.28; b.add('post', x - 0.14, 0, 0, 0.03, 0.36, 0.03, '#e58a35', { rz: -0.25 }); b.add('post', x + 0.14, 0, 0, 0.03, 0.36, 0.03, '#e58a35', { rz: 0.25 }); b.add('box', x, 0.34, 0, 0.32, 0.03, 0.03, '#e58a35'); b.add('box', x, 0.1, 0.03, 0.09, 0.02, 0.07, DARK, { sway: 0.05 }); } })];
  // How a utopia treats technology, in the order of the options in site/ideas.json. The last option, "it hardly comes up", has nothing to show.
  const solar = (b, x, z) => { b.add('post', x, 0, z, 0.04, 0.3, 0.04, DARK); b.add('box', x, 0.3, z, 0.5, 0.03, 0.34, '#1f3f63', { rx: 0.5 }); };
  const shed = (b, w, roof) => { for (const x of [-w / 2, w / 2]) for (const z of [-0.26, 0.26]) b.add('post', x, 0, z, 0.06, 0.46, 0.06, '#6b4a33'); b.add('gable', 0, 0.46, 0, w + 0.2, 0.26, 0.78, roof); b.add('box', 0, 0.2, 0.05, w * 0.6, 0.04, 0.22, '#a07850'); b.add('box', 0, 0, 0.05, w * 0.5, 0.2, 0.05, '#6b4a33'); };
  const factory = b => { b.add('box', 0, 0, 0, 1.5, 0.62, 0.8, '#b25a43'); for (const x of [-0.5, 0, 0.5]) { b.add('gable', x, 0.62, 0, 0.5, 0.26, 0.84, '#4b4f58'); b.add('box', x, 0.2, 0.405, 0.28, 0.26, 0.01, WIN, { glow: 0.7 }); } b.add('cyl', 0.98, 0.5, 0.16, 0.92, 0.1, 0.92, '#4a4f55', { rx: Math.PI / 2 }); b.add('cyl', 0.98, 0.5, 0.2, 0.68, 0.12, 0.68, '#e0a13c', { rx: Math.PI / 2 }); b.add('cyl', 0.98, 0.5, 0.24, 0.2, 0.14, 0.2, '#4a4f55', { rx: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.283; b.add('box', 0.98 + Math.cos(t) * 0.5, 0.45 + Math.sin(t) * 0.5, 0.21, 0.12, 0.12, 0.1, '#4a4f55'); } };
  K.works = [
    b => { for (const [x, y, z, c, g] of [[-0.5, 0, 0, '#f4f0e6', 0.5], [-0.5, 0.42, 0, '#2f6ea3', 0.4], [0.42, 0, 0, '#e07b2c', 0.4]]) { b.add('box', x, y, z, 0.84, 0.4, 0.44, c); b.add('box', x, y + 0.12, 0.225, 0.5, 0.14, 0.01, WIN, { glow: g }); } b.add('post', -0.5, 0.82, 0, 0.05, 0.9, 0.05, DARK); b.add('ball', -0.5, 1.72, 0, 0.12, 0.12, 0.12, '#ffc05c', { glow: 1 }); b.add('cone', -0.32, 1.25, 0, 0.3, 0.14, 0.3, '#f4f0e6', { rz: 1.9 }); b.add('cyl', 0.42, 0.4, 0, 0.42, 0.04, 0.42, '#f7efdc'); for (const x of [-0.7, -0.1, 0.5]) solar(b, x, 0.68); },
    b => { factory(b); for (const x of [-0.55, -0.2]) { b.add('taper', x, 0, -0.55, 0.2, 1.7, 0.2, '#b25a43'); b.add('cyl', x, 1.62, -0.55, 0.17, 0.1, 0.17, '#4a4f55'); } },
    b => factory(b),
    (b, st) => { shed(b, 0.9, st.roof[0]); b.add('cyl', 0.68, 0.26, 0.1, 0.46, 0.08, 0.46, STONE, { rx: Math.PI / 2 }); b.add('box', -0.15, 0.24, 0.05, 0.2, 0.09, 0.09, '#4a4f55'); b.add('box', 0.12, 0.24, 0.05, 0.14, 0.05, 0.05, '#e0a13c'); },
    (b, st) => { shed(b, 1, st.roof[0]); for (const x of [-0.16, 0.16]) b.add('post', x, 0.24, 0.05, 0.03, 0.26, 0.03, '#8c5c3a'); b.add('box', 0, 0.28, 0.05, 0.28, 0.18, 0.015, '#d9622b'); b.add('box', 1.1, 0, -0.1, 0.42, 0.36, 0.42, STONE); b.add('gable', 1.1, 0.36, -0.1, 0.5, 0.2, 0.5, '#4b4f58'); b.add('cyl', 1.1, 0.18, 0.13, 0.24, 0.05, 0.24, '#4a4f55', { rx: Math.PI / 2 }); },
    b => { b.add('cyl', -0.35, 0, 0, 0.62, 1.15, 0.62, '#d9d0bd'); b.add('cyl', -0.35, 1.15, 0, 0.72, 0.07, 0.72, STONE); b.add('dome', -0.35, 1.22, 0, 0.6, 0.34, 0.6, '#4d7f8a'); b.add('cyl', -0.22, 1.36, 0.1, 0.1, 0.62, 0.1, '#b98a3a', { rx: 0.9 }); for (const y of [0.35, 0.75]) b.add('box', -0.35, y, 0.29, 0.14, 0.2, 0.06, WIN, { glow: 0.5 }); b.add('box', 0.5, 0, 0, 0.7, 0.42, 0.56, '#d9d0bd'); b.add('gable', 0.5, 0.42, 0, 0.78, 0.24, 0.64, '#7a4a3a'); b.add('box', 0.5, 0.14, 0.285, 0.4, 0.16, 0.01, WIN, { glow: 0.5 }); b.add('taper', 0.72, 0.4, -0.12, 0.14, 0.62, 0.14, STONE); }, // an observatory beside a furnace room, for a place whose point is finding things out
  ];
  K.drone = b => { b.add('box', 0, 0, 0, 0.16, 0.06, 0.16, '#f7efdc'); b.add('box', 0, -0.1, 0, 0.12, 0.1, 0.12, '#e07b2c'); for (const x of [-0.15, 0.15]) for (const z of [-0.15, 0.15]) b.add('cyl', x, 0.05, z, 0.17, 0.015, 0.17, '#33465a'); };
  K.signpost = b => { b.add('post', 0, 0, 0, 0.055, 0.72, 0.055, '#6b4a33'); b.add('box', 0.14, 0.5, 0, 0.46, 0.17, 0.04, '#e58a35'); };
  K.boat = b => { b.add('box', 0, 0.02, 0, 0.6, 0.15, 0.26, '#8c5c3a'); b.add('cone', 0.3, 0.1, 0, 0.26, 0.3, 0.15, '#8c5c3a', { rz: -Math.PI / 2 }); b.add('box', 0, 0.16, 0, 0.62, 0.03, 0.28, '#e9dcc0'); b.add('post', 0.04, 0.15, 0, 0.03, 0.85, 0.03, '#5a4030'); b.add('flag', 0.05, 0.32, 0, -0.42, 0.56, 1, '#fbf4e4', { sway: 0.05, swayAt: 'x', shade: 0 }); b.add('flag', 0.06, 0.32, 0, 0.25, 0.42, 1, '#e58a35', { sway: 0.05, swayAt: 'x', shade: 0 }); };
  K.person = b => { b.add('taper', 0, 0, 0, 0.13, 0.2, 0.11, '#ffffff', { shade: 0.35 }); b.add('ball', 0, 0.26, 0, 0.1, 0.115, 0.1, '#ffffff', { soft: true, shade: 0.1 }); };
  K.gate = (b, st) => { for (const x of [-0.45, 0.45]) { b.add('box', x, -0.3, 0, 0.34, 1.15, 0.4, STONE); for (const y of [-0.12, 0, 0.12]) b.add('box', x + y, 0.85, 0, 0.07, 0.1, 0.4, STONE); } b.add('box', 0, 0.5, 0, 0.6, 0.2, 0.3, STONE); b.add('box', 0, 0.22, 0.1, 0.6, 0.05, 0.05, '#e58a35'); b.add('box', 0, 0.22, 0.13, 0.12, 0.05, 0.03, '#fffaf0'); };
  K.STONE = STONE;
})();
