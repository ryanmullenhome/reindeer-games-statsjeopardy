/**
 * Clean Math Renderer
 * Uses KaTeX when available (loaded via CDN), with a crisp HTML/CSS fallback
 * for radicals, fractions, overlines, triangles, angles, and degrees so the app
 * always renders clean math even offline.
 */
window.ReindeerMath = (function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderLatexFallback(tex) {
    let s = escapeHtml(tex.trim());

    // Fractions: \frac{a}{b}
    let prev;
    do {
      prev = s;
      s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,
        '<span class="math-frac"><span class="math-num">$1</span><span class="math-den">$2</span></span>');
    } while (s !== prev);

    // Square roots: \sqrt{...}
    do {
      prev = s;
      s = s.replace(/\\sqrt\{([^{}]+)\}/g,
        '<span class="math-sqrt"><span class="math-rad">&radic;</span><span class="math-radicand">$1</span></span>');
    } while (s !== prev);

    // Overlines: \overline{AB}
    s = s.replace(/\\overline\{([^{}]+)\}/g, '<span class="math-overline">$1</span>');

    // Text blocks: \text{...}
    s = s.replace(/\\text\{([^{}]+)\}/g, '<span class="math-text">$1</span>');

    // Remove \left and \right
    s = s.replace(/\\left|\\right/g, "");

    // Geometry & math symbols
    const replacements = [
      [/\\triangle\b/g, "&triangle;"],
      [/\\angle\b/g, "&ang;"],
      [/\\cong\b/g, "&cong;"],
      [/\\sim\b/g, "&sim;"],
      [/\\Rightarrow/g, "&rArr;"],
      [/\\times\b/g, "&times;"],
      [/\\div\b/g, "&divide;"],
      [/\\cdot\b/g, "&middot;"],
      [/\^\\circ/g, "&deg;"],
      [/\\circ\b/g, "&deg;"],
      [/\\le\b/g, "&le;"],
      [/\\ge\b/g, "&ge;"]
    ];
    for (const [pattern, rep] of replacements) {
      s = s.replace(pattern, rep);
    }

    return '<span class="math-inline">' + s + "</span>";
  }

  function renderExpression(tex, displayMode) {
    if (window.katex && typeof window.katex.renderToString === "function") {
      try {
        return window.katex.renderToString(tex, {
          displayMode: Boolean(displayMode),
          throwOnError: false,
          strict: false
        });
      } catch (e) {
        return renderLatexFallback(tex);
      }
    }
    return renderLatexFallback(tex);
  }

  /**
   * Renders a string containing inline $...$ or display $$...$$ LaTeX into HTML.
   */
  function renderText(text) {
    if (!text) return "";
    // First split on $$...$$ then $...$
    const parts = [];
    const regex = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(escapeHtml(text.slice(lastIndex, match.index)));
      }
      if (match[1] !== undefined) {
        parts.push('<div class="math-display">' + renderExpression(match[1], true) + "</div>");
      } else if (match[2] !== undefined) {
        parts.push(renderExpression(match[2], false));
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(escapeHtml(text.slice(lastIndex)));
    }

    return parts.join("");
  }

  return {
    renderText: renderText,
    renderExpression: renderExpression
  };
})();
