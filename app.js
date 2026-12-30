(() => {
  const JOURNAL_KEY = "mindbody_journal_v1";
  const LEGACY_ENTRIES_KEY = "mindbody_log_entries_v1";
  const LEGACY_TAGS_KEY = "mindbody_log_tags_v3";
  const DEFAULT_TAGS = ["工作", "休息", "出行", "生病", "例假"];
  const TAG_EMOJI = {
    工作: "💼",
    休息: "🛋️",
    出行: "🚗",
    生病: "🤒",
    例假: "🍑",
  };
  const TAG_ICONS = new Map([
    ["工作", ["work", `
      <rect class="tag-art-fill" x="3.5" y="8.5" width="17" height="11" rx="3" />
      <path d="M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8M4 13h16m-8 0v2" />`]],
    ["休息", ["rest", `
      <path class="tag-art-fill" d="M6 12V9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3M5 12a2 2 0 0 1 2 2h10a2 2 0 1 1 4 0v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2 2 0 0 1 2-2Z" />
      <path d="M6 18v1.5m12-1.5v1.5" />`]],
    ["出行", ["travel", `
      <path class="tag-art-fill" d="m6 11 1.5-4a2 2 0 0 1 2-1.5h5a2 2 0 0 1 2 1.5l1.5 4m-12 0h12a2 2 0 0 1 2 2v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3a2 2 0 0 1 2-2Z" />
      <path d="M6.5 17v1.5m11-1.5v1.5m-10-4.5h1m7 0h1" />`]],
    ["生病", ["sick", `
      <path class="tag-art-fill" d="M10 13.5V6a2 2 0 1 1 4 0v7.5a4 4 0 1 1-4 0Z" />
      <path d="M12 11v5m4-7h2m-2 3h2" />`]],
    ["例假", ["period", `
      <path class="tag-art-fill" d="M12 10c-3-4-8-2-8 3 0 4 4.6 6.5 8 8 3.4-1.5 8-4 8-8 0-5-5-7-8-3Z" />
      <path d="M12 10c-.4-3 1-5.5 4.7-6 .2 2.6-1.6 4.4-4.7 4.5m0 3.8c-1 1.3-1.1 2.8-.5 4.2" />`]],
  ]);

  let { entries, tags: allTags } = readJournal();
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

  function readJournal() {
    try {
      const stored = JSON.parse(localStorage.getItem(JOURNAL_KEY));
      if (stored?.version === 1 && Array.isArray(stored.entries) &&
          Array.isArray(stored.tags)) return stored;
    } catch {
      // Fall back to the original storage keys.
    }
    return {
      version: 1,
      entries: loadJSON(LEGACY_ENTRIES_KEY, []),
      tags: loadJSON(LEGACY_TAGS_KEY, [...DEFAULT_TAGS]),
      deleted: [],
    };
  }

  function storeJournal(journal = { version: 1, entries, tags: allTags }) {
    const sorted = [...journal.entries].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    localStorage.setItem(JOURNAL_KEY, JSON.stringify({
      version: 1, entries: sorted, tags: journal.tags, deleted: [],
    }));
    entries = sorted;
    allTags = journal.tags;
  }

  function isNewerRecord(entry, previous) {
    const edited = Number.isFinite(entry.updatedAt);
    const previousEdited = Number.isFinite(previous.updatedAt);
    if (edited || previousEdited) {
      return edited && (!previousEdited || entry.updatedAt > previous.updatedAt);
    }
    return (new Date(entry.timestamp).getTime() || 0) > (new Date(previous.timestamp).getTime() || 0);
  }

  function validJournal(journal) {
    return journal?.version === 1 &&
      Array.isArray(journal.entries) &&
      Array.isArray(journal.tags) &&
      journal.entries.every((entry) => entry?.id && entry.timestamp &&
        (entry.tags === undefined || Array.isArray(entry.tags))) &&
      journal.tags.every((tag) => typeof tag === "string");
  }

  function mergeJournal(current, incoming) {
    if (!validJournal(current) || !validJournal(incoming)) {
      throw new Error("备份数据格式无效");
    }

    const records = new Map(current.entries.map((entry) => [String(entry.id), entry]));
    const tags = [...new Set([...current.tags, ...incoming.tags])];
    let changed = tags.length !== current.tags.length;
    for (const entry of incoming.entries) {
      const id = String(entry.id);
      const previous = records.get(id);
      if (!previous || isNewerRecord(entry, previous)) {
        records.set(id, entry);
        changed = true;
      }
    }
    if (!changed) return current;
    return {
      version: 1,
      entries: Array.from(records.values()),
      tags,
      deleted: [],
    };
  }

  function deleteEntry(id) {
    storeJournal({
      version: 1,
      entries: entries.filter((entry) => String(entry.id) !== id),
      tags: allTags,
    });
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

  function tagIcon(tag) {
    const icon = TAG_ICONS.get(tag);
    if (!icon) return escapeHTML(tag);
    const [name, drawing] = icon;
    return `<svg class="ic tag-art tag-art-${name}" viewBox="0 0 24 24" aria-hidden="true">${drawing}</svg>`;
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

  // ---------- Cat Paw Score Picker ----------
  function pawArt(pickerId, score) {
    const surfaceId = `${pickerId}-paw-${score}`;
    const coloredPaw = (photo, mask) => `
      <use href="#${photo}" />
      <g mask="url(#${mask})">
        <use href="#${photo}" filter="url(#paw-tone-${score})" />
      </g>`;
    return `
      <span class="paw-art" aria-hidden="true">
        <svg class="paw-base" viewBox="0 0 1312 1199">
          <g id="${surfaceId}" class="paw-surface">
            <g class="paw-open">${coloredPaw("paw-photo", "paw-pad-mask")}</g>
            <g class="paw-grip">
              <use href="#paw-photo" mask="url(#paw-heel-mask)" />
              <g mask="url(#paw-toes-mask)">
                <g transform="translate(33 18) scale(.95 1)">
                  ${coloredPaw("paw-grip-photo", "paw-grip-pad-mask")}
                  <use href="#paw-grip-tips" />
                </g>
              </g>
            </g>
          </g>
        </svg>
        <span class="paw-touch-layer">
          <svg viewBox="0 0 1312 1199"><use href="#${surfaceId}" /></svg>
        </span>
      </span>
    `;
  }

  function renderScorePicker(containerId, dim, scoreObj) {
    const box = $(containerId);
    box.innerHTML = "";
    let pendingTap = null;

    function selectPaw(button) {
      const score = Number(button.dataset.score);
      if (scoreObj[dim] === score) return;
      box.querySelector('[aria-checked="true"]')?.setAttribute("aria-checked", "false");
      button.setAttribute("aria-checked", "true");
      scoreObj[dim] = score;
    }

    function matchesTap(event, button) {
      return pendingTap?.pointerId === event.pointerId &&
        pendingTap.button === button &&
        Math.hypot(event.clientX - pendingTap.x, event.clientY - pendingTap.y) <= 8;
    }

    function clearPendingTap() {
      pendingTap?.button.classList.remove("paw-gripping");
      pendingTap = null;
    }

    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "paw-btn";
      btn.dataset.score = i;
      btn.innerHTML = pawArt(containerId, i);
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-label", `${i}分`);
      btn.setAttribute("aria-checked", String(scoreObj[dim] === i));
      btn.addEventListener("click", (event) => {
        if (event.detail === 0) selectPaw(btn);
      });
      box.appendChild(btn);
    }

    box.onpointerdown = (event) => {
      const button = event.target.closest(".paw-btn");
      if (!button || !event.isPrimary || event.button !== 0) return;
      clearPendingTap();
      pendingTap = { button, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      button.classList.add("paw-gripping");
      if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
      PawMotion.touch(button, event, true);
    };

    box.onpointermove = (event) => {
      if (!event.isPrimary) return;
      const pressed = (event.buttons & 1) !== 0;
      if (!pressed && event.pointerType !== "mouse") return;
      const button = event.target.closest(".paw-btn");
      if (pendingTap?.pointerId === event.pointerId && !matchesTap(event, button)) {
        clearPendingTap();
      }
      const art = button?.querySelector(".paw-art").getBoundingClientRect();
      if (!art || event.clientX < art.left || event.clientX > art.right ||
          event.clientY < art.top || event.clientY > art.bottom) {
        PawMotion.release(box);
        return;
      }
      PawMotion.touch(button, event, pressed);
    };

    box.onpointerup = (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      const button = event.target.closest(".paw-btn");
      if (matchesTap(event, button)) selectPaw(button);
      clearPendingTap();
      PawMotion.release(box, 45);
    };
    function cancelTap(event) {
      if (!event.isPrimary) return;
      clearPendingTap();
      PawMotion.release(box);
    }
    box.onpointercancel = cancelTap;
    box.onpointerleave = (event) => {
      // Touch pointers leave the hit target after release. Keep the tap visible as it rebounds.
      if (event.pointerType === "touch" && event.buttons === 0) return;
      cancelTap(event);
    };
  }

  // ---------- Tags ----------
  function renderTags(containerId, selectedSet, allowAdd) {
    const box = $(containerId);
    box.innerHTML = "";
    allTags.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isIcon = TAG_ICONS.has(tag);
      btn.className =
        "tag-chip" + (isIcon ? " tag-icon" : "") + (selectedSet.has(tag) ? " selected" : "");
      btn.innerHTML = tagIcon(tag);
      btn.setAttribute("aria-label", tag);
      btn.setAttribute("title", tag);
      btn.setAttribute("aria-pressed", String(selectedSet.has(tag)));
      btn.addEventListener("click", () => {
        if (selectedSet.has(tag)) selectedSet.delete(tag);
        else selectedSet.add(tag);
        btn.classList.toggle("selected");
        btn.setAttribute("aria-pressed", String(selectedSet.has(tag)));
      });
      box.appendChild(btn);
    });

    if (allowAdd) {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "tag-chip tag-add";
      addBtn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-7-7v14"/></svg>';
      addBtn.setAttribute("aria-label", "新增标签");
      addBtn.setAttribute("title", "新增标签");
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
      box.innerHTML = `
        <div class="card">
          <div class="empty-state-icon empty-state-history">
            <svg class="ic" viewBox="0 0 48 48" role="img" aria-label="暂无记录">
              <rect x="11" y="6" width="27" height="36" rx="6" />
              <path d="M7 15h8M7 24h8M7 33h8" />
              <path d="M21 19h11m-11 7h8m-8 7h11" stroke-dasharray="2 4" opacity=".55" />
            </svg>
          </div>
        </div>`;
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
          .map((t) => `<span class="h-badge" title="${escapeHTML(t)}">${tagIcon(t)}</span>`)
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
  function scoresForEditing(entry) {
    return {
      energy: Math.min(5, Math.max(1, Number(entry.energy) || 3)),
      mood: Math.min(5, Math.max(1, Number(entry.mood) || 3)),
      body: Math.min(5, Math.max(1, Number(entry.body) || 3)),
    };
  }

  function openEditPage(id) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;
    $("edit-id").value = entry.id;
    $("edit-time").value = toLocalInputValue(new Date(entry.timestamp));
    $("edit-event").value = entry.event || "";
    editScores = scoresForEditing(entry);
    selectedEditTags = new Set(entry.tags || []);
    (entry.tags || []).forEach((t) => {
      if (!allTags.includes(t)) allTags.push(t);
    });

    renderScorePicker("edit-picker-energy", "energy", editScores);
    renderScorePicker("edit-picker-mood", "mood", editScores);
    renderScorePicker("edit-picker-body", "body", editScores);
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
      box.innerHTML = `
        <div class="empty-state-icon empty-state-chart">
          <svg class="ic" viewBox="0 0 48 48" role="img" aria-label="无数据">
            <rect x="5" y="7" width="38" height="34" rx="8" />
            <path d="M14 16v16h20" />
            <path d="M20 18h14m-14 7h14" stroke-dasharray="2 4" opacity=".55" />
          </svg>
        </div>`;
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
        <line x1="${pL}" y1="${yFor(v)}" x2="${w - pR}" y2="${yFor(v)}" stroke="var(--border)" stroke-dasharray="3 3" />
        <text x="${pL - 6}" y="${yFor(v) + 4}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${v}</text>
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
        return `<text x="${xFor(i).toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${p.label}</text>`;
      })
      .join("");

    box.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="报告曲线">
        ${grid}
        ${makeSeries("energy", "var(--energy)", "精力")}
        ${makeSeries("mood", "var(--mood)", "情绪")}
        ${makeSeries("body", "var(--body)", "身体")}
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
      box.innerHTML = `
        <div class="empty-state-icon empty-state-tags">
          <svg class="ic" viewBox="0 0 48 48" role="img" aria-label="无标签统计">
            <path d="M10 14a4 4 0 0 1 4-4h10a4 4 0 0 1 2.8 1.2l11 11a4 4 0 0 1 0 5.6L27.8 38a4 4 0 0 1-5.6 0l-11-11A4 4 0 0 1 10 24Z" />
            <circle cx="18" cy="18" r="2.5" />
            <path d="m24 24 6 6" opacity=".55" />
          </svg>
        </div>`;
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
                <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(e)};background:var(--energy)"></div></div>
                <span>${e.toFixed(1)}</span>
              </div>
              <div class="mini-bar-row">
                <i class="dot dot-mood"></i>
                <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(m)};background:var(--mood)"></div></div>
                <span>${m.toFixed(1)}</span>
              </div>
              <div class="mini-bar-row">
                <i class="dot dot-body"></i>
                <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${pct(b)};background:var(--body)"></div></div>
                <span>${b.toFixed(1)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // ---------- GitHub Backup ----------
  const AUTO_BACKUP_DISABLED_KEY = "mindbody_auto_backup_disabled_v1";
  const BACKUP_PENDING_KEY = "mindbody_backup_pending_v1";
  let backupQueue = Promise.resolve();
  let automaticBackupRunning = false;

  function autoBackupEnabled() {
    try {
      return localStorage.getItem(AUTO_BACKUP_DISABLED_KEY) !== "1";
    } catch {
      return false;
    }
  }

  function queueBackupWork(task) {
    const work = backupQueue.then(task);
    backupQueue = work.catch(() => {});
    return work;
  }

  function buildBackupSnapshot(remote) {
    const local = readJournal();
    if (!remote) return { ...local, deleted: [] };
    const merged = mergeJournal(remote, local);
    return merged === remote ? null : merged;
  }

  function clearPendingBackup(marker) {
    if (marker && localStorage.getItem(BACKUP_PENDING_KEY) === marker) {
      localStorage.removeItem(BACKUP_PENDING_KEY);
    }
  }

  function flushAutomaticBackup() {
    if (automaticBackupRunning || !autoBackupEnabled() || !navigator.onLine ||
        !localStorage.getItem(BACKUP_PENDING_KEY)) return;
    automaticBackupRunning = true;
    let marker;

    queueBackupWork(async () => {
      marker = localStorage.getItem(BACKUP_PENDING_KEY);
      if (!marker || !autoBackupEnabled()) return;
      const result = await GitBackup.saveAutomatically(buildBackupSnapshot);
      if (!result) return;
      clearPendingBackup(marker);
      const label = result.uploaded ? "已自动备份" : "备份已是最新";
      $("git-backup-status").textContent = `${label}，共 ${result.count} 条记录`;
      if (result.uploaded) showToast(label);
    }).catch((error) => {
      $("git-backup-status").textContent = error instanceof Error ? error.message : "自动备份待重试";
      showToast("已保存到本地，自动备份待重试");
    }).finally(() => {
      automaticBackupRunning = false;
      const pending = localStorage.getItem(BACKUP_PENDING_KEY);
      if (marker && pending && pending !== marker) flushAutomaticBackup();
    });
  }

  function backupAfterSave() {
    if (!autoBackupEnabled()) return;
    try {
      localStorage.setItem(BACKUP_PENDING_KEY, `${Date.now()}_${Math.random().toString(36).slice(2)}`);
    } catch {
      $("git-backup-status").textContent = "无法记录待备份状态，请手动备份";
      return;
    }
    flushAutomaticBackup();
  }

  async function updateBackupConfig() {
    const state = autoBackupEnabled() ? await GitBackup.deviceState() : {};
    const password = $("git-backup-password");
    const token = $("git-backup-token");
    password.placeholder = state.password ? "此浏览器已记住" : "首次至少 16 个字符";
    token.placeholder = state.token ? "此浏览器已记住" : "上传备份时填写";
    $("git-backup-config").open = !((state.password || password.value) && (state.token || token.value.trim()));
    return state;
  }

  async function runGitBackup(operation) {
    const status = $("git-backup-status");
    const saveButton = $("btn-git-backup");
    const restoreButton = $("btn-git-restore");
    const password = $("git-backup-password").value;
    const token = $("git-backup-token").value.trim();
    saveButton.disabled = true;
    restoreButton.disabled = true;
    status.textContent = operation === "save" ? "正在加密备份…" : "正在读取备份…";

    try {
      await queueBackupWork(async () => {
        const remember = autoBackupEnabled();
        if (operation === "save") {
          const marker = localStorage.getItem(BACKUP_PENDING_KEY);
          const { count, uploaded, remembered } = await GitBackup.save(password, token, buildBackupSnapshot, remember);
          const label = uploaded ? "备份完成" : "备份已是最新";
          const setup = remembered ? "，已开启自动备份" : remember ? "，此浏览器未能记住备份配置" : "";
          if (remembered) {
            $("git-backup-password").value = "";
            $("git-backup-token").value = "";
          }
          status.textContent = `${label}，共 ${count} 条记录${setup}`;
          clearPendingBackup(marker);
        } else {
          const { data, remembered } = await GitBackup.load(password, token, remember);
          storeJournal(mergeJournal(readJournal(), data));
          if (remembered) $("git-backup-password").value = "";
          renderTags("log-tags", selectedLogTags, true);
          renderFilterTagOptions();
          renderHistory();
          renderInsights();
          const setup = password && remember ? remembered ? "，已记住密码" : "，此浏览器未能记住密码" : "";
          status.textContent = `读取完成，本地共 ${entries.length} 条记录${setup}`;
        }
        await updateBackupConfig().catch(() => {});
      });
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "操作失败，请稍后重试";
      $("git-backup-config").open = true;
    } finally {
      saveButton.disabled = false;
      restoreButton.disabled = false;
    }
  }

  function setLogTime(date) {
    const val = toLocalInputValue(date);
    $("input-time").value = val;
    $("log-time-label").textContent = formatTimePill(val);
  }

  function init() {
    setLogTime(new Date());

    renderScorePicker("picker-energy", "energy", logScores);
    renderScorePicker("picker-mood", "mood", logScores);
    renderScorePicker("picker-body", "body", logScores);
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
        updatedAt: Date.now(),
        event: $("input-event").value.trim(),
        energy: logScores.energy,
        mood: logScores.mood,
        body: logScores.body,
        tags: Array.from(selectedLogTags),
      });
      storeJournal();

      $("input-event").value = "";
      selectedLogTags.clear();
      setLogTime(new Date());
      renderTags("log-tags", selectedLogTags, true);
      showToast("已保存");
      backupAfterSave();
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
        storeJournal();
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
      const previous = entries[idx];
      const time = $("edit-time").value;
      const timestamp = time && time !== toLocalInputValue(new Date(previous.timestamp))
        ? new Date(time).toISOString()
        : previous.timestamp;
      const event = $("edit-event").value.trim();
      const previousScores = scoresForEditing(previous);
      const previousTags = previous.tags || [];
      if (timestamp === previous.timestamp && event === (previous.event || "").trim() &&
          Object.keys(previousScores).every((dim) => previousScores[dim] === editScores[dim]) &&
          previousTags.length === selectedEditTags.size &&
          previousTags.every((tag) => selectedEditTags.has(tag))) {
        showView("history");
        return;
      }
      const previousVersion = Number.isFinite(previous.updatedAt) ? previous.updatedAt : 0;
      entries[idx] = {
        ...previous,
        timestamp,
        updatedAt: Math.max(Date.now(), previousVersion + 1),
        event,
        ...editScores,
        tags: Array.from(selectedEditTags),
      };
      storeJournal();
      showToast("已修改");
      showView("history");
      backupAfterSave();
    });
    $("btn-edit-delete").addEventListener("click", () => {
      const id = $("edit-id").value;
      if (!confirm("从这台设备删除这条记录？")) return;
      deleteEntry(id);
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

    // GitHub backup
    const destination = GitBackup.destination;
    $("git-backup-target").textContent = `${destination.repository} · ${destination.branch}`;
    $("git-backup-path").textContent = destination.path;
    $("btn-git-backup").addEventListener("click", () => runGitBackup("save"));
    $("btn-git-restore").addEventListener("click", () => runGitBackup("restore"));
    const autoBackupToggle = $("git-auto-backup");
    autoBackupToggle.checked = autoBackupEnabled();
    autoBackupToggle.addEventListener("change", async () => {
      const status = $("git-backup-status");
      try {
        if (autoBackupToggle.checked) {
          localStorage.removeItem(AUTO_BACKUP_DISABLED_KEY);
          status.textContent = "手动备份成功一次后开启自动备份";
        } else {
          localStorage.setItem(AUTO_BACKUP_DISABLED_KEY, "1");
          await queueBackupWork(() => GitBackup.forgetAutoBackup());
          status.textContent = "已关闭自动备份";
        }
        await updateBackupConfig();
      } catch {
        status.textContent = "未能更新自动备份设置";
        autoBackupToggle.checked = autoBackupEnabled();
      }
    });
    const backupModal = $("backup-modal");
    const openBackup = async () => {
      backupModal.hidden = false;
      const status = $("git-backup-status");
      try {
        const saved = await updateBackupConfig();
        if (saved.password && saved.token && !status.textContent) {
          status.textContent = "已开启自动备份";
        }
      } catch {
        if (!status.textContent) status.textContent = "暂时无法读取自动备份设置";
      }
    };
    $("btn-open-backup-h").addEventListener("click", openBackup);
    $("btn-open-backup-c").addEventListener("click", openBackup);
    $("btn-close-backup").addEventListener("click", () => (backupModal.hidden = true));
    backupModal.addEventListener("click", (e) => {
      if (e.target === backupModal) backupModal.hidden = true;
    });
    window.addEventListener("online", flushAutomaticBackup);
    window.addEventListener("pageshow", flushAutomaticBackup);
    flushAutomaticBackup();
  }

  init();
})();
