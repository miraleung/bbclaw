/* Unit 5 (Master's): Young Tableaux, RSK, Schur, Matroids, Tutte, LLL, Szemerédi & Expanders. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp } = C;

  function helpers() {
    return window.ComboLab;
  }

  // 1. ms: Young Tableaux & Hook-Length Formula
  function mountYoungTableauxHooks(ctx) {
    const H = helpers();
    const shapes = {
      "3,2": [3, 2],
      "3,2,1": [3, 2, 1],
      "4,2": [4, 2],
    };
    let shapeKey = "3,2";
    let sel = [0, 0];

    const svg = ctx.svg("Young tableaux hook length formula", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function hookLength(part, r, c) {
      const arm = part[r] - 1 - c;
      let leg = 0;
      for (let rr = r + 1; rr < part.length; rr++) {
        if (part[rr] > c) leg++;
      }
      return 1 + arm + leg;
    }

    function render() {
      layer.replaceChildren();
      const part = shapes[shapeKey];
      const n = part.reduce((a, b) => a + b, 0);
      let prod = 1;
      for (let r = 0; r < part.length; r++) {
        for (let c = 0; c < part[r]; c++) prod *= hookLength(part, r, c);
      }
      const fLam = Math.round(H.fact(n) / prod);
      const selHook = hookLength(part, sel[0], sel[1]);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Ferrers Shape λ = (${part.join(", ")}) · Tap any box to trace its Hook!`);

      const cell = 64;
      const x0 = 64;
      const y0 = 76;

      for (let r = 0; r < part.length; r++) {
        for (let c = 0; c < part[r]; c++) {
          const h = hookLength(part, r, c);
          const isSel = r === sel[0] && c === sel[1];
          const inArm = r === sel[0] && c > sel[1];
          const inLeg = c === sel[1] && r > sel[0];
          const x = x0 + c * cell;
          const y = y0 + r * cell;
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x: x + 3,
            y: y + 3,
            width: cell - 6,
            height: cell - 6,
            rx: 12,
            fill: isSel ? "var(--cb-svg-amber-fill)" : inArm || inLeg ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
            stroke: isSel ? "var(--cb-svg-amber)" : inArm || inLeg ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
            "stroke-width": isSel || inArm || inLeg ? 2.6 : 1.5,
          });
          ctx.shape(g, "text", { x: x + cell / 2, y: y + cell / 2 + 7, "text-anchor": "middle", "font-size": 20, "font-weight": 800 }, String(h));
          H.makeClickable(
            g,
            () => {
              sel = [r, c];
              ctx.sfx.pop();
              render();
            },
            `Box (${r + 1},${c + 1}) hook length ${h}`,
            isSel,
          );
        }
      }

      // Hook L-arrow overlay
      const sx = x0 + sel[1] * cell + cell / 2;
      const sy = y0 + sel[0] * cell + cell / 2;
      const armEnd = x0 + (part[sel[0]] - 1) * cell + cell / 2;
      let legRow = sel[0];
      for (let rr = sel[0] + 1; rr < part.length; rr++) if (part[rr] > sel[1]) legRow = rr;
      const legEnd = y0 + legRow * cell + cell / 2;
      ctx.shape(layer, "line", { x1: sx, y1: sy, x2: armEnd, y2: sy, stroke: "var(--cb-svg-amber)", "stroke-width": 4, "pointer-events": "none", opacity: 0.55 });
      ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx, y2: legEnd, stroke: "var(--cb-svg-amber)", "stroke-width": 4, "pointer-events": "none", opacity: 0.55 });

      // Right formula card
      ctx.shape(layer, "rect", { x: 356, y: 74, width: 244, height: 274, rx: 18, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 478, y: 108, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, "Hook-Length Formula");
      ctx.shape(layer, "text", { x: 478, y: 144, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Box (${sel[0] + 1},${sel[1] + 1}): hook = ${selHook}`);
      ctx.shape(layer, "text", { x: 478, y: 180, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `n! = ${n}! = ${H.fact(n)}`);
      ctx.shape(layer, "text", { x: 478, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `∏ h(□) = ${prod}`);
      ctx.shape(layer, "text", { x: 478, y: 256, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `f^λ = ${fLam} SYT`);
      ctx.shape(layer, "text", { x: 478, y: 294, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Standard Young Tableaux");

      H.addReadout(ctx, [
        ["Shape λ", `(${part.join(",")})`],
        ["Selected Hook", `${selHook}`],
        ["f^λ = n! / ∏h", `${fLam}`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`Shape (${part.join(",")}) has f^λ = ${fLam} Standard Young Tableaux`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3,2", label: "λ=(3,2) [5]" },
          { value: "3,2,1", label: "λ=(3,2,1) [16]" },
          { value: "4,2", label: "λ=(4,2) [9]" },
        ],
        "3,2",
        (v) => {
          shapeKey = v;
          sel = [0, 0];
          render();
        },
      ),
    ]);

    render();
  }

  // 2. ms: Robinson-Schensted-Knuth (RSK) Insertion
  function mountRskCorrespondence(ctx) {
    const H = helpers();
    let word = [3, 1, 4, 2, 5];
    let step = 5;

    const svg = ctx.svg("RSK bumping correspondence", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function runRsk(prefix) {
      const P = [];
      const Q = [];
      prefix.forEach((val, idx) => {
        let x = val;
        let r = 0;
        while (r < P.length) {
          const row = P[r];
          const bumpIdx = row.findIndex((v) => v > x);
          if (bumpIdx === -1) {
            row.push(x);
            Q[r].push(idx + 1);
            x = null;
            break;
          } else {
            const bumped = row[bumpIdx];
            row[bumpIdx] = x;
            x = bumped;
            r++;
          }
        }
        if (x !== null) {
          P.push([x]);
          Q.push([idx + 1]);
        }
      });
      return { P, Q };
    }

    function drawTableau(title, T, ox, oy, fill, stroke) {
      ctx.shape(layer, "text", { x: ox + 90, y: oy - 12, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, title);
      T.forEach((row, r) => {
        row.forEach((val, c) => {
          const bx = ox + c * 46;
          const by = oy + r * 46;
          ctx.shape(layer, "rect", { x: bx, y: by, width: 42, height: 42, rx: 10, fill, stroke, "stroke-width": 2 });
          ctx.shape(layer, "text", { x: bx + 21, y: by + 27, "text-anchor": "middle", "font-size": 17, "font-weight": 800 }, String(val));
        });
      });
    }

    function render() {
      layer.replaceChildren();
      const prefix = word.slice(0, step);
      const { P, Q } = runRsk(prefix);
      const lisLen = P[0] ? P[0].length : 0;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Input permutation chips
      ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Input Word w = [${word.join(", ")}] (inserted ${step}/${word.length})`);
      word.forEach((val, i) => {
        const bx = 160 + i * 68;
        const done = i < step;
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: bx,
          y: 56,
          width: 54,
          height: 44,
          rx: 12,
          fill: done ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: done ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": 2,
        });
        ctx.shape(g, "text", { x: bx + 27, y: 84, "text-anchor": "middle", "font-size": 18, "font-weight": 800 }, String(val));
        H.makeClickable(
          g,
          () => {
            step = i + 1;
            ctx.sfx.pop();
            render();
          },
          `Insert up to position ${i + 1}`,
        );
      });

      drawTableau("Insertion Tableau P", P, 78, 152, "var(--cb-svg-mint-fill)", "var(--cb-svg-mint)");
      drawTableau("Recording Tableau Q", Q, 366, 152, "var(--cb-svg-blue-fill)", "var(--cb-svg-blue)");

      ctx.shape(layer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `Schensted's Theorem: Top row |P₁| = ${lisLen} = Longest Increasing Subsequence!`);

      H.addReadout(ctx, [
        ["Prefix", `[${prefix.join(", ")}]`],
        ["Shape λ", `(${P.map((r) => r.length).join(", ") || "∅"})`],
        ["LIS Length |P₁|", `${lisLen}`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`RSK inserted ${step}/${word.length} · LIS = ${lisLen}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Step +1", () => {
        step = step < word.length ? step + 1 : 1;
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("🎲 New Word", () => {
        word = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
        step = word.length;
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-sky" }),
    ]);

    render();
  }

  // 3. ms: Symmetric Functions & Schur Polynomials
  function mountSymmetricSchurPolynomials(ctx) {
    const H = helpers();
    // Shape (2,1) over {1,2,3} has 8 SSYTs: s_{(2,1)}(x1,x2,x3) = x1^2 x2 + x1^2 x3 + x1 x2^2 + 2 x1 x2 x3 + x1 x3^2 + x2^2 x3 + x2 x3^2
    let entries = [1, 1, 2]; // [row0c0, row0c1, row1c0]

    const svg = ctx.svg("Schur polynomials and SSYT", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function isValidSSYT(e) {
      return e[0] <= e[1] && e[0] < e[2];
    }

    function allSSYT21() {
      const res = [];
      for (let a = 1; a <= 3; a++) {
        for (let b = a; b <= 3; b++) {
          for (let c = a + 1; c <= 3; c++) res.push([a, b, c]);
        }
      }
      return res;
    }

    function monomialLabel(e) {
      const cnt = [0, 0, 0];
      for (const v of e) cnt[v - 1]++;
      return cnt.map((p, i) => (p === 0 ? "" : p === 1 ? `x${i + 1}` : `x${i + 1}²`)).filter(Boolean).join("·");
    }

    function render() {
      layer.replaceChildren();
      const valid = isValidSSYT(entries);
      const all = allSSYT21();

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Tap SSYT Boxes (Entries 1..3): Rows ≤ Weakly, Columns < Strictly!");

      const pos = [
        { x: 96, y: 92, label: "a" },
        { x: 184, y: 92, label: "b" },
        { x: 96, y: 180, label: "c" },
      ];
      pos.forEach((p, idx) => {
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: p.x,
          y: p.y,
          width: 78,
          height: 78,
          rx: 16,
          fill: valid ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-coral-fill)",
          stroke: valid ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)",
          "stroke-width": 2.8,
        });
        ctx.shape(g, "text", { x: p.x + 39, y: p.y + 49, "text-anchor": "middle", "font-size": 30, "font-weight": 800 }, String(entries[idx]));
        H.makeClickable(
          g,
          () => {
            entries[idx] = (entries[idx] % 3) + 1;
            if (isValidSSYT(entries)) ctx.sfx.chime();
            else ctx.sfx.whoosh();
            render();
          },
          `Cycle box ${idx + 1}`,
        );
      });

      ctx.shape(
        layer,
        "text",
        { x: 178, y: 294, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: valid ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" },
        valid ? `✓ Term: ${monomialLabel(entries)}` : "✗ Needs a ≤ b and a < c!",
      );

      // Right Schur expansion s_{(2,1)}(1,1,1) = 8
      ctx.shape(layer, "rect", { x: 312, y: 68, width: 290, height: 288, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 457, y: 98, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-violet)" }, "All 8 SSYT for s_{(2,1)}(x₁, x₂, x₃)");

      all.forEach((t, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 326 + col * 134;
        const by = 114 + row * 54;
        const match = t[0] === entries[0] && t[1] === entries[1] && t[2] === entries[2];
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", { x: bx, y: by, width: 124, height: 42, rx: 10, fill: match ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)", stroke: match ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)", "stroke-width": match ? 2.4 : 1.3 });
        ctx.shape(g, "text", { x: bx + 62, y: by + 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `[${t.join(",")}] ${monomialLabel(t)}`);
        H.makeClickable(
          g,
          () => {
            entries = [...t];
            ctx.sfx.pop();
            render();
          },
          `Load SSYT ${t.join(",")}`,
        );
      });

      H.addReadout(ctx, [
        ["Tableau", `[${entries.join(",")}]`],
        ["Valid SSYT?", valid ? `Yes (${monomialLabel(entries)})` : "Invalid", valid ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["s_{(2,1)}(1,1,1)", "8 (symmetric!)"],
      ]);
      ctx.status(valid ? `Valid SSYT → ${monomialLabel(entries)}` : "Needs row a ≤ b and column a < c!", valid ? "good" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Load [1,2,3] (x₁x₂x₃)", () => {
        entries = [1, 2, 3];
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("Load [1,3,2] (x₁x₂x₃)", () => {
        entries = [1, 3, 2];
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-sky" }),
    ]);

    render();
  }

  // 4. ms: Matroids & Greedy Bases
  function mountMatroidsGreedyBases(ctx) {
    const H = helpers();
    const nodes = [
      { id: 0, x: 112, y: 100 },
      { id: 1, x: 312, y: 100 },
      { id: 2, x: 312, y: 280 },
      { id: 3, x: 112, y: 280 },
    ];
    const edges = [
      { id: 0, u: 0, v: 1, w: 9 },
      { id: 1, u: 1, v: 2, w: 8 },
      { id: 2, u: 2, v: 3, w: 6 },
      { id: 3, u: 3, v: 0, w: 5 },
      { id: 4, u: 0, v: 2, w: 7 },
    ];
    let picked = new Set([0, 1]);

    const svg = ctx.svg("Graphic matroid and greedy basis", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function hasCycle(edgeSet) {
      const parent = [0, 1, 2, 3];
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      for (const eid of edgeSet) {
        const e = edges[eid];
        const ru = find(e.u);
        const rv = find(e.v);
        if (ru === rv) return true;
        parent[ru] = rv;
      }
      return false;
    }

    function runGreedy() {
      picked.clear();
      const sorted = [...edges].sort((a, b) => b.w - a.w);
      for (const e of sorted) {
        const next = new Set(picked);
        next.add(e.id);
        if (!hasCycle(next)) picked.add(e.id);
      }
    }

    function render() {
      layer.replaceChildren();
      const indep = !hasCycle(picked);
      const isBasis = indep && picked.size === 3;
      const weight = [...picked].reduce((s, id) => s + edges[id].w, 0);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      for (const e of edges) {
        const on = picked.has(e.id);
        const [x1, y1] = [nodes[e.u].x, nodes[e.u].y];
        const [x2, y2] = [nodes[e.v].x, nodes[e.v].y];
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "line", {
          x1,
          y1,
          x2,
          y2,
          stroke: on ? (indep ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)") : "var(--cb-svg-grid)",
          "stroke-width": on ? 6 : 3,
          "stroke-dasharray": on ? null : "5 4",
        });
        ctx.shape(g, "line", { x1, y1, x2, y2, stroke: "transparent", "stroke-width": 20 });
        const mx = (x1 + x2) / 2 + (e.id === 4 ? -18 : 0);
        const my = (y1 + y2) / 2 + (e.id === 4 ? -18 : 0);
        ctx.shape(g, "circle", { cx: mx, cy: my, r: 15, fill: on ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)", stroke: "var(--cb-svg-amber)", "stroke-width": 2 });
        ctx.shape(g, "text", { x: mx, y: my + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `w=${e.w}`);
        H.makeClickable(
          g,
          () => {
            if (picked.has(e.id)) picked.delete(e.id);
            else picked.add(e.id);
            if (!hasCycle(picked) && picked.size === 3) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          },
          `Toggle edge weight ${e.w}`,
          on,
        );
      }

      nodes.forEach((nd, i) => {
        ctx.shape(layer, "circle", { cx: nd.x, cy: nd.y, r: 20, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: nd.x, y: nd.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `v${i + 1}`);
      });

      ctx.shape(layer, "rect", { x: 380, y: 44, width: 222, height: 306, rx: 18, fill: isBasis ? "var(--cb-svg-mint-fill)" : !indep ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-panel-soft)", stroke: isBasis ? "var(--cb-svg-mint)" : !indep ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 491, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Graphic Matroid M(G)");
      ctx.shape(layer, "text", { x: 491, y: 114, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Rank r(M) = 3 | Selected: ${picked.size}`);
      ctx.shape(layer, "text", { x: 491, y: 148, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: indep ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, indep ? "✓ Independent (Acyclic)" : "✗ Cycle! Dependent Set");
      ctx.shape(layer, "text", { x: 491, y: 196, "text-anchor": "middle", "font-size": 18, "font-weight": 800 }, `Weight = ${weight} (max 24)`);
      ctx.shape(layer, "text", { x: 491, y: 244, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Rado-Edmonds Theorem:");
      ctx.shape(layer, "text", { x: 491, y: 266, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Greedy finds max basis");
      ctx.shape(layer, "text", { x: 491, y: 288, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "iff 𝓘 is a Matroid!");

      H.addReadout(ctx, [
        ["Independent?", indep ? "Yes (Forest)" : "No (Cycle)", indep ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Total Weight", `${weight} / 24`],
        ["Basis Size", `${picked.size} / 3`],
      ]);
      ctx.status(isBasis && weight === 24 ? "🌟 Greedy Max-Weight Matroid Basis (24)!" : indep ? `Acyclic set weight ${weight}` : "Cycle formed — not independent!", isBasis && weight === 24 ? "good" : indep ? "" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.btn("⚡ Run Greedy Basis", () => {
        runGreedy();
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("↺ Clear Edges", () => {
        picked.clear();
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 5. ms: Tutte Polynomial & Spanning Trees
  function mountTuttePolynomialTrees(ctx) {
    const H = helpers();
    let mode = "orig"; // "orig" G | "del" G-e | "con" G/e
    let graphType = "c3"; // "c3" triangle | "diamond" K4-e

    const svg = ctx.svg("Tutte polynomial deletion contraction", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function info() {
      if (graphType === "c3") {
        // C3: T(x,y) = x^2 + x + y => T(1,1)=3 trees, T(2,1)=7 forests, T(2,0)=6 acyclic orientations
        // G-e = P3: T = x^2 => (1,1)=1, (2,1)=4, (2,0)=4
        // G/e = C2 (2-cycle): T = x + y => (1,1)=2, (2,1)=3, (2,0)=2
        if (mode === "orig") return { label: "Triangle C₃", poly: "x² + x + y", trees: 3, forests: 7, acyclic: 6 };
        if (mode === "del") return { label: "Deleted G−e (P₃)", poly: "x²", trees: 1, forests: 4, acyclic: 4 };
        return { label: "Contracted G/e (C₂)", poly: "x + y", trees: 2, forests: 3, acyclic: 2 };
      }
      // Diamond K4-e: T(x,y) = x^3 + 2x^2 + x + y^2 + y + 2xy => T(1,1)=8 trees, T(2,1)=22 forests, T(2,0)=18
      // G-e = C4 + chord? Wait: deleting middle chord of diamond gives C4 (x^3+x^2+x+y), contracting middle chord gives two C2's sharing a vertex (x+y)^2!
      if (mode === "orig") return { label: "Diamond (K₄−e)", poly: "x³+2x²+x+2xy+y²+y", trees: 8, forests: 22, acyclic: 18 };
      if (mode === "del") return { label: "Deleted G−e (C₄)", poly: "x³ + x² + x + y", trees: 4, forests: 15, acyclic: 14 };
      return { label: "Contracted G/e (C₂∨C₂)", poly: "(x + y)² = x²+2xy+y²", trees: 4, forests: 9, acyclic: 4 };
    }

    function render() {
      layer.replaceChildren();
      const d = info();

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Draw graph on left
      const cx = 196;
      const cy = 194;
      if (graphType === "c3") {
        const pts = [[196, 86], [104, 268], [288, 268]];
        if (mode === "con") {
          ctx.shape(layer, "path", { d: "M 136 164 Q 196 92 256 164", fill: "none", stroke: "var(--cb-svg-mint)", "stroke-width": 4 });
          ctx.shape(layer, "path", { d: "M 136 164 Q 196 236 256 164", fill: "none", stroke: "var(--cb-svg-blue)", "stroke-width": 4 });
          ctx.shape(layer, "circle", { cx: 136, cy: 164, r: 22, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 2.6 });
          ctx.shape(layer, "circle", { cx: 256, cy: 164, r: 22, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 2.6 });
          ctx.shape(layer, "text", { x: 136, y: 170, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "u=v");
          ctx.shape(layer, "text", { x: 256, y: 170, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "w");
        } else {
          ctx.shape(layer, "line", { x1: pts[0][0], y1: pts[0][1], x2: pts[1][0], y2: pts[1][1], stroke: "var(--cb-svg-mint)", "stroke-width": 4 });
          ctx.shape(layer, "line", { x1: pts[0][0], y1: pts[0][1], x2: pts[2][0], y2: pts[2][1], stroke: "var(--cb-svg-mint)", "stroke-width": 4 });
          if (mode === "orig") {
            ctx.shape(layer, "line", { x1: pts[1][0], y1: pts[1][1], x2: pts[2][0], y2: pts[2][1], stroke: "var(--cb-svg-coral)", "stroke-width": 5 });
            ctx.shape(layer, "text", { x: 196, y: 288, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-coral)" }, "edge e");
          }
          pts.forEach(([x, y], i) => {
            ctx.shape(layer, "circle", { cx: x, cy: y, r: 20, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
            ctx.shape(layer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, ["w", "u", "v"][i]);
          });
        }
      } else {
        const pts = [[196, 84], [108, 194], [284, 194], [196, 304]];
        if (mode === "con") {
          ctx.shape(layer, "path", { d: "M 196 194 Q 126 114 196 94 Q 266 114 196 194", fill: "none", stroke: "var(--cb-svg-mint)", "stroke-width": 3.5 });
          ctx.shape(layer, "path", { d: "M 196 194 Q 126 274 196 294 Q 266 274 196 194", fill: "none", stroke: "var(--cb-svg-blue)", "stroke-width": 3.5 });
          ctx.shape(layer, "circle", { cx: 196, cy: 94, r: 18, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
          ctx.shape(layer, "circle", { cx: 196, cy: 194, r: 22, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 2.6 });
          ctx.shape(layer, "circle", { cx: 196, cy: 294, r: 18, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
          ctx.shape(layer, "text", { x: 196, y: 199, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "u=v");
        } else {
          [[0, 1], [0, 2], [1, 3], [2, 3]].forEach(([a, b]) =>
            ctx.shape(layer, "line", { x1: pts[a][0], y1: pts[a][1], x2: pts[b][0], y2: pts[b][1], stroke: "var(--cb-svg-mint)", "stroke-width": 4 }),
          );
          if (mode === "orig") {
            ctx.shape(layer, "line", { x1: pts[1][0], y1: pts[1][1], x2: pts[2][0], y2: pts[2][1], stroke: "var(--cb-svg-coral)", "stroke-width": 5 });
            ctx.shape(layer, "text", { x: 196, y: 186, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-coral)" }, "chord e");
          }
          pts.forEach(([x, y], i) => {
            ctx.shape(layer, "circle", { cx: x, cy: y, r: 18, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
            ctx.shape(layer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `v${i + 1}`);
          });
        }
      }

      // Right Tutte evaluation card
      ctx.shape(layer, "rect", { x: 344, y: 42, width: 260, height: 312, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 474, y: 74, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, d.label);
      ctx.shape(layer, "text", { x: 474, y: 108, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `T(x,y) = ${d.poly}`);
      ctx.shape(layer, "text", { x: 474, y: 158, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `T(1,1) = ${d.trees} spanning trees`);
      ctx.shape(layer, "text", { x: 474, y: 196, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-blue-ink)" }, `T(2,1) = ${d.forests} forests`);
      ctx.shape(layer, "text", { x: 474, y: 234, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" }, `T(2,0) = ${d.acyclic} acyclic orientations`);
      ctx.shape(layer, "text", { x: 474, y: 294, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "T(G) = T(G−e) + T(G/e)");
      ctx.shape(layer, "text", { x: 474, y: 318, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, graphType === "c3" ? "3 = 1 + 2 trees!" : "8 = 4 + 4 trees!");

      H.addReadout(ctx, [
        ["Graph", d.label],
        ["Spanning Trees T(1,1)", `${d.trees}`, "var(--cb-svg-mint)"],
        ["T(2,0) Acyclic", `${d.acyclic}`],
      ]);
      ctx.status(`${d.label}: T(1,1)=${d.trees}, T(2,0)=${d.acyclic}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "c3", label: "Triangle C₃" },
          { value: "diamond", label: "Diamond K₄−e" },
        ],
        "c3",
        (v) => {
          graphType = v;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "orig", label: "Graph G" },
          { value: "del", label: "Delete G−e" },
          { value: "con", label: "Contract G/e" },
        ],
        "orig",
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 6. ms: Lovász Local Lemma Intuition
  function mountLovaszLocalLemma(ctx) {
    const H = helpers();
    let p = 0.08;
    let d = 2; // dependency degree
    const m = 18; // total events

    const svg = ctx.svg("Lovasz Local Lemma dependency threshold", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 64;
    const x1 = 334;
    const pHandle = ctx.handle(handleLayer, x0 + ((p - 0.01) / 0.24) * (x1 - x0), 312, {
      color: "var(--cb-svg-amber)",
      r: 13,
      hitR: 24,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag bad event probability p" },
      onDrag: {
        onMove: (px) => {
          p = clamp(0.01 + ((px - x0) / (x1 - x0)) * 0.24, 0.01, 0.25);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const lllVal = Math.E * p * (d + 1);
      const lllHolds = lllVal <= 1 + 1e-9;
      const unionSum = m * p;
      const pMax = 1 / (Math.E * (d + 1));

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Dependency graph on left (8 sample events in a ring, each connected to d neighbors)
      const cx = 198;
      const cy = 154;
      const R = 94;
      const pts = Array.from({ length: 8 }, (_, i) => {
        const a = (i * 2 * Math.PI) / 8 - Math.PI / 2;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      });
      for (let i = 0; i < 8; i++) {
        for (let step = 1; step <= Math.floor(d / 2) + (d % 2 === 1 && i < 4 ? 0 : 0); step++) {
          const j = (i + step) % 8;
          ctx.shape(layer, "line", { x1: pts[i][0], y1: pts[i][1], x2: pts[j][0], y2: pts[j][1], stroke: "var(--cb-svg-grid)", "stroke-width": 2.2 });
        }
        if (d % 2 === 1 && i < 4) {
          const j = (i + 4) % 8;
          ctx.shape(layer, "line", { x1: pts[i][0], y1: pts[i][1], x2: pts[j][0], y2: pts[j][1], stroke: "var(--cb-svg-grid)", "stroke-width": 2.2 });
        }
      }
      pts.forEach(([x, y], i) => {
        ctx.shape(layer, "circle", { cx: x, cy: y, r: 16, fill: i === 0 ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-blue-fill)", stroke: i === 0 ? "var(--cb-svg-amber)" : "var(--cb-svg-blue)", "stroke-width": 2.2 });
        ctx.shape(layer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `A${i + 1}`);
      });

      // p track
      ctx.shape(layer, "text", { x: 198, y: 282, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `p = ${H.fmt(p, 3)} (LLL bound ≤ ${H.fmt(pMax, 3)})`);
      ctx.shape(layer, "line", { x1: x0, y1: 312, x2: x1, y2: 312, stroke: "var(--cb-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      H.moveHandle(pHandle, x0 + ((p - 0.01) / 0.24) * (x1 - x0), 312);

      // Right comparison panel
      ctx.shape(layer, "rect", { x: 374, y: 42, width: 228, height: 312, rx: 18, fill: lllHolds ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-coral-fill)", stroke: lllHolds ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 488, y: 76, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Union vs LLL (m = ${m})`);
      ctx.shape(layer, "text", { x: 488, y: 122, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: unionSum < 1 ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, `Union ∑p = ${H.fmt(unionSum, 2)} ${unionSum < 1 ? "< 1" : "≥ 1 (Fails!)"}`);
      ctx.shape(layer, "text", { x: 488, y: 176, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `LLL e·p·(d+1) = ${H.fmt(lllVal, 2)}`);
      ctx.shape(layer, "text", { x: 488, y: 214, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: lllHolds ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, lllHolds ? "✓ ≤ 1 ⇒ P(avoid ALL) > 0!" : "✗ > 1 (Lower p or d)");
      ctx.shape(layer, "text", { x: 488, y: 274, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Union bound depends on m;");
      ctx.shape(layer, "text", { x: 488, y: 296, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "LLL depends ONLY on local d!");

      H.addReadout(ctx, [
        ["e·p·(d+1)", H.fmt(lllVal, 2), lllHolds ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Union m·p", H.fmt(unionSum, 2)],
        ["Degree d", `${d}`],
      ]);
      ctx.status(lllHolds ? `LLL holds: e·p·(d+1) = ${H.fmt(lllVal, 2)} ≤ 1!` : `LLL fails (${H.fmt(lllVal, 2)} > 1) — lower p or d`, lllHolds ? "good" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "d = 1" },
          { value: "2", label: "d = 2" },
          { value: "4", label: "d = 4" },
          { value: "6", label: "d = 6" },
        ],
        "2",
        (v) => {
          d = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 7. ms: Szemerédi Regularity & 3-APs
  function mountSzemerediRegularity3AP(ctx) {
    const H = helpers();
    let mode = "ap"; // "ap" (Van der Waerden 3-APs in {1..9}) | "reg" (bipartite density matrix)
    let colors = [0, 0, 1, 1, 0, 0, 1, 1, 0]; // W(2,3)=9! Try avoiding mono 3-AP in {1..9}!
    const mat = [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 0, 1, 0],
      [0, 1, 0, 1],
    ];

    const svg = ctx.svg("Szemeredi regularity and 3-APs", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function find3APs() {
      const aps = [];
      for (let a = 1; a <= 9; a++) {
        for (let d = 1; a + 2 * d <= 9; d++) {
          const c1 = colors[a - 1];
          const c2 = colors[a + d - 1];
          const c3 = colors[a + 2 * d - 1];
          if (c1 === c2 && c2 === c3) aps.push([a, a + d, a + 2 * d]);
        }
      }
      return aps;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      if (mode === "ap") {
        const aps = find3APs();
        const safe = aps.length === 0;
        ctx.shape(layer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Van der Waerden W(2,3) = 9: Color {1..9} Red/Blue to Dodge 3-APs!");

        for (let i = 0; i < 9; i++) {
          const bx = 46 + i * 62;
          const isRed = colors[i] === 0;
          const inAp = aps.some((t) => t.includes(i + 1));
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x: bx,
            y: 102,
            width: 52,
            height: 76,
            rx: 14,
            fill: isRed ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-blue-fill)",
            stroke: inAp ? "var(--cb-svg-amber)" : isRed ? "var(--cb-svg-coral)" : "var(--cb-svg-blue)",
            "stroke-width": inAp ? 3.5 : 2.2,
          });
          ctx.shape(g, "text", { x: bx + 26, y: 148, "text-anchor": "middle", "font-size": 22, "font-weight": 800 }, String(i + 1));
          H.makeClickable(
            g,
            () => {
              colors[i] = 1 - colors[i];
              ctx.sfx.pop();
              render();
            },
            `Flip color of ${i + 1}`,
          );
        }

        ctx.shape(layer, "rect", { x: 46, y: 222, width: 548, height: 128, rx: 18, fill: safe ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-coral-fill)", stroke: safe ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: 320, y: 262, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800 }, safe ? "Wait—check! Impossible on {1..9}!" : `Monochromatic 3-APs Found: ${aps.length}`);
        ctx.shape(layer, "text", { x: 320, y: 296, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, aps.slice(0, 4).map((a) => `(${a.join(",")})`).join("   ") || "None!");
        ctx.shape(layer, "text", { x: 320, y: 328, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Szemerédi's Theorem: dense sets ALWAYS hold arbitrarily long APs!");

        H.addReadout(ctx, [
          ["Range", "{1..9} (W(2,3)=9)"],
          ["Mono 3-APs", `${aps.length}`, aps.length === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ]);
        ctx.status(`Found ${aps.length} monochromatic 3-AP(s) in {1..9}`, aps.length === 0 ? "good" : "warn");
      } else {
        ctx.shape(layer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Bipartite Pair (A, B) ε-Regularity: Tap Cells to Toggle Edges");
        let sumAll = 0;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) sumAll += mat[r][c];
        const dAB = sumAll / 16;
        // Compute max discrepancy over 2x2 sub-blocks
        let maxDiff = 0;
        for (let r0 = 0; r0 < 3; r0++) {
          for (let c0 = 0; c0 < 3; c0++) {
            const sub = (mat[r0][c0] + mat[r0][c0 + 1] + mat[r0 + 1][c0] + mat[r0 + 1][c0 + 1]) / 4;
            maxDiff = Math.max(maxDiff, Math.abs(sub - dAB));
          }
        }

        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const x = 96 + c * 62;
            const y = 78 + r * 62;
            const on = mat[r][c] === 1;
            const g = ctx.shape(layer, "g", { class: "cb-clickable" });
            ctx.shape(g, "rect", { x, y, width: 56, height: 56, rx: 10, fill: on ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)", "stroke-width": 2 });
            ctx.shape(g, "text", { x: x + 28, y: y + 34, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, on ? "1" : "0");
            H.makeClickable(
              g,
              () => {
                mat[r][c] = 1 - mat[r][c];
                ctx.sfx.pop();
                render();
              },
              `Toggle bipartite edge (${r + 1},${c + 1})`,
            );
          }
        }

        ctx.shape(layer, "rect", { x: 374, y: 78, width: 224, height: 242, rx: 18, fill: maxDiff <= 0.15 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-amber-fill)", stroke: maxDiff <= 0.15 ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: 486, y: 120, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Global d(A,B) = ${H.fmt(dAB, 2)}`);
        ctx.shape(layer, "text", { x: 486, y: 162, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Max |d(X,Y)−d| = ${H.fmt(maxDiff, 2)}`);
        ctx.shape(layer, "text", { x: 486, y: 218, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, maxDiff <= 0.15 ? "✓ Quasi-random (ε ≤ 0.15)" : "Clumpy! High discrepancy");

        H.addReadout(ctx, [
          ["Edge Density d", H.fmt(dAB, 2)],
          ["Max Discrepancy ε", H.fmt(maxDiff, 2)],
        ]);
        ctx.status(`Density ${H.fmt(dAB, 2)} · Max block discrepancy ${H.fmt(maxDiff, 2)}`, maxDiff <= 0.15 ? "good" : "warn");
      }
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "ap", label: "3-AP Coloring" },
          { value: "reg", label: "ε-Regular Pair" },
        ],
        "ap",
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 8. ms: Expander Graphs & Spectral Gap
  function mountExpanderSpectralGap(ctx) {
    const H = helpers();
    let graphKind = "expander"; // "cycle" (C6, d=2, gap=1.0) | "expander" (K3,3 d=3, gap=3.0) | "k6" (K6 d=5, gap=6.0)
    let prob = [1, 0, 0, 0, 0, 0];
    let walkSteps = 0;

    const svg = ctx.svg("Expander graph spectral gap and random walk mixing", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function adjOf(kind) {
      if (kind === "cycle") return [[1, 5], [0, 2], [1, 3], [2, 4], [3, 5], [4, 0]];
      if (kind === "expander") return [[1, 3, 5], [0, 2, 4], [1, 3, 5], [0, 2, 4], [1, 3, 5], [0, 2, 4]]; // K3,3 + wait: 3-regular expander! Actually K_{3,3} has λ₂=0 (bipartite has -3, lazy gap = 3/2)! Better: Prism graph Y_3 (3-regular, non-bipartite, λ = {3, 1, 1, 0, -2, -2} -> λ₂=1, gap = 2!)
      return [[1, 2, 3, 4, 5], [0, 2, 3, 4, 5], [0, 1, 3, 4, 5], [0, 1, 2, 4, 5], [0, 1, 2, 3, 5], [0, 1, 2, 3, 4]];
    }

    function specInfo(kind) {
      if (kind === "cycle") return { title: "6-Cycle C₆ (Slow)", d: 2, lam2: 1, gap: 1, adj: [[1, 5], [0, 2], [1, 3], [2, 4], [3, 5], [4, 0]] };
      if (kind === "expander") {
        // Triangular prism: two triangles (0,1,2) and (3,4,5) linked 0-3, 1-4, 2-5
        return { title: "Prism Expander (Fast)", d: 3, lam2: 1, gap: 2, adj: [[1, 2, 3], [0, 2, 4], [0, 1, 5], [0, 4, 5], [1, 3, 5], [2, 3, 4]] };
      }
      return { title: "Complete K₆ (Instant)", d: 5, lam2: -1, gap: 6, adj: adjOf("k6") };
    }

    function stepWalk() {
      const { adj, d } = specInfo(graphKind);
      const next = Array(6).fill(0);
      for (let u = 0; u < 6; u++) {
        next[u] += 0.5 * prob[u];
        for (const v of adj[u]) next[v] += (0.5 / d) * prob[u];
      }
      prob = next;
      walkSteps++;
    }

    function resetWalk() {
      prob = [1, 0, 0, 0, 0, 0];
      walkSteps = 0;
    }

    function render() {
      layer.replaceChildren();
      const info = specInfo(graphKind);
      const tvDist = 0.5 * prob.reduce((s, p) => s + Math.abs(p - 1 / 6), 0);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const cx = 200;
      const cy = 200;
      const R = 128;
      const pts = Array.from({ length: 6 }, (_, i) => {
        const ang = (i * 2 * Math.PI) / 6 - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      for (let u = 0; u < 6; u++) {
        for (const v of info.adj[u]) {
          if (u < v) ctx.shape(layer, "line", { x1: pts[u][0], y1: pts[u][1], x2: pts[v][0], y2: pts[v][1], stroke: "var(--cb-svg-grid)", "stroke-width": 2.6 });
        }
      }

      pts.forEach(([x, y], i) => {
        const p = prob[i];
        const r = 16 + p * 22;
        ctx.shape(layer, "circle", { cx: x, cy: y, r, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x, y: y + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `${Math.round(p * 100)}%`);
      });

      ctx.shape(layer, "rect", { x: 370, y: 44, width: 232, height: 306, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 486, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, info.title);
      ctx.shape(layer, "text", { x: 486, y: 120, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Degree d = λ₁ = ${info.d}`);
      ctx.shape(layer, "text", { x: 486, y: 148, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Second eigenvalue λ₂ = ${info.lam2}`);
      ctx.shape(layer, "text", { x: 486, y: 188, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `Spectral Gap = ${info.gap}`);
      ctx.shape(layer, "text", { x: 486, y: 234, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Walk Step t = ${walkSteps}`);
      ctx.shape(layer, "text", { x: 486, y: 266, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: tvDist < 0.05 ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)" }, `TV Distance = ${H.fmt(tvDist, 3)}`);
      ctx.shape(layer, "text", { x: 486, y: 314, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Bigger gap ⇒ faster mixing!");

      H.addReadout(ctx, [
        ["Spectral Gap", `d − λ₂ = ${info.gap}`, "var(--cb-svg-mint)"],
        ["Walk Step t", `${walkSteps}`],
        ["TV to Uniform", H.fmt(tvDist, 3)],
      ]);
      ctx.status(`Step ${walkSteps} · Gap ${info.gap} · TV distance = ${H.fmt(tvDist, 3)}`, tvDist < 0.05 ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "cycle", label: "C₆ (gap=1)" },
          { value: "expander", label: "Prism (gap=2)" },
          { value: "k6", label: "K₆ (gap=6)" },
        ],
        "expander",
        (v) => {
          graphKind = v;
          resetWalk();
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("▶ Lazy Walk +1 Step", () => {
        stepWalk();
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("↺ Reset Walk", () => {
        resetWalk();
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "young-tableaux-hooks",
      tier: "ms",
      icon: "📊",
      title: "Young Tableaux & Hook-Length",
      prompt: "Tap any box in a Ferrers diagram to inspect its hook length and compute f^λ!",
      speech: {
        en: "Each box's hook counts the boxes to its right and below—dividing n factorial by all hook lengths counts every Standard Young Tableau!",
        fr: "La formule des équerres divise n factorielle par le produit des longueurs d'équerre pour compter les tableaux de Young !",
        zh: "勾长公式把 n 的阶乘除以每个方格的勾长之积，就能算出全部标准杨氏表个数！",
        yue: "勾長公式將 n 階乘除以每一格勾長嘅乘積，就可以計出全部標準楊氏表數目！",
      },
      biggerIdea: {
        summary: "The hook of box (i, j) reaches right to the end of its row and down to the bottom of its column. Frame-Robinson-Thrall's miraculous product formula gives f^λ instantly.",
        formula: "f^λ = n! / ∏_{□∈λ} h(□)",
        note: "Try λ=(3,2,1) staircase shape: n=6, hooks (5,3,1,3,1,1) ⇒ 720/45 = 16 tableaux!",
      },
      mount: (ctx) => mountYoungTableauxHooks(helpers().wrapCtx(ctx)),
    },
    {
      id: "rsk-correspondence",
      tier: "ms",
      icon: "📥",
      title: "RSK Insertion Correspondence",
      prompt: "Step numbers into (P, Q) Young tableaux and watch row 1 equal the longest increasing subseq!",
      speech: {
        en: "Row-insert each number into tableau P by bumping larger numbers down, and watch the first row track the longest increasing subsequence!",
        fr: "Insère chaque nombre dans le tableau P par chassé-croisé : la première ligne donne la plus longue sous-suite croissante !",
        zh: "按顺序把数字插入 P 表并把较大的数挤到下一行，第一行的长度恰好等于最长上升子序列！",
        yue: "按次序將數字插入 P 表並將較大嘅數推落下一行，第一行長度啱啱等於最長遞增子序列！",
      },
      biggerIdea: {
        summary: "Schensted bumping turns any permutation w ∈ Sₙ into a pair (P, Q) of same-shape Standard Young Tableaux—proving ∑ (f^λ)² = n! bijectively.",
        formula: "Sₙ ↔ ⨆_{|λ|=n} SYT(λ) × SYT(λ),   |P₁| = LIS(w)",
        note: "Tap any number in w to step insertion up to that position.",
      },
      mount: (ctx) => mountRskCorrespondence(helpers().wrapCtx(ctx)),
    },
    {
      id: "symmetric-schur-polynomials",
      tier: "ms",
      icon: "💠",
      title: "Symmetric Schur Polynomials",
      prompt: "Fill semistandard Young tableaux (SSYT) to build s_λ(x₁, x₂, x₃) monomial by monomial!",
      speech: {
        en: "Summing monomial weights over all semistandard Young tableaux produces the Schur symmetric polynomial!",
        fr: "La somme des poids sur tous les tableaux semi-standard définit le polynôme de Schur symétrique !",
        zh: "把所有半标准杨氏表的单项式权重相加，就得到表示论核心的舒尔对称多项式！",
        yue: "將所有半標準楊氏表嘅單項式權重加埋，就係對稱函數核心嘅 Schur 多項式！",
      },
      biggerIdea: {
        summary: "Even though rows are weakly increasing and columns strictly increasing, Bender-Knuth involutions guarantee s_λ(x₁, x₂, x₃) is completely symmetric in its variables!",
        formula: "s_λ(x) = ∑_{T ∈ SSYT(λ)} ∏ x_i^{# i's in T}",
        note: "Notice how [1,2,3] and [1,3,2] both contribute x₁x₂x₃, giving coefficient 2!",
      },
      mount: (ctx) => mountSymmetricSchurPolynomials(helpers().wrapCtx(ctx)),
    },
    {
      id: "matroids-greedy-bases",
      tier: "ms",
      icon: "⚖️",
      title: "Matroids & Greedy Bases",
      prompt: "Toggle edges to verify acyclic independence and watch Greedy find the max-weight basis!",
      speech: {
        en: "Whenever independent sets satisfy the exchange axiom, sorting by weight and greedily adding safe elements always wins!",
        fr: "Sur un matroïde, l'algorithme glouton trouve toujours la base de poids maximal !",
        zh: "在拟阵的交换公理下，按权重从大到小贪心挑选无环边集必然得到最大权基！",
        yue: "喺擬陣嘅交換公理之下，由大到細貪心揀選無環邊集必定搵到最大權重基！",
      },
      biggerIdea: {
        summary: "A matroid abstracts linear independence and forest acyclicity. Rado-Edmonds proves Greedy is optimal for ALL nonnegative weights if and only if the family is a matroid.",
        formula: "I₁, I₂ ∈ 𝓘, |I₁| < |I₂| ⇒ ∃ e ∈ I₂∖I₁: I₁ ∪ {e} ∈ 𝓘",
        note: "Tap edges to test cycle formation or run Greedy directly.",
      },
      mount: (ctx) => mountMatroidsGreedyBases(helpers().wrapCtx(ctx)),
    },
    {
      id: "tutte-polynomial-trees",
      tier: "ms",
      icon: "🌿",
      title: "Tutte Polynomial & Spanning Trees",
      prompt: "Delete or contract edges to evaluate T_G(1,1) spanning trees and T_G(2,0) acyclic orientations!",
      speech: {
        en: "One two-variable polynomial encodes spanning trees, forests, chromatic polynomials, and acyclic orientations all at once!",
        fr: "Le polynôme de Tutte réunit arbres couvrants, forêts et orientations acycliques par suppression-contraction !",
        zh: "塔特多项式用删边和缩边递推，同时编码了生成树、森林和无环定向等图不变量！",
        yue: "Tutte 多項式用刪邊同縮邊遞推，同時包含生成樹、森林同無環定向嘅計數！",
      },
      biggerIdea: {
        summary: "At (1,1) Tutte counts spanning trees; at (2,1) forests; at (2,0) acyclic orientations (Stanley); and along y=0 it specializes to the chromatic polynomial!",
        formula: "T_G(x,y) = T_{G−e}(x,y) + T_{G/e}(x,y)   (non-bridge, non-loop)",
        note: "Compare G, G−e, and G/e to verify every evaluation adds cleanly.",
      },
      mount: (ctx) => mountTuttePolynomialTrees(helpers().wrapCtx(ctx)),
    },
    {
      id: "lovasz-local-lemma",
      tier: "ms",
      icon: "🎲",
      title: "Lovász Local Lemma Intuition",
      prompt: "Drag probability p and dependency degree d across e·p·(d+1) ≤ 1 to dodge all bad events!",
      speech: {
        en: "Even with millions of bad events, if each event depends on at most d neighbors and e p times d plus one is at most one, a good outcome exists!",
        fr: "Le lemme local de Lovász prouve qu'une issue évite tous les mauvais événements dès que e·p·(d+1) ≤ 1 !",
        zh: "洛瓦兹局部引理说明：只要每个坏事件至多与 d 个邻居相关且 e·p·(d+1) ≤ 1，好结果就一定存在！",
        yue: "Lovász 局部引理指出：只要每個壞事件最多同 d 個鄰居有關且 e·p·(d+1) ≤ 1，就一定有好結果！",
      },
      biggerIdea: {
        summary: "While the union bound ∑ P(Aᵢ) < 1 collapses as total events m → ∞, the Lovász Local Lemma cares only about local neighborhood degree d!",
        formula: "e · p · (d + 1) ≤ 1  ⇒  P(⋂ Āᵢ) > 0",
        note: "Drag p across the threshold while comparing Union m·p against LLL.",
      },
      mount: (ctx) => mountLovaszLocalLemma(helpers().wrapCtx(ctx)),
    },
    {
      id: "szemeredi-regularity-3ap",
      tier: "ms",
      icon: "🟦",
      title: "Szemerédi Regularity & 3-APs",
      prompt: "Color {1..9} to test 3-term arithmetic progressions or toggle edges to check ε-regularity!",
      speech: {
        en: "Szemerédi's regularity lemma slices huge graphs into pseudo-random bipartite pairs, unlocking Roth's theorem on 3-term progressions!",
        fr: "Le lemme de régularité de Szemerédi découpe tout graphe en paires quasi aléatoires et entraîne l'existence de progressions arithmétiques !",
        zh: "塞迈雷迪正则性引理把大图分解成近似随机的二分对，并蕴含了三项等差数列的必然存在性！",
        yue: "Szemerédi 正則性引理將大圖拆成近似隨機嘅二分圖對，亦保證密集集合必有等差數列！",
      },
      biggerIdea: {
        summary: "In {1..9}, any Red/Blue coloring forces a monochromatic 3-term arithmetic progression (Van der Waerden W(2,3)=9). Globally, Szemerédi's Lemma approximates any graph by a small ε-regular partition.",
        formula: "|d(X, Y) − d(A, B)| ≤ ε   ∀ large X ⊆ A, Y ⊆ B",
        note: "Switch between 3-AP coloring and the 4×4 bipartite regularity matrix.",
      },
      mount: (ctx) => mountSzemerediRegularity3AP(helpers().wrapCtx(ctx)),
    },
    {
      id: "expander-spectral-gap",
      tier: "ms",
      icon: "🕸️",
      title: "Expander Graphs & Spectral Gap",
      prompt: "Compare cycle vs expander graphs, watch lazy random walks mix, and track d − λ₂!",
      speech: {
        en: "A wide spectral gap between degree d and the second eigenvalue forces random walks to mix uniformly in logarithmic time!",
        fr: "Un grand trou spectral d − λ₂ garantit une expansion robuste et un mélange rapide des marches aléatoires !",
        zh: "最大特征值与第二大特征值之间的谱隙越大，图越不容易被割开，随机游走混合得越快！",
        yue: "最大同第二大特徵值之間嘅譜隙越大，圖就越難割開，隨機行亦會更快均勻混合！",
      },
      biggerIdea: {
        summary: "By Cheeger's discrete inequality, edge expansion h(G) is sandwiched around (d − λ₂)/2—linking algebra (eigenvalues) directly to geometry (bottlenecks) and probability (mixing).",
        formula: "(d − λ₂)/2 ≤ h(G) ≤ √(2d(d − λ₂))",
        note: "Step the lazy random walk on C₆ vs Prism vs K₆ and watch TV distance drop.",
      },
      mount: (ctx) => mountExpanderSpectralGap(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("combinatorics", "u5-ms-algebraic", chapters);
})();
