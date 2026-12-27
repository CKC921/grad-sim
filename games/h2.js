/* H2 逐字稿接字：左右移動接住重點，避開「嗯」「那個」 */
GS_MINI.add('H2', {
  time: 17,
  icon: '<path d="M26 56h68l-8 26H34z" fill="var(--copper)"/><rect x="40" y="10" width="40" height="22" rx="6" fill="var(--silk)"/><path d="M60 36v12m-6-6l6 7 6-7" stroke="var(--silk)" stroke-width="4" fill="none"/>',
  sounds: { type: (S, o, up) => { S.hiss(o, 2600, 0, 0.03, 0.4, 1800, 3); S.tone(o, 700 * up, 0.02, 0.07, 0.12, 'triangle'); } },
  start(a) {
    const good = ['轉折點', '搬家那年', '第一份工作', '阿嬤說過', '後來才懂', '市場的事', '那場大雨', '最難的是', '工廠關了', '學會等待'];
    const bad = ['嗯', '那個', '就是說', '呃', '然後然後'];
    const total = 14;
    const no = a.shuffle([...Array(total).keys()].slice(1)).slice(0, 5);
    const words = a.shuffle(good);
    const s = Object.assign(a.s, { x: 180, to: null, list: [], sent: 0, got: 0, bad: 0, lost: 0, next: 0.2, want: total - 5 });
    const bag = a.el('<div class="basket">逐字稿</div>');
    const say = () => a.note(`接到重點 ${s.got} 句，贅字 ${s.bad} 個`);
    const area = a.el('<div class="touch"></div>');
    a.drag(area, { down: (x) => { s.to = x; }, move: (x) => { s.to = x; }, up: () => { s.to = null; } });
    a.tick((dt) => {
      const dir = (a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0);
      if (dir) s.x += dir * 380 * dt;
      else if (s.to !== null) s.x += Math.max(-700 * dt, Math.min(700 * dt, s.to - s.x));
      s.x = Math.max(52, Math.min(308, s.x));
      bag.style.left = s.x + 'px';
      s.next -= dt;
      if (s.next <= 0 && s.sent < total) {
        const out = no.includes(s.sent);
        // 和上一個不要離太遠，來得及過去
        s.last = Math.max(60, Math.min(300, (s.last || 180) + (a.rng() - 0.5) * 300));
        s.list.push({ out, x: s.last, y: -20, v: 155 + a.level * 35 + a.rng() * 20, el: a.el(`<span class="word${out ? ' out' : ''}">${out ? a.pick(bad) : words[s.sent % words.length]}</span>`) });
        s.sent += 1;
        s.next = 0.98 - a.level * 0.08;
      }
      for (const w of s.list.slice()) {
        w.y += w.v * dt;
        w.el.style.left = w.x + 'px';
        w.el.style.top = w.y + 'px';
        const caught = w.y > 334 && w.y < 372 && Math.abs(w.x - s.x) < 66;
        if (!caught && w.y < 410) continue;
        s.list.splice(s.list.indexOf(w), 1);
        w.el.remove();
        if (caught && w.out) { s.bad += 1; a.miss(); } else if (caught) { s.got += 1; a.snd('type', Math.min(s.got, 10)); } else if (!w.out) s.lost += 1;
        say();
      }
      if (s.sent === total && !s.list.length) a.end(result());
    });
    const result = () => a.grade(s.want - s.got + s.bad, [1, 3, 6]);
    a.onTime(result);
    say();
  }
});
