// Plays the built prototype in a real browser. Needs Playwright for Node.
//   python prototypes/argue/build.py && node prototypes/argue/test.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const FILE = 'file://' + path.resolve(__dirname, '../../dist/argue.html'), SHOTS = process.argv[2];
const L = JSON.parse(fs.readFileSync(path.join(__dirname, 'lines.json'), 'utf8'));
let failed = 0; const ok = (name, v) => { if (!v) failed++; if (!v || !name.startsWith('.')) console.log(`${v ? 'ok  ' : 'FAIL'} ${name}`); };
(async () => {
  const browser = await chromium.launch();
  for (const [tag, viewport] of [['small', { width: 360, height: 640 }], ['phone', { width: 390, height: 844 }], ['laptop', { width: 1366, height: 768 }]]) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: tag === 'laptop' ? 'dark' : 'light' }), p = await ctx.newPage();
    p.setDefaultTimeout(5000); p.on('pageerror', e => ok(`${tag} page error: ${e.message}`, false));
    const shot = async n => { ok(`.${tag} ${n} fits the width`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (SHOTS) { await p.waitForTimeout(150); await p.screenshot({ path: `${SHOTS}/${tag}-${n}.png` }); } };
    const act = (a, v) => p.click(`[data-do=${a}]${v === undefined ? '' : `[data-v="${v}"]`}`), text = s => p.textContent(s);
    await p.goto(FILE); await shot('1-start');
    // one whole argument between strangers
    await act('deal'); await shot('2-openings'); await act('lean', 1); await shot('3-questions'); await act('lean', 0); await act('ask', 'bet'); await shot('4-your-question');
    const before = await text('body > main'); ok(`${tag} strangers stay strangers until the end`, !Object.values(L.names).some(n => before.includes(n[0])) && !before.includes('What this rests on'));
    await act('land', 'b'); await shot('5-someone-else'); await act('cross'); await shot('6-across'); await act('stay'); await shot('7-who-they-were');
    ok(`${tag} names and sources are shown at the end`, (await p.locator('.isles .island').count()) === 2 && (await p.locator('.rests').count()) > 6);
    ok(`${tag} crossing over changes where you live`, (await p.locator('.isles figure').first().textContent()).includes('You live here'));
    await p.locator('.rests summary').first().click(); await p.locator('.rests').first().scrollIntoViewIfNeeded(); await shot('8-a-rule');
    await p.reload(); ok(`${tag} remembers where you landed`, (await text('main')).includes('Where you’ve landed'));
    if (tag === 'phone') { // every pair that can argue, on every question
      let n = 0;
      await Promise.all(L.questions.map(async q => { // one browser profile per question, side by side
        const c2 = await browser.newContext({ viewport, reducedMotion: 'reduce' }), p = await c2.newPage(), ids = Object.keys(q.cells), text = s => p.textContent(s), act = (a, v) => p.click(`[data-do=${a}]${v === undefined ? '' : `[data-v="${v}"]`}`);
        p.setDefaultTimeout(20000); p.on('pageerror', e => ok(`${q.id} page error: ${e.message}`, false)); await p.goto(FILE);
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
          await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await p.click(`label:has(#q-${q.id})`); await p.click('#pick summary');
          await p.selectOption('#pa', ids[i]); await p.selectOption('#pb', ids[j]); await p.click('#named'); await act('lean', -1); await act('lean', 1); await act('ask', L.extras[n % 3].id); await act('land', n % 2 ? 'a' : 'b'); await act('stay');
          const t = await text('main'); n++;
          ok(`.${q.id} ${ids[i]} v ${ids[j]}`, !/undefined|null|NaN/.test(t) && (await text('.split')).length > 20 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
        await c2.close();
      }));
      ok(`all ${n} pairings play through to the end`, true);
      const el = q => p.evaluate(s => [...document.querySelectorAll(s)].filter(b => b.getBoundingClientRect().height < 44).length, q); ok('buttons are big enough for a thumb', (await el('.btn')) === 0);
    }
    if (tag === 'phone') { // twenty strangers in a row: no crash, no repeated pair while there are new ones
      await p.evaluate(() => localStorage.clear()); await p.reload(); const met = new Set(); let twice = 0;
      await act('deal'); for (let i = 0; i < 20; i++) { await act('lean', 0); await act('lean', 0); await act('ask', 'leave'); await act('land', 'a'); await act('stay'); const k = (await p.locator('.isles b').allTextContents()).sort().join(); if (met.has(k)) twice++; met.add(k); await act('again'); }
      ok(`twenty pairs, ${twice} repeated`, twice === 0);
    }
    await ctx.close();
  }
  await browser.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})();
