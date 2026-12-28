/* C29 煮泡麵：水滾了放麵，再照食譜的時間放蛋、關火。碼表會愈走愈遠，要抓準 */
GS_MINI.add('C29', {
  time: 22,
  icon: '<path d="M18 40h84l-8 36H26z" fill="var(--silk-dim)"/><path d="M8 40h104" stroke="var(--silk)" stroke-width="7"/><path d="M30 44q8-10 16 0t16 0 16 0 14 0" stroke="var(--progress)" stroke-width="5" fill="none"/><path d="M42 30q-6-8 0-14m18 14q-6-8 0-14m18 14q-6-8 0-14" stroke="var(--silk)" stroke-width="4" fill="none"/>',
  sounds: { boil: (S, o) => [0, 0.12, 0.24, 0.36].forEach((t, i) => S.tone(o, 180 + i * 40, t, 0.07, 0.18, 'sine', 320)), put: (S, o) => S.hiss(o, 900, 0, 0.2, 0.35, 300, 0.8) },
  start(a) {
    const egg = a.int(5, 9) * 10; // 食譜：下麵後幾秒放蛋、幾秒關火（遊戲裡的秒）
    const off = egg + a.int(6, 10) * 10;
    const RATE = 18; // 碼表走 18 秒等於真的 1 秒
    const boilAt = 1.6 + a.rng() * 2.4;
    const s = Object.assign(a.s, { step: 0, boiled: false, from: 0, sum: 0, boilAt, egg, off, rate: RATE });
    const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    const layer = a.svg('<rect width="360" height="400" fill="#174439"/><ellipse class="fire29" cx="180" cy="262" rx="70" ry="12" fill="#f08a3c"/><path d="M70 150h220l-18 104H88z" fill="#9fb0a4" stroke="#1d1206" stroke-width="4"/><path d="M50 150h260" stroke="#d6ded2" stroke-width="12" stroke-linecap="round"/><ellipse cx="180" cy="152" rx="104" ry="20" fill="#bfe0ea"/><g class="in29"></g><g class="steam29"></g>');
    const [inside, steam, fire] = ['.in29', '.steam29', '.fire29'].map((q) => layer.querySelector(q));
    const card = a.el(`<div class="recipe29"><span>水滾　放麵</span><span>${mmss(egg)}　放蛋</span><span>${mmss(off)}　關火</span></div>`);
    const clock = a.el('<b class="clock29">0:00</b>');
    const names = ['放麵', '放蛋', '關火'];
    const btns = names.map((t, i) => a.btn({ x: 8 + i * 118, y: 312, w: 110, h: 80, cls: 'main', html: `<b>${t}</b>`, key: String(i + 1) }, () => act(i)));
    const mark = () => { btns.forEach((b, i) => { b.classList.toggle('dim', i !== s.step); }); [...card.children].forEach((x, i) => { x.className = i < s.step ? 'done' : i === s.step ? 'on' : ''; }); };
    function act(i) {
      if (i !== s.step) { a.miss(); s.sum += 0.3; a.note(`先${names[s.step]}`); return; }
      const now = a.time();
      if (i === 0 && !s.boiled) { a.miss(); s.sum += 0.5; a.note('水還沒滾'); return; }
      const miss = i === 0 ? Math.max(0, now - s.boilAt - 0.45) : Math.abs((now - s.from) * RATE - (i === 1 ? egg : off)) / RATE;
      s.sum += miss;
      a.snd('put');
      if (miss < 0.6) a.hit(); else a.miss();
      if (i === 0) s.from = now;
      a.note(i === 0 ? '下麵了，看碼表' : `${i === 1 ? '放蛋' : '關火'}差了 ${Math.round(miss * RATE)} 秒`);
      s.step += 1;
      mark();
      if (s.step === 3) { fire.style.display = 'none'; a.after(0.7, () => a.end(a.grade(s.sum, [0.75, 1.5, 3.5]))); }
    }
    a.tick(() => {
      const t = a.time();
      if (!s.boiled && t >= boilAt) { s.boiled = true; a.snd('boil'); a.note('水滾了！'); }
      const w = s.boiled ? 1 : t / boilAt * 0.4;
      const run = s.step ? (t - s.from) * RATE : 0;
      if (s.step < 3) clock.textContent = s.step ? mmss(run) : '0:00';
      steam.innerHTML = [130, 180, 230].map((x, i) => `<path d="M${x} ${118 - w * 10}q-12-16 0-32t0-32" stroke="#eef2e6" stroke-width="6" fill="none" opacity="${(w * (0.5 + 0.4 * Math.sin(t * 5 + i))).toFixed(2)}"/>`).join('');
      inside.innerHTML = Array.from({ length: s.boiled && s.step < 3 ? 9 : 3 }, (_, i) => { const p = (t * (s.boiled ? 1.9 : 0.6) + i * 0.37) % 1; return `<circle cx="${96 + ((i * 47) % 170)}" cy="${(158 - p * 12).toFixed(1)}" r="${(3 + p * (s.boiled ? 7 : 3)).toFixed(1)}" fill="#fff" opacity="${(1 - p).toFixed(2)}"/>`; }).join('') + (s.step ? '<path d="M100 150q12-12 24 0t24 0 24 0 24 0 24 0 24 0M112 160q12-10 24 0t24 0 24 0 24 0 24 0" stroke="#e9b949" stroke-width="7" fill="none"/>' : '') + (s.step > 1 ? '<ellipse cx="196" cy="150" rx="32" ry="12" fill="#fff"/><circle cx="196" cy="148" r="9" fill="#f0a030"/>' : '');
      if (s.step === 1 && run > egg + 60) act(1);
      else if (s.step === 2 && run > off + 60) act(2);
    });
    a.onTime(() => 'fail');
    mark();
    a.note('看鍋子，水滾了再放麵');
  }
});
