/* 新手教學和小百科的文字。每一步最多 25 個字（不算標點和空白），一次只教一件事。
 * {大括號} 裡的數字由 tutorial.js 從 config.js 帶入，改平衡時不用改這裡。
 * pic 是示意圖：用空格隔開的圖案代號，畫法在 tutorial.js 的 pic()。 */
Object.assign(globalThis.GS_TEXT, {
  guide: {
    skip: '跳過教學', next: '下一步', ok: '知道了', start: '開始報到', veteran: '我玩過了',
    // F1 開場的畢業地圖
    map: {
      title: '怎麼畢業', how: '每個月排 {slots} 格時間，挑一格親自動手。',
      gates: ['定題目', '中段報告', '口試'], need: ['好感度 {favor}', '{credits} 學分'],
      time: '第 {ontimeMonth} 個月前畢業算準時，最晚第 {maxMonth} 個月'
    },
    // F2 第一個月：照著點。id 是 tutorial.js 裡對應的動作
    first: {
      sanity: { title: '精神', text: '像電池，低了做什麼都變慢。睡覺會充電。', pic: 'battery:35 > sleep > battery:80' },
      stress: { title: '壓力', text: '像壓力鍋，一直升會撐不住。休閒能降壓。', pic: 'pot:75 > leisure > pot:30' },
      slots: { title: '生活配置', text: '每月 {slots} 格。先點格子，再選下面的行動。', pic: 'slot slot slot slot' },
      slot: { title: '換一格試試', text: '點這一格。', pic: 'tap' },
      action: { title: '選行動', text: '再點「睡覺」，把它放進去。', pic: 'sleep > slot' },
      hand: { title: '親自上場', text: '點這裡，這格由你親自動手，做得好效果更多。', pic: 'hand = x{perfect}' },
      auto: { title: '親自上場', text: '亮著的這格由你親自動手，做得好效果更多。', pic: 'hand = x{perfect}' },
      go: { title: '過這個月', text: '按下去，試做一次簡單版的小動作。', pic: 'slot slot hand slot' }
    },
    // F2 第 2、3 個月，還有 F3 第一次遇到才教。pop 標亮主畫面的一塊，in 放在視窗裡面
    hints: {
      card: { title: '本月狀況', text: '每月一張，有箭頭的行動效果會改變。', up: '這個月「{action}」比較划算。', pic: 'card > up' },
      combo: { title: '組合技', text: '{a}配{b}會觸發組合技，試試看。', pic: '{ida} + {idb} = bolt' },
      people: { title: '身邊的人', text: '每月能找一個人，不佔格子。愛心多會幫你。', pic: 'senior mate family' },

      stress: { title: '壓力超過 {stressAt}', text: '到 {stressMax} 會被迫休息。按「找人聊聊」降得最多。', pic: 'pot:80 > social > pot:40' },
      sanity: { title: '精神低於 {sanityAt}', text: '效果都會變差，先排睡覺或花錢放鬆。', pic: 'battery:20 > sleep > battery:70' },
      money: { title: '存款快用完', text: '排打工。開學時也可以借生活費，在學不用還。', pic: 'work > money' },
      favor: { title: '好感度可能不夠', text: '口試要 {favor}。多排準備 meeting 才追得上。', pic: 'meeting > favor' },
      late: { title: '進入碩三', text: '最晚第 {maxMonth} 個月畢業。照自己的步調走。', pic: 'cal:24 > cal:36' },
      gateTopic: { title: '進度停在 {topic}', text: '要先定題目。這裡列出還缺什麼，打勾就是有了。', pic: 'progress > lock' },
      gateMid: { title: '進度停在 {midway}', text: '要先中段報告。這裡列出還缺什麼。', pic: 'progress > lock' },
      angelSkill: { title: '天使：自主', text: '每月讀論文加做研究滿 {self} 格就 +1，沒有就 −1。', pic: 'angel read research > up' },
      demonSkill: { title: '魔鬼：抗壓性', text: '每月 +{tough}，準備 meeting 再 +1，會越來越耐壓。', pic: 'demon meeting > up' },

      semester: { text: '修課整學期固定佔格子，看每個選項還剩幾格。', pic: 'credits = slot' },
      professor: { text: '天使壓力小；魔鬼要求高，能力長得快。', pic: 'angel demon' },
      exam: { text: '越用功成績越好，精神和壓力的代價也越大。', pic: 'grade battery:40' },
      occupy: { text: '有事佔走時間，選一格讓出來。', pic: 'slot > no' },
      mini: { text: '先看示範，可以試玩，試玩不算分。', pic: 'hand > grade' },
      retry: { text: '再挑戰每次扣精神 {retry}，取最好的評價。', pic: 'battery:60 > battery:50' },
      event: { text: '每個選項都有得有失，看圖示和箭頭再選。', pic: 'up + down' },
      call: { text: '可以不接。沒接熟人的電話，人際會少一點。', pic: 'social > down' },
      holiday: { text: '放假不用上課。選一個重點，整個假期有效。', pic: 'cal:6 = leisure' },
      gate: { title: '畢業關卡', text: '過了這關，進度才能繼續往上。', pic: 'lock > progress' },
      training: { text: '暑假帶學弟妹，每月會佔掉一格。', pic: 'social = slot' },
      help: { text: '找人聊聊一定有用，不會被扣分。', pic: 'social > pot:30' },
      jobs: { text: '能力、GPA 和人際決定你拿到幾個 offer。', pic: 'lit exp insight > work' }
    },

    // F4 小百科
    wiki: {
      title: '小百科', set: '設定', replay: '重看帶路', reset: '重新開始教學', resetDone: '下次遇到會再教一次', other: '換一款', back: '回到遊戲', prev: '上一頁', nextPage: '下一頁',
      tabs: [
        { id: 'goal', name: '目標', pages: [
          { title: '三道關卡', pic: 'map', lines: ['進度滿 {topic} 定題目，滿 {midway} 中段報告，滿 {progress} 口試。', '沒過關以前，進度會停在那個數字。'] },
          { title: '口試要什麼', pic: 'progress favor credits', lines: ['進度 {progress}、好感度 {favor}、{credits} 學分，第 {oralMonth} 個月起。', '條件都到了，月底口試一定通過。'] },
          { title: '時間', pic: 'cal:24 > cal:36', lines: ['第 {ontimeMonth} 個月前畢業算準時。', '最晚第 {maxMonth} 個月。延畢也是畢業。'] }
        ] },
        { id: 'month', name: '每月流程', pages: [
          { title: '一個月怎麼過', pic: 'slot slot hand slot', lines: ['排 {slots} 格，挑一格親自上場，再按「過這個月」。', '親自上場花精神 {hand}，睡覺和休閒不用。'] },
          { title: '親自上場的評價', pic: 'hand = x{perfect}', lines: ['不錯 ×{good}，完美 ×{perfect}，沒做好也有 ×1。', '不想玩就按「這個月自動」。'] },
          { title: '本月狀況', pic: 'card > up', lines: ['第 {cardFrom} 個月起，每月一張。', '受影響的行動會標出倍率。'] },
          { title: '組合技', pic: 'read + research = bolt', lines: ['第 {comboFrom} 個月起，某些排法會觸發招式。', '每月最多 {comboMax} 種，找到的會收進圖鑑。'] },
          { title: '修課和考試', pic: 'credits = slot', lines: ['修課整學期固定佔格子，第 {midterm}、{final} 個月考試。', '翹課會扣成績，GPA 影響求職。'] }
        ] },
        { id: 'stats', name: '指標', pages: [
          { title: '精神', pic: 'battery:20 > sleep > battery:80', lines: ['低於 {lowFrom} 效果就開始變差，越低差越多。', '睡覺、休閒、花錢放鬆都能補。'] },
          { title: '壓力', pic: 'pot:80 > leisure > pot:30', lines: ['超過 {stressAt} 就要小心，到 {stressMax} 會停下來休息。', '休閒和花錢放鬆能降。「找人聊聊」降最多。'] },
          { title: '存款', pic: 'work > money', lines: ['每月自動收支，打工一格多 {wage}。', '開學時可以借學貸，在學不用還。'] },
          { title: '三種能力', pic: 'lit exp insight', lines: ['文獻力、實驗力、問題意識讓研究更快。', '畢業時也決定你拿到什麼工作。'] }
        ] },
        { id: 'prof', name: '教授', pages: [
          { title: '天使和魔鬼', pic: 'angel demon', lines: ['天使壓力小，能力長得慢。', '魔鬼壓力大，能力長得快。沒準備 meeting 扣得多。'] },
          { title: '天使：自主', pic: 'angel read research > up', lines: ['每月讀論文加做研究滿 {self} 格 +1，沒有 −1。', '越高，研究越快，沒準備 meeting 也不扣分。'] },
          { title: '魔鬼：抗壓性', pic: 'demon meeting > up', lines: ['每月 +{tough}，準備 meeting 再 +1。', '越高，每月壓力越少，求職也加分。'] }
        ] },
        { id: 'mini', name: '小遊戲', pages: [
          { title: '小遊戲', pic: 'demo', lines: ['左邊是對的，右邊是錯的，照著做就好。', '沒拿到完美可以再挑戰，每次扣精神 {retry}。'] },
          { title: '不想玩也可以', pic: 'auto', lines: ['每一款都能跳過，不會扣分。', '「設定」可以放寬時間，或全部關掉。'] }
        ] },
        { id: 'people', name: '身邊的人', pages: [
          { title: '每月找一個人', pic: 'senior mate family', lines: ['不佔格子，愛心 +0.5。', '{fade} 個月都沒找，愛心會少一點。'] },
          { title: '愛心 {helpAt} 顆', pic: 'social > ok', lines: ['前輩擋掉壞事件，同學給共筆，家人寄補給。', '每人每學期幫一次。滿 5 顆有一段小故事。'] },
          { title: '找人聊聊', pic: 'social > pot:30', lines: ['壓力大的時候，求助一定有用。', '不會扣分，也不會影響畢業。'] }
        ] }
      ]
    }
  }
});
