// Plays the worst-off lens in a real browser, on a phone and a laptop. Needs Playwright for Node.
//   python scripts/build_lens_page.py && node tests/lens.js [folder for screenshots]
const { chromium } = require('playwright'), path = require('path');
const U = 'file://' + path.resolve(__dirname, '../dist-lens/index.html'), SHOTS = process.argv[2];
let failed = 0;
async function run(browser, tag, options) {
  const p = await (await browser.newContext(options)).newPage(); p.setDefaultTimeout(5000);
  const ok = (name, v) => { if (!v) failed++; console.log(`${v ? 'ok  ' : 'FAIL'} ${tag} ${name}`); };
  p.on('pageerror', e => ok('no page error: ' + e.message, false)); p.on('console', m => m.type() === 'error' && ok('no console error: ' + m.text(), false));
  const shot = async (n, full) => { ok(`${n} fits the width`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (SHOTS) { await p.waitForTimeout(1700); await p.screenshot({ path: `${SHOTS}/${tag}-${n}.png`, fullPage: !!full }); } };
  const go = async h => { await p.goto(U + h); await p.waitForTimeout(60); }, text = (s = 'main') => p.textContent(s);
  const pick = async (isle, who) => { await go('#' + isle); await p.click(`[data-pick="${who}"]`); await p.waitForSelector('.finding'); };
  await go(''); await shot('sea'); ok('thirteen islands', await p.locator('.isles li').count() === 13);
  await go('#plato-republic'); await shot('meet'); ok('eight people to choose from', await p.locator('.person').count() === 8);
  await pick('plato-republic', 'plato-slave'); await shot('answer'); await shot('answer-whole', true);
  ok('a silence is not read as fine', (await text('.finding')).includes('can’t rule that out')); ok('newborn is not asked about votes', (await text('#w-plato-infant')).includes('Not asked'));
  await p.locator('#w-plato-infant summary').first().click(); await p.locator('#w-plato-infant').scrollIntoViewIfNeeded(); await shot('rule'); ok('the rule is there, with its place in the book', /newborn[^]*Book V/.test(await text('#w-plato-infant details[open]')));
  await p.click('[data-settle="plato-infant"]'); ok('changing your mind is kept', (await text('#stand')).includes('Newborn'));
  await pick('bellamy-looking-backward', 'bel-refuser'); ok('agreement', (await text('.finding')).includes('agree with you'));
  await pick('kropotkin-commune', 'kro-worker'); ok('a tie is left to the visitor', (await text('.finding')).includes('cannot choose')); await shot('tie');
  await pick('rousseau-republic', 'rou-woman'); await shot('silent', true);
  await pick('summer-camp-forever', 'scf-sea'); ok('nobody fails, and it says why', (await text('.finding')).includes('leaves so much open')); await shot('open', true);
  await go('#gilman-herland'); ok('no giveaway in the descriptions', !/hardest|least secure/.test(await text()));
  await go('#kropotkin-commune'); await p.click('[data-again]'); ok('no giveaway on a second look', !/hardest/.test(await text()));
  await go('#worst-off'); await shot('thirteen', true); await p.click('[data-focus=safety]'); await shot('safety', true); ok('one question at a time', (await text()).includes('Someone gets a no'));
  await p.selectOption('#where', 'more-utopia'); await p.click('[data-deal]'); ok('a life is dealt', await p.locator('.dealt .marks').count() === 1); await shot('dealt');
  await go('#how'); await shot('how', true);
  await p.reload(); await go('#plato-republic'); ok('picks are remembered', (await text('#stand')).includes('You say'));
  const small = await p.evaluate(() => [...document.querySelectorAll('button, .btn, select')].filter(b => b.offsetHeight && b.offsetHeight < 44).map(b => b.textContent)); ok('buttons are big enough to tap ' + small, !small.length);
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([
    run(b, 'phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }),
    run(b, 'small', { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }),
    run(b, 'laptop', { viewport: { width: 1366, height: 768 } }),
    run(b, 'dark', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }),
  ]);
  await b.close(); process.exit(failed ? 1 : 0);
})();
