// One small scene per answer. Shapes only: .c is the colour of whoever gave the answer, .w white, .g grey, .k ink.
// The ground line is y=74 in a 120 by 84 box. pic(question, letter) returns an SVG string.
const p = (x, o = {}) => {
  const {s = 1, f = 'w', y = 74, up, out, back, x2 = 1} = o;
  return `<g transform="translate(${x} ${y}) scale(${s * x2} ${s})">${up ? '<path class="n" d="M5-17 14-31"/>' : ''}${out ? '<path class="n" d="M5-16 18-19"/>' : ''}<path class="${f}" d="M-9 0C-9-17-6-23 0-23S9-17 9 0Z"/><circle class="${f}" cy="-30" r="7"/>${back ? '' : '<path class="n thin" d="M2-31v1M5-31v1"/>'}</g>`;
};
const flip = (x, o) => p(x, {...o, x2: -1});
const G = '<path class="n" d="M4 74H116"/>';
const house = (x, y = 74, s = 1, f = 'w') => `<g transform="translate(${x} ${y}) scale(${s})"><path class="${f}" d="M-13 0V-16H13V0Z"/><path class="k" d="M-17-15 0-30 17-15Z"/><path class="n" d="M-3 0V-8H3V0"/></g>`;
const coat = (x, y, f = 'c', s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="${f}" d="M-6-13-14-7-11 3-8 1V17H8V1L11 3 14-7 6-13 0-8Z"/><path class="n thin" d="M0-7V17"/></g>`;
const bowl = (x, y, s = 1, full = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${full ? '<path class="c" d="M-9-3C-8-12 8-12 9-3Z"/>' : ''}<path class="w" d="M-11-4H11C10 3 6 5 0 5S-10 3-11-4Z"/></g>`;
const flag = (x, y, f = 'c') => `<path class="n" d="M${x} ${y}V${y - 26}"/><path class="${f}" d="M${x} ${y - 26}h16l-4 5 4 5h-16Z"/>`;
const boat = (x, y = 72, f = 'w') => `<path class="${f}" d="M${x - 20} ${y - 8}H${x + 20}L${x + 13} ${y + 2}H${x - 13}Z"/>`;
const sea = '<path class="n" d="M4 76q7-5 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0"/>';
const sun = (x, y, r = 8) => `<circle class="c" cx="${x}" cy="${y}" r="${r}"/>`;
const bed = (x, f) => `<path class="n" d="M${x - 24} 74V54M${x + 26} 74V60"/><path class="${f}" d="M${x - 10} 64C${x} 54 ${x + 20} 54 ${x + 26} 64Z"/><circle class="${f}" cx="${x - 16}" cy="58" r="7"/><path class="w" d="M${x - 24} 64H${x + 26}V69H${x - 24}Z"/>`;
const hammock = '<path class="n" d="M10 74V34M66 74V34M10 40Q38 74 66 40"/><path class="c" d="M24 53C32 44 48 46 56 50Q40 63 24 53Z"/><circle class="c" cx="21" cy="45" r="7"/>';
const crown = (x, y) => `<path class="c" d="M${x - 9} ${y}V${y - 10}L${x - 4} ${y - 5} ${x} ${y - 12} ${x + 4} ${y - 5} ${x + 9} ${y - 10}V${y}Z"/>`;
const block = (x, y, w, h, f = 'g') => `<path class="${f}" d="M${x} ${y}H${x + w}V${y + h}H${x}Z"/>`;
const bars = (x, w) => { let d = `M${x} 26H${x + w}M${x} 74H${x + w}`; for (let i = x; i <= x + w; i += 9) d += `M${i} 26V74`; return `<path class="n" d="${d}"/>`; };
const sym = {a: (x, y) => `<circle class="w" cx="${x}" cy="${y}" r="6"/>`, b: (x, y) => `<path class="c" d="M${x} ${y - 7} ${x + 7} ${y + 5}H${x - 7}Z"/>`};
const cross = (x, y, r = 8) => `<path class="n fat" d="M${x - r} ${y - r} ${x + r} ${y + r}M${x + r} ${y - r} ${x - r} ${y + r}"/>`;
const statue = (x, f = 'g') => block(x - 13, 58, 26, 16, 'w') + p(x, {y: 58, f, s: .9, up: 1});

const ART = {
  enough: [
    G + `<circle class="c" cx="30" cy="42" r="15"/><circle class="w" cx="30" cy="42" r="5"/><path class="n fat" d="M30 27V20M30 57V64M15 42H8M45 42H52M19 31 14 26M41 53 46 58M41 31 46 26M19 53 14 58"/>` + block(58, 58, 54, 6, 'w') + bowl(70, 52, .8) + bowl(100, 52, .8) + bowl(85, 40, .8),
    G + block(22, 52, 76, 6, 'w') + '<path class="n" d="M30 58V74M90 58V74"/>' + bowl(74, 47, .7) + p(46, {f: 'c', y: 52, s: .9}) + block(14, 52, 92, 5, 'w'),
    G + p(34, {f: 'c', out: 1, s: 1.2}) + bowl(62, 50, .8) + flip(90, {out: 1, s: 1.2}),
    G + `<path class="n" d="M60 30V46M60 46H20V54M60 46H100V54M60 46V54"/><circle class="c" cx="60" cy="22" r="10"/>` + [20, 60, 100].map(x => block(x - 12, 54, 24, 20, 'w') + bowl(x, 66, .6)).join(''),
    G + `<path class="w" d="M55 74V46H65V74Z"/><path class="g" d="M60 8C36 6 26 24 34 38 40 52 80 52 86 38 94 24 84 6 60 8Z"/>` + [[46, 24], [62, 18], [76, 28], [54, 38], [70, 42]].map(a => `<circle class="c" cx="${a[0]}" cy="${a[1]}" r="5"/>`).join('') + p(102, {s: .8}),
    G + `<path class="w" d="M34 24C26 24 26 12 36 13 38 3 54 3 57 10 66 3 80 8 78 15 90 14 90 25 82 25Z"/><path class="n" d="M40 32 32 48M60 32V50M80 32 88 48"/>` + sun(60, 14, 5) + bowl(60, 66, 1.1) + p(24, {s: .8}) + p(96, {s: .8})
  ],
  ground: [
    `<path class="c" d="M22 74H98V82H22Z"/>` + house(54, 74, 1.3) + p(88, {f: 'c'}),
    `<path class="c" d="M8 74H112V82H8Z"/>` + house(28, 74, 1) + block(60, 44, 44, 30, 'w') + '<path class="k" d="M56 44 82 28 108 44Z"/><path class="n" d="M70 48V74M82 48V74M94 48V74"/>' + flag(82, 30),
    `<path class="c" d="M8 48H112V56H8Z"/>` + house(60, 48, 1.1) + [20, 46, 74, 100].map(x => p(x, {y: 82, s: .72})).join(''),
    `<path class="c" d="M8 74H112V82H8Z"/>` + house(22, 74, .8) + house(98, 74, .8) + block(48, 34, 24, 40, 'w') + '<path class="k" d="M44 34 60 16 76 34Z"/><circle class="c" cx="60" cy="46" r="7"/><path class="n thin" d="M60 46V41M60 46H64"/>',
    `<path class="c" d="M8 74H112V82H8Z"/>` + house(30, 74, 1) + block(64, 14, 36, 60, 'g') + [22, 36, 50].map(y => block(70, y, 8, 7, 'w') + block(86, y, 8, 7, 'w')).join('') + '<path class="n" d="M78 74V64H86V74"/>',
    '<path class="n dash" d="M8 74H112"/>' + house(48, 74, 1.2) + '<path class="n" d="M94 74V50"/>' + block(80, 38, 28, 14, 'w')
  ],
  coat: [
    '<path class="n" d="M10 20H110"/>' + coat(34, 40, 'w', 1.1) + coat(84, 38, 'c', 1.5) + '<path class="k" d="M100 54h14v10h-14l-4-5Z"/><path class="w" d="M46 50h12v9H46l-4-4Z"/><path class="n" d="M34 20V28M84 20V24"/>',
    '<path class="n" d="M10 18H110M24 18V32M60 18V32M96 18V32"/>' + [24, 60, 96].map(x => coat(x, 44, 'c', 1.1)).join(''),
    G + '<path class="n" d="M44 24H112M50 24V74M106 24V74"/>' + coat(66, 40, 'w', .9) + coat(92, 40, 'w', .9) + p(22, {f: 'c', out: 1, s: 1.15}) + coat(46, 54, 'c', .7),
    G + block(66, 50, 46, 24, 'g') + p(92, {y: 50, s: .95, x2: -1, out: 1}) + coat(62, 34, 'c', .85) + p(24, {f: 'c', out: 1})
  ],
  refuse: [
    G + hammock + bowl(84, 69, .8) + bowl(106, 69, .8),
    G + hammock + bowl(78, 71, .5) + bowl(102, 66, 1.2),
    G + hammock + bowl(80, 69, .8, 0) + '<path class="n" d="M94 74V44M102 74V44M110 74V44M90 54H114"/>',
    G + p(26, {f: 'c'}) + '<path class="n dash" d="M46 24V74"/>' + [66, 84, 102].map(x => p(x, {back: 1})).join(''),
    G + p(36, {f: 'c', out: 1, s: 1.15}) + '<path class="n" d="M50 34 72 74"/><path class="g" d="M68 66 80 70 76 82 66 76Z"/><circle class="k" cx="16" cy="69" r="6"/><path class="n" d="M16 63 28 72"/>' + flip(102, {out: 1, s: 1.15})
  ],
  rule: [
    G + [18, 39, 60, 81, 102].map((x, i) => p(x - 2, {f: i % 2 ? 'w' : 'c', up: 1})).join(''),
    G + block(44, 50, 32, 24, 'c') + '<path class="n fat" d="M54 50H66"/><path class="w" d="M54 34H66V49H54Z"/>' + p(20, {out: 1}) + flip(100, {out: 1}),
    G + block(28, 56, 64, 6, 'w') + [40, 60, 80].map(x => p(x, {f: 'c', y: 56, s: .85})).join('') + '<path class="n" d="M34 62V74M86 62V74"/>' + p(10, {s: .6}) + p(110, {s: .6}),
    G + block(46, 58, 28, 16, 'g') + p(60, {f: 'c', y: 58}) + crown(60, 22) + [14, 30, 90, 106].map(x => p(x, {s: .6})).join(''),
    G + p(34, {f: 'c', out: 1, s: 1.15}) + flip(86, {out: 1, s: 1.15}) + '<path class="w" d="M20 6H54V20H38L32 26V20H20Z"/><path class="c" d="M66 6H100V20H88V26L82 20H66Z"/>',
    G + '<path class="g" d="M38 74V26C38 8 82 8 82 26V74Z"/><path class="n thin" d="M48 28H72M48 38H72M48 48H72"/><path class="c" d="M50 58H70V72H50Z"/><path class="n" d="M54 58V54C54 47 66 47 66 54V58"/>'
  ],
  outvoted: [
    G + [22, 42, 62].map(x => p(x)).join('') + p(84, {f: 'c'}) + '<path class="n fat" d="M30 24H92M84 16 93 24 84 32"/>',
    G + [18, 38, 58].map(x => flip(x)).join('') + p(94, {f: 'c'}) + '<path class="n fat" d="M50 24H14M22 16 13 24 22 32M84 24H108M101 17 109 24 101 31"/>',
    G + p(26, {s: 1.9, out: 1, f: 'g'}) + p(74, {f: 'c', s: .8}) + p(92, {s: .8}) + p(108, {s: .8})
  ],
  harm: [
    G + p(32, {f: 'c', out: 1, s: 1.15}) + '<path class="w" d="M54 44H70V58H54Z"/><path class="n" d="M62 44V58M54 50H70M62 44C52 34 58 32 62 44 66 32 72 34 62 44"/>' + flip(92, {s: 1.15}) + '<path class="w" d="M85 34 100 30 101 36 86 39Z"/>',
    G + bed(44, 'c') + flip(98, {out: 1}) + '<path class="n fat" d="M98 54V64M93 59H103"/>',
    G + p(60, {f: 'c', s: 1.2}) + bars(33, 54),
    sea + boat(72, 72) + p(72, {f: 'c', y: 64, s: .95}) + '<path class="g" d="M4 74C6 58 22 56 32 74Z"/><path class="n fat" d="M94 34H112M105 27 113 34 105 41"/>',
    G + '<path class="g" d="M44 74V40C44 20 76 20 76 40V74Z"/><path class="n" d="M54 44H66M54 52H66"/><path class="c" d="M88 74C86 62 90 60 92 66 94 58 100 62 97 74Z"/>'
  ],
  religion: [
    G + p(36, {s: 1.1}) + p(84, {f: 'c', s: 1.1}) + sym.a(36, 20) + sym.b(84, 20),
    G + p(24) + p(42) + sym.a(24, 26) + sym.a(42, 26) + '<path class="n" d="M62 74V48M112 74V48M62 54Q87 68 112 54"/>' + p(87, {f: 'c', y: 74}) + sym.b(87, 26),
    G + p(24) + p(42) + sym.a(24, 26) + sym.a(42, 26) + p(90, {f: 'c'}) + sym.b(90, 22) + cross(90, 22, 12)
  ],
  baby: [
    G + p(34, {s: 1.2, out: 1}) + p(60, {f: 'c', s: .65}) + flip(86, {s: 1.2, out: 1}),
    G + p(18, {out: 1}) + p(38, {f: 'c', s: .6}) + flip(56, {out: 1}) + block(76, 48, 38, 26, 'w') + '<path class="k" d="M72 48 95 34 118 48Z"/><path class="n" d="M90 74V60H100V74"/>' + flag(95, 36),
    G + [14, 38, 82, 106].map((x, i) => (i > 1 ? flip : p)(x, {s: 1.05})).join('') + [52, 62, 72].map((x, i) => p(x - 2, {f: 'c', s: .5 + (i % 2) * .08})).join('')
  ],
  worse: [
    block(8, 62, 104, 12, 'c') + [22, 47, 72, 97].map(x => p(x, {y: 62})).join(''),
    G + [16, 34].map(x => p(x)).join('') + p(82, {f: 'c'}) + bars(60, 45),
    block(8, 56, 52, 18, 'w') + block(60, 70, 52, 4, 'w') + p(34, {y: 56}) + '<g transform="translate(86 70)"><path class="c" d="M-3-23-13 0H13L3-23Z"/><circle class="c" cy="-30" r="7"/></g>',
    block(8, 44, 34, 30, 'w') + block(42, 58, 36, 16, 'w') + block(78, 70, 34, 4, 'w') + p(25, {y: 44, s: .9}) + p(60, {y: 58, s: .9}) + p(95, {y: 70, s: .9, f: 'c'}),
    G + p(30, {s: 1.25}) + p(84, {f: 'c', out: 1}) + '<path class="w" d="M96 52H114V56H96Z"/>' + bowl(105, 48, .6),
    house(34, 60, 1.1) + block(8, 60, 60, 14, 'w') + p(60, {y: 60, s: .8}) + '<path class="n" d="M68 74H112"/>' + p(92, {f: 'c'})
  ],
  different: [
    G + house(22, 74, .9) + `<path class="c" d="M44 74V48C44 34 72 34 72 48V74Z"/><path class="n" d="M55 74V62H62V74"/>` + '<path class="w" d="M80 74 97 36 114 74Z"/><path class="n" d="M93 74 97 62 101 74"/>' + flag(97, 36, 'g'),
    G + house(20, 74, .8) + house(50, 74, .8) + '<path class="c" d="M84 74V56C84 46 104 46 104 56V74Z"/><path class="n" d="M72 74V60M80 74V60M108 74V60M116 74V60M70 66H118"/>',
    G + [18, 46, 74].map(x => house(x, 74, .8)).join('') + '<path class="c dash" d="M92 74V56C92 46 112 46 112 56V74Z"/>' + cross(102, 62, 12)
  ],
  world: [
    G + [22, 60, 98].map((x, i) => p(x - 4, {f: i % 2 ? 'w' : 'c', out: 1, s: 1.1}) + `<path class="n" d="M${x + 15} 34V70"/><path class="g" d="M${x + 10} 66H${x + 20}V74L${x + 15} 80 ${x + 10} 74Z"/>`).join(''),
    G + p(22, {f: 'c', out: 1, s: 1.1}) + '<path class="n" d="M41 34V70"/><path class="g" d="M36 66H46V74L41 80 36 74Z"/>' + '<path class="n" d="M62 74V42M114 74V42M62 46Q88 74 114 46"/><path class="w" d="M76 57C82 49 94 50 102 54Q89 65 76 57Z"/><circle class="w" cx="73" cy="50" r="6"/>',
    G + '<circle class="c" cx="46" cy="42" r="22"/><circle class="w" cx="46" cy="42" r="7"/><path class="n fat" d="M46 20V12M46 64V72M24 42H16M68 42H76M30 26 25 21M62 58 67 63M62 26 67 21M30 58 25 63"/>' + p(100, {s: .9}),
    G + [[32, 48, 15], [68, 34, 18], [98, 56, 11]].map(([x, y, r]) => `<circle class="c" cx="${x}" cy="${y}" r="${r}"/><circle class="w" cx="${x}" cy="${y}" r="${r / 3}"/><path class="n fat" d="M${x} ${y - r}v-6M${x} ${y + r}v6M${x - r} ${y}h-6M${x + r} ${y}h6"/>`).join('')
  ],
  change: [
    G + '<g transform="rotate(38 74 74)">' + statue(74) + '</g>' + p(14, {f: 'c', out: 1}) + p(34, {f: 'c', out: 1}) + '<path class="n" d="M50 54 86 46"/>',
    block(70, 52, 44, 22, 'g') + [80, 92, 104].map(x => p(x, {y: 52, s: .8, x2: -1})).join('') + '<path class="n" d="M4 74H70"/>' + p(24, {f: 'c', up: 1}) + p(46, {f: 'c', up: 1}),
    sea + boat(42, 72) + p(34, {f: 'c', y: 64, s: .7}) + p(50, {f: 'c', y: 64, s: .7}) + '<path class="g" d="M78 75C82 56 108 56 114 75Z"/>' + flag(96, 62),
    G + '<g transform="translate(60 0)">' + block(-18, 56, 36, 18, 'w') + p(0, {y: 56, f: 'g', s: 1.15, up: 1}) + '</g><path class="n" d="M42 66H78"/>' + p(18, {f: 'c', s: .8}) + flip(102, {f: 'c', s: .8})
  ]
};
const OTHER = {
  undecided: '<path class="n fat" d="M48 34C48 14 74 16 72 34 71 44 60 44 60 54"/><circle class="k" cx="60" cy="66" r="4"/>',
  confused: '<path class="n" d="M30 42C30 14 90 14 90 42S42 70 42 46 78 30 78 46 56 56 56 46"/>',
  own: '<path class="n" d="M22 26H88M22 40H96M22 54H60"/><path class="c" d="M66 62 92 34 100 42 74 70 63 72Z"/>',
  left: G + house(24, 74, .8, 'w') + house(60, 74, .8, 'c') + house(96, 74, .8, 'g'),
  silent: '<path class="n dash" d="M28 14H92V70H28Z"/>',
  none: '<path class="n fat" d="M34 42H86"/>'
};
const svg = s => `<svg viewBox="0 0 120 84" aria-hidden="true">${s}</svg>`;
const pic = (k, a) => {
  if (OTHER[a]) return svg(OTHER[a]);
  const l = [].concat(a);
  if (l.length < 2) return svg(ART[k]['abcdef'.indexOf(l[0])]);
  return `<span class="multi">${l.map(x => svg(ART[k]['abcdef'.indexOf(x)])).join('')}</span>`;
};
