/* M11 電梯調度：點樓層讓電梯過去，把大家送到要去的樓層 */
GS_MINI.add('M11', {
  time: 50,
  icon: '<rect x="34" y="4" width="52" height="82" fill="var(--raised)" stroke="var(--silk)" stroke-width="4"/><path d="M60 6v78" stroke="var(--silk)" stroke-width="3"/><path d="M14 36l9-14 9 14M14 54l9 14 9-14" fill="none" stroke="var(--copper)" stroke-width="6"/>',
  make(rng, level) {
    const int = (n) => Math.floor(rng() * n);
    const list = Array.from({ length: level ? 6 : 5 }, () => { const at = int(5); return { at, to: (at + 1 + int(4)) % 5 }; });
    const d = { people: list, from: int(5), cap: 3 };
    return Object.assign(d, { best: GS_MINI.games.M11.best(d) });
  },
  // 停在 f 樓：到的人先出來，等的人依序進去，最多 cap 人
  stop(d, st, f) { const n = st.map((x, i) => (x === 1 && d.people[i].to === f ? 2 : x)); n.forEach((x, i) => { if (x === 0 && d.people[i].at === f && n.filter((y) => y === 1).length < d.cap) n[i] = 1; }); return n; },
  // 最少要移動幾層樓
  best(d) {
    const { stop } = GS_MINI.games.M11;
    const first = stop(d, d.people.map(() => 0), d.from);
    const dist = new Map([[d.from + first.join(''), 0]]);
    const ring = [[[d.from, first]]];
    for (let c = 0; c < 60; c++) for (const [f, st] of ring[c] || []) {
      if (dist.get(f + st.join('')) !== c) continue;
      if (st.every((x) => x === 2)) return c;
      for (let g = 0; g < 5; g++) { if (g === f) continue; const n = stop(d, st, g); const k = g + n.join(''); const w = c + Math.abs(g - f); if (!dist.has(k) || dist.get(k) > w) { dist.set(k, w); (ring[w] = ring[w] || []).push([g, n]); } }
    }
    return 60;
  },
  start(a) {
    const me = GS_MINI.games.M11;
    const d = a.data;
    const s = Object.assign(a.s, { st: d.people.map(() => 0), f: d.from, y: d.from, go: null, far: 0, wait: 0 });
    const top = (f) => 6 + (4 - f) * 78;
    const COLOR = ['#e39a52', '#6fb7d9', '#a6d874', '#e58fb0', '#f0c04a'];
    const layer = a.svg(`${[0, 1, 2, 3, 4].map((f) => `<rect x="4" y="${top(f)}" width="270" height="74" fill="#1c4a40"/><path d="M4 ${top(f) + 74}h270" stroke="#2f5f54" stroke-width="5"/>`).join('')}<rect x="8" y="4" width="84" height="390" fill="#10201b"/><g class="car11"></g><g class="wait11"></g>`);
    const [car, wait] = ['.car11', '.wait11'].map((q) => layer.querySelector(q));
    const man = (x, y, p) => `<g transform="translate(${x} ${y})"><circle cy="-34" r="10" fill="#f2c79e"/><path d="M-11-34q2-13 11-13t11 13q-11-6-22 0z" fill="#33272a"/><path d="M-13 0v-12q0-12 13-12t13 12V0z" fill="${COLOR[p.to]}"/><text y="-3" text-anchor="middle" font-size="19" font-weight="700" fill="#1d1206">${p.to + 1}</text></g>`;
    const btns = [4, 3, 2, 1, 0].map((f) => a.btn({ x: 282, y: top(f) + 4, w: 72, h: 66, html: `<b style="color:${COLOR[f]}">${f + 1} 樓</b>`, key: String(f + 1), show: false }, () => call(f)));
    function draw() {
      const inside = d.people.filter((_, i) => s.st[i] === 1);
      car.innerHTML = `<g transform="translate(0 ${top(s.y)})"><rect x="10" y="2" width="80" height="72" rx="4" fill="#dfe9e4" stroke="#e39a52" stroke-width="4"/>${inside.map((p, i) => man(24 + i * 26, 68, p)).join('')}</g>`;
      const seat = [0, 0, 0, 0, 0];
      wait.innerHTML = d.people.map((p, i) => (s.st[i] ? '' : man(116 + seat[p.at]++ * 32, top(p.at) + 70, p))).join('');
      btns.forEach((b, i) => b.classList.toggle('on', s.go === 4 - i));
      a.note(`送到 ${s.st.filter((x) => x === 2).length} 人，共 ${s.st.length} 人　走了 ${s.far} 層`);
    }
    function call(f) { if (s.go !== null || s.wait > 0 || f === s.f) return; s.go = f; s.far += Math.abs(f - s.f); a.snd('go'); draw(); }
    a.tick((dt) => {
      s.wait -= dt;
      if (s.go === null) return;
      const step = dt / 0.32;
      const left = s.go - s.y;
      if (Math.abs(left) > step) { s.y += Math.sign(left) * step; return draw(); }
      s.y = s.f = s.go;
      s.go = null;
      s.wait = 0.25;
      const old = s.st.filter((x) => x === 2).length;
      s.st = me.stop(d, s.st, s.f);
      if (s.st.filter((x) => x === 2).length > old) a.hit(); else a.snd('ding');
      draw();
      if (s.st.every((x) => x === 2)) a.after(0.3, () => a.end(a.grade(s.far - d.best, [3.6, 7, 99])));
    });
    a.onTime(() => (s.st.filter((x) => x === 2).length >= s.st.length - 1 ? 'ok' : 'fail'));
    s.st = me.stop(d, s.st, s.f);
    draw();
  },
  sounds: { go: (S, o) => S.tone(o, 300, 0, 0.16, 0.16, 'triangle', 420), ding: (S, o) => S.tone(o, 880, 0, 0.12, 0.2, 'triangle') }
});
