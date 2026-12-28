/* 小遊戲的示範動畫：每款約 3 秒循環，前半是正確玩法，後半是錯誤玩法。
 *   GS_DEMOS.play(容器, 代號) 開始播放，回傳停止用的函式。GS_DEMOS.draw(代號, t, ok) 回傳某一刻的畫面
 * 每一款是一個函式 (t, ok)：t 是 0–1 的進度，ok 是示範對的還是錯的，回傳 240×160 的 SVG 內容（右邊另外留 44 放對錯標記）。
 * how 是唯一的說明文字，最多 15 個字。 */
globalThis.GS_DEMOS = (function () {
  'use strict';
  const C = { on: 'var(--copper)', off: '#2b4a44', good: 'var(--money)', bad: '#ff8f7d', ink: '#1d1206', silk: 'var(--silk)', dim: '#6f8f86', panel: '#174439', blue: 'var(--sanity)', pink: 'var(--favor)', gold: 'var(--progress)' };
  const lim = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const go = (t, a, b) => { const k = lim((t - a) / (b - a)); return k * k * (3 - 2 * k); }; // 從 a 到 b 平順地走完
  const R = (x, y, w, h, fill, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${(o && o.r) || 6}" fill="${fill}"${o && o.line ? ` stroke="${o.line}" stroke-width="3"` : ''}${o && o.dash ? ' stroke-dasharray="7 5"' : ''}/>`;
  const O = (x, y, r, fill, line) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${line ? ` stroke="${line}" stroke-width="3"` : ''}/>`;
  const T = (x, y, s, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size || 18}" font-weight="700" fill="${fill || C.silk}">${s}</text>`;
  const L = (d, c, w, dash) => `<path d="${d}" fill="none" stroke="${c || C.dim}" stroke-width="${w || 4}" stroke-linecap="round" stroke-linejoin="round"${dash ? ' stroke-dasharray="7 6"' : ''}/>`;
  const G = (x, y, s, deg) => `<g transform="translate(${x} ${y})${deg ? ` rotate(${deg})` : ''}">${s}</g>`;
  // 手指。down 是按下去的時候，會有一圈波紋
  const hand = (x, y, down) => `${down ? `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#fff" stroke-width="3" opacity=".85"/>` : ''}<g transform="translate(${x - 5} ${y - 2}) scale(${down ? 0.92 : 1})"><path d="M2 22V4a4 4 0 0 1 8 0v12l13 3c4 1 5 3 4 7l-3 12H9L-3 25c-3-4 2-7 5-3z" fill="#fff" stroke="#1d1206" stroke-width="2.500"/></g>`;
  const at = (t, a, d) => t >= a && t < a + (d || 0.12);
  const box = (x, y, w, h, s, fill, o) => R(x, y, w, h, fill || C.panel, o || { line: C.dim }) + (s === '' ? '' : T(x + w / 2, y + h / 2 + 7, s, (o && o.size) || 18, (o && o.ink) || C.silk));

  /* ---- 常用的幾種示範 ---- */
  // 從幾個裡面點一個。items：[x, y, w, h, 內容]，good、bad 是對的和錯的那個
  const choose = (items, good, bad, head, art) => (t, ok) => {
    const n = ok ? good : bad;
    const [x, y, w, h] = items[n];
    const k = go(t, 0.1, 0.45);
    return (head || '') + items.map((i, m) => box(i[0], i[1], i[2], i[3], art ? '' : i[4], m === n && t > 0.52 ? (ok ? '#2f6b3b' : '#7a3a34') : C.panel, { line: m === n && t > 0.52 ? (ok ? C.good : C.bad) : C.dim, size: i[5] }) + (art ? G(i[0] + i[2] / 2, i[1] + i[3] / 2, i[4]) : '')).join('') + hand(mix(205, x + w / 2 + 4, k), mix(140, y + h * 0.62, k), at(t, 0.47));
  };
  // 照順序點。list 是對的順序，錯的時候第二下點錯
  const inOrder = (items, list, wrong, head) => (t, ok) => {
    const path = ok ? list : [list[0], wrong];
    const n = Math.min(path.length - 1, Math.floor(lim((t - 0.05) / 0.75) * path.length));
    const k = go((lim((t - 0.05) / 0.75) * path.length) % 1, 0, 0.6);
    const c = (i) => [items[path[i]][0] + items[path[i]][2] / 2 + 3, items[path[i]][1] + items[path[i]][3] * 0.6];
    const [a, b] = [n ? c(n - 1) : [205, 140], c(n)];
    const press = (lim((t - 0.05) / 0.75) * path.length) % 1;
    const done = path.slice(0, n + (press > 0.6 || t > 0.8 ? 1 : 0));
    return (typeof head === 'function' ? head(t, ok) : head || '') + items.map((i, m) => box(i[0], i[1], i[2], i[3], i[4], done.includes(m) ? (!ok && m === wrong ? '#7a3a34' : '#2f6b3b') : C.panel, { line: done.includes(m) ? (!ok && m === wrong ? C.bad : C.good) : C.dim, size: i[5] })).join('') + (t > 0.8 ? '' : hand(mix(a[0], b[0], k), mix(a[1], b[1], k), press > 0.6 && press < 0.85));
  };
  // 拖過去放好
  const carry = (bg, item, from, to, off) => (t, ok) => {
    const k = go(t, 0.18, 0.58);
    const end = ok ? to : off;
    const [x, y] = [mix(from[0], end[0], k), mix(from[1], end[1], k)];
    return (typeof bg === 'function' ? bg(t, ok) : bg) + G(x, y, typeof item === 'function' ? item(t, ok) : item, mix(from[2] || 0, end[2] || 0, k)) + (t < 0.75 ? hand(x + 6, y + 8, t > 0.14 && t < 0.62) : '');
  };
  // 等對的時機按。scene(x, 按下了沒, ok)，x 是走到哪裡；好的在 good 時按，錯的在 bad 時按
  const timing = (scene, good, bad, hx, hy) => (t, ok) => {
    const stop = ok ? good : bad;
    const x = Math.min(t * 1.25, stop);
    const hit = t * 1.25 >= stop;
    return scene(x, hit, ok, t) + hand(hx, hy, hit && t * 1.25 < stop + 0.16);
  };

  const bug = '<ellipse rx="11" ry="15" fill="var(--favor)"/><path d="M-10-7l-9-7M-11 1h-10M-9 8l-8 7M10-7l9-7M11 1h10M9 8l8 7M0-15v30" stroke="var(--silk)" stroke-width="3" fill="none"/>';
  const cell = (r, c) => O(0, 0, r, c || C.pink) + O(r * 0.2, -r * 0.1, r * 0.35, '#5a2a4a');
  const bird = '<ellipse rx="9" ry="7" fill="var(--silk)"/><circle cx="8" cy="-5" r="5" fill="var(--silk)"/><path d="M12-5l7 2-7 2z" fill="var(--copper)"/><path d="M-4-2q-4-9-11-8" stroke="var(--silk)" stroke-width="4" fill="none"/>';
  const man = (c) => `<circle cy="-20" r="8" fill="#f2c79e"/><path d="M-9-10h18l2 20h-22z" fill="${c || 'var(--sanity)'}"/><path d="M-4 10v10M4 10v10" stroke="${c || 'var(--sanity)'}" stroke-width="5"/>`;
  const wave = (h, f, y, c, dash) => { let d = ''; for (let i = 0; i <= 40; i++) d += `${i ? 'L' : 'M'}${20 + i * 5} ${(y - Math.sin(i * f) * h).toFixed(1)}`; return L(d, c, 4, dash); };
  const glass = (x, y, v, c) => R(x, y, 34, 70, 'none', { line: C.silk }) + R(x + 3, y + 67 - v * 62, 28, v * 62, c, { r: 3 });

  const LIST = {
    C1: ['按鈕一亮就按', (t, ok) => {
      const lit = t > (ok ? 0.42 : 0.7), press = ok ? 0.5 : 0.25;
      const busy = !ok && t > press;
      return box(50, 45, 140, 64, busy ? '忙線中' : lit ? '選課！' : '尚未開放', busy ? '#7a3a34' : lit ? C.on : C.off, { line: busy ? C.bad : C.dim, ink: lit && !busy ? C.ink : C.silk, size: 22 }) + hand(130, 92, at(t, press));
    }],
    C2: ['照亮起的順序點', (t, ok) => {
      const items = [[20, 60, 60, 60, ''], [90, 60, 60, 60, ''], [160, 60, 60, 60, '']], order = [0, 2, 1];
      const lit = t < 0.42 ? order[Math.floor(t / 0.14)] : -1;
      const art = (i) => [O(0, 0, 14, C.gold), R(-13, -13, 26, 26, C.blue), '<path d="M0-16l16 28h-32z" fill="var(--favor)"/>'][i];
      const base = t < 0.42 ? items.map((x, i) => box(x[0], x[1], 60, 60, '', i === lit ? C.silk : C.panel)).join('') : inOrder(items, order, 1)(lim((t - 0.42) / 0.5) * 0.8, ok);
      return T(120, 40, t < 0.42 ? '先看' : '再點', 18) + base.replace('<g transform="translate', '<g data-h transform="translate') + items.map((x, i) => G(x[0] + 30, 90, art(i))).join('');
    }],
    C3: ['指針到綠色就按', timing((x, hit, ok) => O(120, 48, 28, '#f2c79e') + O(110, 46, 3, C.ink) + O(130, 46, 3, C.ink) + L(hit ? (ok ? 'M108 58q12 12 24 0' : 'M108 64q12-9 24 0') : 'M110 60h20', C.ink, 3) + R(20, 100, 200, 20, C.off) + R(105, 100, 55, 20, C.good, { r: 2 }) + `<path d="M${20 + x * 200} 98l-8-13h16z" fill="${C.on}"/>`, 0.56, 0.22, 200, 132)],
    C4: ['點問題飛來的方向', (t, ok) => {
      const x = mix(5, 88, go(t, 0, 0.6)), press = 0.5, blocked = ok && t > press;
      return G(120, 104, man()) + (blocked ? L('M84 70v52', C.good, 7) : '') + (!ok && t > press ? L('M156 70v52', C.bad, 7) : '') + G(blocked ? 60 : x, 92, R(-30, -14, 60, 28, C.on) + T(0, 6, '為什麼', 15, C.ink)) + box(12, 128, 46, 26, '←', C.panel) + box(182, 128, 46, 26, '→', C.panel) + hand(ok ? 36 : 206, 140, at(t, press));
    }],
    C5: ['記住點單再照做', (t, ok) => {
      const slip = R(12, 20, 74, 70, C.silk) + (t < 0.35 ? T(49, 50, '半糖', 19, C.ink) + T(49, 76, '少冰', 19, C.ink) : T(49, 64, '？', 30, C.ink));
      return slip + inOrder([[100, 20, 62, 34, '全糖', 17], [168, 20, 62, 34, '半糖', 17], [100, 66, 62, 34, '少冰', 17], [168, 66, 62, 34, '去冰', 17]], [1, 2], 3)(t < 0.35 ? 0 : ((t - 0.35) / 0.55) * 0.8, ok);
    }],
    C6: ['按住，刮開銀色', (t) => {
      const k = go(t, 0.1, 0.8), x = 60 + ((k * 3) % 1) * 120, y = 60 + k * 45;
      return R(45, 40, 150, 84, C.silk) + T(120, 92, '500 元', 26, '#7a3a34') + `<path d="M45 ${44 + k * 80}h150v${Math.max(0, 80 - k * 80)}h-150z" fill="#9aa6a3"/>` + hand(x, y, t < 0.8);
    }],
    C7: ['遇到障礙就跳', (t, ok) => {
      const x = mix(235, 20, t * 1.1), jump = ok ? Math.sin(Math.PI * lim((t - 0.42) / 0.36)) * 48 : 0, hurt = !ok && t > 0.62;
      return L('M10 130h220', C.dim, 4) + `<path d="M${hurt ? 105 : x} 128l10-26 10 26z" fill="${C.on}"/>` + G(85, 108 - jump, man(), hurt ? -28 : 0) + (ok ? hand(195, 60, at(t, 0.42)) : '');
    }],
    C8: ['拖進框裡對齊', carry(R(130, 40, 76, 80, 'none', { line: C.silk, dash: 1 }), R(-38, -40, 76, 80, C.silk) + T(0, -12, '發票', 17, C.ink) + L('M-24 4h48M-24 18h30', C.dim, 3), [55, 90, -14], [168, 80, 0], [150, 92, -14])],
    C9: ['照箭頭方向滑', (t, ok) => {
      const k = go(t, 0.25, 0.6);
      return R(70, 30, 100, 96, C.off, { line: C.dim }) + G(ok ? 120 + k * 78 : 120 - k * 14, 76, R(-32, -34, 64, 68, C.silk) + T(0, 12, '→', 36, C.ink)) + hand(ok ? 105 + k * 80 : 130 - k * 80, 100, t > 0.22 && t < 0.64);
    }],
    C10: ['左右閃開交辦', (t, ok) => {
      const y = mix(10, 124, t * 1.15), x = ok ? mix(120, 54, go(t, 0.3, 0.52)) : 120;
      return L('M86 10v140M154 10v140', C.off, 3) + G(x, 118, man()) + G(120, Math.min(y, ok ? 170 : 88), R(-36, -14, 72, 28, C.on) + T(0, 6, '有空嗎？', 15, C.ink)) + (ok ? hand(40, 60, at(t, 0.3)) : '');
    }],
    C11: ['看路標選對的路', choose([[10, 66, 68, 66, 'A 棟', 19], [86, 66, 68, 66, 'B 棟', 19], [162, 66, 68, 66, 'C 棟', 19]], 1, 2, T(120, 42, '要去 B305', 24, C.gold))],
    C12: ['他回頭就停住', (t, ok) => {
      const look = t > 0.45 && t < 0.86, k = ok ? Math.min(t, 0.44) + Math.max(0, t - 0.88) : Math.min(t, 0.56);
      return R(120, 14, 108, 60, '#2f6b4f') + (look ? '' : L('M132 34h50M132 52h34', '#fff', 4)) + G(204, 84, man(C.pink) + (look ? O(-3, -21, 1.8, C.ink) + O(4, -21, 1.8, C.ink) : '<path d="M-8-20a8 8 0 0 1 16 0z" fill="#33272a"/>')) + G(36 + k * 190, 116, man()) + (look ? T(204, 50, '！', 24, C.bad) : '') + hand(36, 134, ok ? !look : t < 0.62);
    }],
    C13: ['找沒人坐的位子', choose([[14, 34, 64, 90, man()], [88, 34, 64, 90, R(-16, -8, 32, 22, C.on) + R(-20, 14, 40, 8, C.on)], [162, 34, 64, 90, man(C.pink)]], 1, 2, '', 1)],
    C14: ['算出最便宜的', choose([[14, 18, 212, 36, '400 元打 5 折', 18], [14, 62, 212, 36, '260 元', 18], [14, 106, 212, 36, '2 本 480 元', 18]], 0, 1)],
    C15: ['照 1、2、3 點', inOrder([[20, 30, 52, 48, '2', 24], [94, 86, 52, 48, '1', 24], [170, 34, 52, 48, '3', 24]], [1, 0, 2], 2)],
    C16: ['盯著考卷跑去哪', (t, ok) => {
      const k = go(t, 0.25, 0.5), up = t < 0.2 || t > 0.72, y = 60, env = (x, yy, hit) => G(x, yy, (up && hit ? R(-16, -34, 32, 40, '#fff') + T(0, -16, 'A+', 15, '#c0392b') : '') + R(-30, -14, 60, 38, '#e9d9b0') + L('M-30-14L0 8 30-14', '#b08d4a', 3));
      return env(mix(60, 180, k), y - Math.sin(k * 3.14) * 24, t < 0.2 || ok) + env(mix(180, 60, k), y + Math.sin(k * 3.14) * 24, false) + hand(ok ? 184 : 64, 104, at(t, 0.64));
    }],
    C17: ['照答案連塗 3 下', (t, ok) => { const n = Math.min(3, Math.floor(lim((t - 0.15) / 0.5) * 4)), w = ok ? 1 : 2; return T(120, 38, '答案　B', 24, C.gold) + [0, 1, 2, 3].map((i) => box(12 + i * 55, 64, 50, 46, i === w && n > 2 ? '' : 'ABCD'[i], C.panel, { line: i === w && n > 2 ? (ok ? C.good : C.bad) : C.dim }) + (i === w ? `<rect x="${15 + i * 55}" y="67" width="44" height="40" rx="5" fill="#111" opacity="${n / 3}"/>` : '')).join('') + hand(42 + w * 55, 100, (t * 8) % 1 < 0.5 && t < 0.66); }],
    C18: ['讓白點留在綠色', (t, ok) => { const v = ok ? 0.5 + 0.13 * Math.sin(t * 19) : 0.5 - 0.44 * go(t, 0.1, 0.6); return O(120, 54, 34, '#fff') + O(120, 58, 14, '#5a3a28') + `<path d="M80 14h80v${(48 * (1.05 - v)).toFixed(1)}q-40 14-80 0z" fill="#e6b68c"/>` + R(30, 112, 180, 16, C.off, { r: 8 }) + R(94, 112, 58, 16, '#4f9a55', { r: 2 }) + O(30 + v * 180, 120, 11, '#fff') + (ok ? hand(204, 80, Math.cos(t * 19) > 0.5) : ''); }],
    C19: ['有教授說才照做', (t, ok) => box(22, 12, 196, 56, ok ? '教授說：舉手' : '同學說：舉手', '#eef2e6', { size: 22, ink: C.ink }) + box(60, 90, 120, 54, '舉手', t > 0.5 ? (ok ? '#2f6b3b' : '#7a3a34') : C.panel, { line: t > 0.5 ? (ok ? C.good : C.bad) : C.dim, size: 22 }) + hand(mix(210, 146, go(t, 0.1, 0.45)), 124, at(t, 0.47))],
    C20: ['圈圈套住紅點', (t, ok) => { const x = 120 + 74 * Math.sin(t * 6), y = 78 + 40 * Math.cos(t * 5), k = ok ? 0.08 : 0.42; const [mx, my] = [120 + 74 * Math.sin((t - k) * 6), 78 + 40 * Math.cos((t - k) * 5)]; return R(12, 10, 216, 140, '#eef2e6') + O(x, y, 7, '#ff3b2e') + O(mx, my, 24, 'none', ok ? '#4f9a55' : '#d9534f') + hand(mx + 4, my + 6, true); }],
    C21: ['教授還是詐騙？', (t, ok) => T(120, 40, '「恭喜中獎，先匯款」', 19) + choose([[16, 80, 98, 56, '教授', 22], [126, 80, 98, 56, '詐騙', 22]], 1, 0)(t, ok)],
    C22: ['拖到一樣的孔', carry('<path d="M44 40h44l-8 28H52z" fill="#10201b" stroke="var(--silk)" stroke-width="3"/><circle cx="174" cy="54" r="17" fill="#10201b" stroke="var(--silk)" stroke-width="3"/>', '<path d="M-22-14h44l-8 28h-28z" fill="var(--copper)"/>', [120, 128], [66, 54], [174, 54])],
    C23: ['排滿一行就清掉', (t, ok) => { const y = mix(14, 106, go(t, 0.15, 0.6)), x = ok ? 160 : 100, full = ok && t > 0.62; return R(38, 10, 164, 132, 'none', { line: C.dim }) + [0, 1, 2].map((i) => R(40 + i * 40, 104, 38, 36, full ? C.good : C.blue)).join('') + R(x, ok ? y - 2 : Math.min(y, 66), 38, 36, full ? C.good : C.on) + hand(214, 120, at(t, 0.3)); }],
    C24: ['一筆走完所有線', (t, ok) => { const P = [[50, 130], [190, 130], [190, 50], [50, 50], [50, 130], [190, 50]], n = ok ? 5 : 3, k = lim((t - 0.05) / 0.62) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i; const Q = ok ? P : [P[3], P[0], P[1], P[2]]; const x = mix(Q[i][0], Q[i + 1][0], f), y = mix(Q[i][1], Q[i + 1][1], f); return L('M50 130H190V50H50V130L190 50', C.off, 8) + L('M' + Q.slice(0, i + 1).concat([[x, y]]).map((p) => p.join(' ')).join('L'), C.on, 8) + [[50, 130], [190, 130], [190, 50], [50, 50]].map((p) => O(p[0], p[1], 10, C.panel, C.silk)).join('') + hand(x + 4, y + 4, true); }],
    C25: ['拖到指定百分比', (t, ok) => { const v = mix(0, ok ? 0.7 : 0.35, go(t, 0.15, 0.55)); return T(120, 40, '拉到 70%', 24, C.gold) + R(24, 70, 192, 24, C.off) + R(24, 70, 192 * v, 24, C.on) + O(24 + 192 * v, 82, 15, C.silk) + (t > 0.6 ? T(120, 136, ok ? '71%' : '35%', 24) : hand(28 + 192 * v, 90, t > 0.13)); }],
    C26: ['點出不一樣的', (t, ok) => { const n = ok ? 1 : 0, k = go(t, 0.1, 0.45); const pic = (x, c) => R(x, 24, 100, 112, '#eef2e6') + O(x + 28, 52, 13, '#c8553d') + R(x + 58, 40, 26, 26, c, { r: 3 }) + `<path d="M${x + 50} 88l20 32h-40z" fill="#4f8a3c"/>`; return pic(12, '#2d7f9d') + pic(128, '#c98a1e') + hand(mix(214, 160 + n * 40, k), 64, at(t, 0.47)) + (t > 0.52 ? O(156 + n * 43, 52, 20, 'none', ok ? C.good : C.bad) : ''); }],
    C27: ['等車過了再走', (t, ok) => { const car = ok ? mix(30, 330, t) : mix(-40, 120, go(t, 0, 0.55)), k = ok ? go(t, 0.5, 0.66) : go(t, 0.3, 0.46); return R(0, 50, 240, 56, '#3c4745') + G(120, mix(136, 82, k) - (ok ? go(t, 0.7, 0.8) * 50 : 0), man()) + G(car, 80, R(-30, -14, 60, 28, C.pink) + R(-14, -10, 28, 20, '#cfe3dc')) + (!ok && t > 0.55 ? T(170, 42, '叭！', 24, C.bad) : '') + hand(214, 128, at(t, ok ? 0.5 : 0.3)); }],
    C28: ['照顏色拖進籃子', carry([['#fdfdfd', '白', C.ink], ['#39424e', '深', '#fff'], ['#f0b429', '彩', C.ink]].map(([c, n, i], k) => R(12 + k * 76, 100, 64, 48, c, { line: '#6b5a48' }) + T(44 + k * 76, 132, n, 20, i)).join(''), '<path d="M-18-16l11-5q7 5 14 0l11 5 8 12-9 5-4-4v22h-26v-22l-4 4-9-5z" fill="#e0523f" stroke="#1d1206" stroke-width="2"/>', [120, 42], [196, 104], [44, 104])],
    C29: ['照時間放麵關火', (t, ok) => { const s = Math.min(t * 1.25, ok ? 0.75 : 0.38), hit = t * 1.25 >= s && t > 0.28; const sec = Math.round(s * 80); return T(62, 34, '1:00 放蛋', 20, C.gold) + box(138, 12, 86, 38, `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, '#10201b', { size: 25, ink: C.good }) + '<path d="M50 84h120l-10 56H60z" fill="var(--silk-dim)"/>' + L('M40 84h140', C.silk, 7) + (t * 1.25 > (ok ? 0.75 : 0.38) ? '<ellipse cx="110" cy="82" rx="24" ry="8" fill="#fff"/><circle cx="110" cy="80" r="7" fill="#f0a030"/>' : '') + hand(196, 116, hit && t * 1.25 < s + 0.16 && t * 1.25 >= (ok ? 0.75 : 0.38)); }],
    C30: ['用光圈找到再拍', (t, ok) => { const k = go(t, 0.1, 0.45), x = mix(50, ok ? 170 : 90, k), y = mix(110, ok ? 60 : 110, k); return R(0, 0, 240, 160, '#06120f') + O(x, y, 32, '#ffe9a8') + (ok && k > 0.6 ? G(170, 60, '<ellipse rx="8" ry="4" fill="#33272a"/><path d="M-3-3l-6-12M3-3l6-12M8 0l9 3" stroke="#33272a" stroke-width="3"/>') : '') + hand(x + 4, y + 10, at(t, 0.5)); }],
    C31: ['都睜眼才按快門', (t, ok) => { const open = ok && t > 0.42; const face = (x, shut) => O(x, 66, 27, '#f2c79e') + (shut ? L(`M${x - 15} 66h11M${x + 4} 66h11`, C.ink, 4) : O(x - 9, 66, 4, C.ink) + O(x + 9, 66, 4, C.ink)); return R(10, 20, 220, 90, at(t, 0.5, 0.08) ? '#fff' : '#8fc0d6') + face(52, false) + face(120, !open) + face(188, false) + hand(120, 134, at(t, 0.48)); }],
    C32: ['慢慢開進格子', (t, ok) => { const k = go(t, 0.05, 0.62), b = (c) => R(-10, -26, 20, 52, c, { r: 8 }) + L('M-16-14h32', C.ink, 4); return R(92, 6, 56, 66, '#4f9a55') + G(64, 40, b(C.dim)) + G(176, 40, b(C.dim)) + (ok ? G(mix(60, 120, go(t, 0.05, 0.45)), mix(126, 40, k), b(C.pink), 40 * Math.sin(k * 3.14)) : G(mix(60, 152, k), mix(126, 62, k), b(C.pink), 40 * k)); }],
    S1: ['讓兩條波形重疊', (t, ok) => { const k = go(t, 0.15, 0.6); return wave(26, 0.5, 60, C.dim, 1) + wave(mix(8, ok ? 26 : 38, k), mix(0.8, ok ? 0.5 : 0.3, k), 60, C.blue) + L('M40 128h160', C.off, 8) + O(mix(60, ok ? 130 : 190, k), 128, 10, C.on) + hand(mix(64, ok ? 134 : 194, k), 134, t < 0.62); }],
    S2: ['點蟲，別點功能', choose([[24, 40, 80, 70, bug], [136, 40, 80, 70, R(-32, -17, 64, 34, C.good) + T(0, 7, '功能', 19, '#14391c')]], 0, 1, '', 1)],
    S3: ['轉方塊接通電路', (t, ok) => { const d = ok ? go(t, 0.4, 0.55) * 90 : -90 * go(t, 0.4, 0.5) - 90 * go(t, 0.6, 0.7); const live = ok && t > 0.55; return O(18, 80, 9, C.good) + O(222, 80, 9, live ? C.gold : C.off) + [55, 185].map((x) => R(x - 28, 52, 56, 56, C.panel, { line: C.dim }) + L(`M${x - 26} 80h52`, live ? C.gold : C.dim, 9)).join('') + G(120, 80, R(-28, -28, 56, 56, C.panel, { line: C.on }) + L('M0-26v52', live ? C.gold : C.dim, 9), d) + hand(126, 90, at(t, 0.4) || (!ok && at(t, 0.6))); }],
    S4: ['對準時按下去', timing((x, hit, ok) => R(80, 118, 80, 22, C.blue) + R(80, 94, 80, 22, C.blue) + R(mix(0, 140, x), hit ? 70 : 60, 80, 22, hit ? (ok ? C.good : C.bad) : C.on), 0.57, 0.2, 205, 120)],
    S5: ['先吹最燙的那台', (t, ok) => { const h = [0.35, 0.6 + (ok && t > 0.5 ? -0.35 * go(t, 0.5, 0.8) : 0.35 * t), 0.3], n = ok ? 1 : 0, k = go(t, 0.1, 0.42); return h.map((v, i) => box(16 + i * 74, 30, 60, 92, '', C.panel, { line: v > 0.8 ? C.bad : C.dim }) + R(38 + i * 74, 112 - v * 74, 16, v * 74, v > 0.55 ? C.bad : C.blue, { r: 3 })).join('') + (t > 0.48 ? L(`M${30 + n * 74} 136q8-8 16 0t16 0`, C.silk, 4) : '') + hand(mix(205, 50 + n * 74, k), mix(145, 104, k), at(t, 0.44)); }],
    S6: ['加起來等於目標', (t, ok) => inOrder([[14, 66, 48, 60, '8'], [69, 66, 48, 60, '4'], [124, 66, 48, 60, '2'], [179, 66, 48, 60, '1']], [0, 2], 1, T(120, 42, `湊出 10　目前 ${t > 0.65 ? (ok ? 10 : 12) : t > 0.28 ? 8 : 0}`, 20))(t, ok)],
    S7: ['不晃了再放下', (t, ok) => { const drop = ok ? 0.62 : 0.24, sway = Math.sin(t * 22) * 26 * (t < 0.55 ? 1 - t / 0.55 : 0), hit = t > drop, x = hit ? 120 + (ok ? 0 : Math.sin(drop * 22) * 26 * (1 - drop / 0.55) + 26) : 120 + sway; return L(`M120 8L${hit ? 120 : x} 52`, C.dim, 6) + R(84, 128, 72, 16, 'none', { line: C.silk, dash: 1 }) + R(x - 18, hit ? mix(54, 108, go(t, drop, drop + 0.15)) : 54, 36, 24, hit ? (ok ? C.good : C.bad) : C.on) + hand(200, 100, at(t, drop)); }],
    S8: ['記住亮燈再點回來', (t, ok) => { const lit = [0, 4, 8], n = ok ? 3 : 2, hits = [0, 4, ok ? 8 : 5], step = lim((t - 0.42) / 0.45) * 3; return Array.from({ length: 9 }, (_, i) => { const got = hits.indexOf(i), on = t < 0.32 ? lit.includes(i) : got >= 0 && step > got + 0.6; return O(70 + (i % 3) * 50, 32 + Math.floor(i / 3) * 46, 17, on ? (t >= 0.32 && got >= n ? C.bad : C.gold) : C.off, C.dim); }).join('') + (t > 0.4 ? (() => { const i = Math.min(2, Math.floor(step)), q = hits[i]; return hand(74 + (q % 3) * 50, 40 + Math.floor(q / 3) * 46, step % 1 > 0.6); })() : ''); }],
    S9: ['一直點，別停', (t, ok) => { const v = ok ? 0.55 + t * 0.45 : t < 0.4 ? 0.55 + t * 0.6 : 0.79 - (t - 0.4) * 0.9; return R(20, 44, 200, 28, C.off, { r: 14 }) + R(20, 44, 200 * lim(v), 28, ok ? C.good : t < 0.4 ? C.good : C.bad, { r: 14 }) + T(120, 34, `${Math.floor(lim(v) * 100)}%`, 20) + hand(125, 104, (ok || t < 0.4) && (t * 9) % 1 < 0.5); }],
    S10: ['往哪倒，按另一邊', (t, ok) => { const d = ok ? 28 * go(t, 0, 0.35) * (1 - go(t, 0.42, 0.7)) : 22 * go(t, 0, 0.35) + 50 * go(t, 0.42, 0.7), n = ok ? 0 : 1; return G(120, 112, R(-26, -62, 52, 48, C.blue) + T(0, -32, '儀', 22, C.ink) + L('M-34-12h68', C.silk, 6), d) + box(14, 122, 54, 30, '←', C.panel) + box(172, 122, 54, 30, '→', C.panel) + hand(n ? 200 : 42, 138, t > 0.4 && t < 0.62); }],
    B1: ['按住，到紅線放開', (t, ok) => { const v = Math.min(ok ? 0.62 : 0.95, t * 1.15); return glass(100, 30, v, C.blue) + L('M92 57h50', '#ff6b5e', 4) + hand(185, 110, ok ? v < 0.62 : v < 0.95); }],
    B2: ['找到一樣的細胞', (t, ok) => { const k = go(t, 0.12, 0.45), x = ok ? 168 : 100, y = ok ? 60 : 108; return box(10, 30, 56, 60, '', C.panel) + G(38, 60, cell(16) + L('M-16-14l-7-7M16-14l7-7', C.pink, 4)) + O(150, 80, 70, C.off, C.dim) + G(168, 58, cell(14) + L('M-14-12l-6-6M14-12l6-6', C.pink, 4)) + G(110, 96, cell(16, C.blue)) + G(170, 112, cell(12, C.gold)) + hand(mix(210, x + 6, k), mix(140, y + 4, k), at(t, 0.47)); }],
    B3: ['往鳥多的地方拍', (t, ok) => { const c = ok ? [70, 76] : [184, 90], fly = ok ? go(t, 0.5, 0.85) * 110 : 0; return R(8, 20, 224, 126, '#24402a') + [[48, 60], [84, 58], [58, 96], [92, 92]].map(([x, y], i) => G(x + (i % 2 ? fly : -fly), y - fly, bird)).join('') + (t > 0.47 ? O(c[0], c[1], 14 + go(t, 0.47, 0.75) * 40, 'none', C.gold) : '') + hand(c[0], c[1], at(t, 0.45)); }],
    B4: ['記住有幾個細胞', (t, ok) => { const show = t < 0.36; return (show ? [[60, 44], [98, 66], [140, 40], [176, 62], [120, 92]].map(([x, y]) => G(x, y, cell(12))).join('') : T(120, 66, '？', 44)) + choose([[30, 108, 50, 38, '3'], [95, 108, 50, 38, '5'], [160, 108, 50, 38, '8']], 1, 2)(show ? 0 : (t - 0.36) / 0.64 + 0.1, ok); }],
    B5: ['對面要一樣重', carry((t, ok) => O(150, 80, 62, C.off, C.dim) + O(150, 36, 14, C.on) + T(150, 42, '5', 16, C.ink) + O(150, 124, 14, 'none', C.silk) + O(194, 80, 14, 'none', C.silk) + O(106, 80, 14, 'none', C.dim), O(0, 0, 14, C.on) + T(0, 6, '5', 16, C.ink), [36, 80], [150, 124], [194, 80])],
    B6: ['照配方滴顏色', (t, ok) => T(120, 26, '紅 1　藍 1', 20) + inOrder([[20, 40, 58, 40, '紅'], [91, 40, 58, 40, '黃'], [162, 40, 58, 40, '藍']], [0, 2], 1)(t, ok) + R(94, 96, 52, 52, 'none', { line: C.silk }) + R(98, 118, 44, 27, t < 0.35 ? C.off : t < 0.7 ? '#d9534f' : ok ? '#8a5bd0' : '#e89a3c', { r: 3 })],
    B7: ['拖著小鼠找起司', (t, ok) => { const p = ok ? [[30, 30], [30, 120], [120, 120], [120, 60], [205, 60]] : [[30, 30], [30, 120], [120, 120], [120, 140], [120, 140]], k = lim(t / 0.75) * 4, i = Math.min(3, Math.floor(k)), f = k - i; const x = mix(p[i][0], p[i + 1][0], f), y = mix(p[i][1], p[i + 1][1], f); return L('M55 12v84h40v-60h100M8 144h150v-56h70', C.dim, 6) + `<path d="M196 72l28-14v14z" fill="${C.gold}"/>` + G(x, Math.min(y, 126), `<ellipse rx="13" ry="9" fill="${C.silk}"/>` + O(9, -7, 5, C.silk) + L('M-13 2q-9 6-14-2', C.silk, 3)) + hand(x + 6, Math.min(y, 126) + 8, true); }],
    B8: ['滑過枯葉剪掉', (t, ok) => { const k = go(t, 0.25, 0.6), y = ok ? 56 : 104, leaf = (c) => `<path d="M0 0q16-22 40-10q-12 24-40 10z" fill="${c}"/>`; const cut = t > 0.5; return L('M110 150V20', '#4f7a43', 7) + G(112, 104 + (!ok && cut ? 40 * go(t, 0.5, 0.8) : 0), leaf(C.good)) + G(112, 56 + (ok && cut ? 90 * go(t, 0.5, 0.9) : 0), leaf('#a9713a')) + `<g transform="translate(110 88) scale(-1 1)">${leaf(C.good)}</g>` + hand(mix(100, 190, k), y - 4 + k * 10, t > 0.22 && t < 0.62); }],
    B9: ['帶白血球追細菌', (t, ok) => { const k = go(t, 0.05, 0.6), x = ok ? mix(40, 178, k) : mix(40, 70, k), y = ok ? mix(110, 58, k) : mix(110, 130, k), gone = ok && t > 0.56; return R(8, 14, 224, 134, '#4a2330') + (gone ? '' : G(180 + Math.sin(t * 20) * 3, 56, R(-14, -7, 28, 14, C.good, { r: 7 }))) + G(x, y, O(0, 0, 21, C.silk) + O(-4, 0, 9, '#8f7bd6')) + hand(x + 6, y + 6, true); }],
    B10: ['翻出一樣的兩張', (t, ok) => { const items = [0, 1, 2].map((i) => 20 + i * 70), open = ok ? [0, 2] : [0, 1], n = t > 0.55 ? 2 : t > 0.25 ? 1 : 0, col = [C.pink, C.blue, C.pink]; const i = n ? open[Math.min(1, n)] : open[0]; return items.map((x, q) => box(x, 42, 60, 76, '', open.slice(0, n).includes(q) ? C.silk : C.panel) + (open.slice(0, n).includes(q) ? O(x + 30, 80, 17, col[q]) : T(x + 30, 88, '？', 24, C.dim))).join('') + hand(items[t < 0.35 ? open[0] : i] + 36, 100, at(t, 0.22) || at(t, 0.52)); }],
    M1: ['找出加錯的合計', choose([[132, 26, 84, 36, '= 30', 20], [132, 72, 84, 36, '= 55', 20]], 1, 0, T(70, 52, '10＋20', 22) + T(70, 98, '20＋25', 22))],
    M2: ['數到 10 秒按停', (t, ok) => { const n = ok ? 10 : 6, v = Math.min(n, Math.floor(t * 16)); return O(120, 66, 44, C.silk) + T(120, 78, v < 4 ? v : t > 0.66 ? (ok ? '10.0' : '6.2') : '？', 30, t > 0.66 ? (ok ? '#2f6b3b' : '#a33a30') : C.ink) + box(80, 120, 80, 34, '停', C.on, { ink: C.ink }) + hand(130, 142, at(t, ok ? 0.64 : 0.42)); }],
    M3: ['一樣的數字才能併', (t, ok) => { const k = go(t, 0.2, 0.55), x = ok ? 40 : 40, done = ok && t > 0.55; const tx = ok ? mix(64, 120, k) : mix(64, 120, k) - (t > 0.55 ? 46 * go(t, 0.55, 0.7) : 0); return box(92, 48, 56, 56, '', C.panel) + box(92, 48, 56, 56, ok ? (done ? '16' : '8') : '4', done ? '#2f6b3b' : C.panel, { size: 26, line: C.dim }) + (done ? '' : G(tx - (1 - k) * 20, 76, R(-28, -28, 56, 56, C.on) + T(0, 9, '8', 26, C.ink))) + (t < 0.7 ? hand(tx - (1 - k) * 20 + 6, 88, t > 0.16 && t < 0.56) : '') + (x ? '' : ''); }],
    M4: ['選發票湊到總額', (t, ok) => inOrder([[12, 62, 66, 60, '60'], [87, 62, 66, 60, '50'], [162, 62, 66, 60, '40']], [0, 2], 1, T(120, 42, `目標 100　目前 ${t > 0.65 ? (ok ? 100 : 110) : t > 0.28 ? 60 : 0}`, 20))(t, ok)],
    M5: ['聽到的詞就點', choose([[14, 76, 66, 50, '對焦'], [87, 76, 66, 50, '賦能'], [160, 76, 66, 50, '閉環']], 1, 2, R(40, 12, 160, 42, C.silk, { r: 14 }) + T(120, 40, '「我們要賦能」', 18, C.ink))],
    M6: ['往後拉，停在客戶前', (t, ok) => { const pull = go(t, 0.05, 0.3), sl = go(t, 0.34, 0.7), x = 60 - pull * (ok ? 34 : 46) + sl * (ok ? 144 : 230); return R(8, 66, 224, 40, C.off) + R(150, 62, 48, 48, 'none', { line: C.good, dash: 1 }) + G(212, 58, man(C.pink)) + (x < 250 ? R(x - 18, 76, 36, 22, C.silk) : '') + (t < 0.36 ? hand(x + 4, 98, true) : ''); }],
    M7: ['讓線穿過點中間', (t, ok) => { const k = go(t, 0.2, 0.58); return [[40, 118], [66, 96], [92, 104], [120, 78], [150, 74], [178, 52], [204, 50]].map(([x, y]) => O(x, y, 5, C.blue)).join('') + L(`M25 ${mix(60, ok ? 122 : 40, k)}L215 ${ok ? 42 : 110}`, C.on, 5) + O(25, mix(60, ok ? 122 : 40, k), 10, C.on) + hand(32, mix(60, ok ? 122 : 40, k) + 8, t > 0.16 && t < 0.62); }],
    M8: ['進框就蓋，未簽名別蓋', (t, ok) => { const x = mix(20, 120, go(t, 0, 0.45)) + go(t, 0.7, 1) * 110, s = t > 0.5; return R(8, 112, 224, 12, C.off) + R(84, 34, 72, 80, 'none', { line: C.silk, dash: 1 }) + G(x, 74, R(-28, -34, 56, 68, C.silk) + T(0, -10, ok ? '已簽名' : '未簽名', 14, ok ? C.ink : '#a33a30') + (s ? G(0, 14, O(0, 0, 13, 'none', '#c0392b') + T(0, 5, '准', 14, '#c0392b')) : '')) + hand(200, 60, at(t, 0.48)); }],
    M9: ['把會議塞進空格', carry(R(120, 20, 100, 30, C.off) + R(120, 54, 100, 40, 'none', { line: C.silk, dash: 1 }) + R(120, 98, 100, 44, C.off) + T(170, 41, '上課', 16, C.dim) + T(170, 126, '口試', 16, C.dim), R(-46, -18, 92, 36, C.on) + T(0, 6, '開會', 18, C.ink), [56, 90], [170, 74], [170, 100])],
    M10: ['照高低猜出底價', (t, ok) => { const b = ok ? 18 : 25, second = t > 0.45; return R(40, 14, 160, 40, C.silk, { r: 14 }) + T(120, 41, second ? (t > 0.7 ? (ok ? '「成交！」' : '「更高了⋯」') : '⋯⋯') : '「20 太高」', 19, C.ink) + box(80, 72, 80, 54, second ? b : 20, C.on, { ink: C.ink, size: 30 }) + hand(ok ? 60 : 184, 112, at(t, 0.42)); }],
    H1: ['找出索書號那本', choose([[24, 48, 42, 90, '713', 17], [72, 48, 42, 90, '731', 17], [120, 48, 42, 90, '317', 17], [168, 48, 42, 90, '371', 17]], 1, 0, T(120, 32, '找 731', 22, C.gold))],
    H2: ['接重點，躲開「嗯」', (t, ok) => { const y = mix(14, 116, go(t, 0, 0.62)), w = ok ? '重點' : '嗯'; const x = mix(60, 150, go(t, 0.1, 0.45)); return (t < 0.62 ? G(150, y, R(-26, -14, 52, 28, ok ? C.silk : '#5d6a68', { r: 14 }) + T(0, 6, w, 17, ok ? C.ink : C.silk)) : '') + `<path d="M${x - 32} 112h64l-9 30h-46z" fill="${t > 0.62 ? (ok ? C.good : C.bad) : C.on}"/>`; }],
    H3: ['點兩塊交換位置', (t, ok) => { const items = ok ? ['下', '上'] : ['上', '下'], k = go(t, 0.55, 0.75); const y = [48, 108]; return [0, 1].map((i) => { const yy = mix(y[i], y[1 - i], k); return G(120, yy, R(-60, -28, 120, 56, C.silk, { line: C.dim }) + T(0, 8, items[i] + '半頁', 22, C.ink)); }).join('') + hand(150, t < 0.4 ? 60 : 118, at(t, 0.25) || at(t, 0.48)); }],
    H4: ['從紅點沿線描', (t, ok) => { const k = go(t, 0.1, 0.72), x = mix(50, 190, k), y = ok ? 84 : 84 - Math.max(0, k - 0.35) * 100; return L('M50 84h140', C.off, 26) + L(ok ? `M50 84H${x}` : k < 0.35 ? `M50 84H${x}` : `M50 84H99L${x} ${y}`, ok || k < 0.35 ? C.silk : C.bad, 13) + O(50, 84, 9, '#ff6b5e') + hand(x + 4, y + 4, true); }],
    H5: ['字碰到線就按', timing((x, hit, ok) => L('M20 104h200', C.on, 5) + [70, 120, 170].map((q) => box(q - 22, 116, 44, 34, '', q === 120 && hit ? (ok ? C.good : C.bad) : C.panel)).join('') + T(120, 16 + x * 110, '字', 28, C.gold), 0.86, 0.4, 126, 138)],
    H6: ['早的排在上面', (t, ok) => { const k = go(t, 0.25, 0.58), a = ok ? ['1945', '1895'] : ['1895', '1945']; return [0, 1].map((i) => G(120, i ? mix(112, 52, k) : mix(52, 112, k), R(-64, -25, 128, 50, i ? C.on : C.panel, { line: C.dim }) + T(0, 8, a[i] + ' 年', 21, i ? C.ink : C.silk))).join('') + hand(160, mix(118, 58, k), t > 0.22 && t < 0.62); }],
    H7: ['主角進框才拍', (t, ok) => { const x = mix(10, 120, go(t, 0, 0.5)), hat = '<path d="M-17-24h34l-17-15z" fill="var(--progress)"/>'; return R(76, 26, 88, 100, t > 0.52 && t < 0.62 ? '#fff' : 'none', { line: C.silk, dash: 1 }) + G(x, 98, man(ok ? C.on : C.dim) + (ok ? hat : '')) + (ok ? '' : G(214, 98, man(C.on) + hat)) + hand(200, 142, at(t, 0.5)); }],
    H8: ['看表情選回應', choose([[16, 96, 98, 44, '遞衛生紙', 17], [126, 96, 98, 44, '哈哈哈', 17]], 0, 1, O(120, 46, 32, '#f2c79e') + O(109, 42, 3, C.ink) + O(131, 42, 3, C.ink) + L('M109 62q11-9 22 0', C.ink, 3) + `<path d="M134 48q6 9 0 12q-6-3 0-12z" fill="${'#59b8dc'}"/>`)],
    H9: ['兩塊配成一個字', (t, ok) => inOrder([[14, 70, 62, 62, '木', 30], [89, 70, 62, 62, '木', 30], [164, 70, 62, 62, '口', 30]], [0, 1], 2, T(120, 50, t > 0.72 ? (ok ? '林' : '？') : '　', 40, ok ? C.gold : C.bad))(t, ok)],
    H10: ['把畫轉正再釘', carry(L('M20 24h200', C.dim, 3), R(-54, -38, 108, 76, C.on) + R(-45, -29, 90, 58, '#cfe3dc') + '<path d="M-45 29l30-34 22 22 14-12 24 24z" fill="#4f7a43"/>', [120, 88, -18], [120, 88, 0], [120, 88, 12])]
  };

  const ACT = 1.7; // 一次示範幾秒，一對一錯合起來約 3.4 秒
  const badge = (t, ok) => (t < 0.66 ? '' : `<g transform="translate(258 80) scale(${0.7 + 0.3 * go(t, 0.66, 0.74)})"><circle r="22" fill="${ok ? '#3fae5a' : '#d9534f'}"/><path d="${ok ? 'M-10 1l7 8 13-16' : 'M-8-8l16 16M8-8l-16 16'}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  const draw = (id, t, ok) => LIST[id][1](t, ok) + badge(t, ok);
  const single = (id) => id === 'C6'; // 沒有評價的只示範一次

  function play(root, id) {
    root.innerHTML = '<svg viewBox="0 0 284 168" aria-hidden="true"></svg>';
    const svg = root.firstElementChild;
    if (globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { // 減少動態：對和錯並排，不播放
      svg.setAttribute('viewBox', single(id) ? '0 0 284 168' : '0 0 574 168');
      svg.innerHTML = draw(id, 0.76, true) + (single(id) ? '' : `<g transform="translate(290 0)">${draw(id, 0.76, false)}</g>`);
      return () => {};
    }
    const from = performance.now();
    let raf = 0;
    const step = (now) => {
      if (!svg.isConnected) return;
      const t = Math.max(0, now - from) / 1000 / ACT;
      const ok = single(id) || Math.floor(t) % 2 === 0;
      svg.innerHTML = draw(id, t % 1, ok);
      svg.dataset.act = ok ? 'right' : 'wrong';
      raf = requestAnimationFrame(step);
    };
    step(from);
    return () => cancelAnimationFrame(raf);
  }
  return { play, draw, how: (id) => LIST[id][0], list: LIST };
})();
