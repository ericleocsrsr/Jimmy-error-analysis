// ==================== MULTI-SUBJECT REVIEW ENGINE ====================
(function () {
  const SUBJECTS = window.SUBJECTS || [];
  const loadedScripts = new Set();

  // Active Subject State
  let activeSubject = null;
  let MISTAKES = [];
  let FLASHCARDS = [];
  let priorityUnits = [];
  let masteredIds = new Set();
  let missedIds = new Set();

  // UI State
  let currentTab = "dashboard";
  let hideAnswers = true;
  let fcIndex = 0;

  // Quiz State
  let quizQueue = [];
  let quizIdx = 0;
  let quizScore = 0;
  let quizAnswered = false;
  let quizWrongList = [];

  // Chart Instances
  let unitChartInst = null;
  let reasonChartInst = null;

  // ==================== STORAGE HELPERS ====================
  function missedKey(storageKey) {
    return storageKey + "_missed";
  }

  function readMasteredSet(storageKey) {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) return new Set(saved);
    } catch (e) {}
    return new Set();
  }

  function readMissedSet(storageKey) {
    return readMasteredSet(missedKey(storageKey));
  }

  function saveMastered() {
    if (!activeSubject) return;
    try {
      localStorage.setItem(activeSubject.storageKey, JSON.stringify([...masteredIds]));
    } catch (e) {}
  }

  function saveMissed() {
    if (!activeSubject) return;
    try {
      localStorage.setItem(missedKey(activeSubject.storageKey), JSON.stringify([...missedIds]));
    } catch (e) {}
  }

  // ==================== THEME & HELPERS ====================
  function applyTheme(accent, accentHover) {
    document.documentElement.style.setProperty("--accent", accent || "#1e3a5f");
    document.documentElement.style.setProperty("--accent-hover", accentHover || "#162d4a");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden", "toast-enter");
    void el.offsetWidth;
    el.classList.add("toast-enter");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2400);
  }

  function setHeaderIcon(iconName) {
    const box = document.getElementById("headerIconBox");
    box.innerHTML = `<i data-lucide="${iconName || "book-open-check"}" class="w-5 h-5"></i>`;
  }

  function getUrlSubjectId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("subject");
  }

  function updateUrlSubject(subjectId, replace = false) {
    const url = new URL(window.location.href);
    if (subjectId) {
      url.searchParams.set("subject", subjectId);
    } else {
      url.searchParams.delete("subject");
    }
    if (replace) {
      window.history.replaceState({ subject: subjectId }, "", url);
    } else {
      window.history.pushState({ subject: subjectId }, "", url);
    }
  }

  // Dynamically load subject JS file (works on both GitHub Pages and file://)
  function loadSubjectData(meta) {
    return new Promise((resolve, reject) => {
      if (window.SUBJECT_DATA && window.SUBJECT_DATA[meta.id]) {
        resolve(window.SUBJECT_DATA[meta.id]);
        return;
      }
      if (loadedScripts.has(meta.dataFile)) {
        reject(new Error("資料檔已載入，但找不到對應的 SUBJECT_DATA." + meta.id));
        return;
      }
      const script = document.createElement("script");
      script.src = meta.dataFile;
      script.onload = () => {
        loadedScripts.add(meta.dataFile);
        if (window.SUBJECT_DATA && window.SUBJECT_DATA[meta.id]) {
          resolve(window.SUBJECT_DATA[meta.id]);
        } else {
          reject(new Error("資料格式錯誤：找不到 SUBJECT_DATA." + meta.id));
        }
      };
      script.onerror = () => reject(new Error("無法載入檔案：" + meta.dataFile));
      document.body.appendChild(script);
    });
  }

  // ==================== HUB VIEW ====================
  function renderHub(pushUrl = false) {
    if (pushUrl) updateUrlSubject(null);
    activeSubject = null;
    applyTheme("#1e3a5f", "#162d4a");
    document.title = "國中各科錯題分析與互動複習站";

    // Header state for Hub
    document.getElementById("backToHubBtn").classList.add("hidden");
    document.getElementById("desktopTabsNav").classList.add("hidden");
    document.getElementById("desktopTabsNav").classList.remove("md:flex");
    document.getElementById("headerSubjectSelect").classList.add("hidden");
    document.getElementById("headerMasteryPill").classList.add("hidden");
    document.getElementById("headerMasteryPill").classList.remove("sm:flex");
    document.getElementById("mobileMenuBtn").classList.add("hidden");
    document.getElementById("mobileNav").classList.add("hidden");

    setHeaderIcon("book-open-check");
    document.getElementById("headerTitle").textContent = "國中各科錯題複習站";
    document.getElementById("headerSubtitle").textContent = "選擇科目開始弱點分析、自測刷題與速記複習";

    document.getElementById("view-subject").classList.add("hidden");
    document.getElementById("view-hub").classList.remove("hidden");

    // Aggregate stats
    let totalMistakes = 0;
    let totalMastered = 0;

    const cardsHtml = SUBJECTS.map(s => {
      const mSet = readMasteredSet(s.storageKey);
      const missSet = readMissedSet(s.storageKey);
      const count = s.questionCount || 0;
      const mastered = Math.min(mSet.size, count);
      const pct = count > 0 ? Math.round((mastered / count) * 100) : 0;
      totalMistakes += count;
      totalMastered += mastered;
      const missedBadge = missSet.size > 0
        ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">未一次答對 ${missSet.size} 題</span>`
        : "";

      return `
        <article data-open-subject="${s.id}" class="group cursor-pointer bg-white rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between">
          <div>
            <div class="h-1.5 w-full" style="background-color: ${s.accent || "#1e3a5f"}"></div>
            <div class="p-5 space-y-3">
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3">
                  <div class="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm" style="background-color: ${s.accent || "#1e3a5f"}">
                    <i data-lucide="${s.icon || "book-open"}" class="w-5 h-5"></i>
                  </div>
                  <div>
                    <h3 class="text-base font-bold text-slate-900 group-hover:text-slate-700">${s.name}</h3>
                    <p class="text-xs text-slate-400">更新日期：${s.updatedAt || "-"}</p>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 shrink-0">${count} 題</span>
              </div>

              <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${s.description || ""}</p>
            </div>
          </div>

          <div class="px-5 pb-5 pt-2 space-y-3">
            <div>
              <div class="flex items-center justify-between text-xs mb-1">
                <span class="text-slate-500 font-medium">精熟進度</span>
                <span class="font-bold text-emerald-700">${mastered} / ${count}（${pct}%）</span>
              </div>
              <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div class="bg-emerald-500 h-2 rounded-full transition-all duration-300" style="width: ${pct}%"></div>
              </div>
            </div>

            <div class="pt-1 flex items-center justify-between gap-2 text-xs font-semibold" style="color: ${s.accent || "#1e3a5f"}">
              <div class="flex items-center gap-2 flex-wrap">
                <span>進入弱點分析與重考特訓</span>
                ${missedBadge}
              </div>
              <i data-lucide="arrow-right" class="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform"></i>
            </div>
          </div>
        </article>`;
    }).join("");

    document.getElementById("hubSubjectCount").textContent = SUBJECTS.length;
    document.getElementById("hubTotalMistakes").textContent = totalMistakes;
    const totalPct = totalMistakes > 0 ? Math.round((totalMastered / totalMistakes) * 100) : 0;
    document.getElementById("hubMasteredPct").textContent = totalPct + "%";
    document.getElementById("hubSubjectsGrid").innerHTML = cardsHtml;

    if (window.lucide) lucide.createIcons();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==================== OPEN SUBJECT ====================
  async function openSubject(subjectId, pushUrl = true) {
    const meta = SUBJECTS.find(s => s.id === subjectId);
    if (!meta) {
      renderHub(false);
      return;
    }

    if (pushUrl) updateUrlSubject(subjectId);

    document.getElementById("view-hub").classList.add("hidden");
    document.getElementById("view-subject").classList.remove("hidden");
    document.getElementById("subjectLoading").classList.remove("hidden");
    ["dashboard", "mistakes", "quiz", "notes"].forEach(t => {
      document.getElementById("view-" + t).classList.add("hidden");
    });

    try {
      const data = await loadSubjectData(meta);
      activeSubject = data;
      MISTAKES = data.mistakes || [];
      FLASHCARDS = data.flashcards || [];
      masteredIds = readMasteredSet(data.storageKey);
      missedIds = readMissedSet(data.storageKey);
      fcIndex = 0;

      // Apply subject theme & header
      applyTheme(data.accent || meta.accent, data.accentHover || meta.accentHover);
      document.title = `${data.title || meta.title}｜國中錯題複習站`;
      setHeaderIcon(meta.icon || "book-open-check");
      document.getElementById("headerTitle").textContent = data.title || meta.title;
      document.getElementById("headerSubtitle").textContent =
        data.subtitle || `${data.updatedAt || ""} · 共收錄 ${MISTAKES.length} 道實戰錯題 · 預設遮蔽答案自測`;

      // Show subject header controls
      document.getElementById("backToHubBtn").classList.remove("hidden");
      document.getElementById("desktopTabsNav").classList.add("md:flex");
      document.getElementById("headerMasteryPill").classList.add("sm:flex");
      document.getElementById("mobileMenuBtn").classList.remove("hidden");

      // Populate quick subject switcher (show when > 1 subject)
      const switcher = document.getElementById("headerSubjectSelect");
      if (SUBJECTS.length > 1) {
        switcher.innerHTML = SUBJECTS.map(s =>
          `<option value="${s.id}" ${s.id === subjectId ? "selected" : ""}>${s.shortName || s.name}</option>`
        ).join("");
        switcher.classList.remove("hidden");
      } else {
        switcher.classList.add("hidden");
      }

      // Reset quiz panels
      document.getElementById("quizActivePanel").classList.add("hidden");
      document.getElementById("quizResultPanel").classList.add("hidden");
      document.getElementById("quizSetupPanel").classList.remove("hidden");

      // Reset filters
      document.getElementById("searchInput").value = "";
      document.getElementById("filterStatus").value = "ALL";
      hideAnswers = true;
      document.getElementById("hideAnswersToggle").checked = true;

      // Compute & render all subject sections
      computeDashboardSummary();
      populateFilterDropdowns();
      updateMasteryDisplays();
      renderMistakes();
      renderFlashcardSection();
      renderTables();

      document.getElementById("subjectLoading").classList.add("hidden");
      switchTab("dashboard");
      if (window.lucide) lucide.createIcons();
    } catch (err) {
      document.getElementById("subjectLoading").innerHTML = `
        <p class="font-bold text-rose-600">載入科目資料失敗</p>
        <p class="text-xs text-slate-500 mt-1">${err.message}</p>
        <button id="retryHubBtn" class="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">返回科目總覽</button>`;
      document.getElementById("retryHubBtn").addEventListener("click", () => renderHub(true));
    }
  }

  // ==================== DASHBOARD COMPUTATION & PRIORITY CARDS ====================
  function computeDashboardSummary() {
    const total = MISTAKES.length;
    const unitMap = {};
    MISTAKES.forEach(m => {
      if (!unitMap[m.unit]) {
        unitMap[m.unit] = { unit: m.unit, shortUnit: m.shortUnit || m.unit, count: 0, items: [] };
      }
      unitMap[m.unit].count++;
      unitMap[m.unit].items.push(m);
    });
    const sortedUnits = Object.values(unitMap).sort((a, b) => b.count - a.count);

    // KPI 1: Total mistakes
    document.getElementById("kpiTotalLabel").textContent = `總計${activeSubject.shortName || ""}錯題`;
    document.getElementById("kpiTotalCount").textContent = total;
    document.getElementById("kpiTotalUnits").textContent = `涵蓋 ${sortedUnits.length} 個核心單元`;

    // KPI 2: Top unit
    if (sortedUnits.length > 0) {
      const top = sortedUnits[0];
      const pct = total > 0 ? ((top.count / total) * 100).toFixed(1) : "0.0";
      document.getElementById("kpiTopUnitTitle").textContent = top.shortUnit;
      document.getElementById("kpiTopUnitSub").textContent = `${top.count} 題（佔全體 ${pct}%）`;
    } else {
      document.getElementById("kpiTopUnitTitle").textContent = "-";
      document.getElementById("kpiTopUnitSub").textContent = "尚無資料";
    }

    // Priority Top 3 units
    const top3 = sortedUnits.slice(0, 3);
    priorityUnits = top3.map(u => u.unit);
    const top3Sum = top3.reduce((acc, u) => acc + u.count, 0);
    const top3Pct = total > 0 ? ((top3Sum / total) * 100).toFixed(1) : "0.0";

    document.getElementById("prioritySubtitle").innerHTML =
      `前 ${top3.length} 名重災章節合計佔了 <strong class="text-rose-600">${top3Pct}%（${top3Sum}/${total}題）</strong>，優先攻克即可大幅拉分`;

    const styles = [
      {
        label: "第一優先",
        card: "border-rose-200 bg-rose-50/50",
        pill: "bg-rose-600 text-white",
        pct: "text-rose-700",
        btn: "border-rose-200 text-rose-700 hover:bg-rose-100"
      },
      {
        label: "第二優先",
        card: "border-orange-200 bg-orange-50/50",
        pill: "bg-orange-600 text-white",
        pct: "text-orange-700",
        btn: "border-orange-200 text-orange-700 hover:bg-orange-100"
      },
      {
        label: "第三優先",
        card: "border-amber-200 bg-amber-50/50",
        pill: "bg-amber-600 text-white",
        pct: "text-amber-800",
        btn: "border-amber-200 text-amber-800 hover:bg-amber-100"
      }
    ];

    const unitTips = activeSubject.unitTips || {};
    const grid = document.getElementById("priorityCardsGrid");
    grid.innerHTML = top3.map((u, idx) => {
      const st = styles[idx] || styles[2];
      const pct = total > 0 ? ((u.count / total) * 100).toFixed(1) : "0.0";
      const tips = unitTips[u.unit] || u.items.slice(0, 3).map(item => item.hook);
      const tipsHtml = tips.map(t => `<li>${t}</li>`).join("");

      return `
        <div class="rounded-xl border ${st.card} p-4 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${st.pill}">${st.label} · ${u.count} 題</span>
              <span class="text-xs font-semibold ${st.pct}">佔 ${pct}%</span>
            </div>
            <h3 class="font-bold text-slate-900 mb-1.5">${u.unit}</h3>
            <ul class="text-xs text-slate-700 space-y-1.5 leading-relaxed list-disc pl-4">${tipsHtml}</ul>
          </div>
          <button data-jump-unit="${u.unit}" class="mt-3 w-full py-1.5 rounded-lg bg-white border ${st.btn} text-xs font-semibold transition">
            查看本單元 ${u.count} 道錯題 →
          </button>
        </div>`;
    }).join("");
  }

  // ==================== MASTERY & TABS ====================
  function updateMasteryDisplays() {
    const count = masteredIds.size;
    const total = MISTAKES.length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    document.getElementById("headerMasteredCount").textContent = count;
    document.getElementById("headerTotalCount").textContent = total;
    document.getElementById("kpiMasteredPct").textContent = pct;
    document.getElementById("kpiMasteredBar").style.width = pct + "%";
    const unmOpt = document.querySelector('#quizScope option[value="UNMASTERED"]');
    if (unmOpt) {
      const rem = Math.max(0, total - count);
      unmOpt.textContent = `僅考尚未精熟的錯題（剩餘 ${rem} 題）`;
    }
  }

  function switchTab(tabName) {
    currentTab = tabName;
    ["dashboard", "mistakes", "quiz", "notes"].forEach(t => {
      document.getElementById("view-" + t).classList.toggle("hidden", t !== tabName);
    });
    document.querySelectorAll("[data-tab]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.getElementById("mobileNav").classList.add("hidden");
    if (tabName === "mistakes") renderMistakes();
    if (tabName === "dashboard") renderCharts();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==================== CHARTS ====================
  function renderCharts() {
    const unitCounts = {};
    MISTAKES.forEach(m => {
      const label = m.shortUnit || m.unit;
      unitCounts[label] = (unitCounts[label] || 0) + 1;
    });
    const sortedUnits = Object.entries(unitCounts).sort((a, b) => b[1] - a[1]);
    const uLabels = sortedUnits.map(x => x[0]);
    const uValues = sortedUnits.map(x => x[1]);
    const maxVal = uValues.length > 0 ? Math.max(...uValues) : 0;
    const redCut = Math.max(5, Math.ceil(maxVal * 0.7));
    let amberCut = Math.max(3, Math.ceil(maxVal * 0.4));
    if (amberCut >= redCut) amberCut = Math.max(2, redCut - 1);
    const uColors = uValues.map(v => v >= redCut ? "#dc2626" : v >= amberCut ? "#d97706" : "#3b82f6");

    const legendEl = document.getElementById("unitChartLegend");
    if (legendEl) {
      legendEl.textContent = `紅燈 ≥${redCut} 題需優先搶救 · 黃燈 ${amberCut}–${redCut - 1} 題加強鞏固 · 藍燈 ≤${amberCut - 1} 題考前瀏覽`;
    }

    if (unitChartInst) unitChartInst.destroy();
    const ctxU = document.getElementById("unitChart").getContext("2d");
    unitChartInst = new Chart(ctxU, {
      type: "bar",
      data: {
        labels: uLabels,
        datasets: [{
          label: "錯題數",
          data: uValues,
          backgroundColor: uColors,
          borderRadius: 6,
          barThickness: 20
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        onClick: (_, elements) => {
          if (elements.length > 0) {
            const clickedShort = uLabels[elements[0].index];
            const match = MISTAKES.find(m => (m.shortUnit || m.unit) === clickedShort);
            if (match) {
              document.getElementById("filterUnit").value = match.unit;
              switchTab("mistakes");
              showToast("已篩選：" + match.unit);
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.raw} 題（佔 ${((ctx.raw / MISTAKES.length) * 100).toFixed(1)}%）`
            }
          }
        },
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 2 } },
          y: { grid: { display: false }, ticks: { font: { size: 12 } } }
        }
      }
    });

    const reasonCounts = {};
    MISTAKES.forEach(m => {
      reasonCounts[m.reason] = (reasonCounts[m.reason] || 0) + 1;
    });
    const rEntries = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1]);
    if (rEntries.length > 0) {
      const [topName, topVal] = rEntries[0];
      document.getElementById("kpiTopReasonTitle").textContent = topName;
      document.getElementById("kpiTopReasonSub").textContent = `${topVal} 題 · 佔 ${((topVal / MISTAKES.length) * 100).toFixed(1)}%`;
    } else {
      document.getElementById("kpiTopReasonTitle").textContent = "-";
      document.getElementById("kpiTopReasonSub").textContent = "-";
    }

    if (reasonChartInst) reasonChartInst.destroy();
    const ctxR = document.getElementById("reasonChart").getContext("2d");
    const palette = [activeSubject.accent || "#1e3a5f", "#d97706", "#dc2626", "#0d9488", "#6366f1", "#ec4899"];
    reasonChartInst = new Chart(ctxR, {
      type: "doughnut",
      data: {
        labels: rEntries.map(x => x[0]),
        datasets: [{
          data: rEntries.map(x => x[1]),
          backgroundColor: rEntries.map((_, i) => palette[i % palette.length]),
          borderWidth: 2,
          borderColor: "#ffffff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "58%",
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 12, padding: 14, font: { size: 12 } } },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.label}：${ctx.raw} 題（${((ctx.raw / MISTAKES.length) * 100).toFixed(1)}%）`
            }
          }
        }
      }
    });
  }

  // ==================== POPULATE DROPDOWNS ====================
  function populateFilterDropdowns() {
    const units = [...new Set(MISTAKES.map(m => m.unit))];
    const reasons = [...new Set(MISTAKES.map(m => m.reason))];

    const filterUnit = document.getElementById("filterUnit");
    filterUnit.innerHTML = `<option value="ALL">全部單元（${MISTAKES.length} 題）</option>`;
    units.forEach(u => {
      const count = MISTAKES.filter(m => m.unit === u).length;
      const opt = document.createElement("option");
      opt.value = u;
      opt.textContent = `${u}（${count} 題）`;
      filterUnit.appendChild(opt);
    });

    const filterReason = document.getElementById("filterReason");
    filterReason.innerHTML = `<option value="ALL">全部錯因</option>`;
    reasons.forEach(r => {
      const count = MISTAKES.filter(m => m.reason === r).length;
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = `${r}（${count} 題）`;
      filterReason.appendChild(opt);
    });

    const priorityCount = MISTAKES.filter(m => priorityUnits.includes(m.unit)).length;
    const quizScope = document.getElementById("quizScope");
    quizScope.innerHTML = `
      <option value="UNMASTERED">僅考尚未精熟的錯題</option>
      <option value="MISSED">🔥 未一次答對（曾重考答錯，共 ${missedIds.size} 題）</option>
      <option value="PRIORITY">前三名重災章節（共 ${priorityCount} 題）</option>
      <option value="ALL">全部 ${MISTAKES.length} 道錯題</option>`;
    units.forEach(u => {
      const count = MISTAKES.filter(m => m.unit === u).length;
      const opt = document.createElement("option");
      opt.value = "UNIT:" + u;
      opt.textContent = `單獨練習：${u}（${count} 題）`;
      quizScope.appendChild(opt);
    });
  }

  function updateQuizScopeMissedLabel() {
    const opt = document.querySelector('#quizScope option[value="MISSED"]');
    if (opt) {
      opt.textContent = `🔥 未一次答對（曾重考答錯，共 ${missedIds.size} 題）`;
    }
  }

  // ==================== MISTAKE BANK RENDER ====================
  function renderMistakes() {
    const unitVal = document.getElementById("filterUnit").value;
    const reasonVal = document.getElementById("filterReason").value;
    const statusVal = document.getElementById("filterStatus").value;
    const query = document.getElementById("searchInput").value.trim().toLowerCase();

    const filtered = MISTAKES.filter(m => {
      if (unitVal !== "ALL" && m.unit !== unitVal) return false;
      if (reasonVal !== "ALL" && m.reason !== reasonVal) return false;
      const isM = masteredIds.has(m.id);
      const isMissed = missedIds.has(m.id);
      if (statusVal === "MASTERED" && !isM) return false;
      if (statusVal === "UNMASTERED" && isM) return false;
      if (statusVal === "MISSED" && !isMissed) return false;
      if (query) {
        const hay = (m.question + m.explanation + m.hook + m.unit + m.source + Object.values(m.options).join(" ")).toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    document.getElementById("visibleCount").textContent = filtered.length;
    const container = document.getElementById("mistakesContainer");

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
          <p class="font-semibold text-slate-700">找不到符合條件的錯題</p>
          <p class="text-xs mt-1">請嘗試放寬篩選條件或清除搜尋關鍵字</p>
        </div>`;
      return;
    }

    container.innerHTML = filtered.map(m => {
      const isMastered = masteredIds.has(m.id);
      const isMissed = missedIds.has(m.id);
      const optKeys = Object.keys(m.options);
      const optsHtml = optKeys.map(k => {
        let cls = "border-slate-200 bg-slate-50/70 text-slate-700";
        let badge = "";
        if (!hideAnswers) {
          if (k === m.correctAnswer) {
            cls = "border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold";
            badge = `<span class="ml-auto text-xs font-bold text-emerald-700">✓ 正解</span>`;
          } else if (k === m.userAnswer) {
            cls = "border-rose-300 bg-rose-50 text-rose-800 line-through decoration-rose-400";
            badge = `<span class="ml-auto text-xs font-bold text-rose-600">✗ 原誤選</span>`;
          }
        }
        return `<div class="px-3 py-2 rounded-lg border text-xs sm:text-sm flex items-center gap-2 ${cls}">
          <span class="font-bold">(${k})</span><span>${m.options[k]}</span>${badge}
        </div>`;
      }).join("");

      const analysisBlock = `
        <p><strong class="text-rose-700">錯誤原因分析：</strong><span class="text-slate-700">${m.reason}${m.userAnswer && m.userAnswer.length === 1 ? `（原誤選 ${m.userAnswer}）` : ""}</span></p>
        <p class="text-slate-700 leading-relaxed"><strong class="text-emerald-700">正確解題步驟（正解 ${m.correctAnswer}）：</strong>${m.explanation}</p>
        <p class="text-amber-800 font-semibold bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">💡 同類型複習建議：${m.hook}</p>`;

      return `
        <article class="bg-white rounded-2xl p-5 border ${isMastered ? "border-emerald-200 bg-emerald-50/10" : "border-slate-200"} shadow-sm space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold px-2.5 py-0.5 rounded-md bg-accent text-white">#${m.id}</span>
              <span class="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">${m.unit}</span>
              <span class="text-xs font-medium px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">${m.reason}</span>
              ${isMissed ? `<button data-clear-missed="${m.id}" title="點擊清除「未一次答對」標記" class="text-xs font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition">⚠ 未一次答對 ×</button>` : ""}
              <span class="text-xs text-slate-400">${m.source}</span>
            </div>
            <button data-toggle-master="${m.id}" class="px-3 py-1 rounded-full text-xs font-semibold border transition flex items-center gap-1 ${isMastered ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}">
              ${isMastered ? "✓ 已精熟" : "標記已精熟"}
            </button>
          </div>

          <h3 class="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">${m.question}</h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${optsHtml}</div>

          ${hideAnswers ? `
            <button data-reveal-single="${m.id}" class="text-xs font-semibold text-accent hover:underline">點擊偷看本題正解與解析</button>
            <div id="reveal-box-${m.id}" class="hidden rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm space-y-2">${analysisBlock}</div>
          ` : `
            <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm space-y-2">${analysisBlock}</div>
          `}
        </article>`;
    }).join("");
  }

  // ==================== QUIZ ENGINE ====================
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startQuiz(customPool = null) {
    let pool = customPool;
    if (!pool) {
      const scope = document.getElementById("quizScope").value;
      if (scope === "UNMASTERED") {
        pool = MISTAKES.filter(m => !masteredIds.has(m.id));
        if (pool.length === 0) {
          showToast("太棒了！所有錯題都已精熟，改為全部題目測驗");
          pool = [...MISTAKES];
        }
      } else if (scope === "MISSED") {
        pool = MISTAKES.filter(m => missedIds.has(m.id));
        if (pool.length === 0) {
          showToast("目前沒有「未一次答對」的題目，太厲害了！");
          return;
        }
      } else if (scope === "PRIORITY") {
        pool = MISTAKES.filter(m => priorityUnits.includes(m.unit));
      } else if (scope.startsWith("UNIT:")) {
        const u = scope.slice(5);
        pool = MISTAKES.filter(m => m.unit === u);
      } else {
        pool = [...MISTAKES];
      }
      const limit = parseInt(document.getElementById("quizCount").value, 10);
      pool = shuffle(pool).slice(0, limit);
    } else {
      pool = shuffle(pool);
    }

    if (pool.length === 0) {
      showToast("此範圍內目前沒有題目");
      return;
    }

    quizQueue = pool;
    quizIdx = 0;
    quizScore = 0;
    quizWrongList = [];

    document.getElementById("quizSetupPanel").classList.add("hidden");
    document.getElementById("quizResultPanel").classList.add("hidden");
    document.getElementById("quizActivePanel").classList.remove("hidden");
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const q = quizQueue[quizIdx];
    quizAnswered = false;

    document.getElementById("quizProgressText").textContent = `第 ${quizIdx + 1} / ${quizQueue.length} 題`;
    document.getElementById("quizScoreLive").textContent = `目前答對：${quizScore} 題`;
    document.getElementById("quizProgressBar").style.width = `${((quizIdx + 1) / quizQueue.length) * 100}%`;
    document.getElementById("quizUnitBadge").textContent = q.unit;
    document.getElementById("quizSourceBadge").textContent = q.source;
    document.getElementById("quizQuestionText").textContent = q.question;

    document.getElementById("quizFeedbackBox").classList.add("hidden");
    document.getElementById("quizNextBtn").classList.add("hidden");
    document.getElementById("quizMarkMasteredBtn").classList.add("hidden");

    const optsBox = document.getElementById("quizOptionsBox");
    optsBox.innerHTML = Object.keys(q.options).map(k => `
      <button data-quiz-opt="${k}" class="w-full text-left px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-400 text-sm font-medium text-slate-800 transition flex items-start gap-2.5">
        <span class="font-bold text-accent shrink-0">(${k})</span>
        <span>${q.options[k]}</span>
      </button>
    `).join("");
  }

  function handleQuizAnswer(choice) {
    if (quizAnswered) return;
    quizAnswered = true;

    const q = quizQueue[quizIdx];
    const isCorrect = choice === q.correctAnswer;
    if (isCorrect) {
      quizScore++;
    } else {
      quizWrongList.push(q);
    }
    document.getElementById("quizScoreLive").textContent = `目前答對：${quizScore} 題`;

    document.querySelectorAll("[data-quiz-opt]").forEach(btn => {
      btn.disabled = true;
      const k = btn.dataset.quizOpt;
      btn.classList.remove("hover:bg-slate-50", "hover:border-slate-400");
      if (k === q.correctAnswer) {
        btn.classList.add("border-emerald-500", "bg-emerald-50", "text-emerald-900", "font-bold");
      } else if (k === choice && !isCorrect) {
        btn.classList.add("border-rose-500", "bg-rose-50", "text-rose-800");
      } else {
        btn.classList.add("opacity-60");
      }
    });

    const fbBox = document.getElementById("quizFeedbackBox");
    const fbTitle = document.getElementById("quizFeedbackTitle");
    fbBox.classList.remove("hidden", "bg-emerald-50", "border-emerald-200", "bg-rose-50", "border-rose-200");
    document.getElementById("quizMarkMasteredBtn").classList.add("hidden");
    if (isCorrect) {
      fbBox.classList.add("bg-emerald-50", "border-emerald-200");
      const keptMissedNote = missedIds.has(q.id) ? "（仍保留在「未一次答對」清單）" : "";
      if (!masteredIds.has(q.id)) {
        masteredIds.add(q.id);
        saveMastered();
        updateMasteryDisplays();
        fbTitle.innerHTML = `<span class="text-emerald-700">✓ 答對了！已自動標記本題為「已精熟」${keptMissedNote}</span>`;
      } else {
        fbTitle.innerHTML = `<span class="text-emerald-700">✓ 答對了！觀念非常穩固（已精熟）${keptMissedNote}</span>`;
      }
    } else {
      missedIds.add(q.id);
      saveMissed();
      updateQuizScopeMissedLabel();
      fbBox.classList.add("bg-rose-50", "border-rose-200");
      fbTitle.innerHTML = `<span class="text-rose-700">✗ 再記一次！正確答案是 (${q.correctAnswer})（已記錄至「未一次答對」清單）</span>`;
    }

    document.getElementById("quizFeedbackExplain").textContent = q.explanation;
    document.getElementById("quizFeedbackHook").textContent = "💡 " + q.hook;

    const nextBtn = document.getElementById("quizNextBtn");
    nextBtn.classList.remove("hidden");
    nextBtn.innerHTML = quizIdx < quizQueue.length - 1
      ? `下一題 <i data-lucide="arrow-right" class="w-4 h-4"></i>`
      : `查看測驗成績 <i data-lucide="flag" class="w-4 h-4"></i>`;
    if (window.lucide) lucide.createIcons();
  }

  function finishQuiz() {
    document.getElementById("quizActivePanel").classList.add("hidden");
    document.getElementById("quizResultPanel").classList.remove("hidden");

    const total = quizQueue.length;
    const pct = total > 0 ? Math.round((quizScore / total) * 100) : 0;
    document.getElementById("quizFinalPct").textContent = pct + "%";
    document.getElementById("quizResultSummary").textContent = `本次共測驗 ${total} 題，答對 ${quizScore} 題，答錯 ${quizWrongList.length} 題。`;

    const retryBtn = document.getElementById("retryWrongOnlyBtn");
    const listEl = document.getElementById("quizWrongReviewList");
    if (quizWrongList.length > 0) {
      retryBtn.classList.remove("hidden");
      listEl.innerHTML = `<p class="text-xs font-bold text-slate-600 mb-1">本次仍答錯題目速覽：</p>` +
        quizWrongList.map(w => `
          <div class="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs space-y-1">
            <div class="font-bold text-slate-900">#${w.id}（${w.shortUnit || w.unit}）正解：(${w.correctAnswer}) ${w.options[w.correctAnswer]}</div>
            <div class="text-amber-900">💡 ${w.hook}</div>
          </div>
        `).join("");
    } else {
      retryBtn.classList.add("hidden");
      listEl.innerHTML = `<div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold text-center">全數答對！這批錯題你已經完全克服了 🎉</div>`;
    }
  }

  // ==================== FLASHCARDS & TABLES ====================
  function renderFlashcardSection() {
    const emptyEl = document.getElementById("flashcardsEmpty");
    const interactiveEl = document.getElementById("flashcardsInteractive");
    const subEl = document.getElementById("flashcardsSubtitle");

    if (FLASHCARDS.length === 0) {
      emptyEl.classList.remove("hidden");
      interactiveEl.classList.add("hidden");
      document.getElementById("flashcardCounter").textContent = "0 / 0";
      subEl.textContent = "目前尚無速記卡";
      return;
    }

    emptyEl.classList.add("hidden");
    interactiveEl.classList.remove("hidden");
    subEl.textContent = `針對本科目 ${MISTAKES.length} 道錯題精選 ${FLASHCARDS.length} 組最高頻陷阱，點擊卡片即可翻面看速記口訣`;
    renderFlashcard();
  }

  function renderFlashcard() {
    if (FLASHCARDS.length === 0) return;
    const card = FLASHCARDS[fcIndex];
    document.getElementById("flashcardCounter").textContent = `${fcIndex + 1} / ${FLASHCARDS.length}`;
    document.getElementById("fcCategory").textContent = card.category;
    document.getElementById("fcFrontTitle").textContent = card.front;
    document.getElementById("fcFrontHint").textContent = card.hint;
    document.getElementById("fcBackContent").innerHTML = card.back;
    document.getElementById("fcBackHook").textContent = "💡 " + card.hook;
    document.getElementById("flashcardInner").classList.remove("is-flipped");
  }

  function renderTables() {
    const tables = activeSubject.tables || [];
    const grid = document.getElementById("tablesGrid");
    if (tables.length === 0) {
      grid.innerHTML = "";
      return;
    }

    grid.innerHTML = tables.map(t => {
      const thHtml = t.columns.map(c => `<th class="p-2.5 border border-slate-200 font-bold">${c}</th>`).join("");
      const trHtml = t.rows.map((row, idx) => {
        const bg = idx % 2 === 1 ? "bg-slate-50/60" : "";
        const tds = row.map((cell, ci) =>
          `<td class="p-2.5 border border-slate-200 ${ci === 0 ? "whitespace-nowrap" : ""}">${cell}</td>`
        ).join("");
        return `<tr class="${bg}">${tds}</tr>`;
      }).join("");

      return `
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <h3 class="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${t.dotColor || "#1e3a5f"}"></span>${t.title}
          </h3>
          <div class="overflow-x-auto">
            <table class="w-full text-xs sm:text-sm text-left border-collapse">
              <thead>
                <tr class="bg-slate-100 text-slate-700">${thHtml}</tr>
              </thead>
              <tbody class="divide-y divide-slate-200">${trHtml}</tbody>
            </table>
          </div>
        </div>`;
    }).join("");
  }

  // ==================== EVENT LISTENERS ====================
  document.addEventListener("DOMContentLoaded", () => {
    // Hub subject card click
    document.getElementById("hubSubjectsGrid").addEventListener("click", e => {
      const card = e.target.closest("[data-open-subject]");
      if (card) openSubject(card.dataset.openSubject, true);
    });

    // Back to Hub
    document.getElementById("backToHubBtn").addEventListener("click", () => renderHub(true));

    // Quick subject switcher
    document.getElementById("headerSubjectSelect").addEventListener("change", e => {
      openSubject(e.target.value, true);
    });

    // Browser back/forward navigation
    window.addEventListener("popstate", () => {
      const sid = getUrlSubjectId();
      if (sid) openSubject(sid, false);
      else renderHub(false);
    });

    // Nav tabs
    document.querySelectorAll("[data-tab]").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      document.getElementById("mobileNav").classList.toggle("hidden");
    });

    // Jump from dashboard priority cards to specific unit (event delegation)
    document.getElementById("priorityCardsGrid").addEventListener("click", e => {
      const btn = e.target.closest("[data-jump-unit]");
      if (!btn) return;
      document.getElementById("filterUnit").value = btn.dataset.jumpUnit;
      document.getElementById("filterReason").value = "ALL";
      document.getElementById("filterStatus").value = "ALL";
      document.getElementById("searchInput").value = "";
      switchTab("mistakes");
    });

    // Start priority quiz from dashboard
    document.getElementById("startPriorityQuizBtn").addEventListener("click", () => {
      document.getElementById("quizScope").value = "PRIORITY";
      document.getElementById("quizCount").value = "10";
      switchTab("quiz");
      startQuiz();
    });

    // Filters
    ["filterUnit", "filterReason", "filterStatus"].forEach(id => {
      document.getElementById(id).addEventListener("change", renderMistakes);
    });
    document.getElementById("searchInput").addEventListener("input", renderMistakes);
    document.getElementById("hideAnswersToggle").addEventListener("change", e => {
      hideAnswers = e.target.checked;
      renderMistakes();
    });
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      document.getElementById("filterUnit").value = "ALL";
      document.getElementById("filterReason").value = "ALL";
      document.getElementById("filterStatus").value = "ALL";
      document.getElementById("searchInput").value = "";
      renderMistakes();
    });

    // Mistake card actions
    document.getElementById("mistakesContainer").addEventListener("click", e => {
      const mBtn = e.target.closest("[data-toggle-master]");
      if (mBtn) {
        const id = parseInt(mBtn.dataset.toggleMaster, 10);
        if (masteredIds.has(id)) {
          masteredIds.delete(id);
          showToast(`已取消 #${id} 精熟標記`);
        } else {
          masteredIds.add(id);
          showToast(`已將 #${id} 標記為精熟！`);
        }
        saveMastered();
        updateMasteryDisplays();
        renderMistakes();
        return;
      }
      const cBtn = e.target.closest("[data-clear-missed]");
      if (cBtn) {
        const id = parseInt(cBtn.dataset.clearMissed, 10);
        missedIds.delete(id);
        saveMissed();
        updateQuizScopeMissedLabel();
        renderMistakes();
        showToast(`已清除 #${id} 的「未一次答對」標記`);
        return;
      }
      const rBtn = e.target.closest("[data-reveal-single]");
      if (rBtn) {
        const id = rBtn.dataset.revealSingle;
        const box = document.getElementById("reveal-box-" + id);
        if (box) box.classList.toggle("hidden");
      }
    });

    // Quiz controls
    document.getElementById("startQuizBtn").addEventListener("click", () => startQuiz());
    document.getElementById("quizOptionsBox").addEventListener("click", e => {
      const btn = e.target.closest("[data-quiz-opt]");
      if (btn) handleQuizAnswer(btn.dataset.quizOpt);
    });
    document.getElementById("quizNextBtn").addEventListener("click", () => {
      if (quizIdx < quizQueue.length - 1) {
        quizIdx++;
        renderQuizQuestion();
      } else {
        finishQuiz();
      }
    });
    document.getElementById("quizMarkMasteredBtn").addEventListener("click", () => {
      const q = quizQueue[quizIdx];
      masteredIds.add(q.id);
      saveMastered();
      updateMasteryDisplays();
      const mBtn = document.getElementById("quizMarkMasteredBtn");
      mBtn.textContent = "✓ 已加入精熟清單";
      mBtn.disabled = true;
      showToast(`太棒了！#${q.id} 已標記為已精熟`);
    });
    document.getElementById("quitQuizBtn").addEventListener("click", () => {
      document.getElementById("quizActivePanel").classList.add("hidden");
      document.getElementById("quizSetupPanel").classList.remove("hidden");
    });
    document.getElementById("backToQuizSetupBtn").addEventListener("click", () => {
      document.getElementById("quizResultPanel").classList.add("hidden");
      document.getElementById("quizSetupPanel").classList.remove("hidden");
    });
    document.getElementById("retryWrongOnlyBtn").addEventListener("click", () => {
      startQuiz([...quizWrongList]);
    });

    // Flashcards
    const fcInner = document.getElementById("flashcardInner");
    fcInner.addEventListener("click", () => fcInner.classList.toggle("is-flipped"));
    document.getElementById("fcFlipBtn").addEventListener("click", () => fcInner.classList.toggle("is-flipped"));
    document.getElementById("fcPrevBtn").addEventListener("click", () => {
      if (FLASHCARDS.length === 0) return;
      fcIndex = (fcIndex - 1 + FLASHCARDS.length) % FLASHCARDS.length;
      renderFlashcard();
    });
    document.getElementById("fcNextBtn").addEventListener("click", () => {
      if (FLASHCARDS.length === 0) return;
      fcIndex = (fcIndex + 1) % FLASHCARDS.length;
      renderFlashcard();
    });

    // ==================== SYNC & BACKUP (URL / CODE / JSON) ====================
    let pendingIncomingMap = null;

    function idsToBitsetB64(ids) {
      const valid = [...ids].map(Number).filter(n => Number.isInteger(n) && n > 0);
      if (valid.length === 0) return "";
      const maxId = Math.max(...valid);
      const bytes = new Uint8Array(Math.ceil(maxId / 8));
      valid.forEach(id => {
        const idx = id - 1;
        bytes[idx >> 3] |= 1 << (idx & 7);
      });
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    function bitsetB64ToIds(b64) {
      if (!b64) return [];
      const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
      const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + pad);
      const ids = [];
      for (let i = 0; i < bin.length; i++) {
        const byte = bin.charCodeAt(i);
        for (let b = 0; b < 8; b++) {
          if (byte & (1 << b)) ids.push(i * 8 + b + 1);
        }
      }
      return ids;
    }

    function collectAllProgress() {
      const map = {};
      SUBJECTS.forEach(s => {
        const ids = [...readMasteredSet(s.storageKey)].sort((a, b) => a - b);
        if (ids.length > 0) map[s.id] = ids;
      });
      return map;
    }

    function collectAllMissed() {
      const map = {};
      SUBJECTS.forEach(s => {
        const ids = [...readMissedSet(s.storageKey)].sort((a, b) => a - b);
        if (ids.length > 0) map[s.id] = ids;
      });
      return map;
    }

    function encodeSyncCode() {
      const parts = [];
      SUBJECTS.forEach(s => {
        const mB64 = idsToBitsetB64(readMasteredSet(s.storageKey));
        const xB64 = idsToBitsetB64(readMissedSet(s.storageKey));
        if (mB64 || xB64) {
          parts.push(xB64 ? `${s.id}:${mB64}~${xB64}` : `${s.id}:${mB64}`);
        }
      });
      return "v1." + parts.join(".");
    }

    function decodeSyncInput(rawText) {
      const text = (rawText || "").trim();
      if (!text) throw new Error("請先貼上同步連結或同步碼");

      // Support raw JSON backup text too (v1 & v2 backward compatible)
      if (text.startsWith("{")) {
        const parsed = JSON.parse(text);
        if (parsed && parsed.subjects && typeof parsed.subjects === "object") {
          return {
            mastered: parsed.subjects,
            missed: (parsed.missed && typeof parsed.missed === "object") ? parsed.missed : {}
          };
        }
        throw new Error("JSON 備份格式不正確");
      }

      let code = text;
      const hashIdx = code.indexOf("#sync=");
      if (hashIdx !== -1) code = code.slice(hashIdx + 6);
      const queryIdx = code.indexOf("sync=");
      if (hashIdx === -1 && queryIdx !== -1) code = code.slice(queryIdx + 5).split("&")[0];
      code = decodeURIComponent(code).trim();

      if (!code.startsWith("v1.")) throw new Error("無法辨識的同步碼格式");
      const body = code.slice(3);
      const mastered = {};
      const missed = {};
      if (!body) return { mastered, missed };
      body.split(".").forEach(seg => {
        const sep = seg.indexOf(":");
        if (sep === -1) return;
        const sid = seg.slice(0, sep);
        const rest = seg.slice(sep + 1);
        const tilde = rest.indexOf("~");
        if (tilde === -1) {
          mastered[sid] = bitsetB64ToIds(rest);
        } else {
          mastered[sid] = bitsetB64ToIds(rest.slice(0, tilde));
          missed[sid] = bitsetB64ToIds(rest.slice(tilde + 1));
        }
      });
      return { mastered, missed };
    }

    function applyImportedProgress(payload, mode) {
      const masteredMap = (payload && payload.mastered) ? payload.mastered : (payload || {});
      const missedMap = (payload && payload.missed) ? payload.missed : {};
      let totalImported = 0;
      SUBJECTS.forEach(s => {
        const inM = Array.isArray(masteredMap[s.id]) ? masteredMap[s.id].map(Number).filter(n => n > 0) : [];
        const inX = Array.isArray(missedMap[s.id]) ? missedMap[s.id].map(Number).filter(n => n > 0) : [];

        let nextM = mode === "overwrite" ? new Set(inM) : readMasteredSet(s.storageKey);
        if (mode !== "overwrite") inM.forEach(id => nextM.add(id));

        let nextX = mode === "overwrite" ? new Set(inX) : readMissedSet(s.storageKey);
        if (mode !== "overwrite") inX.forEach(id => nextX.add(id));

        totalImported += inM.length;
        try {
          localStorage.setItem(s.storageKey, JSON.stringify([...nextM]));
          localStorage.setItem(missedKey(s.storageKey), JSON.stringify([...nextX]));
        } catch (e) {}
      });

      // Refresh current view immediately
      if (activeSubject) {
        masteredIds = readMasteredSet(activeSubject.storageKey);
        missedIds = readMissedSet(activeSubject.storageKey);
        updateMasteryDisplays();
        updateQuizScopeMissedLabel();
        if (currentTab === "mistakes") renderMistakes();
      } else {
        renderHub(false);
      }
      renderSyncModalSummary();
      showToast(mode === "overwrite" ? "已覆蓋並同步完成！" : `已成功合併進度（共匯入 ${totalImported} 筆精熟紀錄）`);
    }

    function renderSyncModalSummary() {
      const summaryEl = document.getElementById("syncLocalSummary");
      summaryEl.innerHTML = SUBJECTS.map(s => {
        const c = readMasteredSet(s.storageKey).size;
        const x = readMissedSet(s.storageKey).size;
        const missText = x > 0 ? ` <span class="text-rose-600">(錯${x})</span>` : "";
        return `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700">${s.shortName || s.name}：<strong class="text-emerald-700">${c}</strong>/${s.questionCount}${missText}</span>`;
      }).join("");

      const baseUrl = window.location.href.split("#")[0];
      document.getElementById("syncLinkOutput").value = `${baseUrl}#sync=${encodeSyncCode()}`;
    }

    function openSyncModal(incomingPayload = null) {
      renderSyncModalSummary();
      const banner = document.getElementById("incomingSyncBanner");
      if (incomingPayload) {
        pendingIncomingMap = incomingPayload;
        const mMap = incomingPayload.mastered || incomingPayload;
        const desc = SUBJECTS.map(s => {
          const cnt = (mMap[s.id] || []).length;
          return `${s.shortName || s.name} ${cnt} 題`;
        }).join("、");
        document.getElementById("incomingSyncSummary").textContent =
          `此同步連結包含精熟紀錄：${desc}。請選擇要「合併」到目前裝置，或是「覆蓋」本機紀錄：`;
        banner.classList.remove("hidden");
      } else {
        pendingIncomingMap = null;
        banner.classList.add("hidden");
      }
      document.getElementById("syncModal").classList.remove("hidden");
      if (window.lucide) lucide.createIcons();
    }

    function closeSyncModal() {
      document.getElementById("syncModal").classList.add("hidden");
      pendingIncomingMap = null;
      document.getElementById("incomingSyncBanner").classList.add("hidden");
    }

    document.getElementById("openSyncBtn").addEventListener("click", () => openSyncModal(null));
    document.getElementById("closeSyncModalBtn").addEventListener("click", closeSyncModal);
    document.getElementById("syncModal").addEventListener("click", e => {
      if (e.target.id === "syncModal") closeSyncModal();
    });

    document.getElementById("copySyncLinkBtn").addEventListener("click", async () => {
      const input = document.getElementById("syncLinkOutput");
      try {
        await navigator.clipboard.writeText(input.value);
        showToast("已複製同步連結！可直接傳到 LINE 給自己");
      } catch (e) {
        input.select();
        document.execCommand("copy");
        showToast("已複製同步連結！");
      }
    });

    document.getElementById("incomingMergeBtn").addEventListener("click", () => {
      if (pendingIncomingMap) applyImportedProgress(pendingIncomingMap, "merge");
      closeSyncModal();
    });
    document.getElementById("incomingOverwriteBtn").addEventListener("click", () => {
      if (pendingIncomingMap) applyImportedProgress(pendingIncomingMap, "overwrite");
      closeSyncModal();
    });

    document.getElementById("importMergeBtn").addEventListener("click", () => {
      try {
        const map = decodeSyncInput(document.getElementById("syncCodeInput").value);
        applyImportedProgress(map, "merge");
        document.getElementById("syncCodeInput").value = "";
      } catch (err) {
        showToast("匯入失敗：" + err.message);
      }
    });
    document.getElementById("importOverwriteBtn").addEventListener("click", () => {
      try {
        const map = decodeSyncInput(document.getElementById("syncCodeInput").value);
        applyImportedProgress(map, "overwrite");
        document.getElementById("syncCodeInput").value = "";
      } catch (err) {
        showToast("匯入失敗：" + err.message);
      }
    });

    document.getElementById("downloadBackupBtn").addEventListener("click", () => {
      const payload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        subjects: collectAllProgress(),
        missed: collectAllMissed()
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `jimmy-review-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("已下載 JSON 備份檔");
    });

    document.getElementById("uploadBackupInput").addEventListener("change", e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const map = decodeSyncInput(String(reader.result || ""));
          applyImportedProgress(map, "merge");
        } catch (err) {
          showToast("讀取備份檔失敗：" + err.message);
        }
        e.target.value = "";
      };
      reader.readAsText(file);
    });

    // Initial Route
    const initialSubject = getUrlSubjectId();
    if (initialSubject && SUBJECTS.some(s => s.id === initialSubject)) {
      openSubject(initialSubject, false);
    } else {
      renderHub(false);
    }

    // Check if opened with #sync=... link
    if (window.location.hash && window.location.hash.startsWith("#sync=")) {
      try {
        const incoming = decodeSyncInput(window.location.hash);
        // Clean hash from address bar so refresh won't re-prompt
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        openSyncModal(incoming);
      } catch (err) {
        showToast("同步連結格式無效：" + err.message);
      }
    }
  });
})();
