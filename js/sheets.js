/**
 * Google Sheets Student Response Tracker & CSV Backup Exporter
 *
 * Connects teacher.html to your Google Sheet via the deployed Code.gs Web App URL
 * configured in config.js (or pasted inside the Teacher Dashboard's Google Sheets modal).
 * Works seamlessly from GitHub Pages using text/plain + no-cors POST requests.
 */

(function () {
  const URL_STORAGE_KEY = 'reindeer_stats_gsheets_url_v1';
  const AUTOLOG_STORAGE_KEY = 'reindeer_stats_gsheets_autolog_v1';

  function getWebhookUrl() {
    try {
      const saved = localStorage.getItem(URL_STORAGE_KEY);
      if (saved && saved.trim()) return saved.trim();
    } catch (e) {}
    if (window.REINDEER_CONFIG && window.REINDEER_CONFIG.googleSheetsWebhookUrl) {
      return String(window.REINDEER_CONFIG.googleSheetsWebhookUrl).trim();
    }
    return '';
  }

  function saveWebhookUrl(url) {
    const cleaned = String(url || '').trim();
    try {
      if (cleaned) {
        localStorage.setItem(URL_STORAGE_KEY, cleaned);
      } else {
        localStorage.removeItem(URL_STORAGE_KEY);
      }
    } catch (e) {}
    return cleaned;
  }

  function isConnected() {
    const u = getWebhookUrl();
    return u.startsWith('https://script.google.com/') || u.startsWith('http://') || u.startsWith('https://');
  }

  function isAutoLogEnabled() {
    try {
      const saved = localStorage.getItem(AUTOLOG_STORAGE_KEY);
      if (saved === 'false') return false;
      if (saved === 'true') return true;
    } catch (e) {}
    if (window.REINDEER_CONFIG && typeof window.REINDEER_CONFIG.autoLogToSheets === 'boolean') {
      return window.REINDEER_CONFIG.autoLogToSheets;
    }
    return true;
  }

  function setAutoLogEnabled(val) {
    try {
      localStorage.setItem(AUTOLOG_STORAGE_KEY, val ? 'true' : 'false');
    } catch (e) {}
  }

  /**
   * Strip HTML tags and LaTeX dollar signs so Official Answers read cleanly in Google Sheets cells.
   */
  function stripMathToPlain(str) {
    return String(str || '')
      .replace(/<[^>]+>/g, '')
      .replace(/\$/g, '')
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
      .replace(/\\approx/g, '≈')
      .replace(/\\mu_X/g, 'μ')
      .replace(/\\sigma_X/g, 'σ')
      .replace(/\\sigma/g, 'σ')
      .replace(/\\mu/g, 'μ')
      .replace(/\\%/g, '%')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function sendPayload(payload) {
    const url = getWebhookUrl();
    if (!url) {
      return { ok: false, reason: 'no-url' };
    }
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err && err.message ? err.message : 'network-error' };
    }
  }

  /**
   * Log an array of formatted response rows for a completed question.
   */
  async function logQuestionResponses(rows) {
    if (!rows || rows.length === 0) return { ok: true, count: 0 };
    const res = await sendPayload({ type: 'responses', rows });
    return Object.assign({}, res, { count: rows.length });
  }

  /**
   * Log per-student session summary rows (Attempted, Correct, Accuracy %, Team Score).
   */
  async function logSessionSummary(roomCode, summaryRows) {
    if (!summaryRows || summaryRows.length === 0) return { ok: true, count: 0 };
    const res = await sendPayload({
      type: 'summary',
      roomCode,
      timestamp: new Date().toISOString(),
      rows: summaryRows
    });
    return Object.assign({}, res, { count: summaryRows.length });
  }

  async function sendTestRow(roomCode) {
    return sendPayload({
      type: 'responses',
      rows: [
        {
          timestamp: new Date().toISOString(),
          roomCode: roomCode || 'TEST',
          category: 'Connection Test',
          points: 0,
          questionId: 'connection_test',
          studentName: 'Teacher Test',
          teamName: 'North Pole',
          studentAnswer: 'Connected!',
          officialAnswer: 'Connected!',
          status: 'Correct',
          score: 1
        }
      ]
    });
  }

  /**
   * Download all recorded responses from this session as a clean CSV backup.
   */
  function downloadCsv(roomCode, allRows) {
    const headers = [
      'Timestamp',
      'Room Code',
      'Category',
      'Points',
      'Question ID',
      'Student Name',
      'Team',
      'Student Answer',
      'Official Answer',
      'Result',
      'Score'
    ];
    const esc = (v) => {
      const s = String(v === null || v === undefined ? '' : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [headers.map(esc).join(',')];
    (allRows || []).forEach((r) => {
      lines.push(
        [
          r.timestamp || new Date().toISOString(),
          r.roomCode || roomCode || '',
          r.category || '',
          r.points || 0,
          r.questionId || '',
          r.studentName || '',
          r.teamName || 'Unassigned',
          r.studentAnswer || '',
          r.officialAnswer || '',
          r.status || 'Unreviewed',
          r.score || 0
        ]
          .map(esc)
          .join(',')
      );
    });
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reindeer-stats-${String(roomCode || 'session').toLowerCase()}-responses.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.ReindeerSheets = {
    getWebhookUrl,
    saveWebhookUrl,
    isConnected,
    isAutoLogEnabled,
    setAutoLogEnabled,
    stripMathToPlain,
    logQuestionResponses,
    logSessionSummary,
    sendTestRow,
    downloadCsv
  };
})();
