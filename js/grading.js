/**
 * Smart Statistics Auto-Grader for Reindeer Games
 *
 * Parses decimals, percentages, fractions (e.g., 1/19, 30/50), numbers with units
 * (e.g., "21.84 oz", "2.89 minutes"), Yes/No independence answers, and Mean + SD pairs.
 */

(function () {
  /**
   * Parse a single numeric expression (decimal, percentage, fraction, or number with unit text).
   * Returns { value: number, isPercent: boolean } or null if unparseable.
   */
  function parseNumericToken(raw) {
    if (raw === null || raw === undefined) return null;
    let s = String(raw).trim();
    if (!s) return null;

    // Strip common prefixes like "x =", "z =", "μ =", "σ =", "p =", "about", "approx", "≈"
    s = s.replace(/^[a-zA-Zμσµ_]+\s*[=≈~]\s*/i, '');
    s = s.replace(/^(approx\.?|about)\s+/i, '');
    s = s.replace(/,/g, '');

    // Check for fraction like "1/19" or "30 / 50"
    const fracMatch = s.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)/);
    if (fracMatch) {
      const num = parseFloat(fracMatch[1]);
      const den = parseFloat(fracMatch[2]);
      if (isFinite(num) && isFinite(den) && den !== 0) {
        return { value: num / den, isPercent: false };
      }
    }

    // Check for number (possibly followed by % or unit words like oz, min, pulls, elves)
    const numMatch = s.match(/(-?\d*\.?\d+)\s*(%?)/);
    if (!numMatch || numMatch[1] === '' || numMatch[1] === '.' || numMatch[1] === '-') {
      return null;
    }
    const val = parseFloat(numMatch[1]);
    if (!isFinite(val)) return null;
    const hasPercent = numMatch[2] === '%' || /percent/i.test(s);
    return { value: val, isPercent: hasPercent };
  }

  /**
   * Compare a student's probability input against expected value in [0, 1].
   * Accepts:
   * - Decimal in [0, 1] (e.g., 0.75, .75)
   * - Explicit percentage (e.g., 75%, 5.26%)
   * - Bare percentage > 1 (e.g., "75" when expected is 0.75, or "5.26" when expected is 0.0526)
   * - Fraction (e.g., 1/19, 30/50, 5/8)
   */
  function checkProbability(raw, expected, tolerance) {
    const parsed = parseNumericToken(raw);
    if (!parsed) return false;
    const tol = tolerance || 0.005;

    let prob = parsed.value;
    if (parsed.isPercent) {
      prob = parsed.value / 100;
      return Math.abs(prob - expected) <= tol;
    }

    // Direct decimal/fraction check
    if (Math.abs(prob - expected) <= tol) {
      return true;
    }

    // Bare percentage check (e.g., student typed "75" instead of "75%" or "0.75")
    if (prob > 1 && prob <= 100) {
      const asPct = prob / 100;
      if (Math.abs(asPct - expected) <= tol) {
        return true;
      }
    }

    return false;
  }

  function checkNumber(raw, expected, tolerance) {
    const parsed = parseNumericToken(raw);
    if (!parsed) return false;
    const tol = tolerance || 0.05;
    return Math.abs(parsed.value - expected) <= tol;
  }

  /**
   * Grade a submission object against a question definition.
   * Submission shape:
   * - For probability/number: { text: "..." }
   * - For yes_no_justify: { choice: "yes"|"no", justification: "..." }
   * - For mean_sd: { mean: "...", sd: "..." }
   */
  function gradeSubmission(question, submission) {
    if (!question || !question.grading || !submission) return false;
    const g = question.grading;

    if (g.type === 'probability') {
      return checkProbability(submission.text, g.expected, g.tolerance);
    }

    if (g.type === 'number') {
      return checkNumber(submission.text, g.expected, g.tolerance);
    }

    if (g.type === 'yes_no_justify') {
      const c = String(submission.choice || submission.text || '').trim().toLowerCase();
      if (g.expectedChoice === 'yes') {
        return c === 'yes' || c.startsWith('yes') || c === 'independent' || c === 'true';
      }
      return c === 'no' || c.startsWith('no') || c === 'not independent' || c === 'dependent';
    }

    if (g.type === 'mean_sd') {
      const meanOk = checkNumber(submission.mean, g.expectedMean, g.meanTolerance);
      const sdOk = checkNumber(submission.sd, g.expectedSd, g.sdTolerance);
      return meanOk && sdOk;
    }

    return false;
  }

  /**
   * Format a student's submission cleanly for teacher reveal display.
   */
  function formatSubmissionDisplay(question, submission) {
    if (!submission) return '(no answer)';
    const type = question && question.grading ? question.grading.type : 'text';

    if (type === 'mean_sd') {
      const m = submission.mean || '—';
      const s = submission.sd || '—';
      return `μ = ${m}  |  σ = ${s}`;
    }

    if (type === 'yes_no_justify') {
      const choiceLabel = submission.choice
        ? submission.choice.charAt(0).toUpperCase() + submission.choice.slice(1)
        : '—';
      const just = (submission.justification || '').trim();
      return just ? `${choiceLabel} — "${just}"` : choiceLabel;
    }

    return String(submission.text || '').trim() || '(blank)';
  }

  window.ReindeerGrading = {
    parseNumericToken,
    checkProbability,
    checkNumber,
    gradeSubmission,
    formatSubmissionDisplay
  };
})();
