// The worst-off lens as a game. Nothing is worked out here: verdicts and who they point to come from scripts/check_lens.py.
{
  const { lens, isles, shared } = window.LENS, CHECKS = lens.checks, main = document.getElementById('main');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const isle = id => isles.find(i => i.id === id), person = (i, r) => i.people.find(p => p.id === r);
  const list = (a, end = 'and') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${end} ` + a.at(-1);
  const the = p => `<b>${esc(p.name)}</b>`;
  Island.setQuestions(shared);

  // ---- what the visitor has said. Kept in this browser only.
  let picks = {};
  try { picks = JSON.parse(localStorage.getItem('yt-worst-off') || '{}') || {}; } catch {}
  if (window.claude?.hot?.data?.picks) picks = window.claude.hot.data.picks;
  const keep = () => { try { localStorage.setItem('yt-worst-off', JSON.stringify(picks)); } catch {} };
  window.claude?.hot?.snapshot?.(() => ({ picks }));

  // ---- drawings
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // Every face is the same: a drawing should not hint at who ends up where.
  function who(id) {
    const h = hash(id), cloak = ['var(--roof0)', 'var(--roof1)', 'var(--roof2)', 'var(--plot1)'][h % 4], skin = 'var(--wall)', ink = 'stroke="var(--draw)" stroke-width="1.6" stroke-linejoin="round"';
    const wrap = s => `<svg class="who" viewBox="0 0 40 64" aria-hidden="true">${s}</svg>`;
    if (id.endsWith('infant')) return wrap(`<path fill="var(--roof2)" ${ink} d="M4 46h32l-4 15H8z"/><path fill="var(--wall)" ${ink} d="M9 46c0-11 22-11 22 0z"/><circle cx="20" cy="42" r="5" fill="${skin}" ${ink}/>`);
    const small = id.endsWith('child'), hat = (h >> 5) % 4;
    const hats = ['', `<path fill="${cloak}" ${ink} d="M11 13c1-13 17-13 18 0z"/>`, `<path fill="var(--wall)" ${ink} d="M5 13h30l-7-3c-1-9-15-9-16 0z"/>`, `<path fill="var(--draw)" ${ink} d="M11 13c0-10 18-10 18 0-5-4-13-4-18 0z"/>`][hat];
    const body = `<path fill="${cloak}" ${ink} d="M20 24c9 0 12 6 14 38H6c2-32 5-38 14-38z"/><path fill="none" ${ink} d="M13 36l-2 14M27 36l2 14"/><circle cx="20" cy="16" r="9" fill="${skin}" ${ink}/>${hats}`;
    return wrap(small ? `<g transform="translate(8 25) scale(.6)">${body}</g>` : body);
  }
  const MARK = {
    yes: '<circle class="m-fill-yes" cx="16" cy="16" r="13"/><path class="m-on" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" d="M10 16.500l4.500 4.500 8-9"/>',
    strings: '<circle class="m-line" stroke-width="3" cx="16" cy="16" r="12.500"/><path class="m-fill-yes" d="M16 3.500a12.500 12.500 0 0 0 0 25z"/>',
    no: '<rect class="m-fill-no" x="3" y="3" width="26" height="26" rx="2"/><path class="m-on" stroke-width="3.500" stroke-linecap="round" d="M10 10l12 12M22 10l-12 12"/>',
    local: '<path class="m-line" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M16 29V17M16 17L6 6M16 17l10-11M5 12V5h7M20 5h7v7"/>',
    unknown: '<circle class="m-gap" stroke-width="2" stroke-dasharray="3.500 3.200" cx="16" cy="16" r="13"/><text class="m-text" x="16" y="23">?</text>',
    na: '<path class="m-gap" stroke-width="3" stroke-linecap="round" d="M10 16h12"/>'
  };
  const mark = (v, c = 0, words = '') => `<svg class="mark" style="--c:${c}" viewBox="0 0 32 32" ${words ? `role="img" aria-label="${esc(words)}"` : 'aria-hidden="true"'}>${MARK[v]}</svg>`;
  const marks = p => `<span class="marks">${CHECKS.map((c, i) => mark(p.cells[c.id].v, i, `${c.short}: ${lens.verdicts[p.cells[c.id].v].label}`)).join('')}</span>`;
  const heads = () => `<div class="heads" aria-hidden="true">${CHECKS.map(c => `<span>${esc(c.short)}</span>`).join('')}</div>`;
  const key = () => `<ul class="key">${Object.entries(lens.verdicts).map(([k, v]) => `<li>${mark(k)} ${esc(v.label)}</li>`).join('')}</ul>`;
  const picture = i => Island.draw(i.draw);

  // ---- why a verdict is what it is
  function source(i, x) {
    if (x.v === 'unknown') return `<p class="soft">${esc(lens.silences[x.silence])}</p>`;
    if (x.v === 'na') return '';
    const at = (where, link) => `${where ? esc(where) + '. ' : ''}${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">Read it in the book</a>` : ''}`;
    const body = x.on.map(r => {
      if (r === 'role') return '<div class="src">What our entry says about this person.</div>';
      if (typeof r === 'object') return `<div class="src"><b>In the book, not yet in our entry</b>${at(r.where, r.link)}</div>`;
      const d = i.rules[r]; return `<div class="src"><b>${esc(d.q)}</b>${esc(d.a)}<br><span class="soft">${at(d.where, d.link)}${d.sure === 'low' ? ' This entry is a guess.' : d.sure === 'medium' ? ' Second-hand, or a reading.' : ''}</span></div>`;
    }).join('');
    return `<details><summary>${x.reading ? 'Our reading. See the rule' : 'See the rule'}</summary>${x.reading ? '<p>The book does not say this outright. We worked it out from what follows.</p>' : ''}${body}</details>`;
  }
  const whys = (i, p) => `<ul class="why">${CHECKS.map(c => { const x = p.cells[c.id]; return `<li>${mark(x.v)}<div><p class="q">${esc(c.question)} <b>${esc(lens.verdicts[x.v].label)}.</b></p><p>${esc(x.why)}</p>${source(i, x)}</div></li>`; }).join('')}</ul>${p.misses ? `<div class="misses"><b>What the checks miss</b>${esc(p.misses)}</div>` : ''}`;

  // ---- pages
  const order = i => [...i.people].sort((a, b) => hash(a.id + 'x') - hash(b.id + 'x')); // mixed, so the place in the list gives nothing away
  function sea() {
    const first = isles.find(i => i.id === 'plato-republic'), next = isles.find(i => !picks[i.id]) || first, n = isles.filter(i => picks[i.id]).length;
    main.innerHTML = `<section class="hero"><div><h1 tabindex="-1">Who has it worst in paradise?</h1><p>Here are twelve famous plans for a perfect society, and one new one. Each is somebody’s paradise. Meet the people who live there, and find the one you would least like to be.</p><p><a class="btn" href="#${next.id}">${n ? `Go on to ${esc(next.name)}` : `Start with ${esc(next.name)}`}</a></p></div><a href="#${next.id}" aria-label="${esc(next.name)}">${picture(next)}</a></section>
      <ul class="isles">${isles.map(i => `<li><a href="#${i.id}">${picture(i)}<b>${esc(i.name)}</b><span>${esc(i.caption)}</span>${picks[i.id] ? `<span class="mine">You said: ${esc(person(i, picks[i.id].now)?.name)}</span>` : ''}</a></li>`).join('')}</ul>`;
  }
  function meet(i) {
    main.innerHTML = `<div class="scene">${picture(i)}<div class="crowd">${order(i).map(p => who(p.id)).join('')}</div></div>
      <div class="title"><h1 tabindex="-1">${esc(i.name)}</h1><p>${esc(i.caption)}.</p></div>
      <h2 class="ask">Who has it worst here?</h2>
      <ul class="people">${order(i).map(p => `<li><button class="person" data-pick="${p.id}">${who(p.id)}<span><b>${esc(p.name)}</b>${esc(p.situation)}</span></button></li>`).join('')}</ul>`;
  }
  const short = (i, p) => list(i.fails[p.id].map(c => CHECKS.find(k => k.id === c).short.toLowerCase()));
  function finding(i, p) {
    const worst = i.worst.map(r => person(i, r)), n = i.fails[p.id].length, asked = CHECKS.filter(c => p.cells[c.id].v !== 'na').length;
    const names = list(worst.map(the));
    if (!worst.length) return ['Nobody here fails a check', `<p>You said ${the(p)}. The five checks have nothing against this place. That is partly because it leaves so much open: count the question marks and the forks before you call it fair.</p>`];
    const tie = worst.length > 1 ? `<p>The checks cannot choose between ${names}. Each gets a “no” that the other does not. Somebody has to say which matters more, and a list of rules cannot do that for you.</p>` : '';
    if (i.worst.includes(p.id)) return ['The checks agree with you', `<p>${the(p)} gets a “no” on ${n} of the ${asked} questions we could ask: ${short(i, p)}. Nobody else here fails all of that and more.</p>${tie}`];
    const by = person(i, i.beaten_by[p.id]) || worst[0], extra = i.fails[by.id].filter(c => !i.fails[p.id].includes(c) && p.cells[c].v !== 'na').map(c => CHECKS.find(k => k.id === c).short.toLowerCase());
    const same = n ? `Every check that ${the(p)} fails and that we can ask of both, ${the(by)} fails too. ` : `${the(p)} gets no “no” at all. `;
    if (i.maybe.includes(p.id)) return ['The checks can’t rule that out', `<p>You said ${the(p)}. The checks point to ${names}. But there are questions about ${the(p)} that we have no answer to, and if those answers are bad, the two could be level.</p>${tie}`];
    return ['The checks point to someone else', `<p>You said ${the(p)}. ${same}${the(by)} ${n ? 'also ' : ''}gets a “no” on ${list(extra)}.</p>${tie}`];
  }
  function answer(i, fresh) {
    const pick = picks[i.id], p = person(i, pick.first), [head, said] = finding(i, p), open = i.worst.includes(p.id) || !i.worst.length ? p.id : i.beaten_by[p.id] || i.worst[0];
    const top = r => (r === pick.first ? 0 : i.worst.includes(r) ? 1 : i.maybe.includes(r) ? 2 : 3), rows = order(i).sort((a, b) => top(a.id) - top(b.id));
    const at = isles.indexOf(i), next = [...isles.slice(at + 1), ...isles.slice(0, at)].find(x => !picks[x.id]);
    main.innerHTML = `<section class="finding"><h1 tabindex="-1">${head}</h1>${said}</section>
      <section class="chart ${fresh ? 'fresh' : ''}" aria-label="Five checks for each person">${heads()}<ol>${rows.map(r => `<li class="line ${i.worst.includes(r.id) ? 'worst' : ''}"><button aria-expanded="${r.id === open}" aria-controls="w-${r.id}" data-open="${r.id}"><span class="name"><b>${esc(r.name)}</b>${r.id === pick.first ? '<i>Your pick</i>' : ''}${i.worst.includes(r.id) ? '<i class="w">Checks point here</i>' : i.maybe.includes(r.id) ? '<i>Can’t rule out</i>' : ''}</span>${marks(r)}</button><div id="w-${r.id}" ${r.id === open ? '' : 'hidden'}>${whys(i, r)}</div></li>`).join('')}</ol>${key()}</section>
      <div class="after"><section class="stand" id="stand">${stand(i)}</section>
      ${i.reply ? `<section><h2>What the plan’s side would say</h2><p>${esc(i.reply.text)}</p><p class="soft">${esc(i.reply.where)}. ${i.reply.link ? `<a href="${esc(i.reply.link)}" target="_blank" rel="noopener">Read it in the book</a>` : ''}</p></section>` : '<section><h2>What the plan’s side would say</h2><p>We looked for a reply in the book and did not find one.</p></section>'}
      ${i.not_listed.length ? `<section><h2>Who we left off the list</h2><ul>${i.not_listed.map(n => `<li>${esc(n)}</li>`).join('')}</ul><p class="soft">They have not been checked. One of them could have it worse than anyone here.</p></section>` : ''}
      ${i.note ? `<section><h2>Before you trust this</h2><p>${esc(i.note)}</p></section>` : ''}
      <div class="row"><a class="btn" href="#${next ? next.id : 'worst-off'}">${next ? `Next: ${esc(next.name)}` : 'See all thirteen together'}</a><button class="btn quiet" data-again>Pick again here</button></div></div>`;
  }
  function stand(i) {
    const pick = picks[i.id], p = person(i, pick.first), others = i.worst.filter(r => r !== p.id).map(r => person(i, r));
    if (!pick.settled) return `<h2>You have seen the reasons. Who do you say now?</h2><div class="row"><button class="btn" data-settle="${p.id}">Still ${esc(p.name)}</button>${others.map(o => `<button class="btn quiet" data-settle="${o.id}">${esc(o.name)}</button>`).join('')}</div>`;
    const now = person(i, pick.now), agree = i.worst.includes(now.id);
    return `<h2>You say: ${esc(now.name)}</h2><p>${!i.worst.length ? 'The checks have no one to offer, so yours is the only answer on the table.' : agree && i.worst.length > 1 ? 'You broke the tie. That means one of these five questions counts for more with you. Which one?' : agree ? 'So do the checks. They could still be missing something, so look at who we left off the list.' : 'You and the checks disagree, and you may well be right. They treat all five questions as equal, and they only see rules.'}</p>`;
  }

  // ---- all thirteen
  let focus = null, dealt = null;
  function floors() {
    const line = i => {
      const w = i.worst.map(r => person(i, r));
      return `<li class="line floor"><p class="name"><b><a href="#${i.id}">${esc(i.name)}</a></b></p>${picks[i.id] ? (w.length ? w.map(p => `<p>${esc(p.name)}</p>${marks(p)}`).join('') : '<p>Nobody listed fails a check.</p>') : '<p class="soft">You have not been here yet. Pick someone first.</p>'}</li>`;
    };
    const group = (title, a, f) => a.length ? `<h2 class="group">${title}</h2><ol>${a.map(f).join('')}</ol>` : '';
    const one = c => i => { const v = ['no', 'unknown', 'strings', 'local'].map(k => [k, i.people.filter(p => p.cells[c].v === k)]).find(x => x[1].length); return `<li class="line floor"><p class="name"><b><a href="#${i.id}">${esc(i.name)}</a></b></p>${v ? `<div class="one">${mark(v[0], 0, lens.verdicts[v[0]].label)}<span>${esc(list(v[1].map(p => p.name)))}</span></div>` : `<div class="one">${mark('yes')}<span>Everyone listed</span></div>`}</li>`; };
    const has = (i, k) => i.people.some(p => p.cells[focus].v === k), c = CHECKS.find(k => k.id === focus);
    main.innerHTML = `<h1 tabindex="-1">Thirteen paradises, from below</h1><p>This is who the checks point to on each island you have visited, oldest plan first. It is not a ranking. A book that describes its unluckiest people honestly gets more “no”s than one that never mentions them.</p>
      <div class="deal"><h2>Where would you risk it?</h2><p>Choose an island. You do not get to choose who you will be there.</p><label for="where">Island</label><select id="where">${isles.map(i => `<option value="${i.id}" ${dealt?.i === i.id ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select><div class="row"><button class="btn" data-deal>${dealt ? 'Go again' : 'Go there'}</button></div><div id="dealt" aria-live="polite">${dealtCard()}</div></div>
      <div class="chips" role="group" aria-label="Show one question"><button data-focus="" aria-pressed="${!focus}">Who has it worst</button>${CHECKS.map(k => `<button data-focus="${k.id}" aria-pressed="${focus === k.id}">${esc(k.short)}</button>`).join('')}</div>
      <section class="chart">${!focus ? heads() + `<ol>${isles.map(line).join('')}</ol>` + key() : `<p><b>${esc(c.question)}</b></p>` + group('Someone gets a no', isles.filter(i => has(i, 'no')), one(focus)) + group('No clear no, but we can’t tell for someone', isles.filter(i => !has(i, 'no') && has(i, 'unknown')), one(focus)) + group('Nobody listed gets a no', isles.filter(i => !has(i, 'no') && !has(i, 'unknown')), one(focus))}</section>`;
  }
  function dealtCard() {
    if (!dealt) return '';
    const i = isle(dealt.i), p = person(i, dealt.r);
    return `<div class="dealt"><div class="person">${who(p.id)}<span><b>${esc(p.name)}</b>${esc(p.situation)}</span></div>${heads().replace('class="heads"', 'class="heads" style="position:static;background:none"')}<div style="padding:0 .7rem .6rem">${marks(p)}</div><details class="all"><summary>Why</summary>${whys(i, p)}</details><p class="soft">Each person on our list is equally likely here. In the book there may be thousands of one and a handful of another.</p></div>`;
  }
  function how() {
    main.innerHTML = `<article class="prose"><h1 tabindex="-1">How it works</h1><p>Every person on every island is asked the same five questions. The answers come from the rules in the book, and you can open the rule behind each one. Nothing is simulated.</p>
      <h2>The five questions</h2><ol>${CHECKS.map(c => `<li>${esc(c.question)}</li>`).join('')}</ol>
      <h2>The possible answers</h2><dl>${Object.entries(lens.verdicts).map(([k, v]) => `<dt>${mark(k)}</dt><dd><b>${esc(v.label)}.</b> ${esc(v.means)}</dd>`).join('')}</dl>
      <h2>How the checks point to someone</h2><p>There is no score. One person counts as worse off than another only if they fail everything the other fails, and at least one thing more. When two people fail different things, the checks stop there. Is it worse to be hungry or to be silenced? Adding up points would answer that without telling you.</p><p>When the gaps in what we know could change the result, we say we can’t rule someone out.</p>
      <h2>What to argue with</h2><ul><li><b>We chose the questions.</b> Someone else would ask about land, love, honour, fairness or God, and might point to a different person. In Plato’s <i>Republic</i>, giving everyone a say is one of the ways a city goes wrong.</li><li><b>We chose the people.</b> The worst-off person in a book may be someone it barely mentions.</li><li><b>Only rules count.</b> Grief, contempt and loneliness do not show up unless a rule causes them.</li><li><b>An AI read the books and gave the answers.</b> No person who knows them has checked. Expect mistakes.</li></ul>
      <h2>Where the idea comes from</h2><p>Judging a society by how its worst-off members do is an idea John Rawls made famous. This is a rougher cousin of his. He compared whole ways of running a society, and asked which one leaves its least advantaged group best off. We only ask what one plan’s rules do to the people in it. The <a href="https://plato.stanford.edu/entries/original-position/" target="_blank" rel="noopener">Stanford Encyclopedia of Philosophy</a> has the real thing, including the game of choosing a society before you know who you will be.</p></article>`;
  }

  // ---- getting about
  let shown = null;
  function show(fresh) {
    const h = decodeURIComponent(location.hash.slice(1)), i = isle(h), ok = i && picks[i.id] && person(i, picks[i.id].first);
    if (i) ok ? answer(i, fresh) : meet(i); else if (h === 'worst-off') floors(); else if (h === 'how') how(); else sea();
    for (const a of document.querySelectorAll('.top nav a')) a.toggleAttribute('aria-current', a.hash === (['worst-off', 'how'].includes(h) ? '#' + h : '#sea'));
    if (shown !== null) { scrollTo(0, 0); main.querySelector('h1')?.focus({ preventScroll: true }); }
    shown = h;
  }
  main.addEventListener('click', e => {
    const b = e.target.closest('button'), i = isle(location.hash.slice(1)); if (!b) return;
    const d = b.dataset;
    if (d.pick) { picks[i.id] = { first: d.pick, now: d.pick }; keep(); show(true); }
    else if (d.open) { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); document.getElementById('w-' + d.open).hidden = !on; }
    else if (d.settle) { Object.assign(picks[i.id], { now: d.settle, settled: true }); keep(); const s = document.getElementById('stand'); s.innerHTML = stand(i); document.getElementById('say').textContent = s.textContent; }
    else if ('again' in d) { delete picks[i.id]; keep(); show(); }
    else if ('focus' in d) { focus = d.focus || null; const y = scrollY; floors(); scrollTo(0, y); main.querySelector(`[data-focus="${d.focus}"]`).focus({ preventScroll: true }); }
    else if ('deal' in d) { const w = isle(document.getElementById('where').value), pool = w.people.filter(p => p.id !== dealt?.r); dealt = { i: w.id, r: pool[Math.floor(Math.random() * pool.length)].id }; document.getElementById('dealt').innerHTML = dealtCard(); b.textContent = 'Go again'; }
  });
  addEventListener('hashchange', () => show());
  show();
}
