// ==================== 科目註冊表 ====================
// 全七科完整收錄：歷史、公民、地理、國文、數學、生物、理化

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
    description: "完整收錄第 1～4 冊講義與模擬考卷共 109 道實戰錯題，涵蓋政治、法律、權利救濟與青少年法規 10 大單元，附 14 組速記卡與 4 張總表。",
    updatedAt: "2026-12-12",
    icon: "scale",
    accent: "#b45309",
    accentHover: "#92400e",
    storageKey: "jh_civics_mastered_v1",
    questionCount: 109,
    dataFile: "data/civics.js"
  },
  {
    id: "geography",
    name: "國中地理",
    shortName: "地理",
    title: "國中地理錯題複習站",
    description: "完整收錄第 1～4 冊講義與模擬考卷共 92 道實戰錯題，涵蓋臺灣、中國與世界地理 12 大單元，附 12 組速記卡與 3 張總表。",
    updatedAt: "2026-12-12",
    icon: "globe-2",
    accent: "#0f766e",
    accentHover: "#115e59",
    storageKey: "jh_geography_mastered_v1",
    questionCount: 92,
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
  },
  {
    id: "biology",
    name: "國中生物",
    shortName: "生物",
    title: "國中生物錯題複習站",
    description: "完整收錄講義與自然模擬卷共 151 道實戰錯題，涵蓋細胞、光合運輸、神經恆定、生殖遺傳與演化分類 8 大單元，附 12 組速記卡與 3 張總表。",
    updatedAt: "2026-12-12",
    icon: "dna",
    accent: "#15803d",
    accentHover: "#166534",
    storageKey: "jh_biology_mastered_v1",
    questionCount: 151,
    dataFile: "data/biology.js"
  },
  {
    id: "science",
    name: "國中理化",
    shortName: "理化",
    title: "國中理化錯題複習站",
    description: "完整收錄講義與自然模擬卷共 108 道實戰錯題，涵蓋測量密度、波動光學、熱學、化學反應與力學浮力 8 大單元，附 12 組速記卡與 3 張公式總表。",
    updatedAt: "2026-12-12",
    icon: "atom",
    accent: "#6d28d9",
    accentHover: "#5b21b6",
    storageKey: "jh_science_mastered_v1",
    questionCount: 108,
    dataFile: "data/science.js"
  }
];
