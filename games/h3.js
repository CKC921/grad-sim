/* H3 拼回文獻：交換碎片位置，拼回完整一頁 */
GS_MINI.add('H3', {
  time: 20,
  make(rng, level) {
    const n = level ? 9 : 6;
    let order;
    do { order = globalThis.GS_MINI.shuffle([...Array(n).keys()], rng); } while (order.filter((x, i) => x !== i).length < n - 1);
    return { cols: level ? 3 : 2, rows: 3, order };
  },
  icon: '<path d="M22 8h34v34H22zM64 8h34v34H64zM22 48h34v34H22z" fill="var(--silk)"/><path d="M68 52h34v34H68z" fill="var(--copper)" transform="rotate(9 85 69)"/><path d="M28 18h22M28 28h22M70 18h22M70 28h22M28 58h22M28 68h22" stroke="var(--mask)" stroke-width="3"/>',
  sounds: { tear: (S, o) => S.hiss(o, 1500, 0, 0.1, 0.35, 2800, 0.8) },
  start(a) {
    const { cols, rows } = a.data;
    const s = Object.assign(a.s, { order: a.data.order.slice(), pick: null, at: 0, swaps: 0, cols });
    // 一整頁：標題、內文、插圖和頁碼，每塊看起來都不一樣
    const page = `<rect width="300" height="330" fill="#f1e8d2"/><text x="150" y="38" text-anchor="middle" font-size="24" font-weight="700" fill="#33272a">舊街訪談紀錄</text><path d="M20 52h260" stroke="#33272a" stroke-width="3"/>
      ${[70, 84, 98].map((y) => `<path d="M20 ${y}h${y === 98 ? 170 : 260}" stroke="#7b6f5a" stroke-width="4" stroke-dasharray="22 5"/>`).join('')}
      <rect x="24" y="118" width="120" height="96" fill="#cfe0d2" stroke="#33272a" stroke-width="3"/><path d="M34 204v-46l26-20 26 20v46zM92 204v-60h42v60z" fill="#a4573f"/><circle cx="126" cy="132" r="8" fill="#e6a93a"/>
      ${[128, 142, 156, 170, 184, 198].map((y, i) => `<path d="M160 ${y}h${120 - (i % 3) * 14}" stroke="#7b6f5a" stroke-width="4" stroke-dasharray="${16 + i * 2} 5"/>`).join('')}
      <path d="M20 236h260M20 250h230" stroke="#7b6f5a" stroke-width="4" stroke-dasharray="30 6"/><path d="M196 306q14-34 26-6t30-18" stroke="#2c5aa0" stroke-width="4" fill="none"/><text x="24" y="312" font-size="20" fill="#33272a">第 27 頁</text><circle cx="150" cy="290" r="17" fill="none" stroke="#b03a2e" stroke-width="4"/><text x="150" y="296" text-anchor="middle" font-size="16" fill="#b03a2e">藏</text>`;
    const [w, h] = [300 / cols, 330 / rows];
    const tiles = s.order.map((_, i) => a.btn({ x: 30 + (i % cols) * w + 1, y: 34 + Math.floor(i / cols) * h + 1, w: w - 2, h: h - 2, cls: 'piece', label: `第 ${i + 1} 格`, html: `<svg></svg>` }, () => { s.at = i; tap(i); }));
    const draw = () => tiles.forEach((b, i) => {
      const p = s.order[i];
      const v = `${(p % cols) * w} ${Math.floor(p / cols) * h} ${w} ${h}`;
      const svg = b.querySelector('svg');
      if (svg.getAttribute('viewBox') !== v) { svg.setAttribute('viewBox', v); svg.innerHTML = page; }
      b.classList.toggle('on', i === s.pick);
      b.classList.toggle('at', i === s.at);
      b.classList.toggle('ok', p === i);
    });
    function tap(i) {
      if (s.pick === null) s.pick = i;
      else if (s.pick === i) s.pick = null;
      else {
        [s.order[i], s.order[s.pick]] = [s.order[s.pick], s.order[i]];
        s.pick = null;
        s.swaps += 1;
        a.snd('tear');
        if (s.order[i] === i) a.hit();
      }
      draw();
      const ok = s.order.filter((p, k) => p === k).length;
      a.note(s.pick === null ? `拼對 ${ok}／${s.order.length} 塊` : '再點另一塊，和它交換');
      if (ok === s.order.length) a.end(a.left() >= a.limit * 0.15 ? 'perfect' : 'good');
    }
    const n = s.order.length;
    const move = (d) => () => { s.at = (s.at + d + n) % n; draw(); };
    a.key('ArrowLeft', move(-1)); a.key('ArrowRight', move(1)); a.key('ArrowUp', move(-cols)); a.key('ArrowDown', move(cols));
    a.key(' ', () => tap(s.at));
    a.onTime(() => (s.order.filter((p, i) => p === i).length >= n / 2 ? 'ok' : 'fail'));
    a.note('點兩塊碎片，交換它們的位置');
    draw();
  }
});
