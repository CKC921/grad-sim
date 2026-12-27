/* C10 走廊躲交辦：左右閃開飛來的「有空嗎？」。走廊分四條路，一次閃一格 */
GS_MINI.add('C10', {
  time: 16,
  icon: '<path d="M10 86L46 10h28l36 76z" fill="var(--raised)"/><rect x="40" y="18" width="46" height="20" rx="8" fill="var(--copper)"/><path d="M50 38l-3 9 10-9z" fill="var(--copper)"/><circle cx="38" cy="66" r="8" fill="#f2c79e"/><path d="M30 84q0-12 8-12t8 12z" fill="var(--sanity)"/>',
  sounds: { dodge: (S, o) => S.hiss(o, 900, 0, 0.09, 0.3, 2000, 1), caught: (S, o) => { S.tone(o, 660, 0, 0.07, 0.18, 'triangle'); S.tone(o, 660, 0.1, 0.07, 0.18, 'triangle'); } },
  start(a) {
    const words = ['有空嗎？', '在忙嗎？', '順便幫我', '很快就好', '小事而已', '你比較熟'];
    const rows = a.level ? 13 : 11;
    const s = Object.assign(a.s, { lane: 1, x: 135, list: [], sent: 0, hits: 0, next: 0.5, rows, open: 1, passed: 0 });
    const layer = a.svg('<rect width="360" height="300" fill="#dfe3da"/><path d="M90 0v300M180 0v300M270 0v300" stroke="#c4ccc0" stroke-width="3"/><path class="tile10" d="M0 0h360M0 75h360M0 150h360M0 225h360M0 300h360" stroke="#c4ccc0" stroke-width="3"/><g class="me"><ellipse cy="22" rx="22" ry="6" fill="#aab3a6"/><path d="M-20 20q0-34 20-34t20 34z" fill="#3f8ea0"/><circle cy="-22" r="17" fill="#f2c79e"/><path d="M-17-22q0-19 17-19t17 19q-17-10-34 0z" fill="#33272a"/></g>');
    const [me, tile] = ['.me', '.tile10'].map((q) => layer.querySelector(q));
    const say = () => a.note(s.hits ? `被攔到 ${s.hits} 次，你說「等我一下」` : '閃開，走到樓梯口就安全了');
    const step = (d) => { const to = Math.max(0, Math.min(3, s.lane + d)); if (to !== s.lane) { s.lane = to; a.snd('dodge'); } };
    a.btn({ x: 8, y: 308, w: 168, h: 84, cls: 'big on', html: '<b>← 閃</b>', key: 'ArrowLeft', show: false }, () => step(-1));
    a.btn({ x: 184, y: 308, w: 168, h: 84, cls: 'big on', html: '<b>閃 →</b>', key: 'ArrowRight', show: false }, () => step(1));
    const speed = 175 + a.level * 30;
    a.tick((dt) => {
      s.x += (45 + s.lane * 90 - s.x) * Math.min(1, dt * 16);
      me.setAttribute('transform', `translate(${s.x.toFixed(1)} 258)`);
      tile.setAttribute('transform', `translate(0 ${((a.time() * speed) % 75).toFixed(1)})`);
      s.next -= dt;
      if (s.next <= 0 && s.sent < rows) {
        // 每一排擋住一到三條路，空的那條離上一排最多兩格，來得及閃
        s.open = Math.max(0, Math.min(3, s.open + a.pick([-2, -1, -1, 0, 1, 1, 2])));
        const others = a.shuffle([0, 1, 2, 3].filter((i) => i !== s.open)).slice(0, s.sent < 2 ? 1 : a.int(2, 3));
        if (!others.includes(s.lane) && s.lane !== s.open) others[0] = s.lane; // 站著不動不會一直安全
        s.list.push({ y: -30, lanes: others, open: s.open, els: others.map((l) => a.el(`<span class="ask10" style="left:${l * 90 + 45}px">${a.pick(words)}</span>`)) });
        s.sent += 1;
        s.next = 1.08 - a.level * 0.08;
      }
      for (const r of s.list.slice()) {
        r.y += speed * dt;
        r.els.forEach((e) => { e.style.top = r.y + 'px'; });
        if (!r.hit && r.y > 226 && r.y < 280 && r.lanes.some((l) => Math.abs(l * 90 + 45 - s.x) < 42)) { r.hit = true; s.hits += 1; a.snd('caught'); a.miss(); say(); }
        if (!r.hit && !r.ok && r.y > 284) { r.ok = true; a.hit(); }
        if (r.y > 296) { r.els.forEach((e) => e.remove()); s.list.splice(s.list.indexOf(r), 1); }
      }
      if (s.sent === rows && !s.list.length) a.end(result());
    });
    const result = () => a.grade(s.hits, [0, 2, 5]);
    a.onTime(() => a.grade(s.hits + rows - s.sent, [0, 2, 5]));
    say();
  }
});
