/* C3 教授點頭：量表到綠色區時按下。天使的綠色區較寬，魔鬼較窄 */
GS_MINI.add('C3', {
  time: 15,
  icon: '<rect x="10" y="50" width="100" height="22" rx="6" fill="var(--raised)"/><rect x="50" y="50" width="26" height="22" fill="var(--money)"/><path d="M62 18l-10 20h20z" fill="var(--copper)"/>',
  sounds: { nod: (S, o) => { S.tone(o, 330, 0, 0.09, 0.22, 'triangle'); S.tone(o, 440, 0.1, 0.14, 0.22, 'triangle'); } },
  start(a) {
    const wide = { angel: 0.3, demon: 0.16 }[a.prof] || 0.22;
    const s = Object.assign(a.s, { hits: 0, tries: 0, x: 0, dir: 1, zone: 0, wide });
    const layer = a.svg(`<g class="face"><circle cx="180" cy="110" r="62" fill="#f2c79e"/><path d="M118 96q8-60 62-60t62 60q-24-26-62-26t-62 26z" fill="#d8d8d2"/>
      <circle cx="158" cy="112" r="6" fill="#2a2320"/><circle cx="202" cy="112" r="6" fill="#2a2320"/><path class="mouth" d="M160 142h40" stroke="#2a2320" stroke-width="5" stroke-linecap="round" fill="none"/></g>
      <rect x="20" y="214" width="320" height="38" rx="8" fill="var(--raised)"/><rect class="zone" y="214" height="38" fill="var(--money)"/><path class="needle" d="M0 206l-9-15h18zM-2 206h4v52h-4z" fill="var(--copper)"/>`);
    const [face, mouth, zone, needle] = ['.face', '.mouth', '.zone', '.needle'].map((q) => layer.querySelector(q));
    const place = () => {
      s.zone = 0.05 + a.rng() * (0.9 - s.wide);
      zone.setAttribute('x', 20 + s.zone * 320);
      zone.setAttribute('width', s.wide * 320);
      a.note(`第 ${s.tries + 1} 次，指針到綠色區就按`);
    };
    const press = () => {
      if (s.wait) return;
      s.tries += 1;
      s.wait = true;
      const ok = s.x >= s.zone && s.x <= s.zone + s.wide;
      if (ok) { s.hits += 1; a.snd('nod'); face.style.transform = 'translateY(14px)'; mouth.setAttribute('d', 'M158 138q22 20 44 0'); a.note('教授點頭了'); }
      else { a.miss(); mouth.setAttribute('d', 'M160 148q20-12 40 0'); a.note('教授看了一下手錶'); }
      a.after(0.7, () => {
        if (s.tries === 3) return a.end(['fail', 'ok', 'good', 'perfect'][s.hits]);
        face.style.transform = '';
        mouth.setAttribute('d', 'M160 142h40');
        s.wait = false;
        place();
      });
    };
    a.btn({ x: 50, y: 290, w: 260, h: 90, cls: 'big on', html: '<b>就是現在</b>', key: ' ', show: '空白鍵' }, press);
    a.tick((dt) => {
      if (s.wait) return;
      s.x += s.dir * dt * (0.62 + a.level * 0.12 + s.tries * 0.12);
      if (s.x > 1) { s.x = 1; s.dir = -1; } else if (s.x < 0) { s.x = 0; s.dir = 1; }
      needle.setAttribute('transform', `translate(${20 + s.x * 320} 0)`);
    });
    a.onTime(() => ['fail', 'ok', 'good', 'perfect'][s.hits]);
    place();
  }
});
