/* Unit 8 (Extra Material): DNA de Bruijn, Rubik's Burnside, Ising/Dimers, Latin Squares, Butterfly Coding, K5 Challenge, RNA Catalan, Arrow's Voting & Kidney Exchange. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp } = C;

  function helpers() {
    return window.ComboLab;
  }

  // 1. Extra (UG): DNA k-mer de Bruijn Genome Assembly
  function mountDnaDebruijnAssembly(ctx) {
    const H = helpers();
    // Target genome: ATGGCGT -> 3-mers: ATG, TGG, GGC, GCG, CGT -> 2-mer nodes: AT, TG, GG, GC, CG, GT
    const kmers = [
      { id: 0, label: "ATG", u: 0, v: 1 },
      { id: 1, label: "TGG", u: 1, v: 2 },
      { id: 2, label: "GGC", u: 2, v: 3 },
      { id: 3, label: "GCG", u: 3, v: 4 },
      { id: 4, label: "CGT", u: 4, v: 5 },
    ];
    const nodes = [
      { id: 0, label: "AT", x: 76, y: 186 },
      { id: 1, label: "TG", x: 174, y: 102 },
      { id: 2, label: "GG", x: 296, y: 102 },
      { id: 3, label: "GC", x: 406, y: 186 },
      { id: 4, label: "CG", x: 296, y: 270 },
      { id: 5, label: "GT", x: 174, y: 270 },
    ];
    let walked = [];

    const svg = ctx.svg("DNA k-mer de Bruijn genome assembly", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function assembledSeq() {
      if (!walked.length) return "—";
      let s = kmers[walked[0]].label;
      for (let i = 1; i < walked.length; i++) s += kmers[walked[i]].label[2];
      return s;
    }

    function render() {
      layer.replaceChildren();
      const complete = walked.length === kmers.length;
      const expectedNext = walked.length;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)", "stroke-width": complete ? 2.5 : 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "de Bruijn Graph (k=3): Tap Glowing 3-mer Edge to Assemble DNA!");

      kmers.forEach((e, idx) => {
        const nu = nodes[e.u];
        const nv = nodes[e.v];
        const used = walked.includes(idx);
        const isNext = idx === expectedNext;
        const g = ctx.shape(layer, "g", { class: isNext ? "cb-clickable" : "" });
        ctx.shape(g, "line", {
          x1: nu.x,
          y1: nu.y,
          x2: nv.x,
          y2: nv.y,
          stroke: used ? "var(--cb-svg-mint)" : isNext ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)",
          "stroke-width": used || isNext ? 5 : 2.5,
          "stroke-dasharray": used || isNext ? null : "5 4",
        });
        const mx = (nu.x + nv.x) / 2;
        const my = (nu.y + nv.y) / 2;
        ctx.shape(g, "rect", {
          x: mx - 24,
          y: my - 13,
          width: 48,
          height: 26,
          rx: 9,
          fill: used ? "var(--cb-svg-mint-fill)" : isNext ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
          stroke: used ? "var(--cb-svg-mint)" : isNext ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": isNext ? 2.4 : 1.4,
        });
        ctx.shape(g, "text", { x: mx, y: my + 4.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, e.label);
        if (isNext) {
          H.makeClickable(
            g,
            () => {
              walked.push(idx);
              if (walked.length === kmers.length) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            },
            `Append 3-mer ${e.label}`,
          );
        }
      });

      nodes.forEach((nd) => {
        ctx.shape(layer, "circle", { cx: nd.x, cy: nd.y, r: 22, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: nd.x, y: nd.y + 5, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, nd.label);
      });

      // Right read panel
      ctx.shape(layer, "rect", { x: 468, y: 74, width: 136, height: 226, rx: 16, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 536, y: 102, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "3-mer Reads:");
      kmers.forEach((k, i) => {
        const done = walked.includes(i);
        ctx.shape(layer, "text", { x: 536, y: 134 + i * 30, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: done ? "var(--cb-svg-mint)" : "var(--cb-svg-muted)" }, `${done ? "✓ " : ""}${k.label}`);
      });

      ctx.shape(layer, "rect", { x: 38, y: 318, width: 564, height: 50, rx: 14, fill: complete ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-amber-fill)", stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 349, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, `Assembled Strand: ${assembledSeq()} (${walked.length}/${kmers.length} edges)`);

      H.addReadout(ctx, [
        ["Reads Walked", `${walked.length} / ${kmers.length}`],
        ["Contig", assembledSeq(), complete ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(complete ? `🧬 Genome assembled: ${assembledSeq()}!` : `Step Eulerian path (${walked.length}/${kmers.length})`, complete ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.btn("🧬 Step Next Read", () => {
        if (walked.length < kmers.length) {
          walked.push(walked.length);
          if (walked.length === kmers.length) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }
      }, { className: "cb-btn-mint" }),
      ctx.btn("⚡ Auto-Assemble", () => {
        walked = [0, 1, 2, 3, 4];
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-sky" }),
      ctx.btn("↺ Reset", () => {
        walked = [];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2. Extra (UG): Rubik's Cube & 2×2 Burnside Symmetry Count
  function mountRubiksBurnsideCount(ctx) {
    const H = helpers();
    let k = 2; // 2 or 3 colors on 2x2 face
    let stickers = [0, 1, 0, 0];
    let rot = 0;

    const pal = [
      { name: "Mint", fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
      { name: "Amber", fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { name: "Blue", fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
    ];

    const svg = ctx.svg("Rubiks 2x2 face Burnside symmetry count", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function burnsideC4(colors) {
      // C4 rotations: r0 (4 cycles), r90 (1 cycle), r180 (2 cycles), r270 (1 cycle)
      return (Math.pow(colors, 4) + Math.pow(colors, 1) + Math.pow(colors, 2) + Math.pow(colors, 1)) / 4;
    }

    function render() {
      layer.replaceChildren();
      const orbits = burnsideC4(k);
      // Display rotated grid indices: TL(0), TR(1), BR(2), BL(3)
      const order = [0, 1, 2, 3].map((pos) => stickers[(pos - rot + 4) % 4]);
      const coords = [
        [108, 86],
        [206, 86],
        [206, 184],
        [108, 184],
      ];

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 190, y: 48, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `2×2 Face (${rot * 90}°) · Tap to Paint`);

      coords.forEach(([x, y], pos) => {
        const c = order[pos] % k;
        const p = pal[c];
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", { x, y, width: 90, height: 90, rx: 16, fill: p.fill, stroke: p.stroke, "stroke-width": 3 });
        ctx.shape(g, "text", { x: x + 45, y: y + 51, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, p.name);
        H.makeClickable(
          g,
          () => {
            const rawIdx = (pos - rot + 4) % 4;
            stickers[rawIdx] = (stickers[rawIdx] + 1) % k;
            ctx.sfx.pop();
            render();
          },
          `Paint sticker ${pos + 1}`,
        );
      });

      ctx.shape(layer, "rect", { x: 356, y: 44, width: 248, height: 308, rx: 18, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 480, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, "Burnside's Lemma (C₄)");
      ctx.shape(layer, "text", { x: 480, y: 122, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `0° (4 cycles): ${k}⁴ = ${Math.pow(k, 4)}`);
      ctx.shape(layer, "text", { x: 480, y: 152, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `90° (1 cycle): ${k}¹ = ${k}`);
      ctx.shape(layer, "text", { x: 480, y: 182, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `180° (2 cycles): ${k}² = ${Math.pow(k, 2)}`);
      ctx.shape(layer, "text", { x: 480, y: 212, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `270° (1 cycle): ${k}¹ = ${k}`);
      ctx.shape(layer, "text", { x: 480, y: 264, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `Orbits = ${orbits}`);
      ctx.shape(layer, "text", { x: 480, y: 306, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "3×3 Rubik total: 4.3 × 10¹⁹ states!");

      H.addReadout(ctx, [
        ["Colors k", `${k}`],
        ["Distinct Faces", `${orbits}`, "var(--cb-svg-mint)"],
        ["Rotation", `${rot * 90}°`],
      ]);
      ctx.status(`Burnside average for k=${k}: ${orbits} distinct 2×2 faces`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "k=2 (6 orbits)" },
          { value: "3", label: "k=3 (24 orbits)" },
        ],
        "2",
        (v) => {
          k = Number(v);
          stickers = stickers.map((s) => s % k);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("↻ Rotate 90°", () => {
        rot = (rot + 1) % 4;
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-amber" }),
    ]);

    render();
  }

  // 3. Extra (PhD): Statistical Mechanics Ising & Dimer Tilings
  function mountIsingDimerTilings(ctx) {
    const H = helpers();
    let spins = [
      [1, 1, -1],
      [1, -1, 1],
      [-1, 1, 1],
    ];
    let beta = 1.0;

    const svg = ctx.svg("Statistical mechanics Ising lattice spins", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function energy() {
      let E = 0;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (c < 2) E -= spins[r][c] * spins[r][c + 1];
          if (r < 2) E -= spins[r][c] * spins[r + 1][c];
        }
      }
      return E;
    }

    function render() {
      layer.replaceChildren();
      const E = energy();
      const mag = spins.flat().reduce((a, b) => a + b, 0);
      const boltz = Math.exp(-beta * E);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 196, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Tap Spins (↑ +1 / ↓ −1) to Minimize Energy");

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const x = 74 + c * 92;
          const y = 72 + r * 92;
          const up = spins[r][c] === 1;
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x,
            y,
            width: 80,
            height: 80,
            rx: 16,
            fill: up ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-coral-fill)",
            stroke: up ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)",
            "stroke-width": 2.4,
          });
          ctx.shape(g, "text", { x: x + 40, y: y + 50, "text-anchor": "middle", "font-size": 30, "font-weight": 800 }, up ? "↑" : "↓");
          H.makeClickable(
            g,
            () => {
              spins[r][c] *= -1;
              ctx.sfx.pop();
              render();
            },
            `Flip spin (${r + 1},${c + 1})`,
          );
        }
      }

      ctx.shape(layer, "rect", { x: 372, y: 44, width: 232, height: 308, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 488, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Ising Partition Model");
      ctx.shape(layer, "text", { x: 488, y: 122, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: E <= -8 ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-ink)" }, `Energy H(σ) = ${E}`);
      ctx.shape(layer, "text", { x: 488, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Magnetization M = ${mag}`);
      ctx.shape(layer, "text", { x: 488, y: 198, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `e^{−βH} = ${H.fmt(boltz, 1)} (β=${beta})`);
      ctx.shape(layer, "text", { x: 488, y: 256, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Planar Ising & Dimer tilings");
      ctx.shape(layer, "text", { x: 488, y: 278, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "both solve via Pfaffian det!");

      H.addReadout(ctx, [
        ["Energy H(σ)", `${E} (min −12)`, E === -12 ? "var(--cb-svg-mint)" : null],
        ["Magnetization", `${mag}`],
        ["Weight e^{−βH}", H.fmt(boltz, 1)],
      ]);
      ctx.status(`Ising H=${E}, M=${mag}, weight=${H.fmt(boltz, 1)}`, E === -12 ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.2", label: "Hot (β=0.2)" },
          { value: "1.0", label: "Cold (β=1.0)" },
        ],
        "1.0",
        (v) => {
          beta = Number(v);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("↑ Align Ground State", () => {
        spins = [[1, 1, 1], [1, 1, 1], [1, 1, 1]];
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("🏁 Checkerboard", () => {
        spins = [[1, -1, 1], [-1, 1, -1], [1, -1, 1]];
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-amber" }),
    ]);

    render();
  }

  // 4. Extra (7-12): Sudoku & Orthogonal Latin Squares
  function mountLatinSquareSudoku(ctx) {
    const H = helpers();
    let grid = [
      [1, 2, 3],
      [2, 3, 1],
      [3, 1, 1],
    ];
    const orthoB = [
      ["A", "B", "C"],
      ["C", "A", "B"],
      ["B", "C", "A"],
    ];

    const svg = ctx.svg("Latin square and orthogonal pairs", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function checkValid() {
      let clashes = 0;
      for (let i = 0; i < 3; i++) {
        if (new Set(grid[i]).size < 3) clashes++;
        if (new Set([grid[0][i], grid[1][i], grid[2][i]]).size < 3) clashes++;
      }
      const pairs = new Set();
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) pairs.add(`${grid[r][c]}${orthoB[r][c]}`);
      return { latin: clashes === 0, clashes, orthoPairs: pairs.size };
    }

    function render() {
      layer.replaceChildren();
      const st = checkValid();

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: st.latin && st.orthoPairs === 9 ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 196, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Tap Numbers to Fix the 3×3 Latin Square");

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const x = 66 + c * 90;
          const y = 72 + r * 90;
          const v = grid[r][c];
          const b = orthoB[r][c];
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x,
            y,
            width: 82,
            height: 82,
            rx: 14,
            fill: v === 1 ? "var(--cb-svg-mint-fill)" : v === 2 ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-amber-fill)",
            stroke: "var(--cb-svg-panel-stroke)",
            "stroke-width": 2,
          });
          ctx.shape(g, "text", { x: x + 41, y: y + 50, "text-anchor": "middle", "font-size": 24, "font-weight": 800 }, `${v}${b}`);
          H.makeClickable(
            g,
            () => {
              grid[r][c] = (grid[r][c] % 3) + 1;
              if (checkValid().latin) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            },
            `Cycle cell (${r + 1},${c + 1})`,
          );
        }
      }

      ctx.shape(layer, "rect", { x: 368, y: 44, width: 236, height: 308, rx: 18, fill: st.latin && st.orthoPairs === 9 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: st.latin && st.orthoPairs === 9 ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 486, y: 80, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Graeco-Latin Orthogonality");
      ctx.shape(layer, "text", { x: 486, y: 126, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: st.latin ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, st.latin ? "✓ Valid Latin Square!" : `✗ ${st.clashes} row/col repeat(s)`);
      ctx.shape(layer, "text", { x: 486, y: 168, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `Distinct Pairs: ${st.orthoPairs} / 9`);
      ctx.shape(layer, "text", { x: 486, y: 214, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, st.orthoPairs === 9 ? "🌟 All 9 pairs 1A..3C unique!" : "Fix bottom-right cell to hit 9/9!");

      H.addReadout(ctx, [
        ["Latin Valid?", st.latin ? "Yes ✓" : `No (${st.clashes} clashes)`, st.latin ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Unique Pairs", `${st.orthoPairs} / 9`],
      ]);
      ctx.status(st.latin && st.orthoPairs === 9 ? "🌟 Orthogonal Graeco-Latin square solved!" : `Unique pairs ${st.orthoPairs}/9`, st.latin && st.orthoPairs === 9 ? "good" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.btn("✓ Solve Orthogonal Pair", () => {
        grid = [[1, 2, 3], [2, 3, 1], [3, 1, 2]];
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
    ]);

    render();
  }

  // 5. Extra (MS): Network Coding & Butterfly Graph
  function mountNetworkCodingButterfly(ctx) {
    const H = helpers();
    let bitA = 1;
    let bitB = 0;
    let useXorCoding = true;

    const svg = ctx.svg("Network coding butterfly graph", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const xorVal = bitA ^ bitB;
      const bottleneckMsg = useXorCoding ? `${bitA}⊕${bitB}=${xorVal}` : `only ${bitA}`;
      const r1Got = useXorCoding ? `{a=${bitA}, b=${xorVal ^ bitA}} ✓` : `{a=${bitA}, b=?} ✗`;
      const r2Got = useXorCoding ? `{a=${xorVal ^ bitB}, b=${bitB}} ✓` : `{a=${bitA}, b=${bitB}} ✓`;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: useXorCoding ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)", "stroke-width": 2 });

      const S = [320, 56];
      const L = [150, 140];
      const R = [490, 140];
      const M1 = [320, 152];
      const M2 = [320, 242];
      const T1 = [150, 324];
      const T2 = [490, 324];

      // Edges
      [
        [S, L, `a=${bitA}`, "var(--cb-svg-blue)"],
        [S, R, `b=${bitB}`, "var(--cb-svg-amber)"],
        [L, T1, `a=${bitA}`, "var(--cb-svg-blue)"],
        [R, T2, `b=${bitB}`, "var(--cb-svg-amber)"],
        [L, M1, `a=${bitA}`, "var(--cb-svg-blue)"],
        [R, M1, `b=${bitB}`, "var(--cb-svg-amber)"],
        [M2, T1, bottleneckMsg, useXorCoding ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        [M2, T2, bottleneckMsg, useXorCoding ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
      ].forEach(([p1, p2, lbl, col]) => {
        ctx.shape(layer, "line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: col, "stroke-width": 3.5 });
        C.callout(ctx, layer, (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, lbl, { fontSize: 11, stroke: col });
      });

      // Bottleneck M1 -> M2
      ctx.shape(layer, "line", { x1: M1[0], y1: M1[1], x2: M2[0], y2: M2[1], stroke: useXorCoding ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)", "stroke-width": 6 });
      C.callout(ctx, layer, 320, 197, `Bottleneck: ${bottleneckMsg}`, { fontSize: 12, stroke: useXorCoding ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)" });

      [
        [S, "S", "var(--cb-svg-violet-fill)"],
        [L, "L", "var(--cb-svg-blue-fill)"],
        [R, "R", "var(--cb-svg-amber-fill)"],
        [M1, "M₁", "var(--cb-svg-panel-soft)"],
        [M2, "M₂", "var(--cb-svg-panel-soft)"],
        [T1, "Sink 1", useXorCoding ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-coral-fill)"],
        [T2, "Sink 2", "var(--cb-svg-mint-fill)"],
      ].forEach(([pt, lbl, fill]) => {
        ctx.shape(layer, "circle", { cx: pt[0], cy: pt[1], r: 22, fill, stroke: "var(--cb-svg-ink)", "stroke-width": 2.2 });
        ctx.shape(layer, "text", { x: pt[0], y: pt[1] + 5, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, lbl);
      });
      C.callout(ctx, layer, 248, 56, "Source", { fontSize: 11.5, stroke: "var(--cb-svg-violet)", color: "var(--cb-svg-violet-ink)" });

      ctx.shape(layer, "text", { x: 150, y: 366, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: useXorCoding ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)" }, `Sink 1: ${r1Got}`);
      ctx.shape(layer, "text", { x: 490, y: 366, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-mint)" }, `Sink 2: ${r2Got}`);

      H.addReadout(ctx, [
        ["Packets", `a = ${bitA}, b = ${bitB}`],
        ["Mode", useXorCoding ? "XOR Coding (2 bits)" : "Routing Only (1.5)"],
        ["Both Sinks Full?", useXorCoding ? "Yes! {a, b}" : "No (Sink 1 missing b)", useXorCoding ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
      ]);
      ctx.status(useXorCoding ? `XOR bottleneck ${bitA}⊕${bitB}=${xorVal} unlocks both packets!` : "Plain routing starves Sink 1 of b!", useXorCoding ? "good" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "xor", label: "🦋 XOR Network Coding" },
          { value: "route", label: "📦 Plain Routing" },
        ],
        "xor",
        (v) => {
          useXorCoding = v === "xor";
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Flip bit a", () => {
        bitA = 1 - bitA;
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-sky" }),
      ctx.btn("Flip bit b", () => {
        bitB = 1 - bitB;
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-amber" }),
    ]);

    render();
  }

  // 6. Extra (3-6): Challenge Lab — Paint K5 Without a Same-Color Triangle!
  function mountChallengeRamseyK5(ctx) {
    const H = helpers();
    const edges = new Map();
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) edges.set(`${i}-${j}`, 0);

    const svg = ctx.svg("Challenge paint K5 without monochromatic triangles", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function findTris() {
      const bad = [];
      for (let i = 0; i < 5; i++) {
        for (let j = i + 1; j < 5; j++) {
          const c1 = edges.get(`${i}-${j}`);
          if (!c1) continue;
          for (let k = j + 1; k < 5; k++) {
            if (c1 === edges.get(`${i}-${k}`) && c1 === edges.get(`${j}-${k}`)) bad.push([i, j, k, c1]);
          }
        }
      }
      return bad;
    }

    function render() {
      layer.replaceChildren();
      const tris = findTris();
      const painted = [...edges.values()].filter((v) => v > 0).length;
      const win = painted === 10 && tris.length === 0;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: win ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)", "stroke-width": win ? 3 : 1.6 });

      const cx = 220;
      const cy = 200;
      const R = 138;
      const pts = Array.from({ length: 5 }, (_, i) => {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      });

      for (const [a, b, c, col] of tris) {
        ctx.shape(layer, "polygon", { points: [pts[a], pts[b], pts[c]].map((p) => p.join(",")).join(" "), fill: col === 1 ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-blue-fill)", opacity: 0.75 });
      }

      for (let i = 0; i < 5; i++) {
        for (let j = i + 1; j < 5; j++) {
          const k = `${i}-${j}`;
          const col = edges.get(k);
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "line", {
            x1: pts[i][0],
            y1: pts[i][1],
            x2: pts[j][0],
            y2: pts[j][1],
            stroke: col === 1 ? "var(--cb-svg-coral)" : col === 2 ? "var(--cb-svg-blue)" : "var(--cb-svg-grid)",
            "stroke-width": col === 0 ? 3.5 : 5.5,
            "stroke-dasharray": col === 0 ? "6 5" : null,
            "stroke-linecap": "round",
          });
          ctx.shape(g, "line", { x1: pts[i][0], y1: pts[i][1], x2: pts[j][0], y2: pts[j][1], stroke: "transparent", "stroke-width": 22 });
          H.makeClickable(
            g,
            () => {
              edges.set(k, (col + 1) % 3);
              const tNow = findTris();
              const pNow = [...edges.values()].filter((v) => v > 0).length;
              if (pNow === 10 && tNow.length === 0) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            },
            `Paint line ${i + 1}-${j + 1}`,
          );
        }
      }

      pts.forEach(([x, y], i) => {
        ctx.shape(layer, "circle", { cx: x, cy: y, r: 20, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 2.6 });
        ctx.shape(layer, "text", { x, y: y + 6, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, String(i + 1));
      });

      ctx.shape(layer, "rect", { x: 400, y: 44, width: 204, height: 308, rx: 18, fill: win ? "var(--cb-svg-mint-fill)" : tris.length ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-panel-soft)", stroke: win ? "var(--cb-svg-mint)" : tris.length ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 502, y: 80, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "5-Star Challenge");
      ctx.shape(layer, "text", { x: 502, y: 124, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Lines Painted: ${painted} / 10`);
      ctx.shape(layer, "text", { x: 502, y: 162, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Same-Color ▲: ${tris.length}`);
      ctx.shape(layer, "text", { x: 502, y: 216, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: win ? "var(--cb-svg-mint-ink)" : tris.length ? "var(--cb-svg-coral-ink)" : "var(--cb-svg-muted)" }, win ? "🌟 You beat R(3,3) on 5!" : tris.length ? "Oops! Change 1 triangle line!" : "Hint: Paint outside Red,");
      ctx.shape(layer, "text", { x: 502, y: 242, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, win ? "5 Red ring + 5 Blue star!" : "inside star Blue!");

      H.addReadout(ctx, [
        ["Painted Lines", `${painted} / 10`],
        ["Same-Color ▲", `${tris.length}`, win ? "var(--cb-svg-mint)" : tris.length ? "var(--cb-svg-coral)" : null],
      ]);
      ctx.status(win ? "🌟 Solved K₅ with zero monochromatic triangles!" : `Painted ${painted}/10 lines (${tris.length} bad triangles)`, win ? "good" : tris.length ? "warn" : "");
    }

    H.ctrlRow(ctx, [
      ctx.btn("⭐ Show Star Solution", () => {
        for (let i = 0; i < 5; i++) {
          for (let j = i + 1; j < 5; j++) {
            const diff = (j - i + 5) % 5;
            edges.set(`${i}-${j}`, diff === 1 || diff === 4 ? 1 : 2);
          }
        }
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("↺ Clear Lines", () => {
        for (const k of edges.keys()) edges.set(k, 0);
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 7. Extra (HS): RNA Secondary Structure Catalan Folding
  function mountRnaCatalanFolding(ctx) {
    const H = helpers();
    const bases = ["A", "G", "C", "U", "A", "U"];
    let pairs = [[0, 5], [1, 2]]; // noncrossing pairs (i < j)
    let picked = null;
    let msg = "";

    const svg = ctx.svg("RNA secondary structure Catalan noncrossing arcs", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function isComp(b1, b2) {
      return (b1 === "A" && b2 === "U") || (b1 === "U" && b2 === "A") || (b1 === "G" && b2 === "C") || (b1 === "C" && b2 === "G");
    }

    function crosses(a, b, c, d) {
      const [i, j] = a < b ? [a, b] : [b, a];
      const [k, l] = c < d ? [c, d] : [d, c];
      return (i < k && k < j && j < l) || (k < i && i < l && l < j);
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Tap Pairs (A–U or G–C) to Fold RNA Without Crossing Bonds!");

      const bx0 = 92;
      const gap = 90;
      const baseY = 278;

      ctx.shape(layer, "line", { x1: bx0 - 20, y1: baseY, x2: bx0 + 5 * gap + 20, y2: baseY, stroke: "var(--cb-svg-grid)", "stroke-width": 5, "stroke-linecap": "round" });

      // Draw arcs
      pairs.forEach(([i, j], idx) => {
        const x1 = bx0 + i * gap;
        const x2 = bx0 + j * gap;
        const r = (x2 - x1) / 2;
        ctx.shape(layer, "path", {
          d: `M ${x1} ${baseY} A ${r} ${r * 0.85} 0 0 1 ${x2} ${baseY}`,
          fill: "none",
          stroke: idx % 2 === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-blue)",
          "stroke-width": 4,
        });
      });

      const pairedSet = new Set(pairs.flat());
      bases.forEach((b, i) => {
        const x = bx0 + i * gap;
        const isSel = picked === i;
        const isPaired = pairedSet.has(i);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", {
          cx: x,
          cy: baseY,
          r: 25,
          fill: isSel ? "var(--cb-svg-amber-fill)" : isPaired ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isSel ? "var(--cb-svg-amber)" : isPaired ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": isSel ? 3.5 : 2.2,
        });
        ctx.shape(g, "text", { x, y: baseY + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 800 }, `${b}${i + 1}`);
        H.makeClickable(
          g,
          () => {
            // If already paired, remove that bond
            const existing = pairs.findIndex(([u, v]) => u === i || v === i);
            if (existing >= 0) {
              pairs.splice(existing, 1);
              picked = null;
              msg = "Unpaired bond!";
              ctx.sfx.pop();
              render();
              return;
            }
            if (picked === null) {
              picked = i;
              msg = `Selected ${b}${i + 1} — pick complement!`;
              ctx.sfx.pop();
            } else if (picked === i) {
              picked = null;
              msg = "";
            } else {
              const a = Math.min(picked, i);
              const c = Math.max(picked, i);
              if (!isComp(bases[a], bases[c])) {
                msg = `${bases[a]} cannot bond with ${bases[c]}! (Only A–U, G–C)`;
                ctx.sfx.whoosh();
              } else if (pairs.some(([u, v]) => crosses(a, c, u, v))) {
                msg = "Crossing pseudoknot! RNA arcs must nest cleanly.";
                ctx.sfx.whoosh();
              } else {
                pairs.push([a, c]);
                msg = `Bonded ${bases[a]}${a + 1}–${bases[c]}${c + 1}!`;
                ctx.sfx.win();
              }
              picked = null;
            }
            render();
          },
          `Select RNA base ${b}${i + 1}`,
          isSel,
        );
      });

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 348, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: msg.includes("Crossing") || msg.includes("cannot") ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)" },
        msg || `Noncrossing Bonds: ${pairs.length} / 3 (Catalan C₃ = 5 nested matchings)`,
      );

      H.addReadout(ctx, [
        ["Paired Bonds", `${pairs.length} / 3`],
        ["Noncrossing", `Catalan C₃ = 5`],
      ]);
      ctx.status(msg || `RNA paired ${pairs.length}/3 noncrossing bonds`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Nested Fold (3 pairs)", () => {
        pairs = [[0, 5], [1, 2], [3, 4]];
        picked = null;
        msg = "3-pair nested Catalan fold!";
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("↺ Unfold All", () => {
        pairs = [];
        picked = null;
        msg = "";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 8. Extra (HS): Arrow's Impossibility & Condorcet Voting Paradox
  function mountArrowsVotingParadox(ctx) {
    const H = helpers();
    let v1 = 3; // A > B > C
    let v2 = 3; // B > C > A
    let v3 = 3; // C > A > B

    const svg = ctx.svg("Arrows impossibility and Condorcet voting cycle", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const ab = v1 + v3 - v2; // A beats B if > 0
      const bc = v1 + v2 - v3; // B beats C if > 0
      const ca = v2 + v3 - v1; // C beats A if > 0
      const hasCycle = (ab > 0 && bc > 0 && ca > 0) || (ab < 0 && bc < 0 && ca < 0);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: hasCycle ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Tap Voter Blocs to Test Condorcet Majority Cycles");

      const blocs = [
        { lbl: "Bloc 1", pref: "A ≻ B ≻ C", count: v1, inc: () => (v1 = (v1 % 5) + 1), x: 52 },
        { lbl: "Bloc 2", pref: "B ≻ C ≻ A", count: v2, inc: () => (v2 = (v2 % 5) + 1), x: 234 },
        { lbl: "Bloc 3", pref: "C ≻ A ≻ B", count: v3, inc: () => (v3 = (v3 % 5) + 1), x: 416 },
      ];
      blocs.forEach((b) => {
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", { x: b.x, y: 66, width: 172, height: 84, rx: 16, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2 });
        ctx.shape(g, "text", { x: b.x + 86, y: 94, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `${b.lbl}: ${b.count} voters`);
        ctx.shape(g, "text", { x: b.x + 86, y: 122, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-blue-ink)" }, b.pref);
        ctx.shape(g, "text", { x: b.x + 86, y: 141, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Tap to change count");
        H.makeClickable(
          g,
          () => {
            b.inc();
            ctx.sfx.pop();
            render();
          },
          `Change ${b.lbl} voter count`,
        );
      });

      // Condorcet Triangle
      const pts = { A: [320, 192], B: [220, 314], C: [420, 314] };
      const duels = [
        [pts.A, pts.B, ab >= 0 ? `A ≻ B (${v1 + v3}:${v2})` : `B ≻ A (${v2}:${v1 + v3})`],
        [pts.B, pts.C, bc >= 0 ? `B ≻ C (${v1 + v2}:${v3})` : `C ≻ B (${v3}:${v1 + v2})`],
        [pts.C, pts.A, ca >= 0 ? `C ≻ A (${v2 + v3}:${v1})` : `A ≻ C (${v1}:${v2 + v3})`],
      ];
      duels.forEach(([p1, p2, txt]) => {
        ctx.shape(layer, "line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: hasCycle ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)", "stroke-width": 4 });
        C.callout(ctx, layer, (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, txt, { fontSize: 11.5 });
      });
      Object.entries(pts).forEach(([k, [x, y]]) => {
        ctx.shape(layer, "circle", { cx: x, cy: y, r: 22, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 2.6 });
        ctx.shape(layer, "text", { x, y: y + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, k);
      });

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 368, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: hasCycle ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)" },
        hasCycle ? "⚠ Condorcet Cycle! Majority preference is NOT transitive!" : "✓ Transitive winner exists under this vote split!",
      );

      H.addReadout(ctx, [
        ["Total Voters", `${v1 + v2 + v3}`],
        ["Condorcet Cycle?", hasCycle ? "Yes (A≻B≻C≻A)" : "No", hasCycle ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)"],
      ]);
      ctx.status(hasCycle ? "Condorcet cycle A≻B≻C≻A triggered!" : "Transitive pairwise ranking!", hasCycle ? "warn" : "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("⚡ Balanced Paradox (3,3,3)", () => {
        v1 = 3;
        v2 = 3;
        v3 = 3;
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-amber" }),
      ctx.btn("✓ Clear Winner (5,2,2)", () => {
        v1 = 5;
        v2 = 2;
        v3 = 2;
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
    ]);

    render();
  }

  // 9. Extra (UG): Optimal Kidney Exchange Matching
  function mountKidneyExchangeMatching(ctx) {
    const H = helpers();
    // 5 incompatible pairs P₁..P₅ with 3 directed exchange cycles:
    // c12: 2-cycle (P₁↔P₂, size 2), c23: competing 2-cycle (P₂↔P₃, size 2), c345: 3-cycle (P₃→P₄→P₅→P₃, size 3)
    const cycleDefs = [
      { id: "c12", label: "(1,2)", edges: [[0, 1], [1, 0]], verts: [0, 1], badge: [170, 94] },
      { id: "c23", label: "(2,3)", edges: [[1, 2], [2, 1]], verts: [1, 2], badge: [286, 86] },
      { id: "c345", label: "(3,4,5)", edges: [[2, 3], [3, 4], [4, 2]], verts: [2, 3, 4], badge: [344, 214] },
    ];
    let activeCycles = new Set(["c12", "c345"]);

    const svg = ctx.svg("Optimal kidney exchange cycle packing", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    const pts = [
      [104, 152],
      [226, 152],
      [348, 102],
      [406, 242],
      [264, 294],
    ];
    const labels = ["P₁", "P₂", "P₃", "P₄", "P₅"];

    let presetGroup = null;
    function syncChipFromCycles() {
      if (!presetGroup) return;
      if (activeCycles.has("c12") && activeCycles.has("c345")) presetGroup.setValue("optimal");
      else if (activeCycles.has("c23")) presetGroup.setValue("greedy");
      else if (activeCycles.has("c12") && !activeCycles.has("c345")) presetGroup.setValue("two-only");
      else presetGroup.setValue("");
    }

    function toggleCycle(cid) {
      if (activeCycles.has(cid)) {
        activeCycles.delete(cid);
        ctx.sfx.pop();
      } else {
        // Enforce vertex-disjointness by removing any overlapping cycle
        const targetVerts = new Set(cycleDefs.find((c) => c.id === cid).verts);
        for (const other of cycleDefs) {
          if (other.id !== cid && activeCycles.has(other.id) && other.verts.some((v) => targetVerts.has(v))) {
            activeCycles.delete(other.id);
          }
        }
        activeCycles.add(cid);
        const total = cycleDefs.filter((c) => activeCycles.has(c.id)).reduce((s, c) => s + c.verts.length, 0);
        if (total === 5) ctx.sfx.win();
        else ctx.sfx.chime();
      }
      syncChipFromCycles();
      render();
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 228, y: 44, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Tap Cycles on the Graph to Pack Disjoint Exchanges");

      const activeEdges = new Set();
      const matchedVerts = new Set();
      for (const cyc of cycleDefs) {
        if (!activeCycles.has(cyc.id)) continue;
        cyc.edges.forEach(([u, v]) => activeEdges.add(`${u}-${v}`));
        cyc.verts.forEach((v) => matchedVerts.add(v));
      }
      const saved = matchedVerts.size;

      // Render each cycle as a directly clickable group
      for (const cyc of cycleDefs) {
        const on = activeCycles.has(cyc.id);
        const cg = ctx.shape(layer, "g", { class: "cb-clickable" });
        for (const [u, v] of cyc.edges) {
          const mx = (pts[u][0] + pts[v][0]) / 2 + (u < v ? -10 : 10);
          const my = (pts[u][1] + pts[v][1]) / 2 + (u < v ? -12 : 12);
          const d = `M ${pts[u][0]} ${pts[u][1]} Q ${mx} ${my} ${pts[v][0]} ${pts[v][1]}`;
          ctx.shape(cg, "path", {
            d,
            fill: "none",
            stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
            "stroke-width": on ? 4.8 : 2.2,
            "stroke-dasharray": on ? null : "5 4",
          });
          ctx.shape(cg, "path", { d, fill: "none", stroke: "transparent", "stroke-width": 20 });
        }
        // Clickable cycle pill badge right inside the cycle
        ctx.shape(cg, "rect", {
          x: cyc.badge[0] - 28,
          y: cyc.badge[1] - 13,
          width: 56,
          height: 26,
          rx: 10,
          fill: on ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": on ? 2.2 : 1.4,
        });
        ctx.shape(
          cg,
          "text",
          { x: cyc.badge[0], y: cyc.badge[1] + 4.5, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: on ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-muted)" },
          cyc.label,
        );
        H.makeClickable(cg, () => toggleCycle(cyc.id), `Toggle exchange cycle ${cyc.label}`, on);
      }

      pts.forEach(([x, y], i) => {
        const ok = matchedVerts.has(i);
        ctx.shape(layer, "circle", { cx: x, cy: y, r: 24, fill: ok ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: ok ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)", "stroke-width": 2.6 });
        ctx.shape(layer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, labels[i]);
      });

      const cycleDesc = cycleDefs.filter((c) => activeCycles.has(c.id)).map((c) => c.label).join(" + ") || "None";

      ctx.shape(layer, "rect", { x: 440, y: 48, width: 164, height: 298, rx: 18, fill: saved === 5 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-amber-fill)", stroke: saved === 5 ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 522, y: 82, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Cycle Packing");
      ctx.shape(layer, "text", { x: 522, y: 128, "text-anchor": "middle", "font-size": 22, "font-weight": 800 }, `${saved} / 5 Saved`);
      ctx.shape(layer, "text", { x: 522, y: 174, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, saved === 5 ? "2-cycle + 3-cycle" : activeCycles.has("c23") ? "P₂↔P₃ blocks P₁!" : activeCycles.has("c345") ? "Only 3-cycle active" : activeCycles.has("c12") ? "Only P₁↔P₂ active" : "Tap cycles to match");
      ctx.shape(layer, "text", { x: 522, y: 234, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Alvin Roth Nobel 2012:");
      ctx.shape(layer, "text", { x: 522, y: 256, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "3-way cycles save lives");
      ctx.shape(layer, "text", { x: 522, y: 278, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "where 2-way swaps fail!");

      H.addReadout(ctx, [
        ["Transplants", `${saved} / 5 patients`, saved === 5 ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)"],
        ["Cycles Used", cycleDesc],
      ]);
      ctx.status(saved === 5 ? "🌟 Optimal 5/5 transplants via 2-cycle + 3-cycle!" : `Matched ${saved}/5 — tap cycles on graph!`, saved === 5 ? "good" : "warn");
    }

    presetGroup = ctx.chipGroup(
      [
        { value: "greedy", label: "⚠ Greedy (2)" },
        { value: "two-only", label: "2-Way Only (2)" },
        { value: "optimal", label: "🌟 2+3 Cycles (5)" },
      ],
      "optimal",
      (v) => {
        if (v === "optimal") {
          activeCycles = new Set(["c12", "c345"]);
          ctx.sfx.win();
        } else if (v === "two-only") {
          activeCycles = new Set(["c12"]);
        } else {
          activeCycles = new Set(["c23"]);
        }
        render();
      },
    );
    H.ctrlRow(ctx, [presetGroup]);

    render();
  }

  const chapters = [
    {
      id: "extra-dna-debruijn-assembly",
      tier: "ug",
      isExtra: true,
      icon: "🧬",
      title: "DNA k-mer de Bruijn Assembly",
      prompt: "Step an Eulerian path across overlapping 3-mers to assemble the full DNA strand!",
      speech: {
        en: "Bioinformatics turns short DNA reads into edges of a de Bruijn graph so an Eulerian walk reconstructs the genome!",
        fr: "La bioinformatique transforme les lectures d'ADN en arêtes d'un graphe de de Bruijn pour assembler le génome par un chemin eulérien !",
        zh: "生物信息学把短 DNA 片段变成德布鲁因图的边，用欧拉路径高效拼接出完整基因组！",
        yue: "生物資訊學將短 DNA 片段變成 de Bruijn 圖嘅邊，用歐拉路徑砌返完整基因組！",
      },
      biggerIdea: {
        summary: "Finding a Hamiltonian path through reads is NP-complete, whereas making reads the EDGES between (k−1)-mer nodes reduces assembly to linear-time Eulerian traversal!",
        formula: "Eulerian path in de Bruijn graph G_{k−1} ⇒ assembled genome",
        note: "Step through ATG → TGG → GGC → GCG → CGT to assemble ATGGCGT.",
      },
      mount: (ctx) => mountDnaDebruijnAssembly(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-rubiks-burnside-count",
      tier: "ug",
      isExtra: true,
      icon: "🧊",
      title: "Rubik's Cube & Burnside Count",
      prompt: "Spin symmetry transformations of a 2×2 face to average fixed colorings via Burnside's Lemma!",
      speech: {
        en: "Count how many 2×2 face patterns stay identical under each rotation and divide by four to find distinct cube faces!",
        fr: "Compte les motifs invariants par chaque rotation du cube et divise par quatre grâce au lemme de Burnside !",
        zh: "计算每种旋转对称下保持不变的魔方贴纸图案数，除以旋转次数就得到本质不同的魔方面！",
        yue: "計下每種旋轉對稱下唔變嘅魔術方塊圖案數，再除返對稱數就得出唔同嘅面！",
      },
      biggerIdea: {
        summary: "Group theory counts both Rubik's Cube's 4.3×10¹⁹ states (wreath products of S₈ and S₁₂) and rotation-equivalent colorings via Burnside's orbit-counting lemma.",
        formula: "|X / C₄| = ¼ (k⁴ + k + k² + k)",
        note: "Notice (16 + 2 + 4 + 2)/4 = 6 distinct 2-color faces!",
      },
      mount: (ctx) => mountRubiksBurnsideCount(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-ising-dimer-tilings",
      tier: "phd",
      isExtra: true,
      icon: "🧲",
      title: "Ising Spins & Dimer Tilings",
      prompt: "Flip lattice spins to compute Boltzmann energy H = −J ∑ sᵢsⱼ and thermal weight!",
      speech: {
        en: "Aligning neighboring magnetic spins lowers Ising energy, while counting exact partition sums links statistical physics to Pfaffian determinants!",
        fr: "Aligner les spins voisins abaisse l'énergie d'Ising et relie la physique statistique au comptage combinatoire des dimères !",
        zh: "相邻磁自旋同向排列会降低伊辛能量，而配分函数求和把统计物理与二聚体计数紧密相连！",
        yue: "相鄰自旋同向會降低 Ising 能量，配分函數求和將統計物理同骨牌計數緊密連埋！",
      },
      biggerIdea: {
        summary: "Kasteleyn's theorem maps 2D Ising spin configurations and domino dimer coverings onto weighted Pfaffians—an exact miracle of algebraic combinatorics.",
        formula: "Z(β) = ∑_σ exp(−β H(σ)),   H(σ) = −∑_{⟨i,j⟩} σᵢ σⱼ",
        note: "Compare the aligned ground state (H = −12) against the frustrated checkerboard (H = +12).",
      },
      mount: (ctx) => mountIsingDimerTilings(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-latin-square-sudoku",
      tier: "7-12",
      isExtra: true,
      icon: "🔢",
      title: "Latin Squares & Orthogonal Pairs",
      prompt: "Tap cells to finish the 3×3 number-and-letter grid so every pair appears once!",
      speech: {
        en: "In a Latin square every row and column holds each symbol once—and two orthogonal squares make every combined pair appear once!",
        fr: "Dans un carré latin chaque symbole apparaît une fois par ligne et colonne, et deux carrés orthogonaux forment toutes les paires !",
        zh: "拉丁方阵要求每行每列都恰好包含每个符号一次，正交拉丁方则让全部配对组合各出现一次！",
        yue: "拉丁方陣要求每行每列都有齊每個符號一次，正交拉丁方更加令全部配對各出現一次！",
      },
      biggerIdea: {
        summary: "Euler's 36-officers puzzle asked for 6×6 orthogonal Latin squares (impossible, proved by Tarry 1901; Bose-Shrikhande-Parker disproved Euler's conjecture for all other n ≥ 10!).",
        formula: "n×n MOLS pair ⇒ all n² pairs (i, X) occur once",
        note: "Graeco-Latin orthogonal pairs pair digits 1..3 with letters A..C. Fix the bottom-right entry from 1 to 2 to make all 9 pairs 1A..3C distinct!",
      },
      mount: (ctx) => mountLatinSquareSudoku(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-network-coding-butterfly",
      tier: "ms",
      isExtra: true,
      icon: "🦋",
      title: "Network Coding Butterfly Graph",
      prompt: "Toggle XOR coding at the bottleneck edge so BOTH receivers recover both packets a and b!",
      speech: {
        en: "Instead of merely forwarding one packet across a bottleneck, XORing two packets lets both receivers decode both messages simultaneously!",
        fr: "En combinant deux paquets par XOR sur le goulot d'étranglement, les deux récepteurs décodent simultanément les deux messages !",
        zh: "在网络瓶颈处发送两个数据包的异或和而不是只转发其一，能让两个接收端同时解出全部信息！",
        yue: "喺網絡瓶頸傳送兩個數據包嘅異或和，可以令兩個接收端同時解返晒兩份訊息！",
      },
      biggerIdea: {
        summary: "Ahlswede-Cai-Li-Yeung (2000) proved that linear combinations at intermediate routers achieve the max-flow min-cut capacity for multicast—beating store-and-forward routing!",
        formula: "Bottleneck sends a ⊕ b  ⇒  T₁ gets b = a ⊕ (a⊕b),  T₂ gets a = b ⊕ (a⊕b)",
        note: "Switch between XOR Network Coding and Plain Routing to see Sink 1 starve.",
      },
      mount: (ctx) => mountNetworkCodingButterfly(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-challenge-ramsey-k5",
      tier: "3-6",
      isExtra: true,
      icon: "⭐",
      title: "Challenge: Paint K₅ Safe!",
      prompt: "Paint all 10 star-and-pentagon lines Red or Blue without making a single-color triangle!",
      speech: {
        en: "Can you paint all ten lines red or blue so no three friends form an all-red or all-blue triangle?",
        fr: "Peux-tu colorier les dix traits en rouge ou bleu sans former aucun triangle d'une seule couleur ?",
        zh: "试着用红蓝两色涂满十条连线，做到完全没有同色三角形！",
        yue: "試下用紅藍兩色塗滿十條線，做到完全冇同色三角形！",
      },
      biggerIdea: {
        summary: "With 5 friends, painting the outer pentagon Red and the inner 5-pointed star Blue keeps every single triangle two-colored!",
        formula: "K₅ safe 2-coloring exists ⇒ R(3,3) > 5",
        note: "This symmetry turns K₅ into the largest complete graph that can dodge monochromatic triangles.",
      },
      mount: (ctx) => mountChallengeRamseyK5(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-rna-catalan-folding",
      tier: "hs",
      isExtra: true,
      icon: "🧬",
      title: "RNA Secondary Structure Folding",
      prompt: "Pair RNA bases A–U and G–C with noncrossing arcs to discover Catalan hairpin folds!",
      speech: {
        en: "Fold an RNA strand by pairing A with U and G with C without crossing arcs—every valid fold is a Catalan matching!",
        fr: "Replie le brin d'ARN en reliant A à U et G à C sans croiser les arcs : c'est un appariement de Catalan !",
        zh: "把 RNA 链上的 A-U 和 G-C 配对成互不交叉的弧线，每一种合法折叠都对应一个卡特兰匹配！",
        yue: "將 RNA 鏈上嘅 A-U 同 G-C 配對成唔相交嘅弧線，每種合法摺疊都係卡特蘭配對！",
      },
      biggerIdea: {
        summary: "Pseudoknot-free RNA secondary structures correspond to noncrossing matchings along a backbone—counted by Catalan and Motzkin numbers!",
        formula: "Noncrossing pair bonds on 2n bases = Cₙ = C(2n,n)/(n+1)",
        note: "Try creating a crossing pair to see why nested folds preserve planar structure.",
      },
      mount: (ctx) => mountRnaCatalanFolding(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-arrows-voting-paradox",
      tier: "hs",
      isExtra: true,
      icon: "🗳️",
      title: "Arrow's Voting & Condorcet Cycles",
      prompt: "Tap voter blocs to trigger a Condorcet rock-paper-scissors cycle A ≻ B ≻ C ≻ A!",
      speech: {
        en: "Even when every single voter ranks candidates logically, majority voting can loop in a rock-paper-scissors Condorcet cycle!",
        fr: "Même avec des électeurs cohérents, le vote majoritaire peut créer un cycle de Condorcet A bat B bat C bat A !",
        zh: "即使每位选民的排序完全合理，多数决投票依然可能陷入剪刀石头布式的孔多塞循环悖论！",
        yue: "就算每個選民嘅排序都合理，多數決投票一樣可能出現包剪揼式嘅孔多塞循環悖論！",
      },
      biggerIdea: {
        summary: "Arrow's Impossibility Theorem (1950) proves no ranked voting rule for ≥ 3 candidates can satisfy Unanimity, Independence of Irrelevant Alternatives (IIA), and Non-dictatorship simultaneously.",
        formula: "3,3,3 split ⇒ A≻B (6:3), B≻C (6:3), C≻A (6:3)",
        note: "Contrast the (3,3,3) paradox against (5,2,2) where A wins cleanly.",
      },
      mount: (ctx) => mountArrowsVotingParadox(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-kidney-exchange-matching",
      tier: "ug",
      isExtra: true,
      icon: "🏥",
      title: "Optimal Kidney Exchange Matching",
      prompt: "Select cycle packings on the donor graph to maximize patient transplants!",
      speech: {
        en: "Combinatorial optimization on directed compatibility graphs lets 2-way and 3-way kidney exchange cycles save more lives!",
        fr: "L'optimisation combinatoire par cycles de deux et trois paires maximise le nombre de greffes compatibles !",
        zh: "在有向配型图上寻找互不相交的二元和三元交换环，能挽救更多等待移植的病人！",
        yue: "喺配型有向圖入面搵出互不相交嘅二元同三元交換環，可以拯救更多病人！",
      },
      biggerIdea: {
        summary: "When patient-donor pairs are incompatible, directed exchange cycles unlock compatible kidneys. Allowing 3-cycles strictly increases maximum cardinality matching!",
        formula: "max ∑ |Cᵢ| subject to disjoint cycles, |Cᵢ| ≤ 3",
        note: "Compare Greedy 2-cycle (2 saved) against 2-cycle + 3-cycle (5 saved).",
      },
      mount: (ctx) => mountKidneyExchangeMatching(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("combinatorics", "u8-extra-applications", chapters);
})();
