{
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const KEY = "philosopher-kings-2", SEEN = "philosopher-kings-seen";
const PLAN = [["names"], ["found", 0], ["found", 1], ["era", 0], ["turn", 0], ["turn", 1], ["turn", 0], ["turn", 1],
  ["era", 1], ["review", 0], ["review", 1], ["turn", 0], ["turn", 1],
  ["era", 2], ["recall", 0], ["review", 0], ["recall", 1], ["review", 1], ["turn", 0], ["turn", 1], ["move", 0], ["move", 1], ["hard", 0], ["hard", 1], ["book"]];
const fresh = () => ({ at: -1, era: 0, pl: [{ name: "", place: "", p: [] }, { name: "", place: "", p: [] }], laws: [], used: [], t: {}, shared: null, began: 0, ended: 0 });
let G = fresh(), past = [], drafts = {}, dealt = {}, sure = false;

const P = i => G.pl[i], cls = i => i ? "b" : "a";
const caseOf = id => CASES.find(c => c.id === id);
const law = id => G.laws.find(l => l.id === id);
const mine = i => G.laws.filter(l => l.p === i && l.status !== "dropped");
const pText = p => p in PRINCIPLES ? PRINCIPLES[p] : p;
const place = i => esc(P(i).place), name = i => esc(P(i).name);
const cap = t => t[0].toUpperCase() + t.slice(1);
const list = a => a.map(x => `“${x}”`).join(" and ");

// A reason is a principle (p), a practical reason that rests on a fact of the era (f), an earlier law (l) or the ruler's own words (w).
const alive = g => g.dead ? false : g.t === "f" ? FACTS[g.f].eras.includes(G.era) : g.t === "l" ? !!law(g.v) && law(g.v).status !== "dropped" : true;
const gText = g => g.t === "p" ? pText(g.v) : g.t === "l" ? law(g.v).text : g.v;
const why = g => g.dead ? "You both said this isn't true any more." : g.t === "f" ? FACTS[g.f].gone : "You dropped that law.";
const gone = l => l.grounds.filter(g => !alive(g));
const bare = l => gone(l).length === l.grounds.length;
// Laws to look at again when an era changes, most urgent first and at most two.
const urgency = l => bare(l) ? 3 : l.verdict === "cracked" || l.verdict === "disputed" ? 2 : gone(l).length ? 1 : 0;
// The game can't tell if a reason in a player's own words is still true, so it asks both players once in each new era.
const unchecked = i => mine(i).flatMap(l => l.grounds.filter(g => g.t === "w" && !g.dead && g.e !== G.era).map(g => ({ l, g })))[0];
const due = i => mine(i).filter(urgency).sort((a, b) => urgency(b) - urgency(a)).slice(0, 2).map(l => l.id);

// Pick the case that strains this ruler's principles most. Prefer a subject they have ruled on, and cases not seen on this device.
function deal(i) {
  if (G.era === 2 && G.shared) return G.shared;
  if (dealt[G.at]) { G.used.push(dealt[G.at]); if (G.era === 2) G.shared = dealt[G.at]; return dealt[G.at]; }
  let seen = []; try { seen = JSON.parse(localStorage.getItem(SEEN)) || []; } catch {}
  const who = G.era === 2 ? [0, 1] : [i];
  const score = c => who.reduce((n, w) => n + c.o.filter(x => x.s.some(s => P(w).p.includes(s))).length + (G.era && G.laws.some(l => l.p === w && l.topic === c.topic) ? 2 : 0), Math.random() * 3 - 4 * seen.filter(x => x === c.id).length);
  const best = CASES.filter(c => c.era === G.era && !G.used.includes(c.id)).map(c => [score(c), c.id]).sort((a, b) => b[0] - a[0])[0][1];
  dealt[G.at] = best; G.used.push(best); try { localStorage.setItem(SEEN, JSON.stringify([...seen, best].slice(-60))); } catch {}
  if (G.era === 2) G.shared = best;
  return best;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ G, drafts, dealt, past: past.slice(-40) })); } catch {} }
