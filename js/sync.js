/**
 * Realtime Sync Layer for Reindeer Games: Christmas Statistics Jeopardy
 *
 * Supports:
 * 1. Firebase Realtime Database (primary live mode for classrooms / GitHub Pages / Netlify)
 * 2. Local Demo Mode (automatic fallback using localStorage + BroadcastChannel for instant
 *    multi-tab testing before Firebase is configured)
 */

(function () {
  const OVERRIDE_KEY = 'reindeer_firebase_config_override_v1';
  const LOCAL_PREFIX = 'reindeer_local_session_v1_';
  const CHANNEL_NAME = 'reindeer_games_sync_v1';

  let mode = 'local'; // 'firebase' | 'local'
  let fbApp = null;
  let fbDb = null;
  let bc = null;

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch (e) {
    bc = null;
  }

  function hasValidConfig(cfg) {
    return Boolean(cfg && typeof cfg.databaseURL === 'string' && cfg.databaseURL.trim().startsWith('http'));
  }

  function getActiveConfig() {
    // 1. Check URL hash/query override? (Not needed, keep clean)
    // 2. Check localStorage saved override (from Teacher Dashboard Firebase Setup modal)
    try {
      const saved = localStorage.getItem(OVERRIDE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (hasValidConfig(parsed)) return parsed;
      }
    } catch (e) {}

    // 3. Check unified config.js (window.REINDEER_CONFIG.firebaseConfig)
    if (
      window.REINDEER_CONFIG &&
      hasValidConfig(window.REINDEER_CONFIG.firebaseConfig)
    ) {
      return window.REINDEER_CONFIG.firebaseConfig;
    }

    // 4. Fallback to firebase-config.js (window.REINDEER_FIREBASE_CONFIG)
    if (hasValidConfig(window.REINDEER_FIREBASE_CONFIG)) {
      return window.REINDEER_FIREBASE_CONFIG;
    }
    return null;
  }

  function init() {
    const cfg = getActiveConfig();
    if (cfg && typeof firebase !== 'undefined' && typeof firebase.initializeApp === 'function') {
      try {
        if (firebase.apps && firebase.apps.length > 0) {
          fbApp = firebase.app();
        } else {
          fbApp = firebase.initializeApp(cfg);
        }
        fbDb = firebase.database();
        mode = 'firebase';
        return { mode, config: cfg };
      } catch (err) {
        console.error('Firebase init failed, falling back to Local Demo Mode:', err);
        mode = 'local';
        return { mode, error: err.message };
      }
    }
    mode = 'local';
    return { mode };
  }

  function saveConfigOverride(cfg) {
    if (!hasValidConfig(cfg)) {
      throw new Error('Firebase config must include a valid databaseURL starting with https://');
    }
    localStorage.setItem(OVERRIDE_KEY, JSON.stringify(cfg));
  }

  function clearConfigOverride() {
    localStorage.removeItem(OVERRIDE_KEY);
  }

  function getMode() {
    return mode;
  }

  // ---------- Local Demo Mode helpers ----------
  function localKey(code) {
    return LOCAL_PREFIX + String(code || '').toUpperCase();
  }

  function readLocal(code) {
    try {
      const raw = localStorage.getItem(localKey(code));
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeLocal(code, data) {
    const upper = String(code || '').toUpperCase();
    localStorage.setItem(localKey(upper), JSON.stringify(data));
    if (bc) {
      bc.postMessage({ type: 'session_update', code: upper });
    }
  }

  function deepSet(obj, pathParts, value) {
    let cur = obj;
    for (let i = 0; i < pathParts.length - 1; i++) {
      const k = pathParts[i];
      if (!cur[k] || typeof cur[k] !== 'object') {
        cur[k] = {};
      }
      cur = cur[k];
    }
    const last = pathParts[pathParts.length - 1];
    if (value === null || value === undefined) {
      delete cur[last];
    } else {
      cur[last] = value;
    }
  }

  function deepUpdate(obj, pathParts, partial) {
    let cur = obj;
    for (let i = 0; i < pathParts.length; i++) {
      const k = pathParts[i];
      if (!cur[k] || typeof cur[k] !== 'object') {
        cur[k] = {};
      }
      cur = cur[k];
    }
    Object.keys(partial).forEach((k) => {
      if (partial[k] === null || partial[k] === undefined) {
        delete cur[k];
      } else {
        cur[k] = partial[k];
      }
    });
  }

  // ---------- Unified Session API ----------
  async function setSession(code, data) {
    const upper = String(code).toUpperCase();
    if (mode === 'firebase') {
      await fbDb.ref('sessions/' + upper).set(data);
    } else {
      writeLocal(upper, data);
    }
  }

  async function getSession(code) {
    const upper = String(code).toUpperCase();
    if (mode === 'firebase') {
      const snap = await fbDb.ref('sessions/' + upper).once('value');
      return snap.val();
    } else {
      return readLocal(upper);
    }
  }

  async function setPath(code, relPath, value) {
    const upper = String(code).toUpperCase();
    if (mode === 'firebase') {
      await fbDb.ref('sessions/' + upper + '/' + relPath).set(value);
    } else {
      const current = readLocal(upper) || {};
      const parts = relPath.split('/').filter(Boolean);
      deepSet(current, parts, value);
      writeLocal(upper, current);
    }
  }

  async function updatePath(code, relPath, partial) {
    const upper = String(code).toUpperCase();
    if (mode === 'firebase') {
      const target = relPath ? 'sessions/' + upper + '/' + relPath : 'sessions/' + upper;
      await fbDb.ref(target).update(partial);
    } else {
      const current = readLocal(upper) || {};
      const parts = relPath ? relPath.split('/').filter(Boolean) : [];
      if (parts.length === 0) {
        Object.keys(partial).forEach((k) => {
          if (partial[k] === null || partial[k] === undefined) delete current[k];
          else current[k] = partial[k];
        });
      } else {
        deepUpdate(current, parts, partial);
      }
      writeLocal(upper, current);
    }
  }

  function subscribeSession(code, callback) {
    const upper = String(code).toUpperCase();
    if (mode === 'firebase') {
      const ref = fbDb.ref('sessions/' + upper);
      const handler = (snap) => callback(snap.val());
      ref.on('value', handler);
      return () => ref.off('value', handler);
    } else {
      // Deliver current immediately and only re-notify when local data actually changes
      let lastRaw = localStorage.getItem(localKey(upper));
      callback(lastRaw ? JSON.parse(lastRaw) : null);

      const checkAndNotify = () => {
        const nextRaw = localStorage.getItem(localKey(upper));
        if (nextRaw !== lastRaw) {
          lastRaw = nextRaw;
          callback(nextRaw ? JSON.parse(nextRaw) : null);
        }
      };

      const onStorage = (ev) => {
        if (ev.key === localKey(upper)) {
          checkAndNotify();
        }
      };
      const onMessage = (ev) => {
        if (ev.data && ev.data.type === 'session_update' && ev.data.code === upper) {
          checkAndNotify();
        }
      };
      window.addEventListener('storage', onStorage);
      if (bc) bc.addEventListener('message', onMessage);
      // Lightweight fallback poll for same-tab or file:// edge cases
      const timer = setInterval(checkAndNotify, 1000);
      return () => {
        window.removeEventListener('storage', onStorage);
        if (bc) bc.removeEventListener('message', onMessage);
        clearInterval(timer);
      };
    }
  }

  // Festive 4-char code generator avoiding confusing chars (0, O, 1, I)
  function generateRoomCode() {
    const words = [
      'NOEL', 'SNOW', 'STAR', 'GIFT', 'BELL', 'SLED', 'TREE', 'STAT',
      'XMAS', 'YULE', 'MINT', 'GLOW', 'PINE', 'DEER', 'HOPE', 'GOLD'
    ];
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    // Mix festive words occasionally or crisp random 4-char codes
    if (Math.random() < 0.35) {
      return words[Math.floor(Math.random() * words.length)];
    }
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  window.ReindeerSync = {
    init,
    getMode,
    getActiveConfig,
    saveConfigOverride,
    clearConfigOverride,
    setSession,
    getSession,
    setPath,
    updatePath,
    subscribeSession,
    generateRoomCode
  };
})();
