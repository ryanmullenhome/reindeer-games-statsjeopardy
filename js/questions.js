/**
 * Complete 25-Question Christmas Statistics Bank + 5 Embedded Reindeer Games Challenges
 * Includes clean HTML tables and mathematically accurate inline SVG Normal curves.
 */

(function () {
  /**
   * Generate a crisp, projector-friendly inline SVG normal distribution curve
   * with exact Gaussian geometry and shaded probability region.
   */
  function buildNormalCurveSvg(opts) {
    const { mean, sd, shadeType, z1, z2, label1, label2, unit, caption } = opts;
    const W = 520;
    const H = 205;
    const padL = 36;
    const padR = 36;
    const baseY = 148;
    const peakH = 104;
    const zMin = -3.4;
    const zMax = 3.4;

    const toX = (z) => padL + ((z - zMin) / (zMax - zMin)) * (W - padL - padR);
    const toY = (z) => baseY - Math.exp(-0.5 * z * z) * peakH;

    // Full bell curve polyline
    const curvePts = [];
    for (let i = 0; i <= 140; i++) {
      const z = zMin + (i / 140) * (zMax - zMin);
      curvePts.push(`${toX(z).toFixed(1)},${toY(z).toFixed(1)}`);
    }
    const curvePath = 'M ' + curvePts.join(' L ');

    // Shaded polygon region
    let shadeFrom = zMin;
    let shadeTo = zMax;
    if (shadeType === 'left') {
      shadeFrom = zMin;
      shadeTo = z1;
    } else if (shadeType === 'right') {
      shadeFrom = z1;
      shadeTo = zMax;
    } else if (shadeType === 'between') {
      shadeFrom = z1;
      shadeTo = z2;
    }

    const shadePts = [`${toX(shadeFrom).toFixed(1)},${baseY}`];
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const z = shadeFrom + (i / steps) * (shadeTo - shadeFrom);
      shadePts.push(`${toX(z).toFixed(1)},${toY(z).toFixed(1)}`);
    }
    shadePts.push(`${toX(shadeTo).toFixed(1)},${baseY}`);
    const shadePath = 'M ' + shadePts.join(' L ') + ' Z';

    const meanX = toX(0).toFixed(1);
    const cut1X = toX(z1).toFixed(1);
    const cut1Y = toY(z1).toFixed(1);
    const cut2X = z2 !== undefined ? toX(z2).toFixed(1) : null;
    const cut2Y = z2 !== undefined ? toY(z2).toFixed(1) : null;

    const unitSuffix = unit ? ` ${unit}` : '';

    return `
      <div class="diagram-wrap" aria-label="${caption}">
        <svg viewBox="0 0 ${W} ${H}" role="img">
          <defs>
            <linearGradient id="shadeGrad-${opts.id}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#dc2626" stop-opacity="0.82"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.45"/>
            </linearGradient>
          </defs>
          <!-- Shaded Area -->
          <path d="${shadePath}" fill="url(#shadeGrad-${opts.id})" />
          <!-- Mean Dashed Guide -->
          <line x1="${meanX}" y1="${toY(0).toFixed(1)}" x2="${meanX}" y2="${baseY}" stroke="#fcd34d" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.85"/>
          <!-- Cutoff vertical line(s) -->
          <line x1="${cut1X}" y1="${cut1Y}" x2="${cut1X}" y2="${baseY}" stroke="#f8fafc" stroke-width="2.2"/>
          ${cut2X ? `<line x1="${cut2X}" y1="${cut2Y}" x2="${cut2X}" y2="${baseY}" stroke="#f8fafc" stroke-width="2.2"/>` : ''}
          <!-- Baseline -->
          <line x1="${padL - 10}" y1="${baseY}" x2="${W - padR + 10}" y2="${baseY}" stroke="#cbd5e1" stroke-width="2"/>
          <!-- Normal Curve -->
          <path d="${curvePath}" fill="none" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
          <!-- Mean Tick & Label -->
          <line x1="${meanX}" y1="${baseY - 4}" x2="${meanX}" y2="${baseY + 5}" stroke="#fcd34d" stroke-width="2"/>
          <text x="${meanX}" y="${baseY + 21}" fill="#fcd34d" font-size="14" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">μ = ${mean}${unitSuffix}</text>
          <!-- Cutoff 1 Tick & Label -->
          <circle cx="${cut1X}" cy="${baseY}" r="4" fill="#f59e0b" stroke="#f8fafc" stroke-width="1.5"/>
          <text x="${cut1X}" y="${baseY + 38}" fill="#f8fafc" font-size="14" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">${label1}</text>
          ${cut2X ? `
            <circle cx="${cut2X}" cy="${baseY}" r="4" fill="#f59e0b" stroke="#f8fafc" stroke-width="1.5"/>
            <text x="${cut2X}" y="${baseY + 38}" fill="#f8fafc" font-size="14" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">${label2}</text>
          ` : ''}
          <!-- Caption Top Right -->
          <text x="${W - 14}" y="22" fill="#cbd5e1" font-size="13" font-weight="600" text-anchor="end" font-family="system-ui, sans-serif">σ = ${sd}${unitSuffix}</text>
        </svg>
        <div class="small muted">${caption}</div>
      </div>
    `;
  }

  const GIFT_TABLE_HTML = `
    <div class="stats-table-wrap">
      <table class="stats-table">
        <thead>
          <tr>
            <th></th>
            <th>Small</th>
            <th>Large</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Red Paper</td>
            <td>30</td>
            <td>20</td>
            <td>50</td>
          </tr>
          <tr>
            <td>Green Paper</td>
            <td>15</td>
            <td>35</td>
            <td>50</td>
          </tr>
          <tr>
            <td>Total</td>
            <td>45</td>
            <td>55</td>
            <td>100</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  const CATEGORIES = [
    { id: 'basic_prob', name: 'Basic Probability', shortName: 'Basic Prob.' },
    { id: 'cond_prob', name: 'Conditional Probability', shortName: 'Conditional' },
    { id: 'normal_dist', name: 'Normal Distribution', shortName: 'Normal Dist.' },
    { id: 'binomial_dist', name: 'Binomial Distribution', shortName: 'Binomial Dist.' },
    { id: 'geometric_dist', name: 'Geometric Distribution', shortName: 'Geometric Dist.' }
  ];

  const POINTS = [100, 200, 300, 400, 500];

  const QUESTIONS = [
    // ==================== CATEGORY 1: BASIC PROBABILITY ====================
    {
      id: 'basic_prob_100',
      categoryId: 'basic_prob',
      categoryName: 'Basic Probability',
      points: 100,
      prompt: `In Santa's bag of holiday ribbons, $35\\%$ are red and $40\\%$ are green. Since a ribbon cannot be both red and green, what is the probability of randomly pulling a red <strong>or</strong> green ribbon?`,
      answerDisplay: `$0.75$ (or $75\\%$)`,
      solution: `Mutually exclusive Addition Rule: $P(\\text{Red or Green}) = 0.35 + 0.40 = 0.75$.`,
      grading: {
        type: 'probability',
        expected: 0.75,
        tolerance: 0.005,
        placeholder: 'e.g., 0.75 or 75%'
      }
    },
    {
      id: 'basic_prob_200',
      categoryId: 'basic_prob',
      categoryName: 'Basic Probability',
      points: 200,
      prompt: `At the North Pole holiday party, $60\\%$ of elves drink hot cocoa, $45\\%$ eat gingerbread, and $25\\%$ do both. What is the probability that a randomly selected elf drinks hot cocoa <strong>or</strong> eats gingerbread?`,
      answerDisplay: `$0.80$ (or $80\\%$)`,
      solution: `General Addition Rule: $P(C \\cup G) = 0.60 + 0.45 - 0.25 = 0.80$.`,
      grading: {
        type: 'probability',
        expected: 0.80,
        tolerance: 0.005,
        placeholder: 'e.g., 0.80 or 80%'
      }
    },
    {
      id: 'basic_prob_300',
      categoryId: 'basic_prob',
      categoryName: 'Basic Probability',
      points: 300,
      prompt: `On Christmas Eve, there is a $40\\%$ chance of snow and an $85\\%$ chance Santa's sleigh departs on time. Assuming these two events are independent, what is the probability that it snows <strong>and</strong> the sleigh departs on time?`,
      answerDisplay: `$0.34$ (or $34\\%$)`,
      solution: `Independent Multiplication Rule: $P(\\text{Snow and On Time}) = 0.40 \\times 0.85 = 0.34$.`,
      grading: {
        type: 'probability',
        expected: 0.34,
        tolerance: 0.005,
        placeholder: 'e.g., 0.34 or 34%'
      },
      reindeerChallenge: {
        id: 'five_second',
        name: 'Five Second Challenge',
        icon: '⏱️',
        hasBlindTimer: true,
        rule: 'Players try to stop the hidden timer as close to 5.00 seconds as possible! The display hides after 1.50 seconds—closest time wins!'
      }
    },
    {
      id: 'basic_prob_400',
      categoryId: 'basic_prob',
      categoryName: 'Basic Probability',
      points: 400,
      prompt: `An elf hangs $4$ independent strings of Christmas lights. Each string has a $15\\%$ chance of burning out before New Year's. What is the probability that <strong>at least one</strong> string burns out?`,
      answerDisplay: `$0.4780$ (or $47.80\\%$)`,
      solution: `Complement Rule: $P(\\text{at least one}) = 1 - P(\\text{none burn out}) = 1 - (0.85)^4 \\approx 1 - 0.5220 = 0.4780$.`,
      grading: {
        type: 'probability',
        expected: 0.47799375,
        tolerance: 0.003,
        placeholder: 'e.g., 0.4780 or 47.8%'
      }
    },
    {
      id: 'basic_prob_500',
      categoryId: 'basic_prob',
      categoryName: 'Basic Probability',
      points: 500,
      prompt: `A storage box holds $5$ gold, $7$ silver, and $8$ red ornaments ($20$ total). If you randomly grab $2$ ornaments <strong>without replacement</strong>, what is the probability that both are gold?`,
      answerDisplay: `$\\frac{1}{19} \\approx 0.0526$ (or $5.26\\%$)`,
      solution: `General Multiplication Rule: $P(\\text{Gold}_1 \\text{ and Gold}_2) = \\frac{5}{20} \\times \\frac{4}{19} = \\frac{20}{380} = \\frac{1}{19} \\approx 0.0526$.`,
      grading: {
        type: 'probability',
        expected: 1 / 19,
        tolerance: 0.003,
        placeholder: 'e.g., 1/19, 0.0526, or 5.26%'
      }
    },

    // ==================== CATEGORY 2: CONDITIONAL PROBABILITY ====================
    {
      id: 'cond_prob_100',
      categoryId: 'cond_prob',
      categoryName: 'Conditional Probability',
      points: 100,
      prompt: `At Santa's workshop, the probability that a toy is electronic <strong>and</strong> wrapped in gold paper is $0.18$. The probability that a toy is wrapped in gold paper is $0.45$. Given a toy is wrapped in gold paper, what is the probability that it is electronic?`,
      answerDisplay: `$0.40$ (or $40\\%$)`,
      solution: `$P(E \\mid G) = \\frac{P(E \\cap G)}{P(G)} = \\frac{0.18}{0.45} = 0.40$.`,
      grading: {
        type: 'probability',
        expected: 0.40,
        tolerance: 0.005,
        placeholder: 'e.g., 0.40 or 40%'
      }
    },
    {
      id: 'cond_prob_200',
      categoryId: 'cond_prob',
      categoryName: 'Conditional Probability',
      points: 200,
      prompt: `The table below shows $100$ wrapped Christmas gifts sorted by size and wrapping paper color. Given that a randomly selected gift is wrapped in <strong>Red</strong> paper, what is the probability it is a <strong>Small</strong> gift?`,
      extraHtml: GIFT_TABLE_HTML,
      answerDisplay: `$0.60$ (or $\\frac{30}{50} = 60\\%$)`,
      solution: `Restrict to the Red Paper row (total $= 50$): $P(\\text{Small} \\mid \\text{Red}) = \\frac{30}{50} = 0.60$.`,
      grading: {
        type: 'probability',
        expected: 0.60,
        tolerance: 0.005,
        placeholder: 'e.g., 30/50, 0.60, or 60%'
      }
    },
    {
      id: 'cond_prob_300',
      categoryId: 'cond_prob',
      categoryName: 'Conditional Probability',
      points: 300,
      prompt: `There is a $30\\%$ chance of a North Pole blizzard on December 24th. If there is a blizzard, there is an $80\\%$ chance of a sleigh takeoff delay. What is the probability that there is a blizzard <strong>and</strong> a takeoff delay?`,
      answerDisplay: `$0.24$ (or $24\\%$)`,
      solution: `$P(\\text{Blizzard and Delay}) = P(\\text{Blizzard}) \\times P(\\text{Delay} \\mid \\text{Blizzard}) = 0.30 \\times 0.80 = 0.24$.`,
      grading: {
        type: 'probability',
        expected: 0.24,
        tolerance: 0.005,
        placeholder: 'e.g., 0.24 or 24%'
      }
    },
    {
      id: 'cond_prob_400',
      categoryId: 'cond_prob',
      categoryName: 'Conditional Probability',
      points: 400,
      prompt: `Among holiday shoppers, $P(\\text{Buys a Tree}) = 0.40$, $P(\\text{Buys Lights}) = 0.50$, and $P(\\text{Buys Both}) = 0.20$. Are buying a tree and buying lights <strong>independent</strong> events? Show the math to justify your answer.`,
      answerDisplay: `<strong>Yes</strong>, they are independent.`,
      solution: `$P(\\text{Tree} \\mid \\text{Lights}) = \\frac{0.20}{0.50} = 0.40 = P(\\text{Tree})$ (or $0.40 \\times 0.50 = 0.20 = P(\\text{Both})$).`,
      grading: {
        type: 'yes_no_justify',
        expectedChoice: 'yes',
        placeholder: 'Show your math (e.g., 0.40 × 0.50 = 0.20)'
      },
      reindeerChallenge: {
        id: 'chicken_flip',
        name: 'Chicken Flip',
        icon: '🐔',
        hasBlindTimer: false,
        rule: 'Players flip a rubber chicken and try to land it suction-cup down to earn bonus points!'
      }
    },
    {
      id: 'cond_prob_500',
      categoryId: 'cond_prob',
      categoryName: 'Conditional Probability',
      points: 500,
      prompt: `Santa's toys are built at two workshops: the <strong>North Workshop</strong> makes $60\\%$ of all toys ($2\\%$ defective), and the <strong>South Workshop</strong> makes $40\\%$ of all toys ($5\\%$ defective). If a randomly inspected toy is <strong>defective</strong>, what is the probability it came from the <strong>South Workshop</strong>?`,
      answerDisplay: `$0.625$ (or $\\frac{5}{8} = 62.5\\%$)`,
      solution: `Bayes' Theorem: $P(\\text{Defective}) = (0.60)(0.02) + (0.40)(0.05) = 0.012 + 0.020 = 0.032$. Then $P(\\text{South} \\mid \\text{Defective}) = \\frac{0.020}{0.032} = 0.625$.`,
      grading: {
        type: 'probability',
        expected: 0.625,
        tolerance: 0.005,
        placeholder: 'e.g., 5/8, 0.625, or 62.5%'
      }
    },

    // ==================== CATEGORY 3: NORMAL DISTRIBUTION ====================
    {
      id: 'normal_dist_100',
      categoryId: 'normal_dist',
      categoryName: 'Normal Distribution',
      points: 100,
      prompt: `Heights of Christmas trees at a local farm follow a normal distribution with mean $\\mu = 72\\text{ in.}$ and standard deviation $\\sigma = 6\\text{ in.}$ What is the probability that a randomly selected tree is <strong>shorter than $66$ inches</strong>?`,
      extraHtml: buildNormalCurveSvg({
        id: 'n100',
        mean: '72',
        sd: '6',
        unit: 'in.',
        shadeType: 'left',
        z1: -1.0,
        label1: '66 in.',
        caption: 'Shaded left tail: P(X < 66)'
      }),
      answerDisplay: `$0.1587$ (or $15.87\\%$)`,
      solution: `$z = \\frac{66 - 72}{6} = -1.00$. Using Desmos <code>normaldist(72, 6).cdf(-inf, 66)</code> or z-table: $P(X < 66) = 0.1587$.`,
      grading: {
        type: 'probability',
        expected: 0.158655,
        tolerance: 0.003,
        placeholder: 'e.g., 0.1587 or 15.87%'
      }
    },
    {
      id: 'normal_dist_200',
      categoryId: 'normal_dist',
      categoryName: 'Normal Distribution',
      points: 200,
      prompt: `The weights of wrapped gifts in Santa's sleigh are normally distributed with $\\mu = 4.5\\text{ lbs}$ and $\\sigma = 1.2\\text{ lbs}$. What is the probability a randomly chosen gift weighs <strong>more than $6.0$ pounds</strong>?`,
      extraHtml: buildNormalCurveSvg({
        id: 'n200',
        mean: '4.5',
        sd: '1.2',
        unit: 'lbs',
        shadeType: 'right',
        z1: 1.25,
        label1: '6.0 lbs',
        caption: 'Shaded right tail: P(X > 6.0)'
      }),
      answerDisplay: `$0.1056$ (or $10.56\\%$)`,
      solution: `$z = \\frac{6.0 - 4.5}{1.2} = 1.25$. $P(X > 6.0) = 1 - 0.8944 = 0.1056$.`,
      grading: {
        type: 'probability',
        expected: 0.10565,
        tolerance: 0.003,
        placeholder: 'e.g., 0.1056 or 10.56%'
      },
      reindeerChallenge: {
        id: 'basketball',
        name: 'Basketball',
        icon: '🏀',
        hasBlindTimer: false,
        rule: 'Classroom hoop showdown! Players take 3 shots (or face off head-to-head) to score bonus points!'
      }
    },
    {
      id: 'normal_dist_300',
      categoryId: 'normal_dist',
      categoryName: 'Normal Distribution',
      points: 300,
      prompt: `Sleigh cruising speeds are normally distributed with $\\mu = 500\\text{ mph}$ and $\\sigma = 40\\text{ mph}$. What proportion of flights have speeds <strong>between $460$ mph and $560$ mph</strong>?`,
      extraHtml: buildNormalCurveSvg({
        id: 'n300',
        mean: '500',
        sd: '40',
        unit: 'mph',
        shadeType: 'between',
        z1: -1.0,
        z2: 1.5,
        label1: '460 mph',
        label2: '560 mph',
        caption: 'Shaded middle area: P(460 < X < 560)'
      }),
      answerDisplay: `$0.7745$ (or $77.45\\%$)`,
      solution: `$z_1 = \\frac{460 - 500}{40} = -1.00$, $z_2 = \\frac{560 - 500}{40} = 1.50$. $P(460 < X < 560) = 0.9332 - 0.1587 = 0.7745$.`,
      grading: {
        type: 'probability',
        expected: 0.774538,
        tolerance: 0.003,
        placeholder: 'e.g., 0.7745 or 77.45%'
      }
    },
    {
      id: 'normal_dist_400',
      categoryId: 'normal_dist',
      categoryName: 'Normal Distribution',
      points: 400,
      prompt: `The weights of stuffed Christmas stockings are normally distributed with $\\mu = 18\\text{ oz}$ and $\\sigma = 3\\text{ oz}$. What weight is the cutoff for the <strong>heaviest $10\\%$</strong> of stockings?`,
      answerDisplay: `$21.84\\text{ oz}$`,
      solution: `The 90th percentile has $z \\approx 1.2816$. $x = \\mu + z\\sigma = 18 + (1.2816)(3) \\approx 21.84\\text{ oz}$.`,
      grading: {
        type: 'number',
        expected: 21.8448,
        tolerance: 0.06,
        unitHint: 'oz',
        placeholder: 'e.g., 21.84 oz'
      }
    },
    {
      id: 'normal_dist_500',
      categoryId: 'normal_dist',
      categoryName: 'Normal Distribution',
      points: 500,
      prompt: `The time it takes an elf to wrap a bike is normally distributed with a mean of $\\mu = 12\\text{ minutes}$ and an unknown standard deviation $\\sigma$. If $15\\%$ of elves take <strong>more than $15$ minutes</strong>, find the standard deviation $\\sigma$.`,
      answerDisplay: `$\\sigma \\approx 2.89\\text{ minutes}$`,
      solution: `$P(X > 15) = 0.15 \\Rightarrow P(X < 15) = 0.85 \\Rightarrow z \\approx 1.0364$. Solve $1.0364 = \\frac{15 - 12}{\\sigma} \\Rightarrow \\sigma = \\frac{3}{1.0364} \\approx 2.89\\text{ min}$.`,
      grading: {
        type: 'number',
        expected: 2.8946,
        tolerance: 0.05,
        unitHint: 'minutes',
        placeholder: 'e.g., 2.89 minutes'
      }
    },

    // ==================== CATEGORY 4: BINOMIAL DISTRIBUTION ====================
    {
      id: 'binomial_dist_100',
      categoryId: 'binomial_dist',
      categoryName: 'Binomial Distribution',
      points: 100,
      prompt: `Each Christmas stocking has a $30\\%$ chance of containing a peppermint candy cane, independent of other stockings. If you check $8$ stockings, what is the probability that <strong>exactly $3$</strong> contain a candy cane?`,
      answerDisplay: `$0.2541$ (or $25.41\\%$)`,
      solution: `$P(X = 3) = \\binom{8}{3}(0.30)^3(0.70)^5 \\approx 0.2541$.`,
      grading: {
        type: 'probability',
        expected: 0.25412184,
        tolerance: 0.003,
        placeholder: 'e.g., 0.2541 or 25.41%'
      }
    },
    {
      id: 'binomial_dist_200',
      categoryId: 'binomial_dist',
      categoryName: 'Binomial Distribution',
      points: 200,
      prompt: `Buddy throws $10$ snowballs at a target, with a $40\\%$ chance of hitting on each independent throw. What is the probability he hits the target <strong>at most $2$ times</strong> ($P(X \\le 2)$)?`,
      answerDisplay: `$0.1673$ (or $16.73\\%$)`,
      solution: `$P(X \\le 2) = P(X=0) + P(X=1) + P(X=2) \\approx 0.1673$ (Desmos <code>binomialdist(10, 0.40).cdf(0, 2)</code>).`,
      grading: {
        type: 'probability',
        expected: 0.16728975,
        tolerance: 0.003,
        placeholder: 'e.g., 0.1673 or 16.73%'
      }
    },
    {
      id: 'binomial_dist_300',
      categoryId: 'binomial_dist',
      categoryName: 'Binomial Distribution',
      points: 300,
      prompt: `Each of Santa's reindeer has a $75\\%$ chance of loving carrots, independently. Out of $6$ randomly chosen reindeer, what is the probability that <strong>at least $5$</strong> love carrots ($P(X \\ge 5)$)?`,
      answerDisplay: `$0.5339$ (or $53.39\\%$)`,
      solution: `$P(X \\ge 5) = P(X=5) + P(X=6) = \\binom{6}{5}(0.75)^5(0.25)^1 + (0.75)^6 \\approx 0.3560 + 0.1780 = 0.5339$.`,
      grading: {
        type: 'probability',
        expected: 0.53393555,
        tolerance: 0.003,
        placeholder: 'e.g., 0.5339 or 53.39%'
      },
      reindeerChallenge: {
        id: 'snake_game',
        name: 'The Snake Game',
        icon: '🐍',
        hasBlindTimer: false,
        rule: 'Players control remote-control snakes—whoever eats the most snake food wins!'
      }
    },
    {
      id: 'binomial_dist_400',
      categoryId: 'binomial_dist',
      categoryName: 'Binomial Distribution',
      points: 400,
      prompt: `In a sample of $40$ elves, $25\\%$ prefer peppermint hot cocoa. Let $X$ be the number of elves in the sample who prefer peppermint cocoa. Calculate the <strong>mean ($\\mu_X$)</strong> and <strong>standard deviation ($\\sigma_X$)</strong>.`,
      answerDisplay: `$\\mu_X = 10$ elves, $\\sigma_X \\approx 2.74$ elves`,
      solution: `$\\mu_X = np = 40(0.25) = 10$; $\\sigma_X = \\sqrt{np(1-p)} = \\sqrt{40(0.25)(0.75)} = \\sqrt{7.5} \\approx 2.7386$.`,
      grading: {
        type: 'mean_sd',
        expectedMean: 10,
        meanTolerance: 0.02,
        expectedSd: Math.sqrt(7.5),
        sdTolerance: 0.03,
        unitHint: 'elves'
      }
    },
    {
      id: 'binomial_dist_500',
      categoryId: 'binomial_dist',
      categoryName: 'Binomial Distribution',
      points: 500,
      prompt: `A box contains $60$ glass ornaments, and each ornament independently has a $15\\%$ chance of being fragile. Find the <strong>mean</strong> and <strong>standard deviation</strong> of the number of fragile ornaments in the box.`,
      answerDisplay: `$\\mu_X = 9$ ornaments, $\\sigma_X \\approx 2.77$ ornaments`,
      solution: `$\\mu_X = 60(0.15) = 9$; $\\sigma_X = \\sqrt{60(0.15)(0.85)} = \\sqrt{7.65} \\approx 2.7659$.`,
      grading: {
        type: 'mean_sd',
        expectedMean: 9,
        meanTolerance: 0.02,
        expectedSd: Math.sqrt(7.65),
        sdTolerance: 0.03,
        unitHint: 'ornaments'
      }
    },

    // ==================== CATEGORY 5: GEOMETRIC DISTRIBUTION ====================
    {
      id: 'geometric_dist_100',
      categoryId: 'geometric_dist',
      categoryName: 'Geometric Distribution',
      points: 100,
      prompt: `Each wrapped gift box has a $20\\%$ chance of hiding a golden ticket. An elf opens boxes one by one until finding the first golden ticket. What is the probability the first golden ticket is in the <strong>4th box</strong> ($P(X = 4)$)?`,
      answerDisplay: `$0.1024$ (or $10.24\\%$)`,
      solution: `$P(X = 4) = (1 - 0.20)^3(0.20) = (0.80)^3(0.20) = 0.1024$.`,
      grading: {
        type: 'probability',
        expected: 0.1024,
        tolerance: 0.003,
        placeholder: 'e.g., 0.1024 or 10.24%'
      }
    },
    {
      id: 'geometric_dist_200',
      categoryId: 'geometric_dist',
      categoryName: 'Geometric Distribution',
      points: 200,
      prompt: `On a foggy December night, there is a $35\\%$ chance Rudolph's nose glows brightly on any given test run. What is the probability it glows <strong>within the first $3$ tries</strong> ($P(X \\le 3)$)?`,
      answerDisplay: `$0.7254$ (or $72.54\\%$)`,
      solution: `$P(X \\le 3) = 1 - (1 - 0.35)^3 = 1 - (0.65)^3 \\approx 1 - 0.2746 = 0.7254$.`,
      grading: {
        type: 'probability',
        expected: 0.725375,
        tolerance: 0.003,
        placeholder: 'e.g., 0.7254 or 72.54%'
      }
    },
    {
      id: 'geometric_dist_300',
      categoryId: 'geometric_dist',
      categoryName: 'Geometric Distribution',
      points: 300,
      prompt: `Each holiday raffle ticket has a $25\\%$ chance of winning a prize. What is the probability it takes <strong>more than $4$ tickets</strong> ($P(X > 4)$) to get your first winner?`,
      answerDisplay: `$0.3164$ (or $31.64\\%$)`,
      solution: `$P(X > 4) = (1 - 0.25)^4 = (0.75)^4 \\approx 0.3164$.`,
      grading: {
        type: 'probability',
        expected: 0.31640625,
        tolerance: 0.003,
        placeholder: 'e.g., 0.3164 or 31.64%'
      }
    },
    {
      id: 'geometric_dist_400',
      categoryId: 'geometric_dist',
      categoryName: 'Geometric Distribution',
      points: 400,
      prompt: `In a giant jar of Christmas cookies, $12.5\\%$ ($1$ in $8$) are star-shaped. If you pull cookies one at a time (with replacement) until you get a star, what is the <strong>expected number of pulls</strong> ($\\mu_X$)?`,
      answerDisplay: `$8$ pulls`,
      solution: `$\\mu_X = \\frac{1}{p} = \\frac{1}{0.125} = 8$.`,
      grading: {
        type: 'number',
        expected: 8,
        tolerance: 0.02,
        unitHint: 'pulls',
        placeholder: 'e.g., 8'
      },
      reindeerChallenge: {
        id: 'radio_roulette',
        name: 'Radio Roulette Trivia',
        icon: '📻',
        hasBlindTimer: false,
        rule: 'Teacher plays a holiday song clip; teams ring in on buzzers to name the song and artist!'
      }
    },
    {
      id: 'geometric_dist_500',
      categoryId: 'geometric_dist',
      categoryName: 'Geometric Distribution',
      points: 500,
      prompt: `Each snowflake that lands on Santa's coat has a $20\\%$ chance of being a perfect 6-sided dendrite. If Santa inspects snowflakes until he finds his first perfect dendrite, find the <strong>mean ($\\mu_X$)</strong> and <strong>standard deviation ($\\sigma_X$)</strong> of the number of snowflakes inspected.`,
      answerDisplay: `$\\mu_X = 5$ snowflakes, $\\sigma_X \\approx 4.47$ snowflakes`,
      solution: `$\\mu_X = \\frac{1}{0.20} = 5$; $\\sigma_X = \\frac{\\sqrt{1 - p}}{p} = \\frac{\\sqrt{0.80}}{0.20} \\approx 4.4721$.`,
      grading: {
        type: 'mean_sd',
        expectedMean: 5,
        meanTolerance: 0.02,
        expectedSd: Math.sqrt(0.8) / 0.2,
        sdTolerance: 0.03,
        unitHint: 'snowflakes'
      }
    }
  ];

  const QUESTION_MAP = {};
  QUESTIONS.forEach((q) => {
    QUESTION_MAP[q.id] = q;
  });

  window.ReindeerQuestions = {
    CATEGORIES,
    POINTS,
    QUESTIONS,
    QUESTION_MAP,
    getById: (id) => QUESTION_MAP[id] || null,
    getByCell: (catId, pts) => QUESTION_MAP[`${catId}_${pts}`] || null
  };
})();
