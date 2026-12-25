// Everything about utopias that does not touch the page: drafts, answers, matching, sharing, the prompt for an AI.
(function (root) {
  const clone = x => JSON.parse(JSON.stringify(x));
  const ME = { ref: 'me', where: 'Stated by the author' };
  let D, bySlot = {};
  function init(data) { D = data; bySlot = Object.fromEntries(D.shared.questions.map(q => [q.slot, q])); }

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

  const sharedIn = (doc, slot) => { const q = bySlot[slot]; return (doc.slots[slot]?.decisions || []).find(d => d.question === q.question && d.parameter && q.options.includes(d.parameter.value)); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function restate(doc, slot) { // keep status and stance true to the decisions that are there
    const s = doc.slots[slot], ds = s.decisions || [];
    if (!ds.length) doc.slots[slot] = { status: 'silent', note: 'The author gave no view.' };
    else doc.slots[slot] = { status: 'stated', stance: [...(ds.find(d => d.answer)?.answer || ds[0].question)].slice(0, 200).join(''), decisions: ds };
  }
  function setShared(doc, slot, index, words) {
    const q = bySlot[slot], ds = (doc.slots[slot].decisions || []).slice(), at = ds.findIndex(d => d.question === q.question);
    if (index == null) { if (at >= 0) ds.splice(at, 1); }
    else {
      const value = q.options[index];
      const d = { id: 'my-' + slot.replace(/_/g, '-'), question: q.question, answer: (words || '').trim() || cap(value) + '.', parameter: { value, domain: { options: q.options.slice() } }, source: { ...ME }, confidence: 'high' };
      if (at >= 0) ds[at] = d; else ds.unshift(d);
    }
    doc.slots[slot] = { status: 'stated', decisions: ds }; restate(doc, slot);
  }
  function editDecision(doc, slot, id, change) {
    const d = doc.slots[slot].decisions.find(x => x.id === id); if (!d) return;
    if ('value' in change) { d.parameter.value = change.value; if (!('answer' in change)) d.answer = `Changed to ${change.value}${d.parameter.unit ? ' ' + d.parameter.unit : ''}.`; }
    if ('answer' in change) d.answer = change.answer;
    if (doc.sources.some(s => s.id === 'me')) d.source = { ...ME }; d.confidence = 'high'; restate(doc, slot);
  }
  function removeDecision(doc, slot, id) { const s = doc.slots[slot]; s.decisions = (s.decisions || []).filter(d => d.id !== id); restate(doc, slot); }
  function addDecision(doc, slot, question, answer) {
    const ds = doc.slots[slot].decisions || []; let n = 1; const ids = new Set(Object.values(doc.slots).flatMap(s => (s.decisions || []).map(d => d.id)));
    while (ids.has(`my-rule-${n}`)) n++;
    doc.slots[slot] = { status: 'stated', decisions: [...ds, { id: `my-rule-${n}`, question, answer, source: { ...ME }, confidence: 'high' }] }; restate(doc, slot);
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
    if (!d.constraints.tech.mode) gaps.push({ step: 'limits', text: 'Choose what technology it may use' });
    const full = r => t(r.name) && t(r.situation) && r.costs.some(t), ok = d.roles.filter(full).length, hole = draft.roles.findIndex(r => !full(r));
    if (ok < 3) gaps.push({ step: 'p' + Math.min(2, hole < 0 ? ok : hole), text: `Describe ${3 - ok} more ${3 - ok === 1 ? 'person' : 'people'} who live${3 - ok === 1 ? 's' : ''} there, and what it costs them` });
    const half = d.constraints.stress_events.some(a => !t(a.event) || !t(a.response));
    if (half) gaps.push({ step: 'limits', text: 'Say both what goes wrong and what happens then' });
    if (!Object.values(d.slots).some(s => s.status === 'stated')) gaps.push({ step: D.slots[0].id, text: 'Answer at least one of the twelve questions' });
    return { doc: d, gaps };
  }

  function compare(a, b) {
    return D.slots.map(s => {
      const x = sharedIn(a, s.id), y = sharedIn(b, s.id);
      return { slot: s, question: bySlot[s.id].question, a: x, b: y, result: x && y ? (x.parameter.value === y.parameter.value ? 'same' : 'different') : 'unknown' };
    });
  }
  // Closest first: share of agreement on the questions both answer. At least four in common, or it is left out.
  function closest(doc, list = D.utopias) {
    return list.filter(u => u.id !== doc.id).map(u => { const r = compare(doc, u), both = r.filter(x => x.result !== 'unknown').length, same = r.filter(x => x.result === 'same').length; return { utopia: u, both, same }; })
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

  // Accepts what a chat assistant actually returns: prose around it, a code fence, curly quotes as delimiters.
  function readJSON(text) {
    const s = text.replace(/^\uFEFF/, ''), fence = s.match(/```(?:json)?\s*([\s\S]*?)```/), body = fence ? fence[1] : s;
    const cut = body.slice(body.indexOf('{'), body.lastIndexOf('}') + 1);
    if (!cut) throw new Error('No utopia found in that text. It should contain a block that starts with { and ends with }.');
    try { return JSON.parse(cut); } catch (e) {
      try { return JSON.parse(cut.replace(/[\u201c\u201d]/g, '"')); } catch { throw new Error('The block was cut off or has a typing mistake in it (' + e.message + ').'); }
    }
  }

  function prompt(start, mode = 'new') {
    const eg = blank(); eg.id = 'short-name-in-lowercase-ab12'; eg.name = 'Name of the utopia'; eg.summary = 'Two sentences, under 400 characters.'; eg.authors = ['What the person wants to be called']; eg.sources[0].author = 'same as authors';
    eg.constraints = { tech: { mode: 'demonstrated', value: '2026' }, assumptions: [{ id: 'a1', statement: 'What must be true about people for this to work.' }], stress_events: [{ id: 's1', event: 'What goes wrong', response: 'What happens then' }] };
    const q = bySlot.property;
    eg.slots = { property: { status: 'stated', stance: 'One line, under 200 characters.', decisions: [{ id: 'my-property', question: q.question, answer: 'One or two specific sentences in the person\u2019s words.', parameter: { value: q.options[2], domain: { options: q.options } }, source: ME, confidence: 'high' }, { id: 'my-rule-1', question: 'Any other question that came up', answer: 'Their answer.', source: ME, confidence: 'high' }] }, governance: { status: 'silent', note: 'The author gave no view.' } };
    eg.roles = [{ id: 'role-1', name: 'Baker', situation: 'Who this is and how they live.', gains: ['What is good about it'], costs: ['What it costs them'], addressed: 'yes' }];
    const intro = mode === 'new' ? 'Help me design my own utopia: my idea of a very good society. Interview me, then write it down in the format below so I can open it on the YOU-topia website.'
      : 'Here is a utopia I want to change. Ask me what I would do differently, then write my version in the format below so I can open it on the YOU-topia website.';
    return `${intro}

HOW TO INTERVIEW ME
- Ask one short question at a time and wait for my answer. Use plain words. No lectures.
- Go through the twelve areas below. For each, ask the main question, offer the listed options, and ask a follow-up if my answer is vague. If I have no view, move on.
- Then ask: What technology may it use? What are you assuming about people? What could go wrong, and what happens then?
- Then ask who lives there. I need at least three people, and one must be whoever has it hardest. If I say nobody has it hard, push back once.
- Write what I decide, not what you would choose. If I pick an option you suggested, that counts. Never fill a gap to make it look complete.
- Point out when two of my answers pull against each other, and let me decide.

THE TWELVE AREAS
${D.slots.map((s, i) => `${i + 1}. ${s.id}: ${s.question}\n   Main question: "${bySlot[s.id].question}" Options: ${bySlot[s.id].options.map(o => `"${o}"`).join(', ')}`).join('\n')}

THE FORMAT
When we are done, reply with one JSON code block and nothing after it. This example shows the shape, with only two of the twelve areas:
${JSON.stringify(eg, null, 1)}

RULES FOR THE JSON
- "slots" must contain all twelve area names exactly as written above.
- An area where I gave a view has "status": "stated", a "stance" and at least one decision. An area where I gave none has "status": "silent" and a "note", and no "decisions".
- When I answered a main question, copy its text exactly into "question", put my option in "parameter.value", and list all its options in the same order in "parameter.domain.options". If none of the options fits my answer, leave "parameter" out and write my answer in words under a different question.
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

  root.Model = { init, blank, fork, sharedIn, setShared, editDecision, removeDecision, addDecision, finish, compare, closest, pack, unpack, readJSON, prompt, slug, seedOf, clone, cap, question: s => bySlot[s] };
})(typeof window !== 'undefined' ? window : globalThis);
