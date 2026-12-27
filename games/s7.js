/* S7 機械手臂：移動夾子，對準後放下，夾起指定零件。夾子會晃，要等它停下來 */
GS_MINI.add('S7', {
  time: 20,
  icon: '<path d="M60 4v34M44 38h32M44 38v16l8 8M76 38v16l-8 8" stroke="var(--copper)" stroke-width="6" fill="none"/><path d="M50 70h20v12H50z" fill="var(--sanity)"/>',
  sounds: { servo: (S, o) => S.tone(o, 210, 0, 0.18, 0.12, 'sawtooth', 320), clamp: (S, o) => { S.hiss(o, 2600, 0, 0.03, 0.5, 1500, 4); S.tone(o, 700, 0.02, 0.08, 0.16, 'square', 500); } },
  start(a) {
    const parts = a.shuffle([
      ['齒輪', '<circle r="17" fill="none" stroke="#e6c54a" stroke-width="9" stroke-dasharray="8 5"/><circle r="12" fill="#e6c54a"/><circle r="5" fill="#0d2f28"/>'],
      ['螺絲', '<path d="M-14-17h28v10h-28zM-6-7h12v24l-6 5-6-5z" fill="#c3ccd0"/><path d="M-6 0h12M-6 7h12" stroke="#7a868b" stroke-width="3"/>'],
      ['晶片', '<path d="M-20-9h40M-20 0h40M-20 9h40" stroke="#c3ccd0" stroke-width="4"/><rect x="-14" y="-15" width="28" height="30" fill="#2b2f33" stroke="#90e070" stroke-width="2"/>'],
      ['電容', '<path d="M-6 10v12M6 10v12" stroke="#c3ccd0" stroke-width="3"/><rect x="-12" y="-19" width="24" height="31" rx="4" fill="#5a8fd0"/><path d="M6-19v31" stroke="#dfe9f5" stroke-width="4"/>'],
      ['彈簧', '<path d="M-14-16h28l-28 8h28l-28 8h28l-28 8h28" stroke="#f594bd" stroke-width="5" fill="none"/>']
    ]);
    const s = Object.assign(a.s, { x: 180, v: 0, to: 180, drop: 0, n: 0, miss: 0, list: parts.map((p, i) => ({ name: p[0], x: 40 + i * 70, pic: p[1] })) });
    s.want = a.shuffle(s.list).slice(0, 3);
    const layer = a.svg(`<rect y="20" width="360" height="12" fill="#3b4a46"/><rect y="282" width="360" height="22" fill="#3b4a46"/>${s.list.map((p) => `<g class="part" transform="translate(${p.x} 260)">${p.pic}</g>`).join('')}
      <g class="claw"><rect x="-22" y="14" width="44" height="22" rx="4" fill="var(--copper)"/><path class="rope" d="M0 36v40" stroke="#c3ccd0" stroke-width="5"/><g class="hand"><path d="M-22 0h44M-22 0v16l7 9M22 0v16l-7 9" stroke="var(--copper)" stroke-width="7" stroke-linejoin="round" fill="none"/><g class="held"></g></g></g>`);
    const els = [...layer.querySelectorAll('.part')];
    const [claw, rope, hand, held] = ['.claw', '.rope', '.hand', '.held'].map((q) => layer.querySelector(q));
    const say = () => a.note(`第 ${s.n + 1} 個：夾起「${s.want[s.n].name}」`);
    const release = () => {
      if (s.drop) return;
      s.drop = 0.001;
      s.hit = undefined;
      a.snd('servo');
    };
    a.drag(layer, { down: (x) => { s.to = x; }, move: (x) => { s.to = x; } });
    a.btn({ x: 60, y: 318, w: 240, h: 70, cls: 'big on', html: '<b>放下夾子</b>', key: ' ', show: '空白鍵' }, release);
    a.tick((dt) => {
      if (!s.drop) {
        const d = a.held('ArrowRight') - a.held('ArrowLeft');
        if (d) s.to = Math.max(20, Math.min(340, s.to + d * dt * 230));
        s.v += ((s.to - s.x) * 42 - s.v * 7) * dt; // 彈簧加阻尼，停下前會晃
        s.x += s.v * dt;
      } else {
        s.drop += dt / 0.95;
        if (s.drop >= 0.5 && s.hit === undefined) {
          const i = s.list.findIndex((p) => !p.gone && Math.abs(p.x - s.x) < 19);
          s.hit = i;
          a.snd('clamp');
          if (i >= 0) { held.innerHTML = `<g transform="translate(0 24)">${s.list[i].pic}</g>`; els[i].style.display = 'none'; }
        }
        if (s.drop >= 1) {
          const p = s.list[s.hit];
          held.innerHTML = '';
          s.drop = 0;
          s.v = 0;
          if (p && p === s.want[s.n]) { p.gone = true; s.n += 1; a.hit(); if (s.n === 3) return a.end(s.miss ? 'good' : 'perfect'); say(); } else {
            if (p) els[s.hit].style.display = '';
            s.miss += 1;
            a.miss();
            a.note(p ? `這是${p.name}，放回去了` : `沒夾到，要夾「${s.want[s.n].name}」`);
          }
        }
      }
      const y = 76 + (s.drop ? Math.sin(Math.min(1, s.drop) * Math.PI) * 152 : 0);
      claw.setAttribute('transform', `translate(${s.x.toFixed(1)} 0)`);
      rope.setAttribute('d', `M0 36v${y - 36}`);
      hand.setAttribute('transform', `translate(0 ${y}) rotate(${Math.max(-16, Math.min(16, -s.v * 0.05)).toFixed(1)})`);
    });
    a.onTime(() => (s.n >= 1 ? 'ok' : 'fail'));
    say();
  }
});
