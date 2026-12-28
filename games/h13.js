/* H13 修復陶器：碎片轉到對的方向，補進形狀一樣的缺口 */
GS_MINI.add('H13', {
  time: 45,
  icon: '<path d="M40 8h40v10q26 14 22 40-6 26-26 28H44Q24 84 18 58q-4-26 22-40z" fill="#c07a4a"/><path d="M54 34l22-4 4 22-20 6z" fill="#10201b"/><path d="M92 70l18-6 4 16-16 4z" fill="#c07a4a" stroke="#1d1206" stroke-width="3"/>',
  start(a) {
    // 五種形狀轉半圈以內都看得出方向
    const SHAPE = ['M-24-20L22-24 26 6 4 24-26 14z', 'M-26-10L-4-26 24-18 14 24-14 18z', 'M-22-24L26-12 16 8 22 24-26 20z', 'M-10-27L25-14 8 2 24 25-24 18z', 'M-26-22L6-26 27 2 2 6-8 26z'];
    const HOLE = [[118, 78], [226, 76], [92, 162], [180, 150], [266, 164]];
    const n = a.level ? 5 : 4;
    const kinds = a.shuffle([0, 1, 2, 3, 4]).slice(0, n);
    const holes = a.shuffle(HOLE).slice(0, n).map((p, i) => ({ p, k: kinds[i], full: false }));
    const s = Object.assign(a.s, { holes, list: [], pick: 0, at: 0, wrong: 0, done: 0 });
    a.svg('<rect width="360" height="400" fill="#24413a"/><path d="M118 6h124v26q92 34 84 122-10 82-84 100H118Q44 236 34 154 26 66 118 32z" fill="#c07a4a" stroke="#6b3a1e" stroke-width="5"/><path d="M60 112q120 24 240 0M54 200q126 26 252 0" stroke="#7a3f20" stroke-width="7" fill="none" stroke-dasharray="16 9"/>');
    const layer = a.svg('<g class="gap13"></g>');
    const gaps = layer.querySelector('.gap13');
    const draw = () => {
      gaps.innerHTML = holes.map((h, i) => `<g transform="translate(${h.p})"><path d="${SHAPE[h.k]}" fill="${h.full ? '#d8925e' : '#10201b'}" stroke="${!h.full && i === s.at && s.keys ? '#f0c04a' : h.full ? '#f0c04a' : '#6b3a1e'}" stroke-width="4"/></g>`).join('');
      s.list.forEach((x, i) => { x.el.classList.toggle('at', i === s.pick && !x.done); x.el.querySelector('g').setAttribute('transform', `rotate(${x.r * 90})`); });
      a.note(`補好 ${s.done} 片，共 ${n} 片　點一下轉向，拖到缺口`);
    };
    a.shuffle(kinds).forEach((k, i) => {
      const home = [180 + (i - (n - 1) / 2) * 70, 322];
      const x = { k, r: a.int(1, 3), done: false };
      x.el = a.el(`<div class="shard13"><svg viewBox="-34 -34 68 68"><g><path d="${SHAPE[k]}" fill="#d8925e" stroke="#6b3a1e" stroke-width="4"/></g></svg></div>`);
      const move = (px, py) => { x.x = px; x.y = py; x.el.style.left = px - 34 + 'px'; x.el.style.top = py - 34 + 'px'; };
      x.reset = () => move(...home);
      a.drag(x.el, {
        down: (px, py) => { if (x.done) return false; s.pick = i; x.off = [x.x - px, x.y - py]; x.far = 0; x.el.style.zIndex = 5; draw(); },
        move: (px, py) => { x.far = Math.max(x.far, Math.hypot(px + x.off[0] - home[0], py + x.off[1] - home[1])); move(px + x.off[0], py + x.off[1]); },
        up: () => { x.el.style.zIndex = ''; if (x.far < 8) { x.reset(); return spin(i); } const h = holes.findIndex((o) => !o.full && Math.hypot(o.p[0] - x.x, o.p[1] - x.y) < 40); if (h < 0) return x.reset(); put(i, h); }
      });
      x.reset();
      s.list.push(x);
    });
    const spin = (i) => { const x = s.list[i]; if (x.done) return; x.r = (x.r + 1) % 4; a.snd('spin'); draw(); };
    function put(i, h) {
      const x = s.list[i];
      const o = holes[h];
      if (x.done || o.full) return;
      if (o.k !== x.k || x.r) { s.wrong += 1; a.miss(); x.reset(); draw(); return a.note(o.k === x.k ? '形狀對了，方向不對' : '形狀不一樣'); }
      x.done = true; o.full = true;
      x.el.style.display = 'none';
      s.done += 1;
      a.hit();
      s.pick = s.list.findIndex((y) => !y.done);
      s.at = Math.max(0, holes.findIndex((y) => !y.full));
      draw();
      if (s.done === n) a.after(0.4, () => a.end(a.grade(s.wrong + (a.spare(0.25) ? 0 : 1), [1.5, 3, 99])));
    }
    const hop = (d) => () => { s.keys = true; for (let k = 0; k < n; k++) { s.at = (s.at + d + n) % n; if (!holes[s.at].full) break; } draw(); };
    a.key('ArrowLeft', hop(-1)); a.key('ArrowRight', hop(1));
    a.key('ArrowUp', () => spin(s.pick));
    a.key(' ', () => put(s.pick, s.at));
    kinds.forEach((_, i) => a.key(String(i + 1), () => { if (!s.list[i].done) { s.pick = i; draw(); } }));
    a.onTime(() => (s.done >= n - 1 ? 'ok' : 'fail'));
    draw();
  },
  sounds: { spin: (S, o) => S.tone(o, 520, 0, 0.05, 0.2, 'triangle', 640) }
});