function next() {
  G.at++; G.t = {};
  const [k, x] = PLAN[G.at];
  if (k === "era") G.era = x;
  if (k === "turn") { G.t = { sub: "rule", c: deal(x), grounds: [], round: 1, hist: [] }; if (!G.began) G.began = Date.now(); }
  if (k === "review") { if (!mine(x).length) return next(); look(x); }
  if (k === "recall") G.t = { got: [] };
  if (k === "book") G.ended = Date.now();
}
function look(i) { const d = due(i); G.t = { sub: unchecked(i) ? "still" : d.length ? "lost" : "reopen", todo: d, n: 0, grounds: [] }; }
function draw(focus = true) {
  document.body.dataset.era = G.era;
  $("#scene").innerHTML = scene();
  const [k, x] = G.at < 0 ? ["start"] : PLAN[G.at];
  $("#back").hidden = !past.length || G.at < 0;
  $("#laws").hidden = G.at < 3 || k === "book" || (k === "recall" && !G.t.done);
  $("main").innerHTML = VIEW[k](x);
  document.querySelectorAll("main textarea[id]").forEach(e => { const v = drafts[G.at + e.id]; if (v) { e.value = v; e.closest("details").open = true; } });
  save();
  if (focus) { scrollTo(0, 0); $("main .turn, main h1, main h2")?.focus({ preventScroll: true }); }
}
const head = (i, small) => i === 2 ? `<div class="turn both" tabindex="-1"><span>${name(0)}</span><span class="vh"> and </span><span>${name(1)}</span></div>`
  : `<div class="turn ${cls(i)}" tabindex="-1"><span>${name(i)} holds the phone</span><small>${small || ""}</small></div>`;
const H = t => `<h2 tabindex="-1">${t}</h2>`;
const btn = (act, label, v = "", small = "", on) => `<button type="button" data-act="${act}" data-v="${esc(v)}"${on === undefined ? "" : ` aria-pressed="${on}"`}>${label}${small ? `<small>${small}</small>` : ""}</button>`;
const go = (act, label, q) => `<button type="button" class="go ${q ? "quiet" : ""}" data-act="${act}">${label}</button>`;
const ready = (ok, act, label, hint) => ok ? go(act, label) : `<p class="need" role="status">${hint}</p>`;
const lawBox = (l, extra = "") => `<div class="law ${cls(l.p)}">${esc(l.text)}${extra}</div>`;
const own = (id, label, hint, tip = "") => `<details><summary>${label}</summary><label for="${id}">${hint}</label>${tip ? `<p class="hint" id="${id}tip">${tip}</p>` : ""}<textarea id="${id}" rows="2" maxlength="180"${tip ? ` aria-describedby="${id}tip"` : ""}></textarea><p class="bad" role="alert"></p>${go(id, "Use my words", true)}</details>`;
const AS_LAW = i => `Write it as a law for everyone in ${place(i)}. For example: “Anyone who…” or “Nobody may…”`;
const because = gs => gs.map(g => esc(gText(g))).join(". Also: ");
const founded = i => `<p class="founded"><b>${place(i)} was founded on:</b> ${P(i).p.map(p => esc(pText(p))).join(". ")}.</p>`;
// The case, the ruling and its reasons stay in view for the whole argument.
const file = (i, c) => `<details class="file"><summary>The case: ${esc(c.title)}</summary><p>${c.text}</p></details>${lawBox({ p: i, text: G.t.text }, `<small>Because: ${because(G.t.grounds)}.</small>`)}`;

function reasons(i, l) {
  const t = G.t.grounds, c = caseOf(l ? l.c : G.t.c), opt = c.o.find(x => x.law === G.t.text);
  const has = (a, v) => t.some(g => g.t === a && g.v === v), was = (a, v) => l && !G.t.changed && l.grounds.some(g => g.t === a && g.v === v);
  const rows = P(i).p.filter(p => !was("p", p) && !opt?.s.includes(p)).map(p => btn("ground", esc(pText(p)), "p|" + p, "A founding principle", has("p", p)));
  if (opt && FACTS[opt.f].eras.includes(G.era) && !was("f", opt.why)) rows.unshift(btn("ground", opt.why, `f|${opt.why}|${opt.f}`, "A practical reason", has("f", opt.why)));
  mine(i).filter(x => x.id !== l?.id && x.topic === c.topic).forEach(x => rows.push(btn("ground", esc(x.text), "l|" + x.id, "A law you already made", has("l", x.id))));
  if (l && G.t.changed) l.grounds.filter(g => g.t === "w").forEach(g => rows.push(btn("ground", esc(g.v), "w|" + g.v, "Your reason last time", has("w", g.v))));
  t.filter(g => g.t === "w" && !(l && l.grounds.some(x => x.v === g.v))).forEach(g => rows.push(btn("ground", esc(g.v), "w|" + g.v, "In your own words", true)));
  return `<div class="pick two">${rows.join("")}</div>${own("ownwhy", "Give a reason in your own words", "Because…")}`;
}

