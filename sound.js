/* 音效：全部用 Web Audio API 即時合成，沒有外部音檔，也沒有背景音樂。
 * 聲音只是輔助，任何一步失敗都安靜略過，遊戲照常進行。
 *
 *   GS_SOUND.play(id, n)   播一個音效。n 是音調升高幾階，連續成功時用
 *   GS_SOUND.cue(id)       同一瞬間有好幾件事時，只播最重要的那一個
 *   GS_SOUND.ring() / spin(ms) / stop()   會持續的聲音：來電、轉盤、停下
 *
 * 瀏覽器要使用者先點過畫面才能出聲，所以第一次點擊或按鍵時才啟動。 */
globalThis.GS_SOUND = (function () {
  'use strict';
  const KEY = 'grad-sim-sound';
  const VOLUME = 0.32;

  let muted = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) { /* 存不了就算了 */ }

  let ctx = null;
  let master = null;
  let noise = null;
  let played = 0; // 真的發出聲音的次數，檢查靜音時用
  const live = {}; // 每種音效正在響的那一個，再播時先收掉，連點才不會越疊越大聲
  const buttons = [];

  function start() {
    if (muted) return;
    try {
      if (!ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        const limit = ctx.createDynamicsCompressor(); // 幾個聲音撞在一起時壓住音量
        limit.threshold.value = -20;
        limit.ratio.value = 12;
        master = ctx.createGain();
        master.gain.value = VOLUME;
        master.connect(limit);
        limit.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    } catch (e) { ctx = null; }
  }

  /* ---------------- 三種基本材料 ---------------- */
  // 每個音：t 幾秒後開始、d 多長、v 音量
  function env(out, t, d, v, soft) {
    const g = ctx.createGain();
    const at = ctx.currentTime + t;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), at + (soft ? d * 0.35 : 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    g.connect(out);
    return [g, at];
  }
  function tone(out, f, t, d, v, type, to, soft) {
    const [g, at] = env(out, t, d, v, soft);
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + d);
    o.connect(g);
    o.start(at);
    o.stop(at + d + 0.02);
  }
  function hiss(out, f, t, d, v, to, q) {
    const [g, at] = env(out, t, d, v);
    const s = ctx.createBufferSource();
    const b = ctx.createBiquadFilter();
    b.type = 'bandpass';
    b.Q.value = q || 1;
    b.frequency.setValueAtTime(f, at);
    if (to) b.frequency.exponentialRampToValueAtTime(to, at + d);
    s.buffer = noise;
    s.loop = true;
    s.connect(b);
    b.connect(g);
    s.start(at, Math.random() * 0.3);
    s.stop(at + d + 0.02);
  }

  /* ---------------- 音效清單。up 是音調倍率 ---------------- */
  const SOUNDS = {
    click: (o) => tone(o, 660, 0, 0.05, 0.25, 'triangle'),
    select: (o) => { tone(o, 520, 0, 0.06, 0.25, 'triangle'); tone(o, 780, 0.04, 0.08, 0.22, 'triangle'); },
    deny: (o) => { tone(o, 190, 0, 0.09, 0.3, 'triangle'); tone(o, 160, 0.09, 0.11, 0.26, 'triangle'); },
    page: (o) => { hiss(o, 900, 0, 0.17, 0.5, 3600, 0.8); hiss(o, 2600, 0.13, 0.09, 0.28, 1200, 1.2); },
    popup: (o) => { tone(o, 587, 0, 0.1, 0.26, 'triangle'); tone(o, 880, 0.09, 0.2, 0.24, 'triangle'); },
    up: (o) => { tone(o, 523, 0, 0.09, 0.22); tone(o, 659, 0.07, 0.15, 0.22); },
    down: (o) => { tone(o, 440, 0, 0.1, 0.22); tone(o, 349, 0.08, 0.17, 0.2); },
    money: (o) => { tone(o, 1319, 0, 0.06, 0.16, 'square'); tone(o, 1760, 0.06, 0.2, 0.13, 'square'); },
    good: (o) => [523, 659, 784].forEach((f, i) => tone(o, f, i * 0.08, 0.2, 0.22, 'triangle')),
    bad: (o) => [392, 330, 294].forEach((f, i) => tone(o, f, i * 0.1, 0.2, 0.2, 'triangle')),
    exam: (o) => { hiss(o, 3200, 0, 0.1, 0.35, 1500, 2); tone(o, 494, 0.1, 0.12, 0.2, 'triangle'); tone(o, 494, 0.24, 0.18, 0.2, 'triangle'); },
    offer: (o) => [659, 784, 988, 1319].forEach((f, i) => tone(o, f, i * 0.07, 0.22, 0.2, 'triangle')),
    reject: (o) => { hiss(o, 1400, 0, 0.12, 0.3, 600, 1); tone(o, 330, 0.12, 0.13, 0.18); tone(o, 277, 0.24, 0.22, 0.17); },
    graduate: (o) => [[523, 0], [659, 0.08], [784, 0.16], [1047, 0.25]].forEach(([f, t]) => { tone(o, f, t, 0.24, 0.22, 'triangle'); tone(o, f / 2, t, 0.2, 0.12); }),
    overtime: (o) => { tone(o, 440, 0, 0.16, 0.2, 'triangle'); tone(o, 415, 0.15, 0.32, 0.2, 'triangle', 370); },
    soft: (o) => { tone(o, 330, 0, 0.45, 0.1, 'sine', 0, true); tone(o, 494, 0.02, 0.46, 0.07, 'sine', 0, true); },
    stop: (o) => { tone(o, 784, 0, 0.09, 0.26, 'triangle'); tone(o, 1175, 0.08, 0.3, 0.22, 'triangle'); },
    tick: (o) => hiss(o, 2400, 0, 0.03, 0.4, 1600, 3),
    jackpot(o) { // 頭獎：最華麗，約 2 秒
      const s = [523, 659, 784, 1047, 1319, 1568];
      s.forEach((f, i) => tone(o, f, i * 0.09, 0.3, 0.2, 'triangle'));
      [523, 659, 784, 1047].forEach((f) => tone(o, f, 0.62, 1.3, 0.12, 'triangle'));
      for (let i = 0; i < 12; i++) tone(o, 1568 + (i * 397) % 1600, 0.6 + i * 0.09, 0.16, 0.07);
      hiss(o, 5000, 0.6, 0.9, 0.12, 2500, 0.6);
    }
  };

  /* ---------------- 播放 ---------------- */
  function cut(id) {
    const g = live[id];
    if (!g || !ctx) return;
    delete live[id];
    try {
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
      setTimeout(() => g.disconnect(), 120);
    } catch (e) { /* 已經停了 */ }
  }
  const UI = ['click', 'select', 'deny', 'page'];
  function play(id, n) {
    if (muted || document.hidden || !SOUNDS[id]) return;
    start();
    if (!ctx || ctx.state === 'closed') return;
    try {
      const slot = UI.includes(id) ? 'ui' : id;
      cut(slot);
      const out = ctx.createGain();
      out.gain.value = 1;
      out.connect(master);
      live[slot] = out;
      SOUNDS[id](out, Math.pow(2, Math.min(12, n || 0) / 12));
      played += 1;
      setTimeout(() => { if (live[slot] === out) delete live[slot]; out.disconnect(); }, 2600);
    } catch (e) { /* 發不出聲音就算了 */ }
  }

  // 越前面越重要
  const ORDER = ['jackpot', 'graduate', 'offer', 'reject', 'overtime', 'exam', 'soft', 'good', 'bad', 'popup', 'money', 'up', 'down'];
  let waiting = [];
  function cue(id) {
    waiting.push(id);
    if (waiting.length > 1) return;
    setTimeout(() => {
      const top = ORDER.find((x) => waiting.includes(x));
      waiting = [];
      if (top) play(top);
    }, 140); // 讓前面的點擊聲先過去
  }

  /* ---------------- 會持續的聲音 ---------------- */
  let timers = [];
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    cut('ring');
  }
  // 來電最多響 3 次
  SOUNDS.ring = (o) => [0, 0.14, 0.28, 0.42].forEach((t, i) => tone(o, i % 2 ? 988 : 784, t, 0.13, 0.2, 'triangle'));
  function ring() {
    stop();
    for (let i = 0; i < 3; i++) timers.push(setTimeout(() => play('ring'), 150 + i * 1500));
  }
  // 轉盤：一格一格過去，越來越慢
  function spin(ms) {
    stop();
    for (let i = 1, t = 0; t < ms - 120; i++) {
      timers.push(setTimeout(() => play('tick'), t));
      const p = t / ms;
      t += 55 + 260 * p * p * p;
    }
  }

  /* ---------------- 靜音 ---------------- */
  const ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M4 12h6l8-7v22l-8-7H4z"/>';
  function draw() {
    for (const b of buttons) {
      b.innerHTML = ICON + (muted
        ? '<path d="M22 12l7 8M29 12l-7 8" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/></svg>'
        : '<path d="M22 11q4 5 0 10M25.500 7.500q7 8.500 0 17" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" fill="none"/></svg>');
      b.setAttribute('aria-pressed', String(muted));
      b.setAttribute('aria-label', '靜音');
      b.title = muted ? '開啟聲音（M）' : '靜音（M）';
    }
  }
  function toggle() {
    muted = !muted;
    try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) { /* 存不了就算了 */ }
    if (muted) {
      stop();
      Object.keys(live).forEach(cut);
      if (ctx) ctx.suspend().catch(() => {});
    } else {
      start();
      play('select');
    }
    draw();
  }
  function addButton(b) {
    buttons.push(b);
    b.onclick = toggle;
    draw();
  }

  /* ---------------- 接到畫面 ---------------- */
  if (globalThis.document) {
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, start, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stop();
        Object.keys(live).forEach(cut);
        if (ctx) ctx.suspend().catch(() => {});
      } else if (ctx && !muted) ctx.resume().catch(() => {});
    });
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'm' || e.key === 'M') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA/.test(e.target.tagName)) toggle();
    });
    // 一般按鈕的聲音。自己有聲音的按鈕加 data-quiet
    const PICKS = '.option, .pick, .slot, .act, .origin, .gender, .mode, .door, .fields button, .job, [data-pick]';
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('button');
      if (!b || buttons.includes(b) || b.closest('[data-quiet]')) return;
      if (b.id === 'go' || b.id === 'm-go' || b.id === 'skip') play('page');
      else if (!b.closest('.gentle')) play(b.matches(PICKS) ? 'select' : 'click');
    }, true);
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest && e.target.closest('button');
      if (b && b.disabled) play('deny');
    }, true);
  }

  return {
    play, cue, ring, spin, stop, toggle, addButton, tone, hiss,
    add: (list) => Object.assign(SOUNDS, list), // 小遊戲各自的聲音
    isMuted: () => muted, count: () => played, state: () => (ctx ? ctx.state : 'none')
  };
})();
