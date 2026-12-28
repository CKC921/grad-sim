/* B12 開水閘：每個水閘會同時切換好幾塊田，讓六塊田都有水 */
GS_MINI.add('B12', {
  time: 45,
  icon: '<path d="M8 20h104v14H8z" fill="var(--sanity)"/><path d="M26 34v14M60 34v14M94 34v14" stroke="var(--sanity)" stroke-width="8"/><path d="M10 48h30v32H10zM45 48h30v32H45z" fill="var(--money)"/><path d="M80 48h30v32H80z" fill="#a98458"/><path d="M50 6h20v26H50z" fill="var(--copper)"/>',
  // 從全部有水開始，隨便切幾個水閘，倒著做回去就是解答
  make(rng, level) {
    const int = (n) => Math.floor(rng() * n);
    const one = (gates, press) => {
      for (;;) {
        const list = [];
        while (list.length < gates) { const m = GS_MINI.shuffle([0, 1, 2, 3, 4, 5], rng).slice(0, 2 + int(2)).reduce((t, i) => t | (1 << i), 0); if (!list.includes(m)) list.push(m); }
        const d = { gates: list, on: GS_MINI.shuffle(list, rng).slice(0, press).reduce((t, m) => t ^ m, 63) };
        if (GS_MINI.games.B12.least(d) === press) return d;
      }
    };
    return { rounds: level ? [one(5, 2), one(5, 3), one(5, 3)] : [one(4, 1), one(4, 2), one(5, 3)] };
  },
  least(d) { let b = -1; for (let m = 0; m < 1 << d.gates.length; m++) { let [on, n] = [d.on, 0]; d.gates.forEach((g, i) => { if (m & (1 << i)) { on ^= g; n += 1; } }); if (on === 63 && (b < 0 || n < b)) b = n; } return b; },
  start(a) {
    const s = Object.assign(a.s, { round: 0, on: 0, taps: 0, extra: 0, open: true });
    const layer = a.svg('<rect width="360" height="236" fill="#4b6b3a"/><g class="farm12"></g>');
    const farm = layer.querySelector('.farm12');
    let btns = [];
    const data = () => a.data.rounds[s.round];
    const field = (i) => [10 + (i % 3) * 116, 10 + Math.floor(i / 3) * 112];
    const icon = (m) => `<svg viewBox="0 0 62 42">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${1 + (i % 3) * 21}" y="${1 + Math.floor(i / 3) * 21}" width="18" height="18" rx="3" fill="${m & (1 << i) ? '#6fb7d9' : '#33524a'}"/>`).join('')}</svg>`;
    function draw() {
      farm.innerHTML = [0, 1, 2, 3, 4, 5].map((i) => { const [x, y] = field(i); const wet = s.on & (1 << i); return `<rect x="${x}" y="${y}" width="108" height="104" rx="8" fill="${wet ? '#5aa9cc' : '#a98458'}"/>${[0, 1, 2].map((k) => (wet ? `<path d="M${x + 24 + k * 30} ${y + 74}v-34m0 14l-10-12m10 12l10-12" stroke="#a6e06a" stroke-width="6" fill="none"/>` : `<path d="M${x + 16 + k * 30} ${y + 30 + (k % 2) * 30}l14 10-6 14" stroke="#7a5a38" stroke-width="4" fill="none"/>`)).join('')}`; }).join('');
      const n = [0, 1, 2, 3, 4, 5].filter((i) => s.on & (1 << i)).length;
      a.note(`第 ${s.round + 1} 關，共 3 關　${n} 塊田有水`);
    }
    function load() {
      btns.forEach((b) => b.remove());
      const g = data().gates;
      const w = Math.floor(348 / g.length) - 4;
      btns = g.map((m, i) => { const b = a.btn({ x: 6 + i * (w + 5), y: 262, w, h: 120, cls: 'gate12', html: `${icon(m)}<kbd>${i + 1}</kbd>` }, () => pull(i)); return b; });
      s.on = data().on;
      s.taps = 0;
      s.open = true;
      draw();
    }
    function pull(i) {
      if (!s.open || i >= data().gates.length) return;
      s.on ^= data().gates[i];
      s.taps += 1;
      btns[i].classList.toggle('on');
      a.snd('gate');
      draw();
      if (s.on !== 63) return;
      s.open = false;
      s.extra += s.taps - GS_MINI.games.B12.least(data());
      a.hit();
      a.after(0.6, () => { if (s.round === 2) return a.end(a.grade(s.extra + (a.spare(0.2) ? 0 : 3), [4, 10, 999])); s.round += 1; load(); });
    }
    for (let i = 0; i < 5; i++) a.key(String(i + 1), () => pull(i));
    a.onTime(() => (s.round ? 'ok' : 'fail'));
    load();
  },
  sounds: { gate: (S, o) => S.hiss(o, 700, 0, 0.18, 0.4, 1200, 0.8) }
});
