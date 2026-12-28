/* H5 打字節奏：字落到線上時按對應按鍵，手機用點的 */
GS_MINI.add('H5', {
  time: 18,
  icon: '<rect x="10" y="52" width="22" height="26" rx="4" fill="var(--silk)"/><rect x="36" y="52" width="22" height="26" rx="4" fill="var(--copper)"/><rect x="62" y="52" width="22" height="26" rx="4" fill="var(--silk)"/><rect x="88" y="52" width="22" height="26" rx="4" fill="var(--silk)"/><rect x="38" y="16" width="18" height="18" rx="3" fill="var(--progress)"/><rect x="90" y="4" width="18" height="18" rx="3" fill="var(--progress)"/>',
  sounds: { type: (S, o, up) => { S.hiss(o, 3000, 0, 0.025, 0.5, 2000, 3); S.tone(o, 420 * up, 0, 0.07, 0.16, 'triangle'); } },
  start(a) {
    const text = a.pick(['今天也有好好打逐字稿一個字都沒有漏掉喔', '受訪者說到一半突然停下來看著窗外的雨', '寫完這段就去吃飯真的寫完這段就去吃飯']);
    const beat = a.level ? 0.6 : 0.7;
    const FALL = 1.5; // 落下要幾秒
    let lane = a.int(0, 3);
    let t = 1.6;
    const notes = [...text].map((c, i) => {
      lane = (lane + a.int(1, 3)) % 4; // 不會連續同一個鍵
      t += i % 5 === 4 ? beat * 1.5 : beat;
      return { c, lane, t, el: null, done: 0 };
    });
    // 時間內打得完，超過的不出
    const list = notes.filter((n) => n.t < 17.2);
    const s = Object.assign(a.s, { list, sum: 0, streak: 0, wrong: 0 });
    const Y = 290;
    const layer = a.svg(`${[1, 2, 3].map((i) => `<path d="M${i * 90} 0v${Y + 20}" stroke="var(--line)" stroke-width="2"/>`).join('')}<path d="M0 ${Y}h360" stroke="var(--copper)" stroke-width="6"/>`);
    void layer;
    const typed = a.el('<p class="typed"></p>');
    const say = (w) => a.note(`${w || '字碰到線的時候按'}　連續 ${s.streak}`);
    const hit = (k) => {
      const now = a.time();
      const n = list.find((x) => !x.done && x.lane === k && Math.abs(x.t - now) < 0.26);
      if (!n) { s.wrong += 1; s.streak = 0; a.miss(); return say('太早或太晚'); }
      const off = Math.abs(n.t - now);
      n.done = 1;
      n.el.remove();
      s.sum += off < 0.13 ? 1 : 0.7;
      s.streak += 1;
      typed.textContent = (typed.textContent + n.c).slice(-14);
      a.snd('type', Math.min(10, s.streak));
      say(off < 0.13 ? '剛好' : '差一點');
    };
    ['D', 'F', 'J', 'K'].forEach((k, i) => a.btn({ x: 4 + i * 90, y: 306, w: 82, h: 88, cls: 'tile', html: `<b class="pc">${k}</b><b class="tap">●</b>`, key: k.toLowerCase(), show: false }, () => hit(i)));
    a.tick(() => {
      const now = a.time();
      for (const n of list) {
        if (n.done) continue;
        if (!n.el && n.t - now < FALL) n.el = a.el(`<span class="glyph" style="left:${n.lane * 90 + 45}px">${n.c}</span>`);
        if (n.el) n.el.style.top = Y - ((n.t - now) / FALL) * (Y + 30) + 'px';
        if (now - n.t > 0.26) { n.done = 2; n.el.remove(); s.streak = 0; a.miss(); say('漏掉了'); }
      }
      if (list.every((n) => n.done)) a.end(result());
    });
    const result = () => a.grade(1 - (s.sum - s.wrong * 0.4) / list.length, [0.12, 0.32, 0.6]);
    a.onTime(result);
    say();
  }
});
