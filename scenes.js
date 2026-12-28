/* 自製 SVG：場景插圖與學生證頭像。只負責畫，不碰遊戲狀態。 */
globalThis.GS_SCENES = (function () {
  'use strict';

  const svg = (body, label) =>
    `<svg viewBox="0 0 940 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">${body}</svg>`;
  const rect = (x, y, w, h, fill, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r || 0}"/>`;

  function windowPane(x, y, w, h, night) {
    const sky = night ? '#17263f' : '#bfe0dc';
    const town = night ? '#0c1626' : '#8fbdb4';
    const lights = night
      ? [[0.18, 0.72], [0.3, 0.62], [0.52, 0.8], [0.7, 0.66], [0.86, 0.78]].map(([a, b]) => rect(x + w * a, y + h * b, 7, 9, '#f7d74a')).join('')
      : '';
    return rect(x - 8, y - 8, w + 16, h + 16, '#d8d3c2', 4) + rect(x, y, w, h, sky) +
      (night
        ? `<circle cx="${x + w * 0.76}" cy="${y + h * 0.26}" r="15" fill="#f4eecb"/>`
        : `<g fill="#fff" opacity=".85"><ellipse cx="${x + w * 0.3}" cy="${y + h * 0.28}" rx="28" ry="10"/><ellipse cx="${x + w * 0.42}" cy="${y + h * 0.22}" rx="20" ry="11"/></g>`) +
      `<path fill="${town}" d="M${x} ${y + h}V${y + h * 0.62}h${w * 0.16}v${-h * 0.14}h${w * 0.2}v${h * 0.24}h${w * 0.14}v${-h * 0.16}h${w * 0.18}v${h * 0.08}h${w * 0.14}v${-h * 0.06}h${w * 0.18}V${y + h}z"/>` +
      lights + rect(x + w / 2 - 3, y, 6, h, '#d8d3c2') + rect(x, y + h / 2 - 3, w, 6, '#d8d3c2');
  }

  // 主角的造型：兩種角色只差髮型和衣服顏色，所有畫面都用同一組
  const HAIR = '#2a2528';
  const LOOK = { male: { shirt: '#d98a4e', dark: '#b96f39', long: false }, female: { shirt: '#3f9a8c', dark: '#2c776c', long: true } };

  // 背對畫面坐著的主角。tired 時整個人往前垮
  function sitter(x, y, tired, gender) {
    const look = LOOK[gender] || LOOK.male;
    const lean = tired ? `rotate(9 ${x} ${y + 90}) translate(0 12)` : '';
    return `<g transform="${lean}">` +
      `<path d="M${x - 50} ${y + 130}c0-62 18-84 50-84s50 22 50 84z" fill="${look.shirt}"/>` +
      `<path d="M${x - 24} ${y + 54}c8 20 40 20 48 0l-6-12h-36z" fill="${look.dark}"/>` +
      `<circle cx="${x}" cy="${y + 18}" r="30" fill="#1d1a1c"/>` +
      `<path d="M${x - 30} ${y + 18}c-3-26 10-36 30-36s35 12 30 38z" fill="${HAIR}"/>` +
      (look.long ? `<path d="M${x - 31} ${y + 14}h62c3 26 4 46-1 62q-6 8-15 4-15 5-30 0-9 4-15-4c-5-16-4-36-1-62z" fill="${HAIR}"/><path d="M${x - 10} ${y + 24}v48M${x + 10} ${y + 24}v48" stroke="#453d42" stroke-width="3"/>` : '') + '</g>';
  }

  // 桌上的東西依研究領域不同
  const TOOLS = {
    stem: () => rect(704, 136, 128, 78, '#cfd5cd', 6) + rect(712, 144, 78, 60, '#06120f', 3) +
      '<path d="M716 176c8-30 16-30 24 0s16 30 24 0 14-26 22-6" stroke="#f7d74a" stroke-width="3" fill="none"/>' +
      '<g fill="#6d7a72"><circle cx="804" cy="156" r="6"/><circle cx="820" cy="156" r="6"/><circle cx="804" cy="176" r="6"/><circle cx="820" cy="176" r="6"/></g>',
    // 燒瓶、顯微鏡和一盆幼苗
    bio: () => rect(676, 198, 20, 16, '#b3614c', 2) + '<path d="M686 198v-16" stroke="#7cab5c" stroke-width="3"/><path d="M686 186c-14 0-16-12-14-16 10 0 14 6 14 16zM686 182c12 0 15-10 13-15-9 0-13 6-13 15z" fill="#90e070"/>' + '<path d="M712 130h16v26l24 50q3 8-6 8h-52q-9 0-6-8l24-50z" fill="#cfe6e2" opacity=".85"/><path d="M699 186h42l10 20q2 6-5 6h-52q-7 0-5-6z" fill="#7fe0bd"/>' +
      rect(776, 204, 56, 10, '#cfd5cd', 3) + '<path d="M818 206c10-26 0-52-22-60" stroke="#cfd5cd" stroke-width="9" fill="none"/>' + '<path d="M782 128l16-7 22 48-16 7z" fill="#5a7fa0"/>' + rect(784, 182, 34, 6, '#6d7a72'),
    hum: () => rect(704, 198, 92, 16, '#b3614c', 2) + rect(710, 182, 84, 16, '#5a7fa0', 2) + rect(702, 166, 88, 16, '#d6c26d', 2) + rect(712, 152, 74, 14, '#7f9c93', 2) +
      '<path d="M800 212c10-10 22-10 30-2V178c-8-8-20-8-30 2z" fill="#eae5d4"/><path d="M806 188l18-4M806 196l18-4" stroke="#8c887a" stroke-width="3"/>',
    // 圖表和天平
    biz: () => rect(704, 134, 104, 80, '#eae5d4', 4) + '<g><rect x="718" y="180" width="14" height="22" fill="#5cd9ec"/><rect x="740" y="166" width="14" height="36" fill="#f594bd"/><rect x="762" y="154" width="14" height="48" fill="#e6a566"/><rect x="784" y="172" width="14" height="30" fill="#90b8a8"/></g>' +
      rect(823, 146, 5, 62, '#c9a172') + rect(812, 206, 27, 8, '#a07c52', 2) + '<path d="M810 152h31M810 152l-7 22h14zM841 152l-7 22h14z" stroke="#c9a172" stroke-width="3" fill="none"/><path d="M802 174h16q-8 11-16 0zM833 174h16q-8 11-16 0z" fill="#d6c26d"/>'
  };

  // 旁邊的座位：同學都在、走了一個、都空了、換成新的學弟妹。n 是超過準時期限幾個月
  const matesAt = (n) => (n <= 0 ? 'both' : n <= 2 ? 'one' : n <= 6 ? 'none' : 'new');
  const SEATS = [[246, 166], [322, 168]];
  function mates(kind) {
    const seat = ([x, y]) => rect(x - 26, y + 4, 52, 60, '#3d4a47', 8) + rect(x - 20, y + 10, 40, 40, '#4e5d59', 6); // 沒有人的椅背
    const who = { both: [['#6f8fb0', '#5a5350', 0], ['#a7788f', '#3a2f2c', 1]], one: [['#6f8fb0', '#5a5350', 0], null], none: [null, null], new: [['#e0b84f', '#2f2a35', 1], ['#7cab5c', '#4a3a30', 0]] }[kind];
    return `<g class="mates">${SEATS.map((p, i) => {
      const w = who[i];
      if (!w) return seat(p);
      const [x, y] = p;
      return (w[2] ? `<path d="M${x - 22} ${y + 2}c0-16 9-22 22-22s22 6 22 22l3 30q-25 10-50 0z" fill="${w[1]}"/>` : '') +
        `<path d="M${x - 32} ${y + 64}c0-32 12-44 32-44s32 12 32 44z" fill="${w[0]}"/><circle cx="${x}" cy="${y}" r="19" fill="#e8bd97"/><path d="M${x - 20} ${y}c-2-18 8-23 20-23s22 5 20 23c-8-8-32-8-40 0z" fill="${w[1]}"/>` +
        `<g fill="#15191a"><circle cx="${x - 7}" cy="${y + 4}" r="2.4"/><circle cx="${x + 7}" cy="${y + 4}" r="2.4"/></g>`;
    }).join('')}</g>`;
  }

  function lab(o) {
    const n = o.night;
    const wall = n ? '#10302a' : '#2a6156';
    let at = 0; // 右邊的層架。有學期任務送的擺飾就擺擺飾，沒有就放原本的書
    const shelf = o.shelf ? rect(690, 126, 220, 7, '#c9a172') + o.shelf.replace(/<svg class="decor"/g, () => `<svg x="${692 + 74 * at++}" y="59" width="70" height="70"`) :
      rect(690, 74, 220, 8, '#c9a172') + rect(704, 34, 40, 40, '#7f9c93') + rect(750, 24, 26, 50, '#b3614c') +
      rect(780, 30, 20, 44, '#d6c26d') + rect(804, 22, 24, 52, '#5a7fa0') + rect(844, 44, 52, 30, '#a9b7ae', 3);
    const papers = Array.from({ length: Math.min(9, Math.floor(o.progress / 11)) }, (_, i) =>
      rect(842 + (i % 2) * 4, 208 - i * 8, 66, 7, i % 3 ? '#e9e6d8' : '#cfcab8', 1)).join('');
    return svg(
      rect(0, 0, 940, 300, wall) +
      windowPane(44, 34, 180, 118, n) +
      // 牆上的便利貼
      rect(262, 30, 108, 116, '#b98d5f', 3) + rect(272, 40, 38, 38, '#f7d74a') + rect(320, 46, 38, 38, '#f594bd') + rect(280, 92, 38, 38, '#5cd9ec') + rect(326, 98, 34, 34, '#eae5d4') +
      '<g fill="#15191a" opacity=".5"><rect x="278" y="52" width="24" height="4"/><rect x="278" y="62" width="16" height="4"/><rect x="326" y="58" width="24" height="4"/><rect x="286" y="106" width="24" height="4"/><rect x="286" y="116" width="14" height="4"/></g>' +
      (o.prof ? professor(o.prof, 118, 98, 0.54) : '') + // 站在窗邊的教授
      mates(o.mates || 'both') +
      shelf +
      // 桌面
      rect(0, 214, 940, 16, '#c9a172') + rect(0, 230, 940, 70, n ? '#0a1f1b' : '#17463d') +
      // 兩台螢幕
      (n ? '<ellipse cx="480" cy="150" rx="230" ry="110" fill="#5cd9ec" opacity=".10"/>' : '') +
      rect(396, 88, 160, 106, '#15191a', 6) + rect(404, 96, 144, 88, '#06221c') +
      '<g fill="#a9c2b6"><rect x="414" y="106" width="60" height="5"/><rect x="414" y="118" width="44" height="5"/></g><g stroke-width="4" fill="none"><path stroke="#90e070" d="M414 170l26-18 22 8 30-30 44-12"/><path stroke="#f594bd" d="M414 174h124"/></g>' +
      rect(466, 194, 20, 20, '#15191a') +
      rect(566, 104, 108, 84, '#15191a', 6) + rect(573, 111, 94, 68, '#0d1f33') +
      '<g fill="#a9c2b6"><rect x="582" y="120" width="54" height="5"/><rect x="582" y="132" width="70" height="5"/><rect x="582" y="144" width="38" height="5"/><rect x="582" y="156" width="62" height="5"/></g>' +
      rect(610, 188, 20, 26, '#15191a') +
      TOOLS[o.field]() +
      papers +
      // 馬克杯
      `${rect(338, 190, 26, 24, '#eef2e6', 3)}<path d="M364 195c12 0 12 14 0 14" stroke="#eef2e6" stroke-width="4" fill="none"/>` +
      (o.tired ? rect(306, 194, 24, 20, '#b3614c', 3) + rect(280, 190, 22, 24, '#7f9c93', 3) : '') +
      sitter(478, 150, o.tired, o.gender),
      n ? '深夜的研究桌' : '白天的研究桌');
  }

  function person(x, y, shirt, hair, long) {
    return (long ? `<path d="M${x - 23} ${y + 12}c0-18 10-22 23-22s23 4 23 22l3 34q-26 12-52 0z" fill="${hair}"/>` : '') + `<path d="M${x - 34} ${y + 92}c0-42 12-56 34-56s34 14 34 56z" fill="${shirt}"/><circle cx="${x}" cy="${y + 16}" r="21" fill="#e8bd97"/><path d="M${x - 22} ${y + 14}c-2-20 10-24 22-24s24 6 22 24c-8-8-34-10-44 0z" fill="${hair}"/>`;
  }

  function rental(o) {
    const wall = o.night ? '#2a2f3f' : '#5d6f78';
    return svg(
      rect(0, 0, 940, 300, wall) +
      windowPane(80, 40, 150, 104, o.night) +
      // 晾衣繩
      '<path d="M270 44q130 26 260 0" stroke="#d8d3c2" stroke-width="3" fill="none"/>' +
      '<path d="M312 50h52l-8 14v44h-36V64z" fill="#90b8a8"/><path d="M400 55h40v52h-14V72h-12v35h-14z" fill="#4c6a92"/><path d="M470 52h44v36h-44z" fill="#e0b070"/>' +
      rect(0, 246, 940, 54, o.night ? '#3b3230' : '#8a6d56') +
      // 書桌與筆電
      rect(44, 184, 250, 12, '#c9a172') + rect(58, 196, 12, 60, '#a07c52') + rect(268, 196, 12, 60, '#a07c52') +
      rect(110, 134, 92, 50, '#15191a', 4) + rect(116, 140, 80, 38, '#123a52') + rect(100, 182, 112, 5, '#4b5452', 2) +
      rect(228, 152, 40, 32, '#b3614c') + rect(232, 144, 32, 8, '#e9e6d8') +
      // 床
      rect(520, 196, 380, 56, '#a07c52', 6) + rect(520, 172, 380, 34, '#eae5d4', 8) + rect(884, 128, 20, 124, '#8a6640', 4) +
      rect(800, 150, 80, 30, '#fff', 12) +
      // 躺著休息的主角
      (o.gender === 'female' ? `<path d="M800 130c26-8 44 4 52 22 4 12-4 22-18 22h-24z" fill="${HAIR}"/>` : '') +
      '<circle cx="806" cy="152" r="22" fill="#e8bd97"/><path d="M786 146c4-20 34-24 42-2 4 10-2 20-6 24 0-16-16-26-36-22z" fill="#2a2528"/>' +
      '<path d="M540 178c40-34 180-40 246-18v30H540z" fill="#4f8f86"/>' +
      // 檯燈
      (o.night ? '<ellipse cx="420" cy="190" rx="120" ry="80" fill="#f7d74a" opacity=".12"/>' : '') +
      rect(416, 160, 6, 86, '#d8d3c2') + '<path d="M392 164l12-38h30l12 38z" fill="#f0cf7a"/>' +
      message(o.prof, 560, 88), '租屋處');
  }

  function home(o) {
    const wall = o.night ? '#4a3a34' : '#a98a6c';
    return svg(
      rect(0, 0, 940, 300, wall) +
      windowPane(60, 40, 150, 100, o.night) +
      // 牆上照片與時鐘
      rect(300, 46, 60, 48, '#eae5d4') + rect(306, 52, 48, 36, '#7fa79c') + rect(374, 58, 44, 36, '#eae5d4') + rect(380, 64, 32, 24, '#c98f6b') +
      '<circle cx="820" cy="70" r="28" fill="#eef2e6"/><path d="M820 70v-17M820 70l12 7" stroke="#15191a" stroke-width="4"/>' +
      rect(0, 250, 940, 50, o.night ? '#2f2522' : '#7b5c43') +
      // 吊燈
      '<path d="M560 0v44" stroke="#d8d3c2" stroke-width="4"/><path d="M516 74l22-30h44l22 30z" fill="#f0cf7a"/><ellipse cx="560" cy="150" rx="260" ry="110" fill="#f7d74a" opacity=".13"/>' +
      person(430, 116, '#6f8fb0', '#5a5350') + person(690, 116, '#a7788f', '#5a5350') + person(560, 112, (LOOK[o.gender] || LOOK.male).shirt, HAIR, (LOOK[o.gender] || LOOK.male).long) +
      // 餐桌與飯菜
      rect(340, 200, 440, 14, '#c9a172', 4) + rect(366, 214, 14, 52, '#a07c52') + rect(740, 214, 14, 52, '#a07c52') +
      '<g><ellipse cx="450" cy="196" rx="34" ry="8" fill="#eef2e6"/><ellipse cx="450" cy="190" rx="22" ry="8" fill="#7cab5c"/>' +
      '<ellipse cx="560" cy="196" rx="40" ry="9" fill="#eef2e6"/><ellipse cx="560" cy="189" rx="28" ry="9" fill="#c9693f"/>' +
      '<ellipse cx="668" cy="196" rx="32" ry="8" fill="#eef2e6"/><ellipse cx="668" cy="190" rx="20" ry="7" fill="#e3c04f"/></g>' +
      '<path d="M548 172c-6-10 6-14 0-24M568 172c-6-10 6-14 0-24" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>' +
      message(o.prof, 250, 104), '家裡的餐桌');
  }

  /* 指導教授，畫在 200×220 的範圍裡。天使有光環和翅膀，魔鬼是有小角和尾巴的可愛版 */
  const PROFS = {
    angel: () =>
      '<ellipse cx="34" cy="138" rx="30" ry="20" fill="#fff" transform="rotate(28 34 138)"/><ellipse cx="42" cy="164" rx="22" ry="14" fill="#e4f1f7" transform="rotate(14 42 164)"/>' +
      '<ellipse cx="166" cy="138" rx="30" ry="20" fill="#fff" transform="rotate(-28 166 138)"/><ellipse cx="158" cy="164" rx="22" ry="14" fill="#e4f1f7" transform="rotate(-14 158 164)"/>' +
      '<ellipse cx="100" cy="20" rx="34" ry="9" fill="none" stroke="#f7d74a" stroke-width="7"/>' +
      '<path d="M48 214c0-52 16-74 52-74s52 22 52 74z" fill="#f6f3e6"/><path d="M84 142l16 26 16-26z" fill="#bcdcec"/><path d="M94 156h12l5 40-11 12-11-12z" fill="#5cb8d6"/>' +
      '<circle cx="100" cy="92" r="50" fill="#f3cfae"/>' +
      '<path d="M50 92c-6-38 20-56 50-56s56 18 50 56c-6-20-18-28-28-30-20 8-44 6-58 4-8 6-12 14-14 26z" fill="#d9d4c8"/>' +
      '<path d="M72 96q8-9 16 0M112 96q8-9 16 0" stroke="#4a3a34" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<circle cx="66" cy="110" r="8" fill="#f5a9a0" opacity=".8"/><circle cx="134" cy="110" r="8" fill="#f5a9a0" opacity=".8"/>' +
      '<path d="M86 114q14 14 28 0" stroke="#8d5a3e" stroke-width="5" fill="none" stroke-linecap="round"/>',
    demon: () =>
      '<path d="M150 196c34 4 40-24 26-40" stroke="#7d2f3a" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M164 160l12-24 14 22z" fill="#7d2f3a"/>' +
      '<path d="M52 150c-22-16-36-12-46-2 14 2 14 12 12 20 10-6 18-2 22 8 6-8 12-10 20-8z" fill="#5a2430"/>' +
      '<path d="M62 48c-14-10-20-26-14-40 6 12 18 18 32 24zM138 48c14-10 20-26 14-40-6 12-18 18-32 24z" fill="#a83a44"/>' +
      '<path d="M48 214c0-52 16-74 52-74s52 22 52 74z" fill="#3a2c3c"/><path d="M84 142l16 26 16-26z" fill="#f6f3e6"/><path d="M94 156h12l5 40-11 12-11-12z" fill="#c9474f"/>' +
      '<circle cx="100" cy="92" r="50" fill="#f2a58e"/>' +
      '<path d="M50 92c-6-38 20-56 50-56s56 18 50 56c-4-16-12-26-24-30l-26 14-26-14c-12 4-20 14-24 30z" fill="#4a2630"/>' +
      '<path d="M68 84l20 7M132 84l-20 7" stroke="#4a2630" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="100" r="5.5" fill="#2a1a1e"/><circle cx="120" cy="100" r="5.5" fill="#2a1a1e"/>' +
      '<g fill="none" stroke="#4a3a34" stroke-width="3.5"><circle cx="80" cy="100" r="15"/><circle cx="120" cy="100" r="15"/><path d="M95 100h10"/></g>' +
      '<path d="M86 122q14 8 28 0" stroke="#7d2f3a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M106 125l4 9 5-11z" fill="#fff"/>'
  };
  const professor = (type, x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})">${PROFS[type]()}</g>`;
  const professorPic = (type) => `<svg class="prof-pic" viewBox="0 0 200 220" role="img" aria-label="${type === 'angel' ? '天使教授' : '魔鬼教授'}">${PROFS[type]()}</svg>`;

  // 不在學校時，教授只出現在訊息通知裡
  const message = (type, x, y) => (type ? `<g>${rect(x, y, 116, 66, '#eef2e6', 12)}<path d="M${x + 20} ${y + 64}l-6 18 26-18z" fill="#eef2e6"/>` +
    professor(type, x + 6, y + 4, 0.27) + `${rect(x + 64, y + 18, 40, 6, '#8c9a92')}${rect(x + 64, y + 32, 28, 6, '#8c9a92')}</g>` : '');

  /* 表情：[眼睛, 嘴巴]。great 很好、good 不錯、plain 普通、tired 累、tense 緊繃、empty 沒電、worry 擔心 */
  const dots = '<circle cx="37" cy="50" r="3.6" fill="#2a2528"/><circle cx="59" cy="50" r="3.6" fill="#2a2528"/>';
  const ink = (d, w, c) => `<path d="${d}" stroke="${c || '#2a2528'}" stroke-width="${w || 3}" fill="none" stroke-linecap="round"/>`;
  const FACES = {
    great: [ink('M31 51q6-8 12 0M53 51q6-8 12 0', 3.6) + '<circle cx="30" cy="60" r="4.5" fill="#f2a58e" opacity=".8"/><circle cx="66" cy="60" r="4.5" fill="#f2a58e" opacity=".8"/>', 'M37 61q11 14 22 0'],
    good: [dots, 'M38 64q10 9 20 0'],
    plain: [dots, 'M40 66h16'],
    tired: [ink('M31 50h11M54 50h11', 4) + ink('M32 57q5 3 9 0M55 57q5 3 9 0', 2.5, '#b98a6a'), 'M40 68q8-6 16 0'],
    tense: [dots + ink('M30 43l11 3M66 43l-11 3', 3) + '<path d="M72 32c4 6 5 8 5 10a5 5 0 0 1-10 0c0-2 1-4 5-10z" fill="#7cc4de"/>', 'M37 67l4-4 4 4 4-4 4 4 4-4 4 4'],
    empty: [ink('M31 47l9 7M40 47l-9 7M55 47l9 7M64 47l-9 7', 3.2) + ink('M32 60q5 3 9 0M55 60q5 3 9 0', 2.5, '#b98a6a'), 'M41 69q7-8 14 0q-7 6-14 0'],
    worry: [dots + ink('M30 45l10-3M66 45l-10-3', 2.6), 'M41 68q7-5 14 0']
  };
  // 主角的正面半身，畫在 96×112 的範圍裡，表情跟著精神和壓力變
  function bust(mood, gender) {
    const look = typeof gender === 'object' ? gender : LOOK[gender] || LOOK.male; // 也可以直接給造型
    const hair = look.hair || HAIR;
    const [eyes, mouth] = FACES[mood] || FACES.plain;
    return (look.long ? `<path d="M19 50c-3-28 11-38 29-38s32 10 29 38l2 38q-31 12-62 0z" fill="${hair}"/>` : '') +
      `<path d="M10 112c0-28 14-36 38-36s38 8 38 36z" fill="${look.shirt}"/>` + '<path d="M36 76h24l-12 14z" fill="#e8bd97"/>' +
      '<ellipse cx="48" cy="50" rx="25" ry="28" fill="#e8bd97"/>' +
      (look.long ? `<path d="M21 56c-5-32 10-43 27-43 18 0 32 11 27 43-3-16-10-24-20-28-8 8-22 12-28 13-3 4-5 9-6 15z" fill="${hair}"/>`
        : `<path d="M22 50c-4-30 12-36 28-36 18 0 28 12 24 36-4-14-10-18-16-20-10 6-26 4-30 6-4 4-4 8-6 14z" fill="${hair}"/>`) +
      `${eyes}<path d="${mouth}" stroke="#8d5a3e" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  }
  const avatar = (mood, gender) => `<svg viewBox="0 0 96 112" role="img" aria-label="學生證照片">${rect(0, 0, 96, 112, '#cfe0d6')}${bust(mood, gender)}</svg>`;

  /* 來電頭像：表情都一樣，看不出是好消息還是壞消息 */
  const glasses = '<g fill="none" stroke="#4a3a34" stroke-width="2.4"><circle cx="37" cy="50" r="8.5"/><circle cx="59" cy="50" r="8.5"/><path d="M45.5 50h5"/></g>';
  const CALLERS = {
    mom: { back: '#e8cdb8', shirt: '#8d6aa3', long: true, hair: '#4a332b' }, dad: { back: '#c9d6de', shirt: '#4f6f8c', hair: '#3b3433', add: glasses },
    grandma: { back: '#efdcc0', shirt: '#b3614c', long: true, hair: '#cfcac2', add: glasses }, grandpa: { back: '#d8dcc4', shirt: '#7a7f5a', hair: '#cfcac2' },
    male: { back: '#d5e3c9', shirt: '#d6c26d' }, female: { back: '#d5e3c9', shirt: '#d6c26d', long: true },
    seniorM: { back: '#c4d8d2', shirt: '#59636b', add: glasses }, seniorF: { back: '#c4d8d2', shirt: '#59636b', long: true, add: glasses },
    friendA: { back: '#e3d3e6', shirt: '#5b86b8', hair: '#5d4030' }, friendB: { back: '#e3d3e6', shirt: '#c76f7e', long: true, hair: '#5d4030' },
    office: { back: '#dcd8c8', shirt: '#3d5a6e', long: true, add: '<rect x="52" y="92" width="18" height="12" rx="2" fill="#eef2e6"/>' },
    landlord: { back: '#dccbb5', shirt: '#8a6a45', hair: '#6d655e', add: '<path d="M62 94h14M72 94v6M67 94v5" stroke="#f7d74a" stroke-width="3"/>' }
  };
  // o：{ prof 教授類型, sibling、senior 的性別, odd 第幾個朋友, mood 表情 }
  function caller(kind, o) {
    if (kind === 'prof' && o.prof) return professorPic(o.prof);
    const look = CALLERS[{ sibling: o.sibling, senior: o.senior === 'female' ? 'seniorF' : 'seniorM', friend: o.odd ? 'friendA' : 'friendB', classmate: o.odd ? 'friendA' : 'friendB' }[kind] || kind];
    const pic = look ? bust(o.mood || 'plain', look) + (look.add || '')
      : '<path d="M10 112c0-28 14-36 38-36s38 8 38 36z" fill="#5c6f69"/><ellipse cx="48" cy="48" rx="25" ry="28" fill="#5c6f69"/><path d="M40 42q1-9 9-8 9 1 7 9-1 5-8 8v5" stroke="#eef2e6" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="48" cy="64" r="3" fill="#eef2e6"/>';
    return `<svg viewBox="0 0 96 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rect(0, 0, 96, 112, look ? look.back : '#a9b8b1')}${pic}</svg>`;
  }

  /* 結局圖：同一個主角，手上的東西不一樣。畫在 320×360 的範圍裡 */
  const cap = '<path d="M160 34l112 40-112 40L48 74z" fill="#15191a"/><path d="M104 94v24q56 22 112 0V94l-56 20z" fill="#262c2d"/><path d="M160 74l86 14v40" stroke="#f7d74a" stroke-width="5" fill="none"/><circle cx="246" cy="132" r="8" fill="#f7d74a"/>';
  const scroll = '<g transform="rotate(-18 236 306)"><rect x="176" y="290" width="120" height="30" rx="8" fill="#f4eecb"/><rect x="228" y="286" width="16" height="38" fill="#c9474f"/></g>';
  const cup = '<path d="M206 236h76l-10 100q-1 8-10 8h-36q-9 0-10-8z" fill="#f0cf9a"/><path d="M210 270h68l-7 66q-1 8-10 8h-34q-9 0-10-8z" fill="#c98f5b"/><path d="M200 228h88v12h-88z" fill="#eef2e6"/><path d="M250 228l12-52" stroke="#c9474f" stroke-width="9"/><g fill="#4a2a1c"><circle cx="228" cy="326" r="7"/><circle cx="246" cy="332" r="7"/><circle cx="262" cy="322" r="7"/></g>';
  const books = (x, n) => Array.from({ length: n }, (_, i) => rect(x + (i % 2) * 6, 328 - i * 20, 78, 18, ['#b3614c', '#5a7fa0', '#d6c26d', '#7f9c93'][i % 4], 3)).join('');
  const box = '<g transform="translate(0 50)"><path d="M62 262h196v84H62z" fill="#c9a172"/><path d="M62 262l-16-24h108v24zM258 262l16-24H154v24z" fill="#dcb88a"/><rect x="146" y="262" width="28" height="26" fill="#e9dcc0"/>' + '<rect x="190" y="206" width="36" height="34" rx="4" fill="#eef2e6"/><path d="M226 214c16 0 16 18 0 18" stroke="#eef2e6" stroke-width="5" fill="none"/></g>';
  const soup = '<g transform="translate(0 40) scale(1 0.9)"><path d="M36 300c30-54 62-60 124-60s94 6 124 60v60H36z" fill="#9fc7d8"/><path d="M160 242v118" stroke="#86b2c5" stroke-width="5"/><ellipse cx="160" cy="312" rx="58" ry="13" fill="#eef2e6"/><path d="M102 312q6 40 58 40t58-40z" fill="#eef2e6"/><ellipse cx="160" cy="311" rx="46" ry="8" fill="#e6a566"/><path d="M140 292c-8-14 8-18 0-32M166 290c-8-14 8-18 0-32" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/></g>';
  const ENDINGS = {
    ontime: { back: '#2a6156', mood: 'good', art: cap + scroll }, late: { back: '#4a4a63', mood: 'good', art: cap + scroll },
    shop: { back: '#7a5a3a', mood: 'good', art: `<path d="M112 286h96v74h-96z" fill="#eef2e6"/>${cup}` },
    debt: { back: '#39505c', mood: 'plain', art: '<path d="M92 132q4-54 68-54t68 54z" fill="#5a7fa0"/><path d="M86 126h148q8 14-4 16H90q-12-2-4-16z" fill="#476784"/><rect x="186" y="280" width="62" height="40" rx="5" fill="#eef2e6"/><path d="M196 294h42M196 306h28" stroke="#6d7a72" stroke-width="5"/>' },
    phd: { back: '#33305a', mood: 'plain', art: books(18, 7) + books(222, 5) + '<rect x="228" y="150" width="62" height="70" rx="8" fill="#eef2e6"/><path d="M246 176q2-14 14-13 14 2 11 15-2 8-12 12v8" stroke="#33305a" stroke-width="6" fill="none"/><circle cx="259" cy="209" r="4" fill="#33305a"/>' },
    expired: { back: '#5b4a3f', mood: 'plain', art: box }, care: { back: '#1f3a47', mood: 'good', art: soup }
  };
  const ending = (id, gender) => `<svg class="ending-pic" viewBox="0 0 320 360" aria-hidden="true">${rect(0, 0, 320, 360, ENDINGS[id].back, 18)}<g transform="translate(35 72) scale(2.6)">${bust(ENDINGS[id].mood, gender)}</g>${ENDINGS[id].art}</svg>`;

  return {
    draw: (id, o) => ({ day: () => lab(Object.assign({}, o, { night: false })), night: () => lab(Object.assign({}, o, { night: true })), rent: () => rental(o), family: () => home(o) })[id](),
    matesAt, avatar, caller, ending, professor, professorPic
  };
})();
