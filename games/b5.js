/* B5 離心機配平：把試管放進轉盤，讓對面的重量一樣 */
GS_MINI.add('B5', {
  time: 20,
  // 轉盤裡先放幾支，手邊有剛好能配平的試管，再多幾支用不到的
  make(rng, level) {
    const n = level ? 8 : 6;
    const mix = (x) => globalThis.GS_MINI.shuffle(x, rng);
    const sides = mix([...Array(n / 2).keys()]).slice(0, 3);
    const weights = mix([10, 20, 30, 40, 50]);
    const fixed = Array(n).fill(0);
    sides.forEach((x, i) => { fixed[rng() < 0.5 ? x : x + n / 2] = weights[i]; });
    return { n, fixed, tray: mix(weights.slice(0, level ? 5 : 4)) };
  },
  icon: '<circle cx="60" cy="45" r="38" fill="var(--panel)" stroke="var(--silk)" stroke-width="4"/><circle cx="60" cy="45" r="7" fill="var(--silk)"/><circle cx="60" cy="20" r="8" fill="var(--favor)"/><circle cx="60" cy="70" r="8" fill="var(--favor)"/><circle cx="38" cy="57" r="8" fill="none" stroke="var(--silk-dim)" stroke-width="3"/><circle cx="82" cy="33" r="8" fill="none" stroke="var(--silk-dim)" stroke-width="3"/>',
  sounds: { click: (S, o) => { S.hiss(o, 2400, 0, 0.03, 0.4, 1400, 3); S.tone(o, 520, 0.01, 0.05, 0.14, 'triangle'); }, spin: (S, o) => S.tone(o, 90, 0, 0.45, 0.24, 'sawtooth', 520), shake: (S, o) => [0, 0.08, 0.16, 0.24].forEach((t) => S.tone(o, 110, t, 0.06, 0.26, 'square', 80)) },
  start(a) {
    const { n, fixed, tray } = a.data;
    const s = Object.assign(a.s, { put: Array(n).fill(-1), pick: -1, wrong: 0, at: fixed.findIndex((w) => !w) }); // put 記手邊的第幾支
    const disc = a.el('<div class="rotor"></div>');
    const pos = (i) => { const t = (i / n) * Math.PI * 2 - Math.PI / 2; return [180 + Math.cos(t) * 98, 148 + Math.sin(t) * 98]; };
    const slots = fixed.map((w, i) => { const [x, y] = pos(i); return a.btn({ x: x - 27, y: y - 27, w: 54, h: 54, cls: 'hole' + (w ? ' fixed' : ''), label: `第 ${i + 1} 孔`, html: '<b></b>' }, () => { s.at = i; place(i); }); });
    const tubes = tray.map((w, i) => a.btn({ x: 180 - tray.length * 34 + i * 68 + 2, y: 293, w: 64, h: 51, cls: 'tube', html: `<b>${w}g</b>`, key: String(i + 1), show: false }, (b, e) => { if (s.done) return; s.pick = s.pick === i ? -1 : i; if (!e) place(s.at); draw(); }));
    function place(i) {
      if (s.done || fixed[i]) return;
      if (s.pick < 0) { if (s.put[i] >= 0) { s.put[i] = -1; a.snd('click'); draw(); } else a.note('先選一支試管'); return; }
      const old = s.put.indexOf(s.pick);
      if (old >= 0) s.put[old] = -1;
      s.put[i] = s.pick;
      s.pick = -1;
      a.snd('click');
      draw();
    }
    const weight = (i) => fixed[i] || (s.put[i] >= 0 ? tray[s.put[i]] : 0);
    const draw = () => {
      slots.forEach((b, i) => { b.querySelector('b').textContent = weight(i) ? weight(i) + 'g' : ''; b.classList.toggle('full', !!weight(i)); b.classList.toggle('at', i === s.at && !fixed[i]); });
      tubes.forEach((b, i) => { b.classList.toggle('used', s.put.includes(i)); b.classList.toggle('on', s.pick === i); });
    };
    const move = (d) => () => { do { s.at = (s.at + d + n) % n; } while (fixed[s.at]); draw(); };
    a.key('ArrowRight', move(1)); a.key('ArrowDown', move(1)); a.key('ArrowLeft', move(-1)); a.key('ArrowUp', move(-1));
    a.btn({ x: 90, y: 348, w: 180, h: 50, cls: 'main', html: '<b>啟動</b>', key: 'Enter', show: false }, () => {
      if (s.done) return;
      const ok = slots.every((_, i) => weight(i) === weight((i + n / 2) % n));
      if (!ok) { s.wrong += 1; a.snd('shake'); disc.classList.remove('bad'); void disc.offsetWidth; disc.classList.add('bad'); a.note('機器在跳舞，對面的重量不一樣'); return; }
      s.done = true;
      a.snd('spin');
      disc.classList.add('spin');
      a.note('轉得很穩');
      a.after(0.7, () => a.end(a.grade(s.wrong, [0, 1, 99])));
    });
    a.onTime(() => (s.put.some((x) => x >= 0) && slots.filter((_, i) => i < n / 2 && weight(i) && weight(i) === weight(i + n / 2)).length >= 2 ? 'ok' : 'fail'));
    a.note('點試管，再點孔。對面的重量要一樣');
    draw();
  }
});
