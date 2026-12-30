(() => {
  const STORAGE_KEY = "mindbody_log_entries_v1";
  const TAGS_KEY = "mindbody_log_tags_v3";
  const DEFAULT_TAGS = ["工作", "休息", "出行", "生病", "例假"];
  const TAG_EMOJI = {
    工作: "💼",
    休息: "🛋️",
    出行: "🚗",
    生病: "🤒",
    例假: "🍑",
  };

  let entries = loadJSON(STORAGE_KEY, []);
  let allTags = loadJSON(TAGS_KEY, DEFAULT_TAGS);
  let selectedLogTags = new Set();
  let selectedEditTags = new Set();

  let logScores = { energy: 3, mood: 3, body: 3 };
  let editScores = { energy: 3, mood: 3, body: 3 };

  let reportMode = "month";
  let reportYear = new Date().getFullYear();
  let reportMonth = new Date().getMonth();

  const $ = (id) => document.getElementById(id);

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveEntries() {
    entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }

  function saveTags() {
    localStorage.setItem(TAGS_KEY, JSON.stringify(allTags));
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function toLocalInputValue(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function formatShortTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatTimePill(val) {
    if (!val) return "--:--";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "--:--";
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    return sameDay
      ? `${pad(d.getHours())}:${pad(d.getMinutes())}`
      : `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatDayHeading(iso) {
    const d = new Date(iso);
    const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} 周${weekdays[d.getDay()]}`;
  }

  function formatFullTime(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function dayKey(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function tagLabel(tag) {
    const emoji = TAG_EMOJI[tag];
    return emoji ? `${emoji} ${tag}` : tag;
  }

  function tagIconOnly(tag) {
    return TAG_EMOJI[tag] || tag;
  }

  function avg(list, key) {
    if (!list.length) return 0;
    return list.reduce((s, item) => s + Number(item[key] || 0), 0) / list.length;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 1500);
  }

  // ---------- Views ----------
  function showView(name) {
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${name}`);
    });
    const isEdit = name === "edit";
    $("bottom-nav").style.display = isEdit ? "none" : "grid";

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      const active = btn.dataset.view === name;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (name === "history") renderHistory();
    if (name === "chart") renderInsights();
    window.scrollTo(0, 0);
  }

  // ---------- 1-5 Watercolor Cat Paw Score Picker ----------
  let pawUid = 0;
  function pawSVG(num, dim) {
    const id = `wc${++pawUid}`;
    return `
      <svg class="paw-svg" viewBox="0 0 100 104" aria-hidden="true">
        <defs>
          <filter id="${id}-edge" x="-12%" y="-12%" width="124%" height="124%">
            <feTurbulence type="fractalNoise" baseFrequency="0.068" numOctaves="3" seed="${(pawUid * 7) % 97}" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="wobbly" />
          </filter>
          <radialGradient id="${id}-idle" cx="50%" cy="55%" r="65%">
            <stop offset="0%" stop-color="#f7ecea" stop-opacity="0.72" />
            <stop offset="72%" stop-color="#f1dfdc" stop-opacity="0.88" />
            <stop offset="100%" stop-color="#dfc2be" stop-opacity="0.95" />
          </radialGradient>
          <radialGradient id="${id}-energy" cx="52%" cy="58%" r="68%">
            <stop offset="0%" stop-color="#fbd295" stop-opacity="0.86" />
            <stop offset="68%" stop-color="#f1a14a" stop-opacity="0.9" />
            <stop offset="100%" stop-color="#d97b24" stop-opacity="0.95" />
          </radialGradient>
          <radialGradient id="${id}-mood" cx="52%" cy="58%" r="68%">
            <stop offset="0%" stop-color="#c9c2fa" stop-opacity="0.86" />
            <stop offset="68%" stop-color="#9283e8" stop-opacity="0.9" />
            <stop offset="100%" stop-color="#6d5dc7" stop-opacity="0.95" />
          </radialGradient>
          <radialGradient id="${id}-body" cx="52%" cy="58%" r="68%">
            <stop offset="0%" stop-color="#9ce4d4" stop-opacity="0.86" />
            <stop offset="68%" stop-color="#48b8a2" stop-opacity="0.9" />
            <stop offset="100%" stop-color="#29947f" stop-opacity="0.95" />
          </radialGradient>
        </defs>
        <g filter="url(#${id}-edge)">
          <g class="paw-base" fill="url(#${id}-idle)">
            <ellipse cx="16" cy="40" rx="10" ry="14" transform="rotate(-26 16 40)" />
            <ellipse cx="37" cy="21" rx="10" ry="15" transform="rotate(-9 37 21)" />
            <ellipse cx="63" cy="21" rx="10" ry="15" transform="rotate(9 63 21)" />
            <ellipse cx="84" cy="40" rx="10" ry="14" transform="rotate(26 84 40)" />
            <path d="M50 42 C38.5 42 31.5 53.5 23.5 66 C16.5 75.5 18.5 89 29 94 C37 97.5 44 92.5 50 92.5 C56 92.5 63 97.5 71 94 C81.5 89 83.5 75.5 76.5 66 C68.5 53.5 61.5 42 50 42 Z" />
          </g>
          <g class="paw-fill" fill="url(#${id}-${dim})">
            <ellipse cx="16" cy="40" rx="10" ry="14" transform="rotate(-26 16 40)" />
            <ellipse cx="37" cy="21" rx="10" ry="15" transform="rotate(-9 37 21)" />
            <ellipse cx="63" cy="21" rx="10" ry="15" transform="rotate(9 63 21)" />
            <ellipse cx="84" cy="40" rx="10" ry="14" transform="rotate(26 84 40)" />
            <path d="M50 42 C38.5 42 31.5 53.5 23.5 66 C16.5 75.5 18.5 89 29 94 C37 97.5 44 92.5 50 92.5 C56 92.5 63 97.5 71 94 C81.5 89 83.5 75.5 76.5 66 C68.5 53.5 61.5 42 50 42 Z" />
          </g>
        </g>
        <text x="50" y="74" text-anchor="middle" dominant-baseline="middle" class="paw-num">${num}</text>
      </svg>
    `;
  }

  function renderScorePicker(containerId, outId, dim, scoreObj) {
    const box = $(containerId);
    const out = $(outId);
    box.innerHTML = "";
    out.textContent = scoreObj[dim];

    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "num-btn paw-btn" + (scoreObj[dim] === i ? ` active-${dim}` : "");
      btn.innerHTML = pawSVG(i, dim);
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-label", `${i}分`);
      btn.setAttribute("aria-checked", String(scoreObj[dim] === i));
      btn.addEventListener("click", () => {
        scoreObj[dim] = i;
        out.textContent = String(i);
        box.querySelectorAll(".num-btn").forEach((b, idx) => {
          const isActive = idx + 1 === i;
          b.className = "num-btn paw-btn" + (isActive ? ` active-${dim}` : "");
          b.setAttribute("aria-checked", String(isActive));
        });
      });
      box.appendChild(btn);
    }
  }

  // ---------- Tags ----------
  function renderTags(containerId, selectedSet, allowAdd) {
    const box = $(containerId);
    box.innerHTML = "";
    allTags.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isIcon = Boolean(TAG_EMOJI[tag]);
      btn.className =
        "tag-chip" + (isIcon ? " tag-icon" : "") + (selectedSet.has(tag) ? " selected" : "");
      btn.textContent = tagIconOnly(tag);
      btn.setAttribute("aria-label", tag);
      btn.setAttribute("title", tag);
      btn.addEventListener("click", () => {
        if (selectedSet.has(tag)) selectedSet.delete(tag);
        else selectedSet.add(tag);
        btn.classList.toggle("selected");
      });
      box.appendChild(btn);
    });

    if (allowAdd) {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "tag-chip tag-add";
      addBtn.textContent = "+";
      addBtn.setAttribute("aria-label", "新增标签");
      addBtn.addEventListener("click", () => {
        $("input-custom-tag").value = "";
        $("tag-modal").hidden = false;
        setTimeout(() => $("input-custom-tag").focus(), 40);
      });
      box.appendChild(addBtn);
    }
  }

  function renderFilterTagOptions() {
    const select = $("filter-tag");
    const cur = select.value;
    select.innerHTML = `<option value="">全部</option>`;
    allTags.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = tagLabel(t);
      select.appendChild(opt);
    });
    select.value = cur;
  }

  // ---------- History ----------
  function renderHistory() {
    const box = $("history-container");
    box.innerHTML = "";
    const q = $("filter-search").value.trim().toLowerCase();
    const tag = $("filter-tag").value;

    let list = [...entries];
    if (tag) list = list.filter((e) => (e.tags || []).includes(tag));
    if (q) {
      list = list.filter(
        (e) =>
          (e.event || "").toLowerCase().includes(q) ||
          (e.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    if (!list.length) {
      box.innerHTML = `<div class="card empty-state">暂无记录</div>`;
      return;
    }

    const groups = new Map();
    list.forEach((e) => {
      const k = dayKey(e.timestamp);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(e);
    });

    groups.forEach((items) => {
      const group = document.createElement("div");
      const label = document.createElement("div");
      label.className = "day-label";
      label.textContent = formatDayHeading(items[0].timestamp);
      group.appendChild(label);

      const listEl = document.createElement("div");
      listEl.className = "day-items";

      items.forEach((entry) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "history-item";
        const tagsHTML = (entry.tags || [])
          .map((t) => `<span class="h-badge" title="${escapeHTML(t)}">${escapeHTML(tagIconOnly(t))}</span>`)
          .join("");
        btn.innerHTML = `
          <div class="h-left">
            <div class="h-top">
              <span class="h-time">${formatShortTime(entry.timestamp)}</span>
              <span class="h-scores">
                <span class="h-score c-energy"><i class="dot dot-energy"></i>${entry.energy}</span>
                <span class="h-score c-mood"><i class="dot dot-mood"></i>${entry.mood}</span>
                <span class="h-score c-body"><i class="dot dot-body"></i>${entry.body}</span>
              </span>
            </div>
            ${entry.event ? `<div class="h-event">${escapeHTML(entry.event)}</div>` : ""}
            ${tagsHTML ? `<div class="h-tags">${tagsHTML}</div>` : ""}
          </div>
          <svg class="ic ic-sm h-chevron" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>
        `;
        btn.addEventListener("click", () => openEditPage(entry.id));
        listEl.appendChild(btn);
      });

      group.appendChild(listEl);
      box.appendChild(group);
    });
  }

  // ---------- Dedicated Edit Page ----------
  function openEditPage(id) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;
    $("edit-id").value = entry.id;
    $("edit-time").value = toLocalInputValue(new Date(entry.timestamp));
    $("edit-event").value = entry.event || "";
    editScores = {
      energy: Math.min(5, Math.max(1, Number(entry.energy) || 3)),
      mood: Math.min(5, Math.max(1, Number(entry.mood) || 3)),
      body: Math.min(5, Math.max(1, Number(entry.body) || 3)),
    };
    selectedEditTags = new Set(entry.tags || []);
    (entry.tags || []).forEach((t) => {
      if (!allTags.includes(t)) allTags.push(t);
    });

    renderScorePicker("edit-picker-energy", "edit-out-energy", "energy", editScores);
    renderScorePicker("edit-picker-mood", "edit-out-mood", "mood", editScores);
    renderScorePicker("edit-picker-body", "edit-out-body", "body", editScores);
    renderTags("edit-tags", selectedEditTags, false);
    showView("edit");
  }

  // ---------- Report Curves (Month / Year) ----------
  function getReportEntries() {
    return entries.filter((e) => {
      const d = new Date(e.timestamp);
      if (d.getFullYear() !== reportYear) return false;
      return reportMode === "month" ? d.getMonth() === reportMonth : true;
    });
  }

  function stepPeriod(delta) {
    if (reportMode === "month") {
      reportMonth += delta;
      if (reportMonth < 0) {
        reportMonth = 11;
        reportYear -= 1;
      } else if (reportMonth > 11) {
        reportMonth = 0;
        reportYear += 1;
      }
    } else {
      reportYear += delta;
    }
    renderInsights();
  }

  function renderInsights() {
    $("period-label").textContent =
      reportMode === "month" ? `${reportYear}-${pad(reportMonth + 1)}` : `${reportYear}`;

    const list = getReportEntries();
    $("kpi-count").textContent = String(list.length);
    $("kpi-energy").textContent = list.length ? avg(list, "energy").toFixed(1) : "-";
    $("kpi-mood").textContent = list.length ? avg(list, "mood").toFixed(1) : "-";
    $("kpi-body").textContent = list.length ? avg(list, "body").toFixed(1) : "-";

    renderTrendChart(list);
    renderTagImpact(list);
  }

  function renderTrendChart(list) {
    const box = $("trend-chart");
    const hi = $("report-highlights");
    const slotCount =
      reportMode === "month" ? new Date(reportYear, reportMonth + 1, 0).getDate() : 12;

    const buckets = Array.from({ length: slotCount }, (_, idx) => ({
      label: reportMode === "month" ? `${idx + 1}` : `${idx + 1}月`,
      full: reportMode === "month" ? `${reportMonth + 1}/${idx + 1}` : `${idx + 1}月`,
      items: [],
    }));

    list.forEach((e) => {
      const d = new Date(e.timestamp);
      const idx = reportMode === "month" ? d.getDate() - 1 : d.getMonth();
      if (buckets[idx]) buckets[idx].items.push(e);
    });

    const points = buckets.map((b) => ({
      ...b,
      hasData: b.items.length > 0,
      count: b.items.length,
      energy: b.items.length ? avg(b.items, "energy") : null,
      mood: b.items.length ? avg(b.items, "mood") : null,
      body: b.items.length ? avg(b.items, "body") : null,
      overall: b.items.length
        ? (avg(b.items, "energy") + avg(b.items, "mood") + avg(b.items, "body")) / 3
        : null,
    }));

    const active = points.filter((p) => p.hasData);
    if (!active.length) {
      box.innerHTML = `<div class="empty-state">无数据</div>`;
      hi.innerHTML = "";
      return;
    }

    const w = 460;
    const h = 210;
    const pL = 24;
    const pR = 12;
    const pT = 12;
    const pB = 26;
    const plotW = w - pL - pR;
    const plotH = h - pT - pB;

    const xFor = (i) => pL + (i / (slotCount - 1)) * plotW;
    const yFor = (val) => pT + ((5 - val) / 4) * plotH;

    const grid = [1, 2, 3, 4, 5]
      .map(
        (v) => `
        <line x1="${pL}" y1="${yFor(v)}" x2="${w - pR}" y2="${yFor(v)}" stroke="#e6e6df" stroke-dasharray="3 3" />
        <text x="${pL - 6}" y="${yFor(v) + 4}" text-anchor="end" font-size="10.5" fill="#7c8580">${v}</text>
      `
      )
      .join("");

    const makeSeries = (key, color, name) => {
      const valid = points.map((p, i) => ({ p, i })).filter(({ p }) => p[key] !== null);
      const d = valid
        .map(({ p, i }, idx) => `${idx === 0 ? "M" : "L"}${xFor(i).toFixed(1)},${yFor(p[key]).toFixed(1)}`)
        .join(" ");
      const dots = valid
        .map(
          ({ p, i }) =>
            `<circle cx="${xFor(i).toFixed(1)}" cy="${yFor(p[key]).toFixed(1)}" r="${reportMode === "year" ? 4 : 3}" fill="${color}">
              <title>${p.full} ${name} ${p[key].toFixed(1)}</title>
            </circle>`
        )
        .join("");
      const path =
        valid.length > 1
          ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`
          : "";
      return path + dots;
    };

    const xLabels = points
      .map((p, i) => {
        if (reportMode === "month") {
          if (!(i === 0 || i === slotCount - 1 || (i + 1) % 5 === 0)) return "";
        }
        return `<text x="${xFor(i).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="10.5" fill="#7c8580">${p.label}</text>`;
      })
      .join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="报告曲线">
        ${grid}
        ${makeSeries("energy", "#f09a36", "精力")}
        ${makeSeries("mood", "#7e72e8", "情绪")}
        ${makeSeries("body", "#36b09a", "身体")}
        ${xLabels}
      </svg>
    `;

    const best = active.reduce((a, b) => (b.overall > a.overall ? b : a));
    const worst = active.reduce((a, b) => (b.overall < a.overall ? b : a));
    hi.innerHTML = `
      <span>${active.length}/${slotCount}${reportMode === "month" ? "天" : "月"}</span>
      <span>↑ <strong>${best.full}</strong> ${best.overall.toFixed(1)}</span>
      <span>↓ <strong>${worst.full}</strong> ${worst.overall.toFixed(1)}</span>
    `;
  }

  function renderTagImpact(list) {
    const box = $("tag-impact-list");
    const map = new Map();
    list.forEach((e) => {
      (e.tags || []).forEach((t) => {
        if (!map.has(t)) map.set(t, []);
        map.get(t).push(e);
      });
    });

    if (!map.size) {
      box.innerHTML = `<div class="empty-state">无标签统计</div>`;
      return;
    }

    const pct = (v) => `${Math.max(6, (v / 5) * 100).toFixed(1)}%`;
    const sorted = Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
    box.innerHTML = sorted
      .map(([tag, items]) => {
        const e = avg(items, "energy");
        const m = avg(items, "mood");
        const b = avg(items, "body");
        return `
          <div>
            <div class="bar-item-head">
              <strong>${escapeHTML(tagLabel(tag))}</strong>
              <span class="bar-item-meta">${items.length}次</span>
            </div>
            <div class="triple-bars">
              <div class="mini-bar-row">
                <i class="dot dot-energy"></i>
                <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(e)};background:#f09a36"></div></div>
                <span>${e.toFixed(1)}</span>
              </div>
              <div class="mini-bar-row">
                <i class="dot dot-mood"></i>
                <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(m)};background:#7e72e8"></div></div>
                <span>${m.toFixed(1)}</span>
              </div>
              <div class="mini-bar-row">
                <i class="dot dot-body"></i>
                <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(b)};background:#36b09a"></div></div>
                <span>${b.toFixed(1)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // ---------- Export ----------
  function buildAISummary() {
    const hideEvent = $("toggle-hide-event").checked;
    const head = `身心打分记录（1-5分，共${entries.length}条），请分析规律与建议：\n`;
    if (!entries.length) return head + "（无）";
    return (
      head +
      entries
        .slice(0, 120)
        .map((e) => {
          const t = (e.tags || []).join("/");
          const ev = hideEvent || !e.event ? "" : ` | ${e.event.replace(/\s+/g, " ")}`;
          return `[${formatFullTime(e.timestamp)}] 精${e.energy} 情${e.mood} 身${e.body}${t ? ` | ${t}` : ""}${ev}`;
        })
        .join("\n")
    );
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function openExport() {
    $("ai-export-preview").value = buildAISummary();
    $("export-modal").hidden = false;
  }

  function setLogTime(date) {
    const val = toLocalInputValue(date);
    $("input-time").value = val;
    $("log-time-label").textContent = formatTimePill(val);
  }

  function init() {
    setLogTime(new Date());

    renderScorePicker("picker-energy", "out-energy", "energy", logScores);
    renderScorePicker("picker-mood", "out-mood", "mood", logScores);
    renderScorePicker("picker-body", "out-body", "body", logScores);
    renderTags("log-tags", selectedLogTags, true);
    renderFilterTagOptions();

    // Time pill trigger
    $("btn-time-pill").addEventListener("click", () => {
      const inp = $("input-time");
      if (typeof inp.showPicker === "function") inp.showPicker();
      else inp.click();
    });
    $("input-time").addEventListener("change", (e) => {
      $("log-time-label").textContent = formatTimePill(e.target.value);
    });
    $("btn-reset-time").addEventListener("click", () => {
      setLogTime(new Date());
      showToast("已重置时间");
    });

    // Bottom nav
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => showView(btn.dataset.view));
    });

    // Save new log
    $("log-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = $("input-time").value;
      const date = val ? new Date(val) : new Date();
      entries.unshift({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: date.toISOString(),
        event: $("input-event").value.trim(),
        energy: logScores.energy,
        mood: logScores.mood,
        body: logScores.body,
        tags: Array.from(selectedLogTags),
      });
      saveEntries();

      $("input-event").value = "";
      selectedLogTags.clear();
      setLogTime(new Date());
      renderTags("log-tags", selectedLogTags, true);
      showToast("已保存");
    });

    // Add tag modal
    $("btn-cancel-tag").addEventListener("click", () => ($("tag-modal").hidden = true));
    $("tag-modal").addEventListener("click", (e) => {
      if (e.target === $("tag-modal")) $("tag-modal").hidden = true;
    });
    $("tag-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const tag = $("input-custom-tag").value.trim();
      if (!tag) return;
      if (!allTags.includes(tag)) {
        allTags.push(tag);
        saveTags();
        renderFilterTagOptions();
      }
      selectedLogTags.add(tag);
      renderTags("log-tags", selectedLogTags, true);
      $("tag-modal").hidden = true;
    });

    // History search
    $("btn-toggle-search").addEventListener("click", () => {
      const d = $("search-drawer");
      d.hidden = !d.hidden;
      if (!d.hidden) $("filter-search").focus();
    });
    $("filter-search").addEventListener("input", renderHistory);
    $("filter-tag").addEventListener("change", renderHistory);

    // Edit page
    $("btn-edit-back").addEventListener("click", () => showView("history"));
    $("edit-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = $("edit-id").value;
      const idx = entries.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const date = $("edit-time").value ? new Date($("edit-time").value) : new Date(entries[idx].timestamp);
      entries[idx] = {
        ...entries[idx],
        timestamp: date.toISOString(),
        event: $("edit-event").value.trim(),
        energy: editScores.energy,
        mood: editScores.mood,
        body: editScores.body,
        tags: Array.from(selectedEditTags),
      };
      saveEntries();
      showToast("已修改");
      showView("history");
    });
    $("btn-edit-delete").addEventListener("click", () => {
      const id = $("edit-id").value;
      if (!confirm("删除这条记录？")) return;
      entries = entries.filter((item) => item.id !== id);
      saveEntries();
      showToast("已删除");
      showView("history");
    });

    // Report curves
    document.querySelectorAll("#report-mode-group .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#report-mode-group .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        reportMode = btn.dataset.mode;
        renderInsights();
      });
    });
    $("btn-prev-period").addEventListener("click", () => stepPeriod(-1));
    $("btn-next-period").addEventListener("click", () => stepPeriod(1));
    $("btn-print-report").addEventListener("click", () => window.print());

    // Export
    $("btn-open-export-h").addEventListener("click", openExport);
    $("btn-open-export-c").addEventListener("click", openExport);
    $("btn-close-export").addEventListener("click", () => ($("export-modal").hidden = true));
    $("export-modal").addEventListener("click", (e) => {
      if (e.target === $("export-modal")) $("export-modal").hidden = true;
    });
    $("toggle-hide-event").addEventListener("change", () => {
      $("ai-export-preview").value = buildAISummary();
    });
    $("btn-export-json").addEventListener("click", () => {
      const payload = { version: 1, exportedAt: new Date().toISOString(), tags: allTags, entries };
      downloadFile(JSON.stringify(payload, null, 2), `mindbody-${dayKey(new Date().toISOString())}.json`, "application/json");
    });
    $("btn-export-csv").addEventListener("click", () => {
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const rows = [
        ["时间", "精力", "情绪", "身体", "标签", "事件"].map(esc).join(","),
        ...entries.map((e) =>
          [formatFullTime(e.timestamp), e.energy, e.mood, e.body, (e.tags || []).join("/"), e.event || ""]
            .map(esc)
            .join(",")
        ),
      ];
      downloadFile("\uFEFF" + rows.join("\r\n"), `mindbody-${dayKey(new Date().toISOString())}.csv`, "text/csv;charset=utf-8");
    });
    $("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          const incoming = Array.isArray(data) ? data : data.entries;
          if (!Array.isArray(incoming)) throw new Error();
          const ids = new Set(entries.map((item) => item.id));
          let added = 0;
          incoming.forEach((item) => {
            if (!item?.timestamp) return;
            const id = item.id || `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            if (ids.has(id)) return;
            entries.push({
              id,
              timestamp: item.timestamp,
              event: String(item.event || ""),
              energy: Math.min(5, Math.max(1, Number(item.energy) || 3)),
              mood: Math.min(5, Math.max(1, Number(item.mood) || 3)),
              body: Math.min(5, Math.max(1, Number(item.body) || 3)),
              tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
            });
            added++;
          });
          if (Array.isArray(data.tags)) {
            data.tags.forEach((t) => {
              if (!allTags.includes(t)) allTags.push(t);
            });
            saveTags();
            renderFilterTagOptions();
          }
          saveEntries();
          renderTags("log-tags", selectedLogTags, true);
          $("ai-export-preview").value = buildAISummary();
          showToast(`导入 ${added} 条`);
        } catch {
          showToast("格式错误");
        }
      };
      reader.readAsText(file, "utf-8");
      e.target.value = "";
    });
    $("btn-copy-ai").addEventListener("click", async () => {
      const text = $("ai-export-preview").value;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        $("ai-export-preview").select();
        document.execCommand("copy");
      }
      showToast("已复制");
    });
    $("btn-clear-all").addEventListener("click", () => {
      if (!confirm("清空全部记录？")) return;
      entries = [];
      saveEntries();
      $("ai-export-preview").value = buildAISummary();
      renderHistory();
      renderInsights();
      showToast("已清空");
    });
  }

  init();
})();