const VIEW = {
  start: () => `<div class="in"><h1 tabindex="-1">Philosopher Kings</h1>
    <p class="story">A talking game for two people and one phone. You each rule a utopia. People bring you their problems, and every ruling becomes law.</p>
    <ol class="steps"><li><b>One of you rules.</b> Tomas won't work, but he wants supper. “No work, no supper.”</li>
    <li><b>You say why.</b> “We need every pair of hands.”</li>
    <li><b>The other speaks for whoever loses.</b> “You promised that nobody goes without!”</li></ol>
    <p>Then the world changes. If nobody's hands are needed any more, does Tomas still go hungry?</p>
    <p class="hint">There are eight rulings, no right answers and no winner.</p>
    ${go("begin", "Start a game")}</div>`,
  names: () => `<div class="in">${H("Who is playing?")}
    <div class="row">${[0, 1].map(i => `<div><label for="n${i}">${i ? "Second" : "First"} ruler's name</label><input id="n${i}" maxlength="16" autocomplete="off" value="${esc(drafts["n" + i] ?? P(i).name)}"><label for="u${i}">Name of their utopia</label><input id="u${i}" maxlength="22" autocomplete="off" value="${esc(drafts["u" + i] ?? "")}" placeholder="${i ? "Such as Tidewater" : "Such as Long Meadow"}"></div>`).join("")}</div>
    <p class="hint">If you leave a utopia's name empty, we'll use the ruler's name.</p><p id="err" class="bad" role="alert"></p>${go("names", "Next")}</div>`,
  found: i => { const p = P(i).p; return head(i, "Found your utopia") + `<div class="in">${H(`What will ${place(i)} never give up?`)}
    <p>Choose three principles. ${name(1 - i)} will hold you to them, and later you'll have to remember them.</p>
    <div class="pick half">${Object.entries(PRINCIPLES).map(([k, t]) => btn("prin", t, k, "", p.includes(k))).join("")}${p.filter(k => !(k in PRINCIPLES)).map(k => btn("prin", esc(k), k, "", true)).join("")}</div>
    <p class="bad" id="full" role="alert"></p>
    ${ready(p.length === 3, "founded", i ? `Found ${place(i)}` : `Found ${place(i)}, then pass to ${name(1)}`, p.length ? `Choose ${3 - p.length} more.` : "Choose three.")}
    ${own("ownp", "Write your own principle", "Our principle")}
    <details><summary>Borrow three from a famous utopia</summary><div class="pick">${BORROW.map((b, n) => btn("borrow", b.name, n, b.p.map(x => PRINCIPLES[x]).join(". ") + ".")).join("")}</div><p class="hint">This is our short reading of each book, not the author's own list.</p></details></div>`; },
  era: e => `${head(2)}<div class="in">${H(ERAS[e].name)}<p class="story">${ERAS[e].text}</p>
    ${[`<p>You'll each rule on two cases. When it isn't your turn, you speak for whoever loses by the ruling.</p>`, `<p>Some of the reasons you gave may not be true any more. Look back at your laws first. Then you'll each rule on one new case.</p>`,
    `<p>First, a memory test: what did you found your utopia on? Then look back at your laws. After that comes the last case, and you'll both rule on it.</p>`][e]}${go("next", e ? "Look back" : `Pass to ${name(0)} for the first case`)}</div>`,
  turn: i => TURN[G.t.sub](i, caseOf(G.t.c), 1 - i),
  recall: i => { const got = G.t.got, right = got.filter(k => P(i).p.includes(k)).length;
    const pool = [...new Set([...P(i).p, ...Object.keys(PRINCIPLES)])].sort((a, b) => pText(a).localeCompare(pText(b)));
    return head(i, "Memory test") + `<div class="in">` + (G.t.done
      ? `${H(right === 3 ? "You remembered all three" : `You remembered ${right} of your 3`)}<p>${place(i)} was founded on:</p>${P(i).p.map(k => `<div class="law ${cls(i)}">${esc(pText(k))}<small>${got.includes(k) ? "You remembered this." : "You forgot this."}</small></div>`).join("")}${go("next", "Look back at the laws")}`
      : `${H(`What did you found ${place(i)} on?`)}<p>Choose the three principles you started with. ${name(1 - i)}, don't help.</p><div class="pick half">${pool.map(k => btn("recall", esc(pText(k)), k, "", got.includes(k))).join("")}</div><p class="bad" id="full" role="alert"></p>${ready(got.length === 3, "recalled", "Check", `Choose ${3 - got.length} more.`)}`) + `</div>`; },
  review: i => REVIEW[G.t.sub](i, 1 - i, law(G.t.todo[G.t.n])),
  move: i => { const j = 1 - i; return head(i, "One last question") + `<div class="in">${H(`Would you move to ${place(j)}?`)}
    <p>You wouldn't get to choose who you'd be there. These are its laws:</p>
    <ul class="steps">${mine(j).map(l => `<li><b>${esc(l.title)}:</b> ${esc(l.text)}</li>`).join("") || "<li>It has no laws left.</li>"}</ul>
    <div class="pick">${["Yes", "Only if some laws changed", "No"].map(v => btn("move", v, v)).join("")}</div></div>`; },
  hard: i => head(i, "Looking back") + `<div class="in">${H("Which of your rulings was hardest?")}
    <div class="pick">${G.laws.filter(l => l.p === i).map(l => btn("hard", esc(l.title), l.id, esc(l.text))).join("")}${btn("hard", "None of them were hard", "none")}</div></div>`,
  book: () => { const two = [0, 1].map(i => G.laws.find(l => l.p === i && l.c === G.shared));
    return head(2) + `<div class="in">${H("What your utopias became")}
    <p>You both ruled on “${esc(caseOf(G.shared).title)}”. ${caseOf(G.shared).ask}</p>
    <div class="row">${two.map((l, i) => lawBox(l, `<small>${place(i)}</small>`)).join("")}</div>
    <div class="row">${[0, 1].map(i => `<section><h2>${place(i)}</h2>${founded(i)}<p>Would ${name(1 - i)} move here? <b>${esc(P(1 - i).move)}.</b><br>Hardest ruling: <b>${P(i).hard === "none" ? "none of them" : esc(law(P(i).hard).title)}.</b></p>${G.laws.filter(l => l.p === i).map(l => lawBox(l, story(l))).join("")}</section>`).join("")}</div>
    ${KEYNOTE}${go("copy", "Copy the whole game")}<p id="err" role="status"></p><textarea id="out" rows="6" hidden readonly aria-label="The whole game as text"></textarea>${go("again", "Play again", true)}</div>`; },
};
const STATE = { fits: "You both said it fits.", unopposed: "Nobody objected.", cracked: "Cracked: you both said it doesn't fit.", disputed: "Disputed: you couldn't agree if it fits.", mended: "Mended: you both accepted the new reason." };
const JOINT = { fits: "Together: it fits", mended: "Together: it fits now", cracked: "Together: it doesn't fit", disputed: "Together: you couldn't agree" };
const state = l => l.status === "dropped" ? "Dropped." : STATE[l.verdict];
const story = l => `<small><b>${state(l)}</b></small><ol class="hist">${l.hist.map(h => `<li>${esc(h)}</li>`).join("")}</ol>`;

