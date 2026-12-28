/* B13 鹼基配對：看上面的規則，按出配對的那一個 */
GS_MINI.add('B13', {
  time: 24,
  icon: '<path d="M30 6q60 26 0 78M90 6q-60 26 0 78" stroke="var(--silk)" stroke-width="6" fill="none"/><path d="M44 20h32M50 34h20M50 58h20M44 72h32" stroke="var(--copper)" stroke-width="5"/>',
  start(a) {
    const BASE = ['A', 'T', 'C', 'G'];
    const COLOR = { A: '#e39a52', T: '#6fb7d9', C: '#a6d874', G: '#e58fb0' };
    const total = a.level ? 18 : 15;
    const s = Object.assign(a.s, { n: 0, wrong: 0, open: true, rule: {}, list: [] });
    const newRule = () => { const old = JSON.stringify(s.rule); do { const p = a.shuffle(BASE); s.rule = { [p[0]]: p[1], [p[1]]: p[0], [p[2]]: p[3], [p[3]]: p[2] }; } while (JSON.stringify(Object.entries(s.rule).sort()) === s.was || JSON.stringify(s.rule) === old); s.was = JSON.stringify(Object.entries(s.rule).sort()); };
    for (let i = 0; i < total; i++) s.list.push(a.pick(BASE.filter((b) => b !== s.list[i - 1])));
    const card = a.el('<div class="rule13"></div>');
    const layer = a.svg('<g class="dna13"></g>');
    const dna = layer.querySelector('.dna13');
    const btns = BASE.map((b, i) => a.btn({ x: 8 + i * 88, y: 304, w: 80, h: 88, cls: 'base13', html: `<b style="color:${COLOR[b]}">${b}</b>`, key: String(i + 1) }, () => pick(i)));
    const chip = (x, y, b, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-32" y="-26" width="64" height="52" rx="9" fill="${b ? COLOR[b] : '#10201b'}" stroke="${b ? '#1d1206' : '#eef2e6'}" stroke-width="4" ${b ? '' : 'stroke-dasharray="7 5"'}/><text y="11" text-anchor="middle" font-size="32" font-weight="700" fill="${b ? '#1d1206' : '#eef2e6'}">${b || '?'}</text></g>`;
    function draw() {
      const seen = [];
      Object.keys(s.rule).forEach((k) => { if (!seen.includes(k)) seen.push(k, s.rule[k]); });
      const tag = (b) => `<b style="background:${COLOR[b]}">${b}</b>`;
      card.innerHTML = `<small>這次的規則</small>${tag(seen[0])}↔${tag(seen[1])}　${tag(seen[2])}↔${tag(seen[3])}`;
      dna.innerHTML = [2, 1, 0].map((k) => { const b = s.list[s.n + k]; if (!b) return ''; const y = 252 - k * 62; const z = k ? 0.72 : 1; return `<path d="M130 ${y}h100" stroke="#eef2e6" stroke-width="${k ? 4 : 7}" opacity="${k ? 0.4 : 1}"/><g opacity="${k ? 0.6 : 1}">${chip(116, y, b, z)}${chip(244, y, null, z)}</g>`; }).join('');
      a.note(`配好 ${s.n} 對，共 ${total} 對　配錯 ${s.wrong} 次`);
    }
    function pick(i) {
      if (!s.open) return;
      if (BASE[i] !== s.rule[s.list[s.n]]) { s.wrong += 1; btns[i].classList.add('no'); a.miss(); a.after(0.25, () => btns[i].classList.remove('no')); return draw(); }
      a.hit();
      s.n += 1;
      if (s.n === total) return a.end(a.grade(s.wrong, [1.2, 3, 7]));
      if (s.n === Math.floor(total / 2)) { newRule(); s.open = false; card.classList.add('yes'); a.after(0.9, () => { s.open = true; card.classList.remove('yes'); }); draw(); a.note('規則換了，先看清楚'); return; }
      draw();
    }
    a.onTime(() => (s.n >= total * 0.65 ? 'ok' : 'fail'));
    newRule();
    draw();
  }
});
