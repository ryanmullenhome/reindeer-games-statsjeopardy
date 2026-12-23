/**
 * Built-in Blind 5-Second Stopwatch (for the Five Second Challenge)
 * - Counts up with 0.01s precision
 * - Hides the numeric display after 1.50 seconds ("Keep counting in your head...")
 * - Reveals exact stopped time to 0.01s when student clicks STOP or presses Spacebar
 * - Tracks attempts & highlights closest attempt to 5.00s
 */
window.ReindeerStopwatch = (function () {
  const TARGET_SECONDS = 5.0;
  const HIDE_AFTER_SECONDS = 1.5;

  class BlindStopwatch {
    constructor(callbacks) {
      this.callbacks = callbacks || {};
      this.state = "idle"; // idle | running | hidden | stopped
      this.startTime = 0;
      this.elapsed = 0;
      this.rafId = null;
      this.attempts = [];
    }

    start() {
      this.stopRaf();
      this.state = "running";
      this.elapsed = 0;
      this.startTime = performance.now();
      this._emit("running", 0);
      const tick = (now) => {
        if (this.state !== "running" && this.state !== "hidden") return;
        this.elapsed = (now - this.startTime) / 1000;
        if (this.elapsed >= HIDE_AFTER_SECONDS && this.state === "running") {
          this.state = "hidden";
          this._emit("hidden", this.elapsed);
        } else if (this.state === "running") {
          this._emit("running", this.elapsed);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop(playerLabel) {
      if (this.state !== "running" && this.state !== "hidden") return null;
      this.elapsed = (performance.now() - this.startTime) / 1000;
      this.stopRaf();
      this.state = "stopped";

      const rounded = Math.round(this.elapsed * 100) / 100;
      const diff = Math.round(Math.abs(rounded - TARGET_SECONDS) * 100) / 100;
      const attempt = {
        id: Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        label: playerLabel || ("Attempt #" + (this.attempts.length + 1)),
        time: rounded,
        diff: diff,
        signedDiff: Math.round((rounded - TARGET_SECONDS) * 100) / 100
      };
      this.attempts.push(attempt);
      this.attempts.sort((a, b) => a.diff - b.diff);

      this._emit("stopped", rounded, attempt);
      return attempt;
    }

    reset(clearAttempts) {
      this.stopRaf();
      this.state = "idle";
      this.elapsed = 0;
      if (clearAttempts) {
        this.attempts = [];
      }
      this._emit("idle", 0, null);
    }

    stopRaf() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _emit(state, seconds, lastAttempt) {
      if (this.callbacks.onTick) {
        this.callbacks.onTick({
          state,
          seconds,
          lastAttempt: lastAttempt || null,
          attempts: this.attempts.slice()
        });
      }
    }
  }

  return {
    BlindStopwatch,
    TARGET_SECONDS,
    HIDE_AFTER_SECONDS
  };
})();
