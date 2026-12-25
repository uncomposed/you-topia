// Draws the figures on the shore. A stranger wears a hood, so the picture does not give the book away.
// Once the visitor has landed, the hood comes off. The clothes are decoration and say nothing about the rules.
(function (root) {
  const INK = '#23142e';
  const LOOK = {
    'plato-republic': { skin: '#c98d63', hair: '#4a3022', coat: '#f1e6d0', trim: '#7b3f8c', hat: 'wreath', beard: 0 },
    'more-utopia': { skin: '#e9bd98', hair: '#5a3a24', coat: '#6f5a44', trim: '#2f2438', hat: 'cap' },
    'campanella-city-of-the-sun': { skin: '#d9a071', hair: '#2b1d18', coat: '#fdf6e3', trim: '#e0a100', hat: 'sun' },
    'rousseau-republic': { skin: '#efc7a4', hair: '#d9d2c4', coat: '#8a4b2a', trim: '#f3dfb2', hat: 'tricorn' },
    'marx-engels-manifesto': { skin: '#e3b088', hair: '#33241c', coat: '#4b5563', trim: '#c9d2da', hat: 'worker' },
    'george-single-tax': { skin: '#a56b47', hair: '#1f1512', coat: '#94704a', trim: '#f0e3c8', hat: 'bowler' },
    'bellamy-looking-backward': { skin: '#efc6a2', hair: '#6b4a30', coat: '#2c5f8a', trim: '#e8c14d', hat: 'none' },
    'morris-nowhere': { skin: '#dba47a', hair: '#7a4320', coat: '#3f78a8', trim: '#f0d79a', hat: 'straw' },
    'kropotkin-commune': { skin: '#e4b48e', hair: '#5b3b22', coat: '#5b4a72', trim: '#d9c7a5', hat: 'scarf' },
    'howard-garden-city': { skin: '#ecc09a', hair: '#8a5a2e', coat: '#a98b4a', trim: '#fff4d6', hat: 'straw' },
    'gilman-herland': { skin: '#b97b54', hair: '#2b1b16', coat: '#c9766a', trim: '#f7dcc8', hat: 'crop' },
    'nozick-framework': { skin: '#e8ba93', hair: '#3a2820', coat: '#8c5b2b', trim: '#f4e2c0', hat: 'glasses' },
    'summer-camp-forever': { skin: '#8a5638', hair: '#1a1210', coat: '#e07b1f', trim: '#fff0d0', hat: 'beanie' },
  };
  const HAT = {
    wreath: l => `<path d="M39 39q21-13 42 0" fill="none" stroke="#d9a521" stroke-width="5" stroke-dasharray="6 3"/>`,
    cap: l => `<path d="M34 38q-3-16 26-18 29 2 26 18z" fill="${l.trim}"/><path d="M34 38h52" stroke="${INK}" stroke-width="3"/>`,
    sun: l => `<path d="M38 36q22-14 44 0" fill="none" stroke="${l.trim}" stroke-width="5"/><circle cx="60" cy="27" r="6" fill="${l.trim}"/><path d="M60 14v5M49 18l3 4M71 18l-3 4" stroke="${l.trim}" stroke-width="3"/>`,
    tricorn: l => `<path d="M26 38q14-6 34-24 20 18 34 24-34 7-68 0z" fill="#3b2a4a"/><path d="M27 38q33 6 66 0" fill="none" stroke="${l.trim}" stroke-width="2.500"/>`,
    worker: l => `<path d="M36 36q0-17 25-17 22 0 23 15z" fill="#39424e"/><path d="M34 37q24-8 60 1-20 4-60 2z" fill="#262d36"/>`,
    bowler: l => `<path d="M39 34q0-19 21-19t21 19z" fill="#3a2a22"/><path d="M29 35h62" stroke="#3a2a22" stroke-width="5" stroke-linecap="round"/>`,
    none: l => '',
    straw: l => `<path d="M41 33q2-16 19-16t19 16z" fill="#efd07a"/><ellipse cx="60" cy="35" rx="36" ry="6" fill="#e2bb58"/><path d="M41 32h38" stroke="${l.coat}" stroke-width="4"/>`,
    scarf: l => `<path d="M36 40q0-22 24-22t24 22q-24-12-48 0z" fill="#8d6a43"/>`,
    crop: l => `<path d="M37 46q-4-27 23-27t23 27q-6-14-23-15-17 1-23 15z" fill="${l.hair}"/>`,
    glasses: l => `<path d="M36 48q-5-28 24-29 29 1 24 29-5-14-24-16-19 2-24 16z" fill="${l.hair}"/><g fill="none" stroke="${INK}" stroke-width="2"><circle cx="51" cy="49" r="6.500"/><circle cx="69" cy="49" r="6.500"/><path d="M57.500 49h5"/></g>`,
    beanie: l => `<path d="M37 39q0-22 23-22t23 22z" fill="#2f6f86"/><path d="M36 39h48" stroke="#8fc3d1" stroke-width="6" stroke-linecap="round"/>`,
  };
  const face = `<g fill="${INK}"><circle cx="52" cy="49" r="2.400"/><circle cx="68" cy="49" r="2.400"/></g>`;
  // id: which island's clothes, or null for a hooded stranger. tone: the shore's colour.
  function person(id, tone) {
    const l = LOOK[id];
    if (!l) return `<path d="M22 170q-2-64 15-88 6-9 23-9t23 9q17 24 15 88z" fill="${tone}"/><path d="M62 73q36 6 36 97H74q4-60-12-97z" fill="${INK}" opacity=".22"/>
      <path d="M31 62q-3-42 29-46 32 4 29 46-4 22-29 24-25-2-29-24z" fill="${tone}"/><path d="M62 16q30 5 27 46-4 22-27 24 18-14 16-36T62 16z" fill="${INK}" opacity=".22"/>
      <path d="M41 56q-1-24 19-25 20 1 19 25-3 17-19 18-16-1-19-18z" fill="${INK}"/><g fill="#fff3cf" class="eyes"><circle cx="53" cy="54" r="3"/><circle cx="67" cy="54" r="3"/></g>`;
    return `<path d="M24 170q-2-62 14-84 7-8 22-8t22 8q16 22 14 84z" fill="${l.coat}"/><path d="M60 78q36 2 36 92H76q4-58-16-92z" fill="${INK}" opacity=".16"/>
      <path d="M47 79l13 19 13-19" fill="${l.trim}"/><path d="M60 98v72" stroke="${l.trim}" stroke-width="3"/><path d="M52 66h16v14q-8 7-16 0z" fill="${l.skin}"/>
      <path d="M37 50q-3-30 23-30t23 30q0 8-4 12H41q-4-4-4-12z" fill="${l.hair}"/><ellipse cx="60" cy="50" rx="19" ry="21" fill="${l.skin}"/><path d="M66 31q14 6 13 20-2 16-15 20 12-18 2-40z" fill="${INK}" opacity=".1"/>
      <path d="M41 42q8-13 38 0-2-14-19-14t-19 14z" fill="${l.hair}"/>${face}<path d="M54 60q6 4 12 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>${HAT[l.hat](l)}`;
  }
  root.People = { person, has: id => !!LOOK[id] };
})(window);
