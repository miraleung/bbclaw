/* Unit 6 (Master's): FTA, Finite Fields, Galois Solvability, Sylow, Gröbner & Characters — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  // 1. MS: Fundamental Theorem of Algebra Root Dragger (existing)
  function mountFtaArgand(ctx) {
    const H = helpers();
    const svg = ctx.svg("Fundamental Theorem of Algebra complex conjugate root dragger", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = 0.5;
    let beta = 1.5;
    let r3 = -1.5;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ax = 175, ay = 200, as = 44;
    const toC = (re, im) => [ax + re * as, ay - im * as];
    const rx0 = 469, ry0 = 220, rsx = 38, rsy = 16;

    const zHandle = ctx.handle(handleLayer, ...toC(alpha, beta), {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag complex root z in Argand plane" },
      onDrag: {
        onMove: (px, py) => {
          alpha = clamp(Math.round(((px - ax) / as) * 4) / 4, -2.5, 2.5);
          beta = clamp(Math.round(((ay - py) / as) * 4) / 4, 0, 2.5);
          ctx.sfx.tone(240 + beta * 90, 0.05);
          render();
        },
      },
    });

    const rHandle = ctx.handle(handleLayer, ...toC(r3, 0), {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "r₃",
      attrs: { "aria-label": "Drag real root r3" },
      onDrag: {
        onMove: (px) => {
          r3 = clamp(Math.round(((px - ax) / as) * 4) / 4, -2.5, 2.5);
          ctx.sfx.tone(260 + (r3 + 2.5) * 40, 0.05);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      ctx.shape(bgLayer, "rect", { x: 40, y: 54, width: 270, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(bgLayer, "line", { x1: 52, y1: ay, x2: 298, y2: ay, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: ax, y1: 68, x2: ax, y2: 332, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "text", { x: 175, y: 76, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Complex Root Plane (ℂ)");

      const [zx, zy] = toC(alpha, beta);
      const [zbx, zby] = toC(alpha, -beta);
      ctx.shape(curveLayer, "line", { x1: zx, y1: zy, x2: zbx, y2: zby, stroke: "#6d28d9", "stroke-dasharray": "4 4", opacity: 0.6 });
      ctx.shape(curveLayer, "circle", { cx: zbx, cy: zby, r: 9, fill: "#6d28d9", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(curveLayer, "text", { x: zbx + 14, y: zby + 4, "font-size": 12, "font-weight": 800, fill: "var(--alg-ink-violet)" }, "z̄");

      H.moveHandle(zHandle, zx, zy);
      H.moveHandle(rHandle, toC(r3, 0)[0], ay);

      ctx.shape(bgLayer, "rect", { x: 330, y: 54, width: 272, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(bgLayer, "line", { x1: 344, y1: ry0, x2: 590, y2: ry0, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: rx0, y1: 68, x2: rx0, y2: 332, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "text", { x: 466, y: 76, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Real Cubic P(x)");

      const pts = [];
      for (let x = -3.1; x <= 3.1; x += 0.08) {
        const y = (x - r3) * ((x - alpha) * (x - alpha) + beta * beta);
        if (y >= -6.8 && y <= 9.2) pts.push([rx0 + x * rsx, ry0 - y * rsy]);
      }
      ctx.shape(curveLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.8 });

      const c2 = -(r3 + 2 * alpha);
      const c1 = alpha * alpha + beta * beta + 2 * alpha * r3;
      const c0 = -r3 * (alpha * alpha + beta * beta);

      ctx.status(beta === 0 ? `β = 0 → All 3 roots are real! Curve touches x-axis at x = ${fmt(alpha, 2)}!` : `Complex conjugate roots ${fmt(alpha, 2)} ± ${fmt(beta, 2)}i keep P(x) strictly real!`);
      H.addReadout(ctx, [
        ["Conjugate Pair", `${fmt(alpha, 2)} ± ${fmt(beta, 2)}i`, "var(--alg-ink-violet)"],
        ["Real Root r₃", fmt(r3, 2), "var(--alg-ink-teal)"],
        ["P(x) Coeffs", `x³ + (${fmt(c2, 1)})x² + (${fmt(c1, 1)})x + (${fmt(c0, 1)})`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Drop β → 0 (All Real)", () => { beta = 0; ctx.sfx.chime(); render(); }, { className: "alg-btn-violet" }),
      ctx.btn("Lift Complex Pair", () => { beta = 1.5; ctx.sfx.pop(); render(); }, { className: "alg-btn-mint" }),
    ]);

    render();
  }

  // 2. MS: Finite Field GF(p) Arithmetic Wheel (existing)
  function mountFiniteFieldGfp(ctx) {
    const H = helpers();
    const svg = ctx.svg("Finite field GF(p) clock wheel inverses", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 7;
    let chosen = 3;

    const ringLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const nodeLayer = ctx.shape(svg, "g", {});

    const cx = 320, cy = 200, R = 136;

    function modInv(a, mod) {
      if (a % mod === 0) return null;
      for (let x = 1; x < mod; x++) if ((a * x) % mod === 1) return x;
      return null;
    }

    function render() {
      ringLayer.replaceChildren();
      nodeLayer.replaceChildren();

      ctx.shape(ringLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--line-strong)", "stroke-width": 2 });
      const addInv = (p - chosen) % p;
      const mulInv = modInv(chosen, p);

      const pos = (i) => {
        const ang = (i / p) * Math.PI * 2 - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      };

      const [xA, yA] = pos(chosen);
      const [xAdd, yAdd] = pos(addInv);
      ctx.shape(ringLayer, "line", { x1: xA, y1: yA, x2: xAdd, y2: yAdd, stroke: "#0284c7", "stroke-width": 3, "stroke-dasharray": "6 4" });
      if (mulInv !== null) {
        const [xMul, yMul] = pos(mulInv);
        ctx.shape(ringLayer, "line", { x1: xA, y1: yA, x2: xMul, y2: yMul, stroke: "#0f6e56", "stroke-width": 3.5 });
      }

      for (let i = 0; i < p; i++) {
        const [nx, ny] = pos(i);
        const isSel = i === chosen;
        const isAdd = i === addInv && i !== chosen;
        const isMul = i === mulInv && i !== chosen;
        const fill = isSel ? "#9a3e06" : isMul ? "#0b5d48" : isAdd ? "#035c8d" : "var(--surface-lowest)";
        const ink = isSel || isMul || isAdd ? "#ffffff" : "var(--ink)";

        const g = ctx.shape(nodeLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Select element ${i} mod ${p}` });
        ctx.shape(g, "circle", { cx: nx, cy: ny, r: 21, fill, stroke: isSel ? "#78350f" : "var(--line-strong)", "stroke-width": isSel ? 3 : 2 });
        ctx.shape(g, "text", { x: nx, y: ny + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: ink, "pointer-events": "none" }, i);
        g.addEventListener("click", () => { chosen = i; ctx.sfx.tone(240 + i * 35, 0.08); render(); });
      }

      const pows = [];
      if (chosen !== 0) {
        let cur = chosen % p;
        for (let k = 0; k < p - 1; k++) {
          pows.push(cur);
          if (cur === 1) break;
          cur = (cur * chosen) % p;
        }
      }

      ctx.shape(ringLayer, "text", { x: cx, y: cy - 8, "text-anchor": "middle", "font-size": 18, "font-weight": 900 }, `GF(${p})`);
      ctx.shape(ringLayer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-teal)" }, mulInv !== null ? `${chosen}·${mulInv} ≡ 1` : "0 has no ×⁻¹");

      ctx.status(`In GF(${p}), tap any number! ${chosen} + ${addInv} ≡ 0, and ${mulInv !== null ? `${chosen} × ${mulInv} ≡ 1` : "0 has no ×-inverse"}`);
      H.addReadout(ctx, [
        ["Field", `𝔽_${p} = ℤ/${p}ℤ`],
        ["Additive Inverse (−a)", String(addInv), "var(--alg-ink-blue)"],
        ["Mult. Inverse (a⁻¹)", mulInv !== null ? String(mulInv) : "None (0)", "var(--alg-ink-teal)"],
        ["Power Cycle", pows.length ? pows.join(" → ") : "0"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "5", label: "GF(5)" }, { value: "7", label: "GF(7)" }, { value: "11", label: "GF(11)" }], String(p), (v) => {
        p = Number(v);
        chosen = chosen % p;
        render();
      }),
    ]);

    render();
  }

  // 3. MS: Galois Solvability by Radicals (Derived Series S3, S4, S5)
  function mountGaloisRadicalSolvability(ctx) {
    const H = helpers();
    const svg = ctx.svg("Derived commutator chain for S3, S4, and S5", "0 0 640 400");
    ctx.stage.append(svg);

    const groups = {
      S3: {
        name: "S₃ (Cubic)",
        solvable: true,
        chain: [
          { label: "S₃", order: 6, quot: "—", note: "All 6 permutations of 3 roots" },
          { label: "A₃ ≅ ℤ₃", order: 3, quot: "ℤ₂ (√Δ)", note: "Take cube root after square root!" },
          { label: "{e}", order: 1, quot: "ℤ₃ (∛)", note: "Reached identity {e} → SOLVABLE!" },
        ],
      },
      S4: {
        name: "S₄ (Quartic)",
        solvable: true,
        chain: [
          { label: "S₄", order: 24, quot: "—", note: "24 symmetries of 4 roots" },
          { label: "A₄", order: 12, quot: "ℤ₂", note: "Square root step" },
          { label: "V₄ ≅ ℤ₂×ℤ₂", order: 4, quot: "ℤ₃", note: "Cubic resolvent step" },
          { label: "{e}", order: 1, quot: "ℤ₂ × ℤ₂", note: "Reached {e} → SOLVABLE!" },
        ],
      },
      S5: {
        name: "S₅ (Quintic)",
        solvable: false,
        chain: [
          { label: "S₅", order: 120, quot: "—", note: "120 symmetries of 5 roots" },
          { label: "A₅ (Simple!)", order: 60, quot: "ℤ₂", note: "Even permutations (60)" },
          { label: "[A₅, A₅] = A₅", order: 60, quot: "{1} STUCK!", note: "A₅ is simple & non-abelian — never shrinks!" },
        ],
      },
    };

    let grpKey = "S5";
    let stepIdx = 0;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      const g = groups[grpKey];
      stepIdx = clamp(stepIdx, 0, g.chain.length - 1);

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, `Derived Series G ▷ [G,G] ▷ … for ${g.name}`);

      const count = g.chain.length;
      const boxW = 360;
      const boxH = 52;
      const startY = 82;
      const gapY = 20;

      for (let i = 0; i <= stepIdx; i++) {
        const node = g.chain[i];
        const y = startY + i * (boxH + gapY);
        const isLast = i === g.chain.length - 1;
        const bg = isLast ? (g.solvable ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)") : "var(--alg-sky-bg)";
        const fg = isLast ? (g.solvable ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)") : "var(--alg-sky-fg)";
        const stroke = isLast ? (g.solvable ? "#15803d" : "#dc5434") : "#0284c7";

        const btnG = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Derived step ${node.label}` });
        ctx.shape(btnG, "rect", { x: 84, y, width: boxW, height: boxH, rx: 14, fill: bg, stroke, "stroke-width": 2.4 });
        ctx.shape(btnG, "text", { x: 264, y: y + 23, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: fg, "pointer-events": "none" }, `${node.label}   (|G| = ${node.order})`);
        ctx.shape(btnG, "text", { x: 264, y: y + 42, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: fg, "pointer-events": "none" }, node.note);
        btnG.addEventListener("click", () => {
          stepIdx = (stepIdx + 1) % g.chain.length;
          ctx.sfx.whoosh();
          render();
        });

        if (i > 0) {
          ctx.shape(sceneLayer, "text", { x: 520, y: y + 26, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink-violet)" }, `Quotient: ${node.quot}`);
          ctx.shape(sceneLayer, "line", { x1: 264, y1: y - gapY + 2, x2: 264, y2: y - 2, stroke: "var(--alg-ink)", "stroke-width": 2.4 });
        }
      }

      const cur = g.chain[stepIdx];
      ctx.status(stepIdx === g.chain.length - 1 ? cur.note : "Tap the commutator box or Step Commutator [G, G] to descend the normal tower!");
      H.addReadout(ctx, [
        ["Galois Group", g.name],
        ["Current Layer", `${cur.label} (order ${cur.order})`],
        ["Radical Solvable?", g.solvable ? "Yes (hits {e})" : "No! (A₅ simple)", g.solvable ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "S3", label: "S₃ (deg 3)" }, { value: "S4", label: "S₄ (deg 4)" }, { value: "S5", label: "S₅ (deg 5)" }], grpKey, (v) => {
        grpKey = v;
        stepIdx = 0;
        render();
      }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("⬇ Take Commutator [G, G]", () => {
        const g = groups[grpKey];
        stepIdx = Math.min(g.chain.length - 1, stepIdx + 1);
        if (stepIdx === g.chain.length - 1) g.solvable ? ctx.sfx.win() : ctx.sfx.boing();
        else ctx.sfx.chime();
        render();
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 4. MS: Sylow Subgroups & Group Action Orbits
  function mountSylowSubgroupsOrbits(ctx) {
    const H = helpers();
    const svg = ctx.svg("Sylow theorem divisor constraints and orbit conjugation", "0 0 640 400");
    ctx.stage.append(svg);

    const cases = [
      { id: "15", n: 15, desc: "3 × 5", p: 5, m: 3, nOptions: [1], chosenN: 1, forceSimple: false },
      { id: "12", n: 12, desc: "2² × 3", p: 3, m: 4, nOptions: [1, 4], chosenN: 4, forceSimple: false },
      { id: "21", n: 21, desc: "3 × 7", p: 7, m: 3, nOptions: [1], chosenN: 1, forceSimple: false },
      { id: "60", n: 60, desc: "2² × 3 × 5", p: 5, m: 12, nOptions: [1, 6], chosenN: 6, forceSimple: true },
    ];

    let caseId = "12";
    let conjIdx = 0;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      const c = cases.find((x) => x.id === caseId) || cases[1];
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, `|G| = ${c.n} = ${c.desc}   ·   Sylow ${c.p}-Subgroups (n_${c.p})`);

      // Draw n_p conjugate Sylow p-subgroups arranged around an orbit circle
      const count = c.chosenN;
      const cx = 200, cy = 206, R = count === 1 ? 0 : 94;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
        const sx = cx + R * Math.cos(ang);
        const sy = cy + R * Math.sin(ang);
        const isSel = i === conjIdx % count;

        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Inspect Sylow subgroup P${i + 1}` });
        ctx.shape(g, "circle", { cx: sx, cy: sy, r: count === 1 ? 48 : 28, fill: isSel ? "#0b5d48" : "var(--alg-sky-bg)", stroke: isSel ? "#d97706" : "#0284c7", "stroke-width": isSel ? 3 : 2 });
        ctx.shape(g, "text", { x: sx, y: sy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: isSel ? "#fff" : "var(--alg-sky-fg)", "pointer-events": "none" }, `P_${i + 1}`);
        g.addEventListener("click", () => { conjIdx = i; ctx.sfx.whoosh(); render(); });
      }

      if (count > 1) {
        ctx.shape(sceneLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "#d97706", "stroke-width": 1.8, "stroke-dasharray": "5 4", opacity: 0.6 });
        ctx.shape(sceneLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink-amber)" }, "Orbit by gPg⁻¹");
      }

      // Right Sylow arithmetic rules panel
      ctx.shape(sceneLayer, "rect", { x: 356, y: 84, width: 236, height: 262, rx: 16, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 474, y: 116, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, "Sylow Constraints");
      ctx.shape(sceneLayer, "text", { x: 474, y: 152, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-blue)" }, `1) n_${c.p} ≡ 1 (mod ${c.p})`);
      ctx.shape(sceneLayer, "text", { x: 474, y: 182, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-violet)" }, `2) n_${c.p} divides m = ${c.m}`);
      ctx.shape(sceneLayer, "text", { x: 474, y: 218, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `Allowed n_${c.p} ∈ {${c.nOptions.join(", ")}}`);
      ctx.shape(sceneLayer, "text", { x: 474, y: 260, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: c.chosenN === 1 ? "var(--alg-ink-green)" : "var(--alg-ink-amber)" }, c.chosenN === 1 ? `n_${c.p} = 1 ⇒ NORMAL Subgroup!` : `Orbit size ${c.chosenN} = |G : N_G(P)|`);
      ctx.shape(sceneLayer, "text", { x: 474, y: 294, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--alg-muted)" }, c.chosenN === 1 ? "So G cannot be simple!" : "All Pᵢ are conjugate (gPg⁻¹)");

      ctx.status(c.chosenN === 1 ? `🌟 Only n_${c.p} = 1 satisfies both rules — forcing a Normal Sylow subgroup!` : `Conjugation acts transitively on all ${c.chosenN} Sylow ${c.p}-subgroups!`);
      H.addReadout(ctx, [
        ["Order |G|", `${c.n} = ${c.desc}`],
        [`Sylow Count n_${c.p}`, `${c.chosenN} (≡ 1 mod ${c.p}, divides ${c.m})`, "var(--alg-ink-teal)"],
        ["Normal?", c.chosenN === 1 ? "Yes (Unique!)" : "No (Conjugate Orbit)", c.chosenN === 1 ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "12", label: "|G|=12" },
          { value: "15", label: "|G|=15" },
          { value: "21", label: "|G|=21" },
          { value: "60", label: "|G|=60 (A₅)" },
        ],
        caseId,
        (v) => { caseId = v; conjIdx = 0; render(); },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Toggle Allowed n_p", () => {
        const c = cases.find((x) => x.id === caseId);
        if (c && c.nOptions.length > 1) {
          c.chosenN = c.chosenN === c.nOptions[0] ? c.nOptions[1] : c.nOptions[0];
          ctx.sfx.chime();
          render();
        }
      }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 5. MS: Gröbner Basis & Lex Elimination (x^2 + y^2 = R^2 and x*y = c)
  function mountGrobnerBasisElimination(ctx) {
    G.create(ctx, {
      ariaLabel: "Grobner basis lex elimination of circle and hyperbola",
      domain: [-4, 4],
      range: [-4, 4],
      params: { R: 2.5, c: 2.0 },
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        { id: "cPt", x: 1.4, y: 2.0 / 1.4, label: "c", color: "#6d28d9", pulse: true, step: 0.25 },
      ],
      fns: [
        { color: "#0f6e56", strokeWidth: 3, fn: (x, st) => (Math.abs(x) <= st.params.R ? Math.sqrt(Math.max(0, st.params.R * st.params.R - x * x)) : NaN) },
        { color: "#0f6e56", strokeWidth: 3, fn: (x, st) => (Math.abs(x) <= st.params.R ? -Math.sqrt(Math.max(0, st.params.R * st.params.R - x * x)) : NaN) },
        {
          color: "#6d28d9",
          strokeWidth: 2.8,
          detectAsymptotes: true,
          fn: (x, st) => {
            const c = st.handles.cPt.x * st.handles.cPt.y;
            return Math.abs(x) < 0.08 ? NaN : c / x;
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const R = state.params.R;
        const c = state.handles.cPt.x * state.handles.cPt.y;
        const disc = R * R * R * R - 4 * c * c;
        if (disc >= 0) {
          const sq = Math.sqrt(disc);
          for (const x2 of [(R * R + sq) / 2, (R * R - sq) / 2]) {
            if (x2 <= 1e-6) continue;
            const xv = Math.sqrt(x2);
            for (const x of [xv, -xv]) {
              const y = c / x;
              const sx = map.toSvgX(x);
              const sy = map.toSvgY(y);
              C.svgEl(ctx, overlayLayer, "line", { x1: sx, y1: sy, x2: sx, y2: map.toSvgY(0), stroke: "#d97706", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
              C.svgEl(ctx, overlayLayer, "circle", { cx: sx, cy: sy, r: 5.5, fill: "#d97706", stroke: "#fff", "stroke-width": 1.8 });
            }
          }
        }
      },
      onEval: (st) => {
        const R = st.params.R;
        const c = st.handles.cPt.x * st.handles.cPt.y;
        const disc = R * R * R * R - 4 * c * c;
        const count = disc > 1e-3 ? 4 : Math.abs(disc) <= 1e-3 ? 2 : 0;
        return {
          status: `Lex Gröbner eliminates y → univariate x⁴ − ${fmt(R * R, 2)}x² + ${fmt(c * c, 2)} = 0 (${count} real roots)!`,
          tone: count > 0 ? "good" : "warn",
          readout: [
            ["System", `x²+y²=${fmt(R * R, 1)}, xy=${fmt(c, 2)}`],
            ["Eliminated Poly", `x⁴ − ${fmt(R * R, 1)}x² + ${fmt(c * c, 2)}`],
            ["Real Intersections", String(count), count > 0 ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
          ],
        };
      },
      controls: [
        {
          type: "chips",
          options: [
            { value: "2.0", label: "R = 2.0" },
            { value: "2.5", label: "R = 2.5" },
            { value: "3.2", label: "R = 3.2" },
          ],
          get: (st) => fmt(st.params.R, 1),
          onChange: (v, st) => { st.params.R = Number(v); },
        },
        {
          type: "button",
          label: "Tangent (R² = 2|c|)",
          opts: { className: "alg-btn-amber" },
          onClick: (st) => {
            const val = st.params.R / Math.SQRT2;
            st.handles.cPt = { x: val, y: val };
          },
        },
      ],
    });
  }

  // 6. MS: Group Representation Characters & Orthogonality
  function mountRepresentationCharacters(ctx) {
    const H = helpers();
    const svg = ctx.svg("Character table and orthogonality decomposition for S3", "0 0 640 400");
    ctx.stage.append(svg);

    // S_3 conjugacy classes: {e} (size 1), {(12),(13),(23)} (size 3), {(123),(132)} (size 2)
    const sizes = [1, 3, 2];
    const irreps = [
      { name: "χ₁ (Trivial)", vals: [1, 1, 1], color: "var(--alg-ink-teal)" },
      { name: "χ₂ (Sign)", vals: [1, -1, 1], color: "var(--alg-ink-blue)" },
      { name: "χ₃ (2D Std)", vals: [2, 0, -1], color: "var(--alg-ink-violet)" },
    ];
    let mults = [1, 0, 1]; // reducible rep: m1*χ1 + m2*χ2 + m3*χ3

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function innerProd(a, b) {
      let sum = 0;
      for (let i = 0; i < 3; i++) sum += sizes[i] * a[i] * b[i];
      return sum / 6;
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--alg-ink)" }, "Character Table of S₃  (Classes: 1·e, 3·(12), 2·(123))");

      const cols = [210, 326, 442, 548];
      const headers = ["1·{e}", "3·(12)", "2·(123)", "⟨χ, χᵢ⟩"];
      headers.forEach((h, i) => {
        ctx.shape(sceneLayer, "text", { x: cols[i], y: 86, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-muted)" }, h);
      });

      const chi = [0, 1, 2].map((c) => mults[0] * irreps[0].vals[c] + mults[1] * irreps[1].vals[c] + mults[2] * irreps[2].vals[c]);

      irreps.forEach((ir, r) => {
        const y = 104 + r * 52;
        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Add or cycle ${ir.name} multiplicity` });
        ctx.shape(g, "rect", { x: 42, y, width: 132, height: 40, rx: 10, fill: "var(--alg-panel-alt)", stroke: ir.color, "stroke-width": 2 });
        ctx.shape(g, "text", { x: 108, y: y + 25, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: ir.color, "pointer-events": "none" }, `${ir.name} ×${mults[r]}`);
        g.addEventListener("click", () => { mults[r] = (mults[r] + 1) % 3; ctx.sfx.pop(); render(); });

        ir.vals.forEach((v, c) => {
          ctx.shape(sceneLayer, "text", { x: cols[c], y: y + 25, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--alg-ink)" }, String(v));
        });
        const ip = innerProd(chi, ir.vals);
        ctx.shape(sceneLayer, "text", { x: cols[3], y: y + 25, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: ir.color }, String(ip));
      });

      // Combined character row
      ctx.shape(sceneLayer, "line", { x1: 42, y1: 270, x2: 592, y2: 270, stroke: "var(--alg-line-strong)", "stroke-width": 2 });
      ctx.shape(sceneLayer, "rect", { x: 42, y: 286, width: 550, height: 48, rx: 12, fill: "var(--alg-mint-bg)", stroke: "#0f6e56", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: 108, y: 315, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--alg-mint-fg)" }, "Built χ");
      chi.forEach((v, c) => {
        ctx.shape(sceneLayer, "text", { x: cols[c], y: 316, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--alg-mint-fg)" }, String(v));
      });
      const normSq = innerProd(chi, chi);
      ctx.shape(sceneLayer, "text", { x: cols[3], y: 316, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `‖χ‖²=${normSq}`);

      ctx.status(`Schur Orthogonality extracts exact multiplicities (${mults.join(", ")}) with ‖χ‖² = Σ mᵢ² = ${normSq}!`);
      H.addReadout(ctx, [
        ["Character χ", `[${chi.join(", ")}]`],
        ["Multiplicities", `(${mults[0]}χ₁ + ${mults[1]}χ₂ + ${mults[2]}χ₃)`, "var(--alg-ink-teal)"],
        ["Irreducible?", normSq === 1 ? "Yes! (‖χ‖² = 1)" : `No (‖χ‖² = ${normSq})`, normSq === 1 ? "var(--alg-ink-green)" : "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Regular Rep (1, 1, 2)", () => { mults = [1, 1, 2]; ctx.sfx.chime(); render(); }, { className: "alg-btn-amber" }),
      ctx.btn("Pure Irrep χ₃", () => { mults = [0, 0, 1]; ctx.sfx.win(); render(); }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 7. MS: Smith Normal Form over Z
  function mountModuleSmithNormalForm(ctx) {
    const H = helpers();
    const svg = ctx.svg("Smith normal form integer matrix diagonalization", "0 0 640 400");
    ctx.stage.append(svg);

    let M = [[2, 4], [6, 18]];
    let steps = 0;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function stepSmith() {
      // One clear elementary integer step toward diagonalization
      let [[a, b], [c, d]] = M;
      if (a === 0 && (b !== 0 || c !== 0 || d !== 0)) {
        if (c !== 0) { M = [[c, d], [a, b]]; }
        else if (b !== 0) { M = [[b, a], [d, c]]; }
        else { M = [[d, c], [b, a]]; }
        steps++;
        return;
      }
      if (a < 0) { M = [[-a, -b], [c, d]]; steps++; return; }
      if (c !== 0) {
        if (Math.abs(c) < Math.abs(a)) { M = [[c, d], [a, b]]; }
        else {
          const q = Math.round(c / a);
          M = [[a, b], [c - q * a, d - q * b]];
        }
        steps++;
        return;
      }
      if (b !== 0) {
        if (Math.abs(b) < Math.abs(a)) { M = [[b, a], [d, c]]; }
        else {
          const q = Math.round(b / a);
          M = [[a, b - q * a], [c, d - q * c]];
        }
        steps++;
        return;
      }
      if (d < 0) { M = [[a, b], [c, -d]]; steps++; return; }
      if (a !== 0 && d % a !== 0) {
        M = [[a, d], [c, d]]; // add row 2 to row 1 to trigger gcd
        steps++;
      }
    }

    function render() {
      sceneLayer.replaceChildren();
      const [[a, b], [c, d]] = M;
      const isDiagonal = b === 0 && c === 0;
      const isSnf = isDiagonal && a >= 0 && d >= 0 && (a === 0 || d % a === 0);

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, "Smith Normal Form over PID ℤ");

      // Matrix frame
      ctx.shape(sceneLayer, "rect", { x: 184, y: 94, width: 272, height: 156, rx: 18, fill: isSnf ? "var(--alg-mint-bg)" : "var(--alg-sky-bg)", stroke: isSnf ? "#0f6e56" : "#0284c7", "stroke-width": 2.6 });
      const entries = [[a, 252, 152], [b, 388, 152], [c, 252, 214], [d, 388, 214]];
      for (const [val, ex, ey] of entries) {
        ctx.shape(sceneLayer, "text", { x: ex, y: ey, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: isSnf ? "var(--alg-mint-fg)" : "var(--alg-sky-fg)" }, String(val));
      }

      const det = Math.abs(a * d - b * c);
      let modDesc = `Quotient ℤ² / Mℤ²`;
      if (isSnf) {
        const parts = [];
        if (a > 1) parts.push(`ℤ/${a}ℤ`);
        if (d > 1) parts.push(`ℤ/${d}ℤ`);
        if (d === 0) parts.push("ℤ");
        modDesc = parts.length ? parts.join(" ⊕ ") : "0 (Trivial)";
      }

      C.callout(ctx, sceneLayer, 320, 296, isSnf ? `✨ Diagonal SNF diag(${a}, ${d}) with ${a} | ${d}  ⇒  ${modDesc}` : `Apply integer row/col steps until off-diagonals vanish and d₁ | d₂!`, {
        bg: isSnf ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)",
        color: isSnf ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)",
        stroke: isSnf ? "#0f6e56" : "#d97706",
        fontSize: 13,
      });

      ctx.status(isSnf ? `SNF reached in ${steps} steps: invariant factors (${a}, ${d})!` : `Step integer row/column operations to eliminate off-diagonal entries!`);
      H.addReadout(ctx, [
        ["Matrix", `[${a}, ${b} ; ${c}, ${d}]`],
        ["|det(M)|", String(det), "var(--alg-ink-blue)"],
        ["Module Type", modDesc, isSnf ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("⚡ Step SNF Reduction", () => { stepSmith(); ctx.sfx.chime(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Preset [4, 6; 2, 12]", () => { M = [[4, 6], [2, 12]]; steps = 0; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Preset [2, 4; 6, 18]", () => { M = [[2, 4], [6, 18]]; steps = 0; ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 8. MS: Noetherian Monomial Ideals & Dickson's Staircase
  function mountNoetherianHilbertBasis(ctx) {
    const H = helpers();
    const svg = ctx.svg("Monomial ideal staircase and Dickson lemma minimal basis", "0 0 640 400");
    ctx.stage.append(svg);

    const maxDeg = 6;
    let gens = [[3, 1], [1, 4]];

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    const ox = 148, oy = 322, step = 40;
    const toPx = (i, j) => [ox + i * step, oy - j * step];

    function inIdeal(i, j) {
      return gens.some(([gi, gj]) => i >= gi && j >= gj);
    }

    function minimalBasis() {
      return gens.filter(([i, j], idx) =>
        !gens.some(([oi, oj], oidx) => oidx !== idx && oi <= i && oj <= j),
      );
    }

    function render() {
      gridLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(gridLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(gridLayer, "line", { x1: ox, y1: oy, x2: ox + maxDeg * step + 20, y2: oy, stroke: "var(--alg-ink)", "stroke-width": 2.4 });
      ctx.shape(gridLayer, "line", { x1: ox, y1: oy, x2: ox, y2: oy - maxDeg * step - 20, stroke: "var(--alg-ink)", "stroke-width": 2.4 });
      ctx.shape(gridLayer, "text", { x: ox + maxDeg * step + 18, y: oy + 22, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink)" }, "xⁱ");
      ctx.shape(gridLayer, "text", { x: ox - 16, y: oy - maxDeg * step - 6, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink)" }, "yʲ");

      const minB = minimalBasis();
      const minSet = new Set(minB.map(([i, j]) => `${i},${j}`));
      let outsideCount = 0;

      for (let i = 0; i <= maxDeg; i++) {
        for (let j = 0; j <= maxDeg; j++) {
          const [px, py] = toPx(i, j);
          const inside = inIdeal(i, j);
          const isMin = minSet.has(`${i},${j}`);
          if (!inside) outsideCount++;

          const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Toggle monomial x^${i} y^${j}` });
          ctx.shape(g, "rect", {
            x: px - 16,
            y: py - 16,
            width: 32,
            height: 32,
            rx: 8,
            fill: isMin ? "#9a3e06" : inside ? "var(--alg-mint-bg)" : "var(--surface-lowest)",
            stroke: isMin ? "#78350f" : inside ? "#0f6e56" : "var(--alg-line)",
            "stroke-width": isMin ? 2.6 : 1.4,
          });
          ctx.shape(g, "text", { x: px, y: py + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: isMin ? "#ffffff" : inside ? "var(--alg-mint-fg)" : "var(--alg-muted)", "pointer-events": "none" }, `${i},${j}`);
          g.addEventListener("click", () => {
            const idx = gens.findIndex(([gi, gj]) => gi === i && gj === j);
            if (idx >= 0 && gens.length > 1) gens.splice(idx, 1);
            else if (idx < 0) gens.push([i, j]);
            gens = minimalBasis();
            ctx.sfx.pop();
            render();
          });
        }
      }

      const basisText = minB.map(([i, j]) => `x^${i}y^${j}`).join(", ");
      C.callout(ctx, gridLayer, 504, 174, `Basis (${minB.length}): ⟨${basisText}⟩`, {
        bg: "var(--alg-amber-bg)",
        color: "var(--alg-amber-fg)",
        stroke: "#d97706",
        fontSize: 12,
      });

      ctx.status(`Dickson's Lemma: every monomial ideal staircase has a FINITE minimal corner basis (${minB.length} corners)!`);
      H.addReadout(ctx, [
        ["Minimal Basis", `⟨${basisText}⟩`, "var(--alg-ink-amber)"],
        ["Basis Size", `${minB.length} corners`],
        ["Standard Monomials", `${outsideCount} outside I`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Add Corner (2,2)", () => { gens.push([2, 2]); gens = minimalBasis(); ctx.sfx.chime(); render(); }, { className: "alg-btn-amber" }),
      ctx.btn("Reset ⟨x³y, xy⁴⟩", () => { gens = [[3, 1], [1, 4]]; ctx.sfx.pop(); render(); }, { className: "alg-btn-mint" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "fta-argand",
      tier: "ms",
      icon: "🧭",
      title: "Fundamental Theorem of Algebra",
      prompt: "Drag complex conjugate roots z and z̄ in ℂ and watch real cubic P(x) respond!",
      speech: {
        en: "Complex roots travel in mirror pairs so every real polynomial always factors completely!",
        fr: "Les racines complexes vont par paires conjuguées pour factoriser tout polynôme réel !",
        zh: "实系数多项式的复根总是共轭成对出现，在复平面里刚好分解完全！",
        yue: "實係數多項式嘅複根一定會共軛成對出現，喺複平面入面完全分解！",
      },
      biggerIdea: {
        summary: "Over ℝ, a cubic can cross the x-axis just once; over ℂ, the Fundamental Theorem guarantees n roots (counting multiplicity). Non-real roots always arrive as conjugate pairs α ± iβ.",
        formula: "P(x) = (x − r₃)((x − α)² + β²)",
        note: "Drag z down to the horizontal axis (β = 0) to see two real roots emerge.",
      },
      mount: (ctx) => mountFtaArgand(helpers().wrapCtx(ctx)),
    },
    {
      id: "finite-field-gfp",
      tier: "ms",
      icon: "🎡",
      title: "Finite Field GF(p) Wheel",
      prompt: "Tap any number on the prime wheel to find its additive & multiplicative inverses!",
      speech: {
        en: "On a prime clock, every nonzero number has a partner that multiplies back to one!",
        fr: "Sur une horloge modulo un nombre premier, chaque élément non nul possède un inverse !",
        zh: "在素数模时钟里，每个非零数字都有唯一一个乘法逆元可以乘回一！",
        yue: "喺質數模時鐘入面，每個非零數字都有唯一一個乘法逆元可以乘返去一！",
      },
      biggerIdea: {
        summary: "Modulo a prime p, arithmetic wraps cleanly into a finite field 𝔽_p where you can add, subtract, multiply, and divide by every nonzero element (via Fermat's Little Theorem a^{p−2}).",
        formula: "a + (−a) ≡ 0 (mod p),   a · a⁻¹ ≡ 1 (mod p)",
        note: "Switch between GF(5), GF(7), and GF(11) and trace the power cycles.",
      },
      mount: (ctx) => mountFiniteFieldGfp(helpers().wrapCtx(ctx)),
    },
    {
      id: "galois-radical-solvability",
      tier: "ms",
      icon: "🏛️",
      title: "Solvability by Radicals",
      prompt: "Step down the commutator series [G, G] for S₃, S₄, and S₅ to see why quintics break radicals!",
      speech: {
        en: "Step down the commutator tower and see why A5 gets stuck instead of reaching the identity!",
        fr: "Descends la suite dérivée des commutateurs pour voir pourquoi A₅ bloque les radicaux !",
        zh: "沿着换位子群链向下化简，看为什么 S₃ 和 S₄ 可解，而五次方程的 A₅ 卡死无法开方求解！",
        yue: "沿住換位子群鏈向下化簡，睇下點解 S₃ 同 S₄ 可解，但五次方程嘅 A₅ 會卡死！",
      },
      biggerIdea: {
        summary: "A polynomial is solvable by radicals iff its Galois group has a solvable derived series terminating at {e}. Because A₅ is non-abelian and simple, [A₅, A₅] = A₅ forever!",
        formula: "G ▷ [G, G] ▷ … ▷ {e}   vs   [A₅, A₅] = A₅",
        note: "Switch between S₃, S₄, and S₅ and tap Take Commutator.",
      },
      mount: (ctx) => mountGaloisRadicalSolvability(helpers().wrapCtx(ctx)),
    },
    {
      id: "sylow-subgroups-orbits",
      tier: "ms",
      icon: "🛰️",
      title: "Sylow Subgroups & Orbits",
      prompt: "Test Sylow's two counting laws n_p ≡ 1 (mod p) and n_p | m across finite group orders!",
      speech: {
        en: "Use Sylow's remainder and divisor laws to trap the exact number of conjugate subgroups!",
        fr: "Utilise les théorèmes de Sylow pour contraindre le nombre de sous-groupes conjugués !",
        zh: "利用西罗定理的同余条件与整除条件，立刻锁定正规子群与共轭轨道数量！",
        yue: "用西羅定理嘅同餘同整除條件，即刻鎖定正規子群同共軛軌道數目！",
      },
      biggerIdea: {
        summary: "When |G| = pᵏm with gcd(p, m) = 1, the number n_p of Sylow p-subgroups satisfies n_p ≡ 1 (mod p) and n_p | m. Whenever only n_p = 1 survives, that subgroup is automatically normal!",
        formula: "n_p ≡ 1 (mod p),   n_p | m,   |G : N_G(P)| = n_p",
        note: "Notice |G| = 15 and |G| = 21 force n_p = 1 immediately.",
      },
      mount: (ctx) => mountSylowSubgroupsOrbits(helpers().wrapCtx(ctx)),
    },
    {
      id: "grobner-basis-elimination",
      tier: "ms",
      icon: "✂️",
      title: "Gröbner Basis Elimination",
      prompt: "Drag the hyperbola point c and change radius R to see lex elimination project roots onto the x-axis!",
      speech: {
        en: "Eliminate y between a circle and a hyperbola using a lexicographic Gröbner basis!",
        fr: "Élimine y entre le cercle et l'hyperbole grâce à une base de Gröbner lexicographique !",
        zh: "用字典序格罗布纳基消去变量 y，把二维交点投影成一维一元四次方程！",
        yue: "用字典序 Gröbner 基消去變數 y，將二維交點投影做一維四次方程！",
      },
      biggerIdea: {
        summary: "Under lex order y > x, computing Buchberger S-polynomials of {x² + y² − R², xy − c} eliminates y to produce x⁴ − R²x² + c² = 0.",
        formula: "⟨x² + y² − R², xy − c⟩ ∩ ℂ[x] = ⟨x⁴ − R²x² + c²⟩",
        note: "Tap Tangent (R² = 2|c|) to watch 4 intersection dots merge into 2!",
      },
      mount: (ctx) => mountGrobnerBasisElimination(helpers().wrapCtx(ctx)),
    },
    {
      id: "representation-characters",
      tier: "ms",
      icon: "🎭",
      title: "Group Characters & Schur",
      prompt: "Tap irreducible rows of S₃ to build a representation χ and watch ⟨χ, χᵢ⟩ recover multiplicities!",
      speech: {
        en: "Combine irreducible characters and watch the character inner product recover every piece cleanly!",
        fr: "Combine des caractères irréductibles et utilise le produit scalaire pour retrouver les multiplicités !",
        zh: "叠加不可约表示特征标，用特征标内积正交性直接提取出每个分量的重数！",
        yue: "疊加不可約表示特徵標，用特徵標內積正交性直接拎返每一項重數！",
      },
      biggerIdea: {
        summary: "Irreducible characters form an orthonormal basis for class functions under ⟨χ, ψ⟩ = (1/|G|) Σ_{g∈G} χ(g) ψ̄(g).",
        formula: "⟨χᵢ, χⱼ⟩ = δᵢⱼ,   χ = Σ mᵢχᵢ  ⇒  mᵢ = ⟨χ, χᵢ⟩",
        note: "Try Regular Rep (1, 1, 2) where 1² + 1² + 2² = 6 = |S₃|!",
      },
      mount: (ctx) => mountRepresentationCharacters(helpers().wrapCtx(ctx)),
    },
    {
      id: "module-smith-normal-form",
      tier: "ms",
      icon: "📊",
      title: "Smith Normal Form over ℤ",
      prompt: "Step integer row and column operations to diagonalize M into invariant factors d₁ | d₂!",
      speech: {
        en: "Use integer row and column moves to diagonalize the matrix and read off its quotient module!",
        fr: "Utilise des opérations entières sur les lignes et colonnes pour trouver la forme normale de Smith !",
        zh: "通过整数矩阵初等行列变换化出史密斯标准形，直接读出有限生成模的结构！",
        yue: "用整數矩陣初等行列變換化出史密斯標準形，直接睇出商模嘅結構！",
      },
      biggerIdea: {
        summary: "Every matrix over a PID (like ℤ) reduces via unimodular row/column operations to diag(d₁, d₂) with d₁ | d₂, classifying ℤ²/Mℤ² ≅ ℤ/d₁ℤ ⊕ ℤ/d₂ℤ.",
        formula: "U · M · V = diag(d₁, d₂),   d₁ | d₂",
        note: "Step through [4, 6; 2, 12] to watch invariant factors emerge.",
      },
      mount: (ctx) => mountModuleSmithNormalForm(helpers().wrapCtx(ctx)),
    },
    {
      id: "noetherian-hilbert-basis",
      tier: "ms",
      icon: "🗂️",
      title: "Monomial Staircase & Dickson",
      prompt: "Tap exponent pairs (i, j) on the grid to add monomials xⁱyʲ and watch minimal corners shrink!",
      speech: {
        en: "Tap grid squares to generate a monomial ideal and watch Dickson's staircase keep only finite corners!",
        fr: "Clique sur des exposants pour voir l'escalier de Dickson garder seulement un nombre fini de coins !",
        zh: "点击网格上的单项式指数点生成理想，体验迪克森引理和希尔伯特基定理的有限角点！",
        yue: "撳格仔上嘅指數點生成理想，睇下 Dickson 引理點樣保證只有有限個角點！",
      },
      biggerIdea: {
        summary: "Adding any exponent pair (i, j) shades every (i', j') ≥ (i, j) in the northeast quadrant. By Dickson's Lemma, the minimal corners are always finite!",
        formula: "I = ⟨x^{i₁}y^{j₁}, …, x^{i_r}y^{j_r}⟩  (Noetherian!)",
        note: "Notice adding a lower-left point absorbs and deletes redundant corners above-right.",
      },
      mount: (ctx) => mountNoetherianHilbertBasis(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u6-graduate-galois-rep", chapters);
})();
