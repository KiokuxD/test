(function () {
  "use strict";

  const STORAGE_KEY = "sinh12_ck1_state_v1";
  const MATRIX = window.SINH_MATRIX;
  const MCQ = Array.isArray(window.SINH_MCQ) ? window.SINH_MCQ : [];
  const TF = Array.isArray(window.SINH_TF) ? window.SINH_TF : [];
  const SA = Array.isArray(window.SINH_SA) ? window.SINH_SA : [];

  const defaultState = {
    theme: "light",
    bookmarks: [],
    wrongIds: [],
    answered: {}, // { [id]: { correct: bool, userAnswer: any, ts: number } }
    examHistory: []
  };

  let state = loadState();
  let practiceItems = [];
  let showAllExp = false;
  let currentReviewTab = "wrong";

  // Active exam state
  let exam = {
    paper: null, // { mcq: [], tf: [], sa: [] }
    answers: { mcq: {}, tf: {}, sa: {} },
    submitted: false,
    timed: true,
    secondsLeft: 50 * 60,
    paused: false,
    timerId: null
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
        answered: parsed.answered && typeof parsed.answered === "object" ? parsed.answered : {},
        examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : []
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
    updateGlobalBadges();
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2300);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shuffleMcqOptions(q) {
    const keys = ["A", "B", "C", "D"];
    const entries = keys
      .filter((k) => q.options && q.options[k] !== undefined)
      .map((k) => ({ origKey: k, text: q.options[k] }));
    const shuffled = shuffle(entries);
    const newOptions = {};
    let newAnswer = q.answer;
    shuffled.forEach((item, idx) => {
      const newKey = keys[idx];
      newOptions[newKey] = item.text;
      if (item.origKey === q.answer) newAnswer = newKey;
    });
    return { ...q, options: newOptions, answer: newAnswer };
  }

  function normalizeShortAnswer(val) {
    return String(val ?? "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/%/g, "");
  }

  function isSaCorrect(q, input) {
    const norm = normalizeShortAnswer(input);
    if (!norm) return false;
    const accepted = Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length
      ? q.acceptedAnswers
      : [q.answer];
    const normComma = norm.replace(/\./g, ",");
    const normDot = norm.replace(/,/g, ".");
    return accepted.some((a) => {
      const target = normalizeShortAnswer(a);
      return norm === target || normComma === target.replace(/\./g, ",") || normDot === target.replace(/,/g, ".");
    });
  }

  function recordAnswer(id, isCorrect, userAnswer) {
    state.answered[id] = { correct: !!isCorrect, userAnswer, ts: Date.now() };
    const idx = state.wrongIds.indexOf(id);
    if (isCorrect) {
      if (idx !== -1) state.wrongIds.splice(idx, 1);
    } else {
      if (idx === -1) state.wrongIds.push(id);
    }
    saveState();
  }

  function toggleBookmark(id) {
    const idx = state.bookmarks.indexOf(id);
    if (idx === -1) {
      state.bookmarks.push(id);
      showToast("Đã lưu câu hỏi vào mục Đánh dấu");
    } else {
      state.bookmarks.splice(idx, 1);
      showToast("Đã bỏ đánh dấu câu hỏi");
    }
    saveState();
  }

  function getAllQuestions() {
    return [
      ...MCQ.map((q) => ({ ...q, kind: "mcq" })),
      ...TF.map((q) => ({ ...q, kind: "tf" })),
      ...SA.map((q) => ({ ...q, kind: "sa" }))
    ];
  }

  function getQuestionById(id) {
    return getAllQuestions().find((q) => q.id === id) || null;
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    document.getElementById("themeIcon").textContent = state.theme === "dark" ? "☀️" : "🌙";
    saveState();
  }

  function switchView(viewName) {
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.querySelectorAll(".nav-tab").forEach((t) => t.classList.remove("active"));
    const viewEl = document.getElementById(`view-${viewName}`);
    const tabEl = document.querySelector(`.nav-tab[data-view="${viewName}"]`);
    if (viewEl) viewEl.classList.add("active");
    if (tabEl) tabEl.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (viewName === "dashboard") renderDashboard();
    if (viewName === "practice") applyPracticeFilters();
    if (viewName === "review") renderReview();
  }

  function updateGlobalBadges() {
    const wrongCount = state.wrongIds.length;
    const bmCount = state.bookmarks.length;
    const badge = document.getElementById("navReviewBadge");
    if (badge) badge.textContent = String(wrongCount);
    const wTab = document.getElementById("wrongCountTab");
    const bTab = document.getElementById("bookmarkCountTab");
    if (wTab) wTab.textContent = String(wrongCount);
    if (bTab) bTab.textContent = String(bmCount);
  }

  // ---------------- DASHBOARD ----------------
  function renderDashboard() {
    const totalCount = MCQ.length + TF.length + SA.length;
    const totalTfItems = TF.length * 4;
    const answeredIds = Object.keys(state.answered);
    const correctCount = answeredIds.filter((id) => state.answered[id].correct).length;
    const acc = answeredIds.length ? Math.round((correctCount / answeredIds.length) * 100) : 0;

    document.getElementById("heroStats").innerHTML = `
      <div class="hero-stat"><div class="num">${MCQ.length}</div><div class="lbl">Câu Nhiều lựa chọn (Phần I)</div></div>
      <div class="hero-stat"><div class="num">${TF.length}</div><div class="lbl">Câu Đúng / Sai (${totalTfItems} ý)</div></div>
      <div class="hero-stat"><div class="num">${SA.length}</div><div class="lbl">Câu Trả lời ngắn (Phần III)</div></div>
      <div class="hero-stat"><div class="num">${totalCount}</div><div class="lbl">Tổng câu chuẩn ma trận</div></div>
    `;

    document.getElementById("progressCards").innerHTML = `
      <div class="stat-card">
        <div class="label">Đã luyện tập</div>
        <div class="value">${answeredIds.length}/${totalCount}</div>
        <div class="sub">${totalCount ? Math.round((answeredIds.length / totalCount) * 100) : 0}% kho câu hỏi</div>
      </div>
      <div class="stat-card">
        <div class="label">Tỉ lệ chính xác</div>
        <div class="value">${acc}%</div>
        <div class="sub">${correctCount} câu đúng hoàn toàn</div>
      </div>
      <div class="stat-card">
        <div class="label">Cần ôn lại (làm sai)</div>
        <div class="value" style="color: var(--danger)">${state.wrongIds.length}</div>
        <div class="sub">Tự động gom vào mục Câu sai</div>
      </div>
      <div class="stat-card">
        <div class="label">Đã thi thử</div>
        <div class="value" style="color: var(--primary)">${state.examHistory.length}</div>
        <div class="sub">${state.examHistory.length ? `Điểm gần nhất: ${state.examHistory[0].totalScore.toFixed(2)}đ` : "Chưa có lượt thi nào"}</div>
      </div>
    `;

    const matrixBody = document.getElementById("matrixBody");
    let html = "";
    let lastChapter = "";
    MATRIX.rows.forEach((row) => {
      if (row.chapter !== lastChapter) {
        lastChapter = row.chapter;
        html += `<tr class="chapter-row"><td colspan="13">Chủ đề ${row.tt}: ${escapeHtml(row.chapter)}</td></tr>`;
      }
      const c = (v) => (v > 0 ? `<strong>${v}</strong>` : `<span class="cell-empty">–</span>`);
      const targetPart = row.mcqTopic ? "mcq" : (row.tfTopic ? "tf" : "sa");
      const targetTopic = row.mcqTopic || row.tfTopic || row.saTopic;
      html += `
        <tr>
          <td>${row.tt}</td>
          <td class="left"><strong>${escapeHtml(row.topicName)}</strong></td>
          <td>${c(row.mcq.B)}</td><td>${c(row.mcq.H)}</td><td>${c(row.mcq.VD)}</td>
          <td>${c(row.tf.B)}</td><td>${c(row.tf.H)}</td><td>${c(row.tf.VD)}</td>
          <td>${c(row.sa.B)}</td><td>${c(row.sa.H)}</td><td>${c(row.sa.VD)}</td>
          <td><strong>${row.percent}%</strong></td>
          <td><button class="btn btn-sm btn-secondary js-jump-topic" data-part="${targetPart}" data-topic="${targetTopic}">Luyện</button></td>
        </tr>
      `;
    });
    matrixBody.innerHTML = html;

    matrixBody.querySelectorAll(".js-jump-topic").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("filterPart").value = btn.dataset.part;
        populateTopicFilter();
        document.getElementById("filterTopic").value = btn.dataset.topic;
        document.getElementById("filterLevel").value = "all";
        document.getElementById("filterStatus").value = "all";
        document.getElementById("filterSearch").value = "";
        switchView("practice");
      });
    });

    document.getElementById("guideList").innerHTML = MATRIX.rows
      .map(
        (r) => `
      <div class="guide-item">
        <strong>${escapeHtml(r.topicName)} (${r.percent}%)</strong>
        <p>${escapeHtml(r.guideNote)}</p>
      </div>`
      )
      .join("");

    document.getElementById("excludedList").innerHTML = MATRIX.excludedTopics
      .map((t) => `<li>${escapeHtml(t)}</li>`)
      .join("");

    const histEl = document.getElementById("examHistoryList");
    if (!state.examHistory.length) {
      histEl.innerHTML = `<p class="muted">Chưa có bài thi nào được lưu.</p>`;
    } else {
      histEl.innerHTML = state.examHistory
        .slice(0, 5)
        .map(
          (h) => `
        <div class="history-item">
          <span>${new Date(h.ts).toLocaleString("vi-VN")}</span>
          <strong>${h.totalScore.toFixed(2)} / 10 điểm</strong>
        </div>`
        )
        .join("");
    }
  }

  // ---------------- PRACTICE ----------------
  const LESSON_LIST = Array.from({ length: 16 }, (_, i) => `Bài ${i + 1}`);
  const LESSON_TITLES = {
    "Bài 1": "DNA & tái bản",
    "Bài 2": "Gene & truyền đạt TT",
    "Bài 3": "Điều hoà biểu hiện gene",
    "Bài 4": "Đột biến gene",
    "Bài 5": "Công nghệ gene",
    "Bài 6": "Hệ gene & PCR",
    "Bài 7": "Cấu trúc NST",
    "Bài 8": "Quy luật Mendel",
    "Bài 9": "Mở rộng Mendel",
    "Bài 10": "Di truyền giới tính",
    "Bài 11": "Liên kết & hoán vị",
    "Bài 12": "Đột biến NST",
    "Bài 13": "Di truyền người & y học",
    "Bài 14": "Đa bội & lệch bội",
    "Bài 15": "Di truyền ngoài nhân",
    "Bài 16": "Tương tác KG–MT"
  };

  function matchesLesson(q, targetLesson) {
    if (!targetLesson || targetLesson === "all") return true;
    const targetNum = parseInt(targetLesson.replace(/\D/g, ""), 10);
    const raw = String(q.lesson || "");
    const rangeMatch = raw.match(/(\d+)\s*[–-]\s*(\d+)/);
    if (rangeMatch) {
      const a = parseInt(rangeMatch[1], 10);
      const b = parseInt(rangeMatch[2], 10);
      return targetNum >= a && targetNum <= b;
    }
    const nums = raw.match(/\d+/g);
    return nums ? nums.map(Number).includes(targetNum) : false;
  }

  function populateLessonControls() {
    const allQ = getAllQuestions();
    const select = document.getElementById("filterLesson");
    const pills = document.getElementById("lessonPills");
    if (!select || !pills) return;

    const prev = select.value || "all";
    select.innerHTML = `<option value="all">Tất cả bài (1–16)</option>` +
      LESSON_LIST.map((l) => {
        const cnt = allQ.filter((q) => matchesLesson(q, l)).length;
        return `<option value="${l}">${l}: ${escapeHtml(LESSON_TITLES[l] || "")} (${cnt})</option>`;
      }).join("");
    select.value = LESSON_LIST.includes(prev) ? prev : "all";

    pills.innerHTML = LESSON_LIST.map((l) => {
      const cnt = allQ.filter((q) => matchesLesson(q, l)).length;
      const isActive = select.value === l;
      return `<button type="button" class="lesson-pill ${isActive ? "active" : ""}" data-lesson="${l}" title="${escapeHtml(LESSON_TITLES[l] || "")}">
        <span>${l}</span><span class="pill-cnt">${cnt}</span>
      </button>`;
    }).join("");

    pills.querySelectorAll(".lesson-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lesson = btn.dataset.lesson;
        select.value = select.value === lesson ? "all" : lesson;
        syncLessonPills();
        applyPracticeFilters();
      });
    });
  }

  function syncLessonPills() {
    const current = document.getElementById("filterLesson").value;
    document.querySelectorAll(".lesson-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lesson === current);
    });
  }

  function populateTopicFilter() {
    const part = document.getElementById("filterPart").value;
    const select = document.getElementById("filterTopic");
    const prev = select.value;
    const keys = Object.keys(MATRIX.topicLabels).filter((k) => {
      if (part === "all") return true;
      if (part === "mcq") return !k.startsWith("tf_") && !k.startsWith("sa_");
      if (part === "tf") return k.startsWith("tf_");
      if (part === "sa") return k.startsWith("sa_");
      return true;
    });
    select.innerHTML = `<option value="all">Tất cả chuyên đề</option>` +
      keys.map((k) => `<option value="${k}">${escapeHtml(MATRIX.topicLabels[k])}</option>`).join("");
    if (keys.includes(prev)) select.value = prev;
  }

  function applyPracticeFilters(doShuffle = false) {
    const lesson = document.getElementById("filterLesson").value;
    const part = document.getElementById("filterPart").value;
    const topic = document.getElementById("filterTopic").value;
    const level = document.getElementById("filterLevel").value;
    const status = document.getElementById("filterStatus").value;
    const keyword = document.getElementById("filterSearch").value.trim().toLowerCase();

    syncLessonPills();

    let list = getAllQuestions().filter((q) => {
      if (!matchesLesson(q, lesson)) return false;
      if (part !== "all" && q.kind !== part) return false;
      if (topic !== "all" && q.topic !== topic) return false;
      if (level !== "all") {
        if (q.kind === "tf") {
          if (!q.items.some((it) => it.level === level)) return false;
        } else if (q.level !== level) {
          return false;
        }
      }
      if (status === "unanswered" && state.answered[q.id]) return false;
      if (status === "wrong" && !state.wrongIds.includes(q.id)) return false;
      if (status === "bookmarked" && !state.bookmarks.includes(q.id)) return false;
      if (keyword) {
        const blob = q.kind === "tf"
          ? `${q.stem} ${q.lesson} ${q.items.map((i) => i.text).join(" ")}`.toLowerCase()
          : `${q.question} ${q.lesson} ${q.explanation || ""}`.toLowerCase();
        if (!blob.includes(keyword)) return false;
      }
      return true;
    });

    if (doShuffle) {
      list = shuffle(list).map((q) => (q.kind === "mcq" ? shuffleMcqOptions(q) : q));
    }
    practiceItems = list;
    document.getElementById("practiceCount").textContent = `${list.length} câu phù hợp`;
    renderQuestionStack(document.getElementById("practiceList"), list, { mode: "practice" });
  }

  function renderQuestionStack(container, list, opts = {}) {
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><strong>Không tìm thấy câu hỏi nào.</strong><p>Hãy thử đổi bộ lọc hoặc tạo lượt thi thử mới.</p></div>`;
      return;
    }

    container.innerHTML = "";
    list.forEach((q, idx) => {
      const card = buildQuestionCard(q, idx + 1, opts);
      container.appendChild(card);
    });
  }

  function buildQuestionCard(q, displayNumber, opts = {}) {
    const mode = opts.mode || "practice"; // "practice" | "exam" | "review"
    const card = document.createElement("article");
    card.className = "q-card";
    card.dataset.qid = q.id;
    if (mode === "exam") card.id = `exam-q-${q.kind}-${q.id}`;

    const isBm = state.bookmarks.includes(q.id);
    const kindLabel = q.kind === "mcq" ? "Phần I • TN" : (q.kind === "tf" ? "Phần II • Đ/S" : "Phần III • TLN");
    const levelTag = q.kind === "tf"
      ? `<span class="tag tag-B">1B</span><span class="tag tag-H">2H</span><span class="tag tag-VD">1VD</span>`
      : `<span class="tag tag-${q.level}">${q.level === "B" ? "Biết" : q.level === "H" ? "Hiểu" : "Vận dụng"}</span>`;

    card.innerHTML = `
      <div class="q-header">
        <div class="q-tags">
          <span class="q-num">Câu ${displayNumber}</span>
          <span class="tag">${escapeHtml(kindLabel)}</span>
          <span class="tag">${escapeHtml(q.lesson || "")}</span>
          <span class="tag">${escapeHtml(MATRIX.topicLabels[q.topic] || q.topic)}</span>
          ${levelTag}
        </div>
        <button class="bookmark-btn ${isBm ? "active" : ""}" type="button">${isBm ? "★ Đã lưu" : "☆ Đánh dấu"}</button>
      </div>
      <div class="q-body"></div>
      <div class="q-exp-slot"></div>
      <div class="q-footer">
        <span>Nguồn: ${escapeHtml(q.source || "Chuẩn ma trận CK1")}</span>
        ${mode === "review" && currentReviewTab === "wrong" ? `<button class="btn btn-sm btn-ghost js-remove-wrong">Đã hiểu, bỏ khỏi câu sai</button>` : ""}
      </div>
    `;

    card.querySelector(".bookmark-btn").addEventListener("click", (e) => {
      toggleBookmark(q.id);
      const nowBm = state.bookmarks.includes(q.id);
      e.currentTarget.classList.toggle("active", nowBm);
      e.currentTarget.textContent = nowBm ? "★ Đã lưu" : "☆ Đánh dấu";
      if (mode === "review" && currentReviewTab === "bookmarked" && !nowBm) {
        renderReview();
      }
    });

    const removeWrongBtn = card.querySelector(".js-remove-wrong");
    if (removeWrongBtn) {
      removeWrongBtn.addEventListener("click", () => {
        const i = state.wrongIds.indexOf(q.id);
        if (i !== -1) state.wrongIds.splice(i, 1);
        saveState();
        renderReview();
        showToast("Đã bỏ khỏi danh sách câu sai");
      });
    }

    const body = card.querySelector(".q-body");
    const expSlot = card.querySelector(".q-exp-slot");

    if (q.kind === "mcq") {
      renderMcqBody(card, body, expSlot, q, mode);
    } else if (q.kind === "tf") {
      renderTfBody(card, body, expSlot, q, mode);
    } else {
      renderSaBody(card, body, expSlot, q, mode);
    }

    return card;
  }

  function renderMcqBody(card, body, expSlot, q, mode) {
    const stem = document.createElement("p");
    stem.className = "q-stem";
    stem.textContent = q.question;
    body.appendChild(stem);

    const grid = document.createElement("div");
    grid.className = "options-grid";

    const currentExamAns = mode === "exam" ? exam.answers.mcq[q.id] : null;

    ["A", "B", "C", "D"].forEach((key) => {
      if (!q.options || q.options[key] === undefined) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.dataset.key = key;
      btn.innerHTML = `<span class="option-key">${key}</span><span>${escapeHtml(q.options[key])}</span>`;

      if (mode === "exam" && currentExamAns === key) btn.classList.add("selected");
      if (mode === "exam" && exam.submitted) btn.disabled = true;

      btn.addEventListener("click", () => {
        if (mode === "exam") {
          if (exam.submitted) return;
          exam.answers.mcq[q.id] = key;
          grid.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          updateExamNavigator();
        } else {
          const ok = key === q.answer;
          grid.querySelectorAll(".option-btn").forEach((b) => {
            b.classList.remove("selected", "correct", "wrong");
            if (b.dataset.key === q.answer) b.classList.add("correct");
            else if (b.dataset.key === key && !ok) b.classList.add("wrong");
          });
          card.classList.toggle("is-correct", ok);
          card.classList.toggle("is-wrong", !ok);
          expSlot.innerHTML = `
            <div class="exp-box ${ok ? "correct" : "wrong"}">
              <div class="exp-title">${ok ? "✅ Chính xác!" : `❌ Chưa đúng — Đáp án đúng là ${q.answer}`}</div>
              <div>${escapeHtml(q.explanation || "")}</div>
            </div>`;
          recordAnswer(q.id, ok, key);
        }
      });

      grid.appendChild(btn);
    });
    body.appendChild(grid);

    if (mode === "exam" && exam.submitted) {
      const ok = currentExamAns === q.answer;
      grid.querySelectorAll(".option-btn").forEach((b) => {
        if (b.dataset.key === q.answer) b.classList.add("correct");
        else if (b.dataset.key === currentExamAns && !ok) b.classList.add("wrong");
      });
      card.classList.add(ok ? "is-correct" : "is-wrong");
      expSlot.innerHTML = `
        <div class="exp-box ${ok ? "correct" : "wrong"}">
          <div class="exp-title">${ok ? "✅ Đúng (+0,25đ)" : currentExamAns ? `❌ Sai — Đáp án đúng là ${q.answer}` : `⚪ Chưa trả lời — Đáp án đúng là ${q.answer}`}</div>
          <div>${escapeHtml(q.explanation || "")}</div>
        </div>`;
    } else if (mode !== "exam" && showAllExp) {
      grid.querySelectorAll(".option-btn").forEach((b) => {
        if (b.dataset.key === q.answer) b.classList.add("correct");
      });
      expSlot.innerHTML = `
        <div class="exp-box correct">
          <div class="exp-title">💡 Đáp án đúng: ${q.answer}</div>
          <div>${escapeHtml(q.explanation || "")}</div>
        </div>`;
    }
  }

  function renderTfBody(card, body, expSlot, q, mode) {
    const stem = document.createElement("p");
    stem.className = "q-stem";
    stem.textContent = q.stem;
    body.appendChild(stem);

    const wrap = document.createElement("div");
    wrap.className = "tf-table";

    const localAns = mode === "exam"
      ? (exam.answers.tf[q.id] || (exam.answers.tf[q.id] = {}))
      : {};

    const revealTf = (show) => {
      let correctItems = 0;
      wrap.querySelectorAll(".tf-row").forEach((rowEl) => {
        const lbl = rowEl.dataset.label;
        const item = q.items.find((it) => it.label === lbl);
        const chosen = localAns[lbl];
        rowEl.classList.remove("is-correct", "is-wrong");
        const expEl = rowEl.querySelector(".tf-exp");
        if (show) {
          const hasChosen = typeof chosen === "boolean";
          const ok = hasChosen && chosen === item.answer;
          if (ok) correctItems++;
          if (hasChosen) rowEl.classList.add(ok ? "is-correct" : "is-wrong");
          rowEl.querySelectorAll(".tf-choice").forEach((b) => {
            const val = b.dataset.val === "true";
            b.classList.toggle("reveal-correct", val === item.answer);
            if (mode === "exam" && exam.submitted) b.disabled = true;
          });
          expEl.classList.remove("hidden");
          expEl.innerHTML = `<strong>Đáp án: ${item.answer ? "ĐÚNG" : "SAI"} (${item.level}).</strong> ${escapeHtml(item.explanation || "")}`;
        } else {
          expEl.classList.add("hidden");
        }
      });
      if (show && mode !== "exam") {
        const pts = MATRIX.scoring.tfPointsTable[correctItems] ?? 0;
        card.classList.remove("is-correct", "is-wrong", "is-partial");
        card.classList.add(correctItems === 4 ? "is-correct" : correctItems === 0 ? "is-wrong" : "is-partial");
        expSlot.innerHTML = `<div class="exp-box ${correctItems === 4 ? "correct" : ""}">
          <div class="exp-title">Kết quả câu này: đúng ${correctItems}/4 ý (${pts.toFixed(2).replace(".", ",")} điểm theo thang thi)</div>
        </div>`;
        recordAnswer(q.id, correctItems === 4, { ...localAns });
      }
    };

    q.items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "tf-row";
      row.dataset.label = item.label;
      const chosen = localAns[item.label];
      row.innerHTML = `
        <div class="tf-main">
          <div class="tf-text"><strong>${item.label})</strong> ${escapeHtml(item.text)} <span class="tag tag-${item.level}" style="margin-left:4px">${item.level}</span></div>
          <div class="tf-btns">
            <button type="button" class="tf-choice ${chosen === true ? "selected-true" : ""}" data-val="true">Đúng</button>
            <button type="button" class="tf-choice ${chosen === false ? "selected-false" : ""}" data-val="false">Sai</button>
          </div>
        </div>
        <div class="tf-exp hidden"></div>
      `;

      row.querySelectorAll(".tf-choice").forEach((btn) => {
        if (mode === "exam" && exam.submitted) btn.disabled = true;
        btn.addEventListener("click", () => {
          if (mode === "exam" && exam.submitted) return;
          const val = btn.dataset.val === "true";
          localAns[item.label] = val;
          row.querySelectorAll(".tf-choice").forEach((b) => b.classList.remove("selected-true", "selected-false"));
          btn.classList.add(val ? "selected-true" : "selected-false");
          if (mode === "exam") {
            updateExamNavigator();
          }
        });
      });

      wrap.appendChild(row);
    });

    body.appendChild(wrap);

    if (mode !== "exam") {
      const ctrl = document.createElement("div");
      ctrl.style.marginTop = "12px";
      ctrl.style.display = "flex";
      ctrl.style.gap = "8px";
      ctrl.innerHTML = `<button type="button" class="btn btn-primary btn-sm">Kiểm tra & Xem giải thích</button>`;
      ctrl.querySelector("button").addEventListener("click", () => {
        revealTf(true);
      });
      body.appendChild(ctrl);
      if (showAllExp) revealTf(true);
    } else if (exam.submitted) {
      let correctItems = 0;
      q.items.forEach((it) => { if (localAns[it.label] === it.answer) correctItems++; });
      const pts = MATRIX.scoring.tfPointsTable[correctItems] ?? 0;
      revealTf(true);
      card.classList.add(correctItems === 4 ? "is-correct" : correctItems === 0 ? "is-wrong" : "is-partial");
      expSlot.innerHTML = `<div class="exp-box ${correctItems === 4 ? "correct" : ""}">
        <div class="exp-title">Kết quả: đúng ${correctItems}/4 ý (+${pts.toFixed(2).replace(".", ",")} điểm)</div>
      </div>`;
    }
  }

  function renderSaBody(card, body, expSlot, q, mode) {
    const stem = document.createElement("p");
    stem.className = "q-stem";
    stem.textContent = q.question;
    body.appendChild(stem);

    const box = document.createElement("div");
    box.className = "sa-box";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "sa-input";
    input.placeholder = "Nhập đáp án số...";
    if (mode === "exam") {
      input.value = exam.answers.sa[q.id] || "";
      if (exam.submitted) input.disabled = true;
      input.addEventListener("input", () => {
        exam.answers.sa[q.id] = input.value;
        updateExamNavigator();
      });
    }
    box.appendChild(input);

    if (q.unit) {
      const unit = document.createElement("span");
      unit.className = "sa-unit";
      unit.textContent = `Đơn vị: ${q.unit}`;
      box.appendChild(unit);
    }

    if (mode !== "exam") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-primary btn-sm";
      btn.textContent = "Kiểm tra";
      btn.addEventListener("click", () => {
        const ok = isSaCorrect(q, input.value);
        card.classList.toggle("is-correct", ok);
        card.classList.toggle("is-wrong", !ok);
        expSlot.innerHTML = `
          <div class="exp-box ${ok ? "correct" : "wrong"}">
            <div class="exp-title">${ok ? "✅ Chính xác!" : `❌ Chưa đúng — Đáp án đúng: ${q.answer}${q.unit ? " " + q.unit : ""}`}</div>
            <div>${escapeHtml(q.explanation || "")}</div>
          </div>`;
        recordAnswer(q.id, ok, input.value);
      });
      box.appendChild(btn);

      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") btn.click();
      });
    }

    body.appendChild(box);

    if (mode === "exam" && exam.submitted) {
      const val = exam.answers.sa[q.id] || "";
      const ok = isSaCorrect(q, val);
      card.classList.add(ok ? "is-correct" : "is-wrong");
      expSlot.innerHTML = `
        <div class="exp-box ${ok ? "correct" : "wrong"}">
          <div class="exp-title">${ok ? "✅ Đúng (+0,25đ)" : val.trim() ? `❌ Sai (bạn nhập: ${escapeHtml(val)}) — Đáp án đúng: ${q.answer}` : `⚪ Chưa trả lời — Đáp án đúng: ${q.answer}`}</div>
          <div>${escapeHtml(q.explanation || "")}</div>
        </div>`;
    } else if (mode !== "exam" && showAllExp) {
      expSlot.innerHTML = `
        <div class="exp-box correct">
          <div class="exp-title">💡 Đáp án đúng: ${escapeHtml(q.answer)}${q.unit ? " " + escapeHtml(q.unit) : ""}</div>
          <div>${escapeHtml(q.explanation || "")}</div>
        </div>`;
    }
  }

  // ---------------- EXAM GENERATOR (EXACT MATRIX) ----------------
  function pickExact(pool, count) {
    return shuffle(pool).slice(0, count);
  }

  function generateMatrixExam() {
    const mcqPicked = [];
    MATRIX.mcqBlueprint.forEach((rule) => {
      ["B", "H", "VD"].forEach((lvl) => {
        if (rule[lvl] > 0) {
          const candidates = MCQ.filter((q) => q.topic === rule.topic && q.level === lvl);
          mcqPicked.push(...pickExact(candidates, rule[lvl]));
        }
      });
    });

    const tfPicked = [];
    MATRIX.tfBlueprint.forEach((topic) => {
      const candidates = TF.filter((q) => q.topic === topic);
      if (candidates.length) tfPicked.push(shuffle(candidates)[0]);
    });

    const saPicked = [];
    MATRIX.saBlueprint.forEach((rule) => {
      ["B", "VD"].forEach((lvl) => {
        if (rule[lvl] > 0) {
          const candidates = SA.filter((q) => q.topic === rule.topic && q.level === lvl);
          saPicked.push(...pickExact(candidates, rule[lvl]));
        }
      });
    });

    return {
      mcq: shuffle(mcqPicked).map((q) => ({ ...shuffleMcqOptions(q), kind: "mcq" })),
      tf: tfPicked.map((q) => ({ ...q, kind: "tf" })),
      sa: saPicked.map((q) => ({ ...q, kind: "sa" }))
    };
  }

  function stopTimer() {
    if (exam.timerId) {
      clearInterval(exam.timerId);
      exam.timerId = null;
    }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function startTimer() {
    stopTimer();
    const card = document.getElementById("timerCard");
    const disp = document.getElementById("timerDisplay");
    const toggleBtn = document.getElementById("btnToggleTimer");

    if (!exam.timed) {
      disp.textContent = "∞";
      toggleBtn.style.display = "none";
      card.classList.remove("urgent");
      return;
    }

    toggleBtn.style.display = "inline-flex";
    toggleBtn.textContent = exam.paused ? "Tiếp tục" : "Tạm dừng";
    disp.textContent = formatTime(exam.secondsLeft);

    exam.timerId = setInterval(() => {
      if (exam.paused || exam.submitted) return;
      exam.secondsLeft = Math.max(0, exam.secondsLeft - 1);
      disp.textContent = formatTime(exam.secondsLeft);
      card.classList.toggle("urgent", exam.secondsLeft <= 300);
      if (exam.secondsLeft === 0) {
        stopTimer();
        showToast("Hết giờ! Hệ thống tự động nộp bài.");
        submitExam();
      }
    }, 1000);
  }

  function startExam(timed) {
    stopTimer();
    exam = {
      paper: generateMatrixExam(),
      answers: { mcq: {}, tf: {}, sa: {} },
      submitted: false,
      timed,
      secondsLeft: MATRIX.durationMinutes * 60,
      paused: false,
      timerId: null
    };

    document.getElementById("examIntro").classList.add("hidden");
    document.getElementById("examActive").classList.remove("hidden");
    document.getElementById("examResultBanner").classList.add("hidden");
    document.getElementById("btnSubmitExam").disabled = false;
    document.getElementById("btnSubmitExamBottom").disabled = false;

    renderExamPaper();
    startTimer();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderExamPaper() {
    renderQuestionStack(document.getElementById("examMcqList"), exam.paper.mcq, { mode: "exam" });
    renderQuestionStack(document.getElementById("examTfList"), exam.paper.tf, { mode: "exam" });
    renderQuestionStack(document.getElementById("examSaList"), exam.paper.sa, { mode: "exam" });
    renderExamNavigator();
  }

  function renderExamNavigator() {
    const buildGrid = (el, items, prefix) => {
      el.innerHTML = "";
      items.forEach((q, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "q-dot";
        dot.dataset.qid = q.id;
        dot.dataset.kind = q.kind;
        dot.textContent = `${prefix}${idx + 1}`;
        dot.addEventListener("click", () => {
          const target = document.getElementById(`exam-q-${q.kind}-${q.id}`);
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        el.appendChild(dot);
      });
    };

    buildGrid(document.getElementById("navGridMcq"), exam.paper.mcq, "");
    buildGrid(document.getElementById("navGridTf"), exam.paper.tf, "II.");
    buildGrid(document.getElementById("navGridSa"), exam.paper.sa, "III.");
    updateExamNavigator();
  }

  function updateExamNavigator() {
    if (!exam.paper) return;
    let answeredCount = 0;

    document.querySelectorAll(".q-dot").forEach((dot) => {
      const id = dot.dataset.qid;
      const kind = dot.dataset.kind;
      dot.classList.remove("done", "correct", "wrong", "partial");

      if (kind === "mcq") {
        const a = exam.answers.mcq[id];
        if (a) answeredCount++;
        if (exam.submitted) {
          const q = exam.paper.mcq.find((x) => x.id === id);
          dot.classList.add(a === q.answer ? "correct" : "wrong");
        } else if (a) {
          dot.classList.add("done");
        }
      } else if (kind === "tf") {
        const map = exam.answers.tf[id] || {};
        const n = Object.keys(map).length;
        if (n === 4) answeredCount++;
        if (exam.submitted) {
          const q = exam.paper.tf.find((x) => x.id === id);
          let c = 0;
          q.items.forEach((it) => { if (map[it.label] === it.answer) c++; });
          dot.classList.add(c === 4 ? "correct" : c === 0 ? "wrong" : "partial");
        } else if (n > 0) {
          dot.classList.add("done");
        }
      } else {
        const val = (exam.answers.sa[id] || "").trim();
        if (val) answeredCount++;
        if (exam.submitted) {
          const q = exam.paper.sa.find((x) => x.id === id);
          dot.classList.add(isSaCorrect(q, val) ? "correct" : "wrong");
        } else if (val) {
          dot.classList.add("done");
        }
      }
    });

    const total = exam.paper.mcq.length + exam.paper.tf.length + exam.paper.sa.length;
    document.getElementById("examAnsweredCount").textContent = `${answeredCount}/${total} câu`;
  }

  function submitExam() {
    if (!exam.paper || exam.submitted) return;
    exam.submitted = true;
    stopTimer();

    let mcqCorrect = 0;
    exam.paper.mcq.forEach((q) => {
      const ok = exam.answers.mcq[q.id] === q.answer;
      if (ok) mcqCorrect++;
      recordAnswer(q.id, ok, exam.answers.mcq[q.id] || null);
    });
    const mcqScore = mcqCorrect * 0.25;

    let tfScore = 0;
    let tfItemsCorrect = 0;
    exam.paper.tf.forEach((q) => {
      const map = exam.answers.tf[q.id] || {};
      let c = 0;
      q.items.forEach((it) => { if (map[it.label] === it.answer) c++; });
      tfItemsCorrect += c;
      tfScore += MATRIX.scoring.tfPointsTable[c] ?? 0;
      recordAnswer(q.id, c === 4, { ...map });
    });

    let saCorrect = 0;
    exam.paper.sa.forEach((q) => {
      const val = exam.answers.sa[q.id] || "";
      const ok = isSaCorrect(q, val);
      if (ok) saCorrect++;
      recordAnswer(q.id, ok, val);
    });
    const saScore = saCorrect * 0.25;

    const totalScore = Math.round((mcqScore + tfScore + saScore) * 100) / 100;

    state.examHistory.unshift({
      ts: Date.now(),
      totalScore,
      mcqScore,
      tfScore,
      saScore
    });
    state.examHistory = state.examHistory.slice(0, 20);
    saveState();

    renderExamPaper();

    const banner = document.getElementById("examResultBanner");
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <div class="result-top">
        <div>
          <div style="font-size: 13px; opacity: 0.9; font-weight: 600;">KẾT QUẢ BÀI THI CHUẨN MA TRẬN</div>
          <div class="score-big">${totalScore.toFixed(2).replace(".", ",")} <span style="font-size: 20px; font-weight: 600;">/ 10 điểm</span></div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-secondary" id="btnBannerNewExam">Làm đề mới khác</button>
          <button class="btn btn-ghost" id="btnBannerReviewWrong">Xem sổ câu sai</button>
        </div>
      </div>
      <div class="score-breakdown">
        <div class="score-item"><strong>Phần I (TN):</strong> ${mcqCorrect}/${exam.paper.mcq.length} câu — <strong>${mcqScore.toFixed(2).replace(".", ",")}đ</strong></div>
        <div class="score-item"><strong>Phần II (Đ/S):</strong> ${tfItemsCorrect}/${exam.paper.tf.length * 4} ý — <strong>${tfScore.toFixed(2).replace(".", ",")}đ</strong></div>
        <div class="score-item"><strong>Phần III (TLN):</strong> ${saCorrect}/${exam.paper.sa.length} câu — <strong>${saScore.toFixed(2).replace(".", ",")}đ</strong></div>
      </div>
    `;

    banner.querySelector("#btnBannerNewExam").addEventListener("click", () => startExam(true));
    banner.querySelector("#btnBannerReviewWrong").addEventListener("click", () => switchView("review"));

    document.getElementById("btnSubmitExam").disabled = true;
    document.getElementById("btnSubmitExamBottom").disabled = true;
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(`Đã nộp bài! Điểm của bạn: ${totalScore.toFixed(2)}/10`);
  }

  // ---------------- REVIEW ----------------
  function renderReview() {
    updateGlobalBadges();
    const ids = currentReviewTab === "wrong" ? state.wrongIds : state.bookmarks;
    const list = ids.map(getQuestionById).filter(Boolean);
    const container = document.getElementById("reviewList");
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><strong>${currentReviewTab === "wrong" ? "Tuyệt vời! Bạn chưa có câu làm sai nào." : "Chưa có câu hỏi nào được đánh dấu."}</strong><p>Hãy luyện tập hoặc thi thử để hệ thống tự động lưu lại các câu cần xem lại.</p></div>`;
      return;
    }
    renderQuestionStack(container, list, { mode: "review" });
  }

  // ---------------- EVENTS ----------------
  function bindEvents() {
    document.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.addEventListener("click", () => switchView(tab.dataset.view));
    });

    document.getElementById("brandHome").addEventListener("click", () => switchView("dashboard"));
    document.getElementById("themeToggle").addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    document.getElementById("btnQuickExam").addEventListener("click", () => switchView("exam"));
    document.getElementById("btnQuickPractice").addEventListener("click", () => switchView("practice"));
    document.getElementById("btnQuickReview").addEventListener("click", () => switchView("review"));

    document.getElementById("filterLesson").addEventListener("change", () => applyPracticeFilters());
    document.getElementById("btnAllLessons").addEventListener("click", () => {
      document.getElementById("filterLesson").value = "all";
      applyPracticeFilters();
    });
    document.getElementById("filterPart").addEventListener("change", () => {
      populateTopicFilter();
      applyPracticeFilters();
    });
    document.getElementById("filterTopic").addEventListener("change", () => applyPracticeFilters());
    document.getElementById("filterLevel").addEventListener("change", () => applyPracticeFilters());
    document.getElementById("filterStatus").addEventListener("change", () => applyPracticeFilters());
    document.getElementById("filterSearch").addEventListener("input", () => applyPracticeFilters());

    document.getElementById("btnShufflePractice").addEventListener("click", () => {
      applyPracticeFilters(true);
      showToast("Đã xáo trộn thứ tự câu hỏi");
    });
    document.getElementById("btnResetFilters").addEventListener("click", () => {
      document.getElementById("filterLesson").value = "all";
      document.getElementById("filterPart").value = "all";
      populateTopicFilter();
      document.getElementById("filterTopic").value = "all";
      document.getElementById("filterLevel").value = "all";
      document.getElementById("filterStatus").value = "all";
      document.getElementById("filterSearch").value = "";
      applyPracticeFilters();
    });
    document.getElementById("btnShowAllExp").addEventListener("click", (e) => {
      showAllExp = !showAllExp;
      e.currentTarget.textContent = showAllExp ? "Ẩn giải thích mặc định" : "Hiện tất cả giải thích";
      renderQuestionStack(document.getElementById("practiceList"), practiceItems, { mode: "practice" });
    });

    document.getElementById("btnStartNewExam").addEventListener("click", () => startExam(true));
    document.getElementById("btnStartUntimedExam").addEventListener("click", () => startExam(false));
    document.getElementById("btnSubmitExam").addEventListener("click", submitExam);
    document.getElementById("btnSubmitExamBottom").addEventListener("click", submitExam);
    document.getElementById("btnNewExam").addEventListener("click", () => startExam(exam.timed));
    document.getElementById("btnNewExamBottom").addEventListener("click", () => startExam(exam.timed));
    document.getElementById("btnToggleTimer").addEventListener("click", (e) => {
      exam.paused = !exam.paused;
      e.currentTarget.textContent = exam.paused ? "Tiếp tục" : "Tạm dừng";
    });

    document.querySelectorAll("[data-review-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-review-tab]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentReviewTab = btn.dataset.reviewTab;
        renderReview();
      });
    });

    document.getElementById("btnClearReview").addEventListener("click", () => {
      if (currentReviewTab === "wrong") state.wrongIds = [];
      else state.bookmarks = [];
      saveState();
      renderReview();
      showToast("Đã xoá danh sách hiện tại");
    });

    document.getElementById("btnResetAllData").addEventListener("click", () => {
      state = { ...structuredClone(defaultState), theme: state.theme };
      saveState();
      renderReview();
      renderDashboard();
      showToast("Đã đặt lại toàn bộ tiến độ");
    });
  }

  // INIT
  applyTheme(state.theme);
  populateLessonControls();
  populateTopicFilter();
  bindEvents();
  updateGlobalBadges();
  renderDashboard();
})();
