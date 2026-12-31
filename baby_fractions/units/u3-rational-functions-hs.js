/* Unit 3 · Algebra & Precalculus (HS): 9 chapters including 2 existing anchors. */
(() => {
  const S = window.StemStudio;
  const G = window.StemEngines.graph;
  const F = window.FractionsShared;
  const { C, clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, panel, makeClickable } = F;

  // 1. HS: Rational Function Asymptotes & Holes (Existing — dragChapter)
  function mountRationalAsymptotes(ctx) {
    let z = 1.5;
    let p = -1.0;
    const secondPole = 2.0;
    let celebratedHole = false;

    const svg = ctx.svg("Rational function asymptotes and holes", "0 0 640 400");
    ctx.stage.append(svg);
    const graphLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 56, gx1 = 584, gy0 = 40, gy1 = 356;
    const ox = (gx0 + gx1) / 2;
    const oy = (gy0 + gy1) / 2;
    const sx = 62;
    const sy = 38;

    const zHandle = ctx.handle(handleLayer, ox + z * sx, oy, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag zero z along x axis" },
      onDrag: {
        onMove: (px) => {
          let next = clamp((px - ox) / sx, -3.5, 3.5);
          if (Math.abs(next - p) < 0.16) next = p;
          z = Math.round(next * 20) / 20;
          render();
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ox + p * sx, oy, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "p",
      attrs: { "aria-label": "Drag pole p along x axis" },
      onDrag: {
        onMove: (px) => {
          let next = clamp((px - ox) / sx, -3.5, 3.5);
          if (Math.abs(next - z) < 0.16) next = z;
          p = Math.round(next * 20) / 20;
          render();
        },
      },
    });

    function evalF(x) {
      return (x - z) / ((x - p) * (x - secondPole));
    }

    function render() {
      graphLayer.replaceChildren();
      const holeActive = Math.abs(z - p) < 0.08;
      if (holeActive && !celebratedHole) {
        celebratedHole = true;
        ctx.sfx.win();
      } else if (!holeActive) {
        celebratedHole = false;
      }

      ctx.shape(graphLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      ctx.shape(graphLayer, "line", { x1: gx0, y1: oy, x2: gx1, y2: oy, stroke: "var(--muted)", "stroke-width": 1.6 });
      ctx.shape(graphLayer, "line", { x1: ox, y1: gy0 + 8, x2: ox, y2: gy1 - 8, stroke: "var(--muted)", "stroke-width": 1.4 });

      const p2X = ox + secondPole * sx;
      ctx.shape(graphLayer, "line", { x1: p2X, y1: gy0 + 10, x2: p2X, y2: gy1 - 10, stroke: "#7c3aed", "stroke-width": 2, "stroke-dasharray": "6 4" });

      const p1X = ox + p * sx;
      if (!holeActive) {
        ctx.shape(graphLayer, "line", { x1: p1X, y1: gy0 + 10, x2: p1X, y2: gy1 - 10, stroke: "#ef4444", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      }

      let pathD = "";
      let penDown = false;
      for (let i = 0; i <= 220; i++) {
        const x = -4 + (i / 220) * 8;
        if (Math.abs(x - secondPole) < 0.09 || (!holeActive && Math.abs(x - p) < 0.09)) {
          penDown = false;
          continue;
        }
        const y = holeActive ? 1 / (x - secondPole) : evalF(x);
        if (!Number.isFinite(y) || Math.abs(y) > 4.2) {
          penDown = false;
          continue;
        }
        const px = ox + x * sx;
        const py = oy - y * sy;
        pathD += (penDown ? "L" : "M") + `${px.toFixed(1)} ${py.toFixed(1)} `;
        penDown = true;
      }
      ctx.shape(graphLayer, "path", { d: pathD, fill: "none", stroke: "#0f6e56", "stroke-width": 3 });

      if (holeActive) {
        const yHole = C.safeDiv(1, p - secondPole, 0);
        if (Math.abs(yHole) <= 4.1) {
          ctx.shape(graphLayer, "circle", { cx: p1X, cy: oy - yHole * sy, r: 7.5, fill: "var(--surface)", stroke: "#d97706", "stroke-width": 3 });
        }
      }

      moveHandle(zHandle, ox + z * sx, oy - 16);
      moveHandle(pHandle, ox + p * sx, oy + 16);

      ctx.status(
        holeActive
          ? `🌟 Factor (x − ${p.toFixed(1)}) cancelled! Vertical asymptote vanished into a removable hole!`
          : `Drag z (zero) onto p (pole) to cancel the factor and turn the asymptote into a hole!`,
        holeActive ? "good" : "",
      );
      addReadout(ctx, [
        ["Zero z", z.toFixed(2), "var(--fr-c-amber)"],
        ["Pole p", p.toFixed(2), "var(--fr-c-blue)"],
        ["At x = p", holeActive ? "Removable Hole ○" : "Vertical Asymptote", holeActive ? "var(--fr-c-green)" : "var(--fr-c-red)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Make Hole (z = p)", () => { z = p; render(); }, { primary: true }),
      ctx.btn("Separate z & p", () => { z = 1.5; p = -1.0; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("z − 0.5", () => { z = clamp(Math.round((z - 0.5) * 20) / 20, -3.5, 3.5); ctx.sfx.pop(); render(); }),
      ctx.btn("z + 0.5", () => { z = clamp(Math.round((z + 0.5) * 20) / 20, -3.5, 3.5); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2. HS: Partial Fraction Decomposition (Existing)
  function mountPartialFractions(ctx) {
    const targets = [
      { label: "(5x − 1) / ((x+1)(x−2))", r1: -1, r2: 2, A: 2, B: 3 },
      { label: "(4x + 2) / ((x−1)(x+2))", r1: 1, r2: -2, A: 2, B: 2 },
      { label: "(x + 7) / ((x−1)(x+3))", r1: 1, r2: -3, A: 2, B: -1 },
    ];
    let tIdx = 0;
    let A = 1.0;
    let B = 1.0;
    let won = false;

    const svg = ctx.svg("Partial fraction curve matcher", "0 0 640 400");
    ctx.stage.append(svg);
    const plotLayer = ctx.shape(svg, "g", {});
    const meterLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 46, gx1 = 420, gy0 = 44, gy1 = 356;
    const ox = (gx0 + gx1) / 2;
    const oy = (gy0 + gy1) / 2;
    const sx = 44, sy = 26;

    const yMin = 72, yMax = 328;
    const valToY = (v) => yMax - ((clamp(v, -4, 4) + 4) / 8) * (yMax - yMin);
    const yToVal = (py) => Math.round((-4 + ((yMax - clamp(py, yMin, yMax)) / (yMax - yMin)) * 8) * 4) / 4;

    const hA = ctx.handle(handleLayer, 488, valToY(A), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag weight A" },
      onDrag: { onMove: (_, py) => { const n = yToVal(py); if (n !== A) { A = n; ctx.sfx.pop(); render(); } } },
    });
    const hB = ctx.handle(handleLayer, 558, valToY(B), {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "B",
      attrs: { "aria-label": "Drag weight B" },
      onDrag: { onMove: (_, py) => { const n = yToVal(py); if (n !== B) { B = n; ctx.sfx.pop(); render(); } } },
    });

    function drawCurve(fn, r1, r2, stroke, dash = null) {
      let d = "";
      let down = false;
      for (let i = 0; i <= 180; i++) {
        const x = -4 + (i / 180) * 8;
        if (Math.abs(x - r1) < 0.14 || Math.abs(x - r2) < 0.14) { down = false; continue; }
        const y = fn(x);
        if (!Number.isFinite(y) || Math.abs(y) > 5.5) { down = false; continue; }
        const px = ox + x * sx;
        const py = oy - y * sy;
        d += (down ? "L" : "M") + `${px.toFixed(1)} ${py.toFixed(1)} `;
        down = true;
      }
      ctx.shape(plotLayer, "path", { d, fill: "none", stroke, "stroke-width": dash ? 3.5 : 3, "stroke-dasharray": dash || undefined });
    }

    function render() {
      plotLayer.replaceChildren();
      meterLayer.replaceChildren();
      const tgt = targets[tIdx];
      const err = Math.hypot(A - tgt.A, B - tgt.B);
      const matched = err < 0.05;
      if (matched && !won) { won = true; ctx.sfx.win(); }
      else if (!matched) won = false;

      ctx.shape(plotLayer, "rect", { x: 34, y: 34, width: 396, height: 332, rx: 20, fill: "var(--surface-low)", stroke: matched ? "#10b981" : "var(--line)", "stroke-width": matched ? 2.4 : 1.6 });
      ctx.shape(plotLayer, "line", { x1: gx0, y1: oy, x2: gx1, y2: oy, stroke: "var(--muted)", "stroke-width": 1.3 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: gy0 + 6, x2: ox, y2: gy1 - 6, stroke: "var(--muted)", "stroke-width": 1.3 });

      drawCurve((x) => tgt.A / (x - tgt.r1) + tgt.B / (x - tgt.r2), tgt.r1, tgt.r2, "#d97706", "7 5");
      drawCurve((x) => A / (x - tgt.r1) + B / (x - tgt.r2), tgt.r1, tgt.r2, "#0f6e56");

      ctx.shape(meterLayer, "rect", { x: 444, y: 34, width: 162, height: 332, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(meterLayer, "line", { x1: 488, y1: yMin, x2: 488, y2: yMax, stroke: "#d97706", "stroke-width": 5, opacity: 0.3 });
      ctx.shape(meterLayer, "line", { x1: 558, y1: yMin, x2: 558, y2: yMax, stroke: "#0284c7", "stroke-width": 5, opacity: 0.3 });
      moveHandle(hA, 488, valToY(A));
      moveHandle(hB, 558, valToY(B));

      ctx.shape(meterLayer, "text", { x: 488, y: 58, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cat-words-ink)" }, `A=${A.toFixed(1)}`);
      ctx.shape(meterLayer, "text", { x: 558, y: 58, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cat-numbers)" }, `B=${B.toFixed(1)}`);
      ctx.shape(meterLayer, "text", { x: 523, y: 352, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: matched ? "var(--accent)" : "var(--muted)" }, matched ? "✓ Locked!" : `Err: ${err.toFixed(2)}`);

      ctx.status(matched ? `🌟 Exact decomposition! A = ${tgt.A}, B = ${tgt.B}!` : `Drag A and B handles until the green curve snaps onto the dashed amber curve!`, matched ? "good" : "");
      addReadout(ctx, [
        ["Target", tgt.label],
        ["Your Sum", `${A.toFixed(1)}/(x${tgt.r1 < 0 ? "+" + -tgt.r1 : "−" + tgt.r1}) + ${B.toFixed(1)}/(x${tgt.r2 < 0 ? "+" + -tgt.r2 : "−" + tgt.r2})`, "var(--fr-c-green)"],
        ["Distance", err.toFixed(2), matched ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, targets.map((t, i) => ctx.btn(`Target ${i + 1}`, () => { tIdx = i; A = 1; B = 1; won = false; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("A − 0.5", () => { A = clamp(A - 0.5, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("A + 0.5", () => { A = clamp(A + 0.5, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("B − 0.5", () => { B = clamp(B - 0.5, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("B + 0.5", () => { B = clamp(B + 0.5, -4, 4); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [ctx.btn("Snap Solution", () => { A = targets[tIdx].A; B = targets[tIdx].B; render(); }, { primary: true })]);

    render();
  }

  // 3. HS: Slant Asymptotes & Polynomial Division (using StemEngines.graph)
  function mountSlantAsymptote(ctx) {
    let slopeM = 0.7;
    let remR = 1.2;

    const wb = G.create(ctx, {
      domain: [-5, 5],
      range: [-5, 5],
      handles: [
        { id: "probe", x: 2.2, y: 1.5, color: "#0f6e56", label: "x", pulse: true, snapY: (x) => (Math.abs(x - 1) < 0.15 ? 0 : slopeM * x + C.safeDiv(remR, x - 1, 0)) },
        { id: "tilt", x: 3.0, y: slopeM * 3.0, color: "#d97706", label: "m" },
      ],
      fns: [
        {
          label: "f(x)",
          color: "#0284c7",
          fn: (x) => {
            if (Math.abs(x - 1) < 0.08) return NaN;
            return slopeM * x + C.safeDiv(remR, x - 1, 0);
          },
        },
        {
          label: "mx",
          color: "#d97706",
          dash: "6 4",
          fn: (x) => slopeM * x,
        },
      ],
      onEval: (state) => {
        const tilt = state.handles.tilt;
        if (tilt && Math.abs(tilt.x) > 0.4) {
          slopeM = clamp(Math.round((tilt.y / tilt.x) * 10) / 10, -1.5, 1.5);
        }
        const px = state.handles.probe.x;
        const fx = Math.abs(px - 1) < 0.1 ? NaN : slopeM * px + remR / (px - 1);
        const lineY = slopeM * px;
        const gap = Number.isFinite(fx) ? Math.abs(fx - lineY) : 0;
        return {
          status: `Drag m to tilt the slant asymptote y = ${C.fmt(slopeM, 1)}x, and x to watch |f(x) − mx| shrink!`,
          tone: gap < 0.4 ? "good" : "",
          readout: [
            ["Quotient Line", `y = ${C.fmt(slopeM, 1)}x`, "var(--fr-c-amber)"],
            ["Remainder", `${C.fmt(remR, 1)} / (x − 1)`, "var(--fr-c-blue)"],
            ["Gap at x", C.fmt(gap, 2), gap < 0.4 ? "var(--fr-c-green)" : undefined],
          ],
        };
      },
      controls: [
        { type: "button", label: "Flip Sign R", onClick: () => { remR = -remR; } },
        { type: "button", label: "Reset", onClick: (st) => { slopeM = 0.7; remR = 1.2; st.handles.tilt = { x: 3, y: 2.1 }; } },
      ],
    });
    return () => wb.destroy();
  }

  // 4. HS: Rational Inequalities Sign Chart
  function mountRationalInequalities(ctx) {
    let probeX = -0.5;
    let z1 = -2.0;
    let p1 = 1.0;
    let z2 = 3.0;

    const wb = G.create(ctx, {
      domain: [-4.5, 4.5],
      range: [-4, 4],
      handles: [
        { id: "x", x: probeX, y: 0, lockY: true, color: "#0f6e56", label: "x", pulse: true, step: 0.1 },
        { id: "z1", x: z1, y: 0, lockY: true, color: "#d97706", label: "z₁", step: 0.5 },
        { id: "p1", x: p1, y: 0, lockY: true, color: "#dc2626", label: "p", step: 0.5 },
      ],
      fns: [
        {
          label: "R(x)",
          color: "#0284c7",
          fn: (x) => {
            if (Math.abs(x - p1) < 0.09) return NaN;
            return ((x - z1) * (x - z2)) / (4 * (x - p1));
          },
        },
      ],
      onEval: (state) => {
        probeX = state.handles.x.x;
        z1 = state.handles.z1.x;
        p1 = Math.abs(state.handles.p1.x - z1) < 0.25 ? state.handles.p1.x + 0.5 : state.handles.p1.x;
        const val = Math.abs(probeX - p1) < 0.05 ? NaN : ((probeX - z1) * (probeX - z2)) / (4 * (probeX - p1));
        const pos = Number.isFinite(val) && val > 0;
        return {
          status: !Number.isFinite(val)
            ? `x = ${C.fmt(probeX, 1)} hits vertical pole p!`
            : `At x = ${C.fmt(probeX, 1)}, R(x) = ${C.fmt(val, 2)} (${pos ? "> 0, YES!" : "≤ 0"})`,
          tone: pos ? "good" : "",
          readout: [
            ["Probe x", C.fmt(probeX, 1)],
            ["Sign of R(x)", !Number.isFinite(val) ? "Pole ∞" : val > 0 ? "+ Positive" : val < 0 ? "− Negative" : "0 Zero", pos ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
            ["Factors", `(x−${C.fmt(z1, 1)})(x−${z2})/(x−${C.fmt(p1, 1)})`],
          ],
        };
      },
      controls: [
        { type: "button", label: "Flip z₂ = −z₂", onClick: () => { z2 = -z2; } },
      ],
    });
    return () => wb.destroy();
  }

  // 5. HS: Harmonic Series Block-Overhang Stack
  function mountHarmonicBlocks(ctx) {
    let n = 4;

    const svg = ctx.svg("Harmonic series block overhang", "0 0 640 400");
    ctx.stage.append(svg);
    const stackLayer = ctx.shape(svg, "g", {});

    function render() {
      stackLayer.replaceChildren();
      panel(ctx, stackLayer);

      // Compute center-of-mass recursive overhang: block k from top shifts right by L / (2k)
      const L = 180;
      let sum = 0;
      for (let k = 1; k <= n; k++) sum += 1 / (2 * k);

      ctx.shape(stackLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Harmonic Overhang with ${n} Blocks:  ½ H_${n} = ${sum.toFixed(3)} block lengths!`);

      // Table edge at x = 230
      const tableX = 230;
      const baseY = 330;
      ctx.shape(stackLayer, "rect", { x: 46, y: baseY, width: tableX - 46, height: 34, rx: 6, fill: "#94a3b8", stroke: "var(--ink)", "stroke-width": 1.6 });
      ctx.shape(stackLayer, "line", { x1: tableX, y1: 74, x2: tableX, y2: baseY + 34, stroke: "#dc2626", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const blockH = Math.min(26, 220 / Math.max(n, 4));
      let rightEdge = tableX + (L / 2) * 2 * sum; // top block right edge relative to table
      // Draw from top block (k=1) down to bottom block (k=n)
      let curRight = tableX + sum * L;
      for (let k = 1; k <= n; k++) {
        const y = baseY - (n - k + 1) * blockH;
        const x = curRight - L;
        const hue = ["#fde68a", "#bae6fd", "#a7f3d0", "#ddd6fe", "#fbcfe8"][(k - 1) % 5];
        ctx.shape(stackLayer, "rect", {
          x: clamp(x, 42, 600 - L),
          y,
          width: L,
          height: blockH - 2,
          rx: 5,
          fill: hue,
          stroke: "var(--ink)",
          "stroke-width": 1.4,
        });
        if (blockH >= 15) {
          ctx.shape(stackLayer, "text", { x: clamp(x, 42, 600 - L) + L / 2, y: y + blockH * 0.65, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#0f172a" }, `+1/${2 * k}`);
        }
        curRight -= L / (2 * k);
      }

      const harmonicH = 2 * sum;
      ctx.status(sum > 1 ? `🌟 Overhang = ${sum.toFixed(3)}L > 1 full block beyond the table edge!` : `Add more blocks (+Block) until overhang crosses 1.00 block!`, sum > 1 ? "good" : "");
      addReadout(ctx, [
        ["Blocks n", String(n)],
        ["Harmonic H_n", harmonicH.toFixed(3), "var(--fr-c-blue)"],
        ["Overhang ½H_n", `${sum.toFixed(3)} L`, sum > 1 ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Block", () => { n = clamp(n - 1, 1, 12); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Add Block", () => { n = clamp(n + 1, 1, 12); ctx.sfx.chime(); if (n >= 4) ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("n = 4 (Past Edge!)", () => { n = 4; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("n = 10", () => { n = 10; ctx.sfx.win(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 6. HS: Telescoping Rational Sums
  function mountTelescopingSums(ctx) {
    let n = 4;
    let split = false;

    const svg = ctx.svg("Telescoping fraction tiles", "0 0 640 400");
    ctx.stage.append(svg);
    const tileLayer = ctx.shape(svg, "g", {});

    function render() {
      tileLayer.replaceChildren();
      panel(ctx, tileLayer);

      const sumNum = n;
      const sumDen = n + 1;

      ctx.shape(tileLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `∑ 1 / (k(k+1)) from k=1 to ${n}  =  ${sumNum}/${sumDen}`);

      // Number-bar from 0 to 1 showing each 1/(k(k+1)) tile filling toward 1!
      const bx0 = 64, bw = 512, by = 92, bh = 54;
      ctx.shape(tileLayer, "rect", { x: bx0, y: by, width: bw, height: bh, rx: 10, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2 });
      const colors = ["#fbbf24", "#38bdf8", "#34d399", "#a78bfa", "#fb7185", "#f97316"];
      let curX = bx0;
      for (let k = 1; k <= n; k++) {
        const w = (1 / (k * (k + 1))) * bw;
        ctx.shape(tileLayer, "rect", { x: curX, y: by, width: w, height: bh, fill: colors[(k - 1) % colors.length], stroke: "var(--ink)", "stroke-width": 1.4 });
        if (w >= 34) {
          ctx.shape(tileLayer, "text", { x: curX + w / 2, y: by + 32, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, `1/${k * (k + 1)}`);
        }
        curX += w;
      }

      // Telescoping algebraic cards below
      const cardY = 180;
      const showN = Math.min(n, 5);
      const cardW = 512 / showN - 6;
      for (let k = 1; k <= showN; k++) {
        const cx = bx0 + (k - 1) * (cardW + 6);
        ctx.shape(tileLayer, "rect", { x: cx, y: cardY, width: cardW, height: 112, rx: 12, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.5 });
        if (!split) {
          ctx.shape(tileLayer, "text", { x: cx + cardW / 2, y: cardY + 62, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--fr-c-blue)" }, `1/(${k}·${k + 1})`);
        } else {
          ctx.shape(tileLayer, "text", { x: cx + cardW / 2, y: cardY + 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: k === 1 ? "var(--fr-c-green)" : "var(--muted)" }, `+1/${k}`);
          ctx.shape(tileLayer, "text", { x: cx + cardW / 2, y: cardY + 78, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: k === showN && n <= 5 ? "var(--fr-c-amber)" : "var(--muted)" }, `−1/${k + 1}`);
          if (k > 1) ctx.shape(tileLayer, "line", { x1: cx + 14, y1: cardY + 37, x2: cx + cardW - 14, y2: cardY + 37, stroke: "#dc2626", "stroke-width": 2.4 });
          if (k < n) ctx.shape(tileLayer, "line", { x1: cx + 14, y1: cardY + 73, x2: cx + cardW - 14, y2: cardY + 73, stroke: "#dc2626", "stroke-width": 2.4 });
        }
      }

      ctx.shape(tileLayer, "text", { x: 320, y: 336, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--accent)" }, split ? `Middle pairs cancel! Only 1 − 1/${n + 1} = ${n}/${n + 1} survives!` : `Tap "Split into 1/k − 1/(k+1)" to watch the telescope fold!`);

      ctx.status(split ? `🌟 Telescoped! 1 − 1/${n + 1} = ${n}/${n + 1}.` : `Sum of ${n} tiles = ${n}/${n + 1}, leaving 1/${n + 1} empty.`, split ? "good" : "");
      addReadout(ctx, [
        ["Terms n", String(n)],
        ["Exact Sum", `${n}/${n + 1}`, "var(--fr-c-green)"],
        ["Gap to 1", `1/${n + 1}`, "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔭 Split 1/k − 1/(k+1)", () => { split = !split; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("− Term", () => { n = clamp(n - 1, 1, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Term", () => { n = clamp(n + 1, 1, 8); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7. HS: Möbius Fractional Maps w = (az+b)/(cz+d)
  function mountMobiusMaps(ctx) {
    let mode = "inv"; // "inv": 1/z | "cayley": (z-i)/(z+i)
    let cx = 1.2, cy = 0.0, cr = 0.7;

    const svg = ctx.svg("Mobius complex rational transformation", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const lx = 174, ly = 200, rx = 466, ry = 200, scale = 54;
    const hCenter = ctx.handle(handleLayer, lx + cx * scale, ly - cy * scale, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "z₀",
      pulse: true,
      attrs: { "aria-label": "Drag circle center in z plane" },
      onDrag: {
        onMove: (px, py) => {
          cx = clamp((px - lx) / scale, -1.8, 1.8);
          cy = clamp((ly - py) / scale, -1.8, 1.8);
          render();
        },
      },
    });

    function mapPoint(x, y) {
      if (mode === "inv") {
        const d2 = x * x + y * y;
        if (d2 < 1e-4) return null;
        return { u: x / d2, v: -y / d2 };
      }
      // Cayley: (z - i) / (z + i)
      const numR = x, numI = y - 1;
      const denR = x, denI = y + 1;
      const d2 = denR * denR + denI * denI;
      if (d2 < 1e-4) return null;
      return { u: (numR * denR + numI * denI) / d2, v: (numI * denR - numR * denI) / d2 };
    }

    function render() {
      drawLayer.replaceChildren();
      panel(ctx, drawLayer);

      // Left z-plane box, Right w-plane box
      ctx.shape(drawLayer, "rect", { x: 42, y: 46, width: 264, height: 308, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "rect", { x: 334, y: 46, width: 264, height: 308, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.4 });

      for (const [ox, oy, ttl] of [[lx, ly, "Input z-plane"], [rx, ry, mode === "inv" ? "Output w = 1/z" : "Output w = (z−i)/(z+i)"]]) {
        ctx.shape(drawLayer, "line", { x1: ox - 116, y1: oy, x2: ox + 116, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.2 });
        ctx.shape(drawLayer, "line", { x1: ox, y1: oy - 116, x2: ox, y2: oy + 116, stroke: "var(--line-strong)", "stroke-width": 1.2 });
        ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: scale, fill: "none", stroke: "var(--muted)", "stroke-width": 1.1, "stroke-dasharray": "4 3" });
        ctx.shape(drawLayer, "text", { x: ox, y: 70, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, ttl);
      }

      // Draw input circle
      ctx.shape(drawLayer, "circle", { cx: lx + cx * scale, cy: ly - cy * scale, r: cr * scale, fill: "#38bdf8", "fill-opacity": 0.25, stroke: "#0284c7", "stroke-width": 2.4 });

      // Sample mapped points
      let pathD = "";
      let down = false;
      for (let i = 0; i <= 120; i++) {
        const ang = (i / 120) * 2 * Math.PI;
        const zx = cx + cr * Math.cos(ang);
        const zy = cy + cr * Math.sin(ang);
        const w = mapPoint(zx, zy);
        if (!w || Math.abs(w.u) > 2.2 || Math.abs(w.v) > 2.2) { down = false; continue; }
        const px = rx + w.u * scale;
        const py = ry - w.v * scale;
        pathD += (down ? "L" : "M") + `${px.toFixed(1)} ${py.toFixed(1)} `;
        down = true;
      }
      ctx.shape(drawLayer, "path", { d: pathD, fill: "none", stroke: "#0f6e56", "stroke-width": 2.8 });

      moveHandle(hCenter, lx + cx * scale, ly - cy * scale);

      const hitsPole = Math.abs(Math.hypot(cx, mode === "inv" ? cy : cy + 1) - cr) < 0.12;
      ctx.status(hitsPole ? "🌟 Your circle passes through the pole — its Möbius image unrolls into a straight line!" : "Drag z₀! Every circle maps to a circle — unless it touches the pole!", hitsPole ? "good" : "");
      addReadout(ctx, [
        ["Map", mode === "inv" ? "w = 1 / z" : "w = (z−i)/(z+i)", "var(--fr-c-green)"],
        ["Center z₀", `${cx.toFixed(2)} + ${cy.toFixed(2)}i`],
        ["Image Shape", hitsPole ? "Unrolled Line!" : "Circle"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("w = 1/z", () => { mode = "inv"; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("Cayley (z−i)/(z+i)", () => { mode = "cayley"; cx = 0; cy = 0.6; cr = 0.5; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("Hit Pole → Line!", () => { cx = mode === "inv" ? cr : 0; cy = mode === "inv" ? 0 : cr - 1; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8. HS: Euclid Rectangle Tiler -> Continued Fraction
  function mountContinuedFractionEuclid(ctx) {
    let a = 21;
    let b = 13;

    const svg = ctx.svg("Euclid rectangle continued fraction tiler", "0 0 640 400");
    ctx.stage.append(svg);
    const tileLayer = ctx.shape(svg, "g", {});

    function render() {
      tileLayer.replaceChildren();
      panel(ctx, tileLayer);

      // Compute CF terms and square tiles
      const terms = [];
      let w = a, h = b;
      const tiles = [];
      let ox = 60, oy = 76;
      const scale = Math.min(480 / Math.max(a, 1), 220 / Math.max(b, 1));
      let curX = ox, curY = oy, curW = a * scale, curH = b * scale;
      let guard = 0;
      let rw = a, rh = b;
      while (rh > 0 && guard < 12) {
        const q = Math.floor(rw / rh);
        const rem = rw % rh;
        terms.push(q);
        const sqPx = Math.min(curW, curH);
        const horiz = curW >= curH;
        for (let k = 0; k < q; k++) {
          tiles.push({
            x: curX + (horiz ? k * sqPx : 0),
            y: curY + (horiz ? 0 : k * sqPx),
            s: sqPx,
            idx: terms.length - 1,
          });
        }
        if (horiz) { curX += q * sqPx; curW -= q * sqPx; }
        else { curY += q * sqPx; curH -= q * sqPx; }
        rw = rh;
        rh = rem;
        guard++;
      }

      const palette = ["#fde68a", "#bae6fd", "#a7f3d0", "#ddd6fe", "#fbcfe8", "#fed7aa"];
      tiles.forEach((t) => {
        ctx.shape(tileLayer, "rect", {
          x: t.x,
          y: t.y,
          width: t.s,
          height: t.s,
          fill: palette[t.idx % palette.length],
          stroke: "var(--ink)",
          "stroke-width": 1.6,
        });
      });

      const cfStr = `[${terms[0]}${terms.length > 1 ? "; " + terms.slice(1).join(", ") : ""}]`;
      ctx.shape(tileLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `${a} × ${b} Rectangle Tiling  ⇒  ${a}/${b} = ${cfStr}`);
      ctx.shape(tileLayer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--accent)" }, `Counts of squares per color = Continued Fraction ${cfStr}`);

      ctx.status(`Peeled ${tiles.length} squares! ${a}/${b} = ${cfStr}.`, "good");
      addReadout(ctx, [
        ["Ratio a / b", `${a} / ${b}`],
        ["Continued Frac", cfStr, "var(--fr-c-green)"],
        ["gcd(a, b)", String(gcd(a, b))],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("21 / 13 (Fib!)", () => { a = 21; b = 13; ctx.sfx.win(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("17 / 12 (√2!)", () => { a = 17; b = 12; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("22 / 7 (π!)", () => { a = 22; b = 7; ctx.sfx.chime(); render(); }, { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− a", () => { a = clamp(a - 1, b, 34); ctx.sfx.pop(); render(); }),
      ctx.btn("+ a", () => { a = clamp(a + 1, b, 34); ctx.sfx.pop(); render(); }),
      ctx.btn("− b", () => { b = clamp(b - 1, 2, a); ctx.sfx.pop(); render(); }),
      ctx.btn("+ b", () => { b = clamp(b + 1, 2, a); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 9. HS: String Ratios & Musical Frets (Just Intonation)
  function mountFareyMusicFrets(ctx) {
    const intervals = [
      { name: "Unison (1/1)", num: 1, den: 1 },
      { name: "Minor Third (5/6)", num: 5, den: 6 },
      { name: "Major Third (4/5)", num: 4, den: 5 },
      { name: "Fourth (3/4)", num: 3, den: 4 },
      { name: "Fifth (2/3)", num: 2, den: 3 },
      { name: "Octave (1/2)", num: 1, den: 2 },
    ];
    let lenRatio = 2 / 3;
    let label = "Fifth (2/3)";

    const svg = ctx.svg("Vibrating string rational frets", "0 0 640 400");
    ctx.stage.append(svg);
    const strLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 64, x1 = 576, sy = 190;
    const hFret = ctx.handle(handleLayer, x0 + lenRatio * (x1 - x0), sy, {
      color: "#c2410c",
      r: 14,
      hitR: 24,
      label: "🎸",
      pulse: true,
      attrs: { "aria-label": "Drag fret bridge along string" },
      onDrag: {
        onMove: (px) => {
          lenRatio = clamp((px - x0) / (x1 - x0), 0.4, 1.0);
          const snap = intervals.find((iv) => Math.abs(iv.num / iv.den - lenRatio) < 0.025);
          if (snap) {
            lenRatio = snap.num / snap.den;
            label = snap.name;
          } else {
            label = `Custom (${lenRatio.toFixed(3)})`;
          }
          render();
        },
      },
    });

    function playPluck() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { ctx.sfx.chime(); return; }
        const ac = new AC();
        const now = ac.currentTime;
        const base = 261.63;
        for (const freq of [base, base / lenRatio]) {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          osc.connect(gain).connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.58);
        }
        setTimeout(() => ac.close?.(), 700);
      } catch {
        ctx.sfx.chime();
      }
    }

    function render() {
      strLayer.replaceChildren();
      panel(ctx, strLayer);

      const freqRatio = 1 / lenRatio;
      const fx = x0 + lenRatio * (x1 - x0);

      ctx.shape(strLayer, "text", { x: 320, y: 62, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Pythagorean String: Length = ${lenRatio.toFixed(3)} L  ⇒  Pitch = ${freqRatio.toFixed(3)} × f₀`);

      // Fretboard wood
      ctx.shape(strLayer, "rect", { x: x0 - 12, y: 120, width: x1 - x0 + 24, height: 140, rx: 14, fill: "#fef3c7", stroke: "#92400e", "stroke-width": 2 });

      // Rational fret markers
      intervals.forEach((iv) => {
        const mx = x0 + (iv.num / iv.den) * (x1 - x0);
        const dot = ctx.shape(strLayer, "g", {});
        ctx.shape(dot, "line", { x1: mx, y1: 126, x2: mx, y2: 254, stroke: "#b45309", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
        ctx.shape(dot, "text", { x: mx, y: 284, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, `${iv.num}/${iv.den}`);
        makeClickable(dot, () => {
          lenRatio = iv.num / iv.den;
          label = iv.name;
          playPluck();
          render();
        }, `Pluck ${iv.name}`);
      });

      // Vibrating standing wave on left active segment [x0, fx]
      let waveD = `M${x0} ${sy} `;
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        const wx = x0 + t * (fx - x0);
        const wy = sy - Math.sin(t * Math.PI) * 32;
        waveD += `L${wx.toFixed(1)} ${wy.toFixed(1)} `;
      }
      ctx.shape(strLayer, "path", { d: waveD, fill: "none", stroke: "#0f6e56", "stroke-width": 3.5 });
      ctx.shape(strLayer, "line", { x1: x0, y1: sy, x2: fx, y2: sy, stroke: "#0f6e56", "stroke-width": 2.4 });
      ctx.shape(strLayer, "line", { x1: fx, y1: sy, x2: x1, y2: sy, stroke: "#94a3b8", "stroke-width": 2, "stroke-dasharray": "4 4" });

      moveHandle(hFret, fx, sy);

      ctx.shape(strLayer, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--accent)" }, `${label}  ·  ${(261.63 * freqRatio).toFixed(1)} Hz`);

      ctx.status(`Active interval: ${label}. Tap Pluck Harmony 🎵 or fret lines!`, "good");
      addReadout(ctx, [
        ["String Length", `${lenRatio.toFixed(3)} L`],
        ["Freq Ratio", `${freqRatio.toFixed(3)}×`, "var(--fr-c-green)"],
        ["Interval", label, "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎵 Pluck Harmony", playPluck, { primary: true }),
      ctx.btn("Octave 1/2", () => { lenRatio = 0.5; label = "Octave (1/2)"; playPluck(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("Fifth 2/3", () => { lenRatio = 2 / 3; label = "Fifth (2/3)"; playPluck(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("Fourth 3/4", () => { lenRatio = 0.75; label = "Fourth (3/4)"; playPluck(); render(); }, { className: "fr-btn-mint" }),
    ]);

    render();
  }

  S.registerUnit("fractions", "u3-rational-functions-hs", [
    {
      id: "rational-asymptotes-holes",
      tier: "hs",
      icon: "🕳️",
      title: "Rational Asymptotes & Holes",
      prompt: "Drag zero z and pole p along the x-axis — watch the asymptote vanish into a hole when z = p!",
      speech: {
        en: "Slide the zero onto the pole and watch the vertical wall pop into a tiny removable hole!",
        fr: "Fais glisser le zéro sur le pôle et vois l'asymptote devenir un trou amovible !",
        zh: "把零点拖到极点上，垂直渐近线立刻约分消去，变成一个空心断点！",
        yue: "將零點拖到極點上面，垂直漸近線即刻約簡消失，變成一個空心洞！",
      },
      biggerIdea: {
        summary: "A factor (x − p) in the denominator normally creates a vertical asymptote where values shoot to ±∞. If the numerator shares the same factor (x − z) with z = p, they cancel everywhere except x = p, leaving a removable hole!",
        formula: "(x − p) / ((x − p)(x − 2)) = 1 / (x − 2)   for x ≠ p",
        note: "Drag z right on top of p or tap Make Hole!",
      },
      mount: (ctx) => mountRationalAsymptotes(wrapCtx(ctx)),
    },
    {
      id: "partial-fractions-lab",
      tier: "hs",
      icon: "🧩",
      title: "Partial Fraction Decomposition",
      prompt: "Slide weights A and B until your green curve locks onto the dashed target rational curve!",
      speech: {
        en: "Tune weights A and B until your two simple fractions add up to the dashed target curve!",
        fr: "Ajuste A et B pour que la somme des deux fractions épouse la courbe cible !",
        zh: "调节系数 A 和 B，让两个简单分式之和与虚线目标曲线完全重合！",
        yue: "調校係數 A 同 B，令兩個簡單分式加埋同虛線目標曲線完全重合！",
      },
      biggerIdea: {
        summary: "Partial fraction decomposition splits a complicated rational function into simple 1/(x − r) pieces — essential for integrating rational functions and solving Laplace transforms!",
        formula: "(c₁x + c₀) / ((x − r₁)(x − r₂)) = A/(x − r₁) + B/(x − r₂)",
        note: "Drag the A and B handles on the right meters.",
      },
      mount: (ctx) => mountPartialFractions(wrapCtx(ctx)),
    },
    {
      id: "slant-asymptote-division",
      tier: "hs",
      icon: "📐",
      title: "Slant Asymptotes & Division",
      prompt: "Drag m to tilt the oblique quotient line and slide x to watch the curve hug y = mx!",
      speech: {
        en: "Tilt the slant asymptote line and slide x far out to see the rational curve hug its linear quotient!",
        fr: "Incline l'asymptote oblique et observe la courbe s'en approcher à l'infini !",
        zh: "拖动斜率控制点改变斜渐近线，观察有理函数在无穷远处贴近商直线！",
        yue: "拖動斜率控制點改變斜漸近線，觀察有理函數喺無窮遠處貼近條商直線！",
      },
      biggerIdea: {
        summary: "When the numerator polynomial has degree 1 higher than the denominator, polynomial division gives P(x)/Q(x) = (mx + b) + R(x)/Q(x). As |x| → ∞, R(x)/Q(x) → 0, leaving the slant asymptote y = mx + b.",
        formula: "P(x)/Q(x) = mx + b + R(x)/Q(x)   →   mx + b as |x| → ∞",
        note: "Notice how changing the sign of remainder R flips which side of the line the curve hugs.",
      },
      mount: (ctx) => mountSlantAsymptote(wrapCtx(ctx)),
    },
    {
      id: "rational-inequalities-sign",
      tier: "hs",
      icon: "🚦",
      title: "Rational Sign-Chart Regions",
      prompt: "Drag x, zero z₁, and pole p along the axis to map where the rational function stays positive!",
      speech: {
        en: "Slide along the x-axis to test where each zero and pole flips the sign of a rational function!",
        fr: "Glisse sur l'axe pour voir chaque zéro et pôle inverser le signe de la fraction !",
        zh: "沿着横轴拖动检测点，观察函数值在零点和极点处如何变号！",
        yue: "沿住橫軸拖動檢測點，觀察函數值喺零點同極點點樣轉正負號！",
      },
      biggerIdea: {
        summary: "A rational expression can only change sign where a numerator factor hits zero or a denominator factor crosses a vertical asymptote (odd multiplicity).",
        formula: "R(x) = (x − z₁)(x − z₂) / (x − p) > 0",
        note: "Points between consecutive critical numbers always share the same sign.",
      },
      mount: (ctx) => mountRationalInequalities(wrapCtx(ctx)),
    },
    {
      id: "harmonic-series-blocks",
      tier: "hs",
      icon: "🧱",
      title: "Harmonic Overhang Stack",
      prompt: "Stack blocks by 1/(2k) overhang — watch 4 blocks extend completely past the table edge!",
      speech: {
        en: "Stack wooden blocks outward by half-harmonic steps and watch the tower lean past thin air!",
        fr: "Empile les blocs par pas harmoniques et vois la tour dépasser complètement le bord !",
        zh: "按调和级数一步步把木块向外悬挑，只需四块就能完全伸出桌面边缘！",
        yue: "按調和級數一步步將木塊向外伸出，只需要四塊就可以完全伸出檯邊！",
      },
      biggerIdea: {
        summary: "To balance n identical blocks of length L, each block shifts by L/(2k). Because the harmonic series ∑ 1/k diverges slowly to ∞, you can achieve an arbitrarily huge overhang!",
        formula: "Overhang(n) = ½ (1 + ½ + ⅓ + … + 1/n) L  →  ∞",
        note: "Even though 1/k → 0, the sum still grows without bound like ln(n).",
      },
      mount: (ctx) => mountHarmonicBlocks(wrapCtx(ctx)),
    },
    {
      id: "telescoping-rational-sums",
      tier: "hs",
      icon: "🔭",
      title: "Telescoping Fraction Tiles",
      prompt: "Split each 1/(k(k+1)) tile into 1/k − 1/(k+1) and watch middle pairs cancel out!",
      speech: {
        en: "Split each fraction into two pieces and watch the middle terms vanish like a folding telescope!",
        fr: "Décompose chaque terme et regarde les termes du milieu s'annuler comme un télescope !",
        zh: "把每一项裂成两项之差，中间一正一负像望远镜一样全部消掉！",
        yue: "將每一項拆開做兩項之差，中間一正一負好似望遠鏡咁全部對消！",
      },
      biggerIdea: {
        summary: "Partial fractions turn 1/(k(k+1)) into 1/k − 1/(k+1). When summed from 1 to n, every inner term cancels its neighbor, leaving 1 − 1/(n+1) = n/(n+1).",
        formula: "∑_{k=1}^n 1/(k(k+1)) = 1 − 1/(n + 1) = n/(n + 1)",
        note: "As n → ∞, the entire infinite row of tiles fills 1 whole bar!",
      },
      mount: (ctx) => mountTelescopingSums(wrapCtx(ctx)),
    },
    {
      id: "complex-rational-mobius",
      tier: "hs",
      icon: "🌀",
      title: "Möbius Fractional Maps",
      prompt: "Drag the circle z₀ in the complex plane — touch the pole to unroll the output into a line!",
      speech: {
        en: "Drag a circle in the complex plane and watch a Möbius fraction transform circles into circles or lines!",
        fr: "Déplace un cercle dans le plan complexe et observe une transformation de Möbius !",
        zh: "在复平面拖动圆周，观察莫比乌斯分式变换如何把圆变成圆或直线！",
        yue: "喺複平面拖動圓形，睇下莫比烏斯分式變換點樣將圓變成圓或者直線！",
      },
      biggerIdea: {
        summary: "Linear fractional transformations w = (az+b)/(cz+d) with ad − bc ≠ 0 preserve angles and map generalized circles (circles & lines) to generalized circles.",
        formula: "w = (az + b) / (cz + d),   ad − bc ≠ 0",
        note: "Whenever the input circle passes through the pole z = −d/c, its image passes through ∞ and becomes a straight line!",
      },
      mount: (ctx) => mountMobiusMaps(wrapCtx(ctx)),
    },
    {
      id: "continued-fraction-euclid",
      tier: "hs",
      icon: "🟦",
      title: "Euclid Rectangle Tiler",
      prompt: "Slice biggest squares off an a×b rectangle to read its continued fraction [q₀; q₁, q₂, …]!",
      speech: {
        en: "Tile a rectangle with the largest squares that fit and read off its continued fraction digits!",
        fr: "Pave un rectangle avec les plus grands carrés possibles pour lire sa fraction continue !",
        zh: "用最大的正方形不断铺满长方形，每种颜色正方形的个数就是连分数系数！",
        yue: "用最大嘅正方形不斷填滿長方形，每隻色嘅正方形數目就係連分數係數！",
      },
      biggerIdea: {
        summary: "Euclid's division algorithm literally peels off q₀ squares of size b×b, then q₁ squares of size r₁×r₁, turning any ratio a/b into a finite continued fraction.",
        formula: "a / b = q₀ + 1 / (q₁ + 1 / (q₂ + …))",
        note: "Fibonacci ratios like 21/13 yield the purest tiling: [1; 1, 1, 1, 1, 2]!",
      },
      mount: (ctx) => mountContinuedFractionEuclid(wrapCtx(ctx)),
    },
    {
      id: "farey-music-frets",
      tier: "hs",
      icon: "🎸",
      title: "String Ratios & Musical Frets",
      prompt: "Drag 🎸 to 1/2, 2/3, 3/4, or 4/5 of the vibrating string and pluck pure rational chords!",
      speech: {
        en: "Slide the bridge to simple fraction lengths along the string and listen to pure musical harmonies!",
        fr: "Glisse le chevalet sur des fractions simples de la corde et écoute les harmonies pures !",
        zh: "把琴码移动到二分之一、三分之二等简单分数位置，拨动琴弦听一听纯正和声！",
        yue: "將琴碼移去二分之一、三分之二呢啲簡單分數位置，撥下琴弦聽下純和聲！",
      },
      biggerIdea: {
        summary: "Shortening a vibrating string to length p/q multiplies its pitch frequency by the reciprocal q/p. Small-denominator ratios sound consonant because their waveforms align rapidly!",
        formula: "f = f₀ · (L / L_active) = f₀ · (q / p)",
        note: "2/3 string gives the Perfect Fifth (3:2 frequency); 1/2 gives the Octave (2:1).",
      },
      mount: (ctx) => mountFareyMusicFrets(wrapCtx(ctx)),
    },
  ]);
})();
