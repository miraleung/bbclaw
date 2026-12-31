/* Unit 8 (Extra Material): Case Studies, Frontiers & Challenge Labs — 9 interactive chapters across all tiers. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const P = window.StemEngines.prob;
  const F = window.StemEngines.fields;
  const { clamp, fmt, safeDiv } = C;

  function H() {
    return window.HsmLab;
  }

  // 1. 3-6 Extra: Origami Flat-Foldability (Kawasaki & Maekawa)
  function mountOrigamiFoldability(ctx) {
    const lab = H();
    const svg = ctx.svg("Origami 4-crease vertex flat-foldability tester", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 240, cy = 200, R = 148;
    let anglesDeg = [0, 90, 180, 270];
    let mv = ["M", "M", "V", "M"]; // 3M, 1V -> |M - V| = 2

    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    function posAt(deg) {
      const r = (deg * Math.PI) / 180;
      return [cx + R * Math.cos(r), cy - R * Math.sin(r)];
    }

    const h1 = ctx.handle(handleLayer, ...posAt(anglesDeg[1]), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      hitR: 24,
      label: "C₂",
      attrs: { "aria-label": "Drag crease 2 angle" },
      onDrag: {
        onMove: (px, py) => {
          let deg = Math.round((Math.atan2(cy - py, px - cx) * 180) / Math.PI);
          if (deg < 0) deg += 360;
          anglesDeg[1] = clamp(deg, 25, anglesDeg[2] - 25);
          ctx.sfx.tone(240 + anglesDeg[1], 0.04);
          render();
        },
      },
    });

    const h3 = ctx.handle(handleLayer, ...posAt(anglesDeg[3]), {
      color: "var(--hsm-svg-amber)",
      r: 12,
      hitR: 24,
      label: "C₄",
      pulse: true,
      attrs: { "aria-label": "Drag crease 4 angle" },
      onDrag: {
        onMove: (px, py) => {
          let deg = Math.round((Math.atan2(cy - py, px - cx) * 180) / Math.PI);
          if (deg < 0) deg += 360;
          anglesDeg[3] = clamp(deg, anglesDeg[2] + 25, 335);
          ctx.sfx.tone(240 + anglesDeg[3], 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: cx - R, y: cy - R, width: R * 2, height: R * 2, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });

      const sector1 = anglesDeg[1] - anglesDeg[0];
      const sector2 = anglesDeg[2] - anglesDeg[1];
      const sector3 = anglesDeg[3] - anglesDeg[2];
      const sector4 = 360 - anglesDeg[3];
      const oppSumA = sector1 + sector3;
      const kawasakiOk = Math.abs(oppSumA - 180) <= 4;
      const mCount = mv.filter((x) => x === "M").length;
      const vCount = 4 - mCount;
      const maekawaOk = Math.abs(mCount - vCount) === 2;
      const flatOk = kawasakiOk && maekawaOk;

      anglesDeg.forEach((deg, idx) => {
        const [ex, ey] = posAt(deg);
        const isM = mv[idx] === "M";
        const g = ctx.shape(layer, "g", {
          class: "hsm-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Toggle crease ${idx + 1} Mountain or Valley`,
        });
        ctx.shape(g, "line", { x1: cx, y1: cy, x2: ex, y2: ey, stroke: "transparent", "stroke-width": 24 });
        ctx.shape(g, "line", {
          x1: cx,
          y1: cy,
          x2: ex,
          y2: ey,
          stroke: isM ? "var(--hsm-svg-coral)" : "var(--hsm-svg-sky)",
          "stroke-width": 4,
          "stroke-dasharray": isM ? null : "7 5",
        });
        ctx.shape(g, "text", { x: cx + (ex - cx) * 0.62, y: cy + (ey - cy) * 0.62 - 6, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: isM ? "var(--hsm-svg-coral)" : "var(--hsm-svg-sky)" }, mv[idx]);
        const flip = () => { mv[idx] = isM ? "V" : "M"; ctx.sfx.pop(); render(); };
        g.addEventListener("click", flip);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
      });

      // Status card on right
      ctx.shape(layer, "rect", { x: 422, y: 68, width: 192, height: 264, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 518, y: 102, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ink)" }, "Flat-Fold Check");
      ctx.shape(layer, "text", { x: 518, y: 138, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: kawasakiOk ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)" }, `θ₁+θ₃ = ${oppSumA}° ${kawasakiOk ? "✓" : "(need 180°)"}`);
      ctx.shape(layer, "text", { x: 518, y: 170, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: maekawaOk ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)" }, `|M−V| = ${Math.abs(mCount - vCount)} ${maekawaOk ? "✓" : "(need 2)"}`);
      ctx.shape(layer, "text", { x: 518, y: 238, "text-anchor": "middle", "font-size": 36, fill: "var(--ink)" }, flatOk ? "🦢" : "📄");
      ctx.shape(layer, "text", { x: 518, y: 282, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: flatOk ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-amber)" }, flatOk ? "Folds Flat!" : "Won't Lie Flat");

      lab.moveHandle(h1, ...posAt(anglesDeg[1]));
      lab.moveHandle(h3, ...posAt(anglesDeg[3]));

      ctx.status(flatOk ? "🦢 Folds flat! Opposite angles sum to 180° and |M−V| = 2!" : "Drag C₂ or C₄ until θ₁ + θ₃ = 180° (and tap creases for |M−V| = 2)!");
      lab.addReadout(ctx, [
        ["Opposite θ₁+θ₃", `${oppSumA}° (goal 180°)`, kawasakiOk ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)"],
        ["Creases (M, V)", `${mCount} M, ${vCount} V (|M−V|=${Math.abs(mCount - vCount)})`],
        ["Flat-Foldable", flatOk ? "Yes ✓" : "Not yet", flatOk ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("🦢 Snap Flat", () => { anglesDeg = [0, 75, 180, 285]; mv = ["M", "M", "V", "M"]; ctx.sfx.win(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("📄 Twist Tilt", () => { anglesDeg = [0, 110, 180, 240]; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 2. 7-12 Extra: GPS Trilateration & Clock Relativity
  function mountGpsTrilateration(ctx) {
    const lab = H();
    const svg = ctx.svg("GPS 3-satellite trilateration circles and relativistic clock drift", "0 0 640 400");
    ctx.stage.append(svg);

    const sats = [
      { id: "S₁", x: 140, y: 92, color: "var(--hsm-svg-sky)" },
      { id: "S₂", x: 500, y: 102, color: "var(--hsm-svg-violet)" },
      { id: "S₃", x: 320, y: 332, color: "var(--hsm-svg-amber)" },
    ];
    const target = { x: 312, y: 196 };
    let rx = { x: 240, y: 164 };
    let driftPx = 0; // clock bias shifts measured radii

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rxHandle = ctx.handle(handleLayer, rx.x, rx.y, {
      color: "var(--hsm-svg-green)",
      r: 13,
      hitR: 24,
      label: "📍",
      pulse: true,
      attrs: { "aria-label": "Drag GPS receiver pin" },
      onDrag: {
        onMove: (px, py) => {
          rx.x = clamp(px, 60, 580);
          rx.y = clamp(py, 40, 360);
          ctx.sfx.tone(240 + Math.hypot(rx.x - target.x, rx.y - target.y), 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 28, y: 20, width: 584, height: 360, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      let sumErr = 0;
      for (const s of sats) {
        const trueR = Math.hypot(target.x - s.x, target.y - s.y) + driftPx;
        const measR = Math.hypot(rx.x - s.x, rx.y - s.y);
        sumErr += Math.abs(trueR - measR);
        ctx.shape(layer, "circle", { cx: s.x, cy: s.y, r: Math.max(8, trueR), fill: "none", stroke: s.color, "stroke-width": 2.4, "stroke-dasharray": "6 4" });
        ctx.shape(layer, "circle", { cx: s.x, cy: s.y, r: 10, fill: s.color, stroke: "#fff", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: s.x, y: s.y - 16, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: s.color }, `🛰️ ${s.id}`);
      }

      const locked = sumErr < 24 && driftPx === 0;
      ctx.shape(layer, "circle", { cx: target.x, cy: target.y, r: 5, fill: locked ? "var(--hsm-svg-green-strong)" : "var(--ink)", opacity: 0.45 });
      lab.moveHandle(rxHandle, rx.x, rx.y);

      ctx.status(driftPx > 0 ? `⚠️ Relativistic clock drift (+38 μs/day) inflates all 3 spheres—circles miss!` : locked ? "🎯 GPS Locked! All 3 satellite spheres meet at your pin!" : `Drag 📍 toward the triple-ring intersection (error ≈ ${Math.round(sumErr)} km)`);
      lab.addReadout(ctx, [
        ["Receiver Error", `${Math.round(sumErr)} km`, locked ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-amber)"],
        ["Relativity Drift", driftPx === 0 ? "Corrected (0 ns)" : "Uncorrected (+38 μs/d)", driftPx === 0 ? "var(--hsm-svg-green)" : "var(--hsm-svg-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "✅ Relativity ON" },
          { value: "36", label: "⚠️ Uncorrected Drift" },
        ],
        "0",
        (v) => { driftPx = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("🎯 Auto-Lock", () => { rx = { ...target }; driftPx = 0; ctx.sfx.win(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 3. HS Extra: Musical Temperament & Fourier Beats
  function mountMusicalTemperament(ctx) {
    const lab = H();
    const svg = ctx.svg("Musical fifth tuning Just 3:2 vs 12-TET equal temperament beats", "0 0 640 400");
    ctx.stage.append(svg);

    let fBase = 220; // A3
    let ratio = Math.pow(2, 7 / 12); // 12-TET fifth = 1.498307 vs Just = 1.5
    let centsOffset = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(handleLayer, 320 + centsOffset * 6, 338, {
      color: "var(--hsm-svg-amber)",
      r: 13,
      hitR: 24,
      label: "¢",
      pulse: true,
      attrs: { "aria-label": "Slide cents tuning offset" },
      onDrag: {
        onMove: (px) => {
          centsOffset = clamp(Math.round((px - 320) / 6), -25, 25);
          render();
        },
      },
    });

    function playChord() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ac = new AC();
        const now = ac.currentTime;
        const f2 = fBase * ratio * Math.pow(2, centsOffset / 1200);
        for (const freq of [fBase, f2]) {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
          osc.connect(gain).connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.78);
        }
      } catch {}
    }

    function render() {
      layer.replaceChildren();
      const f2 = fBase * ratio * Math.pow(2, centsOffset / 1200);
      const beatHz = Math.abs(3 * fBase - 2 * f2);

      ctx.shape(layer, "rect", { x: 34, y: 28, width: 572, height: 266, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      const x0 = 54, w = 532, cy = 160;
      const pts = [];
      for (let i = 0; i <= 220; i++) {
        const t = (i / 220) * 0.25; // 250ms window to visualize slow beat envelope
        const y = 0.5 * (Math.sin(2 * Math.PI * fBase * 0.2 * t) + Math.sin(2 * Math.PI * f2 * 0.2 * t));
        pts.push([x0 + (i / 220) * w, cy - y * 92]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 2.4 });

      ctx.shape(layer, "line", { x1: 170, y1: 338, x2: 470, y2: 338, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 372, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `Detune ${centsOffset >= 0 ? "+" : ""}${centsOffset} cents · 3:2 Beat = ${fmt(beatHz, 2)} Hz`);
      lab.moveHandle(cHandle, 320 + centsOffset * 6, 338);

      ctx.status(beatHz < 0.15 ? "🎶 Pure Just 3:2 Fifth! Zero beating wobble!" : `12-TET / Detuned Fifth: f₁=${fmt(fBase, 1)} Hz, f₂=${fmt(f2, 1)} Hz → ${fmt(beatHz, 2)} Hz beat!`);
      lab.addReadout(ctx, [
        ["Tuning", Math.abs(ratio - 1.5) < 1e-4 ? "Just 3:2 (Pure)" : "12-TET 2^(7/12)"],
        ["Fifth Ratio", fmt((f2 / fBase), 5), "var(--hsm-svg-sky)"],
        ["Beat Frequency", `${fmt(beatHz, 2)} Hz`, beatHz < 0.15 ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "just", label: "🎻 Just 3:2" },
          { value: "tet", label: "🎹 12-TET" },
        ],
        "tet",
        (v) => { ratio = v === "just" ? 1.5 : Math.pow(2, 7 / 12); centsOffset = 0; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("🔊 Play Dyad", () => { playChord(); }, { className: "hsm-btn-mint" }),
      ctx.btn("0¢ Center", () => { centsOffset = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
    ]);

    render();
  }

  // 4. HS Extra: RSA Modular Exponentiation Clock
  function mountRsaModularClock(ctx) {
    const lab = H();
    const svg = ctx.svg("RSA modular exponentiation clock N = 15", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 15; // p=3, q=5, phi=8, e=3, d=3 (since 3*3 = 9 === 1 mod 8)
    const eKey = 3;
    const dKey = 3;
    let m = 4;

    function modPow(b, e, mod) {
      let res = 1;
      let base = ((b % mod) + mod) % mod;
      let exp = e;
      while (exp > 0) {
        if (exp & 1) res = (res * base) % mod;
        base = (base * base) % mod;
        exp >>= 1;
      }
      return res;
    }

    const layer = ctx.shape(svg, "g", {});
    const cx = 220, cy = 200, R = 142;

    function render() {
      layer.replaceChildren();
      const c = modPow(m, eKey, N);
      const dec = modPow(c, dKey, N);

      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2.2 });
      const pos = (k) => {
        const a = (k / N) * Math.PI * 2 - Math.PI * 0.5;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      };

      const [mx, my] = pos(m);
      const [cxp, cyp] = pos(c);
      ctx.shape(layer, "line", { x1: mx, y1: my, x2: cxp, y2: cyp, stroke: "var(--hsm-svg-amber)", "stroke-width": 3.5, "stroke-dasharray": "6 4" });

      for (let k = 0; k < N; k++) {
        const [x, y] = pos(k);
        const isM = k === m;
        const isC = k === c;
        const g = ctx.shape(layer, "g", {
          class: "hsm-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Choose message m = ${k}`,
        });
        ctx.shape(g, "circle", {
          cx: x,
          cy: y,
          r: isM || isC ? 22 : 17,
          fill: isM ? "var(--hsm-svg-green)" : isC ? "var(--hsm-svg-coral)" : "var(--surface-low)",
          stroke: isM || isC ? "#ffffff" : "var(--line-strong)",
          "stroke-width": 2,
        });
        ctx.shape(g, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: isM || isC ? "var(--hsm-svg-on-accent)" : "var(--ink)", "pointer-events": "none" }, String(k));
        const pick = () => { m = k; ctx.sfx.tone(240 + k * 20, 0.05); render(); };
        g.addEventListener("click", pick);
        g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(); } });
      }

      // Pipeline card on right
      ctx.shape(layer, "rect", { x: 404, y: 66, width: 210, height: 268, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 509, y: 100, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ink)" }, "RSA N = 3 × 5 = 15");
      ctx.shape(layer, "text", { x: 509, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--hsm-svg-green)" }, `Message m = ${m}`);
      ctx.shape(layer, "text", { x: 509, y: 188, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, `Lock c = m³ mod 15 = ${c}`);
      ctx.shape(layer, "text", { x: 509, y: 236, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--hsm-svg-sky)" }, `Unlock c³ mod 15 = ${dec}`);
      ctx.shape(layer, "text", { x: 509, y: 288, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--hsm-svg-green-strong)" }, dec === m ? "✅ Exact Match!" : "");

      ctx.status(`Tap any clock number m: ${m}³ ≡ ${c} (mod 15), and ${c}³ ≡ ${dec} (mod 15)!`);
      lab.addReadout(ctx, [
        ["Modulus N = pq", "3 × 5 = 15 (φ=8)"],
        ["Encrypt (e=3)", `${m}³ ≡ ${c} (mod 15)`, "var(--hsm-svg-coral)"],
        ["Decrypt (d=3)", `${c}³ ≡ ${dec} (mod 15)`, "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("🎲 Random m", () => { m = Math.floor(Math.random() * 14) + 1; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 5. UG Extra: Suspension Bridge Catenary vs Parabola (StemEngines.graph)
  function mountCatenaryBridge(ctx) {
    G.create(ctx, {
      ariaLabel: "Suspension bridge catenary vs parabolic cable curves",
      domain: [-2.2, 2.2],
      range: [0, 3.6],
      axesOpts: { xLabel: "Span x", yLabel: "Cable y" },
      handles: [
        { id: "sag", x: 0, y: 0.7, lockX: true, label: "sag", color: "var(--hsm-svg-amber)", pulse: true },
      ],
      fns: (st) => {
        const y0 = clamp(st.handles.sag.y, 0.25, 1.8);
        const a = 1.6;
        const endCat = y0 + a * (Math.cosh(2 / a) - 1);
        const kPara = (endCat - y0) / 4;
        return [
          { fn: (x) => y0 + a * (Math.cosh(x / a) - 1), color: "var(--hsm-svg-green)" },
          { fn: (x) => y0 + kPara * x * x, color: "var(--hsm-svg-sky)", dash: "6 4" },
        ];
      },
      markers: (st) => {
        const y0 = clamp(st.handles.sag.y, 0.25, 1.8);
        const top = y0 + 1.6 * (Math.cosh(2 / 1.6) - 1);
        return [
          { x: -2, y: top, color: "var(--hsm-svg-coral)", label: "Tower L" },
          { x: 2, y: top, color: "var(--hsm-svg-coral)", label: "Tower R" },
        ];
      },
      onEval: (st) => {
        const y0 = clamp(st.handles.sag.y, 0.25, 1.8);
        const a = 1.6;
        const diffMid = Math.abs(y0 + a * (Math.cosh(1 / a) - 1) - (y0 + ((a * (Math.cosh(2 / a) - 1)) / 4)));
        return {
          status: `Green Catenary (self-weight) vs Dashed Parabola (flat road load): mid-span gap = ${fmt(diffMid, 3)}`,
          readout: [
            ["Mid-Span Height", fmt(y0, 2), "var(--hsm-svg-amber)"],
            ["Unloaded Chain", "y = a cosh(x/a)", "var(--hsm-svg-green)"],
            ["Loaded Bridge", "y = k x² + y₀", "var(--hsm-svg-sky)"],
          ],
        };
      },
    });
  }

  // 6. UG Extra: Epidemic SIR Threshold R0 (StemEngines.fields.rk4Step)
  function mountEpidemicSIR(ctx) {
    const lab = H();
    const svg = ctx.svg("SIR epidemic curves integrated via RK4", "0 0 640 400");
    ctx.stage.append(svg);

    let beta = 0.45;
    let gamma = 0.15;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, 90 + (beta / 0.8) * 460, 344, {
      color: "var(--hsm-svg-coral)",
      r: 13,
      hitR: 24,
      label: "β",
      pulse: true,
      attrs: { "aria-label": "Drag infection rate beta" },
      onDrag: {
        onMove: (px) => {
          beta = clamp(Math.round(((px - 90) / 460) * 0.8 * 20) / 20, 0.05, 0.8);
          ctx.sfx.tone(220 + beta * 280, 0.04);
          render();
        },
      },
    });

    function integrateSIR() {
      let S = 0.98, I = 0.02, R = 0.0;
      const dt = 0.5, steps = 90;
      const sPts = [], iPts = [], rPts = [];
      for (let k = 0; k <= steps; k++) {
        sPts.push([k * dt, S]);
        iPts.push([k * dt, I]);
        rPts.push([k * dt, R]);
        const dS = (s, i) => -beta * s * i;
        const dI = (s, i) => beta * s * i - gamma * i;
        const dR = (i) => gamma * i;
        const k1s = dS(S, I), k1i = dI(S, I), k1r = dR(I);
        const k2s = dS(S + 0.5 * dt * k1s, I + 0.5 * dt * k1i), k2i = dI(S + 0.5 * dt * k1s, I + 0.5 * dt * k1i), k2r = dR(I + 0.5 * dt * k1i);
        const k3s = dS(S + 0.5 * dt * k2s, I + 0.5 * dt * k2i), k3i = dI(S + 0.5 * dt * k2s, I + 0.5 * dt * k2i), k3r = dR(I + 0.5 * dt * k2i);
        const k4s = dS(S + dt * k3s, I + dt * k3i), k4i = dI(S + dt * k3s, I + dt * k3i), k4r = dR(I + dt * k3i);
        S = clamp(S + (dt / 6) * (k1s + 2 * k2s + 2 * k3s + k4s), 0, 1);
        I = clamp(I + (dt / 6) * (k1i + 2 * k2i + 2 * k3i + k4i), 0, 1);
        R = clamp(R + (dt / 6) * (k1r + 2 * k2r + 2 * k3r + k4r), 0, 1);
      }
      return { sPts, iPts, rPts };
    }

    function render() {
      layer.replaceChildren();
      const map = C.axes(ctx, layer, { x: 56, y: 24, w: 548, h: 274 }, { x: [0, 45], y: [0, 1.18] }, { xLabel: "Days", yLabel: "Share" });
      const { sPts, iPts, rPts } = integrateSIR();

      const draw = (pts, col) => {
        const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${C.fmt(map.toSvgX(p[0]), 1)},${C.fmt(map.toSvgY(p[1]), 1)}`).join(" ");
        ctx.shape(layer, "path", { d, fill: "none", stroke: col, "stroke-width": 3.5 });
      };
      draw(sPts, "var(--hsm-svg-sky)");
      draw(iPts, "var(--hsm-svg-coral)");
      draw(rPts, "var(--hsm-svg-green)");

      const r0 = safeDiv(beta, gamma, 0);
      const peakI = Math.max(...iPts.map((p) => p[1]));

      ctx.shape(layer, "line", { x1: 90, y1: 344, x2: 550, y2: 344, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 378, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `Infection β = ${fmt(beta, 2)} · Recovery γ = ${fmt(gamma, 2)} · R₀ = ${fmt(r0, 2)}`);
      lab.moveHandle(bHandle, 90 + (beta / 0.8) * 460, 344);

      ctx.status(r0 > 1 ? `R₀ = ${fmt(r0, 2)} > 1: Outbreak peaks at ${Math.round(peakI * 100)}% infected!` : `R₀ = ${fmt(r0, 2)} ≤ 1: Epidemic dies out immediately!`);
      lab.addReadout(ctx, [
        ["R₀ = β / γ", fmt(r0, 2), r0 > 1 ? "var(--hsm-svg-crimson)" : "var(--hsm-svg-green-strong)"],
        ["Peak Infected", `${Math.round(peakI * 100)}%`, "var(--hsm-svg-coral)"],
        ["Herd Threshold", r0 > 1 ? `${Math.round((1 - 1 / r0) * 100)}%` : "0%"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("🛡️ Below R₀<1", () => { beta = 0.1; gamma = 0.2; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("🔥 Surge R₀=4", () => { beta = 0.6; gamma = 0.15; ctx.sfx.whoosh(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 7. MS Extra: Black-Scholes Option Curve (StemEngines.graph + normalCdf)
  function mountBlackScholes(ctx) {
    const K = 100;
    const r = 0.04;
    const T = 1.0;
    function bsCall(S, sigma) {
      if (S <= 0.1) return 0;
      const sig = Math.max(0.05, sigma);
      const d1 = (Math.log(S / K) + (r + 0.5 * sig * sig) * T) / (sig * Math.sqrt(T));
      const d2 = d1 - sig * Math.sqrt(T);
      return S * G.normalCdf(d1, 0, 1) - K * Math.exp(-r * T) * G.normalCdf(d2, 0, 1);
    }

    G.create(ctx, {
      ariaLabel: "Black-Scholes European call option curve vs intrinsic payoff",
      domain: [50, 150],
      range: [0, 68],
      axesOpts: { xLabel: "Stock Spot S", yLabel: "Call Value C" },
      params: { sigma: 0.28 },
      handles: [
        {
          id: "spot",
          x: 100,
          y: 13,
          lockY: true,
          step: 1,
          label: "S",
          color: "var(--hsm-svg-amber)",
          pulse: true,
          snapY: (s, st) => bsCall(s, st.params.sigma),
        },
      ],
      fns: (st) => [
        { fn: (s) => bsCall(s, st.params.sigma), color: "var(--hsm-svg-green)" },
        { fn: (s) => Math.max(0, s - K), color: "var(--ink)", dash: "6 4" },
      ],
      controls: [
        {
          type: "chips",
          value: "0.28",
          options: [
            { value: "0.12", label: "Calm σ=12%" },
            { value: "0.28", label: "Normal σ=28%" },
            { value: "0.55", label: "Wild σ=55%" },
          ],
          onChange: (v, st) => { st.params.sigma = Number(v); },
        },
      ],
      onEval: (st) => {
        const s = st.handles.spot.x;
        const c = bsCall(s, st.params.sigma);
        const intr = Math.max(0, s - K);
        return {
          status: `Spot S = $${fmt(s, 0)} (Strike K=$100): Call C = $${fmt(c, 2)} (Time value $${fmt(c - intr, 2)})`,
          readout: [
            ["Spot Price S", `$${fmt(s, 0)}`, "var(--hsm-svg-amber)"],
            ["Option Value C", `$${fmt(c, 2)}`, "var(--hsm-svg-green)"],
            ["Time Value", `$${fmt(c - intr, 2)}`, "var(--hsm-svg-sky)"],
          ],
        };
      },
    });
  }

  // 8. MS Extra: Penrose Quasicrystal & Golden Ratio
  function mountPenroseQuasicrystal(ctx) {
    const lab = H();
    const svg = ctx.svg("Penrose 5-fold Robinson triangle inflation and golden ratio", "0 0 640 400");
    ctx.stage.append(svg);

    const PHI = (1 + Math.sqrt(5)) / 2;
    let level = 2;
    let rotDeg = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function subdivide(tris) {
      const next = [];
      for (const t of tris) {
        const [type, A, B, Cpt] = t;
        if (type === 0) {
          const P = { x: A.x + (B.x - A.x) / PHI, y: A.y + (B.y - A.y) / PHI };
          next.push([0, Cpt, P, B], [1, P, Cpt, A]);
        } else {
          const Q = { x: B.x + (A.x - B.x) / PHI, y: B.y + (A.y - B.y) / PHI };
          const R = { x: B.x + (Cpt.x - B.x) / PHI, y: B.y + (Cpt.y - B.y) / PHI };
          next.push([1, R, Cpt, A], [1, Q, R, B], [0, R, Q, A]);
        }
      }
      return next;
    }

    function render() {
      layer.replaceChildren();
      const cx = 320, cy = 200, R = 172;
      let tris = [];
      for (let i = 0; i < 10; i++) {
        const a1 = ((i * 36 + rotDeg) * Math.PI) / 180;
        const a2 = (((i + 1) * 36 + rotDeg) * Math.PI) / 180;
        const B = { x: cx + R * Math.cos(a1), y: cy + R * Math.sin(a1) };
        const Cpt = { x: cx + R * Math.cos(a2), y: cy + R * Math.sin(a2) };
        if (i % 2 === 0) tris.push([0, { x: cx, y: cy }, B, Cpt]);
        else tris.push([0, { x: cx, y: cy }, Cpt, B]);
      }
      for (let s = 0; s < level; s++) tris = subdivide(tris);

      let acute36 = 0, obtuse108 = 0;
      for (const [type, A, B, Cpt] of tris) {
        if (type === 0) acute36++; else obtuse108++;
        ctx.shape(layer, "polygon", {
          points: `${A.x.toFixed(1)},${A.y.toFixed(1)} ${B.x.toFixed(1)},${B.y.toFixed(1)} ${Cpt.x.toFixed(1)},${Cpt.y.toFixed(1)}`,
          fill: type === 0 ? "var(--hsm-svg-sky)" : "var(--hsm-svg-amber)",
          "fill-opacity": type === 0 ? 0.34 : 0.38,
          stroke: "var(--ink)",
          "stroke-width": 1.1,
          "stroke-opacity": 0.65,
        });
      }

      const ratio = safeDiv(obtuse108, acute36, PHI);
      ctx.status(`Level ${level} Penrose Sun: ${obtuse108} Obtuse (108°) / ${acute36} Acute (36°) = ${fmt(ratio, 4)} → φ ≈ 1.6180!`);
      lab.addReadout(ctx, [
        ["Inflation Depth", `Level ${level}`],
        ["Tile Counts", `${obtuse108} Obtuse (108°) · ${acute36} Acute (36°)`],
        ["Obtuse / Acute", `${fmt(ratio, 4)} (φ = ${fmt(PHI, 4)})`, "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [0, 1, 2, 3].map((k) => ({ value: String(k), label: `Gen ${k}` })),
        String(level),
        (v) => { level = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("↻ Rotate 36° (5-Fold)", () => { rotDeg = (rotDeg + 36) % 360; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 9. PhD Extra: Challenge Lab — Newton Fractal Basin Explorer (Canvas + SVG Probe)
  function mountNewtonFractalLab(ctx) {
    const lab = H();
    const wrap = ctx.E("div", { class: "hsm-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 320, height: 200 });
    const svg = ctx.svg("Newton fractal basins for z^3 - 1 = 0 with draggable seed orbit", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const g2d = canvas.getContext("2d");
    let z0 = { re: 0.35, im: 0.55 };
    const roots = [
      { re: 1, im: 0, col: "#0f6e56" },
      { re: -0.5, im: Math.sqrt(3) / 2, col: "#0284c7" },
      { re: -0.5, im: -Math.sqrt(3) / 2, col: "#d97706" },
    ];
    const ox = 320, oy = 200, sc = 110;
    const toPx = (re, im) => [ox + re * sc, oy - im * sc];

    function newtonStep(re, im) {
      // z - (z^3 - 1) / (3 z^2) = (2/3)z + 1/(3 z^2)
      const r2 = re * re - im * im;
      const i2 = 2 * re * im;
      const denom = r2 * r2 + i2 * i2;
      if (denom < 1e-8) return { re: 1, im: 0 };
      const invRe = r2 / denom;
      const invIm = -i2 / denom;
      return { re: (2 * re + invRe) / 3, im: (2 * im + invIm) / 3 };
    }

    function paintFractal() {
      if (!g2d) return;
      const W = 320, Hh = 200;
      const img = g2d.createImageData(W, Hh);
      const data = img.data;
      const cols = [[15, 110, 86], [2, 132, 199], [217, 119, 6]];
      for (let py = 0; py < Hh; py++) {
        for (let px = 0; px < W; px++) {
          let re = (px * 2 - ox) / sc;
          let im = (oy - py * 2) / sc;
          let it = 0;
          let hit = 0;
          for (; it < 20; it++) {
            const nxt = newtonStep(re, im);
            re = nxt.re;
            im = nxt.im;
            let done = false;
            for (let r = 0; r < 3; r++) {
              if (Math.hypot(re - roots[r].re, im - roots[r].im) < 0.08) {
                hit = r;
                done = true;
                break;
              }
            }
            if (done) break;
          }
          const idx = (py * W + px) * 4;
          const shade = clamp(1 - it * 0.032, 0.35, 1);
          data[idx] = Math.round(cols[hit][0] * shade);
          data[idx + 1] = Math.round(cols[hit][1] * shade);
          data[idx + 2] = Math.round(cols[hit][2] * shade);
          data[idx + 3] = 220;
        }
      }
      g2d.putImageData(img, 0, 0);
    }

    const orbitLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ...toPx(z0.re, z0.im), {
      color: "#ffffff",
      r: 12,
      hitR: 24,
      label: "z₀",
      pulse: true,
      attrs: { "aria-label": "Drag complex seed z0 across Newton basins" },
      onDrag: {
        onMove: (px, py) => {
          z0.re = clamp((px - ox) / sc, -2.5, 2.5);
          z0.im = clamp((oy - py) / sc, -1.6, 1.6);
          ctx.sfx.tone(240 + Math.hypot(z0.re, z0.im) * 80, 0.04);
          renderOrbit();
        },
      },
    });

    function renderOrbit() {
      orbitLayer.replaceChildren();
      let cur = { ...z0 };
      const pts = [toPx(cur.re, cur.im)];
      let hitRoot = 0;
      for (let k = 0; k < 12; k++) {
        cur = newtonStep(cur.re, cur.im);
        pts.push(toPx(clamp(cur.re, -2.8, 2.8), clamp(cur.im, -1.7, 1.7)));
      }
      let bestD = Infinity;
      roots.forEach((rt, idx) => {
        const d = Math.hypot(cur.re - rt.re, cur.im - rt.im);
        if (d < bestD) { bestD = d; hitRoot = idx; }
        const [rx, ry] = toPx(rt.re, rt.im);
        ctx.shape(orbitLayer, "circle", { cx: rx, cy: ry, r: 7, fill: "#ffffff", stroke: "#111827", "stroke-width": 2.5 });
      });

      ctx.shape(orbitLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "#ffffff", "stroke-width": 2.8 });
      pts.forEach(([px, py]) => ctx.shape(orbitLayer, "circle", { cx: px, cy: py, r: 4, fill: "#fef08a", stroke: "#111827", "stroke-width": 1.2 }));
      lab.moveHandle(zHandle, ...toPx(z0.re, z0.im));

      ctx.status(`Seed z₀ = ${fmt(z0.re, 2)} + ${fmt(z0.im, 2)}i → lands on Root ω^${hitRoot}!`);
      lab.addReadout(ctx, [
        ["Seed z₀", `${fmt(z0.re, 2)} + ${fmt(z0.im, 2)}i`],
        ["Converged Root", hitRoot === 0 ? "1" : hitRoot === 1 ? "−½ + ½√3 i" : "−½ − ½√3 i"],
        ["Basin Boundary", "All 3 colors meet at every boundary point!"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("⚡ Near Boundary", () => { z0 = { re: -0.22, im: 0.02 }; ctx.sfx.chime(); renderOrbit(); }, { className: "hsm-btn-amber" }),
      ctx.btn("🎯 Near Root 1", () => { z0 = { re: 0.8, im: 0.25 }; ctx.sfx.pop(); renderOrbit(); }, { className: "hsm-btn-mint" }),
    ]);

    paintFractal();
    renderOrbit();
  }

  const chapters = [
    {
      id: "extra-origami-foldability",
      tier: "3-6",
      isExtra: true,
      icon: "🦢",
      title: "Origami Flat-Foldability",
      prompt: "Drag crease angles C₂ and C₄ and tap lines to flip Mountain/Valley until the paper folds flat!",
      speech: {
        en: "Move the crease lines around the corner until opposite wedges add to 180 degrees and the paper folds flat!",
        fr: "Déplace les plis autour du sommet jusqu'à ce que les angles opposés totalisent 180 degrés pour plier à plat !",
        zh: "拖动折痕角度并切换山折与谷折，让对角之和等于一百八十度，把正方形纸片压平！",
        yue: "拖動摺痕角度同埋切換山摺與谷摺，令對角之和等於一百八十度，將紙片摺平！",
      },
      biggerIdea: {
        summary: "Origami artists obey two hidden laws at every corner: alternating angles must sum to half a circle (180°), and Mountain folds minus Valley folds must differ by exactly 2.",
        formula: "θ₁ + θ₃ = 180° (Kawasaki),   |M − V| = 2 (Maekawa)",
        note: "Click any crease line directly to flip between Mountain (solid red) and Valley (dashed blue).",
      },
      mount: (ctx) => mountOrigamiFoldability(H().wrapCtx(ctx)),
    },
    {
      id: "extra-gps-trilateration",
      tier: "7-12",
      isExtra: true,
      icon: "🛰️",
      title: "Case Study: GPS Trilateration",
      prompt: "Drag your GPS receiver pin to where all 3 satellite circles cross—then break relativity!",
      speech: {
        en: "Move your map pin where all three satellite rings meet, then toggle Einstein relativity to see clocks drift!",
        fr: "Place le récepteur au croisement des trois cercles satellites, puis teste la dérive relativiste des horloges !",
        zh: "把定位图钉拖到三颗卫星距离圆的交汇处，再开关相对论时钟校准看看误差有多大！",
        yue: "將定位圖釘拖去三粒衛星距離圓嘅交匯處，再切換相對論時鐘校準睇下誤差幾大！",
      },
      biggerIdea: {
        summary: "Every GPS satellite broadcasts the exact time. Distance = speed of light × travel time draws a circle around each satellite—and without Einstein's general relativity correction, clocks drift 38 microseconds per day!",
        formula: "‖x − sᵢ‖ = c(tᵢ − b)",
        note: "Three circles intersect at one unique point on a 2D map.",
      },
      mount: (ctx) => mountGpsTrilateration(H().wrapCtx(ctx)),
    },
    {
      id: "extra-musical-temperament",
      tier: "hs",
      isExtra: true,
      icon: "🎵",
      title: "Musical Temperament & Beats",
      prompt: "Switch between Pure 3:2 and 12-TET Equal Temperament, slide cents, and listen to acoustic beats!",
      speech: {
        en: "Compare a pure three-to-two fifth against modern piano tuning and hear slow beat waves shimmer!",
        fr: "Compare la quinte pure trois sur deux à la quinte tempérée du piano et écoute les battements acoustiques !",
        zh: "对比纯律三比二五度音程与十二平均律，听一听拍频声波是怎么产生的！",
        yue: "對比純律三比二五度音程同十二平均律，聽下拍頻聲波係點樣產生！",
      },
      biggerIdea: {
        summary: "Twelve stacked pure 3:2 fifths slightly overshoot seven octaves (the Pythagorean comma). Modern pianos shrink every fifth slightly to 2^{7/12} ≈ 1.4983, trading tiny slow beats for freedom to play in every key.",
        formula: "(3/2)¹² ≈ 129.75 > 128 = 2⁷,   2^{7/12} ≈ 1.4983",
        note: "Tap Play Dyad to hear the two frequencies interfere live.",
      },
      mount: (ctx) => mountMusicalTemperament(H().wrapCtx(ctx)),
    },
    {
      id: "extra-rsa-modular-clock",
      tier: "hs",
      isExtra: true,
      icon: "🔐",
      title: "RSA Modular Exponentiation",
      prompt: "Tap any number m on the N = 15 clock to scramble it with e = 3 and unlock it with d = 3!",
      speech: {
        en: "Pick any secret number on the modular clock, raise it to power e to lock it, and raise again to unlock it!",
        fr: "Choisis un message sur l'horloge modulo 15, chiffre-le à la puissance e puis déchiffre-le avec d !",
        zh: "在模十五时钟上点选任意明文数字，用公钥幂次加密，再用私钥幂次精准还原！",
        yue: "喺模十五時鐘上點選任意明文數字，用公鑰次方加密，再用私鑰次方精準還原！",
      },
      biggerIdea: {
        summary: "Euler's theorem guarantees that when e·d ≡ 1 (mod φ(N)), cubing the encrypted remainder brings back your exact original message m!",
        formula: "(mᵉ)ᵈ ≡ m (mod p·q),   e·d ≡ 1 (mod (p−1)(q−1))",
        note: "Real internet RSA uses 600-digit primes p and q instead of 3 and 5.",
      },
      mount: (ctx) => mountRsaModularClock(H().wrapCtx(ctx)),
    },
    {
      id: "extra-catenary-bridge",
      tier: "ug",
      isExtra: true,
      icon: "🌉",
      title: "Catenary vs Suspension Bridge",
      prompt: "Drag cable sag height and compare an unloaded hanging chain (cosh) against a loaded bridge parabola!",
      speech: {
        en: "Pull the cable sag up and down to spot the subtle curve difference between a bare chain and a suspension bridge!",
        fr: "Fais varier la flèche du câble pour distinguer la chaînette libre de la parabole d'un pont suspendu !",
        zh: "上下拖动索缆垂度，比较自由垂挂铁链的双曲余弦悬链线与承载均匀桥面的抛物线！",
        yue: "上下拉動鋼纜垂度，比較自由懸掛鐵鏈嘅雙曲餘弦懸鏈線同承載均勻橋面嘅拋物線！",
      },
      biggerIdea: {
        summary: "A bare chain carries only its own uniform arc-length weight, forming a hyperbolic cosine catenary. Once a heavy flat road deck hangs underneath via vertical suspenders, horizontal load dominates and turns the cable into a parabola!",
        formula: "Chain: y = a cosh(x/a)   |   Bridge: y = k x² + y₀",
        note: "Galileo famously guessed a chain was a parabola before Bernoulli and Leibniz proved otherwise.",
      },
      mount: (ctx) => mountCatenaryBridge(H().wrapCtx(ctx)),
    },
    {
      id: "extra-epidemic-sir",
      tier: "ug",
      isExtra: true,
      icon: "🦠",
      title: "Epidemic SIR Threshold R₀",
      prompt: "Drag infection rate β to watch R₀ = β/γ cross 1.0 and bend the red outbreak curve!",
      speech: {
        en: "Slide infection speed beta above and below recovery gamma to see the R zero tipping point!",
        fr: "Ajuste le taux de contagion bêta de part et d'autre du seuil épidémique R zéro égal à un !",
        zh: "拖动传染率 β，观察基本再生数 R₀ 跨过临界阈值 1 时感染曲线如何爆发或消退！",
        yue: "拖動傳染率 β，觀察基本再生數 R₀ 跨過臨界閾值 1 時感染曲線點樣爆發或者消退！",
      },
      biggerIdea: {
        summary: "Kermack and McKendrick's compartmental ODE tracks Susceptible, Infected, and Recovered shares. An outbreak grows only when each sick person infects more than one new person on average (R₀ = β/γ > 1).",
        formula: "S' = −βSI,  I' = βSI − γI,  R' = γI,   R₀ = β / γ",
        note: "Integrated live with 4th-order Runge-Kutta (RK4).",
      },
      mount: (ctx) => mountEpidemicSIR(H().wrapCtx(ctx)),
    },
    {
      id: "extra-black-scholes-intuition",
      tier: "ms",
      isExtra: true,
      icon: "📈",
      title: "Black-Scholes Option Curve",
      prompt: "Drag stock price S and switch volatility σ to see uncertainty lift option value above the kink!",
      speech: {
        en: "Slide the stock price along the curve and increase volatility to see uncertainty add real option value!",
        fr: "Déplace le cours de l'action et augmente la volatilité pour voir l'incertitude créer une prime temporelle !",
        zh: "拖动标的价格并切换波动率，观察随机扩散如何把折线收益平滑抬升为布莱克-斯科尔斯期权曲线！",
        yue: "拖動標嘅價格同埋切換波動率，觀察隨機擴散點樣將折線收益平滑抬升做期權曲線！",
      },
      biggerIdea: {
        summary: "Because a call option keeps upside gains while capping losses at zero, higher volatility σ increases expected upside without worsening the floor—smoothing the payoff kink into a heat-equation solution!",
        formula: "C = S Φ(d₁) − K e^{−rT} Φ(d₂)",
        note: "Notice how Calm σ = 12% hugs the dashed intrinsic corner tightly.",
      },
      mount: (ctx) => mountBlackScholes(H().wrapCtx(ctx)),
    },
    {
      id: "extra-penrose-quasicrystal",
      tier: "ms",
      isExtra: true,
      icon: "💠",
      title: "Penrose Quasicrystal Ratios",
      prompt: "Subdivide golden Robinson triangles across generations and watch tile ratios approach φ ≈ 1.618!",
      speech: {
        en: "Subdivide the five-fold star into finer golden triangles and watch the wide-to-narrow ratio lock onto phi!",
        fr: "Subdivise l'étoile d'ordre cinq en triangles d'or et observe le rapport converger vers le nombre d'or !",
        zh: "逐级细分五重对称的罗宾逊黄金三角形，见证非周期准晶中宽窄瓦片数量之比逼近黄金分割 φ！",
        yue: "逐級細分五重對稱嘅羅賓遜黃金三角形，見證非週期準晶入面寬窄瓦片比例逼近黃金分割 φ！",
      },
      biggerIdea: {
        summary: "No periodic crystal lattice can have 5-fold rotational symmetry. Roger Penrose broke periodicity with two golden-triangle tiles whose relative counts are irrational (φ = (1+√5)/2), later discovered in real metal quasicrystals!",
        formula: "φ = (1 + √5) / 2 ≈ 1.61803",
        note: "Even at Gen 3, no translation ever maps the pattern cleanly onto itself.",
      },
      mount: (ctx) => mountPenroseQuasicrystal(H().wrapCtx(ctx)),
    },
    {
      id: "extra-newton-fractal-lab",
      tier: "phd",
      isExtra: true,
      icon: "🌌",
      title: "Challenge: Newton Fractal Basins",
      prompt: "Drag seed z₀ across the complex plane to watch Newton orbits leap unpredictably near fractal borders!",
      speech: {
        en: "Drag the white starting seed near a colorful border and watch Newton's method jump wildly among the three cube roots!",
        fr: "Déplace le germe z zéro près d'une frontière fractale et regarde l'orbite de Newton rebondir entre les trois racines !",
        zh: "拖动复平面上的初始点 z₀ 靠近分形边界，观察牛顿迭代轨迹如何在三个三次单位根的吸引域之间剧烈跳跃！",
        yue: "拖動複平面上面嘅初始點 z₀ 靠近分形邊界，觀察牛頓疊代軌跡點樣喺三個立方根吸引域之間劇烈跳躍！",
      },
      biggerIdea: {
        summary: "Solving z³ − 1 = 0 by Newton's method colors each starting point by which root (1, ω, ω²) it reaches. Incredibly, every boundary point belongs to all three basins simultaneously (the Wada property)!",
        formula: "z_{n+1} = z_n − (z_n³ − 1) / (3 z_n²) = ⅔ z_n + ⅓ z_n^{−2}",
        note: "Click Near Boundary to watch a tiny nudge flip the final root!",
      },
      mount: (ctx) => mountNewtonFractalLab(H().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("high_school_math", "u8-extra-frontiers", chapters);
})();
