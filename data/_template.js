// ==================== 新科目資料範本 ====================
// 使用方式：
// 1. 複製本檔案並改名，例如 data/geography.js（地理）、data/math.js（數學）
// 2. 將下方 `window.SUBJECT_DATA.template` 的 `template` 改成你的科目 id（例如 geography）
// 3. 填寫科目基本資訊、錯題（mistakes）、速記卡（flashcards）與對照表（tables）
// 4. 在 data/subjects.js 的 SUBJECTS 陣列中新增一筆對應的設定，即可上線！

window.SUBJECT_DATA = window.SUBJECT_DATA || {};
window.SUBJECT_DATA.template = {
  id: "template",                          // 英文代號，須與 data/subjects.js 的 id 一致
  name: "國中地理",                         // 顯示在總覽頁的科目名稱
  shortName: "地理",                        // 簡稱（用於統計標題與快速切換選單）
  title: "國中地理錯題複習站",               // 進入科目後的頁面標題
  updatedAt: "2026-12-12",                 // 更新日期
  subtitle: "2026-12-12 · 共收錄 2 道實戰錯題 · 預設遮蔽答案自測",
  accent: "#0f766e",                       // 主題色（建議：地理 #0f766e、公民 #b45309、數學 #4338ca、自然 #6d28d9、英文 #be123c）
  accentHover: "#115e59",                  // 按鈕懸停色
  storageKey: "jh_template_mastered_v1",   // 儲存精熟進度的 key（每個科目須不同！）

  // （選填）各單元搶分重點提示；沒填的單元會自動顯示該單元錯題的口訣
  unitTips: {
    "單元1 臺灣的地形與氣候": [
      "<strong>地形判讀</strong>：先看等高線疏密（密＝陡、疏＝緩），再看河流流向。",
      "<strong>季風氣候</strong>：冬季東北季風（迎風面北部多雨）、夏季西南季風（迎風面南部多雨）。"
    ]
  },

  // （選填）重點對照表，可放 0 至多張
  tables: [
    {
      title: "臺灣冬夏季風與降雨對照表",
      dotColor: "#0f766e",
      columns: ["季節", "盛行風向", "迎風面多雨區"],
      rows: [
        ["<strong>冬季</strong>", "東北季風", "基隆、宜蘭（東北部）"],
        ["<strong>夏季</strong>", "西南季風", "高雄、屏東（西南部）"]
      ]
    }
  ],

  // 錯題清單
  mistakes: [
    {
      id: 1,
      unit: "單元1 臺灣的地形與氣候",
      shortUnit: "單元1 地形與氣候",
      source: "考卷 地理1-1 · 第5題",
      reason: "圖表判讀失誤",              // 錯因類型可依科目自由命名，系統會自動統計並產生篩選選單
      question: "某地區冬季多雨、夏季相對較乾，且位於臺灣東北角，此現象主要受哪一種風向影響？",
      options: {
        A: "西南季風",
        B: "東北季風",
        C: "東南信風",
        D: "盛行西風"
      },
      userAnswer: "A",
      correctAnswer: "B",
      explanation: "冬季盛行東北季風，經過海面帶來水氣，遇雪山山脈與中央山脈阻擋在東北部（基隆、宜蘭）形成地形雨。",
      hook: "口訣：冬吹東北風 → 基隆宜蘭「竹風蘭雨」多冬雨。"
    }
  ],

  // （選填）翻轉速記卡
  flashcards: [
    {
      category: "單元1 · 氣候辨析",
      front: "東北季風 vs 西南季風",
      hint: "哪個季節吹？哪個地區是迎風面？",
      back: "<strong>冬季：東北季風</strong> → 臺灣東北部（基隆、宜蘭）迎風多雨。<br><strong>夏季：西南季風</strong> → 臺灣西南部（高屏）迎風多雨。",
      hook: "速記：冬東北（北濕南乾）、夏西南（全台皆雨、南更明顯）。"
    }
  ]
};
