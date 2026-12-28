/* S13 整理零件罐：點兩個罐子，把上面同色的零件倒過去，每罐只剩一種顏色 */
GS_MINI.add('S13', {
  time: 50,
  icon: '<g fill="none" stroke="var(--silk)" stroke-width="4"><path d="M16 12v66h26V12M78 12v66h26V12"/></g><path d="M20 58h18v16H20zM20 40h18v16H20z" fill="var(--sanity)"/><path d="M82 58h18v16H82z" fill="var(--copper)"/><path d="M48 34q12-16 24 0m-2-10l3 11-11-1" stroke="var(--money)" stroke-width="4" fill="none"/>',
  make(rng, level) {
    const colors = level ? 4 : 3;
    const cap = 4;
    for (;;) {
      const all = GS_MINI.shuffle(Array.from({ length: colors * cap }, (_, i) => i % colors), rng);
      const jars = Array.from({ length: colors }, (_, i) => all.slice(i * cap, i * cap + cap)).concat([[], []]);
      if (jars.some((j) => j.length && new Set(j).size === 1) || !GS_MINI.games.S13.best(jars, cap)) continue;
      return { cap, jars };
    }
  },
  pour(jars, cap, i, j) {
    const [p, q] = [jars[i], jars[j]];
    if (i === j || !p.length || q.length === cap || (q.length && q[q.length - 1] !== p[p.length - 1])) return null;
    const next = jars.map((x) => x.slice());
    const c = p[p.length - 1];
    while (next[i].length && next[i][next[i].length - 1] === c && next[j].length < cap) next[j].push(next[i].pop());
    return next;
  },
  done: (jars, cap) => jars.every((j) => !j.length || (j.length === cap && new Set(j).size === 1)),
  // 找一種倒法，找不到回傳 null
  best(jars, cap) {
    const me = GS_MINI.games.S13;
    const seen = new Set();
    const go = (now, path) => {
      if (me.done(now, cap)) return path;
      const key = now.map((j) => j.join('')).sort().join('|');
      if (seen.has(key) || path.length > 24) return null;
      seen.add(key);
      for (let i = 0; i < now.length; i++) for (let j = 0; j < now.length; j++) {
        if (now[i].length && !now[j].length && new Set(now[i]).size === 1) continue; // 整罐同色換到空罐沒有意義
        const n = me.pour(now, cap, i, j);
        const r = n && go(n, path.concat([[i, j]]));
        if (r) return r;
      }
      return null;
    };
    return go(jars, []);
  },
  start(a) {
    const me = GS_MINI.games.S13;
    const { cap, jars } = a.data;
    const COLOR = ['#e39a52', '#6fb7d9', '#a6d874', '#e58fb0'];
    const ART = ['<circle r="14"/><circle r="5" fill="#1d1206"/>', '<path d="M-15-8h30v16h-30z"/><path d="M-15 0h-7M15 0h7" stroke="#1d1206" stroke-width="4"/>', '<path d="M-14 12L0-14l14 26z"/>', '<path d="M-8-14H8l8 14-8 14H-8l-8-14z"/><circle r="5" fill="#1d1206"/>'];
    const s = Object.assign(a.s, { jars: jars.map((j) => j.slice()), pick: -1, moves: 0, redo: 0 });
    const n = jars.length;
    const cols = 3;
    const btns = jars.map((_, i) => a.btn({ x: 14 + (i % cols) * 114, y: 6 + Math.floor(i / cols) * 172, w: 104, h: 164, cls: 'jar13', label: `第 ${i + 1} 罐` }, () => tap(i)));
    jars.forEach((_, i) => a.key(String(i + 1), () => tap(i)));
    a.btn({ x: 100, y: 350, w: 160, h: 49, html: '<b>重新排</b>', key: 'Backspace', show: false }, () => { if (!s.moves) return; Object.assign(s, { jars: jars.map((j) => j.slice()), pick: -1, moves: 0, redo: s.redo + 1 }); a.miss(); draw(); });
    function draw() {
      btns.forEach((b, i) => {
        b.classList.toggle('on', s.pick === i);
        b.innerHTML = `<svg viewBox="0 0 104 160"><path d="M22 14v132q0 8 8 8h44q8 0 8-8V14" fill="#10201b" stroke="#dfe9e4" stroke-width="4"/>${s.jars[i].map((c, k) => `<g transform="translate(52 ${137 - k * 33 - (s.pick === i && k === s.jars[i].length - 1 ? 8 : 0)})" fill="${COLOR[c]}">${ART[c]}</g>`).join('')}</svg><kbd>${i + 1}</kbd>`;
      });
      a.note(s.pick < 0 ? '先點要倒出來的罐子' : '再點要倒進去的罐子');
    }
    function tap(i) {
      if (s.pick < 0) { if (s.jars[i].length) s.pick = i; return draw(); }
      if (s.pick === i) { s.pick = -1; return draw(); }
      const next = me.pour(s.jars, cap, s.pick, i);
      s.pick = -1;
      if (!next) { draw(); a.snd('no'); a.note('只能倒到同色上面，或是空罐'); return; }
      s.jars = next;
      s.moves += 1;
      a.hit();
      draw();
      if (me.done(s.jars, cap)) a.end(s.redo > 1 ? 'ok' : a.spare(0.3) && !s.redo ? 'perfect' : 'good');
    }
    a.onTime(() => (s.jars.filter((j) => j.length === cap && new Set(j).size === 1).length > 1 ? 'ok' : 'fail'));
    draw();
  },
  sounds: { no: (S, o) => S.tone(o, 220, 0, 0.08, 0.2, 'square', 180) }
});
