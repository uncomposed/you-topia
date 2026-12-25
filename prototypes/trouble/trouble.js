{
const D = JSON.parse(document.getElementById('data').textContent), $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ORDER = D.order, TROUBLES = Object.keys(D.troubles);
Island.setQuestions(D.questions);

// ---- state: where you are, and what you have sent so far. Kept in this browser only.
const KEY = 'send-trouble-1';
let S = { isle: ORDER[0], t: null, view: 'pick', guess: null, shown: 0, tab: 'harvest', all: false, done: {} };
const restore = d => { if (d && D.islands[d.isle] && (!d.t || D.troubles[d.t])) S = { ...S, ...d }; };
try { restore(JSON.parse(localStorage.getItem(KEY))); } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const isle = () => D.islands[S.isle], theCase = () => isle().cases[S.t], doneKey = (i, t) => i + '/' + t;
const person = (i, id) => D.people[id] || D.islands[i].roles[id].name;

// ---- the four marks, told apart by shape and by words, never by colour alone
const LEFT = { 'summer-camp-forever': 'Left to each nation', 'nozick-framework': 'Left to each community' };
const TAG = { plan: 'It covers this', near: 'Nearest rule', left: 'Left open on purpose', gap: 'Silent' };
const MEAN = {
  plan: 'The source talks about this kind of trouble and says what happens.',
  near: 'A rule made for ordinary times, or for something else, that seems to reach this. Applying it here is our reading.',
  left: 'The source leaves it to each community or nation to decide.',
  gap: 'We found nothing. Either the source is silent or we missed it.' };
const glyph = k => `<svg class="g" viewBox="0 0 34 34" aria-hidden="true">${{
  plan: '<circle class="f" cx="17" cy="17" r="14"/><path class="h" d="M10.500 17.500l4.500 4.500 8.500-9.500"/>',
  near: '<circle cx="17" cy="17" r="14"/><path class="f" d="M17 3a14 14 0 0 1 0 28z"/>',
  left: '<path d="M17 31V19L6 8M17 19L28 8M6 15V8h7M28 15V8h-7"/>',
  gap: '<circle cx="17" cy="17" r="14" stroke-dasharray="4.500 6"/>' }[k]}</svg>`;
const tag = (i, k) => (k === 'left' && LEFT[i]) || TAG[k];

// ---- pictures. They show the trouble arriving and never an outcome.
const INK = 'stroke="#14304a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const wheat = (x, y, h, d) => `<g transform="translate(${x} ${y}) scale(${d} 1)"><path d="M0 0C1 ${-h * .5} 2 ${-h * .9} 12 ${-h}S30 ${-h * .86} 31 ${-h * .62}" fill="none" stroke="#6b4a1c" stroke-width="3.500" stroke-linecap="round"/>${[0, 1, 2, 3].map(i => `<ellipse cx="${31 - i * 1.800 + (i % 2 ? 4 : -4)}" cy="${-h * .62 + 7 - i * 8}" rx="4" ry="7" transform="rotate(${i % 2 ? -22 : 22} ${31 - i * 1.800} ${-h * .62 + 7 - i * 8})" fill="#a8752a" ${INK}/>`).join('')}<path d="M3 ${-h * .4}q-14 -2 -20 14" fill="none" stroke="#6b4a1c" stroke-width="3" stroke-linecap="round"/></g>`;
const COATS = ['#f0a13c', '#fffaf0', '#1f5f99', '#7a4a21', '#e2c56c'];
const sitter = (x, y, c, s = 1, sign = '') => `<g transform="translate(${x} ${y}) scale(${s})">${sign}<path d="M-24 0q-2 -40 9 -47h30q11 7 9 47z" fill="${COATS[c % 5]}" ${INK}/><path d="M-31 2q0 -15 17 -15h28q17 0 17 15z" fill="#14304a"/><path d="M-19 -26q19 13 36 -3M19 -26q-17 13 -34 -2" fill="none" stroke="#14304a" stroke-width="7" stroke-linecap="round"/><path d="M-18 -26q19 13 35 -3" fill="none" stroke="${['#c98a5b', '#8a5a3a', '#f0cda6'][c % 3]}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="-62" r="15" fill="${['#c98a5b', '#8a5a3a', '#f0cda6'][c % 3]}" ${INK}/><path d="${['M-15 -65q2 -16 16 -15t14 14q-14 -7 -30 1z', 'M-17 -66h34l-6 -13h-20z', 'M-15 -60q-4 -22 15 -21t15 21q-5 -12 -15 -11t-15 11z'][c % 3]}" fill="#14304a"/><path d="M-6 -60h3M5 -60h3M-4 -53h8" ${INK} fill="none"/></g>`;
const SIGN = `<g transform="translate(26 -44) rotate(7)"><path d="M0 40V-34" stroke="#6b4a1c" stroke-width="5"/><path d="M-27 -80h54v44h-54z" fill="#fffaf0" ${INK}/><text y="-50" text-anchor="middle" font-family="Alegreya,Georgia,serif" font-weight="800" font-size="27" fill="#14304a">No.</text></g>`;
const waves = (y, c, amp, off = 0) => { let d = `M-40 ${y}`; for (let x = -40; x < 860; x += 80) d += `q20 ${-amp} 40 0t40 0`; return `<path transform="translate(${off} 0)" d="${d}V220H-40z" fill="${c}" stroke="#14304a" stroke-width="2.500"/>`; };
const chair = '<path d="M-14 6v-34h5v17h20v5h-20M11 -6v12" fill="#c98b4a" stroke="#14304a" stroke-width="2.500"/>', barrel = '<path d="M-20 4q-5 -13 0 -26h40q5 13 0 26z" fill="#a8752a" stroke="#14304a" stroke-width="2.500"/><path d="M-9 4v-26M9 4v-26" stroke="#14304a" stroke-width="2"/>';
const cloud = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-70 20a26 26 0 0 1 8 -50a38 38 0 0 1 70 -14a30 30 0 0 1 52 24a21 21 0 0 1 0 40z" fill="${c}"/>`;
const ART = {
  none: { sky: cloud(150, 95, .8, '#fff') + cloud(640, 70, 1, '#fff'), front: '' },
  harvest: { sky: '<g class="a-drift"><circle cx="560" cy="105" r="86" fill="#fbe9b4" opacity=".55"/><circle cx="560" cy="105" r="58" fill="#fffaf0"/></g>',
    front: `<g class="a-rise"><path d="M-20 200V112q120 -26 260 -8t290 -4 290 12v88z" fill="#8a5f22" stroke="#14304a" stroke-width="2.500"/>${[40, 105, 165, 235, 300, 350, 430, 500, 545, 620, 690, 750].map((x, i) => wheat(x, 122, 74 + (i * 37) % 38, i % 3 ? 1 : -1)).join('')}</g>` },
  flood: { sky: `<g class="a-drift">${cloud(200, 90, 1.500, '#39546b') + cloud(420, 70, 1.700, '#2e475d') + cloud(640, 95, 1.500, '#39546b')}</g><path d="${Array.from({ length: 34 }, (_, i) => `M${20 + (i * 97) % 780} ${120 + (i * 53) % 150}l-10 30`).join('')}" stroke="#eef6fa" stroke-width="2.500" stroke-linecap="round" opacity=".8"/>`,
    front: `<g class="a-rise">${waves(38, '#4f8fb0', 16)}<g transform="translate(275 62)"><g class="bob">${barrel}</g></g><g transform="translate(530 58) rotate(-14)"><g class="bob b">${chair}</g></g>${waves(74, '#2f7096', 18, -22)}${waves(120, '#1f567a', 18)}</g>` },
  refusal: { sky: cloud(170, 90, .9, '#fffaf0') + cloud(610, 70, 1.100, '#fffaf0'),
    front: `<g class="a-rise"><path d="M-20 200v-92q200 -26 420 -20t420 14v98z" fill="#d9c284" stroke="#14304a" stroke-width="2.500"/>${[[120, 0], [195, 1], [262, 4], [330, 2], [400, 3], [478, 5], [548, 7], [622, 6], [700, 9]].map(([x, c], i) => sitter(x, 112 + (i % 2) * 14, c, .92, x === 330 || x === 548 ? SIGN : '')).join('')}</g>` } };
const ICON = {
  harvest: `<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M0 0h120v84H0z" fill="#fbe3a0"/><circle cx="88" cy="28" r="16" fill="#fffaf0"/><path d="M0 84V70q50 -12 120 -2v16z" fill="#8a5f22"/>${wheat(26, 76, 56, 1)}${wheat(52, 77, 42, 1)}${wheat(40, 78, 30, -1)}</svg>`,
  flood: `<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M0 0h120v84H0z" fill="#6f8da3"/><path d="M42 58V38h34v20z" fill="#fffaf0" ${INK}/><path d="M36 39l23 -21 23 21z" fill="#d06a12" ${INK}/><path d="M-10 56q11 -11 22 0t22 0 22 0 22 0 22 0 22 0V90H-10z" fill="#2f7096" ${INK}/><path d="M18 10l-5 14M100 8l-5 14M96 34l-4 11M24 34l-4 11" stroke="#eef6fa" stroke-width="3" stroke-linecap="round"/></svg>`,
  refusal: `<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M0 0h120v84H0z" fill="#e6e1f4"/><path d="M0 84V72q60 -8 120 0v12z" fill="#d9c284"/>${sitter(34, 78, 1, .78)}${sitter(80, 80, 0, .84)}</svg>` };

function scene(fresh) {
  const t = S.view === 'log' || S.view === 'pick' ? null : S.t, i = isle();
  $('scene').dataset.t = t || '';
  if ($('isle').dataset.i !== S.isle) { $('isle').innerHTML = Island.draw(i.doc, { label: `${i.name}, drawn from its recorded rules` }); $('isle').dataset.i = S.isle; }
  if ($('front').dataset.t !== (t || 'none')) { $('weather').innerHTML = ART[t || 'none'].sky; $('front').innerHTML = ART[t || 'none'].front; $('front').dataset.t = t || 'none'; }
  $('nm').textContent = i.name; $('by').textContent = i.by; $('pick').value = S.isle;
  $('toLog').textContent = S.view === 'log' ? 'Back to the island' : 'Compare islands';
}

// ---- the panel
const sources = (st, i) => {
  const rules = (st.r || []).map(id => ({ id, ...D.islands[i].rules[id] }));
  const conf = c => c === 'low' ? 'A guess from the text, not a stated rule.' : c === 'medium' ? (i === 'nozick-framework' ? 'From an encyclopedia article. The book itself wasn’t read.' : 'Partly our interpretation.') : '';
  const link = (url, words) => url ? ` <a href="${esc(url)}" target="_blank" rel="noopener">${words}</a>` : '';
  const n = rules.length + (st.c ? 1 : 0); if (!n) return '';
  return `<details><summary>${st.r ? (rules.length > 1 ? 'The rules behind this' : 'The rule behind this') : 'Where the book says this'}</summary>${rules.map(r =>
    `<div class="src"><b>${esc(r.q)}</b><span>${esc(r.a)}</span><small>${esc(r.where)}. ${conf(r.conf)}${link(r.url, 'Read the passage')}</small></div>`).join('')}${st.c ?
    `<div class="src"><b>In the book</b><span>“${esc(st.c.q)}…”</span><small>${esc(st.c.where)}. Found for this game and not yet in the island’s own entry.${link(st.c.url, 'Read the passage')}</small></div>` : ''}</details>`;
};
const step = (st, i, fresh) => `<li class="${st.k}${fresh ? ' new' : ''}">${glyph(st.k)}<div><span class="tag">${tag(i, st.k)}</span><p>${esc(st.t)}</p>${sources(st, i)}</div></li>`;
const key = () => `<details class="key"><summary>What the marks mean</summary><ul>${Object.keys(TAG).map(k => `<li>${glyph(k)}<span><b>${TAG[k]}.</b> ${MEAN[k]}</span></li>`).join('')}</ul></details>`;
const sends = skip => `<div class="sends">${TROUBLES.filter(t => t !== skip).map(t => `<button class="send ${t}" data-send="${t}">${ICON[t]}<span>${D.troubles[t].send}${S.done[doneKey(S.isle, t)] ? '<small>Sent</small>' : ''}</span></button>`).join('')}</div>`;
const nextIsle = () => { const k = ORDER.indexOf(S.isle); for (let n = 1; n < ORDER.length; n++) { const i = ORDER[(k + n) % ORDER.length]; if (!S.done[doneKey(i, S.t)]) return i; } return null; };

const VIEW = {
  pick: () => `<h2 tabindex="-1">Every utopia works on a good day.</h2><p class="lead">${esc(isle().caption)}. Now send it some trouble, guess who pays, and see what its own rules say.</p>${sends()}
    <p class="lead" style="font-size:16px">No outcomes are made up. When a book says nothing, you’ll see that instead.</p>`,
  bet: () => { const c = theCase(); return `<h2 tabindex="-1">${esc(D.troubles[S.t].what)}</h2><p class="lead">Who pays for it here? Take a guess before you read the rules.</p>
    <div class="bets">${c.bets.map(b => `<button class="bet" data-bet="${b}">${esc(person(S.isle, b))}${isle().roles[b] ? `<small>${esc(isle().roles[b].situation)}</small>` : ''}</button>`).join('')}</div>
    <button class="link" data-go="pick">Send something else</button>`; },
  tell: () => {
    const c = theCase(), i = S.isle, n = c.steps.length, end = S.shown > n;
    let h = `<h2 tabindex="-1">${esc(c.line)}</h2><ol class="steps">${c.steps.slice(0, S.shown).map((st, k) => step(st, i, k === S.shown - 1 && !end)).join('')}</ol>`;
    if (!end) return h + `<div class="row"><button class="btn" data-more="1">${S.shown === n ? 'So who pays?' : 'Then what?'}</button>${S.shown < n ? '<button class="link" data-more="9">Show it all</button>' : ''}</div>${key()}`;
    const hit = c.pays.find(p => p.who === S.guess), firm = c.pays.some(p => p.k === 'plan'), said = person(i, S.guess), none = !c.pays.length;
    h += `<section class="pays${none ? ' none' : ''}" id="pays"><h3>Who pays?</h3>${none ? '<p>It doesn’t say. We found no line that puts the cost on anyone, so we won’t either.</p>' :
      `<dl>${c.pays.map(p => `<div><dt>${esc(person(i, p.who))}</dt><dd>${esc(p.t)}<small>${p.k === 'plan' ? 'The source says so.' : 'Our reading of the nearest rule.'}</small></dd></div>`).join('')}</dl>`}
      <p class="you">${S.guess === 'nosay' ? (none ? 'You guessed it wouldn’t say. It doesn’t.' : 'You guessed it wouldn’t say. It says more than that.') : `You guessed: ${esc(said)}. ${hit ? (hit.k === 'plan' ? 'The source agrees.' : 'So does our reading of the rules.') : none ? 'You may be right. The source won’t tell you.' : firm ? 'The source points elsewhere.' : 'Our reading points elsewhere.'}`}</p></section>
      <section class="ask"><p>${esc(c.ask)}</p><div class="stay" role="group" aria-label="Would you still live here?">${[['stay', 'I’d still live here'], ['go', 'I’d live elsewhere']].map(([v, w]) => `<button data-stay="${v}" aria-pressed="${S.done[doneKey(i, S.t)]?.stay === v}">${w}</button>`).join('')}</div></section>`;
    const nx = nextIsle();
    return h + `<section class="after">${nx ? `<button class="btn" data-hop="${nx}">Send it to ${esc(D.islands[nx].name)}</button>` : ''}<button class="btn quiet" data-go="log">Compare all the islands</button><h3>Or send something else here</h3>${sends(S.t)}</section>${key()}`;
  },
  log: () => {
    const t = S.tab, seen = ORDER.filter(i => S.all || S.done[doneKey(i, t)]), none = seen.filter(i => !D.islands[i].cases[t].pays.length).length, plan = seen.filter(i => D.islands[i].cases[t].steps.some(s => s.k === 'plan')).length;
    return `<h2 tabindex="-1">Same trouble, different islands</h2><div class="tabs" role="group" aria-label="Trouble">${TROUBLES.map(x => `<button data-tab="${x}" aria-pressed="${x === t}">${D.troubles[x].send}</button>`).join('')}</div>
      <p class="sum">${seen.length ? `Of ${seen.length === 1 ? 'the one island' : `the ${seen.length} islands`} here, ${plan || 'none'} ${plan === 1 ? 'has' : 'have'} something to say about this kind of trouble. ${none || 'None'} ${none === 1 ? 'names' : 'name'} nobody who pays.` : 'You haven’t sent this to anyone yet.'}</p>
      ${S.all ? '' : '<div><button class="btn quiet" data-all="1">Show every island’s answer</button></div>'}
      <ul class="log">${ORDER.map(i => { const c = D.islands[i].cases[t], d = S.done[doneKey(i, t)], open = S.all || d; return `<li><h3>${esc(D.islands[i].name)}</h3>${open ? `<span class="who">${c.pays.length ? c.pays.map(p => esc(person(i, p.who))).join('; ') : '<em>Doesn’t say who pays</em>'}${d?.stay ? ` <em>· ${d.stay === 'stay' ? 'you’d stay' : 'you’d leave'}</em>` : ''}</span><span class="marks" role="img" aria-label="${c.steps.map(s => tag(i, s.k)).join(', ')}">${c.steps.map(s => glyph(s.k)).join('')}</span>` : '<span class="who"><em>Not sent yet</em></span>'}<button class="btn${open ? ' quiet' : ''}" data-open="${i}" aria-label="${d ? 'Read' : 'Send to'} ${esc(D.islands[i].name)}">${d ? 'Read' : 'Send'}</button></li>`; }).join('')}</ul>${key()}
      <p class="lead" style="font-size:16px">An AI wrote and matched these from each island’s recorded rules, and searched eleven of the books for more. No expert has checked them. Four marks don’t make a better utopia than two: a book can be silent because it was about something else.</p>`;
  } };

function draw(move = true) {
  scene(); $('panel').innerHTML = VIEW[S.view](); save();
  if (move) { const h = $('panel').querySelector('h2'); h.focus({ preventScroll: true }); if (matchMedia('(max-width:899px)').matches && scrollY > 0) scrollTo({ top: S.view === 'log' ? $('panel').offsetTop - 8 : 0 }); else if (scrollY > 0) scrollTo({ top: 0 }); }
}
const go = o => { Object.assign(S, o); draw(); };
const still = matchMedia('(prefers-reduced-motion:reduce)');
function more(n) {
  const len = theCase().steps.length; S.shown = Math.min(S.shown + n, n > 1 ? len : len + 1);
  if (S.shown > len) S.done[doneKey(S.isle, S.t)] ||= { guess: S.guess };
  draw(false);
  const at = S.shown > len ? $('pays') : $('panel').querySelector('.steps li:last-child');
  at.tabIndex = -1; at.focus({ preventScroll: true }); at.style.outline = 'none';
  const r = at.getBoundingClientRect(), b = S.shown > len ? r.top + Math.min(r.height, innerHeight * .8) : ($('panel').querySelector('.btn').getBoundingClientRect().bottom);
  if (n === 1 && b > innerHeight - 16) scrollBy({ top: b - innerHeight + 24, behavior: still.matches ? 'auto' : 'smooth' });
}
const turn = d => { const i = ORDER[(ORDER.indexOf(S.isle) + d + ORDER.length) % ORDER.length]; go({ isle: i, view: 'pick', t: null }); };

$('pick').innerHTML = ORDER.map(i => `<option value="${i}">${esc(D.islands[i].name)}</option>`).join('');
$('pick').addEventListener('change', e => go({ isle: e.target.value, view: 'pick', t: null }));
$('prev').addEventListener('click', () => turn(-1)); $('next').addEventListener('click', () => turn(1));
$('toLog').addEventListener('click', () => S.view === 'log' ? go({ view: S.t ? (S.guess ? 'tell' : 'bet') : 'pick' }) : go({ view: 'log', tab: S.t || S.tab }));
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.send) go({ t: d.send, view: 'bet', guess: null, shown: 0 });
  else if (d.bet) go({ guess: d.bet, view: 'tell', shown: 1 });
  else if (d.more) more(+d.more);
  else if (d.stay) { const k = S.done[doneKey(S.isle, S.t)]; k.stay = k.stay === d.stay ? null : d.stay; for (const x of $('panel').querySelectorAll('[data-stay]')) x.setAttribute('aria-pressed', x.dataset.stay === k.stay); save(); }
  else if (d.hop) go({ isle: d.hop, view: 'bet', guess: null, shown: 0 });
  else if (d.go) go(d.go === 'log' ? { view: 'log', tab: S.t } : { view: d.go, t: null });
  else if (d.tab) go({ tab: d.tab });
  else if (d.all) go({ all: true });
  else if (d.open) { const k = S.done[doneKey(d.open, S.tab)]; go({ isle: d.open, t: S.tab, ...(k ? { view: 'tell', guess: k.guess, shown: 99 } : { view: 'bet', guess: null, shown: 0 }) }); }
});
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(d => { restore(d); draw(false); }); else draw(false);
}
