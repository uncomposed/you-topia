// Plays whole games with random choices: node prototypes/kings/test.js page.html [shots-folder]
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const [page_, shots] = process.argv.slice(2), b = await chromium.launch(); let bad = 0; const seen = {}, cases = {}, tally = { lost: 0, reopen: 0 };
  const jobs = [[390, 844, 14], [360, 740, 6], [1366, 768, 10]].flatMap(([w, h, n]) => Array.from({ length: n }, (_, g) => [w, h, g]));
  const play = async ([w, h, g]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.setDefaultTimeout(6000); const errs = [];
    p.on("pageerror", e => errs.push(e.message)); await p.route("**fonts.g**", r => r.abort());
    await p.goto("file://" + path.resolve(page_)); const pick = a => a[Math.floor(Math.random() * a.length)]; let steps = 0, did = {};
    for (; steps < 320; steps++) {
      const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) errs.push("wider than the screen by " + wide);
      const title = await p.locator("main h1, main h2").first().innerText();
      if (/undefined|null|NaN|\[object/.test(await p.locator("main").innerText())) errs.push("stray value on: " + title);
      if (shots && g === 0 && !did[title]) { did[title] = 1; await p.screenshot({ path: `${shots}/${w}-${String(steps).padStart(3, "0")}.png` }); }
      const tall = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (w > 1000) seen[title] = Math.max(seen[title] ?? 0, tall);
      if (title === "What your utopias became") break;
      if (title === "Who is playing?") { await p.fill("#n0", "Ada <b>"); await p.fill("#n1", "Bo"); await p.fill("#u0", "Long & Low"); await p.click("[data-act=names]"); continue; }
      if (title === "Do you still want this law?") tally.reopen++; if (/lost (its|one)/.test(title)) tally.lost++;
      const c = await p.locator(".story").count(); if (c && await p.locator("[data-act=rule]").count()) cases[title] = (cases[title] || 0) + 1;
      if (Math.random() < .06 && await p.locator("#back").isVisible()) { await p.click("#back"); continue; }
      const go = p.locator("main > .in > .go:not([disabled]):not(.quiet)"); if (await go.count() && Math.random() < .8) { await go.first().click(); continue; }
      const sum = p.locator("main details:not([open]) summary"); if (await sum.count() && Math.random() < .15) { const at = await p.evaluate(() => [...document.querySelectorAll("main details")].findLastIndex(d => !d.open)), d = p.locator("main details").nth(at); await d.locator("summary").click(); const t = d.locator("textarea"); if (await t.count()) { await t.fill(`My own <i>words</i> ${steps}`); await d.locator("button").click(); } else if (await d.locator("button").count()) await d.locator("button").first().click(); continue; }
      const all = await p.locator("main .pick button:visible").all(); if (all.length) await pick(all).click(); else if (await go.count()) await go.first().click();
    }
    if (steps >= 320) errs.push("never finished");
    else { const laws = await p.locator("main section .law").count(); if (laws !== 8) errs.push("laws at the end: " + laws); await p.click("[data-act=copy]"); const t = await p.locator("#out").inputValue(); if ((t.match(/^Law: /gm) || []).length !== 8) errs.push("the copied record is short"); await p.reload(); if (await p.locator("main h2").first().innerText() !== "What your utopias became") errs.push("a reload lost the game"); }
    if (errs.length) { bad++; console.log(w, g, [...new Set(errs)].slice(0, 5)); }
    await p.close();
  };
  // Four games at a time.
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await play(jobs.shift()); }));
  console.log("games with faults:", bad); console.log("laptop, pixels below the fold:", seen); console.log("cases dealt:", cases); console.log(tally); await b.close(); process.exit(bad ? 1 : 0);
})();
