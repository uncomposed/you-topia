// Plays every case, on a phone and a laptop: node prototypes/trouble/test.js [page.html]. Build first.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const page = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '../../_site/trouble.html'));
async function play(browser, name, viewport, colorScheme) {
  const ctx = await browser.newContext({ viewport, colorScheme, reducedMotion: 'reduce' }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(String(e))); await p.goto(page);
  const D = JSON.parse(await p.textContent('#data')); let n = 0;
  const fits = async at => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('main button,main p,.namer b')].every(e => e.scrollWidth <= e.clientWidth + 1)), `${name}: too wide at ${at}`);
  for (const i of D.order) for (const t of Object.keys(D.troubles)) {
    const c = D.islands[i].cases[t], at = `${i}/${t}`;
    await p.selectOption('#pick', i); await p.click(`[data-send=${t}]`); await fits(at + ' guess');
    assert.equal(await p.locator('.bet').count(), c.bets.length);
    await p.click(`[data-bet=${c.bets[n % c.bets.length]}]`);
    for (let k = 0; k < c.steps.length; k++) { assert.equal(await p.locator('.steps > li').count(), k + 1, at); await p.click('[data-more="1"]'); }
    const pays = await p.innerText('#pays');
    if (c.pays.length) assert.equal(await p.locator('#pays dt').count(), c.pays.length, at); else assert(/doesn’t say/.test(pays), at);
    for (const d of await p.locator('.steps details').all()) await d.locator('summary').click();
    assert(!/undefined|null|NaN/.test(await p.innerText('main')), at); await fits(at + ' story');
    if (n % 5 === 0) { await p.click('[data-stay=go]'); assert.equal(await p.getAttribute('[data-stay=go]', 'aria-pressed'), 'true'); }
    n++;
  }
  await p.reload(); await p.click('#toLog'); assert.equal(await p.locator('.log .marks').count(), D.order.length, 'choices survive a reload'); await fits('compare');
  await p.locator('.log [data-open]').nth(3).click(); assert.equal(await p.locator('#pays').count(), 1);
  assert.deepEqual(errors, []); console.log(`ok   ${name}: ${n} cases`); await ctx.close();
}
(async () => { const b = await chromium.launch();
  try { await Promise.all([play(b, 'phone 390', { width: 390, height: 844 }, 'light'), play(b, 'small phone 360, dark', { width: 360, height: 640 }, 'dark'), play(b, 'laptop', { width: 1366, height: 768 }, 'light')]); }
  catch (e) { console.error('FAIL', e.message); process.exitCode = 1; } finally { await b.close(); } })();
