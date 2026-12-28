/* C18 撐住眼皮：眼皮一直往下掉，用適當的節奏點，讓它維持在中間 */
GS_MINI.add('C18', {
  time: 15,
  icon: '<ellipse cx="60" cy="50" rx="46" ry="26" fill="#fff"/><circle cx="60" cy="54" r="15" fill="#5a3a28"/><path d="M12 50q48-52 96 0-48-24-96 0z" fill="#e6b68c" stroke="#33272a" stroke-width="4"/><path d="M86 12l10-6m-2 16l14-2" stroke="var(--sanity)" stroke-width="4"/>',
  start(a) {
    const s = Object.assign(a.s, { v: 0.55, vel: 0, out: 0, good: 0 });
    const eye = (x) => `<g transform="translate(${x} 130)"><ellipse rx="66" ry="54" fill="#fff"/><circle cy="4" r="25" fill="#5a3a28"/><circle cx="8" cy="-4" r="7" fill="#fff"/><path class="lid18" fill="#e6b68c" stroke="#33272a" stroke-width="5"/></g>`;
    const layer = a.svg(`<rect width="360" height="400" fill="#f2c79e"/>${eye(94)}${eye(266)}<path class="mouth18" d="M140 236q40 16 80 0" stroke="#8a4a3a" stroke-width="7" fill="none" stroke-linecap="round"/><rect x="60" y="266" width="240" height="26" rx="13" fill="#7a5a44"/><rect x="144" y="266" width="79" height="26" fill="#7cab5c"/><circle class="dot18" cy="279" r="16" fill="#fff" stroke="#33272a" stroke-width="4"/>`);
    const lids = [...layer.querySelectorAll('.lid18')];
    const dot = layer.querySelector('.dot18');
    a.btn({ x: 40, y: 314, w: 280, h: 78, cls: 'big on', html: '<b>撐一下</b>', key: ' ', show: false }, () => { s.vel = 0.4; near(); });
    const near = () => { if (s.v > 0.3 && s.v < 0.7) a.hit(); };
    a.tick((dt) => {
      const pull = 0.85 + a.level * 0.2 + 0.35 * Math.sin(a.time() * 0.9); // 睡意忽強忽弱
      s.vel = Math.max(-0.7, s.vel - pull * dt);
      s.v += s.vel * dt;
      if (s.v < 0) { s.v = 0; s.vel = 0; }
      if (s.v > 1) { s.v = 1; s.vel = Math.min(0, s.vel); }
      const ok = s.v >= 0.35 && s.v <= 0.68;
      if (!ok) s.out += dt;
      const y = -56 + (1 - s.v) * 104;
      lids.forEach((l) => l.setAttribute('d', `M-70-60h140V${y.toFixed(1)}q-70 ${(26 * s.v).toFixed(1)}-140 0z`));
      dot.setAttribute('cx', (60 + s.v * 240).toFixed(1));
      if (s.was !== ok || a.time() < 0.1) a.note(ok ? '很好，維持在綠色' : s.v < 0.35 ? '快睡著了，多點幾下' : '瞪太大，教授以為你有問題');
      s.was = ok;
    });
    a.onTime(() => a.grade(s.out / a.limit, [0.1, 0.25, 0.5]));
  }
});
