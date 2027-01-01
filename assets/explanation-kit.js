/* Shared Swappable Explanation Kit (Summary / Direct-Illustration Comic / Friendly Textbook).
 * Provides ExplanationKit.register(), ExplanationKit.resolve(), and ExplanationKit.mount()
 * for both StemStudio workbenches and /play/ courses.
 */
window.ExplanationKit = (() => {
  const registry = new Map();
  let fullscreenDialog = null;
  let activeFsState = null;

  const SVG_PALETTE = {
    bg: "var(--surface, #FFFFFF)",
    panel: "var(--surface-low, #F4EFE4)",
    ink: "var(--ink, #19221F)",
    muted: "var(--muted, #4E5C57)",
    line: "var(--line-strong, #BFB39D)",
    accent: "var(--accent, #0F6E56)",
    soft: "var(--soft, #DCF2EA)",
    sky: "var(--sky, #0284C7)",
    skySoft: "var(--sky-soft, #D9EFFD)",
    skyInk: "var(--cat-numbers-ink, #0B4166)",
    amber: "var(--yellow, #E5A018)",
    amberSoft: "var(--yellow-soft, #FDECC8)",
    amberInk: "var(--cat-words-ink, #662D04)",
    violet: "var(--violet, #6D28D9)",
    violetSoft: "var(--violet-soft, #EDE6FE)",
    violetInk: "var(--cat-coding-ink, #2B2287)",
    coral: "var(--coral, #DC5434)",
    coralInk: "var(--warn-ink, #842B0B)",
    warnSoft: "var(--warn-soft, #FFE4D6)",
    success: "var(--success, #15803D)",
    successSoft: "var(--success-soft, #D4F3E0)",
    greenInk: "var(--cat-science-ink, #0A4634)",
  };

  function esc(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function clip(str, max = 32) {
    const s = String(str ?? "").replace(/\s+/g, " ").trim();
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  }

  function normKey(id) {
    return String(id || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function hasCJK(str) {
    return /[\u4e00-\u9fff]/.test(String(str || ""));
  }

  function svgWrap(inner, ariaLabel) {
    return `<svg viewBox="0 0 280 150" role="img" aria-label="${esc(ariaLabel || "Concept diagram")}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${inner}</svg>`;
  }

  function svgFrame(title, subtitle) {
    return (
      `<rect x="4" y="4" width="272" height="142" rx="12" fill="${SVG_PALETTE.bg}" stroke="${SVG_PALETTE.line}" stroke-width="1.5"/>` +
      (title
        ? `<text x="14" y="21" font-size="11" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(clip(title, 34))}</text>`
        : "") +
      (subtitle
        ? `<text x="266" y="21" text-anchor="end" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(subtitle, 20))}</text>`
        : "")
    );
  }

  // ---------------------------------------------------------------------------
  // Authored Flagship Multi-Page Comic & Friendly Textbook Banks
  // ---------------------------------------------------------------------------
  const FLAGSHIP_SPECS = {
    "dna-to-mrna-codon-translator": {
      summary: {
        paragraphs: [
          "Inside every living cell, DNA sits safely tucked inside the nucleus like a master recipe book written with four letters: A, T, C, and G.",
          "To build a protein without risking the master book, RNA polymerase unzips one gene and writes a single-stranded mRNA copy—pairing T→A, C↔G, and swapping Uracil (U) whenever DNA reads A.",
          "That mRNA ribbon slips out to a ribosome, which reads three letters at a time (a codon) and snaps the matching amino acid onto a growing protein chain.",
        ],
        formula: "DNA → mRNA: T→A, A→U, C→G, G→C   |   Start codon: AUG → Met",
        note: "4³ = 64 possible 3-letter codons encode 20 amino acids plus stop signals.",
      },
      comic: {
        pages: [
          {
            title: "Page 1 · Unzipping the DNA Double Helix",
            panels: [
              {
                title: "Complementary DNA Rungs",
                caption: "Before copying begins, A pairs with T (2 hydrogen bonds) and C pairs with G (3 hydrogen bonds).",
                svgHtml: svgWrap(
                  svgFrame("DNA Base-Pair Ladder", "Double Helix") +
                    `<line x1="50" y1="38" x2="50" y2="132" stroke="${SVG_PALETTE.sky}" stroke-width="5" stroke-linecap="round"/>` +
                    `<line x1="230" y1="38" x2="230" y2="132" stroke="${SVG_PALETTE.violet}" stroke-width="5" stroke-linecap="round"/>` +
                    [
                      [50, "T", "A", "2 H-bonds", SVG_PALETTE.amberSoft, SVG_PALETTE.amberInk],
                      [82, "A", "T", "2 H-bonds", SVG_PALETTE.skySoft, SVG_PALETTE.skyInk],
                      [114, "C", "G", "3 H-bonds", SVG_PALETTE.successSoft, SVG_PALETTE.greenInk],
                    ]
                      .map(
                        ([y, l, r, hb, bg, fg]) =>
                          `<rect x="64" y="${y - 12}" width="44" height="22" rx="6" fill="${bg}" stroke="${SVG_PALETTE.line}"/>` +
                          `<text x="86" y="${y + 3}" text-anchor="middle" font-size="12" font-weight="800" fill="${fg}">${l}</text>` +
                          `<line x1="112" y1="${y - 1}" x2="168" y2="${y - 1}" stroke="${SVG_PALETTE.line}" stroke-width="2" stroke-dasharray="3 3"/>` +
                          `<text x="140" y="${y - 5}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${SVG_PALETTE.muted}">${hb}</text>` +
                          `<rect x="172" y="${y - 12}" width="44" height="22" rx="6" fill="${bg}" stroke="${SVG_PALETTE.line}"/>` +
                          `<text x="194" y="${y + 3}" text-anchor="middle" font-size="12" font-weight="800" fill="${fg}">${r}</text>`,
                      )
                      .join(""),
                  "DNA complementary base pairs T-A and C-G",
                ),
              },
              {
                title: "Template Strand Opens (3' → 5')",
                caption: "Helicase separates the hydrogen bonds so the 3'→5' template strand (T-A-C) is exposed.",
                svgHtml: svgWrap(
                  svgFrame("DNA Zipper Opens", "3' → 5' template") +
                    `<path d="M 24 52 L 105 52 L 145 36 L 256 36" fill="none" stroke="${SVG_PALETTE.sky}" stroke-width="4" stroke-linecap="round"/>` +
                    `<path d="M 24 110 L 105 110 L 145 126 L 256 126" fill="none" stroke="${SVG_PALETTE.violet}" stroke-width="4" stroke-linecap="round"/>` +
                    `<polygon points="102,81 124,68 124,94" fill="${SVG_PALETTE.amber}" stroke="${SVG_PALETTE.ink}" stroke-width="1.2"/>` +
                    `<text x="64" y="84" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Zipper</text>` +
                    [
                      [160, "T"],
                      [198, "A"],
                      [236, "C"],
                    ]
                      .map(
                        ([x, b]) =>
                          `<rect x="${x - 14}" y="98" width="28" height="22" rx="5" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                          `<text x="${x}" y="113" text-anchor="middle" font-size="12" font-weight="800" fill="${SVG_PALETTE.ink}">${b}</text>`,
                      )
                      .join("") +
                    `<text x="198" y="64" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Exposed template: T-A-C</text>`,
                  "DNA strand unzipping to expose T-A-C template",
                ),
              },
            ],
          },
          {
            title: "Page 2 · RNA Polymerase Transcription (A → U)",
            panels: [
              {
                title: "Base-Pairing Rule: T→A, A→U, C→G",
                caption: "RNA uses Uracil (U) instead of Thymine (T). Every template A pairs with U!",
                svgHtml: svgWrap(
                  svgFrame("RNA Polymerase Pairing", "No T in mRNA!") +
                    [
                      [42, "T", "A", SVG_PALETTE.skySoft, "T→A"],
                      [112, "A", "U", SVG_PALETTE.amberSoft, "A→U"],
                      [182, "C", "G", SVG_PALETTE.successSoft, "C→G"],
                    ]
                      .map(
                        ([x, dna, rna, rnaBg, rule]) =>
                          `<rect x="${x}" y="38" width="46" height="24" rx="6" fill="${SVG_PALETTE.panel}" stroke="${SVG_PALETTE.line}"/>` +
                          `<text x="${x + 23}" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="${SVG_PALETTE.ink}">DNA ${dna}</text>` +
                          `<line x1="${x + 23}" y1="64" x2="${x + 23}" y2="86" stroke="${SVG_PALETTE.accent}" stroke-width="2.5"/>` +
                          `<polygon points="${x + 23},91 ${x + 18},83 ${x + 28},83" fill="${SVG_PALETTE.accent}"/>` +
                          `<text x="${x + 23}" y="79" text-anchor="middle" font-size="8.5" font-weight="800" fill="${SVG_PALETTE.violetInk}">${rule}</text>` +
                          `<rect x="${x}" y="94" width="46" height="26" rx="6" fill="${rnaBg}" stroke="${SVG_PALETTE.accent}" stroke-width="1.6"/>` +
                          `<text x="${x + 23}" y="111" text-anchor="middle" font-size="12" font-weight="800" fill="${SVG_PALETTE.ink}">RNA ${rna}</text>`,
                      )
                      .join("") +
                    `<text x="140" y="137" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">Uracil (U) pairs with Adenine (A)</text>`,
                  "RNA transcription base pairing T to A, A to U, C to G",
                ),
              },
              {
                title: "mRNA Ribbon Peels Off (5' → 3')",
                caption: "Template T-A-C becomes mRNA A-U-G, ready to carry the message out of the nucleus.",
                svgHtml: svgWrap(
                  svgFrame("5' → 3' mRNA Transcript", "A-U-G formed") +
                    `<ellipse cx="140" cy="78" rx="92" ry="34" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}" stroke-width="1.5" stroke-dasharray="5 3"/>` +
                    `<text x="140" y="40" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.violetInk}">RNA Polymerase</text>` +
                    `<line x1="28" y1="68" x2="252" y2="68" stroke="${SVG_PALETTE.sky}" stroke-width="3"/>` +
                    `<line x1="28" y1="100" x2="252" y2="100" stroke="${SVG_PALETTE.amber}" stroke-width="3.5"/>` +
                    [
                      [76, "T", "A"],
                      [140, "A", "U"],
                      [204, "C", "G"],
                    ]
                      .map(
                        ([x, d, r]) =>
                          `<rect x="${x - 16}" y="54" width="32" height="20" rx="5" fill="${SVG_PALETTE.bg}" stroke="${SVG_PALETTE.sky}"/>` +
                          `<text x="${x}" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.ink}">${d}</text>` +
                          `<rect x="${x - 16}" y="88" width="32" height="22" rx="5" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                          `<text x="${x}" y="103" text-anchor="middle" font-size="11.5" font-weight="800" fill="${SVG_PALETTE.ink}">${r}</text>`,
                      )
                      .join("") +
                    `<text x="140" y="133" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.ink}">mRNA: 5' — A - U - G — 3'</text>`,
                  "RNA polymerase synthesizing 5-prime to 3-prime mRNA A-U-G",
                ),
              },
            ],
          },
          {
            title: "Page 3 · Ribosome Codon Docking & Translation",
            panels: [
              {
                title: "Codon A-U-G Docks in the Ribosome",
                caption: "A tRNA with matching anticodon U-A-C carries Methionine (Met) straight to the AUG start codon.",
                svgHtml: svgWrap(
                  svgFrame("Ribosome Codon Docking", "Translation") +
                    `<rect x="52" y="42" width="176" height="72" rx="34" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}" stroke-width="2"/>` +
                    `<rect x="108" y="32" width="64" height="22" rx="11" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                    `<text x="140" y="47" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">Met</text>` +
                    `<rect x="106" y="60" width="68" height="20" rx="6" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                    `<text x="140" y="74" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">tRNA: UAC</text>` +
                    `<line x1="22" y1="100" x2="258" y2="100" stroke="${SVG_PALETTE.amber}" stroke-width="4"/>` +
                    `<rect x="100" y="88" width="80" height="22" rx="6" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                    `<text x="140" y="103" text-anchor="middle" font-size="11.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">A - U - G</text>` +
                    `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Codon AUG + Anticodon UAC ⇒ Start (Met)</text>`,
                  "Ribosome docking tRNA anticodon UAC to mRNA codon AUG carrying Met",
                ),
              },
              {
                title: "Growing Amino-Acid Chain",
                caption: "Codon by codon (AUG → GGC → GAA), the ribosome links amino acids into a folded protein.",
                svgHtml: svgWrap(
                  svgFrame("Central Dogma Protein Chain", "4³ = 64 codons") +
                    [
                      [46, "AUG", "Met", SVG_PALETTE.successSoft],
                      [122, "GGC", "Gly", SVG_PALETTE.skySoft],
                      [198, "GAA", "Glu", SVG_PALETTE.violetSoft],
                    ]
                      .map(
                        ([x, cod, aa, bg], i) =>
                          (i > 0
                            ? `<line x1="${x - 28}" y1="58" x2="${x - 4}" y2="58" stroke="${SVG_PALETTE.ink}" stroke-width="2.5"/>`
                            : "") +
                          `<circle cx="${x + 18}" cy="58" r="21" fill="${bg}" stroke="${SVG_PALETTE.accent}" stroke-width="1.8"/>` +
                          `<text x="${x + 18}" y="62" text-anchor="middle" font-size="11.5" font-weight="800" fill="${SVG_PALETTE.ink}">${aa}</text>` +
                          `<rect x="${x - 4}" y="94" width="44" height="22" rx="6" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                          `<text x="${x + 18}" y="109" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">${cod}</text>`,
                      )
                      .join("") +
                    `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">DNA ──transcription──▶ mRNA ──translation──▶ Protein</text>`,
                  "Protein chain Met-Gly-Glu translated from codons AUG-GGC-GAA",
                ),
              },
            ],
          },
        ],
      },
      textbook: {
        sections: [
          {
            heading: "1. Core Intuition",
            body: "DNA stays protected inside the nucleus like an original blueprint. When a cell needs a specific protein, it transcribes only that gene into disposable messenger RNA (mRNA) using complementary base pairing, then translates triplets of mRNA bases into amino acids at a ribosome.",
          },
          {
            heading: "2. Step-by-Step Worked Example",
            body: "Suppose the DNA template triplet is 3'-T A C-5'.\n1) Match each base using RNA rules (T→A, A→U, C→G, G→C): T pairs with A, A pairs with U, and C pairs with G.\n2) The mRNA codon is 5'-A U G-3'.\n3) At the ribosome, AUG is the universal Start codon, recruiting tRNA carrying Methionine (Met).",
            formula: "DNA: T-A-C  →  mRNA: A-U-G  →  Amino Acid: Start (Met)",
          },
          {
            heading: "3. Formal Rule, Notation & Edge Cases",
            body: "RNA strands substitute Uracil (U) for Thymine (T) and use ribose sugar instead of deoxyribose. Because 4 bases taken 3 at a time give 4³ = 64 codons for 20 amino acids, the genetic code is degenerate (multiple codons can specify the same amino acid, e.g., GAA and GAG both encode Glutamate), while UAA, UAG, and UGA act as Stop codons.",
          },
          {
            heading: "4. Real-World Application & Common Pitfalls",
            body: "mRNA vaccines deliver pre-transcribed mRNA directly to ribosomes so cells safely build a harmless spike-protein fragment for immune training. Common pitfall: forgetting to replace T with U on the mRNA side, or reading the coding strand instead of the complementary 3'→5' template strand.",
          },
        ],
      },
    },

    "shelter-loft": {
      summary: {
        paragraphs: [
          "Dead air trapped inside dry leaves, pine needles, or snow slows heat loss far better than heavy wet earth.",
          "Your warm body heats the thin pocket of air around you; without a roof and a thick ground pad, warm air rises away by convection and cold soil drains heat by conduction.",
        ],
        formula: "Q_loss = k·A·ΔT / d   (thick dry loft d lowers heat flux)",
        note: "Dry loft reduces convective air movement and traps insulating pockets.",
      },
      comic: {
        pages: [
          {
            title: "Page 1 · Conduction vs Trapped Dead-Air Loft",
            panels: [
              {
                title: "Bare Ground Steals Heat Fast",
                caption: "Lying directly on damp ground conducts body heat straight downward while wind sweeps warm air up.",
                svgHtml: svgWrap(
                  svgFrame("Without Insulation", "High heat loss") +
                    `<rect x="18" y="106" width="244" height="28" rx="6" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                    `<text x="140" y="124" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">Cold Damp Soil (Conduction ↓)</text>` +
                    `<rect x="84" y="84" width="112" height="18" rx="9" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                    `<text x="140" y="97" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.amberInk}">37°C Body</text>` +
                    `<path d="M 102 82 Q 94 58 106 38 M 140 82 Q 132 56 144 36 M 178 82 Q 170 58 182 38" fill="none" stroke="${SVG_PALETTE.coral}" stroke-width="2.5"/>` +
                    `<text x="140" y="34" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.coralInk}">Warm air escapes ↑ (Convection)</text>`,
                  "Heat loss through ground conduction and open convection",
                ),
              },
              {
                title: "Debris Loft & Ground Pad Trap Air",
                caption: "A thick dry mattress (d ≥ 15 cm) plus low ceiling traps still dead-air pockets around you.",
                svgHtml: svgWrap(
                  svgFrame("Insulated Shelter Loft", "Heat stays in") +
                    `<polygon points="44,106 140,38 236,106" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}" stroke-width="2"/>` +
                    `<rect x="64" y="96" width="152" height="16" rx="6" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                    `<text x="140" y="108" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Thick Dry Leaf Pad (R-value ↑)</text>` +
                    `<rect x="92" y="76" width="96" height="16" rx="8" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                    `<text x="140" y="88" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">Trapped Warm Air</text>` +
                    `<text x="140" y="133" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Small air volume + dry loft = low Q_loss</text>`,
                  "Debris shelter with thick ground pad trapping warm dead air",
                ),
              },
            ],
          },
          {
            title: "Page 2 · Thickness Law & Moisture Trap",
            panels: [
              {
                title: "Doubling Thickness Halves Conduction",
                caption: "Heat flow drops inversely with insulation thickness d: doubling dry loft cuts ground loss by 50%.",
                svgHtml: svgWrap(
                  svgFrame("Heat Flux vs Pad Thickness d", "Q ∝ 1/d") +
                    `<line x1="40" y1="116" x2="248" y2="116" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                    `<line x1="40" y1="36" x2="40" y2="116" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                    `<path d="M 52 42 Q 90 92 240 108" fill="none" stroke="${SVG_PALETTE.coral}" stroke-width="3"/>` +
                    `<circle cx="72" cy="64" r="4" fill="${SVG_PALETTE.coral}"/><text x="114" y="64" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">5 cm → Fast chill</text>` +
                    `<circle cx="172" cy="100" r="4" fill="${SVG_PALETTE.success}"/><text x="174" y="92" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">20 cm → Cozy!</text>` +
                    `<text x="144" y="134" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">Thickness d (cm)</text>`,
                  "Graph showing heat loss dropping as insulation thickness increases",
                ),
              },
              {
                title: "Air vs Water Conductivity",
                caption: "Water conducts heat ~24× faster than still air—staying dry keeps R-value high!",
                svgHtml: svgWrap(
                  svgFrame("Thermal Conductivity k", "Dry vs Wet") +
                    `<rect x="34" y="52" width="32" height="22" rx="5" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                    `<text x="74" y="67" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.ink}">Still Air: k = 0.026 W/mK (Great)</text>` +
                    `<rect x="34" y="88" width="184" height="22" rx="5" fill="${SVG_PALETTE.warnSoft}" stroke="${SVG_PALETTE.coral}"/>` +
                    `<text x="126" y="103" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.coralInk}">Water: k = 0.60 W/mK (~24× worse!)</text>` +
                    `<text x="140" y="133" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Keep debris fluffy &amp; off wet ground</text>`,
                  "Bar comparison of thermal conductivity between dry air and water",
                ),
              },
            ],
          },
        ],
      },
      textbook: {
        sections: [
          {
            heading: "1. Core Intuition",
            body: "Warmth in a shelter comes from trapping tiny pockets of motionless air, not from heavy walls. Compressed or wet insulation squeezes air out and lets heat race straight to the ground.",
          },
          {
            heading: "2. Step-by-Step Worked Example",
            body: "If ground temperature is 2°C and your body layer is 32°C (ΔT = 30 K), thickening a dry leaf bed from d = 5 cm to d = 20 cm increases thickness 4×—cutting conductive heat loss Q = kAΔT/d to one-quarter!",
            formula: "Q₂ / Q₁ = d₁ / d₂ = 5 cm / 20 cm = 0.25 (75% less heat loss)",
          },
          {
            heading: "3. Formal Rule, Notation & Edge Cases",
            body: "Fourier's law of heat conduction gives Q = k·A·(T_body − T_ground)/d, or ΔT / R_total where R = d/k. Keep internal shelter volume tight enough that body heat (~80–100 W resting) warms the trapped air without convective drafts.",
          },
          {
            heading: "4. Real-World Application & Common Pitfalls",
            body: "The same dead-air principle governs double-pane windows, down jackets, and polar igloos. Common pitfall: piling a giant roof while leaving a bare sleeping pad—ground conduction steals heat fastest!",
          },
        ],
      },
    },

    "kirchhoff-loops": {
      summary: {
        paragraphs: [
          "Charge never piles up at a wire junction: every amp flowing into a node must flow back out along the outgoing branches (Kirchhoff's Current Law, KCL).",
          "Walking completely around any closed circuit loop brings you back to the exact same electric potential—so battery rises equal resistor drops (Kirchhoff's Voltage Law, KVL).",
        ],
        formula: "KCL: Σ I_in = Σ I_out   |   KVL: Σ ΔV_loop = 0",
        note: "KCL expresses conservation of electric charge; KVL expresses conservation of energy.",
      },
      comic: {
        pages: [
          {
            title: "Page 1 · KCL Current Split & KVL Loop Balance",
            panels: [
              {
                title: "Node A: Traffic Split (KCL)",
                caption: "Just like river forks, current entering Node A splits cleanly: I₁ = I₂ + I₃.",
                svgHtml: svgWrap(
                  svgFrame("Kirchhoff's Current Law", "At Node A") +
                    `<line x1="28" y1="74" x2="140" y2="74" stroke="${SVG_PALETTE.amber}" stroke-width="5"/>` +
                    `<line x1="140" y1="74" x2="252" y2="74" stroke="${SVG_PALETTE.violet}" stroke-width="4"/>` +
                    `<line x1="140" y1="74" x2="140" y2="128" stroke="${SVG_PALETTE.sky}" stroke-width="4"/>` +
                    `<circle cx="140" cy="74" r="9" fill="${SVG_PALETTE.accent}" stroke="${SVG_PALETTE.bg}" stroke-width="2"/>` +
                    `<text x="80" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.ink}">I₁ → 2.0 A</text>` +
                    `<text x="200" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">I₂ → 0.5 A</text>` +
                    `<text x="192" y="114" font-size="11" font-weight="800" fill="${SVG_PALETTE.skyInk}">I₃ ↓ 1.5 A</text>` +
                    `<text x="140" y="140" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">2.0 A = 0.5 A + 1.5 A ✓</text>`,
                  "Current splitting at a junction node I1 = I2 + I3",
                ),
              },
              {
                title: "Closed Loop Elevation (KVL)",
                caption: "Climbing +12 V up the battery and dropping −7.5 V and −4.5 V across resistors returns to 0 V.",
                svgHtml: svgWrap(
                  svgFrame("Kirchhoff's Voltage Law", "Loop sum = 0 V") +
                    `<rect x="34" y="42" width="212" height="72" rx="10" fill="none" stroke="${SVG_PALETTE.amber}" stroke-width="3.5"/>` +
                    `<rect x="20" y="64" width="32" height="28" rx="6" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                    `<text x="36" y="82" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">+12V</text>` +
                    `<rect x="112" y="30" width="56" height="24" rx="6" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                    `<text x="140" y="46" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.skyInk}">−7.5 V</text>` +
                    `<rect x="214" y="64" width="46" height="28" rx="6" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                    `<text x="237" y="82" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.violetInk}">−4.5V</text>` +
                    `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">+12 − 7.5 − 4.5 = 0.00 V ✓</text>`,
                  "Voltage rises and drops summing to zero around a closed loop",
                ),
              },
            ],
          },
          {
            title: "Page 2 · Nodal Analysis Solving V_A",
            panels: [
              {
                title: "Write Conductance Balance at Node A",
                caption: "Express each branch current using (V_A − V_source)/R and solve one linear equation for V_A.",
                svgHtml: svgWrap(
                  svgFrame("Nodal Equation at V_A", "G = 1/R") +
                    `<rect x="20" y="40" width="240" height="44" rx="10" fill="${SVG_PALETTE.panel}" stroke="${SVG_PALETTE.line}"/>` +
                    `<text x="140" y="59" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.ink}">(V_A−12)/4 + V_A/3 + (V_A−6)/6 = 0</text>` +
                    `<text x="140" y="76" text-anchor="middle" font-size="10" font-weight="700" fill="${SVG_PALETTE.skyInk}">V_A · (1/4 + 1/3 + 1/6) = 12/4 + 6/6 = 4</text>` +
                    `<rect x="64" y="96" width="152" height="28" rx="8" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                    `<text x="140" y="114" text-anchor="middle" font-size="11.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">V_A = 4 / 0.75 = 5.33 V</text>`,
                  "Nodal analysis equation solving V_A = 5.33 V",
                ),
              },
              {
                title: "Equal Sources Cancel Center Current",
                caption: "When V₁ = V₂ across symmetric resistors, currents balance and voltage drops mirror cleanly.",
                svgHtml: svgWrap(
                  svgFrame("Balanced Bridge Symmetry", "V₁ = V₂") +
                    `<circle cx="74" cy="78" r="24" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}" stroke-width="2"/>` +
                    `<text x="74" y="82" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.skyInk}">V₁=6V</text>` +
                    `<circle cx="206" cy="78" r="24" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}" stroke-width="2"/>` +
                    `<text x="206" y="82" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.skyInk}">V₂=6V</text>` +
                    `<line x1="98" y1="78" x2="182" y2="78" stroke="${SVG_PALETTE.line}" stroke-width="3" stroke-dasharray="4 3"/>` +
                    `<text x="140" y="68" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.greenInk}">ΔV = 0 V</text>` +
                    `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Zero potential difference ⇒ zero bridge current</text>`,
                  "Balanced equal voltages producing zero differential current",
                ),
              },
            ],
          },
        ],
      },
      textbook: {
        sections: [
          {
            heading: "1. Core Intuition",
            body: "Electricity obeys strict conservation books. Charge cannot vanish at a fork (KCL), and energy per coulomb (voltage) must sum to zero around any round-trip walk (KVL).",
          },
          {
            heading: "2. Step-by-Step Worked Example",
            body: "With V₁ = 12 V, V₂ = 6 V, R₁ = 4 Ω, R₂ = 6 Ω, R₃ = 3 Ω to ground:\n1) Sum currents leaving node A: (V_A − 12)/4 + V_A/3 + (V_A − 6)/6 = 0.\n2) Multiply by 12: 3(V_A−12) + 4V_A + 2(V_A−6) = 0 → 9V_A = 48 → V_A = 5.33 V.\n3) Branch currents: I₁ = 1.67 A in, I₃ = 1.78 A down, I₂ = −0.11 A.",
            formula: "G_total · V_A = V₁/R₁ + V₂/R₂   ⇒   V_A = 48 / 9 ≈ 5.33 V",
          },
          {
            heading: "3. Formal Rule, Notation & Edge Cases",
            body: "KCL holds in lumped-element circuits whenever no net charge accumulates at nodes; KVL holds when changing magnetic flux through the loop is negligible (∇×E ≈ 0). Negative current simply means actual flow is opposite the chosen reference arrow.",
          },
          {
            heading: "4. Real-World Application & Common Pitfalls",
            body: "SPICE circuit simulators assemble KCL conductance matrices (G·v = i) to solve millions of transistor nodes simultaneously. Common pitfall: mixing up arrow directions when summing I_in vs I_out.",
          },
        ],
      },
    },
  };

  const ALIASES = {
    "dna-to-mrna": "dna-to-mrna-codon-translator",
    "dna-mrna": "dna-to-mrna-codon-translator",
    "shelter-loft": "shelter-loft",
    "kirchhoff-loops": "kirchhoff-loops",
    "kirchhoff-kcl-kvl": "kirchhoff-loops",
  };

  function register(id, spec) {
    if (!id || !spec) return;
    registry.set(normKey(id), spec);
  }

  // ---------------------------------------------------------------------------
  // Authoritative App-First Domain Classifier (B2)
  // ---------------------------------------------------------------------------
  const APP_DOMAIN_MAP = {
    rl: "rl",
    learning: "ml",
    circuits: "circuits",
    electrical: "circuits",
    electricity: "circuits",
    survival: "survival",
    quantum: "quantum",
    algorithms: "cs",
    computers: "cs",
    internet: "cs",
    distributed: "cs",
    systems: "cs",
    backend: "cs",
    web: "cs",
    linux: "cs",
    terminals: "cs",
    boolean: "cs",
    computation: "cs",
    programming: "cs",
    coding: "cs",
    vim: "cs",
    self_driving: "cs",
    vision: "cs",
    graphics: "cs",
    cad: "cs",
    robotics: "cs",
    biology: "biology",
    medicine: "biology",
    calculus: "calculus",
    differentials: "calculus",
    differential_equations: "calculus",
    multivariable: "calculus",
    linear_algebra: "linalg",
    vectors: "linalg",
    complex_numbers: "linalg",
    statistics: "probability",
    combinatorics: "probability",
    physics: "mechanics",
    physical: "mechanics",
    mechanical: "mechanics",
    civil: "mechanics",
    cars: "mechanics",
    math: "math",
    fractions: "math",
    long_division: "math",
    algebra: "math",
    high_school_math: "math",
    geometry: "math",
    geometry_lab: "math",
    writing: "humanities",
    law: "humanities",
    music_theory: "humanities",
  };

  function inferDomain(chapter, context) {
    const rawApp = String(context?.appId || "")
      .trim()
      .toLowerCase()
      .replace(/^baby_/, "");
    if (rawApp && APP_DOMAIN_MAP[rawApp]) {
      return APP_DOMAIN_MAP[rawApp];
    }

    // Fallback: word-boundary regexes on title + prompt ONLY (never answer/summary substrings)
    const text = [chapter?.title, chapter?.name, chapter?.prompt]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (/\b(dna|mrna|rna|codon|gene|osmosis|cell|allele|hardy|enzyme|lung|heart|kidney|reflex|blood|biology|medicine)\b/.test(text))
      return "biology";
    if (/\b(bellman|mdp|q-value|discount|bandit|epsilon|actor|critic|reinforcement)\b/.test(text))
      return "rl";
    if (/\b(neuron|relu|backprop|backpropagation|gradient\s+descent|transformer|attention|loss)\b/.test(text))
      return "ml";
    if (/\b(circuit|ohm|ohms|kirchhoff|volt|voltage|resistor|capacitor|inductor|diode|opamp|transistor|nyquist|fourier|watt|rlc)\b/.test(text))
      return "circuits";
    if (/\b(shelter|compass|polaris|declination|water\s+filter|boil|hypothermia|wilderness|survival)\b/.test(text))
      return "survival";
    if (/\b(qubit|bloch|quantum|superposition|entangle|entanglement|hadamard|schrodinger|planck)\b/.test(text))
      return "quantum";
    if (/\b(derivative|integral|riemann|tangent|secant|limit|differential|euler|ode|pde|slope\s+field|gradient|curl)\b/.test(text))
      return "calculus";
    if (/\b(matrix|eigen|eigenvector|eigenvalue|determinant|vector|dot\s+product|cross\s+product|basis|svd|kernel|projection|shear|argand)\b/.test(text))
      return "linalg";
    if (/\b(bayes|bayesian|probability|mean|median|variance|sigma|normal|binomial|poisson|p-value|entropy|combinatorics|permutation)\b/.test(text))
      return "probability";
    if (/\b(sort|sorting|search|bfs|dfs|heap|huffman|avl|bst|trie|graph|spanning|kruskal|hash|raft|quorum|lock|deadlock|mutex|memory|page|packet|turing|regex|dfa|sat|rsa|merkle|two's\s+complement|floating-point|vim|lisp|python)\b/.test(text))
      return "cs";
    if (/\b(angle|triangle|pythagoras|polygon|congruence|similarity|truss|beam|lever|torque|inertia|momentum|wave|optics|bridge|gear)\b/.test(text))
      return "mechanics";
    return "math";
  }

  function extractConceptDetails(chapter) {
    const rawTitle = String(chapter?.title || chapter?.name || "Concept").trim();
    const parts = rawTitle.split(/[:—·|]/).map((s) => s.trim()).filter(Boolean);
    const shortTitle = parts[0] || rawTitle;
    const subtitle = parts[1] || "";
    const formula = String(chapter?.biggerIdea?.formula || chapter?.formula || "").trim();
    const note = String(chapter?.biggerIdea?.note || chapter?.why || "").trim();
    const prompt = String(chapter?.prompt || chapter?.goal || "").trim();
    const steps = Array.isArray(chapter?.steps) ? chapter.steps : [];
    const params = chapter?.diagramParams || {};
    const fLine = formula ? clip(formula.split("\n")[0], 34) : clip(rawTitle, 34);
    const stageLabels = steps.length
      ? steps.map((s) => clip(s, 20))
      : [
          clip(params.input || shortTitle, 18),
          clip(params.rule || subtitle || fLine, 18),
          clip(params.output || (note ? clip(note, 18) : "Verified Result"), 18),
        ];
    return {
      title: rawTitle,
      shortTitle,
      subtitle,
      formula,
      fLine,
      note,
      prompt,
      steps,
      params,
      stageLabels,
      searchHaystack: `${rawTitle} ${prompt} ${formula}`.toLowerCase(),
    };
  }

  function buildDomainPanels(domain, info) {
    const { title, shortTitle, fLine, note, stageLabels, searchHaystack } = info;

    if (domain === "biology") {
      return [
        [
          {
            title: `${clip(shortTitle, 26)} · Pathway`,
            caption: `Trace how ${shortTitle} moves signals or molecules across a living boundary.`,
            svgHtml: svgWrap(
              svgFrame(shortTitle, "Bio Mechanism") +
                `<circle cx="62" cy="80" r="24" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}" stroke-width="2"/>` +
                `<text x="62" y="84" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.skyInk}">${esc(clip(stageLabels[0], 11))}</text>` +
                `<line x1="90" y1="80" x2="188" y2="80" stroke="${SVG_PALETTE.accent}" stroke-width="3" stroke-dasharray="5 3"/>` +
                `<polygon points="194,80 185,75 185,85" fill="${SVG_PALETTE.accent}"/>` +
                `<rect x="112" y="42" width="58" height="22" rx="8" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                `<text x="141" y="57" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Cell Barrier</text>` +
                `<circle cx="220" cy="80" r="24" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}" stroke-width="2"/>` +
                `<text x="220" y="84" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.amberInk}">${esc(clip(stageLabels[2], 11))}</text>` +
                `<text x="140" y="133" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">${esc(fLine)}</text>`,
              `${title} biological mechanism`,
            ),
          },
          {
            title: "Three-Stage Sequence",
            caption: note || `${shortTitle} links each step in strict biological order.`,
            svgHtml: svgWrap(
              svgFrame("Biological Sequence", "3 Stages") +
                stageLabels
                  .slice(0, 3)
                  .map((lbl, i) => {
                    const x = 18 + i * 86;
                    const fills = [SVG_PALETTE.skySoft, SVG_PALETTE.soft, SVG_PALETTE.successSoft];
                    return (
                      (i > 0 ? `<line x1="${x - 10}" y1="76" x2="${x}" y2="76" stroke="${SVG_PALETTE.accent}" stroke-width="2.5"/>` : "") +
                      `<rect x="${x}" y="52" width="76" height="48" rx="10" fill="${fills[i]}" stroke="${SVG_PALETTE.line}"/>` +
                      `<text x="${x + 38}" y="70" text-anchor="middle" font-size="9" font-weight="800" fill="${SVG_PALETTE.muted}">Stage ${i + 1}</text>` +
                      `<text x="${x + 38}" y="88" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(clip(lbl, 12))}</text>`
                    );
                  })
                  .join("") +
                `<text x="140" y="130" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">${esc(clip(shortTitle, 32))}</text>`,
              `${title} sequence`,
            ),
          },
        ],
        [
          {
            title: "Equilibrium & Response",
            caption: "Living systems settle along smooth saturation or equilibrium curves.",
            svgHtml: svgWrap(
              svgFrame("Biological Equilibrium", "Homeostasis") +
                `<line x1="36" y1="114" x2="250" y2="114" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<line x1="36" y1="36" x2="36" y2="114" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<path d="M 42 104 C 90 100, 110 48, 240 46" fill="none" stroke="${SVG_PALETTE.success}" stroke-width="3"/>` +
                `<line x1="42" y1="46" x2="240" y2="46" stroke="${SVG_PALETTE.amber}" stroke-width="1.5" stroke-dasharray="4 3"/>` +
                `<text x="144" y="64" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(clip(fLine, 26))}</text>` +
                `<text x="144" y="133" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">Gradient / Time</text>`,
              `${title} equilibrium curve`,
            ),
          },
          {
            title: "Conserved Biological Rule",
            caption: note || "Verify mass, allele, or energy conservation across generations.",
            svgHtml: svgWrap(
              svgFrame("Core Biological Law", shortTitle) +
                `<rect x="20" y="42" width="240" height="44" rx="10" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}" stroke-width="1.5"/>` +
                `<text x="140" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>` +
                `<text x="140" y="114" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
              `${title} governing rule`,
            ),
          },
        ],
      ];
    }

    if (domain === "circuits") {
      return [
        [
          {
            title: "Closed Circuit Loop",
            caption: `Trace current and potential around the loop governing ${shortTitle}.`,
            svgHtml: svgWrap(
              svgFrame(shortTitle, "Circuit Topology") +
                `<rect x="44" y="42" width="192" height="72" rx="12" fill="none" stroke="${SVG_PALETTE.amber}" stroke-width="3.5"/>` +
                `<rect x="24" y="64" width="40" height="28" rx="7" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                `<text x="44" y="82" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">V_s</text>` +
                `<rect x="112" y="30" width="56" height="24" rx="6" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                `<text x="140" y="46" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.skyInk}">Z₁</text>` +
                `<rect x="216" y="64" width="40" height="28" rx="7" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                `<text x="236" y="82" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.violetInk}">Z₂</text>` +
                `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`,
              `${title} circuit loop`,
            ),
          },
          {
            title: "Transient / Frequency Response",
            caption: note || "Component values shape rise time, cutoff frequency, and steady gain.",
            svgHtml: svgWrap(
              svgFrame("Signal Response", "V(t) / H(ω)") +
                `<line x1="36" y1="112" x2="250" y2="112" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<line x1="36" y1="36" x2="36" y2="112" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<path d="M 40 110 C 78 46, 140 44, 244 44" fill="none" stroke="${SVG_PALETTE.sky}" stroke-width="3"/>` +
                `<path d="M 40 48 C 84 96, 150 108, 244 108" fill="none" stroke="${SVG_PALETTE.coral}" stroke-width="2" stroke-dasharray="4 3"/>` +
                `<text x="165" y="64" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">Step Rise</text>` +
                `<text x="140" y="134" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
              `${title} transient curve`,
            ),
          },
        ],
        [
          {
            title: "Governing Law",
            caption: "Balance current entering nodes (KCL) and voltage around loops (KVL).",
            svgHtml: svgWrap(
              svgFrame("Circuit Law", "KCL · KVL · Ohm") +
                `<rect x="20" y="42" width="240" height="44" rx="10" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                `<text x="140" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.amberInk}">${esc(fLine)}</text>` +
                `<text x="140" y="114" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Units check: V = A · Ω   |   P = V · I</text>`,
              `${title} formula`,
            ),
          },
          {
            title: "Short vs Open Extremes",
            caption: "Testing R → 0 and R → ∞ immediately verifies circuit intuition.",
            svgHtml: svgWrap(
              svgFrame("Limiting Cases", "Sanity Check") +
                `<rect x="24" y="42" width="108" height="72" rx="10" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                `<text x="78" y="64" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.greenInk}">Small R (Short)</text>` +
                `<text x="78" y="84" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.ink}">High current I</text>` +
                `<rect x="148" y="42" width="108" height="72" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                `<text x="202" y="64" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.violetInk}">Large R (Open)</text>` +
                `<text x="202" y="84" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.ink}">I → 0, full V</text>` +
                `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(shortTitle, 32))}</text>`,
              `${title} limiting cases`,
            ),
          },
        ],
      ];
    }

    if (domain === "calculus") {
      const isIntegral = /\b(integral|riemann|area|trapezoid|darboux|antiderivative|disk|washer|arc\s+length|accumulation|volume)\b|∫/.test(searchHaystack);
      const isOde = /\b(slope\s+field|euler|differential|logistic|ode|pde|contour|gradient|partial|curl|div|laplac)\b|∇/.test(searchHaystack);

      if (isIntegral) {
        return [
          [
            {
              title: "Riemann Strips Sum Area",
              caption: `Slice the region under ${shortTitle} into narrow strips of width Δx and sum height × width.`,
              svgHtml: svgWrap(
                svgFrame(shortTitle, "Accumulation") +
                  `<line x1="34" y1="116" x2="252" y2="116" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                  `<line x1="34" y1="34" x2="34" y2="116" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                  `<rect x="64" y="82" width="24" height="34" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                  `<rect x="88" y="68" width="24" height="48" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                  `<rect x="112" y="54" width="24" height="62" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                  `<rect x="136" y="44" width="24" height="72" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                  `<path d="M 42 106 Q 130 88 232 38" fill="none" stroke="${SVG_PALETTE.violet}" stroke-width="3"/>` +
                  `<text x="144" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`,
                `${title} Riemann strip sum`,
              ),
            },
            {
              title: "Signed Area & Net Change",
              caption: "Areas above the axis add (+); regions below subtract (−), giving F(b) − F(a).",
              svgHtml: svgWrap(
                svgFrame("Net Accumulation", "∫ₐᵇ f(x) dx") +
                  `<line x1="30" y1="78" x2="250" y2="78" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                  `<path d="M 44 78 Q 92 32 140 78 Q 188 122 236 78 Z" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.accent}" stroke-width="2"/>` +
                  `<text x="92" y="64" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">+ Area</text>` +
                  `<text x="188" y="102" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.coralInk}">− Area</text>` +
                  `<text x="140" y="134" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">As n → ∞, step error → 0</text>`,
                `${title} signed area`,
              ),
            },
          ],
          [
            {
              title: "Fundamental Theorem Link",
              caption: note || "Accumulation F(x) grows fastest wherever integrand f(x) is largest.",
              svgHtml: svgWrap(
                svgFrame("Integral ↔ Antiderivative", "FTC") +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">${esc(fLine)}</text>` +
                  `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
                `${title} integral rule`,
              ),
            },
            {
              title: "Trapezoid vs Rectangle Precision",
              caption: "Slanted trapezoid tops cut error from O(1/n) down to O(1/n²).",
              svgHtml: svgWrap(
                svgFrame("Error Convergence", "O(1/n²)") +
                  `<polygon points="56,112 56,82 124,56 124,112" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}" stroke-width="2"/>` +
                  `<path d="M 48 86 Q 90 66 136 52" fill="none" stroke="${SVG_PALETTE.sky}" stroke-width="3"/>` +
                  `<text x="196" y="74" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.ink}">½(y_L+y_R)Δx</text>` +
                  `<text x="196" y="94" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.greenInk}">Hugs curve tightly!</text>`,
                "Trapezoid approximation hugging curve",
              ),
            },
          ],
        ];
      }

      if (isOde) {
        return [
          [
            {
              title: `${clip(shortTitle, 24)} · Direction Field`,
              caption: "At every (t, y), the differential rule draws a tiny compass arrow showing local slope.",
              svgHtml: svgWrap(
                svgFrame(shortTitle, "Slope Field") +
                  [48, 84, 120, 156, 192, 228]
                    .flatMap((x) =>
                      [46, 74, 102].map((y) => {
                        const dy = (74 - y) * 0.14;
                        return `<line x1="${x - 8}" y1="${y + dy}" x2="${x + 8}" y2="${y - dy}" stroke="${SVG_PALETTE.sky}" stroke-width="2" stroke-linecap="round"/>`;
                      }),
                    )
                    .join("") +
                  `<path d="M 40 106 Q 130 90 238 44" fill="none" stroke="${SVG_PALETTE.coral}" stroke-width="3"/>` +
                  `<circle cx="40" cy="106" r="4.5" fill="${SVG_PALETTE.coral}"/>` +
                  `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`,
                `${title} slope field and trajectory`,
              ),
            },
            {
              title: "Euler Step Evolution",
              caption: note || "Each tiny step follows the current arrow: y_next = y + h · slope(t, y).",
              svgHtml: svgWrap(
                svgFrame("Stepwise Flow", "y_{n+1} = y_n + h·f") +
                  `<line x1="42" y1="106" x2="108" y2="86" stroke="${SVG_PALETTE.amber}" stroke-width="3"/>` +
                  `<line x1="108" y1="86" x2="174" y2="60" stroke="${SVG_PALETTE.amber}" stroke-width="3"/>` +
                  `<line x1="174" y1="60" x2="238" y2="42" stroke="${SVG_PALETTE.amber}" stroke-width="3"/>` +
                  `<circle cx="42" cy="106" r="4" fill="${SVG_PALETTE.ink}"/><circle cx="108" cy="86" r="4" fill="${SVG_PALETTE.ink}"/><circle cx="174" cy="60" r="4" fill="${SVG_PALETTE.ink}"/>` +
                  `<text x="140" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Smaller step h reduces drift from exact curve</text>`,
                `${title} Euler step curve`,
              ),
            },
          ],
          [
            {
              title: "Equilibrium & Stability",
              caption: "Where rate = 0, trajectories pause—either attracting stably or repelling away.",
              svgHtml: svgWrap(
                svgFrame("Equilibrium Check", "dy/dt = 0") +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">${esc(fLine)}</text>` +
                  `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
                `${title} equilibrium rule`,
              ),
            },
            {
              title: "Initial Condition (t₀, y₀)",
              caption: "The differential equation gives the rules; the starting point picks one unique curve.",
              svgHtml: svgWrap(
                svgFrame("Family of Solutions", "Unique through (t₀,y₀)") +
                  `<path d="M 38 112 Q 140 94 242 52" fill="none" stroke="${SVG_PALETTE.line}" stroke-width="2" stroke-dasharray="4 3"/>` +
                  `<path d="M 38 92 Q 140 72 242 36" fill="none" stroke="${SVG_PALETTE.accent}" stroke-width="3"/>` +
                  `<circle cx="72" cy="84" r="5" fill="${SVG_PALETTE.amber}" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                  `<text x="86" y="78" font-size="10" font-weight="800" fill="${SVG_PALETTE.ink}">(t₀, y₀)</text>` +
                  `<text x="140" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">One start point locks one trajectory</text>`,
                "Initial condition picking unique solution curve",
              ),
            },
          ],
        ];
      }

      // Default Calculus: Limits & Derivatives
      return [
        [
          {
            title: "Secant Shrinks to Tangent",
            caption: `Slide h → 0 on ${shortTitle}: the secant chord snaps onto the exact tangent slope.`,
            svgHtml: svgWrap(
              svgFrame(shortTitle, "Limit h → 0") +
                `<line x1="34" y1="116" x2="252" y2="116" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<line x1="34" y1="34" x2="34" y2="116" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<path d="M 42 108 Q 132 94 238 38" fill="none" stroke="${SVG_PALETTE.violet}" stroke-width="3"/>` +
                `<line x1="88" y1="98" x2="226" y2="38" stroke="${SVG_PALETTE.sky}" stroke-width="2" stroke-dasharray="4 3"/>` +
                `<line x1="94" y1="94" x2="216" y2="54" stroke="${SVG_PALETTE.coral}" stroke-width="2.5"/>` +
                `<circle cx="148" cy="76" r="4.5" fill="${SVG_PALETTE.coral}"/>` +
                `<circle cx="196" cy="51" r="4" fill="${SVG_PALETTE.sky}"/>` +
                `<text x="196" y="42" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">t+h</text>` +
                `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`,
              `${title} secant to tangent limit`,
            ),
          },
          {
            title: "Tiny Step Δx → dx",
            caption: "Zooming in turns smooth curvature into a straight differential triangle dy = f'(x)·dx.",
            svgHtml: svgWrap(
              svgFrame("Linear Approximation", "dy ≈ f'(x)·dx") +
                `<path d="M 42 114 Q 140 94 236 40" fill="none" stroke="${SVG_PALETTE.accent}" stroke-width="3"/>` +
                `<line x1="88" y1="96" x2="184" y2="96" stroke="${SVG_PALETTE.sky}" stroke-width="2.5"/>` +
                `<line x1="184" y1="96" x2="184" y2="56" stroke="${SVG_PALETTE.amber}" stroke-width="2.5"/>` +
                `<line x1="88" y1="96" x2="210" y2="46" stroke="${SVG_PALETTE.coral}" stroke-width="2" stroke-dasharray="4 3"/>` +
                `<text x="136" y="110" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.skyInk}">dx</text>` +
                `<text x="198" y="80" font-size="10" font-weight="800" fill="${SVG_PALETTE.amberInk}">dy</text>` +
                `<text x="140" y="134" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Error shrinks like O(dx²)</text>`,
              `${title} differential triangle`,
            ),
          },
        ],
        [
          {
            title: "Derivative Rule",
            caption: note || "Track instantaneous rate of change without dividing by zero.",
            svgHtml: svgWrap(
              svgFrame("Symbolic Rate Rule", "f'(x)") +
                `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">${esc(fLine)}</text>` +
                `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
              `${title} derivative formula`,
            ),
          },
          {
            title: "Zero Slope = Peaks & Valleys",
            caption: "Wherever tangent slope f'(x) crosses zero, the curve hits a flat crest or valley.",
            svgHtml: svgWrap(
              svgFrame("Critical Points", "f'(x) = 0") +
                `<path d="M 36 106 Q 112 24 164 76 Q 212 124 244 62" fill="none" stroke="${SVG_PALETTE.accent}" stroke-width="3"/>` +
                `<line x1="76" y1="53" x2="146" y2="53" stroke="${SVG_PALETTE.coral}" stroke-width="2.2"/>` +
                `<circle cx="111" cy="53" r="4.5" fill="${SVG_PALETTE.coral}"/>` +
                `<text x="111" y="42" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.coralInk}">Peak f'=0</text>` +
                `<text x="140" y="134" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Sign flip (+ → −) signals a local maximum</text>`,
              "Zero tangent slope at local peak",
            ),
          },
        ],
      ];
    }

    if (domain === "linalg") {
      return [
        [
          {
            title: "Basis & Vector Action",
            caption: `Watch how ${shortTitle} moves basis arrows î and ĵ across the plane.`,
            svgHtml: svgWrap(
              svgFrame(shortTitle, "Linear Map") +
                `<line x1="140" y1="32" x2="140" y2="128" stroke="${SVG_PALETTE.line}" stroke-width="1.2"/>` +
                `<line x1="40" y1="92" x2="240" y2="92" stroke="${SVG_PALETTE.line}" stroke-width="1.2"/>` +
                `<polygon points="140,92 192,80 220,44 168,56" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}" stroke-width="2"/>` +
                `<line x1="140" y1="92" x2="192" y2="80" stroke="${SVG_PALETTE.coral}" stroke-width="3"/>` +
                `<line x1="140" y1="92" x2="168" y2="56" stroke="${SVG_PALETTE.success}" stroke-width="3"/>` +
                `<text x="200" y="84" font-size="10" font-weight="800" fill="${SVG_PALETTE.coralInk}">T(î)</text>` +
                `<text x="166" y="48" font-size="10" font-weight="800" fill="${SVG_PALETTE.greenInk}">T(ĵ)</text>` +
                `<text x="140" y="138" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`,
              `${title} basis vector transformation`,
            ),
          },
          {
            title: "Column Combination A·x",
            caption: "Each output coordinate mixes the matrix columns weighted by x and y.",
            svgHtml: svgWrap(
              svgFrame("Matrix Action A·x", "Column Picture") +
                `<rect x="30" y="44" width="66" height="58" rx="8" fill="${SVG_PALETTE.panel}" stroke="${SVG_PALETTE.line}"/>` +
                `<text x="63" y="68" text-anchor="middle" font-size="12" font-weight="800" fill="${SVG_PALETTE.coralInk}">a   b</text>` +
                `<text x="63" y="90" text-anchor="middle" font-size="12" font-weight="800" fill="${SVG_PALETTE.greenInk}">c   d</text>` +
                `<text x="108" y="79" font-size="14" font-weight="800" fill="${SVG_PALETTE.ink}">·</text>` +
                `<rect x="120" y="44" width="36" height="58" rx="8" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                `<text x="138" y="68" text-anchor="middle" font-size="12" font-weight="800" fill="${SVG_PALETTE.skyInk}">x</text>` +
                `<text x="138" y="90" text-anchor="middle" font-size="12" font-weight="800" fill="${SVG_PALETTE.skyInk}">y</text>` +
                `<text x="168" y="79" font-size="14" font-weight="800" fill="${SVG_PALETTE.ink}">=</text>` +
                `<rect x="180" y="44" width="76" height="58" rx="8" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                `<text x="218" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">ax + by</text>` +
                `<text x="218" y="90" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">cx + dy</text>` +
                `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
              "Matrix multiplication columns",
            ),
          },
        ],
        [
          {
            title: "Geometric Invariant",
            caption: "Check determinant (area scale), dot product (angle), or eigen-directions.",
            svgHtml: svgWrap(
              svgFrame("Geometric Invariant", "Structure") +
                `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.skyInk}">${esc(fLine)}</text>` +
                `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">Orientation flips when determinant &lt; 0</text>`,
              `${title} invariant`,
            ),
          },
          {
            title: "Origin Anchored & Tip-to-Tail",
            caption: "Linear maps keep (0,0) fixed and preserve parallelogram addition.",
            svgHtml: svgWrap(
              svgFrame("Linearity", "T(u+v) = Tu+Tv") +
                `<circle cx="70" cy="84" r="5" fill="${SVG_PALETTE.ink}"/>` +
                `<line x1="70" y1="84" x2="150" y2="54" stroke="${SVG_PALETTE.sky}" stroke-width="2.5"/>` +
                `<line x1="150" y1="54" x2="220" y2="76" stroke="${SVG_PALETTE.amber}" stroke-width="2.5"/>` +
                `<line x1="70" y1="84" x2="220" y2="76" stroke="${SVG_PALETTE.accent}" stroke-width="3"/>` +
                `<text x="145" y="112" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">Origin (0,0) fixed · tip-to-tail sum</text>`,
              "Tip-to-tail vector addition",
            ),
          },
        ],
      ];
    }

    if (domain === "cs") {
      const isBits = /\b(two.?s\s+complement|floating|mantissa|exponent|binary|bit|adder|hamming|parity|byte|ascii)\b/.test(searchHaystack);
      const isTreeGraph = /\b(huffman|spanning|kruskal|prim|heap|avl|bst|trie|tree|bfs|dfs|dag|topological|union-find|dijkstra|shortest|graph|merkle)\b/.test(searchHaystack);
      const isConcurrency = /\b(vector\s+clock|deadlock|mutex|race|raft|quorum|byzantine|crdt|snapshot|causal|idempoten|lock|concurren|event\s+loop|interrupt|scheduling|copy\s+on\s+write)\b/.test(searchHaystack);

      if (isBits) {
        return [
          [
            {
              title: `${clip(shortTitle, 24)} · Bit Weights`,
              caption: "Each binary slot doubles in place value—and in signed two's complement, the top bit carries −2ⁿ⁻¹.",
              svgHtml: svgWrap(
                svgFrame(shortTitle, "Bit Place Values") +
                  [
                    [26, "−8", "1", SVG_PALETTE.warnSoft, SVG_PALETTE.coralInk],
                    [86, "+4", "1", SVG_PALETTE.skySoft, SVG_PALETTE.skyInk],
                    [146, "+2", "0", SVG_PALETTE.panel, SVG_PALETTE.muted],
                    [206, "+1", "1", SVG_PALETTE.skySoft, SVG_PALETTE.skyInk],
                  ]
                    .map(
                      ([x, w, b, bg, fg]) =>
                        `<text x="${x + 24}" y="46" text-anchor="middle" font-size="10" font-weight="800" fill="${fg}">${w}</text>` +
                        `<rect x="${x}" y="54" width="48" height="44" rx="8" fill="${bg}" stroke="${SVG_PALETTE.line}" stroke-width="1.8"/>` +
                        `<text x="${x + 24}" y="82" text-anchor="middle" font-size="16" font-weight="900" fill="${fg}">${b}</text>`,
                    )
                    .join("") +
                  `<text x="140" y="124" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.ink}">Example: −8 + 4 + 0 + 1 = −3</text>`,
                `${title} binary bit weights`,
              ),
            },
            {
              title: "Modular Wrap & Bitwise Rule",
              caption: note || "Flipping all bits and adding 1 yields the exact additive inverse mod 2ⁿ.",
              svgHtml: svgWrap(
                svgFrame("Modular Bit Arithmetic", "mod 2ⁿ") +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.skyInk}">${esc(fLine)}</text>` +
                  `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">x + (~x + 1) = 2ⁿ ≡ 0 (mod 2ⁿ)</text>`,
                `${title} bit inversion rule`,
              ),
            },
          ],
          [
            {
              title: "Carry / Parity Flow",
              caption: "Single bit flips are detected by parity checks and healed via overlapping check bits.",
              svgHtml: svgWrap(
                svgFrame("Bitwise Propagation", "Hardware Logic") +
                  `<rect x="28" y="54" width="60" height="36" rx="8" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                  `<text x="58" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">Bits In</text>` +
                  `<line x1="90" y1="72" x2="188" y2="72" stroke="${SVG_PALETTE.amber}" stroke-width="3"/>` +
                  `<rect x="114" y="44" width="52" height="22" rx="6" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                  `<text x="140" y="59" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">XOR / Carry</text>` +
                  `<rect x="192" y="54" width="60" height="36" rx="8" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                  `<text x="222" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">Encoded</text>`,
                "Hardware bit carry and XOR propagation",
              ),
            },
            {
              title: "Range & Overflow Boundary",
              caption: "Adding two large positive integers can wrap past +2ⁿ⁻¹−1 into negative territory.",
              svgHtml: svgWrap(
                svgFrame("Representable Range", "Watch Overflow") +
                  `<circle cx="140" cy="82" r="38" fill="none" stroke="${SVG_PALETTE.sky}" stroke-width="4"/>` +
                  `<text x="140" y="40" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">0 (0000)</text>` +
                  `<text x="196" y="86" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">+7</text>` +
                  `<text x="84" y="86" text-anchor="end" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.coralInk}">−8</text>` +
                  `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">4-bit signed circle wraps +7 + 1 → −8</text>`,
                "4-bit two's complement circle",
              ),
            },
          ],
        ];
      }

      if (isTreeGraph) {
        return [
          [
            {
              title: `${clip(shortTitle, 24)} · Tree / Graph Step`,
              caption: `Combine lightest nodes or cheapest non-cycling edges cleanly in ${shortTitle}.`,
              svgHtml: svgWrap(
                svgFrame(shortTitle, "Graph / Tree") +
                  `<line x1="140" y1="48" x2="82" y2="96" stroke="${SVG_PALETTE.accent}" stroke-width="3"/>` +
                  `<line x1="140" y1="48" x2="198" y2="96" stroke="${SVG_PALETTE.accent}" stroke-width="3"/>` +
                  `<circle cx="140" cy="48" r="18" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}" stroke-width="2"/>` +
                  `<text x="140" y="52" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">5</text>` +
                  `<circle cx="82" cy="96" r="17" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}" stroke-width="2"/>` +
                  `<text x="82" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.skyInk}">A:2</text>` +
                  `<circle cx="198" cy="96" r="17" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}" stroke-width="2"/>` +
                  `<text x="198" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.amberInk}">B:3</text>` +
                  `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`,
                `${title} tree merge diagram`,
              ),
            },
            {
              title: "Cycle Guard & Invariant",
              caption: note || "Greedy local merges stay globally optimal when tree structure holds.",
              svgHtml: svgWrap(
                svgFrame("Structural Invariant", "No Cycles") +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">${esc(fLine)}</text>` +
                  `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
                `${title} graph invariant`,
              ),
            },
          ],
          [
            {
              title: "Frontier / Priority Queue",
              caption: "Always pop the minimum-cost candidate first so heavier or deeper branches wait.",
              svgHtml: svgWrap(
                svgFrame("Priority Queue Order", "Min-First") +
                  [
                    [26, "2", SVG_PALETTE.successSoft, SVG_PALETTE.greenInk],
                    [88, "3", SVG_PALETTE.skySoft, SVG_PALETTE.skyInk],
                    [150, "6", SVG_PALETTE.amberSoft, SVG_PALETTE.amberInk],
                    [212, "9", SVG_PALETTE.panel, SVG_PALETTE.muted],
                  ]
                    .map(
                      ([x, v, bg, fg]) =>
                        `<rect x="${x}" y="54" width="46" height="44" rx="9" fill="${bg}" stroke="${SVG_PALETTE.line}"/>` +
                        `<text x="${x + 23}" y="81" text-anchor="middle" font-size="13" font-weight="800" fill="${fg}">${v}</text>`,
                    )
                    .join("") +
                  `<text x="140" y="124" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">Sorted frontier keeps cost O(E log V)</text>`,
                "Min priority queue ordering",
              ),
            },
            {
              title: "Prefix / Subtree Optimality",
              caption: "Balanced or prefix-free trees guarantee unambiguous decoding and fast lookup.",
              svgHtml: svgWrap(
                svgFrame("Optimal Substructure", "Tree Height") +
                  `<rect x="26" y="50" width="104" height="58" rx="10" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                  `<text x="78" y="75" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">Frequent / Near</text>` +
                  `<text x="78" y="93" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.ink}">Short path</text>` +
                  `<rect x="150" y="50" width="104" height="58" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                  `<text x="202" y="75" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.violetInk}">Rare / Deep</text>` +
                  `<text x="202" y="93" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.ink}">Longer branch</text>`,
                "Short paths for frequent nodes",
              ),
            },
          ],
        ];
      }

      if (isConcurrency) {
        return [
          [
            {
              title: `${clip(shortTitle, 24)} · Happens-Before`,
              caption: `Track causal arrows vs concurrent events or lock wait-cycles in ${shortTitle}.`,
              svgHtml: svgWrap(
                svgFrame(shortTitle, "Timeline / Wait-Graph") +
                  `<line x1="32" y1="58" x2="248" y2="58" stroke="${SVG_PALETTE.sky}" stroke-width="3"/>` +
                  `<line x1="32" y1="100" x2="248" y2="100" stroke="${SVG_PALETTE.violet}" stroke-width="3"/>` +
                  `<circle cx="72" cy="58" r="6" fill="${SVG_PALETTE.sky}"/><text x="72" y="45" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">[1,0]</text>` +
                  `<line x1="76" y1="62" x2="144" y2="96" stroke="${SVG_PALETTE.accent}" stroke-width="2.2"/>` +
                  `<circle cx="148" cy="100" r="6" fill="${SVG_PALETTE.violet}"/><text x="148" y="120" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.violetInk}">[1,1]</text>` +
                  `<circle cx="208" cy="58" r="6" fill="${SVG_PALETTE.amber}"/><text x="208" y="45" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">[2,0] ∥</text>` +
                  `<text x="140" y="138" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">Causal arrow A→B vs concurrent ∥</text>`,
                `${title} vector clock happens-before timeline`,
              ),
            },
            {
              title: "Breaking Cycles & Mutual Safety",
              caption: note || "Strict lock ordering or majority quorums eliminate split-brain & deadlocks.",
              svgHtml: svgWrap(
                svgFrame("Safety Invariant", "No Deadlock / Split") +
                  `<circle cx="106" cy="78" r="34" fill="${SVG_PALETTE.skySoft}" fill-opacity="0.7" stroke="${SVG_PALETTE.sky}" stroke-width="2"/>` +
                  `<circle cx="174" cy="78" r="34" fill="${SVG_PALETTE.amberSoft}" fill-opacity="0.7" stroke="${SVG_PALETTE.amber}" stroke-width="2"/>` +
                  `<text x="86" y="81" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.skyInk}">Q₁</text>` +
                  `<text x="194" y="81" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.amberInk}">Q₂</text>` +
                  `<text x="140" y="81" text-anchor="middle" font-size="10.5" font-weight="900" fill="${SVG_PALETTE.ink}">∩ ≠ ∅</text>` +
                  `<text x="140" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">${esc(clip(note || fLine, 40))}</text>`,
                "Quorum intersection and cycle prevention",
              ),
            },
          ],
          [
            {
              title: "Formal Concurrency Rule",
              caption: "Compare timestamps or resource acquisition orders elementwise.",
              svgHtml: svgWrap(
                svgFrame("Ordering Criterion", shortTitle) +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">${esc(fLine)}</text>` +
                  `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">Neither dominates ⇒ events are concurrent</text>`,
                `${title} formal concurrency rule`,
              ),
            },
            {
              title: "Local vs Replicated Log",
              caption: "Each process advances its own clock before attaching state to outgoing messages.",
              svgHtml: svgWrap(
                svgFrame("Process State Sync", "Local + Message") +
                  `<rect x="24" y="44" width="102" height="66" rx="10" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                  `<text x="75" y="72" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Local Clock</text>` +
                  `<text x="75" y="90" text-anchor="middle" font-size="9" font-weight="700" fill="${SVG_PALETTE.ink}">Tick +1 on event</text>` +
                  `<line x1="128" y1="77" x2="152" y2="77" stroke="${SVG_PALETTE.amber}" stroke-width="3"/>` +
                  `<rect x="154" y="44" width="102" height="66" rx="10" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                  `<text x="205" y="72" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">Message Sync</text>` +
                  `<text x="205" y="90" text-anchor="middle" font-size="9" font-weight="700" fill="${SVG_PALETTE.ink}">Take max(V_i, M_i)</text>`,
                "Vector clock local tick and message merge",
              ),
            },
          ],
        ];
      }

      // Default CS (Algorithms / Search / Sorting / DP / Parsing / Web)
      return [
        [
          {
            title: `${clip(shortTitle, 24)} · Step Trace`,
            caption: `Step through ${shortTitle}: each transition preserves the core invariant.`,
            svgHtml: svgWrap(
              svgFrame(shortTitle, "Execution Trace") +
                stageLabels
                  .slice(0, 3)
                  .map((lbl, i) => {
                    const x = 18 + i * 86;
                    const bg = [SVG_PALETTE.skySoft, SVG_PALETTE.amberSoft, SVG_PALETTE.successSoft][i];
                    return (
                      (i > 0
                        ? `<line x1="${x - 11}" y1="76" x2="${x - 1}" y2="76" stroke="${SVG_PALETTE.ink}" stroke-width="2.2"/>` +
                          `<polygon points="${x},76 ${x - 6},72 ${x - 6},80" fill="${SVG_PALETTE.ink}"/>`
                        : "") +
                      `<rect x="${x}" y="48" width="74" height="54" rx="10" fill="${bg}" stroke="${SVG_PALETTE.line}"/>` +
                      `<text x="${x + 37}" y="66" text-anchor="middle" font-size="9" font-weight="800" fill="${SVG_PALETTE.muted}">STEP ${i + 1}</text>` +
                      `<text x="${x + 37}" y="86" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(clip(lbl, 12))}</text>`
                    );
                  })
                  .join("") +
                `<text x="140" y="130" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">${esc(fLine)}</text>`,
              `${title} execution trace`,
            ),
          },
          {
            title: "Asymptotic Scaling",
            caption: note || "Track how step count grows as input size N scales.",
            svgHtml: svgWrap(
              svgFrame("Work vs Input Size N", "Complexity") +
                `<line x1="36" y1="112" x2="246" y2="112" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<line x1="36" y1="36" x2="36" y2="112" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
                `<path d="M 40 108 L 236 42" fill="none" stroke="${SVG_PALETTE.coral}" stroke-width="2.5" stroke-dasharray="4 3"/>` +
                `<path d="M 40 108 Q 100 80 236 74" fill="none" stroke="${SVG_PALETTE.success}" stroke-width="3"/>` +
                `<text x="205" y="42" font-size="9" font-weight="800" fill="${SVG_PALETTE.coralInk}">Linear O(N)</text>` +
                `<text x="196" y="68" font-size="9" font-weight="800" fill="${SVG_PALETTE.greenInk}">Fast O(log N)</text>` +
                `<text x="140" y="133" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
              `${title} scaling comparison`,
            ),
          },
        ],
        [
          {
            title: "Correctness Invariant",
            caption: "Verify the rule on boundary cases (empty input, 1 item, or ties).",
            svgHtml: svgWrap(
              svgFrame("Invariant Check", "Edge Cases") +
                `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">${esc(fLine)}</text>` +
                `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Base case + Inductive step ⇒ Guaranteed halt</text>`,
              `${title} correctness rule`,
            ),
          },
          {
            title: "Subproblem Cache / State",
            caption: "Storing solved subproblems avoids exponential recomputation.",
            svgHtml: svgWrap(
              svgFrame("Memo / State Table", "Reuse Work") +
                `<rect x="24" y="44" width="102" height="66" rx="10" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                `<text x="75" y="72" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Cache / Table</text>` +
                `<text x="75" y="90" text-anchor="middle" font-size="9" font-weight="700" fill="${SVG_PALETTE.ink}">O(1) Lookup</text>` +
                `<line x1="128" y1="77" x2="152" y2="77" stroke="${SVG_PALETTE.amber}" stroke-width="3"/>` +
                `<rect x="154" y="44" width="102" height="66" rx="10" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                `<text x="205" y="72" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">Next Transition</text>` +
                `<text x="205" y="90" text-anchor="middle" font-size="9" font-weight="700" fill="${SVG_PALETTE.ink}">Optimal merge</text>`,
              "State cache and transition",
            ),
          },
        ],
      ];
    }

    if (domain === "ml") {
      return [
        [
          {
            title: `${clip(shortTitle, 24)} · Forward & Loss`,
            caption: "Inputs multiplied by weights flow forward to score prediction error (loss).",
            svgHtml: svgWrap(
              svgFrame(shortTitle, "Neural / ML Pass") +
                `<circle cx="52" cy="56" r="16" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                `<text x="52" y="60" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.skyInk}">x₁</text>` +
                `<circle cx="52" cy="100" r="16" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                `<text x="52" y="104" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.skyInk}">x₂</text>` +
                `<line x1="68" y1="56" x2="132" y2="78" stroke="${SVG_PALETTE.accent}" stroke-width="2.5"/>` +
                `<line x1="68" y1="100" x2="132" y2="78" stroke="${SVG_PALETTE.accent}" stroke-width="2.5"/>` +
                `<circle cx="152" cy="78" r="22" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}" stroke-width="2"/>` +
                `<text x="152" y="82" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.amberInk}">Σw·x+b</text>` +
                `<line x1="174" y1="78" x2="210" y2="78" stroke="${SVG_PALETTE.violet}" stroke-width="2.5"/>` +
                `<rect x="210" y="58" width="48" height="40" rx="8" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                `<text x="234" y="82" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.greenInk}">ŷ / α</text>` +
                `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`,
              `${title} forward neural computation`,
            ),
          },
          {
            title: "Gradient Descent Step",
            caption: note || "Each update nudges weights downhill opposite the gradient −η∇L.",
            svgHtml: svgWrap(
              svgFrame("Loss Landscape", "w ← w − η∇L") +
                `<path d="M 40 44 Q 140 132 240 44" fill="none" stroke="${SVG_PALETTE.sky}" stroke-width="3"/>` +
                `<circle cx="76" cy="74" r="5" fill="${SVG_PALETTE.coral}"/>` +
                `<line x1="80" y1="78" x2="122" y2="96" stroke="${SVG_PALETTE.coral}" stroke-width="2.5"/>` +
                `<circle cx="140" cy="88" r="5" fill="${SVG_PALETTE.success}"/>` +
                `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">Stepping downhill lowers prediction loss</text>`,
              "Gradient descent toward minimum loss",
            ),
          },
        ],
        [
          {
            title: "Model Equation",
            caption: "Track how parameter updates reduce error on held-out test data.",
            svgHtml: svgWrap(
              svgFrame("Update Rule", shortTitle) +
                `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.violetInk}">${esc(fLine)}</text>` +
                `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
              `${title} update equation`,
            ),
          },
          {
            title: "Train vs Generalization",
            caption: "Always evaluate on unseen validation examples to avoid memorization.",
            svgHtml: svgWrap(
              svgFrame("Bias vs Variance", "Generalize") +
                `<rect x="26" y="50" width="104" height="58" rx="10" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                `<text x="78" y="76" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">Train Split</text>` +
                `<text x="78" y="94" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.ink}">Fit weights</text>` +
                `<rect x="150" y="50" width="104" height="58" rx="10" fill="${SVG_PALETTE.successSoft}" stroke="${SVG_PALETTE.success}"/>` +
                `<text x="202" y="76" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.greenInk}">Test Split</text>` +
                `<text x="202" y="94" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.ink}">Verify score</text>`,
              "Train vs test evaluation split",
            ),
          },
        ],
      ];
    }

    // Quantum, RL, Probability, Survival, Mechanics, Math, Humanities
    const badge =
      domain === "quantum"
        ? "Amplitude & Phase"
        : domain === "rl"
          ? "Bellman Value Flow"
          : domain === "probability"
            ? "Odds & Counting"
            : domain === "survival"
              ? "Field Physics"
              : domain === "mechanics"
                ? "Force & Motion"
                : "Exact Structure";

    return [
      [
        {
          title: `${clip(shortTitle, 24)} · Mechanism`,
          caption: `Observe how changing one control updates the equilibrium in ${shortTitle}.`,
          svgHtml: svgWrap(
            svgFrame(shortTitle, badge) +
              (domain === "quantum"
                ? `<circle cx="96" cy="82" r="38" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}" stroke-width="2"/>` +
                  `<line x1="96" y1="82" x2="122" y2="54" stroke="${SVG_PALETTE.coral}" stroke-width="3"/>` +
                  `<text x="96" y="40" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">|0⟩</text>` +
                  `<text x="96" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">|1⟩</text>` +
                  `<rect x="154" y="54" width="102" height="54" rx="10" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                  `<text x="205" y="78" text-anchor="middle" font-size="10.5" font-weight="800" fill="${SVG_PALETTE.skyInk}">P = |α|²</text>` +
                  `<text x="205" y="96" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.ink}">|α|² + |β|² = 1</text>`
                : domain === "rl"
                  ? [
                      [34, "s₀", "V=6.4", SVG_PALETTE.panel, SVG_PALETTE.ink],
                      [114, "s₁", "V=8.0", SVG_PALETTE.skySoft, SVG_PALETTE.skyInk],
                      [194, "Goal", "+10", SVG_PALETTE.successSoft, SVG_PALETTE.greenInk],
                    ]
                      .map(
                        ([x, s, v, bg, fg], i) =>
                          (i > 0 ? `<line x1="${x - 18}" y1="78" x2="${x}" y2="78" stroke="${SVG_PALETTE.accent}" stroke-width="2.5"/>` : "") +
                          `<rect x="${x}" y="52" width="62" height="52" rx="10" fill="${bg}" stroke="${SVG_PALETTE.line}"/>` +
                          `<text x="${x + 31}" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="${fg}">${s}</text>` +
                          `<text x="${x + 31}" y="92" text-anchor="middle" font-size="10" font-weight="800" fill="${SVG_PALETTE.greenInk}">${v}</text>`,
                      )
                      .join("") +
                    `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">V(s) ← R + γ·V(s')</text>`
                  : `<rect x="34" y="92" width="44" height="26" rx="5" fill="${SVG_PALETTE.skySoft}" stroke="${SVG_PALETTE.sky}"/>` +
                    `<rect x="92" y="64" width="44" height="54" rx="5" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
                    `<rect x="150" y="46" width="44" height="72" rx="5" fill="${SVG_PALETTE.amberSoft}" stroke="${SVG_PALETTE.amber}"/>` +
                    `<rect x="208" y="74" width="44" height="44" rx="5" fill="${SVG_PALETTE.violetSoft}" stroke="${SVG_PALETTE.violet}"/>` +
                    `<text x="140" y="135" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(fLine)}</text>`),
            `${title} mechanism illustration`,
          ),
        },
        {
          title: "Stepwise Chain",
          caption: note || `Each step in ${shortTitle} drives the live readout predictably.`,
          svgHtml: svgWrap(
            svgFrame("Concept Flow", badge) +
              stageLabels
                .slice(0, 3)
                .map((lbl, i) => {
                  const x = 18 + i * 86;
                  const bg = [SVG_PALETTE.soft, SVG_PALETTE.skySoft, SVG_PALETTE.amberSoft][i];
                  return (
                    (i > 0 ? `<line x1="${x - 10}" y1="76" x2="${x}" y2="76" stroke="${SVG_PALETTE.ink}" stroke-width="2.5"/>` : "") +
                    `<rect x="${x}" y="50" width="76" height="52" rx="10" fill="${bg}" stroke="${SVG_PALETTE.line}"/>` +
                    `<text x="${x + 38}" y="70" text-anchor="middle" font-size="9" font-weight="800" fill="${SVG_PALETTE.muted}">Stage ${i + 1}</text>` +
                    `<text x="${x + 38}" y="88" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.ink}">${esc(clip(lbl, 12))}</text>`
                  );
                })
                .join("") +
              `<text x="140" y="132" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 40))}</text>`,
            `${title} concept flow`,
          ),
        },
      ],
      [
        {
          title: "Exact Equation / Rule",
          caption: "Check units, boundary signs, and conservation laws at every extreme.",
          svgHtml: svgWrap(
            svgFrame("Formal Expression", badge) +
              `<rect x="20" y="44" width="240" height="44" rx="10" fill="${SVG_PALETTE.soft}" stroke="${SVG_PALETTE.accent}"/>` +
              `<text x="140" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="${SVG_PALETTE.greenInk}">${esc(fLine)}</text>` +
              `<text x="140" y="116" text-anchor="middle" font-size="9.5" font-weight="700" fill="${SVG_PALETTE.muted}">${esc(clip(note || title, 42))}</text>`,
            `${title} formal formula`,
          ),
        },
        {
          title: "Parameter Sensitivity",
          caption: "Sweep one control toward zero or its upper bound to spot saturation or flips.",
          svgHtml: svgWrap(
            svgFrame("Parameter Sweep", "Sensitivity") +
              `<line x1="36" y1="112" x2="246" y2="112" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
              `<line x1="36" y1="36" x2="36" y2="112" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
              `<path d="M 42 104 Q 140 52 240 42" fill="none" stroke="${SVG_PALETTE.accent}" stroke-width="3"/>` +
              `<circle cx="140" cy="66" r="5" fill="${SVG_PALETTE.amber}" stroke="${SVG_PALETTE.ink}" stroke-width="1.5"/>` +
              `<text x="140" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="${SVG_PALETTE.muted}">Drag handles on stage to trace this curve</text>`,
            `${title} sensitivity curve`,
          ),
        },
      ],
    ];
  }

  function domainRealWorldSection(domain, title, note) {
    const map = {
      biology: `Cellular engineers and clinicians apply ${title} when designing diagnostics, balancing population genetics, or tracking metabolic pathways. Common pitfall: confusing correlation with causal direction across membranes or generations.`,
      circuits: `Hardware designers rely on ${title} when sizing power rails, filtering sensor noise, and preventing thermal overloads on PCBs. Common pitfall: dropping reference-polarity signs or forgetting source impedance.`,
      survival: `Search-and-rescue teams apply ${title} to conserve body heat, verify magnetic bearings, and purify backcountry water safely. Common pitfall: skipping empirical cross-checks (like compass declination or dry ground insulation).`,
      quantum: `Quantum hardware architects use ${title} to build interference gates, tune qubit coherence, and encode error-correcting syndromes. Common pitfall: adding probabilities directly instead of complex amplitudes before squaring.`,
      rl: `Robotics and game-AI teams use ${title} to balance long-horizon discounted rewards against safe exploration. Common pitfall: setting γ too close to 1 without bounded rewards or neglecting exploration early.`,
      ml: `Machine learning engineers rely on ${title} when stabilizing gradients, tuning attention weights, and checking validation generalization. Common pitfall: evaluating performance on training examples instead of held-out splits.`,
      cs: `Systems and algorithm engineers apply ${title} to guarantee correctness under scale, concurrency, and network faults. Common pitfall: ignoring boundary cases (empty input, cycle checks, overflow, or tie-breaking).`,
      calculus: `Control engineers, physicists, and economists use ${title} to connect instantaneous rates to total accumulated change. Common pitfall: treating non-uniform slopes as constant over large intervals Δx.`,
      linalg: `Graphics, robotics, and ML pipelines depend on ${title} to rotate frames, invert sensor transforms, and compress high-dimensional data. Common pitfall: assuming matrix multiplication commutes (A·B ≠ B·A).`,
      probability: `Data scientists and actuaries rely on ${title} to update beliefs with base rates and bound tail risks. Common pitfall: neglecting prior prevalence when interpreting noisy test outcomes.`,
      mechanics: `Structural and mechanical engineers apply ${title} to keep trusses rigid, vehicles balanced, and waves synchronized. Common pitfall: forgetting vector direction or lever-arm perpendicular distance.`,
      humanities: `Researchers, jurists, and composers use ${title} to structure clear arguments, weigh evidence standards, and shape harmonic tension. Common pitfall: overgeneralizing from a single example without testing countercases.`,
      math: `Mathematicians and programmers use ${title} as a reusable building block across algebra, geometry, and proofs. Common pitfall: changing multiple variables simultaneously instead of verifying one invariant at a time.`,
    };
    return map[domain] || (note ? `${map.math} (${note})` : map.math);
  }

  function buildGenericSpec(chapter, context) {
    const title = String(chapter?.title || chapter?.name || "Concept");
    const summaryText =
      String(chapter?.biggerIdea?.summary || chapter?.why || chapter?.prompt || "").trim() ||
      `Explore ${title} by manipulating the interactive controls and watching how each variable updates in real time.`;
    const formula = String(chapter?.biggerIdea?.formula || chapter?.formula || "").trim();
    const note = String(chapter?.biggerIdea?.note || "").trim();
    const steps = Array.isArray(chapter?.steps) ? chapter.steps : [];

    const extraParagraph = note
      ? note
      : steps.length
        ? `Follow the chain in order: ${steps.join(" → ")}.`
        : `Try pushing one parameter to an extreme on stage and watch how the readout responds.`;

    const domain = inferDomain(chapter, context);
    const info = extractConceptDetails(chapter);
    const pageGroups = buildDomainPanels(domain, info);

    const comicPages = [
      { title: `Page 1 · Mechanism of ${clip(info.shortTitle, 26)}`, panels: pageGroups[0] },
      { title: `Page 2 · Rule & Boundary Check`, panels: pageGroups[1] },
    ];

    const workedExample = steps.length
      ? `Follow the concrete sequence for ${title}:\n1) ${steps[0]}\n2) ${steps[1] || "Apply the transformation rule"}\n3) ${steps[2] || "Verify the final readout"}`
      : `Pick a clean starting value on the stage, apply the rule (${formula || title}), and compare the predicted readout with the live diagram.`;

    const textbook = {
      sections: [
        {
          heading: "1. Core Intuition",
          body: summaryText,
        },
        {
          heading: "2. Step-by-Step Worked Example",
          body: workedExample,
          ...(formula ? { formula } : {}),
        },
        {
          heading: "3. Formal Rule, Notation & Edge Cases",
          body:
            (formula ? `Key relationship: ${formula}. ` : "") +
            (note ||
              "Check boundary conditions (zero denominators, sign flips, or extreme inputs) to confirm the invariant never breaks."),
        },
        {
          heading: "4. Real-World Application & Common Pitfalls",
          body: domainRealWorldSection(domain, title, note),
        },
      ],
    };

    return {
      summary: {
        paragraphs: [summaryText, ...(extraParagraph && extraParagraph !== summaryText ? [extraParagraph] : [])],
        formula,
        note,
      },
      comic: { pages: comicPages },
      textbook,
    };
  }

  function resolve(chapter, context = {}) {
    if (chapter?.explanation && chapter.explanation.summary && chapter.explanation.comic && chapter.explanation.textbook) {
      return chapter.explanation;
    }

    const candidates = [
      context.appId && chapter?.id ? `${context.appId}:${chapter.id}` : "",
      context.appId && chapter?.name ? `${context.appId}:${chapter.name}` : "",
      chapter?.id || "",
      chapter?.name || "",
      chapter?.title || "",
    ]
      .map(normKey)
      .filter(Boolean);

    let authored = null;
    for (const k of candidates) {
      const aliased = ALIASES[k] || k;
      if (registry.has(aliased)) {
        authored = registry.get(aliased);
        break;
      }
      if (FLAGSHIP_SPECS[aliased]) {
        authored = FLAGSHIP_SPECS[aliased];
        break;
      }
    }

    const fallback = buildGenericSpec(chapter, context);
    if (!authored) return fallback;

    return {
      summary: {
        paragraphs:
          authored.summary?.paragraphs?.length
            ? authored.summary.paragraphs
            : fallback.summary.paragraphs,
        formula: authored.summary?.formula ?? fallback.summary.formula,
        note: authored.summary?.note ?? fallback.summary.note,
      },
      comic: authored.comic?.pages?.length ? authored.comic : fallback.comic,
      textbook: authored.textbook?.sections?.length ? authored.textbook : fallback.textbook,
    };
  }

  // ---------------------------------------------------------------------------
  // Fullscreen Viewer Dialog (Singleton)
  // ---------------------------------------------------------------------------
  function ensureFullscreenDialog() {
    if (fullscreenDialog && document.body.contains(fullscreenDialog)) return fullscreenDialog;
    const dlg = document.createElement("dialog");
    dlg.className = "exp-fullscreen-dialog";
    dlg.innerHTML = `
      <div class="exp-fs-head">
        <h2 class="exp-fs-title"></h2>
        <button type="button" class="exp-fs-close" aria-label="Close expanded view">✕</button>
      </div>
      <div class="exp-toolbar">
        <div class="exp-tablist" role="tablist" aria-label="Explanation mode">
          <button type="button" class="exp-tab" role="tab" data-mode="summary">📄 Summary</button>
          <button type="button" class="exp-tab" role="tab" data-mode="comic">🎞️ Comic</button>
          <button type="button" class="exp-tab" role="tab" data-mode="textbook">📘 Textbook</button>
        </div>
        <button type="button" class="exp-swap-btn">⇄ Swap</button>
      </div>
      <div class="exp-fs-body"></div>
    `;
    dlg.querySelector(".exp-fs-close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.querySelectorAll(".exp-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!activeFsState) return;
        activeFsState.setMode(btn.dataset.mode);
        renderFullscreenBody();
      });
    });
    dlg.querySelector(".exp-swap-btn").addEventListener("click", () => {
      if (!activeFsState) return;
      activeFsState.swap();
      renderFullscreenBody();
    });
    document.body.append(dlg);
    fullscreenDialog = dlg;
    return dlg;
  }

  function renderComicView(container, comic, pageIdx, onPageChange) {
    container.replaceChildren();
    const pages = Array.isArray(comic?.pages) ? comic.pages : [];
    if (!pages.length) return;
    const idx = Math.max(0, Math.min(pages.length - 1, pageIdx));
    const page = pages[idx];

    const head = document.createElement("div");
    head.className = "exp-comic-head";
    head.textContent = page.title || `Comic Page ${idx + 1}`;
    container.append(head);

    if (pages.length > 1) {
      const nav = document.createElement("div");
      nav.className = "exp-comic-nav";
      const prev = document.createElement("button");
      prev.type = "button";
      prev.className = "exp-page-btn";
      prev.textContent = "◀ Prev";
      prev.setAttribute("aria-label", "Previous comic page");
      prev.disabled = idx === 0;
      prev.onclick = () => onPageChange(idx - 1);

      const ind = document.createElement("span");
      ind.className = "exp-page-indicator";
      ind.textContent = `Page ${idx + 1} / ${pages.length}`;

      const next = document.createElement("button");
      next.type = "button";
      next.className = "exp-page-btn";
      next.textContent = "Next ▶";
      next.setAttribute("aria-label", "Next comic page");
      next.disabled = idx >= pages.length - 1;
      next.onclick = () => onPageChange(idx + 1);

      nav.append(prev, ind, next);
      container.append(nav);
    }

    const grid = document.createElement("div");
    grid.className = "exp-comic-grid";
    for (const panel of page.panels || []) {
      const card = document.createElement("article");
      card.className = "exp-comic-panel";
      if (panel.title) {
        const pt = document.createElement("h4");
        pt.className = "exp-comic-panel-title";
        pt.textContent = panel.title;
        if (hasCJK(panel.title)) pt.setAttribute("data-own-reading", "");
        card.append(pt);
      }
      const svgBox = document.createElement("div");
      svgBox.className = "exp-comic-svg";
      svgBox.innerHTML = panel.svgHtml || "";
      card.append(svgBox);
      if (panel.caption) {
        const cap = document.createElement("p");
        cap.className = "exp-comic-caption";
        cap.textContent = panel.caption;
        if (hasCJK(panel.caption)) cap.setAttribute("data-own-reading", "");
        card.append(cap);
      }
      grid.append(card);
    }
    container.append(grid);
  }

  function renderTextbookView(container, textbook) {
    container.replaceChildren();
    container.classList.add("exp-textbook");
    for (const sec of textbook?.sections || []) {
      const card = document.createElement("section");
      card.className = "exp-tb-section";
      const h = document.createElement("h4");
      h.className = "exp-tb-heading";
      h.textContent = sec.heading || "";
      if (hasCJK(sec.heading)) h.setAttribute("data-own-reading", "");
      const body = document.createElement("p");
      body.className = "exp-tb-body";
      body.textContent = sec.body || "";
      if (hasCJK(sec.body)) body.setAttribute("data-own-reading", "");
      card.append(h, body);
      if (sec.formula) {
        const f = document.createElement("div");
        f.className = "exp-tb-formula";
        f.textContent = sec.formula;
        card.append(f);
      }
      container.append(card);
    }
  }

  function renderFullscreenBody() {
    if (!fullscreenDialog || !activeFsState) return;
    const { title, spec, mode, pageIdx, setPage } = activeFsState;
    fullscreenDialog.querySelector(".exp-fs-title").textContent = title || "Bigger Idea";
    fullscreenDialog.querySelectorAll(".exp-tab").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.mode === mode));
    });
    const body = fullscreenDialog.querySelector(".exp-fs-body");
    body.replaceChildren();

    if (mode === "summary") {
      for (const pText of spec.summary?.paragraphs || []) {
        const p = document.createElement("p");
        p.className = "exp-summary-extra";
        p.textContent = pText;
        if (hasCJK(pText)) p.setAttribute("data-own-reading", "");
        body.append(p);
      }
      if (spec.summary?.formula) {
        const f = document.createElement("div");
        f.className = "exp-tb-formula";
        f.textContent = spec.summary.formula;
        body.append(f);
      }
      if (spec.summary?.note) {
        const n = document.createElement("p");
        n.className = "exp-summary-extra";
        n.textContent = spec.summary.note;
        if (hasCJK(spec.summary.note)) n.setAttribute("data-own-reading", "");
        body.append(n);
      }
    } else if (mode === "comic") {
      renderComicView(body, spec.comic, pageIdx, (next) => {
        setPage(next);
        renderFullscreenBody();
      });
    } else {
      renderTextbookView(body, spec.textbook);
    }
  }

  // ---------------------------------------------------------------------------
  // Mount into <details> (StemStudio or /play/ .answer-panel)
  // ---------------------------------------------------------------------------
  function unmount(detailsEl) {
    if (!detailsEl) return;
    const existing = detailsEl.querySelector(".exp-kit");
    if (existing) existing.remove();
    if (detailsEl._expRestore) {
      const { bodyEl, nodes } = detailsEl._expRestore;
      if (bodyEl && Array.isArray(nodes)) {
        bodyEl.replaceChildren(...nodes.filter(Boolean));
      }
      delete detailsEl._expRestore;
    }
  }

  function mount(detailsEl, spec, opts = {}) {
    if (!detailsEl || !spec) return null;
    const bodyEl =
      opts.bodyEl ||
      detailsEl.querySelector(".stem-bigger-idea-body, .play-bigger-idea-body, .exp-body-scroll");
    if (!bodyEl) return null;

    if (opts.keepOpen !== true) detailsEl.open = false;

    const summaryEl = opts.summaryEl || bodyEl.querySelector(".stem-idea-summary");
    const formulaEl = opts.formulaEl || bodyEl.querySelector(".stem-idea-formula");
    const noteEl = opts.noteEl || bodyEl.querySelector(".stem-idea-note");

    const paragraphs = Array.isArray(spec.summary?.paragraphs) ? spec.summary.paragraphs : [];
    if (summaryEl) {
      summaryEl.textContent = paragraphs[0] || "";
      if (hasCJK(summaryEl.textContent)) summaryEl.setAttribute("data-own-reading", "");
    }
    if (formulaEl) {
      formulaEl.textContent = spec.summary?.formula || "";
      formulaEl.hidden = !formulaEl.textContent;
    }
    if (noteEl) {
      noteEl.textContent = spec.summary?.note || "";
      noteEl.hidden = !noteEl.textContent;
    }

    unmount(detailsEl);
    if (summaryEl || formulaEl || noteEl) {
      detailsEl._expRestore = {
        bodyEl,
        nodes: [summaryEl, formulaEl, noteEl].filter(Boolean),
      };
    }

    const kit = document.createElement("div");
    kit.className = "exp-kit";

    const toolbar = document.createElement("div");
    toolbar.className = "exp-toolbar";

    const tablist = document.createElement("div");
    tablist.className = "exp-tablist";
    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", "Explanation format");

    const modes = [
      { id: "summary", label: "📄 Summary" },
      { id: "comic", label: "🎞️ Comic" },
      { id: "textbook", label: "📘 Textbook" },
    ];
    const tabBtns = {};
    for (const m of modes) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exp-tab";
      b.setAttribute("role", "tab");
      b.dataset.mode = m.id;
      b.textContent = m.label;
      b.onclick = () => setMode(m.id);
      tabBtns[m.id] = b;
      tablist.append(b);
    }

    const actionsRow = document.createElement("div");
    actionsRow.className = "exp-actions-row";

    const swapBtn = document.createElement("button");
    swapBtn.type = "button";
    swapBtn.className = "exp-swap-btn";
    swapBtn.textContent = "⇄ Swap";
    swapBtn.setAttribute("aria-label", "Swap Summary and Comic");

    const expandBtn = document.createElement("button");
    expandBtn.type = "button";
    expandBtn.className = "exp-expand-btn";
    expandBtn.textContent = "🔍 Expand";
    expandBtn.setAttribute("aria-label", "Expand explanation");
    expandBtn.title = "Open full-size viewer";

    actionsRow.append(swapBtn, expandBtn);
    toolbar.append(tablist, actionsRow);

    const scrollArea = document.createElement("div");
    scrollArea.className = "exp-scroll-area";

    const summaryPanel = document.createElement("div");
    summaryPanel.className = "exp-panel exp-panel-summary";
    summaryPanel.setAttribute("role", "tabpanel");

    if (summaryEl) {
      summaryPanel.append(summaryEl);
      for (let i = 1; i < paragraphs.length; i++) {
        const extra = document.createElement("p");
        extra.className = "exp-summary-extra";
        extra.textContent = paragraphs[i];
        if (hasCJK(paragraphs[i])) extra.setAttribute("data-own-reading", "");
        summaryPanel.append(extra);
      }
      if (formulaEl) summaryPanel.append(formulaEl);
      if (noteEl) summaryPanel.append(noteEl);
    } else {
      for (let i = 0; i < paragraphs.length; i++) {
        const p = document.createElement("p");
        p.className = i === 0 ? "stem-idea-summary" : "exp-summary-extra";
        p.textContent = paragraphs[i];
        if (hasCJK(paragraphs[i])) p.setAttribute("data-own-reading", "");
        summaryPanel.append(p);
      }
      if (spec.summary?.formula) {
        const f = document.createElement("div");
        f.className = "stem-idea-formula";
        f.textContent = spec.summary.formula;
        summaryPanel.append(f);
      }
      if (spec.summary?.note) {
        const n = document.createElement("p");
        n.className = "stem-idea-note";
        n.textContent = spec.summary.note;
        if (hasCJK(spec.summary.note)) n.setAttribute("data-own-reading", "");
        summaryPanel.append(n);
      }
    }

    const comicPanel = document.createElement("div");
    comicPanel.className = "exp-panel exp-panel-comic";
    comicPanel.setAttribute("role", "tabpanel");

    const textbookPanel = document.createElement("div");
    textbookPanel.className = "exp-panel exp-panel-textbook";
    textbookPanel.setAttribute("role", "tabpanel");

    scrollArea.append(summaryPanel, comicPanel, textbookPanel);
    kit.append(toolbar, scrollArea);
    bodyEl.replaceChildren(kit);

    let mode = opts.defaultMode || "summary";
    let pageIdx = 0;

    function syncComic() {
      renderComicView(comicPanel, spec.comic, pageIdx, (next) => {
        const max = Math.max(0, (spec.comic?.pages?.length || 1) - 1);
        pageIdx = Math.max(0, Math.min(max, next));
        if (activeFsState && activeFsState.kit === kit) activeFsState.pageIdx = pageIdx;
        syncComic();
      });
    }

    function setMode(nextMode) {
      mode = modes.some((m) => m.id === nextMode) ? nextMode : "summary";
      for (const m of modes) {
        tabBtns[m.id].setAttribute("aria-selected", String(m.id === mode));
      }
      summaryPanel.hidden = mode !== "summary";
      comicPanel.hidden = mode !== "comic";
      textbookPanel.hidden = mode !== "textbook";
      if (mode === "comic" && !comicPanel.children.length) syncComic();
      if (mode === "textbook" && !textbookPanel.children.length) {
        renderTextbookView(textbookPanel, spec.textbook);
      }
      scrollArea.scrollTop = 0;
      if (activeFsState && activeFsState.kit === kit) activeFsState.mode = mode;
    }

    function swap() {
      setMode(mode === "comic" ? "summary" : "comic");
    }

    swapBtn.onclick = swap;
    expandBtn.onclick = () => {
      const dlg = ensureFullscreenDialog();
      activeFsState = {
        kit,
        title: opts.title || "Bigger Idea",
        spec,
        mode,
        pageIdx,
        setMode,
        swap,
        setPage(next) {
          const max = Math.max(0, (spec.comic?.pages?.length || 1) - 1);
          pageIdx = Math.max(0, Math.min(max, next));
          activeFsState.pageIdx = pageIdx;
          syncComic();
        },
      };
      renderFullscreenBody();
      dlg.showModal();
    };

    setMode(mode);

    return {
      setMode,
      swap,
      getMode: () => mode,
      setPage(next) {
        const max = Math.max(0, (spec.comic?.pages?.length || 1) - 1);
        pageIdx = Math.max(0, Math.min(max, next));
        syncComic();
      },
    };
  }

  return { register, resolve, mount, unmount };
})();
