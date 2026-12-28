/* 本月狀況的卡片、打王登場、印章和撒花。只負責畫，不碰遊戲數值。 */
globalThis.GS_SHOW = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const SOUND = globalThis.GS_SOUND;
  const SCENES = globalThis.GS_SCENES;
  const { icon } = globalThis.GS_ICONS;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  SOUND.add({
    'boss-in': (o) => [110, 110, 165].forEach((f, i) => SOUND.tone(o, f, i * 0.28, 0.24, 0.24, 'sawtooth')),
    'boss-stamp': (o) => { SOUND.tone(o, 130, 0, 0.16, 0.4, 'triangle', 60); SOUND.hiss(o, 500, 0, 0.09, 0.4, 200, 1); [523, 659, 784].forEach((f, i) => SOUND.tone(o, f, 0.25 + i * 0.1, 0.24, 0.2, 'triangle')); }
  });

  // 每張卡的圖，48×48 的線條。c 是主色的線，淺色的線是 s
  const ART = {
    library: ['M8 40V14h14v26M26 40V14h14v26', 'M8 20h14M26 20h14M5 40h38'], profAway: ['M6 30l36-16-10 24-8-9z', 'M24 29l18-15'], profHappy: ['M24 6a18 18 0 1 0 .1 0', 'M15 26q9 12 18 0M17 18v2M31 18v2'],
    payRise: ['M10 26a14 9 0 1 0 28 0 14 9 0 1 0-28 0', 'M24 16V4M18 9l6-6 6 6'], sunny: ['M24 15a9 9 0 1 0 .1 0', 'M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3 3M35 35l3 3M10 38l3-3M35 13l3-3'], pillow: ['M8 16q16-6 32 0 4 9 0 18-16 5-32 0-4-9 0-18z', 'M18 24h12'],
    quiet: ['M10 42V12h28v30', 'M20 42V28h8v14M16 18h4M28 18h4'], holiday: ['M6 14h36v28H6z', 'M6 22h36M15 8v8M33 8v8M18 32l5 4 8-8'], peer: ['M15 10a6 6 0 1 0 .1 0M33 10a6 6 0 1 0 .1 0', 'M5 40q0-14 10-14t9 9q0-9 9-9t10 14'],
    idea: ['M24 6a13 13 0 0 0-6 24v5h12v-5a13 13 0 0 0-6-24z', 'M19 41h10'], mentor: ['M8 8h32v22H8z', 'M14 24l7-7 6 5 8-9M24 30v10M16 42h16'], cold: ['M24 5v38M8 14l32 20M40 14L8 34', 'M19 8l5 5 5-5M19 40l5-5 5 5'],
    sale: ['M10 16h28l3 26H7z', 'M17 20v-6a7 7 0 0 1 14 0v6'], coffee: ['M10 16h22v14a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z', 'M32 19h6v9h-6M16 6v5M24 6v5'], deadline: ['M24 8a17 17 0 1 0 .1 0', 'M24 15v11l8 5M18 3h12'],
    netDown: ['M6 19q18-16 36 0M13 27q11-9 22 0', 'M24 36v.1M9 41L39 7'], profFree: ['M6 14h36v28H6z', 'M6 22h36M15 8v8M33 8v8M14 29h4M22 29h4M30 29h4M14 36h4M22 36h4'], drill: ['M6 16h24v14H6zM30 20h12v6H30z', 'M12 30v12h8V30'],
    typhoon: ['M24 24a5 5 0 1 0 .1 0', 'M24 6q16 0 16 16M24 42Q8 42 8 26M42 30q-6 12-18 10M6 18q6-12 18-10'], rain: ['M12 26a8 8 0 0 1 2-16 11 11 0 0 1 21 3 7 7 0 0 1 0 13z', 'M14 33l-3 8M24 33l-3 8M34 33l-3 8'], fair: ['M6 20h36v22H6z', 'M6 20L24 6l18 14M18 42V30h12v12'],
    review: ['M10 6h20l8 8v28H10z', 'M16 20h16M16 27h16M16 34h9'], supper: ['M8 24h32q-2 16-16 16T8 24z', 'M16 8q-4 5 0 10M25 8q-4 5 0 10M34 8q-4 5 0 10'], busyShop: ['M6 18l4-10h28l4 10z', 'M9 18v24h30V18M18 42V28h12v14'],
    allergy: ['M8 22h32v20H8z', 'M16 22q2-16 8-8 8-8 8 8'], elevator: ['M10 6h28v36H10z', 'M24 6v36M15 20l3-4 3 4M27 24l3 4 3-4'], cleaning: ['M26 4L18 26', 'M10 26h18l4 16H6z'],
    aircon: ['M5 10h38v14H5z', 'M12 19h24M14 30l4 10M34 30l-4 10'], printer: ['M8 18h32v16H8z', 'M14 18V6h20v12M14 28h20v14H14z'], forms: ['M12 5h24v38l-6-4-6 4-6-4-6 4z', 'M18 15h12M18 23h12M18 31h7'],
    s_server: ['M8 6h32v10H8zM8 19h32v10H8zM8 32h32v10H8z', 'M14 11h.1M14 24h.1M14 37h.1M26 11h8M26 24h8M26 37h8'], s_parts: ['M14 14h20v20H14z', 'M19 14V6M29 14V6M19 42v-8M29 42v-8M14 19H6M14 29H6M42 19h-8M42 29h-8'], s_queue: ['M24 6a18 18 0 1 0 .1 0', 'M31 12q-12 4-9 16 4 6 12 4'], s_update: ['M40 14v10H30', 'M39 23A16 16 0 1 0 40 30'], s_semicolon: ['M24 13a4 4 0 1 0 .1 0', 'M25 30q0 8-6 11M22 30h5'],
    b_cells: ['M24 6a18 18 0 1 0 .1 0', 'M18 18a4 4 0 1 0 .1 0M31 22a3 3 0 1 0 .1 0M22 32a3 3 0 1 0 .1 0'], b_freezer: ['M12 5h24v38H12z', 'M12 19h24M17 10v5M17 24v8'], b_mouse: ['M12 30q0-14 14-14t14 14v4H12z', 'M16 14a4 4 0 1 0 .1 0M12 34Q4 34 4 26M34 26h.1'], b_customs: ['M6 16l18-9 18 9v20l-18 8-18-8z', 'M6 16l18 8 18-8M24 24v20'], b_mold: ['M5 24a19 11 0 1 0 38 0 19 11 0 1 0-38 0', 'M16 22h.1M22 28h.1M29 21h.1M34 27h.1M23 18h.1'],
    m_survey: ['M10 8h28v36H10z', 'M18 4h12v8H18zM16 20l3 3 5-6M16 32l3 3 5-6M29 21h5M29 33h5'], m_talk: ['M20 5h8v18h-8z', 'M13 18q0 13 11 13t11-13M24 31v11M16 42h16'], m_case: ['M14 6h20v10q0 12-10 12T14 16z', 'M14 10H7q0 10 9 10M34 10h7q0 10-9 10M24 28v8M16 42h16'], m_report: ['M7 42V28h8v14M20 42V18h8v24M33 42V8h8v34', 'M4 42h40'], m_silence: ['M6 8h36v24H22l-9 9v-9H6z', 'M16 20h.1M24 20h.1M32 20h.1'],
    h_archive: ['M6 16h36v26H6z', 'M6 16l4-9h28l4 9M18 26h12'], h_talker: ['M5 8h26v18H17l-7 7v-7H5z', 'M36 16h7v16h-4v6l-7-6h-9'], h_script: ['M12 5h24v38H12z', 'M17 13h14M17 19h14M17 25h14M17 31h14M17 37h8'], h_show: ['M7 9h34v26H7z', 'M12 30l9-11 6 7 4-4 6 8M20 42h8'], h_cancel: ['M6 12h36v30H6z', 'M6 20h36M15 7v8M33 7v8M18 26l12 11M30 26L18 37'],
    coupon: ['M5 14h38v20H5z', 'M16 14v20M24 21h12M24 27h8'],
    window: ['M8 8h32v32H8z', 'M24 8v32M8 24h32'],
    eggshop: ['M5 24h38l-5 16H10z', 'M14 24a10 9 0 0 1 20 0M24 18v.1'],
    kindboss: ['M24 6a18 18 0 1 0 .1 0', 'M24 14v10h8'],
    trial: ['M8 11a16 6 0 0 0 32 0 16 6 0 0 0-32 0v26a16 6 0 0 0 32 0V11', 'M8 24a16 6 0 0 0 32 0'],
    breakfast: ['M8 22q16-18 32 0z', 'M6 28h36M9 34h30v4H9z'],
    mixer: ['M24 40Q6 28 6 17t9-9q6 0 9 7 3-7 9-7t9 9q0 11-18 23z', 'M14 18q2-3 5-2'],
    bookfair: ['M6 10h16v30H6zM26 10h16v30H26z', 'M10 18h8M30 18h8M10 24h8M30 24h8'],
    gym: ['M12 14v20M36 14v20M6 18v12M42 18v12', 'M12 24h24'],
    graveyard: ['M32 8a17 17 0 1 0 8 24A14 14 0 0 1 32 8z', 'M34 14h8l-8 8h8'],
    showcase: ['M18 30V8l22-4v22', 'M12 26a6 6 0 1 0 .1 0M34 22a6 6 0 1 0 .1 0'],
    moving: ['M10 20h28v14H10zM14 34v8M34 34v8', 'M8 12l5-5M20 12l5-5M32 12l5-5'],
    prices: ['M12 5h24v38l-6-4-6 4-6-4-6 4z', 'M24 30V14M18 20l6-6 6 6'],
    nowater: ['M24 5q14 17 14 25a14 13 0 0 1-28 0Q10 22 24 5z', 'M8 42L40 8'],
    complaint: ['M12 12h24l-4 30H16z', 'M10 12h28M26 12l4-8M20 24l8 8M28 24l-8 8'],
    s_script: ['M6 8h36v32H6z', 'M14 18l6 6-6 6M24 31h10'],
    s_expo: ['M8 24h32v16H8z', 'M16 32h.1M24 32h.1M32 32h.1M14 24V10h20v14'],
    s_visit: ['M6 40V18L24 6l18 12v22', 'M18 40V26h12v14'],
    s_finals: ['M8 42V8h32v34', 'M15 15h4M29 15h4M15 24h4M29 24h4M15 33h4M29 33h4'],
    s_power: ['M27 4L10 27h12l-3 17 18-24H25z', 'M8 42L40 6'],
    b_harvest: ['M24 14a15 14 0 1 0 .1 0', 'M24 14V6M16 11q8 7 16 0'],
    b_lens: ['M20 6h8v18h-8z', 'M12 40h26M32 40q10-12-4-22M16 30h16'],
    b_fish: ['M6 24q14-16 26 0-12 16-26 0z', 'M32 24l10-9v18zM14 22v.1'],
    b_field: ['M24 42V18', 'M24 24Q8 24 8 10q16 0 16 14zM24 20q0-12 15-12 0 14-15 14M6 42h36'],
    b_smell: ['M14 42V26h20v16z', 'M16 20q-5-7 0-14M24 20q-5-7 0-14M32 20q-5-7 0-14'],
    m_data: ['M6 8h36v32H6z', 'M6 18h36M18 8v32M30 8v32'],
    m_tour: ['M8 42V14h20v28M28 22h12v20', 'M14 21h2M20 21h2M14 29h2M20 29h2'],
    m_group: ['M14 8a6 6 0 1 0 .1 0M34 8a6 6 0 1 0 .1 0', 'M14 24v16M34 24v16M20 32h8'],
    m_fair: ['M8 16h32v24H8z', 'M18 16V8h12v8M8 26h32'],
    m_format: ['M6 8h36v24H6z', 'M24 32v10M16 42h16M14 20h12M26 16l5 4-5 4'],
    h_rare: ['M8 8h14v32H8zM26 8h14v32H26z', 'M12 14h6M30 14h6M30 20h6'],
    h_tea: ['M8 20h26v10q0 10-13 10T8 30z', 'M34 23h7v9h-7M16 14V7M25 14V7'],
    h_fair: ['M8 14h32M12 14v28M36 14v28', 'M18 14v10h12V14M6 8h36'],
    h_fieldwork: ['M24 6a13 13 0 0 1 13 13q0 9-13 23Q11 28 11 19A13 13 0 0 1 24 6z', 'M24 14a5 5 0 1 0 .1 0'],
    h_dust: ['M8 10h32v30H8z', 'M16 18v.1M24 22v.1M32 17v.1M18 30v.1M30 31v.1M24 33v.1']
  };
  const art = (id) => `<svg class="card-art" viewBox="0 0 48 48" fill="none" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ART[id][1]}" stroke="var(--silk)"/><path d="${ART[id][0]}" stroke="var(--kind)"/></svg>`;

  const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('en-US');
  // 效果由設定產生，不另外寫死
  function effects(id) {
    const x = C.cards.list[id];
    const out = [];
    const good = (k, v) => (k === 'stress' ? v < 0 : v > 0);
    for (const a of Object.keys(x.rate || {})) out.push([T.actions[a].name, '×' + x.rate[a], x.rate[a] > 1, a]);
    for (const a of Object.keys(x.add || {})) for (const [k, v] of Object.entries(x.add[a])) out.push([`${T.actions[a].name}${T.stats[k]}`, signed(v), good(k, v), a]);
    for (const [k, v] of Object.entries(x.month || {})) out.push([`這個月${T.stats[k]}`, signed(v), good(k, v)]);
    if (x.miss === 0) out.push(['沒準備 meeting', '不扣分', true, 'meeting']);
    else if (x.miss) out.push(['沒準備 meeting', `代價 ×${x.miss}`, false, 'meeting']);
    return out;
  }
  const effectHtml = (id) => effects(id).map(([name, v, up]) => `<span>${name} <b class="${up ? 'up' : 'down'}">${v}</b></span>`).join('');
  const card = (id) => `<div class="mcard ${C.cards.list[id].kind}">${art(id)}<div><b>${T.cards[id][0]}</b><p>${effectHtml(id)}</p></div></div>`;
  // 行動卡片上的標示
  const mark = (id, action) => { const list = effects(id).filter((e) => e[3] === action); return list.length ? `<em class="mod ${list.some((e) => !e[2]) ? (list.some((e) => e[2]) ? 'mix' : 'down') : 'up'}">${list.map((e) => (e[1].startsWith('×') ? e[1] : e[2] ? '▲' : '▼')).slice(0, 1).join('')}</em>` : ''; };

  /* ---------------- 打王 ---------------- */
  // 口試委員：左右兩位是校外委員，中間是自己的教授
  const member = (hair, coat, extra) => `<svg viewBox="0 0 200 220" aria-hidden="true"><path d="M20 220q0-76 80-76t80 76z" fill="${coat}"/><path d="M84 146l16 30 16-30z" fill="#fff"/><circle cx="100" cy="92" r="52" fill="#f2c79e"/><path d="${hair}" fill="#59636b"/><circle cx="80" cy="96" r="6" fill="#2a2320"/><circle cx="120" cy="96" r="6" fill="#2a2320"/><path d="M84 122h32" stroke="#2a2320" stroke-width="5" stroke-linecap="round"/>${extra}</svg>`;
  const LEFT = member('M46 88q-4-54 54-54t54 54q-20-26-54-26T46 88z', '#4f5f8c', '<g fill="none" stroke="#2a2320" stroke-width="4"><circle cx="80" cy="96" r="15"/><circle cx="120" cy="96" r="15"/><path d="M95 96h10"/></g>');
  const RIGHT = member('M44 150q-10-112 56-116 66 4 56 116h-18q10-60-6-80-34 6-58-6-20 20-12 86z', '#8a5a6b', '<path d="M70 82l18 4M130 82l-18 4" stroke="#2a2320" stroke-width="5" stroke-linecap="round"/>');

  let now = null;
  // 登場約 2.4 秒，點一下或按任意鍵跳過。kind：topic、midterm、oral
  function boss(host, kind, prof, done) {
    end();
    const x = T.boss[kind];
    const own = SCENES.professorPic(prof || 'angel');
    const faces = kind === 'oral' ? [LEFT, own, RIGHT] : [own];
    const el = document.createElement('div');
    el.className = 'showdown ' + kind;
    el.innerHTML = `<div class="boss-faces">${faces.map((f, i) => `<div style="--i:${i}">${f}${kind === 'oral' ? `<b>${T.boss.members[i]}</b>` : ''}</div>`).join('')}</div><h2>${x[0]}</h2><p>${x[1]}</p><small>${T.hand.skip}</small>`;
    host.append(el);
    SOUND.play('boss-in');
    run(el, calm() ? 1200 : kind === 'oral' ? 2900 : 2300, done);
  }
  // 過關的印章，蓋在目前的畫面上
  function stamp(host, text) {
    const el = document.createElement('div');
    el.className = 'seal';
    el.innerHTML = `<b>${text || T.boss.pass}</b>`;
    host.append(el);
    SOUND.play('boss-stamp');
    setTimeout(() => el.remove(), 2600);
  }
  function party(host, done) {
    end();
    const el = document.createElement('div');
    el.className = 'party';
    const colors = ['--progress', '--sanity', '--favor', '--money', '--copper', '--stress'];
    el.innerHTML = (calm() ? '' : Array.from({ length: 70 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:var(${colors[i % 6]});--d:${((i * 13) % 20) / 14}s;--r:${(i * 97) % 720}deg"></i>`).join('')) + `<div class="seal"><b>${T.boss.pass}</b></div><h2>${T.boss.oral[2]}</h2>`;
    host.append(el);
    SOUND.play('boss-stamp');
    run(el, 2600, done);
  }
  function run(el, ms, done) {
    const me = { el, done, timer: setTimeout(() => skip(me), ms), key: (e) => { if (e.key !== 'Tab') { e.preventDefault(); e.stopPropagation(); skip(me); } }, from: performance.now() };
    now = me;
    el.addEventListener('pointerdown', () => skip(me));
    document.addEventListener('keydown', me.key, true);
  }
  function skip(me) {
    if (me !== now || performance.now() - me.from < 250) return; // 上一個畫面的連點不算
    end();
    me.done();
  }
  function end() {
    if (!now) return;
    clearTimeout(now.timer);
    document.removeEventListener('keydown', now.key, true);
    now.el.remove();
    now = null;
  }

  return { card, art, effects, effectHtml, mark, boss, stamp, party, end, has: (id) => !!ART[id] };
})();
