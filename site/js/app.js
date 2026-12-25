(function () {
  const D = window.YT_DATA; D.utopias.sort((a, b) => a.sources[0].year - b.sources[0].year); const M = window.Model, PREVIEW = !!window.YT_PREVIEW, REPO = 'https://github.com/uncomposed/you-topia';
  M.init(D); Island.setQuestions(D.shared.questions);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), SLOT = Object.fromEntries(D.slots.map(s => [s.id, s]));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
  const say = t => { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 4500); };

  // Saved things stay in this browser. If storage is blocked, they last until the page closes.
  const mem = {}; let canStore = true;
  try { localStorage.setItem('yt-test', '1'); localStorage.removeItem('yt-test'); } catch { canStore = false; }
  const get = (k, d) => { if (k in mem) return mem[k]; if (canStore) try { const v = localStorage.getItem('yt-' + k); if (v != null) return (mem[k] = JSON.parse(v)); } catch { /* unreadable: use the default */ } return (mem[k] = d); };
  const set = (k, v) => { mem[k] = v; if (canStore) try { localStorage.setItem('yt-' + k, JSON.stringify(v)); } catch { say('This browser is out of space, so this will be lost when you close the page.'); } };

  let shared = null; // a utopia opened from a link
  const all = () => [...D.utopias, ...get('mine', [])];
  const find = id => all().find(u => u.id === id) || (shared && shared.id === id ? shared : null);
  const nameOf = u => u.name || 'Unnamed utopia';
  const draw = (u, label) => Island.draw(u, { seed: M.seedOf(u), label });
  const source = u => { if (u.kind !== 'seed') return `by ${u.authors.join(', ') || 'someone who gave no name'}`; const s = u.sources[0]; return `${s.author}, ${s.title.replace(/ \(.*/, '')}, ${s.year < 0 ? `about ${-s.year} BC` : s.year}`; };
  const url = u => '#/u/' + encodeURIComponent(u.id);

  // ---------------------------------------------------------------- explore
  function home() {
    const mine = get('mine', []), by = get('group', '');
    const card = u => `<li><a class="isle" href="${url(u)}">${draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(source(u))}</span></a></li>`;
    const groups = () => {
      const s = $('#group') ? $('#group').value : by; if (!s) return `<ul class="sea">${all().map(card).join('')}</ul>`;
      const q = M.question(s), sets = [...q.options.map(o => [M.cap(o), all().filter(u => M.sharedIn(u, s)?.parameter.value === o)]), ['Does not say', all().filter(u => !M.sharedIn(u, s))]];
      return sets.filter(x => x[1].length).map(([o, us]) => `<section class="group"><h2>${esc(o)}</h2><ul class="sea">${us.map(card).join('')}</ul></section>`).join('');
    };
    page('Explore', `
      <div class="shore"><div class="lead"><h1>What would your perfect society look like?</h1>
        <p>Each island is one answer, drawn from a book or by a visitor. Go ashore, get dealt a life there, and see if you would stay.</p>
        <p class="row"><a class="btn" href="#/build">Build your own</a> <a class="btn quiet" href="#/role">Deal me a life</a></p>
      <div class="sorter"><label for="group">Group the islands by</label>
        <select id="group"><option value="">nothing</option>${D.shared.questions.map(q => `<option value="${q.slot}"${q.slot === by ? ' selected' : ''}>${esc(q.question)}</option>`).join('')}</select></div></div>
      <div id="sea">${groups()}</div></div>${mine.length ? '' : '<p class="note">Utopias you build show up here too.</p>'}`);
    $('#group').onchange = e => { set('group', e.target.value); $('#sea').innerHTML = groups(); $('.shore').classList.toggle('grouped', !!e.target.value); };
    $('.shore').classList.toggle('grouped', !!by);
  }

  // ---------------------------------------------------------------- one utopia
  const conf = { high: 'Checked in the source', medium: 'From someone else\u2019s summary, or our reading of the text', low: 'Our inference; the source is not clear' };
  function decisionHTML(u, d) {
    const s = d.source && u.sources.find(x => x.id === d.source.ref), seed = s && s.access !== 'own_words';
    return `<div class="dec"><h4>${esc(d.question)}</h4><p>${esc(d.answer)}</p>${seed ? `<p class="cite">${esc(d.source.where)}. ${esc(conf[d.confidence] || '')}.</p>` : ''}</div>`;
  }
  function utopia(id) {
    const u = find(id); if (!u) return lost();
    const seen = Island.describe(u), here = seen.filter(x => x.seen), mine = get('mine', []).some(x => x.id === u.id);
    const from = u.forked_from && find(u.forked_from), t = u.constraints.tech;
    const tech = { era: `Technology of ${t.value.replace(/^-(\d+)$/, '$1 BC')}`, demonstrated: `Only what exists by ${t.value}`, unlimited: 'Any technology at all' }[t.mode] || 'Not chosen yet';
    page(nameOf(u), `
      <div class="visit"><div class="head-side"><h1>${esc(nameOf(u))}</h1><p class="by">${esc(source(u))}${from ? `. Changed from <a href="${url(from)}">${esc(nameOf(from))}</a>` : ''}</p></div>
        <div class="map-side"><div class="map" id="map">${draw(u, `Drawn island of ${nameOf(u)}`)}</div>
          <div class="key"><h2>What you can see</h2><p class="hint" id="hint">Tap the map or a line below to read the rule behind it.</p>
            <ul>${here.map(x => `<li><button data-see="${x.slot}" aria-expanded="false">${esc(M.cap(x.seen))}</button></li>`).join('')}</ul>
            ${here.length < seen.length ? `<p class="hint">Not drawn, because ${u.kind === 'seed' ? 'the source gives no clear answer' : 'the author gave no view'}: ${esc(seen.filter(x => !x.answer).map(x => SLOT[x.slot].name.toLowerCase()).join(', ') || 'nothing')}.</p>` : ''}
            <div id="read" class="read" aria-live="polite"></div></div></div>
        <div class="text-side"><p class="summary">${esc(u.summary)}</p>
          <p class="row"><a class="btn" href="#/role/${encodeURIComponent(u.id)}">Deal me a life here</a>
            <a class="btn quiet" href="#/fork/${encodeURIComponent(u.id)}">Make my own version</a>
            <a class="btn quiet" href="#/compare/${encodeURIComponent(u.id)}">Compare</a>
            ${mine ? `<a class="btn quiet" href="#/edit/${encodeURIComponent(u.id)}">Edit</a>` : u === shared ? '<button class="btn quiet" id="keep">Save a copy</button>' : ''}</p>
          <h2>How it works</h2>
          ${D.slots.map(s => { const x = u.slots[s.id] || {}; return x.status === 'stated'
            ? `<details class="area" id="a-${s.id}"><summary><b>${esc(s.name)}</b><span>${esc(x.stance)}</span></summary>${x.decisions.map(d => decisionHTML(u, d)).join('')}</details>`
            : `<div class="area empty" id="a-${s.id}"><b>${esc(s.name)}</b><span>${esc(x.status === 'unreviewed' ? 'Not checked yet. ' : 'Says nothing. ')}${esc(x.note || '')}</span></div>`; }).join('')}
          <h2>Who lives here</h2>
          <ul class="people">${u.roles.map(r => `<li><b>${esc(r.name)}</b><p>${esc(r.situation)}</p>${lists(r)}</li>`).join('') || '<li>Nobody described yet.</li>'}</ul>
          <h2>What it needs to work</h2><p>${esc(tech)}. ${esc(t.note || '')}</p>
          ${u.constraints.assumptions.length ? `<ul class="plain">${u.constraints.assumptions.map(a => `<li>${esc(a.statement)}</li>`).join('')}</ul>` : ''}
          ${u.constraints.stress_events.length ? `<h2>When things go wrong</h2><dl>${u.constraints.stress_events.map(a => `<dt>${esc(a.event)}</dt><dd>${esc(a.response)}</dd>`).join('')}</dl>` : ''}
          ${u.open_questions.length ? `<h2>Doubts and gaps</h2><ul class="plain">${u.open_questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}
          ${u.kind === 'seed' || u.forked_from ? `<h2>Sources</h2><ul class="plain">${u.sources.filter(s => s.access !== 'own_words').map(s => `<li>${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}">${esc(s.title)}</a>` : esc(s.title)}, ${esc(s.author)}. ${esc({ read_in_full: 'Read in full.', read_in_part: 'Read in part.', via_secondary: 'Not read; known through another source.' }[s.access] || '')} ${esc(s.note || '')}</li>`).join('')}</ul>` : ''}
        </div></div>`);
    const show = slot => {
      const a = seen.find(x => x.slot === slot); if (!a || !a.answer) return;
      $$('[data-see]').forEach(b => b.setAttribute('aria-expanded', b.dataset.see === slot));
      $('#map').dataset.on = slot; $$('#map [data-slot]').forEach(g => g.classList.toggle('on', g.dataset.slot === slot));
      $('#read').innerHTML = `<h3>${esc(SLOT[slot].name)}</h3>${decisionHTML(u, a.answer.decision)}<p><a href="#" data-area="${slot}">All rules on ${esc(SLOT[slot].name.toLowerCase())}</a></p>`;
    };
    $('#map').onclick = e => { const g = e.target.closest('[data-slot]'); if (g) show(g.dataset.slot); };
    $$('[data-see]').forEach(b => (b.onclick = () => show(b.dataset.see)));
    $('#read').onclick = e => { const a = e.target.closest('[data-area]'); if (!a) return; e.preventDefault(); const d = $('#a-' + a.dataset.area); d.open = true; d.scrollIntoView({ block: 'start' }); $('summary', d)?.focus({ preventScroll: true }); };
    if ($('#keep')) $('#keep').onclick = () => { set('mine', [...get('mine', []).filter(x => x.id !== u.id), u]); say('Saved in this browser.'); utopia(u.id); };
  }
  const lists = r => `<div class="ledger"><div><h4>Good for them</h4><ul>${r.gains.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div><div><h4>What it costs</h4><ul>${r.costs.map(g => `<li>${esc(g)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></div></div>`;
  function lost() { page('Not found', `<h1>That island is not on this map</h1><p>It may be saved in a different browser, or the link may be cut short. Ask for the full link, or <a href="#/">go back to the islands</a>.</p>`); }

  // ---------------------------------------------------------------- dealt a life
  let dealt = null;
  function role(id) {
    const pool = id ? [find(id)].filter(Boolean) : all().filter(u => u.roles.length); if (!pool.length || !pool[0].roles.length) return id && find(id) ? page('Nobody here', `<h1>Nobody lives here yet</h1><p>This utopia has no people described. <a href="#/edit/${encodeURIComponent(id)}">Add some</a>.</p>`) : lost();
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
      <p class="hint">You did not choose this life, and nor does anyone born there. Each person described is equally likely to come up; the books rarely say how many there are of each.</p></div></div></div>`);
    $('#choice').onclick = e => {
      const b = e.target.closest('[data-stay]'); if (!b) return; const stay = b.dataset.stay === '1';
      set('lives', { ...get('lives', {}), [key(u, r)]: stay }); const go = M.sharedIn(u, 'mobility_outside'), left = pool.reduce((n, x) => n + x.roles.filter(y => !(key(x, y) in get('lives', {}))).length, 0);
      $('#choice').innerHTML = `<h2 tabindex="-1">${stay ? 'You stay.' : 'You would leave.'}</h2>
        <p>${stay ? 'Now ask whether the others there would say the same.' : go ? `May you? <b>${esc(M.cap(go.parameter.value))}.</b> ${esc(go.answer)}` : `${u.kind === 'seed' ? 'The source' : 'The author'} does not say whether you may.`}</p>
        <p class="row">${left ? '<button class="btn" id="again">Deal me another life</button>' : ''} <a class="btn quiet" href="#/lives${id ? '/' + encodeURIComponent(id) : ''}">See my choices so far</a> <a class="btn quiet" href="${url(u)}">Read how it works</a></p>`;
      $('#choice h2').focus(); if ($('#again')) $('#again').onclick = () => role(id);
    };
  }
  function tally(id, done) {
    const lives = get('lives', {}), rows = all().map(u => [u, u.roles.filter(r => u.id + '/' + r.id in lives)]).filter(x => x[1].length);
    page('Your choices', `<h1>${done ? 'You have been dealt every life here' : 'Your choices so far'}</h1>
      ${rows.length ? `<p>A society you would only join if you could pick your place in it is worth a second look.</p>
      <table class="tally"><thead><tr><th>Society</th><th>Would stay as</th><th>Would leave as</th></tr></thead><tbody>${rows.map(([u, rs]) => { const w = v => rs.filter(r => lives[u.id + '/' + r.id] === v).map(r => esc(r.name)).join(', ') || 'none yet'; return `<tr><th><a href="${url(u)}">${esc(nameOf(u))}</a></th><td>${w(true)}</td><td>${w(false)}</td></tr>`; }).join('')}</tbody></table>` : '<p>You have not been dealt a life yet.</p>'}
      <p class="row"><a class="btn" href="#/role">Deal me a life anywhere</a> ${rows.length ? '<button class="btn quiet" id="clear">Clear my choices</button>' : ''}</p>`);
    if ($('#clear')) $('#clear').onclick = () => { const old = get('lives', {}); set('lives', {}); dealt = null; tally(); undo('Choices cleared.', () => { set('lives', old); tally(); }); };
  }
  function undo(text, fn) { const e = $('#say'); say(text); const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { fn(); say('Put back.'); }; e.append(' ', b); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 9000); }

  // ---------------------------------------------------------------- compare
  function compare(a, b) {
    const us = all(), A = find(a) || find('more-utopia'), B = (find(b) && find(b) !== A && find(b)) || M.closest(A, us)[0]?.utopia || us.find(u => u !== A), rows = M.compare(A, B), n = k => rows.filter(r => r.result === k).length;
    const pick = (id, cur, lab) => `<label class="vh" for="${id}">${lab}</label><select id="${id}">${(us.includes(cur) ? us : [...us, cur]).map(u => `<option value="${esc(u.id)}"${u === cur ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select>`;
    const cell = (u, d) => d ? `<b>${esc(M.cap(String(d.parameter.value)))}</b><p>${esc(d.answer)}</p>` : `<i>Does not say</i>`;
    page('Compare', `<h1>Compare two utopias</h1>
      <div class="pair heads"><div>${pick('ca', A, 'First utopia')}<div class="map">${draw(A)}</div></div><div>${pick('cb', B, 'Second utopia')}<div class="map">${draw(B)}</div></div></div>
      <p class="summary">They give the same answer to ${n('same')} of the ${plural(n('same') + n('different'), 'question')} both of them answer.</p>
      <label class="check"><input type="checkbox" id="only"> Show only where they differ</label>
      <div class="rows">${rows.map(r => `<section class="cmp ${r.result}"><h2>${esc(r.question)} <em>${{ same: 'Same', different: 'Different', unknown: 'Cannot tell' }[r.result]}</em></h2><div class="pair"><div>${cell(A, r.a)}</div><div>${cell(B, r.b)}</div></div></section>`).join('')}</div>`);
    const go = () => (location.hash = `#/compare/${encodeURIComponent($('#ca').value)}/${encodeURIComponent($('#cb').value)}`);
    $('#ca').onchange = go; $('#cb').onchange = go; $('#only').onchange = e => $('.rows').classList.toggle('only', e.target.checked);
  }

  // ---------------------------------------------------------------- build
  const STEPS = [...D.slots.map(s => ({ id: s.id, name: s.name })), { id: 'limits', name: 'What it needs' }, { id: 'p0', name: 'Someone ordinary' }, { id: 'p1', name: 'Someone doing well' }, { id: 'p2', name: 'Whoever has it hardest' }, { id: 'name', name: 'Name it' }, { id: 'done', name: 'Your island' }];
  let draft = null;
  const keepDraft = () => set('draft', draft);
  function start() {
    draft = get('draft', null);
    page('Build', `<h1>Build your own utopia</h1>
      ${draft ? `<div class="resume"><p>You have one in progress${draft.name ? ': <b>' + esc(draft.name) + '</b>' : ''}.</p><p class="row"><a class="btn" href="#/build/${get('step', STEPS[0].id)}">Carry on</a></p></div>` : ''}
      <div class="ways"><section><h2>Answer twelve questions</h2><p>Pick an answer to each, and your island is drawn as you go. Skip any you have no view on.</p><button class="btn" id="fresh">${draft ? 'Start a new one' : 'Start'}</button></section>
      <section><h2>Change one that exists</h2><p>Start from someone else\u2019s answers and change what you disagree with.</p><label for="base">Start from</label> <select id="base">${all().map(u => `<option value="${esc(u.id)}">${esc(nameOf(u))}</option>`).join('')}</select><button class="btn" id="forkit">Change this one</button></section>
      <section><h2>Talk it through with your AI</h2><p>Give ChatGPT, Claude or another assistant our instructions. It interviews you, and you bring back what it writes.</p><a class="btn" href="#/ai">Get the instructions</a></section></div>`);
    $('#fresh').onclick = () => begin(M.blank()); $('#forkit').onclick = () => (location.hash = '#/fork/' + encodeURIComponent($('#base').value));
  }
  function begin(d) {
    const old = get('draft', null), step = get('step', STEPS[0].id); draft = d; keepDraft(); set('step', STEPS[0].id); location.hash = '#/build/' + STEPS[0].id;
    if (old) undo('Your earlier draft was replaced.', () => { draft = old; keepDraft(); location.hash = '#/build/' + step; build(step); });
  }
  const likes = (slot, value) => D.utopias.filter(u => M.sharedIn(u, slot)?.parameter.value === value);
  function build(stepId) {
    draft = draft || get('draft', null); if (!draft) return start();
    const at = Math.max(0, STEPS.findIndex(s => s.id === stepId)), st = STEPS[at]; set('step', st.id);
    if (st.id === 'done') return done();
    const isSlot = !!SLOT[st.id], prev = STEPS[at - 1], next = STEPS[at + 1];
    page(st.name, `<div class="builder"><div class="map-side"><div class="map" id="map">${draw(draft, 'Your island so far')}</div><p class="hint" id="seen"></p></div>
      <form class="step" id="form"><p class="progress"><label for="jump">Step ${at + 1} of ${STEPS.length}</label> <select id="jump">${STEPS.map(s => `<option value="${s.id}"${s === st ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></p>
      <div id="body">${isSlot ? slotStep(st.id) : st.id === 'limits' ? limits() : /^p\d$/.test(st.id) ? people(+st.id[1]) : naming()}</div>
      <p class="row nav">${prev ? `<a class="btn quiet" href="#/build/${prev.id}">Back</a>` : ''}<button class="btn" type="submit">${st.id === 'name' ? 'See my island' : 'Next'}</button></p></form></div>`);
    $('#jump').onchange = e => (location.hash = '#/build/' + e.target.value);
    $('#form').onsubmit = e => { e.preventDefault(); location.hash = '#/build/' + next.id; };
    const redraw = () => { keepDraft(); $('#map').innerHTML = draw(draft, 'Your island so far'); if (isSlot) { const s = Island.describe(draft).find(x => x.slot === st.id); $('#seen').textContent = s?.seen ? `On the map: ${s.seen}.` : s ? '' : 'This one changes who you match with, but it is not drawn on the map.'; } };
    redraw();
    if (isSlot) wireSlot(st.id, redraw); else if (st.id === 'limits') wireLimits(redraw); else if (/^p\d$/.test(st.id)) wirePeople(redraw, st.id); else wireName(redraw);
  }
  const example = (slot, value) => { const u = likes(slot, value)[0]; return u ? `In ${esc(nameOf(u))}: \u201c${esc(M.sharedIn(u, slot).answer.split(/(?<=\.) /).slice(0, 2).join(' '))}\u201d` : 'Say who decides, what the limits are, or what happens to people who disagree.'; };
  function slotStep(slot) {
    const q = M.question(slot), cur = M.sharedIn(draft, slot), rest = (draft.slots[slot].decisions || []).filter(d => d !== cur), def = cur && cur.answer !== M.cap(cur.parameter.value) + '.' ? cur.answer : '';
    return `<fieldset><legend><h1>${esc(q.question)}</h1></legend>
      ${q.options.map((o, i) => { const l = likes(slot, o); return `<label class="opt"><input type="radio" name="o" value="${i}"${cur && cur.parameter.value === o ? ' checked' : ''}><span><b>${esc(M.cap(o))}</b>${l.length ? `<small>as in ${l.slice(0, 2).map(u => esc(nameOf(u))).join(' and ')}</small>` : '<small>none of the books here chose this</small>'}</span></label>`; }).join('')}
      <label class="opt none"><input type="radio" name="o" value=""${cur ? '' : ' checked'}><span><b>No view</b></span></label></fieldset>
      <div class="words"${cur ? '' : ' hidden'}><label for="w">Say how it works, in your own words (optional)</label><p class="hint" id="eg">${cur ? example(slot, cur.parameter.value) : ''}</p><textarea id="w" rows="2" maxlength="600">${esc(def)}</textarea></div>
      <details class="more"${rest.length ? ' open' : ''}><summary>${rest.length ? `${plural(rest.length, 'more rule')} here` : 'Add another rule'}</summary><div id="rest">${rest.map(d => ruleHTML(d)).join('')}</div>
        <div class="add"><label for="nq">Another question about ${esc(SLOT[slot].name.toLowerCase())}</label><input id="nq" placeholder="Such as: ${esc(SLOT[slot].covers[0])}"><label for="na">Your answer</label><textarea id="na" rows="2"></textarea><button type="button" class="btn quiet" id="addrule">Add this rule</button></div></details>`;
  }
  function ruleHTML(d) {
    const p = d.parameter, m = p?.domain, id = esc(d.id);
    const ctl = !p ? '' : m.options ? `<label for="v-${id}">Setting</label><select id="v-${id}" data-val="${id}">${m.options.map((o, i) => `<option value="${i}"${o === p.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
      : `<label for="v-${id}">${esc(p.unit || 'Amount')}: <output>${esc(p.value)}</output></label><input type="range" id="v-${id}" data-val="${id}" min="${esc(m.min)}" max="${esc(m.max)}" step="${m.max - m.min > 20 && Number.isInteger(p.value) ? 1 : Number.isInteger(p.value) ? 0.5 : 0.25}" value="${esc(p.value)}"><span class="ends"><span>${esc(m.min)}</span><span>${esc(m.max)}</span></span>`;
    return `<div class="rule" data-rule="${id}"><h3>${esc(d.question)}</h3>${ctl}<label for="t-${id}">What it says</label><textarea id="t-${id}" data-text="${id}" rows="3">${esc(d.answer)}</textarea><button type="button" class="link" data-drop="${id}">Remove this rule</button></div>`;
  }
  function wireSlot(slot, redraw) {
    const pick = () => { const v = $('#form').o.value; M.setShared(draft, slot, v === '' ? null : +v, $('#w').value); $('.words').hidden = v === ''; if (v !== '') $('#eg').innerHTML = example(slot, M.question(slot).options[+v]); redraw(); };
    $$('input[name=o]').forEach(i => (i.onchange = () => { $('#w').value = ''; pick(); })); $('#w').oninput = pick;
    const box = $('.more');
    box.oninput = e => {
      const { val, text } = e.target.dataset, ds = draft.slots[slot].decisions || [];
      if (val) { const d = ds.find(x => x.id === val), m = d.parameter.domain, v = m.options ? m.options[+e.target.value] : +e.target.value; M.editDecision(draft, slot, val, { value: v }); const r = e.target.closest('.rule'); if ($('output', r)) $('output', r).textContent = v; $('textarea', r).value = draft.slots[slot].decisions.find(x => x.id === val).answer; redraw(); }
      if (text) { M.editDecision(draft, slot, text, { answer: e.target.value }); redraw(); }
    };
    box.onclick = e => {
      const id = e.target.dataset.drop, before = M.clone(draft), again = () => { build(slot); $('.more').open = true; };
      if (id) { M.removeDecision(draft, slot, id); keepDraft(); again(); undo('Rule removed.', () => { draft = before; keepDraft(); again(); }); }
      if (e.target.id === 'addrule') { const q = $('#nq').value.trim(), a = $('#na').value.trim(); if (!q || !a) { say('Write both a question and an answer.'); return (q ? $('#na') : $('#nq')).focus(); } M.addDecision(draft, slot, q, a); keepDraft(); again(); say('Rule added.'); }
    };
  }
  const TECH = [['demonstrated', 'Only what exists today', String(new Date().getFullYear())], ['era', 'The technology of an earlier time', ''], ['unlimited', 'Anything we can imagine', 'anything']];
  function limits() {
    const c = draft.constraints, a = c.assumptions, s = c.stress_events;
    return `<h1>What does it need to work?</h1><fieldset><legend>What technology may it use?</legend><div class="three">${TECH.map(([m, t]) => `<label class="opt"><input type="radio" name="tech" value="${m}"${c.tech.mode === m ? ' checked' : ''}><span><b>${t}</b></span></label>`).join('')}</div>
      <div id="eraBox"${c.tech.mode === 'era' ? '' : ' hidden'}><label for="era">Which year?</label><input id="era" inputmode="numeric" value="${esc(c.tech.mode === 'era' ? c.tech.value : '')}" placeholder="Such as 1890"></div></fieldset>
      <label for="as">What must be true about people?</label><p class="hint">More assumed that \u201c${esc(find('more-utopia').constraints.assumptions[0].statement)}\u201d</p><textarea id="as" rows="2">${esc(a[0]?.statement)}</textarea>
      <label for="ev">What could go wrong?</label><input id="ev" value="${esc(s[0]?.event)}" placeholder="Such as: the harvest fails"><label for="re">What happens then?</label><textarea id="re" rows="2">${esc(s[0]?.response)}</textarea>
      ${a.length > 1 || s.length > 1 ? `<p class="hint">This version also keeps ${plural(Math.max(0, a.length - 1), 'more assumption')} and ${plural(Math.max(0, s.length - 1), 'more event')} from the original.</p>` : ''}`;
  }
  function wireLimits(redraw) {
    const c = draft.constraints, me = () => ({ ref: 'me', where: 'Stated by the author' });
    $('#body').oninput = e => {
      if (e.target.name === 'tech' || e.target.id === 'era') { const m = $('#form').tech.value; $('#eraBox').hidden = m !== 'era'; c.tech = { mode: m, value: m === 'era' ? $('#era').value.trim() || 'an earlier time' : TECH.find(t => t[0] === m)[2] }; }
      if (e.target.id === 'as') { if (c.assumptions[0]) Object.assign(c.assumptions[0], { statement: e.target.value, source: me() }); else c.assumptions.push({ id: 'my-a1', statement: e.target.value }); }
      if (e.target.id === 'ev' || e.target.id === 're') { const v = { event: $('#ev').value, response: $('#re').value }; if (c.stress_events[0]) Object.assign(c.stress_events[0], v, { source: me() }); else c.stress_events.push({ id: 'my-s1', ...v }); }
      redraw();
    };
  }
  const LIVES = [['Who is someone ordinary there?', 'Picture an average life, not the best one.', 'baker'], ['Who does well there?', 'Someone your utopia suits.', 'elected mayor'], ['Who has it hardest there?', 'Every society has someone. Who pays for what makes yours good?', 'newcomer with no family']];
  const newRole = () => { let n = 1; while (draft.roles.some(r => r.id === 'role-' + n)) n++; return { id: 'role-' + n, name: '', situation: '', gains: [''], costs: [''] }; };
  function people(k) {
    while (draft.roles.length < 3) draft.roles.push(newRole());
    const eg = find('more-utopia').roles.find(r => r.id === ['more-citizen', 'more-scholar', 'more-slave'][k]), many = draft.roles.length > 3, forked = !!draft.forked_from;
    const one = (r, i) => `<fieldset class="person" data-i="${i}"><legend class="${i === k ? 'vh' : ''}">${esc(r.name || 'Another person')}</legend>
        <label for="n${i}">Who are they?</label><input id="n${i}" data-f="name" value="${esc(r.name)}" placeholder="Such as: ${LIVES[k][2]}">
        <label for="s${i}">How do they live?</label><textarea id="s${i}" data-f="situation" rows="2" placeholder="Such as: ${esc(eg.situation)}">${esc(r.situation)}</textarea>
        <div class="two"><div><label for="g${i}">What is good about it? One per line</label><textarea id="g${i}" data-f="gains" rows="3" placeholder="Such as: ${esc(eg.gains[0])}">${esc(r.gains.join('\n'))}</textarea></div>
        <div><label for="c${i}">What does it cost them? One per line</label><textarea id="c${i}" data-f="costs" rows="3" placeholder="Such as: ${esc(eg.costs[0])}">${esc(r.costs.join('\n'))}</textarea></div></div>
        ${many ? `<button type="button" class="link" data-rm="${i}">Remove this person</button>` : ''}</fieldset>`;
    return `<h1>${forked ? 'Who lives there?' : LIVES[k][0]}</h1><p>${forked ? 'These people come from the utopia you started from. Change them to fit yours.' : LIVES[k][1]} ${k === 0 ? 'Visitors can be dealt this life, so say what is good and bad about it.' : ''}</p>
      ${draft.roles.map((r, i) => (i === k || (k === 2 && i > 2) ? one(r, i) : '')).join('')}${k === 2 ? '<button type="button" class="btn quiet" id="addp">Add another person</button>' : ''}`;
  }
  function wirePeople(redraw, step) {
    $('#body').oninput = e => { const f = e.target.dataset.f; if (!f) return; const r = draft.roles[+e.target.closest('[data-i]').dataset.i]; r[f] = f === 'gains' || f === 'costs' ? e.target.value.split('\n') : e.target.value; redraw(); };
    $('#body').onclick = e => {
      if (e.target.id === 'addp') { draft.roles.push(newRole()); keepDraft(); build(step); $('#n' + (draft.roles.length - 1)).focus(); }
      if (e.target.dataset.rm) { const b = M.clone(draft); draft.roles.splice(+e.target.dataset.rm, 1); keepDraft(); build(step); undo('Person removed.', () => { draft = b; keepDraft(); build(step); }); }
    };
  }
  function naming() {
    return `<h1>Name it</h1><label for="nm">What is it called?</label><input id="nm" maxlength="80" value="${esc(draft.name)}">
      <label for="su">What makes it different? One or two sentences</label><p class="hint">For Herland, ours says: \u201c${esc(find('gilman-herland').summary.split(/(?<=\.) /)[0])}\u201d</p><textarea id="su" rows="3" maxlength="400">${esc(draft.summary)}</textarea>
      <label for="au">Who wrote it?</label><p class="hint">A nickname is fine. Anyone you share it with sees this.</p><input id="au" maxlength="60" value="${esc(draft.authors.join(', '))}">`;
  }
  function wireName(redraw) { $('#nm').oninput = e => { draft.name = e.target.value; redraw(); }; $('#su').oninput = e => { draft.summary = e.target.value; redraw(); }; $('#au').oninput = e => { draft.authors = [e.target.value]; redraw(); }; }

  function closeHTML(doc) {
    const c = M.closest(doc); if (!c.length) return `<p>Answer at least four questions to see which utopias are closest to yours.</p>`;
    const li = x => `<li><a class="isle mini" href="#/compare/${encodeURIComponent(doc.id)}/${encodeURIComponent(x.utopia.id)}">${draw(x.utopia)}<b>${esc(nameOf(x.utopia))}</b><span>same answer on ${x.same} of ${x.both}</span></a></li>`;
    const far = c[c.length - 1];
    return `<p>Counted over the questions you and each book both answer.</p><ul class="sea near">${c.slice(0, 3).map(li).join('')}</ul>${c.length > 3 ? `<p>Furthest from yours: <a href="#/compare/${encodeURIComponent(doc.id)}/${encodeURIComponent(far.utopia.id)}">${esc(nameOf(far.utopia))}</a>, the same on ${far.same} of ${far.both}.</p>` : ''}`;
  }
  function done() {
    const { doc, gaps } = M.finish(draft), errs = gaps.length ? [] : validateUtopia(doc, D.schema, D.slots.map(s => s.id), D.shared.questions);
    const mine = get('mine', []).filter(x => x.id.slice(-4) !== doc.id.slice(-4) || x.kind !== 'personal'); set('mine', [...mine, doc]);
    page('Your island', `<div class="visit"><div class="map-side"><div class="map">${draw(doc, 'Your island')}</div></div><div class="text-side"><h1>${esc(doc.name || 'Your island')}</h1><p class="summary">${esc(doc.summary)}</p>
      <p class="hint">Saved in this browser, under Saved.</p>
      <p class="row"><a class="btn" href="${url(doc)}">Go ashore</a> ${doc.roles.length ? `<a class="btn quiet" href="#/role/${encodeURIComponent(doc.id)}">Deal me a life here</a>` : ''} <a class="btn quiet" href="#/build/${STEPS[0].id}">Keep editing</a></p>
      ${gaps.length ? `<div class="gaps"><h2>Still to do before it can join the public collection</h2><ul>${gaps.map(g => `<li><a href="#/build/${g.step}">${esc(g.text)}</a></li>`).join('')}</ul></div>` : ''}
      <h2>Closest to yours</h2>${closeHTML(doc)}<h2>Show someone</h2>${shareHTML(!gaps.length)}
      ${errs.length ? `<div class="gaps"><h2>Problems found</h2>${problems(errs)}</div>` : ''}</div></div>`);
    wireShare(doc);
  }
  const problems = errs => `<ul>${errs.slice(0, 20).map(e => `<li>${e.path.length ? `<b>${esc(e.path.join(' / '))}</b> ` : ''}${esc(e.message)}</li>`).join('')}</ul>${errs.length > 20 ? `<p>And ${errs.length - 20} more.</p>` : ''}`;
  const shareHTML = ok => `<p class="row"><button class="btn quiet" data-share="link">Copy a link to it</button> <button class="btn quiet" data-share="file">Download the file</button> ${ok ? '<button class="btn quiet" data-share="public">Offer it to the public collection</button>' : ''}</p>
    <p class="hint">The link holds the whole utopia, so anyone you send it to can open it. Nothing is uploaded.${PREVIEW ? ' Links will start working when the site is public.' : ''}${ok ? ' The public collection lives on GitHub: that button opens GitHub, where you need an account, and what you send there can be seen by anyone at once. The terms for reusing it are not decided yet.' : ''}</p><div id="manual"></div>`;
  async function copy(text, okMsg, box) {
    try { await navigator.clipboard.writeText(text); say(okMsg); return true; } catch { box.innerHTML = '<label for="mc">Your browser blocked copying. Select all of this and copy it:</label><textarea id="mc" rows="4" readonly></textarea>'; $('#mc').value = text; $('#mc').focus(); $('#mc').select(); return false; }
  }
  function wireShare(doc) {
    $$('[data-share]').forEach(b => (b.onclick = async () => {
      const text = JSON.stringify(doc, null, 2) + '\n', k = b.dataset.share;
      if (k === 'link') copy(location.href.split('#')[0] + '#/s/' + (await M.pack(doc)), 'Link copied.', $('#manual'));
      if (k === 'file') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = doc.id + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); say('Download started.'); }
      if (k === 'public') {
        const short = JSON.stringify(doc), at = `${REPO}/new/main?filename=${encodeURIComponent(`utopias/${doc.id}/utopia.json`)}`, full = at + '&value=' + encodeURIComponent(short);
        if (full.length < 7500) window.open(full, '_blank', 'noopener');
        else if (await copy(text, 'Utopia copied. Paste it into the big box on the GitHub page.', $('#manual'))) window.open(at, '_blank', 'noopener');
      }
    }));
  }

  // ---------------------------------------------------------------- with an AI
  function ai(id) {
    const d = get('draft', null), base = id && find(id);
    page('Use your AI', `<h1>Build it with your AI</h1><p class="lede">Works with ChatGPT, Claude, Gemini or any other chat assistant. No account here, and nothing to install.</p>
      <ol class="how"><li><h2>Copy the instructions</h2><label for="from">Start from</label> <select id="from"><option value="">nothing, a new utopia</option>${d ? '<option value="*draft">my draft in progress</option>' : ''}${all().map(u => `<option value="${esc(u.id)}"${u === base ? ' selected' : ''}>${esc(nameOf(u))}</option>`).join('')}</select>
        <p class="row"><button class="btn" id="cp">Copy instructions</button></p><div id="manual"></div><details><summary>Read them first</summary><pre id="pv" tabindex="0"></pre></details></li>
      <li><h2>Paste them into a new chat</h2><p>It will ask you one question at a time. When you have finished, it writes your utopia as a block of code.</p></li>
      <li><h2>Paste its answer here</h2><label for="back">The whole reply is fine</label><textarea id="back" rows="6" spellcheck="false"></textarea><p class="row"><button class="btn" id="open">Open my utopia</button></p><div id="res" aria-live="polite"></div></li></ol>`);
    const text = () => { const v = $('#from').value; return v ? M.prompt(v === '*draft' ? M.finish(d).doc : M.finish(M.fork(find(v))).doc, 'change') : M.prompt(); };
    const upd = () => ($('#pv').textContent = text()); upd(); $('#from').onchange = upd;
    $('#cp').onclick = () => copy(text(), 'Instructions copied. Now paste them into a chat.', $('#manual'));
    $('#open').onclick = () => {
      const box = $('#res'), v = $('#back').value.trim(); if (!v) { box.innerHTML = '<p class="bad">Paste the reply into the box first.</p>'; return $('#back').focus(); }
      let doc; try { doc = M.readJSON(v); } catch (e) { box.innerHTML = `<p class="bad">${esc(e.message)}</p>`; return fix([{ path: [], message: e.message }]); }
      const errs = validateUtopia(doc, D.schema, D.slots.map(s => s.id), D.shared.questions); if (doc.kind !== 'personal' && !errs.length) errs.push({ path: ['kind'], message: 'should be "personal"' });
      if (!errs.length && D.utopias.some(u => u.id === doc.id)) errs.push({ path: ['id'], message: 'is already used by a utopia in the collection' });
      if (errs.length) { box.innerHTML = `<p class="bad">Your AI got ${plural(errs.length, 'thing')} wrong in the format. Copy the list back to it and paste its new answer above.</p>${problems(errs)}`; return fix(errs); }
      set('mine', [...get('mine', []).filter(x => x.id !== doc.id), doc]); say('Saved in this browser.'); location.hash = '#/yours/' + encodeURIComponent(doc.id);
    };
    const fix = errs => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Copy the problems for my AI'; b.onclick = () => copy('The website found these problems in the JSON. Fix them without changing what I decided, and send the whole JSON block again:\n' + errs.map(e => `- ${e.path.join('/') || 'the whole block'}: ${e.message}`).join('\n'), 'Copied. Paste it into the same chat.', $('#manual2')); $('#res').append(b); $('#res').insertAdjacentHTML('beforeend', '<div id="manual2"></div>'); };
  }
  function yours(id) {
    const u = get('mine', []).find(x => x.id === id); if (!u) return lost();
    page(nameOf(u), `<div class="visit"><div class="map-side"><div class="map">${draw(u, 'Your island')}</div></div><div class="text-side"><h1>${esc(nameOf(u))}</h1><p class="summary">${esc(u.summary)}</p>
      <p class="row"><a class="btn" href="${url(u)}">Go ashore</a> <a class="btn quiet" href="#/role/${encodeURIComponent(u.id)}">Deal me a life here</a> <a class="btn quiet" href="#/edit/${encodeURIComponent(u.id)}">Edit</a></p><h2>Closest to yours</h2>${closeHTML(u)}<h2>Show someone</h2>${shareHTML(!validateUtopia(u, D.schema, D.slots.map(s => s.id), D.shared.questions).length)}</div></div>`); wireShare(u);
  }

  // ---------------------------------------------------------------- saved
  function saved() {
    const mine = get('mine', []);
    page('Saved', `<h1>Saved in this browser</h1>${canStore ? '' : '<p class="bad">This browser blocks saving, so these disappear when you close the page. Download anything you want to keep.</p>'}
      ${mine.length ? `<ul class="sea">${mine.map(u => `<li><a class="isle" href="#/yours/${encodeURIComponent(u.id)}">${draw(u)}<b>${esc(nameOf(u))}</b><span>${esc(source(u))}</span></a><p><a href="#/edit/${encodeURIComponent(u.id)}">Edit</a> <button class="link" data-del="${esc(u.id)}">Delete</button></p></li>`).join('')}</ul>` : '<p>Nothing yet. <a href="#/build">Build a utopia</a>, or open one someone sent you and save a copy.</p>'}
      <h2>Open a file</h2><label for="file">A utopia file you downloaded or were sent</label><input type="file" id="file" accept=".json,application/json"><div id="res"></div>
      <p class="hint">These are kept only on this device. Clearing your browser data removes them.</p>`);
    $$('[data-del]').forEach(b => (b.onclick = () => { const old = get('mine', []); set('mine', old.filter(u => u.id !== b.dataset.del)); saved(); undo('Deleted.', () => { set('mine', old); saved(); }); }));
    $('#file').onchange = async e => { try { const doc = M.readJSON(await e.target.files[0].text()); opened(doc); } catch (x) { $('#res').innerHTML = `<p class="bad">${esc(x.message)}</p>`; } };
  }
  function opened(doc) { if (!doc || typeof doc !== 'object' || !doc.slots || !doc.constraints?.tech || !Array.isArray(doc.roles)) throw new Error('That is not a utopia.'); doc.kind = 'personal'; if (D.utopias.some(u => u.id === doc.id)) doc.id = 'copy-of-' + doc.id; shared = doc; location.replace('#/u/' + encodeURIComponent(doc.id)); }
  function edit(id) { const u = get('mine', []).find(x => x.id === id); if (!u) return lost(); begin(M.clone(u)); }

  // ---------------------------------------------------------------- pages
  let first = true;
  function page(title, html) {
    main.innerHTML = html; document.title = title === 'Explore' ? 'YOU-topia' : title + ' | YOU-topia';
    if (!first) { window.scrollTo(0, 0); const h = $('h1', main); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } first = false;
  }
  function route() {
    const [, name = '', a, b] = location.hash.split('/'), d = x => { try { return x && decodeURIComponent(x); } catch { return x; } };
    const nav = { '': 'home', u: 'home', role: 'home', lives: 'home', compare: 'compare', build: 'build', fork: 'build', edit: 'build', ai: 'ai', mine: 'mine', yours: 'mine' }[name];
    $$('[data-nav]').forEach(x => (x.dataset.nav === nav ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
    try {
      if (name === '') home(); else if (name === 'u') utopia(d(a)); else if (name === 'role') role(d(a)); else if (name === 'lives') tally(d(a));
      else if (name === 'compare') compare(d(a), d(b)); else if (name === 'build') a ? build(a) : start(); else if (name === 'fork') { const u = find(d(a)); u ? begin(M.fork(u)) : lost(); }
      else if (name === 'edit') edit(d(a)); else if (name === 'ai') ai(d(a)); else if (name === 'mine') saved(); else if (name === 'yours') yours(d(a));
      else if (name === 's') M.unpack(a).then(opened).catch(() => page('Broken link', '<h1>This link is damaged</h1><p>Part of it is missing. Ask for it to be sent again in full, or as a file. <a href="#/">See the other islands</a>.</p>'));
      else lost();
    } catch (e) { console.error(e); page('Problem', '<h1>This utopia could not be shown</h1><p>Its file is damaged or incomplete. <a href="#/">Go back to the islands</a>.</p>'); }
  }
  const th = $('#theme'); th.value = get('theme', 'chart'); const paint = () => (document.documentElement.dataset.theme = th.value); paint(); th.onchange = () => { set('theme', th.value); paint(); };
  addEventListener('hashchange', route); route();
})();
