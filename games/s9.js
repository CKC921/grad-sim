/* S9 進度條 99%：連續點擊把進度推到 100%，停下來就會倒退。長按不算，要一下一下點 */
GS_MINI.add('S9', {
  time: 14,
  icon: '<rect x="8" y="34" width="104" height="24" rx="12" fill="var(--raised)"/><rect x="8" y="34" width="96" height="24" rx="12" fill="var(--money)"/><text x="60" y="24" text-anchor="middle" font-size="18" font-weight="700" fill="var(--silk)">99%</text>',
  sounds: { push: (S, o, up) => S.tone(o, 392 * up, 0, 0.05, 0.16, 'triangle') },
  start(a) {
    const s = Object.assign(a.s, { v: 0, idle: 0, taps: 0 });
    const lines = ['正在開啟檔案', '正在讀取設定', '正在載入圖表', '正在計算剩餘時間', '正在重新計算剩餘時間', '快好了', '真的快好了'];
    const text = a.el('<p class="load-text"></p>');
    const bar = a.el('<div class="load"><i></i><b></b></div>');
    // 越接近終點越重，99% 最難
    const step = () => (s.v < 60 ? 4.6 : s.v < 90 ? 3.2 : s.v < 97 ? 2 : 1.2) * (a.level ? 0.92 : 1);
    a.btn({ x: 50, y: 200, w: 260, h: 170, cls: 'big on', html: '<b>推一把</b>', key: ' ', show: '空白鍵' }, () => {
      s.v = Math.min(100, s.v + step());
      s.idle = 0;
      s.taps += 1;
      a.snd('push', s.v / 9);
      if (s.v >= 100) a.end(a.time() <= 8 ? 'perfect' : 'good');
    });
    a.tick((dt) => {
      s.idle += dt;
      if (s.idle > 0.3) s.v = Math.max(0, s.v - dt * 14);
      s.best = Math.max(s.best || 0, s.v);
      bar.querySelector('i').style.width = s.v + '%';
      bar.querySelector('b').textContent = Math.floor(s.v) + '%';
      text.textContent = lines[Math.min(6, Math.floor(s.v / 15))] + '⋯⋯';
    });
    a.onTime(() => (s.best >= 80 ? 'ok' : 'fail'));
    a.note('一直點，停下來就會倒退');
  }
});
