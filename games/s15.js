/* S15 猜密碼：1 到 6 選三個不同的數字，依提示猜出來 */
GS_MINI.add('S15', {
  time: 70,
  icon: '<rect x="14" y="26" width="92" height="42" rx="6" fill="var(--raised)" stroke="var(--silk)" stroke-width="4"/><path d="M44 28v38M75 28v38" stroke="var(--silk)" stroke-width="3"/><circle cx="29" cy="47" r="7" fill="var(--money)"/><circle cx="60" cy="47" r="7" fill="none" stroke="var(--gold, #e0b04a)" stroke-width="4"/><path d="M84 40l14 14m0-14L84 54" stroke="var(--favor)" stroke-width="4"/>',
  start(a) {
    const code = a.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 3);
    const s = Object.assign(a.s, { code, now: [], tries: [] });
    const MAX = 7;
    const rows = a.el('<div class="log15"></div>');
    const slots = [0, 1, 2].map((i) => a.el(`<div class="slot15" style="left:${18 + i * 58}px"></div>`));
    const pads = [1, 2, 3, 4, 5, 6].map((n, i) => a.btn({ x: 8 + i * 58, y: 288, w: 54, h: 52, html: `<b>${n}</b>`, key: String(n), show: false }, () => { if (s.now.length < 3 && !s.now.includes(n)) { s.now.push(n); draw(); } }));
    a.btn({ x: 196, y: 228, w: 74, h: 52, html: '<b>清除</b>', key: 'Backspace', show: false }, () => { s.now = []; draw(); });
    const go = a.btn({ x: 276, y: 228, w: 76, h: 52, cls: 'main', html: '<b>送出</b>', key: 'Enter', show: false }, send);
    a.el('<div class="help15"><i class="hit"></i> 數字和位置都對　<i class="near"></i> 數字對、位置錯</div>');
    s.score = (g, c) => { const hit = g.filter((n, i) => c[i] === n).length; return [hit, g.filter((n) => c.includes(n)).length - hit]; };
    function draw() {
      slots.forEach((e, i) => { e.textContent = s.now[i] || ''; });
      pads.forEach((b, i) => { b.disabled = s.now.includes(i + 1); });
      go.disabled = s.now.length < 3;
      rows.innerHTML = s.tries.map(([g, [h, n]]) => `<p><b>${g.join(' ')}</b><span>${'<i class="hit"></i>'.repeat(h)}${'<i class="near"></i>'.repeat(n)}${h + n ? '' : '都沒有'}</span></p>`).join('');
      a.note(`還可以猜 ${MAX - s.tries.length} 次`);
    }
    function send() {
      if (s.now.length < 3) return;
      const r = s.score(s.now, code);
      s.tries.push([s.now, r]);
      s.now = [];
      draw();
      if (r[0] === 3) { a.hit(); return a.end(a.grade(s.tries.length, [5.9, 6, 7])); }
      if (s.tries.length === MAX) { a.miss(); a.note(`答案是 ${code.join(' ')}`); return a.after(1, () => a.end('fail')); }
      a.snd('no');
    }
    draw();
  },
  sounds: { no: (S, o) => S.tone(o, 330, 0, 0.09, 0.2, 'triangle', 280) }
});
