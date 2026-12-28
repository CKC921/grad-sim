/* 找指導教授：先假裝讓玩家選天使或魔鬼，再用轉盤決定，最後介紹教授的特性。
 * 抽到誰在 game.js 就決定好了（種子固定，結果就固定），這裡只負責演。 */
globalThis.GS_PROFESSOR = (function () {
  'use strict';
  const T = globalThis.GS_TEXT;
  const SCENES = globalThis.GS_SCENES;
  const SPIN_MS = 3200;
  const SLICES = 8; // 天使和魔鬼交錯，各佔一半
  const TYPES = ['angel', 'demon'];
  const C = globalThis.GS_CONFIG;
  // 天使和魔鬼的差別：每月壓力、沒準備 meeting、能力成長和專屬能力。圖示數越多越重。mine 是抽到的那一位
  function compare(mine) {
    const { icon } = globalThis.GS_ICONS;
    const t = T.profSkill;
    const col = (k) => {
      const p = C.profs[k];
      const times = (id, n) => `<span class="c-${id}">${icon(id).repeat(n)}</span>`;
      const cells = [times('stress', k === 'angel' ? 1 : 2) + (p.monthly.stress > 0 ? '+' : '−') + Math.abs(p.monthly.stress), times('favor', k === 'angel' ? 1 : 2) + '×' + p.miss, times('exp', k === 'angel' ? 1 : 2) + '×' + p.grow, `<b>${t[k].name}</b>`];
      return `<div class="cmp-col ${k}${k === mine ? ' mine' : ''}">${SCENES.professorPic(k)}<b>${T.profs[k].name}</b>${cells.map((x) => `<p>${x}</p>`).join('')}</div>`;
    };
    const x = C.profs[mine].skill;
    return `<div class="cmp"><div class="cmp-col names"><i></i><b></b>${Object.values(t.compare).map((n) => `<p>${n}</p>`).join('')}</div>${TYPES.map(col).join('')}</div>
      <p class="cmp-how"><b>${t[mine].name}</b>：${t[mine].how.replace('{cells}', x.cells)}</p>
      <ol class="cmp-perks">${t[mine].perks.map((perk, i) => `<li><b>${x.levels[i]}</b>${perk}</li>`).join('')}</ol>`;
  }
  const COLORS = { angel: '#cfe6f2', demon: '#f0aa9c' };

  let timer = 0;

  function wheelSvg() {
    const slice = 360 / SLICES;
    const point = (deg, r) => {
      const a = ((deg - 90) * Math.PI) / 180;
      return `${(300 + r * Math.cos(a)).toFixed(1)} ${(300 + r * Math.sin(a)).toFixed(1)}`;
    };
    const parts = Array.from({ length: SLICES }, (_, i) => {
      const type = TYPES[i % 2];
      const from = i * slice - slice / 2;
      return `<path fill="${COLORS[type]}" d="M300 300L${point(from, 290)}A290 290 0 0 1 ${point(from + slice, 290)}z"/>` +
        `<g transform="rotate(${i * slice} 300 300)">${SCENES.professor(type, 236, 30, 0.64)}</g>`;
    }).join('');
    return `<svg viewBox="0 0 600 600" id="prof-wheel" class="wheel" aria-hidden="true">${parts}
      <circle cx="300" cy="300" r="290" fill="none" stroke="#15191a" stroke-width="12"/><circle cx="300" cy="300" r="40" fill="#15191a"/></svg>`;
  }

  /* p 是目前的抉擇（draw 抽到誰、last 是不是最後一次）。
   * onDone(key, wish)：key 是 accept 或 later，wish 是玩家一開始選的 */
  function start(el, p, month, onDone) {
    const t = T.profs;
    clearTimeout(timer);
    const page = (html) => { el.innerHTML = `<div class="prof">${html}</div>`; };
    const focus = (id) => el.querySelector(id).focus({ preventScroll: true });
    const story = month === 0 ? t.when.start : p.last ? t.when.last : t.when.first;

    function ask() {
      page(`<p class="when">${story}</p><h1>${t.ask}</h1>
        <div class="doors">${TYPES.map((k) => `
          <button class="door ${k}" data-k="${k}">${SCENES.professorPic(k)}<b>${t[k].name}</b><span>${t[k].guess}</span></button>`).join('')}</div>`);
      el.querySelectorAll('.door').forEach((b) => { b.onclick = () => tease(b.dataset.k); });
    }

    function tease(wish) {
      page(`<div class="tease">${SCENES.professorPic(wish)}<p class="quote">${t[wish].quote}</p>
        <button class="btn primary big" id="prof-spin">轉動轉盤</button></div>`);
      el.querySelector('#prof-spin').onclick = () => spin(wish);
      focus('#prof-spin');
    }

    function spin(wish) {
      page(`<h1>天使還是魔鬼，各一半</h1><div class="wheel-frame">${wheelSvg()}</div>
        <button class="btn big" id="prof-stop">跳過動畫</button>`);
      const slice = 360 / SLICES;
      const target = TYPES.indexOf(p.draw) + 2 * Math.floor(Math.random() * (SLICES / 2)); // 停在哪一格只影響動畫
      const wheel = el.querySelector('#prof-wheel');
      void wheel.getBoundingClientRect(); // 先畫一次，轉動才有動畫
      wheel.style.transition = `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.14, 1)`;
      wheel.style.transform = `rotate(${360 * 6 - target * slice + (Math.random() - 0.5) * slice * 0.6}deg)`;
      const S = globalThis.GS_SOUND;
      S.spin(SPIN_MS);
      const done = () => { clearTimeout(timer); S.stop(); S.play('stop'); result(wish); };
      el.querySelector('#prof-stop').onclick = done;
      timer = setTimeout(done, SPIN_MS + 500);
      focus('#prof-stop');
    }

    function result(wish) {
      const who = t[p.draw];
      const line = (wish === p.draw ? t.match : t.differ).replace('{wish}', t[wish].name).replace('{draw}', who.name);
      page(`<div class="meet ${p.draw}">${SCENES.professorPic(p.draw)}<div>
        <p class="when">${line}</p><h1>${who.name}</h1><p class="story">${who.intro}</p>
        ${compare(p.draw)}
        <div class="foot">${p.last ? '' : `<button class="btn big" id="later">${t.later}</button>`}<button class="btn primary big" id="accept">${t.accept}</button></div></div></div>`);
      el.querySelector('#accept').onclick = () => onDone('accept', wish);
      if (!p.last) el.querySelector('#later').onclick = () => onDone('later', wish);
      focus('#accept');
    }

    ask();
  }

  return { start, compare };
})();
