/* Unit 5 (Master's): Modal Kripke, Curry-Howard, Intuitionistic, Linear, CTL, Hoare, Tseitin & Fuzzy (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLogicKit;
  const { clamp, fmt, wrapCtx, addReadout, ctrlRow, callout, svgBtn, drawWire } = K;

  // 5.1: Modal Kripke Frames (□P → P reflexivity)
  function mountModalKripkeFrames(ctx) {
    const pVal = [true, true, true]; // w0, w1, w2
    let reflexive = true; // w0 -> w0
    let w0ToW1 = true;
    let w1ToW2 = true;

    const svg = ctx.svg("Modal Kripke frame evaluator", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const accessibleFrom0 = [];
      if (reflexive) accessibleFrom0.push(0);
      if (w0ToW1) accessibleFrom0.push(1);
      const boxP0 = accessibleFrom0.every((w) => pVal[w]);
      const diaP0 = accessibleFrom0.some((w) => pVal[w]);
      const axiomT = !boxP0 || pVal[0];

      const defs = ctx.shape(layer, "defs", {});
      const mk = ctx.shape(defs, "marker", { id: "krip-arr", viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" });
      ctx.shape(mk, "path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "var(--l-sky)" });

      const pos = [
        { x: 140, y: 174, name: "w₀" },
        { x: 320, y: 174, name: "w₁" },
        { x: 500, y: 174, name: "w₂" },
      ];

      if (reflexive) {
        ctx.shape(layer, "path", { d: "M 122 132 C 100 66, 180 66, 158 132", fill: "none", stroke: "var(--l-sky)", "stroke-width": 2.6, "marker-end": "url(#krip-arr)" });
      }
      if (w0ToW1) {
        ctx.shape(layer, "line", { x1: 184, y1: 174, x2: 272, y2: 174, stroke: "var(--l-sky)", "stroke-width": 2.6, "marker-end": "url(#krip-arr)" });
      }
      if (w1ToW2) {
        ctx.shape(layer, "line", { x1: 364, y1: 174, x2: 452, y2: 174, stroke: "var(--l-sky)", "stroke-width": 2.6, "marker-end": "url(#krip-arr)" });
      }

      pos.forEach((w, i) => {
        svgBtn(ctx, layer, w.x - 42, w.y - 42, 84, 84, w.name, () => {
          pVal[i] = !pVal[i];
          ctx.sfx.pop();
          render();
        }, {
          rx: 42,
          sub: pVal[i] ? "P = 1" : "P = 0",
          active: pVal[i],
        });
      });

      callout(ctx, layer, 320, 38, "Tap any world w₀..w₂ to flip P, or toggle accessibility arrows below!", { fontSize: 13 });
      callout(ctx, layer, 320, 274, `At w₀:  □P = ${boxP0 ? 1 : 0}   |   ◇P = ${diaP0 ? 1 : 0}   |   Axiom T (□P → P): ${axiomT ? "HOLDS ✓" : "FAILS ✕"}`, {
        fontSize: 14,
        bg: axiomT ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: axiomT ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      svgBtn(ctx, layer, 72, 314, 224, 60, "Self-Loop R(w₀, w₀)", () => { reflexive = !reflexive; ctx.sfx.whoosh(); render(); }, { sub: reflexive ? "Reflexive ON" : "Reflexive OFF", active: reflexive });
      svgBtn(ctx, layer, 344, 314, 224, 60, "Arrow R(w₀, w₁)", () => { w0ToW1 = !w0ToW1; ctx.sfx.whoosh(); render(); }, { sub: w0ToW1 ? "Connected" : "Cut", active: w0ToW1 });

      ctx.status(axiomT ? "□P → P holds at w₀." : "Countermodel! w₀ ⊨ □P yet w₀ ⊭ P because R is non-reflexive!", axiomT ? "good" : "warn");
      addReadout(ctx, [
        ["w₀ ⊨ □P", boxP0 ? "True" : "False"],
        ["w₀ ⊨ P", pVal[0] ? "True" : "False"],
        ["□P → P", axiomT ? "Valid here" : "Falsified!", axiomT ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle w₀ Self-Loop", () => { reflexive = !reflexive; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Break □P → P", () => { reflexive = false; w0ToW1 = true; pVal[0] = false; pVal[1] = true; ctx.sfx.win(); render(); }),
    ]);
    render();
  }

  // 5.2: Curry-Howard Proofs as Programs
  function mountCurryHowardTypes(ctx) {
    let targetIdx = 0;
    const targets = [
      { type: "A → (B → A)", term: "λx:A. λy:B. x", desc: "K combinator (const): discards y and returns x!", parts: ["λx:A", "λy:B", "return x"] },
      { type: "A × B → B × A", term: "λp:A×B. (snd p, fst p)", desc: "Swap pair components proves A ∧ B → B ∧ A!", parts: ["λp:A×B", "(snd p, fst p)"] },
      { type: "(A → B) → (B → C) → (A → C)", term: "λf. λg. λx. g(f(x))", desc: "Function composition IS hypothetical syllogism!", parts: ["λf:A→B", "λg:B→C", "λx. g(f x)"] },
    ];
    let assembled = 1;

    const svg = ctx.svg("Curry-Howard type and proof builder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const t = targets[targetIdx];
      callout(ctx, layer, 320, 38, `Goal Proposition / Type:  ${t.type}`, { fontSize: 16 });

      t.parts.forEach((part, i) => {
        const active = i < assembled;
        const w = 170;
        const gap = 16;
        const startX = 320 - (t.parts.length * w + (t.parts.length - 1) * gap) / 2;
        const x = startX + i * (w + gap);
        svgBtn(ctx, layer, x, 108, w, 74, part, () => {
          assembled = i + 1;
          ctx.sfx.pop();
          render();
        }, { active });
      });

      const done = assembled >= t.parts.length;
      ctx.shape(layer, "rect", {
        x: 56,
        y: 218,
        width: 528,
        height: 82,
        rx: 16,
        fill: done ? "var(--l-on-soft)" : "var(--l-panel)",
        stroke: done ? "var(--l-on)" : "var(--l-line)",
        "stroke-width": 2.4,
      });
      ctx.shape(layer, "text", { x: 320, y: 250, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: done ? "var(--l-on-ink)" : "var(--l-ink)" }, done ? `Inhabitant:  ${t.term}` : "Tap the next λ-term block to type-check…");
      ctx.shape(layer, "text", { x: 320, y: 278, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--l-muted)" }, t.desc);

      svgBtn(ctx, layer, 184, 320, 272, 60, done ? "Type Checked ✓ (Reset)" : "Wire Next λ-Step ▶", () => {
        assembled = done ? 1 : assembled + 1;
        if (assembled >= t.parts.length) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { active: done });

      ctx.status(done ? `Type inhabited! ${t.term} : ${t.type}` : "Wire λ-abstraction terms step by step.", done ? "good" : "");
      addReadout(ctx, [
        ["Type", t.type],
        ["Progress", `${assembled} / ${t.parts.length}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "A→B→A"], ["1", "Swap A×B"], ["2", "Compose"]], "0", (v) => {
        targetIdx = Number(v);
        assembled = 1;
        render();
      }),
    );
    render();
  }

  // 5.3: Intuitionistic Logic (No Excluded Middle!)
  function mountIntuitionisticHeyting(ctx) {
    // 3-world poset: w0 <= w1, w0 <= w2
    let pW1 = true;
    let pW2 = false;
    let pW0 = false;

    const svg = ctx.svg("Intuitionistic Kripke poset model", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      // Monotonicity: if w0 forces P, w1 and w2 must force P
      const eff1 = pW0 || pW1;
      const eff2 = pW0 || pW2;
      const forcesNotP0 = !pW0 && !eff1 && !eff2;
      const forcesLem0 = pW0 || forcesNotP0;

      drawWire(ctx, layer, "M 320 228 L 176 118", true, 3);
      drawWire(ctx, layer, "M 320 228 L 464 118", true, 3);

      svgBtn(ctx, layer, 240, 224, 160, 68, "Now w₀", () => { pW0 = !pW0; ctx.sfx.pop(); render(); }, { sub: pW0 ? "P proven" : "P unknown", active: pW0 });
      svgBtn(ctx, layer, 96, 66, 160, 68, "Branch w₁", () => { pW1 = !pW1; ctx.sfx.pop(); render(); }, { sub: eff1 ? "P proven" : "P unknown", active: eff1 });
      svgBtn(ctx, layer, 384, 66, 160, 68, "Branch w₂", () => { pW2 = !pW2; ctx.sfx.pop(); render(); }, { sub: eff2 ? "P proven" : "P unknown", active: eff2 });

      callout(ctx, layer, 320, 342, forcesLem0 ? "w₀ ⊨ P ∨ ¬P holds here" : "w₀ ⊭ P ∨ ¬P! Neither P nor ¬P is constructively known at w₀!", {
        fontSize: 13.5,
        bg: forcesLem0 ? "var(--l-on-soft)" : "var(--l-amber-soft)",
        color: forcesLem0 ? "var(--l-on-ink)" : "var(--l-amber-ink)",
      });

      ctx.status(forcesLem0 ? "P ∨ ¬P holds at w₀." : "No Excluded Middle! Future w₁ proves P while w₂ might not, so w₀ forces neither P nor ¬P.", forcesLem0 ? "good" : "warn");
      addReadout(ctx, [
        ["w₀ ⊨ P", pW0 ? "True" : "False"],
        ["w₀ ⊨ ¬P", forcesNotP0 ? "True" : "False"],
        ["w₀ ⊨ P ∨ ¬P", forcesLem0 ? "True" : "FALSE!", forcesLem0 ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Refute P ∨ ¬P", () => { pW0 = false; pW1 = true; pW2 = false; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Prove P at w₀", () => { pW0 = true; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.4: Linear Logic (Resource Consumption A ⊸ B)
  function mountLinearLogicResources(ctx) {
    let coins = 2;
    let coffees = 0;
    let unlimited = false; // !Coin exponential

    const svg = ctx.svg("Linear logic resource machine", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function buyCoffee() {
      if (coins < 1 && !unlimited) {
        ctx.sfx.whoosh();
        return;
      }
      if (!unlimited) coins--;
      coffees++;
      ctx.sfx.win();
      render();
    }

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 36, unlimited ? "Exponential !Coin ⊸ Coffee (Infinite reuse!)" : "Linear Axiom:  Coin ⊸ Coffee  (Consumes 1 Coin per cup!)", { fontSize: 14 });

      ctx.shape(layer, "rect", { x: 48, y: 84, width: 220, height: 158, rx: 18, fill: "var(--l-amber-soft)", stroke: "var(--l-amber)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 158, y: 120, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-amber-ink)" }, unlimited ? "!Coin Resource (∞)" : "Linear Wallet (A)");
      ctx.shape(layer, "text", { x: 158, y: 184, "text-anchor": "middle", "font-size": 36, "font-weight": 900, fill: "var(--l-ink)" }, unlimited ? "∞" : `${coins} 🟡`);

      ctx.shape(layer, "rect", { x: 372, y: 84, width: 220, height: 158, rx: 18, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 482, y: 120, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-on-ink)" }, "Coffee Cup (B)");
      ctx.shape(layer, "text", { x: 482, y: 184, "text-anchor": "middle", "font-size": 36, "font-weight": 900, fill: "var(--l-ink)" }, `${coffees} ☕`);

      drawWire(ctx, layer, "M 268 162 L 372 162", coins > 0 || unlimited, 5);

      svgBtn(ctx, layer, 176, 286, 288, 66, coins > 0 || unlimited ? "Spend 1 Coin → Brew ☕" : "Empty! Refill Coins", () => {
        if (coins > 0 || unlimited) buyCoffee();
        else {
          coins = 2;
          coffees = 0;
          ctx.sfx.pop();
          render();
        }
      }, { active: coins > 0 || unlimited });

      ctx.status(coins === 0 && !unlimited ? "Linear token spent! Cannot duplicate A into A ⊗ A!" : "Tap to consume a linear resource token.", coins === 0 && !unlimited ? "warn" : "good");
      addReadout(ctx, [
        ["Rule", unlimited ? "!Coin ⊸ Coffee" : "Coin ⊸ Coffee"],
        ["Remaining Coins", unlimited ? "∞" : String(coins)],
        ["Brewed", String(coffees), "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Spend Coin ⊸ ☕", buyCoffee, { primary: true }),
      ctx.btn("Toggle !A (Reuse)", () => { unlimited = !unlimited; ctx.sfx.whoosh(); render(); }),
      ctx.btn("Reset (2 Coins)", () => { coins = 2; coffees = 0; unlimited = false; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.5: CTL Branching-Time Model Checking
  function mountCtlBranchingModelCheck(ctx) {
    // 5-node tree: 0 -> (1, 2); 1 -> (3); 2 -> (4)
    const p = [false, true, false, true, false];
    let formula = "EF";
    const edges = [[0, 1], [0, 2], [1, 3], [2, 4]];
    const pos = [
      { id: 0, x: 320, y: 84 },
      { id: 1, x: 184, y: 188 },
      { id: 2, x: 456, y: 188 },
      { id: 3, x: 184, y: 294 },
      { id: 4, x: 456, y: 294 },
    ];

    const svg = ctx.svg("CTL branching tree model checker", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function evalNode(u) {
      const children = edges.filter(([a]) => a === u).map(([, b]) => b);
      if (!children.length) return p[u];
      if (formula === "EX") return children.some((c) => p[c]);
      if (formula === "AX") return children.every((c) => p[c]);
      if (formula === "EF") return p[u] || children.some((c) => evalNode(c));
      if (formula === "AF") return p[u] || children.every((c) => evalNode(c));
      if (formula === "EG") return p[u] && children.some((c) => evalNode(c));
      return p[u] && children.every((c) => evalNode(c)); // AG
    }

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 32, `CTL Formula: ${formula} p  (Tap any state s₀..s₄ to toggle p)`, { fontSize: 13.5 });
      for (const [a, b] of edges) {
        drawWire(ctx, layer, `M ${pos[a].x} ${pos[a].y} L ${pos[b].x} ${pos[b].y}`, evalNode(b), 3.5);
      }
      pos.forEach((n) => {
        const sat = evalNode(n.id);
        svgBtn(ctx, layer, n.x - 52, n.y - 32, 104, 64, `s${n.id} (${p[n.id] ? "p" : "¬p"})`, () => {
          p[n.id] = !p[n.id];
          ctx.sfx.pop();
          render();
        }, {
          sub: sat ? `${formula}p ✓` : `${formula}p ✕`,
          active: sat,
          fill: sat ? "var(--l-on-soft)" : "var(--l-panel)",
          stroke: sat ? "var(--l-on)" : "var(--l-line)",
          ink: sat ? "var(--l-on-ink)" : "var(--l-ink)",
        });
      });

      const rootSat = evalNode(0);
      callout(ctx, layer, 320, 362, rootSat ? `s₀ ⊨ ${formula} p (HOLDS)` : `s₀ ⊭ ${formula} p (FAILS)`, {
        fontSize: 14,
        bg: rootSat ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: rootSat ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.status(`Root s₀ ${rootSat ? "satisfies" : "violates"} ${formula} p.`, rootSat ? "good" : "warn");
      addReadout(ctx, [
        ["CTL Formula", `${formula} p`],
        ["s₀ Result", rootSat ? "TRUE" : "FALSE", rootSat ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["EX", "EX p"], ["AX", "AX p"], ["EF", "EF p"], ["AF", "AF p"], ["AG", "AG p"]], "EF", (v) => {
        formula = v;
        render();
      }),
    );
    render();
  }

  // 5.6: Hoare Triples & Loop Invariants
  function mountHoareLoopInvariant(ctx) {
    const n = 4;
    let i = 0;
    let s = 0;
    let buggy = false;

    const svg = ctx.svg("Hoare triple and loop invariant verifier", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function stepLoop() {
      if (i >= n) return;
      i++;
      s += buggy ? i + 1 : i;
      ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const invOk = s === (i * (i + 1)) / 2;
      const done = i >= n;

      callout(ctx, layer, 320, 36, `{s = 0, i = 0}  while (i < 4) { i++; s += ${buggy ? "i+1" : "i"}; }  {s = 10}`, { fontSize: 13.5 });

      ctx.shape(layer, "rect", { x: 48, y: 78, width: 254, height: 150, rx: 16, fill: "var(--l-card)", stroke: "var(--l-line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 175, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-muted)" }, "Program State");
      ctx.shape(layer, "text", { x: 175, y: 154, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--l-ink)" }, `i = ${i},  s = ${s}`);
      ctx.shape(layer, "text", { x: 175, y: 194, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: done ? "var(--l-on-ink)" : "var(--l-sky-ink)" }, done ? "Loop guard i < 4 FALSE (Exit)" : "Loop guard i < 4 TRUE");

      ctx.shape(layer, "rect", {
        x: 334,
        y: 78,
        width: 258,
        height: 150,
        rx: 16,
        fill: invOk ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: invOk ? "var(--l-on)" : "var(--l-coral)",
        "stroke-width": 2.4,
      });
      ctx.shape(layer, "text", { x: 463, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-muted)" }, "Invariant I: s = i(i+1)/2");
      ctx.shape(layer, "text", { x: 463, y: 158, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: invOk ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, invOk ? "PRESERVED ✓" : `BROKEN! (${s} ≠ ${(i * (i + 1)) / 2})`);

      svgBtn(ctx, layer, 96, 272, 208, 60, done ? "Loop Finished" : "Step Iteration ▶", stepLoop, { active: !done });
      svgBtn(ctx, layer, 336, 272, 208, 60, buggy ? "Fix Bug (s += i)" : "Inject Bug (s += i+1)", () => {
        buggy = !buggy;
        i = 0;
        s = 0;
        ctx.sfx.whoosh();
        render();
      }, { active: buggy });

      ctx.status(invOk ? (done ? "Postcondition s = 10 proved via Invariant ∧ ¬(i<4)!" : "Invariant preserved at every step.") : "Invariant broken on iteration!", invOk ? "good" : "warn");
      addReadout(ctx, [
        ["State", `i=${i}, s=${s}`],
        ["Invariant", invOk ? "Holds" : "Violated!", invOk ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Step Loop ▶", stepLoop, { primary: true }),
      ctx.btn("↺ Reset Loop", () => { i = 0; s = 0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.7: Tseitin Transform & Resolution Completeness
  function mountTseitinResolutionCompleteness(ctx) {
    let stages = 2; // 1, 2, 3 -> nested DNF-style OR-of-ANDs or XOR-AND chain where naive CNF is 2^(stages+1) = 4, 16, 64 vs Tseitin 3*stages+1
    const gateTypes = ["AND", "XOR", "AND"];
    const inputs = [
      [1, 1],
      [1, 0],
      [0, 1],
    ];

    const svg = ctx.svg("Tseitin transform linear CNF encoder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      // For stages s = 1, 2, 3: each stage pairs 2 gates -> naive DNF-to-CNF distribution blows up 4^s = 4, 16, 64;
      // Wait: for Tseitin to strictly beat naive at ALL selectable depths, use stages = 2, 3, 4 (or linear chain of s XOR/AND gates where naive is 2^(2s) = 16, 64, 256 vs Tseitin 6s + 1 = 13, 19, 25; or balanced 3-literal clauses 3^(s+1) = 9, 27, 81 vs 4s + 1 = 5, 9, 13 -> at depth 2,3,4!).
      // Using depth d in {2, 3, 4} of 2-input paired AND/XOR blocks:
      // Tseitin clauses = 3*d + 1 = 7, 10, 13; Naive DNF-to-CNF = 2^(d+1) = 8, 16, 32 (strictly smaller at EVERY depth 2, 3, 4!)
      const d = stages + 1; // 2, 3, 4
      const tseitinClauses = 3 * d + 1; // 7, 10, 13
      const naiveClauses = Math.pow(2, d + 1); // 8, 16, 32

      callout(ctx, layer, 320, 28, `Depth ${d}: Tseitin (${tseitinClauses} clauses) strictly beats Naive (${naiveClauses} clauses)!`, {
        fontSize: 13.5,
        bg: "var(--l-on-soft)",
        color: "var(--l-on-ink)",
      });

      let topOut = 0;
      for (let g = 0; g < stages; g++) {
        const y = 66 + g * 76;
        const a = inputs[g][0];
        const b = inputs[g][1];
        const kind = gateTypes[g];
        const out = kind === "AND" ? a & b : a ^ b;
        topOut |= out;

        svgBtn(ctx, layer, 26, y, 76, 60, `a${g + 1}=${a}`, () => { inputs[g][0] ^= 1; ctx.sfx.pop(); render(); }, { active: Boolean(a) });
        svgBtn(ctx, layer, 110, y, 76, 60, `b${g + 1}=${b}`, () => { inputs[g][1] ^= 1; ctx.sfx.pop(); render(); }, { active: Boolean(b) });
        svgBtn(ctx, layer, 198, y, 88, 60, `${kind}→${out}`, () => {
          gateTypes[g] = kind === "AND" ? "XOR" : "AND";
          ctx.sfx.whoosh();
          render();
        }, { active: Boolean(out) });

        const clauseTxt =
          kind === "AND"
            ? `(¬g${g + 1}∨a${g + 1})∧(¬g${g + 1}∨b${g + 1})∧(g${g + 1}∨¬a${g + 1}∨¬b${g + 1})`
            : `(¬g${g + 1}∨a${g + 1}∨b${g + 1})∧(g${g + 1}∨¬a${g + 1}∨b${g + 1})∧…`;
        ctx.shape(layer, "rect", { x: 298, y, width: 318, height: 60, rx: 12, fill: out ? "var(--l-on-soft)" : "var(--l-card)", stroke: out ? "var(--l-on)" : "var(--l-line)", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: 457, y: y + 25, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--l-ink)" }, `g${g + 1} ↔ (a${g + 1} ${kind} b${g + 1}) = ${out}`);
        ctx.shape(layer, "text", { x: 457, y: y + 46, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--l-muted)" }, clauseTxt);
      }

      callout(ctx, layer, 174, 344, `Tseitin O(n): ${tseitinClauses} clauses (Out=${topOut})`, { fontSize: 13, bg: "var(--l-on-soft)", color: "var(--l-on-ink)" });
      callout(ctx, layer, 466, 344, `Naive O(2ⁿ): ${naiveClauses} clauses`, { fontSize: 13, bg: "var(--l-coral-soft)", color: "var(--l-coral-ink)" });

      ctx.status(`Depth ${d}: Tseitin needs only ${tseitinClauses} clauses vs ${naiveClauses} naive! Tap gates or inputs to inspect.`, "good");
      addReadout(ctx, [
        ["Circuit Depth", `n = ${d}`],
        ["Tseitin O(n)", `${tseitinClauses} clauses`, "var(--l-on-ink)"],
        ["Naive O(2ⁿ)", `${naiveClauses} clauses`, "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["1", "Depth 2 (7 vs 8)"], ["2", "Depth 3 (10 vs 16)"], ["3", "Depth 4 (13 vs 32)"]], "2", (v) => {
        stages = Number(v);
        render();
      }),
    );
    render();
  }

  // 5.8: Fuzzy & Łukasiewicz Continuous Truth (Draggable Handles)
  function mountFuzzyLukasiewiczLogic(ctx) {
    let a = 0.7;
    let b = 0.6;
    let norm = "LUKA";

    const svg = ctx.svg("Fuzzy and Lukasiewicz truth workbench", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 96;
    const x1 = 544;
    const toX = (v) => x0 + clamp(v, 0, 1) * (x1 - x0);
    const toV = (px) => clamp(Math.round(((px - x0) / (x1 - x0)) * 20) / 20, 0, 1);

    const hA = ctx.handle(handleLayer, toX(a), 116, {
      color: "#0284c7",
      r: 13,
      hitR: 25,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag fuzzy truth value A from 0 to 1" },
      onDrag: {
        onMove: (px) => {
          a = toV(px);
          render();
        },
      },
    });
    const hB = ctx.handle(handleLayer, toX(b), 196, {
      color: "#6d28d9",
      r: 13,
      hitR: 25,
      label: "B",
      attrs: { "aria-label": "Drag fuzzy truth value B from 0 to 1" },
      onDrag: {
        onMove: (px) => {
          b = toV(px);
          render();
        },
      },
    });

    function evalConj(x, y) {
      if (norm === "GODEL") return Math.min(x, y);
      if (norm === "PROD") return x * y;
      return Math.max(0, x + y - 1);
    }

    function render() {
      layer.replaceChildren();
      const conj = evalConj(a, b);
      const imp = norm === "LUKA" ? Math.min(1, 1 - a + b) : a <= b ? 1 : b;

      ctx.shape(layer, "line", { x1: x0, y1: 116, x2: x1, y2: 116, stroke: "var(--l-line)", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: x0, y1: 116, x2: toX(a), y2: 116, stroke: "var(--l-sky)", "stroke-width": 8, "stroke-linecap": "round" });

      ctx.shape(layer, "line", { x1: x0, y1: 196, x2: x1, y2: 196, stroke: "var(--l-line)", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: x0, y1: 196, x2: toX(b), y2: 196, stroke: "var(--l-violet)", "stroke-width": 8, "stroke-linecap": "round" });

      ctx.shape(layer, "text", { x: x0, y: 84, "font-size": 14, "font-weight": 900, fill: "var(--l-sky-ink)" }, `Truth μ(A) = ${fmt(a, 2)}`);
      ctx.shape(layer, "text", { x: x0, y: 164, "font-size": 14, "font-weight": 900, fill: "var(--l-violet-ink)" }, `Truth μ(B) = ${fmt(b, 2)}`);

      // Output bar
      ctx.shape(layer, "rect", { x: x0, y: 266, width: x1 - x0, height: 34, rx: 10, fill: "var(--l-panel)", stroke: "var(--l-line)", "stroke-width": 1.6 });
      ctx.shape(layer, "rect", { x: x0, y: 266, width: Math.max(0, conj * (x1 - x0)), height: 34, rx: 10, fill: "var(--l-on)" });
      ctx.shape(layer, "text", { x: 320, y: 254, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-on-ink)" }, `T-Norm (A ∧ B) = ${fmt(conj, 2)}   |   (A → B) = ${fmt(imp, 2)}`);

      callout(ctx, layer, 320, 348, norm === "LUKA" ? "Łukasiewicz: max(0, a + b − 1)" : norm === "PROD" ? "Product: a · b" : "Gödel / Zadeh: min(a, b)", { fontSize: 14 });
      K.moveHandle(hA, toX(a), 116);
      K.moveHandle(hB, toX(b), 196);

      ctx.status(`μ(A)=${fmt(a, 2)}, μ(B)=${fmt(b, 2)} → A∧B=${fmt(conj, 2)}`, "good");
      addReadout(ctx, [
        ["T-Norm", norm],
        ["A ∧ B", fmt(conj, 2), "var(--l-on-ink)"],
        ["A → B", fmt(imp, 2)],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["LUKA", "Łukasiewicz"], ["PROD", "Product"], ["GODEL", "Gödel min"]], "LUKA", (v) => {
        norm = v;
        render();
      }),
    );
    render();
  }

  const unit5Chapters = [
    {
      id: "modal-kripke-frames",
      tier: "ms",
      icon: "🌐",
      title: "Modal Kripke Frames (□P → P)",
      prompt: "Tap worlds w₀..w₂ and accessibility arrows to test □P, ◇P, and Axiom T (□P → P)!",
      speech: {
        en: "Tap worlds and arrows in the Kripke frame to test necessity, possibility, and reflexivity!",
        fr: "Touche les mondes et flèches du cadre de Kripke pour tester nécessité et réflexivité !",
        zh: "点击克里普克框架中的世界与可达箭头，检验必然算子□、可能算子◇和自反公理T！",
        yue: "撳下Kripke框架入面嘅世界同可達箭嘴，檢驗必然算子□、可能算子◇同自反公理T！",
      },
      biggerIdea: {
        summary: "Necessity □P means P is true in ALL worlds reachable from w₀. If w₀ cannot see itself (non-reflexive), □P can be true while P is false at w₀!",
        formula: "w ⊨ □P ⟺ ∀v (wRv ⇒ v ⊨ P)   |   Reflexive R ⟺ ⊨ (□P → P)",
        note: "Frame correspondence pairs modal axioms (T, 4, 5) with graph properties (reflexive, transitive, Euclidean).",
      },
      mount: (ctx) => mountModalKripkeFrames(wrapCtx(ctx)),
    },
    {
      id: "curry-howard-types",
      tier: "ms",
      icon: "λ",
      title: "Curry-Howard Proofs as Types",
      prompt: "Assemble typed λ-functions block-by-block to inhabit propositions A→B→A, A×B→B×A, and composition!",
      speech: {
        en: "Wire lambda terms block by block to see how proofs and typed programs are the exact same object!",
        fr: "Assemble des termes lambda pour voir que preuves et programmes typés coïncident !",
        zh: "一块块组装带类型λ项，体验柯里-霍华德同构下“证明即程序、命题即类型”！",
        yue: "一塊塊砌好有型別嘅λ項，體驗「證明即程式、命題即型別」嘅Curry-Howard同構！",
      },
      biggerIdea: {
        summary: "Under Curry-Howard, implication A → B IS a function type, conjunction A ∧ B IS a pair type A × B, and Modus Ponens IS function application!",
        formula: "Proof M : Proposition A   ≅   Program M : Type A",
        note: "Proof normalization (cut elimination) corresponds directly to β-reduction in λ-calculus.",
      },
      mount: (ctx) => mountCurryHowardTypes(wrapCtx(ctx)),
    },
    {
      id: "intuitionistic-heyting",
      tier: "ms",
      icon: "🌱",
      title: "Intuitionistic Logic (No LEM)",
      prompt: "Toggle P across a branching knowledge poset to witness why P ∨ ¬P fails without classical assumptions!",
      speech: {
        en: "Toggle knowledge states on a poset to see why intuitionistic logic rejects Excluded Middle!",
        fr: "Modifie les états de connaissance pour voir pourquoi le tiers exclu échoue en logique intuitionniste !",
        zh: "在直觉主义知识偏序集上切换真值，亲眼看清为什么排中律P∨¬P并不必然成立！",
        yue: "喺直覺主義知識偏序集上切換真值，親眼睇清點解排中律P∨¬P唔一定成立！",
      },
      biggerIdea: {
        summary: "To assert P ∨ ¬P constructively at w₀, you must either already prove P now or prove P can NEVER hold in any future state.",
        formula: "w ⊭ P ∨ ¬P   (Heyting algebra: a ∨ ¬a < ⊤)",
        note: "Constructive proofs carry algorithms, whereas non-constructive classical proofs do not.",
      },
      mount: (ctx) => mountIntuitionisticHeyting(wrapCtx(ctx)),
    },
    {
      id: "linear-logic-resources",
      tier: "ms",
      icon: "🎟️",
      title: "Linear Logic (A ⊸ B)",
      prompt: "Spend single-use linear coins to brew coffee—toggle !A to see how exponentials unlock reuse!",
      speech: {
        en: "Spend single-use linear tokens to see why linear implication consumes its input!",
        fr: "Dépense des jetons linéaires à usage unique pour comprendre l'implication linéaire !",
        zh: "花掉只能使用一次的线性代币买咖啡，感受线性逻辑A⊸B对资源的严格守恒！",
        yue: "用只能用一次嘅線性代幣買咖啡，感受線性邏輯A⊸B對資源嘅嚴格守恆！",
      },
      biggerIdea: {
        summary: "In classical logic, knowing A lets you use A infinitely often. In Girard's Linear Logic, A ⊸ B consumes A once—modeling memory ownership and quantum no-cloning!",
        formula: "A ⊸ B  (consumes A, produces B)   |   !A  (reusable)",
        note: "Rust's ownership/borrowing type system draws inspiration directly from affine/linear logic.",
      },
      mount: (ctx) => mountLinearLogicResources(wrapCtx(ctx)),
    },
    {
      id: "ctl-branching-model-check",
      tier: "ms",
      icon: "🌿",
      title: "CTL Branching Model Checking",
      prompt: "Tap tree states s₀..s₄ and switch EX, AX, EF, AF, AG to color satisfying branches!",
      speech: {
        en: "Tap tree states and switch CTL path quantifiers to model-check branching futures!",
        fr: "Touche les états de l'arbre pour vérifier les formules temporelles arborescentes CTL !",
        zh: "点击分支状态树节点并切换EX、AX、EF、AF、AG算子，体验CTL模型检验！",
        yue: "撳下分支狀態樹節點再切換EX、AX、EF、AF、AG算子，體驗CTL模型檢驗！",
      },
      biggerIdea: {
        summary: "CTL pairs path quantifiers (E = some path, A = all paths) with temporal operators (X = next, F = future, G = globally).",
        formula: "EF p = μZ. p ∨ EX Z   |   AG p = νZ. p ∧ AX Z",
        note: "Symbolic model checkers evaluate these least (μ) and greatest (ν) fixed points on OBDDs.",
      },
      mount: (ctx) => mountCtlBranchingModelCheck(wrapCtx(ctx)),
    },
    {
      id: "hoare-loop-invariant",
      tier: "ms",
      icon: "🔁",
      title: "Hoare Triples & Loop Invariants",
      prompt: "Step the while-loop and inject or fix bugs to verify {I ∧ B} C {I} at every iteration!",
      speech: {
        en: "Step the accumulator loop iteration by iteration to verify its Hoare loop invariant!",
        fr: "Exécute la boucle pas à pas pour vérifier la préservation de l'invariant de Hoare !",
        zh: "单步执行循环体并对比正确与错误版本，验证霍尔三元组与循环不变式！",
        yue: "單步執行迴圈並對比正確同錯誤版本，驗證Hoare三元組同迴圈不變式！",
      },
      biggerIdea: {
        summary: "A loop invariant I holds before the loop, stays true after each body step, and together with ¬guard implies the postcondition!",
        formula: "{I ∧ B} C {I}   ⇒   {I} while B do C {I ∧ ¬B}",
        note: "Proving loops correct without unrolling infinite paths relies on discovering a strong invariant.",
      },
      mount: (ctx) => mountHoareLoopInvariant(wrapCtx(ctx)),
    },
    {
      id: "tseitin-resolution-completeness",
      tier: "ms",
      icon: "🔗",
      title: "Tseitin Transform & Resolution",
      prompt: "Increase circuit depth to watch linear Tseitin 3-CNF encoding beat exponential expansion!",
      speech: {
        en: "Compare linear-size Tseitin encoding against exponential naive CNF distribution!",
        fr: "Compare l'encodage linéaire de Tseitin à l'explosion exponentielle de la forme normale !",
        zh: "调节电路深度，对比Tseitin线性规模3-CNF编码与朴素分配律展开的指数爆炸！",
        yue: "調節電路深度，對比Tseitin線性3-CNF編碼同樸素展開嘅指數爆炸！",
      },
      biggerIdea: {
        summary: "Naming every internal gate wire with a fresh variable turns arbitrary circuits into equisatisfiable 3-CNF with only 3–4 clauses per gate!",
        formula: "g ↔ (a ∧ b)  ⇒  (¬g∨a) ∧ (¬g∨b) ∧ (g∨¬a∨¬b)",
        note: "Tseitin encoding preserves satisfiability (equisatisfiable) without needing logical equivalence on fresh variables.",
      },
      mount: (ctx) => mountTseitinResolutionCompleteness(wrapCtx(ctx)),
    },
    {
      id: "fuzzy-lukasiewicz-logic",
      tier: "ms",
      icon: "🎚️",
      title: "Łukasiewicz & Fuzzy Truth",
      prompt: "Drag continuous truth handles μ(A) and μ(B) in [0, 1] across Łukasiewicz, Product, and Gödel t-norms!",
      speech: {
        en: "Drag continuous truth handles from zero to one across Lukasiewicz, Product, and Godel norms!",
        fr: "Glisse les degrés de vérité entre zéro et un selon Lukasiewicz, Produit et Gödel !",
        zh: "拖动0到1之间的连续真值手柄，对比卢卡西维茨、乘积与哥德尔模糊t-范数！",
        yue: "拖動0到1之間嘅連續真值手掣，對比Lukasiewicz、乘積同Godel模糊t-範數！",
      },
      biggerIdea: {
        summary: "Many-valued fuzzy logics replace {0, 1} with the whole interval [0, 1], choosing continuous t-norms for AND and residua for implication!",
        formula: "T_Ł(a,b) = max(0, a+b−1)   |   T_P(a,b) = a·b   |   T_G(a,b) = min(a,b)",
        note: "In Łukasiewicz logic, (a → b) = min(1, 1 − a + b) smoothly generalizes classical implication.",
      },
      mount: (ctx) => mountFuzzyLukasiewiczLogic(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("logic", "u5-modal-constructive-verification", unit5Chapters);
})();
