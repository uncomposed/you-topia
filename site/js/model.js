// Everything about utopias that does not touch the page: drafts, answers, matching, sharing, the prompt for an AI.
(function (root) {
  const clone = x => JSON.parse(JSON.stringify(x));
  const ME = { ref: 'me', where: 'Stated by the author' };
  let D, ALL = [], bySlot = {};
  function init(data) { D = data; ALL.length = 0; ALL.push(...D.shared.questions, ...D.shared.more, ...D.shared.numbers); bySlot = Object.fromEntries(D.shared.questions.map(q => [q.slot, q])); }
  const inSlot = slot => ALL.filter(q => q.slot === slot);

  const slug = s => (s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');
  const tail = () => Math.random().toString(36).slice(2, 6).padEnd(4, 'x');
  const tailOf = doc => String(doc.id).slice(-4);
  // A version of a collected utopia keeps that island's shape, so only real changes look different.
  const seedOf = doc => (doc.kind !== 'personal' ? doc.id : D.utopias.some(u => u.id === doc.forked_from) ? doc.forked_from : 'p' + tailOf(doc));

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
    for (const s of Object.values(d.slots)) if (s.status === 'stated') s.stance = firstLine(s.decisions);
    d.forked_from = doc.id; d.kind = 'personal'; d.id = 'utopia-' + tail(); d.name = ''; d.summary = ''; d.authors = [];
    if (!d.sources.some(s => s.id === 'me')) d.sources.push(blank().sources[0]);
    return d;
  }

  // An answer to a shared question: {decision, value, guess, soft}. value is undefined when it was answered in words only.
  // A guess (low confidence) is shown as one and never used. A soft answer (our reading, not the book's own words) is shown, but never counted as the same or different.
  function answer(doc, q) {
    const d = (doc.slots[q.slot]?.decisions || []).find(x => x.question === q.question); if (!d) return null;
    const v = d.parameter?.value, ok = q.options ? q.options.includes(v) : typeof v === 'number';
    return { decision: d, value: ok ? v : undefined, guess: ok && d.confidence === 'low' && d.source?.ref !== 'me', soft: ok && d.confidence !== 'high' && d.source?.ref !== 'me' };
  }
  const show = (q, v) => (q.options ? cap(v) : `${v} hours`);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  // What a rule says in full: the listed answer that was picked, then the author's words, if they add to it.
  function picked(d) { const q = ALL.find(x => x.question === d.question), v = d.parameter?.value; return q && v !== undefined && (q.options ? q.options.includes(v) : typeof v === 'number') ? show(q, v) : ''; }
  const bare = t => String(t).toLowerCase().replace(/[.\s]+$/, '');
  const says = d => { const p = picked(d); return !p || bare(d.answer).startsWith(bare(p)) ? d.answer : `${p}. ${d.answer}`; };
  // Whole sentences where they fit in the 200 characters the format allows; otherwise whole words.
  function firstLine(ds) {
    const d = ds.find(x => x.answer) || ds[0], t = d ? (d.answer ? says(d) : d.question) : ''; if ([...t].length <= 200) return t;
    let out = ''; for (const x of t.split(/(?<=[.!?]) /)) { if ([...(out + ' ' + x)].length > 200) break; out = (out + ' ' + x).trim(); }
    return out || [...t].slice(0, 198).join('').replace(/\s+\S*$/, '') + '\u2026';
  }
  // Run a change to one area. Its one-line summary is rebuilt from the rules, so it can never contradict them.
  function change(doc, slot, fn) {
    const ds = (doc.slots[slot].decisions || []).slice(), out = fn(ds) || ds;
    doc.slots[slot] = out.length ? { status: 'stated', stance: firstLine(out), decisions: out } : { status: 'silent', note: 'The author gave no view.' };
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
      if ('value' in c) { const was = d.parameter.value; d.parameter.value = c.value; if (!('answer' in c)) d.answer = restate(d.answer, was, c.value, d.parameter.unit); }
      if ('answer' in c) d.answer = c.answer;
      d.source = { ...ME }; d.confidence = 'high'; return ds; });
  }
  // Change the number or option inside a sentence and leave the rest of the sentence alone. If it is not there to change, say the new one first.
  const NUM = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  function restate(text, was, now, unit) {
    const lead = /^Now [^.]*(?:\.\d+)?[^.]*\. /, rest = text.replace(lead, ''), forms = [String(was), ...(Number.isInteger(was) && NUM[was] ? [NUM[was]] : [])];
    if (rest === text) for (const x of forms) { const m = new RegExp(`(^|[^\\w.])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w]|\\.\\d)`, 'gi'), hits = text.match(m); if (hits && hits.length === 1) return text.replace(m, (_, a) => a + now); }
    return `Now ${now}${unit ? ' ' + unit : ''}. ${rest}`;
  }
  const removeDecision = (doc, slot, id) => change(doc, slot, ds => ds.filter(d => d.id !== id));
  const restore = (doc, slot, d, at) => change(doc, slot, ds => { ds.splice(at, 0, clone(d)); });
  function addDecision(doc, slot, question, text) {
    let n = 1; const ids = new Set(Object.values(doc.slots).flatMap(s => (s.decisions || []).map(d => d.id))); while (ids.has(`my-rule-${n}`)) n++;
    change(doc, slot, ds => { ds.push({ id: `my-rule-${n}`, question, answer: text, source: { ...ME }, confidence: 'high' }); });
  }

  // Every piece of text in a utopia, so the author can search it and see what a change left behind.
  function lines(doc) {
    const out = []; if (doc.kind === 'personal' && doc.summary) out.push({ kind: 'about', id: 'summary', head: 'Its description', text: doc.summary });
    for (const s of D.slots) for (const d of doc.slots[s.id]?.decisions || []) out.push({ kind: 'rule', slot: s.id, id: d.id, head: d.question, text: says(d) });
    doc.roles.forEach((r, i) => out.push({ kind: 'role', i, id: r.id, head: r.name, text: [r.situation, r.gains.length ? 'Good: ' + r.gains.join('; ') + '.' : '', r.costs.length ? 'Costs: ' + r.costs.join('; ') + '.' : ''].filter(Boolean).join(' ') }));
    doc.constraints.assumptions.forEach((a, i) => out.push({ kind: 'assumption', i, id: a.id, head: 'It assumes', text: a.statement }));
    doc.constraints.stress_events.forEach((a, i) => out.push({ kind: 'event', i, id: a.id, head: a.event, text: a.response }));
    return out;
  }
  const DULL = new Set('about after again all allowed also always and another any anyone anything are because been before being between both but can cannot could day days did does done each either else enough even ever every everyone everything few first for from gets give given goes had has have her here him his how into its just keep kept less like live made make many may more most much must need never not nobody nothing now off once one only other others our out over own people person place same say set she should some still such take than that the their them then there these they thing things this those through too under until use used very want was way were what when where which while who whole will with without work would year years yes yet you your two three hours hour town towns'.split(' '));
  // Words that often go together, so a search for one can suggest the others. A help, not a dictionary: the page says it can miss things.
  const KIN = [['slave', 'bond', 'enslav', 'captive', 'chain'], ['soldier', 'war', 'army', 'auxiliar', 'defend', 'guard', 'fight', 'weapon'], ['poet', 'poem', 'censor', 'stories', 'story', 'music', 'myth', 'fable'], ['money', 'coin', 'gold', 'wage', 'pay', 'price', 'credit'], ['tax', 'rent', 'dues', 'revenue'], ['king', 'prince', 'ruler', 'monarch', 'magistrate', 'official'], ['god', 'priest', 'temple', 'worship', 'religio', 'creed', 'pray'], ['child', 'children', 'mother', 'father', 'parent', 'baby', 'infant', 'birth'], ['marriage', 'marry', 'wife', 'wives', 'husband', 'mating', 'divorce'], ['prison', 'punish', 'crime', 'death', 'execut', 'exile', 'banish'], ['women', 'woman', 'wife', 'girl', 'female'], ['school', 'teach', 'taught', 'learn', 'education', 'study'], ['sick', 'ill', 'doctor', 'nurse', 'hospital', 'old age', 'elder'], ['travel', 'leave', 'visitor', 'foreign', 'stranger', 'border'], ['hours', 'working day', 'overtime', 'leisure'], ['home', 'house', 'housing', 'rent', 'lodging'], ['class', 'caste', 'rank', 'worker', 'craftsm', 'farmer']];
  const kin = (word, doc) => { const w = word.toLowerCase().replace(/s$/, ''); const text = doc && lines(doc).map(l => l.head + ' ' + l.text).join(' ').toLowerCase(); return [...new Set(KIN.filter(k => k.some(x => x.startsWith(w) || w.startsWith(x))).flat())].filter(x => !x.startsWith(w) && !w.startsWith(x) && (!text || new RegExp('\\b' + x).test(text))); };
  const hasWord = (l, words) => words.some(w => new RegExp('\\b' + w.replace(/([a-z]{4})s$/i, '$1').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(l.head + ' ' + l.text));
  // Lines a change may have left behind. was: the rule before the change ({question, answer, pick}); now: its new text, or '' if it was removed.
  // Looks for the subject of the rule, and for words the old answer had and the new one does not.
  function leftovers(doc, was, now, id) {
    const words = t => (String(t).toLowerCase().match(/[a-z\u00e0-\u024f]{3,}/g) || []), head = was.question.toLowerCase(), shared = ALL.find(q => q.question === was.question), kept = new Set(words(now));
    const topics = shared ? [] : KIN.filter(k => words(was.question).some(w => k[0] === w || k[0] + 's' === w || (k.includes(w) && w.length > 4))).flat();
    const old = (was.pick ? (NUM[was.pick] ? [NUM[was.pick]] : words(was.pick)) : []).concat(words(was.answer).length <= 30 ? words(was.answer) : []).filter(w => w.length > 2 && !kept.has(w) && !DULL.has(w) && !head.includes(w));
    const find = [...new Set([...topics.filter(w => now === '' || !shared), ...old])], out = [];
    if (find.length) for (const l of lines(doc)) if (l.id !== id && hasWord(l, find)) out.push(l);
    // too many hits means the words were ordinary ones: keep the lines that share the most
    const score = l => find.filter(w => hasWord(l, [w])).length; return { words: find, lines: out.sort((a, b) => score(b) - score(a)).slice(0, 12) };
  }
  // For a version of a collected utopia, the lines that depend on each rule were listed by hand (site/links.json), each with the phrase that would be wrong.
  // A line stops being listed once that phrase is gone from it. Returns [{l, why, gone, phrase}].
  function clashes(doc, parent) {
    const L = D.links[parent.id]; if (!L) return null;
    const x = diff(doc, parent), changed = new Set(x.changed.map(c => c.was.id)), out = new Map(), now = new Map(lines(doc).map(l => [l.id, l]));
    for (const c of [...x.changed, ...x.removed]) if (c.was.kind === 'rule') for (const [id, phrase] of Object.entries(L[c.was.id] || {})) {
      const l = now.get(id); if (!l || changed.has(id) || !(l.head + ' ' + l.text).toLowerCase().includes(phrase.toLowerCase())) continue;
      const old = out.get(id); if (old) { if (!old.why.includes(c.was.head)) old.why.push(c.was.head); } else out.set(id, { l, why: [c.was.head], gone: !c.now, phrase });
    }
    return [...out.values()];
  }
  // What a fork changed: by rule, person, assumption and event.
  function diff(doc, parent) {
    const ls = d => lines(d).filter(l => l.kind !== 'about'), a = new Map(ls(parent).map(l => [l.kind + l.id, l])), b = new Map(ls(doc).map(l => [l.kind + l.id, l])), out = { changed: [], removed: [], added: [] };
    const byQ = q => [...a.values()].find(l => l.kind === 'rule' && l.head === q), used = new Set();
    for (const [k, l] of b) { const was = a.get(k) || (l.kind === 'rule' && byQ(l.head)); if (!was || used.has(was.kind + was.id)) out.added.push({ now: l }); else { used.add(was.kind + was.id); if (was.text !== l.text || was.head !== l.head) out.changed.push({ was, now: l }); } }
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
    if (!Object.values(d.slots).some(s => s.status === 'stated')) gaps.push({ step: D.slots[0].id, text: 'Answer at least one question' });
    return { doc: d, gaps };
  }

  const strip = s => JSON.stringify((s?.decisions || []).map(d => [d.question, d.answer, d.parameter?.value]));
  function compare(a, b) {
    return ALL.map(q => {
      const x = answer(a, q), y = answer(b, q), known = !!(x && y && x.value !== undefined && y.value !== undefined && !x.soft && !y.soft);
      const alike = x && y ? says(x.decision) === says(y.decision) : !x && !y && a.slots[q.slot]?.status === 'stated' && strip(a.slots[q.slot]) === strip(b.slots[q.slot]);
      const close = known && !q.options && x.value !== y.value && Math.abs(x.value - y.value) <= 1;
      return { q, a: x, b: y, result: known ? (x.value === y.value ? 'same' : close ? 'close' : 'different') : alike ? 'alike' : x && y ? 'words' : x || y ? 'one' : 'unknown' };
    });
  }
  // Rules that answer none of the shared questions, so nothing above can match them.
  const extras = doc => D.slots.flatMap(s => (doc.slots[s.id]?.decisions || []).filter(d => !ALL.some(q => q.question === d.question)).map(d => ({ slot: s.id, d })));
  // The collected utopias that give the same answer to one question. For hours: every one that gives a number.
  const agree = (q, v, list = D.utopias) => list.filter(u => { const a = answer(u, q); return a && a.value !== undefined && !a.guess && (q.options ? a.value === v : true); });
  // One to compare with first: most answers in common. Only a starting point, so the site does not call it the closest.
  const startWith = (doc, list = D.utopias) => list.filter(u => u.id !== doc.id).map(u => ({ u, n: compare(doc, u).filter(r => r.result === 'same').length })).sort((x, y) => y.n - x.n)[0]?.u;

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
    const s = text.replace(/^\uFEFF/, ''), whole = parse => { for (const x of [parse, parse.replace(/[\u201c\u201d]/g, '"')]) { const i = x.indexOf('{'), j = x.lastIndexOf('}'); if (i < 0 || j < i) continue; try { const o = JSON.parse(x.slice(i, j + 1)); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } catch { /* try the next reading */ } } return null; };
    // Where a utopia could start, last one first: a second paste may sit after an earlier, broken one.
    const starts = [...s.matchAll(/\{\s*["\u201c](?:schema_version|id|name)["\u201d]/g)].map(m => m.index).reverse(), end = i => { let deep = 0, str = false; for (; i < s.length; i++) { const c = s[i]; if (str) { if (c === '\\') i++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{') deep++; else if (c === '}' && !--deep) return i + 1; } return -1; };
    for (const i of starts) { const j = end(i), o = j > 0 && whole(s.slice(i, j)); if (o && o.slots) return o; }
    const bits = s.split(/```(?:json)?[^\S\n]*\n?/).map(x => x.replace(/\r?\n$/, '')).filter(x => x.trim()).slice(0, 9), first = bits.findIndex(x => x.includes('{'));
    for (const b of [s, ...bits.slice().reverse()]) { const o = whole(b); if (o && (o.slots || !starts.length || bits.length < 2)) return o; }
    // A block cut in two, with a sentence such as \u201cHere is the rest\u201d in between: leave out the prose and join.
    if (first >= 0) {
      const heads = [bits[first]]; for (let k = 0; k < 3; k++) heads.push(heads[k].replace(/\s*\n[^\n]*\s*$/, ''));
      const tail = bits.slice(first + 1).filter(x => /[{}[\]"]/.test(x)); for (const h of heads) for (let mask = (1 << tail.length) - 1; mask >= 0; mask--) { const o = whole(h + tail.filter((_, i) => mask >> i & 1).join('')); if (o && o.slots) return o; }
      const lines = s.slice(s.indexOf('{')).split('\n'); for (let a = 1; a < lines.length && lines.length < 3000; a++) if (/^\s*[A-Za-z]/.test(lines[a])) for (let b = a + 1; b <= Math.min(a + 3, lines.length); b++) { const o = (whole(lines.slice(0, a).join('\n') + lines.slice(b).join('\n')) || whole([...lines.slice(0, a), ...lines.slice(b)].join('\n'))); if (o && o.slots) return o; }
    }
    if (!s.includes('{')) fail('There is no utopia in that text yet. Tell your AI: \u201cNow write it all up as one JSON code block.\u201d Then paste what it writes.', 'none');
    let deep = 0, str = false; for (let i = s.indexOf('{'); i < s.length; i++) { const c = s[i]; if (str) { if (c === '\\') i++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{' || c === '[') deep++; else if (c === '}' || c === ']') deep--; }
    if (deep > 0 || str) fail('The end is missing. Your AI probably stopped halfway. If its next message carries on, paste that part here on its own and we join the two. Otherwise tell it: \u201cSend the whole JSON block again from the start.\u201d', 'cut');
    fail('There is a slip somewhere in the block of code. Tell your AI: \u201cThat JSON is not valid. Check it and send the whole block again.\u201d', 'broken');
  }

  // An assistant sometimes invents an option. The words are kept and the invented option is dropped, and the author is told.
  function mend(doc) {
    const notes = [], shape = blank(), c = (doc.constraints && typeof doc.constraints === 'object' && doc.constraints) || {};
    for (const k of ['schema_version', 'id', 'kind', 'name', 'summary', 'authors', 'forked_from', 'sources', 'slots', 'roles', 'open_questions']) if (doc[k] == null) doc[k] = shape[k];
    doc.constraints = { ...shape.constraints, ...c }; if (doc.slots && typeof doc.slots === 'object') for (const s of D.slots) if (!doc.slots[s.id]) { doc.slots[s.id] = { status: 'silent', note: 'The author gave no view.' }; notes.push({ missing: s.id }); } if (Array.isArray(doc.roles) && !doc.roles.length) notes.push({ missing: 'roles' });
    for (const s of Object.values(doc?.slots || {})) for (const d of Array.isArray(s?.decisions) ? s.decisions : []) if (d && typeof d === 'object') { if (!d.source) d.source = { ...ME }; if (!d.confidence) d.confidence = 'high'; } for (const s of Object.values(doc?.slots || {})) for (const d of Array.isArray(s?.decisions) ? s.decisions : []) {
      const q = ALL.find(x => x.question === d?.question), p = d?.parameter; if (!q || !p || typeof p !== 'object') continue;
      const m = q.options && typeof p.value === 'string' && q.options.find(o => bare(o) === bare(p.value));
      if (m) p.value = m; else if (q.options ? !q.options.includes(p.value) : typeof p.value !== 'number' || p.value < q.min || p.value > q.max) { if (!bare(d.answer || '').includes(bare(p.value))) d.answer = cap(String(p.value)) + '. ' + (d.answer || ''); d.answer = d.answer.trim(); notes.push({ q, said: String(p.value) }); delete d.parameter; continue; }
      p.domain = q.options ? { options: q.options.slice() } : { min: q.min, max: q.max };
    }
    return notes;
  }

  // What the builder on the site also leaves open, so a reply without it is still worth opening.
  const canWait = e => { const p = e.path.join('/'); return ['roles', 'constraints/tech/mode', 'constraints/tech/value', 'name', 'summary', 'authors', 'authors/0', 'sources/0/author'].includes(p); };

  function prompt(start, mode = 'new') {
    const eg = blank(); eg.id = 'short-name-in-lowercase-ab12'; eg.name = 'Name of the utopia'; eg.summary = 'Two sentences, under 400 characters.'; eg.authors = ['What the person wants to be called']; eg.sources[0].author = 'same as authors';
    eg.constraints = { tech: { mode: 'demonstrated', value: '2026' }, assumptions: [{ id: 'a1', statement: 'What must be true about people for this to work.' }], stress_events: [{ id: 's1', event: 'What goes wrong', response: 'What happens then' }] };
    const q = bySlot.property, hr = D.shared.numbers[0];
    eg.slots = { work: { status: 'stated', stance: 'One line, under 200 characters.', decisions: [{ id: 'my-hours', question: hr.question, answer: 'Five hours, then the day is yours.', parameter: { value: 5, unit: hr.unit, domain: { min: hr.min, max: hr.max } }, source: ME, confidence: 'high' }] }, property: { status: 'stated', stance: 'One line, under 200 characters.', decisions: [{ id: 'my-property', question: q.question, answer: 'One or two specific sentences in the person\u2019s words.', parameter: { value: q.options[2], domain: { options: q.options } }, source: ME, confidence: 'high' }, { id: 'my-rule-1', question: 'Any other question that came up', answer: 'Their answer.', source: ME, confidence: 'high' }] }, governance: { status: 'silent', note: 'The author gave no view.' } };
    eg.roles = [{ id: 'role-1', name: 'Baker', situation: 'Who this is and how they live.', gains: ['What is good about it'], costs: ['What it costs them'], addressed: 'yes' }];
    const intro = mode === 'talked' ? 'We have already talked about my idea of a very good society in this chat. Write down what I decided in the format below, so I can open it on the You-topia website. First ask me, one at a time, only about the areas we did not cover.'
      : mode === 'new' ? 'Help me design my own utopia: my idea of a very good society. Interview me, then write it down in the format below so I can open it on the You-topia website.'
      : 'Here is a utopia I want to change. First ask me only what I would do differently, and change nothing else. Then write my version in the format below so I can open it on the You-topia website.';
    return `${intro}

HOW TO INTERVIEW ME
- Ask one short question at a time and wait for my answer. Use plain words. No lectures.
${mode === 'change' ? `- Do not go through the areas one by one. Ask what I want to change. The areas below only show you where each answer belongs.
- After each change, tell me which other rules, people or sentences now contradict it, and ask me what to do about each one.
- When I say that is all, ask for a name, a description of one or two sentences, and what I want to be called.
- Write what I decide, not what you would choose.` : `- Go through the twelve areas below${mode === 'talked' ? ', skipping whatever we have already settled' : ''}. For each area${mode === 'talked' ? ' still open' : ''}, ask its main questions, offer the listed options, and ask a follow-up if my answer is vague. If I have no view, move on.
- Then ask: What technology may it use? What are you assuming about people? What could go wrong, and what happens then?
- Then ask who lives there. I need at least three people, and one must be whoever has it hardest. If I say nobody has it hard, push back once.
- Write what I decide, not what you would choose. If I pick an option you suggested, that counts. Never fill a gap to make it look complete.
- Point out when two of my answers pull against each other, and let me decide.`}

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
- Keep "schema_version", "kind", "sources" and "confidence" as in the example. Do not add any other fields.${mode !== 'change' ? '' : `
- Keep "forked_from" and the "sources" list as they are in the utopia below. A decision I did not change keeps its own "source". One I changed gets the source {"ref": "me", "where": "Stated by the author"}.

THE UTOPIA TO START FROM
${JSON.stringify(start)}`}

${mode === 'talked' ? 'Start now: list in a few lines what you understood me to have decided, then ask your first question about what is missing.' : 'Start now with your first question.'}`;
  }

  root.Model = { init, blank, fork, shared: ALL, inSlot, answer, show, setAnswer, lines, diff, editDecision, removeDecision, restore, addDecision, finish, compare, agree, startWith, restate, extras, says, picked, leftovers, clashes, kin, hasWord, mend, canWait, tailOf, pack, unpack, readJSON, prompt, slug, seedOf, clone, cap, question: s => bySlot[s] };
})(typeof window !== 'undefined' ? window : globalThis);
