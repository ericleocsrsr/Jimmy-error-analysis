// ==================== 科目註冊表 ====================
// 未來要新增其他科目（如生物、理化）時：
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
  },
  {
    id: "geography",
    name: "國中地理",
    shortName: "地理",
    title: "國中地理錯題複習站",
    description: "完整收錄第 1～4 冊講義與模擬考卷共 96 道實戰錯題，涵蓋臺灣、中國與世界地理 12 大單元，附 12 組速記卡與 3 張總表。",
    updatedAt: "2026-12-12",
    icon: "globe-2",
    accent: "#0f766e",
    accentHover: "#115e59",
    storageKey: "jh_geography_mastered_v1",
    questionCount: 96,
    dataFile: "data/geography.js"
  },
  {
    id: "chinese",
    name: "國中國文",
    shortName: "國文",
    title: "國中國文錯題複習站",
    description: "完整收錄講義與模擬考卷共 93 道實戰錯題，涵蓋形音義、成語修辭、國學常識、文言文與白話閱讀 7 大單元，附 12 組速記卡與 3 張總表。",
    updatedAt: "2026-12-12",
    icon: "feather",
    accent: "#be123c",
    accentHover: "#9f1239",
    storageKey: "jh_chinese_mastered_v1",
    questionCount: 93,
    dataFile: "data/chinese.js"
  },
  {
    id: "math",
    name: "國中數學",
    shortName: "數學",
    title: "國中數學錯題複習站",
    description: "完整收錄複習卷與會考模擬卷共 68 道實戰錯題，涵蓋多項式、平方根畢氏、數列級數與平面幾何 9 大單元，附 12 組速記卡與 3 張公式總表。",
    updatedAt: "2026-12-12",
    icon: "calculator",
    accent: "#4338ca",
    accentHover: "#3730a3",
    storageKey: "jh_math_mastered_v1",
    questionCount: 68,
    dataFile: "data/math.js"
  }
];
