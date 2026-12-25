(function () {
  const D = window.YT_DATA; D.utopias.sort((a, b) => a.sources[0].year - b.sources[0].year); const M = window.Model, PREVIEW = !!window.YT_PREVIEW, REPO = 'https://github.com/uncomposed/you-topia';
  // Closed until a license is chosen, so that people know the terms they send their work in under. Then the owner approves each one.
  const COLLECTION_OPEN = false;
  M.init(D); Island.setQuestions(D.shared.questions);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), SLOT = Object.fromEntries(D.slots.map(s => [s.id, s]));
  const PLAIN = { membership_scale: 'Size and joining', settlement: 'Where people live', property: 'Land and homes', allocation: 'Getting what you need', public_finance: 'Paying for shared things', work: 'Work', governance: 'Making the rules', kinship_care: 'Family and care', education_knowledge: 'Learning and speech', nature: 'Nature', mobility_outside: 'Travel and outsiders', meaning_culture: 'Belief and meaning' };
  const check = doc => validateUtopia(doc, D.schema, D.slots.map(s => s.id), M.shared);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
  const say = t => { const e = $('#say'); e.textContent = t; e.classList.add('on'); say.at = Date.now(); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 5000); };

  // Saved things stay in this browser. If storage is blocked, they last until the page closes.
  // It is read afresh every time, so two open tabs do not overwrite each other's work.
  const mem = {}; let canStore = true;
  try { localStorage.setItem('yt-test', '1'); localStorage.removeItem('yt-test'); } catch { canStore = false; }
  const get = (k, d) => { if (k in mem) return mem[k]; if (canStore) try { const v = localStorage.getItem('yt-' + k); if (v != null) return JSON.parse(v); } catch { /* unreadable: use the default */ } return d; };
  const set = (k, v) => { if (canStore) try { localStorage.setItem('yt-' + k, JSON.stringify(v)); delete mem[k]; return; } catch { say('This browser is out of space, so this will be lost when you close the page.'); } mem[k] = v; };

  let shared = null; // a utopia opened from a link
  const same = (a, b) => M.tailOf(a) === M.tailOf(b); // the last four characters of an id stay when its name changes
  const store = doc => { setMemo('when', doc, Date.now()); const m = get('mine', []), i = m.findIndex(x => same(x, doc)); set('mine', i < 0 ? [...m, doc] : m.map((x, j) => (j === i ? doc : x))); };
  const all = () => [...D.utopias, ...get('mine', [])];
  const mineBy = id => get('mine', []).find(u => u.id === id) || get('mine', []).find(u => id && M.tailOf(u) === id.slice(-4)) || null;
  const find = id => (shared && shared.id === id ? shared : null) || all().find(u => u.id === id) || get('visited', []).find(u => u.id === id) || mineBy(id);
  const nameOf = u => u.name || 'Unnamed utopia';
  const draw = (u, label) => Island.draw(u, { seed: M.seedOf(u), label });
  const source = u => { if (u.kind !== 'seed') return `by ${u.authors.join(', ') || 'someone who gave no name'}`; const s = u.sources[0]; return `${s.author}, ${s.title.replace(/ \(.*|: .*/, '')}, ${s.year < 0 ? `about ${-s.year} BC` : s.year}`; };
  // One plain line about a society. Collected ones have a written line (site/captions.json); the rest are built from their own answers, never from a guess.
  const TAG = { property: ['private land', 'state-owned land', 'shared land', 'land held in trust', 'land no one owns', 'land the town owns'], allocation: ['markets', 'equal shares', 'goods for the taking', 'goods given out by officials', 'basics shared and the rest bought'], governance: ['everyone votes on laws', 'elected rulers', 'rule by experts', 'one ruler', 'no rulers', 'rulers picked by lottery'] };
  const tag = u => { if (u.kind === 'seed' && D.captions[u.id]) return D.captions[u.id]; const v = ['property', 'allocation', 'governance'].map(k => { const q = M.question(k), a = M.answer(u, q); return a?.value === undefined || a.guess ? null : TAG[k][q.options.indexOf(a.value)]; }), h = M.answer(u, D.shared.numbers[0])?.value; const t = [...v, h !== undefined ? `a ${h}-hour day` : null].filter(Boolean).join(', '); return t ? M.cap(t) : ''; };
  // People who live elsewhere, or in a district that has not joined: described because the society affects them, but not a life in it.
  const OUTSIDE = new Set(['cam-neighbour', 'how-londoner', 'kro-peasant', 'rou-objector', 'more-native', 'more-zapolet', 'cav-resisting-nation', 'fou-visitor', 'owe-outsider']);
  // In a changed version, someone whose life still rests on a rule that is gone is not dealt to anyone.
  const stuck = u => { const p = u.forked_from && D.utopias.find(x => x.id === u.forked_from), c = p && M.clashes(u, p); return new Set((c || []).filter(x => x.l.kind === 'role').map(x => x.l.id)); };
  const lives = u => { const s = stuck(u); return u.roles.filter(r => livable(r) && !OUTSIDE.has(r.id) && !s.has(r.id)); };
  const url = u => '#/u/' + encodeURIComponent(u.id);

  const BRIEF = { 'shared-membership-scale': 'Community size', 'shared-settlement': 'Where people live', 'shared-property': 'Who owns the land', 'shared-homes': 'Getting a home', 'shared-allocation': 'Goods', 'shared-public-finance': 'Shared things are paid for by', 'shared-work': 'Having to work', 'shared-hours': 'Working day', 'shared-governance': 'Who makes the rules', 'shared-kinship-care': 'Who raises children', 'shared-care': 'Care when sick or old', 'shared-education-knowledge': 'What may be taught or said', 'shared-nature': 'Wild land', 'shared-mobility-outside': 'Travelling or leaving', 'shared-meaning-culture': 'What people may believe' };

  // ---------------------------------------------------------------- the 3D world behind the pages
  // Each page says what the world should show. Without the world, nothing here does anything and the flat drawings are used.
  const root = document.documentElement, World = window.World, live = () => root.classList.contains('w3'); let onSlot = null, staged = null;
  // What sets a collected utopia apart (site/ideas.json). These are readings, so they are always labelled as such.
  const IDEAS = D.ideas.questions, ideaOf = (u, k) => ((u.kind === 'seed' && D.ideas.utopias[u.id]) || {})[k], quietOn = (i, x) => (i.quiet || []).includes(x.option), sharing = (u, k) => D.utopias.filter(x => ideaOf(x, k)?.option === ideaOf(u, k).option);
  const techOf = u => { const t = u.constraints.tech; return { era: `Technology of ${/^-\d+$/.test(t.value) ? t.value.slice(1) + ' BC' : t.value}`, demonstrated: `Only what exists by ${t.value}`, unlimited: 'Any technology at all' }[t.mode] || ''; };
  // Everything the islands can be grouped by: the big ideas first, then the shared questions.
  const sorter = id => { const i = IDEAS.find(x => 'idea-' + x.id === id), q = M.shared.find(x => x.id === id); return i ? { show: M.cap, options: i.options, val: u => ideaOf(u, i.id)?.option, none: 'Not sorted yet' } : q ? { show: o => M.show(q, o), options: q.options, none: 'No clear answer', val: u => { const a = M.answer(u, q); return a && !a.guess ? a.value : undefined; } } : null; };
  const placeOf = (u, rests) => rests.map(x => x.where || (x === 'tech' ? null : ([...u.constraints.assumptions, ...D.slots.flatMap(s => u.slots[s.id].decisions || [])].find(y => y.id === x).source || {}).where)).filter((x, i, a) => x && a.indexOf(x) === i), restsOn = (u, k) => placeOf(u, ideaOf(u, k).rests);
  // Shown wherever the readings are, until someone has checked them against the sources.
  const UNCHECKED = '<p class="unchecked"><b>Not checked yet.</b> The key differences, comparisons and places on this page are an AI\'s interpretation of the sources. Some may be wrong.</p>';
  // Where each one stands on the scales (site/ideas.json, docs/scales.md). A null place means the source does not settle it.
  // There is no "most like" on purpose: scripts/likeness.py shows that a total over the scales does not hold up.
  const AXES = D.ideas.axes, known = u => AXES.filter(a => ideaOf(u, 'axes')?.[a.id].at != null);
  const pip = (at, cls) => `<i class="${cls}" style="left:${at * 25}%"></i>`, stepOf = (a, x) => (x.at === null ? M.cap(x.chosen || 'does not say') : a.steps[x.at]);
  const partsHTML = x => (x.parts ? `<ul class="parts">${Object.entries(D.ideas.parts).map(([k, v]) => `<li class="${x.parts.includes(k) ? 'new' : ''}"><b>${x.parts.includes(k) ? 'New' : 'Not new'}:</b> ${esc(v)}</li>`).join('')}</ul>` : '');
  function axisHTML(u, a) {
    const x = ideaOf(u, 'axes')[a.id], at = n => D.utopias.filter(v => v.id !== u.id && ideaOf(v, 'axes')?.[a.id].at === n).map(nameOf), said = x.at !== null, same = said ? at(x.at) : [];
    return `<details class="axis" id="scale-${a.id}"><summary><b>${esc(a.name)}:</b> <em>${esc(stepOf(a, x))}</em><span class="track" aria-hidden="true">${[0, 1, 2, 3, 4].filter(n => at(n).length).map(n => pip(n, 'o')).join('')}${said ? pip(x.at, 'me') : ''}</span><span class="ends"><span>${esc(a.low)}</span><span>${esc(a.high)}</span></span>${said ? `<span class="vh">Step ${x.at + 1} of 5, counting from the first.</span>` : ''}</summary>
      <p class="hint">${esc(a.ask)}</p><p>${esc(x.why)}</p>${partsHTML(x)}${x.rests.length ? `<p class="cite">${esc(placeOf(u, x.rests).join('; ') || 'Our note on its technology')}</p>` : ''}
      ${same.length ? `<p class="hint">Also on this step, perhaps for other reasons: ${esc(same.join(', '))}.</p>` : ''}</details>`;
  }
  const inGroups = row => [...new Set(AXES.map(a => a.group))].map(g => `<h3>${esc(g)}</h3>${AXES.filter(a => a.group === g).map(row).join('')}`).join('');
  function axesHTML(u) {
    if (!ideaOf(u, 'axes')) return '';
    return `<section class="stands"><h2>Where it stands</h2><p class="hint">The large dot is ${esc(nameOf(u))}. The small ones are the others. We place the finished society, not its first steps. Tap a line for the reason.</p>
      ${inGroups(a => axisHTML(u, a))}
      <p class="hint">${known(u).length < AXES.length ? `The source settles ${known(u).length} of these ${AXES.length} lines. ` : ''}We don't say which island is most like this one. Two can share a step on one line and be opposites on the next, so a single answer would mislead.</p>
      <p class="hint">These places are our reading of the sources, in five steps. An AI, Claude, chose them, and no scholar has checked them.</p></section>`;
  }
  // Two utopias on the same lines, the widest gap first. A line that either source leaves open is never called alike.
  const twoAxes = (A, B) => AXES.map(a => { const [x, y] = [A, B].map(u => ideaOf(u, 'axes')[a.id]); return { a, x, y, gap: x.at === null || y.at === null ? -1 : Math.abs(x.at - y.at) }; }).sort((p, q) => q.gap - p.gap).map(({ a, x, y, gap }) => `<details class="axis"><summary><b>${esc(a.name)}:</b> <em>${gap < 0 ? 'cannot be compared' : gap === 0 ? 'same step' : gap === 1 ? 'one step apart' : `${gap} steps apart`}</em><span class="track" aria-hidden="true">${x.at === null ? '' : pip(x.at, gap === 0 ? 'me left' : 'me')}${y.at === null ? '' : pip(y.at, gap === 0 ? 'me two right' : 'me two')}</span><span class="ends"><span>${esc(a.low)}</span><span>${esc(a.high)}</span></span></summary><p class="hint">${esc(a.ask)}</p>${[[A, x], [B, y]].map(([u, z]) => `<p><b>${esc(nameOf(u))}: ${esc(stepOf(a, z))}.</b> ${esc(z.why)}</p>`).join('')}</details>`).join('');
  function ideasHTML(u) {
    const quiet = D.slots.filter(s => u.slots[s.id]?.status === 'silent').map(s => PLAIN[s.id].toLowerCase()), t = u.constraints.tech, has = ideaOf(u, 'problem'), as = u.constraints.assumptions;
    const row = i => { const x = ideaOf(u, i.id), n = quietOn(i, x) ? 0 : sharing(u, i.id).length; return `<div id="idea-${i.id}"><dt>${esc(i.brief)}</dt><dd><b>${esc(M.cap(x.option))}</b><p>${esc(x.text)}</p><p>${n > 1 ? `We sorted ${n} of the ${D.utopias.length} this way. ` : ''}<button class="link" data-by="idea-${i.id}">See all, grouped by this</button></p></dd></div>`; };
    if (!has && !as.length && !t.mode) return '';
    return `<section class="ideas"><h2>${has ? 'What sets it apart' : 'What it counts on'}</h2><dl>
      ${has ? `<div><dt>The problem it sees</dt><dd><b>${esc(has.text)}</b></dd></div>${IDEAS.map(row).join('')}` : t.mode ? `<div><dt>Technology</dt><dd><b>${esc(techOf(u))}</b>${t.note ? `<p>${esc(t.note)}</p>` : ''}</dd></div>` : ''}
      ${as.length ? `<div><dt>It only works if this is true</dt><dd><ul class="plain">${as.map(a => `<li>${esc(a.statement)}</li>`).join('')}</ul></dd></div>` : ''}
      ${has && quiet.length ? `<div><dt>It says nothing about</dt><dd><b>${esc(M.cap(quiet.join(', ')))}</b></dd></div>` : ''}</dl>
      ${has ? `<details class="fold"><summary>Where these readings come from</summary><p class="hint">An AI, Claude, sorted the utopias this way from the sources. It is a reading, not the source's own words, and no scholar has checked it.</p><ul class="plain">${[{ id: 'problem', brief: 'The problem it sees' }, ...IDEAS].map(i => { const w = restsOn(u, i.id); return `<li><b>${esc(i.brief)}:</b> ${esc(w.join('; ') || 'our note on its technology')}</li>`; }).join('')}</ul></details>` : ''}</section>`;
  }
  const item = u => ({ works: IDEAS.find(i => i.id === 'tech').options.indexOf(ideaOf(u, 'tech')?.option), id: u.kind === 'seed' ? u.id : 'p' + M.tailOf(u), doc: u, seed: M.seedOf(u), hours: M.answer(u, D.shared.numbers[0])?.value });
  const pinsOf = u => Island.describe(u).filter(x => x.seen || x.sign).map(x => { const q = M.question(x.slot), a = M.answer(u, q); return { slot: x.slot, label: SHORT[x.slot], ask: a ? q.question : PLAIN[x.slot], answer: a ? (a.value !== undefined ? M.show(q, a.value) : brief(a.decision.answer)) + (a.guess ? ' (our guess)' : '') : brief(u.slots[x.slot].stance || '') }; }).concat(ideaOf(u, 'tech') ? { slot: 'tech', label: 'Technology', ask: 'What part does technology play?', answer: M.cap(ideaOf(u, 'tech').option) } : []);
  const SHORT = { membership_scale: 'Size', settlement: 'Homes', property: 'Land', allocation: 'Goods', public_finance: 'Shared costs', work: 'Work', governance: 'Rules', kinship_care: 'Children', education_knowledge: 'Learning', nature: 'Nature', mobility_outside: 'Leaving', meaning_culture: 'Beliefs' };
  let stagings = 0;
  function stage(v, slotFn) { stagings++; onSlot = slotFn || null; staged = v; if (!live()) return; root.dataset.stage = v.kind; fitPad(); World.show(v); }
  function fitPad() { const phone = innerWidth <= 960, k = root.dataset.stage, m = main.getBoundingClientRect(), folded = root.classList.contains('folded'); World.pad(folded ? { t: 60 } : k === 'sea' ? { t: phone ? 60 : 40, l: phone || $('.grouped') ? 0 : 420 } : phone ? { b: innerHeight - Math.min(m.top, innerHeight), t: 80 } : { r: innerWidth - m.left, t: 50 }); }
  function wake() {
    const cv = $('#world'), force = /[?&]3d\b/.test(location.search); if (!World || (get('flat', false) && !force)) return; World.stubborn = force; cv.hidden = false; root.classList.add('w3');
    const ok = World.start(cv, $('#pins'), { open: id => { const u = all().find(x => item(x).id === id); if (u) location.hash = url(u); }, slot: s => onSlot && onSlot(s), out: () => { if (staged?.kind === 'isle') location.hash = '#/'; }, off: why => { sleep(); if (why !== 'asked') say('Showing the flat version, because the 3D one was too much for this device.'); route(); },
      clock: (t, what, night) => { $('#clock').textContent = what ? `${t} ${what}` : t; const b = $('#dusk'); b.setAttribute('aria-label', night ? 'Skip to morning' : 'Skip to night'); b.className = night ? 'to-day' : 'to-night'; } });
    if (!ok) return sleep(); $('#hud').hidden = false; $('#flat').textContent = 'Use the flat version'; addEventListener('resize', () => live() && fitPad());
    $('#dusk').onclick = () => World.dusk(); $('#sound').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); World.sound(on); };
    $('#fold').onclick = e => { const f = root.classList.toggle('folded'); e.currentTarget.setAttribute('aria-expanded', !f); e.currentTarget.setAttribute('aria-label', f ? 'Show the page' : 'Hide the page and look around'); fitPad(); if (staged && staged.kind !== 'sea' && staged.kind !== 'life') World.back(); };
    main.addEventListener('scroll', () => World.hush(), { passive: true }); // give the page the whole device while it moves
    main.addEventListener('focusin', e => { const a = e.target.closest('.isle'); if (a && root.dataset.stage === 'sea' && a.matches(':focus-visible')) World.highlight(a.dataset.id); });
  }
  function sleep() { root.classList.remove('w3', 'folded'); delete root.dataset.stage; $('#world').hidden = true; $('#hud').hidden = true; $('#pins').replaceChildren(); $('#flat').textContent = 'Use the 3D version'; }
  $('#flat').onclick = () => { if (live()) { set('flat', true); World.off('asked'); } else { set('flat', false); location.reload(); } };

  // ---------------------------------------------------------------- explore
  function home() {
    shared = null;
    const mine = get('mine', []), by = get('group', '');
    const card = u => `<li><a class="isle" data-id="${esc(item(u).id)}" href="${url(u)}">${live() ? '' : draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(tag(u) || 'Open it to see how it works')}</span><small>${esc(source(u))}</small></a></li>`;
    const sea = () => { const q = sorter($('#group').value), us = all(), val = q?.val; let groups = null;
      if (q) { const opts = q.options || [...new Set(us.map(val).filter(v => v !== undefined))].sort((x, y) => x - y); groups = [...opts.map(o => ({ label: q.show(o), ids: us.filter(u => val(u) === o).map(u => item(u).id) })), { label: q.none, ids: us.filter(u => val(u) === undefined).map(u => item(u).id) }].filter(g => g.ids.length); }
      stage({ kind: 'sea', groups, list: us.map(u => ({ ...item(u), name: nameOf(u), line: tag(u) })) }); };
    const groups = () => {
      const s = $('#group') ? $('#group').value : by, q = sorter(s); if (!q) return `<ul class="sea">${all().map(card).join('')}</ul>`;
      const val = q.val, opts = q.options || [...new Set(all().map(val).filter(v => v !== undefined))].sort((x, y) => x - y);
      const sets = [...opts.map(o => [q.show(o), all().filter(u => val(u) === o)]), [q.none, all().filter(u => val(u) === undefined)]];
      return sets.filter(x => x[1].length).map(([o, us]) => `<section class="group"><h2>${esc(o)}</h2><ul class="sea">${us.map(card).join('')}</ul></section>`).join('');
    };
    page('Explore', `
      <div class="shore"><div class="lead"><h1>What would your perfect society look like?</h1>
        <p>Each island is one answer, drawn from a book or by a visitor. Open one to see how it works, be given a random life there, and decide if you would stay.</p>
        <p class="row"><a class="btn" href="#/build">Build your own</a> <a class="btn quiet" href="#/role">Give me a random life</a></p>
      <div class="sorter"><label for="group">Group the islands by</label>
        <select id="group"><option value="">nothing</option><optgroup label="Big ideas">${IDEAS.map(q => `<option value="idea-${q.id}"${'idea-' + q.id === by ? ' selected' : ''}>${esc(q.question)}</option>`).join('')}</optgroup><optgroup label="Rules">${M.shared.map(q => `<option value="${q.id}"${q.id === by ? ' selected' : ''}>${esc(q.question)}</option>`).join('')}</optgroup></select></div><div id="warn"${/^idea-/.test(by || '') ? '' : ' hidden'}>${UNCHECKED}<p class="hint">Each island is sorted once, by what we read as its main answer. Many would fit more than one group.</p></div></div>
      <div id="sea">${groups()}</div></div>${mine.length ? '' : '<p class="note">Utopias you build show up here too.</p>'}`);
    $('#group').onchange = e => { set('group', e.target.value); $('#sea').innerHTML = groups(); $('#warn').hidden = !/^idea-/.test(e.target.value); $('.shore').classList.toggle('grouped', !!e.target.value); sea(); };
    $('.shore').classList.toggle('grouped', !!by); sea();
  }

  // ---------------------------------------------------------------- one utopia
  const conf = (d, s) => (s.access === 'via_secondary' ? 'Taken from someone else\u2019s summary; the book itself was not read' : { high: 'Read in the book', medium: 'Our reading; the book does not say it in so many words', low: 'Our guess; the book is not clear' }[d.confidence] || '');
  function cite(u, d) {
    const s = d.source && u.sources.find(x => x.id === d.source.ref); if (!s || (s.access === 'own_words' && u.kind !== 'seed')) return ''; if (s.access === 'own_words') return `<p class="cite">${esc(d.source.where)}.</p>`;
    const from = u.kind === 'seed' ? u.id : u.forked_from, p = D.passages[from], words = p && p.passages[d.id];
    return `<p class="cite">${esc(d.source.where)}. ${esc(conf(d, s))}.${words ? ` <a href="${p.text}#:~:text=${encodeURIComponent(words).replace(/-/g, '%2D')}" target="_blank" rel="noopener">Find the passage<span class="vh"> for ${esc(d.question)} (opens the book)</span></a>` : ''}</p>`;
  }
  // The listed answer first, then the words, so neither hides the other.
  const wordsHTML = d => { const t = M.says(d), k = M.picked(d); return t !== d.answer ? `<b>${esc(k)}.</b> ${esc(d.answer)}` : esc(t); };
  const decisionHTML = (u, d, was) => `<div class="dec"><h4>${esc(d.question)}</h4><p>${wordsHTML(d)}</p>${was ? `<p class="was"><b>Changed.</b> ${esc(was.by)} says: ${esc(was.text)}</p>` : ''}${cite(u, d)}</div>`;
  const parentOf = u => (u.forked_from && find(u.forked_from)) || null;
  function changesHTML(u, parent, name = nameOf(parent)) {
    const x = M.diff(u, parent), n = x.changed.length + x.removed.length + x.added.length; if (!n) return '<p>Their rules are the same.</p>';
    const line = l => `<b>${esc(l.head)}</b> ${esc(l.text)}`;
    return [['Changed', x.changed.map(c => `<li>${line(c.now)}<p class="was">${esc(name)} ${name === 'Yours' ? 'says' : 'says'}: ${esc(c.was.text)}</p></li>`)], ['Removed', x.removed.map(c => `<li class="gone">${line(c.was)}</li>`)], ['Added', x.added.map(c => `<li>${line(c.now)}</li>`)]]
      .filter(g => g[1].length).map(([t, li]) => `<h3>${t}: ${li.length}</h3><ul class="plain">${li.join('')}</ul>`).join('');
  }
  // A second copy gets its own id, and a number in its name so the two can be told apart.
  const asCopy = d => { const c = M.clone(d), base = c.name.replace(/ \(\d+\)$/, ''); let n = 2; while (all().some(u => u.name === `${base} (${n})`)) n++; c.name = `${base} (${n})`; c.id = M.slug(c.name) + '-' + Math.random().toString(36).slice(2, 6).padEnd(4, 'x'); return c; };
  function utopia(id, given) {
    const u = given ? given.doc : find(id); if (!u) return lost();
    const seen = Island.describe(u), here = seen.filter(x => x.seen || x.sign), saved = !given && u !== shared && get('mine', []).some(x => x.id === u.id), seed = u.kind === 'seed', parent = parentOf(u);
    const d = parent ? M.diff(u, parent) : null, wasOf = dec => { const c = d && d.changed.find(c => c.now.id === dec.id && c.now.kind === 'rule'); return c ? { by: nameOf(parent), text: c.was.text } : null; };
    const touched = k => !!d && [...d.changed, ...d.added, ...d.removed].some(c => (c.now || c.was).kind === 'rule' && (c.now || c.was).slot === k);
    const quiet = D.slots.filter(s => u.slots[s.id]?.status === 'silent').map(s => PLAIN[s.id].toLowerCase()), undrawn = D.slots.filter(s => u.slots[s.id]?.status === 'stated' && !here.some(x => x.slot === s.id)).map(s => s.id), nd = d ? d.changed.length + d.removed.length + d.added.length : 0;
    const means = x => { const q = M.question(x.slot), a = M.answer(u, q), n = u.slots[x.slot].decisions?.length || 0; return `<b>${esc(PLAIN[x.slot])}: ${esc(a ? (a.value !== undefined ? M.show(q, a.value) : brief(a.decision.answer)) : plural(n, 'rule'))}</b>${a?.guess ? ' (our guess)' : ''}`; };
    // Every point there is to visit: technology, then each area the utopia says something about.
    const points = [...(ideaOf(u, 'tech') ? ['tech'] : []), ...D.slots.filter(s => u.slots[s.id]?.status === 'stated').map(s => s.id)];
    const alsoQ = M.shared.filter(q => q !== M.question(q.slot) || !here.some(x => x.slot === q.slot)).map(q => [q, M.answer(u, q)]).filter(x => x[1]), own = seed || u.forked_from ? [] : M.extras(u);
    page(nameOf(u), `
      ${given ? `<p class="sent"><span><b>${esc(u.authors.join(', ') || 'Someone')}</b> sent you their idea of a perfect society.</span> ${given.saved ? `<span>You saved ${given.saved === 'old' ? 'another version of this before' : 'this already'}.</span>${given.saved === 'old' ? ' <button class="btn quiet" id="keep">Replace it with this one</button> <button class="btn quiet" id="both">Keep both</button>' : ''}` : '<button class="btn quiet" id="keep">Save a copy</button>'}</p>${given.had ? `<details class="fold" open><summary><h2>How this differs from the one you saved</h2></summary>${given.had.summary !== u.summary ? `<p><b>Its description</b> ${esc(u.summary)}</p><p class="was">Yours says: ${esc(given.had.summary)}</p>` : ''}${changesHTML(u, given.had, 'Yours')}</details>` : ''}` : ''}
      <div class="visit"><div class="head-side"><p class="crumb"><a href="#/">All islands</a></p><h1>${esc(nameOf(u))}</h1><p class="by">${esc(source(u))}${parent ? `. Changed from <a href="${url(parent)}">${esc(nameOf(parent))}</a>${nd ? `, with <button class="link" id="jump">${plural(nd, 'change')}</button>` : ''}` : ''}</p>
          <p class="summary">${esc(ideaOf(u, 'key') || u.summary || tag(u))}</p>
          ${points.length ? `<p class="row"><button class="btn" id="walk">Walk through ${points.length === 1 ? 'its one point' : `all ${points.length} points`}</button></p>` : ''}
          ${ideaOf(u, 'key') ? UNCHECKED : ''}${axesHTML(u)}${ideasHTML(u)}${ideaOf(u, 'key') ? `<h2>In short</h2><p>${esc(u.summary)}</p>` : ''}
          <p class="row">${lives(u).length ? `<a class="btn quiet" href="#/role/${encodeURIComponent(u.id)}">Give me a random life here</a>` : ''}
            ${saved ? `<a class="btn quiet" href="#/edit/${encodeURIComponent(u.id)}">Edit</a> <a class="btn quiet" href="#/yours/${encodeURIComponent(u.id)}">Share</a>` : `<a class="btn quiet" href="#/fork/${encodeURIComponent(u.id)}">Make my own version</a>`}
            <a class="btn quiet" href="#/compare/${encodeURIComponent(u.id)}${parent ? '/' + encodeURIComponent(parent.id) : ''}">Compare</a></p>${TEXT_ROW}</div>
        <div class="map-side"><div class="map" id="map">${draw(u, `Drawn island of ${nameOf(u)}`)}</div><div id="read" class="read" aria-live="polite"></div>
          <div class="key"><h2>What you can see</h2><p class="hint">Tap the map or a line here to read the rule behind it.</p>
            <ul>${here.map(x => `<li><button data-see="${x.slot}" aria-expanded="false">${means(x)}<small>${x.sign ? 'a signpost' : esc(x.seen)}</small></button></li>`).join('')}</ul>
            ${undrawn.length + alsoQ.length + own.length ? `<h2>Answered, but not drawn</h2><ul>${alsoQ.map(([q, a]) => `<li><button data-rule="${esc(a.decision.id)}" data-in="${q.slot}"><b>${esc(BRIEF[q.id])}: ${esc(a.value !== undefined ? M.show(q, a.value) : brief(a.decision.answer))}</b></button></li>`).join('')}${undrawn.filter(k => !alsoQ.some(([q]) => q.slot === k)).map(k => `<li><button data-see="${k}" aria-expanded="false">${means({ slot: k })}</button></li>`).join('')}${own.map(x => `<li><button data-rule="${esc(x.d.id)}" data-in="${x.slot}"><b>${esc(brief(x.d.question))}</b></button></li>`).join('')}</ul>` : ''}
            ${quiet.length ? `<p class="hint">Left blank, because ${seed ? 'the book says' : 'the author gave'} ${seed ? 'nothing' : 'no view'} on: ${esc(quiet.join(', '))}.</p>` : ''}</div></div>
        <div class="text-side">
          ${parent ? `<details class="fold" id="diff" open><summary><h2>What is different from ${esc(nameOf(parent))}</h2></summary>${changesHTML(u, parent)}</details>` : ''}
          <h2>How it works</h2>
          ${seed ? '<p class="hint">Written by an AI, Claude, from the source named above. \u201cRead in the book\u201d means the AI found that passage and wrote the rule from it. No scholar has checked it yet.</p>' : parent?.kind === 'seed' ? `<p class="hint">Rules with a book reference are unchanged from ${esc(nameOf(parent))}. An AI, Claude, wrote those from the source, and no scholar has checked them. The rest are by ${esc(u.authors.join(', ') || 'the author of this version')}.</p>` : ''}
          ${D.slots.map(s => { const x = u.slots[s.id] || {}; return x.status === 'stated'
            ? `<details class="area" id="a-${s.id}"${!seed && !u.forked_from || touched(s.id) ? ' open' : ''}><summary><b>${esc(PLAIN[s.id])}${touched(s.id) ? ' (changed)' : ''}</b><span>${!seed && !u.forked_from ? '' : esc(x.stance)}</span></summary>${x.decisions.map(c => decisionHTML(u, c, wasOf(c))).join('')}${x.note ? `<p class="hint">${esc(x.note)}</p>` : ''}</details>`
            : `<div class="area empty" id="a-${s.id}"><b>${esc(PLAIN[s.id])}</b><span>${esc(x.status === 'unreviewed' ? 'Not checked yet. ' : '')}${esc(x.note || 'Says nothing.')}</span></div>`; }).join('')}
          ${u.roles.length ? `<h2>Who lives here</h2><ul class="people">${u.roles.map(r => `<li><b>${esc(r.name)}</b><p>${esc(r.situation)}</p>${lists(r)}</li>`).join('')}</ul>` : ''}
          ${ideaOf(u, 'tech') && u.constraints.tech.note ? `<h2>The technology it has</h2><p>${esc(techOf(u))}. ${esc(u.constraints.tech.note)}</p>` : ''}
          ${u.constraints.stress_events.length ? `<h2>When things go wrong</h2><dl>${u.constraints.stress_events.map(a => `<dt>${esc(a.event)}</dt><dd>${esc(a.response)}</dd>`).join('')}</dl>` : ''}
          ${u.open_questions.length ? `<details class="fold"><summary><h2>${parent ? `Doubts about the original, ${esc(nameOf(parent))}` : 'Doubts and gaps'}</h2></summary><ul class="plain">${u.open_questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>` : ''}
          ${u.sources.some(s => s.access !== 'own_words') ? `<details class="fold"><summary><h2>${parent ? 'Sources of the original' : 'Sources'}</h2></summary><ul class="plain">${u.sources.filter(s => u.kind === 'seed' || s.access !== 'own_words').map(s => `<li>${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}">${esc(s.title)}</a>` : esc(s.title)}, ${esc(s.author)}. ${esc({ read_in_full: 'Read in full.', read_in_part: 'Read in part.', via_secondary: 'Not read; known through another source.' }[s.access] || '')} ${esc(s.note || '')}</li>`).join('')}</ul></details>` : ''}
        </div></div>`);
    wireText(() => u, saved); $$('[data-by]').forEach(b => (b.onclick = () => { set('group', b.dataset.by); location.hash = '#/'; }));
    const isles = all(), nextUp = isles[(isles.findIndex(x => x.id === u.id) + 1) % isles.length]; $('#onward').href = url(nextUp); $('#onward').title = nameOf(nextUp);
    // One point at a time. Next always goes to one not seen yet, so nothing is missed and nothing comes round twice.
    const trail = [], went = new Set(); let now = null;
    const nameP = k => (k === 'tech' ? 'Technology' : PLAIN[k]), nextOf = () => { const i = points.indexOf(now); return [...points.slice(i + 1), ...points.slice(0, i)].find(k => !went.has(k)); };
    const show = (slot, back) => {
      if (!points.includes(slot)) return; if (!back && now && now !== slot) trail.push(now); now = slot; went.add(slot); main.classList.add('touring');
      $$('[data-see]').forEach(b => b.setAttribute('aria-expanded', b.dataset.see === slot));
      const lit = slot === 'membership_scale' ? 'settlement' : slot; $('#map').dataset.on = slot; $$('#map [data-slot]').forEach(g => g.classList.toggle('on', g.dataset.slot === lit));
      const x = u.slots[slot], a = seen.find(y => y.slot === slot), all = x ? x.decisions : [], first = x ? (a?.answer ? a.answer.decision : (M.answer(u, M.question(slot)) || {}).decision) || all[0] : null, rest = all.filter(d => d !== first), left = points.length - went.size;
      const rules = `${first ? decisionHTML(u, first, wasOf(first)) : ''}${rest.length ? `<details class="more-on"><summary>${plural(rest.length, 'more rule')} on this</summary>${rest.map(d => decisionHTML(u, d, wasOf(d))).join('')}</details>` : ''}`;
      const body = slot === 'tech' ? `<div class="dec"><h4>What part does technology play?</h4><p><b>${esc(M.cap(ideaOf(u, 'tech').option))}.</b> ${esc(ideaOf(u, 'tech').text)}</p>${u.constraints.tech.note ? `<p>${esc(techOf(u))}. ${esc(u.constraints.tech.note)}</p>` : ''}<p class="cite">Our reading. ${esc(restsOn(u, 'tech').join('; '))}</p></div>` : rules;
      $('#read').innerHTML = `<div class="steps"><button class="link" id="overview">Overview</button><span>${went.size} of ${points.length} seen</span></div><h2 tabindex="-1">${esc(nameP(slot))}</h2>${body}${left ? '' : '<p><b>You have seen every point.</b></p>'}
        <div class="bar"><button class="btn quiet" id="prev"${trail.length ? '' : ' disabled'}>Back</button>${left ? `<button class="btn" id="next">Next: ${esc(nameP(nextOf()))}</button>` : `<a class="btn" href="${url(nextUp)}">Next island</a>`}</div>`;
      if ($('#next')) $('#next').onclick = () => go(nextOf()); $('#prev').onclick = () => go(trail.pop(), true); $('#overview').onclick = overview;
      if (live()) main.scrollTop = 0; else $('#read').scrollIntoView({ block: 'nearest' });
    };
    const go = (slot, back) => { show(slot, back); if (live() && !World.look(slot)) World.back(); // not everything has a building of its own
      $('#read h2').focus({ preventScroll: true }); };
    const overview = () => { main.classList.remove('touring'); now = null; trail.length = 0; $('#read').innerHTML = ''; $('#map').dataset.on = ''; $$('#map .on').forEach(g => g.classList.remove('on')); if (live()) World.back(); main.scrollTop = 0; if ($('#walk')) { $('#walk').textContent = went.size < points.length ? `Carry on: ${points.length - went.size} left to see` : 'Walk through them again'; $('#walk').focus({ preventScroll: true }); } };
    if ($('#walk')) $('#walk').onclick = () => { if (went.size === points.length) went.clear(); go(points.find(k => !went.has(k))); };
    $$('[data-rule]').forEach(b => (b.onclick = () => { go(b.dataset.in); const m = $('.more-on'); if (m) m.open = true; }));
    $('#map').onclick = e => { const g = e.target.closest('[data-slot]'); if (g) show(g.dataset.slot); };
    $$('[data-see]').forEach(b => (b.onclick = () => go(b.dataset.see)));
    stage({ kind: 'isle', item: item(u), pins: pinsOf(u) }, s => { root.classList.remove('folded'); fitPad(); show(s); });
    if ($('#jump')) $('#jump').onclick = () => { $('#diff').open = true; $('#diff').scrollIntoView(); $('#diff summary').focus({ preventScroll: true }); };
    if ($('#keep')) $('#keep').onclick = e => { store(u); e.target.closest('.sent').innerHTML = '<span>Saved. You will find it under Saved.</span>'; };
    if ($('#both')) $('#both').onclick = e => { store(asCopy(u)); e.target.closest('.sent').innerHTML = '<span>Both are saved. You will find them under Saved.</span>'; };
  }
  const brief = t => { const x = (t.split(/[.;] /).reduce((a, b) => (a.length > 11 ? a : a ? a + ', ' + b.charAt(0).toLowerCase() + b.slice(1) : b), '')).replace(/\.$/, ''); return x.length > 60 ? x.slice(0, 58).replace(/\s+\S*$/, '') + '\u2026' : x; };
  const livable = r => r.gains.length + r.costs.length > 0;
  const lists = r => `<div class="ledger"><div><h4>Good for them</h4><ul>${r.gains.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div><div><h4>What it costs</h4><ul>${r.costs.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div></div>`;
  function lost() { page('Not found', `<h1>That island is not on this map</h1><p>Utopias people build are kept only in their own browser, so copying the address from the top of the page does not work. Ask whoever sent this to press Share and send you that link, or <a href="#/">go back to the islands</a>.</p>`); }

  // ---------------------------------------------------------------- dealt a life
  let dealt = null;
  function role(id) {
    const pool = (id ? [find(id)].filter(Boolean) : all()).map(u => ({ ...u, roles: lives(u) })).filter((u, i, a) => id || u.roles.length); if (!pool.length || !pool[0].roles.length) return id && find(id) ? page('Nobody here', `<h1>Nobody lives here yet</h1><p>${find(id).roles.some(livable) ? 'The people described here still belong to the original version, before its rules were changed.' : 'Nobody has been described in enough detail to live a day in their shoes.'} ${get('mine', []).some(x => x.id === id) ? `<a href="#/edit/${encodeURIComponent(id)}/p0">Describe someone</a>.` : `<a href="${url(find(id))}">Go back</a>.`}</p>`) : lost();
    const had = get('lives', {}), key = (u, r) => u.id + '/' + r.id;
    // Pick a society first, then a person, so a society with more people described is not dealt more often. No repeats until all are seen.
    const open = pool.map(u => [u, u.roles.filter(r => !(key(u, r) in had) && !(dealt && dealt.key === key(u, r)))]).filter(x => x[1].length);
    if (!open.length) return tally(id, true);
    const [u, rs] = open[Math.floor(Math.random() * open.length)], r = rs[Math.floor(Math.random() * rs.length)]; dealt = { key: key(u, r) };
    const an = /^[aeiou]/i.test(r.name) ? 'an' : 'a', named = /^(the|a|an|someone|anyone) /i.test(r.name);
    page('A life in ' + nameOf(u), `<div class="deal"><div class="map small">${draw(u)}</div><div>
      <p class="by">In the world of <a href="${url(u)}">${esc(nameOf(u))}</a>, you are</p><h1>${named ? '' : an + ' '}${esc(r.name.charAt(0).toLowerCase() + r.name.slice(1))}</h1>
      <p class="summary">${esc(r.situation)}</p>${lists(r)}
      <div id="choice"><h2>Would you stay?</h2><p class="row"><button class="btn" data-stay="1">I would stay</button> <button class="btn" data-stay="0">I would leave</button></p>
      <p class="hint">You did not choose this life, and nor does anyone born there. Each person described is equally likely to come up; we ${u.kind === 'seed' ? 'rarely know' : 'do not know'} how many there are of each.</p></div></div></div>`);
    stage({ kind: 'life', item: item(u), where: /captive|slave|serf|convict|farm|peasant|field|labour|land/i.test(r.name + ' ' + r.situation) ? 'field' : /sail|merchant|travel|visitor|newcomer|foreign|outsider/i.test(r.name) ? 'shore' : 'square' });
    $('#choice').onclick = e => {
      const b = e.target.closest('[data-stay]'); if (!b) return; const stay = b.dataset.stay === '1';
      set('lives', { ...get('lives', {}), [key(u, r)]: stay }); const go = M.answer(u, M.question('mobility_outside')), left = pool.reduce((n, x) => n + x.roles.filter(y => !(key(x, y) in get('lives', {}))).length, 0);
      $('#choice').innerHTML = `<h2 tabindex="-1">${stay ? 'You stay.' : 'You would leave.'}</h2>
        <p>${stay ? 'Now ask whether the others there would say the same.' : go ? `May you? ${go.value ? `<b>${esc(M.cap(go.value))}.</b> ` : ''}${go.value && go.decision.answer === M.cap(go.value) + '.' ? '' : esc(go.decision.answer)}` : `${u.kind === 'seed' ? 'The source' : 'The author'} does not say whether you may.`}</p>
        <p class="row">${left ? '<button class="btn" id="again">Give me another life</button>' : ''} <a class="btn quiet" href="#/lives${id ? '/' + encodeURIComponent(id) : ''}">See my choices so far</a> <a class="btn quiet" href="${url(u)}">Read how it works</a></p>`;
      if (live()) { if (stay) World.stay(); else World.leave(go?.value === undefined ? undefined : M.question('mobility_outside').options.indexOf(go.value)); }
      $('#choice h2').focus(); if ($('#again')) $('#again').onclick = () => role(id);
    };
  }
  function tally(id, done) {
    const lives = get('lives', {}), rows = all().concat(id && !all().some(u => u.id === id) ? [find(id)].filter(Boolean) : []).filter(u => !id || u.id === id).map(u => [u, u.roles.filter(r => u.id + '/' + r.id in lives)]).filter(x => x[1].length);
    page('Your choices', `<h1>${done ? 'You have had every life here' : 'Your choices so far'}</h1>
      ${rows.length ? `<p>A society you would only join if you could pick your place in it is worth a second look.</p>
      <table class="tally"><thead><tr><th>Society</th><th>Would stay as</th><th>Would leave as</th></tr></thead><tbody>${rows.map(([u, rs]) => { const w = v => rs.filter(r => lives[u.id + '/' + r.id] === v).map(r => esc(r.name)).join(', ') || 'none yet'; return `<tr><th><a href="${url(u)}">${esc(nameOf(u))}</a></th><td>${w(true)}</td><td>${w(false)}</td></tr>`; }).join('')}</tbody></table>` : '<p>You have not been given a life yet.</p>'}
      <p class="row"><a class="btn" href="#/role">Give me a random life anywhere</a> ${rows.length ? '<button class="btn quiet" id="clear">Clear my choices</button>' : ''}</p>`);
    if ($('#clear')) $('#clear').onclick = () => { const old = get('lives', {}); set('lives', {}); dealt = null; tally(); undo('Choices cleared.', () => { set('lives', old); tally(); }); };
  }
  // Undo stays until the next page or message, and takes the focus, because the button that was pressed is gone.
  function undo(text, fn, label = 'Undo') { const e = $('#say'); say(text); clearTimeout(say.t); const b = document.createElement('button'); b.textContent = label; b.onclick = () => { fn(); say(label === 'Undo' ? 'Put back.' : 'Both are saved.'); }; e.append(' ', b); b.focus({ preventScroll: true }); }

  // ---------------------------------------------------------------- compare
  function compare(a, b) {
    const us = all(), A = find(a) || find('more-utopia'), B = (find(b) && find(b).id !== A.id && find(b)) || M.startWith(A, us) || us.find(u => u.id !== A.id), rows = M.compare(A, B), n = k => rows.filter(r => r.result === k).length;
    const pick = (id, cur, lab) => `<label class="vh" for="${id}">${lab}</label><select id="${id}">${(us.some(u => u.id === cur.id) ? us : [...us, cur]).map(u => `<option value="${esc(u.id)}"${u.id === cur.id ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select>`;
    const cell = (u, x, q) => {
      const name = `<span class="who">${esc(nameOf(u))}</span>`; if (x) return `${name}<b>${x.value !== undefined ? esc(M.show(q, x.value)) + (x.guess ? ' (our guess)' : x.soft ? ' (our reading)' : '') : u.kind === 'seed' ? 'None of the listed answers fits' : 'In their own words'}</b>${x.value !== undefined && M.says(x.decision) === x.decision.answer && x.decision.answer.length < M.show(q, x.value).length + 3 ? '' : `<p>${esc(x.decision.answer)}</p>`}${cite(u, x.decision)}`;
      if (u.kind !== 'seed' && !u.forked_from) return `${name}<p>${esc(u.authors.join(', ') || 'The author')} gave no view.</p>`;
      const from = u.kind === 'seed' ? u.id : u.forked_from, g = (D.gaps[from] || {})[q.id], rules = ((g && g.rules) || []).map(k => D.slots.flatMap(s => u.slots[s.id].decisions || []).find(d => d.id === k)).filter(Boolean);
      return `${name}<b>No clear answer</b><p>${esc(g ? g.note : 'This version gives none.')}</p>${rules.length ? `<details><summary>${plural(rules.length, 'rule')} that ${rules.length === 1 ? 'comes' : 'come'} near it</summary>${rules.map(d => decisionHTML(u, d)).join('')}</details>` : ''}`;
    };
    const ex = [A, B].map(u => M.extras(u)), only = (i, j) => ex[i].filter(x => !ex[j].some(y => y.d.question === x.d.question && y.d.answer === x.d.answer)), left = only(0, 1), right = only(1, 0), list = k => esc(k.map(x => BRIEF[x.q.id].toLowerCase()).join(', '));
    const more = (u, xs) => `<div><span class="who">${esc(nameOf(u))}</span>${xs.length ? D.slots.filter(z => xs.some(x => x.slot === z.id)).map(z => { const g = xs.filter(x => x.slot === z.id); return `<details${xs.length < 6 ? ' open' : ''}><summary><b>${esc(PLAIN[z.id])}</b> (${g.length})</summary>${g.map(x => decisionHTML(u, x.d)).join('')}</details>`; }).join('') : '<p>None.</p>'}</div>`;
    const kin = A.forked_from === B.id ? [A, B] : B.forked_from === A.id ? [B, A] : null, twins = !kin && (() => { const x = M.lines(A).filter(l => l.kind === 'rule'), y = new Set(M.lines(B).map(l => l.head + l.text)); return x.length > 1 && x.filter(l => y.has(l.head + l.text)).length > x.length / 2; })(), total = n('same') + n('close') + n('different');
    const thin = rows.filter(r => r.result === 'one' || r.result === 'unknown'), rowsHTML = rs => rs.map(r => `<section class="cmp ${r.result}"><h2>${esc(r.q.question)} <em>${{ same: 'Same', close: 'Close', different: 'Different', alike: 'Unchanged', words: 'Judge for yourself', one: 'Only one answers', unknown: 'Neither gives a clear answer' }[r.result]}</em></h2><div class="pair"><div>${cell(A, r.a, r.q)}</div><div>${cell(B, r.b, r.q)}</div></div></section>`).join('');
    page('Compare', `<h1>Compare two utopias</h1>
      <div class="pair heads"><div>${pick('ca', A, 'First utopia')}<div class="map">${draw(A)}</div></div><div>${pick('cb', B, 'Second utopia')}<div class="map">${draw(B)}</div></div></div>
      ${kin ? `<h2>What ${esc(nameOf(kin[0]))} changed</h2>${changesHTML(...kin)}<h2>Question by question</h2>` : twins ? `<h2>How ${esc(nameOf(B))} differs from ${esc(nameOf(A))}</h2>${changesHTML(B, A)}<h2>Question by question</h2>` : ''}
      ${ideaOf(A, 'problem') && ideaOf(B, 'problem') ? `<section class="big"><h2>The big ideas</h2>${UNCHECKED}${[{ id: 'problem', brief: 'The problem it sees' }, ...IDEAS].map(i => { const [x, y] = [A, B].map(u => ideaOf(u, i.id)), mute = [x, y].some(z => quietOn(i, z)), eq = x.option && x.option === y.option; return `<div class="cmp ${x.option && !mute ? (eq ? 'same' : 'different') : ''}"><h3>${esc(i.brief)} ${x.option ? `<em>${mute ? 'Cannot be compared' : eq ? 'Sorted the same way' : 'Different'}</em>` : ''}</h3><div class="pair">${[[A, x], [B, y]].map(([u, z]) => `<div><span class="who">${esc(nameOf(u))}</span>${z.option ? `<b>${esc(M.cap(z.option))}</b>` : ''}<p>${esc(z.text)}</p></div>`).join('')}</div></div>`; }).join('')}<p class="hint">These four are our readings of the sources. Each utopia's own page says where they come from.</p></section><section class="stands"><h2>Where each one stands</h2><p class="key2"><i class="me"></i> ${esc(nameOf(A))} <i class="me two"></i> ${esc(nameOf(B))}</p>${twoAxes(A, B)}<p class="hint">${plural(AXES.filter(a => known(A).includes(a) && known(B).includes(a)).length, 'line')} of ${AXES.length} can be compared. On the rest, at least one source leaves the matter open.</p></section><h2>Rule by rule</h2>` : ''}
      <p class="summary">${total ? `${plural(total, 'question')} of ${rows.length} can be matched directly: ${n('same')} the same, ${n('close') ? n('close') + ' close, ' : ''}${n('different')} different.` : 'None of their answers can be matched directly.'}</p>
      ${total ? `<ul class="plain">${[['Same', 'same'], ['Close', 'close'], ['Different', 'different']].filter(x => n(x[1])).map(([t, k]) => `<li><b>${t}:</b> ${list(rows.filter(x => x.result === k))}</li>`).join('')}</ul>` : ''}
      <p>${total < 5 ? '<b>That is too few to say how alike they are.</b> ' : ''}Only answers read in the book, or picked by an author, are counted. Answers in someone\u2019s own words, our readings and our guesses are shown for you to judge. Nor are ${left.length + right.length ? `the <button class="link" id="tomore">${left.length + right.length} other rules at the end</button>` : 'other rules'}.${n('close') ? ' Close means an hour or less apart.' : ''}</p>
      <label class="check"><input type="checkbox" id="only"> Hide the ones that are the same</label>
      <div class="rows">${rowsHTML(rows.filter(r => !thin.includes(r)))}</div>${thin.length ? `<details class="fold"><summary><h2>Questions that only one of them answers, or neither: ${thin.length}</h2></summary><div class="rows">${rowsHTML(thin)}</div></details>` : ''}
      <section id="more-rules" tabindex="-1"><h2>Other rules, which nothing above compares</h2><p>Each society also has rules that answer none of the ${rows.length} questions.${ex[0].length - left.length ? ` ${plural(ex[0].length - left.length, 'rule')} they share word for word ${ex[0].length - left.length === 1 ? 'is' : 'are'} left out here.` : ''}</p><div class="pair">${more(A, left)}${more(B, right)}</div></section>`);
    if ($('#tomore')) $('#tomore').onclick = () => { $('#more-rules').scrollIntoView(); $('#more-rules').focus({ preventScroll: true }); };
    stage({ kind: 'pair', both: [A, B].map(u => ({ ...item(u), name: nameOf(u) })) });
    const go = e => { const id = e.target.id; history.replaceState(null, '', `#/compare/${encodeURIComponent($('#ca').value)}/${encodeURIComponent($('#cb').value)}`); compare($('#ca').value, $('#cb').value); $('#' + id).focus({ preventScroll: true }); };
    $('#ca').onchange = go; $('#cb').onchange = go; $('#only').onchange = e => $('.rows').classList.toggle('only', e.target.checked);
  }

  // ---------------------------------------------------------------- build
  // One question to a page. The main question of an area keeps the area's name as its address.
  const QS = D.slots.flatMap(s => M.inSlot(s.id).map(q => ({ id: q === M.question(s.id) ? s.id : q.id.replace('shared-', ''), slot: s.id, q, name: BRIEF[q.id] }))), lastIn = st => !QS.some((x, i) => x.slot === st.slot && i > QS.indexOf(st));
  const EXTRA = [{ id: 'p0', name: 'Someone ordinary' }, { id: 'p1', name: 'Someone doing well' }, { id: 'p2', name: 'Whoever has it hardest' }, { id: 'tech', name: 'Technology' }, { id: 'assume', name: 'What people are like' }, { id: 'trouble', name: 'When things go wrong' }];
  const STEPS = [...QS, { id: 'name', name: 'Name it' }, ...EXTRA];
  let draft = null;
  // Every change is kept at once: in the draft, and in the saved copy as soon as there is one.
  const keepDraft = () => { set('draft', draft); if (get('mine', []).some(u => same(u, draft))) store(M.finish(draft).doc); };
  const started = d => d && (d.name || d.forked_from || Object.values(d.slots).some(s => s.status === 'stated'));
  function start() {
    draft = get('draft', null);
    page('Build', `<h1>Build your own utopia</h1>
      ${started(draft) ? `<div class="resume"><p>You are working on <b>${esc(draft.name || 'one without a name yet')}</b>.</p><p class="row"><a class="btn" href="#/build/${get('step', QS[0].id)}">Carry on</a></p></div>` : ''}
      <div class="ways"><section><h2>Answer ${QS.length} questions</h2><p>Pick an answer to each, or use your own words. Your island is drawn as you go. Skip any you have no view on.</p><button class="btn" id="fresh">${started(draft) ? 'Start a new one' : 'Start'}</button></section>
      <section><h2>Change one that exists</h2><p>Begin with someone else\u2019s rules and change what you disagree with.</p><label for="base">Begin with</label> <select id="base">${all().map(u => `<option value="${esc(u.id)}">${esc(nameOf(u))}</option>`).join('')}</select><button class="btn" id="forkit">Change this one</button></section>
      <section><h2>Talk it through with your AI</h2><p>Give ChatGPT, Claude or another assistant our instructions. It interviews you, and you bring back what it writes.</p><a class="btn" href="#/ai">Get the instructions</a></section></div>`);
    $('#fresh').onclick = () => begin(M.blank(), QS[0].id); $('#forkit').onclick = () => (location.hash = '#/fork/' + encodeURIComponent($('#base').value));
  }
  function begin(d, step) {
    const old = get('draft', null), other = started(old) && !same(old, d);
    if (other) store(M.finish(old).doc);
    draft = d; keepDraft(); location.replace('#/build/' + step);
    if (other) setTimeout(() => say(`${old.name || 'The one you were working on'} is safe under Saved.`), 60);
  }
  const likes = (q, v) => D.utopias.filter(u => { const a = M.answer(u, q); return a && a.value === v && !a.guess; }).sort((a, b) => (M.answer(b, q).decision.confidence === 'high') - (M.answer(a, q).decision.confidence === 'high'));
  const stepLinks = at => `<details class="steps"><summary>All steps</summary><ul>${draft.forked_from ? '<li><a href="#/build/all">All the rules on one page</a></li>' : ''}${STEPS.map((s, i) => `<li><a href="#/build/${s.id}"${i === at ? ' aria-current="step"' : ''}>${esc(s.name)}</a></li>`).join('')}<li><a href="#/build/done">Your island</a></li></ul></details>`;
  function build(stepId, search) {
    draft = draft || get('draft', null); if (!draft) return start();
    set('step', stepId); if (stepId === 'done') return done(); if (stepId === 'all') return allRules(search || '');
    const at = Math.max(0, STEPS.findIndex(s => s.id === stepId)), st = STEPS[at], isSlot = at < QS.length, isExtra = at > QS.length;
    const single = isSlot && search === 'ai', next = single ? 'all/!ai' : isSlot ? STEPS[at + 1].id : isExtra && at < STEPS.length - 1 && st.id !== 'p2' ? STEPS[at + 1].id : 'done', slot = st.slot, prev = isExtra && (st.id === 'p0' || st.id === 'tech') ? 'done' : at ? STEPS[at - 1].id : null;
    page(st.name, `<div class="builder"><div class="map-side"><div class="map" id="map">${draw(draft, 'Your island so far')}</div><p class="hint" id="seen"></p></div>
      <form class="step" id="form" novalidate><div class="progress"><span>${isSlot ? `Question ${at + 1} of ${QS.length}` : st.id === 'name' ? 'Last step' : 'Extra detail, if you like'}</span>${stepLinks(at)}</div>
      <div id="body">${isSlot ? slotStep(st) : /^p\d$/.test(st.id) ? people(+st.id[1]) : { name: naming, tech, assume, trouble }[st.id]()}</div>
      <p class="row nav">${prev ? `<a class="btn quiet" href="#/build/${prev}">Back</a>` : ''}<button class="btn" type="submit">${single ? 'Back to the list' : next === 'done' ? 'See my island' : 'Next'}</button>${isExtra && next !== 'done' ? '<a class="btn quiet" href="#/build/done">Skip the rest</a>' : ''}</p></form></div>`);
    $('#form').onsubmit = e => { e.preventDefault(); if (isSlot && !takeRule(slot)) return; location.hash = '#/build/' + next; };
    if (isSlot) $('#form').addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a && !takeRule(slot)) e.preventDefault(); });
    const redraw = () => { keepDraft(); stage({ kind: 'build', item: item(draft), pins: pinsOf(draft), slot: isSlot ? slot : undefined }); $('#map').innerHTML = draw(draft, 'Your island so far'); if (isSlot) { const s = st.id === slot && Island.describe(draft).find(x => x.slot === slot); $('#seen').textContent = s?.seen ? `On your island: ${s.seen}.` : s?.sign ? 'On your island: a signpost with your words.' : s && !M.answer(draft, st.q) ? '' : 'This one is not drawn on the island.'; } };
    redraw();
    if (isSlot) wireSlot(st, redraw); else if (/^p\d$/.test(st.id)) wirePeople(redraw, st.id); else if (st.id === 'name') wireName(redraw); else wireExtra(redraw);
  }

  // One question. The words box sits right under the answer it explains.
  // Words written about one answer are set aside when another is picked, and offered back. They are never lost, and never left contradicting the new answer.
  const wordsLabel = (q, only) => (only ? 'In your own words' : q.options ? 'Say more, in your own words (optional)' : 'Is it the same for everyone? If not, say how (optional)');
  const asideKey = q => M.tailOf(draft) + q.id;
  function questionHTML(q) {
    const cur = M.answer(draft, q), id = q.id, v = cur?.value, typed = cur && (v === undefined || cur.decision.answer !== M.show(q, v) + '.') ? cur.decision.answer : '';
    const words = `<div class="words"${cur ? '' : ' hidden'}><label for="w-${id}">${wordsLabel(q, cur && v === undefined)}</label><textarea id="w-${id}" rows="2" maxlength="600" placeholder="${esc(example(q, v))}">${esc(typed)}</textarea><div class="aside"></div></div>`, here = (on, html) => html + (on ? words : '');
    const opts = q.options ? q.options.map((o, i) => { const l = likes(q, o); return here(v === o, `<label class="opt"><input type="radio" name="${id}" value="${i}"${v === o ? ' checked' : ''}><span><b>${esc(M.cap(o))}</b>${l.length ? `<small> as in ${esc(nameOf(l[0]))}</small>` : ''}</span></label>`); }).join('')
      : `<label class="opt"><input type="radio" name="${id}" value="n"${v !== undefined ? ' checked' : ''}><span><b>About <output>${v ?? 6}</output> hours</b><small> ${likes2(q)}</small></span></label><input type="range" aria-label="Hours in a working day" min="${q.min}" max="${q.max}" step="0.5" value="${v ?? 6}"><div class="ends"><span>${q.min} hours</span><span>${q.max} hours</span></div><p class="week">Or per week: <input type="number" min="1" max="168" aria-label="Hours a week" data-week="h"> hours over <input type="number" min="1" max="7" value="5" aria-label="Days a week" data-week="d"> days</p>${v !== undefined ? words : ''}`;
    return `<fieldset class="ask" data-q="${id}"><legend><h1>${esc(q.question)}</h1></legend>${opts}
      ${here(cur && v === undefined, `<label class="opt"><input type="radio" name="${id}" value="words"${cur && v === undefined ? ' checked' : ''}><span><b>Something else</b><small> say it in your own words</small></span></label>`)}
      <label class="opt none"><input type="radio" name="${id}" value=""${cur ? '' : ' checked'}><span><b>No view</b></span></label>${cur ? '' : words}</fieldset>`;
  }
  const likes2 = q => { const u = D.utopias.filter(x => M.answer(x, q)?.value !== undefined).map(x => `${nameOf(x)}: ${M.answer(x, q).value}`); return esc(u.join(', ')); };
  const example = (q, v) => { if (!q.options) return 'Such as how many days a week, or who works less.'; const pa = parentOf(draft), u = (pa && M.answer(pa, q)?.value === v && pa) || likes(q, v)[0]; return u && v !== undefined ? `Such as, from ${nameOf(u)}: ${M.answer(u, q).decision.answer.split(/(?<=\.) /).slice(0, 2).join(' ')}` : 'Such as who decides, what the limits are, or what happens to people who disagree.'; };
  function slotStep(st) {
    const { slot } = st, rest = (draft.slots[slot].decisions || []).filter(d => !M.inSlot(slot).some(q => q.question === d.question)), about = esc(PLAIN[slot].toLowerCase());
    return `${questionHTML(st.q)}${lastIn(st) ? `<details class="more"${rest.length ? ' open' : ''}><summary>${rest.length ? `${plural(rest.length, 'more rule')} about ${about}` : `Add a rule of your own about ${about}`}</summary><div id="rest">${rest.map(d => ruleHTML(d)).join('')}</div>
        <div class="add"><label for="na">Your rule</label><textarea id="na" rows="2" placeholder="Such as: No cars in the middle of town."></textarea><label for="nq">What is it about? (optional)</label><input id="nq" placeholder="Such as: Cars"><button type="button" class="btn quiet" id="addrule">Add this rule</button></div></details>` : ''}`;
  }
  function ruleHTML(d, bare) {
    const p = d.parameter, m = p?.domain, id = esc(d.id), whole = Number.isInteger(p?.value);
    const ctl = !p ? '' : m.options ? `<label for="v-${id}">Setting</label><select id="v-${id}" data-val="${id}">${m.options.map((o, i) => `<option value="${i}"${o === p.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
      : `<label for="v-${id}">${esc(M.cap(p.unit || 'Amount'))}: <output>${esc(p.value)}</output></label><input type="range" id="v-${id}" data-val="${id}" min="${esc(m.min)}" max="${esc(m.max)}" step="${whole ? 1 : 0.25}" value="${esc(p.value)}"><span class="ends"><span>${esc(m.min)}</span><span>${esc(m.max)}</span></span>`;
    return `<div class="rule" data-rule="${id}"><h3>${esc(d.question)}</h3>${ctl}<label for="t-${id}">What it says</label><textarea id="t-${id}" data-text="${id}" rows="3">${esc(d.answer)}</textarea>${bare ? '' : `<button type="button" class="link" data-drop="${id}">Remove<span class="vh"> the rule: ${esc(d.question)}</span></button>`}</div>`;
  }
  // A rule typed but not added is added on the way out. Half a rule stops and says what is missing.
  function takeRule(slot) {
    const q = $('#nq')?.value.trim(), a = $('#na')?.value.trim(); if (!q && !a) return true;
    if (a) { const taken = new Set(everyRule(draft).map(d => d.question)), base = q || `A rule about ${PLAIN[slot].toLowerCase()}`; let n = 1, head = base; while (taken.has(head)) head = `${base} (${++n})`; M.addDecision(draft, slot, head, a); keepDraft(); $('#nq').value = $('#na').value = ''; return true; }
    $('.more').open = true; $('#need')?.remove(); $('#na').insertAdjacentHTML('afterend', '<p class="bad" id="need">Write the rule itself here, or clear the box below.</p>'); $('#na').focus(); $('#na').oninput = () => $('#need')?.remove(); return false;
  }
  // A question's controls, on its own page or in the list of all rules.
  function wireAsk(box, redraw) {
    const q = M.shared.find(x => x.id === box.dataset.q), words = $('.words', box), w = $('textarea', words), slide = $('input[type=range]', box), K = asideKey(q), val = () => { const r = $('input[type=radio]:checked', box).value; return r === '' || r === 'words' ? r : q.options ? q.options[+r] : +slide.value; };
    let last = val(), byHand = false; const start = M.answer(draft, q); box.onpointerdown = () => (byHand = true); const before = M.clone(draft), changed = () => { remember(before); warn(q.question, box.closest('form')); };
    const offer = () => {
      const a = get('aside', {})[K], v = val(), show = a && a.text !== w.value && v !== ''; $('.aside', words).innerHTML = v === 'words' && !w.value.trim() && start ? '<p>Nothing typed yet, so your earlier answer stays until you do.</p>' : show ? `<p>You changed the answer, so ${a.by ? `these words from ${esc(a.by)}` : 'your earlier words'} were taken out: \u201c${esc(a.text)}\u201d</p><button type="button" class="link" data-back>Put them back</button>` : '';
      if (show && $('[data-back]', words)) $('[data-back]', words).onclick = () => { w.value = a.text; save(); w.focus(); };
    };
    const save = () => { const v = val(); if (v === 'words' && !w.value.trim() && M.answer(draft, q)) return offer(); M.setAnswer(draft, q, v === '' ? null : v === 'words' ? 'words' : q.options ? q.options.indexOf(v) : v, w.value); redraw(); offer(); };
    const pick = () => {
      const v = val(), all = get('aside', {}), a = all[K], par = parentOf(draft), cur = M.answer(draft, q);
      if (v !== last && v !== 'words' && w.value.trim()) { const own = par && M.answer(par, q)?.decision.answer === w.value; set('aside', { ...all, [K]: { v: last, text: w.value, by: own ? nameOf(par) : '' } }); w.value = ''; }
      const b = get('aside', {})[K]; if (b && b.v === v && !w.value.trim()) w.value = b.text; // back to the answer the words were about
      last = v; words.hidden = v === ''; const lab = $('input[type=radio]:checked', box).closest('.opt'); (slide && v !== '' && v !== 'words' ? $('.ends', box) : lab).after(words);
      $('label', words).textContent = wordsLabel(q, v === 'words'); w.placeholder = example(q, typeof v === 'string' && v !== 'words' && v !== '' ? v : undefined); save(); if (v === 'words' && byHand) w.focus(); byHand = false;
    };
    $$('input[type=radio]', box).forEach(i => (i.onchange = () => { pick(); changed(); })); w.oninput = save;
    if (slide) { slide.oninput = () => { $('output', box).textContent = slide.value; $('input[value=n]', box).checked = true; pick(); }; slide.onchange = changed; }
    w.onchange = changed;
    $$('[data-week]', box).forEach(i => (i.oninput = i.onchange = e => { e.stopPropagation(); const h = +$('[data-week=h]', box).value, d = +$('[data-week=d]', box).value; if (!(h > 0) || !(d > 0)) return; const each = h / d, was = /^\d+(\.\d+)? hours a week, over \d+ days?\.$/; if (each > q.max) return say(`That is ${Math.round(each * 10) / 10} hours a day. The most this takes is ${q.max}.`);
      slide.value = each; $('output', box).textContent = slide.value; $('input[value=n]', box).checked = true; if (was.test(w.value)) w.value = ''; pick(); if (!w.value.trim() || was.test(w.value)) { w.value = `${h} hours a week, over ${d} ${d === 1 ? 'day' : 'days'}.`; save(); } if (e.type === 'change') changed(); }));
    offer();
  }
  // A rule outside the shared questions: its number or setting, and its words. Changing the number changes it inside the sentence.
  function wireRule(r, slot, redraw) {
    const id = r.dataset.rule, d = () => draft.slots[slot].decisions.find(x => x.id === id), v0 = d().parameter?.value, t = $('textarea', r); let base = d().answer, from = v0;
    r.oninput = e => {
      if (e.target.dataset.val) { const p = d().parameter, m = p.domain, v = m.options ? m.options[+e.target.value] : +e.target.value; M.editDecision(draft, slot, id, { value: v, answer: v === from ? base : M.restate(base, from, v, p.unit) }); if ($('output', r)) $('output', r).textContent = v; t.value = d().answer; }
      else { base = t.value; from = d().parameter?.value; M.editDecision(draft, slot, id, { answer: t.value }); }
      redraw();
    };
    const before = M.clone(draft); r.onchange = () => { remember(before); warn(d().question, r.closest('form')); };
  }
  function wireSlot(st, redraw) {
    const { slot } = st; wireAsk($('.ask'), redraw); const box = $('.more'); if (!box) return; $$('.rule', box).forEach(r => wireRule(r, slot, redraw));
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.drop) { const before = M.clone(draft), gone = draft.slots[slot].decisions.find(d => d.id === b.dataset.drop), r = b.closest('.rule'); M.removeDecision(draft, slot, gone.id); r.innerHTML = '<p>Rule removed.</p>'; redraw(); remember(before); warn(gone.question, $('#form')); undo('Rule removed.', () => { draft = before; keepDraft(); build(st.id); }); }
      if (b.id === 'addrule') { const q = $('#nq').value.trim(), a = $('#na').value.trim(); if (!q && !a) { say('Write the rule first.'); return $('#na').focus(); } if (takeRule(slot)) { const d = draft.slots[slot].decisions.at(-1); $('#rest').insertAdjacentHTML('beforeend', ruleHTML(d)); const el = $('#rest').lastElementChild; wireRule(el, slot, redraw); el.scrollIntoView({ block: 'nearest' }); redraw(); say('Rule added.'); } }
    };
  }
  // After a change, lines elsewhere may still describe the old answer. Each change is remembered with what the rule said before,
  // so the lines can be listed at once, in the list of all rules, and again before sharing. "It still fits" settles a line.
  const old = (doc, l) => { const q = M.shared.find(x => x.question === l.question), v = l.parameter?.value; return { question: l.question, answer: l.answer, pick: q?.options && v !== undefined ? v : v !== undefined ? String(v) : '' }; };
  const memo = (k, doc) => get(k, {})[M.tailOf(doc)] || (k === 'fits' ? [] : {}), setMemo = (k, doc, v) => set(k, { ...get(k, {}), [M.tailOf(doc)]: v });
  // A description is written once and the rules move on, so after any change its author is asked if it still holds.
  const mark = d => { const doc = M.finish(d).doc, t = JSON.stringify([doc.summary, ...M.lines(doc).filter(l => l.kind !== 'about').map(l => l.text)]); let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return { h }; };
  const oldAbout = doc => { const m = memo('about', doc); if (!doc.summary) return false; if (m.h === undefined) { setMemo('about', doc, mark(doc)); return false; } return m.h !== mark(doc).h; };
  const everyRule = doc => D.slots.flatMap(s => doc.slots[s.id].decisions || []);
  // A line that was itself on the list is being put right, so changing it adds nothing new to look at.
  function remember(before) { const flagged = new Set(suspects(before).map(x => x.l.id)), now = new Map(everyRule(draft).map(d => [d.question, d])), was = { ...memo('was', draft) }; for (const d of everyRule(before)) { const n = now.get(d.question); if ((!n || M.says(n) !== M.says(d)) && !was[d.question]) was[d.question] = { ...old(before, d), quiet: flagged.has(d.id) }; } setMemo('was', draft, was); }
  function suspects(doc, question) {
    const seed = D.utopias.find(u => u.id === doc.forked_from), known = seed && M.clashes(doc, seed), ok = memo('fits', doc);
    if (known) return known.filter(x => (!question || x.why.includes(question)) && !ok.includes(x.l.kind + x.l.id + x.l.text));
    // Anything else: no list of what depends on what, so look for shared words.
    const fits = ok, rules = everyRule(doc), out = new Map();
    for (const w of Object.values(memo('was', doc))) { if (w.quiet || (question && w.question !== question)) continue; const n = rules.find(d => d.question === w.question); if (n && n.answer === w.answer && (n.parameter?.value === undefined || String(n.parameter.value) === String(w.pick))) continue;
      for (const l of M.leftovers(doc, w, n ? M.says(n) : '', n?.id).lines) if (!fits.includes(l.kind + l.id + l.text) && !(l.kind === 'rule' && memo('was', doc)[l.head])) out.set(l.kind + l.id, { l, why: [w.question], gone: !n }); }
    return [...out.values()];
  }
  const light = (t, w) => { const i = t.toLowerCase().indexOf(w.toLowerCase()); return i < 0 ? t : `${t.slice(0, i)}<mark>${t.slice(i, i + w.length)}</mark>${t.slice(i + w.length)}`; };
  const howFound = doc => (D.links[doc.forked_from] ? 'From a list, made by an AI, of which lines rest on which rule. It can miss some.' : 'Found by matching words, so some may be fine and others may be missed.');
  const suspectHTML = xs => `<ul class="plain">${xs.map(({ l, why, gone, phrase }) => `<li><b>${esc(l.head)}</b> ${phrase ? light(esc(l.text), esc(phrase)) : esc(l.text)}<br><small>You ${gone ? 'removed' : 'changed'}: ${esc(why.join(' '))}</small><br><a href="#/build/all/${encodeURIComponent('=' + l.id)}">Change or remove<span class="vh">: ${esc(l.head)}</span></a> <button type="button" class="link" data-fits="${esc(l.kind + l.id + l.text)}">It still fits<span class="vh">: ${esc(l.head)}</span></button></li>`).join('')}</ul>`;
  const wireFits = (box, doc, again) => $$('[data-fits]', box).forEach(b => (b.onclick = () => { setMemo('fits', doc, [...memo('fits', doc), b.dataset.fits]); again(); }));
  function warn(question, end) {
    const place = () => { const xs = suspects(draft, question); $('#echo')?.remove(); if (!xs.length) return; end.insertAdjacentHTML('beforeend', `<details id="echo" class="echo"><summary>${plural(xs.length, 'other line')} may still describe the old answer. Look at ${xs.length === 1 ? 'it' : 'them'}</summary>${suspectHTML(xs)}</details>`); wireFits($('#echo'), draft, () => { place(); if ($('#echo')) $('#echo').open = true; }); }; place();
  }

  // Every line of the draft on one page, changed in place. Editing starts here.
  function allRules(search) {
    const parent = parentOf(draft), isMine = get('mine', []).some(u => same(u, draft)), fresh = search === '!ai', from = get('before', null), back = from && same(from, draft) ? (x => x.changed.length + x.removed.length + x.added.length)(M.diff(draft, from)) : 0; let only = search.startsWith('=') ? search.slice(1) : null, open = null;
    const missing = QS.filter(x => !M.answer(draft, x.q));
    page('All the rules', `<h1>${fresh ? 'Is this what you meant?' : parent ? `Your version of ${esc(nameOf(parent))}` : `All the rules of ${esc(draft.name || 'your utopia')}`}</h1><p>${fresh ? 'This is what your AI wrote down. Check each line, and change anything it got wrong.' : parent && !isMine ? 'This starts as an exact copy. Change or remove whatever you disagree with; the original stays as it is.' : 'Change or remove anything here.'} Every change is saved at once.</p><p class="row"><a class="btn quiet" href="#/build/${draft.name ? 'done' : 'name'}">${draft.name ? 'See my island' : 'Name my version'}</a></p>${TEXT_ROW}
      <div id="notes"></div><div id="stale"></div>
      <div class="find"><label for="q">Find words</label><input id="q" type="search" value="${only || fresh ? '' : esc(search)}" placeholder="Such as: ${parent && parent.id === 'more-utopia' ? 'slave' : 'work'}"><span id="count" role="status"></span><span id="kin"></span></div>
      <div id="lines"></div>
      <div id="bin"></div>
      <section class="rest-of"><h2>Everything else</h2><ul class="plain"><li><a href="#/build/name">Name, description and author</a></li>${missing.length ? `<li>No view given yet on: ${missing.map(x => `<a href="#/build/${x.id}">${esc(x.name.toLowerCase())}</a>`).join(', ')}</li>` : ''}<li>Add <a href="#/build/p0">people</a>, <a href="#/build/tech">technology</a>, or <a href="#/build/trouble">what could go wrong</a></li><li><a href="#/build/${QS[0].id}">Go through it question by question</a>, with the island beside it</li></ul>${back ? `<button class="link" id="revert">Undo everything I changed since I opened this list (${plural(back, 'change')})</button>` : ''}</section>
      <p class="row nav"><a class="btn" href="#/build/${draft.name ? 'done' : 'name'}">${draft.name ? 'See my island' : 'Name my version'}</a></p>`);
    wireText(() => draft, true); const invented = get('mended', []).filter(m => m.said), absent = get('mended', []).filter(m => m.missing && (m.missing === 'roles' ? !draft.roles.length : draft.slots[m.missing]?.status === 'silent'));
    if (fresh && absent.length) $('#notes').innerHTML = `<div class="gaps"><p>Your AI left out: ${absent.map(m => (m.missing === 'roles' ? '<a href="#/build/p0">the people who live there</a>' : `<a href="#/build/${m.missing}/ai">${esc(PLAIN[m.missing].toLowerCase())}</a>`)).join(', ')}. You can answer here.</p><p class="hint">Without people, nobody can be given a random life there.</p></div>`;
    if (fresh && invented.length) $('#notes').innerHTML += `<div class="gaps"><p>Your AI used answers that are not on our list, so we kept them as your own words:</p><ul class="plain">${invented.map(m => `<li><b>${esc(m.question)}</b> ${esc(m.said)}</li>`).join('')}</ul><p>That is fine as it is. Press Change beside one if a listed answer fits; only listed answers are drawn and compared.</p></div>`;
    const where = l => (l.kind === 'rule' ? PLAIN[l.slot] : l.kind === 'role' ? 'People' : l.kind === 'event' ? 'When things go wrong' : l.kind === 'about' ? 'Description' : 'What it assumes'), key = l => l.kind + l.id, redraw = () => { keepDraft(); stage({ kind: 'build', item: item(draft), pins: pinsOf(draft) }); };
    const words = () => { const t = $('#q').value.trim().toLowerCase(); return t.includes(',') ? t.split(',').map(x => x.trim()).filter(Boolean) : t ? [t] : []; };
    const list = focus => {
      const w = words(), ls = M.lines(draft), hit = ls.filter(l => (only ? l.id === only : !w.length || M.hasWord(l, w))); $('#count').textContent = only ? '1 line shown' : w.length ? `${plural(hit.length, 'line')} of ${ls.length}` : plural(ls.length, 'line');
      const kin = w.length ? [...new Set(w.flatMap(x => M.kin(x, draft)))].filter(x => !w.some(y => x.startsWith(y) || y.startsWith(x))).slice(0, 7) : [];
      $('#kin').innerHTML = only ? '<button type="button" class="link" id="showall">Show all the lines</button>' : w.length ? `${kin.length ? `Also look for: ${kin.map(k => `<button type="button" class="link" data-kin="${esc(k)}">${esc(k)}</button>`).join(', ')}. ` : ''}This finds only these exact words; a line can say the same thing in others.` : '';
      const re = w.length ? new RegExp('\\b(' + w.map(x => esc(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi') : null, mark = t => (re ? esc(t).replace(re, '<mark>$&</mark>') : esc(t));
      let last = ''; $('#lines').innerHTML = hit.map(l => { const h = where(l) !== last ? `<h2>${esc((last = where(l)))}</h2>` : '', r = l.kind === 'role' && draft.roles.find(x => x.id === l.id);
        return `${h}<div class="line" data-key="${esc(key(l))}"><div><b>${mark(l.head)}</b>${r ? `<p>${mark(r.situation)}</p>${r.gains.length ? `<p><b>Good:</b> ${mark(r.gains.join('; '))}</p>` : ''}${r.costs.length ? `<p><b>Costs:</b> ${mark(r.costs.join('; '))}</p>` : ''}` : `<p>${mark(l.text)}</p>`}</div><p class="row"><button class="btn quiet" data-do="edit">Change<span class="vh">: ${esc(l.head)}</span></button><button class="btn quiet" data-do="drop">Remove<span class="vh">: ${esc(l.head)}</span></button></p></div>`; }).join('') || `<p>${w.length ? 'No line uses that word.' : 'There are no rules yet.'}</p>`;
      const xs = suspects(draft); $('#stale').innerHTML = xs.length ? `<details class="echo"${stale ? ' open' : ''}><summary>${plural(xs.length, 'line')} may still describe something you changed or removed</summary><p class="hint">${howFound(draft)}</p>${suspectHTML(xs)}</details>` : '';
      if (xs.length) { $('#stale details').ontoggle = e => (stale = e.target.open); wireFits($('#stale'), draft, () => { stale = true; list(); }); }
      const bin = memo('bin', draft).items || []; $('#bin').innerHTML = bin.length ? `<details class="fold"><summary><h2>Removed (${bin.length})</h2></summary><ul class="plain">${bin.map((x, i) => `<li><b>${esc(x.l.head)}</b> ${esc(x.l.text)} <button type="button" class="link" data-unbin="${i}">Put back<span class="vh">: ${esc(x.l.head)}</span></button></li>`).join('')}</ul></details>` : '';
      if (focus !== undefined) { const at = $$('.line'); (at.find(x => x.dataset.key === focus) || at[Math.min(typeof focus === 'number' ? focus : 0, at.length - 1)] || $('.find'))?.querySelector('[data-do=edit], input')?.focus(); }
    };
    // The lines a change touches, right under the rule that was changed.
    const under = question => { const xs = suspects(draft, question), row = $$('.line').find(r => r.dataset.key === open) || $$('.line').find(r => $('b', r).textContent === question); $('#under')?.remove(); if (!xs.length || !row) return; row.insertAdjacentHTML('afterend', `<details id="under" class="echo" open><summary>${plural(xs.length, 'other line')} may still describe the old answer</summary>${suspectHTML(xs)}</details>`); wireFits($('#under'), draft, () => { list(); under(question); }); };
    let stale = false; const kinds = () => ({ role: draft.roles, assumption: draft.constraints.assumptions, event: draft.constraints.stress_events });
    $('#bin').onclick = e => { const b = e.target.closest('[data-unbin]'); if (!b) return; const items = memo('bin', draft).items.slice(), [x] = items.splice(+b.dataset.unbin, 1); if (x.l.kind === 'rule') M.restore(draft, x.l.slot, x.item, x.at); else if (x.l.kind === 'about') draft.summary = x.item; else kinds()[x.l.kind].splice(x.at, 0, x.item); setMemo('bin', draft, { items }); keepDraft(); list(x.l.kind + x.l.id); say('Put back.'); };
    const edit = (row, l) => {
      if (l.kind === 'about') return void (location.hash = '#/build/name');
      const C = draft.constraints, arr = { role: draft.roles, assumption: C.assumptions, event: C.stress_events }[l.kind], x = arr ? arr.find(y => y.id === l.id) : draft.slots[l.slot].decisions.find(y => y.id === l.id), q = l.kind === 'rule' && M.shared.find(z => z.question === x.question), before = M.clone(draft); open = key(l);
      const f = { rule: [], assumption: [['statement', 'What must be true about people']], event: [['event', 'What goes wrong'], ['response', 'What happens then']], role: [['name', 'Who they are'], ['situation', 'How they live'], ['gains', 'What is good about it, one per line'], ['costs', 'What it costs them, one per line']] }[l.kind];
      row.innerHTML = `<form class="edit step">${q ? questionHTML(q) : l.kind === 'rule' ? ruleHTML(x, true) : f.map(([n, t]) => `<label for="e-${n}">${t}</label><textarea id="e-${n}" name="${n}" rows="${n === 'name' || n === 'event' ? 1 : 3}">${esc([].concat(x[n]).join('\n'))}</textarea>`).join('')}<p class="row"><button class="btn">Done</button><button type="button" class="btn quiet" data-no>Cancel</button> <button type="button" class="link" data-do="drop">Remove this ${l.kind === 'role' ? 'person' : 'line'}</button></p></form>`;
      const form = $('form', row); if (q) wireAsk($('.ask', row), redraw); else if (l.kind === 'rule') wireRule($('.rule', row), l.slot, redraw);
      else form.oninput = e => { const n = e.target.name; x[n] = n === 'gains' || n === 'costs' ? e.target.value.split('\n').filter(z => z.trim()) : e.target.value; if (l.kind !== 'role') x.source = { ref: 'me', where: 'Stated by the author' }; keepDraft(); };
      ($('.ask input[value=n]:checked', row) ? $('input[type=range]', row) : $('input:checked', row) || $('textarea, input, select', row)).focus({ preventScroll: true }); row.scrollIntoView({ block: 'start' }); $('[data-no]', row).onclick = () => { draft = before; keepDraft(); list(open); }; form.onsubmit = e => {
        e.preventDefault(); if (l.kind !== 'rule') { const n = M.lines(draft).find(y => key(y) === open); if (n && n.text !== l.text) setMemo('fits', draft, [...memo('fits', draft), n.kind + n.id + n.text]); }
        if (only) stale = true; only = null; list(open); say('Saved.'); if (l.kind === 'rule') under(q ? q.question : x.question);
      };
      // A rule or person taken from a book can go back to what the book says.
      const p = parent && M.lines(parent).find(y => (y.kind === l.kind && y.id === l.id) || (l.kind === 'rule' && y.kind === 'rule' && y.head === l.head));
      if (p && p.text !== l.text && l.kind !== 'about') {
        $('[data-no]', row).insertAdjacentHTML('afterend', ` <button type="button" class="btn quiet" data-orig>Put back what ${esc(nameOf(parent))} says</button>`);
        $('[data-orig]', row).onclick = () => { const src = l.kind === 'rule' ? parent.slots[l.slot].decisions : { role: parent.roles, assumption: parent.constraints.assumptions, event: parent.constraints.stress_events }[l.kind], it = M.clone(src.find(y => y.id === p.id)); if (l.kind === 'rule') { const at = draft.slots[l.slot].decisions.findIndex(y => y.id === l.id); M.removeDecision(draft, l.slot, l.id); M.restore(draft, l.slot, it, at); } else arr.splice(arr.findIndex(y => y.id === l.id), 1, it); only = null; keepDraft(); list(p.kind + p.id); say('Put back.'); };
      }
    };
    list(); redraw(); $('#q').oninput = () => { only = null; list(); };
    $('#kin').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'showall') only = null; else $('#q').value = [...words(), b.dataset.kin].join(', '); list(); $('#q').focus({ preventScroll: true }); };
    $('#lines').onclick = e => {
      const b = e.target.closest('[data-do]'); if (!b) return; const row = b.closest('.line'), l = M.lines(draft).find(x => key(x) === row.dataset.key); if (b.dataset.do === 'edit') return edit(row, l);
      const before = M.clone(draft), arr = l.kind === 'rule' ? draft.slots[l.slot].decisions : kinds()[l.kind], at = arr ? arr.findIndex(x => x.id === l.id) : 0, item = arr ? arr[at] : draft.summary, n = $$('.line').indexOf(row), items = memo('bin', draft).items || [];
      if (l.kind === 'rule') { M.removeDecision(draft, l.slot, l.id); remember(before); } else if (l.kind === 'about') draft.summary = ''; else arr.splice(at, 1); setMemo('bin', draft, { items: [...items, { l, item, at }] }); only = null; keepDraft(); list(n);
      const left = l.kind === 'rule' ? suspects(draft, l.head).length : 0; undo(left ? `Removed. ${plural(left, 'other line')} may still mention it: see the top of the list.` : 'Removed.', () => { draft = before; setMemo('bin', draft, { items }); keepDraft(); list(l.kind + l.id); });
    };
    if ($('#revert')) $('#revert').onclick = () => { const now = M.clone(draft); draft = M.clone(from); keepDraft(); allRules(''); undo('Put back as it was.', () => { draft = now; keepDraft(); allRules(''); }); };
    if (only) $('#lines [data-do=edit]')?.click();
  }

  // Optional extras: people, technology, assumptions, trouble.
  const LIVES = [['Who is someone ordinary there?', 'Picture an average life, not the best one. Visitors can be given this life.'], ['Who does well there?', 'Someone your utopia suits.'], ['Who has it hardest there?', 'Every society has someone. Who pays for what makes yours good?']];
  const READY = [[['Nurse', 'Works shifts in the hospital nearest home.'], ['Parent of small children', 'Has two children under five and a job.'], ['Builder', 'Puts up and mends houses.'], ['Farm worker', 'Grows the food others eat.']], [['Young person starting out', 'Eighteen, healthy, and free to choose.'], ['Retired teacher', 'Seventy, well known, and no longer working.'], ['Artist', 'Makes things nobody strictly needs.'], ['Organiser', 'Good at meetings and at getting people to agree.']], [['Someone too ill to work', 'Needs help every day and cannot give much back.'], ['Newcomer', 'Arrived last month and knows nobody.'], ['Someone who disagrees', 'Thinks the main rule here is wrong and says so.'], ['Someone with a dirty job', 'Does the work nobody else wants.']]];
  const newRole = () => { let n = 1; while (draft.roles.some(r => r.id === 'role-' + n)) n++; return { id: 'role-' + n, name: '', situation: '', gains: [], costs: [] }; };
  const myRules = () => M.shared.map(q => [q, M.answer(draft, q)]).filter(x => x[1]).map(([q, a]) => `${BRIEF[q.id]}: ${a.value !== undefined ? M.show(q, a.value).toLowerCase() : a.decision.answer.replace(/\.$/, '')}`);
  function people(k) {
    while (draft.roles.length < 3) draft.roles.push(newRole());
    const many = draft.roles.length > 3, rules = myRules();
    const one = (r, i) => `<fieldset class="person" data-i="${i}"><legend class="${i === k ? 'vh' : ''}">${esc(r.name || 'Another person')}</legend>
        <label for="n${i}">Who are they?</label><input id="n${i}" data-f="name" value="${esc(r.name)}">
        <label for="s${i}">How do they live?</label><textarea id="s${i}" data-f="situation" rows="2">${esc(r.situation)}</textarea>
        <div class="two"><div><label for="g${i}">What is good about it? One per line</label><textarea id="g${i}" data-f="gains" rows="3">${esc(r.gains.join('\n'))}</textarea></div>
        <div><label for="c${i}">What does it cost them? One per line</label><textarea id="c${i}" data-f="costs" rows="3">${esc(r.costs.join('\n'))}</textarea></div></div>
        ${rules.length && i === k ? `<details class="tap"${r.gains.length + r.costs.length ? '' : ' open'}><summary>Or tap which of your rules help or hurt them</summary><ul>${rules.map((t, j) => `<li><span>${esc(t)}</span><button type="button" class="btn quiet" data-put="gains" data-j="${j}">Helps<span class="vh">: ${esc(t)}</span></button><button type="button" class="btn quiet" data-put="costs" data-j="${j}">Hurts<span class="vh">: ${esc(t)}</span></button></li>`).join('')}</ul></details>` : ''}
        ${many ? `<button type="button" class="link" data-rm="${i}">Remove this person</button>` : ''}</fieldset>`;
    return `<h1>${draft.forked_from ? 'Who lives there?' : LIVES[k][0]}</h1><p>${draft.forked_from ? 'These people come from the utopia you began with. Change them to fit yours.' : LIVES[k][1]}</p>
      ${draft.roles[k].name ? '' : `<p class="chips"><span>Start with</span> ${READY[k].map((x, j) => `<button type="button" class="chip" data-ready="${j}">${esc(x[0])}</button>`).join('')}<span>or write your own.</span></p>`}
      ${draft.roles.map((r, i) => (i === k || (k === 2 && i > 2) ? one(r, i) : '')).join('')}${k === 2 ? '<button type="button" class="btn quiet" id="addp">Add another person</button>' : ''}`;
  }
  function wirePeople(redraw, step) {
    const k = +step[1], again = () => { keepDraft(); const y = scrollY; build(step); scrollTo(0, y); };
    $('#body').oninput = e => { const f = e.target.dataset.f; if (!f) return; const r = draft.roles[+e.target.closest('[data-i]').dataset.i]; r[f] = f === 'gains' || f === 'costs' ? e.target.value.split('\n') : e.target.value; redraw(); };
    $('#body').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ready) { const [name, situation] = READY[k][+b.dataset.ready]; Object.assign(draft.roles[k], { name, situation }); again(); }
      if (b.dataset.put) { const f = b.dataset.put, t = myRules()[+b.dataset.j], r = draft.roles[k]; if (!r[f].includes(t)) r[f] = [...r[f].filter(x => x.trim()), t]; $(f === 'gains' ? '#g' + k : '#c' + k).value = r[f].join('\n'); redraw(); say(f === 'gains' ? 'Added to what is good.' : 'Added to what it costs.'); }
      if (b.id === 'addp') { draft.roles.push(newRole()); again(); $('#n' + (draft.roles.length - 1)).focus(); }
      if (b.dataset.rm) { const old = M.clone(draft); draft.roles.splice(+b.dataset.rm, 1); again(); undo('Person removed.', () => { draft = old; again(); }); }
    };
  }
  const TECH = [['demonstrated', 'Only what exists today', String(new Date().getFullYear())], ['era', 'The technology of an earlier time', ''], ['unlimited', 'Anything we can imagine', 'anything']];
  const tech = () => { const c = draft.constraints.tech; return `<fieldset><legend><h1>What technology may it use?</h1></legend>${TECH.map(([m, t]) => `<label class="opt"><input type="radio" name="tech" value="${m}"${c.mode === m ? ' checked' : ''}><span><b>${t}</b></span></label>`).join('')}<div id="eraBox"${c.mode === 'era' ? '' : ' hidden'}><label for="era">Which year?</label><input id="era" value="${esc(c.mode === 'era' ? c.value : '')}" placeholder="Such as 1890"></div></fieldset>`; };
  const chips = (list, f) => `<p class="chips"><span>Tap one, or write your own:</span> ${list.map(t => `<button type="button" class="chip" data-fill="${f}">${esc(t)}</button>`).join('')}</p>`;
  const kept = (n, w) => (n > 1 ? `<p class="hint"><a href="#/build/all">${plural(n - 1, `more ${w}`)}</a> can be changed on the page with all the rules.</p>` : '');
  const assume = () => `<h1><label for="as">What are you counting on people to be like?</label></h1><p>If this turned out wrong, your utopia might not work.</p>${chips(['Most people are fair when they are treated fairly.', 'People work well without being paid more for it.', 'People need rules, and someone to enforce them.', 'People mostly want to be left alone.'], 'as')}<textarea id="as" rows="3">${esc(draft.constraints.assumptions[0]?.statement)}</textarea>${kept(draft.constraints.assumptions.length, 'assumption')}`;
  const trouble = () => `<h1>What could go wrong?</h1>${chips(['The harvest fails.', 'Someone refuses to do their share.', 'There is a flood or an earthquake.', 'Neighbours attack.'], 'ev')}<label for="ev">What goes wrong</label><input id="ev" value="${esc(draft.constraints.stress_events[0]?.event)}"><label for="re">What happens then?</label><textarea id="re" rows="3">${esc(draft.constraints.stress_events[0]?.response)}</textarea>${kept(draft.constraints.stress_events.length, 'event')}`;
  function wireExtra(redraw) {
    const c = draft.constraints, me = { ref: 'me', where: 'Stated by the author' };
    const read = () => {
      if ($('#form').tech) { const m = $('#form').tech.value; if (m) { $('#eraBox').hidden = m !== 'era'; c.tech = { mode: m, value: m === 'era' ? $('#era').value.trim() || 'an earlier time' : TECH.find(t => t[0] === m)[2] }; } }
      if ($('#as')) { const v = { statement: $('#as').value, source: me }; if (c.assumptions[0]) Object.assign(c.assumptions[0], v); else c.assumptions.push({ id: 'my-a1', ...v }); }
      if ($('#ev')) { const v = { event: $('#ev').value, response: $('#re').value, source: me }; if (c.stress_events[0]) Object.assign(c.stress_events[0], v); else c.stress_events.push({ id: 'my-s1', ...v }); }
      redraw();
    };
    $('#body').oninput = read; $('#body').onclick = e => { const f = e.target.dataset.fill; if (f) { $('#' + f).value = e.target.textContent; read(); (f === 'ev' ? $('#re') : $('#as')).focus(); } };
  }
  function naming() {
    return `<h1>Name it</h1><label for="nm">What is it called?</label><input id="nm" maxlength="80" value="${esc(draft.name)}">
      <label for="su">What makes it different? One or two sentences</label><textarea id="su" rows="3" maxlength="400" placeholder="Such as: A town where nobody works more than five hours and homes are free.">${esc(draft.summary)}</textarea>
      <label for="au">Who made it? A nickname is fine</label><input id="au" maxlength="60" value="${esc(draft.authors.join(', '))}">`;
  }
  function wireName(redraw) { $('#nm').oninput = e => { draft.name = e.target.value; redraw(); }; $('#su').oninput = e => { draft.summary = e.target.value; redraw(); setMemo('about', draft, mark(draft)); }; $('#au').oninput = e => { draft.authors = [e.target.value]; redraw(); }; }

  // Who gives the same answer, question by question. There is no overall match, because most rules cannot be matched and one score would hide that.
  function agreeHTML(doc) {
    const rows = M.shared.map(q => [q, M.answer(doc, q)]).filter(x => x[1]), ex = M.extras(doc), parent = parentOf(doc), ownRules = parent ? ex.filter(x => x.d.source?.ref === 'me') : ex, start = M.startWith(doc, D.utopias), link = u => `<a href="#/compare/${encodeURIComponent(doc.id)}/${encodeURIComponent(u.id)}">${esc(nameOf(u))}</a>`;
    if (!rows.length) return '<p>Answer a question or two, and this shows which books agree with you.</p>';
    const who = (q, a) => { if (a.value === undefined) return 'You used your own words, so nothing is matched.'; const us = M.agree(q, a.value); if (!q.options) return us.length ? us.map(u => { const n = M.answer(u, q).value, gap = Math.abs(n - a.value); return `${link(u)}: ${n} (${!gap ? 'same' : gap <= 1 ? 'close' : n > a.value ? 'more' : 'less'})`; }).join(', ') : 'No book here gives a number.'; return us.length ? us.map(u => link(u) + (M.answer(u, q).soft ? ' (our reading)' : '')).join(', ') : 'No book here is marked with this answer.'; };
    // The books' own answers, so a match can be checked, and a missing one looked for.
    const said = (q, a) => { const us = a.value === undefined || !q.options || !M.agree(q, a.value).length ? D.utopias.filter(u => M.answer(u, q)) : M.agree(q, a.value); return `<details><summary>${a.value !== undefined && q.options && M.agree(q, a.value).length ? 'Check what they say' : 'See what each book says'}<span class="vh"> on: ${esc(q.question)}</span></summary>${us.map(u => `<p><b>${esc(nameOf(u))}:</b> ${wordsHTML(M.answer(u, q).decision)}</p>`).join('')}</details>`; };
    return `<p class="hint">A match means the same listed answer, not the same details. Open a row to check.</p><dl class="agree">${rows.map(([q, a]) => `<div><dt>${esc(BRIEF[q.id])}<span>${esc(a.value !== undefined ? M.show(q, a.value) : brief(a.decision.answer))}</span></dt><dd>${who(q, a)}${said(q, a)}</dd></div>`).join('')}</dl>
      ${ownRules.length ? `<p class="hint">Not compared here, because the fifteen questions do not cover ${ownRules.length === 1 ? 'it' : 'them'}: ${ownRules.map(x => esc(x.d.question)).join(' ')}</p>` : ''}
      <p class="row"><a class="btn quiet" href="#/compare/${encodeURIComponent(doc.id)}/${encodeURIComponent((parent || start).id)}">Compare with ${esc(nameOf(parent || start))}</a></p>`;
  }
  const done = () => { const { doc, gaps } = M.finish(draft); store(doc); island(doc, gaps); };
  function yours(id) { shared = null; const u = mineBy(id); if (!u) return lost(); island(u, M.finish(u).gaps); }
  // The page for an island of your own: share it first, then see what it is close to, then add to it.
  function island(doc, gaps) {
    const e = encodeURIComponent(doc.id), errs = gaps.length ? [] : check(doc), at = step => `#/edit/${e}/${step}`, named = !gaps.some(g => g.step === 'name'), missing = QS.filter(x => !M.answer(doc, x.q)), stale = suspects(doc), sentOld = !!memo('sent', doc).was && memo('sent', doc).was !== JSON.stringify(doc); set('before', M.clone(doc));
    const about = oldAbout(doc);
    page(nameOf(doc), `<div class="visit"><div class="map-side"><div class="map">${draw(doc, 'Your island')}</div></div><div class="text-side"><h1>${esc(doc.name || 'Your island')}</h1><p class="summary">${esc(doc.summary || tag(doc))}</p>
      ${about ? `<p class="gaps"><b>You changed a rule since writing this description. Is it still right?</b> <button class="link" id="right">Yes</button> <a href="${at('name')}">No, change it</a></p>` : ''}
      ${stale.length ? `<div id="stale"><details class="echo"${island.open === doc.id ? ' open' : ''}><summary>Before you share: ${plural(stale.length, 'line')} may still describe something you changed or removed</summary><p class="hint">${howFound(doc)}</p>${suspectHTML(stale.slice(0, 5))}${stale.length > 5 ? `<p><a href="${at('all')}">See all ${stale.length}</a></p>` : ''}</details></div>` : ''}
      <p class="row"><button class="btn" data-share="link">${navigator.share ? 'Share it' : 'Copy a link to share'}</button> <a class="btn quiet" href="${url(doc)}">See its full page</a> <a class="btn quiet" href="${at('all')}">Check or change it</a> <button class="btn quiet" data-share="file">Send as a file</button></p><div id="manual"></div>${TEXT_ROW}
      <p class="hint">Saved in this browser. The link holds the whole utopia, so anyone who has it can open it. Nothing is uploaded.${PREVIEW ? ' Links start working once the site is public.' : ' A link never changes, so if you edit this later, send a new one.'}${named ? '' : ` It has no ${doc.name ? 'description or author' : 'name'} yet. <a href="${at('name')}">Add it</a>.`}</p>
      ${sentOld ? '<p class="gaps">You changed this after sharing it. The link you sent still shows the old version. <button class="link" id="resend">Share the new link</button></p>' : ''}
      ${missing.length ? `<p class="hint">${doc.forked_from ? 'Not clearly answered here' : 'You gave no view on'}: ${missing.map(x => `<a href="${at(x.id)}">${esc(x.name.toLowerCase())}</a>`).join(', ')}.</p>` : ''}
      ${doc.forked_from ? `<div class="gaps"><p><b>Does it still hold together?</b> The site can miss lines that contradict what you changed. Your AI can read all of it for you.</p><p class="row"><button class="btn quiet" id="holds">Copy a message for my AI</button></p></div>` : ''}
      <h2>Who agrees with you</h2>${agreeHTML(doc)}
      <h2>Add more, if you like</h2><ul class="plain"><li><a href="${at('p0')}">Say who lives there</a>, so visitors can be given a random life in it${doc.roles.length ? ` (${doc.roles.length} so far)` : ''}</li><li><a href="${at('tech')}">Say what it needs to work</a>, and what happens when things go wrong</li></ul>
      ${COLLECTION_OPEN ? `<details class="fold"><summary><h2>Put it in the public collection</h2></summary><p>The collection is the set of islands on the front page. Adding yours means sending it to GitHub, a site where the collection is kept. You need a free account there, and what you send is public at once. Someone then reviews it before it appears here. The terms for others reusing it have not been decided yet.</p>
        ${gaps.length ? `<p>It needs a little more first:</p><ul class="plain">${gaps.map(g => `<li><a href="${at(g.step)}">${esc(g.text)}</a></li>`).join('')}</ul>` : errs.length ? problems(errs) : '<p class="row"><button class="btn quiet" data-share="public">Send it to GitHub</button></p>'}</details>` : '<h2>The public collection</h2><p>The islands on the front page are a fixed set for now. Yours is saved here, and you can share it with a link.</p>'}</div></div>`);
    wireShare(doc); wireText(() => doc, true); stage({ kind: 'build', item: item(doc), pins: pinsOf(doc), recentre: true });
    if (stale.length) wireFits($('#stale'), doc, () => { island.open = doc.id; island(doc, gaps); island.open = null; $('#stale summary')?.focus(); });
    if (about) $('#right').onclick = () => { setMemo('about', doc, mark(doc)); island(doc, gaps); say('Good.'); };
    if (sentOld) $('#resend').onclick = () => shareLink(doc, $('#manual'));
    if ($('#holds')) $('#holds').onclick = () => { const p = parentOf(doc), x = p && M.diff(doc, p), l = y => `- ${y.head} ${y.text}`; copy(`I changed a description of an imagined society. Read the whole list of rules below and tell me which ones contradict each other, or still describe something I removed or changed. Quote each one and say why. Do not rewrite it.\n\n${x ? `WHAT I REMOVED\n${x.removed.map(y => l(y.was)).join('\n') || 'nothing'}\n\nWHAT I CHANGED\n${x.changed.map(y => l(y.now)).join('\n') || 'nothing'}\n\nWHAT I ADDED\n${x.added.map(y => l(y.now)).join('\n') || 'nothing'}\n\n` : ''}ALL THE RULES NOW\n${M.lines(doc).map(l).join('\n')}`, 'Copied. Paste it into a chat with your AI.', $('#manual')); };
  }
  const problems = errs => `<ul>${errs.slice(0, 20).map(e => `<li>${e.path.length ? `<b>${esc(e.path.join(' / '))}</b> ` : ''}${esc(e.message)}</li>`).join('')}</ul>${errs.length > 20 ? `<p>And ${errs.length - 20} more.</p>` : ''}`;
  async function copy(text, okMsg, box) {
    try { await navigator.clipboard.writeText(text); say(okMsg); return true; } catch { box.innerHTML = '<label for="mc">Your browser blocked copying. Select all of this and copy it:</label><textarea id="mc" rows="4" readonly></textarea>'; $('#mc').value = text; $('#mc').focus(); $('#mc').select(); return false; }
  }
  // The whole utopia as words a person can read, for notes or to talk over with an AI. The headings also work as Markdown.
  function asText(u) {
    const out = [`# ${nameOf(u)}`], add = (h, rows) => rows.length && out.push(`## ${h}`, ...rows), parent = parentOf(u), by = u.authors.filter(Boolean).join(', '), stated = s => u.slots[s.id]?.status === 'stated';
    const unread = 'An AI wrote them from the source, and no scholar has checked them.', from = u.kind === 'seed' ? `From ${source(u)}. The rules below are not the book's own words. ${unread}` : [by && `By ${by}.`, parent && `Changed from ${nameOf(parent)}.`, parent?.kind === 'seed' && `Rules marked with a place in the book are unchanged from it. ${unread}`].filter(Boolean).join(' ');
    if (from) out.push(from); if (u.summary) out.push(u.summary);
    const rule = d => { const t = M.says(d), s = d.source && u.sources.find(x => x.id === d.source.ref), place = s && s.access !== 'own_words' ? ` (${d.source.where}${d.confidence === 'high' ? '' : '. ' + conf(d, s)})` : ''; return `- **${d.question}** ${t !== d.answer ? `${M.picked(d)}. ${d.answer}` : t}${place}`; };
    for (const s of D.slots) if (stated(s)) add(PLAIN[s.id], (u.slots[s.id].decisions || []).map(rule));
    add('Who lives there', u.roles.map(r => [`- **${r.name}.** ${r.situation || ''}`.trim(), r.gains?.length && `  - Good: ${r.gains.join('; ')}`, r.costs?.length && `  - Hard: ${r.costs.join('; ')}`].filter(Boolean).join('\n')));
    const c = u.constraints; add('Technology', [techOf(u), c.tech.note].filter(Boolean).map(x => `- ${x}`)); add('What must be true about people', c.assumptions.map(a => `- ${a.statement}`)); add('When things go wrong', c.stress_events.map(a => `- **${a.event.replace(/[.\s]*$/, '')}.** ${a.response}`));
    const blank = D.slots.filter(s => !stated(s)).map(s => PLAIN[s.id].toLowerCase()); add(u.kind === 'seed' ? 'What the source does not say' : 'No view yet', blank.length ? [M.cap(blank.join(', ')) + '.'] : []);
    if (u.kind === 'seed') add('Doubts and gaps', u.open_questions.map(x => `- ${x}`)); // a changed version carries the doubts about the original, which are not its author's
    return out.map((x, i) => (i && (x.startsWith('## ') || !/^\s*-/.test(out[i - 1])) ? '\n' : '') + x).join('\n') + '\n';
  }
  const toDiscuss = (u, own) => `Below is ${own ? 'my idea of a very good society' : 'a description of an imagined society'}. I want to talk it through with you.

First, say in two or three sentences what you think its main idea is, so I can correct you. Then raise one point at a time and wait for my answer. Useful points: rules that pull against each other, who has it worst, what would probably go wrong first, and what is left undecided. Quote the rule you mean. Be straight with me and skip the compliments. Do not rewrite it unless I ask, and do not fill in answers for me.
${own ? '\nIf I change my mind on something, keep a short list of what I decided. When I want to put the changes back on the site, I will paste its instructions into this chat.\n' : ''}
${asText(u)}`;
  const TEXT_ROW = '<p class="row"><button class="btn quiet" data-text="notes">Copy for my notes</button> <button class="btn quiet" data-text="ai">Copy to discuss with my AI</button></p><div></div>';
  function wireText(which, own) { $$('[data-text]').forEach(b => (b.onclick = () => { const ai = b.dataset.text === 'ai'; copy(ai ? toDiscuss(which(), own) : asText(which()), ai ? 'Copied. Paste it into a chat with your AI.' : 'Copied as text. Paste it into your notes.', b.parentElement.nextElementSibling); })); }
  const linkTo = async doc => location.href.split('#')[0] + '#/s/' + (await M.pack(doc));
  async function shareLink(doc, box) {
    const link = await linkTo(doc); setMemo('sent', doc, { was: JSON.stringify(doc) });
    if (navigator.share) try { return await navigator.share({ title: nameOf(doc), text: `${nameOf(doc)}: my idea of a perfect society`, url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    if (await copy(link, 'Link copied. Paste it into a message.', box) && link.length > 1500) box.innerHTML = `<p class="gaps">Link copied. It is ${link.length.toLocaleString('en')} characters long, because the whole utopia is inside it, and a few apps cut long links. If your friend sees \u201cThis link is damaged\u201d, <button class="link" data-share="file">download the file</button> and send that. They open it on the Saved page.</p>`; const f = $('[data-share=file]', box); if (f) f.onclick = () => saveFile(doc);
  }
  function saveFile(doc) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2) + '\n'], { type: 'application/json' })); a.download = doc.id + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); say('Download started.'); }
  function wireShare(doc) {
    if (PREVIEW) $$('[data-share=file], [data-share=public]').forEach(b => b.replaceWith('')); // a preview page may not download files or open windows
    $$('[data-share]').forEach(b => (b.onclick = async () => {
      const text = JSON.stringify(doc, null, 2) + '\n', k = b.dataset.share;
      if (k === 'link') shareLink(doc, $('#manual'));
      if (k === 'file') saveFile(doc);
      if (k === 'public') {
        const at = `${REPO}/new/main?filename=${encodeURIComponent(`utopias/${doc.id}/utopia.json`)}`, full = at + '&value=' + encodeURIComponent(JSON.stringify(doc));
        if (full.length < 7500) window.open(full, '_blank', 'noopener');
        else if (await copy(text, 'Copied. Paste it into the big box on the GitHub page.', $('#manual'))) window.open(at, '_blank', 'noopener');
      }
    }));
  }
  function edit(id, step) { shared = null; const u = mineBy(id); if (!u) return lost(); const d = get('draft', null), b = get('before', null); if (!b || !same(b, u) || !d || !same(d, u)) set('before', M.clone(u)); oldAbout(u); begin(d && same(d, u) ? d : M.clone(u), step || 'all'); }

  // ---------------------------------------------------------------- with an AI
  function ai(id) {
    const d = get('draft', null), base = id && find(id);
    page('Use your AI', `<h1>Build it with your AI</h1><p class="lede">Works with ChatGPT, Claude, Gemini or any other chat assistant. You need no account here.</p>
      <div class="how"><div><h2>1. Copy the instructions</h2><fieldset id="how"><legend class="vh">Where are you starting?</legend>${[['', 'Interview me from the start'], ['*talked', 'We have already talked it over in a chat'], ['base', 'Change a utopia that exists']].map(([v, t]) => `<label class="opt"><input type="radio" name="how" value="${v}"${(base ? 'base' : '') === v ? ' checked' : ''}><span><b>${t}</b></span></label>`).join('')}</fieldset><p id="which-base"${base ? '' : ' hidden'}><label for="from">Which one?</label> <select id="from">${started(d) ? '<option value="*draft">the one I am working on</option>' : ''}${all().map(u => `<option value="${esc(u.id)}"${u === base ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select></p>
        <p class="row"><button class="btn" id="cp">Copy instructions</button></p><div id="manual"></div><details><summary>Read them first</summary><pre id="pv" tabindex="0"></pre></details>
      <h2>2. Paste them into <span id="which">a new chat</span></h2><p><span id="asks">Your AI asks about twenty questions, one at a time.</span> Then it writes a long block that looks like computer code. That is right. Use the copy button on that block.</p></div>
      <div><h2>3. Paste what it wrote here</h2><div id="res" tabindex="-1"></div><label for="back">You can paste the whole reply</label><textarea id="back" rows="4" spellcheck="false">${esc(get('pasted', ''))}</textarea><p class="row"><button class="btn" id="open">Open my utopia</button></p></div></div>`);
    const how = () => $('#how input:checked').value, text = () => { const v = how() === 'base' ? $('#from').value : how(); return v === '*talked' ? M.prompt(null, 'talked') : v ? M.prompt(v === '*draft' ? M.finish(d).doc : M.finish(M.fork(find(v))).doc, 'change') : M.prompt(); };
    const upd = () => { const t = how() === '*talked'; $('#which-base').hidden = how() !== 'base'; $('#pv').textContent = text(); $('#which').textContent = t ? 'that same chat' : 'a new chat'; $('#asks').textContent = t ? 'Your AI says what it understood, then asks only about what is missing.' : 'Your AI asks about twenty questions, one at a time.'; }; upd(); $('#from').onchange = upd; $('#how').onchange = upd; $('#back').oninput = e => set('pasted', e.target.value.slice(0, 2e5));
    $('#back').onfocus = () => { if ($('#res').textContent) $('#back').select(); }; // after a mistake, the next paste replaces the last one
    $('#cp').onclick = () => copy(text(), 'Instructions copied. Now paste them into a chat.', $('#manual'));
    const tell = (html, fixes) => {
      const box = $('#res'); box.innerHTML = `<div class="gaps">${html}${fixes ? '<p class="row"><button class="btn" id="fix">Copy a message for my AI</button></p><div id="manual2"></div>' : ''}</div>`;
      if (fixes) $('#fix').onclick = () => copy(fixes, 'Copied. Paste it into the same chat.', $('#manual2')); box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' });
    };
    $('#open').onclick = () => {
      const v = $('#back').value.trim(); if (!v) return tell('<p>The box below is empty. Paste your AI\u2019s reply into it first.</p>');
      let doc; try { doc = M.readJSON(v); } catch (e) {
        // the second half of a reply that was cut off: join it to the first
        const half = get('half', ''); if (half && half !== v) try { doc = M.readJSON('```json\n' + half.replace(/^[^{]*/, '').replace(/\s*```\s*$/, '') + '\n```\n```json\n' + v.replace(/^[^`]*```(?:json)?[^\S\n]*\n?/, '').replace(/\s*```[^`]*$/, '') + '\n```'); } catch { /* still not whole */ }
        if (!doc && e.code === 'cut') set('half', v); if (!doc) return tell(`<p>${esc(e.message)}</p>`, { cut: 'Your last message was cut off before the end of the JSON block. Send the whole block again from the start, with nothing after it.', broken: 'The JSON block you sent is not valid JSON. Check it and send the whole block again, with nothing after it.', none: 'Now write everything we decided as one JSON code block in the format from my first message, with nothing after it.' }[e.code]); }
      set('half', ''); const notes = M.mend(doc), errs = check(doc).filter(e => !M.canWait(e)); if (doc.kind === 'seed') errs.push({ path: ['kind'], message: 'should be "personal"' });
      if (D.utopias.some(u => u.id === doc.id)) errs.push({ path: ['id'], message: 'is already used by a utopia in the collection' });
      if (errs.length) return tell(`<p><b>Almost there.</b> Your AI made ${plural(errs.length, 'mistake')} in how it wrote this down. Your ideas are fine, and you do not need to fix anything yourself. Send your AI the message below, then paste its new reply here.</p><details><summary>See the ${errs.length === 1 ? 'mistake' : 'mistakes'}</summary>${problems(errs)}</details>`, 'The website found these problems in the JSON. Fix them without changing what I decided, and send the whole JSON block again:\n' + errs.map(e => `- ${e.path.join('/') || 'the whole block'}: ${e.message}`).join('\n'));
      const old = get('mine', []), was = old.find(u => same(u, doc)), dr = get('draft', null); set('pasted', ''); set('mended', notes.map(n => (n.missing ? { missing: n.missing } : { question: n.q.question, said: n.said }))); set('draft', null); draft = null; if (started(dr) && !same(dr, doc) && !old.some(u => same(u, dr))) store(M.finish(dr).doc);
      const twin = was && JSON.stringify(was) !== JSON.stringify(doc); if (twin) doc = asCopy(doc); else if (was) doc = was;
      store(doc); oldAbout(doc); set('before', M.clone(doc)); begin(M.clone(doc), 'all/!ai'); if (twin) setTimeout(() => say(`You already had ${nameOf(was)}, so this one is saved beside it as ${nameOf(doc)}.`), 80);
    };
  }

  // ---------------------------------------------------------------- saved
  function saved() {
    shared = null;
    const mine = get('mine', []), stamp = u => { const w = memo('when', u), s = memo('sent', u).was, by = u.authors.length ? `By ${u.authors.join(', ')}. ` : ''; return by + (typeof w === 'number' ? `Saved ${new Date(w).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. ` : '') + (s && s !== JSON.stringify(u) ? 'Changed since you shared it: the old link still shows the old version.' : ''); };
    page('Saved', `<h1>Saved in this browser</h1>${canStore ? '' : '<p class="bad">This browser blocks saving, so these disappear when you close the page. Download anything you want to keep.</p>'}
      ${mine.length ? `<ul class="sea">${mine.map(u => `<li><a class="isle" href="#/yours/${encodeURIComponent(u.id)}">${draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(tag(u))}</span><small>${esc(stamp(u))}</small></a><p><button class="link" data-send="${esc(u.id)}">Share<span class="vh"> ${esc(nameOf(u))}</span></button> <button class="link" data-words="${esc(u.id)}">Copy as text<span class="vh">: ${esc(nameOf(u))}</span></button> <a href="#/edit/${encodeURIComponent(u.id)}">Change<span class="vh"> ${esc(nameOf(u))}</span></a> <button class="link" data-del="${esc(u.id)}">Delete<span class="vh"> ${esc(nameOf(u))}</span></button></p></li>`).join('')}</ul>` : '<p>Nothing yet. <a href="#/build">Build a utopia</a>, or open one someone sent you and save a copy.</p>'}
      <div id="manual"></div><h2>Open a file</h2><label for="file">A utopia file you downloaded or were sent</label><input type="file" id="file" accept=".json,application/json"><div id="res"></div>
      <p class="hint">These are kept only on this device. Clearing your browser data removes them.</p>`);
    $$('[data-send]').forEach(b => (b.onclick = () => { const u = mineBy(b.dataset.send); if (oldAbout(u) || suspects(u).length) { location.hash = '#/yours/' + encodeURIComponent(u.id); return setTimeout(() => say('Something here may be out of date. Have a look before you share it.'), 80); } shareLink(u, $('#manual')); }));
    $$('[data-words]').forEach(b => (b.onclick = () => copy(asText(mineBy(b.dataset.words)), 'Copied as text. Paste it into your notes, or a chat with your AI.', $('#manual'))));
    $$('[data-del]').forEach(b => (b.onclick = () => { const old = get('mine', []), dr = get('draft', null); set('mine', old.filter(u => u.id !== b.dataset.del)); if (dr && M.tailOf(dr) === b.dataset.del.slice(-4)) { set('draft', null); draft = null; } saved(); undo('Deleted.', () => { set('mine', old); set('draft', dr); draft = dr; saved(); }); }));
    $('#file').onchange = async e => { try { opened(M.readJSON(await e.target.files[0].text())); location.hash = '#/u/' + encodeURIComponent(shared.id); } catch (x) { $('#res').innerHTML = '<p class="bad">That file is not a utopia, or part of it is missing. Ask for it to be sent again.</p>'; } };
  }
  // Something from a link or a file. It is remembered in this browser, so a refresh or a second page still finds it.
  function opened(doc) {
    if (!doc || typeof doc !== 'object' || !doc.slots || !doc.constraints?.tech || !Array.isArray(doc.roles) || typeof doc.id !== 'string') throw new Error('not a utopia');
    doc.kind = 'personal'; if (D.utopias.some(u => u.id === doc.id)) doc.id = 'copy-of-' + doc.id;
    Island.draw(doc); // throws now, with a clear message, if the shape is wrong
    shared = doc; set('visited', [doc, ...get('visited', []).filter(u => u.id !== doc.id)].slice(0, 12));
  }

  // ---------------------------------------------------------------- pages
  let first = true;
  function page(title, html) {
    main.classList.remove('touring');
    main.innerHTML = html; root.classList.remove('folded'); const n = stagings; queueMicrotask(() => { if (n === stagings) stage({ kind: 'idle' }); }); // a page that sets no scene of its own gets a solid panel and a sea without labels
    if (Date.now() - (say.at || 0) > 150) $('#say').classList.remove('on'); document.title = title === 'Explore' ? 'You-topia' : title + ' | You-topia';
    if (!first) { window.scrollTo(0, 0); main.scrollTop = 0; const h = $('h1', main); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } first = false;
  }
  function route() {
    const [, name = '', a, b] = location.hash.split('/'), d = x => { try { return x && decodeURIComponent(x); } catch { return x; } };
    const nav = { '': 'home', u: 'home', s: 'home', role: 'home', lives: 'home', compare: 'compare', build: 'build', fork: 'build', edit: 'build', ai: 'ai', mine: 'mine', yours: 'mine' }[name];
    $$('[data-nav]').forEach(x => (x.dataset.nav === nav ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
    try {
      if (name === '') home(); else if (name === 'u') utopia(d(a)); else if (name === 'role') role(d(a)); else if (name === 'lives') tally(d(a));
      else if (name === 'compare') compare(d(a), d(b)); else if (name === 'build') a ? build(a, d(b)) : start(); else if (name === 'fork') { const u = find(d(a)); u ? begin(M.fork(u), 'all') : lost(); }
      else if (name === 'edit') edit(d(a), b); else if (name === 'ai') ai(d(a)); else if (name === 'mine') saved(); else if (name === 'yours') yours(d(a));
      else if (name === 's') M.unpack(a).then(doc => { if (location.hash.slice(4) !== a) return; opened(doc); const had = get('mine', []).find(u => same(u, shared)); utopia(null, { doc: shared, had: had && JSON.stringify(had) !== JSON.stringify(shared) ? had : null, saved: !had ? '' : JSON.stringify(had) === JSON.stringify(shared) ? 'same' : 'old' }); }).catch(() => page('Broken link', '<h1>This link is damaged</h1><p>Part of it is missing. Ask for it to be sent again in full, or as a file. <a href="#/">See the other islands</a>.</p>'));
      else lost();
    } catch (e) { console.error(e); page('Problem', '<h1>This utopia could not be shown</h1><p>Its file is damaged or incomplete. <a href="#/">Go back to the islands</a>.</p>'); }
  }
  $('.skip').onclick = e => { e.preventDefault(); main.focus(); main.scrollIntoView(); };
  const th = $('#theme'); th.value = get('theme', 'chart'); const paint = () => (document.documentElement.dataset.theme = th.value); paint(); th.onchange = () => { set('theme', th.value); paint(); };
  addEventListener('hashchange', route); wake(); route();
})();
