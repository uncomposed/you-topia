// How two answers compare. No score and no closest match, on purpose: see README.md.
const NEED = 7; // a book that answers fewer than this many of the 12 is too quiet to compare
const answered = b => QS.filter(q => b.a[q.k].a !== 'silent').length;
const shaky = b => QS.filter(q => b.a[q.k].sure === 'low').length;
const quiet = b => answered(b) < NEED;
const letters = r => r.a === 'split' ? r.parts : [].concat(r.a);
const real = m => !!m && Array.isArray(m.a);
// mine: {a: ['b']} for picked options, or {a: 'left' | 'own' | 'undecided' | 'confused'}
function compare(mine, r) {
  if (r.a === 'silent') return 'silent';
  if (r.a === 'none') return 'none';
  if (!real(mine)) return 'you';
  const t = letters(r), hit = mine.a.filter(x => t.includes(x)).length;
  if (r.a === 'split') return hit ? 'partly' : 'split';
  if (hit === t.length && hit === mine.a.length) return 'agree';
  if (hit || (r.second && mine.a.includes(r.second))) return 'partly';
  return 'split';
}
// Some rules only make sense if people's work is needed. WORLD asks each place how much is needed, in four steps.
const WORLD = {q: 'How much do people have to work here, for there to be enough?', o: ['Everyone’s work is needed', 'People’s work is needed, but not much of it', 'Machines do most of the work', 'Machines could do all of it']};
// Which answers rest on that, going by reasons the books give. README.md has the passages.
const rests = (k, mine, b) => ['enough', 'coat', 'refuse'].includes(k)
  || (k === 'worse' && ((real(mine) && mine.a.includes('e')) || letters(b.a[k]).includes('e')))
  || (k === 'harm' && b.id === 'more-utopia');
const step = a => 'abcd'.indexOf(a); // -1 when unknown
// 'far': more than one step apart, or only one of the two says machines could do everything. 'near' otherwise. 'unknown' if either is silent.
const gap = (w, b) => { const x = w ? step(w) : -1, y = step(b.world.a); return x < 0 || y < 0 || b.world.a === 'silent' || w.length !== 1 ? 'unknown' : Math.abs(x - y) > 1 || (x === 3) !== (y === 3) ? 'far' : 'near'; };
// A split on a question that rests on work, between places that differ about work, is not counted as a disagreement. If either side's view of work is unknown, neither is it called one.
const verdict = (ans, w, b, k) => { const c = compare(ans[k], b.a[k]); return c === 'split' && rests(k, ans[k], b) ? {far: 'worlds', unknown: 'unsure', near: 'split'}[gap(w, b)] : c; };
const tally = (ans, w, b) => { const g = {agree: [], split: [], worlds: [], unsure: [], partly: [], nothing: []}; for (const q of QS) { const c = verdict(ans, w, b, q.k); (g[c] || g.nothing).push(q.k); } return g; };
// Who to meet on one question: books that settle it differently. Same kind of world first, then clearer passages, then books that share more of your other answers.
const SURE = {high: 0, medium: 1, low: 2};
const rivals = (ans, w, k) => BOOKS.filter(b => !quiet(b) && compare(ans[k], b.a[k]) === 'split')
  .map(b => [{worlds: 2, unsure: 1}[verdict(ans, w, b, k)] || 0, SURE[b.a[k].sure], -tally(ans, w, b).agree.length, b]).sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]).map(x => x[3]);
