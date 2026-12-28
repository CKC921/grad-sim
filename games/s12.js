/* S12 封包分流：封包往下掉，切換三個岔路，送到號碼一樣的埠 */
GS_MINI.add('S12', {
  time: 30,
  icon: '<path d="M60 4v24L30 54v28M60 28l30 26v28" stroke="var(--silk-dim)" stroke-width="7" fill="none"/><circle cx="60" cy="28" r="11" fill="var(--copper)"/><rect x="18" y="66" width="24" height="18" fill="var(--sanity)"/><rect x="78" y="66" width="24" height="18" fill="var(--favor)"/>',
  start(a) {
    const COLOR = ['#6fb7d9', '#a6d874', '#e58fb0', '#f0c04a'];
    const TOP = [180, 6];
    const SW = [[180, 96], [90, 200], [270, 200]];
    const PORT = [[44, 312], [134, 312], [226, 312], [316, 312]];
    const total = a.level ? 14 : 11;
    const s = Object.assign(a.s, { sw: [0, 0, 0], list: [], made: 0, right: 0, wrong: 0, next: 0.3 });
    const line = (p, q) => `<path d="M${p}L${q}" stroke="#2f5f54" stroke-width="16" stroke-linecap="round"/>`;
    const layer = a.svg(line(TOP, SW[0]) + line(SW[0], SW[1]) + line(SW[0], SW[2]) + line(SW[1], PORT[0]) + line(SW[1], PORT[1]) + line(SW[2], PORT[2]) + line(SW[2], PORT[3]) + PORT.map(([x, y], i) => `<rect x="${x - 38}" y="${y}" width="76" height="62" rx="8" fill="#10201b" stroke="${COLOR[i]}" stroke-width="5"/><text x="${x}" y="${y + 43}" text-anchor="middle" font-size="32" font-weight="700" fill="${COLOR[i]}">${i + 1}</text>`).join('') + '<g class="way12" stroke="#e39a52" stroke-width="8" stroke-linecap="round"></g><g class="pk12"></g>');
    const [way, pack] = ['.way12', '.pk12'].map((q) => layer.querySelector(q));
    const KEYS = [['ArrowUp', '↑'], ['ArrowLeft', '←'], ['ArrowRight', '→']];
    const knobs = SW.map(([x, y], i) => a.btn({ x: x - 34, y: y - 29, w: 68, h: 58, cls: 'knob12', key: KEYS[i][0], show: false }, () => { s.used = true; s.sw[i] = 1 - s.sw[i]; a.snd('turn'); draw(); }));
    const ends = (i) => (i ? [PORT[i * 2 - 2], PORT[i * 2 - 1]] : [SW[1], SW[2]]);
    function draw() {
      way.innerHTML = SW.map((p, i) => { const q = ends(i)[s.sw[i]]; return `<path d="M${p}L${p[0] + (q[0] - p[0]) * 0.55} ${p[1] + (q[1] - p[1]) * 0.55}"/>`; }).join('');
      knobs.forEach((b, i) => { b.innerHTML = `<b>${s.sw[i] ? '↘' : '↙'}</b><kbd>${KEYS[i][1]}</kbd>`; });
    }
    const say = () => a.note(`送對 ${s.right} 個，送錯 ${s.wrong} 個，共 ${total} 個`);
    a.tick((dt) => {
      s.next -= dt;
      if (s.next <= 0 && s.made < total) {
        s.made += 1;
        s.next = a.level ? 1.65 : 2.05;
        const x = { to: a.int(0, 3), stage: 0, t: 0, from: TOP, end: SW[0] };
        pack.insertAdjacentHTML('beforeend', `<g><rect x="-20" y="-17" width="40" height="34" rx="6" fill="${COLOR[x.to]}" stroke="#1d1206" stroke-width="3"/><text y="9" text-anchor="middle" font-size="25" font-weight="700" fill="#1d1206">${x.to + 1}</text></g>`);
        x.el = pack.lastElementChild;
        s.list.push(x);
      }
      for (const x of s.list.slice()) {
        x.t += dt / 1.05;
        if (x.t >= 1) {
          if (x.stage === 2) {
            s.list.splice(s.list.indexOf(x), 1);
            x.el.remove();
            if (x.port === x.to) { s.right += 1; if (s.used) a.hit(); else a.snd('in'); } else { s.wrong += 1; a.miss(); }
            say();
            if (s.right + s.wrong === total) return a.end(a.grade(s.wrong, [0, 2, 5]));
            continue;
          }
          const n = x.stage === 0 ? 0 : x.port + 1;
          const d = s.sw[n];
          x.from = x.end;
          x.end = ends(n)[d];
          x.port = x.stage === 0 ? d : (n - 1) * 2 + d;
          x.stage += 1;
          x.t = 0;
        }
        x.el.setAttribute('transform', `translate(${(x.from[0] + (x.end[0] - x.from[0]) * x.t).toFixed(1)} ${(x.from[1] + (x.end[1] - x.from[1]) * x.t).toFixed(1)})`);
      }
    });
    a.onTime(() => a.grade(total - s.right, [0, 2, 5]));
    draw();
    say();
  },
  sounds: { in: (S, o) => S.tone(o, 620, 0, 0.08, 0.2, 'triangle'), turn: (S, o) => S.tone(o, 480, 0, 0.05, 0.2, 'square', 620) }
});
