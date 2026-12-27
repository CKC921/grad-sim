/* 電腦版或手機版。兩種版面共用同一份畫面和同一局遊戲，只差 html 上的 class 和 mobile.css，
 * 所以玩到一半切換也不會動到進度。網址加 view=mobile 或 view=desktop 可以指定。 */
globalThis.GS_VIEW = (function () {
  'use strict';
  const KEY = 'grad-sim-view';
  const LIST = ['desktop', 'mobile'];
  const listeners = [];

  // 沒選過時：窄的螢幕，或不太寬的觸控螢幕，先選手機版
  function guess() {
    const touch = !!(globalThis.matchMedia && matchMedia('(pointer: coarse)').matches);
    return innerWidth < 1000 || (touch && innerWidth < 1200) ? 'mobile' : 'desktop';
  }

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* 存不了就算了 */ }
  const asked = new URLSearchParams(location.search).get('view');
  let now = LIST.includes(asked) ? asked : LIST.includes(saved) ? saved : guess();

  function apply() {
    document.documentElement.classList.toggle('mobile', now === 'mobile');
  }
  function set(id) {
    if (!LIST.includes(id)) return;
    now = id;
    try { localStorage.setItem(KEY, id); } catch (e) { /* 存不了就算了 */ }
    apply();
    listeners.forEach((f) => f(id));
  }
  apply();

  return { get: () => now, isMobile: () => now === 'mobile', set, onChange: (f) => listeners.push(f) };
})();
