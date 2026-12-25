// node prototypes/twelve/test.js  (run build.py first). Needs Playwright. Plays random visitors to the end and opens every book on every question.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
const J = f => JSON.parse(fs.readFileSync(path.join(__dirname, f)));
const QS = J('questions.json'), BOOKS = J('readings.json');
const L = new Function('QS', 'BOOKS', fs.readFileSync(path.join(__dirname, 'logic.js'), 'utf8') + 'return {compare,verdict,gap,rests,rivals,tally,quiet,answered,letters}')(QS, BOOKS);
// The data: every answer is one the question offers, and every answer has a passage unless none of the options fit.
for (const b of BOOKS) for (const q of QS) {
  const r = b.a[q.k];
  if (r.a === 'silent' || r.a === 'none') continue;
  for (const l of L.letters(r)) assert('abcdef'.indexOf(l) < q.o.length && l >= 'a', b.id + q.k);
  assert(r.quote && r.note && r.where && ['high', 'medium', 'low'].includes(r.sure), b.id + ' ' + q.k);
}
assert.deepStrictEqual(BOOKS.filter(L.quiet).map(b => b.id), ['marx-engels-manifesto', 'summer-camp-forever']);
const B = id => BOOKS.find(b => b.id === id);
// Work: a place where machines do everything against a book that needs work, one that doesn't say, and a question that doesn't rest on it.
const v = {refuse: {a: ['a']}, religion: {a: ['a']}};
assert.equal(L.verdict(v, 'd', B('more-utopia'), 'refuse'), 'worlds');
assert.equal(L.verdict(v, 'b', B('more-utopia'), 'refuse'), 'split');
assert.equal(L.verdict(v, 'd', B('more-utopia'), 'religion'), 'split');
assert.equal(L.verdict(v, 'd', B('harrington-oceana'), 'refuse'), 'unsure');
assert.equal(L.verdict(v, 'undecided', B('more-utopia'), 'refuse'), 'unsure');
assert.equal(L.verdict(v, 'd', B('morris-nowhere'), 'refuse'), 'agree');
assert.equal(L.compare({a: 'left'}, B('more-utopia').a.refuse), 'you');
(async () => {
  // Served over http, as a visitor gets it: browsers treat storage on file:// pages as a special case.
  const html = fs.readFileSync(path.join(__dirname, 'index.html'));
  const server = require('http').createServer((q, r) => r.writeHead(200, {'content-type': 'text/html'}).end(html)).listen(0);
  await new Promise(r => server.on('listening', r));
  const br = await chromium.launch(), errs = []; let screens = 0;
  await Promise.all([[360, 740], [390, 844], [1280, 800]].map(async ([width, height], n) => {
    const p = await (await br.newContext({viewport: {width, height}})).newPage();
    p.on('pageerror', e => errs.push(e.message));
    const look = async at => { screens++; const o = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, /undefined|NaN|\[object/.test(document.getElementById('app').innerText)]); if (o[0] > 0 || o[1]) errs.push(`${width} ${at} ${o}`); };
    await p.goto(`http://localhost:${server.address().port}/`);
    for (let i = 0; i < 12; i++) {
      await look('q' + i);
      for (const b of BOOKS) assert(!(await p.innerText('#app')).includes(b.who), 'a book is named before the end');
      const own = n === 1 && i === 1, left = n === 2 && i === 4;
      if (own) { await p.click('[data-s=own]'); await p.fill('#mine', 'Up to each <b>nation</b>'); await p.click('#keep'); }
      else if (left) await p.click('[data-s=left]');
      else { await p.click(`[data-o=${'abc'[(i + n) % 3]}]`); if (QS[i].many) await p.click('#next'); }
      await p.waitForTimeout(360);
    }
    await look('world'); await p.click(`[data-w=${'dba'[n]}]`); await look('mine');
    await p.fill('#name', 'Test & place'); await p.click('#copy'); await p.waitForTimeout(50);
    const t = await p.inputValue('#text'); assert(t.includes('Test & place') && t.includes('12. Change.') && t.includes('About my world')); if (n === 1) assert(t.includes('Up to each <b>nation</b>'));
    await p.reload(); assert.equal(await p.inputValue('#name'), 'Test & place');
    for (const b of BOOKS.filter(b => !L.quiet(b))) for (const q of QS) {
      await p.evaluate(([b, k]) => { const s = JSON.parse(localStorage['twelve-situations-1']); localStorage['twelve-situations-1'] = JSON.stringify({...s, view: 'meet', b, k, met: true}); }, [b.id, q.k]);
      await p.reload({waitUntil: 'domcontentloaded'}); await look(b.id + ' ' + q.k);
    }
    await p.click('#grid'); await p.click('[data-k=harm]'); await p.click('#other'); await look('next');
    await p.click('#grid'); await p.click('#edit'); await p.click('[data-k=harm]'); await p.click('[data-o=e]'); await p.waitForTimeout(360);
    await p.click('#copy'); assert((await p.inputValue('#text')).includes('changed after meeting'));
  }));
  await br.close();
  // Random visitors: someone to meet on every question they pick an answer to?
  let none = 0, all = 0, first = {};
  for (let i = 0; i < 2000; i++) { const a = {}; for (const q of QS) a[q.k] = {a: ['abcdef'[Math.floor(Math.random() * q.o.length)]]};
    const w = 'abcd'[i % 4]; for (const q of QS) { all++; const r = L.rivals(a, w, q.k); if (!r.length) none++; else first[r[0].who] = (first[r[0].who] || 0) + 1; } }
  console.log(screens, 'screens looked at,', errs.length, 'problems', errs.slice(0, 5)); console.log('nobody to meet:', none, 'of', all, first);
  process.exit(errs.length ? 1 : 0);
})();
