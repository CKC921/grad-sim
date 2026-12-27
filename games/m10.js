/* M10 猜底價：根據「太高」「太低」，在 5 次內猜中 */
GS_MINI.add('M10', {
  time: 20,
  icon: '<path d="M20 44L62 8l40 6 4 40-44 34z" fill="var(--copper)"/><circle cx="88" cy="26" r="6" fill="var(--mask)"/><path d="M46 42q10-8 14 0t14 2M44 56l26-20" stroke="var(--mask)" stroke-width="5" fill="none"/>',
  sounds: { stamp: (S, o) => { S.tone(o, 130, 0, 0.12, 0.35, 'triangle', 70); S.hiss(o, 700, 0, 0.06, 0.35, 300, 1); } },
  start(a) {
    const s = Object.assign(a.s, { price: a.int(1, 30), v: 15, tries: 0, lo: 1, hi: 30, near: 99 });
    const say = a.el('<p class="deal">「你開個價吧。」</p>');
    const num = a.el('<div class="price"><b>15</b> 萬</div>');
    const log = a.el('<p class="tries"></p>');
    const set = (d) => { s.v = Math.max(1, Math.min(30, s.v + d)); num.querySelector('b').textContent = s.v; };
    [[-5, 'ArrowLeft', '←'], [-1, 'ArrowDown', '↓'], [1, 'ArrowUp', '↑'], [5, 'ArrowRight', '→']].forEach(([d, key, show], i) => a.btn({ x: 8 + i * 87, y: 240, w: 82, h: 64, cls: 'tile', html: `<b>${d > 0 ? '+' : '−'}${Math.abs(d)}</b>`, key, show }, () => { set(d); a.snd('tap'); }));
    a.btn({ x: 60, y: 322, w: 240, h: 66, cls: 'main', html: '<b>出這個價</b>', key: 'Enter', show: false }, () => {
      s.tries += 1;
      a.snd('stamp');
      s.near = Math.min(s.near, Math.abs(s.v - s.price));
      if (s.v === s.price) return a.end(s.tries <= 4 ? 'perfect' : 'good');
      a.el(`<span>${s.v} ${s.v > s.price ? '太高' : '太低'}</span>`, log);
      say.textContent = s.v > s.price ? '「太高了，再低一點。」' : '「太低了，再高一點。」';
      if (s.tries === 5) return a.end(s.near <= 1 ? 'ok' : 'fail');
      a.note(`還有 ${5 - s.tries} 次機會`);
    });
    a.onTime(() => (s.near <= 1 ? 'ok' : 'fail'));
    a.note('還有 5 次機會');
  }
});
