/* M12 分配櫃台：看客人要辦什麼，請到會辦、而且有空的窗口 */
GS_MINI.add('M12', {
  time: 34,
  icon: '<path d="M6 50h108v12H6z" fill="var(--copper)"/><path d="M14 20h26v24H14zM47 20h26v24H47zM80 20h26v24H80z" fill="var(--raised)" stroke="var(--silk)" stroke-width="3"/><circle cx="60" cy="72" r="7" fill="#f2c79e"/><path d="M60 64V48" stroke="var(--money)" stroke-width="5"/>',
  start(a) {
    const JOBS = [['開戶', '#e39a52'], ['換鈔', '#a6d874'], ['匯款', '#6fb7d9'], ['掛失', '#e58fb0'], ['繳費', '#f0c04a']];
    const total = a.level ? 13 : 11;
    const jobs = a.shuffle([0, 1, 2, 3, 4]);
    // 三個窗口各辦兩種，其中一種兩個窗口都會
    const desks = [[jobs[0], jobs[1]], [jobs[2], jobs[3]], [jobs[4], jobs[a.int(0, 3)]]];
    const s = Object.assign(a.s, { desks, line: [], busy: [0, 0, 0], done: 0, wrong: 0 });
    for (let i = 0; i < total; i++) s.line.push(a.pick(jobs.filter((j) => j !== s.line[i - 1])));
    const tag = (j) => `<i style="background:${JOBS[j][1]}">${JOBS[j][0]}</i>`;
    const btns = desks.map((d, i) => a.btn({ x: 8 + i * 118, y: 8, w: 108, h: 176, cls: 'desk12', key: String(i + 1), show: false }, () => send(i)));
    const layer = a.svg('<rect y="196" width="360" height="204" fill="#24564a"/><path d="M0 200h360" stroke="#2f5f54" stroke-width="8"/><g class="line12"></g>');
    const line = layer.querySelector('.line12');
    const person = (j, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><circle cy="-52" r="20" fill="#f2c79e"/><path d="M-21-52q2-23 21-23t21 23q-21-12-42 0z" fill="#33272a"/><path d="M-28 10v-16q0-26 28-26t28 26v16z" fill="#5a7fa0"/><rect x="-41" y="-122" width="82" height="38" rx="9" fill="${JOBS[j][1]}"/><text y="-94" text-anchor="middle" font-size="26" font-weight="700" fill="#1d1206">${JOBS[j][0]}</text></g>`;
    const paint = () => btns.forEach((b, i) => { const w = s.busy[i] > 0; b.classList.toggle('busy', w); b.innerHTML = `<b>${i + 1} 號</b>${desks[i].map(tag).join('')}<small>${w ? '辦理中' : '有空'}</small>`; });
    function draw() {
      line.innerHTML = s.line.slice(0, 3).map((j, i) => (i ? person(j, 112 + i * 92, 376, 0.8) : person(j, 74, 380, 1.15))).reverse().join('');
      a.note(`辦好 ${s.done} 位，共 ${total} 位　分錯 ${s.wrong} 次`);
    }
    function send(i) {
      const j = s.line[0];
      if (j === undefined) return;
      if (s.busy[i] > 0) { a.snd('busy'); a.note('這個窗口還在忙'); return; }
      if (!desks[i].includes(j)) { s.wrong += 1; a.miss(); a.note(`${i + 1} 號不辦${JOBS[j][0]}`); return; }
      s.line.shift();
      s.done += 1;
      s.busy[i] = 2.1 + a.rng() * 0.9;
      a.hit();
      paint();
      draw();
      if (s.done === total) a.end(a.grade(s.wrong, [1.2, 3, 6]));
    }
    a.tick((dt) => { let ch = false; s.busy = s.busy.map((v) => { if (v > 0 && v <= dt) ch = true; return Math.max(0, v - dt); }); if (ch) paint(); });
    a.onTime(() => (s.done >= total * 0.7 && s.wrong < 5 ? 'ok' : 'fail'));
    paint();
    draw();
  },
  sounds: { busy: (S, o) => S.tone(o, 300, 0, 0.07, 0.18, 'square', 260) }
});
