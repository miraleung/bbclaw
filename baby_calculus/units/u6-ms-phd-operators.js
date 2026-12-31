/* Unit 6 (MS / PhD): Fixed Points, Compact Operators, Distributions, Stationary Phase, Coarea, Maximal Op, Paley-Wiener & Singular Integrals (8 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt, safeDiv } = C;

  function K() {
    return window.CalcLab;
  }

  // 6.1: Banach & Schauder Fixed-Point Theorems
  function mountBanachSchauder(ctx) {
    const lab = K();
    const svg = ctx.svg("Cobweb fixed point iteration for Banach contraction and Schauder convex map", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "banach"; // banach (contraction) | schauder (non-contractive Brouwer/Schauder)
    let x0 = 0.15;
    let k = 0.62;

    // Banach: T(x) = 0.55 + k * cos(x - 0.55) * 0.45 -> |T'(x)| <= k < 1
    // Actually simpler exact Lipschitz k: T(x) = 0.65 - k * (x - 0.65) + 0.08 * sin(3x)
    function T(x) {
      if (mode === "banach") {
        return clamp(0.62 + k * Math.sin(x - 0.62), 0.02, 0.98);
      }
      // Non-contractive continuous map [0,1] -> [0,1] with fixed point by Brouwer/Schauder!
      return clamp(0.88 * Math.sin(Math.PI * 0.82 * x) + 0.06, 0.02, 0.98);
    }

    const ox = 136;
    const oy = 336;
    const sz = 276;
    const toPx = (x) => ox + x * sz;
    const toPy = (y) => oy - y * sz;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const seedHandle = ctx.handle(handleLayer, toPx(x0), oy, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial seed x0 along [0, 1]" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / sz) * 25) / 25, 0.04, 0.96);
          if (next !== x0) {
            x0 = next;
            ctx.sfx.tone(240 + x0 * 240, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 324, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // Square [0,1]^2
      ctx.shape(plotLayer, "rect", { x: ox, y: oy - sz, width: sz, height: sz, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: ox + sz, y2: oy - sz, stroke: "var(--calc-line-strong)", "stroke-width": 2, "stroke-dasharray": "6 4" });

      const tPts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = i / 80;
        tPts.push([toPx(xv), toPy(T(xv))]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(tPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.8 });

      // Cobweb orbit
      let cx = x0;
      const cobPts = [[toPx(cx), oy]];
      for (let step = 0; step < 12; step++) {
        const nx = T(cx);
        cobPts.push([toPx(cx), toPy(nx)]);
        cobPts.push([toPx(nx), toPy(nx)]);
        cx = nx;
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(cobPts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 2.4 });
      ctx.shape(plotLayer, "circle", { cx: toPx(cx), cy: toPy(cx), r: 6, fill: "var(--calc-ink-green)" });

      // Error decay panel on right [432..582]
      ctx.shape(plotLayer, "text", { x: 507, y: 80, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink)" }, "Step Distances");
      let dCur = x0;
      for (let s = 0; s < 6; s++) {
        const nxt = T(dCur);
        const diff = Math.abs(nxt - dCur);
        const bw = clamp(diff * 220, 4, 134);
        const by = 96 + s * 38;
        ctx.shape(plotLayer, "rect", {
          x: 432,
          y: by,
          width: 150,
          height: 30,
          rx: 7,
          fill: "var(--calc-panel-alt)",
          stroke: "var(--calc-line)",
          "stroke-width": 1.2,
        });
        ctx.shape(plotLayer, "rect", {
          x: 440,
          y: by + 21,
          width: bw,
          height: 5,
          rx: 2.5,
          fill: mode === "banach" ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
        });
        ctx.shape(plotLayer, "text", { x: 440, y: by + 15, "font-size": 11, "font-weight": 800, fill: "var(--calc-ink)" }, `|x${s + 1}−x${s}| = ${fmt(diff, 3)}`);
        dCur = nxt;
      }

      lab.moveHandle(seedHandle, toPx(x0), oy);

      ctx.status(
        mode === "banach"
          ? `Contraction factor k=${fmt(k, 2)} < 1 pulls every seed geometrically to unique x* ≈ ${fmt(cx, 3)}!`
          : `Continuous self-map on compact convex [0,1] still guarantees a Schauder fixed point!`,
        "good",
      );
      lab.addReadout(ctx, [
        ["Theorem", mode === "banach" ? `Banach (k=${fmt(k, 2)})` : "Schauder / Brouwer"],
        ["Seed x₀", fmt(x0, 2), "var(--calc-ink-amber)"],
        ["12-Step Orbit x₁₂", fmt(cx, 4), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "banach", label: "Banach Contraction" },
          { value: "schauder", label: "Schauder Convex" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn(`Factor k=${k === 0.62 ? "0.35" : "0.62"}`, () => {
        mode = "banach";
        k = k === 0.62 ? 0.35 : 0.62;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 6.2: Spectral Decomposition of Compact Operators
  function mountSpectralCompactOps(ctx) {
    const lab = K();
    const svg = ctx.svg("Spectral decomposition of compact symmetric integral operator showing eigenvalues clustering at zero", "0 0 640 400");
    ctx.stage.append(svg);

    let decayPower = 2; // 1 (slow 1/n) | 2 (smooth 1/n^2) | 4 (analytic e^{-n})
    let selectedMode = 1; // 1..6

    const layer = ctx.shape(svg, "g", {});

    function eigenVal(n) {
      if (decayPower === 1) return 1 / n;
      if (decayPower === 2) return 1 / (n * n);
      return Math.exp(-0.65 * (n - 1));
    }

    function render() {
      layer.replaceChildren();
      // Left: Eigenvalues λ_n clustering at 0 [32..306]
      ctx.shape(layer, "rect", { x: 32, y: 38, width: 274, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 169, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink)" }, "Spectrum λₙ → 0 (Tap Mode!)");

      for (let n = 1; n <= 6; n++) {
        const lam = eigenVal(n);
        const by = 84 + (n - 1) * 42;
        const bw = clamp(lam * 136, 8, 136);
        const active = n === selectedMode;

        const g = ctx.shape(layer, "g", {
          class: "calc-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Select eigenmode ${n}`,
        });
        ctx.shape(g, "rect", {
          x: 48,
          y: by,
          width: 242,
          height: 36,
          rx: 10,
          fill: active ? "var(--calc-sky-bg)" : "var(--calc-panel-alt)",
          stroke: active ? "var(--calc-ink-blue)" : "var(--calc-line)",
          "stroke-width": active ? 2 : 1.2,
        });
        ctx.shape(g, "rect", {
          x: 88,
          y: by + 9,
          width: bw,
          height: 18,
          rx: 5,
          fill: active ? "var(--calc-ink-blue)" : "var(--calc-ink-teal)",
        });
        ctx.shape(g, "text", { x: 64, y: by + 23, "font-size": 12, "font-weight": 900, fill: active ? "var(--calc-sky-fg)" : "var(--calc-ink)" }, `λ${n}`);
        ctx.shape(g, "text", { x: 236, y: by + 23, "text-anchor": "start", "font-size": 11.5, "font-weight": 800, fill: active ? "var(--calc-sky-fg)" : "var(--calc-ink)" }, fmt(lam, 3));

        const pick = () => { selectedMode = n; ctx.sfx.tone(240 + n * 55, 0.06); render(); };
        g.addEventListener("click", pick);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      }

      // Right: Selected eigenfunction e_n(x) and image T e_n = λ_n e_n [322..608]
      ctx.shape(layer, "rect", { x: 322, y: 38, width: 286, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      const lam = eigenVal(selectedMode);
      ctx.shape(layer, "text", { x: 465, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `Mode e_${selectedMode}(x) & T(e_${selectedMode})`);

      const toRx = (x) => 348 + x * 234;
      const toRy = (y) => 206 - y * 96;
      ctx.shape(layer, "line", { x1: 348, y1: toRy(0), x2: 582, y2: toRy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });

      const ePts = [];
      const tePts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = i / 100;
        const ev = Math.sin(selectedMode * Math.PI * xv);
        ePts.push([toRx(xv), toRy(ev)]);
        tePts.push([toRx(xv), toRy(lam * ev)]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(ePts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: lab.pathFromPoints(tePts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });

      lab.callout(ctx, layer, 465, 332, `T(e_${selectedMode}) = ${fmt(lam, 3)} · e_${selectedMode}`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      ctx.status(`Compact operator shrinks high-frequency mode ${selectedMode} by λ_${selectedMode} = ${fmt(lam, 3)} → 0!`);
      lab.addReadout(ctx, [
        ["Selected Mode n", `e_${selectedMode}(x) = √2 sin(${selectedMode}πx)`],
        ["Eigenvalue λₙ", fmt(lam, 4), "var(--calc-ink-blue)"],
        ["Spectral Decay", decayPower === 1 ? "O(1/n)" : decayPower === 2 ? "O(1/n²)" : "Exponential"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Kink Kernel (1/n)" },
          { value: "2", label: "Green's (1/n²)" },
          { value: "4", label: "Smooth (e⁻ⁿ)" },
        ],
        String(decayPower),
        (v) => { decayPower = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 6.3: Distributions & Tempered Fourier Duals
  function mountDistributionsDuals(ctx) {
    const lab = K();
    const svg = ctx.svg("Schwartz distribution testing delta and delta-prime against smooth bump phi", "0 0 640 400");
    ctx.stage.append(svg);

    let distKey = "delta"; // delta | dprime | pv
    let eps = 0.3;
    let shift = 0.35;

    const phi = (x) => Math.exp(-0.9 * Math.pow(x - shift, 2)) * (1 + 0.4 * Math.sin(1.8 * (x - shift)));
    const dPhi = (x) => {
      const h = 1e-3;
      return (phi(x + h) - phi(x - h)) / (2 * h);
    };

    const toPx = (x) => 320 + x * 88;
    const toPy = (y) => 240 - y * 68;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const shiftHandle = ctx.handle(handleLayer, toPx(shift), toPy(phi(shift)), {
      color: "var(--calc-ink-blue)",
      r: 13,
      hitR: 25,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag smooth test function peak" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 88) * 20) / 20, -1.6, 1.6);
          if (next !== shift) {
            shift = next;
            ctx.sfx.tone(260 + (shift + 1.6) * 65, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(0), x2: 568, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.6 });

      const phiPts = [];
      const kerPts = [];
      let pairing = 0;
      const N = 220;
      const dx = 5.2 / N;
      for (let i = 0; i <= N; i++) {
        const xv = -2.6 + i * dx;
        phiPts.push([toPx(xv), clamp(toPy(phi(xv)), 52, 338)]);
        let kv = 0;
        if (distKey === "delta") {
          kv = Math.exp(-(xv * xv) / (2 * eps * eps)) / (eps * Math.sqrt(2 * Math.PI));
        } else if (distKey === "dprime") {
          kv = (-xv / (eps * eps)) * Math.exp(-(xv * xv) / (2 * eps * eps)) / (eps * Math.sqrt(2 * Math.PI));
        } else {
          kv = xv === 0 ? 0 : (xv / (xv * xv + eps * eps)) * 0.6;
        }
        kerPts.push([toPx(xv), clamp(toPy(kv * 0.45), 52, 338)]);
        if (i < N) {
          const xm = xv + 0.5 * dx;
          let km = 0;
          if (distKey === "delta") km = Math.exp(-(xm * xm) / (2 * eps * eps)) / (eps * Math.sqrt(2 * Math.PI));
          else if (distKey === "dprime") km = (-xm / (eps * eps)) * Math.exp(-(xm * xm) / (2 * eps * eps)) / (eps * Math.sqrt(2 * Math.PI));
          else km = xm / (xm * xm + eps * eps);
          pairing += km * phi(xm) * dx;
        }
      }

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(phiPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(kerPts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 3.2 });

      const exactVal = distKey === "delta" ? phi(0) : distKey === "dprime" ? -dPhi(0) : pairing;
      const dualNote = distKey === "delta" ? "ℱ(δ) = 1 (Flat!)" : distKey === "dprime" ? "ℱ(δ') = iξ" : "ℱ(p.v. 1/x) = −iπ sgn(ξ)";

      lab.callout(ctx, plotLayer, 320, 68, `⟨T_ε, φ⟩ = ${fmt(pairing, 3)}  |  ${dualNote}`, {
        bg: "var(--calc-amber-bg)",
        color: "var(--calc-amber-fg)",
        stroke: "var(--calc-ink-amber)",
        fontSize: 12.5,
      });

      lab.moveHandle(shiftHandle, toPx(shift), toPy(phi(shift)));

      ctx.status(
        distKey === "delta"
          ? `⟨δ, φ⟩ = φ(0) = ${fmt(exactVal, 3)} — its tempered Fourier dual is flat constant 1!`
          : distKey === "dprime"
            ? `⟨δ', φ⟩ = −φ'(0) = ${fmt(exactVal, 3)} — dipole cancels values and measures slope!`
            : `Symmetric cancellation around x=0 keeps Principal Value 1/x finite!`,
      );
      lab.addReadout(ctx, [
        ["Approx ⟨T_ε, φ⟩", fmt(pairing, 3), "var(--calc-ink-amber)"],
        ["Exact Limit ⟨T, φ⟩", fmt(exactVal, 3), "var(--calc-ink-teal)"],
        ["Fourier Dual ℱ(T)", dualNote, "var(--calc-ink-violet)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "delta", label: "Dirac δ" },
          { value: "dprime", label: "Dipole δ'" },
          { value: "pv", label: "p.v. 1/x" },
        ],
        distKey,
        (v) => { distKey = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn(`Width ε=${eps === 0.3 ? "0.10" : "0.30"}`, () => {
        eps = eps === 0.3 ? 0.1 : 0.3;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 6.4: Stationary Phase Oscillatory Integrals
  function mountStationaryPhase(ctx) {
    const lab = K();
    const svg = ctx.svg("Stationary phase oscillatory integrand cos(omega * phi(x)) cancelling everywhere except flat critical point", "0 0 640 400");
    ctx.stage.append(svg);

    let omega = 12;
    let x0 = 0.0;

    // phi(x) = 0.5 * (x - x0)^2 -> stationary point at x0!
    const phi = (x) => 0.5 * Math.pow(x - x0, 2);

    const toPx = (x) => 320 + x * 88;
    const toPy = (y) => 206 - y * 100;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(handleLayer, toPx(x0), toPy(0), {
      color: "var(--calc-ink-teal)",
      r: 13,
      hitR: 25,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag stationary phase point x0" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 88) * 10) / 10, -1.4, 1.4);
          if (next !== x0) {
            x0 = next;
            ctx.sfx.tone(240 + (x0 + 1.4) * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(0), x2: 568, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });

      const pts = [];
      let realInt = 0;
      const N = 280;
      const dx = 5.2 / N;
      for (let i = 0; i <= N; i++) {
        const xv = -2.6 + i * dx;
        const win = Math.exp(-0.25 * xv * xv);
        const yv = win * Math.cos(omega * phi(xv));
        pts.push([toPx(xv), toPy(yv)]);
        if (i < N) {
          const xm = xv + 0.5 * dx;
          realInt += Math.exp(-0.25 * xm * xm) * Math.cos(omega * phi(xm)) * dx;
        }
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 2.6 });
      ctx.shape(plotLayer, "line", { x1: toPx(x0), y1: 60, x2: toPx(x0), y2: 332, stroke: "var(--calc-ink-teal)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      const asympAmp = Math.sqrt((2 * Math.PI) / omega) * Math.cos(Math.PI / 4);
      lab.callout(ctx, plotLayer, 320, 68, `ω = ${omega}: ∫ Re(e^{iωφ}) ≈ ${fmt(realInt, 3)} ~ O(ω⁻¹/²) = ${fmt(asympAmp, 3)}`, {
        bg: "var(--calc-sky-bg)",
        color: "var(--calc-sky-fg)",
        stroke: "var(--calc-ink-blue)",
        fontSize: 12.5,
      });

      lab.moveHandle(cHandle, toPx(x0), toPy(0));

      ctx.status(`Rapid waves cancel everywhere except flat φ'(x₀) = 0, decaying cleanly as 1/√ω!`);
      lab.addReadout(ctx, [
        ["Frequency ω", String(omega), "var(--calc-ink-blue)"],
        ["Stationary x₀", fmt(x0, 1), "var(--calc-ink-teal)"],
        ["Oscillatory ∫ Re", fmt(realInt, 3)],
        ["Asymptotic 1/√ω", fmt(asympAmp, 3), "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "4", label: "ω = 4" },
          { value: "12", label: "ω = 12" },
          { value: "28", label: "ω = 28" },
          { value: "48", label: "ω = 48" },
        ],
        String(omega),
        (v) => { omega = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 6.5: Geometric Measure Perimeter & Coarea Formula
  function mountCoareaPerimeter(ctx) {
    const lab = K();
    const svg = ctx.svg("Coarea formula slicing topographic level contours to integrate gradient norm", "0 0 640 400");
    ctx.stage.append(svg);

    let aspect = 1.4; // ellipse aspect ratio a/b
    let tLevel = 0.45; // contour u(x,y) = exp(-(x^2/a^2 + y^2/b^2)) = tLevel

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, 396 + tLevel * 180, 338, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag contour level t" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 396) / 180) * 20) / 20, 0.15, 0.85);
          if (next !== tLevel) {
            tLevel = next;
            ctx.sfx.tone(240 + tLevel * 200, 0.05);
            render();
          }
        },
      },
    });

    function ellipsePerim(a, b) {
      // Ramanujan approximation (accurate < 0.01%)
      const h = Math.pow((a - b) / Math.max(1e-6, a + b), 2);
      return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    }

    function render() {
      layer.replaceChildren();
      // Left: Nested level sets {u = t} [32..348]
      ctx.shape(layer, "rect", { x: 32, y: 38, width: 316, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 190, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink)" }, "Level Contours {u(x,y) = t}");

      const cx = 190;
      const cy = 208;
      const b0 = 66;
      const a0 = b0 * aspect;

      for (const lv of [0.2, 0.4, 0.6, 0.8]) {
        const radScale = Math.sqrt(-Math.log(lv));
        ctx.shape(layer, "ellipse", {
          cx,
          cy,
          rx: clamp(a0 * radScale * 0.72, 10, 140),
          ry: clamp(b0 * radScale * 0.72, 10, 118),
          fill: "none",
          stroke: "var(--calc-line-strong)",
          "stroke-width": 1.4,
        });
      }

      const selScale = Math.sqrt(-Math.log(tLevel));
      const aCur = selScale * aspect;
      const bCur = selScale;
      const curPerim = ellipsePerim(aCur, bCur);
      ctx.shape(layer, "ellipse", {
        cx,
        cy,
        rx: clamp(a0 * selScale * 0.72, 10, 140),
        ry: clamp(b0 * selScale * 0.72, 10, 118),
        fill: "var(--calc-mint-bg)",
        "fill-opacity": 0.45,
        stroke: "var(--calc-ink-teal)",
        "stroke-width": 3.5,
      });

      // Right: Perimeter P(t) curve vs t in (0, 1) [364..608]
      ctx.shape(layer, "rect", { x: 364, y: 38, width: 244, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 486, y: 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-blue)" }, "∫ ℋ¹({u=t}) dt = ∫ |∇u| dx");

      const toRx = (tv) => 396 + tv * 180;
      const toRy = (pv) => 310 - clamp(pv / 14.0, 0, 1) * 200;
      const pPts = [];
      let totalGrad = 0;
      const M = 60;
      const dt = 0.9 / M;
      for (let i = 0; i <= M; i++) {
        const tv = 0.05 + i * dt;
        const sc = Math.sqrt(-Math.log(tv));
        const pm = ellipsePerim(sc * aspect, sc);
        pPts.push([toRx(tv), toRy(pm)]);
        if (i < M) totalGrad += pm * dt;
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(pPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(layer, "circle", { cx: toRx(tLevel), cy: toRy(curPerim), r: 6, fill: "var(--calc-ink-amber)" });
      ctx.shape(layer, "line", { x1: 396, y1: 338, x2: 576, y2: 338, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.moveHandle(tHandle, toRx(tLevel), 338);

      ctx.status(`Level t=${fmt(tLevel, 2)} loop has perimeter ℋ¹ = ${fmt(curPerim, 2)}; summing all contours equals ∫|∇u|!`);
      lab.addReadout(ctx, [
        ["Level t / Aspect", `t=${fmt(tLevel, 2)}, a/b=${fmt(aspect, 1)}`],
        ["Perimeter ℋ¹({u=t})", fmt(curPerim, 3), "var(--calc-ink-teal)"],
        ["Total ∫ |∇u| dx", fmt(totalGrad, 3), "var(--calc-ink-blue)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1.0", label: "Circle (1:1)" },
          { value: "1.4", label: "Oval (1.4:1)" },
          { value: "1.9", label: "Stretched (1.9:1)" },
        ],
        String(aspect),
        (v) => { aspect = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 6.6: Hardy-Littlewood Maximal Operator
  function mountHardyLittlewoodMaximal(ctx) {
    const lab = K();
    const svg = ctx.svg("Hardy-Littlewood maximal operator averaging |f| over sliding intervals [x-r, x+r]", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 2.0;
    let r = 0.6;

    const f = (t) => 0.25 + 2.2 * Math.exp(-18 * Math.pow(t - 1.5, 2)) + 1.5 * Math.exp(-12 * Math.pow(t - 3.0, 2));
    const toPx = (t) => 76 + (t / 4.5) * 488;
    const toPy = (y) => 322 - (y / 2.8) * 232;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xHandle = ctx.handle(handleLayer, toPx(x), 336, {
      color: "var(--calc-ink-blue)",
      r: 12,
      hitR: 24,
      label: "x",
      attrs: { "aria-label": "Drag ball center x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 76) / 488) * 4.5 * 20) / 20, 0.3, 4.2);
          if (next !== x) {
            x = next;
            ctx.sfx.tone(240 + x * 45, 0.05);
            render();
          }
        },
      },
    });

    const rHandle = ctx.handle(handleLayer, toPx(x + r), toPy(1.0), {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag ball radius r" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((Math.abs(((px - 76) / 488) * 4.5 - x)) * 20) / 20, 0.15, 1.8);
          if (next !== r) {
            r = next;
            ctx.sfx.tone(360 - r * 80, 0.05);
            render();
          }
        },
      },
    });

    function avgOnBall(cx, rad) {
      const m = 40;
      const a = cx - rad;
      const b = cx + rad;
      const dt = (b - a) / m;
      let sum = 0;
      for (let i = 0; i < m; i++) sum += f(a + (i + 0.5) * dt) * dt;
      return safeDiv(sum, 2 * rad, 0);
    }

    function supAvg(cx) {
      let best = 0;
      for (let k = 1; k <= 36; k++) {
        const val = avgOnBall(cx, k * 0.05);
        if (val > best) best = val;
      }
      return best;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const curAvg = avgOnBall(x, r);
      const mfVal = supAvg(x);

      // Ball [x-r, x+r]
      const xL = clamp(toPx(x - r), 62, 578);
      const xR = clamp(toPx(x + r), 62, 578);
      ctx.shape(plotLayer, "rect", {
        x: xL,
        y: toPy(curAvg),
        width: Math.max(4, xR - xL),
        height: toPy(0) - toPy(curAvg),
        fill: "var(--calc-amber-bg)",
        "fill-opacity": 0.65,
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 2,
      });

      const fPts = [];
      const mPts = [];
      for (let i = 0; i <= 110; i++) {
        const tv = (i / 110) * 4.5;
        fPts.push([toPx(tv), toPy(f(tv))]);
        mPts.push([toPx(tv), toPy(supAvg(tv))]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(mPts), fill: "none", stroke: "var(--calc-ink-violet)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.8 });
      ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 564, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });

      lab.callout(ctx, plotLayer, 320, 66, `Ball Avg = ${fmt(curAvg, 3)}  |  Sup (Mf)(x) = ${fmt(mfVal, 3)}`, {
        bg: "var(--calc-violet-bg)",
        color: "var(--calc-violet-fg)",
        stroke: "var(--calc-ink-violet)",
        fontSize: 12.5,
      });

      lab.moveHandle(xHandle, toPx(x), 336);
      lab.moveHandle(rHandle, clamp(toPx(x + r), 64, 576), toPy(curAvg));

      ctx.status(`Slide x and radius r to find the largest local average (Mf)(x) = ${fmt(mfVal, 2)}!`);
      lab.addReadout(ctx, [
        ["Center x / Radius r", `x=${fmt(x, 2)}, r=${fmt(r, 2)}`],
        ["Ball Average", fmt(curAvg, 3), "var(--calc-ink-amber)"],
        ["Maximal (Mf)(x)", fmt(mfVal, 3), "var(--calc-ink-violet)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Probe Spike x=1.5", () => { x = 1.5; r = 0.2; ctx.sfx.win(); render(); }, { className: "calc-btn-teal" }),
      ctx.btn("Wide Ball r=1.2", () => { r = 1.2; ctx.sfx.pop(); render(); }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 6.7: Paley-Wiener Bandlimited Functions
  function mountPaleyWiener(ctx) {
    const lab = K();
    const svg = ctx.svg("Paley-Wiener bandlimited spectrum forcing analytic sinc tails in space", "0 0 640 400");
    ctx.stage.append(svg);

    let omega = 2.0;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const omHandle = ctx.handle(handleLayer, 169 + (omega / 4.0) * 104, 316, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "Ω",
      pulse: true,
      attrs: { "aria-label": "Drag frequency bandwidth Omega" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 169) / 104) * 4.0 * 10) / 10, 0.6, 4.0);
          if (next !== omega) {
            omega = next;
            ctx.sfx.tone(240 + omega * 60, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      // Left: Compact spectrum [-Ω, Ω] [32..306]
      ctx.shape(plotLayer, "rect", { x: 32, y: 38, width: 274, height: 318, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 169, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-amber)" }, `Compact Spectrum [−${fmt(omega, 1)}, ${fmt(omega, 1)}]`);

      const toFx = (xi) => 169 + (xi / 4.5) * 116;
      const bwPx = toFx(omega) - toFx(-omega);
      ctx.shape(plotLayer, "rect", { x: toFx(-omega), y: 146, width: bwPx, height: 170, fill: "var(--calc-amber-bg)", stroke: "var(--calc-ink-amber)", "stroke-width": 2.4 });
      ctx.shape(plotLayer, "line", { x1: 48, y1: 316, x2: 290, y2: 316, stroke: "var(--calc-ink)", "stroke-width": 1.8 });

      // Right: Entire analytic wave f(x) = (Ω/π) sinc(Ω x) [334..608]
      ctx.shape(plotLayer, "rect", { x: 334, y: 38, width: 274, height: 318, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 471, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-teal)" }, "Entire Analytic Signal f(x)");

      const toSx = (x) => 471 + (x / 6.0) * 116;
      const toSy = (y) => 248 - y * 108;
      ctx.shape(plotLayer, "line", { x1: 350, y1: toSy(0), x2: 592, y2: toSy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });

      const sPts = [];
      for (let i = 0; i <= 140; i++) {
        const xv = -6.0 + (i / 140) * 12.0;
        const arg = omega * xv;
        const val = Math.abs(arg) < 1e-4 ? omega / Math.PI : (omega / Math.PI) * (Math.sin(arg) / arg);
        sPts.push([toSx(xv), clamp(toSy(val), 80, 340)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(sPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });

      lab.moveHandle(omHandle, toFx(omega), 316);

      ctx.status(`Bandlimited in frequency ⇒ NEVER compactly supported in space (analytic sinc tails forever)!`);
      lab.addReadout(ctx, [
        ["Bandwidth Ω", fmt(omega, 2), "var(--calc-ink-amber)"],
        ["Main Lobe Width", fmt((2 * Math.PI) / omega, 2), "var(--calc-ink-teal)"],
        ["Regularity", "Entire Exponential Type Ω"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.8", label: "Narrow Ω=0.8" },
          { value: "2.0", label: "Medium Ω=2.0" },
          { value: "3.8", label: "Wide Ω=3.8" },
        ],
        String(omega),
        (v) => { omega = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 6.8: Calderón-Zygmund Singular Integrals (Hilbert Principal Value)
  function mountCalderonZygmund(ctx) {
    const lab = K();
    const svg = ctx.svg("Calderon-Zygmund Hilbert transform principal value cancelling 1/t singularity", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 0.35;
    let x = 0.6;

    // f(y) = exp(-y^2)
    const f = (y) => Math.exp(-y * y);
    const toPx = (t) => 320 + t * 88;
    const toPy = (y) => 224 - y * 44;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xHandle = ctx.handle(handleLayer, toPx(x), 338, {
      color: "var(--calc-ink-teal)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag probe point x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 88) * 10) / 10, -1.6, 1.6);
          if (next !== x) {
            x = next;
            ctx.sfx.tone(260 + (x + 1.6) * 65, 0.05);
            render();
          }
        },
      },
    });

    function hilbertPV(xv, cut) {
      let sum = 0;
      const N = 240;
      const dt = 6.0 / N;
      for (let i = 0; i < N; i++) {
        const t = -3.0 + (i + 0.5) * dt;
        if (Math.abs(t) > cut) {
          sum += (f(xv - t) / t) * dt;
        }
      }
      return sum / Math.PI;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(0), x2: 568, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.6 });

      // Excluded hole (-eps, eps)
      ctx.shape(plotLayer, "rect", {
        x: toPx(-eps),
        y: 66,
        width: Math.max(6, toPx(eps) - toPx(-eps)),
        height: 252,
        fill: "var(--calc-amber-bg)",
        "fill-opacity": 0.45,
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 1.5,
        "stroke-dasharray": "4 3",
      });

      const leftPts = [];
      const rightPts = [];
      for (let i = 0; i <= 100; i++) {
        const tl = -2.6 + (i / 100) * (2.6 - eps);
        leftPts.push([toPx(tl), clamp(toPy(f(x - tl) / tl), 58, 342)]);
        const tr = eps + (i / 100) * (2.6 - eps);
        rightPts.push([toPx(tr), clamp(toPy(f(x - tr) / tr), 58, 342)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(leftPts), fill: "none", stroke: "var(--calc-ink-crimson)", "stroke-width": 3.4 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(rightPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.4 });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 338, x2: 552, y2: 338, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const pv = hilbertPV(x, eps);
      const pvFine = hilbertPV(x, 0.02);
      lab.callout(ctx, plotLayer, 320, 66, `Cutoff ε = ${fmt(eps, 2)}: p.v. (Hf)(x) = ${fmt(pv, 3)} (limit ${fmt(pvFine, 3)})`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(xHandle, toPx(x), 338);

      ctx.status(`Even though 1/|t| ∉ L¹, opposite signs ±t cancel to keep Hilbert transform Hf(${fmt(x, 1)}) = ${fmt(pv, 3)} finite!`, "good");
      lab.addReadout(ctx, [
        ["Probe x / Cutoff ε", `x=${fmt(x, 1)}, ε=${fmt(eps, 2)}`],
        ["Truncated H_ε f(x)", fmt(pv, 4), "var(--calc-ink-blue)"],
        ["Limit PV (Hf)(x)", fmt(pvFine, 4), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.6", label: "ε = 0.60" },
          { value: "0.3", label: "ε = 0.30" },
          { value: "0.08", label: "ε = 0.08" },
        ],
        String(eps),
        (v) => { eps = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  S.registerUnit("calculus", "u6-ms-phd-operators", [
    {
      id: "banach-schauder-fixed-point",
      tier: "ms",
      icon: "🌀",
      title: "Banach & Schauder Fixed Point",
      prompt: "Drag seed x₀ and tune contraction factor k < 1 to watch cobwebs lock onto x*!",
      speech: {
        en: "Start from any seed and watch the contraction map pull cobweb steps geometrically into the fixed point!",
        fr: "Pars de n'importe quel point et regarde la contraction attirer géométriquement l'orbite vers le point fixe !",
        zh: "从任意初值出发，看压缩映射如何把蛛网迭代步步拉向唯一不动点！",
        yue: "由任意初值出發，睇下壓縮映射點樣將蛛網迭代一步步拉向唯一不動點！",
      },
      biggerIdea: {
        summary: "On a complete metric space, any k-contraction (k < 1) guarantees existence, uniqueness, and geometric convergence kⁿ to x*. Schauder extends existence to compact convex sets without needing k < 1!",
        formula: "d(Tx, Ty) ≤ k·d(x, y),  k < 1  ⇒  ∃! x* : Tx* = x*",
        note: "Switch to Schauder Convex to see a non-contractive continuous self-map still hold a fixed point!",
      },
      mount: (ctx) => mountBanachSchauder(K().wrapCtx(ctx)),
    },
    {
      id: "spectral-compact-operators",
      tier: "ms",
      icon: "🎻",
      title: "Compact Operator Spectrum",
      prompt: "Tap eigenmodes e₁..e₆ and switch kernel smoothness to watch eigenvalues λₙ → 0!",
      speech: {
        en: "Tap each vibration mode and see how compact integral operators shrink higher modes smoothly toward zero!",
        fr: "Touche chaque mode propre pour voir l'opérateur compact écraser les hautes fréquences vers zéro !",
        zh: "点选不同特征模态，观察紧算子如何按核函数光滑度把特征值迅速压向零！",
        yue: "點選唔同特徵模態，觀察緊算子點樣按核函數光滑度將特徵值迅速壓向零！",
      },
      biggerIdea: {
        summary: "Unlike infinite-dimensional identity operators, compact symmetric operators have discrete eigenvalues accumulating ONLY at 0—allowing infinite matrices to be diagonalized into orthogonal modes!",
        formula: "Tf = Σ_{n=1}^∞ λₙ ⟨f, eₙ⟩ eₙ,   lim_{n→∞} λₙ = 0",
        note: "Compare Kink (1/n), Green's function (1/n²), and Smooth kernel (e⁻ⁿ) decay!",
      },
      mount: (ctx) => mountSpectralCompactOps(K().wrapCtx(ctx)),
    },
    {
      id: "distributions-tempered-duals",
      tier: "ms",
      icon: "⚡",
      title: "Distributions & Tempered Duals",
      prompt: "Shrink width ε and drag test function φ to evaluate ⟨δ, φ⟩ = φ(0) and ⟨δ', φ⟩ = −φ'(0)!",
      speech: {
        en: "Slide a smooth test curve over Dirac spikes and dipoles to measure values and slopes by duality!",
        fr: "Fais glisser la fonction test sur le Dirac et le dipôle pour lire valeurs et dérivées par dualité !",
        zh: "拖动光滑测试函数经过狄拉克尖峰和偶极子，通过积分对偶读取函数值与斜率！",
        yue: "拖動平滑測試函數經過狄拉克尖峰同偶極子，透過積分對偶讀出函數值同斜率！",
      },
      biggerIdea: {
        summary: "Generalized functions live as linear functionals on smooth Schwartz test functions φ: differentiation transfers onto φ via ⟨T', φ⟩ = −⟨T, φ'⟩, and Fourier duality links spikes to flat waves!",
        formula: "⟨δ', φ⟩ = −φ'(0),   ℱ(δ) = 1,   ℱ(δ') = iξ",
        note: "Tap Width ε = 0.10 to watch the Gaussian spike sharpen toward exact evaluation!",
      },
      mount: (ctx) => mountDistributionsDuals(K().wrapCtx(ctx)),
    },
    {
      id: "stationary-phase-integrals",
      tier: "ms",
      icon: "〰️",
      title: "Stationary Phase Oscillations",
      prompt: "Crank frequency ω high on ∫ e^{iωφ(x)}dx — rapid waves cancel except where φ'(x₀) = 0!",
      speech: {
        en: "Turn frequency omega up and watch positive and negative ripples cancel everywhere except the flat center!",
        fr: "Monte la fréquence oméga et regarde les oscillations s'annuler partout sauf au point stationnaire !",
        zh: "调高频率 ω，看正负震荡波在斜率非零处互相抵消，只留下驻点附近的贡献！",
        yue: "調高頻率 ω，睇下正負震盪波喺斜率非零處互相抵銷，只留低駐點附近嘅貢獻！",
      },
      biggerIdea: {
        summary: "At high frequency ω, rapid sign flips cancel away from critical points φ'(x₀) = 0, leaving an O(ω⁻¹/²) wave packet centered at the stationary phase point.",
        formula: "∫ e^{iωφ(x)} dx ~ √(2π / (ω|φ''(x₀)|)) e^{iωφ(x₀) ± iπ/4}",
        note: "Drag x₀ or step ω from 4 to 48 to watch the surviving central lobe narrow!",
      },
      mount: (ctx) => mountStationaryPhase(K().wrapCtx(ctx)),
    },
    {
      id: "coarea-geometric-perimeter",
      tier: "phd",
      icon: "🗺️",
      title: "Coarea Formula & Perimeter",
      prompt: "Drag level contour t and eccentricity to verify ∫ ℋ¹({u=t}) dt = ∫ |∇u| dx!",
      speech: {
        en: "Slide through topographic contour rings and add up their perimeters to recover total gradient mass!",
        fr: "Parcours les courbes de niveau et somme leurs périmètres pour retrouver l'intégrale du gradient !",
        zh: "拖动等高线高度 t，把每一层闭合轮廓的周长积分起来就等于总梯度积分！",
        yue: "拖動等高線高度 t，將每一層閉合輪廓嘅周長積分起來就等於總梯度積分！",
      },
      biggerIdea: {
        summary: "Federer's coarea formula generalizes Fubini to curved level sets: slicing by height t and integrating Hausdorff perimeter ℋ^{n−1}({u = t}) equals ∫ |∇u| dx!",
        formula: "∫_Ω |∇u| dx = ∫_ℝ ℋ^{n−1}({u = t}) dt",
        note: "Stretch the oval aspect ratio and watch both perimeter and ∫ |∇u| scale together!",
      },
      mount: (ctx) => mountCoareaPerimeter(K().wrapCtx(ctx)),
    },
    {
      id: "hardy-littlewood-maximal",
      tier: "phd",
      icon: "📡",
      title: "Hardy-Littlewood Maximal Op",
      prompt: "Drag center x and radius r over sharp spikes to find the supremum average (Mf)(x)!",
      speech: {
        en: "Slide the averaging window and stretch its radius to hunt for the highest local density around x!",
        fr: "Déplace le centre et ajuste le rayon de la boule pour trouver la plus grande moyenne locale !",
        zh: "拖动窗口中心 x 和半径 r 扫过尖峰，找出局部平均值的上确界算子 (Mf)(x)！",
        yue: "拖動視窗中心 x 同半徑 r 掃過尖峰，搵出局部平均值嘅上確界算子 (Mf)(x)！",
      },
      biggerIdea: {
        summary: "The maximal function (Mf)(x) takes the worst-case average over all balls centered at x. Even though it isn't in L¹ for nonzero f, Vitali covering bounds its level sets by weak-(1,1)!",
        formula: "(Mf)(x) = sup_{r>0} (1/2r) ∫_{x−r}^{x+r} |f(y)| dy",
        note: "Tap Probe Spike to shrink r onto the spike and touch the dashed maximal envelope!",
      },
      mount: (ctx) => mountHardyLittlewoodMaximal(K().wrapCtx(ctx)),
    },
    {
      id: "paley-wiener-bandlimited",
      tier: "phd",
      icon: "📻",
      title: "Paley-Wiener Bandlimited",
      prompt: "Drag frequency bandwidth Ω and inspect the analytic sinc-envelope tails in space!",
      speech: {
        en: "Widen or narrow the frequency band limit and watch how analytic space waves ring forever!",
        fr: "Élergis ou rétrécis la bande spectrale pour voir les ondes analytiques osciller à l'infini en espace !",
        zh: "拖动频带上限 Ω，看紧支集频谱如何迫使空间波形变成解析延拓的 sinc 长尾！",
        yue: "拖動頻帶上限 Ω，睇下緊支集頻譜點樣迫使空間波形變成解析延拓嘅 sinc 長尾！",
      },
      biggerIdea: {
        summary: "By the Paley-Wiener theorem, a function has compactly supported spectrum [−Ω, Ω] if and only if it extends to an entire analytic function of exponential type Ω in ℂ!",
        formula: "supp(f̂) ⊂ [−Ω, Ω]  ⇔  |f(z)| ≤ C e^{Ω|Im z|}",
        note: "That means NO nonzero bandlimited audio or radio pulse can ever vanish outside a finite time interval!",
      },
      mount: (ctx) => mountPaleyWiener(K().wrapCtx(ctx)),
    },
    {
      id: "calderon-zygmund-singular",
      tier: "phd",
      icon: "☯️",
      title: "Calderón-Zygmund Hilbert PV",
      prompt: "Shrink cutoff ε → 0 around the 1/t singularity to watch odd sides cancel into a finite PV!",
      speech: {
        en: "Shrink the exclusion gap around the 1/t blowup and watch opposite sides cancel into a finite principal value!",
        fr: "Rétrécis l'écart symétrique autour du pôle 1/t pour voir les deux côtés s'annuler en valeur principale !",
        zh: "把奇点两侧的对称挖空半径 ε 不断缩小时，正负无穷彼此抵消留下有限的主值积分！",
        yue: "將奇點兩邊對稱挖空半徑 ε 縮細，正負無窮互相抵銷留低有限嘅主值積分！",
      },
      biggerIdea: {
        summary: "The Hilbert kernel 1/t blows up too sharply to be integrable in L¹, yet its odd symmetry (−t vs +t) produces exact cancellation on smooth functions and boundedness on all Lᵖ (1 < p < ∞)!",
        formula: "(Hf)(x) = lim_{ε→0⁺} (1/π) ∫_{|t|>ε} f(x − t)/t dt",
        note: "Drag x to 0 (symmetric Gaussian) and watch odd cancellation drop Hf(0) straight to 0!",
      },
      mount: (ctx) => mountCalderonZygmund(K().wrapCtx(ctx)),
    },
  ]);
})();
