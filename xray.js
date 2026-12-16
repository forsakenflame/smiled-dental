/* Z3: рисованные рентген-снимки «до / после» (пример, не снимки пациентов).
   window.xrayArt(caseId, phase, uid) → строка <svg>. caseId: 'implant' | 'bridge' | 'canal', phase: 'a' (до) | 'b' (после). */
(function () {
  const Y0 = 150, Y1 = 292;                       // верх коронок и шейка зуба
  const DENT = 'rgba(206, 240, 224, 0.46)';         // дентин
  const ENAM = 'rgba(236, 252, 244, 0.78)';         // эмаль
  const PULP = 'rgba(6, 26, 16, 0.78)';             // пульпа и каналы
  const METAL = '#eefcf5';                          // имплант, коронки, пломбы — на снимке самые светлые

  const r = (n) => Math.round(n * 10) / 10;
  // коронка: от левой шейки вверх, бугорки, вниз к правой шейке
  const crown = (cx, w, y0 = Y0) => {
    const h = w / 2, n = w * 0.36;
    return `M${r(cx - n)},${Y1} C${r(cx - h - 4)},${Y1 - 44} ${r(cx - h)},${y0 + 42} ${r(cx - h * 0.84)},${y0 + 16}
      C${r(cx - h * 0.62)},${y0 - 6} ${r(cx - h * 0.28)},${y0 - 6} ${cx},${y0 + 14}
      C${r(cx + h * 0.28)},${y0 - 6} ${r(cx + h * 0.62)},${y0 - 6} ${r(cx + h * 0.84)},${y0 + 16}
      C${r(cx + h)},${y0 + 42} ${r(cx + h + 4)},${Y1 - 44} ${r(cx + n)},${Y1}`;
  };
  const tooth = (t) => {
    const { cx, w, roots } = t, n = w * 0.36;
    const ya = roots === 2 ? 508 : 528;
    if (roots === 1) {
      return `${crown(cx, w)} C${r(cx + n * 0.92)},${Y1 + 90} ${r(cx + n * 0.42)},${ya - 34} ${r(cx + n * 0.16)},${ya}
        Q${cx},${ya + 12} ${r(cx - n * 0.16)},${ya} C${r(cx - n * 0.42)},${ya - 34} ${r(cx - n * 0.92)},${Y1 + 90} ${r(cx - n)},${Y1}Z`;
    }
    return `${crown(cx, w)} C${r(cx + n * 1.04)},${Y1 + 80} ${r(cx + n * 0.98)},${ya - 44} ${r(cx + n * 0.8)},${ya}
      Q${r(cx + n * 0.62)},${ya + 14} ${r(cx + n * 0.44)},${ya - 8} C${r(cx + n * 0.34)},${ya - 84} ${r(cx + n * 0.2)},${Y1 + 112} ${cx},${Y1 + 96}
      C${r(cx - n * 0.2)},${Y1 + 112} ${r(cx - n * 0.34)},${ya - 84} ${r(cx - n * 0.44)},${ya - 8}
      Q${r(cx - n * 0.62)},${ya + 14} ${r(cx - n * 0.8)},${ya} C${r(cx - n * 0.98)},${ya - 44} ${r(cx - n * 1.04)},${Y1 + 80} ${r(cx - n)},${Y1}Z`;
  };
  const enamel = (cx, w) => {
    const h = w / 2, n = w * 0.36;
    return `${crown(cx, w)} C${r(cx + n + 6)},${Y1 - 30} ${r(cx + h * 0.66)},${Y0 + 52} ${r(cx + h * 0.4)},${Y0 + 40}
      Q${cx},${Y0 + 54} ${r(cx - h * 0.4)},${Y0 + 40} C${r(cx - h * 0.66)},${Y0 + 52} ${r(cx - n - 6)},${Y1 - 30} ${r(cx - n)},${Y1}Z`;
  };
  // каналы: точки от камеры пульпы к верхушкам корней
  const canals = (t) => {
    const { cx, w, roots } = t, n = w * 0.36;
    if (roots === 1) return [[[cx, Y0 + 92], [cx, Y1 + 40], [cx, 512]]];
    const ya = 508;
    return [
      [[cx - n * 0.4, Y1 + 10], [cx - n * 0.62, Y1 + 120], [cx - n * 0.7, ya - 14]],
      [[cx + n * 0.4, Y1 + 10], [cx + n * 0.62, Y1 + 120], [cx + n * 0.7, ya - 14]]
    ];
  };
  const pulp = (t) => {
    const { cx, w, roots } = t, n = w * 0.36;
    const ch = roots === 2
      ? `M${r(cx - n * 0.5)},${Y1 + 10} C${r(cx - n * 0.58)},${Y0 + 130} ${r(cx - n * 0.44)},${Y0 + 100} ${r(cx - n * 0.3)},${Y0 + 112}
         Q${cx},${Y0 + 124} ${r(cx + n * 0.3)},${Y0 + 112} C${r(cx + n * 0.44)},${Y0 + 100} ${r(cx + n * 0.58)},${Y0 + 130} ${r(cx + n * 0.5)},${Y1 + 10}
         Q${cx},${Y1 + 26} ${r(cx - n * 0.5)},${Y1 + 10}Z`
      : `M${r(cx - n * 0.34)},${Y1 - 4} C${r(cx - n * 0.4)},${Y0 + 110} ${r(cx - n * 0.2)},${Y0 + 78} ${cx},${Y0 + 84}
         C${r(cx + n * 0.2)},${Y0 + 78} ${r(cx + n * 0.4)},${Y0 + 110} ${r(cx + n * 0.34)},${Y1 - 4}Z`;
    const lines = canals(t).map((c) => `<path d="M${r(c[0][0])},${r(c[0][1])} Q${r(c[1][0])},${r(c[1][1])} ${r(c[2][0])},${r(c[2][1])}" fill="none" stroke="${PULP}" stroke-width="${roots === 2 ? 7 : 9}" stroke-linecap="round"/>`).join('');
    return `<path d="${ch}" fill="${PULP}"/>${lines}`;
  };

  // имплант: винт с резьбой, сверху абатмент
  const implant = (cx, top = 302, bot = 516) => {
    const L = [], R = [];
    for (let y = top; y <= bot - 18; y += 17) {
      const k = (y - top) / (bot - top), hw = 27 - k * 9;
      L.push(`${r(cx - hw - 7)},${y + 5}`, `${r(cx - hw)},${y + 14}`);
      R.unshift(`${r(cx + hw)},${y + 14}`, `${r(cx + hw + 7)},${y + 5}`);
    }
    const body = `M${cx - 27},${top} ${L.join(' ')} ${cx - 15},${bot - 8} Q${cx},${bot + 8} ${cx + 15},${bot - 8} ${R.join(' ')} ${cx + 27},${top}Z`;
    return `<path d="${body}" fill="${METAL}"/>
      <path d="M${cx - 6},${top} L${cx - 4},${top + 46} L${cx + 4},${top + 46} L${cx + 6},${top}Z" fill="rgba(6,26,16,0.35)"/>
      <path d="M${cx - 21},${top} L${cx - 25},${top - 30} L${cx + 25},${top - 30} L${cx + 21},${top}Z" fill="${METAL}" opacity="0.92"/>`;
  };

  // кость: верх неровный — между зубами гребни выше, на месте потерянного зуба — провал
  const bone = (dips) => {
    let d = 'M-120,318 ';
    for (let x = -120; x <= 1320; x += 40) {
      let y = 306 + Math.sin(x / 61) * 6;
      dips.forEach(([c, wd, dp]) => { const t = Math.abs(x - c) / wd; if (t < 1) y += dp * (1 + Math.cos(Math.PI * t)) / 2; });
      d += `L${x},${r(y)} `;
    }
    return d + 'L1320,700 L-120,700Z';
  };

  const TEETH = [
    { cx: 120, w: 150, roots: 1 },
    { cx: 300, w: 160, roots: 1 },
    { cx: 515, w: 226, roots: 2 },
    { cx: 765, w: 232, roots: 2 },
    { cx: 1015, w: 224, roots: 2 }
  ];

  const CASES = {
    implant: (b) => ({ miss: [2], dips: b ? [[515, 120, 4]] : [[515, 150, 58]], over: b ? [['implant', 515]] : [], crowns: b ? [515] : [] }),
    bridge: (b) => ({ miss: [1, 2, 3], dips: b ? [[300, 90, 6], [765, 90, 6], [530, 130, 30]] : [[530, 330, 64]], over: b ? [['implant', 300], ['implant', 765]] : [], bridge: b }),
    canal: (b) => ({ miss: [], dips: [[515, 90, 6]], canal: b ? 'done' : 'sick' })
  };

  window.xrayArt = (id, phase, uid) => {
    const after = phase === 'b';
    const c = CASES[id](after);
    const p = uid || id + phase;
    const teeth = TEETH.filter((t, i) => !c.miss.includes(i));
    const sick = TEETH[2];

    let metal = '';
    (c.over || []).forEach(([, x]) => { metal += implant(x); });
    (c.crowns || []).forEach((x) => { metal += `<path d="${crown(x, 214)} Q${x},${Y1 + 6} ${x - 214 * 0.36},${Y1}Z" fill="${METAL}"/>`; });
    if (c.bridge) {
      [300, 530, 765].forEach((x, i) => { metal += `<path d="${crown(x, i === 1 ? 236 : 218)} Q${x},${Y1 + (i === 1 ? -22 : 6)} ${x - (i === 1 ? 236 : 218) * 0.36},${Y1}Z" fill="${METAL}"/>`; });
      metal += `<rect x="388" y="196" width="44" height="64" rx="14" fill="${METAL}"/><rect x="628" y="196" width="44" height="64" rx="14" fill="${METAL}"/>`;
    }
    let sickArt = '';
    if (c.canal === 'sick') {
      const x = sick.cx;
      sickArt = `<path d="M${x + 4},${Y0 + 12} C${x + 22},${Y0 + 2} ${x + 50},${Y0 + 4} ${x + 62},${Y0 + 22} C${x + 74},${Y0 + 44} ${x + 58},${Y0 + 64} ${x + 50},${Y0 + 82}
          C${x + 42},${Y0 + 100} ${x + 30},${Y0 + 112} ${x + 14},${Y0 + 104} C${x - 2},${Y0 + 96} ${x + 10},${Y0 + 72} ${x + 2},${Y0 + 56} C${x - 8},${Y0 + 40} ${x - 10},${Y0 + 22} ${x + 4},${Y0 + 12}Z" fill="rgba(4,20,12,0.82)" filter="url(#${p}-s)"/>
        <ellipse cx="${x - 59}" cy="506" rx="40" ry="34" fill="rgba(4,20,12,0.78)" filter="url(#${p}-b)"/>
        <ellipse cx="${x + 57}" cy="508" rx="34" ry="30" fill="rgba(4,20,12,0.66)" filter="url(#${p}-b)"/>`;
    }
    if (c.canal === 'done') {
      metal += canals(sick).map((l) => `<path d="M${r(l[0][0])},${r(l[0][1])} Q${r(l[1][0])},${r(l[1][1])} ${r(l[2][0])},${r(l[2][1])}" fill="none" stroke="${METAL}" stroke-width="7" stroke-linecap="round"/>`).join('');
      const x = sick.cx;
      metal += `<path d="M${x - 40},${Y0 + 10} C${x - 20},${Y0 + 16} ${x + 30},${Y0 + 2} ${x + 64},${Y0 + 18} C${x + 66},${Y0 + 50} ${x + 52},${Y0 + 76} ${x + 48},${Y0 + 104}
          C${x + 46},${Y0 + 124} ${x + 44},${Y1 - 4} ${x + 30},${Y1 + 12} Q${x},${Y1 + 22} ${x - 30},${Y1 + 12} C${x - 44},${Y1 - 4} ${x - 46},${Y0 + 124} ${x - 46},${Y0 + 100} C${x - 48},${Y0 + 70} ${x - 50},${Y0 + 36} ${x - 40},${Y0 + 10}Z" fill="${METAL}"/>`;
      sickArt = `<ellipse cx="${x - 59}" cy="508" rx="18" ry="15" fill="rgba(4,20,12,0.3)" filter="url(#${p}-b)"/>`;
    }

    const ticks = Array.from({ length: 25 }, (_, i) => `<line x1="${60 + i * 45}" y1="620" x2="${60 + i * 45}" y2="${i % 5 ? 626 : 632}"/>`).join('');
    return `<svg viewBox="0 104 1200 536" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="${p}-bg" cx="50%" cy="58%" r="75%"><stop offset="0" stop-color="#123826"/><stop offset="0.6" stop-color="#0a2016"/><stop offset="1" stop-color="#040e08"/></radialGradient>
    <linearGradient id="${p}-bn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(170,225,198,0.26)"/><stop offset="1" stop-color="rgba(120,190,160,0.08)"/></linearGradient>
    <pattern id="${p}-tr" width="46" height="46" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="10" r="5" fill="rgba(4,20,12,0.28)"/><circle cx="30" cy="6" r="3.5" fill="rgba(4,20,12,0.22)"/>
      <circle cx="22" cy="28" r="6" fill="rgba(4,20,12,0.24)"/><circle cx="40" cy="36" r="4" fill="rgba(4,20,12,0.2)"/><circle cx="6" cy="38" r="3" fill="rgba(4,20,12,0.22)"/>
    </pattern>
    <clipPath id="${p}-en"><rect x="0" y="0" width="1200" height="${Y1 - 30}"/></clipPath>
    <filter id="${p}-gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" result="g"/><feComponentTransfer in="g" result="g2"><feFuncA type="linear" slope="0.45"/></feComponentTransfer><feMerge><feMergeNode in="g2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <linearGradient id="${p}-mt" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#e2f7ec"/><stop offset="1" stop-color="#c9ead9"/></linearGradient>
    <clipPath id="${p}-bc"><path d="${bone(c.dips)}"/></clipPath>
    <filter id="${p}-s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="${p}-b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
    <radialGradient id="${p}-vg" cx="50%" cy="55%" r="70%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>
  </defs>
  <rect x="0" y="0" width="1200" height="700" fill="url(#${p}-bg)"/>
  <g transform="translate(85 0)">
  <path d="${bone(c.dips)}" fill="url(#${p}-bn)"/>
  <path d="${bone(c.dips)}" fill="url(#${p}-tr)"/>
  <g clip-path="url(#${p}-bc)">${teeth.map((t) => `<path d="${tooth(t)}" fill="none" stroke="rgba(200,240,220,0.22)" stroke-width="13"/><path d="${tooth(t)}" fill="none" stroke="rgba(4,20,12,0.7)" stroke-width="7"/>`).join('')}</g>
  <g>${teeth.map((t) => `<path d="${tooth(t)}" fill="${DENT}"/><path d="${enamel(t.cx, t.w)}" fill="${ENAM}"/>${pulp(t)}`).join('')}</g>
  ${sickArt}
  <g filter="url(#${p}-gl)">${metal.replace(new RegExp(METAL, 'g'), `url(#${p}-mt)`)}</g>
  </g>
  <rect x="0" y="0" width="1200" height="700" fill="url(#${p}-vg)"/>
  <g stroke="rgba(170,235,200,0.35)" stroke-width="1.5">${ticks}</g>
  <text x="40" y="600" fill="rgba(170,235,200,0.5)" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" letter-spacing="3">Z3 · 3D</text>
  <text x="1160" y="600" fill="rgba(170,235,200,0.55)" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" text-anchor="end">R</text>
</svg>`;
  };
})();
