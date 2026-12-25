// Everything about utopias that does not touch the page: drafts, answers, matching, sharing, the prompt for an AI.
(function (root) {
  const clone = x => JSON.parse(JSON.stringify(x));
  const ME = { ref: 'me', where: 'Stated by the author' };
  let D, ALL = [], bySlot = {};
  function init(data) { D = data; ALL.length = 0; ALL.push(...D.shared.questions, ...D.shared.more, ...D.shared.numbers); bySlot = Object.fromEntries(D.shared.questions.map(q => [q.slot, q])); }
  const inSlot = slot => ALL.filter(q => q.slot === slot);

  const slug = s => (s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');
  const tail = () => Math.random().toString(36).slice(2, 6).padEnd(4, 'x');
  const seedOf = doc => (doc.kind === 'personal' ? 'p' + String(doc.id).slice(-4) : doc.id);

  function blank() {
    return {
      schema_version: '0.1.0', id: 'utopia-' + tail(), name: '', kind: 'personal', summary: '', authors: [], forked_from: null,
      sources: [{ id: 'me', title: 'The author\u2019s own words', author: '', year: new Date().getFullYear(), url: null, access: 'own_words' }],
      constraints: { tech: { mode: '', value: '' }, assumptions: [], stress_events: [] },
      slots: Object.fromEntries(D.slots.map(s => [s.id, { status: 'silent', note: 'The author gave no view.' }])),
      roles: [], open_questions: [],
    };
  }
  function fork(doc) {
    const d = clone(doc);
    d.forked_from = doc.id; d.kind = 'personal'; d.id = 'utopia-' + tail(); d.name = ''; d.summary = ''; d.authors = [];
    if (!d.sources.some(s => s.id === 'me')) d.sources.push(blank().sources[0]);
    return d;
  }

  // An answer to a shared question: {decision, value}. value is undefined when it was answered in words only.
  function answer(doc, q) {
    const d = (doc.slots[q.slot]?.decisions || []).find(x => x.question === q.question); if (!d) return null;
    const v = d.parameter?.value, ok = q.options ? q.options.includes(v) : typeof v === 'number';
    return { decision: d, value: ok ? v : undefined };
  }
  const show = (q, v) => (q.options ? cap(v) : `${v} hours`);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const firstLine = ds => [...(ds.find(d => d.answer)?.answer || ds[0]?.question || '')].slice(0, 200).join('');
  // Run a change to one area, then keep its status right. A one-line summary the author wrote is kept; one that was only a copy, or came with a fork, is refreshed.
  function change(doc, slot, fn) {
    const s = doc.slots[slot], before = s.decisions || [], ds = before.slice(), parent = doc.forked_from && D.utopias.find(u => u.id === doc.forked_from);
    const stale = !s.stance || s.stance === firstLine(before) || s.stance === parent?.slots[slot]?.stance;
    const out = fn(ds) || ds;
    doc.slots[slot] = out.length ? { status: 'stated', stance: stale ? firstLine(out) : s.stance, decisions: out } : { status: 'silent', note: 'The author gave no view.' };
  }
  // value: an option index, a number, 'words' for an answer in words only, or null for no view.
  function setAnswer(doc, q, value, words) {
    const t = (words || '').trim();
    change(doc, q.slot, ds => {
      const at = ds.findIndex(d => d.question === q.question);
      if (value == null || (value === 'words' && !t)) { if (at >= 0) ds.splice(at, 1); return; }
      const v = value === 'words' ? undefined : q.options ? q.options[value] : value;
      const d = { id: at >= 0 && ds[at].id.startsWith('my-') ? ds[at].id : 'my-' + q.id.replace('shared-', ''), question: q.question, answer: t || show(q, v) + '.' };
      if (v !== undefined) d.parameter = { value: v, ...(q.unit ? { unit: q.unit } : {}), domain: q.options ? { options: q.options.slice() } : { min: q.min, max: q.max } };
      d.source = { ...ME }; d.confidence = 'high';
      if (at >= 0) ds[at] = d; else ds.splice(q === bySlot[q.slot] ? 0 : ds.length, 0, d);
    });
  }
  function editDecision(doc, slot, id, c) {
    change(doc, slot, ds => { ds = clone(ds); const d = ds.find(x => x.id === id); if (!d) return ds;
      if ('value' in c) { d.parameter.value = c.value; if (!('answer' in c)) d.answer = `Changed to ${c.value}${d.parameter.unit ? ' ' + d.parameter.unit : ''}.`; }
      if ('answer' in c) d.answer = c.answer;
      d.source = { ...ME }; d.confidence = 'high'; return ds; });
  }
  const removeDecision = (doc, slot, id) => change(doc, slot, ds => ds.filter(d => d.id !== id));
  function addDecision(doc, slot, question, text) {
    let n = 1; const ids = new Set(Object.values(doc.slots).flatMap(s => (s.decisions || []).map(d => d.id))); while (ids.has(`my-rule-${n}`)) n++;
    change(doc, slot, ds => { ds.push({ id: `my-rule-${n}`, question, answer: text, source: { ...ME }, confidence: 'high' }); });
  }

  // Every piece of text in a utopia, so the author can search it and see what a change left behind.
  function lines(doc) {
    const out = [];
    for (const s of D.slots) for (const d of doc.slots[s.id]?.decisions || []) out.push({ kind: 'rule', slot: s.id, id: d.id, head: d.question, text: d.answer });
    doc.roles.forEach((r, i) => out.push({ kind: 'role', i, id: r.id, head: r.name, text: [r.situation, ...r.gains, ...r.costs].filter(Boolean).join(' ') }));
    doc.constraints.assumptions.forEach((a, i) => out.push({ kind: 'assumption', i, id: a.id, head: 'It assumes', text: a.statement }));
    doc.constraints.stress_events.forEach((a, i) => out.push({ kind: 'event', i, id: a.id, head: a.event, text: a.response }));
    return out;
  }
  const COMMON = new Set('about after again allowed always another anyone answer because before between changed people person places other others their there these those thing things which while where whose would should could every everyone from into ordinary work works long much many most what when with year years than that them they this have used does done make made kind goes given shared society utopia city town'.split(' '));
  // Words from a rule that other lines also use, most telling first. A simple word match, and the site says so.
  function echoes(doc, rule) {
    const words = [...new Set(rule.question.toLowerCase().match(/[a-z]{4,}/g) || [])].filter(w => !COMMON.has(w)), rest = lines(doc).filter(l => l.id !== rule.id);
    return words.map(w => { const stem = w.replace(/(ies|s|ing|ed)$/, ''), hits = rest.filter(l => (l.head + ' ' + l.text).toLowerCase().includes(stem)).length; return { stem, hits }; }).filter(x => x.stem.length > 3 && x.hits && x.hits < 25).sort((a, b) => a.hits - b.hits);
  }
  // What a fork changed: by rule, person, assumption and event.
  function diff(doc, parent) {
    const a = new Map(lines(parent).map(l => [l.kind + l.id, l])), b = new Map(lines(doc).map(l => [l.kind + l.id, l])), out = { changed: [], removed: [], added: [] };
    const byQ = q => [...a.values()].find(l => l.kind === 'rule' && l.head === q), used = new Set();
    for (const [k, l] of b) { const was = a.get(k) || (l.kind === 'rule' && byQ(l.head)); if (!was) out.added.push({ now: l }); else { used.add(was.kind + was.id); if (was.text !== l.text || was.head !== l.head) out.changed.push({ was, now: l }); } }
    for (const [k, l] of a) if (!used.has(k)) out.removed.push({ was: l });
    return out;
  }

  // Turn a draft into a document, and list what the author still has to say. Nothing is made up to fill a gap.
  function finish(draft) {
    const d = clone(draft), gaps = [], t = s => (s || '').trim();
    d.name = t(d.name); d.summary = t(d.summary); d.authors = d.authors.map(t).filter(Boolean);
    d.id = (slug(d.name) || 'utopia') + '-' + d.id.slice(-4);
    const me = d.sources.find(s => s.id === 'me'); if (me) me.author = d.authors.join(', ') || 'Not given';
    d.roles = d.roles.filter(r => t(r.name) || t(r.situation) || r.gains.some(t) || r.costs.some(t)).map((r, i) => ({ ...r, id: r.id || `role-${i + 1}`, name: t(r.name), situation: t(r.situation), gains: r.gains.map(t).filter(Boolean), costs: r.costs.map(t).filter(Boolean) }));
    d.constraints.assumptions = d.constraints.assumptions.filter(a => t(a.statement));
    d.constraints.stress_events = d.constraints.stress_events.filter(a => t(a.event) || t(a.response));
    if (!d.name) gaps.push({ step: 'name', text: 'Give it a name' });
    if (!d.summary) gaps.push({ step: 'name', text: 'Describe it in a sentence or two' });
    if (!d.authors.length) gaps.push({ step: 'name', text: 'Say who wrote it' });
    if (!d.constraints.tech.mode) gaps.push({ step: 'tech', text: 'Choose what technology it may use' });
    const full = r => t(r.name) && t(r.situation) && r.costs.some(t), ok = d.roles.filter(full).length, hole = draft.roles.findIndex(r => !full(r));
    if (ok < 3) gaps.push({ step: 'p' + Math.min(2, hole < 0 ? ok : hole), text: `Describe ${3 - ok} more ${3 - ok === 1 ? 'person who lives' : 'people who live'} there, and what it costs them` });
    if (d.constraints.stress_events.some(a => !t(a.event) || !t(a.response))) gaps.push({ step: 'trouble', text: 'Say both what goes wrong and what happens then' });
    if (!Object.values(d.slots).some(s => s.status === 'stated')) gaps.push({ step: D.slots[0].id, text: 'Answer at least one of the twelve questions' });
    return { doc: d, gaps };
  }

  function compare(a, b) {
    return ALL.map(q => {
      const x = answer(a, q), y = answer(b, q), known = x && y && x.value !== undefined && y.value !== undefined;
      const same = known && (q.options ? x.value === y.value : Math.abs(x.value - y.value) <= 1);
      return { q, a: x, b: y, result: known ? (same ? 'same' : 'different') : (x || a.slots[q.slot]?.status === 'stated') && (y || b.slots[q.slot]?.status === 'stated') && (x || y) ? 'words' : 'unknown' };
    });
  }
  // Closest first: share of agreement on the questions both answer. At least four in common, or it is left out.
  function closest(doc, list = D.utopias) {
    return list.filter(u => u.id !== doc.id).map(u => { const r = compare(doc, u), both = r.filter(x => x.result === 'same' || x.result === 'different').length, same = r.filter(x => x.result === 'same').length; return { utopia: u, both, same }; })
      .filter(x => x.both >= 4).sort((x, y) => y.same / y.both - x.same / x.both || y.same - x.same || (x.utopia.id < y.utopia.id ? -1 : 1));
  }

  const b64 = u8 => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const pipe = async (u8, st) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(st)).arrayBuffer());
  const pack = async doc => b64(await pipe(new TextEncoder().encode(JSON.stringify(doc)), new CompressionStream('deflate-raw')));
  async function unpack(s) {
    const raw = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > 2e6) { r.cancel(); throw new Error('too large'); } out.push(value); }
    const all = new Uint8Array(n); let o = 0; for (const c of out) { all.set(c, o); o += c.length; }
    return JSON.parse(new TextDecoder().decode(all));
  }

  // Accepts what a chat assistant actually returns: prose around it, code fences, curly quotes, or a reply sent in two parts.
  function readJSON(text) {
    const fail = (message, code) => { throw Object.assign(new Error(message), { code }); };
    if (text.includes('HOW TO INTERVIEW ME')) fail('Those are the instructions, not the answer. Paste them into a chat with your AI, answer its questions, and bring back the block of code it writes at the end.', 'prompt');
    const s = text.replace(/^\uFEFF/, ''), parts = [...s.matchAll(/```(?:json)?[^\S\n]*\n?([\s\S]*?)(?:```|$)/g)].map(m => m[1]).filter(x => x.trim());
    const tries = [s, ...parts.slice().reverse(), parts.join('')];
    for (const b of tries) for (const x of [b, b.replace(/[\u201c\u201d]/g, '"')]) { const i = x.indexOf('{'), j = x.lastIndexOf('}'); if (i < 0 || j < i) continue; try { const o = JSON.parse(x.slice(i, j + 1)); if (o && typeof o === 'object') return o; } catch { /* try the next reading */ } }
    if (!s.includes('{')) fail('There is no utopia in that text yet. Tell your AI: \u201cNow write it all up as one JSON code block.\u201d Then paste what it writes.', 'none');
    let deep = 0, str = false; for (let i = s.indexOf('{'); i < s.length; i++) { const c = s[i]; if (str) { if (c === '\\') i++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{' || c === '[') deep++; else if (c === '}' || c === ']') deep--; }
    if (deep > 0 || str) fail('The end is missing. Your AI probably stopped halfway. Tell it: \u201cSend the whole JSON block again from the start.\u201d Then paste the new one here.', 'cut');
    fail('There is a slip somewhere in the block of code. Tell your AI: \u201cThat JSON is not valid. Check it and send the whole block again.\u201d', 'broken');
  }

  function prompt(start, mode = 'new') {
    const eg = blank(); eg.id = 'short-name-in-lowercase-ab12'; eg.name = 'Name of the utopia'; eg.summary = 'Two sentences, under 400 characters.'; eg.authors = ['What the person wants to be called']; eg.sources[0].author = 'same as authors';
    eg.constraints = { tech: { mode: 'demonstrated', value: '2026' }, assumptions: [{ id: 'a1', statement: 'What must be true about people for this to work.' }], stress_events: [{ id: 's1', event: 'What goes wrong', response: 'What happens then' }] };
    const q = bySlot.property, hr = D.shared.numbers[0];
    eg.slots = { work: { status: 'stated', stance: 'One line, under 200 characters.', decisions: [{ id: 'my-hours', question: hr.question, answer: 'Five hours, then the day is yours.', parameter: { value: 5, unit: hr.unit, domain: { min: hr.min, max: hr.max } }, source: ME, confidence: 'high' }] }, property: { status: 'stated', stance: 'One line, under 200 characters.', decisions: [{ id: 'my-property', question: q.question, answer: 'One or two specific sentences in the person\u2019s words.', parameter: { value: q.options[2], domain: { options: q.options } }, source: ME, confidence: 'high' }, { id: 'my-rule-1', question: 'Any other question that came up', answer: 'Their answer.', source: ME, confidence: 'high' }] }, governance: { status: 'silent', note: 'The author gave no view.' } };
    eg.roles = [{ id: 'role-1', name: 'Baker', situation: 'Who this is and how they live.', gains: ['What is good about it'], costs: ['What it costs them'], addressed: 'yes' }];
    const intro = mode === 'new' ? 'Help me design my own utopia: my idea of a very good society. Interview me, then write it down in the format below so I can open it on the YOU-topia website.'
      : 'Here is a utopia I want to change. Ask me what I would do differently, then write my version in the format below so I can open it on the YOU-topia website.';
    return `${intro}

HOW TO INTERVIEW ME
- Ask one short question at a time and wait for my answer. Use plain words. No lectures.
- Go through the twelve areas below. For each, ask its main questions, offer the listed options, and ask a follow-up if my answer is vague. If I have no view, move on.
- Then ask: What technology may it use? What are you assuming about people? What could go wrong, and what happens then?
- Then ask who lives there. I need at least three people, and one must be whoever has it hardest. If I say nobody has it hard, push back once.
- Write what I decide, not what you would choose. If I pick an option you suggested, that counts. Never fill a gap to make it look complete.
- Point out when two of my answers pull against each other, and let me decide.

THE TWELVE AREAS
${D.slots.map((s, i) => `${i + 1}. ${s.id}: ${s.question}\n${inSlot(s.id).map(x => `   Main question: "${x.question}" ${x.options ? `Options: ${x.options.map(o => `"${o}"`).join(', ')}` : `Answer with a number from ${x.min} to ${x.max}, unit "${x.unit}".`}`).join('\n')}`).join('\n')}

THE FORMAT
When we are done, reply with one JSON code block and nothing after it. This example shows the shape, with only three of the twelve areas:
${JSON.stringify(eg, null, 1)}

RULES FOR THE JSON
- "slots" must contain all twelve area names exactly as written above.
- An area where I gave a view has "status": "stated", a "stance" and at least one decision. An area where I gave none has "status": "silent" and a "note", and no "decisions".
- When I answered a main question, copy its text exactly into "question", put my option in "parameter.value", and list all its options in the same order in "parameter.domain.options". For the one with a number, "domain" is its lowest and highest value, as in the example. If no option fits what I said, keep the question, leave "parameter" out, and write my answer in words. Do not force an option on me.
- Every decision needs its own unique "id". Add as many extra decisions as we discussed.
- "tech.mode" is "demonstrated" (only what exists by the year in "value"), "era" (technology of the year in "value") or "unlimited" (set "value" to "anything").
- At least three roles. "addressed" is "yes", "partly" or "no": does my utopia deal with this person\u2019s problems?
- "id" is lowercase words joined by hyphens, ending in four random letters or digits.
- Keep "schema_version", "kind", "sources" and "confidence" as in the example. Do not add any other fields.${mode === 'new' ? '' : `
- Keep "forked_from" and the "sources" list as they are in the utopia below. A decision I did not change keeps its own "source". One I changed gets the source {"ref": "me", "where": "Stated by the author"}.

THE UTOPIA TO START FROM
${JSON.stringify(start)}`}

Start now with your first question.`;
  }

  root.Model = { init, blank, fork, shared: ALL, inSlot, answer, show, setAnswer, lines, echoes, diff, editDecision, removeDecision, addDecision, finish, compare, closest, pack, unpack, readJSON, prompt, slug, seedOf, clone, cap, question: s => bySlot[s] };
})(typeof window !== 'undefined' ? window : globalThis);
