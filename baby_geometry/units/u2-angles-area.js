/* Unit 2 · Angles, Shears & Circles (Ages 7–12) */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  const C = window.StemEngines?.common;
  if (!S || !G) return;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, polyStr, lerpPt, fmt } = G;

  // 2.1 Pizza-Wedge Area A = πr² (preserved)
  function mountPiPizzaWedges(ctx) {
    const svg = ctx.svg("Unfold pizza wedges into an interlocking rectangle of width πr and height r", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let N = 12;
    let unfold = 0;
    let animId = 0;
    const R = 88;
    const cx = 320;
    const cy = 178;

    function stopAnim() {
      if (animId) cancelAnimationFrame(animId);
      animId = 0;
    }
    ctx.onCleanup(stopAnim);

    const hUnfold = ctx.handle(handlesLayer, 130, 362, {
      color: "#d97706",
      r: 13,
      label: "⇄",
      pulse: true,
      attrs: { "aria-label": "Unfold pizza wedges into rectangle" },
      onDrag: (px) => {
        stopAnim();
        unfold = clamp((px - 130) / 380, 0, 1);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const dTheta = (2 * Math.PI) / N;
      const halfAngle = dTheta / 2;
      const xEdge = R * Math.cos(halfAngle);
      const yEdge = R * Math.sin(halfAngle);
      const wChord = 2 * yEdge;
      const H = xEdge;
      const halfN = N / 2;
      const totalSpan = (halfN + 0.5) * wChord;
      const startX = cx - totalSpan / 2;

      const wedgeD = `M 0 0 L ${xEdge.toFixed(2)} ${(-yEdge).toFixed(2)} A ${R} ${R} 0 0 1 ${xEdge.toFixed(2)} ${yEdge.toFixed(2)} Z`;
      const crustD = `M ${xEdge.toFixed(2)} ${(-yEdge).toFixed(2)} A ${R} ${R} 0 0 1 ${xEdge.toFixed(2)} ${yEdge.toFixed(2)}`;

      for (let k = 0; k < N; k++) {
        const a0 = -Math.PI / 2 + (k + 0.5) * dTheta;
        const isEven = k % 2 === 0;
        const j = Math.floor(k / 2);
        const a1 = isEven ? -Math.PI / 2 : Math.PI / 2;
        const tx1 = isEven ? startX + (j + 0.5) * wChord : startX + (j + 1) * wChord;
        const ty1 = isEven ? cy + H / 2 : cy - H / 2;

        const da = ((a1 - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        const angDeg = ((a0 + da * unfold) * 180) / Math.PI;
        const tx = cx + (tx1 - cx) * unfold;
        const ty = cy + (ty1 - cy) * unfold;

        const g = ctx.shape(drawLayer, "g", {
          transform: `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${angDeg.toFixed(2)})`,
        });
        ctx.shape(g, "path", {
          d: wedgeD,
          fill: isEven ? "var(--geo-svg-pizza-a)" : "var(--geo-svg-pizza-b)",
          stroke: "var(--geo-svg-pizza-crust)",
          "stroke-width": N >= 24 ? 1.1 : 1.7,
          "stroke-linejoin": "round",
        });
        ctx.shape(g, "path", {
          d: crustD,
          fill: "none",
          stroke: "var(--geo-svg-amber)",
          "stroke-width": 4.2,
          "stroke-linecap": "round",
        });
      }

      if (unfold > 0.78) {
        const rectW = halfN * wChord;
        const alpha = clamp((unfold - 0.78) / 0.22, 0, 1);
        ctx.shape(drawLayer, "rect", { x: startX + 0.25 * wChord, y: cy - H / 2, width: rectW, height: H, fill: "none", stroke: "var(--geo-svg-green)", "stroke-width": 2.4, "stroke-dasharray": "6 4", opacity: alpha });
        ctx.shape(drawLayer, "text", { x: cx, y: cy - H / 2 - 18, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--geo-svg-green)", opacity: alpha }, `Width ≈ πr (${(halfN * 2 * Math.sin(Math.PI / N)).toFixed(3)} r)`);
        ctx.shape(drawLayer, "text", { x: Math.min(596, startX + totalSpan + 16), y: cy + 5, "text-anchor": "start", "font-size": 14, "font-weight": 800, fill: "var(--geo-svg-blue)", opacity: alpha }, "h ≈ r");
      }

      ctx.shape(drawLayer, "line", { x1: 130, y1: 362, x2: 510, y2: 362, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 130, y1: 362, x2: 130 + unfold * 380, y2: 362, stroke: "var(--geo-svg-amber)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: 116, y: 366, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, "Circle");
      ctx.shape(drawLayer, "text", { x: 524, y: 366, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-green)" }, "πr × r");
      moveHandle(hUnfold, 130 + unfold * 380, 362);

      const polyAreaOverR2 = 0.5 * N * Math.sin((2 * Math.PI) / N);
      const widthOverR = N * Math.sin(Math.PI / N);
      const heightOverR = Math.cos(Math.PI / N);

      ctx.status(
        unfold > 0.95
          ? `🌟 ${N} wedges interlock into a (${widthOverR.toFixed(3)}r) × (${heightOverR.toFixed(3)}r) shape → Area → πr²!`
          : "Drag ⇄ to split and interlock the pizza wedges into a near-rectangle!",
        unfold > 0.95 ? "good" : "",
      );

      addReadout(ctx, [
        ["Wedges (N)", String(N)],
        ["Width (≈ πr)", `${widthOverR.toFixed(4)} r`],
        ["Height (≈ r)", `${heightOverR.toFixed(4)} r`],
        ["Area (→ πr²)", `${polyAreaOverR2.toFixed(4)} r²`, N >= 24 ? "var(--success)" : undefined],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([4, 8, 12, 16, 24, 32].map((nVal) => ({ value: nVal, label: `${nVal}` })), N, (v) => {
        N = Number(v);
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Unfold", () => {
        stopAnim();
        unfold = 0;
        const t0 = performance.now();
        const step = (now) => {
          unfold = clamp((now - t0) / 1400, 0, 1);
          render();
          if (unfold < 1) animId = requestAnimationFrame(step);
          else {
            animId = 0;
            ctx.sfx.win();
          }
        };
        animId = requestAnimationFrame(step);
      }, { className: "geo-btn-amber" }),
      ctx.btn("↺ Circle", () => {
        stopAnim();
        unfold = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2.2 Similar Triangles & Shadow Height (preserved)
  function mountSimilarTrianglesShadow(ctx) {
    const svg = ctx.svg("Match shadow ratios of a redwood tree and a hiker using similar triangles", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const yG = 324;
    const xTree = 154;
    const pxPerM = 13;

    let treeH = 14;
    let hikerH = 2.0;
    let sunDeg = 42;
    let hikerX = 382;
    let mysteryH = false;

    const hSun = ctx.handle(handlesLayer, 90, 90, {
      color: "#d97706",
      r: 14,
      label: "☀",
      pulse: true,
      attrs: { "aria-label": "Drag sun angle" },
      onDrag: (px, py) => {
        const yTop = yG - treeH * pxPerM;
        const dx = Math.max(12, xTree - px);
        const dy = Math.max(8, yTop - py);
        sunDeg = clamp((Math.atan2(dy, dx) * 180) / Math.PI, 28, 68);
        render();
      },
    });

    const hHiker = ctx.handle(handlesLayer, hikerX, yG - hikerH * pxPerM, {
      color: "#0284c7",
      r: 12,
      label: "🥾",
      attrs: { "aria-label": "Drag hiker along the ground" },
      onDrag: (px) => {
        hikerX = clamp(px, 210, 515);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const rad = (sunDeg * Math.PI) / 180;
      const tanA = Math.max(0.45, Math.tan(rad));
      const treePx = treeH * pxPerM;
      const hikerPx = hikerH * pxPerM;
      const yTreeTop = yG - treePx;
      const yHikerTop = yG - hikerPx;

      const sTreeM = treeH / tanA;
      const sHikerM = hikerH / tanA;
      const xTreeTip = xTree + sTreeM * pxPerM;
      const xHikerTip = hikerX + sHikerM * pxPerM;

      ctx.shape(drawLayer, "rect", { x: 24, y: yG, width: 592, height: 52, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "line", { x1: 24, y1: yG, x2: 616, y2: yG, stroke: "var(--ink)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "polygon", { points: `${xTree},${yG} ${xTree},${yTreeTop} ${xTreeTip.toFixed(1)},${yG}`, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.65, stroke: "var(--geo-svg-green)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "polygon", { points: `${hikerX},${yG} ${hikerX},${yHikerTop} ${xHikerTip.toFixed(1)},${yG}`, fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.78, stroke: "var(--geo-svg-blue)", "stroke-width": 2.2 });

      const sunX = clamp(xTree - 74 * Math.cos(rad), 44, xTree - 20);
      const sunY = clamp(yTreeTop - 74 * Math.sin(rad), 38, yTreeTop - 16);
      ctx.shape(drawLayer, "line", { x1: sunX, y1: sunY, x2: xTreeTip, y2: yG, stroke: "var(--geo-svg-amber)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "line", { x1: hikerX - 48 * Math.cos(rad), y1: yHikerTop - 48 * Math.sin(rad), x2: xHikerTip, y2: yG, stroke: "var(--geo-svg-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      ctx.shape(drawLayer, "rect", { x: xTree - 7, y: yTreeTop + 28, width: 14, height: treePx - 28, rx: 4, fill: "var(--geo-svg-trunk)" });
      ctx.shape(drawLayer, "polygon", { points: `${xTree},${yTreeTop} ${xTree - 34},${yTreeTop + 72} ${xTree + 34},${yTreeTop + 72}`, fill: "var(--geo-svg-foliage-a)" });
      ctx.shape(drawLayer, "polygon", { points: `${xTree},${yTreeTop + 42} ${xTree - 42},${yTreeTop + 114} ${xTree + 42},${yTreeTop + 114}`, fill: "var(--geo-svg-foliage-b)" });

      ctx.shape(drawLayer, "line", { x1: hikerX, y1: yG, x2: hikerX, y2: yHikerTop + 8, stroke: "var(--geo-svg-blue)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: hikerX, cy: yHikerTop + 5, r: 6, fill: "var(--geo-svg-blue)" });

      ctx.shape(drawLayer, "line", { x1: xTree, y1: yG + 4, x2: xTreeTip, y2: yG + 4, stroke: "var(--geo-svg-green)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: hikerX, y1: yG + 10, x2: xHikerTip, y2: yG + 10, stroke: "var(--geo-svg-blue)", "stroke-width": 5, "stroke-linecap": "round" });

      ctx.shape(drawLayer, "path", { d: `M ${(xTreeTip - 24).toFixed(1)} ${yG} A 24 24 0 0 1 ${(xTreeTip - 24 * Math.cos(rad)).toFixed(1)} ${(yG - 24 * Math.sin(rad)).toFixed(1)}`, fill: "none", stroke: "var(--geo-svg-amber)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "path", { d: `M ${(xHikerTip - 18).toFixed(1)} ${yG} A 18 18 0 0 1 ${(xHikerTip - 18 * Math.cos(rad)).toFixed(1)} ${(yG - 18 * Math.sin(rad)).toFixed(1)}`, fill: "none", stroke: "var(--geo-svg-amber)", "stroke-width": 2.4 });

      ctx.shape(drawLayer, "text", { x: xTree - 16, y: (yG + yTreeTop) / 2, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-green)" }, mysteryH ? "H = ?" : `H = ${treeH}m`);
      ctx.shape(drawLayer, "text", { x: (xTree + xTreeTip) / 2, y: yG + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-green)" }, `S = ${sTreeM.toFixed(1)}m`);
      ctx.shape(drawLayer, "text", { x: hikerX + 12, y: yHikerTop - 6, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, `h = ${hikerH.toFixed(1)}m`);
      ctx.shape(drawLayer, "text", { x: (hikerX + xHikerTip) / 2, y: yG + 38, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, `s = ${sHikerM.toFixed(2)}m`);

      moveHandle(hSun, sunX, sunY);
      moveHandle(hHiker, hikerX, yHikerTop - 16);

      ctx.status(`Matching sun angle θ = ${sunDeg.toFixed(0)}° locks H/S = h/s = ${tanA.toFixed(2)} everywhere!`, "good");
      addReadout(ctx, [
        ["Hiker (h / s)", `${hikerH.toFixed(1)} / ${sHikerM.toFixed(2)} = ${tanA.toFixed(2)}`],
        ["Tree Shadow S", `${sTreeM.toFixed(2)} m`],
        ["Scale (S / s)", `${(sTreeM / sHikerM).toFixed(2)}×`],
        ["Tree Height H", mysteryH ? "? (h·S/s)" : `${treeH.toFixed(1)} m`, "var(--success)"],
      ]);
    }

    let mysteryBtn = null;
    const treeChips = ctx.chipGroup([10, 14, 16].map((hVal) => ({ value: hVal, label: `H ${hVal}m` })), treeH, (v) => {
      treeH = Number(v);
      if (mysteryH) {
        mysteryH = false;
        if (mysteryBtn) {
          mysteryBtn.setAttribute("aria-pressed", "false");
          mysteryBtn.textContent = "❓ Mystery H";
        }
      }
      render();
    });
    ctrlRow(ctx, [treeChips]);
    ctrlRow(ctx, [
      ctx.chipGroup([1.5, 2.0, 2.5].map((hVal) => ({ value: hVal, label: `h ${hVal}m` })), hikerH, (v) => {
        hikerH = Number(v);
        render();
      }),
    ]);
    mysteryBtn = ctx.btn("❓ Mystery H", (e) => {
      mysteryH = !mysteryH;
      e.currentTarget.setAttribute("aria-pressed", String(mysteryH));
      e.currentTarget.textContent = mysteryH ? "👁 Reveal H" : "❓ Mystery H";
      treeChips.setValue(mysteryH ? "__hidden__" : treeH);
      ctx.sfx.pop();
      render();
    }, { pressed: mysteryH, className: "geo-btn-amber" });
    ctrlRow(ctx, [mysteryBtn]);

    render();
  }

  // 2.3 Polygon Diagonal Drawer (preserved)
  function mountPolygonDiagonals(ctx) {
    const svg = ctx.svg("Connect non-adjacent corners to slice polygon into triangles", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let n = 5;
    let diagonals = [];
    let selected = null;
    let badMsg = "";
    const palette = ["#d4f3e5", "#d9effd", "#fde9c6", "#ede6fe", "#fce0ee", "#ffe2d2"];

    const verts = (num) =>
      Array.from({ length: num }, (_, i) => {
        const ang = (i / num) * Math.PI * 2 - Math.PI / 2;
        return [320 + 144 * Math.cos(ang), 202 + 144 * Math.sin(ang)];
      });

    function diagCrosses(a, b, c, d) {
      if (a === c || a === d || b === c || b === d) return false;
      const between = (x, lo, hi) => (lo < hi ? x > lo && x < hi : x > lo || x < hi);
      return between(c, a, b) !== between(d, a, b);
    }

    function isAdjacent(i, j, num) {
      const diff = Math.abs(i - j);
      return diff === 0 || diff === 1 || diff === num - 1;
    }

    function tryAddDiagonal(u, v) {
      const a = Math.min(u, v);
      const b = Math.max(u, v);
      if (isAdjacent(a, b, n)) {
        badMsg = "Sides already touch! Pick two corners across the middle.";
        ctx.sfx.boing();
        render();
        return;
      }
      if (diagonals.some(([x, y]) => x === a && y === b)) {
        badMsg = "That diagonal is already drawn!";
        ctx.sfx.boing();
        render();
        return;
      }
      if (diagonals.some(([x, y]) => diagCrosses(a, b, x, y))) {
        badMsg = "Oops — diagonals must not cross each other!";
        ctx.sfx.boing();
        render();
        return;
      }
      badMsg = "";
      diagonals.push([a, b]);
      ctx.sfx[diagonals.length === n - 3 ? "win" : "pop"]();
      render();
    }

    function collectTriangles(pts) {
      const adj = Array.from({ length: n }, (_, i) => new Set([(i + 1) % n, (i + n - 1) % n]));
      for (const [a, b] of diagonals) {
        adj[a].add(b);
        adj[b].add(a);
      }
      const tris = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (!adj[i].has(j)) continue;
          for (let k = j + 1; k < n; k++) {
            if (adj[i].has(k) && adj[j].has(k)) tris.push([pts[i], pts[j], pts[k]]);
          }
        }
      }
      return tris;
    }

    const cornerHandles = Array.from({ length: 8 }, (_, i) =>
      ctx.handle(handlesLayer, 320, 200, {
        color: "#0f6e56",
        r: 13,
        label: String(i + 1),
        attrs: { "aria-label": "Corner " + (i + 1) },
        onDrag: {
          onStart: () => {
            if (i >= n) return;
            if (selected === null) {
              selected = i;
              badMsg = "";
              ctx.sfx.pop();
              render();
            } else if (selected === i) {
              selected = null;
              render();
            } else {
              const prev = selected;
              selected = null;
              tryAddDiagonal(prev, i);
            }
          },
          onEnd: (px, py) => {
            if (selected === null) return;
            const pts = verts(n);
            const hitIdx = pts.findIndex(([vx, vy], j) => j !== selected && Math.hypot(px - vx, py - vy) < 34);
            if (hitIdx >= 0) {
              const prev = selected;
              selected = null;
              tryAddDiagonal(prev, hitIdx);
            }
          },
        },
      }),
    );

    function render() {
      drawLayer.replaceChildren();
      const pts = verts(n);
      ctx.shape(drawLayer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: "var(--geo-svg-cream-fill)", stroke: "#0f6e56", "stroke-width": 4 });

      for (const [idx, tri] of collectTriangles(pts).entries()) {
        ctx.shape(drawLayer, "polygon", { points: tri.map((p) => p.join(",")).join(" "), fill: palette[idx % palette.length], "fill-opacity": 0.72, stroke: "none" });
      }
      for (const [a, b] of diagonals) {
        ctx.shape(drawLayer, "line", { x1: pts[a][0], y1: pts[a][1], x2: pts[b][0], y2: pts[b][1], stroke: "#6d28d9", "stroke-width": 3.5, "stroke-linecap": "round" });
      }
      cornerHandles.forEach((h, i) => {
        if (i >= n) h.style.display = "none";
        else {
          h.style.display = "";
          moveHandle(h, pts[i][0], pts[i][1], selected === i ? "#d97706" : "#0f6e56");
        }
      });

      const needed = n - 3;
      const done = diagonals.length === needed;
      if (badMsg) ctx.status(badMsg, "warn");
      else if (done) ctx.status(`🌟 All ${n - 2} triangles found! Total angles = ${(n - 2) * 180}°.`, "good");
      else if (selected !== null) ctx.status(`Corner ${selected + 1} picked — tap another corner across the shape!`);
      else ctx.status(`Draw ${needed - diagonals.length} more non-crossing diagonal(s).`);

      addReadout(ctx, [
        ["Polygon Sides (n)", String(n)],
        ["Diagonals Drawn", `${diagonals.length} / ${needed}`],
        ["Triangles Built", `${diagonals.length + 1} / ${n - 2}`],
        ["Total Angles", `${(n - 2) * 180}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([4, 5, 6, 7, 8].map((k) => ({ value: k, label: `${k}-gon` })), n, (v) => {
        n = Number(v);
        diagonals = [];
        selected = null;
        badMsg = "";
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("✨ Auto-fan", () => {
        diagonals = [];
        for (let k = 2; k <= n - 2; k++) diagonals.push([0, k]);
        selected = null;
        badMsg = "";
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Clear", () => {
        diagonals = [];
        selected = null;
        badMsg = "";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2.4 Pythagorean Shear Proof (preserved)
  function mountPythagorasShear(ctx) {
    const svg = ctx.svg("Pythagorean shear proof: slide squares a² + b² into c²", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let legRatio = 0.56;
    let t = 0;
    let animId = 0;
    function stopAnim() {
      if (animId) cancelAnimationFrame(animId);
      animId = 0;
    }
    ctx.onCleanup(stopAnim);

    const baseAx = 246;
    const baseBx = 394;
    const baseHy = 204;
    const cLen = baseBx - baseAx;

    const apexHandle = ctx.handle(handlesLayer, 320, 130, {
      color: "#0f6e56",
      r: 11,
      pulse: true,
      attrs: { "aria-label": "Right-angle apex" },
      onDrag: (px) => {
        stopAnim();
        legRatio = clamp((px - baseAx) / cLen, 0.2, 0.8);
        render();
      },
    });
    const proofHandle = ctx.handle(handlesLayer, 140, 368, {
      color: "#6d28d9",
      r: 12,
      label: "⇄",
      attrs: { "aria-label": "Shear proof progress" },
      onDrag: (px) => {
        stopAnim();
        t = clamp((px - 140) / 360, 0, 1);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const ang = legRatio * Math.PI * 0.6 + Math.PI * 0.2;
      const r = cLen / 2;
      const Cpt = [baseAx + r - r * Math.cos(ang), baseHy - r * Math.sin(ang)];
      const A = [baseAx, baseHy];
      const B = [baseBx, baseHy];

      const dxAC = Cpt[0] - A[0];
      const dyAC = Cpt[1] - A[1];
      const sqAC = [A, Cpt, [Cpt[0] + dyAC, Cpt[1] - dxAC], [A[0] + dyAC, A[1] - dxAC]];

      const dxCB = B[0] - Cpt[0];
      const dyCB = B[1] - Cpt[1];
      const sqCB = [Cpt, B, [B[0] + dyCB, B[1] - dxCB], [Cpt[0] + dyCB, Cpt[1] - dxCB]];

      const A2 = [A[0], A[1] + cLen];
      const B2 = [B[0], B[1] + cLen];
      const CdropTop = [Cpt[0], baseHy];
      const CdropBot = [Cpt[0], baseHy + cLen];

      const u1 = clamp(t * 2, 0, 1);
      const u2 = clamp(t * 2 - 1, 0, 1);

      const leftMid = [A, Cpt, [Cpt[0], Cpt[1] - cLen], [A[0], A[1] - cLen]];
      const leftFinal = [A, CdropTop, CdropBot, A2];
      const rightMid = [Cpt, B, [B[0], B[1] - cLen], [Cpt[0], Cpt[1] - cLen]];
      const rightFinal = [CdropTop, B, B2, CdropBot];

      const leftPoly = t <= 0.5 ? sqAC.map((p, i) => lerpPt(p, leftMid[i], u1)) : leftMid.map((p, i) => lerpPt(p, leftFinal[i], u2));
      const rightPoly = t <= 0.5 ? sqCB.map((p, i) => lerpPt(p, rightMid[i], u1)) : rightMid.map((p, i) => lerpPt(p, rightFinal[i], u2));

      ctx.shape(drawLayer, "rect", { x: A[0], y: baseHy, width: cLen, height: cLen, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: Cpt[0], y1: baseHy, x2: Cpt[0], y2: baseHy + cLen, stroke: "var(--muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "polygon", { points: polyStr(leftPoly), fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.82, stroke: "var(--geo-svg-blue)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "polygon", { points: polyStr(rightPoly), fill: "var(--geo-svg-amber-fill)", "fill-opacity": 0.82, stroke: "var(--geo-svg-amber)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "polygon", { points: polyStr([A, B, Cpt]), fill: "var(--geo-svg-green-fill)", stroke: "var(--geo-svg-green)", "stroke-width": 3 });

      const lc = leftPoly.reduce((acc, p) => [acc[0] + p[0] / 4, acc[1] + p[1] / 4], [0, 0]);
      const rc = rightPoly.reduce((acc, p) => [acc[0] + p[0] / 4, acc[1] + p[1] / 4], [0, 0]);
      ctx.shape(drawLayer, "text", { x: lc[0], y: lc[1] + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--geo-svg-blue)" }, "b²");
      ctx.shape(drawLayer, "text", { x: rc[0], y: rc[1] + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--geo-svg-amber)" }, "a²");
      ctx.shape(drawLayer, "text", { x: (A[0] + B[0]) / 2, y: baseHy + cLen + 18, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "c²");

      ctx.shape(drawLayer, "line", { x1: 140, y1: 368, x2: 500, y2: 368, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 140, y1: 368, x2: 140 + t * 360, y2: 368, stroke: "#0f6e56", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(apexHandle, Cpt[0], Cpt[1]);
      moveHandle(proofHandle, 140 + t * 360, 368);

      const bUnit = (Math.hypot(Cpt[0] - A[0], Cpt[1] - A[1]) / cLen) * 5;
      const aUnit = (Math.hypot(B[0] - Cpt[0], B[1] - Cpt[1]) / cLen) * 5;
      ctx.status(
        t > 0.96 ? "🌟 Exact match! Both sheared pieces fill c² with zero gap!" : "Drag the ⇄ proof knob to shear a² and b² into c²!",
        t > 0.96 ? "good" : "",
      );
      addReadout(ctx, [
        ["a² + b²", `${(aUnit * aUnit).toFixed(2)} + ${(bUnit * bUnit).toFixed(2)}`],
        ["c²", "25.00"],
        ["Proof Step", `${Math.round(t * 100)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Animate", () => {
        stopAnim();
        t = 0;
        const start = performance.now();
        const step = (now) => {
          t = clamp((now - start) / 2200, 0, 1);
          render();
          if (t < 1) animId = requestAnimationFrame(step);
          else {
            animId = 0;
            ctx.sfx.win();
          }
        };
        animId = requestAnimationFrame(step);
      }, { className: "geo-btn-mint" }),
      ctx.btn("3-4-5 Right △", () => {
        stopAnim();
        legRatio = 0.64;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Reset", () => {
        stopAnim();
        t = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2.5 Protractor & Angle Pairs (NEW 7-12)
  function mountAngleProtractors(ctx) {
    const svg = ctx.svg("Interactive protractor showing acute, right, obtuse, and complementary/supplementary angles", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 320;
    const cy = 278;
    const R = 165;
    let angleDeg = 55;
    let pairMode = "supp"; // "comp" | "supp" | "single"

    const hRay = ctx.handle(handlesLayer, cx + R, cy, {
      color: "#0f6e56",
      r: 13,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Swing angle ray" },
      onDrag: (px, py) => {
        let deg = (Math.atan2(cy - py, px - cx) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        if (pairMode === "comp") deg = clamp(deg, 5, 85);
        else if (pairMode === "supp") deg = clamp(deg, 5, 175);
        else deg = clamp(deg, 5, 355);
        angleDeg = Math.round(deg);
        render();
      },
    });

    function arcPath(r, a0Deg, a1Deg) {
      const a0 = (-a0Deg * Math.PI) / 180;
      const a1 = (-a1Deg * Math.PI) / 180;
      const x0 = cx + r * Math.cos(a0);
      const y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      const large = Math.abs(a1Deg - a0Deg) > 180 ? 1 : 0;
      const sweep = a1Deg >= a0Deg ? 0 : 1;
      return `M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} ${sweep} ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
    }

    function render() {
      drawLayer.replaceChildren();
      const maxDeg = pairMode === "comp" ? 90 : pairMode === "supp" ? 180 : 360;
      if (angleDeg > maxDeg) angleDeg = maxDeg - 10;

      // Protractor body
      if (pairMode === "single") {
        ctx.shape(drawLayer, "circle", { cx, cy: 210, r: 145, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      } else {
        ctx.shape(drawLayer, "path", { d: `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy} Z`, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      }
      const baseCy = pairMode === "single" ? 210 : cy;
      const radR = pairMode === "single" ? 145 : R;

      // Degree ticks
      for (let d = 0; d <= (pairMode === "single" ? 350 : 180); d += 10) {
        const a = (-d * Math.PI) / 180;
        const inner = d % 30 === 0 ? radR - 14 : radR - 7;
        ctx.shape(drawLayer, "line", {
          x1: cx + inner * Math.cos(a),
          y1: baseCy + inner * Math.sin(a),
          x2: cx + radR * Math.cos(a),
          y2: baseCy + radR * Math.sin(a),
          stroke: "var(--muted)",
          "stroke-width": d % 30 === 0 ? 1.8 : 1,
        });
      }

      // Colored sectors using helper tuned to baseCy
      const drawSector = (r, d0, d1, fill, stroke) => {
        const a0 = (-d0 * Math.PI) / 180;
        const a1 = (-d1 * Math.PI) / 180;
        const x0 = cx + r * Math.cos(a0);
        const y0 = baseCy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1);
        const y1 = baseCy + r * Math.sin(a1);
        const large = Math.abs(d1 - d0) > 180 ? 1 : 0;
        ctx.shape(drawLayer, "path", {
          d: `M ${cx} ${baseCy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 0 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`,
          fill,
          "fill-opacity": 0.6,
          stroke,
          "stroke-width": 2.4,
        });
      };

      drawSector(radR * 0.62, 0, angleDeg, "var(--geo-svg-green-fill)", "var(--geo-svg-green)");
      if (pairMode === "comp") {
        drawSector(radR * 0.62, angleDeg, 90, "var(--geo-svg-amber-fill)", "var(--geo-svg-amber)");
      } else if (pairMode === "supp") {
        drawSector(radR * 0.62, angleDeg, 180, "var(--geo-svg-blue-fill)", "var(--geo-svg-blue)");
      }

      // Rays
      const rayA = (-angleDeg * Math.PI) / 180;
      const hx = cx + radR * Math.cos(rayA);
      const hy = baseCy + radR * Math.sin(rayA);
      ctx.shape(drawLayer, "line", { x1: cx, y1: baseCy, x2: cx + radR, y2: baseCy, stroke: "var(--ink)", "stroke-width": 3.2 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: baseCy, x2: hx, y2: hy, stroke: "#0f6e56", "stroke-width": 3.6 });

      const kind = angleDeg < 89 ? "Acute (< 90°)" : angleDeg <= 91 ? "Right (= 90°)" : angleDeg < 179 ? "Obtuse (90°–180°)" : angleDeg <= 181 ? "Straight (= 180°)" : "Reflex (> 180°)";
      moveHandle(hRay, hx, hy);

      const partner = pairMode === "comp" ? 90 - angleDeg : pairMode === "supp" ? 180 - angleDeg : 360 - angleDeg;
      ctx.status(`${angleDeg}° is ${kind}!`, angleDeg === 90 ? "good" : "");
      addReadout(ctx, [
        ["Angle θ", `${angleDeg}°`],
        ["Classification", kind],
        [pairMode === "comp" ? "Complement (90°−θ)" : pairMode === "supp" ? "Supplement (180°−θ)" : "Reflex Partner", `${partner}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "supp", label: "Supplement 180°" },
          { value: "comp", label: "Complement 90°" },
          { value: "single", label: "Full 360°" },
        ],
        pairMode,
        (v) => {
          pairMode = v;
          if (pairMode === "comp") angleDeg = clamp(angleDeg, 10, 80);
          else if (pairMode === "supp") angleDeg = clamp(angleDeg, 10, 170);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("90° Right", () => {
        if (pairMode === "comp") pairMode = "supp";
        angleDeg = 90;
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("45° Half-Right", () => {
        angleDeg = 45;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 2.6 Parallel Lines & Transversal (NEW 7-12)
  function mountParallelTransversals(ctx) {
    const svg = ctx.svg("Parallel lines cut by a transversal line with live angle pairs", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const y1 = 132;
    const y2 = 272;
    let xTop = 365;
    let xBot = 275;

    const hTop = ctx.handle(handlesLayer, xTop, y1, {
      color: "#0f6e56",
      r: 12,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag top intersection" },
      onDrag: (px) => {
        xTop = clamp(px, 140, 500);
        render();
      },
    });
    const hBot = ctx.handle(handlesLayer, xBot, y2, {
      color: "#0284c7",
      r: 12,
      label: "Q",
      attrs: { "aria-label": "Drag bottom intersection" },
      onDrag: (px) => {
        xBot = clamp(px, 140, 500);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      // Parallel rails
      for (const y of [y1, y2]) {
        ctx.shape(drawLayer, "line", { x1: 60, y1: y, x2: 580, y2: y, stroke: "var(--ink)", "stroke-width": 3.5 });
        ctx.shape(drawLayer, "polyline", { points: `112,${y - 6} 124,${y} 112,${y + 6}`, fill: "none", stroke: "#0f6e56", "stroke-width": 2.4 });
      }

      const dx = xTop - xBot;
      const dy = y1 - y2; // -140
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      ctx.shape(drawLayer, "line", {
        x1: clamp(xBot - ux * 110, 30, 610),
        y1: clamp(y2 - uy * 110, 20, 380),
        x2: clamp(xTop + ux * 110, 30, 610),
        y2: clamp(y1 + uy * 110, 20, 380),
        stroke: "#6d28d9",
        "stroke-width": 3.5,
      });

      const thetaRad = Math.atan2(y2 - y1, xTop - xBot); // angle with +x axis in (0, pi)
      const alpha = Math.round((thetaRad * 180) / Math.PI);
      const beta = 180 - alpha;

      // Highlight acute vs obtuse angle wedges at both intersections
      const drawWedge = (cx, cy, aStart, aEnd, fill) => {
        const r = 34;
        const p1 = [cx + r * Math.cos(aStart), cy - r * Math.sin(aStart)];
        const p2 = [cx + r * Math.cos(aEnd), cy - r * Math.sin(aEnd)];
        ctx.shape(drawLayer, "path", {
          d: `M ${cx} ${cy} L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A ${r} ${r} 0 0 0 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} Z`,
          fill,
          "fill-opacity": 0.65,
        });
      };

      // Angle above +x ray and along upward transversal
      drawWedge(xTop, y1, 0, thetaRad, "var(--geo-svg-amber-fill)");
      drawWedge(xBot, y2, 0, thetaRad, "var(--geo-svg-amber-fill)");
      drawWedge(xTop, y1, Math.PI, Math.PI + thetaRad, "var(--geo-svg-green-fill)");
      drawWedge(xBot, y2, thetaRad, Math.PI, "var(--geo-svg-blue-fill)");

      C.callout(ctx, drawLayer, xTop + 44, y1 - 24, `α=${alpha}°`, { fontSize: 11, stroke: "var(--geo-svg-amber)" });
      C.callout(ctx, drawLayer, xBot + 44, y2 - 24, `α=${alpha}°`, { fontSize: 11, stroke: "var(--geo-svg-amber)" });
      C.callout(ctx, drawLayer, xTop - 44, y1 + 24, `α=${alpha}°`, { fontSize: 11, stroke: "var(--geo-svg-green)" });
      C.callout(ctx, drawLayer, xBot - 44, y2 - 24, `β=${beta}°`, { fontSize: 11, stroke: "var(--geo-svg-blue)" });

      moveHandle(hTop, xTop, y1);
      moveHandle(hBot, xBot, y2);

      ctx.status(`Corresponding & alternate interior angles lock at ${alpha}° while co-interior pairs sum to 180°!`, alpha === 90 ? "good" : "");
      addReadout(ctx, [
        ["Corresponding Pair", `${alpha}° = ${alpha}°`],
        ["Alternate Interior", `${alpha}° = ${alpha}°`],
        ["Co-Interior Sum", `${alpha}° + ${beta}° = 180°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("90° Perpendicular", () => {
        xTop = 320;
        xBot = 320;
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("60° Slant", () => {
        xBot = 280;
        xTop = 361;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 2.7 Triangle Inequality Rods (NEW 7-12)
  function mountTriangleInequality(ctx) {
    const svg = ctx.svg("Adjust side lengths a, b, c to test when three rods can close into a triangle", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const scale = 22;
    let a = 6.0;
    let b = 5.0;
    let c = 8.0;
    const baseY = 264;

    const hC = ctx.handle(handlesLayer, 320 + (c * scale) / 2, baseY, {
      color: "#0f6e56",
      r: 12,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Change base length c" },
      onDrag: (px) => {
        const half = clamp(px - 320, 2.5 * scale, 12.5 * scale);
        c = Math.round((half * 2 / scale) * 2) / 2;
        render();
      },
    });
    const hA = ctx.handle(handlesLayer, 140, 344, {
      color: "#0284c7",
      r: 11,
      label: "a",
      attrs: { "aria-label": "Adjust rod a" },
      onDrag: (px) => {
        a = clamp(Math.round(((px - 100) / 200) * 10 * 2) / 2, 1.5, 10);
        render();
      },
    });
    const hB = ctx.handle(handlesLayer, 380, 344, {
      color: "#d97706",
      r: 11,
      label: "b",
      attrs: { "aria-label": "Adjust rod b" },
      onDrag: (px) => {
        b = clamp(Math.round(((px - 340) / 200) * 10 * 2) / 2, 1.5, 10);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const cPx = c * scale;
      const aPx = a * scale;
      const bPx = b * scale;
      const Ax = 320 - cPx / 2;
      const Bx = 320 + cPx / 2;

      ctx.shape(drawLayer, "circle", { cx: Ax, cy: baseY, r: aPx, fill: "none", stroke: "#0284c7", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.55 });
      ctx.shape(drawLayer, "circle", { cx: Bx, cy: baseY, r: bPx, fill: "none", stroke: "#d97706", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.55 });

      const hits = window.StemEngines.geometry.circleCircleIntersections({ x: Ax, y: baseY }, aPx, { x: Bx, y: baseY }, bPx);
      const valid = a + b > c + 0.05 && a + c > b + 0.05 && b + c > a + 0.05 && hits.length > 0;

      ctx.shape(drawLayer, "line", { x1: Ax, y1: baseY, x2: Bx, y2: baseY, stroke: "var(--geo-svg-green)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: 320, y: baseY + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-green)" }, `c = ${c.toFixed(1)}`);

      if (valid) {
        const top = hits[0].y < baseY ? hits[0] : hits[1] || hits[0];
        ctx.shape(drawLayer, "polygon", { points: `${Ax},${baseY} ${Bx},${baseY} ${top.x.toFixed(1)},${top.y.toFixed(1)}`, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.65, stroke: "none" });
        ctx.shape(drawLayer, "line", { x1: Ax, y1: baseY, x2: top.x, y2: top.y, stroke: "#0284c7", "stroke-width": 5, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "line", { x1: Bx, y1: baseY, x2: top.x, y2: top.y, stroke: "#d97706", "stroke-width": 5, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "circle", { cx: top.x, cy: top.y, r: 6, fill: "#0f6e56" });
      } else {
        // Show flat drooping rods that can't meet or overlap
        ctx.shape(drawLayer, "line", { x1: Ax, y1: baseY - 12, x2: Ax + aPx, y2: baseY - 12, stroke: "#0284c7", "stroke-width": 5, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "line", { x1: Bx, y1: baseY - 22, x2: Bx - bPx, y2: baseY - 22, stroke: "#d97706", "stroke-width": 5, "stroke-linecap": "round" });
      }

      // Sliders for a and b
      ctx.shape(drawLayer, "line", { x1: 100, y1: 344, x2: 300, y2: 344, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 340, y1: 344, x2: 540, y2: 344, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: 200, y: 374, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, `a = ${a.toFixed(1)}`);
      ctx.shape(drawLayer, "text", { x: 440, y: 374, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-amber)" }, `b = ${b.toFixed(1)}`);

      moveHandle(hC, Bx, baseY);
      moveHandle(hA, 100 + (a / 10) * 200, 344);
      moveHandle(hB, 340 + (b / 10) * 200, 344);

      ctx.status(
        valid
          ? `🌟 Triangle closes! a + b = ${(a + b).toFixed(1)} > ${c.toFixed(1)}!`
          : `⚠️ Impossible triangle! Need a + b > c and |a − b| < c!`,
        valid ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Rods (a, b, c)", `${a.toFixed(1)}, ${b.toFixed(1)}, ${c.toFixed(1)}`],
        ["Sum a + b vs c", `${(a + b).toFixed(1)} vs ${c.toFixed(1)}`],
        ["Closes?", valid ? "Yes · Real Triangle" : "No · Cannot meet", valid ? "var(--success)" : "var(--geo-svg-red)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("3-4-5 Valid", () => { a = 3; b = 4; c = 5; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("2+3 < 7 Break!", () => { a = 2; b = 3; c = 7; ctx.sfx.boing(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 2.8 Circle Arcs, Chords & Sectors (NEW 7-12)
  function mountCircleSectorsArcs(ctx) {
    const svg = ctx.svg("Circle sector area, arc length, and chord length", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 320;
    const cy = 200;
    const rPx = 136;
    let rUnits = 4;
    let thetaDeg = 90;

    const hSweep = ctx.handle(handlesLayer, cx, cy - rPx, {
      color: "#d97706",
      r: 13,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Sweep sector angle" },
      onDrag: (px, py) => {
        let deg = (Math.atan2(cy - py, px - cx) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        thetaDeg = clamp(Math.round(deg), 10, 350);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const rad = (thetaDeg * Math.PI) / 180;
      const x1 = cx + rPx;
      const y1 = cy;
      const x2 = cx + rPx * Math.cos(-rad);
      const y2 = cy + rPx * Math.sin(-rad);
      const large = thetaDeg > 180 ? 1 : 0;

      ctx.shape(drawLayer, "circle", { cx, cy, r: rPx, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(drawLayer, "path", {
        d: `M ${cx} ${cy} L ${x1} ${y1} A ${rPx} ${rPx} 0 ${large} 0 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
        fill: "var(--geo-svg-amber-fill)",
        "fill-opacity": 0.72,
      });
      ctx.shape(drawLayer, "path", {
        d: `M ${x1} ${y1} A ${rPx} ${rPx} 0 ${large} 0 ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        fill: "none",
        stroke: "var(--geo-svg-red)",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "line", { x1, y1, x2, y2, stroke: "var(--geo-svg-blue)", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy, x2: x1, y2: y1, stroke: "var(--ink)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy, x2: x2, y2: y2, stroke: "#d97706", "stroke-width": 2.8 });

      const arcLen = rUnits * rad;
      const chordLen = 2 * rUnits * Math.sin(rad / 2);
      const secArea = 0.5 * rUnits * rUnits * rad;
      moveHandle(hSweep, x2, y2);

      ctx.status(`Swept ${thetaDeg}° (${rad.toFixed(2)} rad): red arc = ${arcLen.toFixed(2)}, blue chord = ${chordLen.toFixed(2)}.`, "good");
      addReadout(ctx, [
        ["Angle θ", `${thetaDeg}° (${rad.toFixed(2)} rad)`],
        ["Arc Length (rθ)", `${arcLen.toFixed(2)} u`],
        ["Chord (2r sin θ/2)", `${chordLen.toFixed(2)} u`],
        ["Sector Area (½r²θ)", `${secArea.toFixed(2)} sq u`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([2, 4, 6].map((rv) => ({ value: rv, label: `r = ${rv}` })), rUnits, (v) => {
        rUnits = Number(v);
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("60° (π/3)", () => { thetaDeg = 60; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("90° (π/2)", () => { thetaDeg = 90; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("180° (π)", () => { thetaDeg = 180; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 2.9 Cavalieri Coin Stacks (NEW 7-12)
  function mountCavalieriStacks(ctx) {
    const svg = ctx.svg("Shear stacked slices sideways to verify Cavalieri's volume and area principle", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let shear = 0.55;
    let mode = "cone"; // "cone" | "cylinder"

    const hShear = ctx.handle(handlesLayer, 440, 108, {
      color: "#6d28d9",
      r: 13,
      label: "⇄",
      pulse: true,
      attrs: { "aria-label": "Shear right stack sideways" },
      onDrag: (px) => {
        shear = clamp((px - 440) / 110, -0.9, 0.9);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const slices = 16;
      const yBot = 324;
      const sliceH = 13;
      const leftCx = 190;
      const rightCx = 440;

      ctx.shape(drawLayer, "line", { x1: 60, y1: yBot, x2: 580, y2: yBot, stroke: "var(--ink)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "text", { x: leftCx, y: 58, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Straight Stack");
      ctx.shape(drawLayer, "text", { x: rightCx, y: 58, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Sheared Stack");

      let totalVol = 0;
      for (let i = 0; i < slices; i++) {
        const t = i / (slices - 1);
        const rx = mode === "cone" ? 72 * (1 - t * 0.85) : 56;
        const y = yBot - (i + 1) * sliceH;
        const offset = t * shear * 95;
        totalVol += Math.PI * (rx / 20) * (rx / 20) * 0.5;

        ctx.shape(drawLayer, "rect", {
          x: leftCx - rx,
          y,
          width: rx * 2,
          height: sliceH - 1.5,
          rx: 5,
          fill: "var(--geo-svg-green-fill)",
          stroke: "var(--geo-svg-green)",
          "stroke-width": 1.6,
        });
        ctx.shape(drawLayer, "rect", {
          x: rightCx + offset - rx,
          y,
          width: rx * 2,
          height: sliceH - 1.5,
          rx: 5,
          fill: "var(--geo-svg-amber-fill)",
          stroke: "var(--geo-svg-amber)",
          "stroke-width": 1.6,
        });
      }

      moveHandle(hShear, rightCx + shear * 95, yBot - slices * sliceH);

      ctx.status("Every slice has the exact same width and height — so both stacks share identical volume!", "good");
      addReadout(ctx, [
        ["Stack Shape", mode === "cone" ? "Coin Cone" : "Coin Cylinder"],
        ["Slice Shear", `${Math.round(shear * 100)}%`],
        ["Left = Right Volume", `${totalVol.toFixed(1)} u³`, "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "cone", label: "Tapered Cone" }, { value: "cylinder", label: "Cylinder" }], mode, (v) => {
        mode = v;
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↺ Straighten", () => { shear = 0; ctx.sfx.whoosh(); render(); }),
      ctx.btn("Lean Far", () => { shear = 0.8; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  S.registerUnit("geometry", "u2-angles-area", [
    {
      id: "pi-pizza-wedges",
      tier: "7-12",
      icon: "🍕",
      title: "Pizza-Wedge Area A = πr²",
      prompt: "Slice the pizza finer and drag ⇄ to interlock the wedges into a πr × r rectangle!",
      speech: {
        en: "Cut the pizza into finer slices and unfold them into a neat rectangle of width pi r and height r!",
        fr: "Coupe la pizza en tranches plus fines et déplie-les en rectangle de largeur pi r et hauteur r !",
        zh: "把披萨切成更多小块，再交错拼成宽为 πr、高为 r 的长方形！",
        yue: "將薄餅切成更多細塊，再交錯砌成闊度係 πr、高度係 r 嘅長方形！",
      },
      biggerIdea: {
        summary: "Half the pizza's crusty edge forms the top of the row (πr) and the other half forms the bottom (πr), while each slice reaches r tall. As you slice finer and finer, the bumpy crusts flatten into an exact πr by r rectangle!",
        formula: "Area = (½ · 2πr) × r = πr²",
        note: "Compare N = 4 chunky wedges against N = 32 slender wedges.",
      },
      mount: (ctx) => mountPiPizzaWedges(wrapCtx(ctx)),
    },
    {
      id: "similar-triangles-shadow",
      tier: "7-12",
      icon: "🌳",
      title: "Similar Triangles & Shadow Height",
      prompt: "Move the sun and walk the hiker — match both shadow triangles to measure the redwood!",
      speech: {
        en: "Compare the hiker's shadow with the giant redwood's shadow to measure the tall tree without climbing!",
        fr: "Compare l'ombre du randonneur et celle du séquoia pour mesurer l'arbre sans grimper !",
        zh: "拖动太阳和徒步者，利用相似三角形的影子比例算出参天红杉的高度！",
        yue: "拉動太陽同遠足者，用相似三角形嘅影子比例計出紅杉樹嘅高度！",
      },
      biggerIdea: {
        summary: "Because the distant sun shines parallel rays at the exact same angle θ, both the tall tree and the hiker cast right triangles with identical angles. Knowing your own height and both shadows unlocks the tallest tree on Earth!",
        formula: "H / S = h / s = tan θ   ⇒   H = h · (S / s)",
        note: "Try Mystery H mode and compute H = h · S / s before revealing the answer!",
      },
      mount: (ctx) => mountSimilarTrianglesShadow(wrapCtx(ctx)),
    },
    {
      id: "polygon-diagonals",
      tier: "7-12",
      icon: "📐",
      title: "Polygon Diagonal Drawer",
      prompt: "Connect corners across the shape to slice it into triangles.",
      speech: {
        en: "Connect corners without crossing lines to split any polygon into triangles!",
        fr: "Relie les sommets sans croiser les traits pour découper le polygone en triangles !",
        zh: "连起不相邻的角，把多边形切成互不交叉的三角形！",
        yue: "連起唔相鄰嘅角，將多邊形切成唔交叉嘅三角形！",
      },
      biggerIdea: {
        summary: "Any n-sided polygon can be sliced cleanly into (n − 2) triangles using (n − 3) non-crossing diagonals. Because every flat triangle's corners total 180°, the polygon's total angles must equal (n − 2) × 180°.",
        formula: "Diagonals = n − 3  ·  Triangles = n − 2  ·  Sum = (n − 2)·180°",
        note: "Try drawing diagonals that zigzag instead of fanning from one corner!",
      },
      mount: (ctx) => mountPolygonDiagonals(wrapCtx(ctx)),
    },
    {
      id: "pythagoras-shear",
      tier: "7-12",
      icon: "🧱",
      title: "Pythagorean Shear Proof",
      prompt: "Slide the ⇄ handle to pour squares a² and b² right into c².",
      speech: {
        en: "Watch the two smaller squares shear and slide straight into the big square!",
        fr: "Regarde les deux petits carrés glisser pile dans le grand carré !",
        zh: "拖动滑块，看两个小正方形怎样变形并严丝合缝地装进大正方形！",
        yue: "拉動滑塊，睇下兩個細正方形點樣變形再啱啱好裝入大正方形！",
      },
      biggerIdea: {
        summary: "Shearing a rectangle sideways like a deck of cards preserves its base and height, so its area never changes. Two quick shears prove a² + b² = c² without a single equation!",
        formula: "Area(a²) + Area(b²) = Area(c²)",
        note: "Drag the triangle's top corner to see the proof work for ANY right triangle.",
      },
      mount: (ctx) => mountPythagorasShear(wrapCtx(ctx)),
    },
    {
      id: "angle-protractors",
      tier: "7-12",
      icon: "🧭",
      title: "Protractor & Angle Pairs",
      prompt: "Swing the rays around the protractor to explore acute, right, obtuse, and reflex angles!",
      speech: {
        en: "Swing the green ray around the protractor to see complementary and supplementary angles!",
        fr: "Fais pivoter le rayon vert sur le rapporteur pour voir les angles complémentaires et supplémentaires !",
        zh: "转动量角器上的射线，认识锐角、直角、钝角和互补角！",
        yue: "轉動量角器上面嘅射線，認識銳角、直角、鈍角同互補角！",
      },
      biggerIdea: {
        summary: "Angles measure how wide a corner opens out of a full 360° spin. Two angles that build a crisp 90° corner are complementary, while two angles that line up flat at 180° are supplementary!",
        formula: "Complementary: α + β = 90°  ·  Supplementary: α + β = 180°",
        note: "Switch to Full 360° mode to swing past 180° into reflex angles.",
      },
      mount: (ctx) => mountAngleProtractors(wrapCtx(ctx)),
    },
    {
      id: "parallel-transversals",
      tier: "7-12",
      icon: "🛤️",
      title: "Parallel Lines & Transversal",
      prompt: "Tilt the crossing line and watch corresponding and alternate interior angles lock together!",
      speech: {
        en: "Slide either crossing point along the parallel rails to watch matching angles stay equal!",
        fr: "Fais glisser la sécante le long des parallèles et observe les angles égaux !",
        zh: "拖动穿过平行线的斜线，看看同位角和内错角如何永远相等！",
        yue: "拉動穿過平行線嘅斜線，睇下同位角同內錯角點樣永遠相等！",
      },
      biggerIdea: {
        summary: "Because parallel rails point in the exact same direction, a straight transversal hits both rails at the identical tilt. That copies every acute angle α and obtuse angle 180° − α onto the second rail!",
        formula: "Corresponding α = α  ·  Alternate interior α = α  ·  Co-interior α + β = 180°",
        note: "Drag P and Q over each other to hit 90° perpendicularity.",
      },
      mount: (ctx) => mountParallelTransversals(wrapCtx(ctx)),
    },
    {
      id: "triangle-inequality",
      tier: "7-12",
      icon: "📏",
      title: "Triangle Inequality Rods",
      prompt: "Stretch side c and try snapping the other two rods together — when do they close?",
      speech: {
        en: "Adjust rod lengths a, b, and c to discover when two short rods are too short to meet!",
        fr: "Ajuste les trois tiges pour voir quand deux côtés sont trop courts pour fermer le triangle !",
        zh: "调整三条小棒的长度，发现为什么两边之和必须大于第三边才能围成三角形！",
        yue: "調整三條棒嘅長度，睇下點解兩邊之和一定要大過第三邊先圍到三角形！",
      },
      biggerIdea: {
        summary: "A straight line is the shortest path between two points. So walking along sides a and b from A to B MUST be longer than walking straight across side c — otherwise the two hinged rods cannot touch!",
        formula: "a + b > c,   a + c > b,   b + c > a",
        note: "Watch the two dashed compass arcs miss each other when a + b ≤ c.",
      },
      mount: (ctx) => mountTriangleInequality(wrapCtx(ctx)),
    },
    {
      id: "circle-sectors-arcs",
      tier: "7-12",
      icon: "🥧",
      title: "Circle Arcs, Chords & Sectors",
      prompt: "Sweep the central angle handle to measure arc length, chord length, and sector area!",
      speech: {
        en: "Drag the pie slice handle around the circle to compare curved arcs and straight chords!",
        fr: "Fais glisser la part de tarte pour comparer la longueur de l'arc et la corde droite !",
        zh: "拉动扇形角度，比较弯曲的弧长、直的弦长和扇形面积！",
        yue: "拉動扇形角度，比較彎曲嘅弧長、直嘅弦長同扇形面積！",
      },
      biggerIdea: {
        summary: "Measuring angles in radians makes circle formulas effortless: arc length is simply radius times angle (s = rθ), and sector area is half-base-times-height wrapped along the curve (½r²θ)!",
        formula: "s = rθ  ·  Area = ½r²θ  ·  chord = 2r sin(θ/2)",
        note: "Notice the straight blue chord is always slightly shorter than the curved red arc.",
      },
      mount: (ctx) => mountCircleSectorsArcs(wrapCtx(ctx)),
    },
    {
      id: "cavalieri-stacks",
      tier: "7-12",
      icon: "🥞",
      title: "Cavalieri Coin Stacks",
      prompt: "Tilt the stack of slices sideways — why do cross-section widths lock the volume?",
      speech: {
        en: "Lean the stack of coins sideways and see why the total volume never changes!",
        fr: "Incline la pile de pièces sur le côté : son volume total reste exactement le même !",
        zh: "把一摞圆饼向右倾斜推开，看看总体积为什么丝毫不变！",
        yue: "將一疊圓餅向右推斜，睇下總體積點解完全唔變！",
      },
      biggerIdea: {
        summary: "Bonaventura Cavalieri realized that if two 3D stacks have the exact same cross-sectional area at every height, sliding slices sideways never adds or removes material — their volumes must match!",
        formula: "V = ∫₀ᴴ A(z) dz  (independent of horizontal slice shift)",
        note: "Compare a tapered coin cone with a straight coin cylinder.",
      },
      mount: (ctx) => mountCavalieriStacks(wrapCtx(ctx)),
    },
  ]);
})();
