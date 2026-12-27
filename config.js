/* 所有平衡數值都在這裡。文字在 events.js，邏輯在 game.js，畫面在 ui.js。
 *
 * 數值代號：
 *   progress 論文進度  sanity 精神  stress 壓力  favor 教授好感度  money 存款
 *   lit 文獻力  exp 實驗與分析力  insight 問題意識  social 人際關係
 *   slots 下個月被占用的時間格（−1 代表少一格） */
globalThis.GS_CONFIG = {
  version: 'v2-rc7-fix', // 顯示在開頭畫面，回報問題時用

  time: {
    slots: 4,
    gradMonth: 24, // 這個月起可以口試，當月畢業算準時
    maxMonth: 36,
    maxExtension: 4, // 休養最多讓修業年限延長幾個月
    maxBusy: 2 // 事件最多同時占用下個月幾格
  },

  /* ---- 起始狀態 ---- */
  start: { progress: 0, sanity: 80, stress: 15, favor: 50, lit: 10, exp: 10, insight: 10, social: 50 },
  defaultPlan: ['read', 'research', 'meeting', 'sleep'],
  alonePlan: ['read', 'read', 'sleep', 'leisure'], // 還沒有指導教授時

  /* ---- 人生開局 ----
   * home 是家裡每月給的錢，負數代表拿錢回家。homeStop 是存款到多少，家裡當月就先不匯。
   * noLoan 是家裡收入超過標準，不能辦就學貸款。
   * livingLoan 是每學期可以加貸的生活費：付學雜費以前的存款低於 below 才能借，amounts 是可以選的金額。
   * monthly 是每月固定的狀態變化，開局畫面會列出來 */
  backgrounds: {
    rich: { savings: 100000, home: { rent: 30000, family: 22000 }, needGrant: 0, tuition: 25000, homeStop: 150000, noLoan: true, livingLoan: {}, monthly: { sanity: 2 } },
    middle: { savings: 20000, home: { rent: 15000, family: 7000 }, needGrant: 0, tuition: 25000, homeStop: 100000, livingLoan: {}, monthly: { stress: 0.5 } },
    self: { savings: 10000, home: { rent: 0, family: 0 }, needGrant: 5000, tuition: 25000, livingLoan: { rent: { below: 50000, amounts: [20000, 80000] } }, monthly: { sanity: 1, stress: 1 } },
    support: { savings: 5000, home: { rent: -6000, family: -9000 }, needGrant: 10000, tuition: 0, livingLoan: { rent: { below: 50000, amounts: [40000, 95000] }, family: { below: 30000, amounts: [40000] } }, monthly: { sanity: 1.2, stress: 1.5 } } // 學雜費全額減免
  },
  livings: {
    rent: { monthly: {}, costs: { rent: 8000, utility: 1000, food: 9000, misc: 2000 } },
    family: { monthly: { sanity: -1, stress: -2 }, costs: { food: 3000, commute: 1500, misc: 500 } }
  },

  /* ---- 開局難度：[模擬畢業率, 準時率]（%），由 results/rc4-openings.csv 填入。改平衡後要重填 ----
   * 先看畢業率，都畢得了業時再用準時率分簡單和普通。一般家庭的準時率目標是 20–35%，所以簡單要 40% 以上 */
  difficulty: {
    rates: {
      rent: { rich: [100, 76], middle: [99, 23], self: [47, 2], support: [8, 0] },
      family: { rich: [100, 88], middle: [93, 24], self: [92, 16], support: [70, 3] }
    },
    levels: [{ id: 'easy', grad: 90, ontime: 40 }, { id: 'normal', grad: 75, ontime: 0 }, { id: 'hard', grad: 30, ontime: 0 }, { id: 'hell', grad: 0, ontime: 0 }]
  },

  /* ---- 金錢：金額由專案作者填寫，不要自行調整 ---- */
  money: {
    stipend: 8000,
    meritGrant: 10000, // 前一學期成績優等才能申請
    grantCost: { sanity: -4, stress: 2 }, // 準備申請資料的代價
    lowRunway: 3, // 還能撐少於幾個月算警告
    brokeCells: 2 // 存款歸零後，每月至少幾格打工，直到回正
  },

  /* ---- 行動（每格） ---- */
  actions: {
    course: { sanity: -4 },
    read: { sanity: -3, progress: 0.5, lit: 6, papers: 3 },
    research: { sanity: -7, progress: 4.2, exp: 2.2, papers: -1 },
    meeting: { sanity: -4, favor: 5, insight: 2 },
    work: { sanity: -7, money: 10000 },
    sleep: { sanity: 14.8, stress: -1 },
    leisure: { sanity: 5, stress: -7 },
    treat: { sanity: 6, stress: -11, money: -5000 } // 花錢放鬆，和休閒一起算同月遞減
  },
  // 同月重複時，第 1、2、3、4 格的效果倍率
  repeat: { sleep: [1, 0.6, 0.3, 0.1], leisure: [1, 0.6, 0.3, 0.1], treat: [1, 0.6, 0.3, 0.1] },
  papersMax: 9,
  noPapersRate: 0.55, // 沒有文獻存量時的研究倍率
  expDivisor: 250, // 研究倍率 = 1 + 實驗與分析力 / 這個數
  skillSoftCap: { above: 55, rate: 0.3 }, // 能力超過 55 後成長剩 3 成，偏科划不來

  researchLuck: [
    { id: 'smooth', p: 0.55, rate: 1.3 },
    { id: 'normal', p: 0.3, rate: 0.85 },
    { id: 'stuck', p: 0.15, rate: 0.2 }
  ],

  // 依月初數值決定整個月的倍率
  sanityRate: [{ min: 60, rate: 1 }, { min: 40, rate: 0.85 }, { min: 20, rate: 0.6 }, { min: 0, rate: 0.4 }],
  stressRate: [{ min: 80, rate: 0.5 }, { min: 60, rate: 0.7 }, { min: 40, rate: 0.88 }, { min: 0, rate: 1 }],

  /* ---- 每月固定變化，依序是碩一、碩二、碩三 ---- */
  yearly: [
    { sanity: -1.5, stress: 4, favorDecay: -2, missFavor: -2, missStress: 3 },
    { sanity: -1.5, stress: 5, favorDecay: -3, missFavor: -4, missStress: 5 },
    { sanity: -1.5, stress: 6, favorDecay: -4, missFavor: -5, missStress: 6 }
  ],
  extraStress: {
    lowRunway: 3,
    lowSanity: 4, lowSanityBelow: 30
  },
  exhausted: { forcedSleep: 2, stress: 8 }, // 精神歸零：下個月至少幾格要睡覺

  /* ---- 學年曆：第 1 個月是 9 月。學期 16 週（4 個月），中間是寒假和暑假 ---- */
  calendar: ['term', 'term', 'term', 'term', 'winter', 'term', 'term', 'term', 'term', 'summer', 'summer', 'summer'],

  /* ---- 修課：選課後整學期固定佔格 ---- */
  course: {
    credits: 24,
    creditsPer: 3,
    cells: { 1: [0, 1], 2: [1, 1], 3: [1, 2], 4: [2, 2] }, // 每月佔幾格：[平常, 期中和期末月]
    starts: [1, 6, 13, 18, 25, 30],
    months: 4,
    minMonths: 3, // 休養回來時，這學期至少還剩幾個月才能選課
    choices: [4, 3, 2, 1],
    failStress: 5, // 每被當一門
    // 考試在學期第幾個月，考試本身的壓力 = base + perCourse × 門數
    exams: {
      midterm: { at: 2, base: 0, perCourse: 1 },
      final: { at: 4, base: 1, perCourse: 1.25 }
    },
    // 成績 0–100。翹課每格扣分，考試時加上選項的分數和當時狀態的分數
    grade: {
      start: 75, skip: -10,
      pass: 60, failStep: 15, // 低於 pass 被當一門，每再低 failStep 分多當一門
      safe: 72, // 以上顯示穩定，pass 到這裡是危險，以下是快被當
      merit: 90, // 優等
      sanity: [{ min: 60, rate: 3 }, { min: 40, rate: 0 }, { min: 20, rate: -6 }, { min: 0, rate: -12 }],
      stress: [{ min: 80, rate: -10 }, { min: 60, rate: -5 }, { min: 40, rate: -2 }, { min: 0, rate: 0 }]
    }
  },

  /* ---- GPA（4.3 制） ----
   * table 是分數換 GPA，不及格是 0 而且學分照算。歷年 GPA 依學分加權，取到小數第 2 位。
   * score 是求職加成 =（GPA − base）× rate，raise 是起薪加成 */
  gpa: {
    max: 4.3,
    table: [
      { min: 90, gpa: 4.3 }, { min: 85, gpa: 4.0 }, { min: 80, gpa: 3.7 }, { min: 77, gpa: 3.3 }, { min: 73, gpa: 3.0 },
      { min: 70, gpa: 2.7 }, { min: 67, gpa: 2.3 }, { min: 63, gpa: 2.0 }, { min: 60, gpa: 1.7 }, { min: 0, gpa: 0 }
    ],
    score: { base: 3.0, rate: 3 },
    raise: [{ min: 3.7, rate: 0.1 }, { min: 3.3, rate: 0.05 }, { min: 2.3, rate: 0 }, { min: 0, rate: -0.05 }]
  },

  /* ---- 里程碑 ---- */
  milestones: {
    topic: { month: 11, cap: 25, need: { progress: 10, lit: 20 }, reward: { progress: 5, favor: 5 } },
    midterm: { month: 17, cap: 65, need: { progress: 45 }, reward: { progress: 5, favor: 5 } }
  },
  milestoneMiss: { favor: -2, stress: 3 }, // 第一次之後，每月重審沒過
  oral: { progress: 100, favor: 60 },

  retention: { favor: 90, refuseFavor: -35 }, // 好感度太高會被慰留，整局一次
  // 開飲料店：money 是存款扣掉就學貸款。打工格數確保這條路是自己走出來的
  shop: { money: 500000, workCells: 36 },

  /* ---- 抉擇的效果 ---- */
  choices: {
    topic: {
      safe: { sanity: 6, insight: 3 },
      own: { insight: 9, stress: 6 },
      hot: { favor: 4, insight: 5, sanity: -8 }
    },
    topicMiss: {
      push: { sanity: -10, lit: 4, progress: 1 },
      talk: { favor: -4, stress: -4, insight: 2 }
    },
    midterm: {
      accept: { favor: 4, stress: 6, insight: 3 },
      defend: { insight: 7, favor: -3, sanity: -5 },
      split: { insight: 4, slots: -1 }
    },
    midtermMiss: {
      push: { sanity: -10, progress: 2 },
      talk: { favor: -4, stress: -4, insight: 2 }
    },
    exam: {
      cram: { grade: 10, sanity: -10, stress: 3 },
      normal: { sanity: -4, stress: 0 },
      slack: { grade: -18, sanity: 2, stress: -3 }
    },
    // 放假的主題，開始放假時選一次。數字是放假期間每個月的效果
    winter: {
      home: { sanity: 12, stress: -6, favor: -1, money: -3000 },
      stay: { progress: 2, favor: 1, sanity: -6, stress: 2 },
      read: { lit: 6, sanity: -6, stress: 2 }, // 還沒有指導教授時，取代 stay
      job: { money: 9000, sanity: -6, stress: 2, favor: -1 }
    },
    summer: {
      intern: { money: 7000, insight: 1, sanity: -6, stress: 1, favor: -1 },
      stay: { progress: 1.5, favor: 1, sanity: -4, stress: 1 },
      rest: { sanity: 6, stress: -4, favor: -1, money: -3000 }
    },
    training: {
      serious: { sanity: -8, stress: 2, favor: 4 },
      handout: { sanity: 2, favor: -4 },
      tricks: { stress: -3, insight: 1, sanity: -3 }
    },
    // 存款歸零：選一份工作。薪水就是打工的薪水，這裡只有適應的代價
    broke: {
      store: { sanity: -4 },
      tea: { stress: 3 }
    },
    // 求助一律有明確好處，代價只有少量時間或錢
    help: {
      friend: { stress: -10, sanity: 6, money: -500 },
      counsel: { stress: -18, sanity: 4, slots: -1 },
      clinic: { stress: -22, sanity: 8, money: -1500 },
      prof: { stress: -12, easeMonths: 3 }, // 幾個月內沒準備 meeting 不扣分
      rest: {},
      later: {}
    }
  },

  /* ---- 壓力 ---- */
  stress: {
    hint: 40, warn: 60, urgent: 80, max: 100,
    clear: 50, // 降到這以下，下次升高會重新提示
    warnCooldown: 4, // 兩次警訊至少隔幾個月
    askCooldown: 2 // 主動找人聊聊的間隔
  },
  rest: { months: 2, stressPerMonth: -32, sanityPerMonth: 25 },

  /* ---- 提醒 ---- */
  alerts: {
    sanity: 25,
    pace: [[0, 0], [11, 10], [17, 45], [24, 100]], // 論文進度的參考線
    paceGap: 15, paceFrom: 9,
    favorFrom: 18, // 從這個月起，預估好感度到口試時夠不夠
    maxWait: 3, // 提醒被其他抉擇擠掉，最多等幾個月
    favorEvery: 3 // 第 24 個月後還是不夠，每幾個月再提醒一次
  },

  /* ---- 能力養成 ----
   * 每格學到的 = 基本值 × 精神倍率 × 壓力倍率 × 同月重複倍率 */
  skill: {
    repeat: [1, 0.7, 0.4, 0.2], // 同一種行動同月重複，越後面學到越少
    noPapers: 0.4 // 沒讀論文就做研究，實驗與分析力只學到幾成
  },

  /* ---- 指導教授：天使和魔鬼各一半 ----
   * when 是找教授的月份：first 第一次、last 最後一次（一定要接受），0 是開局時就決定 */
  profs: {
    when: { stem: { first: 0, last: 0 }, bio: { first: 0, last: 0 }, biz: { first: 5, last: 10 }, hum: { first: 6, last: 10 } },
    angelChance: 0.5,
    aloneProgress: 0.3, // 還沒有教授時，論文進度只有幾成
    delay: { topic: 4, midterm: 10 }, // 里程碑至少排在找到教授的幾個月後
    // monthly 每月固定變化，miss 沒準備 meeting 的代價倍率，grow 三項能力的成長倍率
    angel: { monthly: { sanity: 0.3, stress: -0.3 }, miss: 0.7, grow: 0.8, autoGrow: 1.15, autoCells: 2 }, // 讀論文＋做研究滿 autoCells 格算自主
    demon: { monthly: { sanity: -0.2, stress: 0.2 }, miss: 1.3, grow: 1.15, tough: 2, toughMeeting: 1 } // 每月累積抗壓性，有準備 meeting 再多一點
  },

  /* ---- 暑訓學弟妹：碩一升碩二的 7、8 月，每月佔 1 格，不能拒絕 ----
   * monthly 是每月的負擔。怎麼帶的當下效果在 choices.training，帶完的回報在 reward */
  training: {
    fields: ['stem'], months: [11, 12],
    monthly: { sanity: -4, stress: 2 },
    reward: {
      serious: { exp: 4, insight: 2, progress: 2 },
      handout: { lit: 3, sanity: 3 },
      tricks: { sanity: 6, stress: -5 }
    }
  },

  /* ---- 求職：五個職缺，每個主要看一種能力 ----
   * 分數 = 主要能力 × main + 最弱的一項 × (1 − main) + GPA、抗壓性、人際關係的加減分 + 面試運氣，達到 need 就拿到 offer */
  jobs: {
    posts: ['good', 'good', 'normal', 'normal', 'poor'],
    salary: { good: 100000, normal: 70000, poor: 50000 }, // 遊戲設定，不是真實行情
    need: { good: 53, normal: 49, poor: 44 },
    main: 0.6,
    // 人際關係的加減分。lost 是少幾家面試
    social: [{ min: 65, score: 2, lost: 0 }, { min: 45, score: 0, lost: 0 }, { min: 35, score: -2, lost: 0 }, { min: 0, score: -4, lost: 1 }],
    tough: 0.05, // 抗壓性每 1 點加幾分
    trained: 80, // 抗壓性到這裡，稱號可以是「訓練有素」
    gpaNeed: { 0: 3.3 }, // 第幾個職缺（從 0 起算）另外要求歷年 GPA
    parody: 0.7, // 好缺和普通用惡搞公司名的機率
    luck: 6, // 面試運氣，正負這麼多分
    secondRound: 15 // 0 個 offer 時休息後再投，門檻降低多少，而且至少會有一個
  },

  /* ---- 停頓：一個月最多跳幾個視窗，整場沒有上限 ----
   * 同一個月已經跳過一個視窗，而且壓力或存款接近 room 的線，
   * 第二個位置就留給「有人接住你」或打工，里程碑和事件往後延 */
  stops: { perMonth: 2, room: { stress: 85, money: 8000 } },

  /* ---- 隨機事件 ---- */
  eventChance: [1, 1, 0.3], // 依序是碩一、碩二、碩三。沒有考試和里程碑的月份才會抽
  eventGap: 4, // 這麼多個月沒有事件和電話，下一次一定抽得到
  followUpAfter: 2, // 後續劇情至少隔幾個月
  shortChance: 0.6,
  // 最近 3 場看過的事件和電話，權重乘上這個數（依序是上一場、上上場、再上一場）。只有一般玩家的瀏覽器會記
  recentRate: [0.02, 0.1, 0.35],

  /* ---- 小遊戲 ----
   * ready 是已經做好的款式，skill 是領域小遊戲會加的能力。
   * slots 是出現的時段：在 from 到 to 之間出現一次，那段時間排不進去就往後補，late 是最多晚幾個月。
   * 優先放在本來就不抽事件的月份（考試、里程碑），其他月份會取代當月的隨機事件。
   * apart 是兩次至少差幾個月，gap 是這麼多個月沒有時優先補上，max 是整場上限 */
  mini: {
    ready: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10'], // C6 刮刮樂只在爸爸的電話和練習室出現
    fields: { stem: 'S', bio: 'B', biz: 'M', hum: 'H' },
    skill: {
      S1: 'exp', S2: 'insight', S3: 'exp', S4: 'exp', S5: 'exp', S6: 'lit', S7: 'exp', S8: 'lit', S9: 'insight', S10: 'exp',
      B1: 'exp', B2: 'insight', B3: 'insight', B4: 'exp', B5: 'exp', B6: 'exp', B7: 'insight', B8: 'exp', B9: 'insight', B10: 'lit',
      M1: 'lit', M2: 'insight', M3: 'lit', M4: 'exp', M5: 'insight', M6: 'exp', M7: 'exp', M8: 'lit', M9: 'insight', M10: 'insight',
      H1: 'lit', H2: 'exp', H3: 'lit', H4: 'exp', H5: 'exp', H6: 'lit', H7: 'exp', H8: 'insight', H9: 'lit', H10: 'insight'
    },
    max: 15, apart: 2, gap: 4, late: 3,
    nearOral: 12, // 論文進度離口試不到這個數，就先不出其他小遊戲，把當月的名額留給口試的 C4
    eventPace: 0.46, // 事件數低於「月份 × 這個數」時，小遊戲不取代當月事件，兩個都出現
    nodFrom: 6, // C3 教授點頭從第幾個月開始，要那個月有放 meeting
    common: ['C5', 'C7', 'C8', 'C9', 'C10'],
    slots: [
      { kind: 'field', from: 7, to: 9 }, // 碩一下
      { kind: 'field', from: 10, to: 12 }, // 碩一暑假
      { kind: 'field', from: 13, to: 16 }, // 碩二上
      { kind: 'field', from: 17, to: 17 }, // 寒假。碩一寒假緊接著期末考的 C2，所以放碩二寒假
      { kind: 'field', from: 18, to: 21 }, // 碩二下
      { kind: 'common', from: 20, to: 24 }, // 碩二
      { kind: 'field', from: 25, to: 30 }, { kind: 'common', from: 26, to: 30 }, // 延畢後每 6 個月各一次
      { kind: 'field', from: 31, to: 36 }, { kind: 'common', from: 32, to: 36 }
    ],
    // 完美和不錯才有獎勵。field 的 skill 會換成那一款的能力；沒有教授時 progress 改成 lit
    rewards: {
      field: { perfect: { progress: 1, skill: 2 }, good: { progress: 0.5, skill: 1 } }, // 原本進度是 2 和 1，全部完美時太簡單，調降 1 輪
      C1: { perfect: { grade: 3 }, good: { grade: 1 } },
      C2: { perfect: { grade: 4 }, good: { grade: 2 } },
      C3: { perfect: { favor: 4 }, good: { favor: 2 } },
      C4: { perfect: { oral: 2 }, good: { oral: 1 } },
      C5: { perfect: { money: 2000 }, good: { money: 1000 } },
      C7: { perfect: { sanity: 4 }, good: { sanity: 2 } },
      C8: { perfect: { money: 1000 }, good: { money: 500 } },
      C9: { perfect: { progress: 1.5 }, good: { progress: 0.5 } },
      C10: { perfect: { stress: -4 }, good: { stress: -2 } }
    }
  },

  /* ---- 來電 ----
   * count 是前兩年的通數（隨機其中一個），念到 extra 的每個月份之後再多一通，整場最多 max 通。good 是好消息的機率。
   * miss 是不接熟人電話的代價，message 是之後補一則訊息的機率 */
  phone: {
    count: [4, 5], from: 2, to: 23, extra: [28, 33], max: 6, good: 0.55, miss: { social: -5 }, message: 0.6,
    lotto: { rich: 0.01, middle: 0.01, self: 0.03, support: 0.03 }, prize: 1000000 // 頭獎：整場的機率，由種子決定
  },

  /* ---- 前輩交辦：碩一，一場 1–2 次 ---- */
  duty: { fields: ['stem'], from: 3, to: 12, second: 0.3 },

  /* fields 是可以出現的領域，不寫就是都可以。when 是條件，weight 是抽到的權重（預設 1）。
   * 每個事件一場最多一次（once，預設就是，寫 false 才能重複）。
   * options 的順序和文字檔一致；有運氣成分的選項用 outcomes */
  events: {
    errors: { when: { from: 14 }, options: [
      { effects: { progress: 2, sanity: -15 } },
      { effects: { progress: 2, favor: -5 } },
      { effects: { progress: 2, sanity: -5, money: -2500 } }
    ] },
    failed: { when: { from: 3 }, options: [
      { effects: { progress: 2, favor: -4 } },
      { effects: { exp: 3, sanity: -8 } },
      { outcomes: [
        { p: 0.5, effects: { progress: 2 } },
        { p: 0.5, effects: { progress: -1, sanity: -8 } }
      ] }
    ] },
    software: { when: { from: 2 }, options: [
      { effects: { progress: 2, sanity: -13 } },
      { effects: { progress: 1, favor: -2 } },
      { effects: { progress: -1, sanity: 6 } }
    ] },
    midnight: { when: { from: 2 }, options: [
      { effects: { favor: 4, sanity: -8, stress: 4 } },
      { effects: { favor: -2, sanity: 4 } },
      { effects: { favor: 6, sanity: -14, stress: 4 } }
    ] },
    legacy: { when: { from: 3 }, options: [
      { effects: { exp: 3, progress: 1, sanity: -14 } },
      { effects: { progress: 3, sanity: -5, slots: -1 } },
      { effects: { progress: 1, favor: -3 } }
    ] },
    empty: { when: { from: 15 }, options: [
      { effects: { progress: 1, money: -3000 } },
      { effects: { progress: 2, favor: -5 } },
      { outcomes: [
        { p: 0.5, effects: { progress: 3, exp: 2, sanity: -12 } },
        { p: 0.5, effects: { sanity: -14 } }
      ] }
    ] },
    aircon: { when: { from: 2, months: [5, 6, 7, 8, 9, 10] }, options: [
      { effects: { sanity: 2, money: -1800 } },
      { effects: { progress: 1, sanity: -10 } },
      { effects: { progress: -1, sanity: 3 } }
    ] },
    disk: { when: { from: 3 }, options: [
      { effects: { progress: -2, favor: 2 } },
      { outcomes: [
        { p: 0.6, effects: { progress: 1, sanity: -2 } },
        { p: 0.4, effects: { favor: -6, sanity: -4 } }
      ] },
      { effects: { favor: 1, money: -2500 } }
    ] },
    ta: { when: { from: 3, months: [10, 11, 3, 4] }, options: [
      { effects: { money: 5000, favor: 2, sanity: -8, slots: -1 } },
      { effects: { money: 5000, favor: -4, sanity: -4 } },
      { effects: { favor: -2, sanity: 3 } }
    ] },
    reject: { when: { from: 14 }, options: [
      { effects: { progress: 3, sanity: -9, slots: -1 } },
      { effects: { progress: 1, money: -2500 } },
      { effects: { insight: 2, sanity: 2, favor: -3 } }
    ] },
    recruit: { when: { from: 7 }, options: [
      { effects: { sanity: 6, stress: -3, favor: -4 } },
      { effects: { favor: 4, sanity: -8, stress: 5 } },
      { effects: { favor: 2, sanity: -4, money: -1500 } }
    ] },
    bonus: { when: { from: 4 }, options: [
      { effects: { stress: -3, money: -2500 } },
      { effects: { progress: 1, sanity: -8 } },
      { effects: { money: 5000, sanity: -9, favor: -2 } }
    ] },
    report: { when: { from: 5 }, options: [
      { effects: { favor: 5, sanity: -16 } },
      { effects: { progress: 1, favor: -3 } },
      { effects: { favor: 3, slots: -1 } }
    ] },
    family: { when: { from: 10 }, options: [
      { effects: { money: 2000, stress: 5 } },
      { effects: { insight: 1, sanity: -6 } },
      { effects: { progress: 1, sanity: -5, stress: 4 } }
    ] },
    bumped: { when: { from: 6 }, options: [
      { effects: { favor: -3, stress: -1 } },
      { effects: { money: -2500 } },
      { outcomes: [
        { p: 0.5, effects: { exp: 2, sanity: -4 } },
        { p: 0.5, effects: { favor: -4, stress: 5 } }
      ] }
    ] },
    wrongdata: { when: { from: 4 }, options: [
      { effects: { progress: 1, favor: 3, sanity: -14 } },
      { effects: { favor: -3, stress: -3 } },
      { effects: { lit: 2, favor: -2, sanity: -2 } }
    ] },
    simple: { when: { from: 2 }, options: [
      { effects: { progress: 1, favor: 4, sanity: -14, stress: 2 } },
      { effects: { progress: 2, favor: -2, money: -1500 } },
      { effects: { progress: 1, favor: -3, sanity: -2 } }
    ] },
    groupwork: { when: { from: 2, enrolled: true, months: [10, 11, 12, 2, 3, 4, 5] }, options: [
      { effects: { insight: 1, favor: 2, sanity: -10 } },
      { effects: { insight: 1, sanity: 3, stress: 4 } },
      { effects: { money: -2000, sanity: -3, stress: -2 } }
    ] },
    update: { when: { from: 2 }, options: [
      { effects: { progress: 1, sanity: -9 } },
      { outcomes: [
        { p: 0.5, effects: { progress: 1, sanity: -2 } },
        { p: 0.5, effects: { sanity: -6, stress: 3 } }
      ] },
      { effects: { progress: -1, sanity: 5 } }
    ] },
    abroad: { when: { from: 13 }, options: [
      { effects: { insight: 2, favor: 2, stress: -1, money: -6000 } },
      { effects: { insight: 2, sanity: -8 } },
      { effects: { favor: 2, sanity: -5, stress: 1 } }
    ] },
    banquet: { weight: 8, when: { from: 24 }, options: [
      { effects: { favor: 3, sanity: -6, money: -1500 } },
      { effects: { progress: 2, stress: 4, money: -1500 } },
      { effects: { progress: 1, favor: -3, sanity: 1 } }
    ] },
    filename: { when: { from: 12 }, options: [
      { effects: { progress: 2, sanity: -12 } },
      { outcomes: [
        { p: 0.5, effects: { progress: 1 } },
        { p: 0.5, effects: { progress: -1, sanity: -4 } }
      ] },
      { effects: { progress: 1, favor: -2 } }
    ] },
    pivot: { when: { from: 8 }, options: [
      { effects: { favor: 5, insight: 1, progress: -3 } },
      { effects: { progress: 1, insight: 1, sanity: -9 } },
      { effects: { progress: 1, favor: -3 } }
    ] },
    sick: { when: { from: 2 }, options: [
      { effects: { sanity: 6, favor: -2, money: -500 } },
      { effects: { favor: 3, sanity: -10 } },
      { effects: { favor: 1, sanity: -4, stress: 1 } }
    ] },
    friend: { when: { from: 9 }, options: [
      { effects: { stress: -5, progress: -1, money: -1200 } },
      { effects: { stress: -3, sanity: -4 } },
      { effects: { progress: 1, stress: 3 } }
    ] },
    rentup: { when: { from: 6, living: ['rent'] }, options: [
      { effects: { money: -3000, stress: -1 } },
      { effects: { sanity: -4, stress: 1 } },
      { effects: { insight: 1, progress: -1, sanity: -2 } }
    ] },
    commute: { when: { from: 2, living: ['family'] }, options: [
      { effects: { progress: 1, sanity: -9 } },
      { effects: { favor: 1, money: -1500 } },
      { effects: { sanity: 5, favor: -3 } }
    ] },
    // 每個領域的故事不同，數值相同，所以領域不影響難度
    setback: { when: { from: 5 }, options: [
      { effects: { progress: 2, sanity: -13 } },
      { effects: { progress: 1, favor: -3 } },
      { effects: { progress: 2, sanity: -4, money: -3000 } }
    ] },
    // 天使教授專屬
    tea: { when: { prof: 'angel', from: 3 }, options: [
      { effects: { stress: -7, progress: -1 } },
      { effects: { progress: 2, insight: 1, sanity: -10 } },
      { effects: { progress: 1, favor: -2 } }
    ] },
    yourcall: { when: { prof: 'angel', from: 6 }, options: [
      { effects: { progress: 2, insight: 2, sanity: -12 } },
      { effects: { progress: 1, favor: -2 } },
      { effects: { progress: 2, money: -2500, sanity: -2 } }
    ] },
    nohurry: { when: { prof: 'angel', from: 8 }, options: [
      { effects: { progress: 3, sanity: -10, stress: 3 } },
      { effects: { sanity: 7, stress: -2, progress: -1 } },
      { effects: { progress: 1, insight: 1, sanity: -5 } }
    ] },
    praise: { when: { prof: 'angel', from: 12 }, options: [
      { effects: { insight: 3, sanity: -7 } },
      { effects: { progress: 2, insight: 1, stress: 5 } },
      { effects: { sanity: 5, stress: -2, progress: -1 } }
    ] },
    // 魔鬼教授專屬
    redink: { when: { prof: 'demon', from: 4 }, options: [
      { effects: { progress: 3, sanity: -14 } },
      { effects: { progress: 2, favor: -3 } },
      { effects: { insight: 3, sanity: -7 } }
    ] },
    rehearsal: { when: { prof: 'demon', from: 6 }, options: [
      { effects: { progress: 2, favor: 2, sanity: -14 } },
      { effects: { progress: 1, favor: -2, stress: -1 } },
      { effects: { progress: 1, insight: 1, money: -2000 } }
    ] },
    fivewhys: { when: { prof: 'demon', from: 8 }, options: [
      { effects: { insight: 4, sanity: -10 } },
      { effects: { lit: 3, sanity: -3, favor: -1 } },
      { effects: { insight: 2, sanity: 1, favor: -2 } }
    ] },
    backup: { when: { prof: 'demon', from: 14 }, options: [
      { effects: { progress: 2, favor: 2, sanity: -11 } },
      { effects: { insight: 2, progress: 1, stress: 3 } },
      { effects: { sanity: 8, stress: -2, progress: -1 } }
    ] },
    // 後續劇情：前一個事件發生幾個月後才會出現，文字依當時的選擇而不同
    legacy2: { when: { after: 'legacy' }, options: [
      { effects: { progress: 1, exp: 1, money: -2500 } },
      { effects: { exp: 3, sanity: -10 } },
      { effects: { stress: -4, progress: -1 } }
    ] },
    disk2: { when: { after: 'disk' }, options: [
      { effects: { favor: 3, sanity: -12 } },
      { effects: { favor: -3, stress: -3 } },
      { effects: { favor: 1, money: -2500 } }
    ] },
    ta2: { when: { after: 'ta', months: [10, 11, 12, 3, 4, 5] }, options: [
      { effects: { money: 5000, favor: 3, sanity: -9, slots: -1 } },
      { effects: { favor: 2, money: -1500, sanity: -3 } },
      { effects: { sanity: 4, favor: -3 } }
    ] },
    recruit2: { when: { after: 'recruit' }, options: [
      { effects: { insight: 2, favor: 2, sanity: -10 } },
      { effects: { progress: 1, favor: -3 } },
      { effects: { progress: 1, stress: 1, money: -2000 } }
    ] },
    reject2: { when: { after: 'reject' }, options: [
      { effects: { progress: 3, sanity: -12, stress: 3 } },
      { effects: { progress: 1, favor: -2 } },
      { effects: { progress: 2, money: -4000 } }
    ] },
    // 理工資訊類
    booking: { fields: ['stem'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { progress: 1, social: 2, sanity: -3, money: -1500 } },
      { effects: { progress: 2, sanity: -13 } },
      { effects: { lit: 3, progress: -1, social: 1 } }
    ] },
    probe: { fields: ['stem'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { social: 3, exp: 1, sanity: -8 } },
      { effects: { progress: 1, money: -2800 } },
      { effects: { progress: 1, social: -4 } }
    ] },
    german: { fields: ['stem'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { exp: 3, sanity: -9 } },
      { effects: { progress: 1, money: -3000 } },
      { outcomes: [
        { p: 0.5, effects: { progress: 2 } },
        { p: 0.5, effects: { progress: -1, stress: 3 } }
      ] }
    ] },
    test123: { fields: ['stem'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { progress: 2, sanity: -10 } },
      { effects: { progress: -1, sanity: 4, insight: 1 } },
      { effects: { social: 4, money: -1500, sanity: -1 } }
    ] },
    shortage: { fields: ['stem'], weight: 3.5, when: { from: 5 }, options: [
      { effects: { exp: 2, progress: 1, sanity: -12 } },
      { effects: { progress: 2, money: -5000 } },
      { effects: { lit: 2, progress: 1, favor: -2, sanity: -3 } }
    ] },
    itworks: { fields: ['stem'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { sanity: 5, insight: -1 } },
      { effects: { exp: 3, insight: 1, sanity: -11 } },
      { effects: { favor: 3, stress: 4 } }
    ] },
    static: { fields: ['stem'], weight: 3.5, when: { from: 3, months: [11, 12, 1, 2] }, options: [
      { effects: { progress: 1, money: -2500 } },
      { effects: { exp: 2, progress: 1, sanity: -12 } },
      { effects: { favor: -2, social: 1, sanity: 2, stress: -1 } }
    ] },
    cookie: { fields: ['stem'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { sanity: 3, money: -500 } },
      { effects: { exp: 3, sanity: -9 } },
      { effects: { social: 3, sanity: 2, progress: -1 } }
    ] },
    vendor: { fields: ['stem'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { insight: 2, sanity: -7 } },
      { effects: { sanity: 4, favor: -2 } },
      { effects: { social: 3, sanity: -3 } }
    ] },
    powerbill: { fields: ['stem'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { exp: 2, social: 2, sanity: -8 } },
      { effects: { sanity: 6, progress: -1 } },
      { effects: { progress: 1, favor: -2 } }
    ] },
    // 醫藥生農類
    mold: { fields: ['bio'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { exp: 2, progress: 1, sanity: -14 } },
      { effects: { progress: 1, sanity: -1, money: -2800 } },
      { effects: { insight: 1, sanity: -1, social: -3 } }
    ] },
    feeding: { fields: ['bio'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { progress: 2, sanity: -15 } },
      { effects: { progress: 1, social: 3, sanity: -11 } },
      { effects: { sanity: 3, progress: -1 } }
    ] },
    pipette: { fields: ['bio'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { progress: 2, money: -5000, stress: 2 } },
      { effects: { progress: 1, exp: 1, sanity: -12 } },
      { effects: { sanity: 4, progress: -1 } }
    ] },
    freezer: { fields: ['bio'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { progress: 1, social: 2, sanity: -13 } },
      { effects: { favor: 2, progress: -1, stress: 2 } },
      { effects: { progress: 1, money: -2800, stress: 2 } }
    ] },
    mouse: { fields: ['bio'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { sanity: 2, progress: -1 } },
      { effects: { exp: 2, sanity: -7, money: -800 } },
      { effects: { insight: 2, favor: -2, stress: 2 } }
    ] },
    zero: { fields: ['bio'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { social: 4, sanity: -9 } },
      { effects: { progress: 1, money: -2800, stress: 2 } },
      { effects: { progress: 1, sanity: 1, favor: -3 } }
    ] },
    irb: { fields: ['bio'], weight: 3.5, when: { from: 5 }, options: [
      { effects: { lit: 1, progress: 1, sanity: -11 } },
      { effects: { progress: 1, social: 2, money: -1800, sanity: -5 } },
      { outcomes: [
        { p: 0.5, effects: { progress: 2, stress: 2 } },
        { p: 0.5, effects: { progress: -1, stress: 6 } }
      ] }
    ] },
    birds: { fields: ['bio'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { favor: 4, sanity: -15 } },
      { effects: { insight: 1, money: -1200, sanity: -4 } },
      { effects: { progress: 1, money: -3000, stress: 2 } }
    ] },
    cotton: { fields: ['bio'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { social: 4, favor: -1, sanity: -4 } },
      { effects: { progress: 1, exp: 1, sanity: -11 } },
      { effects: { sanity: 3, progress: -1 } }
    ] },
    labels: { fields: ['bio'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { progress: 1, exp: 1, sanity: -13 } },
      { effects: { progress: 1, money: -2800, stress: 2 } },
      { effects: { sanity: 2, progress: -1 } }
    ] },
    // 商管法政類
    socket: { fields: ['biz'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { progress: 1, social: 2, sanity: -7 } },
      { effects: { progress: 1, sanity: -3, money: -600 } },
      { effects: { insight: 2, progress: -1 } }
    ] },
    merged: { fields: ['biz'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { progress: 2, sanity: -13 } },
      { effects: { sanity: 4, progress: -1 } },
      { effects: { progress: 1, social: 1, money: -1800, sanity: -2 } }
    ] },
    align: { fields: ['biz'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { insight: 1, social: 3, sanity: -8 } },
      { effects: { sanity: 4, progress: -1 } },
      { effects: { insight: 2, stress: 1, social: -3 } }
    ] },
    raffle: { fields: ['biz'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { favor: 3, sanity: -4, stress: 1, money: -1000 } },
      { effects: { social: 2, sanity: 2, favor: -2 } },
      { effects: { insight: 1, social: 2, sanity: -5 } }
    ] },
    offrecord: { fields: ['biz'], weight: 3.5, when: { from: 5 }, options: [
      { effects: { progress: 1, insight: 1, sanity: -9 } },
      { effects: { progress: 1, favor: -2 } },
      { outcomes: [
        { p: 0.5, effects: { progress: 2, sanity: -2 } },
        { p: 0.5, effects: { sanity: -6, stress: 1 } }
      ] }
    ] },
    pricetag: { fields: ['biz'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { insight: 2, sanity: -4, stress: 1 } },
      { effects: { social: 4, stress: 2, sanity: -1 } },
      { effects: { money: 1500, social: -2, sanity: -1 } }
    ] },
    pvalue: { fields: ['biz'], weight: 3.5, when: { from: 6 }, options: [
      { effects: { progress: 2, sanity: -12 } },
      { effects: { insight: 3, favor: -3 } },
      { effects: { progress: 2, money: -4500 } }
    ] },
    verdict: { fields: ['biz'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { lit: 4, sanity: -10 } },
      { effects: { lit: 2, insight: 1, sanity: -6 } },
      { effects: { progress: 1, favor: -2 } }
    ] },
    crash: { fields: ['biz'], weight: 3.5, when: { from: 6 }, options: [
      { effects: { insight: 2, progress: 1, sanity: -11 } },
      { effects: { progress: 1, favor: -2 } },
      { effects: { insight: 1, social: 2, money: -2000, sanity: -1 } }
    ] },
    lastgroup: { fields: ['biz'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { insight: 2, sanity: -7 } },
      { effects: { progress: 1, stress: 2, sanity: -2 } },
      { outcomes: [
        { p: 0.5, effects: { social: 5, favor: 1 } },
        { p: 0.5, effects: { social: -2, stress: 4 } }
      ] }
    ] },
    // 人文社會類
    cafe: { fields: ['hum'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { progress: 1, sanity: -9 } },
      { effects: { sanity: 2, money: -600 } },
      { effects: { social: 4, stress: 3 } }
    ] },
    profbook: { fields: ['hum'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { lit: 3, favor: -1, sanity: -5 } },
      { effects: { sanity: 2, insight: 1, progress: -1 } },
      { effects: { lit: 3, money: -2500, stress: 1 } }
    ] },
    transcript: { fields: ['hum'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { social: 3, sanity: 1, progress: -1 } },
      { effects: { insight: 2, social: 1, sanity: -9 } },
      { effects: { progress: 1, money: -3000, stress: 1 } }
    ] },
    cabbage: { fields: ['hum'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { insight: 1, social: 4, sanity: -10 } },
      { effects: { progress: 1, sanity: -8 } },
      { effects: { social: 4, money: -2000 } }
    ] },
    pronounce: { fields: ['hum'], weight: 3.5, when: { from: 3 }, options: [
      { effects: { insight: 2, stress: 4 } },
      { effects: { lit: 3, sanity: -9 } },
      { effects: { sanity: 3, favor: -2 } }
    ] },
    notes: { fields: ['hum'], weight: 3.5, when: { from: 6 }, options: [
      { effects: { lit: 3, favor: 1, sanity: -12 } },
      { effects: { progress: 1, insight: 1, sanity: -10 } },
      { effects: { sanity: 2, stress: -1, favor: -2 } }
    ] },
    closing: { fields: ['hum'], weight: 3.5, when: { from: 2 }, options: [
      { effects: { progress: 1, insight: 1, sanity: -10 } },
      { effects: { insight: 2, sanity: -5, stress: 2 } },
      { effects: { sanity: 4, insight: -1, money: -300 } }
    ] },
    cursive: { fields: ['hum'], weight: 3.5, when: { from: 5 }, options: [
      { effects: { lit: 2, exp: 2, sanity: -13 } },
      { effects: { progress: 2, money: -4500, stress: 1 } },
      { effects: { social: 3, exp: 1, sanity: -8 } }
    ] },
    bookclub: { fields: ['hum'], weight: 3.5, when: { from: 3, months: [10, 11, 12, 3, 4, 5] }, options: [
      { effects: { lit: 3, sanity: -9 } },
      { effects: { sanity: 4, lit: -1, social: -2 } },
      { effects: { social: 5, sanity: -7, money: -500 } }
    ] },
    grandson: { fields: ['hum'], weight: 3.5, when: { from: 4 }, options: [
      { effects: { progress: 1, exp: 1, sanity: -11 } },
      { effects: { progress: 1, favor: -2, stress: 1 } },
      { effects: { social: 4, sanity: -5, money: -500 } }
    ] },
    // 每個領域都會遇到
    dog: { weight: 1.3, when: { from: 2 }, options: [
      { effects: { progress: 1, sanity: -6 } },
      { effects: { sanity: 4, stress: -1, progress: -1 } },
      { effects: { social: 2, money: -300, sanity: -1 } }
    ] },
    elevator: { weight: 1.3, when: { from: 3 }, options: [
      { effects: { favor: 3, stress: 3, sanity: -3 } },
      { effects: { social: 2, sanity: 1, favor: -1 } },
      { effects: { stress: -2, sanity: -5 } }
    ] },
    fakeref: { weight: 1.3, when: { from: 2 }, options: [
      { effects: { lit: 3, sanity: -7 } },
      { outcomes: [
        { p: 0.7, effects: { progress: 1 } },
        { p: 0.3, effects: { favor: -4, stress: 2 } }
      ] },
      { effects: { insight: 3, sanity: -8 } }
    ] },
    typhoon: { weight: 1.3, when: { from: 3, months: [7, 8, 9, 10] }, options: [
      { effects: { favor: 2, sanity: -6 } },
      { effects: { sanity: 5, favor: -2 } },
      { effects: { progress: 1, sanity: -3, favor: -1 } }
    ] },
    drill: { weight: 1.3, when: { from: 2 }, options: [
      { effects: { progress: 1, sanity: -5, money: -500 } },
      { effects: { social: 2, favor: 1, sanity: -7 } },
      { effects: { sanity: 3, stress: -1, progress: -1 } }
    ] },
    umbrella: { weight: 1.3, when: { from: 2 }, options: [
      { effects: { insight: 1, sanity: -4 } },
      { effects: { sanity: 1, money: -800 } },
      { effects: { social: 2, sanity: -3 } }
    ] },
    bento: { weight: 1.3, when: { from: 2 }, options: [
      { effects: { social: 5, sanity: -5 } },
      { effects: { money: 500, social: -1, sanity: -1 } },
      { effects: { lit: 2, sanity: -4 } }
    ] },
    copier: { weight: 1.3, when: { from: 2 }, options: [
      { effects: { exp: 1, social: 1, sanity: -5 } },
      { effects: { sanity: 1, money: -900 } },
      { effects: { sanity: 2, favor: -1 } }
    ] },
    redbomb: { weight: 1.3, when: { from: 6 }, options: [
      { effects: { social: 6, money: -3600 } },
      { effects: { social: 2, sanity: 2, money: -1800 } },
      { effects: { sanity: 2, social: -3 } }
    ] },
    invoice: { weight: 1.3, when: { from: 2 }, options: [
      { effects: { social: 3, money: -100 } },
      { effects: { money: 200, sanity: 3, lit: -1 } },
      { effects: { sanity: 4, progress: -1, insight: 1 } }
    ] },
    // 前輩交辦：理工資訊類碩一，一場 1–2 次。三個選項的方向都一樣，只有內容不同
    dutytable: { duty: true, fields: ['stem'], when: { to: 12 }, options: [
      { effects: { sanity: -12, lit: 2, stress: 2, favor: 2, social: 5 } },
      { effects: { sanity: -4, stress: 1 } },
      { effects: { favor: -2, social: -2 } }
    ] },
    dutyrun: { duty: true, fields: ['stem'], when: { to: 12 }, options: [
      { effects: { sanity: -12, exp: 2, stress: 2, favor: 2, social: 5 } },
      { effects: { sanity: -4, stress: 1 } },
      { effects: { favor: -2, social: -2 } }
    ] },
    dutyfigs: { duty: true, fields: ['stem'], when: { to: 12 }, options: [
      { effects: { sanity: -12, insight: 1, stress: 2, favor: 2, social: 5 } },
      { effects: { sanity: -4, stress: 1 } },
      { effects: { favor: -2, social: -2 } }
    ] },
    dutyguard: { duty: true, fields: ['stem'], when: { to: 12 }, options: [
      { effects: { sanity: -12, exp: 1, stress: 2, favor: 2, social: 5 } },
      { effects: { sanity: -4, stress: 1 } },
      { effects: { favor: -2, social: -2 } }
    ] },
    dutycode: { duty: true, fields: ['stem'], when: { to: 12 }, options: [
      { effects: { sanity: -12, exp: 2, stress: 2, favor: 2, social: 5 } },
      { effects: { sanity: -4, stress: 1 } },
      { effects: { favor: -2, social: -2 } }
    ] },
    // 電話的後續：前面接過那通電話才會出現
    relatives: { when: { after: 'lotto' }, options: [
      { effects: { social: 5, sanity: -9 } },
      { effects: { social: 6, money: -6000 } },
      { effects: { progress: 1, social: -5 } }
    ] },
    director2: { when: { after: 'director' }, options: [
      { effects: { insight: 3, sanity: -9 } },
      { effects: { progress: 1, favor: -2 } },
      { effects: { stress: -2, social: 2, money: -1500, sanity: -2 } }
    ] },
    payback: { when: { after: 'lend', afterKey: [0] }, options: [
      { effects: { money: 2000, stress: 1 } },
      { effects: { social: 4, sanity: 3, money: -400 } }
    ] },
    treatback: { when: { after: 'heartbreak', afterKey: [0, 1] }, options: [
      { effects: { social: 3, stress: -3, progress: -1 } },
      { effects: { progress: 1, social: 1, sanity: -4 } }
    ] }
  },

  /* ---- 來電內容 ----
   * caller 是來電者，每種來電者都有好消息也有壞消息。good 決定算好消息還是壞消息。
   * lasting 是接完以後影響好幾個月的變化。頭獎 lotto 另外抽，還清貸款和生活費在 game.js */
  calls: {
    // 好消息
    lotto: { caller: 'mom', good: true, options: [{ effects: { money: 1000000, sanity: 20, stress: -20 } }] },
    dadmoney: { caller: 'dad', good: true, when: { background: ['rich', 'middle', 'self'] }, options: [{ effects: { money: 5000, stress: 1 } }, { effects: { social: 4, stress: -2 } }] },
    food: { caller: 'mom', good: true, when: { living: ['rent'] }, options: [{ effects: { social: 5, sanity: 3 } }, { effects: { sanity: 8, money: 1000 } }] },
    street: { caller: 'grandma', good: true, options: [{ effects: { sanity: 6, stress: -1 } }, { effects: { insight: 1, social: 4 } }] },
    video: { caller: 'grandpa', good: true, options: [{ effects: { social: 5, stress: -2, sanity: -1 } }, { effects: { sanity: 5, stress: -2 } }] },
    scratch: { caller: 'dad', good: true, options: [{ effects: { sanity: 5, social: 1 } }, { effects: { stress: -2, social: 2 } }] },
    sibpay: { caller: 'sibling', good: true, options: [{ effects: { sanity: 6, social: 1 } }, { effects: { social: 5, stress: -1, money: -300 } }] },
    concert: { caller: 'friend', good: true, options: [{ effects: { stress: -5, sanity: 4, social: 2, progress: -1 } }, { effects: { progress: 1, social: 1 } }] },
    fan: { caller: 'friend', good: true, options: [{ effects: { social: 5, sanity: -2 } }, { effects: { sanity: 3, social: 1 } }] },
    topgroup: { caller: 'classmate', good: true, when: { enrolled: true }, options: [{ effects: { social: 4, stress: -2, money: -500 } }, { effects: { progress: 1, insight: 1 } }] },
    olddata: { caller: 'senior', good: true, options: [{ effects: { progress: 2, sanity: -3 } }, { effects: { progress: 1, exp: 1, social: 1 } }] },
    goodmood: { caller: 'senior', good: true, options: [{ effects: { favor: 3, sanity: -2 } }, { effects: { stress: -4, favor: 1, progress: -0.5 } }] },
    subsidy: { caller: 'office', good: true, options: [{ effects: { money: 5000 } }, { effects: { insight: 2, money: 1500, sanity: -1 } }] },
    rentok: { caller: 'landlord', good: true, when: { living: ['rent'] }, options: [{ effects: { stress: -4, sanity: 1 } }, { effects: { stress: -2, social: 3, money: -300 } }] },
    idcard: { caller: 'unknown', good: true, options: [{ effects: { social: 4, sanity: 1, money: -100 } }, { effects: { sanity: 4, stress: -1 } }] },
    bookready: { caller: 'unknown', good: true, options: [{ effects: { lit: 4, sanity: -2 } }, { effects: { lit: 2, sanity: 3 } }] },
    howareyou: { caller: 'friend', good: true, options: [{ effects: { stress: -6, social: 1 } }, { effects: { social: 4, sanity: 4 } }] },
    // 壞消息
    director: { caller: 'senior', good: false, lasting: { months: 3, effects: { sanity: -3, stress: 2 } }, options: [{ effects: { favor: 4, social: 1, sanity: -4 } }, { effects: { progress: 1, favor: -1 } }] },
    moving: { caller: 'senior', good: false, options: [{ effects: { social: 5, sanity: -10, money: -600 } }, { effects: { sanity: -4, social: -2 } }] },
    earlier: { caller: 'senior', good: false, options: [{ effects: { favor: 2, sanity: -9, stress: 1 } }, { effects: { favor: -2, stress: 1 } }] },
    silence: { caller: 'prof', good: false, options: [{ effects: { stress: 3, favor: 1, sanity: -2 } }, { effects: { stress: 2, favor: -1, sanity: 1 } }] },
    dadcar: { caller: 'dad', good: false, when: { background: ['rich', 'middle'], home: true }, options: [{ effects: { money: -3000, social: 3 } }, { effects: { money: -1500, sanity: -5, social: 1 } }] },
    yoga: { caller: 'mom', good: false, when: { living: ['rent'] }, options: [{ effects: { social: 4, sanity: -4 } }, { effects: { stress: 1, money: -200, sanity: -1 } }] },
    uncle: { caller: 'mom', good: false, options: [{ effects: { social: 4, sanity: -7 } }, { effects: { social: 1, sanity: -3 } }] },
    partner: { caller: 'grandma', good: false, options: [{ effects: { stress: 2, sanity: 1 } }, { effects: { social: 5, sanity: -5 } }] },
    slippers: { caller: 'grandpa', good: false, options: [{ effects: { social: 5, sanity: -8 } }, { effects: { social: 2, sanity: -1, money: -1000 } }] },
    lend: { caller: 'sibling', good: false, options: [{ effects: { money: -2000, social: 4 } }, { effects: { social: -2, stress: 1 } }, { effects: { social: 1, sanity: -4 } }] },
    heartbreak: { caller: 'friend', good: false, options: [{ effects: { social: 7, sanity: -10 } }, { effects: { social: 4, sanity: -4, money: -500 } }] },
    mlm: { caller: 'friend', good: false, options: [{ effects: { insight: 1, sanity: -6, money: -200 } }, { effects: { social: -2, sanity: -1 } }] },
    corrupt: { caller: 'classmate', good: false, when: { enrolled: true }, options: [{ effects: { social: 5, sanity: -9 } }, { effects: { social: 1, stress: 2 } }] },
    scam: { caller: 'unknown', good: false, options: [{ effects: { sanity: -3, social: 1 } }, { effects: { sanity: 2, stress: 2 } }] },
    stamp: { caller: 'office', good: false, options: [{ effects: { sanity: -5 } }, { effects: { money: -200, social: -1, stress: 1 } }] },
    water: { caller: 'landlord', good: false, when: { living: ['rent'] }, options: [{ effects: { social: 1, sanity: -5 } }, { effects: { social: 3, money: -800, progress: -1 } }] },
    dadphone: { caller: 'dad', good: false, options: [{ effects: { social: 4, sanity: -6 } }, { effects: { social: 1, money: -500 } }] },
    // 反轉
    dogslipper: { caller: 'mom', good: true, options: [{ effects: { sanity: 4, social: 2 } }, { effects: { stress: -4 } }] },
    projector: { caller: 'prof', good: true, options: [{ effects: { favor: 3, sanity: -1 } }, { effects: { favor: 1, stress: -2, insight: 1 } }] },
    wedding: { caller: 'friend', good: false, options: [{ effects: { social: 6, money: -3600 } }, { effects: { social: 2, money: -2000 } }] },
    wrongnumber: { caller: 'dad', good: true, options: [{ effects: { social: 5, stress: -2, sanity: -1 } }, { effects: { progress: 0.5, social: 2, stress: -1 } }] }
  }
};