const KEYNOTE = `<p class="hint">Each law is a stone on its island. A cracked stone doesn't fit, a leaning stone is disputed, a white band means it was mended, and a fallen stone was dropped.</p>`;
const TURN = {
  rule: (i, c) => { const old = mine(i).filter(l => l.topic === c.topic), twice = G.era === 2 && G.laws.some(l => l.c === c.id);
    return head(i, "Read this out loud, then rule") + `<div class="in">${twice ? `<p class="hint">This is the same case ${name(1 - i)} just ruled on. Now it has come to ${place(i)}.</p>` : ""}${H(c.title)}<p class="story">${c.text}</p>
    ${old.length ? `<p class="hint">Your law from before:</p>${old.map(l => lawBox(l)).join("")}` : ""}
    <p class="ask">${c.ask}</p><div class="pick tri">${c.o.map((x, n) => btn("rule", x.label, n, "The law: " + x.law)).join("")}</div>${own("ownrule", "Make a different ruling", "Your law", AS_LAW(i))}</div>`; },
  why: (i, c, j) => head(i, "Say why") + `<div class="in">${H("Why is this the law?")}${lawBox({ p: i, text: G.t.text })}
    <p>Choose one reason or more.</p>${reasons(i)}${ready(G.t.grounds.length, "reasoned", `Pass to ${name(j)}`, `Choose a reason, then pass to ${name(j)}.`)}</div>`,
  attack: (i, c, j) => { const op = c.o[G.t.n], foe = op?.foe || G.t.foe;
    if (!foe) return head(j, "Find who loses") + `<div class="in">${H("Who loses by this law?")}${file(i, c)}<div class="pick">${[...new Set(c.o.map(x => x.foe))].map(f => btn("foe", esc(cap(f)), f)).join("")}${btn("foe", "Somebody else", "somebody who loses by this law")}${btn("noattack", "Nobody. I have no objection")}</div></div>`;
    const broken = P(i).p.filter(p => !op || op.s.includes(p)), clash = mine(i).filter(l => l.topic === c.topic && l.text !== G.t.text);
    return head(j, `Speak for ${esc(foe)}`) + `<div class="in">${H(`What would ${esc(foe)} say?`)}${file(i, c)}${founded(i)}
    <div class="pick">${op ? btn("attack", `“${esc(op.says)}”`, op.says) : ""}
    ${broken.map(p => btn("attack", `“You promised: ${esc(pText(p).toLowerCase())}. This law breaks that.”`, `You promised: ${pText(p).toLowerCase()}. This law breaks that.`)).join("")}
    ${clash.map(l => btn("attack", `“You already have a law about this: ${esc(l.text)} Which one do you mean?”`, `You already have a law about this: ${l.text} Which one do you mean?`)).join("")}</div>
    ${own("ownattack", "Say it in your own words", "Your objection")}
    <div class="pick">${btn("noattack", "I have no objection", "", "The law stands without an argument")}</div></div>`; },
  reply: (i, c, j) => head(2) + `<div class="in">${H("Put the phone down and argue")}${file(i, c)}${founded(i)}
    <p class="story"><b>${name(j)}:</b> “${esc(G.t.said)}”</p>
    <p>${name(j)}, say more. ${name(i)}, answer. When you are done, ${name(i)} chooses:</p>
    ${G.t.changing ? `<p class="ask">What is the new ruling?</p><div class="pick tri">${c.o.map((x, n) => x.law === G.t.text ? "" : btn("rule", x.label, n, "The law: " + x.law)).join("")}</div>${own("ownrule", "Make a different ruling", "Your law", AS_LAW(i))}`
      : `<div class="pick">${btn("stand", "I stand by my ruling")}${G.t.round < 2 ? btn("changing", "I'll change my ruling") : ""}</div>${own("except", "Keep it, but add an exception", "Except when…")}`}</div>`,
  settle: (i, c) => head(2) + `<div class="in">${H("Decide together")}${file(i, c)}${founded(i)}
    <p class="story">You don't have to like this law. Does it fit what ${place(i)} was founded on?</p>
    <div class="pick tri">${btn("settle", "Yes, it fits", "fits", "Its stone stands straight on the island")}${btn("settle", "No, it doesn't fit", "cracked", "It stays the law, but its stone cracks" + (G.era < 2 ? ". You'll meet it again" : ""))}${btn("settle", "We can't agree", "disputed", "It stays the law, but its stone leans" + (G.era < 2 ? ". You'll meet it again" : ""))}</div></div>`,
};
const choices = (keep, small) => `<div class="pick">${btn("keep", keep, "", small)}${btn("amend", "Change what it says")}${btn("drop", "Drop it", "", "Its stone falls")}</div>`;
const caseOpen = l => `<details class="file" open><summary>The case: ${esc(l.title)}</summary><p>${caseOf(l.c).text}</p></details>`;
const REVIEW = {
  still: (i, j) => { const { l, g } = unchecked(i); return head(2) + `<div class="in">${H("Is this reason still true?")}<p>${ERAS[G.era].text}</p>${caseOpen(l)}${lawBox(l)}
    <p class="story"><b>${name(i)} said:</b> “${esc(g.v)}”</p><p>Decide together.</p><div class="pick">${btn("still", "Yes, it's still true", "yes")}${btn("still", "No, not any more", "no")}</div></div>`; },
  lost: (i, j, l) => { const g = gone(l), left = l.grounds.filter(alive);
    return head(i, g.length ? "The world has changed" : "Unfinished business") + `<div class="in">${H(bare(l) ? "This law has lost its reason" : g.length ? "This law has lost one of its reasons" : l.verdict === "cracked" ? "This law is cracked" : "You never agreed on this law")}
    ${caseOpen(l)}${lawBox(l, `<small>${g.map(x => `You said: <s>${esc(gText(x))}</s>. ${why(x)}`).join("<br>")}${left.length ? `${g.length ? "<br>Still true" : "Because"}: ${because(left)}.` : ""}</small>`)}${founded(i)}
    <p>${name(j)}, say what you would do. Then ${name(i)} decides.</p>
    ${left.length && !["cracked", "disputed"].includes(l.verdict) ? `<div class="pick">${btn("same", "Keep it", "", "The reason that is left is enough")}${btn("amend", "Change what it says")}${btn("drop", "Drop it", "", "Its stone falls")}</div>` : choices("Keep it", bare(l) ? "You'll need a new reason" : "You'll need a better reason")}</div>`; },
  reopen: (i, j) => head(j, `Look at ${place(i)}'s laws`) + `<div class="in">${H("Which law looks wrong now?")}
    <p>${name(i)}'s reasons all still hold. But the world has changed. Choose a law for ${name(i)} to think about again.</p>
    <div class="pick">${mine(i).map(l => btn("reopen", esc(l.text), l.id, esc(l.title) + ". Because: " + because(l.grounds))).join("")}${btn("next", "They all still make sense")}</div></div>`,
  again: (i, j, l) => head(i, `${name(j)} wants you to think again`) + `<div class="in">${H("Do you still want this law?")}
    ${caseOpen(l)}${lawBox(l, `<small>Because: ${because(l.grounds)}.</small>`)}${founded(i)}<p>${name(j)}, say why it looks wrong now. Then ${name(i)} decides.</p>
    <div class="pick">${btn("same", "Keep it as it is")}${btn("amend", "Change what it says")}${btn("drop", "Drop it", "", "Its stone falls")}</div></div>`,
  amend: (i, j, l) => head(i, "Change your law") + `<div class="in">${H("What does it say now?")}${caseOpen(l)}${lawBox(l)}<div class="pick">${caseOf(l.c).o.filter(x => x.law !== l.text).map(x => btn("amended", esc(x.law), x.law)).join("")}</div>${own("ownamend", "Write a different one", "Your law", AS_LAW(i))}</div>`,
  newwhy: (i, j, l) => head(i, "Say why") + `<div class="in">${H("Why should it be the law now?")}${lawBox({ p: i, text: G.t.text })}<p>Choose one reason or more.</p>${reasons(i, l)}${ready(G.t.grounds.length, "rewhy", `Show it to ${name(j)}`, "Choose a reason.")}</div>`,
  accept: (i, j, l) => head(2) + `<div class="in">${H("Does it fit now?")}${caseOpen(l)}${lawBox({ p: i, text: G.t.text }, `<small>Because: ${because(G.t.grounds)}.</small>`)}${founded(i)}<p>${name(j)}, object if you can. Then decide together.</p>
    <div class="pick tri">${btn("accept", "Yes, it fits", "mended", "Its stone is mended")}${btn("accept", "No, it doesn't fit", "cracked", "It stays the law, but its stone cracks")}${btn("accept", "We can't agree", "disputed", "It stays the law, but its stone leans")}</div></div>`,
};

