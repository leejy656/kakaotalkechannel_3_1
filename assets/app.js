(function () {
  "use strict";

  const CATEGORIES = ["전체", "청년", "소상공인", "육아·양육", "주거", "농어업", "취약계층", "구직·근로", "문화·교육"];

  const state = {
    category: "전체",
    query: "",
    sort: "deadline-asc",
  };

  const todayStart = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  };

  function daysUntil(dateStr) {
    const deadline = new Date(dateStr + "T23:59:59");
    const diffMs = deadline - new Date();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")} 마감`;
  }

  function stampClass(dday) {
    if (dday <= 3) return "";
    if (dday <= 10) return "is-warn";
    return "is-calm";
  }

  function stampLabel(dday) {
    if (dday < 0) return "마감";
    if (dday === 0) return "D-DAY";
    return `D-${dday}`;
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  /* ---------------- filter bar ---------------- */

  function renderChips() {
    const group = document.getElementById("chipGroup");
    group.innerHTML = CATEGORIES.map((cat) => {
      const active = cat === state.category ? "is-active" : "";
      return `<button type="button" class="chip ${active}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
    }).join("");

    group.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        renderChips();
        renderGrid();
      });
    });
  }

  /* ---------------- stats & urgent strip ---------------- */

  function renderStats() {
    const withDday = BENEFITS_DATA.map((b) => ({ ...b, dday: daysUntil(b.deadline) })).filter((b) => b.dday >= 0);
    const todayCount = withDday.filter((b) => b.dday === 0).length;
    const weekCount = withDday.filter((b) => b.dday <= 7).length;
    const total = withDday.length;

    document.getElementById("statToday").textContent = todayCount;
    document.getElementById("statWeek").textContent = weekCount;
    document.getElementById("statTotal").textContent = total;
  }

  function renderUrgentStrip() {
    const soon = BENEFITS_DATA
      .map((b) => ({ ...b, dday: daysUntil(b.deadline) }))
      .filter((b) => b.dday >= 0)
      .sort((a, b) => a.dday - b.dday)
      .slice(0, 6);

    const strip = document.getElementById("urgentStrip");
    strip.innerHTML = soon.map((b) => `
      <div class="ticket">
        <div class="stamp ${stampClass(b.dday)}">${stampLabel(b.dday)}</div>
        <div class="t-body">
          <div class="t-cat">${escapeHtml(b.category)}</div>
          <div class="t-title">${escapeHtml(b.title)}</div>
          <div class="t-deadline">${formatDate(b.deadline)}</div>
        </div>
      </div>
    `).join("");
  }

  /* ---------------- program grid ---------------- */

  function getFiltered() {
    let list = BENEFITS_DATA.map((b) => ({ ...b, dday: daysUntil(b.deadline) }));

    if (state.category !== "전체") {
      list = list.filter((b) => b.category === state.category);
    }
    if (state.query.trim()) {
      const q = state.query.trim().toLowerCase();
      list = list.filter((b) =>
        b.title.toLowerCase().includes(q) ||
        b.summary.toLowerCase().includes(q) ||
        b.target.toLowerCase().includes(q)
      );
    }

    switch (state.sort) {
      case "deadline-asc":
        list.sort((a, b) => a.dday - b.dday);
        break;
      case "deadline-desc":
        list.sort((a, b) => b.dday - a.dday);
        break;
      case "title-asc":
        list.sort((a, b) => a.title.localeCompare(b.title, "ko"));
        break;
    }

    return list;
  }

  function renderGrid() {
    const grid = document.getElementById("programGrid");
    const list = getFiltered();

    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-state">조건에 맞는 지원금이 없습니다. 검색어나 카테고리를 바꿔보세요.</div>`;
      return;
    }

    grid.innerHTML = list.map((b) => `
      <article class="program-card">
        <div class="pc-top">
          <div class="pc-meta">
            <span class="pc-cat">${escapeHtml(b.category)}</span>
            <h3 class="pc-title">${escapeHtml(b.title)}</h3>
          </div>
          <div class="stamp ${stampClass(b.dday)}">${stampLabel(b.dday)}</div>
        </div>
        <p class="pc-summary">${escapeHtml(b.summary)}</p>
        <dl class="pc-facts">
          <dt>대상</dt><dd>${escapeHtml(b.target)}</dd>
          <dt>지원 내용</dt><dd class="amount">${escapeHtml(b.amount)}</dd>
          <dt>신청 방법</dt><dd>${escapeHtml(b.howToApply)}</dd>
          <dt>지역</dt><dd>${escapeHtml(b.region)}</dd>
        </dl>
        <div class="pc-foot">
          <span class="pc-deadline">${formatDate(b.deadline)}</span>
        </div>
      </article>
    `).join("");
  }

  /* ---------------- search & sort ---------------- */

  function bindToolbar() {
    const searchInput = document.getElementById("heroSearch");
    const sortSelect = document.getElementById("sortSelect");

    searchInput.addEventListener("input", (e) => {
      state.query = e.target.value;
      renderGrid();
      document.getElementById("programSection").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    document.getElementById("heroSearchBtn").addEventListener("click", () => {
      searchInput.dispatchEvent(new Event("input"));
    });

    sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderGrid();
    });
  }

  /* ---------------- FAQ ---------------- */

  function bindFaq() {
    document.querySelectorAll(".faq-item").forEach((item) => {
      item.querySelector(".faq-q").addEventListener("click", () => {
        const isOpen = item.classList.contains("is-open");
        document.querySelectorAll(".faq-item").forEach((i) => i.classList.remove("is-open"));
        if (!isOpen) item.classList.add("is-open");
      });
    });
  }

  /* ---------------- mobile nav ---------------- */

  function bindNavToggle() {
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("mainNav");
    toggle.addEventListener("click", () => {
      nav.classList.toggle("is-open");
    });
  }

  /* ---------------- init ---------------- */

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("year").textContent = new Date().getFullYear();
    renderChips();
    renderStats();
    renderUrgentStrip();
    renderGrid();
    bindToolbar();
    bindFaq();
    bindNavToggle();
  });
})();
