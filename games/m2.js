/* M2 簡報計時：時鐘會遮住，憑感覺在剛好 10 秒按停。
 * 用真實時間，放寬時間不適用。不出提示音，免得洩漏時間 */
GS_MINI.add('M2', {
  time: 15, real: true, quiet: true, hideClock: true,
  icon: '<circle cx="60" cy="48" r="34" fill="var(--silk)"/><path d="M60 26v22l14 9" stroke="var(--mask)" stroke-width="6" fill="none"/><rect x="50" y="4" width="20" height="10" rx="3" fill="var(--copper)"/>',
  sounds: { stop: (S, o) => S.hiss(o, 2600, 0, 0.06, 0.5, 1200, 2) },
  start(a) {
    const s = a.s;
    const face = a.el('<div class="watch"><b>0.0</b><span>目標 10.0 秒</span></div>');
    const num = face.querySelector('b');
    a.note('時鐘 3 秒後會遮住');
    a.tick(() => {
      if (a.time() < 3) num.textContent = a.time().toFixed(1);
      else if (!s.hid) { s.hid = true; num.textContent = '？？'; a.note('自己數，覺得到 10 秒就按停'); }
    });
    a.btn({ x: 60, y: 260, w: 240, h: 110, cls: 'big on', html: '<b>停</b>', key: ' ', show: '空白鍵' }, () => {
      if (s.t) return;
      s.t = a.time();
      num.textContent = s.t.toFixed(1);
      a.snd('stop');
      a.note(`你按在 ${s.t.toFixed(2)} 秒`);
      a.after(0.9, () => a.end(a.grade(Math.abs(s.t - 10), [0.35, 0.8, 1.6])));
    });
    a.onTime(() => (s.t ? a.grade(Math.abs(s.t - 10), [0.35, 0.8, 1.6]) : 'fail'));
  }
});
