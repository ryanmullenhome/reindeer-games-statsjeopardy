/**
 * Reindeer Games: Christmas Geometry Jeopardy — Main Application Controller
 *
 * Page-aware:
 * - index.html   (data-page="student"): Student-only join, live board/question view, answer submission
 * - teacher.html (data-page="teacher"): Teacher Host dashboard, New Game launcher, live student responses,
 *                                       Reindeer Games challenges, Blind 5s Stopwatch, Google Sheets logger
 */
(function () {
  const PAGE_MODE = (document.body && document.body.dataset.page) || "student";
  const HOST_SAVE_KEY = "reindeer_games_host_saved_v2";

  const app = {
    pageMode: PAGE_MODE,
    role: "landing", // landing | host | student
    sessionId: "sess-" + Date.now(),
    roomCode: "",
    teams: [],
    usedTiles: [],
    activeQuestionId: null,
    activePhase: "board", // board | challenge | question
    deferredChallenge: false,
    challengeCompletedForTile: false,
    answerRevealed: false,
    solutionRevealed: false,
    challengeMode: "bonus",
    challengeBonus: 300,
    challengeTimerState: "idle",
    challengeLastResult: null,
    challengeAttempts: [],
    showHostHints: false,
    teamModalMode: "new", // "new" | "edit"
    connectedStudents: [],

    // Student answer tracking (Host side)
    // responsesByQuestion[questionId] = Map(clientId -> { clientId, studentName, teamId, teamName, answer, submittedAt, grade, logged })
    responsesByQuestion: {},
    responsesVisibleOnProjector: false,

    // Student side answer state
    studentSessionId: null,
    studentSubmittedByQuestion: {}, // questionId -> { answer, submittedAt }
    lastStudentQuestionId: null,

    hostSession: null,
    studentSession: null,
    studentProfile: { name: "", teamId: "" },
    studentLastState: null,
    stopwatch: null,
    toastTimer: null
  };

  // ==================== DOM Helpers ====================
  const $ = (id) => document.getElementById(id);

  function showToast(msg, duration) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(app.toastTimer);
    app.toastTimer = setTimeout(() => el.classList.add("hidden"), duration || 3000);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cloneTeams(list) {
    return list.map((t) => Object.assign({}, t));
  }

  function pickFestiveCode(excludeCode) {
    const pool = (window.REINDEER_CONFIG && window.REINDEER_CONFIG.festiveCodes) || ["SNOW", "XMAS", "STAR"];
    const filtered = excludeCode ? pool.filter((c) => c !== excludeCode) : pool;
    const list = filtered.length ? filtered : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  function cleanRoomCode(raw) {
    return String(raw || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 4);
  }

  // ==================== Falling Snow Generator ====================
  function initSnowflakes() {
    const layer = $("snow-layer");
    if (!layer || layer.children.length > 0) return;
    const count = 34;
    for (let i = 0; i < count; i++) {
      const flake = document.createElement("span");
      flake.className = "snowflake";
      const size = (3 + Math.random() * 5.5).toFixed(1);
      flake.style.width = size + "px";
      flake.style.height = size + "px";
      flake.style.left = (Math.random() * 100).toFixed(2) + "%";
      flake.style.opacity = (0.35 + Math.random() * 0.55).toFixed(2);
      flake.style.animationDuration = (9 + Math.random() * 14).toFixed(2) + "s";
      flake.style.animationDelay = (-Math.random() * 18).toFixed(2) + "s";
      flake.style.setProperty("--drift", (Math.random() * 44 - 22).toFixed(0) + "px");
      layer.appendChild(flake);
    }
  }

  // ==================== View & Topbar Switching ====================
  function setView(viewName) {
    app.role = viewName;
    if ($("view-landing")) $("view-landing").classList.toggle("hidden", viewName !== "landing");
    if ($("view-host")) $("view-host").classList.toggle("hidden", viewName !== "host");
    if ($("view-student")) $("view-student").classList.toggle("hidden", viewName !== "student");

    const inSession = viewName === "host" || viewName === "student";
    if ($("topbar-center")) $("topbar-center").classList.toggle("hidden", !inSession);
    if ($("student-count-pill")) $("student-count-pill").classList.toggle("hidden", viewName !== "host");

    document.querySelectorAll(".host-only").forEach((el) => {
      el.classList.toggle("hidden", viewName !== "host");
    });

    if (inSession && $("topbar-room-code")) {
      $("topbar-room-code").textContent = app.roomCode;
    }
  }

  function updateSyncPill(info) {
    const pill = $("sync-status-pill");
    const txt = $("sync-status-text");
    if (!pill || !txt) return;
    pill.classList.remove("status-connected", "status-connecting", "status-warning");
    if (info.status === "connected" || info.status === "local") {
      pill.classList.add("status-connected");
    } else if (info.status === "warning") {
      pill.classList.add("status-warning");
    } else {
      pill.classList.add("status-connecting");
    }
    txt.textContent = info.detail || "Live";

    const modeEl = $("sync-modal-mode");
    if (modeEl) {
      if (info.mode === "firebase") modeEl.textContent = "Firebase Realtime Database";
      else if (info.mode === "peerjs") modeEl.textContent = "Zero-Config Online (PeerJS + Local)";
      else modeEl.textContent = "Local Browser Sync";
    }
  }

  // =========================================================================
  // TEACHER HOST LOGIC (teacher.html)
  // =========================================================================
  function serializeResponsesForSave() {
    const out = {};
    for (const [qid, map] of Object.entries(app.responsesByQuestion)) {
      out[qid] = Array.from(map.values());
    }
    return out;
  }

  function hydrateResponsesFromSave(savedObj) {
    app.responsesByQuestion = {};
    if (!savedObj || typeof savedObj !== "object") return;
    for (const [qid, list] of Object.entries(savedObj)) {
      const m = new Map();
      if (Array.isArray(list)) {
        for (const item of list) {
          if (item && item.clientId) m.set(item.clientId, item);
        }
      }
      app.responsesByQuestion[qid] = m;
    }
  }

  function saveHostSnapshot() {
    if (app.role !== "host" || !app.roomCode) return;
    try {
      localStorage.setItem(HOST_SAVE_KEY, JSON.stringify({
        sessionId: app.sessionId,
        roomCode: app.roomCode,
        teams: app.teams,
        usedTiles: app.usedTiles,
        responses: serializeResponsesForSave(),
        savedAt: Date.now()
      }));
    } catch (_) {}
  }

  function loadHostSnapshot() {
    try {
      const raw = localStorage.getItem(HOST_SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.roomCode && Array.isArray(parsed.teams) && parsed.teams.length >= 2) {
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  function buildPublicState() {
    return {
      sessionId: app.sessionId,
      roomCode: app.roomCode,
      view: app.activePhase,
      teams: app.teams,
      usedTiles: app.usedTiles,
      activeQuestionId: app.activeQuestionId,
      answerRevealed: app.answerRevealed,
      solutionRevealed: app.solutionRevealed,
      challengeMode: app.challengeMode,
      challengeBonus: app.challengeBonus,
      challengeTimerState: app.challengeTimerState,
      challengeLastResult: app.challengeLastResult,
      challengeAttempts: app.challengeAttempts
    };
  }

  function publishHostState() {
    saveHostSnapshot();
    if (app.hostSession) {
      app.hostSession.publishState(buildPublicState());
    }
  }

  /**
   * Builds the student join URL pointing to index.html (never teacher.html!)
   */
  function buildStudentJoinUrl() {
    const url = new URL(window.location.href);
    url.pathname = url.pathname.replace(/teacher\.html$/i, "index.html");
    if (!/index\.html$/i.test(url.pathname) && !url.pathname.endsWith("/")) {
      url.pathname = url.pathname + "/";
    }
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", app.roomCode);
    const fbUrl = window.ReindeerSync.getConfiguredFirebaseUrl();
    const cfgFb = window.REINDEER_CONFIG && window.REINDEER_CONFIG.firebaseConfig && window.REINDEER_CONFIG.firebaseConfig.databaseURL;
    if (fbUrl && fbUrl !== window.ReindeerSync.normalizeFirebaseUrl(cfgFb)) {
      url.searchParams.set("fb", fbUrl);
    }
    return url.toString();
  }

  function copyJoinLink() {
    const link = buildStudentJoinUrl();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link)
        .then(() => showToast("📋 Student join link copied! (Room " + app.roomCode + ")"))
        .catch(() => showToast("Share Room Code: " + app.roomCode));
    } else {
      showToast("Share Room Code: " + app.roomCode);
    }
  }

  // ==================== Team Setup & Start New Game Modal ====================
  let draftTeams = [];

  function openTeamSetupModal(isNewGame) {
    app.teamModalMode = isNewGame ? "new" : "edit";
    if (isNewGame) {
      // Fresh teams (reset scores to 0) and a fresh festive Room Code
      draftTeams = cloneTeams(window.REINDEER_CONFIG.defaultTeams).map((t) =>
        Object.assign({}, t, { score: 0 })
      );
      $("input-host-room-code").value = pickFestiveCode(app.roomCode);
      $("setup-room-section").classList.remove("hidden");
      $("btn-save-teams").textContent = "🎄 Start New Game";
      $("modal-teams-title").textContent = "🎅 Setup & Start New Game";
    } else {
      draftTeams = cloneTeams(app.teams);
      $("input-host-room-code").value = app.roomCode;
      $("setup-room-section").classList.add("hidden");
      $("btn-save-teams").textContent = "✓ Save Changes";
      $("modal-teams-title").textContent = "👥 Edit Teams & Scores";
    }
    renderTeamEditor();
    $("modal-teams").classList.remove("hidden");
  }

  function renderTeamEditor() {
    const container = $("team-editor-list");
    const palette = window.REINDEER_CONFIG.teamPalette;
    const emojis = ["🦌", "🎄", "⭐", "❄️", "🎁", "⛄", "🔔", "🍪", "🧣", "🛷"];
    const isNewMode = app.teamModalMode === "new";

    container.innerHTML = draftTeams.map((team, idx) => `
      <div class="team-editor-row ${isNewMode ? "is-new-mode" : ""}" data-idx="${idx}">
        <button type="button" class="team-emoji-btn" data-action="cycle-emoji" data-idx="${idx}" title="Click to change icon">${escapeHtml(team.emoji || "🦌")}</button>
        <input type="text" class="team-name-input" data-field="name" data-idx="${idx}" value="${escapeHtml(team.name)}" maxlength="24" placeholder="Team Name" />
        ${isNewMode
          ? `<span class="team-score-reset-pill" title="Starts at 0 points">0 pts</span>`
          : `<input type="number" class="team-score-input" data-field="score" data-idx="${idx}" value="${Number(team.score) || 0}" step="50" title="Team score" />`
        }
        <button type="button" class="team-remove-btn" data-action="remove-team" data-idx="${idx}" ${draftTeams.length <= 2 ? "disabled" : ""} title="Remove team">&times;</button>
      </div>
    `).join("");

    $("btn-add-team").disabled = draftTeams.length >= 6;

    container.querySelectorAll(".team-name-input").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        draftTeams[Number(e.target.dataset.idx)].name = e.target.value;
      });
    });

    container.querySelectorAll(".team-score-input").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        draftTeams[Number(e.target.dataset.idx)].score = parseInt(e.target.value, 10) || 0;
      });
    });

    container.querySelectorAll('[data-action="cycle-emoji"]').forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const i = Number(e.currentTarget.dataset.idx);
        const cur = emojis.indexOf(draftTeams[i].emoji);
        draftTeams[i].emoji = emojis[(cur + 1) % emojis.length];
        draftTeams[i].color = palette[i % palette.length].color;
        renderTeamEditor();
      });
    });

    container.querySelectorAll('[data-action="remove-team"]').forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const i = Number(e.currentTarget.dataset.idx);
        if (draftTeams.length > 2) {
          draftTeams.splice(i, 1);
          renderTeamEditor();
        }
      });
    });
  }

  function addDraftTeam() {
    if (draftTeams.length >= 6) return;
    const palette = window.REINDEER_CONFIG.teamPalette;
    const preset = palette[draftTeams.length % palette.length];
    const extraNames = ["Team Dasher", "Team Blitzen", "Team Comet", "Team Rudolph", "Team Prancer", "Team Vixen"];
    draftTeams.push({
      id: "team-" + Date.now() + "-" + draftTeams.length,
      name: extraNames[draftTeams.length] || ("Team " + (draftTeams.length + 1)),
      color: preset.color,
      emoji: preset.emoji,
      score: 0
    });
    renderTeamEditor();
  }

  function commitTeamSetup() {
    const sanitized = draftTeams.map((t, i) => ({
      id: t.id || ("team-" + (i + 1)),
      name: (t.name || "").trim() || ("Team " + (i + 1)),
      color: t.color || window.REINDEER_CONFIG.teamPalette[i % 6].color,
      emoji: t.emoji || "🦌",
      score: parseInt(t.score, 10) || 0
    }));

    if (app.teamModalMode === "new") {
      let code = cleanRoomCode($("input-host-room-code").value);
      if (code.length < 4) {
        code = pickFestiveCode(app.roomCode);
      }
      // Close any open modals
      $("modal-question").classList.add("hidden");
      $("modal-challenge").classList.add("hidden");
      $("modal-teams").classList.add("hidden");
      if ($("modal-sheets")) $("modal-sheets").classList.add("hidden");
      if ($("modal-sync")) $("modal-sync").classList.add("hidden");

      // Clear any previous saved game snapshot in localStorage
      try {
        localStorage.removeItem(HOST_SAVE_KEY);
        localStorage.removeItem("reindeer_games_host_saved_v1");
        if (app.roomCode) {
          localStorage.removeItem("reindeer_games_room_" + app.roomCode);
          localStorage.removeItem("reindeer_games_answers_" + app.roomCode);
        }
        localStorage.removeItem("reindeer_games_room_" + code);
        localStorage.removeItem("reindeer_games_answers_" + code);
      } catch (_) {}

      // Force every team's score to 0 and reset all 25 questions
      const freshTeams = sanitized.map((t) => Object.assign({}, t, { score: 0 }));

      app.sessionId = "sess-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
      app.roomCode = code;
      app.teams = freshTeams;
      app.usedTiles = [];
      app.responsesByQuestion = {};
      app.activeQuestionId = null;
      app.activePhase = "board";
      app.answerRevealed = false;
      app.solutionRevealed = false;
      app.deferredChallenge = false;
      app.challengeCompletedForTile = false;
      app.challengeAttempts = [];
      app.challengeLastResult = null;
      app.responsesVisibleOnProjector = false;
      if (app.stopwatch) app.stopwatch.reset(true);

      // Force fresh DOM rebuild of board
      if ($("jeopardy-board")) $("jeopardy-board").innerHTML = "";

      startHostSession(true);
    } else {
      app.teams = sanitized;
      $("modal-teams").classList.add("hidden");
      renderHostScoreboard();
      publishHostState();
      showToast("✅ Teams & scores updated!");
    }
  }

  function startHostSession(clearOldAnswers) {
    if (app.hostSession) app.hostSession.destroy();

    setView("host");
    if ($("footer-room-code")) $("footer-room-code").textContent = app.roomCode;
    if ($("roster-room-code")) $("roster-room-code").textContent = app.roomCode;
    app.connectedStudents = [];
    renderConnectedRoster();
    renderHostScoreboard();
    renderJeopardyBoard();
    updateSheetsButtonIndicator();

    app.hostSession = new window.ReindeerSync.HostSession(app.roomCode, {
      onStatus: (info) => updateSyncPill(info),
      onStudentsChange: (list) => {
        app.connectedStudents = list;
        renderConnectedRoster();
      },
      onAnswer: (record) => handleIncomingStudentAnswer(record)
    });

    if (clearOldAnswers) {
      app.hostSession.clearRoomAnswers();
    }

    publishHostState();
    showToast("🎄 New game started! Room Code: " + app.roomCode);
  }

  // ==================== Incoming Student Answers & Grading ====================
  function getTeamNameById(teamId) {
    const team = app.teams.find((t) => t.id === teamId);
    return team ? `${team.emoji} ${team.name}` : "No Team";
  }

  function handleIncomingStudentAnswer(rec) {
    if (!rec || !rec.questionId || !rec.clientId) return;
    if (!app.responsesByQuestion[rec.questionId]) {
      app.responsesByQuestion[rec.questionId] = new Map();
    }
    const qMap = app.responsesByQuestion[rec.questionId];
    const existing = qMap.get(rec.clientId);

    // Avoid overwriting if an older timestamp arrived from polling
    if (existing && existing.submittedAt && rec.submittedAt && rec.submittedAt < existing.submittedAt) {
      return;
    }

    const answerChanged = !existing || existing.answer !== rec.answer;
    const autoCorrect = window.REINDEER_QUESTIONS.checkAnswer(rec.questionId, rec.answer);

    qMap.set(rec.clientId, {
      clientId: rec.clientId,
      questionId: rec.questionId,
      studentName: rec.name || (existing && existing.studentName) || "Student",
      teamId: rec.teamId || (existing && existing.teamId) || "",
      teamName: getTeamNameById(rec.teamId || (existing && existing.teamId) || ""),
      answer: rec.answer || "",
      submittedAt: rec.submittedAt || Date.now(),
      grade: answerChanged ? (autoCorrect ? "correct" : "incorrect") : existing.grade,
      autoChecked: autoCorrect,
      logged: answerChanged ? false : (existing && existing.logged)
    });

    saveHostSnapshot();

    if (app.activeQuestionId === rec.questionId && app.activePhase === "question") {
      renderQuestionResponses();
    }
  }

  function renderQuestionResponses() {
    const listEl = $("responses-list");
    const countBadge = $("responses-count-badge");
    const accBadge = $("responses-accuracy-badge");
    const visBtn = $("btn-toggle-responses-visibility");
    if (!listEl || !app.activeQuestionId) return;

    const qMap = app.responsesByQuestion[app.activeQuestionId];
    const rows = qMap ? Array.from(qMap.values()).sort((a, b) => a.submittedAt - b.submittedAt) : [];

    countBadge.textContent = `${rows.length} submitted`;
    visBtn.textContent = app.responsesVisibleOnProjector ? "🙈 Hide Answers" : "👁️ Show Answers";

    if (!rows.length) {
      accBadge.classList.add("hidden");
      listEl.innerHTML = `<div class="responses-empty">Waiting for students to submit their answers on <code>index.html</code>...</div>`;
      return;
    }

    const correctCount = rows.filter((r) => r.grade === "correct").length;
    const pct = Math.round((correctCount / rows.length) * 100);
    accBadge.textContent = `${correctCount}/${rows.length} correct (${pct}%)`;
    accBadge.classList.remove("hidden");

    listEl.innerHTML = rows.map((r) => {
      const displayAns = app.responsesVisibleOnProjector
        ? `<span class="resp-answer-text">${escapeHtml(r.answer)}</span>`
        : `<span class="resp-answer-masked">•••• (hidden for projector)</span>`;
      const gradeClass = r.grade === "correct" ? "is-correct" : "is-incorrect";
      return `
        <div class="response-row ${gradeClass}" data-cid="${escapeHtml(r.clientId)}">
          <div class="resp-student-col">
            <span class="resp-name">${escapeHtml(r.studentName)}</span>
            <span class="resp-team">${escapeHtml(r.teamName)}</span>
          </div>
          <div class="resp-answer-col">
            ${displayAns}
            ${r.logged ? `<span class="resp-logged-pill" title="Logged to Google Sheets">📊</span>` : ""}
          </div>
          <div class="resp-grade-col">
            <button type="button" class="grade-btn ok ${r.grade === "correct" ? "active" : ""}" data-grade="correct" data-cid="${escapeHtml(r.clientId)}" title="Mark Correct">✓</button>
            <button type="button" class="grade-btn bad ${r.grade === "incorrect" ? "active" : ""}" data-grade="incorrect" data-cid="${escapeHtml(r.clientId)}" title="Mark Incorrect">✗</button>
          </div>
        </div>
      `;
    }).join("");

    listEl.querySelectorAll(".grade-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const cid = e.currentTarget.dataset.cid;
        const grade = e.currentTarget.dataset.grade;
        const rec = qMap.get(cid);
        if (rec) {
          rec.grade = grade;
          rec.logged = false;
          saveHostSnapshot();
          renderQuestionResponses();
        }
      });
    });
  }

  // ==================== Google Sheets Logging & Summary ====================
  function getAllRecordedRows() {
    const all = [];
    for (const [qid, map] of Object.entries(app.responsesByQuestion)) {
      const found = window.REINDEER_QUESTIONS.getById(qid);
      if (!found) continue;
      for (const r of map.values()) {
        all.push({
          submittedAt: r.submittedAt,
          categoryTitle: found.category.title,
          points: found.question.points,
          questionId: qid,
          studentName: r.studentName,
          teamName: r.teamName,
          answer: r.answer,
          officialAnswer: found.question.plainAnswer || found.question.answer,
          grade: r.grade
        });
      }
    }
    all.sort((a, b) => a.submittedAt - b.submittedAt);
    return all;
  }

  function buildStudentSummaryRows() {
    const byStudent = new Map();
    for (const r of getAllRecordedRows()) {
      const key = (r.studentName || "Student").toLowerCase();
      if (!byStudent.has(key)) {
        byStudent.set(key, {
          studentName: r.studentName,
          teamName: r.teamName,
          attempted: 0,
          correct: 0
        });
      }
      const entry = byStudent.get(key);
      entry.teamName = r.teamName || entry.teamName;
      entry.attempted += 1;
      if (r.grade === "correct") entry.correct += 1;
    }

    return Array.from(byStudent.values()).map((s) => {
      const matchedTeam = app.teams.find((t) => `${t.emoji} ${t.name}` === s.teamName);
      return {
        studentName: s.studentName,
        teamName: s.teamName,
        attempted: s.attempted,
        correct: s.correct,
        accuracy: s.attempted ? Math.round((s.correct / s.attempted) * 100) : 0,
        teamScore: matchedTeam ? (Number(matchedTeam.score) || 0) : 0
      };
    });
  }

  async function logCurrentQuestionToSheets(onlyUnlogged, silentIfNoUrl) {
    if (!app.activeQuestionId || !window.ReindeerSheets) return;
    const url = window.ReindeerSheets.getWebhookUrl();
    if (!url) {
      if (!silentIfNoUrl) {
        showToast("📊 Link your Google Sheet first (click Sheets in the top bar)!");
        openSheetsModal();
      }
      return;
    }

    const qMap = app.responsesByQuestion[app.activeQuestionId];
    if (!qMap || qMap.size === 0) {
      if (!silentIfNoUrl) showToast("No student responses to log for this question yet.");
      return;
    }

    const rows = Array.from(qMap.values()).filter((r) => !onlyUnlogged || !r.logged);
    if (!rows.length) {
      if (!silentIfNoUrl) showToast("✅ All responses for this question were already logged!");
      return;
    }

    const found = window.REINDEER_QUESTIONS.getById(app.activeQuestionId);
    const res = await window.ReindeerSheets.logQuestionResponses(app.roomCode, found, rows);
    if (res.ok) {
      rows.forEach((r) => { r.logged = true; });
      saveHostSnapshot();
      renderQuestionResponses();
      showToast(`📊 Logged ${res.count} response${res.count === 1 ? "" : "s"} to Google Sheets!`);
    } else {
      showToast("⚠️ Could not reach Google Sheets webhook. Check URL or download CSV.");
    }
  }

  function updateSheetsButtonIndicator() {
    const btn = $("btn-host-sheets");
    if (!btn || !window.ReindeerSheets) return;
    const linked = Boolean(window.ReindeerSheets.getWebhookUrl());
    btn.classList.toggle("active", linked);
  }

  function openSheetsModal() {
    if (!window.ReindeerSheets) return;
    const url = window.ReindeerSheets.getWebhookUrl();
    $("input-sheets-url").value = url;
    $("chk-sheets-autolog").checked = window.ReindeerSheets.isAutoLogEnabled();
    $("sheets-status-label").textContent = url
      ? "✅ Linked to Google Sheet (auto-logging ready)"
      : "Not linked yet (paste your Web App URL below, or use CSV download)";
    $("apps-script-code-view").textContent = window.ReindeerSheets.APPS_SCRIPT_CODE;

    const allRows = getAllRecordedRows();
    $("sheets-record-count").textContent = String(allRows.length);

    const summary = buildStudentSummaryRows();
    const preview = $("sheets-student-preview");
    if (!summary.length) {
      preview.innerHTML = `<span class="muted">No student answers recorded yet in this session.</span>`;
    } else {
      preview.innerHTML = summary.map((s) => `
        <div class="sheets-preview-row">
          <span><strong>${escapeHtml(s.studentName)}</strong> <span class="muted">(${escapeHtml(s.teamName)})</span></span>
          <span class="sheets-acc-pill">${s.correct}/${s.attempted} correct (${s.accuracy}%)</span>
        </div>
      `).join("");
    }

    $("modal-sheets").classList.remove("hidden");
  }

  // ==================== Host Scoreboard & 5x5 Board ====================
  function renderConnectedRoster() {
    if ($("student-count-num")) $("student-count-num").textContent = String(app.connectedStudents.length);
    if ($("roster-count")) $("roster-count").textContent = String(app.connectedStudents.length);
    const box = $("connected-roster");
    if (!box) return;
    if (!app.connectedStudents.length) {
      box.innerHTML = `<span class="muted">No students connected yet. Share Room Code <strong>${escapeHtml(app.roomCode)}</strong>!</span>`;
      return;
    }
    box.innerHTML = app.connectedStudents.map((s) => {
      const team = app.teams.find((t) => t.id === s.teamId);
      const teamLabel = team ? ` (${team.emoji} ${team.name})` : "";
      return `<span class="roster-chip">${escapeHtml(s.name)}${escapeHtml(teamLabel)}</span>`;
    }).join("");
  }

  function adjustTeamScore(teamId, delta) {
    const team = app.teams.find((t) => t.id === teamId);
    if (!team) return;
    team.score = (Number(team.score) || 0) + delta;
    if (delta > 0) window.ReindeerSound.playPointsUp();
    else if (delta < 0) window.ReindeerSound.playPointsDown();

    renderHostScoreboard();
    publishHostState();
    const sign = delta >= 0 ? "+" : "";
    showToast(`${team.emoji} ${team.name}: ${sign}${delta} pts (Total: ${team.score})`, 2000);
  }

  function renderHostScoreboard() {
    const el = $("host-scoreboard");
    if (!el) return;
    const maxScore = Math.max(...app.teams.map((t) => Number(t.score) || 0));
    const hasPositiveLeader = maxScore > 0;

    el.innerHTML = app.teams.map((team) => {
      const isLeader = hasPositiveLeader && Number(team.score) === maxScore;
      return `
        <div class="team-score-card ${isLeader ? "is-leader" : ""}" style="--team-color: ${escapeHtml(team.color)}">
          <div class="team-score-top">
            <div class="team-name-wrap">
              <span>${escapeHtml(team.emoji)}</span>
              <span class="team-name-text" title="${escapeHtml(team.name)}">${escapeHtml(team.name)}</span>
            </div>
            <span>${isLeader ? "👑" : ""}</span>
          </div>
          <div class="team-score-bottom">
            <span class="team-score-val">${Number(team.score) || 0}</span>
            <div class="quick-pts-btns">
              <button type="button" class="mini-pt-btn plus" data-team-id="${escapeHtml(team.id)}" data-delta="100" title="Add 100 points">+100</button>
              <button type="button" class="mini-pt-btn minus" data-team-id="${escapeHtml(team.id)}" data-delta="-100" title="Deduct 100 points">&minus;100</button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    el.querySelectorAll(".mini-pt-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        adjustTeamScore(e.currentTarget.dataset.teamId, parseInt(e.currentTarget.dataset.delta, 10));
      });
    });
  }

  function renderJeopardyBoard() {
    const board = $("jeopardy-board");
    if (!board) return;
    const categories = window.REINDEER_QUESTIONS.categories;
    const html = [];

    for (const cat of categories) {
      html.push(`
        <div class="board-cat-header" role="columnheader">
          <span class="cat-icon" aria-hidden="true">${cat.icon}</span>
          <span class="cat-title">${escapeHtml(cat.title)}</span>
        </div>
      `);
    }

    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const q = categories[col].questions[row];
        const isUsed = app.usedTiles.includes(q.id);
        const showHint = app.showHostHints && q.challenge && !isUsed;
        html.push(`
          <button
            type="button"
            class="board-tile ${isUsed ? "is-used" : ""}"
            data-qid="${q.id}"
            ${isUsed ? "disabled" : ""}
            aria-label="${escapeHtml(categories[col].title)} for ${q.points} points${isUsed ? " (used)" : ""}"
          >
            ${showHint ? `<span class="tile-hint-badge" title="Hidden Challenge: ${escapeHtml(q.challenge.name)}">🦌</span>` : ""}
            <span>${q.points}</span>
          </button>
        `);
      }
    }

    board.innerHTML = html.join("");
    board.querySelectorAll(".board-tile:not(:disabled)").forEach((btn) => {
      btn.addEventListener("click", () => openTile(btn.dataset.qid));
    });
  }

  // ==================== Tiles, Challenges & Questions (Host) ====================
  function openTile(questionId) {
    const found = window.REINDEER_QUESTIONS.getById(questionId);
    if (!found) return;

    app.activeQuestionId = questionId;
    app.answerRevealed = false;
    app.solutionRevealed = false;
    app.deferredChallenge = false;
    app.challengeCompletedForTile = false;
    app.responsesVisibleOnProjector = false;

    if (found.question.challenge) {
      window.ReindeerSound.playChallengeFanfare();
      openChallengeModal(found, false);
    } else {
      window.ReindeerSound.playTileOpen();
      openQuestionModal(found);
    }
  }

  function openChallengeModal(found, afterMath) {
    const ch = found.question.challenge;
    app.activePhase = "challenge";
    app.challengeMode = "bonus";
    app.challengeBonus = ch.defaultBonus || found.question.points;
    app.challengeTimerState = "idle";
    app.challengeLastResult = null;
    app.challengeAttempts = [];

    $("host-challenge-source").textContent = `${found.category.title} • ${found.question.points}`;
    $("host-challenge-icon").textContent = ch.icon;
    $("host-challenge-title").textContent = ch.name;
    $("host-challenge-tagline").textContent = ch.tagline;
    $("host-challenge-rule").textContent = ch.rule;
    $("input-challenge-bonus").value = String(app.challengeBonus);

    $("btn-mode-bonus").classList.add("active");
    $("btn-mode-faceoff").classList.remove("active");
    $("btn-challenge-math-first").classList.toggle("hidden", afterMath);
    $("btn-challenge-to-math").classList.toggle("hidden", afterMath);
    $("btn-challenge-finish").classList.toggle("hidden", !afterMath);

    renderChallengeAwardButtons();

    const swPanel = $("blind-stopwatch-panel");
    if (ch.hasStopwatch) {
      swPanel.classList.remove("hidden");
      initChallengeStopwatch();
    } else {
      swPanel.classList.add("hidden");
      if (app.stopwatch) app.stopwatch.reset(true);
    }

    $("modal-question").classList.add("hidden");
    $("modal-challenge").classList.remove("hidden");
    publishHostState();
  }

  function renderChallengeAwardButtons() {
    const grid = $("challenge-team-buttons");
    const bonus = parseInt($("input-challenge-bonus").value, 10) || 300;
    grid.innerHTML = app.teams.map((t) => `
      <button type="button" class="btn btn-sm btn-gold" data-award-team="${escapeHtml(t.id)}">
        ${escapeHtml(t.emoji)} ${escapeHtml(t.name)} (+${bonus})
      </button>
    `).join("");

    grid.querySelectorAll("[data-award-team]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const pts = parseInt($("input-challenge-bonus").value, 10) || 300;
        adjustTeamScore(e.currentTarget.dataset.awardTeam, pts);
      });
    });
  }

  function initChallengeStopwatch() {
    const sel = $("stopwatch-team-select");
    sel.innerHTML = app.teams.map((t) =>
      `<option value="${escapeHtml(t.emoji + " " + t.name)}">${escapeHtml(t.emoji)} ${escapeHtml(t.name)}</option>`
    ).join("") + `<option value="Guest Player">🎅 Guest Player</option>`;

    if (!app.stopwatch) {
      app.stopwatch = new window.ReindeerStopwatch.BlindStopwatch({
        onTick: (data) => renderStopwatchUI(data)
      });
    }
    app.stopwatch.reset(true);
  }

  function renderStopwatchUI(data) {
    const readout = $("stopwatch-readout");
    const digits = $("stopwatch-digits");
    const subtext = $("stopwatch-subtext");
    const toggleBtn = $("btn-sw-toggle");

    readout.classList.remove("state-idle", "state-running", "state-hidden", "state-stopped");
    readout.classList.add("state-" + data.state);

    let shouldPublish = false;

    if (data.state === "idle") {
      digits.textContent = "0.00s";
      subtext.textContent = "Click START or press Spacebar — clock hides after 1.50s!";
      toggleBtn.textContent = "▶️ START (Space)";
      toggleBtn.className = "btn btn-gold btn-lg";
      if (app.challengeTimerState !== "idle") {
        app.challengeTimerState = "idle";
        shouldPublish = true;
      }
    } else if (data.state === "running") {
      digits.textContent = data.seconds.toFixed(2) + "s";
      subtext.textContent = "Counting... watch closely!";
      toggleBtn.textContent = "⏹️ STOP (Space)";
      toggleBtn.className = "btn btn-crimson btn-lg";
      if (app.challengeTimerState !== "running") {
        app.challengeTimerState = "running";
        shouldPublish = true;
      }
    } else if (data.state === "hidden") {
      digits.textContent = "?.??s";
      subtext.textContent = "🫣 HIDDEN! Keep counting in your head to 5.00s!";
      toggleBtn.textContent = "⏹️ STOP NOW (Space)";
      toggleBtn.className = "btn btn-crimson btn-lg";
      if (app.challengeTimerState !== "hidden") {
        app.challengeTimerState = "hidden";
        shouldPublish = true;
      }
    } else if (data.state === "stopped" && data.lastAttempt) {
      const a = data.lastAttempt;
      digits.textContent = a.time.toFixed(2) + "s";
      if (a.diff === 0) {
        subtext.textContent = `🎯 PERFECT 5.00s!! Unbelievable, ${a.label}!`;
      } else {
        const dir = a.signedDiff > 0 ? "over" : "under";
        subtext.textContent = `${a.label}: Off by ${a.diff.toFixed(2)}s (${dir} 5.00s)`;
      }
      toggleBtn.textContent = "▶️ NEXT ATTEMPT (Space)";
      toggleBtn.className = "btn btn-gold btn-lg";

      app.challengeTimerState = "stopped";
      app.challengeLastResult = a;
      app.challengeAttempts = data.attempts.slice(0, 8);
      shouldPublish = true;
    }

    renderStopwatchLeaderboard($("stopwatch-leaderboard"), data.attempts);
    if (shouldPublish && app.activePhase === "challenge") {
      publishHostState();
    }
  }

  function renderStopwatchLeaderboard(container, attempts) {
    if (!container) return;
    if (!attempts || !attempts.length) {
      container.innerHTML = "";
      return;
    }
    const bestDiff = attempts[0].diff;
    container.innerHTML = attempts.map((a, idx) => {
      const isBest = a.diff === bestDiff;
      return `
        <div class="sw-attempt-row ${isBest ? "is-best" : ""}">
          <span>${idx === 0 ? "🥇 " : "#" + (idx + 1) + " "}${escapeHtml(a.label)}</span>
          <span><strong>${a.time.toFixed(2)}s</strong> <span class="sw-diff-badge">±${a.diff.toFixed(2)}s</span></span>
        </div>
      `;
    }).join("");
  }

  function toggleBlindStopwatch() {
    if (!app.stopwatch) return;
    if (document.activeElement && document.activeElement.id === "btn-sw-toggle") {
      document.activeElement.blur();
    }
    if (app.stopwatch.state === "running" || app.stopwatch.state === "hidden") {
      window.ReindeerSound.playStopTimer();
      const label = $("stopwatch-team-select").value || "Player";
      app.stopwatch.stop(label);
    } else {
      app.stopwatch.start();
    }
  }

  function openQuestionModal(found) {
    const q = found.question;
    app.activePhase = "question";

    $("host-q-category").textContent = `${found.category.icon} ${found.category.title}`;
    $("host-q-points").textContent = `${q.points} pts`;
    $("scoring-pts-label").textContent = String(q.points);
    $("host-q-text").innerHTML = window.ReindeerMath.renderText(q.question);

    const diagEl = $("host-q-diagram");
    if (q.diagram && window.ReindeerDiagrams[q.diagram]) {
      diagEl.innerHTML = window.ReindeerDiagrams[q.diagram];
      diagEl.classList.remove("hidden");
    } else {
      diagEl.innerHTML = "";
      diagEl.classList.add("hidden");
    }

    $("host-q-answer").innerHTML = window.ReindeerMath.renderText(q.answer);
    $("host-q-solution").innerHTML = window.ReindeerMath.renderText(q.solution);
    updateHostRevealUI();
    $("btn-open-deferred-challenge").classList.toggle("hidden", !app.deferredChallenge);
    renderQuestionScoringBar(q.points);
    renderQuestionResponses();

    $("modal-challenge").classList.add("hidden");
    $("modal-question").classList.remove("hidden");
    publishHostState();
  }

  function updateHostRevealUI() {
    $("host-q-answer-box").classList.toggle("hidden", !app.answerRevealed);
    $("host-q-solution-wrap").classList.toggle("hidden", !app.solutionRevealed);

    const revBtn = $("btn-reveal-answer");
    revBtn.textContent = app.answerRevealed ? "✅ Answer Revealed to Students" : "👁️ Reveal Answer to Class";
    revBtn.disabled = app.answerRevealed;

    const solBtn = $("btn-toggle-solution");
    solBtn.textContent = app.solutionRevealed ? "🙈 Hide Step-by-Step Solution" : "📝 Show Step-by-Step Solution";
  }

  function renderQuestionScoringBar(points) {
    const bar = $("question-team-scoring");
    bar.innerHTML = app.teams.map((t) => `
      <div class="team-award-chip">
        <span class="team-award-name" title="${escapeHtml(t.name)}">${escapeHtml(t.emoji)} ${escapeHtml(t.name)}</span>
        <div class="team-award-actions">
          <button type="button" class="award-btn add" data-tid="${escapeHtml(t.id)}" data-delta="${points}">+${points}</button>
          <button type="button" class="award-btn sub" data-tid="${escapeHtml(t.id)}" data-delta="${-points}">&minus;${points}</button>
        </div>
      </div>
    `).join("");

    bar.querySelectorAll(".award-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        adjustTeamScore(e.currentTarget.dataset.tid, parseInt(e.currentTarget.dataset.delta, 10));
      });
    });
  }

  async function returnToBoard(markUsed) {
    if (markUsed && app.activeQuestionId) {
      // Auto-log unlogged responses to Google Sheets if linked & enabled
      if (window.ReindeerSheets && window.ReindeerSheets.isAutoLogEnabled()) {
        await logCurrentQuestionToSheets(true, true);
      }
      if (!app.usedTiles.includes(app.activeQuestionId)) {
        app.usedTiles.push(app.activeQuestionId);
      }
    }
    if (app.stopwatch) app.stopwatch.stopRaf();

    app.activeQuestionId = null;
    app.activePhase = "board";
    app.answerRevealed = false;
    app.solutionRevealed = false;
    app.deferredChallenge = false;

    $("modal-question").classList.add("hidden");
    $("modal-challenge").classList.add("hidden");

    renderJeopardyBoard();
    renderHostScoreboard();
    publishHostState();
  }

  // =========================================================================
  // STUDENT PORTAL LOGIC (index.html)
  // =========================================================================
  function joinAsStudent(code, studentName) {
    const clean = cleanRoomCode(code);
    if (clean.length < 4) {
      showToast("⚠️ Please enter a 4-character Room Code.");
      return;
    }
    const cleanName = (studentName || "").trim();
    if (!cleanName) {
      showToast("⚠️ Please enter your name so your teacher can record your work.");
      $("input-student-name").focus();
      return;
    }

    if (app.studentSession) app.studentSession.destroy();

    app.roomCode = clean;
    app.studentProfile = { name: cleanName, teamId: "" };
    app.studentLastState = null;
    app.studentSubmittedByQuestion = {};
    app.lastStudentQuestionId = null;

    setView("student");
    $("student-greeting").textContent = `🎅 ${app.studentProfile.name}`;
    $("student-lobby-panel").classList.remove("hidden");
    $("student-challenge-panel").classList.add("hidden");
    $("student-question-panel").classList.add("hidden");
    $("student-waiting-title").textContent = `Connecting to Room ${app.roomCode}...`;
    $("student-waiting-sub").textContent = "As soon as your teacher picks a tile, it will appear right here!";

    app.studentSession = new window.ReindeerSync.StudentSession(app.roomCode, app.studentProfile, {
      onStatus: (info) => updateSyncPill(info),
      onState: (state) => renderStudentState(state)
    });
  }

  function updateStudentAnswerBoxUI(questionId, answerRevealed) {
    const input = $("input-student-answer");
    const submitBtn = $("btn-submit-answer");
    const statusEl = $("student-answer-status");
    const symBtns = document.querySelectorAll(".sym-btn");
    if (!input || !submitBtn || !statusEl) return;

    const saved = app.studentSubmittedByQuestion[questionId];

    // Reset input text only when switching to a brand-new question
    if (app.lastStudentQuestionId !== questionId) {
      app.lastStudentQuestionId = questionId;
      input.value = saved ? saved.answer : "";
    }

    input.disabled = Boolean(answerRevealed);
    submitBtn.disabled = Boolean(answerRevealed);
    symBtns.forEach((b) => { b.disabled = Boolean(answerRevealed); });

    if (saved) {
      statusEl.classList.remove("hidden", "is-correct", "is-incorrect", "is-pending");
      if (answerRevealed) {
        const isCorrect = window.REINDEER_QUESTIONS.checkAnswer(questionId, saved.answer);
        statusEl.classList.add(isCorrect ? "is-correct" : "is-pending");
        statusEl.innerHTML = isCorrect
          ? `🎉 Your submitted answer: <strong>${escapeHtml(saved.answer)}</strong> — Matches the official answer!`
          : `📝 Your submitted answer: <strong>${escapeHtml(saved.answer)}</strong> — Compare with the official answer below.`;
      } else {
        statusEl.classList.add("is-pending");
        statusEl.innerHTML = `✅ Answer submitted: <strong>${escapeHtml(saved.answer)}</strong> <span class="muted">(you can update before teacher reveals)</span>`;
      }
      submitBtn.textContent = answerRevealed ? "🔒 Locked" : "🔄 Update";
    } else {
      if (answerRevealed) {
        statusEl.classList.remove("hidden", "is-correct", "is-pending");
        statusEl.classList.add("is-incorrect");
        statusEl.textContent = "🔒 Answer revealed — submissions are closed for this problem.";
        submitBtn.textContent = "🔒 Locked";
      } else {
        statusEl.classList.add("hidden");
        submitBtn.textContent = "📤 Submit";
      }
    }
  }

  function renderStudentState(state) {
    // If teacher started a brand-new game or reset the board, clear student's old submitted answers
    if (state.sessionId && app.studentSessionId && state.sessionId !== app.studentSessionId) {
      app.studentSubmittedByQuestion = {};
      app.lastStudentQuestionId = null;
    }
    if (state.sessionId) {
      app.studentSessionId = state.sessionId;
    }

    app.studentLastState = state;
    const teams = Array.isArray(state.teams) ? state.teams : [];

    // Populate team selector
    const select = $("select-student-team");
    const prevVal = app.studentProfile.teamId;
    const opts = ['<option value="">Choose your team...</option>'].concat(
      teams.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.emoji)} ${escapeHtml(t.name)}</option>`)
    );
    const newHtml = opts.join("");
    if (select.dataset.lastHtml !== newHtml) {
      select.innerHTML = newHtml;
      select.dataset.lastHtml = newHtml;
      if (prevVal && teams.some((t) => t.id === prevVal)) {
        select.value = prevVal;
      }
    }

    // Scoreboard
    const maxScore = teams.length ? Math.max(...teams.map((t) => Number(t.score) || 0)) : 0;
    $("student-scoreboard").innerHTML = teams.map((t) => {
      const isMine = t.id === app.studentProfile.teamId;
      const isLeader = maxScore > 0 && Number(t.score) === maxScore;
      return `
        <div class="stu-score-card ${isMine ? "is-my-team" : ""}" style="--team-color: ${escapeHtml(t.color || "#F59E0B")}">
          <div class="stu-score-name">${isLeader ? "👑 " : ""}${escapeHtml(t.emoji || "🦌")} ${escapeHtml(t.name)}</div>
          <div class="stu-score-pts">${Number(t.score) || 0}</div>
        </div>
      `;
    }).join("");

    renderStudentMiniBoard(state.usedTiles || []);

    const found = state.activeQuestionId ? window.REINDEER_QUESTIONS.getById(state.activeQuestionId) : null;

    if (state.view === "challenge" && found && found.question.challenge) {
      const ch = found.question.challenge;
      $("student-lobby-panel").classList.add("hidden");
      $("student-question-panel").classList.add("hidden");
      $("student-challenge-panel").classList.remove("hidden");

      $("stu-challenge-icon").textContent = ch.icon;
      $("stu-challenge-name").textContent = ch.name;
      $("stu-challenge-mode-badge").textContent = state.challengeMode === "faceoff"
        ? "⚔️ Head-to-Head Face-Off!"
        : `⭐ Bonus Points Challenge (+${state.challengeBonus || found.question.points} pts)`;
      $("stu-challenge-rule").textContent = ch.rule;

      const swBox = $("stu-stopwatch-box");
      if (ch.hasStopwatch) {
        swBox.classList.remove("hidden");
        const st = state.challengeTimerState || "idle";
        if (st === "running") {
          $("stu-stopwatch-status").textContent = "⏱️ Timer Started! Watch closely...";
        } else if (st === "hidden") {
          $("stu-stopwatch-status").textContent = "🫣 Timer Hidden! Count to 5.00 seconds!";
        } else if (st === "stopped" && state.challengeLastResult) {
          const r = state.challengeLastResult;
          $("stu-stopwatch-status").textContent = `🛑 ${r.label}: ${r.time.toFixed(2)}s (Off by ${r.diff.toFixed(2)}s!)`;
        } else {
          $("stu-stopwatch-status").textContent = "⏱️ Ready for the Five Second Challenge!";
        }
        renderStopwatchLeaderboard($("stu-stopwatch-leaderboard"), state.challengeAttempts || []);
      } else {
        swBox.classList.add("hidden");
      }
      return;
    }

    if (state.view === "question" && found) {
      const q = found.question;
      $("student-lobby-panel").classList.add("hidden");
      $("student-challenge-panel").classList.add("hidden");
      $("student-question-panel").classList.remove("hidden");

      $("stu-q-category").textContent = `${found.category.icon} ${found.category.title}`;
      $("stu-q-points").textContent = `${q.points} pts`;
      $("stu-q-text").innerHTML = window.ReindeerMath.renderText(q.question);

      const diagEl = $("stu-q-diagram");
      if (q.diagram && window.ReindeerDiagrams[q.diagram]) {
        diagEl.innerHTML = window.ReindeerDiagrams[q.diagram];
        diagEl.classList.remove("hidden");
      } else {
        diagEl.innerHTML = "";
        diagEl.classList.add("hidden");
      }

      updateStudentAnswerBoxUI(q.id, state.answerRevealed);

      const ansBox = $("stu-q-answer-box");
      if (state.answerRevealed) {
        $("stu-q-answer").innerHTML = window.ReindeerMath.renderText(q.answer);
        ansBox.classList.remove("hidden");
        const solWrap = $("stu-q-solution-wrap");
        if (state.solutionRevealed) {
          $("stu-q-solution").innerHTML = window.ReindeerMath.renderText(q.solution);
          solWrap.classList.remove("hidden");
        } else {
          solWrap.classList.add("hidden");
        }
      } else {
        ansBox.classList.add("hidden");
      }
      return;
    }

    // Lobby / Waiting View
    app.lastStudentQuestionId = null;
    $("student-challenge-panel").classList.add("hidden");
    $("student-question-panel").classList.add("hidden");
    $("student-lobby-panel").classList.remove("hidden");

    const remaining = 25 - (state.usedTiles ? state.usedTiles.length : 0);
    $("student-waiting-title").textContent = remaining === 0
      ? "🎉 Game Complete! Happy Holidays!"
      : "Waiting for Teacher to Pick a Tile...";
    $("student-waiting-sub").textContent = remaining === 0
      ? "Check the final standings below!"
      : `${remaining} of 25 geometry questions remaining. Eyes up — your next question will pop right up!`;
  }

  function renderStudentMiniBoard(usedTiles) {
    const wrap = $("student-mini-board-wrap");
    const grid = $("student-mini-board");
    wrap.classList.remove("hidden");

    const categories = window.REINDEER_QUESTIONS.categories;
    const html = [];
    for (const cat of categories) {
      html.push(`<div class="mini-cat">${escapeHtml(cat.title.split(" ")[0])}</div>`);
    }
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const q = categories[col].questions[row];
        const used = usedTiles.includes(q.id);
        html.push(`<div class="mini-tile ${used ? "is-used" : ""}">${q.points}</div>`);
      }
    }
    grid.innerHTML = html.join("");
  }

  // =========================================================================
  // EVENT WIRING (Common, Student-Only, and Teacher-Only)
  // =========================================================================
  function bindCommonEvents() {
    $("btn-toggle-snow").addEventListener("click", (e) => {
      const enabled = document.body.classList.toggle("snow-enabled");
      e.currentTarget.classList.toggle("active", enabled);
    });

    $("btn-toggle-sound").addEventListener("click", (e) => {
      const enabled = window.ReindeerSound.toggle();
      e.currentTarget.classList.toggle("active", enabled);
      e.currentTarget.querySelector("span").textContent = enabled ? "🔊" : "🔇";
    });
  }

  function bindStudentEvents() {
    $("input-join-code").addEventListener("input", (e) => {
      e.target.value = cleanRoomCode(e.target.value);
    });

    $("form-student-join").addEventListener("submit", (e) => {
      e.preventDefault();
      joinAsStudent($("input-join-code").value, $("input-student-name").value);
    });

    $("select-student-team").addEventListener("change", (e) => {
      app.studentProfile.teamId = e.target.value;
      if (app.studentSession) {
        app.studentSession.updateProfile({ teamId: app.studentProfile.teamId });
      }
      if (app.studentLastState) {
        renderStudentState(app.studentLastState);
      }
    });

    // Math symbol quick-insert buttons
    document.querySelectorAll(".sym-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = $("input-student-answer");
        if (!inp || inp.disabled) return;
        const sym = btn.dataset.sym || "";
        const start = inp.selectionStart != null ? inp.selectionStart : inp.value.length;
        const end = inp.selectionEnd != null ? inp.selectionEnd : inp.value.length;
        inp.value = inp.value.slice(0, start) + sym + inp.value.slice(end);
        inp.focus();
        inp.setSelectionRange(start + sym.length, start + sym.length);
      });
    });

    // Submit student answer
    $("form-student-answer").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!app.studentLastState || !app.studentLastState.activeQuestionId) return;
      if (app.studentLastState.answerRevealed) return;
      const ans = $("input-student-answer").value.trim();
      if (!ans) {
        showToast("✏️ Type your answer before submitting!");
        $("input-student-answer").focus();
        return;
      }
      const qid = app.studentLastState.activeQuestionId;
      app.studentSubmittedByQuestion[qid] = { answer: ans, submittedAt: Date.now() };
      if (app.studentSession) {
        app.studentSession.submitAnswer(qid, ans);
      }
      window.ReindeerSound.playTileOpen();
      updateStudentAnswerBoxUI(qid, false);
      showToast("📤 Answer sent to teacher!");
    });

    const leaveFn = () => {
      if (app.studentSession) {
        app.studentSession.destroy();
        app.studentSession = null;
      }
      setView("landing");
    };
    $("btn-student-leave").addEventListener("click", leaveFn);
    $("btn-home-logo").addEventListener("click", () => {
      if (app.role === "student") leaveFn();
    });

    // Check ?room=SNOW URL param
    try {
      const params = new URLSearchParams(window.location.search);
      const room = cleanRoomCode(params.get("room") || "");
      if (room) {
        $("input-join-code").value = room;
        $("input-student-name").focus();
      }
    } catch (_) {}
  }

  function refreshResumeButton() {
    const btn = $("btn-resume-host");
    if (!btn) return;
    const saved = loadHostSnapshot();
    if (saved) {
      $("resume-room-code").textContent = saved.roomCode;
      btn.classList.remove("hidden");
    } else {
      btn.classList.add("hidden");
    }
  }

  function bindTeacherEvents() {
    $("btn-home-logo").addEventListener("click", () => {
      if (app.role !== "host") return;
      if (!confirm("Return to the Teacher Lobby? Your current session is saved and can be resumed.")) return;
      if (app.hostSession) app.hostSession.destroy();
      app.hostSession = null;
      $("modal-question").classList.add("hidden");
      $("modal-challenge").classList.add("hidden");
      $("modal-teams").classList.add("hidden");
      $("modal-sync").classList.add("hidden");
      $("modal-sheets").classList.add("hidden");
      refreshResumeButton();
      setView("landing");
    });

    $("btn-room-pill").addEventListener("click", copyJoinLink);
    $("btn-copy-link").addEventListener("click", copyJoinLink);

    // Start New Game buttons (Landing + Top Bar + Footer)
    $("btn-start-host-setup").addEventListener("click", () => openTeamSetupModal(true));
    $("btn-new-session-top").addEventListener("click", () => openTeamSetupModal(true));
    $("btn-new-session-footer").addEventListener("click", () => openTeamSetupModal(true));

    $("btn-resume-host").addEventListener("click", () => {
      const saved = loadHostSnapshot();
      if (!saved) return;
      app.sessionId = saved.sessionId || ("sess-" + Date.now());
      app.roomCode = saved.roomCode;
      app.teams = saved.teams;
      app.usedTiles = saved.usedTiles || [];
      hydrateResponsesFromSave(saved.responses);
      app.activeQuestionId = null;
      app.activePhase = "board";
      startHostSession(false);
    });

    // Team Setup / Edit modal
    $("input-host-room-code").addEventListener("input", (e) => {
      e.target.value = cleanRoomCode(e.target.value);
    });
    $("btn-regen-code").addEventListener("click", () => {
      $("input-host-room-code").value = pickFestiveCode($("input-host-room-code").value);
    });
    $("btn-add-team").addEventListener("click", addDraftTeam);
    $("btn-save-teams").addEventListener("click", commitTeamSetup);
    $("btn-host-teams").addEventListener("click", () => openTeamSetupModal(false));

    // Close modal buttons
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $(btn.dataset.closeModal).classList.add("hidden");
      });
    });

    // Host board footer controls
    $("chk-host-hints").addEventListener("change", (e) => {
      app.showHostHints = e.target.checked;
      renderJeopardyBoard();
    });

    $("btn-reset-game").addEventListener("click", () => {
      if (!confirm("Reset all 25 questions, team scores (to 0), and student responses (keeping Room " + app.roomCode + ")?")) return;
      app.sessionId = "sess-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
      app.usedTiles = [];
      app.responsesByQuestion = {};
      app.teams.forEach((t) => { t.score = 0; });
      if (app.hostSession) app.hostSession.clearRoomAnswers();
      if ($("jeopardy-board")) $("jeopardy-board").innerHTML = "";
      renderJeopardyBoard();
      renderHostScoreboard();
      publishHostState();
      showToast("🔄 All 25 questions and scores reset to 0!");
    });

    // Sync Settings Modal
    $("btn-host-sync").addEventListener("click", () => {
      $("input-firebase-url").value = window.ReindeerSync.getConfiguredFirebaseUrl();
      renderConnectedRoster();
      $("modal-sync").classList.remove("hidden");
    });

    $("btn-save-sync").addEventListener("click", () => {
      const url = $("input-firebase-url").value;
      window.ReindeerSync.saveFirebaseUrl(url);
      $("modal-sync").classList.add("hidden");
      startHostSession(false);
      showToast(url.trim() ? "📡 Switched to Firebase Realtime Database!" : "📡 Switched to Zero-Config Online Mode!");
    });

    // Google Sheets Modal
    $("btn-host-sheets").addEventListener("click", openSheetsModal);

    $("btn-save-sheets").addEventListener("click", () => {
      const url = window.ReindeerSheets.saveWebhookUrl($("input-sheets-url").value);
      window.ReindeerSheets.setAutoLogEnabled($("chk-sheets-autolog").checked);
      updateSheetsButtonIndicator();
      $("modal-sheets").classList.add("hidden");
      showToast(url ? "📊 Google Sheet linked!" : "Google Sheet link cleared.");
    });

    $("btn-sheets-test").addEventListener("click", async () => {
      const url = window.ReindeerSheets.saveWebhookUrl($("input-sheets-url").value);
      if (!url) {
        showToast("⚠️ Paste your Google Apps Script Web App URL first.");
        return;
      }
      updateSheetsButtonIndicator();
      const res = await window.ReindeerSheets.sendTestRow(app.roomCode);
      showToast(res.ok ? "✅ Test row sent! Check your Google Sheet's Responses tab." : "⚠️ Could not reach URL.");
    });

    $("btn-sheets-push-summary").addEventListener("click", async () => {
      const url = window.ReindeerSheets.saveWebhookUrl($("input-sheets-url").value);
      if (!url) {
        showToast("⚠️ Paste your Google Apps Script Web App URL first.");
        return;
      }
      const summary = buildStudentSummaryRows();
      if (!summary.length) {
        showToast("No student answers recorded yet to summarize.");
        return;
      }
      const res = await window.ReindeerSheets.logSessionSummary(app.roomCode, summary);
      showToast(res.ok ? `📊 Sent ${summary.length} student summaries to Google Sheets!` : "⚠️ Could not reach Google Sheets.");
    });

    $("btn-sheets-download-csv").addEventListener("click", () => {
      const rows = getAllRecordedRows();
      if (!rows.length) {
        showToast("No student answers recorded yet to export.");
        return;
      }
      window.ReindeerSheets.downloadCsv(app.roomCode, rows);
      showToast("⬇️ Downloaded CSV (" + rows.length + " responses)!");
    });

    $("btn-copy-apps-script").addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(window.ReindeerSheets.APPS_SCRIPT_CODE)
          .then(() => showToast("📋 Apps Script copied! Paste into Extensions → Apps Script."));
      }
    });

    // Challenge modal controls
    $("btn-mode-bonus").addEventListener("click", () => {
      app.challengeMode = "bonus";
      $("btn-mode-bonus").classList.add("active");
      $("btn-mode-faceoff").classList.remove("active");
      publishHostState();
    });

    $("btn-mode-faceoff").addEventListener("click", () => {
      app.challengeMode = "faceoff";
      $("btn-mode-faceoff").classList.add("active");
      $("btn-mode-bonus").classList.remove("active");
      publishHostState();
    });

    $("input-challenge-bonus").addEventListener("input", () => {
      app.challengeBonus = parseInt($("input-challenge-bonus").value, 10) || 300;
      renderChallengeAwardButtons();
      publishHostState();
    });

    $("btn-sw-toggle").addEventListener("click", toggleBlindStopwatch);
    $("btn-sw-reset").addEventListener("click", () => {
      if (app.stopwatch) app.stopwatch.reset(false);
    });
    $("btn-sw-clear").addEventListener("click", () => {
      if (app.stopwatch) {
        app.challengeAttempts = [];
        app.challengeLastResult = null;
        app.stopwatch.reset(true);
        publishHostState();
      }
    });

    $("btn-challenge-math-first").addEventListener("click", () => {
      const found = window.REINDEER_QUESTIONS.getById(app.activeQuestionId);
      if (!found) return;
      app.deferredChallenge = true;
      if (app.stopwatch) app.stopwatch.stopRaf();
      openQuestionModal(found);
    });

    $("btn-challenge-to-math").addEventListener("click", () => {
      const found = window.REINDEER_QUESTIONS.getById(app.activeQuestionId);
      if (!found) return;
      app.challengeCompletedForTile = true;
      app.deferredChallenge = false;
      if (app.stopwatch) app.stopwatch.stopRaf();
      openQuestionModal(found);
    });

    $("btn-challenge-finish").addEventListener("click", () => returnToBoard(true));

    // Question modal controls
    $("btn-open-deferred-challenge").addEventListener("click", () => {
      const found = window.REINDEER_QUESTIONS.getById(app.activeQuestionId);
      if (!found || !found.question.challenge) return;
      window.ReindeerSound.playChallengeFanfare();
      openChallengeModal(found, true);
    });

    $("btn-toggle-responses-visibility").addEventListener("click", () => {
      app.responsesVisibleOnProjector = !app.responsesVisibleOnProjector;
      renderQuestionResponses();
    });

    $("btn-log-question-sheet").addEventListener("click", () => {
      logCurrentQuestionToSheets(false, false);
    });

    $("btn-reveal-answer").addEventListener("click", () => {
      app.answerRevealed = true;
      window.ReindeerSound.playReveal();
      updateHostRevealUI();
      publishHostState();
    });

    $("btn-toggle-solution").addEventListener("click", () => {
      app.solutionRevealed = !app.solutionRevealed;
      if (app.solutionRevealed && !app.answerRevealed) {
        app.answerRevealed = true;
      }
      updateHostRevealUI();
      publishHostState();
    });

    $("btn-cancel-tile").addEventListener("click", () => returnToBoard(false));
    $("btn-complete-tile").addEventListener("click", () => returnToBoard(true));

    // Spacebar shortcut for Blind 5-Second Stopwatch
    window.addEventListener("keydown", (e) => {
      if (e.code !== "Space") return;
      const modalOpen = !$("modal-challenge").classList.contains("hidden");
      const swVisible = !$("blind-stopwatch-panel").classList.contains("hidden");
      if (!modalOpen || !swVisible) return;
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      toggleBlindStopwatch();
    });

    refreshResumeButton();
  }

  function init() {
    initSnowflakes();
    bindCommonEvents();
    if (app.pageMode === "teacher") {
      bindTeacherEvents();
    } else {
      bindStudentEvents();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
