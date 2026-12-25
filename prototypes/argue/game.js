// "Whose shore?": two residents argue, the visitor rows toward one of them and lands.
// Everything on the page is drawn from the state S, so a reload or a new version puts the visitor back where they were.
{
  const D = JSON.parse(document.getElementById('data').textContent), L = D.lines, $ = id => document.getElementById(id);
  const Q = Object.fromEntries(L.questions.map(q => [q.id, q])), IDS = Object.keys(L.names);
  Island.setQuestions(D.shared);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const cap = s => s[0].toUpperCase() + s.slice(1), the = s => s.replace(/^(a|an) /, 'the '), other = side => (side === 'a' ? 'b' : 'a');
  const any = list => list[Math.floor(Math.random() * list.length)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- what is remembered in this browser: where the visitor landed, and which pairs they have met
  let log = [];
  try { log = JSON.parse(localStorage['whose-shore'] || '[]').filter(x => Q[x.q]?.cells[x.home] && Q[x.q].cells[x.away]); } catch (e) { log = []; }
  const keep = () => { try { localStorage['whose-shore'] = JSON.stringify(log.slice(-200)); } catch (e) { /* private window: play on without it */ } };

  // stage: start, 1 (openings), 2 (questions), 3 (visitor asks), 4 (land), 5 (someone else), end
  let S = { stage: 'start', q: 'work', a: null, b: null, hidden: true, leans: [], ask: null, land: null, moves: [], pick: false };

  const cell = side => Q[S.q].cells[S[side]], group = (q, u) => Object.keys(q.groups).find(g => q.groups[g].includes(u));
  const splitOf = () => Q[S.q].split[[group(Q[S.q], S.a), group(Q[S.q], S.b)].sort().join('|')];
  const open = () => S.stage === 'end' || !S.hidden, name = u => L.names[u][0];
  const home = () => (S.moves.length % 2 ? other(S.land) : S.land);
  const spot = () => Math.max(-2, Math.min(2, S.leans.reduce((x, y) => x + y, 0)));

  // ---- choosing two people
  const key = (q, a, b) => q + [a, b].sort().join();
  function deal(q, avoid) {
    const can = Object.keys(Q[q].cells), met = new Set(log.map(x => key(x.q, x.home, x.away))), seen = {};
    for (const x of log) if (x.q === q) for (const u of [x.home, x.away]) seen[u] = (seen[u] || 0) + 1;
    if (!log.length && q === 'work') return ['bellamy-looking-backward', 'kropotkin-commune']; // a first pair who disagree sharply
    const pairs = [];
    for (const a of can) for (const b of can) if (a < b && !(avoid || []).includes(a) && !(avoid || []).includes(b)) pairs.push({ a, b, w: (met.has(key(q, a, b)) ? 50 : 0) + (group(Q[q], a) === group(Q[q], b) ? 1.5 : 0) + (seen[a] || 0) + (seen[b] || 0) + Math.random() });
    const best = pairs.sort((x, y) => x.w - y.w)[0];
    return Math.random() < 0.5 ? [best.a, best.b] : [best.b, best.a];
  }
  function begin(q, a, b, hidden) { S = { stage: 1, q, a, b, hidden, leans: [], ask: null, land: null, moves: [], pick: false }; draw(); scrollTo(0, 0); $('topic')?.focus({ preventScroll: true }); }

  // ---- the scene
  const SHORE = `<path class="rock" d="M-600 166H0v80h-600z"/><path class="rock2" d="M-600 206H0v40h-600z"/><path class="sand" d="M-600 160H0v32h-600z"/><path class="grass" d="M-600 160H4v6h-604z"/><path class="rock" d="M-10 172q60-16 128 0 40 10 52 26 8 14-10 34H-10z"/><path class="rock2" d="M-10 206q70-16 120 2 40 10 46 24H-10z"/><path class="sand" d="M-10 166q70-20 132 2 38 10 48 28-30 14-90 6-50-6-90 2z"/><path class="grass" d="M-10 166q30-12 62-10-20 16-62 22z"/>`;
  function scene() {
    const start = S.stage === 'start', x = S.land ? (home() === 'a' ? -1 : 1) * 3 : spot();
    const shore = side => `<svg class="shore ${side}" viewBox="0 0 200 230"><g ${side === 'b' ? 'transform="translate(200 0) scale(-1 1)"' : ''}>${SHORE}</g><g transform="translate(${side === 'a' ? 4 : 76} 18)">${People.person(!start && open() ? S[side] : null, side === 'a' ? 'var(--left)' : 'var(--right)')}</g>${!start && S.land && (S.stage === 5 || S.stage === 'end') && home() === side && cell(side).after.who !== 'nobody comes' ? `<g class="extra" style="--from:${side === 'a' ? -30 : 30}px"><g transform="translate(${side === 'a' ? 84 : 32} 72) scale(.7)">${People.person(null, 'var(--third)')}</g></g>` : ''}</svg>`;
    if (!$('scene').firstChild) $('scene').innerHTML = `<i class="sun"></i><svg class="far" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 60V40q40-22 80-8t70-4 60 14 70-12 60-10 60 14v26z"/></svg><i class="sea"></i><svg class="glint" viewBox="0 0 120 80" preserveAspectRatio="none"><path d="M44 8h32M30 22h26M66 24h24M38 40h50M22 56h30M70 58h30"/></svg><span id="shores"></span><svg class="boat" viewBox="0 0 92 78"><g class="bob"><path d="M31 47q-1-22 15-22t15 22z" fill="#d5475e"/><circle cx="46" cy="18" r="10" fill="#8a5638"/><path d="M34 15q2-12 12-12t12 12z" fill="#fff"/><path d="M30 15h32" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M4 45h84q-6 23-22 25H26Q10 68 4 45z" fill="#7b3f2a"/><path d="M4 45h84l-2 7H6z" fill="#f4dca3"/><path d="M36 40L12 62M56 40l24 22" stroke="#f4dca3" stroke-width="4" stroke-linecap="round"/></g></svg><span id="tags"></span>`;
    $('shores').innerHTML = shore('a') + shore('b');
    $('tags').innerHTML = start ? '' : ['a', 'b'].map(s => `<span class="name ${s}">${esc(cap(the(cell(s).who)))}</span>`).join('');
    const w = Math.min(innerWidth, 920), reach = Math.max(34, (w - 1.5 * $('scene').clientHeight + 20) / 2);
    document.querySelector('.boat').style.setProperty('--x', Math.round(x * reach / 3));
  }

  // ---- words
  const SURE = { high: 'Recorded from the text.', medium: 'Less sure: a reading, or taken from a summary of the book.', low: 'An inference. The text does not say this outright.' };
  function rests(u, ids) {
    if (!open() || !ids) return '';
    return `<details class="rests"><summary>What this rests on</summary>${ids.map(i => { const r = D.rules[u][i]; return `<div><p><b>${esc(r.q)}</b> ${esc(r.text)}</p><p class="from">${r.kind === 'role' ? 'Our summary of this person’s position. ' : SURE[r.confidence] ? SURE[r.confidence] + ' ' : ''}${r.url && /^https:/.test(r.url) ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.book)}</a>` : esc(r.book)}${r.where ? '. ' + esc(r.where) : ''}</p></div>`; }).join('')}</details>`;
  }
  const guess = (u, ids) => ids?.some(i => D.rules[u][i].confidence === 'low') ? '<p class="small" style="color:var(--soft)">Partly our inference. The text doesn’t say it outright.</p>' : '';
  const say = (side, who, text, u, ids, cls = '') => `<div class="say ${side} ${cls}">${who ? `<b class="who">${esc(who[0] === '~' ? cap(who.slice(1)) : cap(the(who)))}${open() && u ? `, ${esc(name(u))}` : ''}</b>` : ''}<p>${esc(text)}</p>${ids ? guess(u, ids) + rests(u, ids) : ''}</div>`;
  const quiet = (side, who, text) => `<div class="say ${side} none"><b class="who">${esc(cap(the(who)))} can’t answer that</b><p>${esc(text)}</p></div>`;
  function extra(id) { const e = L.extras.find(x => x.id === id); return ['a', 'b'].map(s => { const [t, r] = e.lines[S[s]]; return t ? say(s, cell(s).who, t, S[s], r) : quiet(s, cell(s).who, r); }).join(''); }
  const third = side => { const x = cell(side).after; return x.who === 'nobody comes' ? `<div class="say c none"><b class="who">Nobody comes to speak for this one</b><p>${esc(x.say[0])}</p>${rests(S[side], x.say[1])}</div>` : say('c', '~' + x.who, x.say[0], S[side], x.say[1]); };

  function talk() {
    const A = cell('a'), B = cell('b'), n = S.stage === 'end' ? 9 : S.stage, out = [];
    out.push(say('a', A.who, A.open[0], S.a, A.open[1]) + say('b', B.who, B.open[0], S.b, B.open[1]));
    if (n >= 2) out.push(say('b', B.who, A.ask, null, null, 'ask') + say('a', A.who, A.answer[0], S.a, A.answer[1]) + say('a', A.who, B.ask, null, null, 'ask') + say('b', B.who, B.answer[0], S.b, B.answer[1]));
    if (n >= 4) out.push(`<p class="you">You: ${esc(L.extras.find(x => x.id === S.ask).ask)}</p>` + extra(S.ask));
    if (n >= 5) { out.push(`<p class="you">You land. Someone the argument left out has something to say.</p>` + third(S.land)); if (S.moves.length) out.push(`<p class="you">You row across. This shore has someone too.</p>` + third(other(S.land))); if (S.moves.length > 1) out.push('<p class="you">You row back.</p>'); }
    return out;
  }

  // ---- the end
  const tally = () => {
    const last = {}; for (const x of log) last[x.q] = x;
    const rows = L.questions.filter(q => last[q.id]).map(q => `<li><span>${esc(q.title)}</span><b>${esc(name(last[q.id].home))}</b></li>`), homes = new Set(Object.values(last).map(x => x.home)), moved = log.filter(x => x.moved).length;
    if (!rows.length) return '';
    return `<ul class="log">${rows.join('')}</ul>${homes.size > 1 ? `<p class="small">That is ${homes.size} different societies. Nobody has shown that one rule from each would work together.</p>` : ''}${log.length > 1 ? `<p class="small">In ${log.length} arguments, the person who was left out changed your mind ${moved === 0 ? 'zero times' : moved === 1 ? 'once' : moved === 2 ? 'twice' : moved + ' times'}.</p>` : ''}`;
  };
  function ending() {
    const h = home(), o = other(h), isle = s => `<figure>${Island.draw(D.docs[S[s]])}<figcaption><b>${esc(name(S[s]))}</b>${esc(L.names[S[s]][1])}${s === h ? '<br><i>You live here</i>' : ''}</figcaption></figure>`;
    const unheard = !S.moves.length, left = L.extras.filter(x => x.id !== S.ask);
    return `<section class="end"><h2 id="endhead" tabindex="-1">${S.hidden ? 'So that’s who they were' : `You’d live beside ${esc(the(cell(h).who))}`}</h2>
      <div class="isles">${isle('a')}${isle('b')}</div>
      <h3>What they really disagree about</h3><p class="split">${esc(splitOf())}</p>
      ${unheard ? `<h3>You never heard from the other shore’s</h3>${third(o)}` : ''}
      <h3>The questions you didn’t ask</h3>${left.map(e => `<details><summary>${esc(e.ask)}</summary>${extra(e.id)}</details>`).join('')}
      <h3>Where you’ve landed</h3>${tally()}
      <p class="small" style="margin-top:1.2rem">The two never met. We wrote the words and the questions they ask each other. Each answer rests on rules recorded from the source, and you can open them under any speech bubble above. An AI recorded those rules, and no scholar has checked them.</p></section>`;
  }

  // ---- the start
  function startPage() {
    const q = Q[S.q], opt = sel => IDS.map(u => `<option value="${u}" ${q.cells[u] ? '' : 'disabled'} ${sel === u ? 'selected' : ''}>${esc(name(u))}${q.cells[u] ? '' : ' (silent on this)'}</option>`).join('');
    const can = Object.keys(q.cells); if (!q.cells[S.a]) S.a = can.find(u => u !== S.b); if (!q.cells[S.b] || S.b === S.a) S.b = can.find(u => u !== S.a && group(q, u) !== group(q, S.a)) || can.find(u => u !== S.a);
    const silent = Object.entries(q.silent);
    return `<div class="intro"><h1 id="topic" tabindex="-1">Whose shore would you land on?</h1>
      <p>Two people from two imagined societies argue over one question. You’re in the boat between them. Row toward whoever makes more sense, then choose who you’d rather live beside.</p>
      <h2 id="tq">What should they argue about?</h2><div class="topics" role="radiogroup" aria-labelledby="tq">${L.questions.map(x => `<label><input type="radio" name="q" id="q-${x.id}" value="${x.id}" ${x.id === S.q ? 'checked' : ''}>${esc(x.title)}</label>`).join('')}</div>
      <details id="pick" ${S.pick ? 'open' : ''}><summary>Choose the two societies yourself</summary>
        <div class="pickers"><label>Left shore<select id="pa">${opt(S.a)}</select></label><label>Right shore<select id="pb">${opt(S.b)}</select></label></div>
        <button class="btn" id="named">Hear these two</button>
        ${silent.length ? `<p class="small" style="margin-top:.8rem">These can’t argue this one:</p><ul class="plain small">${silent.map(([u, why]) => `<li><b>${esc(name(u))}.</b> ${esc(why)}</li>`).join('')}</ul>` : ''}</details>
      ${log.length ? `<h2>Where you’ve landed</h2>${tally()}<button class="link" id="forget">Clear this list</button>` : ''}</div>`;
  }

  function bar() {
    const A = S.a && Q[S.q].cells[S.a] ? the(cell('a').who) : '', B = A ? the(cell('b').who) : '';
    const lean = `<p>Who makes more sense so far?</p><div class="row"><button class="btn a" data-do="lean" data-v="-1">← ${esc(cap(A))}</button><button class="btn mid" data-do="lean" data-v="0">Neither yet</button><button class="btn b" data-do="lean" data-v="1">${esc(cap(B))} →</button></div>`;
    if (S.stage === 'start') return '<button class="btn" data-do="deal">Bring me two strangers</button>';
    if (S.stage === 1 || S.stage === 2) return lean;
    if (S.stage === 3) return `<p>You get one question, and they both answer.</p><div class="col">${L.extras.map(e => `<button class="btn" data-do="ask" data-v="${e.id}">${esc(e.ask)}</button>`).join('')}</div>`;
    if (S.stage === 4) return `<p>Time to land. Who would you rather live beside?</p><div class="row"><button class="btn a" data-do="land" data-v="a">← ${esc(cap(A))}</button><button class="btn b" data-do="land" data-v="b">${esc(cap(B))} →</button></div>`;
    if (S.stage === 5) return `<p>${S.moves.length ? 'Now that you’ve heard both?' : 'Still want to live here?'}</p><div class="row"><button class="btn" data-do="stay">Stay here</button>${S.moves.length < 2 ? `<button class="btn mid" data-do="cross">${S.moves.length ? 'Row back' : 'Row across'}</button>` : ''}</div>`;
    const more = shared();
    return `<div class="row"><button class="btn" data-do="again">Two new strangers</button><button class="btn mid" data-do="${more.length ? 'same' : 'home'}">${more.length ? 'Same two, new question' : 'New question'}</button></div>`;
  }
  // questions both of these two can argue, not yet heard from this pair
  const shared = () => { const met = new Set(log.map(x => key(x.q, x.home, x.away))); return L.questions.filter(q => q.id !== S.q && q.cells[S.a] && q.cells[S.b] && !met.has(key(q.id, S.a, S.b))); };

  // ---- draw, and bring the newest lines into view
  let shown = 0;
  function draw(move) {
    document.body.className = S.stage === 'start' ? 'start' : '';
    if (S.stage === 'start') { $('main').innerHTML = startPage(); shown = 0; } else {
      const t = talk(); if (S.stage === 1 && !move) shown = 0;
      $('main').innerHTML = `<h1 class="topic" id="topic" tabindex="-1">${esc(Q[S.q].title)}</h1>${t.map((b, i) => `<section class="beat" id="beat${i}">${move && i >= shown ? b.replace(/class="(say|you)/g, 'class="new $1') : b}</section>`).join('')}${S.stage === 'end' ? ending() : ''}`;
      if (move) { const el = S.stage === 'end' ? document.querySelector('.end') : t.length > shown ? $('beat' + (t.length - 1)) : null; if (el) el.scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); if (S.stage === 'end') $('endhead').focus({ preventScroll: true }); else if (el) $('live').textContent = [...el.querySelectorAll('.say, .you')].map(x => x.textContent).join(' '); }
      shown = t.length;
    }
    $('bar').innerHTML = bar(); scene();
    if (S.stage === 3 && move) scrollTo({ top: document.documentElement.scrollHeight, behavior: still.matches ? 'auto' : 'smooth' });
  }

  const DO = {
    deal() { const [a, b] = deal(S.q); begin(S.q, a, b, true); },
    lean(v) { S.leans.push(+v); S.stage++; draw(true); },
    ask(v) { S.ask = v; S.stage = 4; draw(true); },
    land(v) { S.land = v; S.stage = 5; draw(true); },
    cross() { S.moves.push(1); draw(true); },
    stay() { S.stage = 'end'; const h = home(); log.push({ q: S.q, home: S[h], away: S[other(h)], moved: h !== S.land }); keep(); draw(true); },
    again() { const [a, b] = deal(S.q, [S.a, S.b]); begin(S.q, a, b, true); },
    same() { begin(any(shared()).id, S.a, S.b, false); },
    home() { S.stage = 'start'; S.pick = false; draw(); scrollTo(0, 0); },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (b) return DO[b.dataset.do](b.dataset.v);
    if (e.target.id === 'named') { if (S.a !== S.b) begin(S.q, S.a, S.b, false); }
    if (e.target.id === 'forget') { log = []; keep(); draw(); }
  });
  document.addEventListener('change', e => {
    if (e.target.name === 'q') { S.q = e.target.value; S.pick = $('pick').open; draw(); $('q-' + S.q).focus({ preventScroll: true }); }
    if (e.target.id === 'pa' || e.target.id === 'pb') { const side = e.target.id === 'pa' ? 'a' : 'b', was = S[side]; S[side] = e.target.value; if (S.a === S.b) S[other(side)] = was; S.pick = true; draw(); $(e.target.id).focus({ preventScroll: true }); }
  });
  addEventListener('resize', scene);
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  const boot = d => { if (d && d.stage && Q[d.q] && (d.stage === 'start' || (Q[d.q].cells[d.a] && Q[d.q].cells[d.b]))) S = d; draw(); };
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
