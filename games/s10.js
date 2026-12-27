/* S10 端著儀器走路：左右修正，保持平衡走到終點 */
GS_MINI.add('S10', {
  time: 18,
  icon: '<circle cx="60" cy="22" r="10" fill="#f2c79e"/><path d="M60 32v26M60 58l-12 24M60 58l14 22" stroke="var(--silk)" stroke-width="7"/><g transform="rotate(-9 60 40)"><path d="M26 42h68" stroke="var(--copper)" stroke-width="6"/><rect x="66" y="22" width="24" height="18" fill="var(--sanity)"/></g>',
  sounds: { step: (S, o) => S.hiss(o, 500, 0, 0.05, 0.3, 300, 1), clank: (S, o) => [0, 0.09, 0.2].forEach((t, i) => S.tone(o, 900 - i * 170, t, 0.07, 0.16, 'square')) },
  start(a) {
    const s = Object.assign(a.s, { deg: 4 * (a.rng() < 0.5 ? -1 : 1), v: 0, push: 0, go: 0, drops: 0, sum: 0, gust: 0, next: 1, step: 0 });
    const layer = a.svg(`<rect y="240" width="360" height="60" fill="#3b4a46"/><g class="hall"></g><g class="man"><g class="legs" stroke="#33405a" stroke-width="13" stroke-linecap="round"><path/><path/></g><rect x="-20" y="-88" width="40" height="54" rx="14" fill="#4b9fb0"/><circle cy="-106" r="22" fill="#f2c79e"/><path d="M-22-108q2-24 22-24t22 24q-22-14-44 0z" fill="#33272a"/><circle cx="8" cy="-105" r="3"/></g>
      <g class="tray"><path d="M-74 0h148" stroke="var(--copper)" stroke-width="9" stroke-linecap="round"/><rect x="-34" y="-44" width="68" height="40" rx="4" fill="#dfe7e3"/><rect x="-27" y="-38" width="36" height="26" fill="#0d2f28"/><path d="M-25-24q8-12 16 0t14-2" stroke="var(--money)" stroke-width="3" fill="none"/><circle cx="21" cy="-32" r="4" fill="#e0523f"/><circle cx="21" cy="-18" r="4" fill="#3b4a46"/></g>
      <rect x="30" y="20" width="300" height="12" rx="6" fill="var(--raised)"/><rect class="way" x="30" y="20" height="12" rx="6" fill="var(--money)"/><text x="180" y="56" text-anchor="middle" font-size="17" fill="#eef2e6">到隔壁實驗室</text>`);
    const [hall, man, tray, way] = ['.hall', '.man', '.tray', '.way'].map((q) => layer.querySelector(q));
    const legs = layer.querySelectorAll('.legs path');
    hall.innerHTML = [0, 1, 2, 3, 4].map((i) => `<path d="M${i * 120} 240v-130h56v130" fill="#17443a" stroke="#2f5f54" stroke-width="4"/>`).join('');
    [[-1, '往左扶', '←', 8], [1, '往右扶', '→', 186]].forEach(([d, text, k, x]) => {
      const b = a.el(`<div class="hold" style="left:${x}px;top:312px;width:166px;height:78px"><b>${k} ${text}</b></div>`);
      a.drag(b, { down: () => { s.push = d; }, up: () => { s.push = 0; } });
    });
    a.s.resume = () => { s.push = 0; };
    a.tick((dt) => {
      const u = a.held('ArrowRight') - a.held('ArrowLeft') || s.push;
      s.next -= dt;
      if (s.next <= 0) { s.gust = (a.rng() < 0.5 ? -1 : 1) * (22 + a.rng() * 20 + a.level * 10); s.next = 1.1 + a.rng() * 0.9; } // 地板不平，會突然歪一下
      s.gust *= Math.exp(-dt * 2.6);
      s.v += (s.deg * 2.1 + s.gust + u * 95 - s.v * 1.5) * dt;
      s.deg += s.v * dt;
      s.sum += Math.abs(s.deg) * dt;
      s.go += dt / 13;
      s.step += dt;
      if (s.step > 0.45) { s.step = 0; a.snd('step'); }
      if (Math.abs(s.deg) > 32) {
        s.drops += 1;
        s.deg = 0; s.v = 0; s.gust = 0; s.next = 1.2;
        a.snd('clank');
        a.note(s.drops > 2 ? '儀器說它想休息' : '差點掉了，幸好接住');
        if (s.drops > 2) return a.end('fail');
      }
      const p = a.time() * 7;
      hall.setAttribute('transform', `translate(${-((s.go * 900) % 120).toFixed(1)} 0)`);
      man.setAttribute('transform', `translate(180 ${(272 + Math.sin(p * 2) * 2).toFixed(1)})`);
      legs[0].setAttribute('d', `M-6-36L${(-6 + Math.sin(p) * 16).toFixed(1)} 0`);
      legs[1].setAttribute('d', `M6-36L${(6 - Math.sin(p) * 16).toFixed(1)} 0`);
      tray.setAttribute('transform', `translate(180 186) rotate(${s.deg.toFixed(1)})`);
      way.setAttribute('width', Math.min(300, s.go * 300));
      if (s.go >= 1) a.end(s.drops ? 'ok' : s.sum / a.time() < 9 ? 'perfect' : 'good');
    });
    a.note('往哪邊倒，就往另一邊扶');
  }
});
