# 國中各科錯題分析與互動複習站（Jimmy Error Analysis）

網址：https://ericleocsrsr.github.io/Jimmy-error-analysis/

本專案已重構為**多科目共用架構**（純靜態網頁、免建置步驟、直接支援 GitHub Pages）：
- 首頁提供**科目總覽頁（Hub）**，顯示各科目的收錄題數與精熟進度。
- 每個科目共用同一套「弱點分析圖表 → 錯題本自測 → 重考特訓 → 翻轉速記卡與對照表」引擎，並保留各自的 `localStorage` 精熟紀錄。
- 支援獨立科目網址，例如：`?subject=history`

## 專案結構

```text
Jimmy-error-analysis/
├── index.html          # 共用主頁面（科目總覽 + 各科複習介面）
├── js/
│   └── app.js          # 共用互動引擎（自動統計圖表、錯因、前三名重災章節、測驗與速記卡）
├── data/
│   ├── subjects.js     # 科目註冊表（決定總覽頁顯示哪些科目）
│   ├── history.js      # 國中歷史完整資料（34 題錯題、12 張速記卡、2 張對照表）
│   └── _template.js    # 新增科目用的標準範本
└── README.md
```

## 如何新增下一個科目？（只要 2 步驟）

1. **建立科目資料檔**
   - 複製 `data/_template.js`，改名為例如 `data/geography.js`（地理）或 `data/math.js`（數學）。
   - 修改檔案內的 `window.SUBJECT_DATA.<科目id>`、基本資訊、`mistakes`、`flashcards` 與 `tables`。
   - 確保 `storageKey` 使用不重複的名稱（例如 `jh_geography_mastered_v1`）。

2. **在 `data/subjects.js` 註冊該科目**
   - 在 `window.SUBJECTS` 陣列中新增一筆物件，對應你的 `id`、`dataFile` 與 `questionCount`。

## 發布更新到 GitHub Pages

```bash
git add .
git commit -m "新增某某科目錯題資料"
git push origin main
```

推送後約 1～2 分鐘，GitHub Pages 就會自動更新上線。
