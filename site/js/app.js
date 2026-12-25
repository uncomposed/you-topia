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
  const store = doc => set('mine', [...get('mine', []).filter(x => x.id.slice(-4) !== doc.id.slice(-4)), doc]);
  const all = () => [...D.utopias, ...get('mine', [])];
  const find = id => all().find(u => u.id === id) || get('visited', []).find(u => u.id === id) || null;
  const nameOf = u => u.name || 'Unnamed utopia';
  const draw = (u, label) => Island.draw(u, { seed: M.seedOf(u), label });
  const source = u => { if (u.kind !== 'seed') return `by ${u.authors.join(', ') || 'someone who gave no name'}`; const s = u.sources[0]; return `${s.author}, ${s.title.replace(/ \(.*/, '')}, ${s.year < 0 ? `about ${-s.year} BC` : s.year}`; };
  // One plain line about a society, built from its own answers.
  const TAG = { property: ['private land', 'state-owned land', 'shared land', 'land held in trust', 'land no one owns'], allocation: ['markets', 'equal shares', 'goods for the taking', 'goods given out by officials'], governance: ['everyone votes on laws', 'elected rulers', 'rule by experts', 'one ruler', 'no rulers'] };
  const tag = u => { const v = ['property', 'allocation', 'governance'].map(k => { const q = M.question(k), a = M.answer(u, q); return a?.value === undefined ? null : TAG[k][q.options.indexOf(a.value)]; }), h = M.answer(u, D.shared.numbers[0])?.value; const t = [...v, h !== undefined ? `a ${h}-hour day` : null].filter(Boolean).join(', '); return t ? M.cap(t) : ''; };
  const url = u => '#/u/' + encodeURIComponent(u.id);

  // ---------------------------------------------------------------- explore
  function home() {
    const mine = get('mine', []), by = get('group', '');
    const card = u => `<li><a class="isle" href="${url(u)}">${draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(tag(u) || 'Open it to see how it works')}</span><small>${esc(source(u))}</small></a></li>`;
    const groups = () => {
      const s = $('#group') ? $('#group').value : by, q = M.shared.find(x => x.id === s); if (!q) return `<ul class="sea">${all().map(card).join('')}</ul>`;
      const val = u => M.answer(u, q)?.value, opts = q.options || [...new Set(all().map(val).filter(v => v !== undefined))].sort((x, y) => x - y);
      const sets = [...opts.map(o => [M.show(q, o), all().filter(u => val(u) === o)]), ['No clear answer', all().filter(u => val(u) === undefined)]];
      return sets.filter(x => x[1].length).map(([o, us]) => `<section class="group"><h2>${esc(o)}</h2><ul class="sea">${us.map(card).join('')}</ul></section>`).join('');
    };
    page('Explore', `
      <div class="shore"><div class="lead"><h1>What would your perfect society look like?</h1>
        <p>Each island is one answer, drawn from a book or by a visitor. Go ashore, get dealt a life there, and see if you would stay.</p>
        <p class="row"><a class="btn" href="#/build">Build your own</a> <a class="btn quiet" href="#/role">Deal me a life</a></p>
      <div class="sorter"><label for="group">Group the islands by</label>
        <select id="group"><option value="">nothing</option>${M.shared.map(q => `<option value="${q.id}"${q.id === by ? ' selected' : ''}>${esc(q.question)}</option>`).join('')}</select></div></div>
      <div id="sea">${groups()}</div></div>${mine.length ? '' : '<p class="note">Utopias you build show up here too.</p>'}`);
    $('#group').onchange = e => { set('group', e.target.value); $('#sea').innerHTML = groups(); $('.shore').classList.toggle('grouped', !!e.target.value); };
    $('.shore').classList.toggle('grouped', !!by);
  }

  // ---------------------------------------------------------------- one utopia
  const conf = { high: 'Read in the book', medium: 'Our reading of the book, or taken from someone else\u2019s summary', low: 'Our guess; the book is not clear' };
  function cite(u, d) {
    const s = d.source && u.sources.find(x => x.id === d.source.ref); if (!s || s.access === 'own_words') return '';
    const from = u.kind === 'seed' ? u.id : u.forked_from, p = D.passages[from], words = p && p.passages[d.id];
    return `<p class="cite">${esc(d.source.where)}. ${esc(conf[d.confidence] || '')}.${words ? ` <a href="${p.text}#:~:text=${encodeURIComponent(words).replace(/-/g, '%2D')}" target="_blank" rel="noopener">Find the passage<span class="vh"> for ${esc(d.question)} (opens the book)</span></a>` : ''}</p>`;
  }
  const decisionHTML = (u, d, was) => `<div class="dec"><h4>${esc(d.question)}</h4><p>${esc(d.answer)}</p>${was ? `<p class="was"><b>Changed.</b> ${esc(was.by)} says: ${esc(was.text)}</p>` : ''}${cite(u, d)}</div>`;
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
    const quiet = seen.filter(x => !x.seen && !x.sign).map(x => PLAIN[x.slot].toLowerCase());
    page(nameOf(u), `
      ${given ? `<p class="sent"><b>${esc(u.authors.join(', ') || 'Someone')}</b> sent you their idea of a perfect society. <button class="btn quiet" id="keep">Save a copy</button></p>` : ''}
      <div class="visit"><div class="head-side"><h1>${esc(nameOf(u))}</h1><p class="by">${esc(source(u))}${parent ? `. Changed from <a href="${url(parent)}">${esc(nameOf(parent))}</a>` : ''}</p>
          <p class="summary">${esc(u.summary || tag(u))}</p>
          <p class="row"><a class="btn" href="#/role/${encodeURIComponent(u.id)}">Deal me a life here</a>
            ${saved ? `<a class="btn quiet" href="#/edit/${encodeURIComponent(u.id)}">Edit</a> <a class="btn quiet" href="#/yours/${encodeURIComponent(u.id)}">Share</a>` : `<a class="btn quiet" href="#/fork/${encodeURIComponent(u.id)}">Make my own version</a>`}
            <a class="btn quiet" href="#/compare/${encodeURIComponent(u.id)}${parent ? '/' + encodeURIComponent(parent.id) : ''}">Compare</a></p></div>
        <div class="map-side"><div class="map" id="map">${draw(u, `Drawn island of ${nameOf(u)}`)}</div><div id="read" class="read" aria-live="polite"></div>
          <div class="key"><h2>What you can see</h2><p class="hint">Tap the map or a line here to read the rule behind it.</p>
            <ul>${here.map(x => `<li><button data-see="${x.slot}" aria-expanded="false">${x.sign ? `Signpost: ${esc(PLAIN[x.slot].toLowerCase())}` : esc(M.cap(x.seen))}</button></li>`).join('')}</ul>
            ${here.some(x => x.sign) ? '<p class="hint">A signpost marks a rule that none of our drawings fits.</p>' : ''}
            ${quiet.length ? `<p class="hint">Left blank, because ${seed ? 'the book says' : 'the author said'} nothing about: ${esc(quiet.join(', '))}.</p>` : ''}</div></div>
        <div class="text-side">
          ${parent ? `<details class="fold" open><summary><h2>What is different from ${esc(nameOf(parent))}</h2></summary>${changesHTML(u, parent)}</details>` : ''}
          <h2>How it works</h2>
          ${seed ? '<p class="hint">Written by an AI, Claude, from the source named above. \u201cRead in the book\u201d means the AI found that passage and wrote the rule from it. No scholar has checked it yet.</p>' : ''}
          ${D.slots.map(s => { const x = u.slots[s.id] || {}; return x.status === 'stated'
            ? `<details class="area" id="a-${s.id}"${!seed && !u.forked_from ? ' open' : ''}><summary><b>${esc(PLAIN[s.id])}</b><span>${!seed && !u.forked_from && x.decisions.some(c => c.answer === x.stance) ? '' : esc(x.stance)}</span></summary>${x.decisions.map(c => decisionHTML(u, c, wasOf(c))).join('')}</details>`
            : `<div class="area empty" id="a-${s.id}"><b>${esc(PLAIN[s.id])}</b><span>${esc(x.status === 'unreviewed' ? 'Not checked yet. ' : '')}${esc(x.note || 'Says nothing.')}</span></div>`; }).join('')}
          ${u.roles.length ? `<h2>Who lives here</h2><ul class="people">${u.roles.map(r => `<li><b>${esc(r.name)}</b><p>${esc(r.situation)}</p>${lists(r)}</li>`).join('')}</ul>` : ''}
          <h2>What it needs to work</h2><p>${esc(tech)}. ${esc(t.note || '')}</p>
          ${u.constraints.assumptions.length ? `<ul class="plain">${u.constraints.assumptions.map(a => `<li>${esc(a.statement)}</li>`).join('')}</ul>` : ''}
          ${u.constraints.stress_events.length ? `<h2>When things go wrong</h2><dl>${u.constraints.stress_events.map(a => `<dt>${esc(a.event)}</dt><dd>${esc(a.response)}</dd>`).join('')}</dl>` : ''}
          ${u.open_questions.length ? `<details class="fold"><summary><h2>Doubts and gaps</h2></summary><ul class="plain">${u.open_questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>` : ''}
          ${u.sources.some(s => s.access !== 'own_words') ? `<details class="fold"><summary><h2>Sources</h2></summary><ul class="plain">${u.sources.filter(s => s.access !== 'own_words').map(s => `<li>${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}">${esc(s.title)}</a>` : esc(s.title)}, ${esc(s.author)}. ${esc({ read_in_full: 'Read in full.', read_in_part: 'Read in part.', via_secondary: 'Not read; known through another source.' }[s.access] || '')} ${esc(s.note || '')}</li>`).join('')}</ul></details>` : ''}
        </div></div>`);
    const show = slot => {
      const a = seen.find(x => x.slot === slot); if (!a || !(a.answer || a.sign)) return;
      $$('[data-see]').forEach(b => b.setAttribute('aria-expanded', b.dataset.see === slot));
      const lit = slot === 'membership_scale' ? 'settlement' : slot; $('#map').dataset.on = slot; $$('#map [data-slot]').forEach(g => g.classList.toggle('on', g.dataset.slot === lit));
      const first = a.answer ? a.answer.decision : (M.answer(u, M.question(slot)) || {}).decision, x = u.slots[slot];
      $('#read').innerHTML = `${first ? decisionHTML(u, first) : `<div class="dec"><h4>${esc(PLAIN[slot])}</h4><p>${esc(x.stance)}</p></div>`}<p><button class="link" data-area="${slot}">See all rules on ${esc(PLAIN[slot].toLowerCase())}</button></p>`;
      $('#read').scrollIntoView({ block: 'nearest' });
    };
    $('#map').onclick = e => { const g = e.target.closest('[data-slot]'); if (g) show(g.dataset.slot); };
    $$('[data-see]').forEach(b => (b.onclick = () => show(b.dataset.see)));
    $('#read').onclick = e => { const a = e.target.closest('[data-area]'); if (!a) return; const x = $('#a-' + a.dataset.area); x.open = true; x.scrollIntoView({ block: 'start' }); $('summary', x)?.focus({ preventScroll: true }); };
    if ($('#keep')) $('#keep').onclick = e => { store(u); e.target.replaceWith('Saved. You will find it under Saved.'); };
  }
  const lists = r => `<div class="ledger"><div><h4>Good for them</h4><ul>${r.gains.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div><div><h4>What it costs</h4><ul>${r.costs.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div></div>`;
  function lost() { page('Not found', `<h1>That island is not on this map</h1><p>Utopias people build are kept only in their own browser, so copying the address from the top of the page does not work. Ask whoever sent this to press Share and send you that link, or <a href="#/">go back to the islands</a>.</p>`); }

  // ---------------------------------------------------------------- dealt a life
  let dealt = null;
  function role(id) {
    const livable = r => r.gains.length + r.costs.length > 0, pool = (id ? [find(id)].filter(Boolean) : all()).map(u => ({ ...u, roles: u.roles.filter(livable) })).filter((u, i, a) => id || u.roles.length); if (!pool.length || !pool[0].roles.length) return id && find(id) ? page('Nobody here', `<h1>Nobody lives here yet</h1><p>Nobody has been described in enough detail to live a day in their shoes. ${get('mine', []).some(x => x.id === id) ? `<a href="#/edit/${encodeURIComponent(id)}/p0">Describe someone</a>.` : `<a href="${url(find(id))}">Go back</a>.`}</p>`) : lost();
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
        <p class="row">${left ? '<button class="btn" id="again">Deal me another life</button>' : ''} <a class="btn quiet" href="#/lives${id ? '/' + encodeURIComponent(id) : ''}">See my choices so far</a> <a class="btn quiet" href="${url(u)}">Read how it works</a></p>`;
      $('#choice h2').focus(); if ($('#again')) $('#again').onclick = () => role(id);
    };
  }
  function tally(id, done) {
    const lives = get('lives', {}), rows = all().concat(id && !all().some(u => u.id === id) ? [find(id)].filter(Boolean) : []).filter(u => !id || u.id === id).map(u => [u, u.roles.filter(r => u.id + '/' + r.id in lives)]).filter(x => x[1].length);
    page('Your choices', `<h1>${done ? 'You have been dealt every life here' : 'Your choices so far'}</h1>
      ${rows.length ? `<p>A society you would only join if you could pick your place in it is worth a second look.</p>
      <table class="tally"><thead><tr><th>Society</th><th>Would stay as</th><th>Would leave as</th></tr></thead><tbody>${rows.map(([u, rs]) => { const w = v => rs.filter(r => lives[u.id + '/' + r.id] === v).map(r => esc(r.name)).join(', ') || 'none yet'; return `<tr><th><a href="${url(u)}">${esc(nameOf(u))}</a></th><td>${w(true)}</td><td>${w(false)}</td></tr>`; }).join('')}</tbody></table>` : '<p>You have not been dealt a life yet.</p>'}
      <p class="row"><a class="btn" href="#/role">Deal me a life anywhere</a> ${rows.length ? '<button class="btn quiet" id="clear">Clear my choices</button>' : ''}</p>`);
    if ($('#clear')) $('#clear').onclick = () => { const old = get('lives', {}); set('lives', {}); dealt = null; tally(); undo('Choices cleared.', () => { set('lives', old); tally(); }); };
  }
  // Undo stays until the next page or message, and takes the focus, because the button that was pressed is gone.
  function undo(text, fn) { const e = $('#say'); say(text); clearTimeout(say.t); const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { fn(); say('Put back.'); }; e.append(' ', b); b.focus({ preventScroll: true }); }

  // ---------------------------------------------------------------- compare
  function compare(a, b) {
    const us = all(), A = find(a) || find('more-utopia'), B = (find(b) && find(b) !== A && find(b)) || M.closest(A, us)[0]?.utopia || us.find(u => u !== A), rows = M.compare(A, B), n = k => rows.filter(r => r.result === k).length;
    const pick = (id, cur, lab) => `<label class="vh" for="${id}">${lab}</label><select id="${id}">${(us.includes(cur) ? us : [...us, cur]).map(u => `<option value="${esc(u.id)}"${u === cur ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select>`;
    const cell = (u, x, q) => { const s = u.slots[q.slot], name = `<span class="who">${esc(nameOf(u))}</span>`;
      if (x) return `${name}<b>${x.value !== undefined ? esc(M.show(q, x.value)) : 'In their own words'}</b>${x.value !== undefined && x.decision.answer === M.show(q, x.value) + '.' ? '' : `<p>${esc(x.decision.answer)}</p>`}${cite(u, x.decision)}`;
      return s?.status === 'stated' ? `${name}<b>No direct answer</b><p>${esc(PLAIN[q.slot])}: ${esc(s.stance)}</p>` : `${name}<p>Says nothing about this.</p>`; };
    const kin = A.forked_from === B.id ? [A, B] : B.forked_from === A.id ? [B, A] : null, total = n('same') + n('different');
    page('Compare', `<h1>Compare two utopias</h1>
      <div class="pair heads"><div>${pick('ca', A, 'First utopia')}<div class="map">${draw(A)}</div></div><div>${pick('cb', B, 'Second utopia')}<div class="map">${draw(B)}</div></div></div>
      ${kin ? `<h2>What ${esc(nameOf(kin[0]))} changed</h2>${changesHTML(...kin)}<h2>On the shared questions</h2>` : ''}
      <p class="summary">${total ? `The same answer on ${n('same')} of the ${plural(total, 'question')} that can be matched.` : 'None of their answers can be matched directly.'}</p>
      <p>Every utopia is asked the same ${rows.length} questions. Where one answers in its own words, read both and judge for yourself; those are not counted.</p>
      <label class="check"><input type="checkbox" id="only"> Hide the ones that are the same</label>
      <div class="rows">${rows.map(r => `<section class="cmp ${r.result}"><h2>${esc(r.q.question)} <em>${{ same: 'Same', different: 'Different', words: 'Judge for yourself', unknown: 'Not enough said' }[r.result]}</em></h2><div class="pair"><div>${cell(A, r.a, r.q)}</div><div>${cell(B, r.b, r.q)}</div></div></section>`).join('')}</div>`);
    const go = e => { const id = e.target.id; history.replaceState(null, '', `#/compare/${encodeURIComponent($('#ca').value)}/${encodeURIComponent($('#cb').value)}`); compare($('#ca').value, $('#cb').value); $('#' + id).focus({ preventScroll: true }); };
    $('#ca').onchange = go; $('#cb').onchange = go; $('#only').onchange = e => $('.rows').classList.toggle('only', e.target.checked);
  }

  // ---------------------------------------------------------------- build
  const QS = D.slots.map(s => ({ id: s.id, name: PLAIN[s.id] }));
  const EXTRA = [{ id: 'p0', name: 'Someone ordinary' }, { id: 'p1', name: 'Someone doing well' }, { id: 'p2', name: 'Whoever has it hardest' }, { id: 'tech', name: 'Technology' }, { id: 'assume', name: 'What people are like' }, { id: 'trouble', name: 'When things go wrong' }];
  const STEPS = [...QS, { id: 'name', name: 'Name it' }, ...EXTRA];
  let draft = null;
  const keepDraft = () => set('draft', draft);
  const started = d => d && (d.name || d.forked_from || Object.values(d.slots).some(s => s.status === 'stated'));
  function start() {
    draft = get('draft', null);
    page('Build', `<h1>Build your own utopia</h1>
      ${started(draft) ? `<div class="resume"><p>You are working on <b>${esc(draft.name || 'one without a name yet')}</b>.</p><p class="row"><a class="btn" href="#/build/${get('step', QS[0].id)}">Carry on</a></p></div>` : ''}
      <div class="ways"><section><h2>Answer twelve questions</h2><p>Pick an answer to each, or use your own words. Your island is drawn as you go. Skip any you have no view on.</p><button class="btn" id="fresh">${started(draft) ? 'Start a new one' : 'Start'}</button></section>
      <section><h2>Change one that exists</h2><p>Begin with someone else\u2019s rules and change what you disagree with.</p><label for="base">Begin with</label> <select id="base">${all().map(u => `<option value="${esc(u.id)}">${esc(nameOf(u))}</option>`).join('')}</select><button class="btn" id="forkit">Change this one</button></section>
      <section><h2>Talk it through with your AI</h2><p>Give ChatGPT, Claude or another assistant our instructions. It interviews you, and you bring back what it writes.</p><a class="btn" href="#/ai">Get the instructions</a></section></div>`);
    $('#fresh').onclick = () => begin(M.blank(), QS[0].id); $('#forkit').onclick = () => (location.hash = '#/fork/' + encodeURIComponent($('#base').value));
  }
  function begin(d, step) {
    const old = get('draft', null), other = started(old) && old.id.slice(-4) !== d.id.slice(-4);
    if (other) store(M.finish(old).doc);
    draft = d; keepDraft(); location.replace('#/build/' + step);
    if (other) setTimeout(() => say(`${old.name || 'The one you were working on'} is safe under Saved.`), 60);
  }
  const likes = (q, v) => D.utopias.filter(u => M.answer(u, q)?.value === v);
  const stepLinks = at => `<details class="steps"><summary>All steps</summary><ul>${draft.forked_from ? '<li><a href="#/build/all">All the rules on one page</a></li>' : ''}${STEPS.map((s, i) => `<li><a href="#/build/${s.id}"${i === at ? ' aria-current="step"' : ''}>${esc(s.name)}</a></li>`).join('')}<li><a href="#/build/done">Your island</a></li></ul></details>`;
  function build(stepId, search) {
    draft = draft || get('draft', null); if (!draft) return start();
    set('step', stepId); if (stepId === 'done') return done(); if (stepId === 'all') return allRules(search || '');
    const at = Math.max(0, STEPS.findIndex(s => s.id === stepId)), st = STEPS[at], isSlot = at < QS.length, isExtra = at > QS.length;
    const next = isSlot ? STEPS[at + 1].id : isExtra && at < STEPS.length - 1 && st.id !== 'p2' ? STEPS[at + 1].id : 'done', prev = isExtra && (st.id === 'p0' || st.id === 'tech') ? 'done' : at ? STEPS[at - 1].id : null;
    page(st.name, `<div class="builder"><div class="map-side"><div class="map" id="map">${draw(draft, 'Your island so far')}</div><p class="hint" id="seen"></p></div>
      <form class="step" id="form" novalidate><div class="progress"><span>${isSlot ? `Question ${at + 1} of ${QS.length}` : st.id === 'name' ? 'Last step' : 'Extra detail, if you like'}</span>${stepLinks(at)}</div>
      <div id="body">${isSlot ? slotStep(st.id) : /^p\d$/.test(st.id) ? people(+st.id[1]) : { name: naming, tech, assume, trouble }[st.id]()}</div>
      <p class="row nav">${prev ? `<a class="btn quiet" href="#/build/${prev}">Back</a>` : ''}<button class="btn" type="submit">${next === 'done' ? 'See my island' : 'Next'}</button>${isExtra && next !== 'done' ? '<a class="btn quiet" href="#/build/done">Skip the rest</a>' : ''}</p></form></div>`);
    $('#form').onsubmit = e => { e.preventDefault(); if (isSlot && !takeRule(st.id)) return; location.hash = '#/build/' + next; };
    if (isSlot) $('#form').addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a && !takeRule(st.id)) e.preventDefault(); });
    const redraw = () => { keepDraft(); $('#map').innerHTML = draw(draft, 'Your island so far'); if (isSlot) { const s = Island.describe(draft).find(x => x.slot === st.id); $('#seen').textContent = s?.seen ? `On your island: ${s.seen}.` : s?.sign ? 'On your island: a signpost with your words.' : s ? '' : 'This one is not drawn on the island.'; } };
    redraw();
    if (isSlot) wireSlot(st.id, redraw); else if (/^p\d$/.test(st.id)) wirePeople(redraw, st.id); else if (st.id === 'name') wireName(redraw); else wireExtra(redraw);
  }

  // One question. The words box sits right under the options it explains, and never loses what was typed.
  function questionHTML(q, main) {
    const cur = M.answer(draft, q), id = q.id, v = cur?.value, typed = cur && (v === undefined || cur.decision.answer !== M.show(q, v) + '.') ? cur.decision.answer : '';
    const T = main ? 'h1' : 'h2';
    const opts = q.options ? q.options.map((o, i) => { const l = likes(q, o); return `<label class="opt"><input type="radio" name="${id}" value="${i}"${v === o ? ' checked' : ''}><span><b>${esc(M.cap(o))}</b>${l.length ? `<small> as in ${esc(nameOf(l[0]))}</small>` : ''}</span></label>`; }).join('')
      : `<label class="opt"><input type="radio" name="${id}" value="n"${v !== undefined ? ' checked' : ''}><span><b>About <output>${v ?? 6}</output> hours</b><small> ${likes2(q)}</small></span></label><input type="range" aria-label="Hours in a working day" min="${q.min}" max="${q.max}" step="0.5" value="${v ?? 6}">`;
    return `<fieldset class="ask" data-q="${id}"><legend><${T}>${esc(q.question)}</${T}></legend>${opts}
      <label class="opt"><input type="radio" name="${id}" value="words"${cur && v === undefined ? ' checked' : ''}><span><b>Something else</b><small> say it in your own words</small></span></label>
      <label class="opt none"><input type="radio" name="${id}" value=""${cur ? '' : ' checked'}><span><b>No view</b></span></label>
      <div class="words"${cur ? '' : ' hidden'}><label for="w-${id}">In your own words${cur && v === undefined ? '' : ' (optional)'}</label><textarea id="w-${id}" rows="2" maxlength="600" placeholder="${esc(example(q, v))}">${esc(typed)}</textarea></div></fieldset>`;
  }
  const likes2 = q => { const u = D.utopias.filter(x => M.answer(x, q)?.value !== undefined).map(x => `${nameOf(x)}: ${M.answer(x, q).value}`); return esc(u.join(', ')); };
  const example = (q, v) => { const pa = parentOf(draft), u = (pa && M.answer(pa, q)?.value === v && pa) || likes(q, v)[0]; return u && v !== undefined ? `Such as, from ${nameOf(u)}: ${M.answer(u, q).decision.answer.split(/(?<=\.) /).slice(0, 2).join(' ')}` : 'Such as who decides, what the limits are, or what happens to people who disagree.'; };
  function slotStep(slot) {
    const qs = M.inSlot(slot), rest = (draft.slots[slot].decisions || []).filter(d => !qs.some(q => q.question === d.question)), s = draft.slots[slot];
    return `${qs.map((q, i) => questionHTML(q, i === 0)).join('')}
      <details class="more"${rest.length ? ' open' : ''}><summary>${rest.length ? `${plural(rest.length, 'more rule')} about ${esc(PLAIN[slot].toLowerCase())}` : 'Add a rule of your own'}</summary><div id="rest">${rest.map(ruleHTML).join('')}</div>
        <div class="add"><label for="nq">A question your rule answers</label><input id="nq" placeholder="Such as: What happens to someone who breaks this?"><label for="na">Your answer</label><textarea id="na" rows="2"></textarea><button type="button" class="btn quiet" id="addrule">Add this rule</button></div>
        ${s.status === 'stated' && (rest.length || draft.forked_from) ? `<label for="st">One line that sums up this area</label><textarea id="st" rows="2" maxlength="200">${esc(s.stance)}</textarea>` : ''}</details>`;
  }
  function ruleHTML(d) {
    const p = d.parameter, m = p?.domain, id = esc(d.id), whole = Number.isInteger(p?.value);
    const ctl = !p ? '' : m.options ? `<label for="v-${id}">Setting</label><select id="v-${id}" data-val="${id}">${m.options.map((o, i) => `<option value="${i}"${o === p.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
      : `<label for="v-${id}">${esc(M.cap(p.unit || 'Amount'))}: <output>${esc(p.value)}</output></label><input type="range" id="v-${id}" data-val="${id}" min="${esc(m.min)}" max="${esc(m.max)}" step="${whole ? 1 : 0.25}" value="${esc(p.value)}"><span class="ends"><span>${esc(m.min)}</span><span>${esc(m.max)}</span></span>`;
    return `<div class="rule" data-rule="${id}"><h3>${esc(d.question)}</h3>${ctl}<label for="t-${id}">What it says</label><textarea id="t-${id}" data-text="${id}" rows="3">${esc(d.answer)}</textarea><button type="button" class="link" data-drop="${id}">Remove<span class="vh"> the rule: ${esc(d.question)}</span></button></div>`;
  }
  // A rule typed but not added is added on the way out. Half a rule stops and says what is missing.
  function takeRule(slot) {
    const q = $('#nq')?.value.trim(), a = $('#na')?.value.trim(); if (!q && !a) return true;
    if (q && a) { M.addDecision(draft, slot, q, a); keepDraft(); $('#nq').value = $('#na').value = ''; return true; }
    say(q ? 'Your new rule needs an answer. Write one, or clear the question.' : 'Your new rule needs a question. Write one, or clear the answer.'); $('.more').open = true; $(q ? '#na' : '#nq').focus(); return false;
  }
  function wireSlot(slot, redraw) {
    $$('.ask').forEach(box => {
      const q = M.shared.find(x => x.id === box.dataset.q), w = $('textarea', box), slide = $('input[type=range]', box), was = M.answer(draft, q); let inherited = was && !was.decision.id.startsWith('my-') && draft.forked_from ? was.decision.answer : null;
      const pick = e => {
        const r = $('input[type=radio]:checked', box).value;
        if (e?.target.type === 'radio' && inherited !== null && w.value === inherited) { w.value = ''; inherited = null; } // the original's sentence described the original's answer
        $('.words', box).hidden = r === ''; $('label', $('.words', box)).textContent = 'In your own words' + (r === 'words' ? '' : ' (optional)'); w.placeholder = example(q, q.options && r !== 'words' ? q.options[+r] : undefined);
        M.setAnswer(draft, q, r === '' ? null : r === 'words' ? 'words' : q.options ? +r : +slide.value, w.value); redraw(); if (e?.target.type === 'radio' && r === 'words') w.focus();
        if (e?.type === 'change') warn(slot, q.question, box);
      };
      $$('input[type=radio]', box).forEach(i => (i.onchange = pick)); w.oninput = pick;
      if (slide) { slide.oninput = () => { $('output', box).textContent = slide.value; $('input[value=n]', box).checked = true; if (inherited !== null) { w.value = ''; inherited = null; } pick(); }; slide.onchange = () => warn(slot, q.question, box); }
    });
    const box = $('.more');
    box.oninput = e => {
      const { val, text } = e.target.dataset, ds = draft.slots[slot].decisions || [];
      if (val) { const d = ds.find(x => x.id === val), m = d.parameter.domain, v = m.options ? m.options[+e.target.value] : +e.target.value; M.editDecision(draft, slot, val, { value: v }); const r = e.target.closest('.rule'); if ($('output', r)) $('output', r).textContent = v; $('textarea', r).value = draft.slots[slot].decisions.find(x => x.id === val).answer; redraw(); }
      if (text) { M.editDecision(draft, slot, text, { answer: e.target.value }); redraw(); }
      if (e.target.id === 'st' && e.target.value.trim()) { draft.slots[slot].stance = e.target.value; keepDraft(); }
    };
    box.onchange = e => { if (e.target.dataset.val) { const r = e.target.closest('.rule'); warn(slot, $('h3', r).textContent, r); } };
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.drop) { const before = M.clone(draft), gone = draft.slots[slot].decisions.find(d => d.id === b.dataset.drop), r = b.closest('.rule'); M.removeDecision(draft, slot, gone.id); r.innerHTML = '<p>Rule removed.</p>'; redraw(); echo(gone, r); undo('Rule removed.', () => { draft = before; keepDraft(); build(slot); }); }
      if (b.id === 'addrule') { const q = $('#nq').value.trim(), a = $('#na').value.trim(); if (!q || !a) return void takeRule(slot) || (!q && !a && (say('Write a question and an answer first.'), $('#nq').focus())); if (takeRule(slot)) { const d = draft.slots[slot].decisions.at(-1); $('#rest').insertAdjacentHTML('beforeend', ruleHTML(d)); $('#rest').lastElementChild.scrollIntoView({ block: 'nearest' }); redraw(); say('Rule added.'); } }
    };
  }
  // After a change to a version of someone else's utopia, point at lines that may now contradict it.
  function warn(slot, question, near) { const d = (draft.slots[slot].decisions || []).find(x => x.question === question); echo(d || { id: '', question }, near); }
  function echo(rule, near) {
    $('.echo', near.parentElement)?.remove(); if (!draft.forked_from) return; const e = M.echoes(draft, rule).slice(0, 2); if (!e.length) return;
    near.insertAdjacentHTML('afterend', `<p class="echo">This may leave other lines out of date. ${e.map(x => `<a href="#/build/all/${encodeURIComponent(x.stem)}">${plural(x.hits, 'other line')} ${x.hits === 1 ? 'uses' : 'use'} \u201c${esc(x.stem)}\u201d</a>`).join(', ')}.</p>`);
  }

  // Every line of the draft on one page, with a search. A version of someone else's utopia starts here.
  function allRules(search) {
    const parent = parentOf(draft);
    page('All the rules', `<h1>${parent ? `Your version of ${esc(nameOf(parent))}` : 'All your rules'}</h1><p>${parent ? 'This starts as an exact copy. Change or remove whatever you disagree with; the original stays as it is.' : 'Change or remove anything here.'} To see how a change looks on the island, open its question.</p>
      <div class="find"><label for="q">Find a word</label><input id="q" type="search" value="${esc(search)}" placeholder="Such as: ${parent && parent.id === 'more-utopia' ? 'slave' : 'work'}"><span id="count" role="status"></span></div>
      <div id="lines"></div><p class="row nav"><a class="btn" href="#/build/${draft.name ? 'done' : 'name'}">${draft.name ? 'See my island' : 'Name my version'}</a> <a class="btn quiet" href="#/build/${QS[0].id}">Go question by question</a></p>`);
    const where = l => (l.kind === 'rule' ? PLAIN[l.slot] : l.kind === 'role' ? 'People' : l.kind === 'event' ? 'When things go wrong' : 'What it assumes');
    const list = () => {
      const w = $('#q').value.trim().toLowerCase(), ls = M.lines(draft), hit = ls.filter(l => !w || (l.head + ' ' + l.text).toLowerCase().includes(w)); $('#count').textContent = w ? `${plural(hit.length, 'line')} of ${ls.length}` : plural(ls.length, 'line');
      let last = ''; $('#lines').innerHTML = hit.map(l => { const h = where(l) !== last ? `<h2>${esc((last = where(l)))}</h2>` : ''; const mark = t => (w ? esc(t).replace(new RegExp(esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark>$&</mark>') : esc(t));
        return `${h}<div class="line" data-k="${l.kind}" data-id="${esc(l.id)}" data-slot="${l.slot || ''}"><div><b>${mark(l.head)}</b><p>${mark(l.text)}</p></div><p class="row"><button class="btn quiet" data-do="edit">Change<span class="vh">: ${esc(l.head)}</span></button><button class="btn quiet" data-do="drop">Remove<span class="vh">: ${esc(l.head)}</span></button></p></div>`; }).join('') || '<p>No line uses that word.</p>';
    };
    list(); $('#q').oninput = list;
    $('#lines').onclick = e => {
      const b = e.target.closest('[data-do]'); if (!b) return; const row = b.closest('.line'), { k, id, slot } = row.dataset, C = draft.constraints, arr = { role: draft.roles, assumption: C.assumptions, event: C.stress_events }[k], i = arr ? arr.findIndex(x => x.id === id) : -1;
      if (b.dataset.do === 'drop') { const before = M.clone(draft); if (k === 'rule') M.removeDecision(draft, slot, id); else arr.splice(i, 1); keepDraft(); list(); undo('Removed.', () => { draft = before; keepDraft(); list(); }); return; }
      const x = k === 'rule' ? draft.slots[slot].decisions.find(d => d.id === id) : arr[i], q = k === 'rule' && M.shared.find(s => s.question === x.question);
      if (q || (k === 'rule' && x.parameter)) return void (location.hash = '#/build/' + slot);
      const f = { rule: [['answer', 'What it says']], assumption: [['statement', 'What must be true about people']], event: [['event', 'What goes wrong'], ['response', 'What happens then']], role: [['name', 'Who they are'], ['situation', 'How they live'], ['gains', 'What is good about it, one per line'], ['costs', 'What it costs them, one per line']] }[k];
      row.innerHTML = `<form class="edit">${k === 'rule' ? `<b>${esc(x.question)}</b>` : ''}${f.map(([n, l]) => `<label for="e-${n}">${l}</label><textarea id="e-${n}" name="${n}" rows="${n === 'name' || n === 'event' ? 1 : 3}">${esc([].concat(x[n]).join('\n'))}</textarea>`).join('')}<p class="row"><button class="btn">Save this line</button><button type="button" class="btn quiet" data-no>Cancel</button></p></form>`;
      $('textarea', row).focus(); $('[data-no]', row).onclick = list;
      $('form', row).onsubmit = ev => { ev.preventDefault(); const v = Object.fromEntries(f.map(([n]) => [n, n === 'gains' || n === 'costs' ? ev.target[n].value.split('\n').filter(z => z.trim()) : ev.target[n].value.trim()]));
        if (k === 'rule') M.editDecision(draft, slot, id, v); else { Object.assign(x, v); if (k !== 'role') x.source = { ref: 'me', where: 'Stated by the author' }; } keepDraft(); list(); say('Line saved.'); };
    };
  }

  // Optional extras: people, technology, assumptions, trouble.
  const LIVES = [['Who is someone ordinary there?', 'Picture an average life, not the best one. Visitors can be dealt this life.'], ['Who does well there?', 'Someone your utopia suits.'], ['Who has it hardest there?', 'Every society has someone. Who pays for what makes yours good?']];
  const READY = [[['Nurse', 'Works shifts in the hospital nearest home.'], ['Parent of small children', 'Has two children under five and a job.'], ['Builder', 'Puts up and mends houses.'], ['Farm worker', 'Grows the food others eat.']], [['Young person starting out', 'Eighteen, healthy, and free to choose.'], ['Retired teacher', 'Seventy, well known, and no longer working.'], ['Artist', 'Makes things nobody strictly needs.'], ['Organiser', 'Good at meetings and at getting people to agree.']], [['Someone too ill to work', 'Needs help every day and cannot give much back.'], ['Newcomer', 'Arrived last month and knows nobody.'], ['Someone who disagrees', 'Thinks the main rule here is wrong and says so.'], ['Someone with a dirty job', 'Does the work nobody else wants.']]];
  const newRole = () => { let n = 1; while (draft.roles.some(r => r.id === 'role-' + n)) n++; return { id: 'role-' + n, name: '', situation: '', gains: [], costs: [] }; };
  const BRIEF = { 'shared-membership-scale': 'Community size', 'shared-settlement': 'Where people live', 'shared-property': 'Who owns the land', 'shared-homes': 'Getting a home', 'shared-allocation': 'Goods', 'shared-public-finance': 'Shared things are paid for by', 'shared-work': 'Having to work', 'shared-hours': 'Working day', 'shared-governance': 'Who makes the rules', 'shared-kinship-care': 'Who raises children', 'shared-care': 'Care when sick or old', 'shared-education-knowledge': 'What may be taught or said', 'shared-nature': 'Wild land', 'shared-mobility-outside': 'Travelling or leaving', 'shared-meaning-culture': 'What people may believe' };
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

  function closeHTML(doc) {
    const c = M.closest(doc), parent = parentOf(doc); if (!c.length) return `<p>Pick a listed answer to at least four questions to see which utopias are closest to yours.</p>`;
    const words = M.shared.filter(q => { const a = M.answer(doc, q); return a && a.value === undefined; }).length;
    const li = x => `<li><a class="isle mini" href="#/compare/${encodeURIComponent(doc.id)}/${encodeURIComponent(x.utopia.id)}">${draw(x.utopia)}<b>${esc(nameOf(x.utopia))}</b><span>same on ${x.same} of ${x.both}${parent === x.utopia ? ', and where yours began' : ''}</span></a></li>`, far = c[c.length - 1];
    return `<ul class="sea near">${c.slice(0, 3).map(li).join('')}</ul><p class="hint">Out of the ${M.shared.length} shared questions, counting only those you and the book both answer.${words ? ` ${plural(words, 'answer')} you gave in your own words ${words === 1 ? 'is' : 'are'} not counted.` : ''}${c.length > 3 ? ` Furthest from yours: <a href="#/compare/${encodeURIComponent(doc.id)}/${encodeURIComponent(far.utopia.id)}">${esc(nameOf(far.utopia))}</a>, the same on ${far.same} of ${far.both}.` : ''}</p>`;
  }
  const done = () => { const { doc, gaps } = M.finish(draft); store(doc); island(doc, gaps); };
  function yours(id) { const u = get('mine', []).find(x => x.id === id); if (!u) return lost(); island(u, M.finish(u).gaps); }
  // The page for an island of your own: share it first, then see what it is close to, then add to it.
  function island(doc, gaps) {
    const e = encodeURIComponent(doc.id), errs = gaps.length ? [] : check(doc), at = step => `#/edit/${e}/${step}`, named = !gaps.some(g => g.step === 'name');
    page(nameOf(doc), `<div class="visit"><div class="map-side"><div class="map">${draw(doc, 'Your island')}</div></div><div class="text-side"><h1>${esc(doc.name || 'Your island')}</h1><p class="summary">${esc(doc.summary || tag(doc))}</p>
      <p class="row"><button class="btn" data-share="link">${navigator.share ? 'Share it' : 'Copy a link to share'}</button> <a class="btn quiet" href="${url(doc)}">Go ashore</a> <a class="btn quiet" href="${at(doc.forked_from ? 'all' : QS[0].id)}">Edit</a></p><div id="manual"></div>
      <p class="hint">Saved in this browser. The link holds the whole utopia, so anyone who has it can open it. Nothing is uploaded.${PREVIEW ? ' Links start working once the site is public.' : ''}${named ? '' : ` It has no ${doc.name ? 'description or author' : 'name'} yet. <a href="${at('name')}">Add it</a>.`}</p>
      <h2>Closest to yours</h2>${closeHTML(doc)}
      <h2>Add more, if you like</h2><ul class="plain"><li><a href="${at('p0')}">Say who lives there</a>, so visitors can be dealt a life in it${doc.roles.length ? ` (${doc.roles.length} so far)` : ''}</li><li><a href="${at('tech')}">Say what it needs to work</a>, and what happens when things go wrong</li></ul>
      <details class="fold"><summary><h2>Put it in the public collection</h2></summary><p>The collection is the set of islands on the front page. Adding yours means sending it to GitHub, a site where the collection is kept. You need a free account there, and what you send is public at once. Someone then reviews it before it appears here. The terms for others reusing it have not been decided yet.</p>
        ${gaps.length ? `<p>It needs a little more first:</p><ul class="plain">${gaps.map(g => `<li><a href="${at(g.step)}">${esc(g.text)}</a></li>`).join('')}</ul>` : errs.length ? problems(errs) : '<p class="row"><button class="btn quiet" data-share="public">Send it to GitHub</button></p>'}</details>
      <p><button class="link" data-share="file">Download it as a file</button></p></div></div>`);
    wireShare(doc);
  }
  const problems = errs => `<ul>${errs.slice(0, 20).map(e => `<li>${e.path.length ? `<b>${esc(e.path.join(' / '))}</b> ` : ''}${esc(e.message)}</li>`).join('')}</ul>${errs.length > 20 ? `<p>And ${errs.length - 20} more.</p>` : ''}`;
  async function copy(text, okMsg, box) {
    try { await navigator.clipboard.writeText(text); say(okMsg); return true; } catch { box.innerHTML = '<label for="mc">Your browser blocked copying. Select all of this and copy it:</label><textarea id="mc" rows="4" readonly></textarea>'; $('#mc').value = text; $('#mc').focus(); $('#mc').select(); return false; }
  }
  const linkTo = async doc => location.href.split('#')[0] + '#/s/' + (await M.pack(doc));
  async function shareLink(doc, box) {
    const link = await linkTo(doc);
    if (navigator.share) try { return await navigator.share({ title: nameOf(doc), text: `${nameOf(doc)}: my idea of a perfect society`, url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    copy(link, 'Link copied. Paste it into a message.', box);
  }
  function wireShare(doc) {
    $$('[data-share]').forEach(b => (b.onclick = async () => {
      const text = JSON.stringify(doc, null, 2) + '\n', k = b.dataset.share;
      if (k === 'link') shareLink(doc, $('#manual'));
      if (k === 'file') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = doc.id + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); say('Download started.'); }
      if (k === 'public') {
        const at = `${REPO}/new/main?filename=${encodeURIComponent(`utopias/${doc.id}/utopia.json`)}`, full = at + '&value=' + encodeURIComponent(JSON.stringify(doc));
        if (full.length < 7500) window.open(full, '_blank', 'noopener');
        else if (await copy(text, 'Copied. Paste it into the big box on the GitHub page.', $('#manual'))) window.open(at, '_blank', 'noopener');
      }
    }));
  }
  function edit(id, step) { const u = get('mine', []).find(x => x.id === id); if (!u) return lost(); const d = get('draft', null); begin(d && d.id.slice(-4) === u.id.slice(-4) && JSON.stringify(M.finish(d).doc) === JSON.stringify(u) ? d : M.clone(u), step || (u.forked_from ? 'all' : QS[0].id)); }

  // ---------------------------------------------------------------- with an AI
  function ai(id) {
    const d = get('draft', null), base = id && find(id);
    page('Use your AI', `<h1>Build it with your AI</h1><p class="lede">Works with ChatGPT, Claude, Gemini or any other chat assistant. You need no account here.</p>
      <div class="how"><div><h2>1. Copy the instructions</h2><label for="from">Begin with</label> <select id="from"><option value="">nothing, a new utopia</option>${started(d) ? '<option value="*draft">the one I am working on</option>' : ''}${all().map(u => `<option value="${esc(u.id)}"${u === base ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select>
        <p class="row"><button class="btn" id="cp">Copy instructions</button></p><div id="manual"></div><details><summary>Read them first</summary><pre id="pv" tabindex="0"></pre></details>
      <h2>2. Paste them into a new chat</h2><p>Your AI asks about twenty questions, one at a time. Then it writes a long block that looks like computer code. That is right. Use the copy button on that block.</p></div>
      <div><h2>3. Paste what it wrote here</h2><div id="res" tabindex="-1"></div><label for="back">You can paste the whole reply</label><textarea id="back" rows="7" spellcheck="false">${esc(get('pasted', ''))}</textarea><p class="row"><button class="btn" id="open">Open my utopia</button></p></div></div>`);
    const text = () => { const v = $('#from').value; return v ? M.prompt(v === '*draft' ? M.finish(d).doc : M.finish(M.fork(find(v))).doc, 'change') : M.prompt(); };
    const upd = () => ($('#pv').textContent = text()); upd(); $('#from').onchange = upd; $('#back').oninput = e => set('pasted', e.target.value.slice(0, 2e5));
    $('#cp').onclick = () => copy(text(), 'Instructions copied. Now paste them into a chat.', $('#manual'));
    const tell = (html, fixes) => {
      const box = $('#res'); box.innerHTML = `<div class="gaps">${html}${fixes ? '<p class="row"><button class="btn" id="fix">Copy a message for my AI</button></p><div id="manual2"></div>' : ''}</div>`;
      if (fixes) $('#fix').onclick = () => copy(fixes, 'Copied. Paste it into the same chat.', $('#manual2')); box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' });
    };
    $('#open').onclick = () => {
      const v = $('#back').value.trim(); if (!v) return tell('<p>The box below is empty. Paste your AI\u2019s reply into it first.</p>');
      let doc; try { doc = M.readJSON(v); } catch (e) { return tell(`<p>${esc(e.message)}</p>`, { cut: 'Your last message was cut off before the end of the JSON block. Send the whole block again from the start, with nothing after it.', broken: 'The JSON block you sent is not valid JSON. Check it and send the whole block again, with nothing after it.', none: 'Now write everything we decided as one JSON code block in the format from my first message, with nothing after it.' }[e.code]); }
      const errs = check(doc); if (doc.kind === 'seed') errs.push({ path: ['kind'], message: 'should be "personal"' });
      if (D.utopias.some(u => u.id === doc.id)) errs.push({ path: ['id'], message: 'is already used by a utopia in the collection' });
      if (errs.length) return tell(`<p><b>Almost there.</b> Your AI made ${plural(errs.length, 'mistake')} in how it wrote this down. Your ideas are fine, and you do not need to fix anything yourself. Send your AI the message below, then paste its new reply here.</p><details><summary>See the ${errs.length === 1 ? 'mistake' : 'mistakes'}</summary>${problems(errs)}</details>`, 'The website found these problems in the JSON. Fix them without changing what I decided, and send the whole JSON block again:\n' + errs.map(e => `- ${e.path.join('/') || 'the whole block'}: ${e.message}`).join('\n'));
      set('pasted', ''); store(doc); say('Saved in this browser.'); location.hash = '#/yours/' + encodeURIComponent(doc.id);
    };
  }

  // ---------------------------------------------------------------- saved
  function saved() {
    const mine = get('mine', []);
    page('Saved', `<h1>Saved in this browser</h1>${canStore ? '' : '<p class="bad">This browser blocks saving, so these disappear when you close the page. Download anything you want to keep.</p>'}
      ${mine.length ? `<ul class="sea">${mine.map(u => `<li><a class="isle" href="#/yours/${encodeURIComponent(u.id)}">${draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(tag(u))}</span></a><p><button class="link" data-send="${esc(u.id)}">Share<span class="vh"> ${esc(nameOf(u))}</span></button> <a href="#/edit/${encodeURIComponent(u.id)}">Edit<span class="vh"> ${esc(nameOf(u))}</span></a> <button class="link" data-del="${esc(u.id)}">Delete<span class="vh"> ${esc(nameOf(u))}</span></button></p></li>`).join('')}</ul>` : '<p>Nothing yet. <a href="#/build">Build a utopia</a>, or open one someone sent you and save a copy.</p>'}
      <div id="manual"></div><h2>Open a file</h2><label for="file">A utopia file you downloaded or were sent</label><input type="file" id="file" accept=".json,application/json"><div id="res"></div>
      <p class="hint">These are kept only on this device. Clearing your browser data removes them.</p>`);
    $$('[data-send]').forEach(b => (b.onclick = () => shareLink(find(b.dataset.send), $('#manual'))));
    $$('[data-del]').forEach(b => (b.onclick = () => { const old = get('mine', []), dr = get('draft', null); set('mine', old.filter(u => u.id !== b.dataset.del)); if (dr && dr.id.slice(-4) === b.dataset.del.slice(-4)) { set('draft', null); draft = null; } saved(); undo('Deleted.', () => { set('mine', old); set('draft', dr); draft = dr; saved(); }); }));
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
