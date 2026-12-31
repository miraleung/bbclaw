/* Unit 2 (Ages 7–12): Boolean Logic, De Morgan, Adders & Digital Puzzles (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLogicKit;
  const { clamp, wrapCtx, addReadout, ctrlRow, callout, svgBtn, drawWire, drawGateBox } = K;

  // 2.1: Truth Table Builder (all 16 2-input Boolean functions)
  function mountTruthTableBuilder(ctx) {
    const bits = [0, 0, 0, 1]; // (00, 01, 10, 11)
    const names = {
      "0000": "FALSE (0)",
      "0001": "AND (A ∧ B)",
      "0010": "A ∧ ¬B (Inhibit)",
      "0011": "A (Projection)",
      "0100": "¬A ∧ B",
      "0101": "B (Projection)",
      "0110": "XOR (A ⊕ B)",
      "0111": "OR (A ∨ B)",
      "1000": "NOR ¬(A ∨ B)",
      "1001": "XNOR (A ↔ B)",
      "1010": "¬B",
      "1011": "B → A",
      "1100": "¬A",
      "1101": "A → B (Implies)",
      "1110": "NAND ¬(A ∧ B)",
      "1111": "TRUE (1)",
    };

    const svg = ctx.svg("Interactive 16-function truth table builder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const sig = bits.join("");
      const fnName = names[sig] || "Custom";

      callout(ctx, layer, 320, 28, `Function #${parseInt(sig, 2) + 1} of 16: ${fnName}`, {
        fontSize: 14.5,
        bg: "var(--l-on-soft)",
        color: "var(--l-on-ink)",
      });

      // Header row
      ctx.shape(layer, "rect", { x: 56, y: 58, width: 528, height: 34, rx: 10, fill: "var(--l-panel)", stroke: "var(--l-line)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 120, y: 80, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--l-ink)" }, "Input A");
      ctx.shape(layer, "text", { x: 245, y: 80, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--l-ink)" }, "Input B");
      ctx.shape(layer, "text", { x: 445, y: 80, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--l-ink)" }, "Output f(A, B) — Tap to flip!");

      const rows = [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ];
      rows.forEach(([a, b], i) => {
        const y = 104 + i * 70;
        ctx.shape(layer, "rect", { x: 56, y, width: 256, height: 60, rx: 12, fill: "var(--l-card)", stroke: "var(--l-line)", "stroke-width": 1.5 });
        ctx.shape(layer, "text", { x: 120, y: y + 36, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: a ? "var(--l-on-ink)" : "var(--l-muted)" }, String(a));
        ctx.shape(layer, "text", { x: 245, y: y + 36, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: b ? "var(--l-on-ink)" : "var(--l-muted)" }, String(b));

        svgBtn(
          ctx,
          layer,
          330,
          y,
          254,
          60,
          bits[i] ? "1 · TRUE (Tap to flip)" : "0 · FALSE (Tap to flip)",
          () => {
            bits[i] = bits[i] ? 0 : 1;
            ctx.sfx.pop();
            render();
          },
          {
            active: Boolean(bits[i]),
            fill: bits[i] ? "var(--l-on-soft)" : "var(--l-panel)",
            stroke: bits[i] ? "var(--l-on)" : "var(--l-line)",
            ink: bits[i] ? "var(--l-on-ink)" : "var(--l-ink)",
            pressed: Boolean(bits[i]),
          },
        );
      });

      ctx.status(`Built ${fnName} (bit signature ${sig}).`, "good");
      addReadout(ctx, [
        ["Signature", sig],
        ["Name", fnName, "var(--l-on-ink)"],
        ["True Rows", `${bits.reduce((s, v) => s + v, 0)} / 4`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("XOR (0110)", () => { bits.splice(0, 4, 0, 1, 1, 0); ctx.sfx.pop(); render(); }),
      ctx.btn("Implies (1101)", () => { bits.splice(0, 4, 1, 1, 0, 1); ctx.sfx.pop(); render(); }),
      ctx.btn("NAND (1110)", () => { bits.splice(0, 4, 1, 1, 1, 0); ctx.sfx.pop(); render(); }),
      ctx.btn("Invert All", () => { for (let i = 0; i < 4; i++) bits[i] = bits[i] ? 0 : 1; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 2.2: De Morgan Bubble Push
  function mountDemorganBubblePush(ctx) {
    let base = "AND"; // AND -> NAND vs OR -> NOR
    let pushed = false;
    let a = true;
    let b = false;

    const svg = ctx.svg("De Morgan bubble push diagram", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const origOut = base === "AND" ? !(a && b) : !(a || b);
      const dualGate = base === "AND" ? "OR" : "AND";
      const pushedOut = dualGate === "OR" ? !a || !b : !a && !b;

      // Top circuit: ¬(A op B)
      callout(ctx, layer, 320, 34, pushed ? "Bubble pushed through! Gate flipped AND ↔ OR!" : "Push the NOT bubble through the gate!", {
        fontSize: 14,
        bg: pushed ? "var(--l-on-soft)" : "var(--l-amber-soft)",
        color: pushed ? "var(--l-on-ink)" : "var(--l-amber-ink)",
      });

      svgBtn(ctx, layer, 28, 84, 108, 60, "A", () => { a = !a; ctx.sfx.pop(); render(); }, { sub: a ? "1" : "0", active: a });
      svgBtn(ctx, layer, 28, 174, 108, 60, "B", () => { b = !b; ctx.sfx.pop(); render(); }, { sub: b ? "1" : "0", active: b });

      if (!pushed) {
        drawWire(ctx, layer, "M 136 114 L 220 114 L 220 144 L 270 144", a, 4.5);
        drawWire(ctx, layer, "M 136 204 L 220 204 L 220 174 L 270 174", b, 4.5);
        drawGateBox(ctx, layer, 320, 159, base === "AND" ? "NAND" : "NOR", origOut, 100, 66);
        drawWire(ctx, layer, "M 378 159 L 494 159", origOut, 4.5);
      } else {
        drawWire(ctx, layer, "M 136 114 L 194 114", a, 4.5);
        drawWire(ctx, layer, "M 136 204 L 194 204", b, 4.5);
        drawGateBox(ctx, layer, 224, 114, "NOT", !a, 54, 44);
        drawGateBox(ctx, layer, 224, 204, "NOT", !b, 54, 44);
        drawWire(ctx, layer, "M 258 114 L 292 114 L 292 144 L 324 144", !a, 4.5);
        drawWire(ctx, layer, "M 258 204 L 292 204 L 292 174 L 324 174", !b, 4.5);
        drawGateBox(ctx, layer, 368, 159, dualGate, pushedOut, 88, 66);
        drawWire(ctx, layer, "M 412 159 L 494 159", pushedOut, 4.5);
      }

      ctx.shape(layer, "circle", { cx: 540, cy: 159, r: 36, fill: pushedOut ? "#facc15" : "var(--l-panel)", stroke: pushedOut ? "#b45309" : "var(--l-line)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 540, y: 165, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: pushedOut ? "#422006" : "var(--l-muted)" }, pushedOut ? "1 · ON" : "0 · OFF");

      // Equivalence card
      const eqText =
        base === "AND"
          ? `¬(A ∧ B) = ${origOut ? 1 : 0}   ≡   (¬A ∨ ¬B) = ${pushedOut ? 1 : 0}`
          : `¬(A ∨ B) = ${origOut ? 1 : 0}   ≡   (¬A ∧ ¬B) = ${pushedOut ? 1 : 0}`;
      callout(ctx, layer, 320, 276, eqText, { fontSize: 15 });

      svgBtn(ctx, layer, 176, 314, 288, 60, pushed ? "Pull Bubble Back" : "Push NOT Bubble Through!", () => {
        pushed = !pushed;
        ctx.sfx.whoosh();
        render();
      }, { active: pushed, pressed: pushed });

      ctx.status("Both forms produce the EXACT same output on every input!", "good");
      addReadout(ctx, [
        ["Original", base === "AND" ? "¬(A ∧ B)" : "¬(A ∨ B)"],
        ["De Morgan", base === "AND" ? "¬A ∨ ¬B" : "¬A ∧ ¬B"],
        ["Output", pushedOut ? "1 · TRUE" : "0 · FALSE", "var(--l-on-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["AND", "¬(A ∧ B)"], ["OR", "¬(A ∨ B)"]], "AND", (v) => {
        base = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Push / Pull Bubble", () => { pushed = !pushed; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Flip A", () => { a = !a; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip B", () => { b = !b; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 2.3: Binary Half-Adder
  function mountBinaryHalfAdder(ctx) {
    let a = true;
    let b = true;

    const svg = ctx.svg("Binary half-adder circuit", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const sum = a !== b;
      const carry = a && b;
      const total = (a ? 1 : 0) + (b ? 1 : 0);

      svgBtn(ctx, layer, 28, 92, 110, 64, "Bit A", () => { a = !a; ctx.sfx.pop(); render(); }, { sub: a ? "1" : "0", active: a });
      svgBtn(ctx, layer, 28, 224, 110, 64, "Bit B", () => { b = !b; ctx.sfx.pop(); render(); }, { sub: b ? "1" : "0", active: b });

      // Wires to XOR (top) & AND (bottom)
      drawWire(ctx, layer, "M 138 124 L 284 124", a, 4.5);
      drawWire(ctx, layer, "M 192 124 L 192 240 L 284 240", a, 4);
      drawWire(ctx, layer, "M 138 256 L 284 256", b, 4.5);
      drawWire(ctx, layer, "M 222 256 L 222 146 L 284 146", b, 4);

      drawGateBox(ctx, layer, 332, 134, "XOR", sum, 96, 62);
      drawGateBox(ctx, layer, 332, 248, "AND", carry, 96, 62);

      drawWire(ctx, layer, "M 380 134 L 468 134", sum, 4.5);
      drawWire(ctx, layer, "M 380 248 L 468 248", carry, 4.5);

      ctx.shape(layer, "rect", { x: 468, y: 102, width: 142, height: 64, rx: 14, fill: sum ? "var(--l-on-soft)" : "var(--l-panel)", stroke: sum ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 539, y: 130, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-muted)" }, "SUM (1s place)");
      ctx.shape(layer, "text", { x: 539, y: 154, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: sum ? "var(--l-on-ink)" : "var(--l-ink)" }, sum ? "1" : "0");

      ctx.shape(layer, "rect", { x: 468, y: 216, width: 142, height: 64, rx: 14, fill: carry ? "var(--l-amber-soft)" : "var(--l-panel)", stroke: carry ? "var(--l-amber)" : "var(--l-line)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 539, y: 244, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-muted)" }, "CARRY (2s place)");
      ctx.shape(layer, "text", { x: 539, y: 268, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: carry ? "var(--l-amber-ink)" : "var(--l-ink)" }, carry ? "1" : "0");

      callout(ctx, layer, 320, 344, `${a ? 1 : 0} + ${b ? 1 : 0} = ${carry ? 1 : 0}${sum ? 1 : 0}₂ (decimal ${total})`, { fontSize: 16 });
      ctx.status(`Half-adder adds ${a ? 1 : 0} + ${b ? 1 : 0} = ${total} (Carry=${carry ? 1 : 0}, Sum=${sum ? 1 : 0}).`, "good");
      addReadout(ctx, [
        ["Inputs", `${a ? 1 : 0} + ${b ? 1 : 0}`],
        ["Sum (A⊕B)", sum ? "1" : "0"],
        ["Carry (A∧B)", carry ? "1" : "0"],
        ["Binary", `${carry ? 1 : 0}${sum ? 1 : 0}₂ = ${total}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flip Bit A", () => { a = !a; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip Bit B", () => { b = !b; ctx.sfx.pop(); render(); }),
      ctx.btn("Test 1 + 1", () => { a = true; b = true; ctx.sfx.win(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 2.4: 2-to-1 Multiplexer Switch
  function mountMux2to1(ctx) {
    let sel = false;
    let d0 = true;
    let d1 = false;

    const svg = ctx.svg("2-to-1 multiplexer switch", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const y = sel ? d1 : d0;

      svgBtn(ctx, layer, 32, 74, 118, 60, "Data D₀", () => { d0 = !d0; ctx.sfx.pop(); render(); }, { sub: d0 ? "1 · ON" : "0 · OFF", active: d0 });
      svgBtn(ctx, layer, 32, 184, 118, 60, "Data D₁", () => { d1 = !d1; ctx.sfx.pop(); render(); }, { sub: d1 ? "1 · ON" : "0 · OFF", active: d1 });
      svgBtn(ctx, layer, 236, 304, 168, 64, "Selector S", () => { sel = !sel; ctx.sfx.whoosh(); render(); }, { sub: sel ? "S = 1 (Route D₁)" : "S = 0 (Route D₀)", active: sel });

      // Mux trapezoid
      ctx.shape(layer, "polygon", {
        points: "256,64 384,96 384,224 256,256",
        fill: "var(--l-panel)",
        stroke: "var(--l-axis)",
        "stroke-width": 2.6,
      });
      ctx.shape(layer, "text", { x: 320, y: 152, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--l-ink)" }, "MUX");
      ctx.shape(layer, "text", { x: 320, y: 176, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-muted)" }, sel ? "2→1 (D₁)" : "2→1 (D₀)");

      drawWire(ctx, layer, "M 150 104 L 256 104", !sel && d0, !sel ? 5.5 : 3);
      drawWire(ctx, layer, "M 150 214 L 256 214", sel && d1, sel ? 5.5 : 3);
      drawWire(ctx, layer, "M 320 240 L 320 304", sel, 4);
      drawWire(ctx, layer, sel ? "M 256 214 L 384 160" : "M 256 104 L 384 160", y, 5);
      drawWire(ctx, layer, "M 384 160 L 484 160", y, 5);

      ctx.shape(layer, "rect", { x: 484, y: 122, width: 126, height: 76, rx: 16, fill: y ? "var(--l-on-soft)" : "var(--l-panel)", stroke: y ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2.6 });
      ctx.shape(layer, "text", { x: 547, y: 152, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-muted)" }, "Output Y");
      ctx.shape(layer, "text", { x: 547, y: 178, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: y ? "var(--l-on-ink)" : "var(--l-ink)" }, y ? "1 · ON" : "0 · OFF");

      ctx.status(`Selector S=${sel ? 1 : 0} routes ${sel ? "D₁" : "D₀"} straight to Output Y=${y ? 1 : 0}.`, "good");
      addReadout(ctx, [
        ["Selector S", sel ? "1 (D₁)" : "0 (D₀)"],
        ["D₀ / D₁", `${d0 ? 1 : 0} / ${d1 ? 1 : 0}`],
        ["Output Y", y ? "1 · ON" : "0 · OFF", "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle S", () => { sel = !sel; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Flip D₀", () => { d0 = !d0; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip D₁", () => { d1 = !d1; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 2.5: Knight & Knave Island
  function mountKnightKnaveIsland(ctx) {
    const puzzles = [
      {
        title: "Puzzle 1: 'We are both Knaves'",
        claimA: "A says: 'Both of us are Knaves!'",
        claimB: "B stays quiet and smiles.",
        evalA: (isKA, isKB) => !isKA && !isKB,
        evalB: (_isKA, isKB) => isKB, // silent -> consistent
      },
      {
        title: "Puzzle 2: 'Same kind'",
        claimA: "A says: 'B and I are the same kind.'",
        claimB: "B says: 'A is a Knave!'",
        evalA: (isKA, isKB) => isKA === isKB,
        evalB: (isKA) => !isKA,
      },
      {
        title: "Puzzle 3: 'At least one Knight'",
        claimA: "A says: 'At least one of us is a Knight!'",
        claimB: "B says: 'A is a Knave!'",
        evalA: (isKA, isKB) => isKA || isKB,
        evalB: (isKA) => !isKA,
      },
    ];
    let pIdx = 0;
    let isKA = true;
    let isKB = true;

    const svg = ctx.svg("Knight and Knave logic island", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const p = puzzles[pIdx];
      const aTruth = p.evalA(isKA, isKB);
      const bTruth = pIdx === 0 ? true : p.evalB(isKA, isKB);
      const aOk = isKA === aTruth;
      const bOk = pIdx === 0 ? true : isKB === bTruth;
      const solved = aOk && bOk;

      callout(ctx, layer, 320, 38, p.title, { fontSize: 14.5 });

      svgBtn(ctx, layer, 36, 78, 270, 174, "Islander A: " + (isKA ? "🛡️ Knight" : "🎭 Knave"), () => {
        isKA = !isKA;
        ctx.sfx.pop();
        render();
      }, {
        sub: p.claimA,
        active: aOk,
        fill: aOk ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: aOk ? "var(--l-on)" : "var(--l-coral)",
        ink: aOk ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      svgBtn(ctx, layer, 334, 78, 270, 174, "Islander B: " + (isKB ? "🛡️ Knight" : "🎭 Knave"), () => {
        isKB = !isKB;
        ctx.sfx.pop();
        render();
      }, {
        sub: p.claimB,
        active: bOk,
        fill: bOk ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: bOk ? "var(--l-on)" : "var(--l-coral)",
        ink: bOk ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.shape(layer, "rect", {
        x: 56,
        y: 282,
        width: 528,
        height: 74,
        rx: 16,
        fill: solved ? "var(--l-on-soft)" : "var(--l-amber-soft)",
        stroke: solved ? "var(--l-on)" : "var(--l-amber)",
        "stroke-width": 2,
      });
      ctx.shape(layer, "text", { x: 320, y: 312, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: solved ? "var(--l-on-ink)" : "var(--l-amber-ink)" }, solved ? "CONSISTENT SOLUTION FOUND!" : "Contradiction! A Knight must speak truth; a Knave must lie.");
      ctx.shape(layer, "text", { x: 320, y: 336, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--l-ink)" }, `A claim=${aTruth ? "True" : "False"} (${aOk ? "OK" : "Clash"})  |  B claim=${bTruth ? "True" : "False"} (${bOk ? "OK" : "Clash"})`);

      ctx.status(solved ? "Puzzle solved! Every speaker matches their Knight/Knave role." : "Tap A or B to swap Knight/Knave until contradictions disappear.", solved ? "good" : "");
      addReadout(ctx, [
        ["A Role", isKA ? "Knight (T)" : "Knave (F)"],
        ["B Role", isKB ? "Knight (T)" : "Knave (F)"],
        ["Status", solved ? "Consistent!" : "Clash", solved ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "Puzzle 1"], ["1", "Puzzle 2"], ["2", "Puzzle 3"]], "0", (v) => {
        pIdx = Number(v);
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Swap A", () => { isKA = !isKA; ctx.sfx.pop(); render(); }),
      ctx.btn("Swap B", () => { isKB = !isKB; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 2.6: Three-Circle Venn Sets
  function mountVennThreeSets(ctx) {
    let expr = "ABC";
    const probe = { x: 320, y: 196 };

    const svg = ctx.svg("Three-circle Venn diagram explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cA = { x: 265, y: 162, r: 98 };
    const cB = { x: 375, y: 162, r: 98 };
    const cC = { x: 320, y: 248, r: 98 };

    function evalExpr(inA, inB, inC) {
      if (expr === "ABC") return inA && inB && inC;
      if (expr === "UNION_AB_C") return (inA || inB) && inC;
      if (expr === "A_ONLY") return inA && !inB && !inC;
      return (inA !== inB) !== inC; // A xor B xor C
    }

    const hProbe = ctx.handle(handleLayer, probe.x, probe.y, {
      color: "#0f6e56",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag sample element x across Venn regions" },
      onDrag: {
        onMove: (px, py) => {
          probe.x = clamp(px, 60, 580);
          probe.y = clamp(py, 48, 360);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Shade active regions on a coarse crisp point-grid inside circles
      for (let gx = 156; gx <= 484; gx += 12) {
        for (let gy = 54; gy <= 354; gy += 12) {
          const iA = Math.hypot(gx - cA.x, gy - cA.y) <= cA.r;
          const iB = Math.hypot(gx - cB.x, gy - cB.y) <= cB.r;
          const iC = Math.hypot(gx - cC.x, gy - cC.y) <= cC.r;
          if (!iA && !iB && !iC) continue;
          if (evalExpr(iA, iB, iC)) {
            ctx.shape(layer, "circle", { cx: gx, cy: gy, r: 4.4, fill: "var(--l-on)", opacity: 0.36 });
          }
        }
      }

      ctx.shape(layer, "circle", { cx: cA.x, cy: cA.y, r: cA.r, fill: "none", stroke: "var(--l-coral)", "stroke-width": 2.8 });
      ctx.shape(layer, "circle", { cx: cB.x, cy: cB.y, r: cB.r, fill: "none", stroke: "var(--l-sky)", "stroke-width": 2.8 });
      ctx.shape(layer, "circle", { cx: cC.x, cy: cC.y, r: cC.r, fill: "none", stroke: "var(--l-violet)", "stroke-width": 2.8 });

      callout(ctx, layer, 174, 86, "Set A", { fontSize: 13, color: "var(--l-coral-ink)" });
      callout(ctx, layer, 466, 86, "Set B", { fontSize: 13, color: "var(--l-sky-ink)" });
      callout(ctx, layer, 320, 368, "Set C", { fontSize: 13, color: "var(--l-violet-ink)" });

      const inA = Math.hypot(probe.x - cA.x, probe.y - cA.y) <= cA.r;
      const inB = Math.hypot(probe.x - cB.x, probe.y - cB.y) <= cB.r;
      const inC = Math.hypot(probe.x - cC.x, probe.y - cC.y) <= cC.r;
      const hit = evalExpr(inA, inB, inC);

      K.moveHandle(hProbe, probe.x, probe.y, hit ? "var(--l-on)" : "var(--l-amber)");
      ctx.status(`x is in [${inA ? "A" : "¬A"}, ${inB ? "B" : "¬B"}, ${inC ? "C" : "¬C"}] → ${hit ? "INCLUDED" : "outside"}`, hit ? "good" : "");
      addReadout(ctx, [
        ["Membership", `${inA ? "A" : "¬A"} · ${inB ? "B" : "¬B"} · ${inC ? "C" : "¬C"}`],
        ["Selected Set", hit ? "Inside (True)" : "Outside (False)", hit ? "var(--l-on-ink)" : "var(--l-muted)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["ABC", "A ∩ B ∩ C"],
          ["UNION_AB_C", "(A ∪ B) ∩ C"],
          ["A_ONLY", "A ∖ (B ∪ C)"],
          ["XOR3", "A ⊕ B ⊕ C"],
        ],
        "ABC",
        (v) => {
          expr = v;
          render();
        },
      ),
    );
    render();
  }

  // 2.7: Contrapositive vs Converse
  function mountContrapositiveVsConverse(ctx) {
    let p = true;
    let q = false;

    const svg = ctx.svg("Contrapositive vs Converse truth explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const imp = (x, y) => !x || y;
      const orig = imp(p, q);
      const contra = imp(!q, !p);
      const conv = imp(q, p);
      const inv = imp(!p, !q);

      svgBtn(ctx, layer, 96, 26, 196, 62, "Premise P", () => { p = !p; ctx.sfx.pop(); render(); }, { sub: p ? "TRUE (1)" : "FALSE (0)", active: p });
      svgBtn(ctx, layer, 348, 26, 196, 62, "Conclusion Q", () => { q = !q; ctx.sfx.pop(); render(); }, { sub: q ? "TRUE (1)" : "FALSE (0)", active: q });

      const cards = [
        { x: 34, y: 112, title: "Original: P → Q", val: orig, match: true },
        { x: 330, y: 112, title: "Contrapositive: ¬Q → ¬P", val: contra, match: contra === orig },
        { x: 34, y: 234, title: "Converse: Q → P", val: conv, match: conv === orig },
        { x: 330, y: 234, title: "Inverse: ¬P → ¬Q", val: inv, match: inv === orig },
      ];
      for (const c of cards) {
        ctx.shape(layer, "rect", {
          x: c.x,
          y: c.y,
          width: 276,
          height: 98,
          rx: 16,
          fill: c.val ? "var(--l-on-soft)" : "var(--l-coral-soft)",
          stroke: c.match ? "var(--l-on)" : "var(--l-amber)",
          "stroke-width": 2.4,
        });
        ctx.shape(layer, "text", { x: c.x + 138, y: c.y + 34, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--l-ink)" }, c.title);
        ctx.shape(layer, "text", { x: c.x + 138, y: c.y + 62, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: c.val ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, c.val ? "TRUE (1)" : "FALSE (0)");
        ctx.shape(layer, "text", { x: c.x + 138, y: c.y + 84, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: c.match ? "var(--l-on-ink)" : "var(--l-amber-ink)" }, c.match ? "Matches P → Q here" : "Differs from P → Q!");
      }

      callout(ctx, layer, 320, 366, "Notice: Contrapositive ALWAYS equals Original! Converse equals Inverse!", { fontSize: 13 });
      ctx.status(`P=${p ? 1 : 0}, Q=${q ? 1 : 0}: P→Q = ¬Q→¬P = ${orig ? 1 : 0}, while Q→P = ${conv ? 1 : 0}.`, orig === conv ? "good" : "warn");
      addReadout(ctx, [
        ["Original & Contra", orig ? "TRUE (1)" : "FALSE (0)", "var(--l-on-ink)"],
        ["Converse & Inverse", conv ? "TRUE (1)" : "FALSE (0)", conv === orig ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flip P", () => { p = !p; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip Q", () => { q = !q; ctx.sfx.pop(); render(); }),
      ctx.btn("Spot Difference (1,0)", () => { p = true; q = false; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 2.8: Circuit Equivalence Simplifier
  function mountCircuitSimplifier(ctx) {
    let lawIdx = 0;
    let simplified = false;
    let a = true;
    let b = false;

    const laws = [
      { title: "Absorption: A ∧ (A ∨ B) ≡ A", fn: (x, _y) => x, gatesBefore: 2, gatesAfter: 0, afterLabel: "Direct Wire A" },
      { title: "Redundancy: A ∨ (¬A ∧ B) ≡ A ∨ B", fn: (x, y) => x || y, gatesBefore: 3, gatesAfter: 1, afterLabel: "Single OR Gate" },
      { title: "Combining: (A ∧ B) ∨ (A ∧ ¬B) ≡ A", fn: (x, _y) => x, gatesBefore: 4, gatesAfter: 0, afterLabel: "Direct Wire A" },
    ];

    const svg = ctx.svg("Boolean circuit simplifier", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const law = laws[lawIdx];
      const out = law.fn(a, b);

      callout(ctx, layer, 320, 42, law.title, { fontSize: 15 });

      svgBtn(ctx, layer, 32, 104, 108, 60, "A", () => { a = !a; ctx.sfx.pop(); render(); }, { sub: a ? "1" : "0", active: a });
      svgBtn(ctx, layer, 32, 212, 108, 60, "B", () => { b = !b; ctx.sfx.pop(); render(); }, { sub: b ? "1" : "0", active: b });

      if (!simplified) {
        drawWire(ctx, layer, "M 140 134 L 228 134", a, 4.5);
        drawWire(ctx, layer, "M 140 242 L 228 242", b, 4.5);
        drawGateBox(ctx, layer, 278, 224, lawIdx === 0 ? "OR" : "AND", lawIdx === 0 ? a || b : !a && b, 86, 56);
        drawWire(ctx, layer, "M 321 224 L 366 224 L 366 196 L 392 196", lawIdx === 0 ? a || b : !a && b, 4);
        drawWire(ctx, layer, "M 228 134 L 392 170", a, 4);
        drawGateBox(ctx, layer, 434, 182, lawIdx === 1 ? "OR" : "AND", out, 86, 60);
        drawWire(ctx, layer, "M 477 182 L 534 182", out, 4.5);
      } else {
        drawWire(ctx, layer, "M 140 134 L 534 134", a, 5.5);
        if (lawIdx === 1) {
          drawWire(ctx, layer, "M 140 242 L 320 242 L 320 176", b, 4.5);
          drawGateBox(ctx, layer, 360, 154, "OR", out, 86, 60);
          drawWire(ctx, layer, "M 403 154 L 534 154", out, 5);
        } else {
          callout(ctx, layer, 336, 184, "0 Gates Needed — Just Wire A!", { fontSize: 14, bg: "var(--l-on-soft)", color: "var(--l-on-ink)" });
        }
      }

      ctx.shape(layer, "circle", { cx: 566, cy: 164, r: 32, fill: out ? "#facc15" : "var(--l-panel)", stroke: out ? "#b45309" : "var(--l-line)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 566, y: 170, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: out ? "#422006" : "var(--l-muted)" }, out ? "1" : "0");

      svgBtn(ctx, layer, 174, 312, 292, 60, simplified ? "Expand Original Circuit" : "✂️ Simplify Circuit!", () => {
        simplified = !simplified;
        ctx.sfx.win();
        render();
      }, { active: simplified, pressed: simplified });

      ctx.status(simplified ? `Simplified to ${law.gatesAfter} gate(s) with identical output!` : `Using ${law.gatesBefore} gates — tap Simplify to prune redundancy!`, simplified ? "good" : "");
      addReadout(ctx, [
        ["Gate Count", simplified ? `${law.gatesAfter} (${law.afterLabel})` : `${law.gatesBefore} gates`, "var(--l-on-ink)"],
        ["Output", out ? "1 · ON" : "0 · OFF"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "Absorption"], ["1", "Redundancy"], ["2", "Combining"]], "0", (v) => {
        lawIdx = Number(v);
        simplified = false;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Simplify / Expand", () => { simplified = !simplified; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Flip A", () => { a = !a; ctx.sfx.pop(); render(); }),
      ctx.btn("Flip B", () => { b = !b; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 2.9: Even/Odd Parity Bit Checker
  function mountParityBitChecker(ctx) {
    const data = [1, 0, 1, 1];
    let oddParity = false;
    let glitchIdx = -1; // -1 none, 0..3 data, 4 parity

    const svg = ctx.svg("Parity bit error detector", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const xorData = data.reduce((s, v) => s ^ v, 0);
      const txParity = oddParity ? xorData ^ 1 : xorData;
      const packet = [...data, txParity];
      const rxPacket = packet.map((v, i) => (i === glitchIdx ? v ^ 1 : v));
      const rxXor = rxPacket.reduce((s, v) => s ^ v, 0);
      const expected = oddParity ? 1 : 0;
      const error = rxXor !== expected;

      callout(ctx, layer, 320, 34, "1. Tap sender bits (top)   ·   2. Tap a wire bit (bottom) to inject a glitch!", { fontSize: 12.5 });

      for (let i = 0; i < 4; i++) {
        svgBtn(ctx, layer, 48 + i * 108, 72, 92, 62, `d${i}`, () => {
          data[i] ^= 1;
          ctx.sfx.pop();
          render();
        }, { sub: String(data[i]), active: Boolean(data[i]) });
      }
      ctx.shape(layer, "rect", { x: 486, y: 72, width: 106, height: 62, rx: 12, fill: "var(--l-amber-soft)", stroke: "var(--l-amber)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 539, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--l-amber-ink)" }, "Parity Bit");
      ctx.shape(layer, "text", { x: 539, y: 122, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--l-amber-ink)" }, String(txParity));

      // Channel wires & receiver bits
      for (let i = 0; i < 5; i++) {
        const x = 48 + i * 108 + (i === 4 ? 6 : 0);
        const w = i === 4 ? 106 : 92;
        const flipped = i === glitchIdx;
        drawWire(ctx, layer, `M ${x + w / 2} 134 L ${x + w / 2} 214`, !flipped, 4);
        if (flipped) {
          ctx.shape(layer, "text", { x: x + w / 2, y: 180, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--l-coral)" }, "⚡FLIP");
        }
        svgBtn(ctx, layer, x, 214, w, 62, i === 4 ? "rx P" : `rx d${i}`, () => {
          glitchIdx = glitchIdx === i ? -1 : i;
          ctx.sfx.whoosh();
          render();
        }, {
          sub: String(rxPacket[i]),
          active: !flipped && Boolean(rxPacket[i]),
          fill: flipped ? "var(--l-coral-soft)" : undefined,
          stroke: flipped ? "var(--l-coral)" : undefined,
          ink: flipped ? "var(--l-coral-ink)" : undefined,
        });
      }

      ctx.shape(layer, "rect", {
        x: 64,
        y: 304,
        width: 512,
        height: 62,
        rx: 16,
        fill: error ? "var(--l-coral-soft)" : "var(--l-on-soft)",
        stroke: error ? "var(--l-coral)" : "var(--l-on)",
        "stroke-width": 2.2,
      });
      ctx.shape(layer, "text", { x: 320, y: 340, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: error ? "var(--l-coral-ink)" : "var(--l-on-ink)" }, error ? `🚨 SINGLE-BIT ERROR DETECTED! (Received XOR = ${rxXor})` : `✅ CHANNEL CLEAN! (${oddParity ? "Odd" : "Even"} parity = ${rxXor})`);

      ctx.status(error ? "XOR parity caught the flipped wire bit!" : "No parity mismatch detected on the wire.", error ? "warn" : "good");
      addReadout(ctx, [
        ["Scheme", oddParity ? "Odd Parity" : "Even Parity"],
        ["Data Ones", String(data.reduce((s, v) => s + v, 0))],
        ["Receiver", error ? "ERROR!" : "Clean", error ? "var(--l-coral-ink)" : "var(--l-on-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["even", "Even Parity"], ["odd", "Odd Parity"]], "even", (v) => {
        oddParity = v === "odd";
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Clear Glitch", () => { glitchIdx = -1; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Inject Glitch", () => { glitchIdx = (glitchIdx + 1) % 5; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  const unit2Chapters = [
    {
      id: "truth-table-builder",
      tier: "7-12",
      icon: "📋",
      title: "Truth Table Builder",
      prompt: "Tap the 4 output bits in the table to discover all 16 two-input Boolean functions!",
      speech: {
        en: "Tap the four output rows to invent every possible two-input Boolean rule!",
        fr: "Touche les quatre lignes de sortie pour inventer les seize fonctions booléennes !",
        zh: "点一点真值表的四个输出位，探索全部十六种双输入布尔逻辑函数！",
        yue: "撳下真值表四個輸出位，探索晒全部十六種雙輸入布林函數！",
      },
      biggerIdea: {
        summary: "With two inputs (4 rows), each row can output 0 or 1—giving 2 × 2 × 2 × 2 = 16 distinct logic functions, from AND and XOR to Implication!",
        formula: "Number of n-input Boolean functions = 2^(2^n)   (n=2 ⇒ 16)",
        note: "Every computer chip is built from combinations of these 16 tiny truth tables.",
      },
      mount: (ctx) => mountTruthTableBuilder(wrapCtx(ctx)),
    },
    {
      id: "demorgan-bubble-push",
      tier: "7-12",
      icon: "🔄",
      title: "De Morgan Bubble Push",
      prompt: "Push the NOT bubble backward through an AND or OR gate and watch the gate flip!",
      speech: {
        en: "Push the NOT bubble through AND or OR to see De Morgan's Law in action!",
        fr: "Pousse la bulle NON à travers ET ou OU pour voir la loi de De Morgan !",
        zh: "把非门气泡往回推进与门或或门，观察德摩根律如何把门翻转！",
        yue: "將非門氣泡推入與門或或門，睇下德摩根定律點樣將門翻轉！",
      },
      biggerIdea: {
        summary: "Pushing a NOT bubble from the output to the inputs splits it across every wire and swaps AND ↔ OR!",
        formula: "¬(A ∧ B) ≡ ¬A ∨ ¬B   |   ¬(A ∨ B) ≡ ¬A ∧ ¬B",
        note: "Chip designers use bubble pushing to simplify NAND/NOR circuits visually.",
      },
      mount: (ctx) => mountDemorganBubblePush(wrapCtx(ctx)),
    },
    {
      id: "binary-half-adder",
      tier: "7-12",
      icon: "➕",
      title: "Binary Half-Adder",
      prompt: "Flip bits A and B to watch an XOR gate compute Sum and an AND gate compute Carry!",
      speech: {
        en: "Flip bits A and B to add binary digits using XOR for Sum and AND for Carry!",
        fr: "Bascule les bits A et B pour additionner en binaire avec XOR et ET !",
        zh: "拨动比特A和B，看看异或门怎么算本位和、与门怎么算进位！",
        yue: "撥動位元A同B，睇下異或門計和、與門計進位嘅二進制加法！",
      },
      biggerIdea: {
        summary: "Adding two single bits gives a 1s-place Sum (A XOR B) and a 2s-place Carry (A AND B)—when 1 + 1 = 2, Binary writes 10!",
        formula: "Sum = A ⊕ B,   Carry = A ∧ B",
        note: "Chaining adders together is how CPUs add 64-bit numbers in nanoseconds.",
      },
      mount: (ctx) => mountBinaryHalfAdder(wrapCtx(ctx)),
    },
    {
      id: "mux-2-to-1",
      tier: "7-12",
      icon: "🔀",
      title: "2-to-1 Multiplexer Switch",
      prompt: "Flip Selector S to steer wire D₀ or D₁ cleanly through the multiplexer to output Y!",
      speech: {
        en: "Flip the selector switch S to choose which data wire passes through the multiplexer!",
        fr: "Bascule le sélecteur S pour choisir quel fil passe dans le multiplexeur !",
        zh: "拨动选择线S，决定数据线D0还是D1通过多路选择器到达输出Y！",
        yue: "撥動選擇線S，決定數據線D0定D1通過多工器去到輸出Y！",
      },
      biggerIdea: {
        summary: "A multiplexer is a digital railroad switch: Selector S=0 connects D₀ to Y, and S=1 connects D₁ to Y.",
        formula: "Y = (¬S ∧ D₀) ∨ (S ∧ D₁)",
        note: "Because a MUX can pick constants 0/1 based on inputs, MUXes are universal logic building blocks!",
      },
      mount: (ctx) => mountMux2to1(wrapCtx(ctx)),
    },
    {
      id: "knight-knave-island",
      tier: "7-12",
      icon: "🏝️",
      title: "Knight & Knave Island",
      prompt: "Tap Islander A and B to assign Knight (truth) or Knave (lie) until both claims agree!",
      speech: {
        en: "Assign Knight or Knave to each islander until every statement fits without a clash!",
        fr: "Choisis Chevalier ou Menteur pour chaque habitant jusqu'à éliminer toute contradiction !",
        zh: "点选每位岛民是说真话的骑士还是说假话的无赖，直到所有陈述自洽！",
        yue: "點選每位島民係講真話嘅騎士定講大話嘅騙徒，直到零矛盾！",
      },
      biggerIdea: {
        summary: "A Knight's statement must evaluate to True, and a Knave's statement must evaluate to False—testing all combinations finds the consistent truth assignment.",
        formula: "(Role_i = Knight) ↔ Claim_i",
        note: "Raymond Smullyan's islanders behave exactly like satisfiability constraints!",
      },
      mount: (ctx) => mountKnightKnaveIsland(wrapCtx(ctx)),
    },
    {
      id: "venn-three-sets",
      tier: "7-12",
      icon: "🎯",
      title: "Three-Circle Venn Sets",
      prompt: "Drag point x into any of the 8 Venn regions and switch set formulas to test membership!",
      speech: {
        en: "Drag point x across three overlapping circles to explore intersections and symmetric differences!",
        fr: "Glisse le point x dans trois cercles pour tester intersections et différences symétriques !",
        zh: "把点x拖进三个交叠圆的不同区域，测试交集、并集和对称差！",
        yue: "將點x拖入三個重疊圓圈嘅唔同區域，測試交集、並集同對稱差！",
      },
      biggerIdea: {
        summary: "Three circles divide the plane into 2³ = 8 distinct regions representing every combination of A, B, and C being true or false.",
        formula: "|A∪B∪C| = |A|+|B|+|C| − |A∩B| − |B∩C| − |A∩C| + |A∩B∩C|",
        note: "A ⊕ B ⊕ C lights up regions belonging to an ODD number of circles.",
      },
      mount: (ctx) => mountVennThreeSets(wrapCtx(ctx)),
    },
    {
      id: "contrapositive-vs-converse",
      tier: "7-12",
      icon: "🧭",
      title: "Contrapositive vs Converse",
      prompt: "Flip P and Q to spot why Contrapositive (¬Q → ¬P) always matches P → Q, while Converse fails!",
      speech: {
        en: "Flip P and Q to see why the contrapositive is always equivalent to If P then Q, unlike the converse!",
        fr: "Bascule P et Q pour voir pourquoi la contraposée équivaut à P implique Q, mais pas la réciproque !",
        zh: "拨动P和Q，看看为什么逆否命题总与原命题等价，而逆命题却不一定成立！",
        yue: "撥動P同Q，睇下點解逆否命題一定同原命題等價，但逆命題唔一定！",
      },
      biggerIdea: {
        summary: "'If it is a dog, it has 4 legs' has the same truth as 'If it lacks 4 legs, it isn't a dog'—but NOT 'If it has 4 legs, it is a dog!'",
        formula: "(P → Q) ≡ (¬Q → ¬P)   |   (Q → P) ≡ (¬P → ¬Q)",
        note: "Confusing P → Q with its converse Q → P is one of the most common logical fallacies.",
      },
      mount: (ctx) => mountContrapositiveVsConverse(wrapCtx(ctx)),
    },
    {
      id: "circuit-simplifier",
      tier: "7-12",
      icon: "✂️",
      title: "Circuit Equivalence Simplifier",
      prompt: "Tap Simplify to prune redundant gates using Boolean algebra while keeping every output identical!",
      speech: {
        en: "Simplify redundant logic gates without changing a single output bit!",
        fr: "Simplifie des portes redondantes sans changer aucun bit de sortie !",
        zh: "用布尔代数吸收律化简多余的逻辑门，同时保证输出真值完全不变！",
        yue: "用布林代數吸收律簡化多餘嘅邏輯門，同時保持輸出真值完全一樣！",
      },
      biggerIdea: {
        summary: "Absorption (A ∧ (A ∨ B) = A) and Combining ((A∧B)∨(A∧¬B) = A) eliminate whole gates, saving silicon area, power, and delay!",
        formula: "A ∧ (A ∨ B) = A   |   A ∨ (¬A ∧ B) = A ∨ B",
        note: "Modern logic synthesizers run thousands of these algebraic rewrites automatically.",
      },
      mount: (ctx) => mountCircuitSimplifier(wrapCtx(ctx)),
    },
    {
      id: "parity-bit-checker",
      tier: "7-12",
      icon: "📡",
      title: "Even/Odd Parity Checker",
      prompt: "Flip 4 data bits and tap any transmitted wire bit to inject noise—watch XOR parity catch it!",
      speech: {
        en: "Flip data bits and inject a wire glitch to watch XOR parity detect single-bit errors!",
        fr: "Modifie les bits et injecte une erreur sur un fil pour voir la parité XOR la détecter !",
        zh: "拨动四位数据并点击传输线制造翻转错误，看看奇偶校验门如何立刻警报！",
        yue: "撥動四位數據再撳傳輸線製造翻轉錯誤，睇下奇偶校驗點樣即刻捉到錯！",
      },
      biggerIdea: {
        summary: "An even-parity bit makes the total count of 1s even. If any single bit flips in transit, the count becomes odd and the receiver catches the glitch!",
        formula: "P_even = d₀ ⊕ d₁ ⊕ d₂ ⊕ d₃",
        note: "Single parity detects 1-bit errors; Hamming codes add multiple parity bits to correct them.",
      },
      mount: (ctx) => mountParityBitChecker(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("logic", "u2-boolean-circuits", unit2Chapters);
})();
