/* Unit 8 (Extra Material · 3–6 to PhD): Hardware ALU, Z3 SMT, ZK Proofs, LTL Traffic, Challenge & Frontiers (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLogicKit;
  const { fmt, wrapCtx, addReadout, ctrlRow, callout, svgBtn, drawWire } = K;

  // 8.1 (3-6, Extra): Traffic-Light LTL Safety Verification
  function mountTrafficLightLtlSafety(ctx) {
    let nsGreen = true;
    let ewGreen = false;
    let buggyMode = false;

    const svg = ctx.svg("Traffic light LTL safety intersection", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function switchTo(dir) {
      if (dir === "NS") {
        nsGreen = true;
        if (!buggyMode) ewGreen = false;
      } else {
        ewGreen = true;
        if (!buggyMode) nsGreen = false;
      }
      if (nsGreen && ewGreen) ctx.sfx.whoosh();
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const crash = nsGreen && ewGreen;

      // Crossroad
      ctx.shape(layer, "rect", { x: 248, y: 26, width: 144, height: 286, rx: 14, fill: "var(--l-panel)", stroke: "var(--l-line)", "stroke-width": 1.8 });
      ctx.shape(layer, "rect", { x: 112, y: 116, width: 416, height: 108, rx: 14, fill: "var(--l-panel)", stroke: "var(--l-line)", "stroke-width": 1.8 });

      // NS Car & Light
      svgBtn(ctx, layer, 260, 38, 120, 62, "N–S Light", () => switchTo("NS"), {
        sub: nsGreen ? "🟢 GREEN" : "🔴 RED",
        active: nsGreen,
        fill: nsGreen ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: nsGreen ? "var(--l-on)" : "var(--l-coral)",
        ink: nsGreen ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      // EW Car & Light
      svgBtn(ctx, layer, 124, 138, 124, 64, "E–W Light", () => switchTo("EW"), {
        sub: ewGreen ? "🟢 GREEN" : "🔴 RED",
        active: ewGreen,
        fill: ewGreen ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: ewGreen ? "var(--l-on)" : "var(--l-coral)",
        ink: ewGreen ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.shape(layer, "text", { x: 320, y: 182, "text-anchor": "middle", "font-size": 36, fill: "var(--l-ink)" }, crash ? "💥" : nsGreen ? "🚗" : "🚙");

      svgBtn(ctx, layer, 412, 138, 108, 64, buggyMode ? "Buggy ON" : "Safe Guard", () => {
        buggyMode = !buggyMode;
        if (!buggyMode && nsGreen && ewGreen) ewGreen = false;
        ctx.sfx.whoosh();
        render();
      }, { sub: buggyMode ? "No Interlock" : "Mutual Excl.", active: !buggyMode });

      callout(ctx, layer, 320, 348, crash ? "LTL SAFETY VIOLATED! NS_Green ∧ EW_Green = TRUE!" : "LTL Safety □¬(NS_Green ∧ EW_Green) HOLDS ✓", {
        fontSize: 14,
        bg: crash ? "var(--l-coral-soft)" : "var(--l-on-soft)",
        color: crash ? "var(--l-coral-ink)" : "var(--l-on-ink)",
      });

      ctx.status(crash ? "Crash hazard! Both lights turned green without the safety interlock!" : "Safe intersection: at most one direction can be green!", crash ? "warn" : "good");
      addReadout(ctx, [
        ["N–S / E–W", `${nsGreen ? "GREEN" : "RED"} / ${ewGreen ? "GREEN" : "RED"}`],
        ["□¬(G₁ ∧ G₂)", crash ? "VIOLATED!" : "SAFE ✓", crash ? "var(--l-coral-ink)" : "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Set N–S Green", () => switchTo("NS")),
      ctx.btn("Set E–W Green", () => switchTo("EW")),
      ctx.btn("Toggle Buggy Mode", () => { buggyMode = !buggyMode; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 8.2 (7-12, Extra): Hardware Verilog ALU Synthesis
  function mountVerilogAluSynthesis(ctx) {
    const aBits = [0, 1, 1, 0]; // 6
    const bBits = [0, 0, 1, 1]; // 3
    let op = "ADD";

    const svg = ctx.svg("4-bit Verilog ALU hardware synthesizer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function toInt(arr) {
      return arr[0] * 8 + arr[1] * 4 + arr[2] * 2 + arr[3];
    }

    function render() {
      layer.replaceChildren();
      const a = toInt(aBits);
      const b = toInt(bBits);
      let y = 0;
      let carry = 0;
      if (op === "ADD") {
        y = (a + b) & 15;
        carry = a + b > 15 ? 1 : 0;
      } else if (op === "SUB") {
        y = (a - b) & 15;
        carry = a >= b ? 1 : 0;
      } else if (op === "AND") {
        y = a & b;
      } else if (op === "XOR") {
        y = a ^ b;
      } else {
        y = a < b ? 1 : 0; // SLT
      }
      const zero = y === 0 ? 1 : 0;

      for (let i = 0; i < 4; i++) {
        svgBtn(ctx, layer, 18 + i * 66, 28, 60, 60, `A${3 - i}`, () => { aBits[i] ^= 1; ctx.sfx.pop(); render(); }, { sub: String(aBits[i]), active: Boolean(aBits[i]) });
        svgBtn(ctx, layer, 358 + i * 66, 28, 60, 60, `B${3 - i}`, () => { bBits[i] ^= 1; ctx.sfx.pop(); render(); }, { sub: String(bBits[i]), active: Boolean(bBits[i]) });
      }

      // ALU trapezoid
      ctx.shape(layer, "polygon", { points: "166,112 474,112 426,232 214,232", fill: "var(--l-panel)", stroke: "var(--l-axis)", "stroke-width": 2.6 });
      ctx.shape(layer, "text", { x: 320, y: 164, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--l-ink)" }, `ALU: ${op}`);
      ctx.shape(layer, "text", { x: 320, y: 194, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-sky-ink)" }, `A=${a}  ${op}  B=${b}  →  Y=${y}`);

      const yStr = y.toString(2).padStart(4, "0");
      for (let i = 0; i < 4; i++) {
        const bit = yStr[i] === "1";
        ctx.shape(layer, "rect", { x: 186 + i * 70, y: 256, width: 58, height: 50, rx: 12, fill: bit ? "var(--l-on-soft)" : "var(--l-card)", stroke: bit ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: 215 + i * 70, y: 287, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: bit ? "var(--l-on-ink)" : "var(--l-muted)" }, yStr[i]);
      }

      const verilogMap = {
        ADD: "assign {cout, y} = a + b;",
        SUB: "assign {cout, y} = a + ~b + 1'b1;",
        AND: "assign y = a & b;",
        XOR: "assign y = a ^ b;",
        SLT: "assign y = (a < b) ? 4'd1 : 4'd0;",
      };
      callout(ctx, layer, 320, 352, `${verilogMap[op]}   |   Zero=${zero}  Carry=${carry}`, { fontSize: 13.5 });

      ctx.status(`Verilog ALU (${op}): ${a} ${op} ${b} = ${y} (${yStr}₂).`, "good");
      addReadout(ctx, [
        ["Inputs", `A=${a}, B=${b}`],
        ["Output Y", `${y} (${yStr}₂)`, "var(--l-on-ink)"],
        ["Flags", `Z=${zero}, C=${carry}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["ADD", "ADD"], ["SUB", "SUB"], ["AND", "AND"], ["XOR", "XOR"], ["SLT", "SLT"]], "ADD", (v) => {
        op = v;
        render();
      }),
    );
    render();
  }

  // 8.3 (HS, Extra): Z3 SMT Timetable Constraint Solver
  function mountZ3SmtTimetable(ctx) {
    const slots = [0, 1, 0]; // Math, CS, Art in Slot 0 (9am) or Slot 1 (10am) or Slot 2 (11am)
    let allowSlot3 = false;
    const names = ["Math", "CS", "Art"];

    const svg = ctx.svg("Z3 SMT timetable constraint solver", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const maxSlots = allowSlot3 ? 3 : 2;
      for (let i = 0; i < 3; i++) if (slots[i] >= maxSlots) slots[i] = 0;

      const clash01 = slots[0] === slots[1];
      const clash12 = slots[1] === slots[2];
      const clash02 = slots[0] === slots[2];
      const sat = !clash01 && !clash12 && !clash02;

      callout(ctx, layer, 320, 34, "SMT Constraints: Math ≠ CS,  CS ≠ Art,  Math ≠ Art  (Tap classes to change slot!)", { fontSize: 12.5 });

      const slotLabels = ["9:00 AM", "10:00 AM", "11:00 AM"];
      names.forEach((nm, i) => {
        const hasClash = (i === 0 && (clash01 || clash02)) || (i === 1 && (clash01 || clash12)) || (i === 2 && (clash12 || clash02));
        svgBtn(ctx, layer, 44 + i * 192, 82, 168, 92, nm, () => {
          slots[i] = (slots[i] + 1) % maxSlots;
          ctx.sfx.pop();
          render();
        }, {
          sub: slotLabels[slots[i]],
          active: !hasClash,
          fill: hasClash ? "var(--l-coral-soft)" : "var(--l-on-soft)",
          stroke: hasClash ? "var(--l-coral)" : "var(--l-on)",
          ink: hasClash ? "var(--l-coral-ink)" : "var(--l-on-ink)",
        });
      });

      ctx.shape(layer, "rect", {
        x: 56,
        y: 214,
        width: 528,
        height: 92,
        rx: 16,
        fill: sat ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        stroke: sat ? "var(--l-on)" : "var(--l-coral)",
        "stroke-width": 2.4,
      });
      ctx.shape(layer, "text", { x: 320, y: 252, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: sat ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, sat ? "SMT RESULT: SATISFIABLE! Conflict-free schedule found!" : allowSlot3 ? "Clash detected — move a class to 11:00 AM!" : "UNSAT CORE! 3 distinct classes cannot fit in 2 slots!");
      ctx.shape(layer, "text", { x: 320, y: 280, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--l-ink)" }, `(distinct Math CS Art) ∧ ∀c (0 ≤ c < ${maxSlots})`);

      svgBtn(ctx, layer, 176, 320, 288, 60, allowSlot3 ? "Restrict to 2 Slots (UNSAT)" : "Unlock 3rd Slot (11:00 AM)", () => {
        allowSlot3 = !allowSlot3;
        if (allowSlot3) {
          slots[0] = 0;
          slots[1] = 1;
          slots[2] = 2;
        }
        ctx.sfx.win();
        render();
      }, { active: allowSlot3 });

      ctx.status(sat ? "Z3 found a valid timetable!" : "Conflict or Pigeonhole UNSAT with only 2 time slots.", sat ? "good" : "warn");
      addReadout(ctx, [
        ["Available Slots", String(maxSlots)],
        ["SMT Verdict", sat ? "SAT" : allowSlot3 ? "Conflict" : "UNSAT", sat ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Auto-Solve (3 Slots)", () => { allowSlot3 = true; slots[0] = 0; slots[1] = 1; slots[2] = 2; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("2-Slot UNSAT", () => { allowSlot3 = false; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 8.4 (UG, Extra): Zero-Knowledge Boolean Circuit Proof
  function mountZkBooleanCircuit(ctx) {
    let secretA = 1;
    let secretB = 1;
    let padA = 1;
    let padB = 0;
    let rounds = 0;

    const svg = ctx.svg("Zero-knowledge boolean circuit commitment", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function runRound() {
      padA = (padA + Math.round(Math.random())) & 1;
      padB = Math.random() > 0.5 ? 1 : 0;
      rounds++;
      ctx.sfx.win();
      render();
    }

    function render() {
      layer.replaceChildren();
      const maskedA = secretA ^ padA;
      const maskedB = secretB ^ padB;
      const out = secretA & secretB;
      const soundProb = 1 - Math.pow(2 / 3, rounds);

      callout(ctx, layer, 320, 34, "Prover hides (A, B) with one-time pads (rA, rB) — Verifier checks 1 gate per round!", { fontSize: 12.5 });

      svgBtn(ctx, layer, 44, 82, 160, 74, `Secret A = ${secretA}`, () => { secretA ^= 1; ctx.sfx.pop(); render(); }, { sub: `Masked: ${maskedA}`, active: Boolean(secretA) });
      svgBtn(ctx, layer, 44, 184, 160, 74, `Secret B = ${secretB}`, () => { secretB ^= 1; ctx.sfx.pop(); render(); }, { sub: `Masked: ${maskedB}`, active: Boolean(secretB) });

      drawWire(ctx, layer, "M 204 119 L 296 168", Boolean(maskedA), 4);
      drawWire(ctx, layer, "M 204 221 L 296 178", Boolean(maskedB), 4);

      ctx.shape(layer, "rect", { x: 286, y: 122, width: 146, height: 100, rx: 16, fill: "var(--l-sky-soft)", stroke: "var(--l-sky)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 359, y: 164, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--l-sky-ink)" }, "ZK-AND Gate");
      ctx.shape(layer, "text", { x: 359, y: 192, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-ink)" }, `Pad r=(${padA},${padB})`);

      drawWire(ctx, layer, "M 432 172 L 490 172", Boolean(out), 4.5);
      ctx.shape(layer, "rect", { x: 490, y: 132, width: 112, height: 80, rx: 14, fill: out ? "var(--l-on-soft)" : "var(--l-panel)", stroke: out ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 546, y: 178, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: out ? "var(--l-on-ink)" : "var(--l-muted)" }, `Out = ${out}`);

      svgBtn(ctx, layer, 176, 280, 288, 60, "Run ZK Challenge Round ▶", runRound, { active: true });
      callout(ctx, layer, 320, 366, `Rounds: ${rounds}  |  Verifier Confidence: ${fmt(soundProb * 100, 1)}%  (Zero-Knowledge leaked: 0 bits!)`, { fontSize: 13 });

      ctx.status(`ZK Round ${rounds}: Verifier confidence ${fmt(soundProb * 100, 1)}% without learning secret A or B!`, "good");
      addReadout(ctx, [
        ["ZK Rounds", String(rounds)],
        ["Confidence", fmt(soundProb * 100, 1) + "%", "var(--l-on-ink)"],
        ["Secret Bits Leaked", "0 bits"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Challenge Round ▶", runRound, { primary: true }),
      ctx.btn("Reset Rounds", () => { rounds = 0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.5 (UG, Extra): Railway Interlocking Safety
  function mountRailwayInterlockingLogic(ctx) {
    let occ1 = false;
    let occ2 = false;
    let req1 = true;
    let req2 = false;

    const svg = ctx.svg("Railway interlocking safety logic", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      // Interlock rule: Clear1 iff req1 && !occ1 && !req2; Clear2 iff req2 && !occ2 && !req1
      const conflictReq = req1 && req2;
      const clear1 = req1 && !occ1 && !req2;
      const clear2 = req2 && !occ2 && !req1;

      callout(ctx, layer, 320, 34, "Railway Interlocking: Signals only turn Green when track is clear AND no conflicting route is requested!", { fontSize: 12 });

      // Track 1
      ctx.shape(layer, "rect", { x: 42, y: 72, width: 556, height: 84, rx: 14, fill: clear1 ? "var(--l-on-soft)" : occ1 ? "var(--l-coral-soft)" : "var(--l-panel)", stroke: clear1 ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2.2 });
      svgBtn(ctx, layer, 58, 84, 152, 60, "Route 1 Lever", () => { req1 = !req1; ctx.sfx.pop(); render(); }, { sub: req1 ? "Requested" : "Off", active: req1 });
      svgBtn(ctx, layer, 234, 84, 158, 60, "Sensor Track 1", () => { occ1 = !occ1; ctx.sfx.whoosh(); render(); }, { sub: occ1 ? "🚂 OCCUPIED" : "Empty", active: occ1 });
      ctx.shape(layer, "text", { x: 500, y: 120, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: clear1 ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, clear1 ? "🟢 SIGNAL 1 CLEAR" : "🔴 HELD RED");

      // Track 2
      ctx.shape(layer, "rect", { x: 42, y: 184, width: 556, height: 84, rx: 14, fill: clear2 ? "var(--l-on-soft)" : occ2 ? "var(--l-coral-soft)" : "var(--l-panel)", stroke: clear2 ? "var(--l-on)" : "var(--l-line)", "stroke-width": 2.2 });
      svgBtn(ctx, layer, 58, 196, 152, 60, "Route 2 Lever", () => { req2 = !req2; ctx.sfx.pop(); render(); }, { sub: req2 ? "Requested" : "Off", active: req2 });
      svgBtn(ctx, layer, 234, 196, 158, 60, "Sensor Track 2", () => { occ2 = !occ2; ctx.sfx.whoosh(); render(); }, { sub: occ2 ? "🚂 OCCUPIED" : "Empty", active: occ2 });
      ctx.shape(layer, "text", { x: 500, y: 232, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: clear2 ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, clear2 ? "🟢 SIGNAL 2 CLEAR" : "🔴 HELD RED");

      callout(ctx, layer, 320, 326, conflictReq ? "INTERLOCK LOCKOUT! Both routes requested → BOTH held RED safely!" : "Safety Invariant □¬(Clear₁ ∧ Clear₂) ∧ □(Clear_i → ¬Occ_i) holds!", {
        fontSize: 13,
        bg: conflictReq ? "var(--l-amber-soft)" : "var(--l-on-soft)",
        color: conflictReq ? "var(--l-amber-ink)" : "var(--l-on-ink)",
      });

      ctx.status(conflictReq ? "Interlock prevented conflicting route clearance!" : `Signal 1: ${clear1 ? "GREEN" : "RED"}, Signal 2: ${clear2 ? "GREEN" : "RED"}.`, "good");
      addReadout(ctx, [
        ["Signal 1", clear1 ? "CLEAR" : "STOP"],
        ["Signal 2", clear2 ? "CLEAR" : "STOP"],
        ["Interlock", "SAFE ✓", "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Test Both Levers", () => { req1 = true; req2 = true; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Clear Route 1", () => { req1 = true; req2 = false; occ1 = false; ctx.sfx.win(); render(); }),
    ]);
    render();
  }

  // 8.6 (MS, Extra): Challenge Lab — Break □P → P
  function mountKripkeReflexiveBreakLab(ctx) {
    let selfLoop = true;
    let arrow01 = true;
    let p0 = true;
    let p1 = true;

    const svg = ctx.svg("Challenge lab break Kripke axiom T", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const reach0 = [];
      if (selfLoop) reach0.push(0);
      if (arrow01) reach0.push(1);
      const boxP = reach0.every((w) => (w === 0 ? p0 : p1));
      const broken = boxP && !p0;

      callout(ctx, layer, 320, 34, broken ? "🏆 CHALLENGE SOLVED! w₀ ⊨ □P is TRUE while w₀ ⊨ P is FALSE!" : "Challenge: Make w₀ ⊨ □P TRUE and w₀ ⊨ P FALSE at the same time!", {
        fontSize: 13.5,
        bg: broken ? "var(--l-on-soft)" : "var(--l-amber-soft)",
        color: broken ? "var(--l-on-ink)" : "var(--l-amber-ink)",
      });

      if (selfLoop) {
        ctx.shape(layer, "path", { d: "M 160 120 C 130 56, 230 56, 200 120", fill: "none", stroke: "var(--l-sky)", "stroke-width": 3 });
      }
      if (arrow01) {
        drawWire(ctx, layer, "M 224 164 L 416 164", true, 3.5);
      }

      svgBtn(ctx, layer, 136, 120, 88, 88, "w₀", () => { p0 = !p0; ctx.sfx.pop(); render(); }, { rx: 44, sub: p0 ? "P = 1" : "P = 0", active: p0 });
      svgBtn(ctx, layer, 416, 120, 88, 88, "w₁", () => { p1 = !p1; ctx.sfx.pop(); render(); }, { rx: 44, sub: p1 ? "P = 1" : "P = 0", active: p1 });

      svgBtn(ctx, layer, 80, 274, 224, 60, "Self-Loop R(w₀, w₀)", () => { selfLoop = !selfLoop; ctx.sfx.whoosh(); render(); }, { sub: selfLoop ? "Present" : "Removed!", active: !selfLoop });
      svgBtn(ctx, layer, 336, 274, 224, 60, "Arrow R(w₀, w₁)", () => { arrow01 = !arrow01; ctx.sfx.pop(); render(); }, { sub: arrow01 ? "Present" : "Removed", active: arrow01 });

      ctx.status(broken ? "Axiom T broken! Non-reflexive Kripke frames falsify □P → P." : "Hint: Remove the self-loop on w₀ and set P(w₀)=0, P(w₁)=1.", broken ? "good" : "");
      addReadout(ctx, [
        ["w₀ ⊨ □P", boxP ? "1 (True)" : "0 (False)"],
        ["w₀ ⊨ P", p0 ? "1 (True)" : "0 (False)"],
        ["Countermodel?", broken ? "SOLVED ✓" : "Not yet", broken ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Reset Challenge", () => { selfLoop = true; arrow01 = true; p0 = true; p1 = true; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.7 (MS, Extra): Smart-Contract Invariant Audit
  function mountSmartContractInvariantAudit(ctx) {
    let safeCEI = false; // Checks-Effects-Interactions
    let contractBal = 10;
    let userDeposit = 4;
    let attackerStole = 0;

    const svg = ctx.svg("Smart contract reentrancy invariant audit", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function runWithdraw() {
      if (userDeposit <= 0) return;
      if (safeCEI) {
        // Check -> Effect -> Interaction
        const amt = userDeposit;
        userDeposit = 0;
        contractBal -= amt;
        ctx.sfx.win();
      } else {
        // Vulnerable: Interaction before Effect triggers 1 reentrant drain!
        const amt = userDeposit;
        contractBal = Math.max(0, contractBal - amt * 2);
        attackerStole += amt;
        userDeposit = 0;
        ctx.sfx.whoosh();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const invOk = contractBal >= userDeposit && attackerStole === 0;

      callout(ctx, layer, 320, 34, safeCEI ? "Pattern: Checks → Effects → Interactions (Reentrancy Safe)" : "BUGGY Pattern: External Call BEFORE Balance Zeroing!", {
        fontSize: 13.5,
        bg: safeCEI ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: safeCEI ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.shape(layer, "rect", { x: 48, y: 82, width: 256, height: 146, rx: 16, fill: "var(--l-card)", stroke: "var(--l-line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 176, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-muted)" }, "Vault Contract");
      ctx.shape(layer, "text", { x: 176, y: 160, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--l-ink)" }, `Vault: ${contractBal} ETH`);
      ctx.shape(layer, "text", { x: 176, y: 196, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--l-sky-ink)" }, `User Ledger: ${userDeposit} ETH`);

      ctx.shape(layer, "rect", { x: 336, y: 82, width: 256, height: 146, rx: 16, fill: invOk ? "var(--l-on-soft)" : "var(--l-coral-soft)", stroke: invOk ? "var(--l-on)" : "var(--l-coral)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 464, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--l-muted)" }, "Solvency Invariant");
      ctx.shape(layer, "text", { x: 464, y: 160, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: invOk ? "var(--l-on-ink)" : "var(--l-coral-ink)" }, invOk ? "SAFE ✓" : `DRAINED! (${attackerStole} stolen)`);
      ctx.shape(layer, "text", { x: 464, y: 196, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--l-ink)" }, "□(Vault ≥ Σ UserLedgers)");

      svgBtn(ctx, layer, 64, 272, 240, 58, userDeposit > 0 ? "Execute withdraw()" : "↺ Reset Vault", () => {
        if (userDeposit > 0) runWithdraw();
        else {
          contractBal = 10;
          userDeposit = 4;
          attackerStole = 0;
          ctx.sfx.pop();
          render();
        }
      }, { active: userDeposit > 0 });

      svgBtn(ctx, layer, 336, 272, 240, 58, safeCEI ? "Switch to Buggy Order" : "Patch to Safe CEI Order", () => {
        safeCEI = !safeCEI;
        contractBal = 10;
        userDeposit = 4;
        attackerStole = 0;
        ctx.sfx.whoosh();
        render();
      }, { active: safeCEI });

      ctx.status(invOk ? "Invariant holds!" : "Reentrancy exploit drained extra ETH before state updated!", invOk ? "good" : "warn");
      addReadout(ctx, [
        ["Order", safeCEI ? "Checks-Effects-Interact" : "Interact-Before-Effect"],
        ["Vault / Stolen", `${contractBal} / ${attackerStole} ETH`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Run withdraw()", runWithdraw, { primary: true }),
      ctx.btn("Patch / Break CEI", () => { safeCEI = !safeCEI; contractBal = 10; userDeposit = 4; attackerStole = 0; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 8.8 (PhD, Extra): DNA Strand-Displacement Logic Gates
  function mountDnaStrandDisplacementGates(ctx) {
    let strandA = true;
    let strandB = false;
    let gate = "AND";

    const svg = ctx.svg("DNA strand-displacement logic gate", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const out = gate === "AND" ? strandA && strandB : strandA || strandB;

      callout(ctx, layer, 320, 34, `Molecular Toehold Strand Displacement: DNA ${gate} Gate`, { fontSize: 14.5 });

      svgBtn(ctx, layer, 24, 86, 166, 68, "Input Strand A", () => { strandA = !strandA; ctx.sfx.pop(); render(); }, { sub: strandA ? "5'-ATGCTA-3' (Present)" : "Absent", active: strandA });
      svgBtn(ctx, layer, 24, 186, 166, 68, "Input Strand B", () => { strandB = !strandB; ctx.sfx.pop(); render(); }, { sub: strandB ? "5'-CGTAGG-3' (Present)" : "Absent", active: strandB });

      drawWire(ctx, layer, "M 190 120 L 246 156", strandA, 4.5);
      drawWire(ctx, layer, "M 190 220 L 246 184", strandB, 4.5);

      ctx.shape(layer, "rect", { x: 246, y: 116, width: 204, height: 112, rx: 18, fill: out ? "var(--l-on-soft)" : "var(--l-panel)", stroke: out ? "var(--l-on)" : "var(--l-axis)", "stroke-width": 2.6 });
      ctx.shape(layer, "text", { x: 348, y: 162, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-ink)" }, `DNA ${gate}`);
      ctx.shape(layer, "text", { x: 348, y: 190, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--l-muted)" }, gate === "AND" ? "2-step sequential toehold" : "Parallel displacement");

      drawWire(ctx, layer, "M 450 172 L 498 172", out, 4.5);
      ctx.shape(layer, "rect", { x: 498, y: 122, width: 118, height: 100, rx: 16, fill: out ? "#fde047" : "var(--l-card)", stroke: out ? "#b45309" : "var(--l-line)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 557, y: 168, "text-anchor": "middle", "font-size": 28, fill: "var(--l-ink)" }, out ? "🧬✨" : "🧬");
      ctx.shape(layer, "text", { x: 557, y: 202, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: out ? "#422006" : "var(--l-muted)" }, out ? "Fluorescing!" : "Quenched");

      callout(ctx, layer, 320, 326, out ? "Output strand displaced! Fluorophore unquenched (1 · HIGH)." : "Insufficient toehold binding — complex remains quenched (0 · LOW).", { fontSize: 13 });

      ctx.status(out ? `DNA ${gate} released output fluorophore strand!` : `Add ${gate === "AND" ? "both strands A and B" : "either strand A or B"} to displace output.`, out ? "good" : "");
      addReadout(ctx, [
        ["DNA Gate", gate],
        ["Strands", `A=${strandA ? 1 : 0}, B=${strandB ? 1 : 0}`],
        ["Fluorophore", out ? "1 · Displaced" : "0 · Quenched", out ? "var(--l-on-ink)" : "var(--l-muted)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["AND", "DNA AND"], ["OR", "DNA OR"]], "AND", (v) => {
        gate = v;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Add/Remove A", () => { strandA = !strandA; ctx.sfx.pop(); render(); }),
      ctx.btn("Add/Remove B", () => { strandB = !strandB; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.9 (PhD, Extra): Epistemic Byzantine Agreement
  function mountEpistemicByzantineAgreement(ctx) {
    const traitors = [false, false, false, true]; // 4 generals, 1 traitor by default (n=4 >= 3*1+1)

    const svg = ctx.svg("Epistemic Byzantine agreement n >= 3f + 1", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const f = traitors.filter(Boolean).length;
      const n = 4;
      const possible = n >= 3 * f + 1;

      callout(ctx, layer, 320, 34, `Byzantine Generals (n = 4, f = ${f} traitor${f === 1 ? "" : "s"}): Tap a general to flip Loyal ↔ Traitor!`, { fontSize: 13 });

      const pos = [
        { x: 160, y: 120 },
        { x: 480, y: 120 },
        { x: 160, y: 244 },
        { x: 480, y: 244 },
      ];
      for (let i = 0; i < 4; i++) {
        for (let j = i + 1; j < 4; j++) {
          const tainted = traitors[i] || traitors[j];
          ctx.shape(layer, "line", { x1: pos[i].x, y1: pos[i].y, x2: pos[j].x, y2: pos[j].y, stroke: tainted ? "var(--l-coral)" : "var(--l-on)", "stroke-width": tainted ? 2 : 3, "stroke-dasharray": tainted ? "5 4" : null });
        }
      }

      pos.forEach((p, i) => {
        const isT = traitors[i];
        svgBtn(ctx, layer, p.x - 66, p.y - 32, 132, 64, `General ${i + 1}`, () => {
          traitors[i] = !traitors[i];
          ctx.sfx.whoosh();
          render();
        }, {
          sub: isT ? "😈 Traitor" : "🛡️ Loyal",
          active: !isT,
          fill: isT ? "var(--l-coral-soft)" : "var(--l-on-soft)",
          stroke: isT ? "var(--l-coral)" : "var(--l-on)",
          ink: isT ? "var(--l-coral-ink)" : "var(--l-on-ink)",
        });
      });

      callout(ctx, layer, 320, 346, possible ? `n = 4 ≥ 3(${f}) + 1 = ${3 * f + 1}  ⇒  AGREEMENT ACHIEVABLE ✓` : `n = 4 < 3(${f}) + 1 = ${3 * f + 1}  ⇒  IMPOSSIBLE (Split-brain equivocation!)`, {
        fontSize: 13.5,
        bg: possible ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: possible ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.status(possible ? `Consensus achievable with ${f} traitor(s) among 4 generals.` : `Impossible! ${f} traitors can confuse loyal generals indefinitely when n < 3f + 1.`, possible ? "good" : "warn");
      addReadout(ctx, [
        ["Generals n", "4"],
        ["Traitors f", String(f)],
        ["Consensus", possible ? "Possible (n ≥ 3f+1)" : "Impossible!", possible ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("f = 1 (Possible)", () => { traitors.splice(0, 4, false, false, false, true); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("f = 2 (Impossible)", () => { traitors.splice(0, 4, false, false, true, true); ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  const unit8Chapters = [
    {
      id: "traffic-light-ltl-safety",
      tier: "3-6",
      isExtra: true,
      icon: "🚦",
      title: "Case Study: Traffic-Light LTL Safety",
      prompt: "Tap North–South and East–West lights and toggle the Safe Guard interlock to prevent crashes!",
      speech: {
        en: "Tap the intersection lights and test how the safety guard prevents two green lights at once!",
        fr: "Touche les feux du carrefour pour voir comment la sécurité empêche deux feux verts ensemble !",
        zh: "点击十字路口的红绿灯，看看安全互锁如何防止两个方向同时亮绿灯！",
        yue: "撳下十字路口嘅紅綠燈，睇下安全互鎖點樣防止兩邊一齊著綠燈！",
      },
      biggerIdea: {
        summary: "Safety rules make sure bad things NEVER happen! A good traffic controller obeys the temporal invariant: Never (NS Green AND EW Green).",
        formula: "□¬(NS_Green ∧ EW_Green)  ∧  □(Waiting → ◇Green)",
        note: "Temporal logic lets engineers prove intersections and elevators deadlock-free before building them.",
      },
      mount: (ctx) => mountTrafficLightLtlSafety(wrapCtx(ctx)),
    },
    {
      id: "verilog-alu-synthesis",
      tier: "7-12",
      isExtra: true,
      icon: "🖥️",
      title: "Hardware Verilog ALU Synthesis",
      prompt: "Flip 4-bit inputs A and B, switch opcodes ADD, SUB, AND, XOR, SLT, and watch the Verilog ALU flags!",
      speech: {
        en: "Flip four-bit inputs and switch ALU opcodes to see how hardware synthesizes arithmetic and logic!",
        fr: "Inverse les bits et change l'opcode de l'UAL pour voir l'arithmétique matérielle en Verilog !",
        zh: "拨动四位输入A和B并切换运算码，体验硬件描述语言Verilog算术逻辑单元的综合！",
        yue: "撥動四位輸入A同B再切換運算碼，體驗Verilog算術邏輯單元ALU嘅運作！",
      },
      biggerIdea: {
        summary: "An Arithmetic Logic Unit (ALU) wires adders, bitwise gates, and a multiplexer together so one opcode selects ADD, SUB, AND, XOR, or Compare.",
        formula: "Y = Mux_op(A+B, A−B, A∧B, A⊕B, A<B)",
        note: "Verilog synthesis compiles these expressions directly into FPGA LUTs and standard-cell gates.",
      },
      mount: (ctx) => mountVerilogAluSynthesis(wrapCtx(ctx)),
    },
    {
      id: "z3-smt-timetable",
      tier: "hs",
      isExtra: true,
      icon: "📅",
      title: "Z3 SMT Timetable Solver",
      prompt: "Tap Math, CS, and Art to move time slots—spot Pigeonhole UNSAT with 2 slots vs SAT with 3!",
      speech: {
        en: "Assign classes to time slots under no-overlap constraints and test SMT satisfiability!",
        fr: "Assigne les cours aux créneaux sans conflit et teste la satisfiabilité SMT !",
        zh: "给三门课程安排无冲突时间段，体验Z3 SMT约束求解器如何找出可行解或UNSAT核！",
        yue: "幫三科編排無衝突時間表，體驗Z3 SMT約束求解器點樣判SAT同UNSAT！",
      },
      biggerIdea: {
        summary: "Constraint schedulers encode 'no two classes at the same time' as integer inequality atoms (Slot_i ≠ Slot_j) solved by SMT solvers like Z3.",
        formula: "distinct(Math, CS, Art)  ∧  ∀c ∈ [0, K)",
        note: "Airline crew scheduling, university exams, and register allocation are all SMT/SAT problems!",
      },
      mount: (ctx) => mountZ3SmtTimetable(wrapCtx(ctx)),
    },
    {
      id: "zk-boolean-circuit",
      tier: "ug",
      isExtra: true,
      icon: "🕵️",
      title: "Zero-Knowledge Circuit Proof",
      prompt: "Flip secret bits A and B, mask wires with random pads, and run challenge rounds to convince the verifier!",
      speech: {
        en: "Run zero-knowledge gate challenges to prove you know satisfying inputs without leaking a single secret bit!",
        fr: "Lance des défis à divulgation nulle de connaissance sans révéler le moindre bit secret !",
        zh: "用一次性随机掩码隐藏导线真值，体验零知识布尔电路证明如何只靠抽查建立100%信任！",
        yue: "用隨機掩碼收埋導線真值，體驗零知識布林電路證明點樣唔洩密又令人信服！",
      },
      biggerIdea: {
        summary: "By masking wire values with random one-time pads and opening only ONE gate challenge per round, a dishonest prover is caught while secrets stay hidden!",
        formula: "Soundness Error ≤ (1 − 1/m)^k → 0  as k → ∞",
        note: "Modern zk-SNARKs and zk-STARKs generalize this idea into succinct cryptographic proofs.",
      },
      mount: (ctx) => mountZkBooleanCircuit(wrapCtx(ctx)),
    },
    {
      id: "railway-interlocking-logic",
      tier: "ug",
      isExtra: true,
      icon: "🚆",
      title: "Railway Interlocking Safety",
      prompt: "Toggle route levers and track occupancy sensors—watch Boolean interlock guards keep trains safe!",
      speech: {
        en: "Test railway track sensors and route levers to verify interlocking safety invariants!",
        fr: "Teste les capteurs de voie et leviers d'itinéraire pour vérifier l'enclenchement ferroviaire !",
        zh: "切换轨道占用传感器与进路手柄，验证铁路联锁布尔安全逻辑如何杜绝冲突放行！",
        yue: "切換路軌佔用感測器同進路掣，驗證鐵路聯鎖邏輯點樣防止衝突放行！",
      },
      biggerIdea: {
        summary: "Railway interlocking tables enforce two ironclad invariants: never clear a signal into an occupied block, and never clear two conflicting routes together.",
        formula: "Clear₁ ↔ Req₁ ∧ ¬Occ₁ ∧ ¬Req₂",
        note: "Formal Boolean & SAT verification checks modern railway interlockings with thousands of variables.",
      },
      mount: (ctx) => mountRailwayInterlockingLogic(wrapCtx(ctx)),
    },
    {
      id: "kripke-reflexive-break-lab",
      tier: "ms",
      isExtra: true,
      icon: "🧩",
      title: "Challenge: Break □P → P",
      prompt: "Modify the Kripke self-loop and world valuations to construct a countermodel breaking □P → P!",
      speech: {
        en: "Challenge Lab: remove reflexivity and set world truths to break Modal Axiom T!",
        fr: "Défi : supprime la réflexivité et règle les mondes pour invalider l'axiome modal T !",
        zh: "挑战实验室：去掉自反环并调节世界真值，亲手构造反例打破模态公理□P→P！",
        yue: "挑戰實驗室：拆走自反箭嘴再調真值，親手構造反例打破模態公理□P→P！",
      },
      biggerIdea: {
        summary: "Axiom T (□P → P) is valid across ALL frames ONLY when every world can see itself (reflexivity). Removing R(w₀, w₀) lets □P hold vacuously or via w₁ while P is false at w₀!",
        formula: "w₀ ⊨ □P  ∧  w₀ ⊭ P   (when ¬R(w₀, w₀))",
        note: "This distinguishes Knowledge (Kripke S4/S5, reflexive: what you know is true) from Belief (KD45, serial: you can believe something false!).",
      },
      mount: (ctx) => mountKripkeReflexiveBreakLab(wrapCtx(ctx)),
    },
    {
      id: "smart-contract-invariant-audit",
      tier: "ms",
      isExtra: true,
      icon: "📜",
      title: "Smart-Contract Invariant Audit",
      prompt: "Run withdraw() before and after patching to Checks–Effects–Interactions to catch reentrancy!",
      speech: {
        en: "Audit a smart-contract withdrawal order to catch and patch a classic reentrancy invariant bug!",
        fr: "Audite l'ordre d'un contrat intelligent pour corriger une faille de réentrance !",
        zh: "审计智能合约提款执行顺序，对比重入攻击漏洞与“检查-生效-交互”修复方案！",
        yue: "審計智能合約提款順序，對比可重入漏洞同Check-Effects-Interactions修復！",
      },
      biggerIdea: {
        summary: "Sending funds BEFORE updating internal user balances lets an attacker re-enter withdraw() while their ledger balance still looks positive!",
        formula: "□(ContractBalance ≥ Σ UserDeposits)   via Checks–Effects–Interactions",
        note: "Formal invariant auditing in Hoare/temporal logic catches reentrancy before deployment.",
      },
      mount: (ctx) => mountSmartContractInvariantAudit(wrapCtx(ctx)),
    },
    {
      id: "dna-strand-displacement-gates",
      tier: "phd",
      isExtra: true,
      icon: "🧬",
      title: "DNA Strand-Displacement Gates",
      prompt: "Toggle DNA input strands A and B to trigger toehold-mediated strand displacement fluorescence!",
      speech: {
        en: "Introduce synthetic DNA strands A and B to compute Boolean AND and OR inside a test tube!",
        fr: "Introduit des brins d'ADN synthétiques pour réaliser des portes logiques par déplacement de brin !",
        zh: "加入单链DNA输入A和B触发支点链置换反应，在分子层面实现与门和或门计算！",
        yue: "加入單鏈DNA輸入A同B觸發支點鏈置換反應，喺分子層面實現邏輯門！",
      },
      biggerIdea: {
        summary: "DNA molecules act as programmable logic gates: an exposed single-stranded toehold lets an input strand zip across and displace an output signal strand!",
        formula: "A + B + GateComplex → Waste + OutputStrand",
        note: "Seesaw DNA circuits with over 100 gates have implemented neural networks and square-root circuits in wet labs.",
      },
      mount: (ctx) => mountDnaStrandDisplacementGates(wrapCtx(ctx)),
    },
    {
      id: "epistemic-byzantine-agreement",
      tier: "phd",
      isExtra: true,
      icon: "🛡️",
      title: "Epistemic Byzantine Agreement",
      prompt: "Flip generals between Loyal and Traitor to test Lamport–Shostak–Pease's n ≥ 3f + 1 bound!",
      speech: {
        en: "Flip traitor generals in a four-node network to test why Byzantine agreement needs n at least 3f plus 1!",
        fr: "Teste la tolérance aux pannes byzantines pour voir pourquoi il faut au moins 3f + 1 généraux !",
        zh: "在四节点网络中切换忠诚与叛徒将军，验证拜占庭共识为什么必须满足n≥3f+1！",
        yue: "喺四節點網絡切換忠誠同叛徒將軍，驗證拜占庭共識點解要n≥3f+1！",
      },
      biggerIdea: {
        summary: "With n = 4 generals, 1 traitor can be outvoted and isolated—but 2 traitors can send conflicting votes that split the 2 loyal generals into indistinguishable epistemic worlds!",
        formula: "Byzantine Agreement Solvable  ⟺  n ≥ 3f + 1",
        note: "Epistemic logic proves the impossibility via an indistinguishability chain across signed/unsigned executions.",
      },
      mount: (ctx) => mountEpistemicByzantineAgreement(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("logic", "u8-logic-frontiers", unit8Chapters);
})();
