/* B16 撈樣本：慢慢移動網子撈起漂浮的樣本，太快網子會破 */
GS_MINI.add('B16', {
  time: 26,
  icon: '<path d="M4 34q14-10 28 0t28 0 28 0 28 0v50H4z" fill="var(--sanity)"/><path d="M96 6L66 42" stroke="var(--copper)" stroke-width="7"/><path d="M34 44h38q-4 28-19 28T34 44z" fill="none" stroke="var(--silk)" stroke-width="5"/><circle cx="53" cy="56" r="6" fill="var(--money)"/>',
  start(a) {
    const total = a.level ? 9 : 7;
    const LIMIT = 190; // 每秒超過這個速度，網子就會受損
    const s = Object.assign(a.s, { x: 180, y: 70, to: null, v: [0, 0], net: 1, broke: 0, got: 0, list: [], LIMIT });
    const layer = a.svg('<rect width="360" height="400" fill="#4a9ab8"/><path d="M0 0h360v24q-45 16-90 0t-90 0-90 0T0 24z" fill="#cfe9f2"/><path d="M0 400v-40q60-26 120 0t120 0 120 0v40z" fill="#8a7a4a"/><g class="bits16"></g><g class="net16"><path class="rod16" stroke="#e39a52" stroke-width="8"/><circle r="29" fill="#ffffff33" stroke="#f2efe2" stroke-width="5"/><path d="M-20-20L20 20M-28 0h56M0-28v56M20-20L-20 20" stroke="#f2efe2" stroke-width="2"/><path class="rip16" d="M-12-10l10 8-8 8 14 10" stroke="#e0523f" stroke-width="6" fill="none"/></g><rect x="60" y="374" width="240" height="16" rx="8" fill="#10201b"/><rect class="bar16" x="60" y="374" height="16" rx="8"/>');
    const [bits, net, rod, rip, bar] = ['.bits16', '.net16', '.rod16', '.rip16', '.bar16'].map((q) => layer.querySelector(q));
    for (let i = 0; i < total; i++) {
      const x = { x: 66 + ((i * 97) % 230) + a.int(-14, 14), y: 100 + ((i * 71) % 220) + a.int(-14, 14), p: a.rng() * 6, w: a.rng() * 0.6 + 0.5 };
      bits.insertAdjacentHTML('beforeend', `<g><circle r="13" fill="${a.pick(['#a6d874', '#f0c04a', '#e58fb0'])}" stroke="#1d1206" stroke-width="3"/><circle cx="-4" cy="-3" r="3" fill="#1d1206"/><circle cx="5" cy="3" r="3" fill="#1d1206"/></g>`);
      x.el = bits.lastElementChild;
      s.list.push(x);
    }
    const area = a.el('<div class="touch"></div>');
    a.drag(area, { down: (x, y) => { s.to = [x, y]; }, move: (x, y) => { s.to = [x, y]; }, up: () => { s.to = null; } });
    a.tick((dt) => {
      const [dx, dy] = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowDown') ? 1 : 0) - (a.held('ArrowUp') ? 1 : 0)];
      const want = dx || dy ? [s.v[0] + dx * 60, s.v[1] + dy * 60] : s.to ? [(s.to[0] - s.x) * 6, (s.to[1] - s.y) * 6] : [0, 0];
      const k = Math.min(1, dt * 7);
      s.v = s.v.map((v, i) => v + (Math.max(-420, Math.min(420, want[i])) - v) * k);
      s.x = Math.max(26, Math.min(334, s.x + s.v[0] * dt));
      s.y = Math.max(40, Math.min(350, s.y + s.v[1] * dt));
      const fast = Math.hypot(...s.v);
      if (fast > LIMIT) s.net -= ((fast - LIMIT) / 180) * dt * (a.level ? 2 : 1.6); else s.net = Math.min(1, s.net + dt * 0.12);
      if (s.net <= 0) { s.broke += 1; s.net = 1; s.to = null; s.v = [0, 0]; a.miss(); a.note('太快了，網子破掉，先補一下'); if (s.broke > 3) return a.end('fail'); }
      for (const x of s.list.slice()) {
        x.nx = x.x + Math.sin(a.time() * x.w + x.p) * 26;
        x.ny = x.y + Math.cos(a.time() * x.w * 0.8 + x.p) * 14;
        x.el.setAttribute('transform', `translate(${x.nx.toFixed(1)} ${x.ny.toFixed(1)})`);
        if (Math.hypot(x.nx - s.x, x.ny - s.y) > 24) continue;
        s.list.splice(s.list.indexOf(x), 1);
        x.el.remove();
        s.got += 1;
        a.hit();
        a.note(`撈到 ${s.got} 個，共 ${total} 個`);
        if (s.got === total) return a.end(a.grade(s.broke + (a.spare(0.1) ? 0 : 1), [0, 1, 9]));
      }
      net.setAttribute('transform', `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`);
      rod.setAttribute('d', `M20-20L${(330 - s.x) * 0.3 + 60} ${-s.y - 10}`);
      rip.setAttribute('opacity', s.net < 0.55 ? 1 : 0);
      bar.setAttribute('width', (240 * s.net).toFixed(1));
      bar.setAttribute('fill', s.net > 0.55 ? '#a6d874' : '#ff8f7d');
    });
    a.onTime(() => (s.got >= total - 2 ? 'ok' : 'fail'));
    a.note('慢慢移動，下面是網子的狀況');
  }
});
