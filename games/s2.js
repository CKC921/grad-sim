/* S2 抓 bug：點掉爬行的蟲，別點到標著「功能」的 */
(function () {
const CODE = ['for (let i = 0; i &lt;= n; i++) {', '  if (tired) coffee += 1;', '  // 這行不要動，動了會壞', '  sum = sum + data[i];', '}', 'while (!done) {', '  done = maybe(); // 應該會停', '}', 'let ans = 42; // 為什麼', 'if (ans === ans) return ok;', 'try { run(); }', 'catch (e) { /* 裝沒事 */ }', '// TODO：畢業前要改掉', 'save("final_v7_真的最後");'].join('\n');
GS_MINI.add('S2', {
  time: 16,
  icon: '<ellipse cx="60" cy="48" rx="20" ry="26" fill="var(--favor)"/><path d="M42 34L26 24M40 48H22m20 14L28 74m50-40l16-10M80 48h18M78 62l14 12M60 22v52" stroke="var(--silk)" stroke-width="4"/>',
  sounds: { squash: (S, o, up) => { S.hiss(o, 1200, 0, 0.08, 0.6, 300, 1); S.tone(o, 180 * up, 0, 0.09, 0.25, 'triangle', 90); } },
  start(a) {
    a.el(`<pre class="code" aria-hidden="true">${CODE}</pre>`);
    const total = 14;
    const good = a.shuffle([...Array(total).keys()]).slice(0, 4); // 哪幾隻其實是功能
    const s = Object.assign(a.s, { list: [], sent: 0, got: 0, wrong: 0, bugs: total - 4, next: 0.2 });
    const say = () => a.note(`抓到 ${s.got} 隻，誤刪功能 ${s.wrong} 個`);
    const gone = (x) => { s.list.splice(s.list.indexOf(x), 1); x.el.remove(); };
    function hit(x) {
      if (!s.list.includes(x)) return;
      gone(x);
      if (x.good) { s.wrong += 1; a.miss(); } else { s.got += 1; a.snd('squash', Math.min(s.got, 10)); a.el(`<i class="splat" style="left:${x.x}px;top:${x.y}px"></i>`); }
      say();
    }
    for (let i = 1; i <= 9; i++) a.key(String(i), () => { const x = s.list.find((y) => y.n === i); if (x) hit(x); });
    a.tick((dt) => {
      s.next -= dt;
      if (s.next <= 0 && s.sent < total) {
        const side = a.rng() < 0.5 ? 0 : 1;
        const x = { good: good.includes(s.sent), n: [1, 2, 3, 4, 5, 6, 7, 8, 9].find((n) => !s.list.some((y) => y.n === n)), x: side ? 350 : -56, y: a.int(20, 330), t: 0 };
        x.vx = (side ? -1 : 1) * (72 + a.rng() * 30 + a.level * 22);
        x.vy = (a.rng() - 0.5) * 50;
        x.el = a.btn({ x: x.x, y: x.y, w: 64, h: 54, cls: x.good ? 'feature' : 'bug', label: x.good ? '功能' : '蟲', html: x.good ? '功能' : '<svg viewBox="0 0 64 54"><ellipse cx="32" cy="28" rx="13" ry="17" fill="var(--favor)"/><path d="M20 20L9 12m9 17H6m14 9l-10 8m34-26l11-8m-9 17h12m-14 9l10 8M32 11v34" stroke="var(--silk)" stroke-width="3"/></svg>' }, () => hit(x));
        x.el.insertAdjacentHTML('beforeend', `<kbd>${x.n}</kbd>`);
        s.list.push(x);
        s.sent += 1;
        s.next = 0.95 - a.level * 0.1;
      }
      for (const x of s.list.slice()) {
        x.t += dt;
        x.x += x.vx * dt;
        x.y = Math.max(4, Math.min(342, x.y + (x.vy + Math.sin(x.t * 5) * 30) * dt));
        x.el.style.left = x.x + 'px';
        x.el.style.top = x.y + 'px';
        if (x.x < -70 || x.x > 366) gone(x);
      }
      if (s.sent === total && !s.list.length) a.end(result());
    });
    const result = () => a.grade(Math.max((s.bugs - s.got) / s.bugs, s.wrong * 0.2), [0.1, 0.3, 0.6]);
    a.onTime(result);
    say();
  }
});
})();
