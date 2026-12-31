/* Unit 2 (Ages 7–12): Waves, Clouds & Jumps (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyQuantumKit;
  const {
    clamp,
    lerp,
    fmt,
    mag2,
    cAdd,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    drawPanel,
    wavelengthColor,
    callout,
  } = K;

  // 2.1 (PRESERVED): Amplitudes Add Before Squaring
  function mountProbabilityAmplitudes(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two quantum path arrows adding tip-to-tail before squaring", "0 0 640 400");
    ctx.stage.append(svg);

    let phiDeg = 0;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bDialCx = 148;
    const bDialCy = 298;
    const bR = 46;

    const phiHandle = ctx.handle(handleLayer, bDialCx + bR, bDialCy, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag phase arrow phi of Path B" },
      onDrag: {
        onMove: (px, py) => {
          const deg = Math.round((Math.atan2(bDialCy - py, px - bDialCx) * 180) / Math.PI);
          phiDeg = ((deg % 360) + 360) % 360;
          ctx.sfx.tone(240 + (1 + Math.cos((phiDeg * Math.PI) / 180)) * 160, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const phi = (phiDeg * Math.PI) / 180;
      const a = [0.5, 0];
      const b = [0.5 * Math.cos(phi), 0.5 * Math.sin(phi)];
      const sum = cAdd(a, b);
      const pQuantum = clamp(mag2(sum), 0, 1);
      const pClassical = mag2(a) + mag2(b);

      const leftCards = [
        { cx: 148, cy: 114, title: "Path A (α = 0.50)", deg: 0, col: "var(--qm-blue)", fill: "var(--qm-blue-fill)" },
        { cx: bDialCx, cy: bDialCy, title: `Path B (φ = ${phiDeg}°)`, deg: phiDeg, col: "var(--qm-gold-stroke)", fill: "var(--qm-gold-fill)" },
      ];
      leftCards.forEach((c, idx) => {
        ctx.shape(drawLayer, "rect", {
          x: 24,
          y: idx === 0 ? 22 : 196,
          width: 246,
          height: 170,
          rx: 16,
          fill: "var(--qm-panel)",
          stroke: "var(--qm-panel-stroke)",
          "stroke-width": 1.5,
        });
        ctx.shape(drawLayer, "text", {
          x: c.cx,
          y: idx === 0 ? 45 : 219,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: idx === 0 ? "var(--qm-blue)" : "var(--qm-gold)",
        }, c.title);
        ctx.shape(drawLayer, "circle", { cx: c.cx, cy: c.cy, r: bR, fill: c.fill, stroke: "var(--qm-grid)", "stroke-width": 1.5 });
        const ang = (c.deg * Math.PI) / 180;
        const tx = c.cx + bR * Math.cos(ang);
        const ty = c.cy - bR * Math.sin(ang);
        drawArrow(ctx, drawLayer, c.cx, c.cy, tx, ty, c.col, 4.5);
        if (idx === 1) moveHandle(phiHandle, tx, ty, "var(--qm-gold-stroke)");
      });

      ctx.shape(drawLayer, "rect", { x: 288, y: 22, width: 328, height: 344, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 452, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "Add Arrows First: α + βe^{iφ}");

      const sc = 110;
      const sx0 = 452 - 55;
      const sy0 = 152;
      ctx.shape(drawLayer, "circle", { cx: 452, cy: sy0, r: sc * 0.92, fill: "none", stroke: "var(--qm-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4" });
      const ax = sx0 + a[0] * sc;
      const ay = sy0 - a[1] * sc;
      const bx = ax + b[0] * sc;
      const by = ay - b[1] * sc;
      drawArrow(ctx, drawLayer, sx0, sy0, ax, ay, "var(--qm-blue)", 4);
      drawArrow(ctx, drawLayer, ax, ay, bx, by, "var(--qm-gold-stroke)", 4);
      if (Math.hypot(bx - sx0, by - sy0) > 4) {
        drawArrow(ctx, drawLayer, sx0, sy0, bx, by, "var(--qm-mint)", 5);
      } else {
        ctx.shape(drawLayer, "circle", { cx: sx0, cy: sy0, r: 7, fill: "var(--qm-coral)" });
      }

      const barX = 316;
      const barMaxW = 220;
      ctx.shape(drawLayer, "text", { x: barX, y: 266, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-mint)" }, `Quantum |α + β|² = ${(pQuantum * 100).toFixed(0)}% (${(pQuantum / 0.25).toFixed(1)}× single)`);
      ctx.shape(drawLayer, "rect", { x: barX, y: 274, width: barMaxW, height: 18, rx: 9, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: barX, y: 274, width: Math.max(2, barMaxW * pQuantum), height: 18, rx: 9, fill: "var(--qm-mint)" });

      ctx.shape(drawLayer, "text", { x: barX, y: 318, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, `Classical |α|² + |β|² = ${(pClassical * 100).toFixed(0)}% (2× single)`);
      ctx.shape(drawLayer, "rect", { x: barX, y: 326, width: barMaxW, height: 18, rx: 9, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: barX, y: 326, width: barMaxW * pClassical, height: 18, rx: 9, fill: "var(--qm-axis)" });

      addReadout(ctx, [
        ["Phase Difference φ", `${phiDeg}°`],
        ["Quantum |α + βe^{iφ}|²", `${(pQuantum * 100).toFixed(1)}%`, "var(--qm-mint)"],
        ["Classical |α|² + |β|²", "50.0%"],
        ["Single-Path |α|²", "25.0%"],
      ]);

      if (pQuantum > 0.96) setStatus(ctx, "Arrows align! |α + β|² = 4× single path!", "good");
      else if (pQuantum < 0.04) setStatus(ctx, "Arrows oppose! |α − β|² = 0 — total cancel!", "warn");
      else setStatus(ctx, "Drag φ to see arrows add before squaring!", "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0° (4×)"],
          [90, "90° (2×)"],
          [180, "180° (0)"],
          [270, "270° (2×)"],
        ],
        phiDeg,
        (v) => {
          phiDeg = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 2.2: Quantized Stair-Step Energy
  function mountQuantizedStairEnergy(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Classical smooth ramp vs quantized stair-step energy levels", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "box"; // "box" | "harmonic"
    let nHigh = 3;
    let nLow = 1;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const levelEnergy = (n) => (mode === "box" ? n * n : n + 0.5);
    const yOfLevel = (n) => 314 - (n - 1) * 70;
    const levelOfY = (y) => clamp(Math.round(1 + (314 - y) / 70), 1, 4);

    const highHandle = ctx.handle(handleLayer, 456, yOfLevel(nHigh), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "m",
      pulse: true,
      attrs: { "aria-label": "Drag upper quantum level m" },
      onDrag: {
        onMove: (_px, py) => {
          const picked = levelOfY(py);
          if (picked !== nHigh) {
            nHigh = Math.max(2, picked);
            if (nHigh <= nLow) nLow = Math.max(1, nHigh - 1);
            ctx.sfx.tone(240 + nHigh * 90, 0.05);
            render();
          }
        },
      },
    });

    const lowHandle = ctx.handle(handleLayer, 540, yOfLevel(nLow), {
      color: "var(--qm-blue)",
      r: 12,
      hitR: 26,
      label: "n",
      pulse: false,
      attrs: { "aria-label": "Drag lower quantum level n" },
      onDrag: {
        onMove: (_px, py) => {
          const picked = Math.min(nHigh - 1, levelOfY(py));
          if (picked !== nLow && picked >= 1) {
            nLow = picked;
            ctx.sfx.tone(220 + nLow * 80, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Left card: Classical smooth ramp
      ctx.shape(drawLayer, "rect", { x: 34, y: 36, width: 230, height: 326, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 149, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-muted)" }, "Classical Smooth Ramp");
      ctx.shape(drawLayer, "polygon", { points: "64,336 234,336 234,84", fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 149, y: 354, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" }, "Any height allowed");

      // Right card: Quantum Staircase
      ctx.shape(drawLayer, "rect", { x: 282, y: 36, width: 324, height: 326, rx: 14, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 444, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" },
        mode === "box" ? "Quantum Box (E_n ∝ n²)" : "Quantum Oscillator (E_n = n+½)",
      );

      for (let n = 1; n <= 4; n++) {
        const y = yOfLevel(n);
        const active = n === nHigh || n === nLow;
        ctx.shape(drawLayer, "line", {
          x1: 332,
          y1: y,
          x2: 576,
          y2: y,
          stroke: n === nHigh ? "var(--qm-gold-stroke)" : n === nLow ? "var(--qm-blue)" : "var(--qm-grid)",
          "stroke-width": active ? 3.5 : 2,
        });
        ctx.shape(drawLayer, "text", { x: 326, y: y + 4, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--qm-ink)" }, `E=${fmt(levelEnergy(n), mode === "box" ? 0 : 1)}`);
      }

      const yh = yOfLevel(nHigh);
      const yl = yOfLevel(nLow);
      const dE = levelEnergy(nHigh) - levelEnergy(nLow);
      const nm = clamp(Math.round(1800 / Math.max(0.5, dE)), 390, 720);
      const col = wavelengthColor(nm);

      if (nHigh > nLow) {
        drawArrow(ctx, drawLayer, 498, yh + 4, 498, yl - 4, col, 4);
        callout(ctx, drawLayer, 386, (yh + yl) / 2, `ΔE = ${fmt(dE, 1)}`, { fontSize: 11.5, stroke: col, color: col });
      }

      moveHandle(highHandle, 456, yh, "var(--qm-gold-stroke)");
      moveHandle(lowHandle, 540, yl, "var(--qm-blue)");

      addReadout(ctx, [
        ["Ladder Rule", mode === "box" ? "E_n = n² E₁ (widening)" : "E_n = (n+½)ℏω (even)"],
        ["Transition", `n = ${nHigh} → n = ${nLow}`],
        ["Photon Jump ΔE", `${fmt(dE, 2)} units`],
      ]);

      setStatus(ctx, `Jump ${nHigh} → ${nLow} emits photon ΔE = ${fmt(dE, 1)}!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["box", "Box (n²)"],
          ["harmonic", "Spring (n+½)"],
        ],
        mode,
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Jump 4 → 1", () => { nHigh = 4; nLow = 1; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Jump 3 → 2", () => { nHigh = 3; nLow = 2; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
    ]);

    render();
  }

  // 2.3: Discrete Atomic Neon Spectra
  function mountAtomicSpectra(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Discrete atomic emission spectrum barcode and Bohr electron jump", "0 0 640 400");
    ctx.stage.append(svg);

    const elements = {
      H: {
        name: "Hydrogen (H)",
        lines: [
          { nm: 656, label: "Hα 656 nm", n2: 3, n1: 2 },
          { nm: 486, label: "Hβ 486 nm", n2: 4, n1: 2 },
          { nm: 434, label: "Hγ 434 nm", n2: 5, n1: 2 },
          { nm: 410, label: "Hδ 410 nm", n2: 6, n1: 2 },
        ],
      },
      He: {
        name: "Helium (He)",
        lines: [
          { nm: 668, label: "668 nm", n2: 3, n1: 2 },
          { nm: 588, label: "588 nm", n2: 4, n1: 2 },
          { nm: 502, label: "502 nm", n2: 4, n1: 2 },
          { nm: 447, label: "447 nm", n2: 5, n1: 2 },
        ],
      },
      Ne: {
        name: "Neon (Ne)",
        lines: [
          { nm: 640, label: "640 nm", n2: 3, n1: 2 },
          { nm: 614, label: "614 nm", n2: 3, n1: 2 },
          { nm: 585, label: "585 nm", n2: 4, n1: 2 },
          { nm: 540, label: "540 nm", n2: 5, n1: 2 },
        ],
      },
    };

    let elem = "H";
    let selIdx = 0;
    let probeNm = 656;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nmToX = (nm) => clamp(58 + ((nm - 380) / 320) * 524, 58, 582);
    const xToNm = (x) => clamp(Math.round(380 + ((x - 58) / 524) * 320), 380, 700);

    const probeHandle = ctx.handle(handleLayer, nmToX(probeNm), 132, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "λ",
      pulse: true,
      attrs: { "aria-label": "Drag wavelength selector across spectral lines" },
      onDrag: {
        onMove: (px) => {
          probeNm = xToNm(px);
          const list = elements[elem].lines;
          let best = 0;
          let bestD = Infinity;
          list.forEach((ln, idx) => {
            const d = Math.abs(ln.nm - probeNm);
            if (d < bestD) {
              bestD = d;
              best = idx;
            }
          });
          if (bestD <= 6) {
            probeNm = list[best].nm;
          }
          selIdx = best;
          ctx.sfx.tone(750 - probeNm * 0.6, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const elData = elements[elem];
      const activeLine = elData.lines[selIdx] || elData.lines[0];
      const onLine = Math.abs(probeNm - activeLine.nm) <= 6;
      const curCol = wavelengthColor(probeNm);

      ctx.shape(drawLayer, "text", { x: 320, y: 48, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, `${elData.name} Emission Barcode (380–700 nm)`);

      // Dark spectrometer strip
      ctx.shape(drawLayer, "rect", { x: 46, y: 66, width: 548, height: 112, rx: 14, fill: "#0f172a", stroke: "var(--qm-panel-stroke)", "stroke-width": 2 });
      for (let nm = 400; nm <= 700; nm += 50) {
        const tx = nmToX(nm);
        ctx.shape(drawLayer, "line", { x1: tx, y1: 168, x2: tx, y2: 178, stroke: "#94a3b8", "stroke-width": 1.4 });
        ctx.shape(drawLayer, "text", { x: tx, y: 196, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--qm-muted)" }, `${nm}`);
      }

      elData.lines.forEach((ln, i) => {
        const lx = nmToX(ln.nm);
        const col = wavelengthColor(ln.nm);
        const isSel = i === selIdx && onLine;
        ctx.shape(drawLayer, "line", {
          x1: lx,
          y1: 74,
          x2: lx,
          y2: 170,
          stroke: col,
          "stroke-width": isSel ? 6 : 3.2,
        });
        if (isSel) {
          ctx.shape(drawLayer, "circle", { cx: lx, cy: 76, r: 5, fill: "#ffffff" });
        }
      });

      const scanX = nmToX(probeNm);
      ctx.shape(drawLayer, "line", { x1: scanX, y1: 70, x2: scanX, y2: 174, stroke: "#f8fafc", "stroke-width": 1.8, "stroke-dasharray": "3 3" });
      moveHandle(probeHandle, scanX, 132, curCol);

      // Orbit jump viewer at bottom
      const cx = 196;
      const cy = 286;
      for (let n = 1; n <= 4; n++) {
        ctx.shape(drawLayer, "circle", {
          cx,
          cy,
          r: 18 * n,
          fill: "none",
          stroke: n === activeLine.n1 ? "var(--qm-blue)" : n === activeLine.n2 ? "var(--qm-gold-stroke)" : "var(--qm-grid)",
          "stroke-width": n === activeLine.n1 || n === activeLine.n2 ? 2.4 : 1.2,
          "stroke-dasharray": n === activeLine.n1 || n === activeLine.n2 ? null : "4 3",
        });
      }
      ctx.shape(drawLayer, "circle", { cx, cy, r: 6, fill: "var(--qm-coral)" });
      const rHi = 18 * clamp(activeLine.n2, 2, 4);
      const rLo = 18 * clamp(activeLine.n1, 1, 3);
      drawArrow(ctx, drawLayer, cx + rHi, cy, cx + rLo + 3, cy, wavelengthColor(activeLine.nm), 3.5);

      ctx.shape(drawLayer, "rect", { x: 318, y: 222, width: 274, height: 128, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 455, y: 254, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: curCol }, onLine ? `Line: ${activeLine.label}` : `Scanner: ${probeNm} nm (Gap)`);
      ctx.shape(drawLayer, "text", { x: 455, y: 284, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, onLine ? `Transition: n = ${activeLine.n2} → n = ${activeLine.n1}` : `Nearest line: ${activeLine.label}`);
      ctx.shape(drawLayer, "text", { x: 455, y: 314, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, `Photon E = ${fmt(1240 / probeNm, 2)} eV`);

      addReadout(ctx, [
        ["Element", elData.name],
        ["Scanner λ", onLine ? activeLine.label : `${probeNm} nm (nearest ${activeLine.nm})`],
        ["Photon Energy", `${fmt(1240 / probeNm, 2)} eV`],
      ]);

      setStatus(ctx, onLine ? `${elData.name} glows at ${activeLine.nm} nm!` : `Dark gap at ${probeNm} nm — slide λ onto a bright line!`, onLine ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["H", "Hydrogen"],
          ["He", "Helium"],
          ["Ne", "Neon"],
        ],
        elem,
        (v) => {
          elem = v;
          selIdx = 0;
          probeNm = elements[elem].lines[0].nm;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Next Line ▶", () => {
        selIdx = (selIdx + 1) % elements[elem].lines.length;
        probeNm = elements[elem].lines[selIdx].nm;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 2.4 (PRESERVED): Three-Polarizer Paradox
  function mountPolarizerParadox(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Three polarizing filters showing 0 degree, middle angle theta, and 90 degree transmission", "0 0 640 400");
    ctx.stage.append(svg);

    let middleOn = true;
    let thetaDeg = 45;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midCx = 320;
    const midCy = 180;
    const dialR = 66;

    const thetaHandle = ctx.handle(handleLayer, midCx + dialR * Math.sin(Math.PI / 4), midCy - dialR * Math.cos(Math.PI / 4), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag middle polarizer angle theta" },
      onDrag: {
        onMove: (px, py) => {
          if (!middleOn) middleOn = true;
          const ang = (Math.atan2(px - midCx, midCy - py) * 180) / Math.PI;
          thetaDeg = clamp(Math.round(ang), 0, 90);
          const trans = Math.pow(Math.cos((thetaDeg * Math.PI) / 180), 2) * Math.pow(Math.sin((thetaDeg * Math.PI) / 180), 2);
          ctx.sfx.tone(240 + trans * 2200, 0.04);
          render();
        },
      },
    });

    function drawPolarizerPlate(cx, cy, deg, label, sub, active, highlightColor) {
      ctx.shape(drawLayer, "circle", {
        cx,
        cy,
        r: dialR,
        fill: active ? "var(--qm-panel)" : "var(--qm-panel-alt)",
        stroke: active ? highlightColor : "var(--qm-grid)",
        "stroke-width": active ? 3 : 1.5,
        "stroke-dasharray": active ? null : "5 4",
        opacity: active ? 1 : 0.45,
      });
      if (active) {
        const rad = (deg * Math.PI) / 180;
        const dx = Math.sin(rad);
        const dy = -Math.cos(rad);
        for (let off = -36; off <= 36; off += 18) {
          const px = -dy * off;
          const py = dx * off;
          const span = Math.sqrt(Math.max(100, (dialR - 10) ** 2 - off * off));
          ctx.shape(drawLayer, "line", {
            x1: (cx + px - dx * span).toFixed(1),
            y1: (cy + py - dy * span).toFixed(1),
            x2: (cx + px + dx * span).toFixed(1),
            y2: (cy + py + dy * span).toFixed(1),
            stroke: highlightColor,
            "stroke-width": 2,
            opacity: 0.45,
          });
        }
        ctx.shape(drawLayer, "line", {
          x1: (cx - dx * (dialR - 6)).toFixed(1),
          y1: (cy - dy * (dialR - 6)).toFixed(1),
          x2: (cx + dx * (dialR - 6)).toFixed(1),
          y2: (cy + dy * (dialR - 6)).toFixed(1),
          stroke: highlightColor,
          "stroke-width": 4.5,
          "stroke-linecap": "round",
        });
      }
      ctx.shape(drawLayer, "text", { x: cx, y: 84, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: active ? highlightColor : "var(--qm-muted)" }, label);
      ctx.shape(drawLayer, "text", { x: cx, y: 274, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, sub);
    }

    function render() {
      drawLayer.replaceChildren();
      const rad = (thetaDeg * Math.PI) / 180;
      const iAfter1 = 0.5;
      const iAfter2 = middleOn ? 0.5 * Math.cos(rad) ** 2 : 0.5;
      const iOut = middleOn ? 0.5 * Math.cos(rad) ** 2 * Math.sin(rad) ** 2 : 0;

      const beams = [
        [28, 128, 1.0, "var(--qm-blue)"],
        [128, 320, iAfter1, "var(--qm-blue)"],
        [320, 512, iAfter2, "var(--qm-gold-stroke)"],
        [512, 608, iOut, "var(--qm-mint)"],
      ];
      for (const [x1, x2, inten, col] of beams) {
        ctx.shape(drawLayer, "line", {
          x1,
          y1: 180,
          x2,
          y2: 180,
          stroke: inten > 0.002 ? col : "var(--qm-grid)",
          "stroke-width": Math.max(2, 16 * Math.sqrt(inten)),
          opacity: inten > 0.002 ? clamp(0.28 + inten * 0.72, 0.28, 1) : 0.35,
        });
      }

      drawPolarizerPlate(128, 180, 0, "Filter 1 (0°)", "50% pass", true, "var(--qm-blue)");
      drawPolarizerPlate(midCx, midCy, thetaDeg, middleOn ? `Middle (${thetaDeg}°)` : "Middle (Removed)", middleOn ? `${(iAfter2 * 100).toFixed(1)}% pass` : "Bypassed", middleOn, "var(--qm-gold)");
      drawPolarizerPlate(512, 180, 90, "Filter 3 (90°)", `${(iOut * 100).toFixed(1)}% out`, true, "var(--qm-mint)");

      const hx = midCx + dialR * Math.sin(rad);
      const hy = midCy - dialR * Math.cos(rad);
      moveHandle(thetaHandle, hx, hy, middleOn ? "var(--qm-gold-stroke)" : "var(--qm-muted)");
      thetaHandle.style.opacity = middleOn ? "1" : "0.45";

      const meterW = iOut > 0.001 ? Math.max(4, clamp(256 * (iOut / 0.125), 0, 256)) : 0;
      ctx.shape(drawLayer, "rect", { x: 80, y: 314, width: 480, height: 52, rx: 14, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 100, y: 345, "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `Output Light: ${(iOut * 100).toFixed(1)}%`);
      ctx.shape(drawLayer, "rect", { x: 280, y: 329, width: 256, height: 22, rx: 11, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 280, y: 329, width: meterW, height: 22, rx: 11, fill: "var(--qm-mint)" });

      addReadout(ctx, [
        ["Middle Filter", middleOn ? `ON at θ = ${thetaDeg}°` : "OFF (0° & 90° crossed)"],
        ["0.5·cos²θ·sin²θ", `${(iOut * 100).toFixed(1)}%`, iOut > 0.01 ? "var(--qm-mint)" : "var(--qm-coral)"],
        ["After Filter 1 (0°)", "50.0% (unpolarized)"],
        ["Peak at 45°", "12.5% (vs 0% without!)"],
      ]);

      if (!middleOn) setStatus(ctx, "0% light! Crossed 0° & 90° filters block everything.", "warn");
      else if (thetaDeg === 45) setStatus(ctx, "45° filter passes 12.5% light! Crossed alone: 0%.", "good");
      else if (iOut < 0.005) setStatus(ctx, "Aligned with 0° or 90° — 0% gets through.", "");
      else setStatus(ctx, `Middle ${thetaDeg}° lets ${(iOut * 100).toFixed(1)}% light pass!`, "good");
    }

    const toggleBtn = ctx.btn("🕶️ Middle Filter: ON", () => {
      middleOn = !middleOn;
      toggleBtn.textContent = middleOn ? "🕶️ Middle Filter: ON" : "🕶️ Middle Filter: OFF";
      toggleBtn.setAttribute("aria-pressed", String(middleOn));
      ctx.sfx.pop();
      render();
    }, { primary: true, pressed: true });
    ctrlRow(ctx, [toggleBtn]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0°"],
          [30, "30°"],
          [45, "45° (Max)"],
          [60, "60°"],
          [90, "90°"],
        ],
        thetaDeg,
        (v) => {
          thetaDeg = Number(v);
          middleOn = true;
          toggleBtn.textContent = "🕶️ Middle Filter: ON";
          toggleBtn.setAttribute("aria-pressed", "true");
          render();
        },
      ),
    ]);

    render();
  }

  // 2.5: Born Probability Clouds
  function mountBornClouds(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const wrap = ctx.E("div", { class: "qm-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 640, height: 400 });
    const svg = ctx.svg("Electron probability cloud with draggable radial shell probe", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    let orbital = "1s"; // "1s" | "2s" | "2p"
    let probeR = 52; // px radius 16..125 (1 a0 = 26 px)
    let dots = [];

    const cx = 206;
    const cy = 200;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function pdf2d(x, y) {
      const a0 = 26;
      const r = Math.hypot(x, y) / a0;
      if (orbital === "1s") return 4 * r * r * Math.exp(-2 * r);
      if (orbital === "2s") return 0.5 * r * r * Math.pow(2 - r, 2) * Math.exp(-r);
      const cosT = r > 1e-4 ? x / (r * a0) : 0;
      return 0.25 * Math.pow(r, 4) * Math.exp(-r) * cosT * cosT;
    }

    function radialP(rBohr) {
      if (orbital === "1s") return 4 * rBohr * rBohr * Math.exp(-2 * rBohr);
      if (orbital === "2s") return (1 / 8) * rBohr * rBohr * Math.pow(2 - rBohr, 2) * Math.exp(-rBohr);
      return (1 / 24) * Math.pow(rBohr, 4) * Math.exp(-rBohr);
    }

    function sampleDots() {
      dots = [];
      let guard = 0;
      while (dots.length < 420 && guard < 8000) {
        guard++;
        const rx = (Math.random() * 2 - 1) * 145;
        const ry = (Math.random() * 2 - 1) * 145;
        const r = Math.hypot(rx, ry);
        if (r > 145) continue;
        const a0 = 26;
        const rb = r / a0;
        let w = 0;
        if (orbital === "1s") w = Math.exp(-2 * rb);
        else if (orbital === "2s") w = Math.pow(2 - rb, 2) * Math.exp(-rb) * 0.45;
        else {
          const c = r > 1e-4 ? rx / r : 0;
          w = rb * rb * Math.exp(-rb) * c * c * 1.4;
        }
        if (Math.random() < clamp(w, 0, 1)) dots.push({ x: cx + rx, y: cy + ry, r });
      }
    }

    const rHandle = ctx.handle(handleLayer, cx + probeR, cy, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag shell ring radius r" },
      onDrag: {
        onMove: (px, py) => {
          probeR = clamp(Math.round(Math.hypot(px - cx, py - cy)), 16, 128);
          ctx.sfx.tone(220 + radialP(probeR / 26) * 320, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const g2d = canvas.getContext("2d");
      if (g2d) {
        const dark = document.documentElement.dataset.theme === "dark";
        g2d.clearRect(0, 0, 640, 400);
        g2d.fillStyle = dark ? "#131c26" : "#ffffff";
        g2d.fillRect(0, 0, 640, 400);
        for (const d of dots) {
          const inShell = Math.abs(d.r - probeR) <= 10;
          g2d.fillStyle = inShell ? (dark ? "#fbbf24" : "#b45309") : (dark ? "rgba(56,189,248,0.62)" : "rgba(3,105,161,0.58)");
          g2d.beginPath();
          g2d.arc(d.x, d.y, inShell ? 2.6 : 1.9, 0, Math.PI * 2);
          g2d.fill();
        }
      }

      ctx.shape(drawLayer, "circle", { cx, cy, r: probeR, fill: "none", stroke: "var(--qm-gold-stroke)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: 4, fill: "var(--qm-coral)" });
      moveHandle(rHandle, cx + probeR, cy, "var(--qm-gold-stroke)");

      // Right radial graph P(r) = r^2 |R(r)|^2
      ctx.shape(drawLayer, "rect", { x: 374, y: 34, width: 240, height: 332, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 494, y: 62, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `${orbital} Shell Probability`);

      const gx0 = 398;
      const gx1 = 592;
      const gy0 = 312;
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      let dPath = `M ${gx0} ${gy0}`;
      for (let i = 0; i <= 60; i++) {
        const rb = (i / 60) * 6.5;
        const px = lerp(gx0, gx1, i / 60);
        const py = gy0 - clamp(radialP(rb), 0, 0.7) * 320;
        dPath += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dPath, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 3 });

      const rBohr = probeR / 26;
      const curX = lerp(gx0, gx1, clamp(rBohr / 6.5, 0, 1));
      const curY = gy0 - clamp(radialP(rBohr), 0, 0.7) * 320;
      ctx.shape(drawLayer, "line", { x1: curX, y1: 88, x2: curX, y2: gy0, stroke: "var(--qm-gold-stroke)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "circle", { cx: curX, cy: curY, r: 6, fill: "var(--qm-gold-stroke)" });
      ctx.shape(drawLayer, "text", { x: 494, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, `r = ${fmt(rBohr, 2)} a₀`);

      const inRing = dots.filter((d) => Math.abs(d.r - probeR) <= 10).length;
      addReadout(ctx, [
        ["Orbital Cloud", orbital],
        ["Shell Radius", `${fmt(rBohr, 2)} a₀`],
        ["Dots in Shell", `${inRing} of ${dots.length}`, "var(--qm-gold)"],
      ]);

      setStatus(ctx, orbital === "2s" && Math.abs(rBohr - 2) < 0.35 ? "Radial node at r = 2 a₀! Almost zero dots here." : `Shell at ${fmt(rBohr, 2)} a₀ catches ${inRing} electron dots.`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["1s", "1s Ball"],
          ["2s", "2s Ring"],
          ["2p", "2p Lobes"],
        ],
        orbital,
        (v) => {
          orbital = v;
          sampleDots();
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎲 Resample 420 Dots", () => {
        sampleDots();
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
    ]);

    sampleDots();
    render();
  }

  // 2.6: Heisenberg Squish Trade-Off
  function mountHeisenbergSquish(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Heisenberg position vs momentum wavepacket uncertainty trade-off", "0 0 640 400");
    ctx.stage.append(svg);

    let sigmaX = 1.0; // 0.35 .. 2.4
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xCx = 320;
    const xHandle = ctx.handle(handleLayer, xCx + sigmaX * 56, 128, {
      color: "var(--qm-blue)",
      r: 12,
      hitR: 26,
      label: "σx",
      pulse: true,
      attrs: { "aria-label": "Drag position packet width sigma x" },
      onDrag: {
        onMove: (px) => {
          sigmaX = clamp(Math.abs(px - xCx) / 56, 0.35, 2.4);
          ctx.sfx.tone(240 + (1 / sigmaX) * 140, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const sigmaP = 0.5 / sigmaX; // hbar = 1 -> sigmaX * sigmaP = 0.5

      // Top panel: Position wavepacket |psi(x)|^2
      ctx.shape(drawLayer, "text", { x: 42, y: 46, "font-size": 14, "font-weight": 800, fill: "var(--qm-blue)" }, `Position Spread Δx = ${fmt(sigmaX, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 60, y1: 162, x2: 580, y2: 162, stroke: "var(--qm-axis)", "stroke-width": 2 });
      const ampX = clamp(82 / Math.sqrt(sigmaX), 26, 102);
      let dX = "M 60 162";
      for (let i = 0; i <= 100; i++) {
        const u = lerp(-4.5, 4.5, i / 100);
        const px = lerp(60, 580, i / 100);
        const py = 162 - ampX * Math.exp(-(u * u) / (2 * sigmaX * sigmaX));
        dX += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      dX += " L 580 162 Z";
      ctx.shape(drawLayer, "path", { d: dX, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2.8 });
      moveHandle(xHandle, clamp(xCx + sigmaX * 56, 80, 560), 128, "var(--qm-blue)");

      // Bottom panel: Momentum wavepacket |phi(p)|^2
      ctx.shape(drawLayer, "text", { x: 42, y: 212, "font-size": 14, "font-weight": 800, fill: "var(--qm-gold)" }, `Momentum Spread Δp = ${fmt(sigmaP, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 60, y1: 332, x2: 580, y2: 332, stroke: "var(--qm-axis)", "stroke-width": 2 });
      const ampP = clamp(82 / Math.sqrt(sigmaP), 26, 102);
      let dP = "M 60 332";
      for (let i = 0; i <= 100; i++) {
        const u = lerp(-4.5, 4.5, i / 100);
        const px = lerp(60, 580, i / 100);
        const py = 332 - ampP * Math.exp(-(u * u) / (2 * sigmaP * sigmaP));
        dP += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      dP += " L 580 332 Z";
      ctx.shape(drawLayer, "path", { d: dP, fill: "var(--qm-gold-fill)", stroke: "var(--qm-gold-stroke)", "stroke-width": 2.8 });

      ctx.shape(drawLayer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-mint)" }, `Product Δx · Δp = ${fmt(sigmaX * sigmaP, 2)} ℏ  (Minimum 0.50 ℏ!)`);

      addReadout(ctx, [
        ["Position Δx", fmt(sigmaX, 2)],
        ["Momentum Δp", fmt(sigmaP, 2)],
        ["Product Δx·Δp", "0.50 ℏ (Heisenberg bound)", "var(--qm-mint)"],
      ]);

      setStatus(ctx, sigmaX < 0.65 ? "Squeezed tight in x — momentum balloons wide!" : sigmaX > 1.7 ? "Wide position cloud — momentum sharpens narrow!" : "Drag σx to trade position precision for momentum!", "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0.45, "Tight x"],
          [1.0, "Balanced"],
          [2.0, "Tight p"],
        ],
        1.0,
        (v) => {
          sigmaX = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 2.7: Stern-Gerlach Magnet Split
  function mountSternGerlach(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Stern-Gerlach magnetic beam splitting silver atoms into two spin spots", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaDeg = 60;
    let counts = [0, 0];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const magCx = 330;
    const magCy = 186;
    const magR = 62;

    const angHandle = ctx.handle(handleLayer, magCx + magR * Math.sin((thetaDeg * Math.PI) / 180), magCy - magR * Math.cos((thetaDeg * Math.PI) / 180), {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag second Stern-Gerlach magnet angle" },
      onDrag: {
        onMove: (px, py) => {
          const deg = Math.round((Math.atan2(px - magCx, magCy - py) * 180) / Math.PI);
          thetaDeg = clamp(Math.abs(deg), 0, 180);
          counts = [0, 0];
          ctx.sfx.tone(240 + Math.cos((thetaDeg * Math.PI) / 360) ** 2 * 240, 0.04);
          render();
        },
      },
    });

    function fireAtoms() {
      const pUp = Math.cos((thetaDeg * Math.PI) / 360) ** 2;
      for (let i = 0; i < 60; i++) {
        if (Math.random() < pUp) counts[0]++;
        else counts[1]++;
      }
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const pUp = Math.cos((thetaDeg * Math.PI) / 360) ** 2;
      const pDn = 1 - pUp;

      // Oven + First SG Z+ filter
      ctx.shape(drawLayer, "rect", { x: 38, y: 158, width: 62, height: 56, rx: 10, fill: "var(--qm-gold-fill)", stroke: "var(--qm-gold-stroke)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 69, y: 191, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-gold-ink)" }, "Ag |+z⟩");
      ctx.shape(drawLayer, "line", { x1: 100, y1: 186, x2: 266, y2: 186, stroke: "var(--qm-blue)", "stroke-width": 5 });

      // Second SG magnet tilted at thetaDeg
      ctx.shape(drawLayer, "circle", { cx: magCx, cy: magCy, r: magR, fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 2.6 });
      const rad = (thetaDeg * Math.PI) / 180;
      const dx = Math.sin(rad);
      const dy = -Math.cos(rad);
      drawArrow(ctx, drawLayer, magCx - dx * 40, magCy - dy * 40, magCx + dx * 40, magCy + dy * 40, "var(--qm-violet)", 4);
      ctx.shape(drawLayer, "text", { x: magCx, y: 106, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-violet)" }, `SG Magnet θ = ${thetaDeg}°`);
      moveHandle(angHandle, magCx + magR * Math.sin(rad), magCy - magR * Math.cos(rad), "var(--qm-violet)");

      // Split output beams to two discrete spots!
      ctx.shape(drawLayer, "line", { x1: magCx + 60, y1: 186, x2: 516, y2: 112, stroke: "var(--qm-mint)", "stroke-width": Math.max(1.5, 9 * Math.sqrt(pUp)), opacity: clamp(0.2 + pUp, 0.2, 1) });
      ctx.shape(drawLayer, "line", { x1: magCx + 60, y1: 186, x2: 516, y2: 260, stroke: "var(--qm-coral)", "stroke-width": Math.max(1.5, 9 * Math.sqrt(pDn)), opacity: clamp(0.2 + pDn, 0.2, 1) });

      // Detector screen
      ctx.shape(drawLayer, "rect", { x: 516, y: 74, width: 86, height: 226, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "circle", { cx: 559, cy: 112, r: 16, fill: "var(--qm-mint-fill)", stroke: "var(--qm-mint)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 559, y: 117, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-mint-ink)" }, `+½`);
      ctx.shape(drawLayer, "text", { x: 559, y: 146, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-ink)" }, `${Math.round(pUp * 100)}%`);

      ctx.shape(drawLayer, "circle", { cx: 559, cy: 260, r: 16, fill: "var(--qm-coral-fill)", stroke: "var(--qm-coral)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 559, y: 265, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-coral-ink)" }, `−½`);
      ctx.shape(drawLayer, "text", { x: 559, y: 292, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-ink)" }, `${Math.round(pDn * 100)}%`);

      ctx.shape(drawLayer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" },
        `2 Discrete Spots (Never a Smear!) · Fired: +½ (${counts[0]}) | −½ (${counts[1]})`,
      );

      addReadout(ctx, [
        ["Magnet Angle θ", `${thetaDeg}°`],
        ["P(+½) = cos²(θ/2)", `${(pUp * 100).toFixed(1)}%`, "var(--qm-mint)"],
        ["P(−½) = sin²(θ/2)", `${(pDn * 100).toFixed(1)}%`, "var(--qm-coral)"],
      ]);

      setStatus(ctx, `Split into two quantized dots: ${Math.round(pUp * 100)}% Up / ${Math.round(pDn * 100)}% Down.`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0°"],
          [60, "60°"],
          [90, "90° (50/50)"],
          [180, "180°"],
        ],
        thetaDeg,
        (v) => {
          thetaDeg = Number(v);
          counts = [0, 0];
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔥 Fire 60 Silver Atoms", fireAtoms, { primary: true }),
    ]);

    render();
  }

  // 2.8: Quantum Tunneling Barrier
  function mountQuantumTunnelingBarrier(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quantum tunneling barrier with draggable barrier height V0 and width L", "0 0 640 400");
    ctx.stage.append(svg);

    let energy = 1.6; // eV (fixed E=1.6 eV, V0 draggable 1.2..4.5 eV)
    let v0 = 2.8;
    let widthNm = 0.6; // 0.2 .. 1.4 nm

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const barX = 270;
    const baseY = 326;
    const scaleY = 58; // px per eV
    const scaleX = 120; // px per nm

    const vHandle = ctx.handle(handleLayer, barX + (widthNm * scaleX) / 2, baseY - v0 * scaleY, {
      color: "var(--qm-coral)",
      r: 12,
      hitR: 26,
      label: "V₀",
      pulse: true,
      attrs: { "aria-label": "Drag barrier height V0" },
      onDrag: {
        onMove: (_px, py) => {
          v0 = clamp((baseY - py) / scaleY, 0.8, 4.4);
          ctx.sfx.tone(220 + v0 * 70, 0.04);
          render();
        },
      },
    });

    const wHandle = ctx.handle(handleLayer, barX + widthNm * scaleX, baseY - 120, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "L",
      pulse: false,
      attrs: { "aria-label": "Drag barrier width L" },
      onDrag: {
        onMove: (px) => {
          widthNm = clamp((px - barX) / scaleX, 0.2, 1.4);
          ctx.sfx.tone(440 - widthNm * 140, 0.04);
          render();
        },
      },
    });

    function transmission() {
      const a = 5.12 * widthNm; // sqrt(2m)/hbar in eV^-0.5 nm^-1 ≈ 5.12
      if (energy >= v0) {
        const k2 = Math.sqrt(Math.max(0.01, energy - v0));
        const sinTerm = Math.sin(a * k2);
        return clamp(1 / (1 + (v0 * v0 * sinTerm * sinTerm) / Math.max(1e-4, 4 * energy * (energy - v0))), 0.01, 1);
      }
      const kappa = Math.sqrt(Math.max(0.01, v0 - energy));
      const arg = clamp(a * kappa, 0, 12);
      const s = Math.sinh(arg);
      return clamp(1 / (1 + (v0 * v0 * s * s) / Math.max(1e-4, 4 * energy * (v0 - energy))), 1e-4, 1);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const T = transmission();
      const bw = widthNm * scaleX;
      const vTop = baseY - v0 * scaleY;
      const eY = baseY - energy * scaleY;

      ctx.shape(drawLayer, "line", { x1: 44, y1: baseY, x2: 596, y2: baseY, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "rect", { x: barX, y: vTop, width: bw, height: baseY - vTop, rx: 6, fill: "var(--qm-coral-fill)", stroke: "var(--qm-coral)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "line", { x1: 44, y1: eY, x2: 596, y2: eY, stroke: "var(--qm-blue)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "text", { x: 54, y: eY - 8, "font-size": 12, "font-weight": 800, fill: "var(--qm-blue)" }, `E = ${fmt(energy, 1)} eV`);

      // Incident + reflected wave
      let dIn = `M 52 ${eY.toFixed(1)}`;
      for (let x = 52; x <= barX; x += 5) {
        const y = eY + Math.sin((x - 52) * 0.16) * 20;
        dIn += ` L ${x} ${y.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dIn, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 3 });

      // Exponential decay or oscillatory inside barrier
      let dMid = `M ${barX} ${(eY - 20).toFixed(1)}`;
      for (let i = 1; i <= 20; i++) {
        const u = i / 20;
        const x = barX + u * bw;
        const amp = 20 * lerp(1, Math.sqrt(T), u);
        dMid += ` L ${x.toFixed(1)} ${(eY - amp).toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dMid, fill: "none", stroke: "var(--qm-violet)", "stroke-width": 2.4, "stroke-dasharray": "4 3" });

      // Transmitted wave
      const ampT = Math.max(2, 20 * Math.sqrt(T));
      let dOut = `M ${(barX + bw).toFixed(1)} ${eY.toFixed(1)}`;
      for (let x = barX + bw; x <= 588; x += 5) {
        const y = eY + Math.sin((x - (barX + bw)) * 0.16) * ampT;
        dOut += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dOut, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 3 });

      moveHandle(vHandle, barX + bw / 2, vTop, "var(--qm-coral)");
      moveHandle(wHandle, barX + bw, baseY - 120, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Barrier (V₀, L)", `${fmt(v0, 2)} eV, ${fmt(widthNm, 2)} nm`],
        ["Particle Energy E", `${fmt(energy, 2)} eV`],
        ["Transmission T", `${(T * 100).toFixed(2)}%`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, energy >= v0 ? `Above barrier (E ≥ V₀): T = ${(T * 100).toFixed(1)}%` : `Tunneling through wall: T = ${(T * 100).toFixed(2)}%`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0.3, "Thin 0.3 nm"],
          [0.6, "Mid 0.6 nm"],
          [1.1, "Wide 1.1 nm"],
        ],
        widthNm,
        (v) => {
          widthNm = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  const chapters = [
    {
      id: "probability-amplitudes",
      tier: "7-12",
      icon: "🎯",
      title: "Amplitudes Add Before Squaring",
      prompt: "Spin Path B's arrow φ so the two arrows add tip-to-tail—watch them reach 4× brightness or cancel to zero!",
      speech: {
        en: "Drag Path B's arrow! In quantum physics, arrows add tip to tail before we square their length.",
        fr: "Fais tourner la flèche du chemin B ! En physique quantique, on additionne les flèches avant de mettre au carré.",
        zh: "拖动路径B的相位箭头！在量子力学里，先让箭头首尾相加，再平方算概率。",
        yue: "拖動路徑 B 嘅相位箭嘴！喺量子力學入面，要先將箭嘴首尾相加，再平方計概率。",
      },
      biggerIdea: {
        summary: "Classical odds only ever add up bigger and bigger. Quantum probability arrows can point opposite ways and erase each other before you ever measure!",
        formula: "P = |α + βe^{iφ}|² = |α|² + |β|² + 2|α||β|cos φ  ∈ [0, 4|α|²]",
        note: "The cross term 2|α||β|cos φ is pure interference—positive at φ=0°, zero at 90°, negative at 180°.",
      },
      mount: mountProbabilityAmplitudes,
    },
    {
      id: "quantized-stair-step-energy",
      tier: "7-12",
      icon: "📶",
      title: "Quantized Stair-Step Energy",
      prompt: "Drag upper level m and lower level n on the quantum staircase to compare smooth ramps against discrete photon jumps!",
      speech: {
        en: "Drag levels m and n on the quantum energy staircase! Unlike a smooth ramp, electrons only jump between whole rungs.",
        fr: "Glisse les niveaux m et n sur l'escalier quantique ! Contrairement à une rampe lisse, les sauts émettent des photons précis.",
        zh: "拖动量子能量阶梯上的 m 和 n 级！与平滑斜坡不同，粒子只能在固定台阶间跃迁并放出光子。",
        yue: "拖動量子能量樓梯嘅 m 同 n 級！同平滑斜坡唔同，粒子只可以喺固定梯級之間跳躍同放出光子。",
      },
      biggerIdea: {
        summary: "Everyday hills let a skateboard rest at any height. Inside tiny atoms and boxes, standing waves forbid in-between heights—only crisp staircase rungs exist!",
        formula: "E_n(box) = n² E₁,  E_n(harmonic) = ℏω(n + ½),  ΔE = hν",
        note: "Because box levels spread as n², high jumps release much bluer photons than low jumps.",
      },
      mount: mountQuantizedStairEnergy,
    },
    {
      id: "atomic-neon-spectra",
      tier: "7-12",
      icon: "🎆",
      title: "Discrete Atomic Neon Spectra",
      prompt: "Switch Hydrogen, Helium, and Neon, then drag λ across the bright barcode lines to see each element's fingerprint!",
      speech: {
        en: "Switch elements and drag the wavelength marker across the glowing emission lines to read each atom's unique light fingerprint!",
        fr: "Change d'élément et glisse le marqueur sur les raies brillantes pour lire l'empreinte lumineuse unique de chaque atome !",
        zh: "切换氢、氦、氖元素，拖动波长标尺穿过发光谱线，查看每种原子独一无二的光指纹！",
        yue: "切換氫、氦、氖元素，拖動波長標尺穿過發光譜線，睇下每種原子獨一無二嘅光指紋！",
      },
      biggerIdea: {
        summary: "Every element has its own secret energy staircase. When electrons hop down those stairs, they stamp a glowing barcode across the dark sky that astronomers read from distant stars!",
        formula: "1/λ = R_∞ (1/n₁² − 1/n₂²),  E = hc/λ ≈ 1240 eV·nm / λ",
        note: "Balmer series transitions ending at n₁ = 2 produce Hydrogen's famous visible red (656 nm) and cyan (486 nm) lines.",
      },
      mount: mountAtomicSpectra,
    },
    {
      id: "polarizer-paradox",
      tier: "7-12",
      icon: "🕶️",
      title: "Three-Polarizer Paradox",
      prompt: "Crossed 0° and 90° sunglasses block every drop of light—slide a 45° filter between them and light streams out!",
      speech: {
        en: "Crossed zero and ninety degree filters block all light, yet slipping a forty-five degree filter between them lets twelve point five percent shine through!",
        fr: "Deux filtres croisés à zéro et quatre-vingt-dix degrés bloquent toute lumière, mais un filtre à quarante-cinq degrés entre les deux la laisse passer !",
        zh: "垂直交叉的偏振片会挡住所有光，但在中间插一片四十五度偏振片，竟然会有百分之十二点五的光穿过去！",
        yue: "垂直交叉嘅偏振片會擋晒所有光，但喺中間插一片四十五度偏振片，竟然會有百分之十二點五嘅光穿過！",
      },
      biggerIdea: {
        summary: "Adding an extra filter sounds like it should block even more light, yet it gently tilts the photon's arrow halfway so part of it can step through the final gate.",
        formula: "I₁ = 50% (Filter 1),  I_out = 0.5·cos²(θ)·sin²(θ) = (1/8)sin²(2θ),  max = 12.5% at θ = 45°",
        note: "Each polarizer projects the state onto its axis (Malus's Law), changing the photon state rather than merely filtering hidden labels.",
      },
      mount: mountPolarizerParadox,
    },
    {
      id: "born-probability-clouds",
      tier: "7-12",
      icon: "☁️",
      title: "Born Probability Clouds",
      prompt: "Drag the gold ring r across 1s, 2s, and 2p electron clouds to discover where the electron likes to visit most!",
      speech: {
        en: "Drag the gold ring across the one s, two s, and two p electron clouds to count dots and spot empty radial shells!",
        fr: "Glisse l'anneau doré à travers les nuages électroniques 1s, 2s et 2p pour compter les points et trouver les nœuds !",
        zh: "拖动金色圆环穿过 1s、2s 和 2p 电子云，数一数哪个半径里的电子出现概率最大！",
        yue: "拖動金色圓環穿過 1s、2s 同 2p 電子雲，數下邊個半徑出現電子嘅機會最大！",
      },
      biggerIdea: {
        summary: "Electrons don't orbit like neat little train tracks—they shimmer as fuzzy probability clouds! Notice how the 2s cloud even has a quiet empty gap at two Bohr radii.",
        formula: "P(r) = 4πr²|ψ_{nℓ}(r)|²  (peak for 1s at r = a₀)",
        note: "Born's rule turns wave amplitude squared into spatial dot density; radial nodes occur where ψ(r) crosses zero.",
      },
      mount: mountBornClouds,
    },
    {
      id: "heisenberg-squish-tradeoff",
      tier: "7-12",
      icon: "⚖️",
      title: "Heisenberg Squish Trade-Off",
      prompt: "Squeeze the blue position cloud Δx narrower and watch the gold momentum cloud Δp puff out wider!",
      speech: {
        en: "Drag the blue width handle tighter! Squeezing where a wave lives makes its speed spread wider by Heisenberg's law.",
        fr: "Resserre la largeur bleue ! Plus la position est précise, plus la quantité de mouvement s'étale selon Heisenberg.",
        zh: "把蓝色位置宽度捏得更窄！根据海森堡不确定性原理，位置越集中，动量分布就会变得越宽。",
        yue: "將藍色位置寬度揑得越窄！根據海森堡不確定性原理，位置越集中，動量分布就會變得越闊。",
      },
      biggerIdea: {
        summary: "Pinning a wave down into one tiny spot takes mixing lots of fast and slow ripples together. So nature makes a fair bargain: narrow here means wide there!",
        formula: "σ_x · σ_p ≥ ℏ/2  (Gaussian wavepacket saturates equality)",
        note: "Position and momentum wavefunctions are Fourier transforms of one another, mathematically enforcing Δx Δp ≥ ℏ/2.",
      },
      mount: mountHeisenbergSquish,
    },
    {
      id: "stern-gerlach-magnet-split",
      tier: "7-12",
      icon: "🧲",
      title: "Stern-Gerlach Magnet Split",
      prompt: "Twist the magnet angle θ and fire silver atoms—they ALWAYS land in two crisp spots instead of a smooth smear!",
      speech: {
        en: "Twist the magnet angle and fire silver atoms! Instead of a continuous smear, every atom picks strictly Spin Up or Spin Down.",
        fr: "Tourne l'aimant et tire des atomes d'argent ! Ils atterrissent toujours en deux taches nettes : haut ou bas.",
        zh: "旋转磁铁角度再发射银原子！它们不会涂成一片，而是每次都清清楚楚分裂成上、下两个斑点。",
        yue: "轉動磁石角度再發射銀原子！佢哋唔會塗成一片，而係每次都清清楚楚分裂成上、下兩點。",
      },
      biggerIdea: {
        summary: "Tiny spinning magnets in classical physics could point any tilt and smear across a screen. Quantum silver atoms refuse to sit in between—they snap Up or Down every time!",
        formula: "P(+½ | θ) = cos²(θ/2),  P(−½ | θ) = sin²(θ/2)",
        note: "The 1922 Stern-Gerlach experiment directly proved spatial quantization of intrinsic spin-1/2 angular momentum.",
      },
      mount: mountSternGerlach,
    },
    {
      id: "quantum-tunneling-barrier",
      tier: "7-12",
      icon: "🧱",
      title: "Quantum Tunneling Barrier",
      prompt: "Drag barrier height V₀ and wall width L to watch the wave fade exponentially inside the wall and leak out the far side!",
      speech: {
        en: "Drag barrier height V zero and width L to see how thin walls let quantum waves fade inside and emerge on the other side.",
        fr: "Glisse la hauteur V zéro et la largeur L de la barrière pour observer la décroissance exponentielle et l'effet tunnel !",
        zh: "拖动势垒高度 V₀ 和厚度 L，看看量子波怎样在墙内指数衰减并从另一侧穿透出来！",
        yue: "拖動勢壘高度 V₀ 同厚度 L，睇下量子波點樣喺牆內指數衰減再喺另一邊穿透出嚟！",
      },
      biggerIdea: {
        summary: "Inside a wall taller than its energy, a quantum wave shrinks faster and faster like an echo in thick snow. If the wall ends soon enough, part of the wave wakes up outside!",
        formula: "T ≈ [1 + (V₀² sinh²(κL))/(4E(V₀−E))]⁻¹ ≈ 16(E/V₀)(1−E/V₀)e^{−2κL}",
        note: "Notice how widening L suppresses T exponentially, while raising V₀ increases decay constant κ = √(2m(V₀−E))/ℏ.",
      },
      mount: mountQuantumTunnelingBarrier,
    },
  ];

  S.registerUnit("quantum", "u2-wave-quanta", chapters);
})();
