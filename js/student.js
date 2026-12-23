/**
 * Student Live Join & Play Controller
 * Connects via Room Code, receives live pushed questions, submits structured answers,
 * and shows neutral/graded/solution states strictly controlled by the teacher.
 */

(function () {
  const SESSION_STORE_KEY = 'reindeer_student_identity_v1';

  let roomCode = null;
  let studentId = null;
  let studentName = '';
  let session = null;
  let unsubscribe = null;
  let currentRenderedQuestionId = null;
  let selectedYesNo = '';

  const el = {
    studentRoomBadge: document.getElementById('student-room-badge'),
    studentRoomCode: document.getElementById('student-room-code'),
    leaveRoomBtn: document.getElementById('leave-room-btn'),

    joinView: document.getElementById('join-view'),
    joinForm: document.getElementById('join-form'),
    joinCodeInput: document.getElementById('join-code-input'),
    studentNameInput: document.getElementById('student-name-input'),
    teamSelectGroup: document.getElementById('team-select-group'),
    studentTeamSelect: document.getElementById('student-team-select'),
    joinError: document.getElementById('join-error'),
    joinSubmitBtn: document.getElementById('join-submit-btn'),
    studentModeHint: document.getElementById('student-mode-hint'),

    lobbyView: document.getElementById('lobby-view'),
    lobbyStudentName: document.getElementById('lobby-student-name'),
    lobbyTeamBadge: document.getElementById('lobby-team-badge'),
    studentScoreboard: document.getElementById('student-scoreboard'),

    questionView: document.getElementById('student-question-view'),
    sqCategory: document.getElementById('sq-category'),
    sqPoints: document.getElementById('sq-points'),
    sqChallengeBanner: document.getElementById('sq-challenge-banner'),
    sqChIcon: document.getElementById('sq-ch-icon'),
    sqChName: document.getElementById('sq-ch-name'),
    sqChRule: document.getElementById('sq-ch-rule'),
    sqPromptBox: document.getElementById('sq-prompt-box'),
    studentStatusCard: document.getElementById('student-status-card'),
    studentAnswerForm: document.getElementById('student-answer-form'),
    sqInputArea: document.getElementById('sq-input-area'),
    sqFormatTip: document.getElementById('sq-format-tip'),
    sqSubmitBtn: document.getElementById('sq-submit-btn'),
    sqOfficialSolution: document.getElementById('sq-official-solution'),
    sqOfficialAnswer: document.getElementById('sq-official-answer'),
    sqOfficialSteps: document.getElementById('sq-official-steps')
  };

  function getTeamsArray(sess) {
    if (!sess || !sess.teams) return [];
    return Object.keys(sess.teams)
      .map((id) => ({ id, ...sess.teams[id] }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function showJoinError(msg) {
    if (!msg) {
      el.joinError.classList.add('hidden');
      el.joinError.textContent = '';
    } else {
      el.joinError.textContent = msg;
      el.joinError.classList.remove('hidden');
    }
  }

  async function lookupTeamsForCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (code.length < 3) {
      el.teamSelectGroup.classList.add('hidden');
      return null;
    }
    try {
      const data = await ReindeerSync.getSession(code);
      if (data && data.teams) {
        const teams = getTeamsArray(data);
        el.studentTeamSelect.innerHTML =
          `<option value="">Let teacher assign my team</option>` +
          teams
            .map((t) => `<option value="${t.id}">${ReindeerUI.escapeHtml(t.name)}</option>`)
            .join('');
        el.teamSelectGroup.classList.remove('hidden');
        showJoinError('');
        return data;
      } else {
        el.teamSelectGroup.classList.add('hidden');
        return null;
      }
    } catch (e) {
      return null;
    }
  }

  async function joinRoom(code, name, chosenTeamId) {
    const upper = code.trim().toUpperCase();
    const data = await ReindeerSync.getSession(upper);
    if (!data || !data.teams) {
      showJoinError(`Room code "${upper}" was not found. Double-check the code on your teacher's board!`);
      return;
    }

    const stId = 'st_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    roomCode = upper;
    studentId = stId;
    studentName = name.trim();

    await ReindeerSync.setPath(roomCode, `students/${studentId}`, {
      name: studentName,
      teamId: chosenTeamId || '',
      joinedAt: Date.now()
    });

    try {
      sessionStorage.setItem(
        SESSION_STORE_KEY,
        JSON.stringify({ roomCode, studentId, studentName })
      );
    } catch (e) {}

    enterConnectedState();
  }

  function enterConnectedState() {
    el.joinView.classList.add('hidden');
    el.studentRoomBadge.classList.remove('hidden');
    el.leaveRoomBtn.classList.remove('hidden');
    el.studentRoomCode.textContent = roomCode;
    currentRenderedQuestionId = null;

    if (unsubscribe) unsubscribe();
    unsubscribe = ReindeerSync.subscribeSession(roomCode, (data) => {
      if (!data) {
        ReindeerUI.showToast('Session ended or reset by teacher.');
        leaveRoom();
        return;
      }
      session = data;
      renderStudentView();
    });
  }

  function leaveRoom() {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
    roomCode = null;
    studentId = null;
    session = null;
    currentRenderedQuestionId = null;
    try {
      sessionStorage.removeItem(SESSION_STORE_KEY);
    } catch (e) {}

    el.studentRoomBadge.classList.add('hidden');
    el.leaveRoomBtn.classList.add('hidden');
    el.lobbyView.classList.add('hidden');
    el.questionView.classList.add('hidden');
    el.joinView.classList.remove('hidden');
  }

  function renderStudentView() {
    if (!session) return;

    const myRecord = (session.students && session.students[studentId]) || null;
    const myTeamId = myRecord ? myRecord.teamId : '';
    const myTeamName =
      myTeamId && session.teams && session.teams[myTeamId]
        ? session.teams[myTeamId].name
        : 'Unassigned';

    el.lobbyStudentName.textContent = (myRecord && myRecord.name) || studentName;
    el.lobbyTeamBadge.textContent = myTeamName;

    if (!session.activeQuestionId) {
      el.questionView.classList.add('hidden');
      el.lobbyView.classList.remove('hidden');
      currentRenderedQuestionId = null;
      renderScoreboard();
      return;
    }

    const q = ReindeerQuestions.getById(session.activeQuestionId);
    if (!q) return;

    el.lobbyView.classList.add('hidden');
    el.questionView.classList.remove('hidden');

    // Render static question layout once per new question
    if (currentRenderedQuestionId !== q.id) {
      currentRenderedQuestionId = q.id;
      selectedYesNo = '';

      el.sqCategory.textContent = q.categoryName;
      el.sqPoints.textContent = `${q.points} PTS`;

      if (q.reindeerChallenge) {
        el.sqChallengeBanner.classList.remove('hidden');
        el.sqChIcon.textContent = q.reindeerChallenge.icon || '🦌';
        el.sqChName.textContent = q.reindeerChallenge.name;
        el.sqChRule.textContent = q.reindeerChallenge.rule;
      } else {
        el.sqChallengeBanner.classList.add('hidden');
      }

      el.sqPromptBox.innerHTML = `<div>${q.prompt}</div>${q.extraHtml || ''}`;
      ReindeerUI.renderMath(el.sqPromptBox);

      renderInputControls(q);

      el.sqOfficialAnswer.innerHTML = `Official Answer: ${q.answerDisplay}`;
      el.sqOfficialSteps.innerHTML = q.solution;
      ReindeerUI.renderMath(el.sqOfficialSolution);
    }

    // Update submission / grade / official solution state
    const mySub = session.submissions && session.submissions[studentId];
    const gradesRevealed = Boolean(session.gradesRevealed);
    const solutionRevealed = Boolean(session.solutionRevealed);

    // Status Card
    if (mySub) {
      el.studentStatusCard.classList.remove('hidden', 'correct', 'wrong');
      if (!gradesRevealed) {
        el.studentStatusCard.innerHTML =
          `📩 <strong>Answer Submitted!</strong> Waiting for your teacher to check answers...` +
          `<div class="small muted mt-1">Your response: <code>${ReindeerUI.escapeHtml(
            ReindeerGrading.formatSubmissionDisplay(q, mySub)
          )}</code></div>`;
      } else {
        const autoOk = ReindeerGrading.gradeSubmission(q, mySub);
        const isCorrect =
          typeof mySub.manualOverride === 'boolean' ? mySub.manualOverride : autoOk;
        el.studentStatusCard.classList.add(isCorrect ? 'correct' : 'wrong');
        el.studentStatusCard.innerHTML = isCorrect
          ? `✅ <strong>Correct! Nice job!</strong><div class="small mt-1">Your answer: <code>${ReindeerUI.escapeHtml(
              ReindeerGrading.formatSubmissionDisplay(q, mySub)
            )}</code></div>`
          : `❌ <strong>Not quite this time!</strong><div class="small mt-1">Your answer: <code>${ReindeerUI.escapeHtml(
              ReindeerGrading.formatSubmissionDisplay(q, mySub)
            )}</code></div>`;
      }
    } else if (gradesRevealed) {
      el.studentStatusCard.classList.remove('hidden', 'correct', 'wrong');
      el.studentStatusCard.innerHTML = `⏰ Answers are being reviewed by your teacher.`;
    } else {
      el.studentStatusCard.classList.add('hidden');
    }

    // Lock answer form once grades or official solution are revealed
    const locked = gradesRevealed || solutionRevealed;
    el.studentAnswerForm.classList.toggle('hidden', locked);
    if (!locked) {
      el.sqSubmitBtn.textContent = mySub ? '✏️ Update Submitted Answer' : '🚀 Submit Answer';
    }

    // Official Solution Box (Button 2)
    el.sqOfficialSolution.classList.toggle('hidden', !solutionRevealed);
  }

  function renderInputControls(q) {
    const g = q.grading;
    if (g.type === 'mean_sd') {
      el.sqFormatTip.textContent = `Enter both Mean (μ) and Standard Deviation (σ)${g.unitHint ? ' in ' + g.unitHint : ''}. Round to 2 decimal places if needed.`;
      el.sqInputArea.innerHTML = `
        <div class="two-col-inputs">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="ans-mean">Mean (μ)</label>
            <input type="text" id="ans-mean" class="input" placeholder="Enter mean" autocomplete="off" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="ans-sd">Standard Deviation (σ)</label>
            <input type="text" id="ans-sd" class="input" placeholder="Enter standard deviation" autocomplete="off" required />
          </div>
        </div>
      `;
    } else if (g.type === 'yes_no_justify') {
      el.sqFormatTip.textContent = 'Select Yes or No and briefly show your math.';
      el.sqInputArea.innerHTML = `
        <div class="form-group" style="margin-bottom:8px;">
          <label class="form-label">Are the two events independent?</label>
          <div class="yes-no-group">
            <button type="button" class="yes-no-btn" data-yn="yes">✅ Yes, Independent</button>
            <button type="button" class="yes-no-btn" data-yn="no">❌ No, Not Independent</button>
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="ans-justify">Math Justification</label>
          <input type="text" id="ans-justify" class="input" placeholder="Show the math that justifies your choice" autocomplete="off" />
        </div>
      `;
    } else {
      el.sqFormatTip.textContent =
        g.type === 'probability'
          ? 'Enter a decimal, percentage, or fraction (round decimals to 4 places if needed).'
          : `Enter your numeric answer${g.unitHint ? ' in ' + g.unitHint : ''} (round to 2 decimal places if needed).`;
      const placeholder =
        g.type === 'probability'
          ? 'Enter decimal, %, or fraction'
          : `Enter numeric answer${g.unitHint ? ' (' + g.unitHint + ')' : ''}`;
      el.sqInputArea.innerHTML = `
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="ans-single">Your Answer</label>
          <input
            type="text"
            id="ans-single"
            class="input"
            style="font-size:1.2rem; font-family:var(--font-mono);"
            placeholder="${ReindeerUI.escapeHtml(placeholder)}"
            autocomplete="off"
            required
          />
        </div>
      `;
    }
  }

  function renderScoreboard() {
    const teams = getTeamsArray(session);
    const maxScore = teams.length ? Math.max(...teams.map((t) => Number(t.score || 0))) : 0;

    el.studentScoreboard.innerHTML = teams
      .map((team) => {
        const score = Number(team.score || 0);
        const isLeading = score > 0 && score === maxScore;
        return `
          <div class="team-card ${isLeading ? 'leading' : ''}">
            <div class="team-card-header">
              <div class="team-name">${isLeading ? '👑 ' : ''}${ReindeerUI.escapeHtml(team.name)}</div>
            </div>
            <div class="team-score ${score < 0 ? 'negative' : ''}">${score}</div>
          </div>
        `;
      })
      .join('');
  }

  async function handleAnswerSubmit(ev) {
    ev.preventDefault();
    if (!session || !session.activeQuestionId) return;
    if (session.gradesRevealed || session.solutionRevealed) return;

    const q = ReindeerQuestions.getById(session.activeQuestionId);
    if (!q) return;

    const myRecord = (session.students && session.students[studentId]) || {};
    const payload = {
      studentName: myRecord.name || studentName,
      teamId: myRecord.teamId || '',
      submittedAt: Date.now()
    };

    const g = q.grading;
    if (g.type === 'mean_sd') {
      const mVal = document.getElementById('ans-mean').value.trim();
      const sVal = document.getElementById('ans-sd').value.trim();
      if (!mVal || !sVal) return;
      payload.mean = mVal;
      payload.sd = sVal;
    } else if (g.type === 'yes_no_justify') {
      if (!selectedYesNo) {
        ReindeerUI.showToast('Please pick Yes or No first!');
        return;
      }
      payload.choice = selectedYesNo;
      payload.justification = (document.getElementById('ans-justify').value || '').trim();
    } else {
      const val = document.getElementById('ans-single').value.trim();
      if (!val) return;
      payload.text = val;
    }

    await ReindeerSync.setPath(roomCode, `submissions/${studentId}`, payload);
    ReindeerUI.showToast('📩 Answer submitted to teacher!');
  }

  // ---------- Wire Events ----------
  function wireEvents() {
    el.joinCodeInput.addEventListener('input', () => {
      el.joinCodeInput.value = el.joinCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      showJoinError('');
      if (el.joinCodeInput.value.length >= 4) {
        lookupTeamsForCode(el.joinCodeInput.value);
      } else {
        el.teamSelectGroup.classList.add('hidden');
      }
    });

    el.joinForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      showJoinError('');
      const code = el.joinCodeInput.value.trim().toUpperCase();
      const name = el.studentNameInput.value.trim();
      if (!code || !name) return;
      const teamId = el.teamSelectGroup.classList.contains('hidden')
        ? ''
        : el.studentTeamSelect.value;
      el.joinSubmitBtn.disabled = true;
      try {
        await joinRoom(code, name, teamId);
      } finally {
        el.joinSubmitBtn.disabled = false;
      }
    });

    el.leaveRoomBtn.addEventListener('click', () => {
      if (window.confirm('Leave this game session?')) {
        leaveRoom();
      }
    });

    el.sqInputArea.addEventListener('click', (ev) => {
      const ynBtn = ev.target.closest('[data-yn]');
      if (!ynBtn) return;
      selectedYesNo = ynBtn.getAttribute('data-yn');
      el.sqInputArea.querySelectorAll('[data-yn]').forEach((b) => {
        b.classList.toggle('selected', b.getAttribute('data-yn') === selectedYesNo);
      });
    });

    el.studentAnswerForm.addEventListener('submit', handleAnswerSubmit);
  }

  // ---------- Init ----------
  async function boot() {
    ReindeerUI.initSnow('snow-toggle-btn');
    ReindeerSync.init();
    wireEvents();

    const mode = ReindeerSync.getMode();
    el.studentModeHint.textContent =
      mode === 'firebase'
        ? '🔥 Connected to live Firebase Realtime Database.'
        : '💻 Local Demo Mode (open teacher.html in another tab to test live!).';

    // Pre-fill ?code=XXXX if present in URL
    const params = new URLSearchParams(window.location.search);
    const urlCode = (params.get('code') || '').trim().toUpperCase();
    if (urlCode) {
      el.joinCodeInput.value = urlCode;
      lookupTeamsForCode(urlCode);
    }

    // Resume student session after accidental refresh (unless a different ?code= was passed)
    try {
      const savedRaw = sessionStorage.getItem(SESSION_STORE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved && saved.roomCode && saved.studentId && (!urlCode || urlCode === saved.roomCode)) {
          const exists = await ReindeerSync.getSession(saved.roomCode);
          if (exists && exists.teams) {
            roomCode = saved.roomCode;
            studentId = saved.studentId;
            studentName = saved.studentName;
            enterConnectedState();
            return;
          }
        }
      }
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
