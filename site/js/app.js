(function () {
  const D = window.YT_DATA; D.utopias.sort((a, b) => a.sources[0].year - b.sources[0].year); const M = window.Model, PREVIEW = !!window.YT_PREVIEW, REPO = 'https://github.com/uncomposed/you-topia';
  M.init(D); Island.setQuestions(D.shared.questions);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), SLOT = Object.fromEntries(D.slots.map(s => [s.id, s]));
  const PLAIN = { membership_scale: 'Size and joining', settlement: 'Where people live', property: 'Land and homes', allocation: 'Getting what you need', public_finance: 'Paying for shared things', work: 'Work', governance: 'Making the rules', kinship_care: 'Family and care', education_knowledge: 'Learning and speech', nature: 'Nature', mobility_outside: 'Travel and outsiders', meaning_culture: 'Belief and meaning' };
  const check = doc => validateUtopia(doc, D.schema, D.slots.map(s => s.id), M.shared);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
  const say = t => { const e = $('#say'); e.textContent = t; e.classList.add('on'); say.at = Date.now(); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 5000); };

  // Saved things stay in this browser. If storage is blocked, they last until the page closes.
  const mem = {}; let canStore = true;
  try { localStorage.setItem('yt-test', '1'); localStorage.removeItem('yt-test'); } catch { canStore = false; }
  const get = (k, d) => { if (k in mem) return mem[k]; if (canStore) try { const v = localStorage.getItem('yt-' + k); if (v != null) return (mem[k] = JSON.parse(v)); } catch { /* unreadable: use the default */ } return (mem[k] = d); };
  const set = (k, v) => { mem[k] = v; if (canStore) try { localStorage.setItem('yt-' + k, JSON.stringify(v)); } catch { say('This browser is out of space, so this will be lost when you close the page.'); } };

  let shared = null; // a utopia opened from a link
  const same = (a, b) => M.tailOf(a) === M.tailOf(b); // the last four characters of an id stay when its name changes
  const store = doc => { const m = get('mine', []), i = m.findIndex(x => same(x, doc)); set('mine', i < 0 ? [...m, doc] : m.map((x, j) => (j === i ? doc : x))); };
  const all = () => [...D.utopias, ...get('mine', [])];
  const mineBy = id => get('mine', []).find(u => u.id === id) || get('mine', []).find(u => id && M.tailOf(u) === id.slice(-4)) || null;
  const find = id => all().find(u => u.id === id) || get('visited', []).find(u => u.id === id) || mineBy(id);
  const nameOf = u => u.name || 'Unnamed utopia';
  const draw = (u, label) => Island.draw(u, { seed: M.seedOf(u), label });
  const source = u => { if (u.kind !== 'seed') return `by ${u.authors.join(', ') || 'someone who gave no name'}`; const s = u.sources[0]; return `${s.author}, ${s.title.replace(/ \(.*/, '')}, ${s.year < 0 ? `about ${-s.year} BC` : s.year}`; };
  // One plain line about a society. Collected ones have a written line (site/captions.json); the rest are built from their own answers, never from a guess.
  const TAG = { property: ['private land', 'state-owned land', 'shared land', 'land held in trust', 'land no one owns'], allocation: ['markets', 'equal shares', 'goods for the taking', 'goods given out by officials'], governance: ['everyone votes on laws', 'elected rulers', 'rule by experts', 'one ruler', 'no rulers', 'rulers picked by lottery'] };
  const tag = u => { if (u.kind === 'seed' && D.captions[u.id]) return D.captions[u.id]; const v = ['property', 'allocation', 'governance'].map(k => { const q = M.question(k), a = M.answer(u, q); return a?.value === undefined || a.guess ? null : TAG[k][q.options.indexOf(a.value)]; }), h = M.answer(u, D.shared.numbers[0])?.value; const t = [...v, h !== undefined ? `a ${h}-hour day` : null].filter(Boolean).join(', '); return t ? M.cap(t) : ''; };
  const url = u => '#/u/' + encodeURIComponent(u.id);

  const BRIEF = { 'shared-membership-scale': 'Community size', 'shared-settlement': 'Where people live', 'shared-property': 'Who owns the land', 'shared-homes': 'Getting a home', 'shared-allocation': 'Goods', 'shared-public-finance': 'Shared things are paid for by', 'shared-work': 'Having to work', 'shared-hours': 'Working day', 'shared-governance': 'Who makes the rules', 'shared-kinship-care': 'Who raises children', 'shared-care': 'Care when sick or old', 'shared-education-knowledge': 'What may be taught or said', 'shared-nature': 'Wild land', 'shared-mobility-outside': 'Travelling or leaving', 'shared-meaning-culture': 'What people may believe' };

  // ---------------------------------------------------------------- explore
  function home() {
    const mine = get('mine', []), by = get('group', '');
    const card = u => `<li><a class="isle" href="${url(u)}">${draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(tag(u) || 'Open it to see how it works')}</span><small>${esc(source(u))}</small></a></li>`;
    const groups = () => {
      const s = $('#group') ? $('#group').value : by, q = M.shared.find(x => x.id === s); if (!q) return `<ul class="sea">${all().map(card).join('')}</ul>`;
      const val = u => { const a = M.answer(u, q); return a && !a.guess ? a.value : undefined; }, opts = q.options || [...new Set(all().map(val).filter(v => v !== undefined))].sort((x, y) => x - y);
      const sets = [...opts.map(o => [M.show(q, o), all().filter(u => val(u) === o)]), ['No clear answer', all().filter(u => val(u) === undefined)]];
      return sets.filter(x => x[1].length).map(([o, us]) => `<section class="group"><h2>${esc(o)}</h2><ul class="sea">${us.map(card).join('')}</ul></section>`).join('');
    };
    page('Explore', `
      <div class="shore"><div class="lead"><h1>What would your perfect society look like?</h1>
        <p>Each island is one answer, drawn from a book or by a visitor. Open one to see how it works, be given a random life there, and decide if you would stay.</p>
        <p class="row"><a class="btn" href="#/build">Build your own</a> <a class="btn quiet" href="#/role">Give me a random life</a></p>
      <div class="sorter"><label for="group">Group the islands by</label>
        <select id="group"><option value="">nothing</option>${M.shared.map(q => `<option value="${q.id}"${q.id === by ? ' selected' : ''}>${esc(q.question)}</option>`).join('')}</select></div></div>
      <div id="sea">${groups()}</div></div>${mine.length ? '' : '<p class="note">Utopias you build show up here too.</p>'}`);
    $('#group').onchange = e => { set('group', e.target.value); $('#sea').innerHTML = groups(); $('.shore').classList.toggle('grouped', !!e.target.value); };
    $('.shore').classList.toggle('grouped', !!by);
  }

  // ---------------------------------------------------------------- one utopia
  const conf = (d, s) => (s.access === 'via_secondary' ? 'Taken from someone else\u2019s summary; the book itself was not read' : { high: 'Read in the book', medium: 'Our reading; the book does not say it in so many words', low: 'Our guess; the book is not clear' }[d.confidence] || '');
  function cite(u, d) {
    const s = d.source && u.sources.find(x => x.id === d.source.ref); if (!s || s.access === 'own_words') return '';
    const from = u.kind === 'seed' ? u.id : u.forked_from, p = D.passages[from], words = p && p.passages[d.id];
    return `<p class="cite">${esc(d.source.where)}. ${esc(conf(d, s))}.${words ? ` <a href="${p.text}#:~:text=${encodeURIComponent(words).replace(/-/g, '%2D')}" target="_blank" rel="noopener">Find the passage<span class="vh"> for ${esc(d.question)} (opens the book)</span></a>` : ''}</p>`;
  }
  // The listed answer first, then the words, so neither hides the other.
  const wordsHTML = d => { const t = M.says(d), k = M.picked(d); return t !== d.answer ? `<b>${esc(k)}.</b> ${esc(d.answer)}` : esc(t); };
  const decisionHTML = (u, d, was) => `<div class="dec"><h4>${esc(d.question)}</h4><p>${wordsHTML(d)}</p>${was ? `<p class="was"><b>Changed.</b> ${esc(was.by)} says: ${esc(was.text)}</p>` : ''}${cite(u, d)}</div>`;
  const parentOf = u => (u.forked_from && find(u.forked_from)) || null;
  function changesHTML(u, parent) {
    const x = M.diff(u, parent), n = x.changed.length + x.removed.length + x.added.length; if (!n) return `<p>Nothing has been changed from ${esc(nameOf(parent))} yet.</p>`;
    const line = l => `<b>${esc(l.head)}</b> ${esc(l.text)}`;
    return [['Changed', x.changed.map(c => `<li>${line(c.now)}<p class="was">${esc(nameOf(parent))} says: ${esc(c.was.text)}</p></li>`)], ['Removed', x.removed.map(c => `<li class="gone">${line(c.was)}</li>`)], ['Added', x.added.map(c => `<li>${line(c.now)}</li>`)]]
      .filter(g => g[1].length).map(([t, li]) => `<h3>${t}: ${li.length}</h3><ul class="plain">${li.join('')}</ul>`).join('');
  }
  function utopia(id, given) {
    const u = given || find(id); if (!u) return lost();
    const seen = Island.describe(u), here = seen.filter(x => x.seen || x.sign), saved = get('mine', []).some(x => x.id === u.id), seed = u.kind === 'seed', parent = parentOf(u);
    const d = parent ? M.diff(u, parent) : null, wasOf = dec => { const c = d && d.changed.find(c => c.now.id === dec.id && c.now.kind === 'rule'); return c ? { by: nameOf(parent), text: c.was.text } : null; };
    const t = u.constraints.tech, tech = { era: `Technology of ${/^-\d+$/.test(t.value) ? t.value.slice(1) + ' BC' : t.value}`, demonstrated: `Only what exists by ${t.value}`, unlimited: 'Any technology at all' }[t.mode] || 'Which technology it may use has not been chosen';
    const quiet = D.slots.filter(s => u.slots[s.id]?.status === 'silent').map(s => PLAIN[s.id].toLowerCase()), undrawn = D.slots.filter(s => u.slots[s.id]?.status === 'stated' && !here.some(x => x.slot === s.id)).map(s => s.id), nd = d ? d.changed.length + d.removed.length + d.added.length : 0;
    const means = x => { const a = x.answer && M.answer(u, M.question(x.slot)), dec = (M.answer(u, M.question(x.slot)) || {}).decision || u.slots[x.slot].decisions?.[0], t = a ? M.show(M.question(x.slot), a.value) : dec ? M.says(dec) : u.slots[x.slot].stance; return `<b>${esc(PLAIN[x.slot])}: ${esc(brief(t))}</b>${a?.guess ? ' (our guess)' : ''}`; };
    page(nameOf(u), `
      ${given ? `<p class="sent"><span><b>${esc(u.authors.join(', ') || 'Someone')}</b> sent you their idea of a perfect society.</span> <button class="btn quiet" id="keep">Save a copy</button></p>` : ''}
      <div class="visit"><div class="head-side"><h1>${esc(nameOf(u))}</h1><p class="by">${esc(source(u))}${parent ? `. Changed from <a href="${url(parent)}">${esc(nameOf(parent))}</a>${nd ? `, with <button class="link" id="jump">${plural(nd, 'change')}</button>` : ''}` : ''}</p>
          <p class="summary">${esc(u.summary || tag(u))}</p>
          <p class="row">${u.roles.some(livable) ? `<a class="btn" href="#/role/${encodeURIComponent(u.id)}">Give me a random life here</a>` : ''}
            ${saved ? `<a class="btn quiet" href="#/edit/${encodeURIComponent(u.id)}">Edit</a> <a class="btn quiet" href="#/yours/${encodeURIComponent(u.id)}">Share</a>` : `<a class="btn quiet" href="#/fork/${encodeURIComponent(u.id)}">Make my own version</a>`}
            <a class="btn quiet" href="#/compare/${encodeURIComponent(u.id)}${parent ? '/' + encodeURIComponent(parent.id) : ''}">Compare</a></p></div>
        <div class="map-side"><div class="map" id="map">${draw(u, `Drawn island of ${nameOf(u)}`)}</div><div id="read" class="read" aria-live="polite"></div>
          <div class="key"><h2>What you can see</h2><p class="hint">Tap the map or a line here to read the rule behind it.</p>
            <ul>${here.map(x => `<li><button data-see="${x.slot}" aria-expanded="false">${means(x)}<small>${x.sign ? 'a signpost' : esc(x.seen)}</small></button></li>`).join('')}</ul>
            ${undrawn.length ? `<h2>Answered, but not drawn</h2><ul>${undrawn.map(k => `<li><button data-see="${k}" aria-expanded="false">${means({ slot: k, answer: M.answer(u, M.question(k))?.value !== undefined })}</button></li>`).join('')}</ul>` : ''}
            ${quiet.length ? `<p class="hint">Left blank, because ${seed ? 'the book says' : 'the author gave'} ${seed ? 'nothing' : 'no view'} on: ${esc(quiet.join(', '))}.</p>` : ''}</div></div>
        <div class="text-side">
          ${parent ? `<details class="fold" id="diff" open><summary><h2>What is different from ${esc(nameOf(parent))}</h2></summary>${changesHTML(u, parent)}</details>` : ''}
          <h2>How it works</h2>
          ${seed ? '<p class="hint">Written by an AI, Claude, from the source named above. \u201cRead in the book\u201d means the AI found that passage and wrote the rule from it. No scholar has checked it yet.</p>' : parent?.kind === 'seed' ? `<p class="hint">Rules with a book reference are unchanged from ${esc(nameOf(parent))}. An AI, Claude, wrote those from the source, and no scholar has checked them. The rest are by ${esc(u.authors.join(', ') || 'the author of this version')}.</p>` : ''}
          ${D.slots.map(s => { const x = u.slots[s.id] || {}; return x.status === 'stated'
            ? `<details class="area" id="a-${s.id}"${!seed && !u.forked_from ? ' open' : ''}><summary><b>${esc(PLAIN[s.id])}</b><span>${!seed && !u.forked_from ? '' : esc(x.stance)}</span></summary>${x.decisions.map(c => decisionHTML(u, c, wasOf(c))).join('')}${x.note ? `<p class="hint">${esc(x.note)}</p>` : ''}</details>`
            : `<div class="area empty" id="a-${s.id}"><b>${esc(PLAIN[s.id])}</b><span>${esc(x.status === 'unreviewed' ? 'Not checked yet. ' : '')}${esc(x.note || 'Says nothing.')}</span></div>`; }).join('')}
          ${u.roles.length ? `<h2>Who lives here</h2><ul class="people">${u.roles.map(r => `<li><b>${esc(r.name)}</b><p>${esc(r.situation)}</p>${lists(r)}</li>`).join('')}</ul>` : ''}
          <h2>What it needs to work</h2><p>${esc(tech)}. ${esc(t.note || '')}</p>
          ${u.constraints.assumptions.length ? `<ul class="plain">${u.constraints.assumptions.map(a => `<li>${esc(a.statement)}</li>`).join('')}</ul>` : ''}
          ${u.constraints.stress_events.length ? `<h2>When things go wrong</h2><dl>${u.constraints.stress_events.map(a => `<dt>${esc(a.event)}</dt><dd>${esc(a.response)}</dd>`).join('')}</dl>` : ''}
          ${u.open_questions.length ? `<details class="fold"><summary><h2>${parent ? `Doubts about the original, ${esc(nameOf(parent))}` : 'Doubts and gaps'}</h2></summary><ul class="plain">${u.open_questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>` : ''}
          ${u.sources.some(s => s.access !== 'own_words') ? `<details class="fold"><summary><h2>${parent ? 'Sources of the original' : 'Sources'}</h2></summary><ul class="plain">${u.sources.filter(s => s.access !== 'own_words').map(s => `<li>${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}">${esc(s.title)}</a>` : esc(s.title)}, ${esc(s.author)}. ${esc({ read_in_full: 'Read in full.', read_in_part: 'Read in part.', via_secondary: 'Not read; known through another source.' }[s.access] || '')} ${esc(s.note || '')}</li>`).join('')}</ul></details>` : ''}
        </div></div>`);
    const show = slot => {
      const a = seen.find(x => x.slot === slot); if (!u.slots[slot] || u.slots[slot].status !== 'stated') return;
      $$('[data-see]').forEach(b => b.setAttribute('aria-expanded', b.dataset.see === slot));
      const lit = slot === 'membership_scale' ? 'settlement' : slot; $('#map').dataset.on = slot; $$('#map [data-slot]').forEach(g => g.classList.toggle('on', g.dataset.slot === lit));
      const first = a?.answer ? a.answer.decision : (M.answer(u, M.question(slot)) || {}).decision, x = u.slots[slot];
      $('#read').innerHTML = `${first ? decisionHTML(u, first) : `<div class="dec"><h4>${esc(PLAIN[slot])}</h4><p>${esc(x.stance)}</p></div>`}<p><button class="link" data-area="${slot}">See all rules on ${esc(PLAIN[slot].toLowerCase())}</button></p>`;
      $('#read').scrollIntoView({ block: 'nearest' });
    };
    $('#map').onclick = e => { const g = e.target.closest('[data-slot]'); if (g) show(g.dataset.slot); };
    $$('[data-see]').forEach(b => (b.onclick = () => show(b.dataset.see)));
    $('#read').onclick = e => { const a = e.target.closest('[data-area]'); if (!a) return; const x = $('#a-' + a.dataset.area); x.open = true; x.scrollIntoView({ block: 'start' }); $('summary', x)?.focus({ preventScroll: true }); };
    if ($('#jump')) $('#jump').onclick = () => { $('#diff').open = true; $('#diff').scrollIntoView(); $('#diff summary').focus({ preventScroll: true }); };
    if ($('#keep')) $('#keep').onclick = e => { store(u); e.target.replaceWith('Saved. You will find it under Saved.'); };
  }
  const brief = t => { const x = (t.split(/[.;] /).reduce((a, b) => (a.length > 11 ? a : a ? a + ', ' + b.charAt(0).toLowerCase() + b.slice(1) : b), '')).replace(/\.$/, ''); return x.length > 60 ? x.slice(0, 58).replace(/\s+\S*$/, '') + '\u2026' : x; };
  const livable = r => r.gains.length + r.costs.length > 0;
  const lists = r => `<div class="ledger"><div><h4>Good for them</h4><ul>${r.gains.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div><div><h4>What it costs</h4><ul>${r.costs.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div></div>`;
  function lost() { page('Not found', `<h1>That island is not on this map</h1><p>Utopias people build are kept only in their own browser, so copying the address from the top of the page does not work. Ask whoever sent this to press Share and send you that link, or <a href="#/">go back to the islands</a>.</p>`); }

  // ---------------------------------------------------------------- dealt a life
  let dealt = null;
  function role(id) {
    const pool = (id ? [find(id)].filter(Boolean) : all()).map(u => ({ ...u, roles: u.roles.filter(livable) })).filter((u, i, a) => id || u.roles.length); if (!pool.length || !pool[0].roles.length) return id && find(id) ? page('Nobody here', `<h1>Nobody lives here yet</h1><p>Nobody has been described in enough detail to live a day in their shoes. ${get('mine', []).some(x => x.id === id) ? `<a href="#/edit/${encodeURIComponent(id)}/p0">Describe someone</a>.` : `<a href="${url(find(id))}">Go back</a>.`}</p>`) : lost();
    const lives = get('lives', {}), key = (u, r) => u.id + '/' + r.id;
    // Pick a society first, then a person, so a society with more people described is not dealt more often. No repeats until all are seen.
    const open = pool.map(u => [u, u.roles.filter(r => !(key(u, r) in lives) && !(dealt && dealt.key === key(u, r)))]).filter(x => x[1].length);
    if (!open.length) return tally(id, true);
    const [u, rs] = open[Math.floor(Math.random() * open.length)], r = rs[Math.floor(Math.random() * rs.length)]; dealt = { key: key(u, r) };
    const an = /^[aeiou]/i.test(r.name) ? 'an' : 'a', named = /^(the|a|an|someone|anyone) /i.test(r.name);
    page('A life in ' + nameOf(u), `<div class="deal"><div class="map small">${draw(u)}</div><div>
      <p class="by">You wake up in <a href="${url(u)}">${esc(nameOf(u))}</a> as</p><h1>${named ? '' : an + ' '}${esc(r.name.charAt(0).toLowerCase() + r.name.slice(1))}</h1>
      <p class="summary">${esc(r.situation)}</p>${lists(r)}
      <div id="choice"><h2>Would you stay?</h2><p class="row"><button class="btn" data-stay="1">I would stay</button> <button class="btn" data-stay="0">I would leave</button></p>
      <p class="hint">You did not choose this life, and nor does anyone born there. Each person described is equally likely to come up; we ${u.kind === 'seed' ? 'rarely know' : 'do not know'} how many there are of each.</p></div></div></div>`);
    $('#choice').onclick = e => {
      const b = e.target.closest('[data-stay]'); if (!b) return; const stay = b.dataset.stay === '1';
      set('lives', { ...get('lives', {}), [key(u, r)]: stay }); const go = M.answer(u, M.question('mobility_outside')), left = pool.reduce((n, x) => n + x.roles.filter(y => !(key(x, y) in get('lives', {}))).length, 0);
      $('#choice').innerHTML = `<h2 tabindex="-1">${stay ? 'You stay.' : 'You would leave.'}</h2>
        <p>${stay ? 'Now ask whether the others there would say the same.' : go ? `May you? ${go.value ? `<b>${esc(M.cap(go.value))}.</b> ` : ''}${go.value && go.decision.answer === M.cap(go.value) + '.' ? '' : esc(go.decision.answer)}` : `${u.kind === 'seed' ? 'The source' : 'The author'} does not say whether you may.`}</p>
        <p class="row">${left ? '<button class="btn" id="again">Give me another life</button>' : ''} <a class="btn quiet" href="#/lives${id ? '/' + encodeURIComponent(id) : ''}">See my choices so far</a> <a class="btn quiet" href="${url(u)}">Read how it works</a></p>`;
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
    const us = all(), A = find(a) || find('more-utopia'), B = (find(b) && find(b) !== A && find(b)) || M.closest(A, [], us)[0]?.utopia || us.find(u => u !== A), rows = M.compare(A, B), n = k => rows.filter(r => r.result === k).length;
    const pick = (id, cur, lab) => `<label class="vh" for="${id}">${lab}</label><select id="${id}">${(us.includes(cur) ? us : [...us, cur]).map(u => `<option value="${esc(u.id)}"${u === cur ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select>`;
    const cell = (u, x, q) => {
      const name = `<span class="who">${esc(nameOf(u))}</span>`; if (x) return `${name}<b>${x.value !== undefined ? esc(M.show(q, x.value)) + (x.guess ? ' (our guess)' : '') : 'In their own words'}</b>${x.value !== undefined && M.says(x.decision) === x.decision.answer && x.decision.answer.length < M.show(q, x.value).length + 3 ? '' : `<p>${esc(x.decision.answer)}</p>`}${cite(u, x.decision)}`;
      const near = M.nearby(u, q); if (near.length) return `${name}<b>No answer in so many words. Closest rule:</b><p>${esc(near[0].answer)}</p>${cite(u, near[0])}${near.length > 1 ? `<details><summary>${plural(near.length - 1, 'more rule')} on this</summary>${near.slice(1).map(d => decisionHTML(u, d)).join('')}</details>` : ''}`;
      return `${name}<p>${u.slots[q.slot]?.status === 'unreviewed' ? 'Not checked yet.' : 'We have recorded nothing on this.'}</p>`;
    };
    const ex = [A, B].map(u => M.extras(u)), only = (i, j) => ex[i].filter(x => !ex[j].some(y => y.d.question === x.d.question && y.d.answer === x.d.answer)), left = only(0, 1), right = only(1, 0), list = k => esc(k.map(x => BRIEF[x.q.id].toLowerCase()).join(', '));
    const more = (u, xs) => `<div><span class="who">${esc(nameOf(u))}</span>${xs.length ? D.slots.filter(z => xs.some(x => x.slot === z.id)).map(z => { const g = xs.filter(x => x.slot === z.id); return `<details${xs.length < 6 ? ' open' : ''}><summary><b>${esc(PLAIN[z.id])}</b> (${g.length})</summary>${g.map(x => decisionHTML(u, x.d)).join('')}</details>`; }).join('') : '<p>None.</p>'}</div>`;
    const kin = A.forked_from === B.id ? [A, B] : B.forked_from === A.id ? [B, A] : null, total = n('same') + n('close') + n('different');
    page('Compare', `<h1>Compare two utopias</h1>
      <div class="pair heads"><div>${pick('ca', A, 'First utopia')}<div class="map">${draw(A)}</div></div><div>${pick('cb', B, 'Second utopia')}<div class="map">${draw(B)}</div></div></div>
      ${kin ? `<h2>What ${esc(nameOf(kin[0]))} changed</h2>${changesHTML(...kin)}<h2>Question by question</h2>` : ''}
      <p class="summary">${total ? `${plural(total, 'question')} of ${rows.length} can be matched directly: ${n('same')} the same, ${n('close') ? n('close') + ' close, ' : ''}${n('different')} different.` : 'None of their answers can be matched directly.'}</p>
      ${total ? `<ul class="plain">${[['Same', 'same'], ['Close', 'close'], ['Different', 'different']].filter(x => n(x[1])).map(([t, k]) => `<li><b>${t}:</b> ${list(rows.filter(x => x.result === k))}</li>`).join('')}</ul>` : ''}
      <p>${total < 5 ? '<b>That is too few to say how alike they are.</b> ' : ''}Answers in someone\u2019s own words, and our guesses, are shown but not counted. Nor are ${left.length + right.length ? `the <button class="link" id="tomore">${left.length + right.length} other rules at the end</button>` : 'other rules'}.${n('close') ? ' Close means one hour, or one size, apart.' : ''}</p>
      <label class="check"><input type="checkbox" id="only"> Hide the ones that are the same</label>
      <div class="rows">${rows.map(r => `<section class="cmp ${r.result}"><h2>${esc(r.q.question)} <em>${{ same: 'Same', close: 'Close', different: 'Different', alike: 'Unchanged', words: 'Judge for yourself', one: 'Only one answers', unknown: 'Neither answers' }[r.result]}</em></h2><div class="pair"><div>${cell(A, r.a, r.q)}</div><div>${cell(B, r.b, r.q)}</div></div></section>`).join('')}</div>
      <section id="more-rules" tabindex="-1"><h2>Other rules, which nothing above compares</h2><p>Each society also has rules that answer none of the ${rows.length} questions.${ex[0].length - left.length ? ` ${plural(ex[0].length - left.length, 'rule')} they share word for word ${ex[0].length - left.length === 1 ? 'is' : 'are'} left out here.` : ''}</p><div class="pair">${more(A, left)}${more(B, right)}</div></section>`);
    if ($('#tomore')) $('#tomore').onclick = () => { $('#more-rules').scrollIntoView(); $('#more-rules').focus({ preventScroll: true }); };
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
  const likes = (q, v) => D.utopias.filter(u => { const a = M.answer(u, q); return a && a.value === v && !a.guess; });
  const stepLinks = at => `<details class="steps"><summary>All steps</summary><ul>${draft.forked_from ? '<li><a href="#/build/all">All the rules on one page</a></li>' : ''}${STEPS.map((s, i) => `<li><a href="#/build/${s.id}"${i === at ? ' aria-current="step"' : ''}>${esc(s.name)}</a></li>`).join('')}<li><a href="#/build/done">Your island</a></li></ul></details>`;
  function build(stepId, search) {
    draft = draft || get('draft', null); if (!draft) return start();
    set('step', stepId); if (stepId === 'done') return done(); if (stepId === 'all') return allRules(search || '');
    const at = Math.max(0, STEPS.findIndex(s => s.id === stepId)), st = STEPS[at], isSlot = at < QS.length, isExtra = at > QS.length;
    const next = isSlot ? STEPS[at + 1].id : isExtra && at < STEPS.length - 1 && st.id !== 'p2' ? STEPS[at + 1].id : 'done', slot = st.slot, prev = isExtra && (st.id === 'p0' || st.id === 'tech') ? 'done' : at ? STEPS[at - 1].id : null;
    page(st.name, `<div class="builder"><div class="map-side"><div class="map" id="map">${draw(draft, 'Your island so far')}</div><p class="hint" id="seen"></p></div>
      <form class="step" id="form" novalidate><div class="progress"><span>${isSlot ? `Question ${at + 1} of ${QS.length}` : st.id === 'name' ? 'Last step' : 'Extra detail, if you like'}</span>${stepLinks(at)}</div>
      <div id="body">${isSlot ? slotStep(st) : /^p\d$/.test(st.id) ? people(+st.id[1]) : { name: naming, tech, assume, trouble }[st.id]()}</div>
      <p class="row nav">${prev ? `<a class="btn quiet" href="#/build/${prev}">Back</a>` : ''}<button class="btn" type="submit">${next === 'done' ? 'See my island' : 'Next'}</button>${isExtra && next !== 'done' ? '<a class="btn quiet" href="#/build/done">Skip the rest</a>' : ''}</p></form></div>`);
    $('#form').onsubmit = e => { e.preventDefault(); if (isSlot && !takeRule(slot)) return; location.hash = '#/build/' + next; };
    if (isSlot) $('#form').addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a && !takeRule(slot)) e.preventDefault(); });
    const redraw = () => { keepDraft(); $('#map').innerHTML = draw(draft, 'Your island so far'); if (isSlot) { const s = st.id === slot && Island.describe(draft).find(x => x.slot === slot); $('#seen').textContent = s?.seen ? `On your island: ${s.seen}.` : s?.sign ? 'On your island: a signpost with your words.' : s && !M.answer(draft, st.q) ? '' : 'This one is not drawn on the island.'; } };
    redraw();
    if (isSlot) wireSlot(st, redraw); else if (/^p\d$/.test(st.id)) wirePeople(redraw, st.id); else if (st.id === 'name') wireName(redraw); else wireExtra(redraw);
  }

  // One question. The words box sits right under the answer it explains.
  // Words written about one answer are set aside when another is picked, and offered back. They are never lost, and never left contradicting the new answer.
  const asideKey = q => M.tailOf(draft) + q.id;
  function questionHTML(q) {
    const cur = M.answer(draft, q), id = q.id, v = cur?.value, typed = cur && (v === undefined || cur.decision.answer !== M.show(q, v) + '.') ? cur.decision.answer : '';
    const words = `<div class="words"${cur ? '' : ' hidden'}><label for="w-${id}">${cur && v === undefined ? 'In your own words' : 'Say more, in your own words (optional)'}</label><textarea id="w-${id}" rows="2" maxlength="600" placeholder="${esc(example(q, v))}">${esc(typed)}</textarea><div class="aside"></div></div>`, here = (on, html) => html + (on ? words : '');
    const opts = q.options ? q.options.map((o, i) => { const l = likes(q, o); return here(v === o, `<label class="opt"><input type="radio" name="${id}" value="${i}"${v === o ? ' checked' : ''}><span><b>${esc(M.cap(o))}</b>${l.length ? `<small> as in ${esc(nameOf(l[0]))}</small>` : ''}</span></label>`); }).join('')
      : `<label class="opt"><input type="radio" name="${id}" value="n"${v !== undefined ? ' checked' : ''}><span><b>About <output>${v ?? 6}</output> hours</b><small> ${likes2(q)}</small></span></label><input type="range" aria-label="Hours in a working day" min="${q.min}" max="${q.max}" step="0.5" value="${v ?? 6}"><div class="ends"><span>${q.min} hours</span><span>${q.max} hours</span></div>${v !== undefined ? words : ''}`;
    return `<fieldset class="ask" data-q="${id}"><legend><h1>${esc(q.question)}</h1></legend>${opts}
      ${here(cur && v === undefined, `<label class="opt"><input type="radio" name="${id}" value="words"${cur && v === undefined ? ' checked' : ''}><span><b>Something else</b><small> say it in your own words</small></span></label>`)}
      <label class="opt none"><input type="radio" name="${id}" value=""${cur ? '' : ' checked'}><span><b>No view</b></span></label>${cur ? '' : words}</fieldset>`;
  }
  const likes2 = q => { const u = D.utopias.filter(x => M.answer(x, q)?.value !== undefined).map(x => `${nameOf(x)}: ${M.answer(x, q).value}`); return esc(u.join(', ')); };
  const example = (q, v) => { if (!q.options) return 'Such as how many days a week, or who works less.'; const pa = parentOf(draft), u = (pa && M.answer(pa, q)?.value === v && pa) || likes(q, v)[0]; return u && v !== undefined ? `Such as, from ${nameOf(u)}: ${M.answer(u, q).decision.answer.split(/(?<=\.) /).slice(0, 2).join(' ')}` : 'Such as who decides, what the limits are, or what happens to people who disagree.'; };
  function slotStep(st) {
    const { slot } = st, rest = (draft.slots[slot].decisions || []).filter(d => !M.inSlot(slot).some(q => q.question === d.question)), about = esc(PLAIN[slot].toLowerCase());
    return `${questionHTML(st.q)}${lastIn(st) ? `<details class="more"${rest.length ? ' open' : ''}><summary>${rest.length ? `${plural(rest.length, 'more rule')} about ${about}` : `Add a rule of your own about ${about}`}</summary><div id="rest">${rest.map(d => ruleHTML(d)).join('')}</div>
        <div class="add"><label for="nq">A question your rule answers</label><input id="nq" placeholder="Such as: What happens to someone who breaks this?"><label for="na">Your answer</label><textarea id="na" rows="2"></textarea><button type="button" class="btn quiet" id="addrule">Add this rule</button></div></details>` : ''}`;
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
    if (q && a) { M.addDecision(draft, slot, q, a); keepDraft(); $('#nq').value = $('#na').value = ''; return true; }
    say(q ? 'Your new rule needs an answer. Write one, or clear the question.' : 'Your new rule needs a question. Write one, or clear the answer.'); $('.more').open = true; $(q ? '#na' : '#nq').focus(); return false;
  }
  // A question's controls, on its own page or in the list of all rules.
  function wireAsk(box, redraw) {
    const q = M.shared.find(x => x.id === box.dataset.q), words = $('.words', box), w = $('textarea', words), slide = $('input[type=range]', box), K = asideKey(q), val = () => { const r = $('input[type=radio]:checked', box).value; return r === '' || r === 'words' ? r : q.options ? q.options[+r] : +slide.value; };
    let last = val();
    const offer = () => {
      const a = get('aside', {})[K], v = val(), show = a && a.text !== w.value && v !== ''; $('.aside', words).innerHTML = show ? `<p>You changed the answer, so ${a.by ? `these words from ${esc(a.by)}` : 'your earlier words'} were taken out: \u201c${esc(a.text)}\u201d</p><button type="button" class="link" data-back>Put them back</button>` : '';
      if (show) $('[data-back]', words).onclick = () => { w.value = a.text; save(); w.focus(); };
    };
    const save = () => { const v = val(); M.setAnswer(draft, q, v === '' ? null : v === 'words' ? 'words' : q.options ? q.options.indexOf(v) : v, w.value); redraw(); offer(); };
    const pick = () => {
      const v = val(), all = get('aside', {}), a = all[K], par = parentOf(draft), cur = M.answer(draft, q);
      if (v !== last && v !== 'words' && w.value.trim()) { const own = par && M.answer(par, q)?.decision.answer === w.value; set('aside', { ...all, [K]: { v: last, text: w.value, by: own ? nameOf(par) : '' } }); w.value = ''; }
      const b = get('aside', {})[K]; if (b && b.v === v && !w.value.trim()) w.value = b.text; // back to the answer the words were about
      last = v; words.hidden = v === ''; const lab = $('input[type=radio]:checked', box).closest('.opt'); (slide && v !== '' && v !== 'words' ? $('.ends', box) : lab).after(words);
      $('label', words).textContent = v === 'words' ? 'In your own words' : 'Say more, in your own words (optional)'; w.placeholder = example(q, typeof v === 'string' && v !== 'words' && v !== '' ? v : undefined); save(); if (v === 'words') w.focus();
    };
    $$('input[type=radio]', box).forEach(i => (i.onchange = () => { pick(); warn(q.slot, q.question, box); })); w.oninput = save;
    if (slide) { slide.oninput = () => { $('output', box).textContent = slide.value; $('input[value=n]', box).checked = true; pick(); }; slide.onchange = () => warn(q.slot, q.question, box); }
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
    r.onchange = () => warn(slot, $('h3', r).textContent, r);
  }
  function wireSlot(st, redraw) {
    const { slot } = st; wireAsk($('.ask'), redraw); const box = $('.more'); if (!box) return; $$('.rule', box).forEach(r => wireRule(r, slot, redraw));
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.drop) { const before = M.clone(draft), gone = draft.slots[slot].decisions.find(d => d.id === b.dataset.drop), r = b.closest('.rule'); M.removeDecision(draft, slot, gone.id); r.innerHTML = '<p>Rule removed.</p>'; redraw(); echo(gone, slot, r); undo('Rule removed.', () => { draft = before; keepDraft(); build(st.id); }); }
      if (b.id === 'addrule') { const q = $('#nq').value.trim(), a = $('#na').value.trim(); if (!q || !a) return void takeRule(slot) || (!q && !a && (say('Write a question and an answer first.'), $('#nq').focus())); if (takeRule(slot)) { const d = draft.slots[slot].decisions.at(-1); $('#rest').insertAdjacentHTML('beforeend', ruleHTML(d)); const el = $('#rest').lastElementChild; wireRule(el, slot, redraw); el.scrollIntoView({ block: 'nearest' }); redraw(); say('Rule added.'); } }
    };
  }
  // After a change to a version of someone else's utopia, show the lines about the same thing, which may now contradict it.
  function warn(slot, question, near) { const d = (draft.slots[slot].decisions || []).find(x => x.question === question); echo(d || { id: '', question }, slot, near); }
  function echo(rule, slot, near) {
    if (near.nextElementSibling?.classList.contains('echo')) near.nextElementSibling.remove(); if (!draft.forked_from) return; const e = M.echoes(draft, rule, slot); if (!e.length) return;
    near.insertAdjacentHTML('afterend', `<details class="echo"><summary>${plural(e.length, 'other line')} about ${esc(PLAIN[slot].toLowerCase())} may not fit any more. Read ${e.length === 1 ? 'it' : 'them'}</summary><ul class="plain">${e.slice(0, 12).map(l => `<li><b>${esc(l.head)}</b> ${esc(l.text)} <a href="#/build/all/${encodeURIComponent('=' + l.id)}">Change<span class="vh">: ${esc(l.head)}</span></a></li>`).join('')}</ul>${e.length > 12 ? `<p>And ${e.length - 12} more, in the <a href="#/build/all">list of all the rules</a>.</p>` : ''}</details>`);
  }

  // Every line of the draft on one page, changed in place. Editing starts here.
  function allRules(search) {
    const parent = parentOf(draft), isMine = get('mine', []).some(u => same(u, draft)), fresh = search === '!ai', from = get('before', null), back = from && same(from, draft) && JSON.stringify(from) !== JSON.stringify(M.finish(draft).doc) ? from : null; let only = search.startsWith('=') ? search.slice(1) : null, open = null;
    const missing = QS.filter(x => !M.answer(draft, x.q));
    page('All the rules', `<h1>${fresh ? 'Is this what you meant?' : parent ? `Your version of ${esc(nameOf(parent))}` : `All the rules of ${esc(draft.name || 'your utopia')}`}</h1><p>${fresh ? 'This is what your AI wrote down. Check each line, and change anything it got wrong.' : parent && !isMine ? 'This starts as an exact copy. Change or remove whatever you disagree with; the original stays as it is.' : 'Change or remove anything here.'} Every change is saved at once.</p>
      <div id="notes"></div>
      <div class="find"><label for="q">Find words</label><input id="q" type="search" value="${only || fresh ? '' : esc(search)}" placeholder="Such as: ${parent && parent.id === 'more-utopia' ? 'slave' : 'work'}"><span id="count" role="status"></span><span id="kin"></span></div>
      <div id="lines"></div>
      <section class="rest-of"><h2>Everything else</h2><ul class="plain"><li><a href="#/build/name">Name, description and author</a></li>${missing.length ? `<li>No view given yet on: ${missing.map(x => `<a href="#/build/${x.id}">${esc(x.name.toLowerCase())}</a>`).join(', ')}</li>` : ''}<li>Add <a href="#/build/p0">people</a>, <a href="#/build/tech">technology</a>, or <a href="#/build/trouble">what could go wrong</a></li><li><a href="#/build/${QS[0].id}">Go through it question by question</a>, with the island beside it</li></ul>${back ? '<button class="link" id="revert">Put back everything as it was before this edit</button>' : ''}</section>
      <p class="row nav"><a class="btn" href="#/build/${draft.name ? 'done' : 'name'}">${draft.name ? 'See my island' : 'Name my version'}</a></p>`);
    if (fresh && get('mended', []).length) $('#notes').innerHTML = `<div class="gaps"><p>Your AI used answers that are not on our list, so we kept them as your own words:</p><ul class="plain">${get('mended', []).map(m => `<li><b>${esc(m.question)}</b> ${esc(m.said)}</li>`).join('')}</ul><p>That is fine as it is. Press Change beside one if a listed answer fits; only listed answers are drawn and compared.</p></div>`;
    const where = l => (l.kind === 'rule' ? PLAIN[l.slot] : l.kind === 'role' ? 'People' : l.kind === 'event' ? 'When things go wrong' : 'What it assumes'), key = l => l.kind + l.id, redraw = () => keepDraft();
    const words = () => { const t = $('#q').value.trim().toLowerCase(); return t.includes(',') ? t.split(',').map(x => x.trim()).filter(Boolean) : t ? [t] : []; };
    const list = focus => {
      const w = words(), ls = M.lines(draft), hit = ls.filter(l => (only ? l.id === only : !w.length || M.hasWord(l, w))); $('#count').textContent = only ? '1 line shown' : w.length ? `${plural(hit.length, 'line')} of ${ls.length}` : plural(ls.length, 'line');
      const kin = w.length ? [...new Set(w.flatMap(x => M.kin(x, draft)))].filter(x => !w.some(y => x.startsWith(y) || y.startsWith(x))).slice(0, 7) : [];
      $('#kin').innerHTML = only ? '<button type="button" class="link" id="showall">Show all the lines</button>' : w.length ? `${kin.length ? `Also look for: ${kin.map(k => `<button type="button" class="link" data-kin="${esc(k)}">${esc(k)}</button>`).join(', ')}. ` : ''}This finds only these exact words; a line can say the same thing in others.` : '';
      const re = w.length ? new RegExp('\\b(' + w.map(x => esc(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi') : null, mark = t => (re ? esc(t).replace(re, '<mark>$&</mark>') : esc(t));
      let last = ''; $('#lines').innerHTML = hit.map(l => { const h = where(l) !== last ? `<h2>${esc((last = where(l)))}</h2>` : '', r = l.kind === 'role' && draft.roles.find(x => x.id === l.id);
        return `${h}<div class="line" data-key="${esc(key(l))}"><div><b>${mark(l.head)}</b>${r ? `<p>${mark(r.situation)}</p>${r.gains.length ? `<p><b>Good:</b> ${mark(r.gains.join('; '))}</p>` : ''}${r.costs.length ? `<p><b>Costs:</b> ${mark(r.costs.join('; '))}</p>` : ''}` : `<p>${mark(l.text)}</p>`}</div><p class="row"><button class="btn quiet" data-do="edit">Change<span class="vh">: ${esc(l.head)}</span></button><button class="btn quiet" data-do="drop">Remove<span class="vh">: ${esc(l.head)}</span></button></p></div>`; }).join('') || `<p>${w.length ? 'No line uses that word.' : 'There are no rules yet.'}</p>`;
      if (focus) $$('.line').find(x => x.dataset.key === focus)?.querySelector('[data-do=edit]').focus();
    };
    const edit = (row, l) => {
      const C = draft.constraints, arr = { role: draft.roles, assumption: C.assumptions, event: C.stress_events }[l.kind], x = arr ? arr.find(y => y.id === l.id) : draft.slots[l.slot].decisions.find(y => y.id === l.id), q = l.kind === 'rule' && M.shared.find(z => z.question === x.question), before = M.clone(draft); open = key(l);
      const f = { rule: [], assumption: [['statement', 'What must be true about people']], event: [['event', 'What goes wrong'], ['response', 'What happens then']], role: [['name', 'Who they are'], ['situation', 'How they live'], ['gains', 'What is good about it, one per line'], ['costs', 'What it costs them, one per line']] }[l.kind];
      row.innerHTML = `<form class="edit step">${q ? questionHTML(q) : l.kind === 'rule' ? ruleHTML(x, true) : f.map(([n, t]) => `<label for="e-${n}">${t}</label><textarea id="e-${n}" name="${n}" rows="${n === 'name' || n === 'event' ? 1 : 3}">${esc([].concat(x[n]).join('\n'))}</textarea>`).join('')}<p class="row"><button class="btn">Done</button><button type="button" class="btn quiet" data-no>Undo this change</button></p></form>`;
      const form = $('form', row); if (q) wireAsk($('.ask', row), redraw); else if (l.kind === 'rule') wireRule($('.rule', row), l.slot, redraw);
      else form.oninput = e => { const n = e.target.name; x[n] = n === 'gains' || n === 'costs' ? e.target.value.split('\n').filter(z => z.trim()) : e.target.value; if (l.kind !== 'role') x.source = { ref: 'me', where: 'Stated by the author' }; keepDraft(); };
      $('input:checked, textarea, input, select', row).focus(); $('[data-no]', row).onclick = () => { draft = before; keepDraft(); list(open); }; form.onsubmit = e => { e.preventDefault(); list(open); say('Saved.'); };
    };
    list(); $('#q').oninput = () => { only = null; list(); };
    $('#kin').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'showall') only = null; else $('#q').value = [...words(), b.dataset.kin].join(', '); list(); $('#q').focus({ preventScroll: true }); };
    $('#lines').onclick = e => {
      const b = e.target.closest('[data-do]'); if (!b) return; const row = b.closest('.line'), l = M.lines(draft).find(x => key(x) === row.dataset.key); if (b.dataset.do === 'edit') return edit(row, l);
      const before = M.clone(draft), C = draft.constraints, arr = { role: draft.roles, assumption: C.assumptions, event: C.stress_events }[l.kind];
      if (l.kind === 'rule') M.removeDecision(draft, l.slot, l.id); else arr.splice(arr.findIndex(x => x.id === l.id), 1); keepDraft(); list(); undo('Removed.', () => { draft = before; keepDraft(); list(); });
    };
    if ($('#revert')) $('#revert').onclick = () => { const now = M.clone(draft); draft = M.clone(from); keepDraft(); allRules(''); undo('Put back as it was.', () => { draft = now; keepDraft(); allRules(''); }); };
    if (only) $('[data-do=edit]')?.click();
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
  function wireName(redraw) { $('#nm').oninput = e => { draft.name = e.target.value; redraw(); }; $('#su').oninput = e => { draft.summary = e.target.value; redraw(); }; $('#au').oninput = e => { draft.authors = [e.target.value]; redraw(); }; }

  const stars = doc => get('stars', {})[M.tailOf(doc)] || [];
  function closeHTML(doc) {
    const mine = stars(doc), all = M.closest(doc, mine), c = all.filter(x => x.both >= 4), thin = all.filter(x => x.both < 4), parent = parentOf(doc), mineQ = M.shared.filter(q => M.answer(doc, q)), out = mineQ.filter(q => M.answer(doc, q).value === undefined), own = M.extras(doc).length;
    if (mineQ.length - out.length < 4) return `<p>Pick a listed answer to at least four questions to see which utopias are closest to yours.</p>`;
    const names = qs => (qs.length ? esc(qs.map(q => BRIEF[q.id].toLowerCase()).join(', ')) : 'nothing');
    const li = x => `<li><a class="isle mini" href="#/compare/${encodeURIComponent(doc.id)}/${encodeURIComponent(x.utopia.id)}">${draw(x.utopia)}<b>${esc(nameOf(x.utopia))}</b></a><p>${parent === x.utopia ? 'Where yours began. ' : ''}<b>Like yours on:</b> ${names(x.agree)}. <b>Unlike:</b> ${names(x.differ)}.</p></li>`;
    return `<details class="star"${mine.length ? ' open' : ''}><summary>Which of your answers matter most to you?</summary><p class="hint">Those count three times. Without any, every answer counts the same.</p><p class="chips">${mineQ.filter(q => !out.includes(q)).map(q => `<label class="chip"><input type="checkbox" data-star="${q.id}"${mine.includes(q.id) ? ' checked' : ''}> ${esc(BRIEF[q.id])}</label>`).join('')}</p></details>
      <ul class="close">${c.slice(0, 3).map(li).join('')}</ul>
      <p class="hint">${out.length + own ? `Not counted, because no book was asked the same thing: ${[out.length ? `your own words on ${names(out)}` : '', own ? plural(own, 'rule') + ' you added' : ''].filter(Boolean).join(', and ')}. ` : ''}${thin.length ? `Not ranked, because ${thin.length === 1 ? 'it answers' : 'they answer'} too few of the same questions: ${thin.map(x => esc(nameOf(x.utopia))).join(', ')}.` : ''}</p>`;
  }
  const done = () => { const { doc, gaps } = M.finish(draft); store(doc); island(doc, gaps); };
  function yours(id) { const u = mineBy(id); if (!u) return lost(); island(u, M.finish(u).gaps); }
  // The page for an island of your own: share it first, then see what it is close to, then add to it.
  function island(doc, gaps) {
    const e = encodeURIComponent(doc.id), errs = gaps.length ? [] : check(doc), at = step => `#/edit/${e}/${step}`, named = !gaps.some(g => g.step === 'name'), missing = QS.filter(x => !M.answer(doc, x.q));
    page(nameOf(doc), `<div class="visit"><div class="map-side"><div class="map">${draw(doc, 'Your island')}</div></div><div class="text-side"><h1>${esc(doc.name || 'Your island')}</h1><p class="summary">${esc(doc.summary || tag(doc))}</p>
      <p class="row"><button class="btn" data-share="link">${navigator.share ? 'Share it' : 'Copy a link to share'}</button> <a class="btn quiet" href="${url(doc)}">See its full page</a> <a class="btn quiet" href="${at('all')}">Check or change it</a></p><div id="manual"></div>
      <p class="hint">Saved in this browser. The link holds the whole utopia, so anyone who has it can open it. Nothing is uploaded.${PREVIEW ? ' Links start working once the site is public.' : ' A link never changes, so if you edit this later, send a new one.'}${named ? '' : ` It has no ${doc.name ? 'description or author' : 'name'} yet. <a href="${at('name')}">Add it</a>.`}</p>
      ${missing.length ? `<p class="hint">You gave no view on: ${missing.map(x => `<a href="${at(x.id)}">${esc(x.name.toLowerCase())}</a>`).join(', ')}.</p>` : ''}
      ${doc.forked_from ? `<div class="gaps"><p><b>Does it still hold together?</b> A word search can miss lines that contradict what you changed. Your AI can read all of it for you.</p><p class="row"><button class="btn quiet" id="holds">Copy a message for my AI</button></p></div>` : ''}
      <h2>Closest to yours</h2><div id="near">${closeHTML(doc)}</div>
      <h2>Add more, if you like</h2><ul class="plain"><li><a href="${at('p0')}">Say who lives there</a>, so visitors can be given a random life in it${doc.roles.length ? ` (${doc.roles.length} so far)` : ''}</li><li><a href="${at('tech')}">Say what it needs to work</a>, and what happens when things go wrong</li></ul>
      <details class="fold"><summary><h2>Put it in the public collection</h2></summary><p>The collection is the set of islands on the front page. Adding yours means sending it to GitHub, a site where the collection is kept. You need a free account there, and what you send is public at once. Someone then reviews it before it appears here. The terms for others reusing it have not been decided yet.</p>
        ${gaps.length ? `<p>It needs a little more first:</p><ul class="plain">${gaps.map(g => `<li><a href="${at(g.step)}">${esc(g.text)}</a></li>`).join('')}</ul>` : errs.length ? problems(errs) : '<p class="row"><button class="btn quiet" data-share="public">Send it to GitHub</button></p>'}</details>
      <p><button class="link" data-share="file">Download it as a file</button></p></div></div>`);
    wireShare(doc);
    $('#near').onchange = e => { const id = e.target.dataset.star; if (!id) return; const was = stars(doc); set('stars', { ...get('stars', {}), [M.tailOf(doc)]: e.target.checked ? [...was, id] : was.filter(x => x !== id) }); $('#near').innerHTML = closeHTML(doc); $(`[data-star="${id}"]`).focus(); };
    if ($('#holds')) $('#holds').onclick = () => { const p = parentOf(doc), x = p && M.diff(doc, p), l = y => `- ${y.head} ${y.text}`; copy(`I changed a description of an imagined society. Read the whole list of rules below and tell me which ones contradict each other, or still describe something I removed or changed. Quote each one and say why. Do not rewrite it.\n\n${x ? `WHAT I REMOVED\n${x.removed.map(y => l(y.was)).join('\n') || 'nothing'}\n\nWHAT I CHANGED\n${x.changed.map(y => l(y.now)).join('\n') || 'nothing'}\n\nWHAT I ADDED\n${x.added.map(y => l(y.now)).join('\n') || 'nothing'}\n\n` : ''}ALL THE RULES NOW\n${M.lines(doc).map(l).join('\n')}`, 'Copied. Paste it into a chat with your AI.', $('#manual')); };
  }
  const problems = errs => `<ul>${errs.slice(0, 20).map(e => `<li>${e.path.length ? `<b>${esc(e.path.join(' / '))}</b> ` : ''}${esc(e.message)}</li>`).join('')}</ul>${errs.length > 20 ? `<p>And ${errs.length - 20} more.</p>` : ''}`;
  async function copy(text, okMsg, box) {
    try { await navigator.clipboard.writeText(text); say(okMsg); return true; } catch { box.innerHTML = '<label for="mc">Your browser blocked copying. Select all of this and copy it:</label><textarea id="mc" rows="4" readonly></textarea>'; $('#mc').value = text; $('#mc').focus(); $('#mc').select(); return false; }
  }
  const linkTo = async doc => location.href.split('#')[0] + '#/s/' + (await M.pack(doc));
  async function shareLink(doc, box) {
    const link = await linkTo(doc);
    if (navigator.share) try { return await navigator.share({ title: nameOf(doc), text: `${nameOf(doc)}: my idea of a perfect society`, url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    if (await copy(link, 'Link copied. Paste it into a message.', box) && link.length > 4000) box.innerHTML = `<p class="gaps">This link is long: ${link.length.toLocaleString('en')} characters. Email and most chats can carry it, but some apps cut long links. If your friend sees \u201cThis link is damaged\u201d, <button class="link" data-share="file">download the file</button> and send that. They open it on the Saved page.</p>`; const f = $('[data-share=file]', box); if (f) f.onclick = () => saveFile(doc);
  }
  function saveFile(doc) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2) + '\n'], { type: 'application/json' })); a.download = doc.id + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); say('Download started.'); }
  function wireShare(doc) {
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
  function edit(id, step) { const u = mineBy(id); if (!u) return lost(); const d = get('draft', null), b = get('before', null); if (!b || !same(b, u) || !d || !same(d, u)) set('before', M.clone(u)); begin(d && same(d, u) ? d : M.clone(u), step || 'all'); }

  // ---------------------------------------------------------------- with an AI
  function ai(id) {
    const d = get('draft', null), base = id && find(id);
    page('Use your AI', `<h1>Build it with your AI</h1><p class="lede">Works with ChatGPT, Claude, Gemini or any other chat assistant. You need no account here.</p>
      <div class="how"><div><h2>1. Copy the instructions</h2><label for="from">Begin with</label> <select id="from"><option value="">nothing, a new utopia</option><option value="*talked">a chat we have already had</option>${started(d) ? '<option value="*draft">the one I am working on</option>' : ''}${all().map(u => `<option value="${esc(u.id)}"${u === base ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select>
        <p class="row"><button class="btn" id="cp">Copy instructions</button></p><div id="manual"></div><details><summary>Read them first</summary><pre id="pv" tabindex="0"></pre></details>
      <h2>2. Paste them into <span id="which">a new chat</span></h2><p><span id="asks">Your AI asks about twenty questions, one at a time.</span> Then it writes a long block that looks like computer code. That is right. Use the copy button on that block.</p></div>
      <div><h2>3. Paste what it wrote here</h2><div id="res" tabindex="-1"></div><label for="back">You can paste the whole reply</label><textarea id="back" rows="4" spellcheck="false">${esc(get('pasted', ''))}</textarea><p class="row"><button class="btn" id="open">Open my utopia</button></p></div></div>`);
    const text = () => { const v = $('#from').value; return v === '*talked' ? M.prompt(null, 'talked') : v ? M.prompt(v === '*draft' ? M.finish(d).doc : M.finish(M.fork(find(v))).doc, 'change') : M.prompt(); };
    const upd = () => { const t = $('#from').value === '*talked'; $('#pv').textContent = text(); $('#which').textContent = t ? 'that same chat' : 'a new chat'; $('#asks').textContent = t ? 'Your AI says what it understood, then asks only about what is missing.' : 'Your AI asks about twenty questions, one at a time.'; }; upd(); $('#from').onchange = upd; $('#back').oninput = e => set('pasted', e.target.value.slice(0, 2e5));
    $('#back').onfocus = () => { if ($('#res').textContent) $('#back').select(); }; // after a mistake, the next paste replaces the last one
    $('#cp').onclick = () => copy(text(), 'Instructions copied. Now paste them into a chat.', $('#manual'));
    const tell = (html, fixes) => {
      const box = $('#res'); box.innerHTML = `<div class="gaps">${html}${fixes ? '<p class="row"><button class="btn" id="fix">Copy a message for my AI</button></p><div id="manual2"></div>' : ''}</div>`;
      if (fixes) $('#fix').onclick = () => copy(fixes, 'Copied. Paste it into the same chat.', $('#manual2')); box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' });
    };
    $('#open').onclick = () => {
      const v = $('#back').value.trim(); if (!v) return tell('<p>The box below is empty. Paste your AI\u2019s reply into it first.</p>');
      let doc; try { doc = M.readJSON(v); } catch (e) { return tell(`<p>${esc(e.message)}</p>`, { cut: 'Your last message was cut off before the end of the JSON block. Send the whole block again from the start, with nothing after it.', broken: 'The JSON block you sent is not valid JSON. Check it and send the whole block again, with nothing after it.', none: 'Now write everything we decided as one JSON code block in the format from my first message, with nothing after it.' }[e.code]); }
      const notes = M.mend(doc), errs = check(doc); if (doc.kind === 'seed') errs.push({ path: ['kind'], message: 'should be "personal"' });
      if (D.utopias.some(u => u.id === doc.id)) errs.push({ path: ['id'], message: 'is already used by a utopia in the collection' });
      if (errs.length) return tell(`<p><b>Almost there.</b> Your AI made ${plural(errs.length, 'mistake')} in how it wrote this down. Your ideas are fine, and you do not need to fix anything yourself. Send your AI the message below, then paste its new reply here.</p><details><summary>See the ${errs.length === 1 ? 'mistake' : 'mistakes'}</summary>${problems(errs)}</details>`, 'The website found these problems in the JSON. Fix them without changing what I decided, and send the whole JSON block again:\n' + errs.map(e => `- ${e.path.join('/') || 'the whole block'}: ${e.message}`).join('\n'));
      const old = get('mine', []), was = old.find(u => same(u, doc)), dr = get('draft', null); set('pasted', ''); set('mended', notes.map(n => ({ question: n.q.question, said: n.said }))); set('draft', null); draft = null; if (started(dr) && !same(dr, doc) && !old.some(u => same(u, dr))) store(M.finish(dr).doc);
      store(doc); set('before', M.clone(doc)); begin(M.clone(doc), 'all/!ai');
      if (was && JSON.stringify(was) !== JSON.stringify(doc)) setTimeout(() => undo(`This replaced the ${nameOf(was)} you had saved.`, () => { const copyOf = M.clone(doc); copyOf.id = M.slug(copyOf.name || 'utopia') + '-' + Math.random().toString(36).slice(2, 6).padEnd(4, 'x'); store(was); store(copyOf); set('draft', null); draft = null; begin(copyOf, 'all'); }, 'Keep both'), 80);
    };
  }

  // ---------------------------------------------------------------- saved
  function saved() {
    const mine = get('mine', []);
    page('Saved', `<h1>Saved in this browser</h1>${canStore ? '' : '<p class="bad">This browser blocks saving, so these disappear when you close the page. Download anything you want to keep.</p>'}
      ${mine.length ? `<ul class="sea">${mine.map(u => `<li><a class="isle" href="#/yours/${encodeURIComponent(u.id)}">${draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(tag(u))}</span></a><p><button class="link" data-send="${esc(u.id)}">Share<span class="vh"> ${esc(nameOf(u))}</span></button> <a href="#/edit/${encodeURIComponent(u.id)}">Change<span class="vh"> ${esc(nameOf(u))}</span></a> <button class="link" data-del="${esc(u.id)}">Delete<span class="vh"> ${esc(nameOf(u))}</span></button></p></li>`).join('')}</ul>` : '<p>Nothing yet. <a href="#/build">Build a utopia</a>, or open one someone sent you and save a copy.</p>'}
      <div id="manual"></div><h2>Open a file</h2><label for="file">A utopia file you downloaded or were sent</label><input type="file" id="file" accept=".json,application/json"><div id="res"></div>
      <p class="hint">These are kept only on this device. Clearing your browser data removes them.</p>`);
    $$('[data-send]').forEach(b => (b.onclick = () => shareLink(find(b.dataset.send), $('#manual'))));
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
    main.innerHTML = html; if (Date.now() - (say.at || 0) > 150) $('#say').classList.remove('on'); document.title = title === 'Explore' ? 'YOU-topia' : title + ' | YOU-topia';
    if (!first) { window.scrollTo(0, 0); const h = $('h1', main); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } first = false;
  }
  function route() {
    const [, name = '', a, b] = location.hash.split('/'), d = x => { try { return x && decodeURIComponent(x); } catch { return x; } };
    const nav = { '': 'home', u: 'home', s: 'home', role: 'home', lives: 'home', compare: 'compare', build: 'build', fork: 'build', edit: 'build', ai: 'ai', mine: 'mine', yours: 'mine' }[name];
    $$('[data-nav]').forEach(x => (x.dataset.nav === nav ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
    try {
      if (name === '') home(); else if (name === 'u') utopia(d(a)); else if (name === 'role') role(d(a)); else if (name === 'lives') tally(d(a));
      else if (name === 'compare') compare(d(a), d(b)); else if (name === 'build') a ? build(a, d(b)) : start(); else if (name === 'fork') { const u = find(d(a)); u ? begin(M.fork(u), 'all') : lost(); }
      else if (name === 'edit') edit(d(a), b); else if (name === 'ai') ai(d(a)); else if (name === 'mine') saved(); else if (name === 'yours') yours(d(a));
      else if (name === 's') M.unpack(a).then(doc => { if (location.hash.slice(4) !== a) return; opened(doc); utopia(null, get('mine', []).some(u => u.id === shared.id) ? find(shared.id) : shared); }).catch(() => page('Broken link', '<h1>This link is damaged</h1><p>Part of it is missing. Ask for it to be sent again in full, or as a file. <a href="#/">See the other islands</a>.</p>'));
      else lost();
    } catch (e) { console.error(e); page('Problem', '<h1>This utopia could not be shown</h1><p>Its file is damaged or incomplete. <a href="#/">Go back to the islands</a>.</p>'); }
  }
  $('.skip').onclick = e => { e.preventDefault(); main.focus(); main.scrollIntoView(); };
  const th = $('#theme'); th.value = get('theme', 'chart'); const paint = () => (document.documentElement.dataset.theme = th.value); paint(); th.onchange = () => { set('theme', th.value); paint(); };
  addEventListener('hashchange', route); route();
})();
