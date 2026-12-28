/* 正式開始前的教學，和「？」小百科的文字。
 * {大括號} 裡的數字由 tutorial.js 從 config.js 帶入，改平衡時不用改這裡。
 * pic 是示意圖：用空格隔開的圖案代號，畫法在 tutorial.js 的 pic()。 */
Object.assign(globalThis.GS_TEXT, {
  guide: {
    practice: '教學（練習用，不會影響正式遊戲）', skip: '跳過全部', next: '下一步', back: '上一步',
    ask: { title: '要先看教學嗎？', text: '10 個重點，可以動手試，隨時能跳過。', again: '你看過了，可以直接開始。', learn: '看教學（約 2 分鐘）', direct: '直接開始' },
    end: { title: '教學完成，正式開始', text: '練習的內容都不會留下來。接下來選角色和家庭背景，從第 1 個月全新開始。', go: '選角色' },
    gates: ['定題目', '中段報告', '口試'], need: ['好感度 {favor}', '{credits} 學分'],
    steps: {
      goal: { title: '目標：通過三道關卡', text: '論文進度到 {topic}、{midway}、{progress} 各有一關，口試還要好感度和學分。第 {ontimeMonth} 個月前畢業算準時，最晚第 {maxMonth} 個月。' },
      screen: {
        title: '主畫面在看什麼', text: '左邊一直看得到這幾個數字。點點看，它們各代表什麼。',
        pics: ['battery:35 > sleep > battery:80', 'pot:75 > leisure > pot:30', 'meeting > favor', 'work > money'],
        each: ['像電池，低於 {lowFrom} 做什麼都變慢。睡覺會充電。', '像壓力鍋，超過 {stressAt} 要小心，到 {stressMax} 會停下來休養。', '教授對你的印象。準備 meeting 會增加，口試要 {favor}。', '每月自動收支。不夠時排打工，或開學時借學貸。']
      },
      plan: { title: '生活配置：一個月 {slots} 格', text: '每個月決定時間怎麼用。先點一格，再選行動，把 {slots} 格排滿。', todo: '排滿之後，這裡會算出整個月的變化。' },
      month: { title: '過一個月', text: '剛才排的配置，按下去就會過完一個月。看看數字怎麼變。', before: '這是月初的狀況。', go: '過這個月', more: '再過一個月', after: '不管排什麼，壓力每個月都會自己 {n}，所以要留時間休息。' },
      card: { title: '本月狀況和組合技', text: '每月一張狀況卡，會改變某些行動的效果。某些行動排在一起，會觸發組合技。', todo: '這個月讀論文比較划算。把剩下兩格排成「讀論文」和「做研究」試試。', none: '這樣排沒有組合技，換一格試試。' },
      course: {
        title: '修課和考試', text: '畢業要 {credits} 學分，一門 3 學分。修課整學期佔格子，考試那個月佔更多。', pick: '修幾門？', exam: '考試怎麼準備？', usual: '平常的月份', busy: '期中、期末考的月份', same: '照平常的程度',
        each: ['分數最高，精神也掉最多。', '分數看平常的精神和壓力。', '省力氣，但低於 60 分會被當。']
      },
      prof: {
        title: '找教授：天使和魔鬼', text: '門後是誰要看運氣，兩種都能畢業。不同領域找教授的時間不一樣。',
        angel: ['每月壓力比較小，能力長得慢', '沒準備 meeting，扣得比較少', '「自主」：每月讀論文加做研究滿 {self} 格就會累積，研究越來越快'],
        demon: ['每月壓力比較大，能力長得快', '沒準備 meeting，扣得比較多', '「抗壓性」：每月都會累積，壓力越來越少，求職也加分'],
        fields: ['理工、醫藥生農：開學前就要找好', '商管法政：第 {bizFrom} 到 {bizTo} 個月', '人文社會：第 {humFrom} 到 {humTo} 個月']
      },
      stuck: { title: '進度停住的時候', text: '進度到 {topic} 就停了，不是做得不夠，是要先過關。右上角的「畢業關卡」會列出還缺什麼。', find: '現在是第 4 個月。點點看，缺的是哪一項？', progress: '進度 {topic}', prof: '有指導教授', month: '第 {topicMonth} 個月起', have: '這一項已經有了，再看看別的。', lack: '就是這一項。時間還沒到，先讀論文、睡覺，把能力和精神準備好。' },
      mini: { title: '小遊戲', text: '有些月份會出現，玩得好有小獎勵，跳過也不會扣分。沒拿到完美可以重來 {retryMax} 次，每次扣精神 {retry}。', game: 'C8', play: '玩一次簡單版', again: '再玩一次', back: '回教學', done: '這次的評價：{grade}。完美和不錯有獎勵，其他沒有獎懲。' },
      people: { title: '身邊的人和求助', text: '每個月可以找一個人，不佔格子，愛心多了會幫你。壓力太高時，壓力旁邊會出現「找人聊聊」。', todo: '找一個人，再按「找人聊聊」試試。', talk: '找人聊聊', met: '愛心多了半顆。滿 {helpAt} 顆，每學期會幫你一次。', helped: '壓力降了很多。求助一定有用，也不會影響畢業。' }
    },

    // F4 小百科
    wiki: {
      title: '小百科', set: '設定', replay: '想重看教學，可以從開頭畫面的「教學」進去。', other: '換一款', back: '回到遊戲', prev: '上一頁', nextPage: '下一頁',
      tabs: [
        { id: 'goal', name: '目標', pages: [
          { title: '三道關卡', pic: 'map', lines: ['進度滿 {topic} 定題目，滿 {midway} 中段報告，滿 {progress} 口試。', '沒過關以前，進度會停在那個數字。'] },
          { title: '口試要什麼', pic: 'progress favor credits', lines: ['進度 {progress}、好感度 {favor}、{credits} 學分，第 {oralMonth} 個月起。', '條件都到了，月底口試一定通過。'] },
          { title: '時間', pic: 'cal:24 > cal:36', lines: ['第 {ontimeMonth} 個月前畢業算準時。', '最晚第 {maxMonth} 個月。延畢也是畢業。'] }
        ] },
        { id: 'month', name: '每月流程', pages: [
          { title: '一個月怎麼過', pic: 'read research meeting sleep', lines: ['把 {slots} 格時間排滿，再按「過這個月」。', '按之前，可以先看「這個月全部加起來」。'] },
          { title: '本月狀況', pic: 'card > up', lines: ['第 {cardFrom} 個月起，每月一張，同一場不會重複。', '受影響的行動會標出倍率。'] },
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
