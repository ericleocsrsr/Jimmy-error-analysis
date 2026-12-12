// ==================== 科目註冊表 ====================
// 未來要新增其他科目（如地理、數學、自然、國文）時：
// 1. 複製 data/_template.js 為 data/<科目id>.js 並填入錯題資料
// 2. 在下方 SUBJECTS 陣列中新增一筆設定即可！

window.SUBJECTS = [
  {
    id: "history",
    name: "國中歷史",
    shortName: "歷史",
    title: "國中歷史錯題複習站",
    description: "完整收錄第 1～4 冊講義與模擬考卷共 147 道實戰錯題，涵蓋臺灣史、中國史與當代東亞 10 大單元，附 16 組速記卡與 4 張總表。",
    updatedAt: "2026-12-12",
    icon: "landmark",
    accent: "#1e3a5f",
    accentHover: "#162d4a",
    storageKey: "jh_history_mastered_v1",
    questionCount: 147,
    dataFile: "data/history.js"
  },
  {
    id: "civics",
    name: "國中公民",
    shortName: "公民",
    title: "國中公民錯題複習站",
    description: "完整收錄第 1～4 冊講義與模擬考卷共 113 道實戰錯題，涵蓋政治、法律、權利救濟與青少年法規 10 大單元，附 14 組速記卡與 4 張總表。",
    updatedAt: "2026-12-12",
    icon: "scale",
    accent: "#b45309",
    accentHover: "#92400e",
    storageKey: "jh_civics_mastered_v1",
    questionCount: 113,
    dataFile: "data/civics.js"
  }
];
