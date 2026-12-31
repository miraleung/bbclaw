/* Unit 8 (Extra Material): Engineering, Quantum, Droste, MRI & Fluid Flow — 9 chapters across 3–6..PhD. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const L = window.ComplexLab;
  const { clamp, fmt, fmtComplex, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, drawArrow, buildClippedPath, drawPlane } = L;

  // 8.1 (3-6, isExtra): Escher Droste Conformal Spiral
  function mountEscherDroste(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Escher Droste conformal spiral warping nested squares via exp(c * log z)", "0 0 640 400");
    ctx.stage.append(svg);

    let twist = 0.28;
    let ringRatio = 2.0;
    const ox = 320, oy = 200;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tH = ctx.handle(handleLayer, ox + 120, oy - twist * 220, {
      color: "var(--cx-amber)", r: 13, hitR: 26, label: "🌀", pulse: true,
      attrs: { "aria-label": "Drag twist handle to spiral the Escher Droste frames" },
      onDrag: {
        onMove: (px, py) => {
          twist = clamp(Math.round(((oy - py) / 220) * 50) / 50, -0.55, 0.55);
          ringRatio = clamp(Math.round(((px - ox) / 60) * 10) / 10, 1.5, 2.8);
          ctx.sfx.tone(240 + Math.abs(twist) * 320, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const logR = Math.log(ringRatio);
      const alpha = Math.atan2(twist * 2 * Math.PI, logR);
      const scaleCos = Math.cos(alpha);

      const colors = ["var(--cx-mint)", "var(--cx-blue)", "var(--cx-violet)", "var(--cx-amber)", "var(--cx-coral)"];
      for (let ring = -3; ring <= 4; ring++) {
        const baseR = 48 * Math.pow(ringRatio, ring * 0.5);
        const pts = [];
        const segs = 32;
        for (let i = 0; i <= segs; i++) {
          const th = (2 * Math.PI * i) / segs;
          // Square-like radius modulation
          const sqMod = 1 / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th)));
          const lr = Math.log(baseR * Math.min(1.414, sqMod));
          // Droste conformal exponent c = cos(alpha)*exp(i*alpha)
          const u = scaleCos * (lr * Math.cos(alpha) - th * Math.sin(alpha));
          const v = scaleCos * (lr * Math.sin(alpha) + th * Math.cos(alpha));
          const rOut = Math.exp(clamp(u, 1.5, 5.45));
          const px = clamp(ox + rOut * Math.cos(v), 24, 616);
          const py = clamp(oy - rOut * Math.sin(v), 24, 376);
          pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        }
        const col = colors[((ring + 3) % colors.length)];
        ctx.shape(drawLayer, "polygon", {
          points: pts.join(" "),
          fill: "none",
          stroke: col,
          "stroke-width": 2.8,
          opacity: 0.85,
        });
      }

      moveHandle(tH, clamp(ox + ringRatio * 60, 120, 560), clamp(oy - twist * 220, 48, 352), "var(--cx-amber)");

      setStatus(ctx, Math.abs(twist) < 0.03 ? "Zero twist: nested frames sit straight!" : `Droste spiral twist = ${fmt(twist, 2)} · Every corner stays 90°!`, Math.abs(twist) > 0.2 ? "good" : "");
      addReadout(ctx, [
        ["Spiral Twist", fmt(twist, 2), "var(--cx-amber)"],
        ["Zoom Ratio", `× ${fmt(ringRatio, 1)} per loop`],
        ["Tilt Angle α", `${Math.round((alpha * 180) / Math.PI)}°`],
        ["Map Type", "Conformal w = exp(c·log z)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Straight Frames", () => { twist = 0; ringRatio = 2.0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Escher Spiral!", () => { twist = 0.28; ringRatio = 2.0; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Reverse Whirlpool", () => { twist = -0.32; ringRatio = 2.1; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 8.2 (7-12, isExtra): Challenge: Mandelbrot Bulb Hunter
  function mountMandelbrotBulbHunter(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const stack = ctx.E("div", { class: "cx-canvas-stack" });
    const canvas = ctx.E("canvas", { width: "640", height: "400", "aria-label": "Mandelbrot fractal hunt backdrop" });
    const svg = ctx.svg("Hunt periodic mini-bulbs inside the Mandelbrot set", "0 0 640 400");
    stack.append(canvas, svg);
    ctx.stage.append(stack);

    let targetP = 2;
    let c = [-0.2, 0.1];
    const ox = 434, oy = 200, sc = 152;
    const toPx = (re) => ox + re * sc, toPy = (im) => oy - im * sc;

    function paintBackdrop() {
      const g2d = canvas.getContext("2d");
      if (!g2d) return;
      const w = canvas.width, h = canvas.height, img = g2d.createImageData(w, h), data = img.data;
      const dark = document.documentElement.dataset.theme === "dark";
      for (let py = 0; py < h; py++) {
        const ci = (oy - py) / sc;
        for (let px = 0; px < w; px++) {
          const cr = (px - ox) / sc;
          let zr = 0, zi = 0, iter = 0;
          while (zr * zr + zi * zi <= 4 && iter < 40) {
            const nr = zr * zr - zi * zi + cr;
            zi = 2 * zr * zi + ci;
            zr = nr;
            iter++;
          }
          const idx = (py * w + px) * 4;
          if (iter === 40) {
            data[idx] = dark ? 16 : 21; data[idx + 1] = dark ? 28 : 36; data[idx + 2] = dark ? 44 : 54;
          } else {
            const t = iter / 40;
            data[idx] = Math.round(dark ? 24 + 90 * t : 244 - 165 * t);
            data[idx + 1] = Math.round(dark ? 45 + 170 * Math.sqrt(t) : 240 - 95 * t);
            data[idx + 2] = Math.round(dark ? 80 + 165 * t : 230 - 30 * t);
          }
          data[idx + 3] = 255;
        }
      }
      g2d.putImageData(img, 0, 0);
    }

    paintBackdrop();
    const obs = new MutationObserver(() => paintBackdrop());
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ctx.onCleanup(() => obs.disconnect());

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function detectPeriod(cr, ci) {
      let zr = 0, zi = 0;
      for (let k = 0; k < 80; k++) {
        const nr = zr * zr - zi * zi + cr;
        zi = 2 * zr * zi + ci;
        zr = nr;
        if (zr * zr + zi * zi > 16) return 0; // escaped
      }
      const refR = zr, refI = zi;
      for (let p = 1; p <= 6; p++) {
        const nr = zr * zr - zi * zi + cr;
        zi = 2 * zr * zi + ci;
        zr = nr;
        if (Math.hypot(zr - refR, zi - refI) < 0.04) return p;
      }
      return -1; // chaotic / long period
    }

    const cH = ctx.handle(handleLayer, toPx(c[0]), toPy(c[1]), {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "c", pulse: true,
      attrs: { "aria-label": "Drag hunter c to find target period bulb" },
      onDrag: {
        onMove: (px, py) => {
          c = [clamp(Math.round(((px - ox) / sc) * 100) / 100, -2.1, 0.8), clamp(Math.round(((oy - py) / sc) * 100) / 100, -1.15, 1.15)];
          const p = detectPeriod(c[0], c[1]);
          if (p === targetP) ctx.sfx.win();
          else ctx.sfx.tone(240 + Math.max(0, p) * 55, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      // Plot settled attractor cycle
      let zr = 0, zi = 0;
      for (let k = 0; k < 48; k++) {
        const nr = zr * zr - zi * zi + c[0];
        zi = 2 * zr * zi + c[1];
        zr = nr;
        if (zr * zr + zi * zi > 16) break;
      }
      const tail = [];
      for (let k = 0; k < 10; k++) {
        if (zr * zr + zi * zi > 16) break;
        tail.push([toPx(zr), toPy(zi)]);
        const nr = zr * zr - zi * zi + c[0];
        zi = 2 * zr * zi + c[1];
        zr = nr;
      }
      if (tail.length > 1) {
        ctx.shape(drawLayer, "polyline", {
          points: tail.map(([x, y]) => `${clamp(x, 20, 620).toFixed(1)},${clamp(y, 20, 380).toFixed(1)}`).join(" "),
          fill: "none", stroke: "#34d399", "stroke-width": 2.4,
        });
        for (const [x, y] of tail) {
          ctx.shape(drawLayer, "circle", { cx: clamp(x, 20, 620), cy: clamp(y, 20, 380), r: 4.5, fill: "#6ee7b7" });
        }
      }

      const detected = detectPeriod(c[0], c[1]);
      moveHandle(cH, toPx(c[0]), toPy(c[1]), detected === targetP ? "var(--cx-mint)" : "var(--cx-amber)");

      const match = detected === targetP;
      setStatus(ctx, match ? `Found Period-${targetP} bulb at ${fmtComplex(c[0], c[1])}!` : `Hunt Period-${targetP}: currently ${detected === 0 ? "Escaped" : detected < 0 ? "Aperiodic" : `Period-${detected}`}`, match ? "good" : "");
      addReadout(ctx, [
        ["Target Goal", `Period-${targetP} Bulb`, "var(--cx-mint)"],
        ["Seed c", fmtComplex(c[0], c[1]), "var(--cx-amber)"],
        ["Detected Period", detected === 0 ? "Escaped ∞" : detected < 0 ? "Long / Chaotic" : `Period ${detected}`],
        ["Match?", match ? "Found! ✓" : "Keep Hunting"],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([[2, "Hunt P=2"], [3, "Hunt P=3"], [4, "Hunt P=4"]], targetP, (v) => { targetP = Number(v); render(); })]);
    ctrlRow(ctx, [
      ctx.btn("Hint: Period-2", () => { targetP = 2; c = [-1.0, 0.0]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Hint: Period-3", () => { targetP = 3; c = [-0.12, 0.74]; ctx.sfx.win(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Hint: Period-4", () => { targetP = 4; c = [-1.31, 0.0]; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 8.3 (hs, isExtra): Quantum Probability Amplitudes & Interference
  function mountQuantumAmplitudes(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two complex quantum probability amplitudes interfering constructively or destructively", "0 0 640 400");
    ctx.stage.append(svg);

    let deg = 60;
    let r2 = 0.71;
    const r1 = 0.71;
    const ox = 164, oy = 200, sc = 112;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const psiH = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-violet)", r: 12, hitR: 25, label: "ψ₂", pulse: true,
      attrs: { "aria-label": "Drag quantum amplitude arrow psi2" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc, dy = (oy - py) / sc;
          r2 = clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0.2, 0.9);
          deg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          ctx.sfx.tone(240 + deg * 0.7, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 324, y: 36, width: 296, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Amplitudes ψ₁ + ψ₂");
      ctx.shape(drawLayer, "text", { x: 472, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Detection Fringe |ψ₁ + ψ₂|²");

      drawPlane(ctx, drawLayer, ox, oy, sc, 1.1, 1.2, { unitCircle: true });
      const th = (deg * Math.PI) / 180;
      const p1 = [r1, 0], p2 = [r2 * Math.cos(th), r2 * Math.sin(th)];
      const pSum = [p1[0] + p2[0], p1[1] + p2[1]];
      const prob = pSum[0] * pSum[0] + pSum[1] * pSum[1];

      drawArrow(ctx, drawLayer, ox, oy, ox + p1[0] * sc, oy, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, ox + p2[0] * sc, oy - p2[1] * sc, "var(--cx-violet)", 4);
      drawArrow(ctx, drawLayer, ox, oy, clamp(ox + pSum[0] * sc, 32, 296), clamp(oy - pSum[1] * sc, 44, 356), "var(--cx-amber)", 5);

      // Fringe intensity curve across screen offset delta in [-pi, pi]
      const baseY = 326, rx = 344, rw = 256, maxH = 210;
      const fPts = [];
      for (let i = 0; i <= 80; i++) {
        const dPhi = -Math.PI + (2 * Math.PI * i) / 80;
        const val = r1 * r1 + r2 * r2 + 2 * r1 * r2 * Math.cos(dPhi);
        fPts.push(`${(rx + (rw * i) / 80).toFixed(1)},${(baseY - clamp(val / 2.2, 0, 1) * maxH).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: fPts.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.8 });
      const markerDeg = deg > 180 ? deg - 360 : deg;
      const mx = rx + ((markerDeg + 180) / 360) * rw;
      const my = baseY - clamp(prob / 2.2, 0, 1) * maxH;
      ctx.shape(drawLayer, "circle", { cx: mx, cy: my, r: 7, fill: "var(--cx-amber)" });

      moveHandle(psiH, ox + p2[0] * sc, oy - p2[1] * sc, "var(--cx-violet)");

      setStatus(ctx, prob < 0.05 ? "Dark node! ψ₁ and ψ₂ cancel with opposite phase 180°!" : `Detection probability |ψ₁+ψ₂|² = ${fmt(prob, 3)}`, prob < 0.05 || prob > 1.8 ? "good" : "");
      addReadout(ctx, [
        ["Path 1 (ψ₁)", `${fmt(r1, 2)} ∠ 0°`, "var(--cx-mint)"],
        ["Path 2 (ψ₂)", `${fmt(r2, 2)} ∠ ${deg}°`, "var(--cx-violet)"],
        ["Sum |ψ₁ + ψ₂|²", fmt(prob, 3), "var(--cx-amber)"],
        ["Classical Sum", fmt(r1 * r1 + r2 * r2, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Bright Peak (0°)", () => { r2 = 0.71; deg = 0; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("90° No Cross-Term", () => { r2 = 0.71; deg = 90; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Dark Node (180°)", () => { r2 = 0.71; deg = 180; ctx.sfx.win(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 8.4 (hs, isExtra): Audio Phase Vocoder Harmonics
  function mountAudioPhaseVocoder(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Audio phase vocoder combining harmonic complex phasors into a musical chord", "0 0 640 400");
    ctx.stage.append(svg);

    let pitchRatio = 1.5; // 1.0 unison, 1.25 major third, 1.5 fifth, 2.0 octave
    let phaseDeg = 0;
    const ox = 164, oy = 200, sc = 76;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pH = ctx.handle(handleLayer, ox + sc, oy, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "♪", pulse: true,
      attrs: { "aria-label": "Drag harmonic phasor angle and pitch ratio" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc, dy = (oy - py) / sc;
          pitchRatio = clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0.8, 2.0);
          phaseDeg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function playChord() {
      ctx.sfx.tone(261.6, 0.25);
      setTimeout(() => ctx.sfx.tone(261.6 * pitchRatio, 0.28), 60);
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 324, y: 36, width: 296, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Phasor Ratio & Phase");
      ctx.shape(drawLayer, "text", { x: 472, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Synthesized Waveform");

      drawPlane(ctx, drawLayer, ox, oy, sc, 1.7, 1.9, { unitCircle: true });
      const ph = (phaseDeg * Math.PI) / 180;
      const hx = ox + Math.min(1.5, pitchRatio * 0.7) * Math.cos(ph) * sc;
      const hy = oy - Math.min(1.5, pitchRatio * 0.7) * Math.sin(ph) * sc;
      drawArrow(ctx, drawLayer, ox, oy, ox + 0.7 * sc, oy, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, hx, hy, "var(--cx-amber)", 4.5);
      moveHandle(pH, hx, hy, "var(--cx-amber)");

      const rx = 340, rw = 264, wMid = 200;
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const t = (4 * Math.PI * i) / 100;
        const y = 0.55 * Math.cos(t) + 0.45 * Math.cos(pitchRatio * t + ph);
        pts.push(`${(rx + (rw * i) / 100).toFixed(1)},${(wMid - y * 82).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "line", { x1: rx, y1: wMid, x2: rx + rw, y2: wMid, stroke: "var(--cx-grid)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.6 });

      setStatus(ctx, `Harmonic ratio ${fmt(pitchRatio, 2)}× · Phase advance ${phaseDeg}°`, "");
      addReadout(ctx, [
        ["Base Tone", "C4 (261.6 Hz)", "var(--cx-mint)"],
        ["Vocoder Ratio", `${fmt(pitchRatio, 2)}× (${fmt(261.6 * pitchRatio, 1)} Hz)`, "var(--cx-amber)"],
        ["Phase Shift φ", `${phaseDeg}°`],
        ["Interval", pitchRatio === 1.5 ? "Perfect 5th (3:2)" : pitchRatio === 1.25 ? "Major 3rd (5:4)" : pitchRatio === 2 ? "Octave (2:1)" : "Continuous"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Major 3rd (5:4)", () => { pitchRatio = 1.25; playChord(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Fifth (3:2)", () => { pitchRatio = 1.5; playChord(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Octave (2:1)", () => { pitchRatio = 2.0; playChord(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("🔊 Play Chord", () => playChord(), { primary: true }),
    ]);

    render();
  }

  // 8.5 (ug, isExtra): AC Circuit Impedance Phasors
  function mountAcImpedance(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("AC RLC impedance triangle Z = R + j(omega L - 1/(omega C))", "0 0 640 400");
    ctx.stage.append(svg);

    let R = 1.5;
    let omega = 1.0; // normalized rad/s, L = 1.6, C = 0.625 => resonant at omega = 1
    const Lval = 1.6, Cval = 0.625;
    const ox = 220, oy = 200, sc = 56;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function currentX() { return omega * Lval - 1 / (omega * Cval); }

    const zH = ctx.handle(handleLayer, ox + R * sc, oy - currentX() * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "Z", pulse: true,
      attrs: { "aria-label": "Drag impedance Z to adjust resistance R and frequency omega" },
      onDrag: {
        onMove: (px, py) => {
          R = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.5, 3.0);
          const targetX = clamp((oy - py) / sc, -2.2, 2.2);
          // Solve omega*L - 1/(omega*C) = targetX -> L*omega^2 - targetX*omega - 1/C = 0
          const disc = targetX * targetX + (4 * Lval) / Cval;
          omega = Number(clamp((targetX + Math.sqrt(disc)) / (2 * Lval), 0.45, 2.0).toFixed(2));
          ctx.sfx.tone(220 + omega * 140, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 3.4, 2.8, { xLabel: "R (Ω)", yLabel: "jX (Ω)" });

      const X = currentX();
      const Zmag = Math.hypot(R, X);
      const phiDeg = Math.round((Math.atan2(X, R) * 180) / Math.PI);
      const zx = ox + R * sc, zy = oy - X * sc;

      ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${zx.toFixed(1)},${oy} ${zx.toFixed(1)},${zy.toFixed(1)}`, fill: "var(--cx-amber-fill)" });
      drawArrow(ctx, drawLayer, ox, oy, zx, oy, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, zx, oy, zx, zy, X >= 0 ? "var(--cx-blue)" : "var(--cx-coral)", 4);
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-amber)", 5);

      // Current phasor I = 2.5 / Z on right dial
      const I = L.cDiv([2.5, 0], [R, X], [0, 0]);
      const cxI = 508, cyI = 200;
      ctx.shape(drawLayer, "circle", { cx: cxI, cy: cyI, r: 78, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: cxI, y: cyI - 90, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cx-muted)" }, "Current Phasor I = V/Z");
      drawArrow(ctx, drawLayer, cxI, cyI, cxI + 60, cyI, "var(--cx-muted)", 2.5, "4 3");
      drawArrow(ctx, drawLayer, cxI, cyI, cxI + I[0] * 34, cyI - I[1] * 34, "var(--cx-mint)", 4.5);

      moveHandle(zH, zx, zy, "var(--cx-amber)");

      const resonant = Math.abs(X) < 0.08;
      setStatus(ctx, resonant ? "Resonance! ωL = 1/(ωC) ⇒ Z is purely real and |I| peaks!" : `|Z|=${fmt(Zmag)} Ω · Phase φ=${phiDeg}° (${X > 0 ? "Inductive" : "Capacitive"})`, resonant ? "good" : "");
      addReadout(ctx, [
        ["Impedance Z", `${fmt(R, 1)} ${X < 0 ? "−" : "+"} j${fmt(Math.abs(X), 2)} Ω`, "var(--cx-amber)"],
        ["Frequency ω", `${fmt(omega, 2)} rad/s`],
        ["|Z| & Phase φ", `${fmt(Zmag, 2)} Ω ∠ ${phiDeg}°`],
        ["Current |I|", `${fmt(L.cAbs(I), 2)} A`, "var(--cx-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Capacitive (ω=0.6)", () => { omega = 0.6; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Resonance! (ω=1.0)", () => { omega = 1.0; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Inductive (ω=1.6)", () => { omega = 1.6; ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 8.6 (ug, isExtra): Analytic Hilbert Signal
  function mountHilbertSignal(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Analytic Hilbert signal z_a(t) = x(t) + i H{x}(t) rotating in Argand and time", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "am"; // am | pure
    let t = 1.2;
    const ox = 164, oy = 200, sc = 64;
    const trkX1 = 340, trkX2 = 600, trkY = 348, tMax = Math.PI * 2;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tH = ctx.handle(handleLayer, trkX1, trkY, {
      color: "var(--cx-amber)", r: 11, hitR: 24, label: "t", pulse: true,
      attrs: { "aria-label": "Scrub time t along analytic signal" },
      onDrag: {
        onMove: (px) => {
          t = Number((clamp((px - trkX1) / (trkX2 - trkX1), 0, 1) * tMax).toFixed(2));
          render();
        },
      },
    });

    function evalAnalytic(tau) {
      const env = mode === "am" ? 1 + 0.5 * Math.cos(tau) : 1.2;
      return [env * Math.cos(3 * tau), env * Math.sin(3 * tau), env];
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 324, y: 36, width: 296, height: 274, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Analytic Orbit z_a(t)");
      ctx.shape(drawLayer, "text", { x: 472, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Signal x(t) & Envelope |z_a(t)|");

      drawPlane(ctx, drawLayer, ox, oy, sc, 1.9, 2.2);
      const orbitPts = [], sigPts = [], envPts = [];
      const rx = 338, rw = 268, wMid = 172, wSc = 48;
      for (let i = 0; i <= 100; i++) {
        const tau = (tMax * i) / 100;
        const [xr, xi, env] = evalAnalytic(tau);
        orbitPts.push(`${(ox + xr * sc).toFixed(1)},${(oy - xi * sc).toFixed(1)}`);
        const px = rx + (rw * i) / 100;
        sigPts.push(`${px.toFixed(1)},${(wMid - xr * wSc).toFixed(1)}`);
        envPts.push(`${px.toFixed(1)},${(wMid - env * wSc).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: orbitPts.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.2, opacity: 0.75 });
      ctx.shape(drawLayer, "polyline", { points: sigPts.join(" "), fill: "none", stroke: "var(--cx-mint)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "polyline", { points: envPts.join(" "), fill: "none", stroke: "var(--cx-coral)", "stroke-width": 2.4, "stroke-dasharray": "5 3" });

      const [curX, curY, curEnv] = evalAnalytic(t);
      drawArrow(ctx, drawLayer, ox, oy, ox + curX * sc, oy - curY * sc, "var(--cx-amber)", 4.5);
      const tx = trkX1 + (t / tMax) * (trkX2 - trkX1);
      ctx.shape(drawLayer, "line", { x1: trkX1, y1: trkY, x2: trkX2, y2: trkY, stroke: "var(--cx-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(tH, tx, trkY, "var(--cx-amber)");

      setStatus(ctx, `Instantaneous envelope |z_a(t)| = ${fmt(curEnv)}`, "");
      addReadout(ctx, [
        ["Real x(t)", fmt(curX), "var(--cx-mint)"],
        ["Hilbert ℋ{x}(t)", fmt(curY), "var(--cx-blue)"],
        ["Envelope |z_a(t)|", fmt(curEnv), "var(--cx-coral)"],
        ["Time t", `${fmt(t)} rad`],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([["am", "AM Modulated"], ["pure", "Pure Carrier"]], mode, (v) => { mode = v; render(); })]);
    render();
  }

  // 8.7 (ms, isExtra): Control-Theory Nyquist & Pole-Zero Stability
  function mountNyquistControl(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Open-loop s-plane poles and Nyquist contour checking encirclement of -1", "0 0 640 400");
    ctx.stage.append(svg);

    let pRe = -0.6;
    let pIm = 1.1;
    let gainK = 1.8;
    const lx = 164, ly = 200, lsc = 56;
    const rx = 476, ry = 200, rsc = 56;

    const defs = ctx.shape(svg, "defs", {});
    const nyClip = ctx.shape(defs, "clipPath", { id: "cx-nyq-clip" });
    ctx.shape(nyClip, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const nyClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-nyq-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pH = ctx.handle(handleLayer, lx + pRe * lsc, ly - pIm * lsc, {
      color: "var(--cx-coral)", r: 12, hitR: 25, label: "p", pulse: true,
      attrs: { "aria-label": "Drag pole p = sigma + j omega in s-plane" },
      onDrag: {
        onMove: (px, py) => {
          pRe = clamp(Math.round(((px - lx) / lsc) * 20) / 20, -2.0, 0.8);
          pIm = clamp(Math.round(((ly - py) / lsc) * 20) / 20, 0.2, 2.2);
          ctx.sfx.tone(240 + (pRe < 0 ? 120 : 0), 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      nyClipped.replaceChildren();

      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "s-Plane Poles (LHP = Stable)");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Nyquist Plot K·G(jω) vs −1");

      drawPlane(ctx, drawLayer, lx, ly, lsc, 2.2, 2.6, { xLabel: "σ", yLabel: "jω" });
      drawPlane(ctx, nyClipped, rx, ry, rsc, 2.2, 2.6, { xLabel: "Re", yLabel: "Im" });

      // LHP shading
      ctx.shape(drawLayer, "rect", { x: 28, y: 40, width: lx - 28, height: 320, fill: "var(--cx-mint-fill)", opacity: 0.45 });

      // Conjugate pole pair p, p̄: G(s) = 1 / ((s-p)(s-p̄)(s+1))
      ctx.shape(drawLayer, "circle", { cx: lx + pRe * lsc, cy: ly + pIm * lsc, r: 7, fill: "var(--cx-coral)" });

      const pts = [];
      for (let i = -80; i <= 80; i++) {
        const w = i * 0.1;
        const s = [0, w];
        const d1 = L.cSub(s, [pRe, pIm]);
        const d2 = L.cSub(s, [pRe, -pIm]);
        const d3 = [1, w];
        const den = L.cMul(L.cMul(d1, d2), d3);
        const G = L.cDiv([gainK, 0], den, [0, 0]);
        pts.push([rx + G[0] * rsc, ry - G[1] * rsc]);
      }
      const dPath = buildClippedPath(pts, 340, 40, 612, 360, 120);
      if (dPath) ctx.shape(nyClipped, "path", { d: dPath, fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.6 });

      // Critical point -1 + 0j
      ctx.shape(nyClipped, "circle", { cx: rx - rsc, cy: ry, r: 7, fill: "var(--cx-coral)" });
      ctx.shape(nyClipped, "text", { x: rx - rsc, y: ry + 20, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cx-coral)" }, "−1+0j");

      moveHandle(pH, lx + pRe * lsc, ly - pIm * lsc, "var(--cx-coral)");
      const openStable = pRe < 0;
      setStatus(ctx, openStable ? "Poles in Left Half-Plane (Re < 0): stable!" : "Pole crossed into RHP (Re ≥ 0): unstable oscillation!", openStable ? "good" : "warn");
      addReadout(ctx, [
        ["Pole Pair", `${fmt(pRe, 2)} ± ${fmt(pIm, 2)}j`, openStable ? "var(--cx-mint)" : "var(--cx-coral)"],
        ["Gain K", fmt(gainK, 1), "var(--cx-blue)"],
        ["Open-Loop", openStable ? "LHP Stable" : "RHP Unstable!"],
        ["Damping σ", fmt(-pRe, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Stable LHP", () => { pRe = -0.7; pIm = 1.1; gainK = 1.5; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("High Gain K=3.5", () => { gainK = 3.5; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Unstable RHP", () => { pRe = 0.3; pIm = 1.1; ctx.sfx.boing(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 8.8 (ms, isExtra): MRI k-Space Phase Encoding
  function mountMriKspace(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const stack = ctx.E("div", { class: "cx-canvas-stack" });
    const canvas = ctx.E("canvas", { width: "640", height: "400", "aria-label": "MRI spatial frequency grating exp(i(kx x + ky y))" });
    const svg = ctx.svg("MRI k-space complex phase encoding wave", "0 0 640 400");
    stack.append(canvas, svg);
    ctx.stage.append(stack);

    let kx = 2.0;
    let ky = 1.5;
    const ox = 164, oy = 200, sc = 28;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function paintGrating() {
      const g2d = canvas.getContext("2d");
      if (!g2d) return;
      const w = canvas.width, h = canvas.height;
      g2d.clearRect(0, 0, w, h);
      const rx = 336, ry = 44, rw = 276, rh = 312;
      const img = g2d.createImageData(rw, rh);
      const data = img.data;
      for (let py = 0; py < rh; py++) {
        const y = (py / rh - 0.5) * 6;
        for (let px = 0; px < rw; px++) {
          const x = (px / rw - 0.5) * 6;
          const phase = kx * x + ky * y;
          const val = 0.5 + 0.5 * Math.cos(phase);
          const idx = (py * rw + px) * 4;
          data[idx] = Math.round(20 + 220 * val);
          data[idx + 1] = Math.round(50 + 175 * val);
          data[idx + 2] = Math.round(105 + 140 * val);
          data[idx + 3] = 255;
        }
      }
      g2d.putImageData(img, rx, ry);
    }

    const kH = ctx.handle(handleLayer, ox + kx * sc, oy - ky * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "k", pulse: true,
      attrs: { "aria-label": "Drag spatial frequency vector (kx, ky) in MRI k-space" },
      onDrag: {
        onMove: (px, py) => {
          kx = clamp(Math.round(((px - ox) / sc) * 4) / 4, -4.0, 4.0);
          ky = clamp(Math.round(((oy - py) / sc) * 4) / 4, -4.0, 4.0);
          ctx.sfx.tone(220 + Math.hypot(kx, ky) * 45, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      paintGrating();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 44, width: 276, height: 312, rx: 8, fill: "none", stroke: "var(--cx-panel-stroke)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "k-Space (kx, ky)");
      ctx.shape(drawLayer, "text", { x: 474, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Real Slice Re[e^{i(kx·x + ky·y)}]");

      drawPlane(ctx, drawLayer, ox, oy, sc, 4.4, 5.0, { xLabel: "kx", yLabel: "ky" });
      drawArrow(ctx, drawLayer, ox, oy, ox + kx * sc, oy - ky * sc, "var(--cx-amber)", 4.5);
      moveHandle(kH, ox + kx * sc, oy - ky * sc, "var(--cx-amber)");

      const kMag = Math.hypot(kx, ky);
      setStatus(ctx, `|k|=${fmt(kMag)} encodes ${kMag < 1 ? "broad contrast" : "fine edge detail"}!`, "");
      addReadout(ctx, [
        ["k-Vector", `(${fmt(kx, 2)}, ${fmt(ky, 2)})`, "var(--cx-amber)"],
        ["Spatial Freq |k|", fmt(kMag, 2), "var(--cx-blue)"],
        ["Orientation", `${Math.round(((Math.atan2(ky, kx) * 180) / Math.PI + 360) % 360)}°`],
        ["MRI Role", kMag < 1 ? "Low-k Brightness" : "High-k Sharp Edges"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Low-k Contrast (0.5,0)", () => { kx = 0.5; ky = 0; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Diagonal (2, 2)", () => { kx = 2; ky = 2; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Fine Detail (4, −1)", () => { kx = 4; ky = -1; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 8.9 (phd, isExtra): Fluid Potential Flow & Kutta-Joukowsky Lift
  function mountFluidFlow(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Potential flow streamlines around a cylinder with circulation Gamma and stagnation points", "0 0 640 400");
    ctx.stage.append(svg);

    let gamma = 2.0; // circulation in [-4.5, 4.5]
    const R = 1.0, U = 1.0;
    const ox = 320, oy = 200, sc = 68;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gH = ctx.handle(handleLayer, ox, oy + 145, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "Γ", pulse: true,
      attrs: { "aria-label": "Drag circulation handle Gamma to bend streamlines and create lift" },
      onDrag: {
        onMove: (px) => {
          gamma = clamp(Math.round(((px - ox) / 48) * 10) / 10, -4.4, 4.4);
          ctx.sfx.tone(240 + Math.abs(gamma) * 35, 0.03);
          render();
        },
      },
    });

    function streamPsi(x, y) {
      const r2 = Math.max(0.05, x * x + y * y);
      return U * y * (1 - (R * R) / r2) + (gamma / (2 * Math.PI)) * Math.log(Math.sqrt(r2));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4.4, 2.6);

      // Integrate streamlines by RK2 along velocity (u, v) = conj(dw/dz)
      const startYs = [-1.9, -1.4, -0.95, -0.5, 0.02, 0.5, 0.95, 1.4, 1.9];
      for (const y0 of startYs) {
        const pts = [];
        let x = -4.2, y = y0;
        for (let step = 0; step < 170; step++) {
          if (x > 4.2 || Math.abs(y) > 2.5) break;
          if (x * x + y * y < 1.02) break;
          pts.push([ox + x * sc, oy - y * sc]);
          const z = [x, y];
          // dw/dz = U(1 - R^2/z^2) + i*gamma/(2*pi*z)
          const invZ = L.cDiv([1, 0], z, [0, 0]);
          const invZ2 = L.cMul(invZ, invZ);
          const dwdz = L.cAdd([U * (1 - invZ2[0]), -U * invZ2[1]], L.cMul([0, gamma / (2 * Math.PI)], invZ));
          const vx = dwdz[0], vy = -dwdz[1];
          const spd = Math.hypot(vx, vy);
          if (spd < 0.03) break;
          const ds = 0.06 / Math.max(0.4, spd);
          x += vx * ds;
          y += vy * ds;
        }
        const dPath = buildClippedPath(pts, 28, 28, 612, 340);
        if (dPath) ctx.shape(drawLayer, "path", { d: dPath, fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.2 });
      }

      // Cylinder
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R * sc, fill: "var(--cx-panel)", stroke: "var(--cx-mint)", "stroke-width": 3 });

      // Stagnation points on cylinder: sin(theta) = -gamma / (4*pi*U*R)
      const sinTh = -gamma / (4 * Math.PI * U * R);
      if (Math.abs(sinTh) <= 1) {
        const th1 = Math.asin(sinTh);
        const th2 = Math.PI - th1;
        for (const th of [th1, th2]) {
          ctx.shape(drawLayer, "circle", { cx: ox + R * Math.cos(th) * sc, cy: oy - R * Math.sin(th) * sc, r: 6.5, fill: "var(--cx-coral)" });
        }
      }

      // Circulation track
      ctx.shape(drawLayer, "line", { x1: ox - 210, y1: oy + 145, x2: ox + 210, y2: oy + 145, stroke: "var(--cx-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(gH, ox + gamma * 48, oy + 145, "var(--cx-amber)");

      const lift = U * gamma; // Kutta-Joukowsky L = +rho*U*Gamma (with w(z)=U(z+R^2/z)+(iGamma/2pi)ln z, Gamma>0 speeds top flow -> upward lift)
      setStatus(ctx, Math.abs(gamma) < 0.1 ? "Zero circulation: symmetric flow, zero lift!" : `Circulation Γ=${fmt(gamma, 1)} bends flow ⇒ Lift = ${fmt(lift, 2)}!`, Math.abs(gamma) > 1.0 ? "good" : "");
      addReadout(ctx, [
        ["Circulation Γ", fmt(gamma, 2), "var(--cx-amber)"],
        ["Lift (+ρUΓ)", fmt(lift, 2), lift > 0 ? "var(--cx-mint)" : "var(--cx-coral)"],
        ["Stagnation sin θ", fmt(clamp(sinTh, -1, 1), 3)],
        ["Complex Potential", "U(z+R²/z) + (iΓ/2π)ln z"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("No Spin (Γ=0)", () => { gamma = 0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Upward Lift (Γ=+3)", () => { gamma = 3.0; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Downforce (Γ=−3)", () => { gamma = -3.0; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  S.registerUnit("complex_numbers", "u8-extra-complex-applications", [
    {
      id: "escher-droste-conformal-spiral",
      tier: "3-6",
      isExtra: true,
      icon: "🌀",
      title: "Escher Droste Conformal Spiral",
      prompt: "Drag the spiral twist handle to warp nested frames into an infinite Droste whirlpool!",
      speech: {
        en: "Drag the spiral handle! Complex logarithms twist nested picture frames into an endless Escher whirlpool without bending a single right angle!",
        fr: "Fais glisser la poignée spirale ! Le logarithme complexe tord des cadres emboîtés en un tourbillon infini d’Escher !",
        zh: "拖动旋转手柄！复对数把层层套娃的方框扭成埃舍尔风格的无限旋转漩涡！",
        yue: "拖動旋轉手掣！複對數將層層相套嘅方框扭成埃舍爾風格嘅無限漩渦！",
      },
      biggerIdea: {
        summary: "M.C. Escher famously drew a gallery whose center looped endlessly back into itself. Using the complex exponential w = exp(c · log z) turns straight shrinking squares into a smooth self-similar Droste spiral!",
        formula: "w = exp(c · log z),   c = cos(α) e^{iα}",
        note: "Because exp(c·log z) is holomorphic away from 0, every 90° picture corner remains 90°.",
      },
      mount: mountEscherDroste,
    },
    {
      id: "challenge-mandelbrot-bulb-hunter",
      tier: "7-12",
      isExtra: true,
      icon: "🔍",
      title: "Challenge: Mandelbrot Bulb Hunter",
      prompt: "Pick a target period p and drag seed c into the Mandelbrot bulb that dances in a p-loop!",
      speech: {
        en: "Pick a target period and drag seed c across the Mandelbrot sea until you catch a bulb dancing in a crisp two, three, or four step loop!",
        fr: "Choisis une période cible et explore la mer de Mandelbrot jusqu’à capturer un bourgeon périodique !",
        zh: "选定目标周期，拖动种子 c 在曼德勃罗海域里寻找能稳定跳出 2 拍、3 拍或 4 拍循环的小芽苞！",
        yue: "揀好目標週期，喺曼德勃羅海域入面拖動種子 c 捉住跳出 2 拍、3 拍或 4 拍循環嘅芽苞！",
      },
      biggerIdea: {
        summary: "Every round bulb sprouting off the Mandelbrot cardioid hides a secret rhythm: inside the big left disk, orbits bounce back and forth every 2 steps; inside the top/bottom buds, orbits dance in triangles of period 3!",
        formula: "z₀ = 0,   z_{k+1} = z_k² + c,   z_{k+p} ≈ z_k",
        note: "Notice how bulb sizes shrink smoothly in proportion to 1/p² along the cardioid!",
      },
      mount: mountMandelbrotBulbHunter,
    },
    {
      id: "quantum-probability-amplitudes",
      tier: "hs",
      isExtra: true,
      icon: "⚛️",
      title: "Quantum Amplitude Interference",
      prompt: "Spin the relative phase φ between two complex paths to switch constructive glow to dark!",
      speech: {
        en: "Spin quantum arrow psi two! Quantum waves add as complex numbers before squaring, so opposite phases cancel into total darkness!",
        fr: "Fais tourner la flèche quantique psi deux ! Les amplitudes complexes s’additionnent avant d’être élevées au carré !",
        zh: "旋转量子振幅箭头 ψ₂！量子路径先按复数相加，再取模平方，反向相位会相消成暗条纹！",
        yue: "轉動量子振幅箭嘴 ψ₂！量子路徑先當複數相加再計模平方，相反相位會抵銷變暗！",
      },
      biggerIdea: {
        summary: "In quantum mechanics, probabilities don't add directly—complex probability amplitudes ψ₁ and ψ₂ add first! Only at detection do we square the length |ψ₁ + ψ₂|², creating bright constructive peaks and zero-probability dark nodes.",
        formula: "P = |ψ₁ + ψ₂|² = |ψ₁|² + |ψ₂|² + 2 Re(ψ₁ ψ̄₂)",
        note: "The cross-term 2|ψ₁||ψ₂|cos(Δφ) is pure complex-phase interference.",
      },
      mount: mountQuantumAmplitudes,
    },
    {
      id: "audio-phase-vocoder",
      tier: "hs",
      isExtra: true,
      icon: "🎵",
      title: "Audio Phase Vocoder Harmonics",
      prompt: "Drag the harmonic phasor speed and listen to complex rotating tones synthesize chords!",
      speech: {
        en: "Drag the musical phasor and tap Play Chord! Audio phase vocoders shift pitch cleanly by speeding up complex rotating phasors!",
        fr: "Déplace le phaseur musical et écoute l’accord ! Les vocodeurs de phase modifient la hauteur en accélérant les rotations complexes !",
        zh: "拖动和声相量并点击播放和弦！音频相位声码器正是通过调整复数相量的旋转速度来变调不变速！",
        yue: "拖動和聲相量同撳播放和弦！音頻相位聲碼器就係靠調整複數相量轉速嚟變調！",
      },
      biggerIdea: {
        summary: "Every musical note can be decomposed into rotating complex phasors A_k e^{i(ω_k t + φ_k)}. Changing how fast the angle spins shifts pitch smoothly while keeping phase coherent across audio frames!",
        formula: "x(t) = Re Σ A_k e^{i(ω_k t + φ_k)}",
        note: "Time-stretching music without chipmunk distortion relies on phase unwrapping.",
      },
      mount: mountAudioPhaseVocoder,
    },
    {
      id: "ac-impedance-phasors",
      tier: "ug",
      isExtra: true,
      icon: "🔌",
      title: "AC Circuit Impedance Phasors",
      prompt: "Drag AC frequency ω to balance inductive jωL against capacitive 1/(jωC) at resonance!",
      speech: {
        en: "Drag the AC impedance arrow to resonance! When inductive plus j omega L cancels capacitive minus j over omega C, current surges cleanly in phase!",
        fr: "Amène l’impédance à la résonance ! Quand jωL annule 1/(jωC), l’impédance devient purement réelle et le courant culmine !",
        zh: "把交流阻抗箭头拖到谐振点！当感抗 jωL 与容抗刚好抵消时，总阻抗呈纯电阻，电流达到最大！",
        yue: "將交流阻抗箭嘴拖去諧振點！當感抗 jωL 同容抗抵銷晒，總阻抗變純電阻，電流去到最大！",
      },
      biggerIdea: {
        summary: "Resistors oppose current straight along the real axis, while inductors push +90° (+jωL) and capacitors push −90° (−j/(ωC)). At resonance ω₀ = 1/√(LC), the imaginary parts cancel completely!",
        formula: "Z(jω) = R + j(ωL − 1/(ωC)),   I = V / Z",
        note: "Radio tuners lock onto a single station by tuning ω₀ to match the carrier frequency.",
      },
      mount: mountAcImpedance,
    },
    {
      id: "hilbert-analytic-signal",
      tier: "ug",
      isExtra: true,
      icon: "📡",
      title: "Analytic Hilbert Signal",
      prompt: "Toggle modulation and scrub time t to see real wave x(t) spin as z_a(t) = x(t) + iℋ{x}(t)!",
      speech: {
        en: "Scrub time t! Pairing a real radio wave with its 90-degree Hilbert partner turns oscillations into a smooth spinning analytic envelope!",
        fr: "Fais défiler le temps t ! Le signal analytique associe l’onde réelle à sa transformée de Hilbert pour révéler l’enveloppe !",
        zh: "滑动时间 t！把实信号和它正交 90 度的希尔伯特变换配对，就能直接提取出瞬时包络和瞬时相位！",
        yue: "滑動時間 t！將實訊號同佢 90 度相移嘅希爾伯特變換配對，就可以即刻睇出瞬時包絡線！",
      },
      biggerIdea: {
        summary: "A real cosine wave crosses zero twice every cycle, hiding its true amplitude envelope. Adding its 90°-shifted Hilbert transform iℋ{x}(t) kills negative frequencies and produces a clean spinning complex signal z_a(t)!",
        formula: "z_a(t) = x(t) + iℋ{x}(t) = A(t) e^{iφ(t)}",
        note: "Essential in radar, single-sideband radio, and instantaneous frequency tracking.",
      },
      mount: mountHilbertSignal,
    },
    {
      id: "nyquist-pole-zero-stability",
      tier: "ms",
      isExtra: true,
      icon: "🎛️",
      title: "Control Nyquist & Pole-Zero",
      prompt: "Drag open-loop pole s across the imaginary axis and watch the Nyquist loop circle −1!",
      speech: {
        en: "Drag the control pole across the vertical imaginary line! Left half-plane poles damp smoothly, while right half-plane poles blow up!",
        fr: "Déplace le pôle à travers l’axe imaginaire ! À gauche le système est stable ; à droite la boucle de Nyquist prédit l’instabilité !",
        zh: "把控制极点拖过虚轴！左半平面极点对应稳定衰减，越过虚轴进入右半平面就会引发失稳振荡！",
        yue: "將控制極點拖過虛軸！左半平面極點代表穩定衰減，過咗右半平面就會失控振盪！",
      },
      biggerIdea: {
        summary: "By the Argument Principle, the Nyquist plot of K·G(jω) counts Z − P around −1 + 0j, telling control engineers whether closing a feedback loop creates any unstable poles in the right half-plane Re(s) > 0!",
        formula: "N_{−1} = Z_{RHP} − P_{RHP}   (1 + K·G(s) = 0)",
        note: "Gain and phase margins measure distance from the critical point −1 + 0j.",
      },
      mount: mountNyquistControl,
    },
    {
      id: "mri-kspace-phase-encoding",
      tier: "ms",
      isExtra: true,
      icon: "🧲",
      title: "MRI k-Space Phase Encoding",
      prompt: "Drag gradient (k_x, k_y) in complex k-space to paint standing phase waves across the slice!",
      speech: {
        en: "Drag the magnetic gradient vector in k-space! Center k-space captures broad brightness while outer k-space sharpens fine tissue edges!",
        fr: "Déplace le vecteur d’onde dans l’espace k ! Le centre code le contraste global et les bords codent les détails fins de l’IRM !",
        zh: "在 MRI 的 k 空间里拖动波矢！中心低频决定整体对比度，外围高频决定图像的清晰边缘！",
        yue: "喺 MRI 嘅 k 空間拖動波矢！中心低頻決定整體對比，外圍高頻決定清晰邊緣細節！",
      },
      biggerIdea: {
        summary: "An MRI scanner never photographs pixels directly—magnetic gradients encode proton spins with complex plane waves e^{−i(k_x x + k_y y)}, sampling the 2D Fourier transform in k-space before inverting back to an image!",
        formula: "S(k_x, k_y) = ∬ ρ(x, y) e^{−i(k_x x + k_y y)} dx dy",
        note: "Each complex k-space sample carries both amplitude and spatial phase.",
      },
      mount: mountMriKspace,
    },
    {
      id: "fluid-potential-flow-cylinder",
      tier: "phd",
      isExtra: true,
      icon: "🌊",
      title: "Fluid Flow & Kutta-Joukowsky Lift",
      prompt: "Drag circulation Γ around the cylinder to bend streamlines and generate aerodynamic lift!",
      speech: {
        en: "Drag circulation Gamma around the cylinder! Adding a complex log vortex bends streamlines downward and produces real upward lift!",
        fr: "Modifie la circulation Gamma ! Ajouter un tourbillon logarithmique courbe les lignes de courant et crée la portance de Kutta-Joukowsky !",
        zh: "拖动环量 Γ！在均匀圆柱绕流上叠加复对数涡旋会向下偏折流线，从而产生真实的库塔-儒科夫斯基升力！",
        yue: "拖動環量 Γ！喺圓柱繞流上面疊加複對數渦旋會向下屈曲流線，產生真實升力！",
      },
      biggerIdea: {
        summary: "Any holomorphic function w(z) = φ + iψ automatically solves incompressible 2D potential flow! Adding clockwise circulation +(iΓ/2π)ln(z) around a cylinder speeds up top flow, shifts stagnation points downward, and generates upward lift L = ρ U Γ.",
        formula: "w(z) = U(z + R²/z) + (iΓ / 2π) ln z,   L = ρ U Γ",
        note: "Combine this with Joukowsky's map w = ζ + 1/ζ and you get exact airplane wing lift!",
      },
      mount: mountFluidFlow,
    },
  ]);
})();
