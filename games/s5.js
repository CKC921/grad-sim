/* S5 機房降溫：四台機器同時升溫，輪流點風扇。電力只夠開一台風扇，點了就換過去 */
GS_MINI.add('S5', {
  time: 15,
  icon: '<rect x="12" y="12" width="28" height="66" rx="4" fill="var(--raised)" stroke="var(--silk)" stroke-width="3"/><rect x="18" y="40" width="16" height="32" fill="#e0523f"/><g transform="translate(80 45)" fill="var(--sanity)"><path d="M0 0q-6-30 14-28 6 16-14 28zM0 0q28-12 32 8-12 12-32-8zM0 0q-10 28-28 18-2-18 28-18z"/><circle r="6" fill="var(--silk)"/></g>',
  sounds: { fan: (S, o) => S.hiss(o, 700, 0, 0.28, 0.4, 1500, 0.7), alarm: (S, o) => [0, 0.14].forEach((t) => S.tone(o, 740, t, 0.09, 0.18, 'square')) },
  start(a) {
    const names = ['網站', '信箱', '模擬', '備份'];
    const s = Object.assign(a.s, { t: [0, 1, 2, 3].map(() => 25 + a.rng() * 20), rate: [], fan: -1, trips: 0, hot: 0, change: 0 });
    const cells = names.map((n, i) => a.btn({ x: 8 + i * 87, y: 16, w: 82, h: 368, cls: 'rack', html: `<u></u><b></b><svg viewBox="-30 -30 60 60"><path d="M0 0q-5-26 12-24 5 14-12 24zM0 0q24-10 27 7-10 10-27-7zM0 0q-9 24-24 15-2-15 24-15z"/><circle r="5"/></svg><span>${n}</span>`, key: String(i + 1) }, () => {
      if (s.fan !== i) a.snd('fan');
      s.fan = i;
    }));
    const mix = () => { // 每隔一段時間換一台特別忙
      const busy = a.int(0, 3);
      s.rate = [0, 1, 2, 3].map((i) => (i === busy ? 19 : 9 + a.rng() * 3) * (1 + a.level * 0.14));
      s.change = 2.6;
    };
    mix();
    a.tick((dt) => {
      s.change -= dt;
      if (s.change <= 0) mix();
      s.t = s.t.map((v, i) => Math.max(18, v + (i === s.fan ? -58 : s.rate[i]) * dt));
      s.t.forEach((v, i) => {
        if (v >= 100) { s.trips += 1; s.t[i] = 55; a.snd('alarm'); a.miss(); a.note(`${names[i]}過熱，重新開機了`); }
        const c = cells[i];
        c.querySelector('u').style.height = Math.min(100, s.t[i]) + '%';
        c.querySelector('b').textContent = Math.round(s.t[i]) + '°';
        c.classList.toggle('hot', s.t[i] > 78);
        c.classList.toggle('run', i === s.fan);
      });
      if (s.t.some((v) => v > 90)) s.hot += dt;
    });
    a.onTime(() => (s.trips ? (s.trips === 1 ? 'good' : s.trips <= 3 ? 'ok' : 'fail') : s.hot > 2 ? 'good' : 'perfect'));
    a.note('點哪一台，風扇就吹哪一台');
  }
});
