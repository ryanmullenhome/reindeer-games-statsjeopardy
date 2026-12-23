/**
 * Custom Inline SVG Diagrams for Reindeer Games: Christmas Geometry Jeopardy
 * Crisp, high-contrast vector geometry diagrams tailored to exact problem values.
 */
window.ReindeerDiagrams = {
  "geo-100": `
    <svg viewBox="0 0 420 250" class="geo-svg" role="img" aria-label="Triangle with interior angles 2x degrees, 3x degrees, and 4x degrees">
      <defs>
        <pattern id="wrapDots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r="1.4" fill="#DC2626" opacity="0.14"/>
        </pattern>
      </defs>
      <!-- Triangle -->
      <polygon points="185,32 55,215 365,215" fill="url(#wrapDots)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Top angle arc (2x°) -->
      <path d="M 164,61 A 36,36 0 0,0 212,60" fill="none" stroke="#B91C1C" stroke-width="2.5"/>
      <!-- Bottom-left angle arc (3x°) -->
      <path d="M 97,215 A 42,42 0 0,0 79,181" fill="none" stroke="#15803D" stroke-width="2.5"/>
      <!-- Bottom-right angle arc (4x°) -->
      <path d="M 332,182 A 46,46 0 0,0 319,215" fill="none" stroke="#D97706" stroke-width="2.5"/>
      <!-- Labels -->
      <text x="186" y="88" text-anchor="middle" font-size="20" font-weight="700" fill="#B91C1C">2x°</text>
      <text x="112" y="198" text-anchor="middle" font-size="20" font-weight="700" fill="#15803D">3x°</text>
      <text x="302" y="198" text-anchor="middle" font-size="20" font-weight="700" fill="#B45309">4x°</text>
      <!-- Subtle festive corner note -->
      <text x="210" y="242" text-anchor="middle" font-size="13" font-weight="600" fill="#475569">Triangular Wrapping Paper</text>
    </svg>
  `,

  "geo-200": `
    <svg viewBox="0 0 460 190" class="geo-svg" role="img" aria-label="Line segment AC with point B between A and C, AB = 3x + 4, BC = 2x - 1, total AC = 38">
      <!-- Main segment AC -->
      <line x1="55" y1="88" x2="405" y2="88" stroke="#0F291E" stroke-width="4" stroke-linecap="round"/>
      <!-- Segment highlights -->
      <line x1="55" y1="88" x2="275" y2="88" stroke="#B91C1C" stroke-width="4.5"/>
      <line x1="275" y1="88" x2="405" y2="88" stroke="#15803D" stroke-width="4.5"/>
      <!-- Points A, B, C -->
      <circle cx="55" cy="88" r="7" fill="#0F291E" stroke="#F8FAFC" stroke-width="2"/>
      <circle cx="275" cy="88" r="7" fill="#D97706" stroke="#0F291E" stroke-width="2"/>
      <circle cx="405" cy="88" r="7" fill="#0F291E" stroke="#F8FAFC" stroke-width="2"/>
      <!-- Point Labels -->
      <text x="55" y="64" text-anchor="middle" font-size="20" font-weight="800" fill="#0F291E">A</text>
      <text x="275" y="64" text-anchor="middle" font-size="20" font-weight="800" fill="#0F291E">B</text>
      <text x="405" y="64" text-anchor="middle" font-size="20" font-weight="800" fill="#0F291E">C</text>
      <!-- Segment length labels -->
      <rect x="122" y="34" width="86" height="30" rx="8" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1.5"/>
      <text x="165" y="55" text-anchor="middle" font-size="18" font-weight="700" fill="#B91C1C">3x + 4</text>
      <rect x="299" y="34" width="82" height="30" rx="8" fill="#F0FDF4" stroke="#86EFAC" stroke-width="1.5"/>
      <text x="340" y="55" text-anchor="middle" font-size="18" font-weight="700" fill="#15803D">2x &minus; 1</text>
      <!-- Total bracket AC = 38 -->
      <path d="M 55,108 L 55,126 L 218,126 L 230,138 L 242,126 L 405,126 L 405,108" fill="none" stroke="#0F291E" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="180" y="143" width="100" height="32" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <text x="230" y="165" text-anchor="middle" font-size="18" font-weight="800" fill="#92400E">38 miles</text>
    </svg>
  `,

  "geo-300": `
    <svg viewBox="0 0 440 240" class="geo-svg" role="img" aria-label="Two intersecting lines forming vertical angles (5x - 12) degrees and (3x + 28) degrees">
      <!-- Intersecting candy cane lines -->
      <line x1="65" y1="45" x2="375" y2="195" stroke="#B91C1C" stroke-width="7" stroke-linecap="round"/>
      <line x1="65" y1="45" x2="375" y2="195" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="10 12" stroke-linecap="round"/>
      <line x1="65" y1="195" x2="375" y2="45" stroke="#B91C1C" stroke-width="7" stroke-linecap="round"/>
      <line x1="65" y1="195" x2="375" y2="45" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="10 12" stroke-linecap="round"/>
      <!-- Center vertex -->
      <circle cx="220" cy="120" r="5" fill="#0F291E"/>
      <!-- Left vertical angle arc -->
      <path d="M 176,99 A 49,49 0 0,0 176,141" fill="none" stroke="#0F291E" stroke-width="3"/>
      <path d="M 183,102 A 41,41 0 0,0 183,138" fill="none" stroke="#D97706" stroke-width="2"/>
      <!-- Right vertical angle arc -->
      <path d="M 264,99 A 49,49 0 0,1 264,141" fill="none" stroke="#0F291E" stroke-width="3"/>
      <path d="M 257,102 A 41,41 0 0,1 257,138" fill="none" stroke="#D97706" stroke-width="2"/>
      <!-- Angle Labels -->
      <rect x="26" y="101" width="128" height="38" rx="10" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <text x="90" y="126" text-anchor="middle" font-size="18" font-weight="800" fill="#0F291E">(5x &minus; 12)°</text>
      <rect x="286" y="101" width="128" height="38" rx="10" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <text x="350" y="126" text-anchor="middle" font-size="18" font-weight="800" fill="#0F291E">(3x + 28)°</text>
    </svg>
  `,

  "geo-500": `
    <svg viewBox="0 0 460 250" class="geo-svg" role="img" aria-label="Two parallel lines cut by a transversal showing same-side interior angles (4x + 15) degrees and (2x + 45) degrees">
      <!-- Parallel lines -->
      <line x1="40" y1="68" x2="420" y2="68" stroke="#0F291E" stroke-width="4" stroke-linecap="round"/>
      <line x1="40" y1="188" x2="420" y2="188" stroke="#0F291E" stroke-width="4" stroke-linecap="round"/>
      <!-- Parallel arrow marks -->
      <path d="M 92,58 L 106,68 L 92,78" fill="none" stroke="#15803D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 92,178 L 106,188 L 92,198" fill="none" stroke="#15803D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Decorative tiny Christmas light dots on parallel lines -->
      <circle cx="62" cy="68" r="4" fill="#DC2626"/><circle cx="385" cy="68" r="4" fill="#F59E0B"/>
      <circle cx="62" cy="188" r="4" fill="#16A34A"/><circle cx="385" cy="188" r="4" fill="#DC2626"/>
      <!-- Diagonal Transversal -->
      <line x1="150" y1="18" x2="290" y2="238" stroke="#B91C1C" stroke-width="4" stroke-linecap="round"/>
      <!-- Intersection points: top ~(182, 68), bottom ~(258, 188) -->
      <!-- Top same-side interior angle (right of transversal, below top line) -->
      <path d="M 226,68 A 44,44 0 0,1 206,105" fill="rgba(245,158,11,0.2)" stroke="#D97706" stroke-width="2.5"/>
      <!-- Bottom same-side interior angle (right of transversal, above bottom line) -->
      <path d="M 235,151 A 44,44 0 0,1 302,188" fill="rgba(22,163,74,0.18)" stroke="#15803D" stroke-width="2.5"/>
      <!-- Labels -->
      <rect x="234" y="80" width="128" height="34" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <text x="298" y="103" text-anchor="middle" font-size="17" font-weight="800" fill="#92400E">(4x + 15)°</text>
      <rect x="278" y="138" width="128" height="34" rx="8" fill="#F0FDF4" stroke="#22C55E" stroke-width="2"/>
      <text x="342" y="161" text-anchor="middle" font-size="17" font-weight="800" fill="#166534">(2x + 45)°</text>
    </svg>
  `,

  "tri-200": `
    <svg viewBox="0 0 460 245" class="geo-svg" role="img" aria-label="Triangle with remote interior angles 52 degrees and 73 degrees and an exterior angle labeled question mark">
      <!-- Extended base line -->
      <line x1="55" y1="195" x2="425" y2="195" stroke="#0F291E" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Triangle sides -->
      <polygon points="170,38 55,195 305,195" fill="rgba(217,119,6,0.08)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Top remote interior angle (52°) -->
      <path d="M 148,68 A 37,37 0 0,0 194,66" fill="none" stroke="#15803D" stroke-width="2.8"/>
      <!-- Bottom-left remote interior angle (73°) -->
      <path d="M 96,195 A 41,41 0 0,0 79,162" fill="none" stroke="#15803D" stroke-width="2.8"/>
      <!-- Exterior angle arc (?) -->
      <path d="M 281,167 A 37,37 0 0,1 342,195" fill="rgba(185,28,28,0.16)" stroke="#B91C1C" stroke-width="3"/>
      <!-- Labels -->
      <text x="172" y="96" text-anchor="middle" font-size="20" font-weight="800" fill="#15803D">52°</text>
      <text x="115" y="179" text-anchor="middle" font-size="20" font-weight="800" fill="#15803D">73°</text>
      <rect x="336" y="138" width="54" height="38" rx="10" fill="#FEF2F2" stroke="#DC2626" stroke-width="2.2"/>
      <text x="363" y="165" text-anchor="middle" font-size="23" font-weight="900" fill="#B91C1C">?</text>
      <text x="230" y="232" text-anchor="middle" font-size="13" font-weight="600" fill="#475569">Exterior Angle of Gingerbread Roof</text>
    </svg>
  `,

  "tri-300": `
    <svg viewBox="0 0 380 260" class="geo-svg" role="img" aria-label="Isosceles triangle with two congruent legs marked by tick marks and a 40 degree vertex angle at the top">
      <!-- Ornament loop -->
      <circle cx="190" cy="24" r="9" fill="none" stroke="#D97706" stroke-width="3"/>
      <rect x="180" y="31" width="20" height="8" rx="3" fill="#D97706"/>
      <!-- Isosceles triangle -->
      <polygon points="190,39 95,225 285,225" fill="rgba(22,163,74,0.10)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Congruence tick marks on legs -->
      <line x1="132" y1="127" x2="152" y2="137" stroke="#B91C1C" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="248" y1="127" x2="228" y2="137" stroke="#B91C1C" stroke-width="3.2" stroke-linecap="round"/>
      <!-- Vertex angle arc (40°) -->
      <path d="M 171,76 A 42,42 0 0,0 209,76" fill="rgba(245,158,11,0.22)" stroke="#D97706" stroke-width="2.5"/>
      <!-- Base angle arcs -->
      <path d="M 131,225 A 36,36 0 0,0 111,193" fill="none" stroke="#15803D" stroke-width="2.5"/>
      <path d="M 269,193 A 36,36 0 0,0 249,225" fill="none" stroke="#15803D" stroke-width="2.5"/>
      <!-- Labels -->
      <text x="190" y="103" text-anchor="middle" font-size="21" font-weight="800" fill="#B45309">40°</text>
      <text x="135" y="211" text-anchor="middle" font-size="18" font-weight="800" fill="#15803D">?</text>
      <text x="245" y="211" text-anchor="middle" font-size="18" font-weight="800" fill="#15803D">?</text>
      <text x="190" y="250" text-anchor="middle" font-size="13" font-weight="600" fill="#475569">Isosceles Tree Ornament</text>
    </svg>
  `,

  "tri-400": `
    <svg viewBox="0 0 490 255" class="geo-svg" role="img" aria-label="Triangle with remote interior angles (4x + 5) degrees and (3x + 25) degrees and exterior angle (9x + 10) degrees">
      <!-- Extended base -->
      <line x1="45" y1="200" x2="455" y2="200" stroke="#0F291E" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Triangle -->
      <polygon points="180,36 45,200 305,200" fill="rgba(185,28,28,0.06)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Arcs -->
      <path d="M 157,64 A 36,36 0 0,0 202,65" fill="none" stroke="#15803D" stroke-width="2.5"/>
      <path d="M 88,200 A 43,43 0 0,0 72,167" fill="none" stroke="#15803D" stroke-width="2.5"/>
      <path d="M 281,169 A 38,38 0 0,1 343,200" fill="rgba(185,28,28,0.16)" stroke="#B91C1C" stroke-width="3"/>
      <!-- Labels -->
      <rect x="131" y="76" width="102" height="32" rx="8" fill="#F0FDF4" stroke="#22C55E" stroke-width="1.8"/>
      <text x="182" y="98" text-anchor="middle" font-size="16" font-weight="800" fill="#166534">(4x + 5)°</text>

      <rect x="76" y="152" width="108" height="32" rx="8" fill="#F0FDF4" stroke="#22C55E" stroke-width="1.8"/>
      <text x="130" y="174" text-anchor="middle" font-size="16" font-weight="800" fill="#166534">(3x + 25)°</text>

      <rect x="332" y="142" width="122" height="34" rx="8" fill="#FEF2F2" stroke="#DC2626" stroke-width="2"/>
      <text x="393" y="165" text-anchor="middle" font-size="17" font-weight="800" fill="#B91C1C">(9x + 10)°</text>

      <text x="245" y="238" text-anchor="middle" font-size="13" font-weight="600" fill="#475569">Triangular Sleigh Banner</text>
    </svg>
  `,

  "cong-200": `
    <svg viewBox="0 0 420 265" class="geo-svg" role="img" aria-label="Two triangles ABD and CBD sharing vertical side BD with tick marks on AB and CB and angle arcs on angle ABD and angle CBD">
      <!-- Two triangles sharing vertical segment BD -->
      <polygon points="210,36 72,185 210,226" fill="rgba(22,163,74,0.08)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="210,36 348,185 210,226" fill="rgba(185,28,28,0.08)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Shared vertical side BD highlight -->
      <line x1="210" y1="36" x2="210" y2="226" stroke="#0F291E" stroke-width="4"/>
      <!-- Tick marks on AB and CB -->
      <line x1="133" y1="103" x2="149" y2="118" stroke="#B91C1C" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="287" y1="103" x2="271" y2="118" stroke="#B91C1C" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Angle arcs at B: ∠ABD and ∠CBD -->
      <path d="M 181,67 A 42,42 0 0,0 210,78" fill="rgba(245,158,11,0.22)" stroke="#D97706" stroke-width="2.8"/>
      <path d="M 210,78 A 42,42 0 0,0 239,67" fill="rgba(245,158,11,0.22)" stroke="#D97706" stroke-width="2.8"/>
      <!-- Vertex dots -->
      <circle cx="210" cy="36" r="4.5" fill="#0F291E"/>
      <circle cx="72" cy="185" r="4.5" fill="#0F291E"/>
      <circle cx="348" cy="185" r="4.5" fill="#0F291E"/>
      <circle cx="210" cy="226" r="4.5" fill="#0F291E"/>
      <!-- Vertex labels -->
      <text x="210" y="25" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">B</text>
      <text x="53" y="192" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">A</text>
      <text x="367" y="192" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">C</text>
      <text x="210" y="251" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">D</text>
    </svg>
  `,

  "cong-400": `
    <svg viewBox="0 0 460 250" class="geo-svg" role="img" aria-label="Bowtie figure with triangles EFX and STX meeting at X, showing angle E congruent to angle S and segment EX congruent to segment SX">
      <!-- Left triangle EFX -->
      <polygon points="75,55 75,195 230,125" fill="rgba(22,163,74,0.10)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Right triangle STX -->
      <polygon points="385,195 385,55 230,125" fill="rgba(185,28,28,0.10)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Angle arcs at E (top-left) and S (bottom-right) -->
      <path d="M 75,92 A 37,37 0 0,0 109,70" fill="rgba(245,158,11,0.28)" stroke="#D97706" stroke-width="3"/>
      <path d="M 385,158 A 37,37 0 0,0 351,180" fill="rgba(245,158,11,0.28)" stroke="#D97706" stroke-width="3"/>
      <!-- Tick marks on EX and SX -->
      <line x1="146" y1="100" x2="158" y2="79" stroke="#B91C1C" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="302" y1="171" x2="314" y2="150" stroke="#B91C1C" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Vertices -->
      <circle cx="75" cy="55" r="4.5" fill="#0F291E"/>
      <circle cx="75" cy="195" r="4.5" fill="#0F291E"/>
      <circle cx="230" cy="125" r="5" fill="#B91C1C"/>
      <circle cx="385" cy="55" r="4.5" fill="#0F291E"/>
      <circle cx="385" cy="195" r="4.5" fill="#0F291E"/>
      <!-- Vertex labels -->
      <text x="58" y="52" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">E</text>
      <text x="58" y="212" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">F</text>
      <text x="230" y="106" text-anchor="middle" font-size="21" font-weight="800" fill="#B91C1C">X</text>
      <text x="403" y="52" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">T</text>
      <text x="403" y="212" text-anchor="middle" font-size="21" font-weight="800" fill="#0F291E">S</text>
      <text x="230" y="236" text-anchor="middle" font-size="13" font-weight="600" fill="#475569">Given: &ang;E &cong; &ang;S and EX &cong; SX</text>
    </svg>
  `,

  "sim-200": `
    <svg viewBox="0 0 470 265" class="geo-svg" role="img" aria-label="Two similar triangular Christmas trees: smaller has base 4 ft and height 6 ft; larger has base 10 ft and height h">
      <!-- Small Tree -->
      <rect x="103" y="205" width="14" height="18" rx="2" fill="#78350F"/>
      <polygon points="110,115 62,205 158,205" fill="#15803D" fill-opacity="0.22" stroke="#15803D" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Small tree height -->
      <line x1="110" y1="115" x2="110" y2="205" stroke="#B91C1C" stroke-width="2.5" stroke-dasharray="6 4"/>
      <rect x="110" y="195" width="10" height="10" fill="none" stroke="#B91C1C" stroke-width="1.8"/>
      <text x="129" y="170" font-size="17" font-weight="800" fill="#B91C1C">6 ft</text>
      <text x="110" y="246" text-anchor="middle" font-size="18" font-weight="800" fill="#0F291E">4 ft</text>
      <!-- Star on small tree -->
      <text x="110" y="109" text-anchor="middle" font-size="18" fill="#D97706">★</text>

      <!-- Similarity symbol -->
      <text x="195" y="168" text-anchor="middle" font-size="30" font-weight="800" fill="#475569">~</text>

      <!-- Large Tree -->
      <rect x="319" y="205" width="22" height="20" rx="2" fill="#78350F"/>
      <polygon points="330,36 226,205 434,205" fill="#15803D" fill-opacity="0.22" stroke="#15803D" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Large tree height -->
      <line x1="330" y1="36" x2="330" y2="205" stroke="#B91C1C" stroke-width="2.5" stroke-dasharray="6 4"/>
      <rect x="330" y="193" width="12" height="12" fill="none" stroke="#B91C1C" stroke-width="1.8"/>
      <rect x="342" y="114" width="34" height="30" rx="7" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.8"/>
      <text x="359" y="135" text-anchor="middle" font-size="19" font-weight="800" fill="#B91C1C">h</text>
      <text x="330" y="246" text-anchor="middle" font-size="18" font-weight="800" fill="#0F291E">10 ft</text>
      <!-- Star on large tree -->
      <text x="330" y="30" text-anchor="middle" font-size="22" fill="#D97706">★</text>
    </svg>
  `,

  "sim-400": `
    <svg viewBox="0 0 490 250" class="geo-svg" role="img" aria-label="Indirect measurement sketch with a 6 ft snowman casting a 4 ft shadow and a tall Christmas tree casting a 22 ft shadow">
      <!-- Ground line -->
      <line x1="25" y1="204" x2="465" y2="204" stroke="#0F291E" stroke-width="3"/>

      <!-- Sun -->
      <circle cx="52" cy="40" r="18" fill="#FBBF24" stroke="#D97706" stroke-width="2"/>

      <!-- Snowman (left) -->
      <circle cx="88" cy="184" r="18" fill="#FFFFFF" stroke="#0F291E" stroke-width="2.5"/>
      <circle cx="88" cy="156" r="13" fill="#FFFFFF" stroke="#0F291E" stroke-width="2.5"/>
      <circle cx="88" cy="135" r="9.5" fill="#FFFFFF" stroke="#0F291E" stroke-width="2.5"/>
      <rect x="78" y="121" width="20" height="6" fill="#0F291E"/>
      <rect x="81" y="112" width="14" height="10" fill="#0F291E"/>
      <!-- Snowman height line & sun ray -->
      <line x1="88" y1="120" x2="152" y2="204" stroke="#D97706" stroke-width="2.2" stroke-dasharray="5 4"/>
      <!-- Snowman shadow -->
      <line x1="88" y1="204" x2="152" y2="204" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <text x="48" y="168" text-anchor="middle" font-size="16" font-weight="800" fill="#B91C1C">6 ft</text>
      <text x="122" y="229" text-anchor="middle" font-size="16" font-weight="800" fill="#334155">4 ft shadow</text>

      <!-- Giant Christmas Tree (right) -->
      <rect x="256" y="188" width="16" height="16" fill="#78350F"/>
      <polygon points="264,34 214,190 314,190" fill="#15803D" fill-opacity="0.28" stroke="#15803D" stroke-width="3" stroke-linejoin="round"/>
      <text x="264" y="28" text-anchor="middle" font-size="20" fill="#D97706">★</text>
      <!-- Tree height vertical & sun ray -->
      <line x1="264" y1="34" x2="264" y2="204" stroke="#B91C1C" stroke-width="2.2" stroke-dasharray="5 4"/>
      <line x1="264" y1="34" x2="438" y2="204" stroke="#D97706" stroke-width="2.2" stroke-dasharray="5 4"/>
      <!-- Tree shadow -->
      <line x1="264" y1="204" x2="438" y2="204" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <rect x="210" y="96" width="38" height="32" rx="8" fill="#FEF2F2" stroke="#DC2626" stroke-width="2"/>
      <text x="229" y="118" text-anchor="middle" font-size="19" font-weight="800" fill="#B91C1C">h</text>
      <text x="355" y="229" text-anchor="middle" font-size="17" font-weight="800" fill="#334155">22 ft shadow</text>
    </svg>
  `,

  "sim-500": `
    <svg viewBox="0 0 440 265" class="geo-svg" role="img" aria-label="Triangle ABC with parallel segment DE across the middle; AD = 6, DB = 4, DE = 9, and BC = question mark">
      <!-- Outer triangle ABC -->
      <polygon points="215,32 75,222 365,222" fill="rgba(22,163,74,0.06)" stroke="#0F291E" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Parallel segment DE (60% down from A to BC) -->
      <!-- At t = 0.6: D = (215 + 0.6*(-140), 32 + 0.6*190) = (131, 146); E = (215 + 0.6*150, 146) = (305, 146) -->
      <line x1="131" y1="146" x2="305" y2="146" stroke="#B91C1C" stroke-width="3.5"/>
      <!-- Parallel arrows on DE and BC -->
      <path d="M 244,139 L 256,146 L 244,153" fill="none" stroke="#B91C1C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 244,215 L 256,222 L 244,229" fill="none" stroke="#0F291E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Vertex dots -->
      <circle cx="215" cy="32" r="4.5" fill="#0F291E"/>
      <circle cx="75" cy="222" r="4.5" fill="#0F291E"/>
      <circle cx="365" cy="222" r="4.5" fill="#0F291E"/>
      <circle cx="131" cy="146" r="4.5" fill="#B91C1C"/>
      <circle cx="305" cy="146" r="4.5" fill="#B91C1C"/>
      <!-- Vertex labels -->
      <text x="215" y="22" text-anchor="middle" font-size="20" font-weight="800" fill="#0F291E">A</text>
      <text x="58" y="232" text-anchor="middle" font-size="20" font-weight="800" fill="#0F291E">B</text>
      <text x="382" y="232" text-anchor="middle" font-size="20" font-weight="800" fill="#0F291E">C</text>
      <text x="112" y="148" text-anchor="middle" font-size="19" font-weight="800" fill="#B91C1C">D</text>
      <text x="324" y="148" text-anchor="middle" font-size="19" font-weight="800" fill="#B91C1C">E</text>
      <!-- Dimension labels -->
      <rect x="130" y="72" width="32" height="28" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.6"/>
      <text x="146" y="92" text-anchor="middle" font-size="17" font-weight="800" fill="#92400E">6</text>

      <rect x="64" y="169" width="32" height="28" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.6"/>
      <text x="80" y="189" text-anchor="middle" font-size="17" font-weight="800" fill="#92400E">4</text>

      <rect x="195" y="114" width="34" height="26" rx="6" fill="#FEF2F2" stroke="#DC2626" stroke-width="1.6"/>
      <text x="212" y="133" text-anchor="middle" font-size="17" font-weight="800" fill="#B91C1C">9</text>

      <rect x="186" y="230" width="66" height="28" rx="7" fill="#FEF2F2" stroke="#DC2626" stroke-width="2"/>
      <text x="219" y="250" text-anchor="middle" font-size="17" font-weight="800" fill="#B91C1C">BC = ?</text>
    </svg>
  `
};
