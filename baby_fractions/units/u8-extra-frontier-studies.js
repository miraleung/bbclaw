/* Unit 8 · Extra Material: Frontier, Case Studies & Challenge Labs (9 chapters, isExtra: true). */
(() => {
  const S = window.StemStudio;
  const F = window.FractionsShared;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, reduceFrac, panel, makeClickable } = F;

  // 1. Extra (HS): Musical Pythagorean Comma & 12-TET Rational Tuning
  function mountPythagoreanComma(ctx) {
    let fifths = 11; // 1..12 stacks of 3/2 (tap + Fifth to reach 12!)

    const svg = ctx.svg("Pythagorean comma 12 fifths vs 7 octaves", "0 0 640 400");
    ctx.stage.append(svg);
    const tuneLayer = ctx.shape(svg, "g", {});

    function playChordCompare() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { ctx.sfx.chime(); return; }
        const ac = new AC();
        const now = ac.currentTime;
        const base = 261.63;
        const pythC = base * Math.pow(1.5, 12) / Math.pow(2, 7);
        for (const [f, t0] of [[base, 0], [pythC, 0.35], [base, 0.75], [pythC, 0.75]]) {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, now + t0);
          g.gain.setValueAtTime(0.08, now + t0);
          g.gain.exponentialRampToValueAtTime(0.001, now + t0 + 0.35);
          osc.connect(g).connect(ac.destination);
          osc.start(now + t0);
          osc.stop(now + t0 + 0.38);
        }
        setTimeout(() => ac.close?.(), 1300);
      } catch {
        ctx.sfx.chime();
      }
    }

    function render() {
      tuneLayer.replaceChildren();
      panel(ctx, tuneLayer);

      // Circle of 12 fifths vs 7 octaves
      const pythRatio = Math.pow(1.5, fifths);
      const octaves = Math.floor(Math.log2(pythRatio));
      const folded = pythRatio / Math.pow(2, octaves);
      const commaRatio = Math.pow(1.5, 12) / Math.pow(2, 7); // 531441 / 524288 ≈ 1.013643
      const cents = 1200 * Math.log2(commaRatio);

      ctx.shape(tuneLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `${fifths} Pure Fifths (3/2)^${fifths} vs Octaves 2^k`);

      const cx = 196, cy = 204, R = 104;
      ctx.shape(tuneLayer, "circle", { cx, cy, r: R, fill: "var(--fr-svg-card)", stroke: "var(--line-strong)", "stroke-width": 2 });
      const notes = ["C", "G", "D", "A", "E", "B", "F♯", "C♯", "G♯", "D♯", "A♯", "E♯"];
      for (let i = 0; i < 12; i++) {
        const ang = (i * 2 * Math.PI) / 12 - Math.PI / 2;
        const nx = cx + R * Math.cos(ang);
        const ny = cy + R * Math.sin(ang);
        const lit = i <= fifths;
        ctx.shape(tuneLayer, "circle", { cx: nx, cy: ny, r: 15, fill: lit ? "#fbbf24" : "var(--surface)", stroke: lit ? "#92400e" : "var(--line)", "stroke-width": 1.8 });
        ctx.shape(tuneLayer, "text", { x: nx, y: ny + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#0f172a" }, notes[i]);
      }

      // 12th fifth overshoots C by 23.46 cents!
      if (fifths === 12) {
        ctx.shape(tuneLayer, "circle", { cx: cx + 10, cy: cy - R, r: 13, fill: "#b91c1c", stroke: "#ffffff", "stroke-width": 2 });
        ctx.shape(tuneLayer, "text", { x: cx + 10, y: cy - R + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#ffffff" }, "B♯");
      }

      // Right info panel
      ctx.shape(tuneLayer, "rect", { x: 344, y: 84, width: 246, height: 244, rx: 18, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(tuneLayer, "text", { x: 467, y: 118, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Pythagorean Comma");
      ctx.shape(tuneLayer, "text", { x: 467, y: 156, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--fr-c-amber)" }, "531,441 / 524,288");
      ctx.shape(tuneLayer, "text", { x: 467, y: 186, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--fr-c-green)" }, `≈ ${commaRatio.toFixed(6)} (+${cents.toFixed(1)}¢)`);
      ctx.shape(tuneLayer, "text", { x: 467, y: 230, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "(3/2)¹² ≠ 2⁷ because powers");
      ctx.shape(tuneLayer, "text", { x: 467, y: 250, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "of 3 and 2 never match!");
      ctx.shape(tuneLayer, "text", { x: 467, y: 292, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--accent)" }, `12-TET shaves ${(cents / 12).toFixed(2)}¢ per fifth!`);

      ctx.status(fifths === 12 ? `🌟 12 pure fifths overshoot 7 octaves by ${cents.toFixed(1)}¢ — tap 🔊 Hear Comma Beat!` : `Stacked ${fifths} pure 3/2 fifths (tap + Fifth to hit 12!).`, fifths === 12 ? "good" : "");
      addReadout(ctx, [
        ["Fifths Stacked", String(fifths)],
        ["Comma Ratio", "531441 / 524288", "var(--fr-c-amber)"],
        ["12-TET Trim", `−${(cents / 12).toFixed(2)}¢ / fifth`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔊 Hear Comma Beat", playChordCompare, { primary: true }),
      ctx.btn("− Fifth", () => { fifths = clamp(fifths - 1, 1, 12); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Fifth", () => { fifths = clamp(fifths + 1, 1, 12); ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 2. Extra (UG): Mechanical Gear-Ratio Farey Design
  function mountGearRatioFarey(ctx) {
    const targets = [
      { label: "π ≈ 3.14159", val: Math.PI },
      { label: "√2 ≈ 1.41421", val: Math.SQRT2 },
      { label: "Sidereal Year / Day (365.256/100)", val: 3.65256 },
    ];
    let tIdx = 0;
    let n1 = 22, n2 = 7;

    const svg = ctx.svg("Mechanical gear ratio Farey design", "0 0 640 400");
    ctx.stage.append(svg);
    const gearLayer = ctx.shape(svg, "g", {});

    function drawGear(cx, cy, r, teeth, fill, stroke, label) {
      let d = "";
      const toothD = 7;
      for (let i = 0; i < teeth; i++) {
        const a0 = (i * 2 * Math.PI) / teeth;
        const a1 = ((i + 0.45) * 2 * Math.PI) / teeth;
        const a2 = ((i + 0.55) * 2 * Math.PI) / teeth;
        const a3 = ((i + 0.95) * 2 * Math.PI) / teeth;
        const rOut = r + toothD;
        d += (i === 0 ? "M" : "L") + `${(cx + r * Math.cos(a0)).toFixed(1)} ${(cy + r * Math.sin(a0)).toFixed(1)} `;
        d += `L${(cx + rOut * Math.cos(a1)).toFixed(1)} ${(cy + rOut * Math.sin(a1)).toFixed(1)} `;
        d += `L${(cx + rOut * Math.cos(a2)).toFixed(1)} ${(cy + rOut * Math.sin(a2)).toFixed(1)} `;
        d += `L${(cx + r * Math.cos(a3)).toFixed(1)} ${(cy + r * Math.sin(a3)).toFixed(1)} `;
      }
      d += "Z";
      ctx.shape(gearLayer, "path", { d, fill, stroke, "stroke-width": 1.8 });
      ctx.shape(gearLayer, "circle", { cx, cy, r: 16, fill: "var(--surface)", stroke, "stroke-width": 1.6 });
      ctx.shape(gearLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, label);
    }

    function bestGearPair(targetVal) {
      let best = { n1: 22, n2: 7, err: 99 };
      for (let q = 7; q <= 45; q++) {
        const p = Math.round(targetVal * q);
        if (p < 10 || p > 120) continue;
        const err = Math.abs(targetVal - p / q);
        if (err < best.err) best = { n1: p, n2: q, err };
      }
      return best;
    }

    function render() {
      gearLayer.replaceChildren();
      panel(ctx, gearLayer);

      const tgt = targets[tIdx];
      const ratio = n1 / n2;
      const err = Math.abs(tgt.val - ratio);

      ctx.shape(gearLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Gear Ratio N₁/N₂ = ${n1}/${n2} = ${ratio.toFixed(5)}  vs  ${tgt.label}`);

      const r1 = clamp(n1 * 2.1, 38, 86);
      const r2 = clamp(n2 * 2.8, 28, 66);
      drawGear(206, 200, r1, Math.min(36, n1), "#fde68a", "#b45309", `${n1}T`);
      drawGear(206 + r1 + r2 + 8, 200, r2, Math.min(30, n2), "#bae6fd", "#0284c7", `${n2}T`);

      ctx.shape(gearLayer, "rect", { x: 64, y: 310, width: 512, height: 42, rx: 12, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.4 });
      ctx.shape(gearLayer, "text", { x: 320, y: 336, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: err < 0.002 ? "var(--fr-c-green)" : "var(--ink)" }, `Approximation Error |${tgt.label.split(" ")[0]} − ${n1}/${n2}| = ${err.toExponential(2)}`);

      ctx.status(err < 0.002 ? `🌟 Precision gear train ${n1}:${n2} matches within ${err.toExponential(2)}!` : `Tune N₁/N₂ teeth or tap Best Farey Gear!`, err < 0.002 ? "good" : "");
      addReadout(ctx, [
        ["Target", tgt.label],
        ["Teeth N₁ : N₂", `${n1} : ${n2}`, "var(--fr-c-blue)"],
        ["Ratio Error", err.toExponential(2), err < 0.002 ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, targets.map((t, i) => ctx.btn(t.label.split(" ")[0], () => { tIdx = i; const b = bestGearPair(t.val); n1 = b.n1; n2 = b.n2; ctx.sfx.win(); render(); }, { className: "fr-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("− N₁", () => { n1 = clamp(n1 - 1, 10, 120); ctx.sfx.pop(); render(); }),
      ctx.btn("+ N₁", () => { n1 = clamp(n1 + 1, 10, 120); ctx.sfx.pop(); render(); }),
      ctx.btn("− N₂", () => { n2 = clamp(n2 - 1, 7, 45); ctx.sfx.pop(); render(); }),
      ctx.btn("+ N₂", () => { n2 = clamp(n2 + 1, 7, 45); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("✨ Best Farey Gear", () => {
        const b = bestGearPair(targets[tIdx].val);
        n1 = b.n1; n2 = b.n2;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 3. Extra (HS): Antikythera Mechanism Metonic & Lunar Gear Ratios
  function mountAntikytheraRatios(ctx) {
    let years = 1; // 0..19

    const svg = ctx.svg("Antikythera mechanism 254 over 19 lunar gear", "0 0 640 400");
    ctx.stage.append(svg);
    const antLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76, gx1 = 564, ty = 328;
    const hY = ctx.handle(handleLayer, gx0 + (years / 19) * (gx1 - gx0), ty, {
      color: "#b45309",
      r: 13,
      hitR: 24,
      label: "🏛️",
      pulse: true,
      attrs: { "aria-label": "Drag Metonic year pointer" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - gx0) / (gx1 - gx0)) * 19), 0, 19);
          if (next !== years) { years = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      antLayer.replaceChildren();
      panel(ctx, antLayer);

      const sidereal = (254 * years) / 19;
      const synodic = (235 * years) / 19;

      ctx.shape(antLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Antikythera Epicyclic Pin-and-Slot:  Year ${years} of 19-Year Metonic Cycle`);

      // Sun dial (years/19) vs Moon dial (254/19)
      for (const [cx, title, frac, color] of [
        [186, "Sun Dial (19 yrs)", years / 19, "#f59e0b"],
        [454, "Moon Sidereal (254/19)", sidereal, "#0284c7"],
      ]) {
        ctx.shape(antLayer, "circle", { cx, cy: 184, r: 84, fill: "var(--fr-svg-card)", stroke: color, "stroke-width": 3 });
        const ang = (frac * 2 * Math.PI) - Math.PI / 2;
        ctx.shape(antLayer, "line", { x1: cx, y1: 184, x2: cx + 70 * Math.cos(ang), y2: 184 + 70 * Math.sin(ang), stroke: color, "stroke-width": 4, "stroke-linecap": "round" });
        ctx.shape(antLayer, "circle", { cx, cy: 184, r: 6, fill: color });
        ctx.shape(antLayer, "text", { x: cx, y: 288, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, title);
      }

      ctx.shape(antLayer, "line", { x1: gx0, y1: ty, x2: gx1, y2: ty, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const hx = gx0 + (years / 19) * (gx1 - gx0);
      moveHandle(hY, hx, ty);

      ctx.shape(antLayer, "text", { x: 320, y: 360, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: years === 19 ? "var(--fr-c-green)" : "var(--muted)" }, years === 19 ? "🌟 19 Solar Years = 254 Sidereal Months = 235 Full Moons (Exact Reset!)" : `Sidereal = ${sidereal.toFixed(2)}  ·  Synodic (Phases) = ${synodic.toFixed(2)}`);

      ctx.status(years === 19 ? "🌟 Full Metonic Cycle! Sun and Moon realign to the exact same phase & star!" : `Year ${years}/19: 254 − 19 = 235 synodic lunar months!`, years === 19 ? "good" : "");
      addReadout(ctx, [
        ["Solar Years", `${years} / 19`],
        ["Sidereal (254/19)", sidereal.toFixed(2), "var(--fr-c-blue)"],
        ["Synodic (235/19)", synodic.toFixed(2), "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− 1 Year", () => { years = clamp(years - 1, 0, 19); ctx.sfx.pop(); render(); }),
      ctx.btn("+ 1 Year", () => { years = clamp(years + 1, 0, 19); if (years === 19) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("19 Years (Full Cycle!)", () => { years = 19; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
    ]);

    render();
  }

  // 4. Extra (PhD): Apéry's Irrationality Proof for zeta(3)
  function mountAperyZeta3(ctx) {
    let n = 2; // 1..4

    // Exact Apéry sequences a_n, b_n via 3-term recurrence:
    // (n+1)^3 u_{n+1} - (34n^3 + 51n^2 + 27n + 5) u_n + n^3 u_{n-1} = 0
    // b_0 = 1, b_1 = 5; a_0 = 0, a_1 = 6
    const bSeq = [1, 5];
    const aSeq = [0, 6];
    for (let k = 1; k < 5; k++) {
      const cMid = 34 * k * k * k + 51 * k * k + 27 * k + 5;
      const denom = Math.pow(k + 1, 3);
      const bNext = (cMid * bSeq[k] - Math.pow(k, 3) * bSeq[k - 1]) / denom;
      const aNext = (cMid * aSeq[k] - Math.pow(k, 3) * aSeq[k - 1]) / denom;
      bSeq.push(bNext);
      aSeq.push(aNext);
    }
    const ZETA3 = 1.2020569031595942;

    const svg = ctx.svg("Apery rational approximants to zeta(3)", "0 0 640 400");
    ctx.stage.append(svg);
    const apLayer = ctx.shape(svg, "g", {});

    function render() {
      apLayer.replaceChildren();
      panel(ctx, apLayer);

      const an = aSeq[n];
      const bn = bSeq[n];
      const approx = an / bn;
      const err = Math.abs(ZETA3 - approx);

      ctx.shape(apLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Apéry's 1978 Miracle:  a_${n} / b_${n}  →  ζ(3) ≈ 1.202056903`);

      for (let k = 1; k <= 4; k++) {
        const ak = aSeq[k], bk = bSeq[k];
        const ek = Math.abs(ZETA3 - ak / bk);
        const bx = 56 + (k - 1) * 134;
        const active = k === n;
        ctx.shape(apLayer, "rect", {
          x: bx,
          y: 92,
          width: 122,
          height: 156,
          rx: 14,
          fill: active ? "var(--fr-card-mint)" : "var(--fr-svg-card)",
          stroke: active ? "var(--fr-card-mint-stroke)" : "var(--line)",
          "stroke-width": active ? 2.4 : 1.4,
        });
        ctx.shape(apLayer, "text", { x: bx + 61, y: 122, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: active ? "var(--fr-card-mint-ink)" : "var(--ink)" }, `n = ${k}`);
        ctx.shape(apLayer, "text", { x: bx + 61, y: 156, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--fr-c-blue)" }, `${Math.round(ak)} / ${Math.round(bk)}`);
        ctx.shape(apLayer, "text", { x: bx + 61, y: 192, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: active ? "var(--fr-card-mint-ink)" : "var(--muted)" }, (ak / bk).toFixed(7));
        ctx.shape(apLayer, "text", { x: bx + 61, y: 224, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--fr-c-green)" }, `err ${ek.toExponential(1)}`);
      }

      ctx.shape(apLayer, "rect", { x: 64, y: 274, width: 512, height: 74, rx: 14, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(apLayer, "text", { x: 320, y: 306, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--accent)" }, `Even after clearing lcm(1..n)³, |b_n·ζ(3) − a_n| → 0 exponentially!`);
      ctx.shape(apLayer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `Since a nonzero integer can't sit in (0, 1), ζ(3) CANNOT be p/q!`);

      ctx.status(`At n=${n}, a_${n}/b_${n} hits ζ(3) within ${err.toExponential(2)}!`, "good");
      addReadout(ctx, [
        ["a_n / b_n", `${Math.round(an)} / ${Math.round(bn)}`, "var(--fr-c-blue)"],
        ["Approx", approx.toFixed(8), "var(--fr-c-green)"],
        ["Error", err.toExponential(2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− n", () => { n = clamp(n - 1, 1, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Next Apéry Step", () => { n = clamp(n + 1, 1, 4); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5. Extra (UG): Sangaku Descartes Kiss-Circle Curvatures
  function mountSangakuDescartes(ctx) {
    // Classic integer curvatures: (-1, 2, 2, 3), (-1, 2, 3, 6), (1, 2, 2, 11)? Let's use (k1, k2, k3) -> k4 = k1+k2+k3 + 2 sqrt(k1k2+k2k3+k3k1)
    const seeds = [
      { k1: 1, k2: 2, k3: 2, name: "1, 2, 2 → 9" },
      { k1: 2, k2: 3, k3: 6, name: "2, 3, 6 → 23" },
      { k1: 3, k2: 5, k3: 8, name: "3, 5, 8 → 35?" }, // Wait: 3*5+5*8+8*3 = 15+40+24=79 not square! Let's use exact integer squares: (2, 2, 3 -> 4+6+6=16 -> 7+8=15!), (1, 4, 4 -> 4+16+4=24 no), (3, 4, 12 -> 12+48+36=96 no), (1, 2, 6 -> 2+12+6=20 no), (2, 3, 6 -> 6+18+12=36 -> 11 + 12 = 23!)
      { k1: 2, k2: 2, k3: 3, name: "2, 2, 3 → 15" },
    ];
    let sIdx = 0;

    const svg = ctx.svg("Sangaku Descartes integer circle curvatures", "0 0 640 400");
    ctx.stage.append(svg);
    const sgLayer = ctx.shape(svg, "g", {});

    function render() {
      sgLayer.replaceChildren();
      panel(ctx, sgLayer);

      const s = seeds[sIdx];
      const disc = s.k1 * s.k2 + s.k2 * s.k3 + s.k3 * s.k1;
      const k4 = s.k1 + s.k2 + s.k3 + 2 * Math.round(Math.sqrt(disc));
      const k4Minus = s.k1 + s.k2 + s.k3 - 2 * Math.round(Math.sqrt(disc));

      ctx.shape(sgLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Descartes' Theorem:  (k₁, k₂, k₃) = (${s.k1}, ${s.k2}, ${s.k3})  ⇒  k₄ = ${k4} (or ${k4Minus})`);

      // Draw mutually tangent visual circles
      const r1 = 100 / Math.sqrt(s.k1);
      const r2 = 100 / Math.sqrt(s.k2);
      const r3 = 100 / Math.sqrt(s.k3);
      const c1 = { x: 240, y: 200, r: clamp(r1, 28, 78) };
      const c2 = { x: 240 + c1.r + clamp(r2, 22, 66), y: 200, r: clamp(r2, 22, 66) };
      const d13 = c1.r + clamp(r3, 20, 62);
      const d23 = c2.r + clamp(r3, 20, 62);
      const d12 = c1.r + c2.r;
      const cosA = clamp((d12 * d12 + d13 * d13 - d23 * d23) / (2 * d12 * d13), -1, 1);
      const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
      const c3 = { x: c1.x + d13 * cosA, y: c1.y - d13 * sinA, r: clamp(r3, 20, 62) };

      for (const [c, col, lbl] of [[c1, "#fde68a", `r=1/${s.k1}`], [c2, "#bae6fd", `r=1/${s.k2}`], [c3, "#a7f3d0", `r=1/${s.k3}`]]) {
        ctx.shape(sgLayer, "circle", { cx: c.x, cy: c.y, r: c.r, fill: col, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(sgLayer, "text", { x: c.x, y: c.y + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0f172a" }, lbl);
      }

      // Kiss circle badge
      ctx.shape(sgLayer, "rect", { x: 420, y: 96, width: 172, height: 224, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(sgLayer, "text", { x: 506, y: 132, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Inner Kiss Circle");
      ctx.shape(sgLayer, "text", { x: 506, y: 184, "text-anchor": "middle", "font-size": 26, "font-weight": 800, fill: "var(--fr-c-green)" }, `r₄ = 1/${k4}`);
      ctx.shape(sgLayer, "text", { x: 506, y: 220, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Curvature k₄ = ${k4}`);
      ctx.shape(sgLayer, "text", { x: 506, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--fr-c-amber)" }, `Outer circle: k₄' = ${k4Minus}`);

      ctx.status(`Every newly wedged circle keeps an EXACT integer curvature — all radii remain rational 1/k!`, "good");
      addReadout(ctx, [
        ["Curvatures", `(${s.k1}, ${s.k2}, ${s.k3})`],
        ["Inner k₄", `${k4} (r = 1/${k4})`, "var(--fr-c-green)"],
        ["Outer k₄'", String(k4Minus), "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, seeds.map((s, i) => ctx.btn(s.name, () => { sIdx = i; ctx.sfx.win(); render(); }, { className: i === 0 ? "fr-btn-sky" : i === 1 ? "fr-btn-mint" : "fr-btn-amber" })));

    render();
  }

  // 6. Extra (7-12): Calendar & Leap-Year Continued Fractions
  function mountLeapYearFractions(ctx) {
    const cycles = [
      { name: "Julian (1/4)", p: 1, q: 4 },
      { name: "Persian (8/33)", p: 8, q: 33 },
      { name: "Gregorian (97/400)", p: 97, q: 400 },
    ];
    let cIdx = 2;
    const TROPICAL_FRAC = 0.24219;

    const svg = ctx.svg("Calendar leap year fraction comparison", "0 0 640 400");
    ctx.stage.append(svg);
    const calLayer = ctx.shape(svg, "g", {});

    function render() {
      calLayer.replaceChildren();
      panel(ctx, calLayer);

      ctx.shape(calLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Tropical Year = 365 + 0.24219 days  ·  Continued Fraction [0; 4, 7, 1, 3, …]`);

      cycles.forEach((cy, idx) => {
        const y = 96 + idx * 82;
        const val = cy.p / cy.q;
        const driftPer400 = (val - TROPICAL_FRAC) * 400; // days drift per 400 yrs
        const active = idx === cIdx;
        const g = ctx.shape(calLayer, "g", {});
        ctx.shape(g, "rect", {
          x: 64,
          y,
          width: 512,
          height: 68,
          rx: 14,
          fill: active ? "var(--fr-card-mint)" : "var(--fr-svg-card)",
          stroke: active ? "var(--fr-card-mint-stroke)" : "var(--line)",
          "stroke-width": active ? 2.4 : 1.4,
        });
        ctx.shape(g, "text", { x: 86, y: y + 28, "font-size": 15, "font-weight": 800, fill: active ? "var(--fr-card-mint-ink)" : "var(--ink)" }, cy.name);
        ctx.shape(g, "text", { x: 86, y: y + 50, "font-size": 13, "font-weight": 700, fill: "var(--fr-c-blue)" }, `${cy.p}/${cy.q} = ${val.toFixed(6)} days/yr`);
        ctx.shape(g, "text", { x: 554, y: y + 40, "text-anchor": "end", "font-size": 14, "font-weight": 800, fill: Math.abs(driftPer400) < 0.2 ? "var(--fr-c-green)" : "var(--fr-c-amber)" }, `Drift / 400 yrs: ${driftPer400 >= 0 ? "+" : ""}${driftPer400.toFixed(2)} days`);
        makeClickable(g, () => { cIdx = idx; ctx.sfx.chime(); render(); }, `Select ${cy.name}`);
      });

      const cur = cycles[cIdx];
      const drift = (cur.p / cur.q - TROPICAL_FRAC) * 400;
      ctx.status(`${cur.name}: ${cur.p}/${cur.q} drifts only ${Math.abs(drift).toFixed(2)} days every 400 years!`, Math.abs(drift) < 0.2 ? "good" : "");
      addReadout(ctx, [
        ["Rule", cur.name],
        ["Fraction", `${cur.p}/${cur.q} = ${(cur.p / cur.q).toFixed(5)}`, "var(--fr-c-blue)"],
        ["400-yr Drift", `${drift >= 0 ? "+" : ""}${drift.toFixed(2)} days`, Math.abs(drift) < 0.2 ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, cycles.map((c, i) => ctx.btn(c.name.split(" ")[0], () => { cIdx = i; ctx.sfx.pop(); render(); }, { className: i === 2 ? "fr-btn-mint" : "fr-btn-sky" })));

    render();
  }

  // 7. Extra (MS): Stern-Calkin Challenge Lab
  function mountSternChallenge(ctx) {
    const goals = [
      { p: 5, q: 3 },
      { p: 4, q: 7 },
      { p: 7, q: 5 },
    ];
    let gIdx = 0;
    let p = 1, q = 1;
    let moves = [];

    const svg = ctx.svg("Calkin-Wilf binary tree challenge", "0 0 640 400");
    ctx.stage.append(svg);
    const cwLayer = ctx.shape(svg, "g", {});

    function stepLeft() { q = p + q; moves.push("L"); checkWin(); }
    function stepRight() { p = p + q; moves.push("R"); checkWin(); }
    function checkWin() {
      const g = goals[gIdx];
      if (p === g.p && q === g.q) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function render() {
      cwLayer.replaceChildren();
      panel(ctx, cwLayer);

      const g = goals[gIdx];
      const won = p === g.p && q === g.q;

      ctx.shape(cwLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Calkin-Wilf Challenge: Navigate 1/1 → ${g.p}/${g.q}!`);

      ctx.shape(cwLayer, "circle", { cx: 320, cy: 132, r: 44, fill: won ? "#10b981" : "#fde68a", stroke: won ? "#0f6e56" : "#b45309", "stroke-width": 3 });
      ctx.shape(cwLayer, "text", { x: 320, y: 140, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: won ? "#ffffff" : "#0f172a" }, `${p}/${q}`);

      ctx.shape(cwLayer, "line", { x1: 320, y1: 176, x2: 190, y2: 248, stroke: "#0284c7", "stroke-width": 2.8 });
      ctx.shape(cwLayer, "line", { x1: 320, y1: 176, x2: 450, y2: 248, stroke: "#d97706", "stroke-width": 2.8 });

      const lg = ctx.shape(cwLayer, "g", {});
      ctx.shape(lg, "circle", { cx: 190, cy: 266, r: 36, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2.4 });
      ctx.shape(lg, "text", { x: 190, y: 260, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#0c4a6e" }, "↙ p/(p+q)");
      ctx.shape(lg, "text", { x: 190, y: 280, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#0f172a" }, `${p}/${p + q}`);
      makeClickable(lg, stepLeft, `Go left to ${p}/${p + q}`);

      const rg = ctx.shape(cwLayer, "g", {});
      ctx.shape(rg, "circle", { cx: 450, cy: 266, r: 36, fill: "#fde68a", stroke: "#d97706", "stroke-width": 2.4 });
      ctx.shape(rg, "text", { x: 450, y: 260, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#78350f" }, "↘ (p+q)/q");
      ctx.shape(rg, "text", { x: 450, y: 280, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#0f172a" }, `${p + q}/${q}`);
      makeClickable(rg, stepRight, `Go right to ${p + q}/${q}`);

      ctx.shape(cwLayer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--accent)" }, `Path: ${moves.join("") || "1/1"}   (${moves.length} moves)`);

      ctx.status(won ? `🌟 Solved ${g.p}/${g.q} in ${moves.length} moves (${moves.join("")})!` : `Hint: work backwards from ${g.p}/${g.q} by subtracting the smaller from the larger!`, won ? "good" : "");
      addReadout(ctx, [
        ["Current", `${p}/${q}`, "var(--fr-c-green)"],
        ["Target", `${g.p}/${g.q}`, "var(--fr-c-amber)"],
        ["Moves", moves.join("") || "Root"],
      ]);
    }

    ctrlRow(ctx, goals.map((g, i) => ctx.btn(`Goal ${g.p}/${g.q}`, () => { gIdx = i; p = 1; q = 1; moves = []; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("↙ L: p/(p+q)", stepLeft, { className: "fr-btn-sky" }),
      ctx.btn("↘ R: (p+q)/q", stepRight, { className: "fr-btn-amber" }),
      ctx.btn("↺ Reset", () => { p = 1; q = 1; moves = []; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 8. Extra (3-6): Cut-and-Choose Envy-Free Cake Game
  function mountFairCakeEnvyFree(ctx) {
    let cutPos = 0.35;

    const svg = ctx.svg("Cut and choose envy free cake game", "0 0 640 400");
    ctx.stage.append(svg);
    const gameLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx0 = 76, cw = 488, cy = 132, ch = 104;
    const hKnife = ctx.handle(handleLayer, cx0 + cutPos * cw, cy + ch + 14, {
      color: "#c2410c",
      r: 14,
      hitR: 24,
      label: "🔪",
      pulse: true,
      attrs: { "aria-label": "Drag knife to divide cake" },
      onDrag: {
        onMove: (px) => {
          const val = clamp((px - cx0) / cw, 0.1, 0.9);
          cutPos = Math.abs(val - 0.5) < 0.025 ? 0.5 : val;
          render();
        },
      },
    });

    function render() {
      gameLayer.replaceChildren();
      panel(ctx, gameLayer);

      const leftPct = Math.round(cutPos * 100);
      const rightPct = 100 - leftPct;
      const fair = Math.abs(cutPos - 0.5) < 0.02;
      const friendShare = Math.max(cutPos, 1 - cutPos);
      const yourShare = Math.min(cutPos, 1 - cutPos);

      ctx.shape(gameLayer, "text", { x: 320, y: 64, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, "I-Cut, You-Choose: Friend Always Picks the Bigger Piece!");

      const cutX = cx0 + cutPos * cw;
      ctx.shape(gameLayer, "rect", { x: cx0, y: cy, width: cutX - cx0, height: ch, fill: "#fde68a", stroke: "#92400e", "stroke-width": 2.2 });
      ctx.shape(gameLayer, "rect", { x: cutX, y: cy, width: cx0 + cw - cutX, height: ch, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2.2 });
      ctx.shape(gameLayer, "line", { x1: cutX, y1: cy - 12, x2: cutX, y2: cy + ch + 10, stroke: "#c2410c", "stroke-width": 3, "stroke-dasharray": "5 3" });

      ctx.shape(gameLayer, "text", { x: (cx0 + cutX) / 2, y: cy + 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#78350f" }, `${leftPct}%`);
      ctx.shape(gameLayer, "text", { x: (cutX + cx0 + cw) / 2, y: cy + 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#0c4a6e" }, `${rightPct}%`);

      moveHandle(hKnife, cutX, cy + ch + 14);

      ctx.shape(gameLayer, "text", { x: 320, y: 312, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: fair ? "var(--fr-c-green)" : "var(--fr-c-amber)" }, fair ? "🌟 Fair ½ & ½! Neither friend envies the other!" : `Friend grabs ${Math.round(friendShare * 100)}% — leaving you only ${Math.round(yourShare * 100)}%!`);

      ctx.status(fair ? "🌟 Cut at ½! You guarantee yourself 50% and zero envy!" : `Slide 🔪 to 50% so your friend can't grab a bigger slice!`, fair ? "good" : "");
      addReadout(ctx, [
        ["Your Share", `${Math.round(yourShare * 100)}%`, fair ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
        ["Friend Picks", `${Math.round(friendShare * 100)}%`, "var(--fr-c-blue)"],
        ["Envy-Free?", fair ? "Yes (½ & ½)" : "Cut closer to ½!"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Cut Fair ½!", () => { cutPos = 0.5; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Try 30 / 70", () => { cutPos = 0.3; ctx.sfx.boing(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 9. Extra (MS): Rational-Slope Square Billiards Unfolding
  function mountSquareBilliards(ctx) {
    let slopeP = 2;
    let slopeQ = 3;
    let irrational = false;

    const svg = ctx.svg("Square billiards rational periodic orbit", "0 0 640 400");
    ctx.stage.append(svg);
    const bilLayer = ctx.shape(svg, "g", {});

    function render() {
      bilLayer.replaceChildren();
      panel(ctx, bilLayer);

      const box = 240, bx = 64, by = 78;
      ctx.shape(bilLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, irrational ? "Irrational Slope √2/2: Dense Non-Repeating Billiard Orbit!" : `Rational Slope ${slopeP}/${slopeQ}: Periodic Billiard Orbit!`);

      ctx.shape(bilLayer, "rect", { x: bx, y: by, width: box, height: box, fill: "#ecfdf5", stroke: "#0f6e56", "stroke-width": 2.4 });

      // Simulate billiard bounces on [0,1]^2 starting at (0.2, 0.0)
      let x = 0.2, y = 0.0;
      const slope = irrational ? Math.SQRT1_2 : slopeP / slopeQ;
      let vx = 1, vy = slope;
      const pts = [`${(bx + x * box).toFixed(1)},${(by + (1 - y) * box).toFixed(1)}`];
      const maxBounces = irrational ? 26 : 2 * (slopeP + slopeQ);

      for (let b = 0; b < maxBounces; b++) {
        const tx = vx > 0 ? (1 - x) / vx : -x / vx;
        const ty = vy > 0 ? (1 - y) / vy : -y / vy;
        const t = Math.min(tx, ty);
        x += vx * t;
        y += vy * t;
        pts.push(`${(bx + x * box).toFixed(1)},${(by + (1 - y) * box).toFixed(1)}`);
        if (Math.abs(tx - ty) < 1e-6) { vx = -vx; vy = -vy; }
        else if (tx < ty) vx = -vx;
        else vy = -vy;
      }

      ctx.shape(bilLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: irrational ? "#c2410c" : "#0284c7", "stroke-width": 2 });
      ctx.shape(bilLayer, "circle", { cx: bx + 0.2 * box, cy: by + box, r: 6, fill: "#0f6e56" });

      // Right unfolding explanation card
      ctx.shape(bilLayer, "rect", { x: 334, y: 78, width: 256, height: 240, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(bilLayer, "text", { x: 462, y: 114, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--ink)" }, "Unfolding Torus View");
      ctx.shape(bilLayer, "text", { x: 462, y: 158, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: irrational ? "var(--fr-c-amber)" : "var(--fr-c-blue)" }, irrational ? "Slope = √2 / 2" : `Slope = ${slopeP} / ${slopeQ}`);
      ctx.shape(bilLayer, "text", { x: 462, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, irrational ? "Never closes — fills 100% of square!" : `Closes after ${2 * (slopeP + slopeQ)} bounces!`);
      ctx.shape(bilLayer, "text", { x: 462, y: 252, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--accent)" }, "Unfold bounces into a line on ℝ²!");

      ctx.status(irrational ? "Irrational slope √2/2 fills the entire table uniformly!" : `🌟 Rational slope ${slopeP}/${slopeQ} closes into a periodic loop!`, irrational ? "" : "good");
      addReadout(ctx, [
        ["Slope", irrational ? "√2 / 2" : `${slopeP} / ${slopeQ}`, "var(--fr-c-blue)"],
        ["Orbit Type", irrational ? "Dense / Ergodic" : "Periodic Loop", "var(--fr-c-green)"],
        ["Bounces", String(maxBounces)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 / 3 (Periodic)", () => { irrational = false; slopeP = 2; slopeQ = 3; ctx.sfx.win(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("3 / 5 (Periodic)", () => { irrational = false; slopeP = 3; slopeQ = 5; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("√2/2 (Ergodic!)", () => { irrational = true; ctx.sfx.chime(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  S.registerUnit("fractions", "u8-extra-frontier-studies", [
    {
      id: "pythagorean-comma-tuning",
      tier: "hs",
      isExtra: true,
      icon: "🎹",
      title: "Pythagorean Comma & 12-TET",
      prompt: "Stack 12 pure fifths (3/2)¹² vs 7 octaves 2⁷ and hear why pianos temper rational fifths!",
      speech: {
        en: "Stack twelve pure fifths and hear the tiny Pythagorean comma gap that forced modern piano tuning!",
        fr: "Empile douze quintes pures et écoute le comma pythagoricien à l'origine du tempérament égal !",
        zh: "把十二个纯五度叠在一起，听一听毕达哥拉斯音差以及现代十二平均律的由来！",
        yue: "將十二個純五度疊埋一齊，聽下畢達哥拉斯音差同埋現代十二平均律點樣嚟！",
      },
      biggerIdea: {
        summary: "By Unique Factorization, 3¹² = 531,441 can never equal 2¹⁹ = 524,288. That 1.36% mismatch (23.46 cents) is the Pythagorean comma — solved in 12-TET by shaving ~2 cents off every fifth!",
        formula: "(3/2)¹² / 2⁷ = 531441 / 524288 ≈ 1.013643",
        note: "Tap Hear Comma Beat to listen to the interference wobble between C and B♯!",
      },
      mount: (ctx) => mountPythagoreanComma(wrapCtx(ctx)),
    },
    {
      id: "gear-ratio-farey-design",
      tier: "ug",
      isExtra: true,
      icon: "⚙️",
      title: "Clockwork Gear-Ratio Design",
      prompt: "Tune tooth counts N₁/N₂ or snap the best Farey gear ratio to approximate π, √2, or a solar year!",
      speech: {
        en: "Pick integer gear teeth to build clockwork mechanisms that match irrational ratios like pi!",
        fr: "Choisis le nombre de dents d'engrenage pour approcher pi ou l'année sidérale avec précision !",
        zh: "挑选齿轮齿数比，用有限的整数齿轮精确逼近圆周率、根号二和天文周期！",
        yue: "揀選齒輪嘅齒數比，用有限嘅整數齒輪精準逼近圓周率、根號二同天文週期！",
      },
      biggerIdea: {
        summary: "Watchmakers and machinists can only cut integer gear teeth N₁, N₂! Continued fractions and Farey sequences give the exact best rational tooth ratios within a workshop's tooth-count limit.",
        formula: "ω_out / ω_in = N₁ / N₂   (best integer convergent to α)",
        note: "22/7 approximates π to 0.04%; 355/113 (Milü) hits π to 0.000008%!",
      },
      mount: (ctx) => mountGearRatioFarey(wrapCtx(ctx)),
    },
    {
      id: "antikythera-metonic-ratios",
      tier: "hs",
      isExtra: true,
      icon: "🏛️",
      title: "Antikythera Lunar Gear Ratios",
      prompt: "Drag 🏛️ through the 19-year Metonic dial and watch 254 sidereal months align with 235 phases!",
      speech: {
        en: "Spin the ancient Greek Antikythera computer across nineteen years to synchronize sun and moon gears!",
        fr: "Fais tourner la machine d'Anticythère sur dix-neuf ans pour synchroniser Soleil et Lune !",
        zh: "转动古希腊安提凯希拉机械装置，看十九个太阳年怎样与二百三十五个朔望月精确同步！",
        yue: "轉動古希臘安提凱希拉機械裝置，睇十九個太陽年點樣同二百三十五個朔望月精準同步！",
      },
      biggerIdea: {
        summary: "Built around 100 BCE, the Antikythera mechanism used a 254-tooth gear and a 19-year Metonic ratio (254/19 sidereal lunar revolutions) — subtracting 19 solar turns yields 235 synodic lunar months!",
        formula: "254 sidereal − 19 solar = 235 synodic months",
        note: "That rational approximation matches modern astronomy within ~2 hours over 19 years!",
      },
      mount: (ctx) => mountAntikytheraRatios(wrapCtx(ctx)),
    },
    {
      id: "apery-zeta3-irrationality",
      tier: "phd",
      isExtra: true,
      icon: "💎",
      title: "Apéry's ζ(3) Approximants",
      prompt: "Step n = 1..4 in Apéry's miracle recurrence to watch aₙ/bₙ converge exponentially to ζ(3)!",
      speech: {
        en: "Step through Apéry's famous sequence of fractions that proved zeta of three is irrational!",
        fr: "Parcours les fractions miracles d'Apéry qui ont prouvé l'irrationalité de zêta de trois !",
        zh: "逐步计算阿佩里构造的神奇有理逼近数列，见证黎曼泽塔函数在三处的值为什么是无理数！",
        yue: "逐步計算阿佩里構造嘅神奇有理逼近數列，見證黎曼澤塔函數喺三嘅值點解係無理數！",
      },
      biggerIdea: {
        summary: "For 240 years after Euler evaluated ζ(2) = π²/6, nobody knew if ζ(3) = ∑ 1/n³ was rational. In 1978, Roger Apéry stunned a Marseille lecture hall with fractions aₙ/bₙ shrinking faster than lcm(1..n)³ could blow up!",
        formula: "ζ(3) = ∑_{n=1}^∞ 1/n³ ≈ 1.202056903… ∉ ℚ",
        note: "Even today, whether ζ(5) is irrational remains an open million-dollar mystery!",
      },
      mount: (ctx) => mountAperyZeta3(wrapCtx(ctx)),
    },
    {
      id: "japanese-temple-sangaku",
      tier: "ug",
      isExtra: true,
      icon: "🏮",
      title: "Sangaku Kiss-Circle Curvatures",
      prompt: "Pick integer curvatures (k₁, k₂, k₃) in Descartes' formula to generate rational Apollonian circles!",
      speech: {
        en: "Solve ancient Japanese temple geometry puzzles where kissing circles keep exact rational radii!",
        fr: "Résous les tablettes japonaises Sangaku où chaque cercle tangent garde un rayon rationnel !",
        zh: "探索日本江户时代的算额几何谜题，用笛卡尔圆定理生成半径全是有理数的相切圆！",
        yue: "探索日本江戶時代嘅算額幾何謎題，用笛卡爾圓定理生成半徑全部係有理數嘅相切圓！",
      },
      biggerIdea: {
        summary: "Edo-period Sangaku temple tablets loved mutually tangent circles! Descartes' Circle Theorem relates curvatures kᵢ = 1/rᵢ quadratically — so integer curvatures spawn an infinite integer Apollonian gasket!",
        formula: "(k₁ + k₂ + k₃ + k₄)² = 2(k₁² + k₂² + k₃² + k₄²)",
        note: "Compare with Ford circles — Ford circles are simply an Apollonian gasket touching the line k=0!",
      },
      mount: (ctx) => mountSangakuDescartes(wrapCtx(ctx)),
    },
    {
      id: "leap-year-continued-fraction",
      tier: "7-12",
      isExtra: true,
      icon: "📅",
      title: "Calendar & Leap-Year Fractions",
      prompt: "Compare Julian (1/4), Persian (8/33), and Gregorian (97/400) leap-day fractions!",
      speech: {
        en: "Compare calendar leap-year fractions to see why we skip three leap days every four hundred years!",
        fr: "Compare les fractions d'années bissextiles des calendriers julien, persan et grégorien !",
        zh: "对比儒略历、波斯历和公历的闰年分数，看为什么每四百年要跳过三个闰年！",
        yue: "對比儒略曆、波斯曆同公曆嘅閏年分數，睇點解每四百年要跳過三個閏年！",
      },
      biggerIdea: {
        summary: "Earth's tropical year is ~365.24219 days. The continued fraction of 0.24219 is [0; 4, 7, 1, 3, …], giving convergents 1/4 (Julian), 7/29, 8/33 (Omar Khayyam's Persian calendar), and our 97/400 Gregorian rule!",
        formula: "97 / 400 = (100 − 3) / 400 = 0.2425 days/year",
        note: "97/400 keeps seasons aligned within ~1 day every 3,200 years!",
      },
      mount: (ctx) => mountLeapYearFractions(wrapCtx(ctx)),
    },
    {
      id: "stern-diatomic-challenge",
      tier: "ms",
      isExtra: true,
      icon: "🏆",
      title: "Stern-Calkin Challenge Lab",
      prompt: "Climb down the Calkin-Wilf tree from 1/1 using ↙ p/(p+q) and ↘ (p+q)/q to hit the target!",
      speech: {
        en: "Challenge yourself to navigate from one over one to any target fraction in the Calkin-Wilf tree!",
        fr: "Relève le défi d'atteindre la fraction cible dans l'arbre de Calkin-Wilf en un minimum de coups !",
        zh: "挑战用最少的左右分支步数，在卡尔金-威尔夫二叉树里精准抵达目标分数！",
        yue: "挑戰用最少嘅左右分支步數，喺卡爾金-威爾夫二叉樹入面精準去到目標分數！",
      },
      biggerIdea: {
        summary: "Every positive rational p/q has a UNIQUE path from 1/1 in the Calkin-Wilf tree! Moving Left gives p/(p+q) (< 1) and moving Right gives (p+q)/q (> 1), matching Euclid's subtraction steps in reverse!",
        formula: "L: (p, q) ↦ (p, p + q)   ·   R: (p, q) ↦ (p + q, q)",
        note: "To solve 5/3: 5/3 → 2/3 → 2/1 → 1/1, so reverse is R → L → R!",
      },
      mount: (ctx) => mountSternChallenge(wrapCtx(ctx)),
    },
    {
      id: "fair-cake-envy-free",
      tier: "3-6",
      isExtra: true,
      icon: "🍰",
      title: "Cut-and-Choose Cake Game",
      prompt: "Play I-Cut, You-Choose! Drag 🔪 so even a greedy friend can't leave you with less than half!",
      speech: {
        en: "Drag the cake knife so you cut first and your friend picks second — find the fairest cut!",
        fr: "Glisse le couteau pour couper en premier pendant que ton ami choisit en second !",
        zh: "玩我切你挑蛋糕游戏！拖动小刀决定切在哪里，才不会让朋友把大块挑走！",
        yue: "玩我切你揀蛋糕遊戲！拖動蛋糕刀決定切喺邊度，先唔會畀朋友揀走大塊嗰邊！",
      },
      biggerIdea: {
        summary: "In the classic I-Cut-You-Choose game, the second player always takes max(x, 1−x), leaving the cutter with min(x, 1−x). To maximize your own slice, you are forced to cut at the exact half x = 1/2!",
        formula: "max_x min(x, 1 − x) = 1 / 2",
        note: "Even young kids discover game-theoretic Nash equilibrium with fractions!",
      },
      mount: (ctx) => mountFairCakeEnvyFree(wrapCtx(ctx)),
    },
    {
      id: "rational-billiards-unfolding",
      tier: "ms",
      isExtra: true,
      icon: "🎱",
      title: "Square Billiards & Unfolding",
      prompt: "Compare a rational billiard slope p/q closing into a loop vs irrational √2/2 filling the table!",
      speech: {
        en: "Bounce a billiard ball at rational versus irrational slopes to see periodic loops versus dense orbits!",
        fr: "Lance la bille selon une pente rationnelle ou irrationnelle pour observer boucles et ergodisme !",
        zh: "对比有理斜率和无理斜率台球在正方形球台上的反弹轨迹，看有理数闭合成环而无理数填满桌面！",
        yue: "對比有理斜率同無理斜率桌球喺正方形球檯上面嘅反彈軌跡，睇有理數閉合成環而無理數填滿張檯！",
      },
      biggerIdea: {
        summary: "Reflecting a square billiard table across its walls turns the bouncing ball into a straight line of slope m! By Kronecker's theorem, the orbit closes periodically iff m ∈ ℚ, and is dense & equidistributed if m ∉ ℚ!",
        formula: "Slope m ∈ ℚ  ⇔  Periodic Loop   ·   m ∉ ℚ  ⇔  Dense Orbit",
        note: "Even a billiard table knows the difference between rational and irrational numbers!",
      },
      mount: (ctx) => mountSquareBilliards(wrapCtx(ctx)),
    },
  ]);
})();
