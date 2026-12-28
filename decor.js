/* 學期任務送的擺飾。完成任務才會拿到，送哪一個在選任務時就看得到，沒有抽獎，也不影響數值。
 * 收集到的存在這台裝置，會擺在研究室場景的小層架上，圖鑑可以看全部。
 * LIST 每一項：[名稱, 一句話, 40×40 的圖]。底部對齊 y=38，看起來像放在架子上。 */
globalThis.GS_DECOR = (function () {
  'use strict';
  const KEY = 'grad-sim-decor';
  const SHELF = 3; // 架子上最多擺幾個，放最近拿到的
  const pot = (c) => `<path d="M12 26h16l-2 12H14z" fill="${c}"/>`;
  const LIST = {
    succulent: ['多肉植物', '忘記澆水也活得很好。', `${pot('#b3614c')}<path d="M20 27C10 26 8 18 9 14c6 1 9 5 11 9 2-4 5-8 11-9 1 4-1 12-11 13zM20 24c-4-5-3-11 0-15 3 4 4 10 0 15z" fill="#7cab5c"/>`],
    cactus: ['仙人掌', '放在螢幕旁邊，據說可以擋輻射。', `${pot('#d6c26d')}<path d="M16 27V12a4 4 0 0 1 8 0v15zM16 22h-5v-7h3v4h2zM24 19h2v-5h3v8h-5z" fill="#3f8f5c"/>`],
    duck: ['黃色小鴨', '程式卡住時，把問題講給它聽。', '<path d="M8 28q0-8 9-8h3q-3-3-3-7a7 7 0 0 1 14 0q0 4-3 7 6 4 4 11-1 7-10 7h-6Q8 38 8 28z" fill="#f7d74a"/><path d="M30 13l6 2-6 3z" fill="#e8873c"/><circle cx="25" cy="12" r="1.6" fill="#15191a"/>'],
    bobble: ['點頭狗', '你說什麼它都同意。', '<path d="M12 24h16l3 14H9z" fill="#a07c52"/><circle cx="20" cy="15" r="9" fill="#c9a172"/><path d="M11 9l-3 10 5-1zM29 9l3 10-5-1z" fill="#6b4c33"/><g fill="#15191a"><circle cx="17" cy="14" r="1.5"/><circle cx="23" cy="14" r="1.5"/><circle cx="20" cy="18" r="2"/></g>'],
    fan: ['桌上小風扇', '夏天的研究室靠它撐住。', '<path d="M18 28h4v7h6v3H12v-3h6z" fill="#a9b7ae"/><circle cx="20" cy="16" r="13" fill="#5cd9ec" opacity=".35"/><path d="M20 16c-2-8 4-11 7-8s-1 7-7 8zM20 16c8-1 10 6 6 8s-7-2-6-8zM20 16c-6 6-12 2-11-3s7-3 11 3z" fill="#eef2e6"/><circle cx="20" cy="16" r="2.500" fill="#15191a"/>'],
    bowl: ['泡麵碗公', '洗乾淨之後變成筆筒。', '<path d="M6 20h28q-1 18-14 18T6 20z" fill="#c9693f"/><path d="M6 20h28l-1 4H7z" fill="#eae5d4"/><path d="M14 20L10 4M20 20V3M26 20l5-15" stroke="#5cd9ec" stroke-width="3" stroke-linecap="round"/>'],
    flask: ['貼紙保溫瓶', '每張貼紙都是一場研討會。', '<rect x="12" y="10" width="16" height="28" rx="4" fill="#5a7fa0"/><rect x="14" y="3" width="12" height="8" rx="2" fill="#cfcab8"/><circle cx="17" cy="19" r="3.500" fill="#f7d74a"/><rect x="20" y="22" width="7" height="6" fill="#f594bd"/><path d="M15 32l4-6 4 6z" fill="#90e070"/>'],
    crystal: ['水晶球', '看不到畢業日期，只看得到自己。', '<path d="M10 33h20l3 5H7z" fill="#6b4c33"/><circle cx="20" cy="20" r="14" fill="#bfa6f0"/><path d="M12 15q3-6 9-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'],
    calendar: ['桌曆', '還停在去年十月。', '<path d="M5 38l5-26h20l5 26z" fill="#a07c52"/><rect x="9" y="9" width="22" height="24" fill="#eef2e6"/><rect x="9" y="9" width="22" height="6" fill="#c9693f"/><g fill="#7f9c93"><rect x="12" y="18" width="4" height="4"/><rect x="18" y="18" width="4" height="4"/><rect x="24" y="18" width="4" height="4"/><rect x="12" y="25" width="4" height="4"/><rect x="18" y="25" width="4" height="4"/></g>'],
    dino: ['小恐龍', '守在鍵盤旁邊，沒有人敢借走。', '<path d="M8 38V26q0-8 8-8V8q0-3 4-3h9q4 0 4 5v4h-9v3h6v4h-6v17h-5v-6h-4v6z" fill="#7cab5c"/><circle cx="25" cy="9" r="1.600" fill="#15191a"/><path d="M8 38q-5-2-5-10l5 3z" fill="#7cab5c"/>'],
    cube: ['魔術方塊', '有一面是對的，那面朝外。', '<path d="M20 4l15 8v17l-15 9-15-9V12z" fill="#15191a"/><path d="M20 6l6.500 3.500-6.500 3.500-6.500-3.500z" fill="#f7d74a"/><path d="M12 11l6 3.200-6 3-5-2.700zM28 11l5 3.500-6 3-5-3.200z" fill="#eef2e6"/><path d="M7 17l5 3v6l-5-3zM14 21l4.500 2.500v6L14 27z" fill="#c9693f"/><path d="M33 17l-5 3v6l5-3zM26 21l-4.500 2.500v6L26 27z" fill="#5a7fa0"/>'],
    trophy: ['小獎盃', '刻著：本學期最準時交報告。', '<path d="M12 5h16v10q0 9-8 9t-8-9z" fill="#f7d74a"/><path d="M12 8H6q0 9 7 9M28 8h6q0 9-7 9" stroke="#f7d74a" stroke-width="3" fill="none"/><path d="M18 24h4v7h-4z" fill="#d6a92d"/><rect x="11" y="31" width="18" height="7" rx="1" fill="#6b4c33"/>'],
    candle: ['香氛蠟燭', '味道叫「剛印好的論文」。', '<rect x="9" y="19" width="22" height="19" rx="3" fill="#e9b3a6"/><rect x="12" y="25" width="16" height="7" fill="#eef2e6"/><path d="M20 19v-5" stroke="#15191a" stroke-width="2"/><path d="M20 3q6 6 0 11-6-5 0-11z" fill="#f7a63c"/>'],
    frame: ['研究室合照', '有一個人在眨眼。', '<rect x="4" y="9" width="32" height="29" rx="2" fill="#a07c52"/><rect x="8" y="13" width="24" height="21" fill="#cfe0d6"/><g fill="#e8bd97"><circle cx="14" cy="22" r="3.500"/><circle cx="20" cy="20" r="3.500"/><circle cx="26" cy="22" r="3.500"/></g><path d="M9 34q1-8 5-8t5 8zM15 34q1-10 5-10t5 10zM21 34q1-8 5-8t5 8z" fill="#5a7fa0"/>'],
    hourglass: ['沙漏', '漏完剛好是一次簡報的時間。', '<path d="M9 4h22v4H9zM9 34h22v4H9z" fill="#a07c52"/><path d="M11 8h18q0 9-7 13 7 4 7 13H11q0-9 7-13-7-4-7-13z" fill="#d9eef2"/><path d="M14 13h12q-2 5-6 7-4-2-6-7zM13 34q2-6 7-6t7 6z" fill="#e3c04f"/>'],
    camera: ['拍立得', '底片很貴，所以只拍白板。', '<rect x="5" y="12" width="30" height="24" rx="4" fill="#eef2e6"/><rect x="5" y="28" width="30" height="8" rx="3" fill="#cfcab8"/><circle cx="20" cy="22" r="7" fill="#15191a"/><circle cx="20" cy="22" r="3.500" fill="#5a7fa0"/><rect x="26" y="8" width="6" height="5" fill="#f594bd"/>'],
    books: ['迷你書塔', '每一本都有看，看了封面。', '<rect x="6" y="31" width="28" height="7" rx="1" fill="#b3614c"/><rect x="9" y="24" width="24" height="7" rx="1" fill="#5a7fa0"/><rect x="7" y="17" width="24" height="7" rx="1" fill="#d6c26d"/><rect x="11" y="10" width="20" height="7" rx="1" fill="#7f9c93"/>'],
    cat: ['招財貓', '招來的都是新的實驗。', '<path d="M10 38q-3-14 10-14t10 14z" fill="#eef2e6"/><path d="M9 17L8 6l7 4h10l7-4-1 11q0 9-11 9T9 17z" fill="#eef2e6"/><path d="M28 28V12h5v16z" fill="#eef2e6"/><path d="M14 17q2-2 4 0M22 17q2-2 4 0" stroke="#15191a" stroke-width="1.800" fill="none"/><path d="M12 25h16v3H12z" fill="#c9693f"/><circle cx="20" cy="29" r="2.500" fill="#f7d74a"/>'],
    globe: ['地球儀', '研討會想去的地方都畫了圈。', '<path d="M17 32h6v3h6v3H11v-3h6z" fill="#a07c52"/><circle cx="20" cy="18" r="13" fill="#5a9fc4"/><path d="M12 11q7-5 10 0t-3 7-7-1zM22 22q6-3 8 0-2 6-7 7z" fill="#7cab5c"/><path d="M30 6a16 16 0 0 1 0 24" stroke="#d6c26d" stroke-width="2.500" fill="none"/>'],
    robot: ['發條機器人', '轉一圈可以走三步，比進度快。', '<rect x="9" y="17" width="22" height="16" rx="2" fill="#a9b7ae"/><rect x="12" y="5" width="16" height="11" rx="2" fill="#7f9c93"/><g fill="#f7d74a"><circle cx="17" cy="10" r="2"/><circle cx="23" cy="10" r="2"/></g><path d="M12 33h5v5h-5zM23 33h5v5h-5z" fill="#4e5d59"/><path d="M31 25h5M36 21v8" stroke="#d6c26d" stroke-width="3"/><rect x="14" y="21" width="12" height="7" fill="#c9693f"/>'],
    lights: ['星星燈', '停電那天整間都靠它。', '<path d="M20 4l4.500 10 11 1-8 7.500 2.500 11L20 28l-10 5.500 2.500-11-8-7.500 11-1z" fill="#f7d74a"/><rect x="14" y="34" width="12" height="4" rx="1" fill="#a07c52"/><path d="M20 28v6" stroke="#a07c52" stroke-width="3"/>'],
    board: ['小黑板', '寫著：今天也有來。', '<path d="M8 38l4-10M32 38l-4-10" stroke="#a07c52" stroke-width="3"/><rect x="4" y="7" width="32" height="23" rx="2" fill="#a07c52"/><rect x="7" y="10" width="26" height="17" fill="#17463d"/><path d="M11 16h14M11 21h9" stroke="#eef2e6" stroke-width="2"/><path d="M25 20l2 2 4-4" stroke="#90e070" stroke-width="2" fill="none"/>'],
    crane: ['紙鶴', '用印壞的那一頁摺的。', '<path d="M4 14l14 10 4-18 3 18 12-8-10 16H13z" fill="#eef2e6"/><path d="M18 24l4-18 3 18z" fill="#cfcab8"/><path d="M4 14l14 10-5 8z" fill="#dcd8c6"/><path d="M13 32h14l-3 6h-8z" fill="#cfcab8"/>'],
    snow: ['雪花球', '搖一搖，研究室就下雪。', '<path d="M8 31h24l3 7H5z" fill="#5a7fa0"/><circle cx="20" cy="18" r="14" fill="#d9eef2"/><path d="M12 28h16V18l-8-6-8 6z" fill="#c9693f"/><path d="M18 28v-6h4v6z" fill="#f7d74a"/><g fill="#fff"><circle cx="13" cy="12" r="1.600"/><circle cx="27" cy="11" r="1.600"/><circle cx="29" cy="20" r="1.600"/><circle cx="20" cy="8" r="1.600"/></g>']
  };
  const ids = Object.keys(LIST);

  let own = [];
  try { own = JSON.parse(localStorage.getItem(KEY) || '[]').filter((id) => LIST[id]); } catch (e) { own = []; }
  function add(id) {
    if (!LIST[id] || own.includes(id)) return;
    own.push(id);
    try { localStorage.setItem(KEY, JSON.stringify(own)); } catch (e) { /* 存不了就只留到關掉分頁 */ }
  }
  const pic = (id) => `<svg class="decor" viewBox="0 0 40 40" aria-hidden="true">${LIST[id][2]}</svg>`;
  const shelf = () => own.slice(-SHELF).map(pic).join('');
  // 這學期三個任務各送哪一個：從還沒有的裡面依序拿。全部收集完就沒有東西可以送
  function gifts(n, seed) {
    const left = ids.filter((id) => !own.includes(id));
    return Array.from({ length: Math.min(n, left.length) }, (_, i) => left[(seed + i) % left.length]);
  }
  return { LIST, ids, own: () => own.slice(), add, pic, shelf, gifts };
})();
