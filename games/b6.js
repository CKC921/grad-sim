/* B6 調配試劑：加入三種顏色的滴數，調出目標顏色。滴數寫在按鈕上，不靠分辨顏色也能玩 */
GS_MINI.add('B6', {
  time: 20,
  icon: '<path d="M46 12h28v20l18 42q2 8-8 8H36q-10 0-8-8l18-42z" fill="var(--panel)" stroke="var(--silk)" stroke-width="3"/><path d="M40 52h40l9 20q1 6-5 6H36q-6 0-5-6z" fill="#8e6fd0"/>',
  sounds: { drip: (S, o, up) => S.tone(o, 700 * up, 0, 0.1, 0.24, 'sine', 380 * up), shake: (S, o) => [0, 0.07, 0.14].forEach((t) => S.hiss(o, 1300, t, 0.05, 0.3, 900, 1)) },
  start(a) {
    const base = [[230, 70, 90], [250, 205, 60], [60, 130, 225]];
    const names = ['紅', '黃', '藍'];
    const max = a.level ? 5 : 4;
    const target = () => { for (;;) { const t = [a.int(0, max), a.int(0, max), a.int(0, max)]; if (t.filter(Boolean).length >= 2 && !(t[0] === t[1] && t[1] === t[2])) return t; } };
    const s = Object.assign(a.s, { n: 0, bad: 0, mix: [0, 0, 0], goal: target(), wrong: 0 });
    const color = (m) => { const n = m[0] + m[1] + m[2]; if (!n) return '#e8f1f0'; const k = Math.min(1, 0.45 + n * 0.07); const c = [0, 1, 2].map((i) => Math.round(255 * (1 - k) + k * (m[0] * base[0][i] + m[1] * base[1][i] + m[2] * base[2][i]) / n)); return `rgb(${c})`; };
    const flask = (x, cls) => `<g transform="translate(${x} 34)"><path class="${cls}" d="M27 60h86l18 42q3 12-10 12H19q-13 0-10-12z"/><path d="M50 0h40v32l42 72q3 14-12 14H20q-15 0-12-14l42-72z" fill="none" stroke="var(--silk)" stroke-width="4"/></g>`;
    const layer = a.svg(`${flask(16, 'want')}${flask(204, 'mine')}`);
    a.el('<p class="tag2" style="left:16px">目標</p>');
    a.el('<p class="tag2" style="left:204px">你的</p>');
    const goal = a.el('<p class="recipe"></p>');
    const say = a.el('<p class="mixed"></p>');
    const draw = () => {
      layer.querySelector('.want').style.fill = color(s.goal);
      layer.querySelector('.mine').style.fill = color(s.mix);
      say.textContent = names.map((n, i) => `${n} ${s.mix[i]}`).join('　');
    };
    names.forEach((n, i) => {
      a.btn({ x: 10 + i * 116, y: 226, w: 108, h: 62, cls: 'dye', html: `<b style="--c:rgb(${base[i]})">${n} +1</b>`, key: String(i + 1) }, () => {
        if (s.wait || s.mix[i] >= 9) return;
        s.mix[i] += 1;
        a.snd('drip', i * 4);
        draw();
      });
    });
    a.btn({ x: 10, y: 304, w: 136, h: 72, cls: '', html: '<b>倒掉重來</b>', key: 'Backspace', show: false }, () => { if (!s.wait) { s.mix = [0, 0, 0]; draw(); } });
    a.btn({ x: 158, y: 304, w: 192, h: 72, cls: 'main', html: '<b>搖一搖，交出去</b>', key: 'Enter', show: false }, () => {
      if (s.wait) return;
      a.snd('shake');
      const off = s.mix.reduce((t, m, i) => t + Math.abs(m - s.goal[i]), 0);
      s.bad += Math.min(6, off);
      s.n += 1;
      s.wait = true;
      a.note(off ? `差了 ${off} 滴` : '顏色一樣');
      if (off) a.miss(); else a.hit();
      a.after(0.7, () => {
        if (s.n === 2) return a.end(a.grade(s.bad, [0, 2, 5]));
        s.wait = false; s.mix = [0, 0, 0]; s.goal = target(); next();
      });
    });
    // 配方有一格看不清楚，要靠顏色和總滴數判斷
    function next() {
      const hide = [0, 1, 2].filter((i) => s.goal[i])[a.int(0, s.goal.filter(Boolean).length - 1)];
      goal.textContent = names.map((n, i) => `${n} ${i === hide ? '？' : s.goal[i]}`).join('　') + `　共 ${s.goal.reduce((x, y) => x + y)} 滴`;
      a.note(`第 ${s.n + 1} 瓶：配方有一格沾到了，照總滴數補`);
      draw();
    }
    a.onTime(() => (s.n && s.bad <= 2 ? 'ok' : 'fail'));
    next();
  }
});
