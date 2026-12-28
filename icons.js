/* 自己畫的小圖示：每個指標和行動固定一個圖，全遊戲一致。顏色跟著文字顏色走。
 *   GS_ICONS.icon(代號) 回傳 SVG 文字，畫在 24×24 的範圍 */
globalThis.GS_ICONS = (function () {
  'use strict';
  const S = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const F = (d) => `<path d="${d}" fill="currentColor"/>`;
  const LIST = {
    // 指標
    progress: S('M6 3h9l4 4v14H6zM14 3v5h5') + S('M9 12h7M9 16h5'),
    sanity: S('M3 7h15v10H3zM21 10.5v3') + F('M5.5 9.5h3v5h-3zM10 9.5h3v5h-3z'),
    stress: S('M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 13h2M19 13h2M9 11V8.5h6V11') + S('M9 5.5c-1.5-1.5 1.5-2 0-3.5M15 5.5c-1.5-1.5 1.5-2 0-3.5'),
    favor: S('M8 11l3.5-7c1.8 0 2.7 1.3 2.3 3L13 10h5.2c1.3 0 2.2 1.2 1.8 2.5l-1.7 5.7A2.5 2.5 0 0 1 16 20H8z') + F('M3 11h3.5v9H3z'),
    money: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/>' + S('M15 8.7c-2.6-2-6-.9-6 1.2 0 3 6 1.500 6 4.500 0 2.100-3.400 3-6 1.100M12 6v12'),
    loan: S('M3 9l9-5 9 5zM5 20h14M7 9v8M12 9v8M17 9v8'),
    lit: S('M12 6c-2.500-2-6-2-9-1v13c3-1 6.500-1 9 1 2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1zM12 6v13'),
    exp: '<circle cx="10.500" cy="10.500" r="7" fill="none" stroke="currentColor" stroke-width="2.200"/>' + S('M15.800 15.800L21 21M8 13v-2M10.700 13V8M13.300 13v-3.500'),
    insight: S('M9 18h6M10 21h4M8.500 15c-2-1.500-3-3.300-3-5.500a6.500 6.500 0 0 1 13 0c0 2.200-1 4-3 5.500z'),
    social: '<circle cx="8.500" cy="8" r="3.500" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="17" cy="9.500" r="2.600" fill="none" stroke="currentColor" stroke-width="2.200"/>' + S('M2.500 20c0-4 2.500-6 6-6s6 2 6 6M17 15c2.800 0 4.500 1.600 4.500 4.500'),
    grade: S('M4 4h16v16H4z') + S('M8 16l3.500-8h1L16 16M9.300 13.300h5.400'),
    credits: S('M12 5l10 4.500L12 14 2 9.500zM6 11.500V16c3.500 2.700 8.500 2.700 12 0v-4.500M22 9.500V15'),
    slots: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.200"/>' + S('M12 7v5.500l3.500 2'),
    oral: S('M5 4h14v9H5zM12 13v5M8 21l4-3 4 3'),
    papers: S('M7 6h12v15H7zM4 17V3h11') + S('M10 11h6M10 15h6'),
    // 行動
    course: S('M3 4h18v11H3zM8 20l2-5M16 20l-2-5') + S('M7 8h6M7 11h9'),
    read: S('M12 6c-2.500-2-6-2-9-1v13c3-1 6.500-1 9 1 2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1zM12 6v13M5.500 9c1.500-.3 2.800-.1 4 .6M5.500 12.500c1.500-.3 2.800-.1 4 .6M18.500 9c-1.500-.3-2.800-.1-4 .6'),
    research: S('M3 4h18v12H3zM9 20h6M12 16v4') + S('M6 11.500l3-3 2.500 3.500 3-5.500 3.500 4'),
    meeting: S('M3 5h12v8H8l-3 3v-3H3zM18 9h3v8h-2v3l-3-3h-6v-1.500') + S('M6.500 9h5'),
    work: S('M6 8h12l-1.300 13H7.300zM5 8h14M9 8l1-5h4l1 5') + S('M10 12.500c1.300-1 2.700 1 4 0M9.500 16.500c1.500-1 3.500 1 5 0'),
    sleep: S('M19.500 14.500A8.500 8.500 0 1 1 10 4a7 7 0 0 0 9.500 10.500z') + S('M15 4h5l-5 5h5'),
    leisure: S('M12 2l7 7-7 9-7-9zM12 2v16M5 9h14M12 18c-1 2 1.500 2.500 0 4'),
    treat: S('M3 20h18M5 20v-7h14v7M5 16c2.300 1.800 4.700-1.800 7 0s4.700-1.800 7 0M12 13V8.500') + F('M12 3c1.500 2 1.800 3 1.800 3.800a1.800 1.800 0 0 1-3.600 0C10.200 6 10.500 5 12 3z'),
    // 其他
    lock: S('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3') + F('M11 14h2v3h-2z'),
    open: S('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 6.800-1.200'),
    ok: S('M4.500 12.500l5 5L19.500 7'),
    no: S('M6 6l12 12M18 6L6 18'),
    info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.200"/>' + S('M12 11v6') + F('M10.800 6.500h2.400v2.400h-2.400z'),
    goal: S('M5 21V3M5 4h13l-3 4 3 4H5'),
    hand: S('M8 12V5.500a1.700 1.700 0 0 1 3.400 0V11M11.400 10.500V4.200a1.700 1.700 0 0 1 3.300 0V11M14.700 10.800V6a1.600 1.600 0 0 1 3.300 0v8c0 4-2.300 7-6 7-3 0-4.500-1.500-6-4l-2.300-4c-.7-1.500 1.200-2.700 2.300-1.500L8 13.500'),
    auto: S('M5 5l7 7-7 7zM12.500 5l7 7-7 7z'),
    luck: S('M5 5h14v14H5z') + F('M8 8h2.500v2.500H8zM13.500 13.500H16V16h-2.500zM10.700 10.700h2.600v2.600h-2.600z')
  };
  const icon = (id, cls) => `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${LIST[id] || LIST.info}</svg>`;
  const HEART = 'M12 20.500C5 15.500 2.500 12 2.500 8.500A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 9.500 1.800c0 3.500-2.500 7-9.500 12z';
  // 愛心 0–5 顆，可以半顆
  const hearts = (n, max) => `<span class="hearts" role="img" aria-label="${n} 顆心">${Array.from({ length: max || 5 }, (_, i) => {
    const v = Math.max(0, Math.min(1, n - i));
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}" fill="${v === 1 ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"/>${v === 0.5 ? `<path d="M12 20.500C5 15.500 2.500 12 2.500 8.500A4.700 4.700 0 0 1 12 6.700z" fill="currentColor"/>` : ''}</svg>`;
  }).join('')}</span>`;
  // 精神是電池，low 時閃爍
  const battery = (v, low) => `<svg class="battery${low ? ' low' : ''}" viewBox="0 0 74 40" aria-hidden="true"><rect x="2" y="4" width="62" height="32" rx="6" fill="none" stroke="currentColor" stroke-width="4"/><rect x="67" y="13" width="6" height="14" rx="2" fill="currentColor"/>${Array.from({ length: 5 }, (_, i) => `<rect x="${8 + i * 10.5}" y="10" width="8" height="20" rx="1.500" fill="currentColor" opacity="${v >= i * 20 + 10 ? 1 : v > i * 20 ? 0.45 : 0.1}"/>`).join('')}</svg>`;
  // 壓力是壓力鍋：越高蒸氣越多，high 時會抖
  const pot = (v, high) => `<svg class="pot${high ? ' high' : ''}" viewBox="0 0 74 48" aria-hidden="true"><g class="steam" stroke="currentColor" stroke-width="3.500" fill="none" stroke-linecap="round">${v >= 40 ? '<path d="M28 11c-4-4 4-5 0-10"/>' : ''}${v >= 60 ? '<path d="M46 11c-4-4 4-5 0-10"/>' : ''}${v >= 80 ? '<path d="M37 11c-4-4 4-5 0-10"/>' : ''}</g><g class="lid"><path d="M17 21q20-13 40 0z" fill="currentColor"/><rect x="33" y="11" width="8" height="6" rx="2" fill="currentColor"/></g><path d="M14 23h46v14a9 9 0 0 1-9 9H23a9 9 0 0 1-9-9zM4 28h10M60 28h10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="18" y="${(43 - v * 0.17).toFixed(1)}" width="38" height="${(v * 0.17).toFixed(1)}" rx="3" fill="currentColor"/></svg>`;
  return { icon, hearts, battery, pot, has: (id) => id in LIST };
})();