function record() {
  const out = [`Philosopher Kings, ${Math.max(1, Math.round((G.ended - G.began) / 60000))} minutes from the first case to the end`];
  [0, 1].forEach(i => { const p = P(i); out.push("", `${p.place}, ruled by ${p.name}`, "Founded on: " + p.p.map(pText).join(". ") + ".", `Remembered later: ${p.p.filter(k => (p.recall || []).includes(k)).length} of 3`);
    G.laws.filter(l => l.p === i).forEach(l => out.push("", l.title, "Law: " + l.text, state(l), ...l.hist.map(h => "- " + h)));
    out.push("", "Hardest ruling: " + (p.hard === "none" ? "none of them" : law(p.hard).title), `Would ${P(1 - i).name} move here? ${P(1 - i).move}`); });
  return out.join("\n");
}
const plain = gs => gs.map(gText).join(". Also: ");
const cur = () => law(G.t.todo[G.t.n]);
const era = () => ERAS[G.era].name.replace("The", "the");
function enact(verdict) {
  const t = G.t, c = caseOf(t.c);
  G.laws.push({ id: "L" + (G.laws.length + 1), p: PLAN[G.at][1], c: c.id, era: G.era, topic: c.topic, title: c.title, text: t.text, grounds: t.grounds, verdict, status: "stands", fresh: true, hist: t.hist });
  next();
}
function reviewed() { const t = G.t; Object.assign(t, { grounds: [], text: "", changed: false }); t.n++; if (t.n < t.todo.length) t.sub = "lost"; else next(); }
const toggle = (a, v) => { const n = a.indexOf(v); if (n >= 0) a.splice(n, 1); else if (a.length < 3) a.push(v); else return "You already have three. Tap one of them to take it away first."; };
const words = id => $("#" + id).value.trim().replace(/\s+/g, " ");
const stop = t => /[.!?]$/.test(t) ? t : t + ".";
const take = () => { if ($("#ownwhy") && words("ownwhy")) TICK.ownwhy(); };

