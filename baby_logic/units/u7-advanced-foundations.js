/* Unit 7 (PhD): Proof Complexity, HoTT, Quantum Lattice, Belnap, Default Logic, SMT, Topos & Reverse Math (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLogicKit;
  const { clamp, wrapCtx, addReadout, ctrlRow, callout, svgBtn } = K;

  // 7.1: Pigeonhole Resolution Lower Bounds
  function mountPigeonholeResolutionBounds(ctx) {
    let holes = 3; // n holes, n+1 pigeons
    let selectedPigeon = 3;
    let placement = [0, 1, 2, -1]; // pigeon -> hole (-1 = unassigned)

    const svg = ctx.svg("Pigeonhole resolution complexity visualizer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function resetPlacement(n) {
      placement = Array.from({ length: n + 1 }, (_, i) => (i < n ? i : -1));
      selectedPigeon = n;
    }

    function render() {
      layer.replaceChildren();
      const pigeons = holes + 1;
      if (placement.length !== pigeons) resetPlacement(holes);
      const clauses = pigeons + holes * ((pigeons * (pigeons - 1)) / 2);
      const minResWidth = Math.ceil(holes / 2) + 1;
      const treeLowerBound = Math.pow(2, holes);

      const holeOccupants = Array.from({ length: holes }, (_, h) =>
        placement.map((ph, p) => (ph === h ? p : -1)).filter((p) => p >= 0),
      );
      const clashHole = holeOccupants.findIndex((occ) => occ.length > 1);

      callout(
        ctx,
        layer,
        320,
        28,
        clashHole >= 0
          ? `PHP Conflict in Hole ${clashHole + 1}: ¬x_{${holeOccupants[clashHole][0] + 1},${clashHole + 1}} ∨ ¬x_{${holeOccupants[clashHole][1] + 1},${clashHole + 1}}!`
          : `Tap a pigeon (P${selectedPigeon + 1} selected), then tap a hole to place it!`,
        {
          fontSize: 13.5,
          bg: clashHole >= 0 ? "var(--l-coral-soft)" : "var(--l-panel)",
          color: clashHole >= 0 ? "var(--l-coral-ink)" : "var(--l-ink)",
        },
      );

      // Clickable pigeons
      for (let p = 0; p < pigeons; p++) {
        const px = 44 + p * ((552 - 64) / Math.max(1, pigeons - 1));
        const assigned = placement[p];
        const inClash = assigned >= 0 && holeOccupants[assigned]?.length > 1;
        svgBtn(ctx, layer, px - 30, 62, 60, 60, `🕊️ P${p + 1}`, () => {
          selectedPigeon = p;
          ctx.sfx.pop();
          render();
        }, {
          sub: assigned >= 0 ? `→ H${assigned + 1}` : "Free",
          active: selectedPigeon === p,
          fill: inClash ? "var(--l-coral-soft)" : selectedPigeon === p ? "var(--l-sky-soft)" : "var(--l-on-soft)",
          stroke: inClash ? "var(--l-coral)" : selectedPigeon === p ? "var(--l-sky)" : "var(--l-on)",
        });
      }

      // Clickable holes
      for (let h = 0; h < holes; h++) {
        const hx = 68 + h * ((504 - 68) / Math.max(1, holes - 1));
        const occ = holeOccupants[h];
        const crowded = occ.length > 1;
        svgBtn(ctx, layer, hx - 40, 160, 80, 64, `Hole ${h + 1}`, () => {
          placement[selectedPigeon] = h;
          if (holeOccupants[h].length >= 1 && !occ.includes(selectedPigeon)) ctx.sfx.whoosh();
          else ctx.sfx.pop();
          render();
        }, {
          sub: occ.length ? occ.map((p) => `P${p + 1}`).join("+") : "Empty",
          active: occ.length === 1,
          fill: crowded ? "var(--l-coral-soft)" : occ.length === 1 ? "var(--l-on-soft)" : "var(--l-card)",
          stroke: crowded ? "var(--l-coral)" : occ.length === 1 ? "var(--l-on)" : "var(--l-line)",
          ink: crowded ? "var(--l-coral-ink)" : "var(--l-ink)",
        });
      }

      ctx.shape(layer, "rect", { x: 48, y: 256, width: 544, height: 108, rx: 16, fill: "var(--l-coral-soft)", stroke: "var(--l-coral)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 320, y: 290, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-coral-ink)" }, `Haken (1985): Resolution Size ≥ 2^{Ω(${holes})} ≈ ${treeLowerBound} steps`);
      ctx.shape(layer, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-ink)" }, `CNF Clauses: ${clauses}   |   Required Clause Width ≥ ${minResWidth}`);
      ctx.shape(layer, "text", { x: 320, y: 342, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--l-muted)" }, "Counting needs exponential resolution proofs (Extended Frege is poly!)");

      ctx.status(
        clashHole >= 0
          ? `PHP(${pigeons}, ${holes}) collision in Hole ${clashHole + 1}! Resolution refutation size ≥ ${treeLowerBound}.`
          : `PHP(${pigeons}, ${holes}): place P${selectedPigeon + 1} into a hole to trigger the PHP conflict!`,
        "warn",
      );
      addReadout(ctx, [
        ["Pigeons / Holes", `${pigeons} / ${holes}`],
        ["CNF Clauses", String(clauses)],
        ["Res. Lower Bound", `≥ ${treeLowerBound}`, "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["2", "n = 2"], ["3", "n = 3"], ["4", "n = 4"], ["5", "n = 5"], ["6", "n = 6"]], "3", (v) => {
        holes = Number(v);
        resetPlacement(holes);
        render();
      }),
    );
    render();
  }

  // 7.2: HoTT Paths as Equality (Draggable homotopy control handle)
  function mountHottPathsEquality(ctx) {
    const ctrl = { x: 320, y: 120 };
    let loopMode = "CONCAT"; // CONCAT | INVERSE | UNIVALENCE

    const svg = ctx.svg("Homotopy type theory paths as equality", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const hCtrl = ctx.handle(handleLayer, ctrl.x, ctrl.y, {
      color: "#6d28d9",
      r: 13,
      hitR: 25,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag 2-path homotopy deformation handle" },
      onDrag: {
        onMove: (px, py) => {
          ctrl.x = clamp(px, 140, 500);
          ctrl.y = clamp(py, 74, 300);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const a = { x: 112, y: 204 };
      const b = { x: 528, y: 204 };
      const m = { x: 320, y: 204 };

      callout(ctx, layer, 320, 34, "Drag α to deform a 2-path (homotopy α : p = q) between equality paths!", { fontSize: 13 });

      if (loopMode === "CONCAT") {
        ctx.shape(layer, "path", { d: `M ${a.x} ${a.y} Q ${(a.x + ctrl.x) / 2} ${ctrl.y - 30} ${m.x} ${m.y}`, fill: "none", stroke: "var(--l-sky)", "stroke-width": 4 });
        ctx.shape(layer, "path", { d: `M ${m.x} ${m.y} Q ${(b.x + ctrl.x) / 2} ${ctrl.y + 40} ${b.x} ${b.y}`, fill: "none", stroke: "var(--l-on)", "stroke-width": 4 });
        ctx.shape(layer, "path", { d: `M ${a.x} ${a.y} Q ${ctrl.x} ${ctrl.y} ${b.x} ${b.y}`, fill: "none", stroke: "var(--l-violet)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
        ctx.shape(layer, "circle", { cx: m.x, cy: m.y, r: 8, fill: "var(--l-amber)" });
        ctx.shape(layer, "text", { x: m.x, y: m.y + 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-ink)" }, "b (midpoint)");
        callout(ctx, layer, 320, 354, "Path Concatenation (Transitivity):  p : a = b,  q : b = c  ⇒  p · q : a = c", { fontSize: 13 });
      } else if (loopMode === "INVERSE") {
        ctx.shape(layer, "path", { d: `M ${a.x} ${a.y} Q ${ctrl.x} ${ctrl.y} ${b.x} ${b.y}`, fill: "none", stroke: "var(--l-sky)", "stroke-width": 4 });
        ctx.shape(layer, "path", { d: `M ${b.x} ${b.y} Q ${ctrl.x} ${408 - ctrl.y} ${a.x} ${a.y}`, fill: "none", stroke: "var(--l-coral)", "stroke-width": 3.2, "stroke-dasharray": "5 4" });
        callout(ctx, layer, 320, 354, "Path Inverse (Symmetry):  p : a = b  ⇒  p⁻¹ : b = a,   p · p⁻¹ = refl_a", { fontSize: 13 });
      } else {
        ctx.shape(layer, "rect", { x: 140, y: 110, width: 140, height: 140, rx: 22, fill: "var(--l-sky-soft)", stroke: "var(--l-sky)", "stroke-width": 2.6 });
        ctx.shape(layer, "rect", { x: 360, y: 110, width: 140, height: 140, rx: 22, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 2.6 });
        ctx.shape(layer, "text", { x: 210, y: 186, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--l-sky-ink)" }, "Type A");
        ctx.shape(layer, "text", { x: 430, y: 186, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--l-on-ink)" }, "Type B");
        ctx.shape(layer, "path", { d: `M 280 180 Q ${ctrl.x} ${ctrl.y} 360 180`, fill: "none", stroke: "var(--l-violet)", "stroke-width": 3.6 });
        callout(ctx, layer, 320, 354, "Univalence Axiom:  ua : (A ≃ B) ≃ (A =_𝒰 B)", { fontSize: 14 });
      }

      if (loopMode !== "UNIVALENCE") {
        ctx.shape(layer, "circle", { cx: a.x, cy: a.y, r: 10, fill: "var(--l-ink)" });
        ctx.shape(layer, "text", { x: a.x, y: a.y + 26, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, "a");
        ctx.shape(layer, "circle", { cx: b.x, cy: b.y, r: 10, fill: "var(--l-ink)" });
        ctx.shape(layer, "text", { x: b.x, y: b.y + 26, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, loopMode === "CONCAT" ? "c" : "b");
      }

      K.moveHandle(hCtrl, ctrl.x, ctrl.y);
      ctx.status("In HoTT, equalities are geometric paths, and higher equalities are homotopies!", "good");
      addReadout(ctx, [
        ["Operation", loopMode],
        ["2-Path Handle", `(${Math.round(ctrl.x)}, ${Math.round(ctrl.y)})`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["CONCAT", "p · q"], ["INVERSE", "p⁻¹"], ["UNIVALENCE", "Univalence"]], "CONCAT", (v) => {
        loopMode = v;
        render();
      }),
    );
    render();
  }

  // 7.3: Quantum Non-Distributive Lattice (Birkhoff-von Neumann)
  function mountQuantumBirkhoffLattice(ctx) {
    let angleDeg = 45; // angle of subspace P relative to Q (0°) and R (90°)
    const svg = ctx.svg("Quantum non-distributive subspace lattice", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 182;
    const cy = 204;
    const R = 114;

    function posOf(deg) {
      const rad = (deg * Math.PI) / 180;
      return { x: cx + Math.cos(rad) * R, y: cy - Math.sin(rad) * R };
    }

    const hP = ctx.handle(handleLayer, posOf(angleDeg).x, posOf(angleDeg).y, {
      color: "#6d28d9",
      r: 13,
      hitR: 25,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag quantum subspace angle P" },
      onDrag: {
        onMove: (px, py) => {
          let deg = (Math.atan2(cy - py, px - cx) * 180) / Math.PI;
          if (deg < 0) deg += 360;
          angleDeg = clamp(Math.round(deg / 5) * 5, 0, 90);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const aligned = angleDeg === 0 || angleDeg === 90;

      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--l-card)", stroke: "var(--l-line)", "stroke-width": 1.6 });
      // Q = Horizontal (|0>), R = Vertical (|1>)
      ctx.shape(layer, "line", { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: "var(--l-sky)", "stroke-width": 3.2 });
      ctx.shape(layer, "line", { x1: cx, y1: cy - R, x2: cx, y2: cy + R, stroke: "var(--l-on)", "stroke-width": 3.2 });
      ctx.shape(layer, "text", { x: cx + R + 8, y: cy + 5, "font-size": 13, "font-weight": 900, fill: "var(--l-sky-ink)" }, "Q (|0⟩)");
      ctx.shape(layer, "text", { x: cx, y: cy - R - 12, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--l-on-ink)" }, "R (|1⟩)");

      const pt = posOf(angleDeg);
      const ptOpp = posOf(angleDeg + 180);
      ctx.shape(layer, "line", { x1: ptOpp.x, y1: ptOpp.y, x2: pt.x, y2: pt.y, stroke: "var(--l-violet)", "stroke-width": 4 });

      // Right-hand evaluation panel cleanly separated to the right of Q (|0⟩)
      ctx.shape(layer, "rect", { x: 368, y: 66, width: 250, height: 266, rx: 16, fill: aligned ? "var(--l-on-soft)" : "var(--l-amber-soft)", stroke: aligned ? "var(--l-on)" : "var(--l-amber)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 493, y: 106, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, `Subspace P at ${angleDeg}°`);
      ctx.shape(layer, "text", { x: 493, y: 148, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--l-on-ink)" }, "P ∧ (Q ∨ R) = P ∧ ℂ² = P");
      ctx.shape(layer, "text", { x: 493, y: 190, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: aligned ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, aligned ? "(P ∧ Q) ∨ (P ∧ R) = P" : "(P ∧ Q) ∨ (P ∧ R) = 0 ∨ 0 = 0!");
      ctx.shape(layer, "text", { x: 493, y: 244, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: aligned ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, aligned ? "Commutes (Distributes ✓)" : "NON-DISTRIBUTIVE! P ≠ 0");
      ctx.shape(layer, "text", { x: 493, y: 286, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--l-muted)" }, "Birkhoff–von Neumann (1936)");

      K.moveHandle(hP, pt.x, pt.y);
      ctx.status(aligned ? "Aligned with basis axis — distributivity holds classically." : `Superposition ${angleDeg}° breaks Boolean distributivity: P ≠ 0!`, aligned ? "good" : "warn");
      addReadout(ctx, [
        ["Angle θ", `${angleDeg}°`],
        ["P ∧ (Q ∨ R)", "P"],
        ["(P∧Q) ∨ (P∧R)", aligned ? "P" : "0 (Fail!)", aligned ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("45° Superposition", () => { angleDeg = 45; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("0° Classical |0⟩", () => { angleDeg = 0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.4: Paraconsistent & Belnap 4-Valued Logic
  function mountParaconsistentBelnap4Val(ctx) {
    const vals = ["T", "F", "B", "N"]; // True, False, Both (Paraconsistent), Neither
    let a = "B";
    let b = "F";

    const svg = ctx.svg("Belnap 4-valued paraconsistent bilattice", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    const neg = { T: "F", F: "T", B: "B", N: "N" };
    function meetTruth(x, y) {
      if (x === "F" || y === "F") return "F";
      if (x === y) return x;
      if (x === "T") return y;
      if (y === "T") return x;
      return "F"; // B ∧ N = F in Belnap truth order
    }
    function joinTruth(x, y) {
      if (x === "T" || y === "T") return "T";
      if (x === y) return x;
      if (x === "F") return y;
      if (y === "F") return x;
      return "T"; // B ∨ N = T
    }

    function render() {
      layer.replaceChildren();
      const notA = neg[a];
      const aAndNotA = meetTruth(a, notA);
      // In FDE / LP, contradiction A ∧ ¬A does NOT entail arbitrary B!
      const explodes = false;

      callout(ctx, layer, 320, 34, "Belnap 4-Valued Lattice: { T, F, Both (⊤/⊥), Neither }", { fontSize: 14.5 });

      svgBtn(ctx, layer, 76, 84, 210, 74, `A = ${a}`, () => { a = vals[(vals.indexOf(a) + 1) % 4]; ctx.sfx.pop(); render(); }, { sub: "Tap to cycle {T, F, B, N}", active: a === "B" || a === "T" });
      svgBtn(ctx, layer, 354, 84, 210, 74, `Unrelated B = ${b}`, () => { b = vals[(vals.indexOf(b) + 1) % 4]; ctx.sfx.pop(); render(); }, { sub: "Tap to cycle {T, F, B, N}", active: b === "T" });

      ctx.shape(layer, "rect", { x: 64, y: 190, width: 512, height: 158, rx: 18, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 320, y: 230, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-ink)" }, `¬A = ${notA}   |   A ∧ ¬A = ${aAndNotA}`);
      ctx.shape(layer, "text", { x: 320, y: 266, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-on-ink)" }, a === "B" && b === "F" ? "A ∧ ¬A is BOTH-true, yet B stays FALSE — NO EXPLOSION!" : "Paraconsistent Entailment: A ∧ ¬A ⊭ B");
      ctx.shape(layer, "text", { x: 320, y: 300, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--l-muted)" }, `A ∨ ¬A = ${joinTruth(a, notA)}  (When A=Neither, Excluded Middle also suspends!)`);

      ctx.status(explodes ? "Exploded" : `Safe! A=${a}, ¬A=${notA}, A∧¬A=${aAndNotA} never forces unrelated B=${b}.`, "good");
      addReadout(ctx, [
        ["A / ¬A", `${a} / ${notA}`],
        ["A ∧ ¬A", aAndNotA],
        ["Explosion?", "BLOCKED ✓", "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Cycle A", () => { a = vals[(vals.indexOf(a) + 1) % 4]; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Set Both (B)", () => { a = "B"; b = "F"; ctx.sfx.win(); render(); }),
    ]);
    render();
  }

  // 7.5: Non-Monotonic Default Logic (Tweety)
  function mountNonmonotonicDefaultLogic(ctx) {
    let isBird = true;
    let isPenguin = false;
    let brokenWing = false;

    const svg = ctx.svg("Non-monotonic default logic Tweety", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const blocked = !isBird || isPenguin || brokenWing;
      const flies = isBird && !blocked;

      callout(ctx, layer, 320, 34, "Default Rule:  Bird(x) : Flies(x) / Flies(x)   (Blocked by exceptions!)", { fontSize: 13.5 });

      svgBtn(ctx, layer, 44, 78, 170, 70, "Bird(Tweety)", () => { isBird = !isBird; ctx.sfx.pop(); render(); }, { sub: isBird ? "Fact: TRUE" : "Fact: FALSE", active: isBird });
      svgBtn(ctx, layer, 234, 78, 170, 70, "Penguin(Tweety)", () => { isPenguin = !isPenguin; ctx.sfx.whoosh(); render(); }, { sub: isPenguin ? "Exception ON" : "Not Penguin", active: isPenguin });
      svgBtn(ctx, layer, 424, 78, 170, 70, "BrokenWing(Tweety)", () => { brokenWing = !brokenWing; ctx.sfx.whoosh(); render(); }, { sub: brokenWing ? "Exception ON" : "Healthy", active: brokenWing });

      ctx.shape(layer, "rect", {
        x: 44,
        y: 184,
        width: 552,
        height: 168,
        rx: 18,
        fill: flies ? "var(--l-on-soft)" : "var(--l-amber-soft)",
        stroke: flies ? "var(--l-on)" : "var(--l-amber)",
        "stroke-width": 2.4,
      });
      ctx.shape(layer, "text", { x: 320, y: 234, "text-anchor": "middle", "font-size": 34, fill: "var(--l-ink)" }, flies ? "🐦✈️" : "🐧");
      ctx.shape(layer, "text", { x: 320, y: 276, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: flies ? "var(--l-on-ink)" : "var(--l-amber-ink)" }, flies ? "Extension: Flies(Tweety) = TRUE" : "Conclusion Retracted! ¬Flies(Tweety)");
      ctx.shape(layer, "text", { x: 320, y: 306, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--l-muted)" }, "Adding new facts SHRANK the set of conclusions");
      ctx.shape(layer, "text", { x: 320, y: 326, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--l-muted)" }, "— violating classical monotonicity!");

      ctx.status(flies ? "Default extension fires: Tweety flies." : "New exception retracted Flies(Tweety)!", flies ? "good" : "warn");
      addReadout(ctx, [
        ["Facts", `${isBird ? "Bird " : ""}${isPenguin ? "Penguin " : ""}${brokenWing ? "BrokenWing" : ""}` || "None"],
        ["Flies(Tweety)", flies ? "INFERRED" : "RETRACTED", flies ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Add Penguin Fact", () => { isBird = true; isPenguin = !isPenguin; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Clear Exceptions", () => { isBird = true; isPenguin = false; brokenWing = false; ctx.sfx.win(); render(); }),
    ]);
    render();
  }

  // 7.6: Automated SMT Nelson-Oppen Theory Combination
  function mountNelsonOppenSmt(ctx) {
    let eufNeq = true; // f(x) ≠ f(y) vs f(x) = f(y)
    let liaTight = true; // x ≤ y ∧ y ≤ x vs x ≤ y
    let sharedEq = false; // propagates x = y from LIA to EUF

    const svg = ctx.svg("Nelson-Oppen SMT theory combination", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const canDeduceEq = liaTight;
      const effectiveEq = sharedEq && canDeduceEq;
      const clash = effectiveEq && eufNeq;

      callout(
        ctx,
        layer,
        320,
        28,
        clash
          ? "UNSAT (⊥)! Shared x = y triggers EUF congruence f(x) = f(y) ⊥ f(x) ≠ f(y)!"
          : "Tap T₁ (EUF), T₂ (LIA), or the Shared Equality bridge to propagate!",
        {
          fontSize: 13,
          bg: clash ? "var(--l-coral-soft)" : "var(--l-panel)",
          color: clash ? "var(--l-coral-ink)" : "var(--l-ink)",
        },
      );

      svgBtn(ctx, layer, 24, 68, 250, 140, "Theory T₁: EUF", () => {
        eufNeq = !eufNeq;
        ctx.sfx.pop();
        render();
      }, {
        sub: eufNeq
          ? effectiveEq
            ? "f(x)=f(y) ⊥ f(x)≠f(y)!"
            : "Formula: f(x) ≠ f(y)"
          : "Formula: f(x) = f(y)",
        active: !clash,
        fill: clash ? "var(--l-coral-soft)" : "var(--l-sky-soft)",
        stroke: clash ? "var(--l-coral)" : "var(--l-sky)",
        ink: clash ? "var(--l-coral-ink)" : "var(--l-sky-ink)",
      });

      svgBtn(ctx, layer, 366, 68, 250, 140, "Theory T₂: LIA", () => {
        liaTight = !liaTight;
        if (!liaTight) sharedEq = false;
        ctx.sfx.pop();
        render();
      }, {
        sub: liaTight ? "x ≤ y ∧ y ≤ x  ⊢  x = y" : "x ≤ y  (x = y not forced)",
        active: liaTight,
        fill: "var(--l-on-soft)",
        stroke: "var(--l-on)",
        ink: "var(--l-on-ink)",
      });

      svgBtn(
        ctx,
        layer,
        196,
        228,
        248,
        66,
        effectiveEq ? "Shared Equality: x = y ✓" : canDeduceEq ? "Share Equality x = y ◀" : "No Shared Equality",
        () => {
          if (canDeduceEq) {
            sharedEq = !sharedEq;
            ctx.sfx.win();
          } else {
            liaTight = true;
            sharedEq = true;
            ctx.sfx.win();
          }
          render();
        },
        {
          sub: effectiveEq ? "Propagated LIA → EUF" : "Tap to share x = y across theories",
          active: effectiveEq,
          fill: effectiveEq ? "var(--l-amber-soft)" : "var(--l-card)",
          stroke: effectiveEq ? "var(--l-amber)" : "var(--l-line)",
          ink: effectiveEq ? "var(--l-amber-ink)" : "var(--l-ink)",
        },
      );

      callout(
        ctx,
        layer,
        320,
        344,
        clash
          ? "Nelson–Oppen found combined UNSAT by exchanging only shared equality x = y!"
          : canDeduceEq
          ? "LIA entails x = y — tap Share Equality to propagate it into EUF!"
          : "With only x ≤ y, both EUF and LIA remain jointly SAT.",
        { fontSize: 13 },
      );

      ctx.status(clash ? "Combined SMT is UNSAT via congruence!" : "Tap theories or Share Equality to step Nelson–Oppen.", clash ? "warn" : "good");
      addReadout(ctx, [
        ["EUF", eufNeq ? "f(x) ≠ f(y)" : "f(x) = f(y)"],
        ["LIA", liaTight ? "x ≤ y ∧ y ≤ x" : "x ≤ y"],
        ["Combined SMT", clash ? "UNSAT (⊥)" : "SAT", clash ? "var(--l-coral-ink)" : "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Share Equality x = y ▶", () => {
        if (!liaTight) liaTight = true;
        sharedEq = !sharedEq;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Reset SAT", () => { eufNeq = true; liaTight = true; sharedEq = false; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.7: Topos Internal Heyting Algebra
  function mountToposSubobjectHeyting(ctx) {
    // Subobject classifier Omega = {0, 0.5, 1} in Set^{•->•}
    const vals = [0, 0.5, 1];
    let p = 0.5;
    let q = 0;

    const svg = ctx.svg("Topos internal Heyting algebra Omega", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    const heytingImp = (a, b) => (a <= b ? 1 : b);
    const heytingNot = (a) => heytingImp(a, 0);

    function render() {
      layer.replaceChildren();
      const notP = heytingNot(p);
      const notNotP = heytingNot(notP);
      const impPQ = heytingImp(p, q);
      const label = (v) => (v === 0.5 ? "½ (Later)" : String(v));

      callout(ctx, layer, 320, 34, "Presheaf Topos Ω = { 0 ≤ ½ ≤ 1 }  (True Later, False Now!)", { fontSize: 14 });

      svgBtn(ctx, layer, 82, 84, 210, 74, `P = ${label(p)}`, () => { p = vals[(vals.indexOf(p) + 1) % 3]; ctx.sfx.pop(); render(); }, { sub: "Tap to cycle 0, ½, 1", active: p > 0 });
      svgBtn(ctx, layer, 348, 84, 210, 74, `Q = ${label(q)}`, () => { q = vals[(vals.indexOf(q) + 1) % 3]; ctx.sfx.pop(); render(); }, { sub: "Tap to cycle 0, ½, 1", active: q > 0 });

      ctx.shape(layer, "rect", { x: 64, y: 190, width: 512, height: 158, rx: 18, fill: "var(--l-violet-soft)", stroke: "var(--l-violet)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 320, y: 230, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-violet-ink)" }, `Internal Negation ¬P = (P ⇒ 0) = ${label(notP)}`);
      ctx.shape(layer, "text", { x: 320, y: 266, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: notNotP === p ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, `Double Negation ¬¬P = ${label(notNotP)}  ${notNotP === p ? "(= P)" : "(≠ P!)"}`);
      ctx.shape(layer, "text", { x: 320, y: 304, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-ink)" }, `Heyting Implication (P ⇒ Q) = ${label(impPQ)}   |   P ∨ ¬P = ${label(Math.max(p, notP))}`);

      ctx.status(notNotP !== p ? "At P = ½, ¬¬P = 1 ≠ ½! Internal logic of a topos is intuitionistic!" : `P=${label(p)}, ¬P=${label(notP)}, P⇒Q=${label(impPQ)}.`, notNotP !== p ? "warn" : "good");
      addReadout(ctx, [
        ["P / ¬P", `${label(p)} / ${label(notP)}`],
        ["¬¬P", label(notNotP), notNotP !== p ? "var(--l-coral-ink)" : "var(--l-on-ink)"],
        ["P ⇒ Q", label(impPQ)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Test P = ½ (Later)", () => { p = 0.5; q = 0; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Cycle P", () => { p = vals[(vals.indexOf(p) + 1) % 3]; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.8: Reverse Mathematics (Big Five Subsystems)
  function mountReverseMathBigFive(ctx) {
    let thmIdx = 0;
    const theorems = [
      { name: "Intermediate Value Theorem (IVT)", sys: 0, sysName: "RCA₀", desc: "Computable bisection works directly inside Recursive Comprehension!" },
      { name: "Weak König's Lemma / Peano ODE Existence", sys: 1, sysName: "WKL₀", desc: "Infinite binary trees have an infinite path — equivalent to Heine-Borel compactness!" },
      { name: "Bolzano-Weierstrass / Sequential Compactness", sys: 2, sysName: "ACA₀", desc: "Arithmetical Comprehension extracts exact limits of bounded sequences!" },
      { name: "Ulm's Theorem / Borel Determinacy (Open)", sys: 3, sysName: "ATR₀", desc: "Arithmetical Transfinite Recursion iterates jumps along well-orderings!" },
      { name: "Silver's Coanalytic Dichotomy", sys: 4, sysName: "Π¹₁-CA₀", desc: "Full Π¹₁ Comprehension captures hyperarithmetic & analytic sets!" },
    ];
    const ladder = ["RCA₀", "WKL₀", "ACA₀", "ATR₀", "Π¹₁-CA₀"];

    const svg = ctx.svg("Reverse mathematics Big Five hierarchy", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const th = theorems[thmIdx];
      callout(ctx, layer, 320, 34, `Over RCA₀:  ${th.name}  ⟺  ${th.sysName}`, { fontSize: 13.5 });

      for (let i = 0; i < 5; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const bx = row === 0 ? 44 + col * 188 : 138 + col * 188;
        const by = 82 + row * 84;
        const active = i === th.sys;
        svgBtn(ctx, layer, bx, by, 174, 64, `${i + 1}. ${ladder[i]}`, () => {
          thmIdx = i;
          ctx.sfx.pop();
          render();
        }, { active });
      }

      ctx.shape(layer, "rect", { x: 48, y: 268, width: 544, height: 84, rx: 14, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 320, y: 315, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--l-ink)" }, th.desc);

      ctx.status(`Reverse Math Equivalence: ${th.name} ⟺ ${th.sysName} over RCA₀.`, "good");
      addReadout(ctx, [
        ["Theorem", th.name],
        ["Subsystem", th.sysName, "var(--l-on-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "IVT"], ["1", "König"], ["2", "Bolzano-W"], ["3", "ATR₀"], ["4", "Π¹₁-CA₀"]], "0", (v) => {
        thmIdx = Number(v);
        render();
      }),
    );
    render();
  }

  const unit7Chapters = [
    {
      id: "pigeonhole-resolution-bounds",
      tier: "phd",
      icon: "🕊️",
      title: "Pigeonhole Resolution Lower Bounds",
      prompt: "Increase holes n to watch pigeonhole resolution clause width and refutation size explode exponentially!",
      speech: {
        en: "Scale up the pigeonhole principle to see why resolution proofs blow up exponentially!",
        fr: "Augmente le principe des tiroirs pour observer l'explosion exponentielle en résolution !",
        zh: "增大抽屉与鸽子规模，看看为什么如此显然的鸽巢原理在归结证明下会指数爆炸！",
        yue: "加大白鴿同窿嘅數量，睇下點解咁明顯嘅鴿巢原理喺歸結證明會指數爆炸！",
      },
      biggerIdea: {
        summary: "Although m > n pigeons obviously cannot fit in n holes, pure propositional Resolution lacks counting—forcing ≥ 2^{Ω(n)} proof steps (Haken 1985)!",
        formula: "Res(PHP_n^{n+1}) ≥ 2^{Ω(n)}   (Width ≥ n/2)",
        note: "This separates Resolution from stronger systems like Cutting Planes and Extended Frege.",
      },
      mount: (ctx) => mountPigeonholeResolutionBounds(wrapCtx(ctx)),
    },
    {
      id: "hott-paths-equality",
      tier: "phd",
      icon: "➰",
      title: "HoTT Paths as Equality",
      prompt: "Drag handle α to deform homotopies between equality paths and inspect composition, inverses, and Univalence!",
      speech: {
        en: "Drag the homotopy handle to deform equality paths and explore Univalence in Homotopy Type Theory!",
        fr: "Glisse la poignée d'homotopie pour déformer les chemins d'égalité en théorie des types !",
        zh: "拖动同伦手柄形变相等路径，直观感受同伦类型论中“路径即相等”与单值公理！",
        yue: "拖動同倫手掣變形相等路徑，感受同倫型別論入面「路徑即相等」同單值公理！",
      },
      biggerIdea: {
        summary: "In Homotopy Type Theory (HoTT), an identity proof p : a =_A b is a path in space A, a proof α : p = q is a 2-path homotopy, and equivalent types are equal!",
        formula: "(A ≃ B) ≃ (A =_𝒰 B)   (Voevodsky Univalence)",
        note: "HoTT turns spaces into types and gives synthetic homotopy theory inside constructive proof assistants.",
      },
      mount: (ctx) => mountHottPathsEquality(wrapCtx(ctx)),
    },
    {
      id: "quantum-birkhoff-lattice",
      tier: "phd",
      icon: "⚛️",
      title: "Quantum Non-Distributive Lattice",
      prompt: "Drag quantum subspace angle P across 0°..90° to break Boolean distributivity P ∧ (Q ∨ R)!",
      speech: {
        en: "Drag the quantum state ray across basis axes to break classical Boolean distributivity!",
        fr: "Glisse le sous-espace quantique pour briser la distributivité booléenne dans le treillis !",
        zh: "拖动量子叠加态子空间角度，见证伯克霍夫-冯诺依曼量子格如何打破布尔分配律！",
        yue: "拖動量子疊加態角度，見證量子格點樣打破經典布林分配律！",
      },
      biggerIdea: {
        summary: "Closed subspaces of Hilbert space form an orthomodular lattice—never distributive! A 45° qubit P lies inside span(|0⟩,|1⟩), yet shares zero overlap with |0⟩ or |1⟩ alone.",
        formula: "P ∧ (Q ∨ R) = P   ≠   0 = (P ∧ Q) ∨ (P ∧ R)",
        note: "Failure of distributivity is the algebraic signature of quantum superposition and non-commuting observables.",
      },
      mount: (ctx) => mountQuantumBirkhoffLattice(wrapCtx(ctx)),
    },
    {
      id: "paraconsistent-belnap-4val",
      tier: "phd",
      icon: "💠",
      title: "Paraconsistent & Belnap 4-Valued",
      prompt: "Cycle A and B across {True, False, Both, Neither} to contain contradictions without explosion!",
      speech: {
        en: "Assign Belnap's four truth values to contain contradictions without logical explosion!",
        fr: "Assigne les quatre valeurs de vérité de Belnap pour contenir les contradictions sans explosion !",
        zh: "在贝尔纳普四值逻辑中切换“真、假、皆是、皆非”，看如何阻断“由矛盾推出一切”！",
        yue: "喺Belnap四值邏輯切換「真、假、兩者、皆非」，睇點樣阻斷矛盾爆炸原理！",
      },
      biggerIdea: {
        summary: "Classical logic suffers Ex Falso Quodlibet (A ∧ ¬A ⊢ B). Belnap's 4-valued bilattice isolates contradictory sensor databases ('Both') without corrupting unrelated facts!",
        formula: "A = Both, B = False   ⇒   A ∧ ¬A = Both  ⊭  B",
        note: "Paraconsistent logics are used in inconsistent database querying and legal reasoning.",
      },
      mount: (ctx) => mountParaconsistentBelnap4Val(wrapCtx(ctx)),
    },
    {
      id: "nonmonotonic-default-logic",
      tier: "phd",
      icon: "🐧",
      title: "Non-Monotonic Default Logic",
      prompt: "Add Penguin or BrokenWing exceptions to watch Tweety's Flies(x) conclusion retract non-monotonically!",
      speech: {
        en: "Add exception facts like Penguin to watch Tweety's default conclusion retract non-monotonically!",
        fr: "Ajoute des exceptions comme Pingouin pour voir les conclusions par défaut se rétracter !",
        zh: "加入“企鹅”或“断翅”新事实，观察非单调缺省逻辑如何撤回“鸟会飞”的结论！",
        yue: "加入「企鵝」或「斷翼」新事實，觀察非單調預設邏輯點樣收回舊結論！",
      },
      biggerIdea: {
        summary: "Classical logic is monotonic (more axioms only add theorems). Reiter's Default Logic allows tentative jumps A : B / B that retract safely if ¬B arrives later.",
        formula: "Bird(x) : Flies(x) / Flies(x)   (retracted by Penguin(x) → ¬Flies(x))",
        note: "Answer Set Programming (ASP) and commonsense AI rely heavily on non-monotonic reasoning.",
      },
      mount: (ctx) => mountNonmonotonicDefaultLogic(wrapCtx(ctx)),
    },
    {
      id: "nelson-oppen-smt",
      tier: "phd",
      icon: "⚙️",
      title: "SMT Nelson-Oppen Combination",
      prompt: "Step equality propagation between EUF and Linear Arithmetic to catch combined unsatisfiability!",
      speech: {
        en: "Step equality sharing between uninterpreted functions and linear arithmetic in Nelson-Oppen SMT!",
        fr: "Partage les égalités entre théories EUF et arithmétique linéaire avec Nelson-Oppen !",
        zh: "单步演示Nelson-Oppen理论组合如何通过共享接口等式x=y让EUF与线性算术联手判定UNSAT！",
        yue: "單步示範Nelson-Oppen理論組合點樣靠共享等式x=y令EUF同線性算術聯手判UNSAT！",
      },
      biggerIdea: {
        summary: "Nelson-Oppen combines disjoint, stably-infinite decision procedures by exchanging ONLY entailed equalities over shared variables!",
        formula: "LIA(x≤y, y≤x) ⊢ x=y  ⇒  EUF(f(x)≠f(y), x=y) ⊢ ⊥",
        note: "Z3 and CVC5 use Nelson-Oppen (and CDCL(T)) under the hood to verify software and hardware.",
      },
      mount: (ctx) => mountNelsonOppenSmt(wrapCtx(ctx)),
    },
    {
      id: "topos-subobject-heyting",
      tier: "phd",
      icon: "📐",
      title: "Topos Internal Heyting Algebra",
      prompt: "Cycle truth values in Ω = {0, ½, 1} of the arrow topos Set^{•→•} to see internal ¬¬P ≠ P!",
      speech: {
        en: "Test truth values in the subobject classifier of a presheaf topos where double negation fails!",
        fr: "Teste le classificateur de sous-objets Oméga d'un topos où la double négation échoue !",
        zh: "在箭头预层拓扑斯的子对象分类子Ω={0,½,1}上计算内蕴蕴含，看看为什么¬¬P≠P！",
        yue: "喺箭嘴預層Topos嘅子對象分類子Ω={0,½,1}計算內蘊邏輯，睇下點解¬¬P≠P！",
      },
      biggerIdea: {
        summary: "In the presheaf topos Set^{•→•}, truth has 3 stages: False (0), False-now-True-later (½), and Always-True (1)—forming a non-Boolean Heyting algebra!",
        formula: "¬(½) = (½ ⇒ 0) = 0   ⇒   ¬¬(½) = (0 ⇒ 0) = 1 ≠ ½",
        note: "Every elementary topos carries an internal intuitionistic higher-order type theory.",
      },
      mount: (ctx) => mountToposSubobjectHeyting(wrapCtx(ctx)),
    },
    {
      id: "reverse-math-big-five",
      tier: "phd",
      icon: "🏔️",
      title: "Reverse Mathematics (RCA₀..Π¹₁-CA₀)",
      prompt: "Pick classical analysis theorems to discover which of the Big Five axiom subsystems each requires!",
      speech: {
        en: "Explore the Big Five subsystems of second-order arithmetic in Reverse Mathematics!",
        fr: "Explore les cinq grands sous-systèmes de l'arithmétique du second ordre en mathématiques inverses !",
        zh: "点选经典分析学定理，探秘逆数学中五大公理子系统的精确等价阶梯！",
        yue: "點選經典分析學定理，探秘逆數學五大公理子系統嘅精確等價階梯！",
      },
      biggerIdea: {
        summary: "Instead of deriving theorems from axioms, Reverse Mathematics asks: given a theorem T, which minimal set-existence axiom is EQUIVALENT to T over base RCA₀?",
        formula: "RCA₀ ⊊ WKL₀ ⊊ ACA₀ ⊊ ATR₀ ⊊ Π¹₁-CA₀",
        note: "Over 90% of classical analysis theorems fall cleanly into one of these Big Five tiers.",
      },
      mount: (ctx) => mountReverseMathBigFive(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("logic", "u7-advanced-foundations", unit7Chapters);
})();
