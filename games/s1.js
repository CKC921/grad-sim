/* S1 示波器對波形：調整振幅和頻率滑桿，和目標重疊 */
GS_MINI.add('S1', {
  time: 18,
  icon: '<rect x="6" y="8" width="108" height="74" rx="8" fill="var(--panel)" stroke="var(--line)" stroke-width="3"/><path d="M14 45q12-44 23 0t23 0 23 0 23 0" stroke="var(--money)" stroke-width="5" fill="none"/>',
  sounds: { lock: (S, o) => { S.tone(o, 880, 0, 0.05, 0.16, 'square'); S.tone(o, 1320, 0.05, 0.16, 0.12, 'square'); } },
  start(a) {
    const target = { amp: a.int(25, 85), freq: a.int(16, 48) };
    const s = Object.assign(a.s, { target, amp: target.amp > 55 ? 25 : 85, freq: target.freq > 32 ? 16 : 48 });
    const wave = (w) => 'M' + Array.from({ length: 81 }, (_, i) => `${i * 4 + 20} ${(115 - w.amp * Math.sin((i / 80) * Math.PI * 2 * (w.freq / 10))).toFixed(1)}`).join('L');
    const grid = [1, 2, 3, 4, 5, 6, 7].map((i) => `M${20 + i * 40} 15v200`).join('') + [1, 2, 3, 4].map((i) => `M20 ${15 + i * 40}h320`).join('');
    const layer = a.svg(`<rect x="20" y="15" width="320" height="200" rx="8" fill="#061512" stroke="var(--line)" stroke-width="3"/><path d="${grid}" stroke="var(--line)" opacity="0.5"/>
      <path d="${wave(target)}" stroke="var(--copper)" stroke-width="5" stroke-dasharray="9 8" fill="none"/><path class="mine" stroke="var(--money)" stroke-width="4" fill="none"/>`);
    const mine = layer.querySelector('.mine');
    const off = () => Math.abs(s.amp - target.amp) / 70 + Math.abs(s.freq - target.freq) / 38;
    const draw = () => { mine.setAttribute('d', wave(s)); a.note(`重疊 ${Math.max(0, Math.round((1 - off()) * 100))}%`); };
    const amp = a.slider({ x: 20, y: 225, w: 320, label: '振幅', min: 15, max: 90, value: s.amp }, (v) => { s.amp = v; draw(); });
    const freq = a.slider({ x: 20, y: 280, w: 320, label: '頻率', min: 12, max: 52, value: s.freq }, (v) => { s.freq = v; draw(); });
    a.key('ArrowUp', () => amp.add(1), { repeat: true });
    a.key('ArrowDown', () => amp.add(-1), { repeat: true });
    a.key('ArrowLeft', () => freq.add(-1), { repeat: true });
    a.key('ArrowRight', () => freq.add(1), { repeat: true });
    const result = () => a.grade(off(), [0.07, 0.16, 0.32]);
    a.btn({ x: 90, y: 340, w: 180, h: 54, cls: 'main', html: '<b>鎖定</b>', key: 'Enter', show: false }, () => { a.snd('lock'); a.end(result()); });
    a.onTime(result);
    draw();
  }
});
