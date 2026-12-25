// The living world behind the site: sea, sky, weather, islands, the people on them, the camera and the sound.
// The pages work without it. If a device cannot run it, or a visitor turns it off, the flat drawings are used instead.
(function () {
  const T = window.THREE, K = window.WorldKit, I = window.WorldIsle; if (!T) return;
  const { S, smooth } = I, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)').matches;
  let gl, scene, cam, canvas, pins, W = 1, H = 1, ratio = 1, dead = false;
  const U = { time: { value: 0 }, night: { value: 0 }, sun: { value: new T.Vector3(0.4, 0.7, 0.4) }, sunCol: { value: new T.Color() }, zenith: { value: new T.Color() }, horizon: { value: new T.Color() }, deep: { value: new T.Color() }, shallow: { value: new T.Color() }, light: { value: 1 }, fog: { value: 0.0036 }, waves: { value: null }, wind: { value: 1 } };
  const nodes = new Map(); // id -> { isle, group, pos, goal, ... }
  let view = { kind: 'sea' }, focus = null, handlers = {}, pad = { l: 0, r: 0, t: 0, b: 0 }, padNow = { l: 0, r: 0, t: 0, b: 0 };

  // ---------------------------------------------------------------- shaders
  const SKY = `uniform vec3 zenith, horizon, sunCol, sun; uniform float night, time;
    vec3 skyAt(vec3 d){ float h = max(d.y, 0.0); vec3 c = mix(horizon, zenith, pow(smoothstep(0.0, 0.75, h), 0.62)); float s = max(dot(d, sun), 0.0); c += sunCol * (pow(s, 6.0) * 0.10 + pow(s, 48.0) * 0.22) * (1.0 - night * 0.8); return c; }`;
  const HASH = `float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }`;
  const shared = { time: U.time, night: U.night, sun: U.sun, sunCol: U.sunCol, zenith: U.zenith, horizon: U.horizon, deep: U.deep, shallow: U.shallow, light: U.light, fogD: U.fog, waves: U.waves };

  const sky = () => new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: shared, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${SKY} ${HASH} varying vec3 d; void main(){ vec3 n = normalize(d), c = skyAt(n); float s = max(dot(n, sun), 0.0);
      c += sunCol * smoothstep(0.9993, 0.9997, s) * mix(9.0, 1.6, night);
      if (n.y > 0.015) { vec2 p = n.xz / (n.y + 0.12) * 1.1 + time * 0.006; float k = smoothstep(0.52, 0.86, fbm(p) + 0.12 * vnoise(p * 7.0)); float lit = 0.55 + 0.45 * pow(s, 3.0); c = mix(c, mix(horizon * 1.12, sunCol * 0.62 + zenith * 0.4, lit * (1.0 - night)), k * 0.72 * smoothstep(0.015, 0.2, n.y)); vec2 g = floor(n.xz / (n.y + 0.4) * 260.0); float h = hash(g); c += step(0.9965, h) * night * (1.0 - k) * (0.6 + 0.4 * sin(time * 2.0 + h * 900.0)) * 0.9; }
      gl_FragColor = vec4(c, 1.0); }` }));

  // Ripples: a small tile made of sine waves that repeat exactly at its edges.
  function ripples() {
    const N = 128, d = new Uint8Array(N * N * 4), R = I.rng('sea'), w = Array.from({ length: 26 }, () => { const m = 1 + Math.floor(R() * R() * 11), t = R() * TAU; return [Math.round(Math.cos(t) * m), Math.round(Math.sin(t) * m), R() * TAU, 1 / (0.8 + m * 0.75)]; });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, b = 0, h = 0; for (const [i, j, p, k] of w) { const q = ((i * x + j * y) / N) * TAU + p, c = Math.cos(q) * k; a += c * i; b += c * j; h += Math.sin(q) * k; } const o = (y * N + x) * 4; d[o] = clamp(128 + a * 11, 0, 255); d[o + 1] = clamp(128 + b * 11, 0, 255); d[o + 2] = clamp(128 + h * 26, 0, 255); d[o + 3] = 255; }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  const FOG = 'float fogOf(float d){ return 1.0 - exp(-pow(d * fogD, 2.0)); }';
  const water = () => { const m = new T.Mesh(new T.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: shared, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `${SKY} uniform vec3 deep, shallow; uniform float fogD, light; uniform sampler2D waves; ${FOG} varying vec3 w;
      void main(){ vec3 V = cameraPosition - w; float d = length(V); V /= d; vec2 p = w.xz; float t = time;
        vec3 a = texture2D(waves, p * 0.021 + vec2(t * 0.008, t * 0.005)).xyz, b = texture2D(waves, p.yx * 0.063 - vec2(t * 0.013, -t * 0.009)).xyz, c = texture2D(waves, p * 0.21 + vec2(-t * 0.03, t * 0.034)).xyz;
        vec2 n = (a.xy - 0.5) * 0.9 + (b.xy - 0.5) * 0.8 + (c.xy - 0.5) * 0.55 * smoothstep(90.0, 10.0, d); n *= mix(0.55, 0.16, smoothstep(20.0, 260.0, d));
        vec3 N = normalize(vec3(n.x, 1.0, n.y)); float F = 0.02 + 0.9 * pow(1.0 - max(dot(N, V), 0.0), 5.0); vec3 r = reflect(-V, N); r.y = abs(r.y);
        vec3 body = mix(deep, shallow, smoothstep(0.35, 0.85, a.z * 0.6 + b.z * 0.4) * 0.38); vec3 col = mix(body, skyAt(r), F);
        float s = max(dot(r, sun), 0.0); col += sunCol * (pow(s, 420.0) * 7.0 + pow(s, 60.0) * 0.22 * (1.0 - night * 0.85)) * mix(1.0, 0.16, night);
        col += vec3(1.0) * light * 0.28 * smoothstep(0.66, 0.82, c.z * 0.6 + texture2D(waves, p * 0.47 - t * 0.02).z * 0.4) * smoothstep(0.55, 0.75, b.z) * smoothstep(70.0, 15.0, d) * 0.55;
        gl_FragColor = vec4(mix(col, horizon, fogOf(d)), 1.0); }` })); m.renderOrder = -1; return m; };
  const shoalMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: shared, vertexShader: 'attribute vec2 k; varying vec2 v; varying vec3 w; void main(){ v = k; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform vec3 shallow, horizon; uniform float time, light, fogD; uniform sampler2D waves; ${FOG} varying vec2 v; varying vec3 w;
      void main(){ float n = texture2D(waves, w.xz * 0.11 + time * 0.01).z, m = texture2D(waves, w.zx * 0.31 - time * 0.02).z; float k = v.x + (n - 0.5) * 0.16;
        float a = pow(clamp(1.0 - k, 0.0, 1.0), 1.7) * 0.8; vec3 c = shallow * 1.5 + vec3(0.03, 0.07, 0.05) * light;
        float run = fract(time * 0.09 + n * 0.5 + sin(v.y * 3.0) * 0.12), edge = 0.46 * (1.0 - run); float foam = smoothstep(0.055, 0.0, abs(k - edge)) * run * smoothstep(0.35, 0.7, m + run * 0.25) + smoothstep(0.17, 0.08, k) * smoothstep(0.42, 0.62, m + 0.12);
        c = mix(c, vec3(1.0) * (0.25 + 0.95 * light), clamp(foam, 0.0, 1.0) * 0.85); a = max(a, clamp(foam, 0.0, 1.0) * 0.85) * smoothstep(1.0, 0.75, v.x);
        gl_FragColor = vec4(mix(c, horizon, fogOf(distance(cameraPosition, w))), a); }` });

  // Standard lit materials, taught to sway, glow at night, and rise out of the ground.
  const thingMat = grow => { const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.time, uNight: U.night, uGrow: grow }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aux; uniform float uTime, uGrow; varying float vGlow; ${GROW}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vGlow = aux.x; ${MOVE}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vGlow * vec3(1.0, 0.62, 0.24) * uNight * 1.9;'); }; m.customProgramCacheKey = () => 'thing'; return m; };
  const GROW = 'float rise(float t){ t = clamp(t, 0.0, 1.0); float k = t - 1.0; return t <= 0.0 ? 0.0 : 1.0 + 2.2 * k * k * k + 1.2 * k * k; }';
  const MOVE = 'float gr = rise((uGrow - aux.w) * 1.5); transformed.y = aux.z + (transformed.y - aux.z) * gr; transformed.xz += vec2(sin(uTime * 1.7 + transformed.x * 1.3 + transformed.z), cos(uTime * 1.3 + transformed.z * 1.7)) * aux.y;';

  // ---------------------------------------------------------------- islands
  const shoalMaterial = shoalMat();
  function put(node, isle) {
    if (node.isle) { node.group.clear(); node.isle.dispose(); node.land.material.dispose(); node.things.material.dispose(); }
    node.isle = isle; node.grow = { value: node.fresh === false ? 0 : 9 }; node.growing = node.fresh === false; node.fresh = false;
    const land = new T.Mesh(isle.land, new T.MeshLambertMaterial({ map: isle.map, vertexColors: true })); land.receiveShadow = true; land.castShadow = true;
    const things = new T.Mesh(isle.things, thingMat(node.grow)); things.castShadow = things.receiveShadow = true;
    const shoal = new T.Mesh(isle.shoal, shoalMaterial); shoal.renderOrder = 1;
    node.land = land; node.things = things; node.group.add(shoal, land, things); node.boats = [];
    if (isle.travel === 0 || isle.travel === 1) for (let i = 0; i < (isle.travel ? 1 : 3); i++) { const m = new T.Mesh(boatGeo, plainMat); m.castShadow = true; m.scale.setScalar(1.5); node.group.add(m); node.boats.push({ m, i }); }
    node.drones = []; if (isle.works === 0) for (let i = 0; i < 5; i++) { const m = new T.Mesh(droneGeo, plainMat); m.castShadow = true; m.scale.setScalar(1.25); node.group.add(m); node.drones.push(m); }
  }
  let boatGeo, droneGeo, plainMat; const still = { value: 9 };
  const sigOf = v => JSON.stringify([window.Island.answers(v.doc), v.seed, v.works, window.Island.describe(v.doc).filter(x => x.sign).map(x => x.slot)], (k, x) => (k === 'decision' ? undefined : x));
  function ensure(v, pos) { // v: { id, doc, seed, hours }
    let n = nodes.get(v.id); if (!n) { n = { id: v.id, group: new T.Group(), pos: new T.Vector3(), goal: new T.Vector3() }; const p = pos || berth(); n.pos.copy(p); n.goal.copy(p); n.group.position.copy(p); scene.add(n.group); nodes.set(v.id, n); }
    if (pos) n.goal.copy(pos); n.v = v; return n;
  }
  const berth = () => new T.Vector3(0, 0, (portrait() ? 30 : 34)); // open water in front of the others, for something new
  function dress(n, detail) { const sig = sigOf(n.v); if (n.sig === sig && n.detail >= detail) return false; const morph = n.sig !== undefined && n.sig !== sig; const isle = I.build(n.v.doc, { seed: n.v.seed, hours: n.v.hours, works: n.v.works, detail, before: n.sig === sig || morph ? n.isle : null }); n.sig = sig; n.detail = detail; n.fresh = morph || n.rises ? false : undefined; n.rises = false; if (n.fresh === undefined) n.fresh = true; put(n, isle); if (focus === n) people(n); return true; }

  // ---------------------------------------------------------------- where things are on the sea
  const portrait = () => W / H < 0.85;
  function slotFor(i, n) { if (portrait()) return new T.Vector3((i % 2 ? 1 : -1) * 8.6, 0, -i * 18); const cols = portrait() ? 2 : 4, gx = portrait() ? 25 : 28, gz = portrait() ? 25 : 27, row = Math.floor(i / cols), c = i % cols, j = (k => { const s = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return (s - Math.floor(s) - 0.5) * 5; }); return new T.Vector3((c - (cols - 1) / 2) * gx + (row % 2 ? 1 : -1) * (portrait() ? 4 : 7) + j(1), 0, -row * gz + j(2) + (cols === 4 ? Math.abs(c - 1.5) * 5 : 0)); }

  let labels = [], clusterTags = [];
  function shelves(groups, width) { // groups side by side, wrapped into rows; on a phone, one under another
    const at = new Map(), tags = [], tall = portrait(), gap = 26, rows = [[]]; let x = 0;
    if (tall) { let z = 0; for (const g of groups) { g.ids.forEach((id, i) => at.set(id, new T.Vector3((i % 2 ? 1 : -1) * 8.6, 0, z - i * 18))); tags.push({ text: g.label, ids: g.ids, pos: new T.Vector3(0, 0, z + 14) }); z -= g.ids.length * 18 + 26; } return { at, tags }; }
    for (const g of groups) { const n = g.ids.length, cols = n < 4 ? n : Math.ceil(n / 2), w = Math.max(34, cols * gap); if (x && x + w > width) { rows.push([]); x = 0; } rows[rows.length - 1].push({ g, cols, w, x }); x += w + 8; }
    let z = 0; for (const r of rows) { const end = r[r.length - 1], mid = (end.x + end.w) / 2, deep = Math.max(...r.map(c => Math.ceil(c.g.ids.length / c.cols)));
      for (const c of r) { const cx = c.x + c.w / 2 - mid; c.g.ids.forEach((id, i) => { const row = Math.floor(i / c.cols), here = Math.min(c.cols, c.g.ids.length - row * c.cols); at.set(id, new T.Vector3(cx + ((i % c.cols) - (here - 1) / 2) * gap, 0, z - row * gap)); }); tags.push({ text: c.g.label, ids: c.g.ids, pos: new T.Vector3(cx, 0, z + 15) }); }
      z -= deep * gap + 20; }
    return { at, tags };
  }
  function sea(v) {
    const want = new Set(v.list.map(x => x.id)); for (const [id, n] of nodes) if (!want.has(id)) { scene.remove(n.group); if (n.isle) n.isle.dispose(); nodes.delete(id); }
    clusterTags = []; const wide = portrait() ? 1 : 3;
    if (v.groups) { // each answer gets its own stretch of sea, and the islands sail there
      const plan = portrait() ? shelves(v.groups, 0) : [84, 110, 136, 162, 188].map(w => shelves(v.groups, w)).map(s => ({ ...s, view: takeIn(s.at) })).sort((a, b) => a.view.dist - b.view.dist)[0];
      for (const [id, p] of plan.at) ensure(v.list.find(q => q.id === id), p); clusterTags = plan.tags;
    } else v.list.forEach((x, i) => ensure(x, slotFor(i, v.list.length)));
  }
  const bounds = () => { const p = [...nodes.values()].map(n => n.goal); if (!p.length) return { x0: -30, x1: 30, z0: -60, z1: 0 }; return { x0: Math.min(...p.map(q => q.x)), x1: Math.max(...p.map(q => q.x)), z0: Math.min(...p.map(q => q.z)), z1: Math.max(...p.map(q => q.z)) }; };

  // ---------------------------------------------------------------- people, and what they do with their day
  let crowd = null; const M4 = new T.Matrix4(), Q = new T.Quaternion(), V3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), ONE = new T.Vector3();
  const SKIN = ['#f0c7a0', '#8d5b3c', '#c98f63', '#e3b088', '#6b432c'], ROBE = ['#d9622b', '#2f6ea3', '#e0a13c', '#f0e6d2', '#5d3f7a', '#2c4a6b', '#b5542f', '#7f9bb0'];
  let bodyGeo, headGeo;
  function people(n) {
    if (crowd) { crowd.group.removeFromParent(); crowd.body.dispose(); crowd.head.dispose(); crowd = null; } if (!n) return;
    const s = n.isle, R = I.rng(s.seed + 'folk'), count = s.houses.length ? Math.min(coarse ? 70 : 110, 12 + Math.round(s.houses.length * 1.6)) : 0; if (!count) return;
    const body = new T.InstancedMesh(bodyGeo, plainMat, count), head = new T.InstancedMesh(headGeo, plainMat, count); body.castShadow = true; body.frustumCulled = head.frustumCulled = false; body.instanceMatrix.setUsage(T.DynamicDrawUsage); head.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const list = Array.from({ length: count }, (_, i) => { const h = s.houses[i % s.houses.length]; body.setColorAt(i, new T.Color(ROBE[Math.floor(R() * ROBE.length)])); head.setColorAt(i, new T.Color(SKIN[Math.floor(R() * SKIN.length)])); const small = R() < 0.18 ? 0.68 : 0.92 + R() * 0.18; return { x: h[0], y: h[1], home: h, size: small, speed: 0.035 + R() * 0.03, turn: 0, off: R(), wait: R() * 4, to: null, seen: 1, field: s.spots.length && small > 0.8 && R() < 0.62 ? s.spots[Math.floor(R() * s.spots.length)] : null }; });
    const group = new T.Group(); group.add(body, head); n.group.add(group); crowd = { n, group, body, head, list, R };
  }
  // The working day starts at seven and lasts as long as the rules say. After it, people drift to the square and the shore. At night they go home.
  // When the source gives no hours, the figures still keep a day of eight, but the clock says nothing about work.
  const busy = (h, hours) => (h < 6.2 || h > 22 ? 'home' : h >= 7 && h < 7 + (hours ?? 8) ? 'work' : 'free');
  function placeFor(p, what, s, R) { const j = r => (R() - 0.5) * r; if (what === 'home') return p.home; if (what === 'work' && p.field) return [p.field[0] + j(0.1), p.field[1] + j(0.1)]; const c = s.villages.length && !s.town && R() < 0.7 ? s.villages[Math.floor(R() * s.villages.length)] : [0, 0]; if (R() < 0.12 && s.travel !== 2) return [s.harbour[0] * 0.9 + j(0.08), s.harbour[1] * 0.9 + j(0.08)]; const t = R() * TAU, r = 0.03 + Math.sqrt(R()) * 0.19; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; }
  function step(dt) {
    if (!crowd) return; const s = crowd.n.isle, what = busy(hour, s.hours), R = crowd.R;
    crowd.list.forEach((p, i) => {
      if (p.what !== what && p.off > 0) { p.off -= dt * 0.25; if (p.off <= 0) { p.what = what; p.to = null; p.wait = 0; p.off = 0.05 + R() * 0.9; } }
      if (!p.to) { p.wait -= dt; if (p.wait <= 0) { p.to = placeFor(p, p.what || what, s, R); p.wait = 2 + R() * 7; } }
      let moving = false; if (p.to) { const dx = p.to[0] - p.x, dy = p.to[1] - p.y, d = Math.hypot(dx, dy), k = p.speed * dt * (p.hero ? 0.55 : 1); if (d < k + 0.004) { p.to = null; } else { moving = true; p.x += (dx / d) * k; p.y += (dy / d) * k; const a = Math.atan2(dx, dy); let t = a - p.turn; t = Math.atan2(Math.sin(t), Math.cos(t)); p.turn += t * Math.min(1, dt * 6); } }
      const hide = (p.what || what) === 'home' && !p.to && !p.hero ? 0 : 1; p.seen += (hide - p.seen) * Math.min(1, dt * 3);
      const bob = moving ? Math.abs(Math.sin(U.time.value * 9 + i)) * 0.022 : 0, z = p.size * p.seen * (p.hero ? 1.12 : 1); V3.set(p.x * S, s.Y(p.x, p.y) + bob + (p.lift || 0), p.y * S); if (p.at) V3.copy(p.at); Q.setFromAxisAngle(UP, p.turn); ONE.setScalar(Math.max(0.0001, z)); M4.compose(V3, Q, ONE); crowd.body.setMatrixAt(i, M4); crowd.head.setMatrixAt(i, M4); p.pos = p.pos || new T.Vector3(); p.pos.copy(V3);
    });
    crowd.body.instanceMatrix.needsUpdate = crowd.head.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- clouds, birds and smoke
  let clouds, birds, smoke;
  function air() {
    const b = new K.Builder(), R = I.rng('cloud'); for (let i = 0; i < 9; i++) b.add('ball', (R() - 0.5) * 9, (R() - 0.4) * 1.2, (R() - 0.5) * 3.4, 3 + R() * 3.4, 1.7 + R() * 1.3, 2.6 + R() * 2, '#ffffff', { soft: true, shade: 0.12 });
    clouds = new T.InstancedMesh(b.geometry(), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#8fa6bd', emissiveIntensity: 0.16, transparent: true, opacity: 0.9 }), 13); clouds.frustumCulled = false; clouds.userData = Array.from({ length: 13 }, () => ({ x: (R() - 0.5) * 260, y: 21 + R() * 9, z: -R() * 170 + 25, s: 0.55 + R() * 0.75, r: R() * 0.8, v: 0.5 + R() * 0.7 })); scene.add(clouds);
    const wing = new T.BufferGeometry(); wing.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0.09, 0, 0, -0.09, 0.42, 0, -0.03, 0, 0, -0.09, 0, 0, 0.09, -0.42, 0, -0.03]), 3)); birds = new T.InstancedMesh(wing, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { time: U.time, light: U.light }, vertexShader: 'uniform float time; void main(){ vec3 p = position; p.y += abs(p.x) * 0.9 * sin(time * 9.0 + instanceMatrix[3][0]); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform float light; void main(){ gl_FragColor = vec4(vec3(0.92, 0.94, 0.97) * light, 1.0); }' }), 14); birds.frustumCulled = false; scene.add(birds);
    const P = 14 * 9, o = new Float32Array(P * 3), q = new Float32Array(P * 2), g = new T.BufferGeometry(); for (let i = 0; i < P; i++) { q[i * 2] = (i % 9) / 9; q[i * 2 + 1] = R(); } g.setAttribute('position', new T.BufferAttribute(o, 3)); g.setAttribute('q', new T.BufferAttribute(q, 2)); smoke = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, light: U.light, px: { value: 1 } }, vertexShader: 'attribute vec2 q; uniform float time, px; varying float a; void main(){ float t = fract(q.x + time * 0.09 + q.y); vec3 p = position + vec3(t * 1.1 + sin(t * 7.0 + q.y * 9.0) * 0.08, t * 1.9, -t * 0.3); a = smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.42; vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = px * (0.16 + t * 0.62) / -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float light; varying float a; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * light, a * smoothstep(1.0, 0.1, r)); }' })); smoke.frustumCulled = false; smoke.renderOrder = 3; smoke.visible = false;
  }
  function chimneys(n) { smoke.removeFromParent(); smoke.visible = !!n && n.isle.chimneys.length > 0; if (!smoke.visible) return; const p = smoke.geometry.attributes.position, c = n.isle.chimneys; for (let i = 0; i < p.count; i++) { const q = c[Math.floor(i / 9) % c.length]; p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true; n.group.add(smoke); }

  // ---------------------------------------------------------------- time of day
  let hour = 9.2, skipTo = null; const C = c => new T.Color(c);
  const KEYS = [ // sun height, then: sky top, horizon, sea, shallows, sunlight, its strength, sky light, ground light, strength
    [-0.35, '#0b1836', '#23406b', '#07182f', '#0f3a55', '#a9c2ff', 1.35, '#5f7fc4', '#2a3b5c', 1.75],
    [-0.02, '#2a3f7a', '#e88f66', '#12345a', '#2a7183', '#ff9a5a', 1.1, '#8f8fc4', '#5b4a50', 1.15],
    [0.2, '#3d7fc4', '#f8c994', '#115079', '#2fa3a6', '#ffc17a', 2.9, '#a9c4e8', '#8b7a58', 1.35],
    [0.55, '#1f74cf', '#bfe2f3', '#0b5788', '#27b3b4', '#fff0d2', 3.5, '#b8dbff', '#93935f', 1.45],
    [1.01, '#186ac8', '#c9e8f6', '#0a5a8e', '#2abfbd', '#fff6e4', 3.7, '#c0e0ff', '#98985f', 1.5]].map(k => k.map(x => (typeof x === 'string' ? C(x) : x)));
  let sunLight, hemi, lamp;
  function daylight(dt) {
    if (skipTo !== null) { let d = (skipTo - hour + 24) % 24; hour += Math.min(d, dt * Math.max(2.5, d * 1.4)); if (d < 0.03) skipTo = null; } else if (!calm.matches) hour += dt / (hour > 21 || hour < 5 ? 3 : 7); hour %= 24;
    const e = Math.sin(((hour - 5.6) / 13.2) * Math.PI) * (hour > 5.6 && hour < 18.8 ? 1 : 0) || Math.max(-0.35, -Math.min(Math.abs(hour - 5.6), Math.abs(hour - 18.8), 1.4) * 0.3); let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = clamp((e - a[0]) / (b[0] - a[0]), 0, 1), mix = (o, k) => o.copy(a[k]).lerp(b[k], t);
    mix(U.zenith.value, 1); mix(U.horizon.value, 2); mix(U.deep.value, 3); mix(U.shallow.value, 4); mix(sunLight.color, 5); sunLight.intensity = lerp(a[6], b[6], t); mix(hemi.color, 7); mix(hemi.groundColor, 8); hemi.intensity = lerp(a[9], b[9], t);
    const night = 1 - smooth(-0.12, 0.12, e); U.night.value = night; U.light.value = lerp(0.16, 1, smooth(-0.2, 0.3, e)); U.sunCol.value.copy(sunLight.color).multiplyScalar(lerp(0.5, 1, 1 - night));
    const p = ((hour - 5.6) / 13.2) * Math.PI; if (night > 0.6) U.sun.value.set(-0.45, 0.55, -0.7).normalize(); else U.sun.value.set(Math.cos(p) * -0.85, Math.max(0.16, Math.sin(p) * 0.85), lerp(-0.55, 0.5, smooth(0.1, 0.6, e))).normalize();
    scene.fog.color.copy(U.horizon.value); U.fog.value = scene.fog.density = 0.0036 * Math.min(1, 95 / pose.dist);
  }
  const clock = () => { const h = Math.floor(hour), m = Math.floor(((hour - h) * 60) / 10) * 10; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };

  // ---------------------------------------------------------------- camera
  const pose = { x: 0, y: 0, z: -30, yaw: 0, pitch: 0.95, dist: 190 }; let goal = { ...pose, dist: 80 }, flight = null, lastTouch = -9;
  const free = () => ({ w: Math.max(200, W - pad.l - pad.r), h: Math.max(180, H - pad.t - pad.b) }), FOV = 34, TAN = Math.tan((FOV / 2) * (Math.PI / 180));
  const fit = (half, tall) => { const f = free(); return Math.max(half / ((TAN * f.w) / H), tall / ((TAN * f.h) / H)); };
  function fly(to, secs) {
    goal = { ...goal, ...to }; goal.yaw = pose.yaw + Math.atan2(Math.sin(goal.yaw - pose.yaw), Math.cos(goal.yaw - pose.yaw)); if (calm.matches) { Object.assign(pose, goal); flight = null; return; }
    const d = Math.hypot(goal.x - pose.x, goal.z - pose.z) + Math.abs(goal.dist - pose.dist) * 0.5; flight = { from: { ...pose }, t: 0, dur: secs || clamp(0.9 + d / 55, 1, 2.8), hump: Math.min(26, d * 0.16) };
  }
  function camera(dt) {
    if (view.kind === 'life' && hero) { const h = hero.at || hero.pos; if (h) { const g = crowd.n.group.position; goal.x = g.x + h.x; goal.y = h.y + 0.34; goal.z = g.z + h.z; } }
    else if (focus && view.kind !== 'sea' && goal.track) { const g = focus.group.position; goal.x = g.x + goal.track.x; goal.z = g.z + goal.track.z; }
    if (flight) { flight.t += dt / flight.dur; const t = Math.min(1, flight.t), k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; for (const q of ['x', 'y', 'z', 'yaw', 'pitch', 'dist']) pose[q] = lerp(flight.from[q], goal[q], k); pose.dist += Math.sin(k * Math.PI) * flight.hump; if (t >= 1) flight = null; }
    else { const k = 1 - Math.exp(-dt * 7); for (const q of ['x', 'y', 'z', 'yaw', 'pitch', 'dist']) pose[q] += (goal[q] - pose[q]) * k; if (!calm.matches && !drag && U.time.value - lastTouch > 5) { if (view.kind === 'sea') goal.x += Math.sin(U.time.value * 0.05) * dt * 0.35; else if (view.kind !== 'life') goal.yaw += dt * 0.022; } }
    for (const q of ['l', 'r', 't', 'b']) padNow[q] += (pad[q] - padNow[q]) * (calm.matches ? 1 : 1 - Math.exp(-dt * 6));
    const c = Math.cos(pose.pitch); cam.position.set(pose.x + Math.sin(pose.yaw) * c * pose.dist, pose.y + Math.sin(pose.pitch) * pose.dist, pose.z + Math.cos(pose.yaw) * c * pose.dist);
    if (focus && view.kind !== 'sea') { const s = focus.isle, g = focus.group.position; if (s) { const x = (cam.position.x - g.x) / S, y = (cam.position.z - g.z) / S; if (Math.hypot(x, y) < 1.1) cam.position.y = Math.max(cam.position.y, s.Y(x, y) + 0.55); } }
    cam.position.y = Math.max(0.5, cam.position.y); cam.lookAt(pose.x, pose.y, pose.z); cam.setViewOffset(W, H, (padNow.r - padNow.l) / 2, (padNow.b - padNow.t) / 2, W, H); cam.near = clamp(pose.dist * 0.05, 0.12, 2); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  const isleView = n => { const d = fit(n.isle.radius * 1.06, n.isle.radius * 0.74); return { x: n.goal.x, y: 0.6, z: n.goal.z, yaw: 0.32, pitch: 0.56, dist: d, track: { x: 0, z: 0 } }; };
  // The nearest view from which every group can be seen at once, clear of the words in the top left corner.
  function takeIn(at) { const words = [...document.querySelectorAll('.lead .row, .lead .sorter, .lead #warn')].map(e => e.getBoundingClientRect()).filter(r => r.height), wx = words.length ? (Math.min(W * 0.6, Math.max(...words.map(r => Math.min(r.right, r.left + 352))) + 12) / W) * 2 - 1 : -1, wy = words.length ? 1 - (Math.max(...words.map(r => r.bottom)) / H) * 2 : 1;
    const p = 0.78, s = Math.sin(p), c = Math.cos(p), all = [...at.values()], zs = all.map(q => q.z), z0 = Math.min(...zs), z1 = Math.max(...zs), pts = all.flatMap(q => [[-11, -8], [11, -8], [-11, 24], [11, 24]].map(o => [q.x + o[0], q.z + o[1]]));
    for (let d = 70; d < 300; d += 5) for (let x = -40; x <= 0; x += 8) for (let z = z0; z < z1 + 20; z += 3) if (pts.every(([u, w]) => { const e = w - z, k = (d - c * e) * TAN, sx = (u - x) / k / (W / H), sy = (-s * e) / k; return Math.abs(sx) < 0.97 && sy < 0.76 && sy > -0.96 && !(sx < wx && sy - 40 / H > wy); })) return { x, y: 0, z, yaw: 0, pitch: p, dist: d, track: null };
    return { x: 0, y: 0, z: (z0 + z1) / 2, yaw: 0, pitch: p, dist: 300, track: null }; }
  const seaView = () => { if (clusterTags.length && !portrait() && !view.at) return takeIn(new Map([...nodes].map(([id, n]) => [id, n.goal]))); const b = bounds(), x = view.at ? clamp(view.at.x, b.x0, b.x1) : (b.x0 + b.x1) / 2, z = view.at ? clamp(view.at.z, b.z0, b.z1) : portrait() ? b.z1 - (clusterTags.length ? -4 : 27) : clusterTags.length ? (b.z0 + b.z1) / 2 + 6 : b.z1 - 24; return { x, y: 0, z, yaw: 0, pitch: portrait() ? 0.66 : 0.43, dist: portrait() ? 104 : clamp(((b.x1 - b.x0) / 2 + 13) / ((TAN * free().w) / H), 70, clusterTags.length ? 185 : 92), track: null }; };

  // ---------------------------------------------------------------- labels, which are ordinary page elements placed over the scene
  const tmp = new T.Vector3(); const spot = (x, y, z) => { tmp.set(x, y, z).project(cam); return tmp.z < 1 ? { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H, z: tmp.z } : null; };
  function relabel() {
    pins.replaceChildren(); labels = []; const add = (cls, html, get, act, title) => { const e = document.createElement(act ? 'button' : 'div'); e.className = 'pin ' + cls; e.innerHTML = html; if (act) { e.type = 'button'; e.tabIndex = -1; e.onclick = act; } if (title) e.title = title; pins.append(e); labels.push({ e, get, cls }); return e; }, text = s => { const d = document.createElement('i'); d.textContent = s; return d.innerHTML; };
    if (view.kind === 'sea') { blocks = [...document.querySelectorAll('.lead > *, .top nav, .top .brand, .foot p')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom]); for (const x of view.list) add('name', `<b>${text(x.name)}</b><span>${text(x.line || '')}</span>`, () => { const n = nodes.get(x.id); return n && spot(n.group.position.x, 0, n.group.position.z + (n.isle ? n.isle.radius * 0.92 : 9)); }, () => handlers.open?.(x.id)).dataset.isle = x.id; for (const t of clusterTags) { add('cluster', `${text(t.text)}`, () => spot(t.pos.x, 0, t.pos.z)); Object.assign(labels[labels.length - 1], { pos: t.pos, long: Math.max(...t.text.split(' ').map(w => w.length)) }); } }
    if ((view.kind === 'isle' || view.kind === 'build') && focus?.isle) for (const p of view.pins || []) { const a = focus.isle.anchors[p.slot]; if (a) add('dot', `<b><i>${text(p.label)}</i><u>${text(p.ask)}</u><em>${text(p.answer)}</em></b>`, () => { const g = focus.group.position; return spot(g.x + a.x, a.y + 0.35, g.z + a.z); }, () => { look(p.slot); handlers.slot?.(p.slot); }).dataset.slot = p.slot; }
    if (view.kind === 'pair') view.both.forEach(x => add('name', `<b>${text(x.name)}</b>`, () => { const n = nodes.get(x.id); return n && spot(n.group.position.x, 0, n.group.position.z + 10); }));
    if (view.kind === 'life') add('you', `<b>You</b>`, () => { const h = hero && (hero.at || hero.pos); if (!h) return null; const g = crowd.n.group.position; return spot(g.x + h.x, h.y + 0.62, g.z + h.z); });
  }
  let blocks = []; // where the page's own words are, so names keep clear of them
  function place() { const taken = view.kind === 'sea' ? blocks.slice() : [[0, 0, W, padNow.t * 1.25], [0, 0, 310, portrait() ? 0 : 130]]; near(); const on = labels.map(l => ({ l, p: l.get() })).filter(x => { const ok = x.p && x.p.x > -90 && x.p.x < W + 90 && x.p.y > 0 && x.p.y < H - padNow.b * 0.96 + 40 && x.p.x < W - padNow.r + 40; x.l.e.style.visibility = ok ? 'visible' : 'hidden'; return ok; }).sort((a, b) => rank(a.l) - rank(b.l) || a.p.z - b.p.z);
    for (const { l, p } of on) {
      const lit = l.e.classList.contains('on'); if (l.lit !== lit || !l.w) { l.lit = lit; l.e.classList.remove('min'); l.e.style.setProperty('--up', '0px'); l.w = l.e.offsetWidth; l.h = l.e.offsetHeight; }
      if (l.cls === 'dot') { place1(l, p, lit, taken); continue; } if (l.cls === 'cluster') { heading(l, p, taken); continue; }
      const edge = lit && l.cls === 'name' ? clamp(p.x, l.w / 2 + 4, Math.max(l.w / 2 + 4, W - l.w / 2 - 4)) : p.x; p.x = edge; const r = [p.x - l.w / 2, p.y, p.x + l.w / 2, p.y + l.h], hit = l.cls === 'name' && taken.some(q => overlap(r, q)); const small = hit && !lit; l.e.classList.toggle('min', small); if (!small) taken.push(Object.assign(r, { name: l })); l.e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; l.e.style.opacity = l.cls === 'name' ? clamp(2.4 - Math.max(0, (p.z - 0.985) * 90), 0.35, 1) : 1; } }
  // A group's heading is as wide as the room beside its neighbours allows, and drops below the names in its own row. Names from other rows give way to it.
  function heading(l, p, taken) {
    const beside = clusterTags.filter(t => t.pos !== l.pos && Math.abs(t.pos.z - l.pos.z) < 1).map(t => spot(t.pos.x, 0, t.pos.z)).filter(Boolean).map(q => Math.abs(q.x - p.x) - 14);
    const room = Math.max(64, Math.floor(Math.min(...beside, 240) / 6) * 6); if (l.room !== room) { l.room = room; const st = l.e.style; st.width = room + 'px'; st.marginLeft = -room + 'px'; st.translate = room / 2 + 'px 0'; st.fontSize = room < l.long * 14 ? (room / (l.long * 0.6)).toFixed(1) + 'px' : ''; l.w = l.e.offsetWidth; l.h = l.e.offsetHeight; }
    const row = new Set(clusterTags.filter(t => Math.abs(t.pos.z - l.pos.z) < 1).flatMap(t => t.ids)), box = () => [p.x - l.w / 2, p.y, p.x + l.w / 2, p.y + l.h];
    for (let i = 0; i < 6; i++) { const q = taken.find(q => q.name && row.has(q.name.e.dataset.isle) && overlap(box(), q)); if (!q) break; p.y = q[3] + 3; }
    for (const q of taken.filter(q => q.name && overlap(box(), q))) { q.name.e.classList.add('min'); taken.splice(taken.indexOf(q), 1); }
    taken.push(box()); l.e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; l.e.style.opacity = 1;
  }
  const overlap = (r, q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1], QUIET = new Set(['settlement', 'property', 'nature']); // the last to get words when there is little room
  const rank = l => (l.cls === 'cluster' ? 4 : l.e.classList.contains('on') ? 0 : l.e.dataset.slot === 'tech' ? 1 : QUIET.has(l.e.dataset.slot) ? 3 : 2);
  const STEMS = [0, -16, 20, 40, 60, 80, 100, 120].flatMap(k => [[k, 0], [k, 0.25], [k, -0.25], [k, 0.47], [k, -0.47]]);
  // A marker on a building. It stands on a taller stem when that keeps its words clear of the others, and shrinks to a dot only if nothing fits.
  function place1(l, p, lit, taken) {
    const wide = W - padNow.r, fit1 = q => clamp(q, l.w / 2 + 6, Math.max(l.w / 2 + 6, wide - l.w / 2 - 6)); let x = fit1(p.x); const box = up => [x - l.w / 2, p.y - l.h - up, x + l.w / 2, p.y - 20 - up]; let up = 0, fits = false;
    if (lit) { up = Math.min(0, p.y - l.h - padNow.t * 1.25 - 4); fits = true; } else for (const [k, side] of [l.was || STEMS[0], ...STEMS]) { x = fit1(p.x + side * l.w); if (box(k)[1] > padNow.t * 1.25 && !taken.some(q => overlap(box(k), q))) { up = k; fits = true; l.was = [k, side]; break; } }
    if (fits) taken.push(box(up)); l.e.classList.toggle('min', !fits); l.e.style.setProperty('--up', (lit ? 0 : up).toFixed(0) + 'px'); l.e.style.setProperty('--dx', (fits ? p.x - x : 0).toFixed(1) + 'px'); l.e.style.opacity = 1;
    l.e.style.transform = `translate(${(fits ? x : p.x).toFixed(1)}px, ${(p.y - (lit ? up : 0)).toFixed(1)}px)`;
  }
  // On a touch screen nothing can hover, so the island nearest the middle says what it is.
  function near() {
    if (view.kind !== 'sea' || !coarse || clusterTags.length) return; let best = null, d0 = 1e9; const names = labels.filter(l => l.cls === 'name');
    for (const l of names) { const p = l.get(); if (!p) continue; const d = Math.hypot(p.x - W / 2, (p.y - H * 0.54) * 1.3) - (l.e.classList.contains('on') ? 40 : 0); if (d < d0) { d0 = d; best = l; } } names.forEach(l => l.e.classList.toggle('on', l === best));
  }
  function look(slot) { const a = focus?.isle?.anchors[slot]; labels.forEach(l => l.e.classList.toggle('on', l.e.dataset.slot === slot)); if (!a) return false; note(4); fly({ y: a.y * 0.6, dist: fit(a.dist * 0.62, a.dist * 0.42), pitch: 0.42, track: { x: a.x, z: a.z } }, 1.3); goal.yaw = pose.yaw; return true; }

  // ---------------------------------------------------------------- touch, mouse, wheel
  let drag = null; const pointers = new Map();
  function input() {
    const at = e => ({ x: e.clientX, y: e.clientY });
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, at(e)); if (pointers.size === 1) drag = { ...at(e), sx: e.clientX, sy: e.clientY, moved: 0, vx: 0, vy: 0 }; else drag && (drag.moved = 99); pinch = null; lastTouch = U.time.value; });
    let pinch = null;
    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) { if (view.kind === 'sea') hover(e); return; } const p = pointers.get(e.pointerId), q = at(e); pointers.set(e.pointerId, q); lastTouch = U.time.value;
      if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(a.y - b.y, a.x - b.x); if (pinch) { stop(); goal.dist = zoom(goal.dist * (pinch.d / d)); if (view.kind !== 'sea') goal.yaw += an - pinch.an; } pinch = { d, an }; return; }
      const dx = q.x - p.x, dy = q.y - p.y; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved < 7) return; stop();
      if (view.kind === 'sea') { const k = (pose.dist * TAN * 2) / H; goal.x -= dx * k; goal.z -= (dy * k) / Math.sin(pose.pitch); const b = bounds(); goal.x = clamp(goal.x, b.x0 - 6, b.x1 + 6); goal.z = clamp(goal.z, b.z0 - 6, b.z1 + 10); } else { goal.yaw -= dx * 0.0055; goal.pitch = clamp(goal.pitch + dy * 0.004, 0.1, 1.35); }
    });
    const up = e => { pointers.delete(e.pointerId); if (drag && !pointers.size) { if (drag.moved < 7 && e.type === 'pointerup') tap(e.clientX, e.clientY); drag = null; } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); stop(); lastTouch = U.time.value; goal.dist = zoom(goal.dist * Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === '+' || e.key === '=') goal.dist = zoom(goal.dist * 0.85); else if (e.key === '-') goal.dist = zoom(goal.dist * 1.18); else if (k) { stop(); if (view.kind === 'sea') { goal.x += k[0] * 8; goal.z += k[1] * 8; } else { goal.yaw += k[0] * 0.2; goal.pitch = clamp(goal.pitch - k[1] * 0.1, 0.1, 1.35); } } else return; e.preventDefault(); lastTouch = U.time.value; });
  }
  const stop = () => { if (flight) { flight = null; goal = { ...goal, x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, pitch: pose.pitch, dist: pose.dist }; if (focus && view.kind !== 'sea') goal.track = { x: pose.x - focus.group.position.x, z: pose.z - focus.group.position.z }; } };
  const zoom = d => (view.kind === 'sea' ? clamp(d, 34, 300) : view.kind === 'life' ? clamp(d, 2, 12) : (view.kind === 'isle' && d > 78 && handlers.out && setTimeout(handlers.out), clamp(d, 5, 80)));
  const under = (x, y) => { const v = new T.Vector3((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(cam).sub(cam.position), t = -cam.position.y / v.y; return t > 0 ? v.multiplyScalar(t).add(cam.position) : null; };
  const isleAt = (x, y) => { const p = under(x, y); if (!p) return null; let best = null, d0 = 12; for (const n of nodes.values()) { const d = Math.hypot(n.group.position.x - p.x, n.group.position.z - p.z + 1); if (d < d0) { d0 = d; best = n; } } return best; };
  let over = null; function hover(e) { const n = isleAt(e.clientX, e.clientY); if (n === over) return; over = n; canvas.style.cursor = n ? 'pointer' : 'grab'; labels.forEach((l, i) => l.cls === 'name' && l.e.classList.toggle('on', !!n && view.list[i]?.id === n.id)); }
  function tap(x, y) {
    if (view.kind === 'sea') { const n = isleAt(x, y); if (n) handlers.open?.(n.id); return; }
    if (view.kind !== 'isle' && view.kind !== 'build') return; let best = null, d0 = 60; for (const p of view.pins || []) { const a = focus?.isle?.anchors[p.slot]; if (!a) continue; const g = focus.group.position, q = spot(g.x + a.x, a.y * 0.6, g.z + a.z); if (q) { const d = Math.hypot(q.x - x, q.y - y); if (d < d0) { d0 = d; best = p.slot; } } }
    if (best) { look(best); handlers.slot?.(best); }
  }

  // ---------------------------------------------------------------- a life
  let hero = null, sail = null;
  function live(v) { hero = null; sail = null; if (!crowd) return; const s = crowd.n.isle, p = crowd.list[0]; hero = p; p.hero = true; p.size = 1; const start = v.where === 'field' && s.spots.length ? s.spots[0] : v.where === 'shore' ? s.harbour.map(q => q * 0.86) : s.town ? [0.02, 0.09] : s.villages[0] || s.houses[0] || [0, 0.1]; p.x = start[0]; p.y = start[1]; p.home = start; p.field = v.where === 'field' ? start : null; p.what = 'work'; p.off = 1e9; p.seen = 1; p.at = null; step(0); if (hour < 6.5 || hour > 19) { hour = 8.5; } }
  function leave(way) { // way: 0 freely, 1 with permission, 2 not normally, undefined: not said
    if (!hero) return; const s = crowd.n.isle, h = s.harbour; skipTo = 18.1; const dir = new T.Vector3(h[0], 0, h[1]).normalize();
    if (way === 0 && focus.boats.length) { sail = { t: 0, from: new T.Vector3(h[0] * S, 0, h[1] * S).addScaledVector(dir, 3), dir }; fly({ dist: 9, pitch: 0.26, yaw: Math.atan2(-dir.x, -dir.z) + 0.5 }, 2.4); }
    else { hero.x = h[0] * 0.84; hero.y = h[1] * 0.84; hero.to = null; hero.wait = 1e9; hero.turn = Math.atan2(dir.x, dir.z); fly({ dist: 5.2, pitch: 0.2, yaw: Math.atan2(-dir.x, -dir.z) + 0.25 }, 2.4); }
  }
  function stay() { skipTo = 17.4; fly({ dist: 7, pitch: 0.3, yaw: pose.yaw + 0.9 }, 3); }

  // ---------------------------------------------------------------- sound, made on the spot; nothing is downloaded
  let ac = null, mixr = null, on = false, surf, windG, nextBird = 0;
  function sound(want) {
    on = want; if (on && !ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); mixr = ac.createGain(); mixr.gain.value = 0; mixr.connect(ac.destination); const buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 6; }
      const noise = (type, f, q) => { const s = ac.createBufferSource(), a = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; a.type = type; a.frequency.value = f; a.Q.value = q; g.gain.value = 0; s.connect(a).connect(g).connect(mixr); s.start(0, Math.random() * 3); return g; }; surf = noise('lowpass', 520, 0.4); windG = noise('bandpass', 900, 0.8);
      [130.8, 196, 261.6, 329.6].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), m = ac.createOscillator(), mg = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = 0.018; m.frequency.value = 0.05 + i * 0.021; mg.gain.value = 0.014; m.connect(mg).connect(g.gain); o.connect(g).connect(mixr); o.start(); m.start(); });
    }
    if (ac) { if (on) ac.resume(); mixr.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.4); }
  }
  const tone = (f, t, len, vol, type = 'sine', to) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(mixr); o.start(t); o.stop(t + len + 0.05); };
  const note = i => { if (on && ac) tone([261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3][i % 8] * 2, ac.currentTime, 1.4, 0.07); };
  function hear() { if (!on || !ac) return; const t = ac.currentTime, n = U.night.value; surf.gain.setTargetAtTime((0.2 + 0.13 * Math.sin(U.time.value * 0.7)) * clamp(1.25 - pose.dist / 190, 0.35, 1), t, 0.3); windG.gain.setTargetAtTime(clamp(pose.dist / 900, 0.01, 0.13), t, 0.6); if (U.time.value > nextBird) { nextBird = U.time.value + (n > 0.5 ? 0.9 : 3 + Math.random() * 6); if (n > 0.5) for (let i = 0; i < 4; i++) tone(4100, t + i * 0.055, 0.04, 0.008, 'triangle'); else for (let i = 0; i < 2 + Math.random() * 3; i++) tone(1500 + Math.random() * 500, t + i * 0.24, 0.2, 0.016, 'triangle', 950); } }

  // ---------------------------------------------------------------- the picture: bloom, a miniature-lens blur at the edges, colour and a soft vignette
  let RT, D = [], screen, tri, copyMat, upMat, finalMat;
  const pass = (frag, uniforms) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 u; ' + frag });
  function lens() {
    screen = new T.Scene(); tri = new T.Mesh(new T.PlaneGeometry(2, 2)); tri.frustumCulled = false; screen.add(tri);
    copyMat = pass('uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = texture2D(a, u).rgb * 4.0; c += texture2D(a, u + px * vec2(-1,-1)).rgb + texture2D(a, u + px * vec2(1,-1)).rgb + texture2D(a, u + px * vec2(-1,1)).rgb + texture2D(a, u + px).rgb; gl_FragColor = vec4(min(c / 8.0, vec3(12.0)), 1.0); }', { a: { value: null }, px: { value: new T.Vector2() } });
    finalMat = pass(`uniform sampler2D a, b1, b2, b3; uniform float focusY, blur, night, aspect; vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      void main(){ vec3 c = texture2D(a, u).rgb, s = texture2D(b1, u).rgb, m = texture2D(b2, u).rgb, l = texture2D(b3, u).rgb; float d = smoothstep(0.16, 0.62, abs(u.y - focusY)) * blur; c = mix(c, s, clamp(d * 2.2, 0.0, 1.0)); c = mix(c, m, clamp(d * 1.8 - 0.75, 0.0, 0.85));
        c = mix(c, (s + m + l * 1.4) / 3.4, 0.05 + 0.06 * night); c = aces(c * 0.72); float g = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(g), c, 1.13); vec2 q = (u - 0.5) * vec2(min(aspect, 1.4), 1.0); c *= 1.0 - dot(q, q) * 0.42;
        c = mix(12.92 * c, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0); }`, { a: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, focusY: { value: 0.5 }, blur: { value: 1 }, night: U.night, aspect: { value: 1 } });
  }
  function draw() {
    gl.setRenderTarget(RT); gl.render(scene, cam); tri.material = copyMat; let from = RT; for (const d of D) { copyMat.uniforms.a.value = from.texture; copyMat.uniforms.px.value.set(1 / from.width, 1 / from.height); gl.setRenderTarget(d); gl.render(screen, cam); from = d; }
    const f = finalMat.uniforms; f.a.value = RT.texture; f.b1.value = D[1].texture; f.b2.value = D[2].texture; f.b3.value = D[4].texture; f.aspect.value = W / H; f.focusY.value = 1 - (padNow.t + (H - padNow.t - padNow.b) * (view.kind === 'sea' ? 0.6 : 0.52)) / H; f.blur.value = view.kind === 'life' ? 0.75 : view.kind === 'sea' ? 0.5 : 0.8; tri.material = finalMat; gl.setRenderTarget(null); gl.render(screen, cam);
  }
  function size() {
    W = innerWidth; H = innerHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; const w = Math.round(W * ratio), h = Math.round(H * ratio), mk = (x, y, o) => new T.WebGLRenderTarget(Math.max(1, x), Math.max(1, y), { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false, ...o });
    RT?.dispose(); D.forEach(d => d.dispose()); RT = mk(w, h, { depthBuffer: true, samples: ratio < 1.6 ? 4 : 2 }); D = [2, 4, 8, 16, 32].map(k => mk(w / k, h / k)); if (smoke) smoke.material.uniforms.px.value = (h / 2) / TAN; labels.forEach(l => (l.w = l.h = 0));
  }

  // ---------------------------------------------------------------- the loop
  let hushed = 0, last = 0, rest = 0, slow = 0, frames = 0, handle = 0, tick = 0; const TIMES = [];
  function frame(now) {
    handle = requestAnimationFrame(frame); if (document.hidden || dead) { last = now; return; } const raw = (now - last) / 1000, dt = clamp(raw, 0.001, 0.05); if (view.kind === 'idle' && coarse && tick > 30 && ++rest % 4) return; if (coarse && now < hushed && ++rest % 6) return; last = now; U.time.value += dt; tick++; update(dt); draw(); if (tick === 3) canvas.classList.add('lit'); // mostly covered by the page: draw less often, to spare the battery
    // Keep it smooth: if frames are slow for a while, draw fewer pixels. If they stay very slow, fall back to the flat drawings.
    if (!queue.length && raw < 1 && now > hushed + 400) { TIMES.push(raw); if (TIMES.length >= 60) { const m = TIMES.sort((a, b) => a - b)[30]; TIMES.length = 0; if (view.kind === 'idle') slow = 0; else if (m > 0.026 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.8); size(); } else if (m > 0.04 && sunLight.castShadow) sunLight.castShadow = false; else if (m > 0.12 && !World.stubborn) { if (++slow > 2) World.off('slow'); } else slow = 0; } }
  }
  const queue = []; // islands still to be built, nearest first, one per frame so the page never freezes
  function update(dt) {
    const n = queue.shift(); if (n && nodes.get(n.id) === n) { dress(n, n === focus ? 1 : coarse ? 0 : 0.5); if (n === focus) after(); }
    daylight(dt); let moving = false;
    for (const q of nodes.values()) { const d = q.goal.distanceTo(q.pos); if (d > 0.02) { moving = true; q.pos.lerp(q.goal, 1 - Math.exp(-dt * (calm.matches ? 99 : 2.1))); } q.group.position.set(q.pos.x, 0, q.pos.z); if (q.growing) { q.grow.value += dt; if (q.grow.value > 2.6) { q.growing = false; q.grow.value = 9; } }
      if (q.boats && q.isle) for (const b of q.boats) { const s = q.isle, t = U.time.value * 0.045 + b.i * 2.1, a = 1.15 + (b.i ? 0.45 : 0.2) + (s.travel === 0 && b.i ? t : 0), k = s.coast(a) * S * (b.i ? 1.3 + b.i * 0.1 : 1.13); if (!(sail && q === focus && b.i === 0)) { b.m.position.set(Math.cos(a) * k, 0.02 + Math.sin(U.time.value * 1.4 + b.i) * 0.03, Math.sin(a) * k); b.m.rotation.set(Math.sin(U.time.value * 1.1 + b.i) * 0.05, -a - Math.PI / 2, Math.sin(U.time.value * 0.9 + b.i) * 0.04); } } }
    for (const q of nodes.values()) if (q.drones?.length) q.drones.forEach((m, i) => { // back and forth between the hub and people's homes
      const s = q.isle, a = s.anchors.tech, h = s.houses[(i * 5) % s.houses.length] || [0, 0], p = (U.time.value * 0.05 + i * 0.41) % 2, k = smooth(0.06, 0.94, p < 1 ? p : 2 - p), x = a.x + (h[0] * S - a.x) * k, z = a.z + (h[1] * S - a.z) * k; m.position.set(x, 1.35 + Math.sin(k * Math.PI) * 1.1 + Math.sin(U.time.value * 2 + i) * 0.04, z); m.rotation.y = Math.atan2(h[0] * S - a.x, h[1] * S - a.z); });
    if (sail && hero) { sail.t += dt; const p = sail.from.clone().addScaledVector(sail.dir, Math.pow(Math.max(0, sail.t - 0.8), 1.4) * 0.55), b = focus.boats[0].m; b.position.copy(p).setY(0.03 + Math.sin(U.time.value * 1.5) * 0.04); b.rotation.set(0, Math.atan2(sail.dir.x, sail.dir.z) - Math.PI / 2, Math.sin(U.time.value) * 0.05); hero.at = p.clone().setY(0.34); hero.turn = Math.atan2(sail.dir.x, sail.dir.z); }
    if (focus?.isle) { const g = focus.group.position; lamp.position.set(g.x, 2.6, g.z + 0.4); lamp.intensity = U.night.value * 26; } else lamp.intensity = 0;
    step(dt); camera(dt);
    clouds.userData.forEach((c, i) => { c.x += c.v * dt; if (c.x > 170) c.x = -170; const lift = view.kind === 'sea' ? 1 : 1.5; V3.set(c.x + pose.x * 0.4, c.y * lift, c.z + (view.kind === 'sea' ? -20 : -45)); Q.setFromAxisAngle(UP, c.r); const gap = V3.distanceTo(cam.position); ONE.setScalar(Math.max(0.001, c.s * smooth(38, 62, gap))); M4.compose(V3, Q, ONE); clouds.setMatrixAt(i, M4); }); clouds.instanceMatrix.needsUpdate = true;
    birds.visible = U.night.value < 0.6; for (let i = 0; i < 14; i++) { const t = U.time.value * (0.16 + (i % 4) * 0.02) + i * 1.7, r = 7 + (i % 5) * 2.2; V3.set(pose.x + Math.cos(t) * r, 5.5 + (i % 3) * 1.4 + Math.sin(t * 2.3) * 0.6, pose.z + Math.sin(t) * r); Q.setFromAxisAngle(UP, -t); ONE.setScalar(1.1); M4.compose(V3, Q, ONE); birds.setMatrixAt(i, M4); } birds.instanceMatrix.needsUpdate = true;
    const reach = view.kind === 'sea' ? clamp(pose.dist * 0.75, 30, 90) : view.kind === 'pair' ? 30 : view.kind === 'life' ? 8 : 14; const c = sunLight.shadow.camera; if (Math.abs(c.right - reach) > reach * 0.05) { c.left = c.bottom = -reach; c.right = c.top = reach; c.updateProjectionMatrix(); sunLight.shadow.normalBias = reach * 0.0016; }
    const snap = (reach * 2) / sunLight.shadow.mapSize.x * 4, cx = Math.round((focus && view.kind !== 'sea' && view.kind !== 'life' && view.kind !== 'pair' ? focus.group.position.x : pose.x) / snap) * snap, cz = Math.round((focus && view.kind !== 'sea' && view.kind !== 'life' && view.kind !== 'pair' ? focus.group.position.z : pose.z) / snap) * snap; sunLight.target.position.set(cx, 0, cz); sunLight.position.copy(U.sun.value).multiplyScalar(110).add(sunLight.target.position); sunLight.target.updateMatrixWorld();
    skyMesh.position.copy(cam.position); seaMesh.position.set(Math.round(cam.position.x), 0, Math.round(cam.position.z)); place(); if (tick % 12 === 0) { hear(); handlers.clock?.(clock(), focus?.isle ? (focus.isle.hours == null ? 'No working hours given' : { home: 'People are at home', work: 'People are at work', free: 'People are free' }[busy(hour, focus.isle.hours)]) : '', U.night.value > 0.5); }
  }
  let skyMesh, seaMesh;
  // The side from which no house stands between the camera and the person.
  const openView = () => { const s = focus.isle, far = portrait() ? 6 : 5; let best = 0.5, d0 = -1; for (let i = 0; i < 16; i++) { const a = 0.5 + i * 0.3927; let d = 9; for (const h of s.houses) for (const k of [0.45, 0.75, 1]) d = Math.min(d, Math.hypot(h[0] * S - hero.x * S - Math.sin(a) * far * k, h[1] * S - hero.y * S - Math.cos(a) * far * k)); if (d > 1.3) return a; if (d > d0) { d0 = d; best = a; } } return best; };
  // What still has to happen once the island in focus exists.
  function after() { people(focus); chimneys(focus); if (view.kind === 'life') { live(view); fly({ dist: portrait() ? 6.4 : 5.2, pitch: 0.34, yaw: openView(), track: null }, 2.6); } else if (view.kind === 'isle' || view.kind === 'build') { if (view.fresh) fly(isleView(focus)); } relabel(); if (view.slot && view.kind !== 'life') look(view.slot); }

  // ---------------------------------------------------------------- what the pages can ask for
  const World = (window.World = {
    ready: false, stubborn: false, error: null,
    start(cv, pinBox, h) {
      canvas = cv; pins = pinBox; handlers = h; ratio = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 1.5);
      const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !World.stubborn }); if (!probe) { World.error = 'no 3D graphics here'; return false; } const info = probe.getExtension('WEBGL_debug_renderer_info'), chip = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''; probe.getExtension('WEBGL_lose_context')?.loseContext(); if (!World.stubborn && /swiftshader|llvmpipe|software|basic render/i.test(chip)) { World.error = 'no graphics chip'; return false; }
      try { gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !World.stubborn }); } catch (e) { World.error = 'no 3D graphics here'; return false; }
      if (!gl.getContext().getExtension('EXT_color_buffer_float') && !gl.getContext().getExtension('EXT_color_buffer_half_float')) { World.error = 'graphics chip too old'; gl.dispose(); return false; }
      gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NoToneMapping; scene = new T.Scene(); scene.fog = new T.FogExp2('#c9e8f6', U.fog.value); cam = new T.PerspectiveCamera(FOV, 1, 0.5, 900);
      sunLight = new T.DirectionalLight('#fff', 3); sunLight.castShadow = true; sunLight.shadow.mapSize.setScalar(coarse ? 1536 : 2048); sunLight.shadow.camera.far = 240; sunLight.shadow.bias = -0.0004; hemi = new T.HemisphereLight('#bcd', '#997', 1.4); lamp = new T.PointLight('#ffae55', 0, 11, 1.4); scene.add(sunLight, sunLight.target, hemi, lamp);
      U.waves.value = ripples(); skyMesh = sky(); skyMesh.renderOrder = -2; seaMesh = water(); seaMesh.frustumCulled = skyMesh.frustumCulled = false; scene.add(skyMesh, seaMesh); plainMat = thingMat(still);
      const b = new K.Builder(); K.boat(b); boatGeo = b.geometry(); const f = new K.Builder(); K.drone(f); droneGeo = f.geometry(); const p = new K.Builder(); p.add('taper', 0, 0, 0, 0.15, 0.21, 0.12, '#ffffff', { shade: 0.35 }); bodyGeo = p.geometry(); const q = new K.Builder(); q.add('ball', 0, 0.265, 0, 0.105, 0.12, 0.105, '#ffffff', { soft: true, shade: 0.15 }); headGeo = q.geometry();
      air(); lens(); size(); input(); addEventListener('resize', () => { if (dead) return; const was = portrait(); size(); if (view.kind === 'sea' && was !== portrait()) World.show(view); else if (view.kind === 'sea') fly(seaView(), 0.5); });
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); World.off('lost'); }); daylight(0); World.ready = true; last = performance.now(); handle = requestAnimationFrame(frame); return true;
    },
    // kind: 'sea' { list, groups }, 'isle' and 'build' { item, pins, slot }, 'life' { item, where }, 'pair' { both }, 'idle'
    show(v) {
      const old = view; view = v; hero = null; sail = null; if (dead) return;
      if (v.kind === 'sea') { if (old.kind !== 'sea' && focus) view.at = { x: focus.goal.x, z: focus.goal.z + 8 }; if (v.groups || old.groups) view.at = null; if (focus) { people(null); chimneys(null); } focus = null; sea(v); queue.length = 0; const c = { x: pose.x, z: pose.z }; [...nodes.values()].filter(n => n.sig !== sigOf(n.v)).sort((a, b) => Math.hypot(a.goal.x - c.x, a.goal.z - c.z) - Math.hypot(b.goal.x - c.x, b.goal.z - c.z)).forEach(n => queue.push(n)); fly(seaView(), World.seen ? undefined : 3.4); World.seen = true; relabel(); return; }
      if (v.kind === 'idle') { relabel(); return; }
      if (v.kind === 'pair') { focus = null; people(null); chimneys(null); const ns = v.both.map(x => ensure(x)); if (ns[0] && ns[1]) { for (const n of ns) if (n.sig !== sigOf(n.v)) queue.unshift(n); const f = free(), up = f.w / f.h < 1; const a = berth(); a.z += 60; ns[0].goal.set(a.x - (up ? 0 : 12), 0, a.z - (up ? 12 : 0)); ns[1].goal.set(a.x + (up ? 0 : 12), 0, a.z + (up ? 12 : 0)); fly({ x: a.x, y: 0, z: a.z, yaw: 0, pitch: 0.75, dist: up ? fit(11, 21) : fit(23, 9), track: null }); } relabel(); return; }
      const n = ensure(v.item), same = focus === n && old.kind === v.kind; view.fresh = !same || v.recentre; if (focus !== n) { people(null); chimneys(null); } focus = n; if (!n.sig && v.kind === 'build') n.rises = true;
      const changed = n.sig !== sigOf(n.v); if (same && !changed && n.isle && !v.recentre) { if (v.slot && v.slot !== old.slot) look(v.slot); return; }
      if (changed || !n.isle || n.detail < 1) { queue.unshift(n); if (same && n.isle) note(5); } else after();
      if (view.fresh && !n.isle) fly({ x: n.goal.x, y: 0.6, z: n.goal.z, yaw: 0.32, pitch: 0.56, dist: 40, track: { x: 0, z: 0 } });
    },
    run(s) { while (queue.length) update(0.02); for (let t = 0; t < s; t += 0.05) update(0.05); draw(); }, // jump ahead; the tests use it
    hush() { hushed = performance.now() + 180; }, look, leave, stay, sound, note, clock,
    dusk() { skipTo = U.night.value > 0.5 ? 8 : 21.2; }, back() { if (focus) { labels.forEach(l => l.e.classList.remove('on')); fly(isleView(focus), 1.2); } },
    pad(p) { pad = { l: 0, r: 0, t: 0, b: 0, ...p }; }, at(h) { hour = h; skipTo = null; },
    highlight(id) { const i = view.list ? view.list.findIndex(x => x.id === id) : -1, n = nodes.get(id); labels.forEach((l, k) => l.cls === 'name' && l.e.classList.toggle('on', k === i)); if (n && view.kind === 'sea') fly({ x: n.goal.x, z: n.goal.z + 6 }, 0.8); },
    off(why) { canvas.classList.remove('lit'); dead = true; World.ready = false; cancelAnimationFrame(handle); if (ac) ac.close(); ac = null; on = false; pins.replaceChildren(); gl.dispose(); handlers.off?.(why); },
    stats: () => ({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, ratio, queue: queue.length, pose: { ...pose } }), measure() { gl.info.autoReset = false; gl.info.reset(); gl.setRenderTarget(RT); gl.render(scene, cam); const r = { calls: gl.info.render.calls, triangles: gl.info.render.triangles }; gl.info.autoReset = true; return r; },
  });
})();
