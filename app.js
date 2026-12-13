(function () {
  const state = {
    dayTab: "ALL", // ALL | D1 | D2
    filter: "all", // all | primary | piano | jigong | other-deity
    query: "",
    largeText: false,
    openLyrics: new Set(),
  };

  const els = {
    btnFontSize: document.getElementById("btnFontSize"),
    tabAll: document.getElementById("tabAll"),
    tabD1: document.getElementById("tabD1"),
    tabD2: document.getElementById("tabD2"),
    searchInput: document.getElementById("searchInput"),
    btnClearSearch: document.getElementById("btnClearSearch"),
    filterChips: Array.from(document.querySelectorAll(".filter-chip")),
    resultCount: document.getElementById("resultCount"),
    courseList: document.getElementById("courseList"),
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isJigong(deity) {
    return /濟公|濟顛|濟巔|活佛/.test(deity);
  }

  function isPianoOrInst(style) {
    return /鋼琴|Piano|伴奏|淨化/.test(style);
  }

  function matchesFilter(song) {
    if (state.filter === "primary") return song.pick === "首選";
    if (state.filter === "piano") return isPianoOrInst(song.style);
    if (state.filter === "jigong") return isJigong(song.deity);
    if (state.filter === "other-deity") return !isJigong(song.deity);
    return true;
  }

  function matchesQuery(course, song, q) {
    if (!q) return true;
    const hay = [
      course.day,
      course.date,
      course.section,
      course.topic,
      song.song,
      song.yuji,
      song.deity,
      song.style,
      song.era,
      song.reason,
      song.lyrics,
    ]
      .join("\n")
      .toLowerCase();
    return hay.includes(q);
  }

  function render() {
    const q = state.query.trim().toLowerCase();
    const visibleCourses = COURSE_DATA.filter((c) => state.dayTab === "ALL" || c.day === state.dayTab);

    let totalSongs = 0;
    let totalCourses = 0;
    const blocks = [];

    visibleCourses.forEach((course) => {
      const matchedSongs = course.songs.filter(
        (song) => matchesFilter(song) && matchesQuery(course, song, q)
      );
      if (matchedSongs.length === 0) return;

      totalCourses += 1;
      totalSongs += matchedSongs.length;

      const dayLabel = course.day === "D1" ? "Day 1（116/1/16）" : "Day 2（116/1/17）";
      const dayCls = course.day === "D2" ? "course-day-badge d2" : "course-day-badge";

      const cardsHtml = matchedSongs
        .map((song, idx) => {
          const cardKey = `${course.day}-${course.section}-${song.id}`;
          const isPrimary = song.pick === "首選";
          const isOpen = state.openLyrics.has(cardKey);
          const badgeText = isPrimary ? "首選" : `備${idx}`;
          const cardClass = isPrimary ? "song-card rank-1" : "song-card rank-top3";
          const pianoTag = isPianoOrInst(song.style) ? "tag-piano" : "tag-style";

          return `
            <article class="${cardClass}">
              <div class="rank-badge" aria-label="${escapeHtml(song.pick)}">${badgeText}</div>
              <div class="song-main">
                <h3 class="song-title">
                  《${escapeHtml(song.song)}》${song.yuji && !song.yuji.startsWith("（") ? `｜語寄：${escapeHtml(song.yuji)}` : ""}
                </h3>
                <div class="song-meta">
                  <span class="tag-deity">${escapeHtml(song.deity)}</span>
                  <span class="${pianoTag}">${escapeHtml(song.style)}</span>
                  <span>${escapeHtml(song.era)}（${escapeHtml(song.publishDate)}）</span>
                </div>
                <p class="pick-reason">${escapeHtml(song.reason)}</p>
              </div>
              <div class="song-actions">
                <div class="card-action-row">
                  <button
                    class="lyrics-toggle"
                    type="button"
                    data-key="${escapeHtml(cardKey)}"
                    aria-expanded="${isOpen ? "true" : "false"}"
                  >
                    ${isOpen ? "▲ 收合歌詞" : "📜 展開歌詞"}
                  </button>
                  <a
                    class="yt-btn"
                    href="${escapeHtml(song.url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ▶ 觀看影片
                  </a>
                </div>
              </div>
              <div class="lyrics-panel ${isOpen ? "" : "hidden"}">${escapeHtml(song.lyrics || "（此支影片說明欄無歌詞）")}</div>
            </article>
          `;
        })
        .join("");

      blocks.push(`
        <section class="course-block" aria-label="${escapeHtml(course.topic)}">
          <div class="course-header">
            <span class="${dayCls}">${dayLabel} · ${escapeHtml(course.section)}</span>
            <h2 class="course-title-text">${escapeHtml(course.topic)}</h2>
          </div>
          <div class="course-songs">
            ${cardsHtml}
          </div>
        </section>
      `);
    });

    els.resultCount.textContent = `顯示 ${totalCourses} 堂課 · ${totalSongs} 筆配歌建議`;

    if (blocks.length === 0) {
      els.courseList.innerHTML = `<div class="empty-state">找不到符合條件的課程或歌曲，請調整關鍵字或篩選條件。</div>`;
      return;
    }

    els.courseList.innerHTML = blocks.join("");

    els.courseList.querySelectorAll(".lyrics-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-key");
        if (state.openLyrics.has(key)) {
          state.openLyrics.delete(key);
        } else {
          state.openLyrics.add(key);
        }
        render();
      });
    });
  }

  function setDayTab(tab) {
    state.dayTab = tab;
    [
      [els.tabAll, "ALL"],
      [els.tabD1, "D1"],
      [els.tabD2, "D2"],
    ].forEach(([el, val]) => {
      const active = tab === val;
      el.classList.toggle("active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
    });
    render();
  }

  els.tabAll.addEventListener("click", () => setDayTab("ALL"));
  els.tabD1.addEventListener("click", () => setDayTab("D1"));
  els.tabD2.addEventListener("click", () => setDayTab("D2"));

  els.filterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      state.filter = chip.getAttribute("data-filter");
      els.filterChips.forEach((c) => c.classList.toggle("active", c === chip));
      render();
    });
  });

  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value;
    els.btnClearSearch.classList.toggle("hidden", !state.query);
    render();
  });

  els.btnClearSearch.addEventListener("click", () => {
    state.query = "";
    els.searchInput.value = "";
    els.btnClearSearch.classList.add("hidden");
    els.searchInput.focus();
    render();
  });

  els.btnFontSize.addEventListener("click", () => {
    state.largeText = !state.largeText;
    document.documentElement.classList.toggle("large-text", state.largeText);
    els.btnFontSize.setAttribute("aria-pressed", state.largeText ? "true" : "false");
    els.btnFontSize.textContent = state.largeText ? "Aa 標準字體" : "Aa 大字模式";
  });

  render();
})();