// Ticks redraw the same step, so they aren't steps for Back.
const TICK = { prin: v => toggle(P(PLAN[G.at][1]).p, v), recall: v => toggle(G.t.got, v),
  ground: v => { const [t, x, f] = v.split("|"), n = G.t.grounds.findIndex(g => g.t === t && g.v === x); n >= 0 ? G.t.grounds.splice(n, 1) : G.t.grounds.push({ t, v: x, ...(f && { f }), ...(t === "w" && { e: G.era }) }); },
  ownwhy: () => { const w = words("ownwhy").replace(/^because /i, "").replace(/\.$/, ""); if (!G.t.grounds.some(g => g.v === w)) G.t.grounds.push({ t: "w", v: cap(w), e: G.era }); delete drafts[G.at + "ownwhy"]; },
  ownp: () => { const w = cap(words("ownp").replace(/\.$/, "")), p = P(PLAN[G.at][1]).p; if (!p.includes(w)) { const m = toggle(p, w); if (m) return m; } delete drafts[G.at + "ownp"]; },
  borrow: v => { P(PLAN[G.at][1]).p = [...BORROW[v].p]; } };
const setRule = (n, w) => { const t = G.t, text = w ? stop(cap(w)) : caseOf(t.c).o[n].law; if (t.text) { t.hist.push("Changed the ruling to: " + text); t.round = 2; } else t.hist.push(`Ruled in ${era()}: ${text}`); Object.assign(t, { n, text, foe: "", grounds: [], changing: false, sub: "why" }); };
const object = w => { const t = G.t, foe = caseOf(t.c).o[t.n]?.foe || t.foe; t.said = w; t.hist.push(`${P(1 - PLAN[G.at][1]).name}${foe ? `, for ${foe},` : ""} objected: “${w}”`); t.sub = "reply"; };
const ACT = {
  begin: next, next, founded: () => { dealt = {}; next(); },
  move: v => { P(PLAN[G.at][1]).move = v; next(); }, hard: v => { P(PLAN[G.at][1]).hard = v; next(); },
  names: () => { [0, 1].forEach(i => { P(i).name = words("n" + i); P(i).place = words("u" + i) || P(i).name + "'s utopia"; }); next(); },
  recalled: () => { G.t.done = true; P(PLAN[G.at][1]).recall = G.t.got; },
  rule: v => setRule(+v), ownrule: () => setRule(undefined, words("ownrule")),
  reasoned: () => { take(); G.t.hist.push("Because: " + plain(G.t.grounds)); G.t.sub = "attack"; },
  attack: v => object(v), ownattack: () => object(stop(cap(words("ownattack")))),
  foe: v => { G.t.foe = v; },
  noattack: () => { if ($("#ownattack") && words("ownattack")) return ACT.ownattack(); G.t.hist.push(P(1 - PLAN[G.at][1]).name + " had no objection"); enact("unopposed"); },
  stand: () => { G.t.hist.push("Stood by the ruling"); G.t.sub = "settle"; }, changing: () => { G.t.changing = true; },
  except: () => { const x = words("except").replace(/^except (when )?/i, "").replace(/^(?!I\b)./, c => c.toLowerCase()).replace(/\.*$/, "."); G.t.text = G.t.text.replace(/\.$/, "") + ", except when " + x; G.t.hist.push("Added an exception: except when " + x); G.t.sub = "settle"; },
  settle: v => { G.t.hist.push(JOINT[v]); enact(v); },
  still: v => { const i = PLAN[G.at][1], { g } = unchecked(i); if (v === "yes") g.e = G.era; else g.dead = true; look(i); },
  reopen: v => { G.t.todo = [v]; G.t.n = 0; G.t.sub = "again"; },
  same: () => { const l = cur(), g = gone(l); if (g.length) { l.hist.push(`In ${era()}, this stopped being true: ${plain(g)}. Kept for the other reason`); l.grounds = l.grounds.filter(alive); } else l.hist.push(`Kept unchanged in ${era()}`); reviewed(); },
  keep: () => { G.t.text = cur().text; G.t.sub = "newwhy"; }, amend: () => { G.t.sub = "amend"; },
  amended: v => { Object.assign(G.t, { text: v, changed: true, sub: "newwhy" }); },
  ownamend: () => { Object.assign(G.t, { text: stop(cap(words("ownamend"))), changed: true, sub: "newwhy" }); },
  drop: () => { const l = cur(), g = gone(l); l.status = "dropped"; l.hist.push(`Dropped in ${era()}${g.length ? `, when this stopped being true: ${plain(g)}` : ""}`); reviewed(); },
  rewhy: () => { take(); G.t.sub = "accept"; },
  accept: v => { const l = cur(), t = G.t, g = gone(l); if (g.length) l.hist.push(`In ${era()}, this stopped being true: ${plain(g)}`);
    l.hist.push(t.changed ? `Changed in ${era()} to: ${t.text}` : `Kept in ${era()} for ${plain(t.grounds) === plain(l.grounds) ? "the same reason" : "a new reason"}`, "Because: " + plain(t.grounds), JOINT[v]); Object.assign(l, { text: t.text, grounds: t.grounds, verdict: v, mended: true }); reviewed(); },
};
const TYPED = ["ownrule", "except", "ownamend", "ownwhy", "ownp", "ownattack"];

