/* B3 拍手趕鳥：點擊產生擴散的聲波，用 5 次把鳥全部趕走。鳥只是飛走，不會受傷 */
GS_MINI.add('B3', {
  time: 18,
  icon: '<path d="M60 52q-10-22-34-14 14 4 16 14-10 4-10 12 18 8 28-4 12-2 14-14l10-4-10-4q-8-8-14 14z" fill="var(--sanity)"/><path d="M92 14a26 26 0 0 1 10 24M100 6a40 40 0 0 1 12 34" stroke="var(--copper)" stroke-width="4" fill="none"/>',
  sounds: { clap: (S, o) => { S.hiss(o, 1500, 0, 0.05, 0.8, 900, 0.8); S.hiss(o, 1100, 0.02, 0.07, 0.4, 500, 1); }, fly: (S, o, up) => [0, 0.06, 0.12].forEach((t) => S.hiss(o, 900 * up, t, 0.04, 0.25, 1500 * up, 1)) },
  start(a) {
    const total = a.level ? 12 : 10;
    const R = a.level ? 82 : 92;
    const s = Object.assign(a.s, { claps: 0, birds: [], waves: [], x: 180, y: 190 });
    const layer = a.svg(`<rect width="360" height="400" fill="#4b6b3a"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M0 ${40 + i * 66}q90-22 180 0t180 0" stroke="#6a8c4c" stroke-width="16" fill="none"/>`).join('')}<g class="waves"></g><g class="aim" opacity="0"><circle r="${R}" fill="none" stroke="var(--copper)" stroke-width="3" stroke-dasharray="8 8"/><path d="M-10 0h20M0-10v20" stroke="var(--copper)" stroke-width="4"/></g>`);
    // 三到四群，每群聚在一起，看準中間拍就趕得走
    const groups = a.shuffle([[80, 90], [275, 95], [85, 300], [270, 300], [180, 195]]).slice(0, 4);
    for (let i = 0; i < total; i++) {
      const [gx, gy] = groups[i % 4];
      const t = a.rng() * 6.28;
      const r = 14 + a.rng() * 38;
      const b = { x: gx + r * Math.cos(t), y: gy + r * Math.sin(t), t: a.rng() * 6, gone: 0 };
      layer.insertAdjacentHTML('beforeend', '<g><ellipse rx="13" ry="9" fill="#e9efe6"/><circle cx="11" cy="-8" r="7" fill="#e9efe6"/><path d="M17-9l9 3-9 3z" fill="#e6a566"/><circle cx="13" cy="-9" r="1.800"/><path class="wing" d="M-4-3q-14-10-4 8z" fill="#aebcae"/></g>');
      b.el = layer.lastElementChild;
      s.birds.push(b);
    }
    const left = () => s.birds.filter((b) => !b.gone).length;
    const say = () => a.note(`剩 ${left()} 隻鳥，還能拍 ${5 - s.claps} 次`);
    const clap = (x, y) => {
      if (s.claps >= 5) return;
      s.claps += 1;
      a.snd('clap');
      layer.querySelector('.waves').insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="var(--copper)" stroke-width="6"/>`);
      s.waves.push({ x, y, r: 4, el: layer.querySelector('.waves').lastElementChild });
      say();
    };
    a.drag(layer, { down: (x, y) => { clap(x, y); return false; } });
    const aim = layer.querySelector('.aim');
    a.key(' ', () => clap(s.x, s.y));
    a.tick((dt) => {
      const [dx, dy] = [a.held('ArrowRight') - a.held('ArrowLeft'), a.held('ArrowDown') - a.held('ArrowUp')];
      if (dx || dy) { s.x = Math.max(10, Math.min(350, s.x + dx * dt * 260)); s.y = Math.max(10, Math.min(390, s.y + dy * dt * 260)); aim.setAttribute('opacity', 1); }
      aim.setAttribute('transform', `translate(${s.x} ${s.y})`);
      for (const w of s.waves.slice()) {
        w.r += dt * 260;
        w.el.setAttribute('r', w.r);
        w.el.setAttribute('opacity', Math.max(0, 1 - w.r / R));
        for (const b of s.birds) if (!b.gone && Math.hypot(b.x - w.x, b.y - w.y) <= Math.min(w.r, R)) { b.gone = 0.01; b.v = [(b.x - w.x) * 3, -260]; a.snd('fly', total - left()); say(); }
        if (w.r > R) { w.el.remove(); s.waves.splice(s.waves.indexOf(w), 1); }
      }
      for (const b of s.birds) {
        b.t += dt;
        if (b.gone) { b.gone += dt; b.x += b.v[0] * dt; b.y += b.v[1] * dt; } else { b.x += Math.sin(b.t * 1.4) * dt * 9; }
        b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${(b.y + (b.gone ? 0 : Math.abs(Math.sin(b.t * 4)) * -3)).toFixed(1)})`);
      }
      if (!left()) return a.end(s.claps <= 4 ? 'perfect' : 'good');
      if (s.claps === 5 && !s.waves.length) a.end(left() <= 3 ? 'ok' : 'fail');
    });
    a.onTime(() => (left() <= 3 ? 'ok' : 'fail'));
    say();
  }
});
