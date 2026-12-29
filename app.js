(() => {
  const STORAGE_KEY = "mindbody_log_entries_v1";
  const TAGS_KEY = "mindbody_log_tags_v1";
  const DEFAULT_TAGS = ["睡眠", "饮食", "工作", "运动", "人际", "身体不适", "咖啡因", "休息"];

  let entries = loadJSON(STORAGE_KEY, []);
  let allTags = loadJSON(TAGS_KEY, DEFAULT_TAGS);
  let selectedLogTags = new Set();
  let selectedEditTags = new Set();
  let reportMode = "month"; // "month" | "year"
  let reportYear = new Date().getFullYear();
  let reportMonth = new Date().getMonth(); // 0-11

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

  function toLocalInputValue(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}`
    );
  }

  function formatDisplayTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatDayHeading(iso) {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${weekdays[d.getDay()]}`;
  }

  function formatFullTime(iso) {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
    const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${weekdays[d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function dayKey(iso) {
    const d = new Date(iso);
    const pad = (n) => String(n).padStart(2, "0");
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

  function genId() {
    return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function showToast(id, msg) {
    const el = $(id);
    if (!el) return;
    el.textContent = msg;
    setTimeout(() => {
      if (el.textContent === msg) el.textContent = "";
    }, 2200);
  }

  function filterByDays(list, days) {
    if (!days || Number(days) === 0) return list;
    const cutoff = Date.now() - Number(days) * 24 * 60 * 60 * 1000;
    return list.filter((e) => new Date(e.timestamp).getTime() >= cutoff);
  }

  function avg(list, key) {
    if (!list.length) return 0;
    return list.reduce((s, item) => s + Number(item[key] || 0), 0) / list.length;
  }

  // ---------- Tabs ----------
  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${tabName}`);
    });
    if (tabName === "timeline") renderTimeline();
    if (tabName === "insights") renderInsights();
  }

  // ---------- Tags ----------
  function renderTagChips(containerId, selectedSet, onToggle) {
    const box = $(containerId);
    box.innerHTML = "";
    allTags.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tag-chip" + (selectedSet.has(tag) ? " selected" : "");
      btn.textContent = tag;
      btn.addEventListener("click", () => {
        if (selectedSet.has(tag)) selectedSet.delete(tag);
        else selectedSet.add(tag);
        btn.classList.toggle("selected");
        if (onToggle) onToggle();
      });
      box.appendChild(btn);
    });
  }

  function renderFilterTagOptions() {
    const select = $("filter-tag");
    const current = select.value;
    select.innerHTML = `<option value="">全部标签</option>`;
    allTags.forEach((tag) => {
      const opt = document.createElement("option");
      opt.value = tag;
      opt.textContent = tag;
      select.appendChild(opt);
    });
    select.value = current;
  }

  function addCustomTag() {
    const input = $("input-custom-tag");
    const tag = input.value.trim();
    if (!tag) return;
    if (!allTags.includes(tag)) {
      allTags.push(tag);
      saveTags();
      renderFilterTagOptions();
    }
    selectedLogTags.add(tag);
    input.value = "";
    renderTagChips("log-tags", selectedLogTags);
  }

  // ---------- Entry Rendering ----------
  function buildEntryCard(entry, showDate = false) {
    const div = document.createElement("div");
    div.className = "entry-item";
    const timeText = showDate ? formatFullTime(entry.timestamp) : formatDisplayTime(entry.timestamp);
    const eventHTML = entry.event
      ? `<p class="entry-text">${escapeHTML(entry.event)}</p>`
      : `<p class="entry-text empty">仅打分记录</p>`;
    const tagsHTML = (entry.tags || [])
      .map((t) => `<span class="badge">${escapeHTML(t)}</span>`)
      .join("");

    div.innerHTML = `
      <div class="entry-main">
        <div class="entry-top">
          <span class="entry-time">${escapeHTML(timeText)}</span>
          <div class="entry-scores">
            <span class="entry-score-pill"><i class="dot dot-energy"></i>精力 ${entry.energy}</span>
            <span class="entry-score-pill"><i class="dot dot-mood"></i>情绪 ${entry.mood}</span>
            <span class="entry-score-pill"><i class="dot dot-body"></i>身体 ${entry.body}</span>
          </div>
        </div>
        ${eventHTML}
        ${tagsHTML ? `<div class="entry-tags">${tagsHTML}</div>` : ""}
      </div>
      <div class="entry-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-action="edit">修改</button>
      </div>
    `;

    div.querySelector('[data-action="edit"]').addEventListener("click", () => openEditModal(entry.id));
    return div;
  }

  function renderRecent() {
    const box = $("recent-list");
    box.innerHTML = "";
    const recent = entries.slice(0, 5);
    if (!recent.length) {
      box.innerHTML = `<div class="empty-state">还没有记录，先打个分记下此刻吧。</div>`;
      return;
    }
    recent.forEach((e) => box.appendChild(buildEntryCard(e, true)));
  }

  function renderTimeline() {
    const container = $("timeline-container");
    container.innerHTML = "";
    const q = $("filter-search").value.trim().toLowerCase();
    const tag = $("filter-tag").value;
    const range = $("filter-range").value;

    let list = range === "all" ? [...entries] : filterByDays(entries, Number(range));
    if (tag) {
      list = list.filter((e) => (e.tags || []).includes(tag));
    }
    if (q) {
      list = list.filter(
        (e) =>
          (e.event || "").toLowerCase().includes(q) ||
          (e.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    if (!list.length) {
      container.innerHTML = `<div class="card empty-state">没有符合条件的记录。</div>`;
      return;
    }

    const groups = new Map();
    list.forEach((e) => {
      const k = dayKey(e.timestamp);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(e);
    });

    groups.forEach((items) => {
      const section = document.createElement("div");
      const heading = document.createElement("h3");
      heading.className = "day-header";
      heading.textContent = formatDayHeading(items[0].timestamp);
      section.appendChild(heading);

      const listEl = document.createElement("div");
      listEl.className = "timeline-group-list";
      items.forEach((item) => listEl.appendChild(buildEntryCard(item, false)));
      section.appendChild(listEl);
      container.appendChild(section);
    });
  }

  // ---------- Insights (Month / Year Reports) ----------
  function getReportEntries() {
    return entries.filter((e) => {
      const d = new Date(e.timestamp);
      if (d.getFullYear() !== reportYear) return false;
      if (reportMode === "month") return d.getMonth() === reportMonth;
      return true;
    });
  }

  function updatePeriodUI() {
    const pad = (n) => String(n).padStart(2, "0");
    if (reportMode === "month") {
      $("period-label").textContent = `${reportYear}-${pad(reportMonth + 1)}`;
      $("trend-chart-title").textContent = `${reportYear}年${reportMonth + 1}月 报告曲线（按日均值）`;
    } else {
      $("period-label").textContent = `${reportYear} 年`;
      $("trend-chart-title").textContent = `${reportYear}年 年度报告曲线（按月均值）`;
    }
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
    updatePeriodUI();
    const list = getReportEntries();
    $("kpi-count").textContent = String(list.length);
    $("kpi-energy").textContent = list.length ? avg(list, "energy").toFixed(1) : "-";
    $("kpi-mood").textContent = list.length ? avg(list, "mood").toFixed(1) : "-";
    $("kpi-body").textContent = list.length ? avg(list, "body").toFixed(1) : "-";

    renderTrendChart(list);
    renderTimeOfDay(list);
    renderTagImpact(list);
  }

  function renderTrendChart(list) {
    const box = $("trend-chart");
    const highlights = $("report-highlights");

    const slotCount =
      reportMode === "month" ? new Date(reportYear, reportMonth + 1, 0).getDate() : 12;

    const buckets = Array.from({ length: slotCount }, (_, idx) => ({
      index: idx + 1,
      label: reportMode === "month" ? `${idx + 1}` : `${idx + 1}月`,
      fullLabel:
        reportMode === "month"
          ? `${reportYear}年${reportMonth + 1}月${idx + 1}日`
          : `${reportYear}年${idx + 1}月`,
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

    const activePoints = points.filter((p) => p.hasData);
    if (!activePoints.length) {
      box.innerHTML = `<div class="empty-state">当前${reportMode === "month" ? "月份" : "年份"}暂无记录，可以切换周期或先去记录。</div>`;
      highlights.innerHTML = "";
      return;
    }

    const width = 760;
    const height = 240;
    const padL = 32;
    const padR = 16;
    const padT = 16;
    const padB = 32;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const xFor = (i) =>
      slotCount === 1 ? padL + plotW / 2 : padL + (i / (slotCount - 1)) * plotW;
    const yFor = (val) => padT + ((10 - val) / 9) * plotH;

    const gridLines = [1, 4, 7, 10]
      .map(
        (v) => `
        <line x1="${padL}" y1="${yFor(v)}" x2="${width - padR}" y2="${yFor(v)}" stroke="#e6e6df" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${yFor(v) + 4}" text-anchor="end" font-size="11" fill="#7c8580">${v}</text>
      `
      )
      .join("");

    const makeSeries = (key, color, labelName) => {
      const valid = points
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p[key] !== null);

      const d = valid
        .map(({ p, i }, idx) => `${idx === 0 ? "M" : "L"}${xFor(i).toFixed(1)},${yFor(p[key]).toFixed(1)}`)
        .join(" ");

      const dots = valid
        .map(
          ({ p, i }) =>
            `<circle cx="${xFor(i).toFixed(1)}" cy="${yFor(p[key]).toFixed(1)}" r="${reportMode === "year" ? 4.5 : 3.5}" fill="${color}">
              <title>${p.fullLabel} · ${labelName} ${p[key].toFixed(1)}（${p.count}条）</title>
            </circle>`
        )
        .join("");

      const path =
        valid.length > 1
          ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" />`
          : "";
      return path + dots;
    };

    const xLabels = points
      .map((p, i) => {
        if (reportMode === "month") {
          const show = i === 0 || i === slotCount - 1 || (i + 1) % 5 === 0;
          if (!show) return "";
        }
        return `<text x="${xFor(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#7c8580">${p.label}</text>`;
      })
      .join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${reportMode === "month" ? "月度" : "年度"}报告趋势曲线">
        ${gridLines}
        ${makeSeries("energy", "#d97706", "精力")}
        ${makeSeries("mood", "#4f46e5", "情绪")}
        ${makeSeries("body", "#0d9488", "身体")}
        ${xLabels}
      </svg>
    `;

    // Highlights
    const best = activePoints.reduce((a, b) => (b.overall > a.overall ? b : a));
    const worst = activePoints.reduce((a, b) => (b.overall < a.overall ? b : a));
    const unit = reportMode === "month" ? "天" : "个月";
    highlights.innerHTML = `
      <span>覆盖：<strong>${activePoints.length}/${slotCount}</strong> ${unit}</span>
      <span>最佳：<strong>${best.fullLabel}</strong>（综合 ${best.overall.toFixed(1)}）</span>
      <span>最低：<strong>${worst.fullLabel}</strong>（综合 ${worst.overall.toFixed(1)}）</span>
      <span>提示：鼠标悬停圆点可查看具体均值</span>
    `;
  }

  function renderTripleBarItem(title, meta, eVal, mVal, bVal) {
    const pct = (v) => `${Math.max(4, (v / 10) * 100).toFixed(1)}%`;
    return `
      <div>
        <div class="bar-item-head">
          <strong>${escapeHTML(title)}</strong>
          <span class="bar-item-meta">${escapeHTML(meta)}</span>
        </div>
        <div class="triple-bars">
          <div class="mini-bar-row">
            <span>精力</span>
            <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(eVal)};background:#d97706"></div></div>
            <span>${eVal.toFixed(1)}</span>
          </div>
          <div class="mini-bar-row">
            <span>情绪</span>
            <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(mVal)};background:#4f46e5"></div></div>
            <span>${mVal.toFixed(1)}</span>
          </div>
          <div class="mini-bar-row">
            <span>身体</span>
            <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(bVal)};background:#0d9488"></div></div>
            <span>${bVal.toFixed(1)}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderTimeOfDay(list) {
    const box = $("time-of-day-chart");
    if (!list.length) {
      box.innerHTML = `<div class="empty-state">暂无数据。</div>`;
      return;
    }
    const buckets = [
      { label: "早晨 (05-11点)", items: [] },
      { label: "中午/下午 (12-17点)", items: [] },
      { label: "晚上 (18-22点)", items: [] },
      { label: "深夜 (23-04点)", items: [] },
    ];
    list.forEach((e) => {
      const h = new Date(e.timestamp).getHours();
      if (h >= 5 && h <= 11) buckets[0].items.push(e);
      else if (h >= 12 && h <= 17) buckets[1].items.push(e);
      else if (h >= 18 && h <= 22) buckets[2].items.push(e);
      else buckets[3].items.push(e);
    });

    const active = buckets.filter((b) => b.items.length > 0);
    box.innerHTML = active
      .map((b) =>
        renderTripleBarItem(
          b.label,
          `${b.items.length} 条`,
          avg(b.items, "energy"),
          avg(b.items, "mood"),
          avg(b.items, "body")
        )
      )
      .join("");
  }

  function renderTagImpact(list) {
    const box = $("tag-impact-list");
    if (!list.length) {
      box.innerHTML = `<div class="empty-state">暂无数据。</div>`;
      return;
    }
    const map = new Map();
    list.forEach((e) => {
      (e.tags || []).forEach((t) => {
        if (!map.has(t)) map.set(t, []);
        map.get(t).push(e);
      });
    });

    if (!map.size) {
      box.innerHTML = `<div class="empty-state">记录时加上标签，这里会自动统计关联影响。</div>`;
      return;
    }

    const sorted = Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
    box.innerHTML = sorted
      .map(([tag, items]) =>
        renderTripleBarItem(
          tag,
          `${items.length} 条`,
          avg(items, "energy"),
          avg(items, "mood"),
          avg(items, "body")
        )
      )
      .join("");
  }

  // ---------- Edit Modal ----------
  function openEditModal(id) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;
    $("edit-id").value = entry.id;
    $("edit-time").value = toLocalInputValue(new Date(entry.timestamp));
    $("edit-event").value = entry.event || "";
    $("edit-energy").value = entry.energy;
    $("edit-mood").value = entry.mood;
    $("edit-body").value = entry.body;
    $("edit-out-energy").textContent = entry.energy;
    $("edit-out-mood").textContent = entry.mood;
    $("edit-out-body").textContent = entry.body;

    selectedEditTags = new Set(entry.tags || []);
    // Ensure any historical tags are selectable
    (entry.tags || []).forEach((t) => {
      if (!allTags.includes(t)) allTags.push(t);
    });
    renderTagChips("edit-tags", selectedEditTags);
    $("edit-modal").hidden = false;
  }

  function closeEditModal() {
    $("edit-modal").hidden = true;
  }

  // ---------- Export Modal ----------
  function buildAISummary() {
    const hideEvent = $("toggle-hide-event").checked;
    const header =
      `以下是我最近的身心状态打分记录（1-10分，越高越好）。` +
      `请帮我找出：1) 精力/情绪/身体的时间规律；2) 哪些标签往往伴随高分或低分；3) 给我 2-3 个可以尝试的小调整实验（一次只改一个变量）。\n\n` +
      `共 ${entries.length} 条记录：\n`;

    if (!entries.length) return header + "（暂无记录）";

    const lines = entries.slice(0, 120).map((e) => {
      const tags = (e.tags || []).length ? `标签:${e.tags.join("/")}` : "标签:无";
      const eventPart = hideEvent ? "" : e.event ? ` | 事件:${e.event.replace(/\s+/g, " ")}` : "";
      return `- [${formatFullTime(e.timestamp)}] 精力:${e.energy} 情绪:${e.mood} 身体:${e.body} | ${tags}${eventPart}`;
    });
    return header + lines.join("\n");
  }

  function refreshExportPreview() {
    $("ai-export-preview").value = buildAISummary();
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

  function exportJSON() {
    const payload = { version: 1, exportedAt: new Date().toISOString(), tags: allTags, entries };
    downloadFile(JSON.stringify(payload, null, 2), `mindbody-log-${dayKey(new Date().toISOString())}.json`, "application/json");
  }

  function exportCSV() {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["时间", "精力", "情绪", "身体", "标签", "事件备注"].map(esc).join(","),
      ...entries.map((e) =>
        [formatFullTime(e.timestamp), e.energy, e.mood, e.body, (e.tags || []).join("/"), e.event || ""]
          .map(esc)
          .join(",")
      ),
    ];
    downloadFile("\uFEFF" + rows.join("\r\n"), `mindbody-log-${dayKey(new Date().toISOString())}.csv`, "text/csv;charset=utf-8");
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const incoming = Array.isArray(data) ? data : data.entries;
        if (!Array.isArray(incoming)) throw new Error("格式不正确");
        const existingIds = new Set(entries.map((e) => e.id));
        let added = 0;
        incoming.forEach((item) => {
          if (!item || !item.timestamp) return;
          const id = item.id || genId();
          if (existingIds.has(id)) return;
          entries.push({
            id,
            timestamp: item.timestamp,
            event: String(item.event || ""),
            energy: Math.min(10, Math.max(1, Number(item.energy) || 5)),
            mood: Math.min(10, Math.max(1, Number(item.mood) || 5)),
            body: Math.min(10, Math.max(1, Number(item.body) || 5)),
            tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
          });
          added++;
        });
        if (Array.isArray(data.tags)) {
          data.tags.forEach((t) => {
            if (!allTags.includes(t)) allTags.push(t);
          });
          saveTags();
        }
        saveEntries();
        renderAll();
        refreshExportPreview();
        showToast("copy-toast", `成功导入 ${added} 条新记录`);
      } catch {
        alert("导入失败：请确认选择的是本应用导出的 JSON 文件。");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function renderAll() {
    renderTagChips("log-tags", selectedLogTags);
    renderFilterTagOptions();
    renderRecent();
    renderTimeline();
    renderInsights();
  }

  // ---------- Bind Events ----------
  function bindRange(rangeId, outId) {
    const range = $(rangeId);
    const out = $(outId);
    range.addEventListener("input", () => {
      out.textContent = range.value;
    });
  }

  function init() {
    $("input-time").value = toLocalInputValue(new Date());

    bindRange("input-energy", "out-energy");
    bindRange("input-mood", "out-mood");
    bindRange("input-body", "out-body");
    bindRange("edit-energy", "edit-out-energy");
    bindRange("edit-mood", "edit-out-mood");
    bindRange("edit-body", "edit-out-body");

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    $("btn-goto-timeline").addEventListener("click", () => switchTab("timeline"));
    $("btn-set-now").addEventListener("click", () => {
      $("input-time").value = toLocalInputValue(new Date());
    });

    $("btn-add-tag").addEventListener("click", addCustomTag);
    $("input-custom-tag").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addCustomTag();
      }
    });

    $("log-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const timeVal = $("input-time").value;
      const date = timeVal ? new Date(timeVal) : new Date();
      if (Number.isNaN(date.getTime())) {
        alert("请选择有效的时间");
        return;
      }

      entries.unshift({
        id: genId(),
        timestamp: date.toISOString(),
        event: $("input-event").value.trim(),
        energy: Number($("input-energy").value),
        mood: Number($("input-mood").value),
        body: Number($("input-body").value),
        tags: Array.from(selectedLogTags),
      });
      saveEntries();

      $("input-event").value = "";
      $("input-time").value = toLocalInputValue(new Date());
      selectedLogTags.clear();
      renderAll();
      showToast("save-toast", "已保存到本地");
    });

    $("filter-search").addEventListener("input", renderTimeline);
    $("filter-tag").addEventListener("change", renderTimeline);
    $("filter-range").addEventListener("change", renderTimeline);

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

    // Edit modal
    $("btn-close-edit").addEventListener("click", closeEditModal);
    $("btn-cancel-edit").addEventListener("click", closeEditModal);
    $("edit-modal").addEventListener("click", (e) => {
      if (e.target === $("edit-modal")) closeEditModal();
    });

    $("edit-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = $("edit-id").value;
      const idx = entries.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const timeVal = $("edit-time").value;
      const date = timeVal ? new Date(timeVal) : new Date(entries[idx].timestamp);
      entries[idx] = {
        ...entries[idx],
        timestamp: date.toISOString(),
        event: $("edit-event").value.trim(),
        energy: Number($("edit-energy").value),
        mood: Number($("edit-mood").value),
        body: Number($("edit-body").value),
        tags: Array.from(selectedEditTags),
      };
      saveEntries();
      closeEditModal();
      renderAll();
    });

    $("btn-delete-entry").addEventListener("click", () => {
      const id = $("edit-id").value;
      if (!confirm("确定删除这条记录吗？")) return;
      entries = entries.filter((item) => item.id !== id);
      saveEntries();
      closeEditModal();
      renderAll();
    });

    // Export modal
    $("btn-open-export").addEventListener("click", () => {
      refreshExportPreview();
      $("export-modal").hidden = false;
    });
    $("btn-close-export").addEventListener("click", () => ($("export-modal").hidden = true));
    $("export-modal").addEventListener("click", (e) => {
      if (e.target === $("export-modal")) $("export-modal").hidden = true;
    });
    $("toggle-hide-event").addEventListener("change", refreshExportPreview);
    $("btn-export-json").addEventListener("click", exportJSON);
    $("btn-export-csv").addEventListener("click", exportCSV);
    $("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) importJSON(file);
      e.target.value = "";
    });
    $("btn-copy-ai").addEventListener("click", async () => {
      const text = $("ai-export-preview").value;
      try {
        await navigator.clipboard.writeText(text);
        showToast("copy-toast", "已复制到剪贴板");
      } catch {
        $("ai-export-preview").select();
        document.execCommand("copy");
        showToast("copy-toast", "已复制到剪贴板");
      }
    });
    $("btn-clear-all").addEventListener("click", () => {
      if (!confirm("确定清空全部本地记录吗？建议先导出 JSON 备份。")) return;
      entries = [];
      saveEntries();
      renderAll();
      refreshExportPreview();
      showToast("copy-toast", "已清空");
    });

    renderAll();
  }

  init();
})();