document.addEventListener("toggle", e => { if (e.target.open && e.target.querySelector("textarea,.pick")) e.target.scrollIntoView({ block: "center" }); }, true);
document.addEventListener("input", e => { if (e.target.id && e.target.id !== "out") { drafts[/^[nu]\d$/.test(e.target.id) ? e.target.id : G.at + e.target.id] = e.target.value; save(); } });
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v;
  if (a === "back") { if (past.length) { G = JSON.parse(past.pop()); draw(); } return; }
  if (a === "laws") { book(); return; }
  if (a === "copy") { const box = $("#out"); box.value = record(); box.hidden = false; const say = t => $("#err").textContent = t;
    (navigator.clipboard?.writeText(box.value) ?? Promise.reject()).then(() => say("Copied. You can paste it into a message."), () => { box.select(); say("Copying is blocked here. Select the text below and copy it."); }); return; }
  if (a === "again") { if (!sure) { sure = true; b.textContent = "Tap again to erase this game"; return; } sure = false; G = fresh(); past = []; drafts = {}; dealt = {}; draw(); return; }
  if (TYPED.includes(a) && !words(a)) { b.closest("details").querySelector(".bad").textContent = "Write something first."; $("#" + a).focus(); return; }
  if (a === "names") { const n = [words("n0"), words("n1")], m = !n[0] || !n[1] ? "Both rulers need a name." : n[0].toLowerCase() === n[1].toLowerCase() ? "Use two different names, so the game can tell you apart." : ""; if (m) { $("#err").textContent = m; $(n[0] ? "#n1" : "#n0").focus(); return; } }
  if (TICK[a]) { const m = TICK[a](v); if (m) { $("#full").textContent = m; return; } draw(false); [...document.querySelectorAll(`[data-act="${a}"]`)].find(x => x.dataset.v === v)?.focus({ preventScroll: true }); return; }
  past.push(JSON.stringify(G)); G.laws.forEach(l => delete l.fresh); ACT[a](v); draw();
});
function book() {
  const d = $("#book"); d.querySelector("div").innerHTML = KEYNOTE + [0, 1].map(i => `<h2>${place(i)}</h2>${founded(i)}${G.laws.filter(l => l.p === i).map(l => lawBox(l, story(l))).join("") || "<p>No laws yet.</p>"}`).join("");
  d.showModal();
}

