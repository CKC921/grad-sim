/* 圖鑑：玩過的小遊戲、看過的結局、遇過的事件和來電。只存在這台裝置，不影響遊戲。 */
globalThis.GS_ALBUM = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const M = globalThis.GS_MINI;
  const D = globalThis.GS_DECOR;
  const TEXT = globalThis.GS_MINI_TEXT.album;
  const KEY = 'grad-sim-album';
  const seen = { endings: [], events: [], stories: [], combos: [], cards: [] }; // events 裡事件和來電放在一起

  const saved = M.store.get(KEY, {});
  for (const k of Object.keys(seen)) if (Array.isArray(saved[k])) seen[k] = saved[k].filter((id) => typeof id === 'string');

  // 把這一局遇過的加進來，有新的才寫入
  function record(game) {
    const add = (list, ids) => ids.filter((id) => !list.includes(id)).map((id) => list.push(id)).length;
    const n = add(seen.events, Object.keys(game.seenEvents)) + add(seen.cards, game.log.filter((e) => e.kind === 'month' && e.card).map((e) => e.card)) + (game.over && game.ending ? add(seen.endings, [game.ending]) : 0);
    if (n) M.store.set(KEY, seen);
  }

  function combo(id) {
    if (seen.combos.includes(id)) return;
    seen.combos.push(id);
    M.store.set(KEY, seen);
  }
  function story(id) {
    if (seen.stories.includes(id)) return;
    seen.stories.push(id);
    M.store.set(KEY, seen);
  }

  function start(root, onBack) {
    const count = (table) => `${Object.keys(table).filter((id) => seen.events.includes(id)).length}／${Object.keys(table).length}`;
    const minis = C.mini.ready;
    const ends = Object.keys(T.endings);
    const got = ends.filter((id) => seen.endings.includes(id)).length;
    root.innerHTML = `
      <div class="room-head"><h1>${TEXT.title}</h1><p>${TEXT.note}</p><button class="btn" id="room-back">回開頭</button></div>
      <div class="album">
        <h2>${TEXT.endings}<span>看過 ${got}／${ends.length}</span></h2>
        <ul class="ends">${ends.map((id) => `<li class="${seen.endings.includes(id) ? '' : 'locked'}">${seen.endings.includes(id) ? T.endings[id].title : '？？？'}</li>`).join('')}</ul>
        <h2>${TEXT.stories}<span>${seen.stories.length}／${C.people.who.length}</span></h2>
        <ul class="ends">${C.people.who.map((id) => (seen.stories.includes(id) ? `<li title="${T.crew[id].story}">${T.crew[id].name}：${T.crew[id].storyTitle}</li>` : '<li class="locked">？？？</li>')).join('')}</ul>
        <h2>組合技<span>${seen.combos.length}／${Object.keys(T.combos).length}</span></h2>
        <ul class="ends combos">${Object.keys(T.combos).map((id) => (seen.combos.includes(id) ? `<li title="${T.combos[id][1]}">⚡${T.combos[id][0]}</li>` : `<li class="locked">？？？<small>${T.combos[id][2]}</small></li>`)).join('')}</ul>
        <h2>本月狀況<span>${seen.cards.length}／${Object.keys(T.cards).length}</span></h2>
        <ul class="ends cards">${Object.keys(T.cards).map((id) => (seen.cards.includes(id) ? `<li title="${T.cards[id][1]}">${T.cards[id][0]}</li>` : '<li class="locked">？？？</li>')).join('')}</ul>
        <h2>${TEXT.events}<span>事件 ${count(C.events)}</span><span>來電 ${count(C.calls)}</span></h2>
        <h2>${T.decor.album}<span>${D.own().length}／${D.ids.length}</span></h2>
        <ul class="toys">${D.ids.map((id) => (D.own().includes(id) ? `<li title="${D.LIST[id][1]}">${D.pic(id)}<b>${D.LIST[id][0]}</b></li>` : '<li class="locked"><i>？</i><b>？？？</b></li>')).join('')}</ul>
        <h2>${TEXT.minis}<span>已玩過 ${minis.filter((id) => M.best[id]).length}／${minis.length}</span></h2>
        <ul class="toys">${minis.map((id) => (M.best[id]
    ? `<li>${M.iconOf(id)}<b>${M.nameOf(id)}</b></li>`
    : '<li class="locked"><i>？</i><b>？？？</b></li>')).join('')}</ul>
      </div>`;
    root.querySelector('#room-back').onclick = onBack;
  }

  return { start, record, story, combo, seen };
})();
