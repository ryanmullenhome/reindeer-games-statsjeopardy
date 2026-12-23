/**
 * Teacher Host Dashboard Controller
 * Manages sessions, teams (up to 7), student roster, projector-safe question flow,
 * 2-step answer reveal, manual scoring, and the 5 Reindeer Games Challenges.
 */

(function () {
  const MAX_TEAMS = 7;
  const LAST_CODE_KEY = 'reindeer_teacher_last_code_v1';
  const RESPONSE_LOG_PREFIX = 'reindeer_stats_response_log_v1_';
  const DEFAULT_TEAM_NAMES = [
    'Team Rudolph',
    'Team Dasher',
    'Team Frosty',
    'Team Jingle',
    'Team Comet',
    'Team Blitzen',
    'Team Evergreen'
  ];

  // State
  let roomCode = null;
  let session = null;
  let unsubscribe = null;
  let projectorSafeMode = true;
  let challengeMultiplier = 1; // 1 or 2
  let lastSubmissionCount = 0;
  let lastQuestionId = null;

  // Blind 5-Second Timer state
  let timerRunning = false;
  let timerStartPerf = 0;
  let timerRaf = null;
  let timerAttempts = [];

  // DOM Elements
  const el = {
    roomBadge: document.getElementById('room-badge'),
    roomCodeDisplay: document.getElementById('room-code-display'),
    syncStatusBtn: document.getElementById('sync-status-btn'),
    sheetsStatusBtn: document.getElementById('sheets-status-btn'),
    projectorSafeBtn: document.getElementById('projector-safe-btn'),
    manageTeamsBtn: document.getElementById('manage-teams-btn'),
    studentCountBadge: document.getElementById('student-count-badge'),
    newSessionBtn: document.getElementById('new-session-btn'),
    scoreboardStrip: document.getElementById('scoreboard-strip'),
    boardView: document.getElementById('board-view'),
    jeopardyGrid: document.getElementById('jeopardy-grid'),
    tilesRemainingLabel: document.getElementById('tiles-remaining-label'),
    openStudentLink: document.getElementById('open-student-link'),

    questionView: document.getElementById('question-view'),
    qCategoryName: document.getElementById('q-category-name'),
    qPointsPill: document.getElementById('q-points-pill'),
    reindeerBanner: document.getElementById('reindeer-banner'),
    rbIcon: document.getElementById('rb-icon'),
    rbName: document.getElementById('rb-name'),
    rbRule: document.getElementById('rb-rule'),
    openChallengeModalBtn: document.getElementById('open-challenge-modal-btn'),
    qPromptBox: document.getElementById('q-prompt-box'),

    teacherKeyDrawer: document.getElementById('teacher-key-drawer'),
    togglePeekBlurBtn: document.getElementById('toggle-peek-blur-btn'),
    teacherKeySecret: document.getElementById('teacher-key-secret'),
    teacherKeyAnswer: document.getElementById('teacher-key-answer'),
    teacherKeySolution: document.getElementById('teacher-key-solution'),

    officialSolutionBox: document.getElementById('official-solution-box'),
    officialAnswerHeadline: document.getElementById('official-answer-headline'),
    officialSolutionSteps: document.getElementById('official-solution-steps'),

    submissionCountPill: document.getElementById('submission-count-pill'),
    chimeToggle: document.getElementById('chime-toggle'),
    revealGradesBtn: document.getElementById('reveal-grades-btn'),
    submissionsHint: document.getElementById('submissions-hint'),
    submissionGrid: document.getElementById('submission-grid'),

    awardValueHint: document.getElementById('award-value-hint'),
    awardTeamGrid: document.getElementById('award-team-grid'),
    revealSolutionBtn: document.getElementById('reveal-solution-btn'),
    returnUnlockBtn: document.getElementById('return-unlock-btn'),
    backToBoardBtn: document.getElementById('back-to-board-btn'),

    // Teams Modal
    teamsModal: document.getElementById('teams-modal'),
    teamCountLabel: document.getElementById('team-count-label'),
    addTeamBtn: document.getElementById('add-team-btn'),
    manageTeamsList: document.getElementById('manage-teams-list'),
    manualAddStudentForm: document.getElementById('manual-add-student-form'),
    manualStudentName: document.getElementById('manual-student-name'),
    manualStudentTeam: document.getElementById('manual-student-team'),
    manageRosterList: document.getElementById('manage-roster-list'),

    // Challenge Modal
    challengeModal: document.getElementById('challenge-modal'),
    cmTitle: document.getElementById('cm-title'),
    cmSubtitle: document.getElementById('cm-subtitle'),
    cmRule: document.getElementById('cm-rule'),
    blindTimerSection: document.getElementById('blind-timer-section'),
    timerReadout: document.getElementById('timer-readout'),
    timerResultBadge: document.getElementById('timer-result-badge'),
    timerStartStopBtn: document.getElementById('timer-start-stop-btn'),
    timerResetBtn: document.getElementById('timer-reset-btn'),
    timerClearHistoryBtn: document.getElementById('timer-clear-history-btn'),
    timerHistory: document.getElementById('timer-history'),
    mult1xBtn: document.getElementById('mult-1x-btn'),
    mult2xBtn: document.getElementById('mult-2x-btn'),
    cmActivePointsPill: document.getElementById('cm-active-points-pill'),
    cmAwardGrid: document.getElementById('cm-award-grid'),

    // Firebase Modal
    firebaseModal: document.getElementById('firebase-modal'),
    fbModeText: document.getElementById('fb-mode-text'),
    fbConfigInput: document.getElementById('fb-config-input'),
    fbSaveBtn: document.getElementById('fb-save-btn'),
    fbCopyFileBtn: document.getElementById('fb-copy-file-btn'),
    fbResetDemoBtn: document.getElementById('fb-reset-demo-btn'),

    // Google Sheets Modal
    sheetsModal: document.getElementById('sheets-modal'),
    sheetsModeText: document.getElementById('sheets-mode-text'),
    sheetsLoggedCount: document.getElementById('sheets-logged-count'),
    sheetsUrlInput: document.getElementById('sheets-url-input'),
    sheetsAutologToggle: document.getElementById('sheets-autolog-toggle'),
    sheetsSaveBtn: document.getElementById('sheets-save-btn'),
    sheetsTestBtn: document.getElementById('sheets-test-btn'),
    sheetsSummaryBtn: document.getElementById('sheets-summary-btn'),
    sheetsCsvBtn: document.getElementById('sheets-csv-btn'),
    sheetsCopyConfigBtn: document.getElementById('sheets-copy-config-btn')
  };

  // ---------- Helpers ----------
  function getTeamsArray(sess) {
    if (!sess || !sess.teams) return [];
    return Object.keys(sess.teams)
      .map((id) => ({ id, ...sess.teams[id] }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function getStudentsArray(sess) {
    if (!sess || !sess.students) return [];
    return Object.keys(sess.students)
      .map((id) => ({ id, ...sess.students[id] }))
      .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  }

  function createInitialSession(code, preserveTeams) {
    const teams = {};
    if (preserveTeams && preserveTeams.length > 0) {
      preserveTeams.slice(0, MAX_TEAMS).forEach((t, idx) => {
        teams[t.id] = {
          name: t.name,
          score: 0,
          order: idx
        };
      });
    } else {
      for (let i = 0; i < 4; i++) {
        teams['team_' + (i + 1)] = {
          name: DEFAULT_TEAM_NAMES[i],
          score: 0,
          order: i
        };
      }
    }

    return {
      code,
      createdAt: Date.now(),
      teams,
      students: {},
      usedTiles: {},
      activeQuestionId: null,
      gradesRevealed: false,
      solutionRevealed: false,
      submissions: {}
    };
  }

  async function startNewSession(keepTeamNames) {
    const oldTeams = keepTeamNames && session ? getTeamsArray(session) : null;
    const newCode = ReindeerSync.generateRoomCode();
    const fresh = createInitialSession(newCode, oldTeams);
    await ReindeerSync.setSession(newCode, fresh);
    localStorage.setItem(LAST_CODE_KEY, newCode);
    bindToSession(newCode);
    ReindeerUI.showToast(`🎄 New session created! Join code: ${newCode}`);
  }

  function bindToSession(code) {
    if (unsubscribe) unsubscribe();
    roomCode = code;
    lastSubmissionCount = 0;
    lastQuestionId = null;
    el.roomCodeDisplay.textContent = code;
    el.openStudentLink.href = `index.html?code=${encodeURIComponent(code)}`;
    updateSheetsBadge();

    unsubscribe = ReindeerSync.subscribeSession(code, (data) => {
      if (!data) return;
      const prevSubCount = session && session.submissions ? Object.keys(session.submissions).length : 0;
      const newSubCount = data.submissions ? Object.keys(data.submissions).length : 0;

      // Alert teacher when a new student submits (without revealing right/wrong!)
      if (
        data.activeQuestionId &&
        data.activeQuestionId === lastQuestionId &&
        newSubCount > prevSubCount
      ) {
        const diff = newSubCount - prevSubCount;
        ReindeerUI.showToast(`📬 ${diff === 1 ? 'A student' : diff + ' students'} submitted an answer!`);
        if (el.chimeToggle.checked) {
          ReindeerUI.playSubmitPing();
        }
      }

      session = data;
      renderAll();
    });
  }

  // ---------- Rendering ----------
  function renderAll() {
    if (!session) return;
    renderScoreboard();
    renderBoard();
    renderQuestionStage();
    renderStudentCount();

    if (!el.teamsModal.classList.contains('hidden')) {
      renderManageTeamsModal();
    }
    if (!el.challengeModal.classList.contains('hidden')) {
      renderChallengeAwardGrid();
    }
  }

  function renderStudentCount() {
    const students = getStudentsArray(session);
    el.studentCountBadge.textContent = String(students.length);
  }

  function renderScoreboard() {
    const teams = getTeamsArray(session);
    const students = getStudentsArray(session);
    const maxScore = teams.length ? Math.max(...teams.map((t) => Number(t.score || 0))) : 0;

    el.scoreboardStrip.innerHTML = teams
      .map((team) => {
        const score = Number(team.score || 0);
        const members = students.filter((s) => s.teamId === team.id);
        const isLeading = score > 0 && score === maxScore;
        const memberPreview = members.length
          ? members.map((m) => m.name).join(', ')
          : 'No students yet';

        return `
          <div class="team-card ${isLeading ? 'leading' : ''}">
            <div class="team-card-header">
              <div class="team-name" title="${ReindeerUI.escapeHtml(team.name)}">
                ${isLeading ? '👑 ' : ''}${ReindeerUI.escapeHtml(team.name)}
              </div>
              <span class="team-count-badge" title="${members.length} students">👤 ${members.length}</span>
            </div>
            <div class="team-score ${score < 0 ? 'negative' : ''}">${score}</div>
            <div class="team-roster-preview" title="${ReindeerUI.escapeHtml(memberPreview)}">
              ${ReindeerUI.escapeHtml(memberPreview)}
            </div>
            <div class="team-quick-controls">
              <button type="button" class="btn btn-green btn-sm" data-quick-score="${team.id}" data-delta="100">+100</button>
              <button type="button" class="btn btn-crimson btn-sm" data-quick-score="${team.id}" data-delta="-100">−100</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderBoard() {
    const used = session.usedTiles || {};
    const { CATEGORIES, POINTS, getByCell } = ReindeerQuestions;

    let html = '';
    CATEGORIES.forEach((cat) => {
      html += `<div class="category-header">${ReindeerUI.escapeHtml(cat.name)}</div>`;
    });

    let remaining = 0;
    POINTS.forEach((pts) => {
      CATEGORIES.forEach((cat) => {
        const q = getByCell(cat.id, pts);
        const isUsed = Boolean(used[q.id]);
        if (!isUsed) remaining++;
        html += `
          <button
            type="button"
            class="jeopardy-tile ${isUsed ? 'used' : ''}"
            data-question-id="${q.id}"
            title="${isUsed ? 'Used (click to re-open or unlock)' : cat.name + ' for ' + pts + ' points'}"
          >
            ${pts}
          </button>
        `;
      });
    });

    el.jeopardyGrid.innerHTML = html;
    el.tilesRemainingLabel.textContent = `${remaining} / 25 questions remaining`;
  }

  function renderQuestionStage() {
    const qId = session.activeQuestionId;
    if (!qId) {
      el.boardView.classList.remove('hidden');
      el.questionView.classList.add('hidden');
      lastQuestionId = null;
      return;
    }

    const q = ReindeerQuestions.getById(qId);
    if (!q) return;

    const isNewQuestion = qId !== lastQuestionId;
    lastQuestionId = qId;

    el.boardView.classList.add('hidden');
    el.questionView.classList.remove('hidden');

    if (isNewQuestion) {
      // Reset projector-safe answer drawer & blur on every new question
      el.teacherKeyDrawer.open = false;
      el.teacherKeySecret.classList.toggle('unblurred', !projectorSafeMode);
      el.togglePeekBlurBtn.textContent = projectorSafeMode ? '👁️ Unblur Peek' : '🙈 Blur Answer';

      el.qCategoryName.textContent = q.categoryName;
      el.qPointsPill.textContent = `${q.points} PTS`;

      // Question text + table / SVG diagram
      el.qPromptBox.innerHTML = `<div>${q.prompt}</div>${q.extraHtml || ''}`;
      ReindeerUI.renderMath(el.qPromptBox);

      // Populate private teacher key drawer
      el.teacherKeyAnswer.innerHTML = `Answer: ${q.answerDisplay}`;
      el.teacherKeySolution.innerHTML = `Solution: ${q.solution}`;
      ReindeerUI.renderMath(el.teacherKeySecret);

      // Populate official solution box (shown when revealed to class)
      el.officialAnswerHeadline.innerHTML = `Official Answer: ${q.answerDisplay}`;
      el.officialSolutionSteps.innerHTML = q.solution;
      ReindeerUI.renderMath(el.officialSolutionBox);

      // Reindeer Games Challenge banner
      if (q.reindeerChallenge) {
        el.reindeerBanner.classList.remove('hidden');
        el.rbIcon.textContent = q.reindeerChallenge.icon || '🦌';
        el.rbName.textContent = q.reindeerChallenge.name;
        el.rbRule.textContent = q.reindeerChallenge.rule;
        challengeMultiplier = 1;
        timerAttempts = [];
        resetBlindTimer();
        ReindeerUI.showToast(`🦌 Reindeer Games Challenge: ${q.reindeerChallenge.name}!`);
      } else {
        el.reindeerBanner.classList.add('hidden');
      }
    }

    // Official Solution Box visibility (Button 2)
    const solRevealed = Boolean(session.solutionRevealed);
    el.officialSolutionBox.classList.toggle('hidden', !solRevealed);
    el.revealSolutionBtn.textContent = solRevealed
      ? '✓ Official Solution Revealed to Class'
      : '📢 Reveal Official Solution to Class';
    el.revealSolutionBtn.disabled = solRevealed;

    // Student Submissions Panel (Button 1)
    renderSubmissionsPanel(q);

    // Manual Point Awarding Grid (matched to question value)
    renderAwardPanel(q);
  }

  function renderSubmissionsPanel(q) {
    const subsObj = session.submissions || {};
    const teamsObj = session.teams || {};
    const studentsObj = session.students || {};
    const totalStudents = Object.keys(studentsObj).length;
    const gradesRevealed = Boolean(session.gradesRevealed);

    const entries = Object.keys(subsObj)
      .map((studentId) => ({
        studentId,
        ...subsObj[studentId],
        studentRecord: studentsObj[studentId] || null
      }))
      .sort((a, b) => (a.submittedAt || 0) - (b.submittedAt || 0));

    el.submissionCountPill.textContent =
      totalStudents > 0
        ? `${entries.length} / ${totalStudents} Submitted`
        : `${entries.length} Submitted`;

    if (gradesRevealed) {
      el.revealGradesBtn.textContent = '🔒 Hide Student Grades & Answers';
      el.revealGradesBtn.classList.remove('btn-gold');
      el.revealGradesBtn.classList.add('btn-outline');
      el.submissionsHint.innerHTML =
        '<strong>Graded!</strong> Green = Correct, Red = Incorrect. You can click <em>Override</em> on any student card if needed.';
    } else {
      el.revealGradesBtn.textContent = '✅ Reveal & Grade Student Answers';
      el.revealGradesBtn.classList.add('btn-gold');
      el.revealGradesBtn.classList.remove('btn-outline');
      el.submissionsHint.innerHTML =
        'Submissions appear below as neutral alerts. Answers and green/red grading stay hidden until you click <strong>Reveal &amp; Grade Student Answers</strong>.';
    }

    if (entries.length === 0) {
      el.submissionGrid.innerHTML =
        '<div class="small muted" style="grid-column:1/-1; padding:10px 4px;">Waiting for students to submit answers...</div>';
      return;
    }

    el.submissionGrid.innerHTML = entries
      .map((entry) => {
        const displayName = (entry.studentRecord && entry.studentRecord.name) || entry.studentName || 'Student';
        const teamId = (entry.studentRecord && entry.studentRecord.teamId) || entry.teamId || '';
        const teamName = (teamsObj[teamId] && teamsObj[teamId].name) || 'Unassigned';

        if (!gradesRevealed) {
          // STRICTLY NEUTRAL — no right/wrong color, no answer shown!
          return `
            <div class="submission-card">
              <div class="submission-student-row">
                <span>${ReindeerUI.escapeHtml(displayName)}</span>
                <span class="submission-team-tag">${ReindeerUI.escapeHtml(teamName)}</span>
              </div>
              <div class="submission-status-line">
                <span>📩 Submitted</span>
                <span class="small muted">Hidden</span>
              </div>
            </div>
          `;
        }

        const autoCorrect = ReindeerGrading.gradeSubmission(q, entry);
        const isCorrect =
          typeof entry.manualOverride === 'boolean' ? entry.manualOverride : autoCorrect;
        const formattedAnswer = ReindeerGrading.formatSubmissionDisplay(q, entry);

        return `
          <div class="submission-card ${isCorrect ? 'graded-correct' : 'graded-wrong'}">
            <div class="submission-student-row">
              <span>${ReindeerUI.escapeHtml(displayName)}</span>
              <span class="submission-team-tag">${ReindeerUI.escapeHtml(teamName)}</span>
            </div>
            <div class="submission-status-line">
              <strong>${isCorrect ? '✅ Correct' : '❌ Incorrect'}</strong>
              ${typeof entry.manualOverride === 'boolean' ? '<span class="small muted">(overridden)</span>' : ''}
            </div>
            <div class="submission-answer-text">${ReindeerUI.escapeHtml(formattedAnswer)}</div>
            <button
              type="button"
              class="submission-override-btn"
              data-override-student="${entry.studentId}"
              data-next-correct="${!isCorrect}"
            >
              Mark as ${isCorrect ? 'Incorrect' : 'Correct'}
            </button>
          </div>
        `;
      })
      .join('');
  }

  function renderAwardPanel(q) {
    const teams = getTeamsArray(session);
    const pts = q.points;
    el.awardValueHint.textContent = ` — Question value: ${pts} points`;

    el.awardTeamGrid.innerHTML = teams
      .map((team) => {
        return `
          <div class="award-team-item">
            <div class="award-team-top">
              <span>${ReindeerUI.escapeHtml(team.name)}</span>
              <span class="award-team-score">${Number(team.score || 0)}</span>
            </div>
            <div class="award-btn-row">
              <button type="button" class="btn btn-green btn-sm" data-quick-score="${team.id}" data-delta="${pts}">
                +${pts}
              </button>
              <button type="button" class="btn btn-crimson btn-sm" data-quick-score="${team.id}" data-delta="${-pts}">
                −${pts}
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ---------- Actions ----------
  async function adjustTeamScore(teamId, delta) {
    if (!session || !session.teams || !session.teams[teamId]) return;
    const current = Number(session.teams[teamId].score || 0);
    const next = current + Number(delta);
    await ReindeerSync.setPath(roomCode, `teams/${teamId}/score`, next);
    const teamName = session.teams[teamId].name;
    const sign = delta >= 0 ? '+' : '';
    ReindeerUI.showToast(`${teamName}: ${sign}${delta} pts (Total: ${next})`);
  }

  async function openQuestion(qId) {
    const q = ReindeerQuestions.getById(qId);
    if (!q) return;

    const isUsed = Boolean(session.usedTiles && session.usedTiles[qId]);
    if (isUsed) {
      const reopen = window.confirm(
        `This tile (${q.categoryName} - ${q.points}) was already used.\n\nClick OK to re-open it for the class, or Cancel to stay on the board.`
      );
      if (!reopen) return;
      await ReindeerSync.setPath(roomCode, `usedTiles/${qId}`, null);
    }

    await ReindeerSync.updatePath(roomCode, '', {
      activeQuestionId: qId,
      gradesRevealed: false,
      solutionRevealed: false,
      submissions: {}
    });
  }

  function getSessionResponseLog() {
    if (!roomCode) return [];
    try {
      const raw = localStorage.getItem(RESPONSE_LOG_PREFIX + roomCode);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function appendSessionResponseLog(rows) {
    if (!roomCode || !rows || rows.length === 0) return;
    const existing = getSessionResponseLog();
    const merged = existing.concat(rows);
    try {
      localStorage.setItem(RESPONSE_LOG_PREFIX + roomCode, JSON.stringify(merged));
    } catch (e) {}
    updateSheetsBadge();
  }

  function buildRowsForCurrentQuestion(q) {
    const subsObj = (session && session.submissions) || {};
    const teamsObj = (session && session.teams) || {};
    const studentsObj = (session && session.students) || {};
    const plainOfficial = window.ReindeerSheets
      ? ReindeerSheets.stripMathToPlain(q.answerDisplay)
      : q.answerDisplay;

    return Object.keys(subsObj)
      .map((studentId) => {
        const sub = subsObj[studentId];
        const stRec = studentsObj[studentId] || null;
        const displayName = (stRec && stRec.name) || sub.studentName || 'Student';
        const teamId = (stRec && stRec.teamId) || sub.teamId || '';
        const teamName = (teamsObj[teamId] && teamsObj[teamId].name) || 'Unassigned';
        const autoCorrect = ReindeerGrading.gradeSubmission(q, sub);
        const isCorrect =
          typeof sub.manualOverride === 'boolean' ? sub.manualOverride : autoCorrect;

        return {
          timestamp: new Date(sub.submittedAt || Date.now()).toISOString(),
          roomCode: roomCode || '',
          category: q.categoryName,
          points: q.points,
          questionId: q.id,
          studentName: displayName,
          teamName,
          studentAnswer: ReindeerGrading.formatSubmissionDisplay(q, sub),
          officialAnswer: plainOfficial,
          status: isCorrect ? 'Correct' : 'Incorrect',
          score: isCorrect ? 1 : 0
        };
      })
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  function buildSessionSummaryRows() {
    const log = getSessionResponseLog();
    const teamsObj = (session && session.teams) || {};
    const students = getStudentsArray(session);
    const byStudent = {};

    // Seed with all connected/rostered students
    students.forEach((st) => {
      const t = st.teamId && teamsObj[st.teamId];
      byStudent[st.name] = {
        studentName: st.name,
        teamName: t ? t.name : 'Unassigned',
        teamScore: t ? Number(t.score || 0) : 0,
        attempted: 0,
        correct: 0
      };
    });

    // Tally recorded responses
    log.forEach((r) => {
      const key = r.studentName || 'Student';
      if (!byStudent[key]) {
        const matchedTeam = Object.values(teamsObj).find((t) => t.name === r.teamName);
        byStudent[key] = {
          studentName: key,
          teamName: r.teamName || 'Unassigned',
          teamScore: matchedTeam ? Number(matchedTeam.score || 0) : 0,
          attempted: 0,
          correct: 0
        };
      }
      byStudent[key].attempted += 1;
      if (r.status === 'Correct' || Number(r.score) === 1) {
        byStudent[key].correct += 1;
      }
    });

    return Object.values(byStudent).map((row) => ({
      studentName: row.studentName,
      teamName: row.teamName,
      attempted: row.attempted,
      correct: row.correct,
      accuracy: row.attempted > 0 ? Math.round((row.correct / row.attempted) * 100) : 0,
      teamScore: row.teamScore
    }));
  }

  function updateSheetsBadge() {
    if (!window.ReindeerSheets) return;
    const connected = ReindeerSheets.isConnected();
    const count = getSessionResponseLog().length;
    el.sheetsStatusBtn.classList.toggle('live', connected);
    el.sheetsStatusBtn.textContent = connected ? '📊 Sheets: Connected' : '📊 Google Sheets';
    el.sheetsModeText.textContent = connected
      ? '✅ Connected to Google Apps Script Web App'
      : 'Not connected yet (CSV backup still available)';
    el.sheetsLoggedCount.textContent = String(count);
  }

  async function returnToBoard(markUsed) {
    if (!session || !session.activeQuestionId) return;
    const qId = session.activeQuestionId;
    const q = ReindeerQuestions.getById(qId);

    // Record & optionally auto-log student responses when marking the question done
    if (markUsed && q && session.submissions && Object.keys(session.submissions).length > 0) {
      const rows = buildRowsForCurrentQuestion(q);
      appendSessionResponseLog(rows);
      if (window.ReindeerSheets && ReindeerSheets.isConnected() && ReindeerSheets.isAutoLogEnabled()) {
        const res = await ReindeerSheets.logQuestionResponses(rows);
        if (res.ok) {
          ReindeerUI.showToast(`📊 Logged ${rows.length} student response(s) to Google Sheets!`);
        } else {
          ReindeerUI.showToast('⚠️ Could not reach Google Sheets (saved in CSV backup).');
        }
      }
    }

    const updates = {
      activeQuestionId: null,
      gradesRevealed: false,
      solutionRevealed: false,
      submissions: {}
    };
    if (markUsed) {
      await ReindeerSync.setPath(roomCode, `usedTiles/${qId}`, true);
    }
    await ReindeerSync.updatePath(roomCode, '', updates);
  }

  // ---------- Manage Teams & Students Modal ----------
  function renderManageTeamsModal() {
    const teams = getTeamsArray(session);
    const students = getStudentsArray(session);

    el.teamCountLabel.textContent = String(teams.length);
    el.addTeamBtn.disabled = teams.length >= MAX_TEAMS;

    // Avoid interrupting teacher while actively typing in team name/score inputs
    const activeEl = document.activeElement;
    const isEditingTeamField = activeEl && el.manageTeamsList.contains(activeEl);
    if (!isEditingTeamField) {
      el.manageTeamsList.innerHTML = teams
        .map((team) => {
          return `
            <div class="manage-team-row">
              <input
                type="text"
                class="input"
                value="${ReindeerUI.escapeHtml(team.name)}"
                data-edit-team-name="${team.id}"
                placeholder="Team name"
              />
              <input
                type="number"
                step="50"
                class="input"
                value="${Number(team.score || 0)}"
                data-edit-team-score="${team.id}"
                title="Team Score"
              />
              <button
                type="button"
                class="btn btn-crimson btn-sm"
                data-delete-team="${team.id}"
                ${teams.length <= 1 ? 'disabled' : ''}
                title="Remove team"
              >
                Remove
              </button>
            </div>
          `;
        })
        .join('');
    }

    // Populate manual student team dropdown
    const prevSelected = el.manualStudentTeam.value;
    el.manualStudentTeam.innerHTML = teams
      .map((t) => `<option value="${t.id}">${ReindeerUI.escapeHtml(t.name)}</option>`)
      .join('');
    if (prevSelected && teams.some((t) => t.id === prevSelected)) {
      el.manualStudentTeam.value = prevSelected;
    }

    // Roster list
    if (students.length === 0) {
      el.manageRosterList.innerHTML =
        '<div class="small muted">No students have joined yet. Share code <strong>' +
        ReindeerUI.escapeHtml(roomCode) +
        '</strong> or add a student manually above!</div>';
      return;
    }

    el.manageRosterList.innerHTML = students
      .map((st) => {
        const options =
          `<option value="">— Unassigned —</option>` +
          teams
            .map(
              (t) =>
                `<option value="${t.id}" ${st.teamId === t.id ? 'selected' : ''}>${ReindeerUI.escapeHtml(t.name)}</option>`
            )
            .join('');

        return `
          <div class="roster-row">
            <div>
              <strong>${ReindeerUI.escapeHtml(st.name)}</strong>
              ${st.manual ? '<span class="small muted"> (added by teacher)</span>' : ''}
            </div>
            <select class="select" data-assign-student-team="${st.id}">
              ${options}
            </select>
            <button type="button" class="btn btn-outline btn-sm" data-remove-student="${st.id}">
              ✕
            </button>
          </div>
        `;
      })
      .join('');
  }

  async function addTeam() {
    const teams = getTeamsArray(session);
    if (teams.length >= MAX_TEAMS) return;
    const nextIdx = teams.length;
    const newId = 'team_' + Date.now().toString(36);
    const defaultName = DEFAULT_TEAM_NAMES[nextIdx] || `Team ${nextIdx + 1}`;
    await ReindeerSync.setPath(roomCode, `teams/${newId}`, {
      name: defaultName,
      score: 0,
      order: nextIdx
    });
  }

  async function deleteTeam(teamId) {
    const teams = getTeamsArray(session);
    if (teams.length <= 1) return;
    await ReindeerSync.setPath(roomCode, `teams/${teamId}`, null);
    // Clear teamId on students who belonged to that team
    const students = getStudentsArray(session);
    for (const st of students) {
      if (st.teamId === teamId) {
        await ReindeerSync.setPath(roomCode, `students/${st.id}/teamId`, '');
      }
    }
  }

  // ---------- Reindeer Games Challenge Modal + Blind 5s Timer ----------
  function openChallengeModal() {
    const q = session && session.activeQuestionId ? ReindeerQuestions.getById(session.activeQuestionId) : null;
    if (!q || !q.reindeerChallenge) return;

    const ch = q.reindeerChallenge;
    el.cmTitle.textContent = `${ch.icon || '🦌'} REINDEER GAMES CHALLENGE!`;
    el.cmSubtitle.textContent = `${ch.name} (${q.categoryName} — ${q.points} pts)`;
    el.cmRule.textContent = ch.rule;

    el.blindTimerSection.classList.toggle('hidden', !ch.hasBlindTimer);
    renderChallengeAwardGrid();
    el.challengeModal.classList.remove('hidden');
  }

  function renderChallengeAwardGrid() {
    const q = session && session.activeQuestionId ? ReindeerQuestions.getById(session.activeQuestionId) : null;
    if (!q) return;

    const bonusPts = q.points * challengeMultiplier;
    el.mult1xBtn.classList.toggle('active', challengeMultiplier === 1);
    el.mult2xBtn.classList.toggle('active', challengeMultiplier === 2);
    el.cmActivePointsPill.textContent = `${bonusPts} PTS (${challengeMultiplier}×)`;

    const teams = getTeamsArray(session);
    el.cmAwardGrid.innerHTML = teams
      .map((team) => {
        return `
          <div class="award-team-item">
            <div class="award-team-top">
              <span>${ReindeerUI.escapeHtml(team.name)}</span>
              <span class="award-team-score">${Number(team.score || 0)}</span>
            </div>
            <div class="award-btn-row">
              <button type="button" class="btn btn-green btn-sm" data-quick-score="${team.id}" data-delta="${bonusPts}">
                +${bonusPts}
              </button>
              <button type="button" class="btn btn-crimson btn-sm" data-quick-score="${team.id}" data-delta="${-bonusPts}">
                −${bonusPts}
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function resetBlindTimer() {
    timerRunning = false;
    if (timerRaf) cancelAnimationFrame(timerRaf);
    timerRaf = null;
    el.timerReadout.classList.remove('hidden-phase');
    el.timerReadout.textContent = '0.00s';
    el.timerResultBadge.classList.add('hidden');
    el.timerStartStopBtn.textContent = '▶ START TIMER (Space)';
    el.timerStartStopBtn.classList.add('btn-green');
    el.timerStartStopBtn.classList.remove('btn-crimson');
    renderTimerHistory();
  }

  function tickBlindTimer() {
    if (!timerRunning) return;
    const elapsed = (performance.now() - timerStartPerf) / 1000;
    if (elapsed < 1.5) {
      el.timerReadout.classList.remove('hidden-phase');
      el.timerReadout.textContent = elapsed.toFixed(2) + 's';
    } else {
      el.timerReadout.classList.add('hidden-phase');
      el.timerReadout.textContent = '🙈 HIDDEN — STOP AT 5.00s!';
    }
    timerRaf = requestAnimationFrame(tickBlindTimer);
  }

  function toggleBlindTimer() {
    if (!timerRunning) {
      timerRunning = true;
      timerStartPerf = performance.now();
      el.timerResultBadge.classList.add('hidden');
      el.timerStartStopBtn.textContent = '⏹ STOP TIMER (Space)';
      el.timerStartStopBtn.classList.remove('btn-green');
      el.timerStartStopBtn.classList.add('btn-crimson');
      tickBlindTimer();
    } else {
      timerRunning = false;
      if (timerRaf) cancelAnimationFrame(timerRaf);
      const elapsed = (performance.now() - timerStartPerf) / 1000;
      const diff = Math.abs(elapsed - 5.0);
      el.timerReadout.classList.remove('hidden-phase');
      el.timerReadout.textContent = elapsed.toFixed(2) + 's';
      el.timerResultBadge.textContent =
        diff < 0.005
          ? '🎯 EXACT 5.00s! INCREDIBLE!'
          : `Off from 5.00s by ${diff.toFixed(2)}s`;
      el.timerResultBadge.classList.remove('hidden');

      el.timerStartStopBtn.textContent = '▶ START AGAIN (Space)';
      el.timerStartStopBtn.classList.add('btn-green');
      el.timerStartStopBtn.classList.remove('btn-crimson');

      timerAttempts.push({ time: elapsed, diff });
      renderTimerHistory();
    }
  }

  function renderTimerHistory() {
    if (timerAttempts.length === 0) {
      el.timerHistory.innerHTML = '';
      return;
    }
    const bestDiff = Math.min(...timerAttempts.map((a) => a.diff));
    el.timerHistory.innerHTML = timerAttempts
      .map((a, idx) => {
        const isBest = Math.abs(a.diff - bestDiff) < 0.0001;
        return `
          <span class="timer-attempt-pill ${isBest ? 'best' : ''}">
            ${isBest ? '🏆 ' : ''}#${idx + 1}: ${a.time.toFixed(2)}s (±${a.diff.toFixed(2)}s)
          </span>
        `;
      })
      .join('');
  }

  // ---------- Firebase Setup Modal ----------
  function parseLooseFirebaseConfig(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) throw new Error('Please paste your Firebase config first.');
    // Try strict JSON first
    try {
      return JSON.parse(trimmed);
    } catch (e) {}

    // Support JS object snippet copied straight from Firebase console (e.g. const firebaseConfig = { apiKey: "...", ... };)
    const objMatch = trimmed.match(/\{[\s\S]*\}/);
    if (!objMatch) throw new Error('Could not find a { ... } config object.');
    const jsonLike = objMatch[0]
      .replace(/([{,]\s*)(['"]?)([a-zA-Z0-9_]+)\2\s*:/g, '$1"$3":')
      .replace(/'/g, '"')
      .replace(/,\s*}/g, '}');
    return JSON.parse(jsonLike);
  }

  function updateSyncBadge() {
    const m = ReindeerSync.getMode();
    if (m === 'firebase') {
      el.syncStatusBtn.textContent = '🔥 Firebase Live';
      el.syncStatusBtn.classList.add('live');
      el.syncStatusBtn.classList.remove('demo');
      el.fbModeText.textContent = '🔥 Firebase Live (Realtime Database)';
    } else {
      el.syncStatusBtn.textContent = '💻 Local Demo Mode';
      el.syncStatusBtn.classList.add('demo');
      el.syncStatusBtn.classList.remove('live');
      el.fbModeText.textContent = '💻 Local Demo Mode (Same-Browser Testing)';
    }
  }

  // ---------- Event Listeners ----------
  function wireEvents() {
    // Copy join code on click
    el.roomBadge.addEventListener('click', () => {
      if (!roomCode) return;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(roomCode).catch(() => {});
      }
      ReindeerUI.showToast(`📋 Join code ${roomCode} copied!`);
    });

    // Projector-safe mode toggle
    el.projectorSafeBtn.addEventListener('click', () => {
      projectorSafeMode = !projectorSafeMode;
      el.projectorSafeBtn.textContent = projectorSafeMode
        ? '🔒 Projector-Safe: ON'
        : '🔓 Projector-Safe: OFF';
      el.projectorSafeBtn.classList.toggle('btn-toggle-active', projectorSafeMode);
      el.teacherKeySecret.classList.toggle('unblurred', !projectorSafeMode);
      el.togglePeekBlurBtn.textContent = projectorSafeMode ? '👁️ Unblur Peek' : '🙈 Blur Answer';
    });
    el.projectorSafeBtn.classList.add('btn-toggle-active');

    // Toggle blur inside teacher key drawer
    el.togglePeekBlurBtn.addEventListener('click', () => {
      const isUnblurred = el.teacherKeySecret.classList.toggle('unblurred');
      el.togglePeekBlurBtn.textContent = isUnblurred ? '🙈 Re-Blur Answer' : '👁️ Unblur Peek';
    });

    // Click blurred secret directly to toggle
    el.teacherKeySecret.addEventListener('click', () => {
      const isUnblurred = el.teacherKeySecret.classList.toggle('unblurred');
      el.togglePeekBlurBtn.textContent = isUnblurred ? '🙈 Re-Blur Answer' : '👁️ Unblur Peek';
    });

    // New Session (reset board, reset scores to 0, generate new join code)
    el.newSessionBtn.addEventListener('click', async () => {
      const ok = window.confirm(
        'Start a NEW session?\n\n• Generates a brand new Join Code\n• Resets all team scores to 0\n• Unlocks all 25 Jeopardy questions\n• Clears previous student submissions'
      );
      if (!ok) return;
      await startNewSession(true);
    });

    // Board tile click
    el.jeopardyGrid.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.jeopardy-tile');
      if (!btn) return;
      const qId = btn.getAttribute('data-question-id');
      if (qId) openQuestion(qId);
    });

    // Quick score buttons (Scoreboard, Question Award Panel, Challenge Modal)
    document.addEventListener('click', (ev) => {
      const scoreBtn = ev.target.closest('[data-quick-score]');
      if (scoreBtn) {
        const teamId = scoreBtn.getAttribute('data-quick-score');
        const delta = parseInt(scoreBtn.getAttribute('data-delta'), 10);
        if (teamId && !isNaN(delta)) {
          adjustTeamScore(teamId, delta);
        }
        return;
      }

      // Submission grade override
      const ovBtn = ev.target.closest('[data-override-student]');
      if (ovBtn) {
        const stId = ovBtn.getAttribute('data-override-student');
        const nextVal = ovBtn.getAttribute('data-next-correct') === 'true';
        ReindeerSync.setPath(roomCode, `submissions/${stId}/manualOverride`, nextVal);
        return;
      }

      // Close modal buttons
      const closeBtn = ev.target.closest('[data-close-modal]');
      if (closeBtn) {
        const modalId = closeBtn.getAttribute('data-close-modal');
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.add('hidden');
      }
    });

    // Button 1: Reveal & Grade Student Answers
    el.revealGradesBtn.addEventListener('click', async () => {
      const next = !Boolean(session && session.gradesRevealed);
      await ReindeerSync.setPath(roomCode, 'gradesRevealed', next);
    });

    // Button 2: Reveal Official Solution to Class
    el.revealSolutionBtn.addEventListener('click', async () => {
      await ReindeerSync.setPath(roomCode, 'solutionRevealed', true);
      ReindeerUI.showToast('📢 Official solution revealed on all student screens!');
    });

    // Back to board
    el.backToBoardBtn.addEventListener('click', () => returnToBoard(true));
    el.returnUnlockBtn.addEventListener('click', () => returnToBoard(false));

    // Teams Modal
    el.manageTeamsBtn.addEventListener('click', () => {
      renderManageTeamsModal();
      el.teamsModal.classList.remove('hidden');
    });

    el.addTeamBtn.addEventListener('click', addTeam);

    el.manageTeamsList.addEventListener('change', async (ev) => {
      const nameInput = ev.target.closest('[data-edit-team-name]');
      if (nameInput) {
        const teamId = nameInput.getAttribute('data-edit-team-name');
        const val = nameInput.value.trim() || 'Team';
        await ReindeerSync.setPath(roomCode, `teams/${teamId}/name`, val);
        return;
      }
      const scoreInput = ev.target.closest('[data-edit-team-score]');
      if (scoreInput) {
        const teamId = scoreInput.getAttribute('data-edit-team-score');
        const val = parseInt(scoreInput.value, 10) || 0;
        await ReindeerSync.setPath(roomCode, `teams/${teamId}/score`, val);
      }
    });

    el.manageTeamsList.addEventListener('click', (ev) => {
      const delBtn = ev.target.closest('[data-delete-team]');
      if (delBtn) {
        deleteTeam(delBtn.getAttribute('data-delete-team'));
      }
    });

    el.manualAddStudentForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const name = el.manualStudentName.value.trim();
      const teamId = el.manualStudentTeam.value || '';
      if (!name) return;
      const stId = 'st_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
      await ReindeerSync.setPath(roomCode, `students/${stId}`, {
        name,
        teamId,
        manual: true,
        joinedAt: Date.now()
      });
      el.manualStudentName.value = '';
      ReindeerUI.showToast(`👤 Added ${name} to roster!`);
    });

    el.manageRosterList.addEventListener('change', async (ev) => {
      const sel = ev.target.closest('[data-assign-student-team]');
      if (!sel) return;
      const stId = sel.getAttribute('data-assign-student-team');
      await ReindeerSync.setPath(roomCode, `students/${stId}/teamId`, sel.value);
    });

    el.manageRosterList.addEventListener('click', async (ev) => {
      const rmBtn = ev.target.closest('[data-remove-student]');
      if (!rmBtn) return;
      const stId = rmBtn.getAttribute('data-remove-student');
      await ReindeerSync.setPath(roomCode, `students/${stId}`, null);
    });

    // Challenge Modal & Blind Timer
    el.openChallengeModalBtn.addEventListener('click', openChallengeModal);
    el.mult1xBtn.addEventListener('click', () => {
      challengeMultiplier = 1;
      renderChallengeAwardGrid();
    });
    el.mult2xBtn.addEventListener('click', () => {
      challengeMultiplier = 2;
      renderChallengeAwardGrid();
    });

    el.timerStartStopBtn.addEventListener('click', toggleBlindTimer);
    el.timerResetBtn.addEventListener('click', resetBlindTimer);
    el.timerClearHistoryBtn.addEventListener('click', () => {
      timerAttempts = [];
      renderTimerHistory();
    });

    // Spacebar shortcut for Blind 5-Second Timer when Challenge Modal is open
    document.addEventListener('keydown', (ev) => {
      if (
        ev.code === 'Space' &&
        !el.challengeModal.classList.contains('hidden') &&
        !el.blindTimerSection.classList.contains('hidden') &&
        document.activeElement.tagName !== 'INPUT' &&
        document.activeElement.tagName !== 'TEXTAREA'
      ) {
        ev.preventDefault();
        toggleBlindTimer();
      }
    });

    // Firebase Modal
    el.syncStatusBtn.addEventListener('click', () => {
      const activeCfg = ReindeerSync.getActiveConfig();
      if (activeCfg) {
        el.fbConfigInput.value = JSON.stringify(activeCfg, null, 2);
      }
      el.firebaseModal.classList.remove('hidden');
    });

    el.fbSaveBtn.addEventListener('click', () => {
      try {
        const cfg = parseLooseFirebaseConfig(el.fbConfigInput.value);
        ReindeerSync.saveConfigOverride(cfg);
        window.location.reload();
      } catch (err) {
        alert('Invalid Firebase config: ' + err.message);
      }
    });

    el.fbCopyFileBtn.addEventListener('click', () => {
      try {
        const cfg = parseLooseFirebaseConfig(el.fbConfigInput.value);
        const content = `window.REINDEER_FIREBASE_CONFIG = ${JSON.stringify(cfg, null, 2)};\n`;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(content).catch(() => {});
        }
        ReindeerUI.showToast('📋 Copied firebase-config.js contents!');
      } catch (err) {
        alert('Paste a valid Firebase config first: ' + err.message);
      }
    });

    el.fbResetDemoBtn.addEventListener('click', () => {
      ReindeerSync.clearConfigOverride();
      window.location.reload();
    });

    // Google Sheets Modal
    el.sheetsStatusBtn.addEventListener('click', () => {
      if (window.ReindeerSheets) {
        el.sheetsUrlInput.value = ReindeerSheets.getWebhookUrl();
        el.sheetsAutologToggle.checked = ReindeerSheets.isAutoLogEnabled();
        updateSheetsBadge();
      }
      el.sheetsModal.classList.remove('hidden');
    });

    el.sheetsSaveBtn.addEventListener('click', () => {
      if (!window.ReindeerSheets) return;
      ReindeerSheets.saveWebhookUrl(el.sheetsUrlInput.value);
      ReindeerSheets.setAutoLogEnabled(el.sheetsAutologToggle.checked);
      updateSheetsBadge();
      ReindeerUI.showToast(
        ReindeerSheets.isConnected()
          ? '📊 Google Sheets URL saved!'
          : 'Google Sheets URL cleared.'
      );
    });

    el.sheetsAutologToggle.addEventListener('change', () => {
      if (window.ReindeerSheets) {
        ReindeerSheets.setAutoLogEnabled(el.sheetsAutologToggle.checked);
      }
    });

    el.sheetsTestBtn.addEventListener('click', async () => {
      if (!window.ReindeerSheets) return;
      ReindeerSheets.saveWebhookUrl(el.sheetsUrlInput.value);
      updateSheetsBadge();
      if (!ReindeerSheets.isConnected()) {
        alert('Please paste your Google Apps Script Web App URL (ending in /exec) first.');
        return;
      }
      el.sheetsTestBtn.disabled = true;
      try {
        const res = await ReindeerSheets.sendTestRow(roomCode);
        if (res.ok) {
          ReindeerUI.showToast('🧪 Test row sent! Check the "Responses" tab in your Google Sheet.');
        } else {
          alert('Failed to send test row: ' + (res.reason || 'Unknown error'));
        }
      } finally {
        el.sheetsTestBtn.disabled = false;
      }
    });

    el.sheetsSummaryBtn.addEventListener('click', async () => {
      if (!window.ReindeerSheets) return;
      ReindeerSheets.saveWebhookUrl(el.sheetsUrlInput.value);
      updateSheetsBadge();
      if (!ReindeerSheets.isConnected()) {
        alert('Please paste your Google Apps Script Web App URL first.');
        return;
      }
      const summaryRows = buildSessionSummaryRows();
      if (summaryRows.length === 0) {
        alert('No student data recorded yet in this session.');
        return;
      }
      el.sheetsSummaryBtn.disabled = true;
      try {
        const res = await ReindeerSheets.logSessionSummary(roomCode, summaryRows);
        if (res.ok) {
          ReindeerUI.showToast(`📤 Sent summary for ${summaryRows.length} student(s) to "Session Summary" tab!`);
        } else {
          alert('Failed to send summary: ' + (res.reason || 'Unknown error'));
        }
      } finally {
        el.sheetsSummaryBtn.disabled = false;
      }
    });

    el.sheetsCsvBtn.addEventListener('click', () => {
      if (!window.ReindeerSheets) return;
      const rows = getSessionResponseLog();
      if (rows.length === 0) {
        alert('No completed question responses recorded yet in this session.');
        return;
      }
      ReindeerSheets.downloadCsv(roomCode, rows);
      ReindeerUI.showToast(`⬇️ Downloaded CSV with ${rows.length} response(s)!`);
    });

    el.sheetsCopyConfigBtn.addEventListener('click', () => {
      const fbCfg = ReindeerSync.getActiveConfig() || {
        apiKey: '',
        authDomain: '',
        databaseURL: '',
        projectId: '',
        storageBucket: '',
        messagingSenderId: '',
        appId: ''
      };
      const sheetsUrl = (el.sheetsUrlInput.value || '').trim();
      const spreadsheetUrl =
        (window.REINDEER_CONFIG && window.REINDEER_CONFIG.googleSpreadsheetUrl) || '';
      const autoLog = el.sheetsAutologToggle.checked;
      const snippet = `window.REINDEER_CONFIG = ${JSON.stringify(
        {
          firebaseConfig: fbCfg,
          googleSheetsWebhookUrl: sheetsUrl,
          googleSpreadsheetUrl: spreadsheetUrl,
          autoLogToSheets: autoLog
        },
        null,
        2
      )};\n`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(snippet).catch(() => {});
      }
      ReindeerUI.showToast('📋 Copied full config.js (Firebase + Google Sheets)!');
    });
  }

  // ---------- Init ----------
  async function boot() {
    ReindeerUI.initSnow('snow-toggle-btn');
    ReindeerSync.init();
    updateSyncBadge();
    updateSheetsBadge();
    wireEvents();

    // Resume last session if it still exists, otherwise create a fresh one
    const savedCode = localStorage.getItem(LAST_CODE_KEY);
    if (savedCode) {
      try {
        const existing = await ReindeerSync.getSession(savedCode);
        if (existing && existing.teams) {
          bindToSession(savedCode);
          return;
        }
      } catch (e) {
        console.warn('Could not resume previous session, starting fresh:', e);
      }
    }
    await startNewSession(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
