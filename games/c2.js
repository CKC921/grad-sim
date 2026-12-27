/* C2 考前衝刺：記住圖示亮起的順序，再照順序點回來 */
GS_MINI.add('C2', {
  time: 20,
  icon: '<rect x="12" y="8" width="44" height="34" rx="6" fill="var(--sanity)"/><rect x="64" y="8" width="44" height="34" rx="6" fill="var(--raised)"/><rect x="12" y="48" width="44" height="34" rx="6" fill="var(--raised)"/><rect x="64" y="48" width="44" height="34" rx="6" fill="var(--favor)"/>',
  sounds: { note: (S, o, up) => S.tone(o, 440 * up, 0, 0.18, 0.22, 'triangle') },
  start(a) {
    const s = Object.assign(a.s, { round: 0, wrong: 0, at: 0, seq: [], show: true });
    const pics = [
      ['筆', '<path d="M16 48l4-14L42 12l10 10-22 22z" fill="var(--sanity)"/>'],
      ['咖啡', '<path d="M14 20h30v18q0 10-15 10T14 38z" fill="var(--copper)"/><path d="M44 24q12 0 10 9-1 6-11 6" stroke="var(--copper)" stroke-width="4" fill="none"/>'],
      ['書', '<path d="M10 14q12-4 22 3 10-7 22-3v32q-12-4-22 3-10-7-22-3z" fill="var(--money)"/><path d="M32 17v32" stroke="var(--mask)" stroke-width="3"/>'],
      ['鬧鐘', '<circle cx="32" cy="34" r="17" fill="var(--favor)"/><path d="M32 24v11l8 5" stroke="var(--mask)" stroke-width="4" fill="none"/>']
    ];
    const pads = pics.map(([name, svg], i) => a.btn({
      x: 24 + (i % 2) * 162, y: 60 + Math.floor(i / 2) * 156, w: 150, h: 144, cls: 'pad', label: name, key: String(i + 1), html: `<svg viewBox="0 0 64 60">${svg}</svg><span>${name}</span>`
    }, () => tap(i)));
    const flash = (i, sec) => { pads[i].classList.add('lit'); a.snd('note', i * 4); a.after(sec, () => pads[i].classList.remove('lit')); };
    function show() {
      s.show = true;
      s.at = 0;
      a.note(`第 ${s.round + 1} 輪：看清楚順序`);
      s.seq.forEach((x, i) => a.after(0.45 + i * 0.5, () => flash(x, 0.36)));
      a.after(0.5 + s.seq.length * 0.5, () => { s.show = false; a.note('換你，照順序點'); });
    }
    function next() {
      const n = 3 + s.round;
      s.seq = [];
      while (s.seq.length < n) { const x = a.int(0, 3); if (x !== s.seq[s.seq.length - 1]) s.seq.push(x); }
      show();
    }
    function tap(i) {
      if (s.show) return;
      if (i !== s.seq[s.at]) {
        s.wrong += 1;
        a.miss();
        if (s.wrong > 2) return a.end(s.round >= 1 ? 'ok' : 'fail');
        a.note('順序不對，再看一次');
        return show();
      }
      flash(i, 0.15);
      s.at += 1;
      if (s.at < s.seq.length) return;
      s.round += 1;
      if (s.round === 3) return a.end(s.wrong ? 'good' : 'perfect');
      s.show = true;
      a.hit();
      next();
    }
    a.onTime(() => (s.round >= 2 ? 'good' : s.round >= 1 ? 'ok' : 'fail'));
    next();
  }
});
