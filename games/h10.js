/* H10 掛畫：把歪掉的畫轉正，越準越好 */
GS_MINI.add('H10', {
  time: 20,
  icon: '<g transform="rotate(-10 60 45)"><rect x="26" y="16" width="68" height="56" fill="var(--sanity)" stroke="var(--copper)" stroke-width="7"/><path d="M32 64l18-24 14 16 8-10 14 18z" fill="var(--money)"/></g><path d="M60 2v10" stroke="var(--silk)" stroke-width="4"/>',
  sounds: { creak: (S, o) => S.tone(o, 300, 0, 0.05, 0.1, 'sawtooth', 340), nail: (S, o) => { S.hiss(o, 2200, 0, 0.03, 0.5, 1200, 3); S.tone(o, 520, 0, 0.09, 0.2, 'triangle'); } },
  start(a) {
    const pics = [
      '<rect x="-80" y="-56" width="160" height="112" fill="#bfe0ea"/><path d="M-80 56l44-66 30 38 24-28 62 56z" fill="#5b8f5a"/><circle cx="48" cy="-28" r="13" fill="#f0b03a"/>',
      '<rect x="-80" y="-56" width="160" height="112" fill="#f0e2c8"/><path d="M-22 40h44l8-50h-60z" fill="#a4573f"/><circle cx="-14" cy="-24" r="16" fill="#d9688f"/><circle cx="14" cy="-28" r="16" fill="#e6c54a"/>',
      '<rect x="-80" y="-56" width="160" height="112" fill="#31445c"/><path d="M-60 56v-52h34v52zM-16 56v-78h32v78zM26 56v-40h38v40z" fill="#e6a566"/><circle cx="-46" cy="-34" r="11" fill="#eef2e6"/>'
    ];
    const s = Object.assign(a.s, { n: 0, sum: 0, deg: 0, order: a.shuffle([0, 1, 2]) });
    const layer = a.svg('<rect width="360" height="400" fill="#40584f"/><path d="M0 338h360" stroke="#2b3d37" stroke-width="10"/><g class="pic"><path d="M-60-68L0-112 60-68" stroke="#c9d3cc" stroke-width="4" fill="none"/><rect x="-94" y="-70" width="188" height="140" fill="#8a5a2f"/><g class="art"></g></g><circle cx="180" cy="70" r="6" fill="#eef2e6"/>');
    const pic = layer.querySelector('.pic');
    const draw = () => pic.setAttribute('transform', `translate(180 182) rotate(${s.deg.toFixed(2)})`);
    const turn = (d) => { if (s.wait) return; s.deg = Math.max(-60, Math.min(60, s.deg + d)); if (Math.abs(s.deg - (s.tick || 0)) > 3) { s.tick = s.deg; a.snd('creak'); } draw(); };
    let last = 0;
    const angle = (x, y) => (Math.atan2(y - 182, x - 180) * 180) / Math.PI;
    a.drag(layer, { down: (x, y) => { last = angle(x, y); }, move: (x, y) => { const n = angle(x, y); let d = n - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = n; turn(d); } });
    a.tick((dt) => { const d = a.held('ArrowRight') - a.held('ArrowLeft'); if (d) turn(d * dt * 16); });
    function next() {
      s.wait = false;
      s.deg = (a.rng() < 0.5 ? -1 : 1) * (14 + a.rng() * 24);
      s.tick = s.deg;
      layer.querySelector('.art').innerHTML = pics[s.order[s.n]];
      a.note(`第 ${s.n + 1} 幅：拖著畫轉正，好了就釘住`);
      draw();
    }
    a.btn({ x: 90, y: 338, w: 180, h: 56, cls: 'main', html: '<b>釘住</b>', key: 'Enter', show: false }, () => {
      if (s.wait) return;
      s.wait = true;
      s.n += 1;
      s.sum += Math.min(20, Math.abs(s.deg));
      a.snd('nail');
      a.note(`歪了 ${Math.abs(s.deg).toFixed(1)} 度`);
      a.after(0.8, () => (s.n === 3 ? a.end(a.grade(s.sum / 3, a.level ? [1.2, 2.6, 6] : [1.5, 3, 7])) : next()));
    });
    a.onTime(() => a.grade((s.sum + (3 - s.n) * 20) / 3, [1.5, 3, 8]));
    next();
  }
});
