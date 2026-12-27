/* C1 搶選課：按鈕亮起後越快按越好，太早按會「系統忙線中」 */
GS_MINI.add('C1', {
  time: 15,
  icon: '<rect x="14" y="22" width="92" height="46" rx="10" fill="var(--copper)"/><path d="M48 34l24 11-24 11z" fill="var(--mask)"/>',
  sounds: { busy: (S, o) => { S.tone(o, 480, 0, 0.1, 0.16, 'square'); S.tone(o, 480, 0.16, 0.1, 0.16, 'square'); } },
  start(a) {
    const s = Object.assign(a.s, { n: 0, early: 0, total: 0, lit: 0 });
    const names = a.shuffle(['研究方法', '高等什麼論', '專題討論', '英文寫作', '統計（重修班）']);
    const list = a.el('<ol class="take"></ol>');
    const b = a.btn({ x: 50, y: 210, w: 260, h: 130, cls: 'big off', html: '<b></b>', key: ' ', show: false }, () => {
      if (s.busy) return;
      if (!s.lit) { // 太早
        s.early += 1;
        s.busy = true;
        a.cancel(s.next);
        a.snd('busy');
        draw('off', '系統忙線中');
        a.after(0.8, () => { s.busy = false; wait(); });
        return;
      }
      s.total += a.time() - s.lit;
      s.n += 1;
      s.lit = 0;
      a.hit();
      a.el(`<li>搶到了：${names[s.n - 1]}</li>`, list);
      if (s.n < 3) return wait();
      a.end(a.grade(s.total / 3 + s.early * 0.25, [0.42, 0.65, 1.1]));
    });
    const draw = (cls, text) => { b.className = 'big ' + cls; b.querySelector('b').textContent = text; };
    function wait() {
      draw('off', '尚未開放');
      a.note(`第 ${s.n + 1} 門，等按鈕亮起來`);
      s.next = a.after(1 + a.rng() * 1.6, () => { s.lit = a.time(); draw('on', '選課！'); });
    }
    a.onTime(() => (s.n >= 2 ? 'ok' : 'fail'));
    wait();
  }
});
