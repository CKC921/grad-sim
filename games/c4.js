/* C4 口試防守戰：問題從三個方向飛來，點對應位置擋下，「恭喜」不能擋 */
GS_MINI.add('C4', {
  time: 18,
  icon: '<circle cx="60" cy="52" r="16" fill="var(--copper)"/><path d="M36 34a32 32 0 0 1 48 0" stroke="var(--sanity)" stroke-width="7" fill="none"/><path d="M60 4v12m-5-5l5 6 5-6" stroke="var(--silk)" stroke-width="4" fill="none"/>',
  sounds: { block: (S, o, up) => { S.hiss(o, 1800, 0, 0.07, 0.4, 700, 2); S.tone(o, 330 * up, 0, 0.12, 0.2, 'triangle'); } },
  start(a) {
    const asks = ['貢獻在哪？', '為什麼選這個？', '樣本夠嗎？', '然後呢？', '有比較過嗎？', '這張圖呢？', '限制是什麼？', '怎麼驗證？'];
    const from = [[58, 190], [180, 20], [302, 190]];
    const mid = [180, 190];
    const s = Object.assign(a.s, { list: [], sent: 0, wrong: 0, streak: 0, total: 11, next: 0.3, up: [0, 0, 0] });
    const cheers = a.shuffle([...Array(11).keys()].slice(2)).slice(0, 3); // 哪幾個是恭喜
    const layer = a.svg(`<circle cx="180" cy="190" r="30" fill="#f2c79e"/><path d="M150 186q4-32 30-32t30 32q-12-14-30-14t-30 14z" fill="#33272a"/><circle cx="170" cy="192" r="4"/><circle cx="190" cy="192" r="4"/>
      ${['M136 150q-14 40 0 80', 'M140 146q40-14 80 0', 'M224 150q14 40 0 80'].map((d) => `<path class="shield" d="${d}" stroke="var(--sanity)" stroke-width="9" stroke-linecap="round" fill="none" opacity="0.18"/>`).join('')}`);
    const shields = [...layer.querySelectorAll('.shield')];
    const raise = (i) => { if (s.up[i] <= -0.12) s.up[i] = 0.32; };
    ['左邊', '上面', '右邊'].forEach((t, i) => a.btn({ x: 12 + i * 114, y: 308, w: 108, h: 80, cls: 'tile', html: `<b>${t}</b>`, key: ['ArrowLeft', 'ArrowUp', 'ArrowRight'][i], show: '←↑→'[i] }, () => raise(i)));
    const say = () => a.note(`擋下問題，別擋恭喜。失誤 ${s.wrong} 次`);
    a.tick((dt) => {
      s.next -= dt;
      if (s.next <= 0 && s.sent < s.total) {
        const good = cheers.includes(s.sent);
        const lane = a.int(0, 2);
        s.list.push({ lane, good, t: 0, need: 1.7 - a.level * 0.25, el: a.el(`<span class="fly${good ? ' cheer' : ''}">${good ? '恭喜！' : a.pick(asks)}</span>`) });
        s.sent += 1;
        s.next = 1.25 - a.level * 0.1;
      }
      s.up = s.up.map((v, i) => { shields[i].setAttribute('opacity', v > 0 ? 1 : 0.18); return Math.max(-0.12, v - dt); });
      for (const x of s.list.slice()) {
        x.t += dt / x.need;
        const [fx, fy] = from[x.lane];
        const k = Math.min(1, x.t) * 0.72;
        x.el.style.left = fx + (mid[0] - fx) * k + 'px';
        x.el.style.top = fy + (mid[1] - fy) * k + 'px';
        const up = s.up[x.lane] > 0 && x.t > 0.6; // 夠近才擋得到
        if (!up && x.t < 1) continue;
        s.list.splice(s.list.indexOf(x), 1);
        x.el.remove();
        if (up !== x.good) { s.streak += 1; if (up) a.snd('block', Math.min(s.streak, 10)); else a.hit(); } else { s.wrong += 1; s.streak = 0; a.miss(); }
        say();
      }
      if (s.sent === s.total && !s.list.length) a.end(a.grade(s.wrong, [0, 2, 5]));
    });
    a.onTime(() => a.grade(s.wrong + s.total - s.sent, [0, 2, 5]));
    say();
  }
});
