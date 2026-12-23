/**
 * Shared UI Helpers: KaTeX Math Rendering, Falling Snow Toggle, Toast Alerts, HTML Escaping
 */

(function () {
  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const pendingMathEls = new Set();

  function renderMath(el) {
    if (!el) return;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        console.warn('KaTeX render warning:', e);
      }
    } else {
      pendingMathEls.add(el);
    }
  }

  window.addEventListener('load', () => {
    if (typeof window.renderMathInElement === 'function' && pendingMathEls.size > 0) {
      pendingMathEls.forEach((el) => renderMath(el));
      pendingMathEls.clear();
    }
  });

  function initSnow(toggleBtnId) {
    const layer = document.getElementById('snow-layer');
    const btn = document.getElementById(toggleBtnId);
    if (!layer) return;

    const flakes = ['❄', '❅', '❆', '•'];
    layer.innerHTML = '';
    for (let i = 0; i < 34; i++) {
      const span = document.createElement('span');
      span.className = 'snowflake';
      span.textContent = flakes[i % flakes.length];
      span.style.left = (Math.random() * 100).toFixed(2) + '%';
      span.style.fontSize = (9 + Math.random() * 11).toFixed(1) + 'px';
      span.style.opacity = (0.25 + Math.random() * 0.5).toFixed(2);
      span.style.animationDuration = (9 + Math.random() * 14).toFixed(1) + 's';
      span.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
      span.style.setProperty('--drift', ((Math.random() - 0.5) * 90).toFixed(0) + 'px');
      layer.appendChild(span);
    }

    let enabled = localStorage.getItem('reindeer_snow_enabled') !== 'false';
    const apply = () => {
      layer.classList.toggle('snow-off', !enabled);
      if (btn) {
        btn.classList.toggle('btn-toggle-active', enabled);
        btn.textContent = enabled ? '❄️ Snow: ON' : '❄️ Snow: OFF';
      }
    };
    apply();

    if (btn) {
      btn.addEventListener('click', () => {
        enabled = !enabled;
        localStorage.setItem('reindeer_snow_enabled', String(enabled));
        apply();
      });
    }
  }

  function showToast(message) {
    let stack = document.getElementById('toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toast-stack';
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3000);
  }

  /**
   * Optional soft holiday chime using Web Audio API (no external audio files needed)
   */
  let audioCtx = null;
  function playSubmitPing() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    } catch (e) {}
  }

  window.ReindeerUI = {
    escapeHtml,
    renderMath,
    initSnow,
    showToast,
    playSubmitPing
  };
})();