// Two islands face each other. Every law is a standing stone.
function scene() {
  const e = G.era, land = ["#8d9a72", "#7f8f5a", "#4e8c58"][e], dark = "#14262e";
  const stone = (l, x, n) => { const h = 46 + (n * 17) % 22, y = 128 - h + Math.abs(n - 1.5) * 3, m = x + 11;
    const body = `<path d="M${x} ${y + h}V${y + 9}q0-9 11-9t11 9V${y + h}z" fill="${l.p ? "#ffcf33" : "#2f6fd0"}" stroke="${dark}" stroke-width="2.5"/>`;
    const cracks = l.verdict === "cracked" ? `<path d="M${m + 3} ${y}l-7 14 9 9-8 13 5 10" fill="none" stroke="${dark}" stroke-width="3"/>` : "";
    const band = l.verdict === "mended" ? `<path d="M${x} ${y + 24}h22v8h-22z" fill="#fff" stroke="${dark}" stroke-width="2"/>` : "";
    const tf = l.status === "dropped" ? `rotate(84 ${x + 22} ${y + h})` : l.verdict === "disputed" ? `rotate(13 ${m} ${y + h})` : "";
    return `<g class="${l.fresh ? "up" : ""}"><g transform="${tf}">${body}${cracks}${band}</g></g>`; };
  const bits = f => [
    `<path d="M0 0v-34m0 14l-11-12m11 4l10-11" stroke="${dark}" stroke-width="4" fill="none"/>`,
    `<path d="M-16 0v-30h14v-34h9v34h12v30z" fill="#5a4a42" stroke="${dark}" stroke-width="2.5"/><path d="M3-68q-8-8 2-14t-2-14" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>`,
    `<circle cx="-8" cy="-34" r="17" fill="#2f7042"/><circle cx="9" cy="-28" r="14" fill="#3c8a50"/><path d="M0 0v-26" stroke="${dark}" stroke-width="5"/>`][f];
  const isle = (i, x) => `<g transform="translate(${x} 0)"><path d="M0 150Q18 118 80 120T206 118Q262 122 282 150z" fill="${land}"/><path d="M0 150h282l-14 9H16z" fill="#d9c790"/>
    <g transform="translate(${i ? 246 : 34} 138)">${bits(e)}</g>${G.laws.filter(l => l.p === i).map((l, n) => stone(l, (i ? 34 : 66) + n * 45, n)).join("")}</g>`;
  const has = P(0).name && G.at > 0;
  return `<svg viewBox="0 12 600 152" preserveAspectRatio="xMidYMax" role="img" aria-label="${has ? `${place(0)} and ${place(1)}, two islands facing each other. ${G.laws.length} laws stand as stones.` : "Two islands facing each other"}">
    <circle cx="300" cy="${[112, 74, 46][e]}" r="${[26, 30, 36][e]}" fill="${["#fff4d6", "#fff1c4", "#fff0b8"][e]}"/>
    <rect x="-3000" y="148" width="6600" height="60" fill="var(--sea)"/>${isle(0, 10)}${isle(1, 308)}
    ${G.laws.length ? "" : [0, 1].map(i => `<g transform="translate(${i ? 440 : 160} 122)"><circle cy="-34" r="8" fill="#f0c9a4" stroke="${dark}" stroke-width="2"/><path d="M-12 4q0-30 12-30t12 30z" fill="${i ? "#ffcf33" : "#2f6fd0"}" stroke="${dark}" stroke-width="2.5"/><path d="M-9-41l3-9 6 6 6-6 3 9z" fill="#fff" stroke="${dark}" stroke-width="2"/></g>`).join("")}</svg>`;
}

let old; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (old?.G?.at >= 0 && old.G.at < PLAN.length) { G = old.G; past = old.past || []; drafts = old.drafts || {}; dealt = old.dealt || {}; }
$("#book button").addEventListener("click", () => $("#book").close());
draw(false);
}
