/* Unit 3 (High School): Binomials, Pigeonhole Proofs, Catalan, Fibonacci, Eulerian, Hall's Marriage, Multinomial & Circular. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp } = C;

  function helpers() {
    return window.ComboLab;
  }

  // 1. hs: Permutations vs Choose nCr [PRESERVED]
  function mountChooseCommittee(ctx) {
    const H = helpers();
    const people = ["A", "B", "C", "D", "E", "F"];
    let n = 5;
    let k = 2;
    let collapsed = true;
    let showSymmetry = false;
    const chosen = new Set([0, 1]);

    const svg = ctx.svg("Permutations versus Combinations nCr", "0 0 640 400");
    ctx.stage.append(svg);
    const baseLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const kX0 = 330;
    const kX1 = 590;
    const kY = 58;

    function syncChosenToK(targetK) {
      k = clamp(Math.round(targetK), 0, n);
      while (chosen.size > k) {
        const last = [...chosen].pop();
        chosen.delete(last);
      }
      for (let i = 0; i < n && chosen.size < k; i++) {
        if (!chosen.has(i)) chosen.add(i);
      }
    }

    const kHandle = ctx.handle(handleLayer, kX0, kY, {
      color: "var(--cb-svg-blue)",
      r: 13,
      hitR: 24,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag k committee size" },
      onDrag: {
        onMove: (px) => {
          const t = clamp((px - kX0) / (kX1 - kX0), 0, 1);
          const nextK = clamp(Math.round(t * n), 0, n);
          if (nextK !== k) {
            syncChosenToK(nextK);
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function enumerateSubsets(nn, kk) {
      const res = [];
      function bt(start, cur) {
        if (cur.length === kk) {
          res.push([...cur]);
          return;
        }
        for (let i = start; i < nn; i++) {
          cur.push(i);
          bt(i + 1, cur);
          cur.pop();
        }
      }
      bt(0, []);
      return res;
    }

    function render() {
      baseLayer.replaceChildren();
      const pVal = H.perm(n, k);
      const kFact = H.fact(k);
      const cVal = H.comb(n, k);
      const cSym = H.comb(n, n - k);

      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 88,
        rx: 18,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      ctx.shape(baseLayer, "text", { x: 32, y: 36, "text-anchor": "start", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-muted)" }, `Tap teammates (n = ${n})`);

      for (let i = 0; i < n; i++) {
        const px = 34 + i * 44;
        const isIn = chosen.has(i);
        const g = ctx.shape(baseLayer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", {
          cx: px + 18,
          cy: 68,
          r: 18,
          fill: isIn ? "var(--cb-svg-mint-fill)" : showSymmetry ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isIn ? "var(--cb-svg-mint)" : showSymmetry ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": isIn || showSymmetry ? 2.4 : 1.4,
        });
        ctx.shape(g, "text", { x: px + 18, y: 73, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, people[i]);
        H.makeClickable(
          g,
          () => {
            if (chosen.has(i)) chosen.delete(i);
            else chosen.add(i);
            k = chosen.size;
            ctx.sfx.pop();
            render();
          },
          `Toggle player ${people[i]}`,
          isIn,
        );
      }

      ctx.shape(baseLayer, "text", { x: (kX0 + kX1) / 2, y: 36, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Choose k = ${k} (Bench n−k = ${n - k})`);
      ctx.shape(baseLayer, "line", { x1: kX0, y1: kY, x2: kX1, y2: kY, stroke: "var(--cb-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      H.moveHandle(kHandle, kX0 + (n > 0 ? (k / n) * (kX1 - kX0) : 0), kY);

      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 112,
        width: 608,
        height: 194,
        rx: 18,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const subsets = enumerateSubsets(n, k);
      const maxShow = 10;
      const shown = subsets.slice(0, maxShow);
      const cols = Math.min(5, Math.max(1, shown.length));
      const boxW = shown.length <= 3 ? 172 : 112;
      const boxGap = 8;
      const bxStart = 320 - (cols * boxW + (cols - 1) * boxGap) / 2;

      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 136, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        collapsed ? `Collapsed ${k}! identical orders → C(${n},${k}) = ${cVal} teams` : `Expanded: ${cVal} teams × ${k}! (${kFact}) orders = P(${n},${k}) = ${pVal}`,
      );

      shown.forEach((sub, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = bxStart + col * (boxW + boxGap);
        const by = 148 + row * 68;
        const matchesUser = sub.length === chosen.size && sub.every((x) => chosen.has(x));
        const teamStr = sub.length ? sub.map((x) => people[x]).join("") : "∅";
        const benchStr = people
          .slice(0, n)
          .filter((_, idxP) => !sub.includes(idxP))
          .join("");

        ctx.shape(baseLayer, "rect", {
          x: bx,
          y: by,
          width: boxW,
          height: 58,
          rx: 12,
          fill: matchesUser ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: matchesUser ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": matchesUser ? 2.4 : 1.4,
        });
        ctx.shape(
          baseLayer,
          "text",
          { x: bx + boxW / 2, y: by + 25, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
          collapsed ? `{${teamStr}}` : `${teamStr} (×${kFact})`,
        );
        ctx.shape(
          baseLayer,
          "text",
          { x: bx + boxW / 2, y: by + 45, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: showSymmetry ? "var(--cb-svg-amber-ink)" : "var(--cb-svg-muted)" },
          showSymmetry ? `out: {${benchStr || "∅"}}` : collapsed ? "1 team" : `${kFact} orders`,
        );
      });

      if (subsets.length > maxShow) {
        ctx.shape(
          baseLayer,
          "text",
          { x: 320, y: 296, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" },
          `Showing ${maxShow} of ${cVal} teams (${pVal} total ordered lineups)`,
        );
      }

      ctx.shape(baseLayer, "rect", {
        x: 16,
        y: 316,
        width: 608,
        height: 68,
        rx: 18,
        fill: showSymmetry ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-blue-fill)",
        stroke: showSymmetry ? "var(--cb-svg-amber)" : "var(--cb-svg-blue)",
        "stroke-width": 2,
      });
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 344, "text-anchor": "middle", "font-size": 15, "font-weight": 800 },
        `P(${n},${k}) = ${pVal}   ÷   ${k}! (${kFact})   =   C(${n},${k}) = ${cVal}`,
      );
      ctx.shape(
        baseLayer,
        "text",
        { x: 320, y: 368, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        `Symmetry: picking ${k} in = leaving ${n - k} out ⇒ C(${n},${k}) = C(${n},${n - k}) = ${cSym}`,
      );

      H.addReadout(ctx, [
        [`P(${n}, ${k})`, `${pVal}`],
        [`Divide by ${k}!`, `÷ ${kFact}`],
        [`C(${n}, ${k}) = C(${n}, ${n - k})`, `${cVal}`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`C(${n},${k}) = P(${n},${k})/${k}! = ${cVal} (= C(${n},${n - k}))`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "4", label: "n = 4" },
          { value: "5", label: "n = 5" },
          { value: "6", label: "n = 6" },
        ],
        "5",
        (v) => {
          n = Number(v);
          syncChosenToK(Math.min(k, n));
          render();
        },
      ),
    ]);

    let collapseBtn, symBtn;
    collapseBtn = ctx.btn(
      "Collapse k! Orders",
      () => {
        collapsed = !collapsed;
        collapseBtn.setAttribute("aria-pressed", String(collapsed));
        collapseBtn.classList.toggle("is-active", collapsed);
        ctx.sfx.whoosh();
        render();
      },
      { pressed: true, active: true, className: "cb-btn-mint" },
    );
    symBtn = ctx.btn(
      "Symmetry C(n,n−k)",
      () => {
        showSymmetry = !showSymmetry;
        symBtn.setAttribute("aria-pressed", String(showSymmetry));
        symBtn.classList.toggle("is-active", showSymmetry);
        ctx.sfx.chime();
        render();
      },
      { pressed: false, className: "cb-btn-amber" },
    );
    H.ctrlRow(ctx, [collapseBtn, symBtn]);

    render();
  }

  // 2. hs: Pascal's Triangle & Grid Paths [PRESERVED]
  function mountPascalTrianglePaths(ctx) {
    const H = helpers();
    let selN = 4;
    let selK = 2;
    let showRowSum = false;
    let walkSteps = [];

    const svg = ctx.svg("Pascal triangle and grid paths", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function stepRight() {
      const rightCount = walkSteps.filter((s) => s === "R").length;
      if (rightCount < selK) {
        walkSteps.push("R");
        if (walkSteps.length === selN) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      } else {
        ctx.sfx.whoosh();
      }
    }

    function stepUp() {
      const upCount = walkSteps.filter((s) => s === "U").length;
      if (upCount < selN - selK) {
        walkSteps.push("U");
        if (walkSteps.length === selN) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      } else {
        ctx.sfx.whoosh();
      }
    }

    function render() {
      stageLayer.replaceChildren();

      ctx.shape(stageLayer, "rect", {
        x: 12,
        y: 12,
        width: 344,
        height: 376,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const cxCenter = 184;
      const dx = 45;
      const dy = 45;
      const topY = 44;

      const childX = cxCenter + (selK - selN / 2) * dx;
      const childY = topY + selN * dy;
      if (selN > 0) {
        for (const pk of [selK - 1, selK]) {
          if (pk >= 0 && pk <= selN - 1) {
            const px = cxCenter + (pk - (selN - 1) / 2) * dx;
            const py = topY + (selN - 1) * dy;
            ctx.shape(stageLayer, "line", {
              x1: px,
              y1: py,
              x2: childX,
              y2: childY,
              stroke: "var(--cb-svg-amber)",
              "stroke-width": 3,
              "stroke-linecap": "round",
            });
          }
        }
      }

      for (let r = 0; r <= 6; r++) {
        for (let c = 0; c <= r; c++) {
          const x = cxCenter + (c - r / 2) * dx;
          const y = topY + r * dy;
          const isSel = r === selN && c === selK;
          const isParent = r === selN - 1 && (c === selK - 1 || c === selK);
          const isRow = showRowSum && r === selN;
          const val = H.comb(r, c);

          const node = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
          ctx.shape(node, "circle", {
            cx: x,
            cy: y,
            r: 18.5,
            fill: isSel ? "var(--cb-svg-mint-fill)" : isParent ? "var(--cb-svg-amber-fill)" : isRow ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-panel-soft)",
            stroke: isSel ? "var(--cb-svg-mint)" : isParent ? "var(--cb-svg-amber)" : isRow ? "var(--cb-svg-blue)" : "var(--cb-svg-panel-stroke)",
            "stroke-width": isSel || isParent ? 2.6 : 1.4,
          });
          ctx.shape(node, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": val >= 10 ? 12.5 : 14, "font-weight": 800 }, String(val));
          H.makeClickable(
            node,
            () => {
              selN = r;
              selK = c;
              walkSteps = [];
              ctx.sfx.pop();
              render();
            },
            `Select C(${r},${c}) equals ${val}`,
            isSel,
          );
        }
      }

      const leftVal = selN > 0 && selK > 0 ? H.comb(selN - 1, selK - 1) : 0;
      const rightVal = selN > 0 && selK < selN ? H.comb(selN - 1, selK) : 0;
      ctx.shape(
        stageLayer,
        "text",
        { x: 184, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-amber)" },
        selN === 0 ? "C(0,0) = 1 · Row 0 sum = 2⁰ = 1" : `C(${selN},${selK}) = ${leftVal} + ${rightVal} = ${H.comb(selN, selK)}`,
      );
      ctx.shape(
        stageLayer,
        "text",
        { x: 184, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-blue)" },
        `Row ${selN} sum = 2^${selN} = ${2 ** selN}`,
      );

      ctx.shape(stageLayer, "rect", {
        x: 368,
        y: 12,
        width: 260,
        height: 376,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(stageLayer, "text", { x: 498, y: 38, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Street Grid: ${selK}→ × ${selN - selK}↑`);

      const cols = Math.max(1, selK);
      const rows = Math.max(1, selN - selK);
      const gx0 = 412;
      const gx1 = 584;
      const gy0 = 248;
      const gy1 = 76;
      const cellW = selK === 0 ? 0 : (gx1 - gx0) / cols;
      const cellH = selN - selK === 0 ? 0 : (gy0 - gy1) / rows;
      const ox = selK === 0 ? 498 : gx0;
      const oy = selN - selK === 0 ? 162 : gy0;

      for (let i = 0; i <= selK; i++) {
        const x = ox + i * cellW;
        ctx.shape(stageLayer, "line", { x1: x, y1: oy, x2: x, y2: oy - (selN - selK) * cellH, stroke: "var(--cb-svg-grid)", "stroke-width": 2.4 });
      }
      for (let j = 0; j <= selN - selK; j++) {
        const y = oy - j * cellH;
        ctx.shape(stageLayer, "line", { x1: ox, y1: y, x2: ox + selK * cellW, y2: y, stroke: "var(--cb-svg-grid)", "stroke-width": 2.4 });
      }

      let curR = 0;
      let curU = 0;
      let dPath = `M ${ox} ${oy}`;
      for (const s of walkSteps) {
        if (s === "R") curR++;
        else curU++;
        dPath += ` L ${ox + curR * cellW} ${oy - curU * cellH}`;
      }
      ctx.shape(stageLayer, "path", { d: dPath, fill: "none", stroke: "var(--cb-svg-mint)", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" });

      const goalX = ox + selK * cellW;
      const goalY = oy - (selN - selK) * cellH;
      ctx.shape(stageLayer, "circle", { cx: goalX, cy: goalY, r: 9, fill: "var(--cb-svg-amber)" });
      ctx.shape(stageLayer, "text", { x: goalX + 12, y: goalY + 4, "font-size": 13, "font-weight": 800 }, "🏁");
      const wx = ox + curR * cellW;
      const wy = oy - curU * cellH;
      ctx.shape(stageLayer, "circle", { cx: wx, cy: wy, r: 10, fill: "var(--cb-svg-mint)", stroke: "var(--cb-svg-panel)", "stroke-width": 2.5 });

      const rBtn = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
      const canR = curR < selK;
      ctx.shape(rBtn, "rect", {
        x: 386,
        y: 274,
        width: 104,
        height: 44,
        rx: 14,
        fill: canR ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-panel-soft)",
        stroke: canR ? "var(--cb-svg-blue)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": canR ? 2 : 1.2,
      });
      ctx.shape(rBtn, "text", { x: 438, y: 301, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "→ Right");
      H.makeClickable(rBtn, stepRight, "Step right on grid");

      const uBtn = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
      const canU = curU < selN - selK;
      ctx.shape(uBtn, "rect", {
        x: 506,
        y: 274,
        width: 104,
        height: 44,
        rx: 14,
        fill: canU ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
        stroke: canU ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": canU ? 2 : 1.2,
      });
      ctx.shape(uBtn, "text", { x: 558, y: 301, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "↑ Up");
      H.makeClickable(uBtn, stepUp, "Step up on grid");

      const arrived = walkSteps.length === selN;
      ctx.shape(stageLayer, "text", { x: 498, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, walkSteps.length ? walkSteps.map((s) => (s === "R" ? "→" : "↑")).join(" ") : "Tap → or ↑ to walk");
      ctx.shape(
        stageLayer,
        "text",
        { x: 498, y: 368, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-mint)" },
        arrived ? `🏁 Reached goal! 1 of ${H.comb(selN, selK)} paths` : `${H.comb(selN, selK)} total shortest paths`,
      );

      H.addReadout(ctx, [
        [`Pascal C(${selN},${selK})`, `${H.comb(selN, selK)}`],
        ["Parents Sum", selN === 0 ? "1 (Apex)" : `${leftVal} + ${rightVal}`],
        [`Row ${selN} Sum (2^${selN})`, `${2 ** selN}`],
      ]);
      ctx.status(arrived ? `🏁 Walked 1 of ${H.comb(selN, selK)} paths to (${selK}, ${selN - selK})!` : `C(${selN},${selK}) = ${H.comb(selN, selK)} · Row ${selN} sum = ${2 ** selN}`, arrived ? "good" : "");
    }

    let rowBtn;
    rowBtn = ctx.btn(
      "Highlight 2ⁿ Row",
      () => {
        showRowSum = !showRowSum;
        rowBtn.setAttribute("aria-pressed", String(showRowSum));
        rowBtn.classList.toggle("is-active", showRowSum);
        ctx.sfx.chime();
        render();
      },
      { pressed: false, className: "cb-btn-sky" },
    );
    H.ctrlRow(ctx, [
      ctx.btn("→ Right", stepRight, { className: "cb-btn-mint" }),
      ctx.btn("↑ Up", stepUp, { className: "cb-btn-amber" }),
    ]);
    H.ctrlRow(ctx, [
      rowBtn,
      ctx.btn("↺ Clear Walk", () => {
        walkSteps = [];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 3. hs: Pigeonhole Modular & Square Proofs
  function mountPigeonholeProofsMod(ctx) {
    const H = helpers();
    let mode = "square"; // "square" (unit square split into 4 quadrants, 5 dots => dist <= √2/2) | "mod" (pick ints mod m)
    let dots = [
      { x: 0.2, y: 0.2 },
      { x: 0.8, y: 0.2 },
      { x: 0.2, y: 0.8 },
      { x: 0.8, y: 0.8 },
    ];
    let modM = 5;
    let pickedNums = new Set([1, 4, 7, 10, 12]);

    const svg = ctx.svg("Pigeonhole geometric and modular proofs", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 372,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      if (mode === "square") {
        const sx0 = 60;
        const sy0 = 46;
        const side = 290;
        const bound = Math.SQRT1_2; // √2 / 2 ≈ 0.7071

        const sqBg = ctx.shape(layer, "rect", {
          x: sx0,
          y: sy0,
          width: side,
          height: side,
          rx: 10,
          fill: "var(--cb-svg-panel-soft)",
          stroke: "var(--cb-svg-ink)",
          "stroke-width": 2.2,
          style: "cursor:crosshair",
        });
        // Quadrant split lines
        ctx.shape(layer, "line", { x1: sx0 + side / 2, y1: sy0, x2: sx0 + side / 2, y2: sy0 + side, stroke: "var(--cb-svg-blue)", "stroke-width": 2, "stroke-dasharray": "6 4" });
        ctx.shape(layer, "line", { x1: sx0, y1: sy0 + side / 2, x2: sx0 + side, y2: sy0 + side / 2, stroke: "var(--cb-svg-blue)", "stroke-width": 2, "stroke-dasharray": "6 4" });

        sqBg.onclick = (e) => {
          const ctm = svg.getScreenCTM();
          if (!ctm) return;
          const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
          const nx = clamp((pt.x - sx0) / side, 0.04, 0.96);
          const ny = clamp((pt.y - sy0) / side, 0.04, 0.96);
          if (dots.length >= 6) dots.shift();
          dots.push({ x: nx, y: ny });
          if (dots.length >= 5) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        };

        // Find closest pair
        let minD = Infinity;
        let pair = [0, 1];
        for (let i = 0; i < dots.length; i++) {
          for (let j = i + 1; j < dots.length; j++) {
            const d = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
            if (d < minD) {
              minD = d;
              pair = [i, j];
            }
          }
        }
        if (dots.length >= 2) {
          ctx.shape(layer, "line", {
            x1: sx0 + dots[pair[0]].x * side,
            y1: sy0 + dots[pair[0]].y * side,
            x2: sx0 + dots[pair[1]].x * side,
            y2: sy0 + dots[pair[1]].y * side,
            stroke: minD <= bound ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)",
            "stroke-width": 3.2,
          });
        }

        dots.forEach((d, idx) => {
          const inPair = dots.length >= 2 && (idx === pair[0] || idx === pair[1]);
          const gx = sx0 + d.x * side;
          const gy = sy0 + d.y * side;
          const dg = ctx.shape(layer, "g", { class: "stem-draggable" });
          ctx.shape(dg, "circle", {
            cx: gx,
            cy: gy,
            r: 13,
            fill: inPair ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-amber-fill)",
            stroke: inPair ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)",
            "stroke-width": 2.4,
          });
          ctx.shape(dg, "text", { x: gx, y: gy + 4.5, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, String(idx + 1));
          ctx.drag(dg, {
            onMove: (px, py) => {
              d.x = clamp((px - sx0) / side, 0.04, 0.96);
              d.y = clamp((py - sy0) / side, 0.04, 0.96);
              render();
            },
          });
        });

        // Right proof card
        ctx.shape(layer, "rect", {
          x: 374,
          y: 46,
          width: 230,
          height: 290,
          rx: 18,
          fill: dots.length >= 5 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: dots.length >= 5 ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": 2,
        });
        ctx.shape(layer, "text", { x: 489, y: 80, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Unit Square (4 Quadrants)");
        ctx.shape(layer, "text", { x: 489, y: 112, "text-anchor": "middle", "font-size": 13, "font-weight": 700 }, `Dots placed: ${dots.length}`);
        ctx.shape(layer, "text", { x: 489, y: 146, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `Closest pair: ${H.fmt(minD, 3)}`);
        ctx.shape(layer, "text", { x: 489, y: 174, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `Diagonal bound √2/2 ≈ ${H.fmt(bound, 3)}`);
        ctx.shape(
          layer,
          "text",
          { x: 489, y: 222, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: dots.length >= 5 ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-amber-ink)" },
          dots.length >= 5 ? "5 > 4 ⇒ 2 share a quadrant!" : "4 dots can dodge ≤ 0.707!",
        );
        ctx.shape(layer, "text", { x: 489, y: 266, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Tap square to place 5th dot");
        ctx.shape(layer, "text", { x: 489, y: 288, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "or drag any dot around!");

        H.addReadout(ctx, [
          ["Dots (Pigeons)", `${dots.length}`],
          ["Min Distance", H.fmt(minD, 3)],
          ["Bound √2/2", H.fmt(bound, 3), minD <= bound ? "var(--cb-svg-mint)" : null],
        ]);
        ctx.status(`Min distance ${H.fmt(minD, 3)} (bound ${H.fmt(bound, 3)})`, minD <= bound ? "good" : "");
      } else {
        ctx.shape(layer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Modular Pigeonholes: Pick > ${modM} numbers to force a−b ≡ 0 (mod ${modM})!`);
        // Residue buckets 0..modM-1
        const buckets = Array.from({ length: modM }, () => []);
        for (const num of pickedNums) buckets[((num % modM) + modM) % modM].push(num);
        const bw = (560 - (modM - 1) * 12) / modM;
        for (let r = 0; r < modM; r++) {
          const bx = 40 + r * (bw + 12);
          const hasPair = buckets[r].length >= 2;
          ctx.shape(layer, "rect", {
            x: bx,
            y: 66,
            width: bw,
            height: 118,
            rx: 14,
            fill: hasPair ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
            stroke: hasPair ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
            "stroke-width": hasPair ? 2.6 : 1.4,
          });
          ctx.shape(layer, "text", { x: bx + bw / 2, y: 90, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `≡ ${r} (mod ${modM})`);
          ctx.shape(layer, "text", { x: bx + bw / 2, y: 130, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: hasPair ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-ink)" }, buckets[r].join(", ") || "—");
          if (hasPair) {
            ctx.shape(layer, "text", { x: bx + bw / 2, y: 162, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `${modM} | (${buckets[r][1]}−${buckets[r][0]})`);
          }
        }

        // Selectable integers 1..15
        for (let n = 1; n <= 15; n++) {
          const col = (n - 1) % 5;
          const row = Math.floor((n - 1) / 5);
          const rx = 76 + col * 100;
          const ry = 204 + row * 54;
          const on = pickedNums.has(n);
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x: rx,
            y: ry,
            width: 84,
            height: 44,
            rx: 12,
            fill: on ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-panel-soft)",
            stroke: on ? "var(--cb-svg-blue)" : "var(--cb-svg-grid)",
            "stroke-width": on ? 2.4 : 1.4,
          });
          ctx.shape(g, "text", { x: rx + 42, y: ry + 27, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, String(n));
          H.makeClickable(
            g,
            () => {
              if (pickedNums.has(n)) pickedNums.delete(n);
              else pickedNums.add(n);
              ctx.sfx.pop();
              render();
            },
            `Toggle integer ${n}`,
            on,
          );
        }

        const forced = pickedNums.size > modM;
        H.addReadout(ctx, [
          ["Modulus m", `${modM}`],
          ["Chosen Count", `${pickedNums.size}`],
          ["Collision?", buckets.some((b) => b.length >= 2) ? (forced ? "Forced!" : "Yes") : "None", buckets.some((b) => b.length >= 2) ? "var(--cb-svg-mint)" : null],
        ]);
        ctx.status(forced ? `${pickedNums.size} > ${modM} forces a multiple of ${modM}!` : `Picked ${pickedNums.size} integers (need ${modM + 1})`, forced ? "good" : "");
      }
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "square", label: "📐 Unit Square" },
          { value: "mod", label: "➗ Modular Diff" },
        ],
        "square",
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "+ Add 5th Dot / Reset",
        () => {
          if (mode === "square") {
            dots = [
              { x: 0.12, y: 0.12 },
              { x: 0.88, y: 0.12 },
              { x: 0.12, y: 0.88 },
              { x: 0.88, y: 0.88 },
              { x: 0.5, y: 0.5 },
            ];
            ctx.sfx.win();
          } else {
            modM = modM === 5 ? 4 : 5;
          }
          render();
        },
        { className: "cb-btn-mint" },
      ),
    ]);

    render();
  }

  // 4. hs: Catalan Mountain Dyck Paths [PRESERVED]
  function mountCatalanMountainDyck(ctx) {
    const H = helpers();
    let n = 3;
    let steps = [];
    const found = new Map();
    let seaWarning = false;

    const svg = ctx.svg("Catalan mountain Dyck paths", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function currentHeight() {
      return steps.reduce((a, b) => a + b, 0);
    }

    function pushStep(dir) {
      if (steps.length >= 2 * n) return;
      const h = currentHeight();
      if (dir === -1 && h === 0) {
        seaWarning = true;
        ctx.sfx.whoosh();
        render();
        return;
      }
      const remAfter = 2 * n - (steps.length + 1);
      if (h + dir > remAfter) {
        seaWarning = true;
        ctx.sfx.whoosh();
        render();
        return;
      }
      seaWarning = false;
      steps.push(dir);
      if (steps.length === 2 * n && h + dir === 0) {
        const key = steps.map((s) => (s === 1 ? "(" : ")")).join("");
        const isNew = !found.has(key);
        found.set(key, [...steps]);
        if (found.size === H.catalan(n) && isNew) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function render() {
      stageLayer.replaceChildren();
      const target = H.catalan(n);
      const h = currentHeight();
      const complete = found.size === target;

      ctx.shape(stageLayer, "rect", {
        x: 20,
        y: 14,
        width: 600,
        height: 240,
        rx: 20,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const gx0 = 56;
      const gx1 = 584;
      const seaY = 202;
      const stepW = (gx1 - gx0) / (2 * n);
      const stepH = Math.min(38, 146 / n);

      ctx.shape(stageLayer, "rect", { x: 24, y: seaY, width: 592, height: 48, rx: 12, fill: "var(--cb-svg-sea)" });
      ctx.shape(stageLayer, "line", { x1: 32, y1: seaY, x2: 608, y2: seaY, stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
      ctx.shape(
        stageLayer,
        "text",
        { x: 40, y: seaY + 28, "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-blue)" },
        seaWarning ? "⚠ Stay above sea level (height ≥ 0) and return to 0!" : "🌊 Sea Level (y = 0) — never dip below!",
      );

      const pts = [[gx0, seaY]];
      let curH = 0;
      for (let i = 0; i < steps.length; i++) {
        curH += steps[i];
        pts.push([gx0 + (i + 1) * stepW, seaY - curH * stepH]);
      }
      if (pts.length > 1) {
        const lastX = pts[pts.length - 1][0];
        const polyPts = [...pts, [lastX, seaY], [gx0, seaY]].map((p) => p.join(",")).join(" ");
        ctx.shape(stageLayer, "polygon", { points: polyPts, fill: "var(--cb-svg-mint-fill)" });
        ctx.shape(stageLayer, "polyline", {
          points: pts.map((p) => p.join(",")).join(" "),
          fill: "none",
          stroke: "var(--cb-svg-mint)",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
      }

      for (let i = 0; i <= 2 * n; i++) {
        ctx.shape(stageLayer, "circle", { cx: gx0 + i * stepW, cy: seaY, r: 3.5, fill: i === 2 * n ? "var(--cb-svg-amber)" : "var(--cb-svg-muted)" });
      }

      const [hx, hy] = pts[pts.length - 1];
      ctx.shape(stageLayer, "circle", { cx: hx, cy: hy, r: 9, fill: "var(--cb-svg-amber)", stroke: "var(--cb-svg-panel)", "stroke-width": 2.5 });

      const parenStr = steps.map((s) => (s === 1 ? "(" : ")")).join(" ");
      ctx.shape(stageLayer, "rect", { x: 20, y: 262, width: 600, height: 40, rx: 14, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(
        stageLayer,
        "text",
        { x: 320, y: 287, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--cb-svg-violet)" },
        steps.length ? `Parentheses: ${parenStr}` : `Tap ↗ Up or ↘ Down (${2 * n} steps needed)`,
      );

      ctx.shape(stageLayer, "rect", {
        x: 20,
        y: 310,
        width: 600,
        height: 76,
        rx: 18,
        fill: complete ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.2 : 1.5,
      });
      ctx.shape(stageLayer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Valid Mountains Found: ${found.size} / C_${n} = ${target}`);

      const entries = [...found.entries()];
      const maxChips = Math.min(target, 7);
      const hasMore = target > 7 && found.size > 7;
      const chipW = hasMore ? 68 : 78;
      const chipGap = hasMore ? 5 : 6;
      const extraW = hasMore ? 72 : 0;
      const rowW = maxChips * chipW + (maxChips - 1) * chipGap + extraW;
      const chipX0 = 320 - rowW / 2;
      for (let i = 0; i < maxChips; i++) {
        const cx = chipX0 + i * (chipW + chipGap);
        const entry = entries[i];
        const g = ctx.shape(stageLayer, "g", { class: entry ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: cx,
          y: 342,
          width: chipW,
          height: 32,
          rx: 10,
          fill: entry ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
          stroke: entry ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)",
          "stroke-width": 1.4,
        });
        ctx.shape(g, "text", { x: cx + chipW / 2, y: 363, "text-anchor": "middle", "font-size": hasMore ? 11 : 12, "font-weight": 800 }, entry ? entry[0] : "?");
        if (entry) {
          H.makeClickable(
            g,
            () => {
              steps = [...entry[1]];
              seaWarning = false;
              ctx.sfx.pop();
              render();
            },
            `Replay mountain ${entry[0]}`,
          );
        }
      }
      if (hasMore) {
        const moreX = chipX0 + maxChips * (chipW + chipGap) + 34;
        ctx.shape(stageLayer, "text", { x: moreX, y: 363, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" }, `+${found.size - 7} more`);
      }

      H.addReadout(ctx, [
        ["Pairs (n)", `${n} (${2 * n} steps)`],
        ["Height", `${h}`],
        [`Catalan C_${n}`, `${found.size} / ${target}`, complete ? "var(--cb-svg-mint)" : null],
      ]);
      ctx.status(complete ? `🌟 Found all C_${n} = ${target} Catalan mountains!` : `Height ${h} · Step ${steps.length}/${2 * n} · Found ${found.size}/${target}`, complete ? "good" : seaWarning ? "warn" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "n=2 (C₂=2)" },
          { value: "3", label: "n=3 (C₃=5)" },
          { value: "4", label: "n=4 (C₄=14)" },
        ],
        "3",
        (v) => {
          n = Number(v);
          steps = [];
          found.clear();
          seaWarning = false;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("↗ Up (+1)", () => pushStep(1), { className: "cb-btn-mint" }),
      ctx.btn("↘ Down (−1)", () => pushStep(-1), { className: "cb-btn-sky" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("⌫ Undo", () => {
        if (steps.length) {
          steps.pop();
          seaWarning = false;
          ctx.sfx.pop();
          render();
        }
      }),
      ctx.btn("↺ New Path", () => {
        steps = [];
        seaWarning = false;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 5. hs: Fibonacci Domino Tilings
  function mountFibonacciDominoTilings(ctx) {
    const H = helpers();
    let n = 4; // 2xN board, tile count = F_{n+1}
    let tiles = []; // array of "V" (1x2 vertical, len 1) or "HH" (two 2x1 horizontal, len 2)
    let found = new Set();

    const svg = ctx.svg("Fibonacci domino tilings", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function usedCols() {
      return tiles.reduce((s, t) => s + (t === "V" ? 1 : 2), 0);
    }

    function addTile(type) {
      const rem = n - usedCols();
      const need = type === "V" ? 1 : 2;
      if (rem < need) {
        ctx.sfx.whoosh();
        return;
      }
      tiles.push(type);
      if (usedCols() === n) {
        const key = tiles.join("+");
        const isNew = !found.has(key);
        found.add(key);
        if (found.size === H.fib(n + 1) && isNew) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        ctx.sfx.pop();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const target = H.fib(n + 1);
      const used = usedCols();
      const complete = found.size === target;

      ctx.shape(layer, "rect", {
        x: 20,
        y: 16,
        width: 600,
        height: 208,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const cell = 72;
      const gx0 = 320 - (n * cell) / 2;
      const gy0 = 56;

      // Empty grid cells
      for (let c = 0; c < n; c++) {
        for (let r = 0; r < 2; r++) {
          ctx.shape(layer, "rect", {
            x: gx0 + c * cell + 2,
            y: gy0 + r * cell + 2,
            width: cell - 4,
            height: cell - 4,
            rx: 10,
            fill: "var(--cb-svg-panel-soft)",
            stroke: "var(--cb-svg-grid)",
            "stroke-width": 1.5,
            "stroke-dasharray": "4 3",
          });
        }
      }

      // Placed dominoes
      let col = 0;
      for (const t of tiles) {
        if (t === "V") {
          ctx.shape(layer, "rect", {
            x: gx0 + col * cell + 5,
            y: gy0 + 5,
            width: cell - 10,
            height: 2 * cell - 10,
            rx: 14,
            fill: "var(--cb-svg-mint-fill)",
            stroke: "var(--cb-svg-mint)",
            "stroke-width": 2.6,
          });
          ctx.shape(layer, "text", { x: gx0 + (col + 0.5) * cell, y: gy0 + cell + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, "1×2");
          col += 1;
        } else {
          for (let r = 0; r < 2; r++) {
            ctx.shape(layer, "rect", {
              x: gx0 + col * cell + 5,
              y: gy0 + r * cell + 5,
              width: 2 * cell - 10,
              height: cell - 10,
              rx: 14,
              fill: "var(--cb-svg-amber-fill)",
              stroke: "var(--cb-svg-amber)",
              "stroke-width": 2.6,
            });
            ctx.shape(layer, "text", { x: gx0 + (col + 1) * cell, y: gy0 + (r + 0.5) * cell + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" }, "2×1");
          }
          col += 2;
        }
      }

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 38, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        `2×${n} Board (${used}/${n} columns filled) · T(${n}) = T(${n - 1}) + T(${n - 2}) = ${target}`,
      );

      // Bottom Fibonacci sequence + discovered tilings
      ctx.shape(layer, "rect", {
        x: 20,
        y: 236,
        width: 600,
        height: 148,
        rx: 20,
        fill: complete ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel)",
        stroke: complete ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": complete ? 2.4 : 1.6,
      });
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 264, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        `Distinct Tilings Found: ${found.size} / F_${n + 1} = ${target}`,
      );

      const list = [...found];
      const maxS = Math.min(target, 8);
      const cw = 68;
      const startX = 320 - (maxS * (cw + 6) - 6) / 2;
      for (let i = 0; i < maxS; i++) {
        const cx = startX + i * (cw + 6);
        const item = list[i];
        const g = ctx.shape(layer, "g", { class: item ? "cb-clickable" : "" });
        ctx.shape(g, "rect", {
          x: cx,
          y: 280,
          width: cw,
          height: 36,
          rx: 10,
          fill: item ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-panel-soft)",
          stroke: item ? "var(--cb-svg-blue)" : "var(--cb-svg-grid)",
          "stroke-width": 1.4,
        });
        ctx.shape(g, "text", { x: cx + cw / 2, y: 303, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, item ? item.replaceAll("+", "") : "?");
        if (item) {
          H.makeClickable(
            g,
            () => {
              tiles = item.split("+");
              ctx.sfx.pop();
              render();
            },
            `Load tiling ${i + 1}`,
          );
        }
      }

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 356, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        `Fibonacci count: T(1)=1, T(2)=2, T(3)=3, T(4)=5, T(5)=8`,
      );

      H.addReadout(ctx, [
        ["Board", `2 × ${n}`],
        ["Found", `${found.size} / ${target}`, complete ? "var(--cb-svg-mint)" : null],
        ["Recurrence", `T(${n}) = ${H.fib(n)} + ${H.fib(n - 1)} = ${target}`],
      ]);
      ctx.status(complete ? `🌟 Found all ${target} Fibonacci tilings!` : `Place | (1×2) or = (2×1) dominoes (${found.size}/${target})`, complete ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3", label: "2×3 (3)" },
          { value: "4", label: "2×4 (5)" },
          { value: "5", label: "2×5 (8)" },
        ],
        "4",
        (v) => {
          n = Number(v);
          tiles = [];
          found.clear();
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("| Vertical (1 col)", () => addTile("V"), { className: "cb-btn-mint" }),
      ctx.btn("= Horizontal (2 cols)", () => addTile("HH"), { className: "cb-btn-amber" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("⌫ Undo", () => {
        if (tiles.length) {
          tiles.pop();
          ctx.sfx.pop();
          render();
        }
      }),
      ctx.btn("↺ Clear Board", () => {
        tiles = [];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 6. hs: Eulerian Trails & Königsberg Bridges
  function mountEulerianKonigsbergBridges(ctx) {
    const H = helpers();
    // 4 landmasses: 0=North, 1=Island(Center), 2=South, 3=East
    const nodes = [
      { id: 0, label: "North", x: 196, y: 66 },
      { id: 1, label: "Island", x: 196, y: 198 },
      { id: 2, label: "South", x: 196, y: 332 },
      { id: 3, label: "East", x: 368, y: 198 },
    ];
    // 7 classic bridges + 1 optional 8th bridge (N-S or N-E)
    const baseBridges = [
      { id: 0, u: 0, v: 1, cx: 146, cy: 132 },
      { id: 1, u: 0, v: 1, cx: 246, cy: 132 },
      { id: 2, u: 1, v: 2, cx: 146, cy: 266 },
      { id: 3, u: 1, v: 2, cx: 246, cy: 266 },
      { id: 4, u: 0, v: 3, cx: 298, cy: 108 },
      { id: 5, u: 1, v: 3, cx: 282, cy: 198 },
      { id: 6, u: 2, v: 3, cx: 298, cy: 288 },
    ];
    const extraBridge = { id: 7, u: 0, v: 2, cx: 66, cy: 198 };

    let has8th = false;
    let curNode = 1;
    let crossed = [];

    const svg = ctx.svg("Konigsberg bridges Eulerian trail", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function activeBridges() {
      return has8th ? [...baseBridges, extraBridge] : baseBridges;
    }

    function resetWalk(start = 1) {
      curNode = start;
      crossed = [];
    }

    function render() {
      layer.replaceChildren();
      const bridges = activeBridges();
      const deg = [0, 0, 0, 0];
      for (const b of bridges) {
        deg[b.u]++;
        deg[b.v]++;
      }
      const oddCount = deg.filter((d) => d % 2 === 1).length;
      const eulerPossible = oddCount === 0 || oddCount === 2;
      const allCrossed = crossed.length === bridges.length;

      // Left river map
      ctx.shape(layer, "rect", {
        x: 16,
        y: 16,
        width: 400,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-sea)",
        stroke: "var(--cb-svg-blue)",
        "stroke-width": 1.6,
      });

      // Draw bridges
      for (const b of bridges) {
        const na = nodes[b.u];
        const nb = nodes[b.v];
        const used = crossed.includes(b.id);
        const canCross = !used && (b.u === curNode || b.v === curNode);
        const pathD = `M ${na.x} ${na.y} Q ${b.cx} ${b.cy} ${nb.x} ${nb.y}`;
        const g = ctx.shape(layer, "g", { class: canCross ? "cb-clickable" : "" });
        ctx.shape(g, "path", {
          d: pathD,
          fill: "none",
          stroke: used ? "var(--cb-svg-mint)" : canCross ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": used ? 6 : canCross ? 6.5 : 4,
          "stroke-dasharray": used ? null : canCross ? null : "6 4",
          "stroke-linecap": "round",
        });
        ctx.shape(g, "path", { d: pathD, fill: "none", stroke: "transparent", "stroke-width": 20 });
        if (canCross) {
          H.makeClickable(
            g,
            () => {
              crossed.push(b.id);
              curNode = b.u === curNode ? b.v : b.u;
              if (crossed.length === bridges.length) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            },
            `Cross bridge ${b.id + 1}`,
          );
        }
      }

      // Draw landmasses
      for (const nd of nodes) {
        const isHere = curNode === nd.id;
        const isOdd = deg[nd.id] % 2 === 1;
        const g = ctx.shape(layer, "g", { class: crossed.length === 0 ? "cb-clickable" : "" });
        ctx.shape(g, "circle", {
          cx: nd.x,
          cy: nd.y,
          r: 32,
          fill: isHere ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)",
          stroke: isHere ? "var(--cb-svg-amber)" : isOdd ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)",
          "stroke-width": isHere ? 3.5 : 2.4,
        });
        ctx.shape(g, "text", { x: nd.x, y: nd.y - 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, nd.label);
        ctx.shape(
          g,
          "text",
          { x: nd.x, y: nd.y + 15, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: isOdd ? "var(--cb-svg-coral-ink)" : "var(--cb-svg-mint-ink)" },
          `deg ${deg[nd.id]}`,
        );
        if (crossed.length === 0) {
          H.makeClickable(
            g,
            () => {
              curNode = nd.id;
              ctx.sfx.pop();
              render();
            },
            `Start on ${nd.label}`,
          );
        }
      }

      // Right Euler Degree Panel
      ctx.shape(layer, "rect", {
        x: 428,
        y: 16,
        width: 196,
        height: 368,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: allCrossed ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": allCrossed ? 2.6 : 1.6,
      });
      ctx.shape(layer, "text", { x: 526, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `${bridges.length} Bridges`);
      ctx.shape(
        layer,
        "text",
        { x: 526, y: 70, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: eulerPossible ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)" },
        `Odd vertices: ${oddCount}`,
      );

      nodes.forEach((nd, i) => {
        const isOdd = deg[i] % 2 === 1;
        ctx.shape(layer, "rect", {
          x: 444,
          y: 90 + i * 44,
          width: 164,
          height: 34,
          rx: 10,
          fill: isOdd ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-mint-fill)",
          stroke: isOdd ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)",
          "stroke-width": 1.4,
        });
        ctx.shape(
          layer,
          "text",
          { x: 526, y: 112 + i * 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: isOdd ? "var(--cb-svg-coral-ink)" : "var(--cb-svg-mint-ink)" },
          `${nd.label}: deg ${deg[i]} (${isOdd ? "Odd" : "Even"})`,
        );
      });

      ctx.shape(
        layer,
        "text",
        { x: 526, y: 294, "text-anchor": "middle", "font-size": 13, "font-weight": 800 },
        `Crossed: ${crossed.length} / ${bridges.length}`,
      );
      ctx.shape(
        layer,
        "text",
        { x: 526, y: 326, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: allCrossed ? "var(--cb-svg-mint)" : eulerPossible ? "var(--cb-svg-blue)" : "var(--cb-svg-coral)" },
        allCrossed ? "🌟 Euler Trail Complete!" : eulerPossible ? "Tap glowing amber bridges!" : "4 odd nodes ⇒ impossible!",
      );
      ctx.shape(
        layer,
        "text",
        { x: 526, y: 356, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        has8th ? "Start at Island or East!" : "Toggle 8th bridge below",
      );

      H.addReadout(ctx, [
        ["Bridges", `${crossed.length} / ${bridges.length}`],
        ["Odd Vertices", `${oddCount}`, eulerPossible ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Euler Trail?", eulerPossible ? "Yes (2 odd)" : "No (4 odd)"],
      ]);
      ctx.status(allCrossed ? "🌟 Crossed all 8 bridges once!" : eulerPossible ? `Crossed ${crossed.length}/${bridges.length} — tap amber bridge!` : "4 odd degrees: Euler proved 7 bridges impossible!", allCrossed ? "good" : eulerPossible ? "" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "7", label: "7 Bridges (1736)" },
          { value: "8", label: "+ 8th Bridge (N–S)" },
        ],
        "7",
        (v) => {
          has8th = v === "8";
          resetWalk(has8th ? 1 : 1);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "✨ Auto-Walk Trail",
        () => {
          has8th = true;
          curNode = 1;
          crossed = [0, 7, 2, 3, 6, 5, 4, 1];
          // Check validity: Island(1)-b0->North(0)-b7->South(2)-b2->Island(1)-b3->South(2)-b6->East(3)-b5->Island(1)... wait let's put an exact valid Euler trail!
          // Valid trail from Island(1) to East(3): 1 -b0-> 0 -b7-> 2 -b2-> 1 -b3-> 2 -b6-> 3 -b4-> 0 -b1-> 1 -b5-> 3!
          crossed = [0, 7, 2, 3, 6, 4, 1, 5];
          curNode = 3;
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Reset Walk", () => {
        resetWalk(1);
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 7. hs: Bipartite Matching & Hall's Marriage Theorem
  function mountBipartiteHallMarriage(ctx) {
    const H = helpers();
    // 4 workers (L0..L3) and 4 tasks (R0..R3)
    const leftLabels = ["W₁", "W₂", "W₃", "W₄"];
    const rightLabels = ["T₁", "T₂", "T₃", "T₄"];
    let scenario = "matchable"; // "matchable" | "hall-fail"
    let edges = [];
    let matched = new Set(); // "l-r"

    function loadScenario(sc) {
      scenario = sc;
      matched.clear();
      if (sc === "matchable") {
        edges = [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 2],
          [2, 0],
          [2, 3],
          [3, 2],
          [3, 3],
        ];
        matched = new Set(["0-0", "1-1", "2-3", "3-2"]);
      } else {
        // W1, W2, W3 ONLY connect to T1, T2 => S={W1,W2,W3} has |S|=3 > |N(S)|=2!
        edges = [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
          [2, 0],
          [2, 1],
          [3, 2],
          [3, 3],
        ];
        matched = new Set(["0-0", "1-1", "3-2"]);
      }
    }

    const svg = ctx.svg("Bipartite matching and Hall marriage theorem", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function findHallViolator() {
      // Check all non-empty subsets S of {0,1,2,3}
      for (let mask = 1; mask < 16; mask++) {
        const Sset = [];
        const nbrs = new Set();
        for (let i = 0; i < 4; i++) {
          if (mask & (1 << i)) {
            Sset.push(i);
            for (const [u, v] of edges) if (u === i) nbrs.add(v);
          }
        }
        if (nbrs.size < Sset.length) {
          return { S: Sset, N: [...nbrs] };
        }
      }
      return null;
    }

    function toggleMatchEdge(u, v) {
      const k = `${u}-${v}`;
      if (matched.has(k)) {
        matched.delete(k);
        ctx.sfx.pop();
      } else {
        // Ensure vertex-disjoint matching: remove conflicting matched edges
        for (const mk of [...matched]) {
          const [mu, mv] = mk.split("-").map(Number);
          if (mu === u || mv === v) matched.delete(mk);
        }
        matched.add(k);
        if (matched.size === 4) ctx.sfx.win();
        else ctx.sfx.chime();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const viol = findHallViolator();

      ctx.shape(layer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 372,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      const lx = 136;
      const rx = 388;
      const ys = [84, 160, 236, 312];

      // Edges
      for (const [u, v] of edges) {
        const k = `${u}-${v}`;
        const on = matched.has(k);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "line", {
          x1: lx,
          y1: ys[u],
          x2: rx,
          y2: ys[v],
          stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": on ? 6 : 2.8,
          "stroke-linecap": "round",
        });
        ctx.shape(g, "line", { x1: lx, y1: ys[u], x2: rx, y2: ys[v], stroke: "transparent", "stroke-width": 18 });
        H.makeClickable(g, () => toggleMatchEdge(u, v), `Toggle match ${leftLabels[u]} to ${rightLabels[v]}`, on);
      }

      const matchedL = new Set([...matched].map((m) => Number(m.split("-")[0])));
      const matchedR = new Set([...matched].map((m) => Number(m.split("-")[1])));

      for (let i = 0; i < 4; i++) {
        const inS = viol && viol.S.includes(i);
        ctx.shape(layer, "circle", {
          cx: lx,
          cy: ys[i],
          r: 24,
          fill: inS ? "var(--cb-svg-coral-fill)" : matchedL.has(i) ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: inS ? "var(--cb-svg-coral)" : matchedL.has(i) ? "var(--cb-svg-mint)" : "var(--cb-svg-blue)",
          "stroke-width": 2.6,
        });
        ctx.shape(layer, "text", { x: lx, y: ys[i] + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, leftLabels[i]);

        const inN = viol && viol.N.includes(i);
        ctx.shape(layer, "circle", {
          cx: rx,
          cy: ys[i],
          r: 24,
          fill: inN ? "var(--cb-svg-amber-fill)" : matchedR.has(i) ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: inN ? "var(--cb-svg-amber)" : matchedR.has(i) ? "var(--cb-svg-mint)" : "var(--cb-svg-blue)",
          "stroke-width": 2.6,
        });
        ctx.shape(layer, "text", { x: rx, y: ys[i] + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, rightLabels[i]);
      }

      // Right Hall's Certificate box
      ctx.shape(layer, "rect", {
        x: 438,
        y: 52,
        width: 170,
        height: 288,
        rx: 18,
        fill: viol ? "var(--cb-svg-coral-fill)" : matched.size === 4 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
        stroke: viol ? "var(--cb-svg-coral)" : matched.size === 4 ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": 2,
      });
      ctx.shape(layer, "text", { x: 523, y: 84, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Hall's Condition");
      ctx.shape(layer, "text", { x: 523, y: 118, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Matched: ${matched.size} / 4`);
      if (viol) {
        ctx.shape(layer, "text", { x: 523, y: 162, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-coral-ink)" }, "Bottleneck S:");
        ctx.shape(layer, "text", { x: 523, y: 186, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `{${viol.S.map((i) => leftLabels[i]).join(",")}} (|S|=${viol.S.length})`);
        ctx.shape(layer, "text", { x: 523, y: 222, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" }, "Neighbors N(S):");
        ctx.shape(layer, "text", { x: 523, y: 246, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `{${viol.N.map((i) => rightLabels[i]).join(",")}} (|N|=${viol.N.length})`);
        ctx.shape(layer, "text", { x: 523, y: 292, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-coral-ink)" }, "|N(S)| < |S| ⇒ Blocked!");
      } else {
        ctx.shape(layer, "text", { x: 523, y: 170, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, "∀S: |N(S)| ≥ |S| ✓");
        ctx.shape(layer, "text", { x: 523, y: 204, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Tap edges to toggle");
        ctx.shape(layer, "text", { x: 523, y: 226, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "a perfect matching!");
      }

      H.addReadout(ctx, [
        ["Matched Pairs", `${matched.size} / 4`, matched.size === 4 ? "var(--cb-svg-mint)" : null],
        ["Hall Condition", viol ? `Fails (|N|=${viol.N.length} < |S|=${viol.S.length})` : "Holds ∀S"],
      ]);
      ctx.status(viol ? `Hall fails on {${viol.S.map((i) => leftLabels[i]).join(",")}}!` : `Matched ${matched.size}/4 pairs — tap edges!`, matched.size === 4 ? "good" : viol ? "warn" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "matchable", label: "✓ Hall Holds" },
          { value: "hall-fail", label: "⚠ Bottleneck" },
        ],
        "matchable",
        (v) => {
          loadScenario(v);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("↺ Clear Matching", () => {
        matched.clear();
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    loadScenario("matchable");
    render();
  }

  // 8. hs: Multinomial Words & Circular Burnside Flips
  function mountMultinomialCircularBurnside(ctx) {
    const H = helpers();
    let mode = "multinomial"; // "multinomial" | "circular"
    const wordPresets = [
      { word: "BEE", counts: [1, 2], total: 3 },
      { word: "BOOK", counts: [1, 2, 1], total: 12 },
      { word: "BANANA", counts: [1, 3, 2], total: 60 },
    ];
    let wIdx = 1;
    let letters = ["B", "O", "O", "K"];
    let selIdx = null;
    const foundWords = new Set(["BOOK"]);

    let seats = 4;
    let rotation = 0;
    let flipped = false;
    let necklaceColors = [0, 0, 1, 2]; // 0=Mint, 1=Amber, 2=Blue

    const svg = ctx.svg("Multinomial words and circular Burnside symmetry", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", {
        x: 16,
        y: 14,
        width: 608,
        height: 372,
        rx: 22,
        fill: "var(--cb-svg-panel)",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.6,
      });

      if (mode === "multinomial") {
        const preset = wordPresets[wIdx];
        const denomStr = preset.counts.map((c) => `${c}!`).join("·");
        ctx.shape(layer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `Anagrams of "${preset.word}": ${preset.word.length}! / (${denomStr}) = ${preset.total}`);

        const tileW = 72;
        const gap = 14;
        const x0 = 320 - (letters.length * tileW + (letters.length - 1) * gap) / 2;
        letters.forEach((ch, idx) => {
          const tx = x0 + idx * (tileW + gap);
          const isSel = selIdx === idx;
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x: tx,
            y: 78,
            width: tileW,
            height: 82,
            rx: 16,
            fill: isSel ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-blue-fill)",
            stroke: isSel ? "var(--cb-svg-amber)" : "var(--cb-svg-blue)",
            "stroke-width": isSel ? 3.5 : 2.2,
          });
          ctx.shape(g, "text", { x: tx + tileW / 2, y: 132, "text-anchor": "middle", "font-size": 34, "font-weight": 800 }, ch);
          H.makeClickable(
            g,
            () => {
              if (selIdx === null) {
                selIdx = idx;
                ctx.sfx.pop();
              } else if (selIdx === idx) {
                selIdx = null;
                ctx.sfx.pop();
              } else {
                [letters[selIdx], letters[idx]] = [letters[idx], letters[selIdx]];
                selIdx = null;
                const w = letters.join("");
                if (!foundWords.has(w)) {
                  foundWords.add(w);
                  ctx.sfx.chime();
                } else {
                  ctx.sfx.pop();
                }
              }
              render();
            },
            `Swap letter ${ch}`,
            isSel,
          );
        });

        ctx.shape(layer, "text", { x: 320, y: 194, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Tap two tiles to swap — identical letters don't create new words!");

        // Discovered anagrams
        const list = [...foundWords].slice(0, 12);
        list.forEach((w, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const bx = 64 + col * 132;
          const by = 220 + row * 46;
          ctx.shape(layer, "rect", { x: bx, y: by, width: 120, height: 36, rx: 10, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 1.4 });
          ctx.shape(layer, "text", { x: bx + 60, y: by + 24, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, w);
        });

        H.addReadout(ctx, [
          ["Word", preset.word],
          ["Multinomial", `${preset.word.length}! / (${denomStr}) = ${preset.total}`],
          ["Found", `${foundWords.size} / ${preset.total}`],
        ]);
        ctx.status(`Anagrams: ${foundWords.size}/${preset.total} (divide out repeated letters!)`, "good");
      } else {
        const pal = [
          { fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
          { fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
          { fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
        ];
        const displayed = Array.from({ length: seats }, (_, i) => {
          const idx = flipped ? (seats - 1 - i + rotation) % seats : (i - rotation + seats * 4) % seats;
          return necklaceColors[idx];
        });
        ctx.shape(layer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `Circular Symmetry: ${seats} Seats · Rotated ${rotation}× · ${flipped ? "Flipped" : "Unflipped"}`);
        ctx.shape(layer, "circle", { cx: 320, cy: 204, r: 108, fill: "none", stroke: "var(--cb-svg-amber)", "stroke-width": 4 });
        if (flipped) {
          ctx.shape(layer, "line", { x1: 320, y1: 68, x2: 320, y2: 340, stroke: "var(--cb-svg-violet)", "stroke-width": 2, "stroke-dasharray": "6 4" });
        }

        for (let i = 0; i < seats; i++) {
          const ang = (i * 2 * Math.PI) / seats - Math.PI / 2;
          const bx = 320 + 108 * Math.cos(ang);
          const by = 204 + 108 * Math.sin(ang);
          const cIdx = displayed[i];
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "circle", { cx: bx, cy: by, r: 28, fill: pal[cIdx].fill, stroke: pal[cIdx].stroke, "stroke-width": 2.8 });
          ctx.shape(g, "text", { x: bx, y: by + 6, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `#${i + 1}`);
          H.makeClickable(
            g,
            () => {
              const rawIdx = flipped ? (seats - 1 - i + rotation) % seats : (i - rotation + seats * 4) % seats;
              necklaceColors[rawIdx] = (necklaceColors[rawIdx] + 1) % 3;
              ctx.sfx.pop();
              render();
            },
            `Cycle bead ${i + 1} color`,
          );
        }

        const distinctCirc = H.fact(seats - 1);
        ctx.shape(layer, "text", { x: 320, y: 360, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cb-svg-mint)" }, `Distinct circular seatings of ${seats} friends: (${seats}−1)! = ${distinctCirc}`);

        H.addReadout(ctx, [
          ["Circular Orders", `(${seats}−1)! = ${distinctCirc}`],
          ["Necklace Flips", `${distinctCirc / 2} (D_${seats} ÷ 2)`],
          ["State", `Rot ${rotation}, ${flipped ? "Flip" : "Direct"}`],
        ]);
        ctx.status(`Rotated ${rotation}× · (${seats}−1)! = ${distinctCirc} circular orders`, "good");
      }
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "multinomial", label: "🔤 Multinomial" },
          { value: "circular", label: "🎡 Circular & Flip" },
        ],
        "multinomial",
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🔄 Rotate / Next Word",
        () => {
          if (mode === "multinomial") {
            wIdx = (wIdx + 1) % wordPresets.length;
            letters = [...wordPresets[wIdx].word];
            foundWords.clear();
            foundWords.add(letters.join(""));
            selIdx = null;
          } else {
            rotation = (rotation + 1) % seats;
          }
          ctx.sfx.pop();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn(
        "🔁 Flip / Shuffle",
        () => {
          if (mode === "multinomial") {
            letters = [...letters].sort(() => Math.random() - 0.5);
            foundWords.add(letters.join(""));
          } else {
            flipped = !flipped;
          }
          ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-amber" },
      ),
    ]);

    render();
  }

  const chapters = [
    {
      id: "choose-committee-ncr",
      tier: "hs",
      icon: "👥",
      title: "Permutations vs Choose nCr",
      prompt: "Pick k teammates, then collapse k! duplicate orderings into C(n,k)!",
      speech: {
        en: "Permutations count every seating order. Divide by k factorial to collapse them into combinations!",
        fr: "Divise les arrangements par k factorielle pour obtenir les combinaisons C(n, k) !",
        zh: "排列数除以 k 的阶乘，把相同小队的不同顺序合并，就得到组合数！",
        yue: "將排列數除以 k 階乘，合併同一隊嘅唔同排法，就係組合數！",
      },
      biggerIdea: {
        summary: "Every committee of k teammates can stand in k! different lines, so dividing P(n,k) by k! bundles all identical teams into one choice.",
        formula: "C(n,k) = P(n,k) / k! = n! / (k!(n−k)!) = C(n, n−k)",
        note: "Choosing k people for the team automatically chooses n−k people for the bench—that's why C(n,k) = C(n,n−k).",
      },
      mount: (ctx) => mountChooseCommittee(helpers().wrapCtx(ctx)),
    },
    {
      id: "pascal-triangle-paths",
      tier: "hs",
      icon: "🔺",
      title: "Pascal's Triangle & Grid Paths",
      prompt: "Tap any Pascal number or walk → and ↑ on the street grid to count paths!",
      speech: {
        en: "Every number in Pascal's triangle adds the two shoulders above it, and equals the grid paths there!",
        fr: "Chaque nombre du triangle de Pascal est la somme des deux au-dessus et compte les chemins !",
        zh: "杨辉三角的每个数等于上方两数之和，也等于网格上的最短路径数！",
        yue: "巴斯卡三角形入面每個數等於上面兩個數相加，亦等於格仔最短路徑數！",
      },
      biggerIdea: {
        summary: "To reach any corner on a city grid, your very last step came from the left or from below—just like adding the two numbers right above in Pascal's Triangle!",
        formula: "C(n,k) = C(n−1,k−1) + C(n−1,k)   and   ∑ C(n,k) = 2ⁿ",
        note: "Each row sum equals 2ⁿ because every of the n items is independently either in or out of a subset.",
      },
      mount: (ctx) => mountPascalTrianglePaths(helpers().wrapCtx(ctx)),
    },
    {
      id: "pigeonhole-proofs-mod",
      tier: "hs",
      icon: "🎯",
      title: "Pigeonhole Modular & Square Proofs",
      prompt: "Drop dots into unit sub-squares or pick integers mod m until a collision forces a proof!",
      speech: {
        en: "Five points inside a unit square must put two in the same quarter, so their distance can never beat root two over two!",
        fr: "Cinq points dans un carré unité en placent deux dans le même quart : distance au plus racine de deux sur deux !",
        zh: "在单位正方形内放入五个点，至少有两点落在同一个象限小格里，距离必不超过二分之根号二！",
        yue: "喺單位正方形入面放五點，一定有兩點跌入同一象限細格，距離最多係二分之根號二！",
      },
      biggerIdea: {
        summary: "Splitting a space into 4 quadrants or m remainder classes turns geometry and number theory into pigeonholes!",
        formula: "5 dots in [0,1]² ⇒ min dist ≤ √2/2  |  m+1 ints ⇒ m | (aᵢ − aⱼ)",
        note: "Drag the 4 corner dots or tap to drop a 5th dot and test the worst-case bound.",
      },
      mount: (ctx) => mountPigeonholeProofsMod(helpers().wrapCtx(ctx)),
    },
    {
      id: "catalan-parentheses-dyck",
      tier: "hs",
      icon: "⛰️",
      title: "Catalan Mountain Dyck Paths",
      prompt: "Climb ↗ Up and ↘ Down to trace valid mountains that never dip under water!",
      speech: {
        en: "Climb up and down without dipping below sea level to build Catalan mountains and balanced brackets!",
        fr: "Monte et descends sans passer sous la mer pour tracer les chemins de Catalan !",
        zh: "向上爬再向下走，不掉进海平面以下，就能画出卡特兰山脉和合法括号！",
        yue: "向上行再向下行，唔跌落海平面以下，就可以畫出卡特蘭山脈同合法括號！",
      },
      biggerIdea: {
        summary: "Every mountain hike that stays above sea level matches a tidy string of opening and closing parentheses—and André's reflection trick counts them cleanly.",
        formula: "C_n = (1/(n+1)) C(2n, n)   (C₂ = 2, C₃ = 5, C₄ = 14)",
        note: "Catalan numbers also count binary trees, polygon triangulations, and stack-sortable permutations.",
      },
      mount: (ctx) => mountCatalanMountainDyck(helpers().wrapCtx(ctx)),
    },
    {
      id: "fibonacci-domino-tilings",
      tier: "hs",
      icon: "🀫",
      title: "Fibonacci Domino Tilings",
      prompt: "Tap board slots to place 1×2 vertical or 2×1 horizontal dominoes and verify F_{n+1} tilings!",
      speech: {
        en: "A two-by-n board ends with either one vertical domino or two horizontal ones, giving the Fibonacci recurrence!",
        fr: "Un plateau deux par n finit par un domino vertical ou deux horizontaux : c'est la suite de Fibonacci !",
        zh: "2乘n棋盘的末尾要么放一块竖骨牌，要么放两块横骨牌，恰好给出斐波那契递推！",
        yue: "2乘n棋盤最尾一係放一塊直骨牌，一係放兩塊橫骨牌，啱啱好得出斐波那契數列！",
      },
      biggerIdea: {
        summary: "Looking at just the rightmost end of a 2×n strip splits all tilings into two non-overlapping families of sizes T(n−1) and T(n−2).",
        formula: "T(n) = T(n − 1) + T(n − 2) = Fₙ₊₁",
        note: "Combinatorial bijections prove Fibonacci identities like ∑ Fᵢ² = Fₙ Fₙ₊₁ geometrically.",
      },
      mount: (ctx) => mountFibonacciDominoTilings(helpers().wrapCtx(ctx)),
    },
    {
      id: "eulerian-konigsberg-bridges",
      tier: "hs",
      icon: "🌉",
      title: "Eulerian Trails & Königsberg",
      prompt: "Cross bridges across the Pregel river, or build an 8th bridge to unlock an Eulerian trail!",
      speech: {
        en: "Euler saw that every intermediate island needs an even number of bridges—until an eighth bridge turns two landmasses even!",
        fr: "Euler a montré qu'il faut zéro ou deux sommets impairs pour traverser chaque pont une seule fois !",
        zh: "欧拉发现只有零个或两个奇数度顶点时，才能一笔画走完所有桥梁！",
        yue: "歐拉發現只有零個或者兩個奇數度頂點時，先至可以一筆畫行晒全部橋！",
      },
      biggerIdea: {
        summary: "Every visit through a landmass uses 2 bridges (in and out), so only the start and end can have odd degree—never 4 landmasses at once!",
        formula: "Eulerian trail exists ⇔ connected & #odd-degree vertices ∈ {0, 2}",
        note: "Add the 8th N–S bridge to drop odd vertices from 4 down to 2 and walk the trail.",
      },
      mount: (ctx) => mountEulerianKonigsbergBridges(helpers().wrapCtx(ctx)),
    },
    {
      id: "bipartite-hall-marriage",
      tier: "hs",
      icon: "💞",
      title: "Bipartite Matching & Hall's Theorem",
      prompt: "Tap edges to match workers to jobs, or spot Hall's bottleneck where |N(S)| < |S|!",
      speech: {
        en: "A perfect matching exists if and only if every subset of workers connects to at least as many distinct jobs!",
        fr: "Le théorème de Hall garantit un couplage parfait si tout sous-ensemble a assez de voisins !",
        zh: "霍尔婚配定理指出：完美匹配存在的充要条件是任意子集连向的邻接点数不少于子集大小！",
        yue: "霍爾定理指出：完美配對存在嘅充要條件係任何子集連出去嘅鄰居數唔少於子集大小！",
      },
      biggerIdea: {
        summary: "If 3 workers together qualify for only 2 tasks, no assignment can ever make all 3 happy—and Hall's Theorem proves that bottlenecks are the ONLY obstruction.",
        formula: "Perfect matching ⇔ ∀S ⊆ L, |N(S)| ≥ |S|",
        note: "Switch to Bottleneck mode to highlight the minimal violating subset S.",
      },
      mount: (ctx) => mountBipartiteHallMarriage(helpers().wrapCtx(ctx)),
    },
    {
      id: "multinomial-circular-burnside",
      tier: "hs",
      icon: "🎡",
      title: "Multinomial Words & Circular Seating",
      prompt: "Swap word letters for n!/(a!b!c!) anagrams or spin circular seats to divide out rotations!",
      speech: {
        en: "Divide by the factorial of repeated letters for anagrams, or divide by n for circular seating around a table!",
        fr: "Divise par les factorielles des répétitions pour les anagrammes, et par n autour d'une table ronde !",
        zh: "排列有重复字母时除以各字母阶乘，围坐圆桌时除以旋转对称数 n 得到 (n−1)!！",
        yue: "排重覆字母要除返各字母階乘，圍坐圓桌要除返旋轉對稱數 n 得到 (n−1)!！",
      },
      biggerIdea: {
        summary: "Symmetry collapses identical configurations into neat equivalence classes: swapping two identical O's in BOOK leaves the word unchanged, and rotating 4 friends around a round table keeps seating order unchanged.",
        formula: "Multinomial = n!/(k₁!k₂!…)  |  Circular = n!/n = (n−1)!",
        note: "Flipping a bracelet in 3D divides again by 2 for dihedral symmetry.",
      },
      mount: (ctx) => mountMultinomialCircularBurnside(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("combinatorics", "u3-hs-combinatorics", chapters);
})();
