/* B11 跟著節拍器：先聽幾拍，提示消失以後自己維持同樣的速度 */
GS_MINI.add('B11', {
  time: 16,
  icon: '<path d="M44 8h32l16 74H28z" fill="var(--copper)"/><path d="M60 68L84 16" stroke="var(--silk)" stroke-width="6"/><circle cx="76" cy="33" r="7" fill="var(--favor)"/>',
  sounds: { tick: (S, o) => S.tone(o, 1100, 0, 0.04, 0.25, 'square'), pat: (S, o) => S.tone(o, 420, 0, 0.06, 0.28, 'triangle', 380) },
  start(a) {
    const step = a.pick([0.62, 0.7, 0.78]);
    const show = 6;
    const total = a.level ? 14 : 11;
    const from = 0.8;
    const s = Object.assign(a.s, { step, from, show, beat: -1, taps: [], err: [], total });
    const layer = a.svg('<path d="M126 20h108l46 250H80z" fill="#8a5a2f" stroke="#1d1206" stroke-width="5"/><path d="M142 40h76l22 150H120z" fill="#f2efe2"/><g class="arm11"><path d="M0 0V-160" stroke="#33272a" stroke-width="7"/><rect x="-14" y="-122" width="28" height="24" fill="#c8553d"/></g><rect x="96" y="206" width="168" height="50" fill="#6b4422"/>');
    const arm = layer.querySelector('.arm11');
    const big = a.btn({ x: 30, y: 296, w: 300, h: 92, cls: 'big on', html: '<b>打拍子</b>', key: ' ', show: false }, tap);
    const at = (k) => from + k * step;
    function tap() {
      const t = a.time();
      const k = Math.round((t - from) / step);
      a.snd('pat');
      big.classList.add('at');
      a.after(0.09, () => big.classList.remove('at'));
      if (k < show) { if (Math.abs(t - at(k)) < 0.14) a.note('就是這個速度'); return; }
      const e = Math.abs(t - at(k)) / step;
      if (s.taps.includes(k)) s.err.push(0.5); // 多打的也算
      else { s.taps.push(k); s.err.push(e); if (e < 0.2) a.hit(); }
    }
    a.tick(() => {
      const t = a.time();
      const k = Math.floor((t - from) / step);
      if (k > s.beat && k >= 0) { s.beat = k; if (k < show) { a.snd('tick'); a.note(`聽節拍，還有 ${show - k} 拍`); } if (k === show - 1) a.after(step * 0.6, () => a.note(`換你自己打 ${total} 拍`)); }
      arm.setAttribute('transform', `translate(180 212) rotate(${k < show - 1 ? (24 * Math.cos(((t - from) / step) * Math.PI)).toFixed(1) : 0})`);
      arm.setAttribute('opacity', k < show - 1 ? 1 : 0.25);
      if (t > at(show + total - 1) + step * 0.5) {
        const miss = total - s.taps.filter((x) => x < show + total).length;
        a.end(a.grade((s.err.reduce((p, q) => p + q, 0) + miss * 0.5) / total, [0.16, 0.24, 0.36]));
      }
    });
    a.note('先聽節拍');
  }
});
