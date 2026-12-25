// Checks a utopia in the browser. Mirrors scripts/validate.py: the JSON Schema first, then the extra rules.
// Supports only the JSON Schema keywords that schema/utopia.schema.json uses. tests/ compares the two validators.
(function (root) {
  const typeOf = v => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
  const isType = (v, t) => { const k = typeOf(v); return k === t || (t === 'number' && k === 'integer'); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function run(s, v, path, top, errs) {
    const bad = m => errs.push({ path, message: m });
    if (s.$ref) return run(s.$ref.split('/').slice(1).reduce((o, k) => o[k], top), v, path, top, errs);
    if (s.type && ![].concat(s.type).some(t => isType(v, t))) return bad(`should be ${[].concat(s.type).join(' or ')}, but is ${typeOf(v)}`);
    if ('const' in s && !same(v, s.const)) bad(`should be ${JSON.stringify(s.const)}`);
    if (s.enum && !s.enum.some(e => same(e, v))) bad(`should be one of: ${s.enum.join(', ')}`);
    if (typeof v === 'string') {
      const n = [...v].length;
      if (s.minLength && n < s.minLength) bad('is empty');
      if (s.maxLength && n > s.maxLength) bad(`is ${n} characters long; the limit is ${s.maxLength}`);
      if (s.pattern && !new RegExp(s.pattern).test(v)) bad('may use only lowercase letters, numbers and single hyphens');
    }
    if (Array.isArray(v)) {
      if (s.minItems && v.length < s.minItems) bad(`needs at least ${s.minItems}, but has ${v.length}`);
      if (s.items) v.forEach((x, i) => run(s.items, x, [...path, i], top, errs));
    } else if (typeOf(v) === 'object') {
      for (const k of s.required || []) if (!Object.hasOwn(v, k)) bad(`is missing "${k}"`);
      for (const k of Object.keys(v)) {
        if (s.properties && Object.hasOwn(s.properties, k)) run(s.properties[k], v[k], [...path, k], top, errs);
        else if (s.additionalProperties === false) bad(`has a field that is not allowed: "${k}"`);
        else if (s.additionalProperties && typeof s.additionalProperties === 'object') run(s.additionalProperties, v[k], [...path, k], top, errs);
      }
    }
    const ok = x => { const e = []; run(x, v, path, top, e); return !e.length; };
    if (s.oneOf && s.oneOf.filter(ok).length !== 1) bad('should have either "min" and "max", or "options"');
    if (s.not && ok(s.not)) bad('has decisions, but its status is not "stated"');
    for (const x of s.allOf || []) { if (x.if) { const branch = ok(x.if) ? x.then : x.else; if (branch) run(branch, v, path, top, errs); } else run(x, v, path, top, errs); }
  }
  function validate(doc, schema, slotIds, shared = []) {
    const errs = []; run(schema, doc, [], schema, errs);
    try { rules(doc, slotIds, shared, errs); } catch (e) { if (!errs.length) throw e; /* too malformed to look further */ }
    return errs;
  }
  function rules(doc, slotIds, shared, errs) {
    const add = (path, message) => errs.push({ path, message });
    for (const s of slotIds) if (!Object.hasOwn(doc.slots, s)) add(['slots'], `is missing the area "${s}"`);
    for (const s of Object.keys(doc.slots)) if (!slotIds.includes(s)) add(['slots'], `has an unknown area "${s}"`);
    const refs = new Set(doc.sources.map(s => s.id)), seen = new Set();
    const cite = (c, path) => { if (c && !refs.has(c.ref)) add(path, `cites "${c.ref}", which is not in the list of sources`); };
    for (const [sid, slot] of Object.entries(doc.slots)) for (const d of slot.decisions || []) {
      const path = ['slots', sid, d.id];
      if (seen.has(d.id)) add(path, 'uses an id that another decision already has'); seen.add(d.id);
      cite(d.source, path);
      if (doc.kind === 'seed' && !d.source) add(path, 'has no source, and a seed must cite one');
      if (d.parameter) {
        const { value: x, domain: m } = d.parameter;
        if (m.options && !m.options.some(o => same(o, x))) add(path, `has the value "${x}", which is not one of its options`);
        if ('min' in m && !(typeof x === 'number' && m.min <= x && x <= m.max)) add(path, `has the value ${x}, which is outside ${m.min} to ${m.max}`);
      }
    }
    for (const q of shared) for (const d of doc.slots[q.slot]?.decisions || []) {
      if (d.question !== q.question || !d.parameter) continue; // no parameter: answered in words
      const m = d.parameter.domain, good = q.options ? same(m.options, q.options) : m.min === q.min && m.max === q.max;
      if (!good) add(['slots', q.slot, d.id], `asks a shared question, so "domain" must be exactly ${JSON.stringify(q.options ? { options: q.options } : { min: q.min, max: q.max })}`);
    }
    for (const a of doc.constraints.assumptions) cite(a.source, ['assumptions', a.id]);
    for (const a of doc.constraints.stress_events) cite(a.source, ['stress_events', a.id]);
    if (new Set(doc.roles.map(r => r.id)).size !== doc.roles.length) add(['roles'], 'has two roles with the same id');
  }
  root.validateUtopia = validate;
})(typeof window !== 'undefined' ? window : globalThis);
