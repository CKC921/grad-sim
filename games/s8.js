/* S8 LED 點陣：圖案亮 2 秒後消失，憑記憶點回來 */
GS_MINI.add('S8', {
  time: 20,
  icon: [0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((x) => `<circle cx="${27 + x * 22}" cy="${12 + y * 22}" r="8" fill="${'0110100111110110'[y * 4 + x] === '1' ? 'var(--progress)' : 'var(--line)'}"/>`).join('')).join(''),
  sounds: { led: (S, o, up) => S.tone(o, 880 * up, 0, 0.07, 0.14, 'square') },
  start(a) {
    const size = a.level ? 5 : 4;
    const count = a.level ? 8 : 6;
    const w = 340 / size;
    // 左右對稱的圖案比較好記
    const pattern = new Set();
    while (pattern.size < count) {
      const [x, y] = [a.int(0, size - 1), a.int(0, size - 1)];
      pattern.add(y * size + x);
      if (pattern.size < count) pattern.add(y * size + (size - 1 - x));
    }
    const s = Object.assign(a.s, { size, pattern: [...pattern], got: [], wrong: 0, show: true, at: 0 });
    const leds = Array.from({ length: size * size }, (_, i) => a.btn({ x: 10 + (i % size) * w + 3, y: 30 + Math.floor(i / size) * w + 3, w: w - 6, h: w - 6, cls: 'led', label: `第 ${i + 1} 顆` }, () => { s.at = i; tap(i); }));
    const draw = () => leds.forEach((b, i) => {
      b.classList.toggle('on', (s.show && pattern.has(i)) || s.got.includes(i));
      b.classList.toggle('at', !s.show && i === s.at);
    });
    function tap(i) {
      if (s.show || s.got.includes(i)) return;
      if (!pattern.has(i)) {
        s.wrong += 1;
        a.miss();
        leds[i].classList.add('no');
      } else { s.got.push(i); a.snd('led', s.got.length); }
      draw();
      a.note(`點回 ${s.got.length}／${count} 顆，點錯 ${s.wrong} 次`);
      if (s.got.length === count) a.end(a.grade(s.wrong, [0, 2, 5]));
      else if (s.wrong > 5) a.end('fail');
    }
    const move = (d) => () => { s.at = (s.at + d + leds.length) % leds.length; draw(); };
    a.key('ArrowLeft', move(-1), { repeat: true }); a.key('ArrowRight', move(1), { repeat: true }); a.key('ArrowUp', move(-size), { repeat: true }); a.key('ArrowDown', move(size), { repeat: true });
    a.key(' ', () => tap(s.at));
    draw();
    a.snd('led', 0);
    a.note(`記住亮起的 ${count} 顆，只有 2 秒`);
    a.after(2, () => { s.show = false; draw(); a.note('把剛剛亮的點回來'); });
    a.onTime(() => (s.got.length >= count * 0.7 ? 'ok' : 'fail'));
  }
});
