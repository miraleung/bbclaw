/* Unit 6 (MS / PhD): Sequents, Gödel, Presburger, Epistemic, PDL, Separation Logic, ALC & Coq/Lean Tactics (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLogicKit;
  const { wrapCtx, addReadout, ctrlRow, callout, svgBtn, drawWire } = K;

  // 6.1: Sequent Calculus LK Cut-Elimination
  function mountSequentLkCutElim(ctx) {
    let eliminated = false;
    let presetIdx = 0;
    const presets = [
      {
        title: "Cut on (A ∨ C)",
        left: "A ∧ B ⊢ A ∨ C",
        right: "A ∨ C, ¬C ⊢ A",
        cut: "Cut (A ∨ C):  A ∧ B, ¬C ⊢ A",
        axiom: "Axiom:  A ⊢ A   →   ∧L, Weakening",
        clean: "Cut-Free:  A ∧ B, ¬C ⊢ A",
      },
      {
        title: "Cut on Lemma (Q ∧ R)",
        left: "P, P→(Q∧R) ⊢ Q∧R",
        right: "Q∧R ⊢ Q",
        cut: "Cut (Q ∧ R):  P, P→(Q∧R) ⊢ Q",
        axiom: "Axiom:  Q ⊢ Q   →   ∧L, →L",
        clean: "Cut-Free:  P, P→(Q∧R) ⊢ Q",
      },
    ];

    const svg = ctx.svg("Sequent calculus LK cut elimination", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function toggleElim() {
      eliminated = !eliminated;
      ctx.sfx.win();
      render();
    }

    function render() {
      layer.replaceChildren();
      const pr = presets[presetIdx];
      callout(
        ctx,
        layer,
        320,
        30,
        eliminated ? "Cut-Free Proof! Only subformulas of the goal sequent appear!" : `Tap any branch or the Cut Rule below to eliminate ${pr.title}!`,
        {
          fontSize: 13,
          bg: eliminated ? "var(--l-on-soft)" : "var(--l-amber-soft)",
          color: eliminated ? "var(--l-on-ink)" : "var(--l-amber-ink)",
        },
      );

      if (!eliminated) {
        svgBtn(ctx, layer, 36, 70, 272, 108, "Left Branch (Intro Cut)", toggleElim, {
          sub: pr.left,
          active: false,
          ariaLabel: `Left branch ${pr.left}, click to eliminate cut`,
        });
        svgBtn(ctx, layer, 332, 70, 272, 108, "Right Branch (Uses Cut)", toggleElim, {
          sub: pr.right,
          active: false,
          ariaLabel: `Right branch ${pr.right}, click to eliminate cut`,
        });

        drawWire(ctx, layer, "M 172 178 L 320 220", false, 3.5);
        drawWire(ctx, layer, "M 468 178 L 320 220", false, 3.5);

        svgBtn(ctx, layer, 104, 220, 432, 72, pr.cut, toggleElim, {
          sub: "External lemma disappears when Cut is eliminated — Tap!",
          active: false,
          fill: "var(--l-amber-soft)",
          stroke: "var(--l-amber)",
          ink: "var(--l-amber-ink)",
        });
      } else {
        svgBtn(ctx, layer, 104, 82, 432, 76, pr.axiom, toggleElim, {
          sub: "Direct analytic derivation (no detour lemmas)",
          active: true,
        });

        drawWire(ctx, layer, "M 320 158 L 320 214", true, 4.5);

        svgBtn(ctx, layer, 104, 214, 432, 78, pr.clean, toggleElim, {
          sub: "Subformula Property satisfied ✓",
          active: true,
        });
      }

      svgBtn(ctx, layer, 176, 318, 288, 60, eliminated ? "Restore Cut Lemma" : "✂️ Eliminate Cut Rule!", toggleElim, { active: eliminated });

      ctx.status(eliminated ? "Gentzen Hauptsatz: Cut-free proof uses only subformulas!" : "Cut rule introduces an external lemma — tap any branch to eliminate!", eliminated ? "good" : "");
      addReadout(ctx, [
        ["Proof Form", eliminated ? "Cut-Free (Analytic)" : "Contains Cut"],
        ["Subformula Property", eliminated ? "Satisfied ✓" : "External Cut"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["0", "Cut (A∨C)"], ["1", "Cut (Q∧R)"]], "0", (v) => {
        presetIdx = Number(v);
        eliminated = false;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Eliminate / Restore Cut", toggleElim, { primary: true }),
    ]);
    render();
  }

  // 6.2: Gödel Numbering & Diagonalization Fixed Point
  function mountGodelDiagonalization(ctx) {
    const tokens = ["¬", "0", "=", "0"];
    const codes = { "¬": 1, "∀": 2, "0": 3, "S": 4, "=": 5, "x": 6 };
    const primes = [2, 3, 5, 7];
    let diagStep = 0; // 0: Gödel encode, 1: Diagonalize G ↔ ¬Prov(⌈G⌉)

    const svg = ctx.svg("Godel numbering and diagonalization", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    const syms = Object.keys(codes);

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 34, "Tap any symbol slot below to change the formula & watch its Gödel Prime Number update!", { fontSize: 12.5 });

      let prodStr = "";
      let prodVal = 1n;
      tokens.forEach((tok, i) => {
        const exp = codes[tok];
        const p = primes[i];
        prodVal *= BigInt(p) ** BigInt(exp);
        prodStr += `${p}^${exp}${i < tokens.length - 1 ? " · " : ""}`;
        svgBtn(ctx, layer, 54 + i * 138, 72, 118, 76, tok, () => {
          const next = syms[(syms.indexOf(tok) + 1) % syms.length];
          tokens[i] = next;
          ctx.sfx.pop();
          render();
        }, { sub: `Code ${exp} (${p}^${exp})`, active: true, fontSize: 22 });
      });

      const numText = prodVal.toString();
      const shortNum = numText.length > 18 ? numText.slice(0, 14) + "… (" + numText.length + " digits)" : numText;
      ctx.shape(layer, "rect", { x: 48, y: 170, width: 544, height: 64, rx: 14, fill: "var(--l-sky-soft)", stroke: "var(--l-sky)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 196, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-sky-ink)" }, `⌈${tokens.join("")}⌉ = ${prodStr}`);
      ctx.shape(layer, "text", { x: 320, y: 220, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, `Unique Integer = ${shortNum}`);

      ctx.shape(layer, "rect", {
        x: 48,
        y: 244,
        width: 544,
        height: 140,
        rx: 16,
        fill: diagStep ? "var(--l-on-soft)" : "var(--l-panel)",
        stroke: diagStep ? "var(--l-on)" : "var(--l-line)",
        "stroke-width": 2.2,
      });
      ctx.shape(layer, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 15.5, "font-weight": 900, fill: "var(--l-ink)" }, diagStep ? "Diagonal Fixed-Point:  PA ⊢ G ↔ ¬Prov_PA(⌈G⌉)" : "Apply Diagonal Lemma to ¬Prov_PA(x):");
      ctx.shape(layer, "text", { x: 320, y: 300, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: diagStep ? "var(--l-on-ink)" : "var(--l-muted)" }, diagStep ? "If PA is consistent: PA ⊬ G AND PA ⊬ ¬G  (G is true but unprovable!)" : "Tap 'Diagonalize' below to construct self-referential sentence G.");
      svgBtn(ctx, layer, 200, 316, 240, 60, diagStep ? "Reset Lemma View" : "Build Fixed Point G!", () => {
        diagStep = diagStep ? 0 : 1;
        ctx.sfx.win();
        render();
      }, { active: Boolean(diagStep) });

      ctx.status(`Gödel number ⌈${tokens.join("")}⌉ = ${shortNum}.`, "good");
      addReadout(ctx, [
        ["Formula", tokens.join("")],
        ["Prime Encoding", prodStr],
        ["Gödel Number", shortNum, "var(--l-sky-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Diagonalize G", () => { diagStep = 1; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Preset ¬0=0", () => { tokens.splice(0, 4, "¬", "0", "=", "0"); ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.3: Peano vs Presburger Decidability
  function mountPeanoVsPresburger(ctx) {
    let theory = "PRESBURGER";
    let a = 3;
    let b = 4;

    const svg = ctx.svg("Peano vs Presburger arithmetic explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const isPres = theory === "PRESBURGER";
      callout(ctx, layer, 320, 36, isPres ? "Presburger Arithmetic Th(ℕ, +): Complete & Decidable!" : "Peano Arithmetic Th(ℕ, +, ×): Incomplete & Undecidable!", {
        fontSize: 14.5,
        bg: isPres ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: isPres ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      svgBtn(ctx, layer, 90, 80, 200, 64, `Pick a = ${a}`, () => { a = (a % 6) + 1; ctx.sfx.pop(); render(); }, { active: true });
      svgBtn(ctx, layer, 350, 80, 200, 64, `Pick b = ${b}`, () => { b = (b % 6) + 1; ctx.sfx.pop(); render(); }, { active: true });

      const stmt = isPres
        ? `∃x (x + x = ${a + b})   ⟺   (${a + b} ≡ 0 mod 2)`
        : `∃x (x · x = ${a * b})   +   Gödel Coding`;
      const holds = isPres ? (a + b) % 2 === 0 : Number.isInteger(Math.sqrt(a * b));

      ctx.shape(layer, "rect", { x: 48, y: 174, width: 544, height: 96, rx: 16, fill: "var(--l-card)", stroke: "var(--l-axis)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 210, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-ink)" }, stmt);
      ctx.shape(layer, "text", { x: 320, y: 242, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: holds ? "var(--l-on-ink)" : "var(--l-amber-ink)" }, holds ? "Formula evaluates TRUE for current (a, b)" : "Formula evaluates FALSE for current (a, b)");

      ctx.shape(layer, "rect", { x: 48, y: 294, width: 544, height: 74, rx: 14, fill: "var(--l-panel)", stroke: "var(--l-line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--l-ink)" }, isPres ? "Cooper's Quantifier Elimination removes ∃ using congruence mod k!" : "Adding multiplication × encodes Turing halting & Gödel sentences!");
      ctx.shape(layer, "text", { x: 320, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--l-muted)" }, isPres ? "Complexity: Doubly Exponential (Decidable)" : "Theorem: No algorithm decides all first-order sentences of (ℕ, +, ×)");

      ctx.status(isPres ? "Presburger (+ only) eliminates quantifiers cleanly!" : "Peano (+ and ×) crosses the undecidability barrier!", isPres ? "good" : "warn");
      addReadout(ctx, [
        ["Signature", isPres ? "(ℕ, 0, 1, +)" : "(ℕ, 0, 1, +, ×)"],
        ["Decidable?", isPres ? "YES (Complete)" : "NO (Incomplete)", isPres ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["PRESBURGER", "Presburger (+)"], ["PEANO", "Peano (+, ×)"]], "PRESBURGER", (v) => {
        theory = v;
        render();
      }),
    );
    render();
  }

  // 6.4: Epistemic Muddy Children
  function mountEpistemicMuddyChildren(ctx) {
    let muddyCount = 2; // 1, 2, or 3 out of 3 children
    let round = 0; // 0: father announces >=1 muddy; 1..3: ask "Do you know?"

    const svg = ctx.svg("Epistemic muddy children Kripke cube", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const children = [0, 1, 2].map((i) => i < muddyCount);
      const stepKnown = round >= muddyCount;

      callout(ctx, layer, 320, 34, `Father: 'At least 1 child has mud!'  |  Announcement Round ${round}`, { fontSize: 14 });

      // 3 children cards
      children.forEach((isMuddy, i) => {
        const x = 44 + i * 192;
        const knows = isMuddy ? round >= muddyCount : round > muddyCount;
        ctx.shape(layer, "rect", {
          x,
          y: 64,
          width: 170,
          height: 152,
          rx: 18,
          fill: knows ? "var(--l-on-soft)" : "var(--l-card)",
          stroke: knows ? "var(--l-on)" : "var(--l-line)",
          "stroke-width": knows ? 2.8 : 1.8,
        });
        ctx.shape(layer, "text", { x: x + 85, y: 118, "text-anchor": "middle", "font-size": 36, fill: "var(--l-ink)" }, isMuddy ? "🧒🏽" : "🧒");
        ctx.shape(layer, "text", { x: x + 85, y: 152, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-ink)" }, `Child ${i + 1}: ${isMuddy ? "Muddy" : "Clean"}`);
        ctx.shape(layer, "text", { x: x + 85, y: 182, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: knows ? "var(--l-on-ink)" : "var(--l-amber-ink)" }, knows ? "Knows own state! ✋" : "Still unsure… 🤔");
      });

      // Surviving possible world counts (weights >= round)
      const remainingWorlds = [0, 1, 2, 3].filter((w) => w >= Math.min(round, muddyCount) && w >= 1);
      ctx.shape(layer, "rect", { x: 44, y: 234, width: 552, height: 64, rx: 14, fill: "var(--l-sky-soft)", stroke: "var(--l-sky)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 320, y: 262, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--l-sky-ink)" }, `Surviving Muddy Counts in Epistemic Model: { ${remainingWorlds.join(", ")} }`);
      ctx.shape(layer, "text", { x: 320, y: 284, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--l-ink)" }, stepKnown ? `At round ${muddyCount}, all ${muddyCount} muddy children simultaneously deduce they are muddy!` : `Each 'No one knows' eliminates states with ${round} muddy child(ren).`);

      svgBtn(ctx, layer, 180, 316, 280, 60, stepKnown ? "↺ Restart Rounds" : "Broadcast Round +1 ▶", () => {
        round = stepKnown ? 0 : round + 1;
        if (round === muddyCount) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { active: stepKnown });

      ctx.status(stepKnown ? `Common knowledge reached! ${muddyCount} muddy children raise hands at Round ${muddyCount}!` : `Round ${round}: No child knows yet—broadcasting eliminates k ≤ ${round}.`, stepKnown ? "good" : "");
      addReadout(ctx, [
        ["Muddy k", `${muddyCount} of 3`],
        ["Round", String(round)],
        ["Deduced?", stepKnown ? "YES (Round k)" : "Waiting…", stepKnown ? "var(--l-on-ink)" : "var(--l-amber-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["1", "k = 1 Muddy"], ["2", "k = 2 Muddy"], ["3", "k = 3 Muddy"]], "2", (v) => {
        muddyCount = Number(v);
        round = 0;
        render();
      }),
    );
    ctrlRow(ctx, [
      ctx.btn("Next Announcement ▶", () => { round = round >= muddyCount ? 0 : round + 1; ctx.sfx.win(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 6.5: Propositional Dynamic Logic ([α]φ)
  function mountDynamicLogicPdl(ctx) {
    let prog = "SEQ"; // SEQ: a;b, CHOICE: a∪b, STAR: a*
    const safe = [true, true, false]; // s0, s1, s2

    const svg = ctx.svg("Propositional dynamic logic transition graph", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function reachable() {
      if (prog === "SEQ") return [2]; // s0 -a-> s1 -b-> s2
      if (prog === "CHOICE") return [1, 2]; // s0 -a-> s1, s0 -b-> s2
      return [0, 1]; // s0 -(a*)-> {s0, s1}
    }

    function render() {
      layer.replaceChildren();
      const reach = reachable();
      const boxSafe = reach.every((s) => safe[s]);
      const diaSafe = reach.some((s) => safe[s]);
      const progName = prog === "SEQ" ? "a ; b" : prog === "CHOICE" ? "a ∪ b" : "a*";

      callout(ctx, layer, 320, 34, `Program α = (${progName}) from s₀  |  Tap s₀, s₁, s₂ to toggle Safe (φ)`, { fontSize: 13.5 });

      const pos = [
        { id: 0, x: 118, y: 180, name: "s₀" },
        { id: 1, x: 320, y: 180, name: "s₁" },
        { id: 2, x: 522, y: 180, name: "s₂" },
      ];
      drawWire(ctx, layer, "M 164 180 L 274 180", true, 3.5);
      drawWire(ctx, layer, "M 366 180 L 476 180", prog === "SEQ", 3.5);
      drawWire(ctx, layer, "M 118 134 Q 320 56 522 134", prog === "CHOICE", 3.5);

      ctx.shape(layer, "text", { x: 219, y: 168, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--l-sky-ink)" }, "a");
      ctx.shape(layer, "text", { x: 421, y: 168, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--l-sky-ink)" }, "b");
      ctx.shape(layer, "text", { x: 320, y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--l-violet-ink)" }, "b");

      pos.forEach((s) => {
        const isReach = reach.includes(s.id);
        svgBtn(ctx, layer, s.x - 44, s.y - 44, 88, 88, s.name, () => {
          safe[s.id] = !safe[s.id];
          ctx.sfx.pop();
          render();
        }, {
          rx: 44,
          sub: `${safe[s.id] ? "φ ✓" : "¬φ ✕"}${isReach ? " ★" : ""}`,
          active: safe[s.id],
        });
      });

      callout(ctx, layer, 176, 326, `[${progName}]φ (Safety): ${boxSafe ? "TRUE" : "FALSE"}`, {
        fontSize: 14,
        bg: boxSafe ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: boxSafe ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });
      callout(ctx, layer, 464, 326, `⟨${progName}⟩φ (Liveness): ${diaSafe ? "TRUE" : "FALSE"}`, {
        fontSize: 14,
        bg: diaSafe ? "var(--l-on-soft)" : "var(--l-coral-soft)",
        color: diaSafe ? "var(--l-on-ink)" : "var(--l-coral-ink)",
      });

      ctx.status(`Reachable from s₀ under ${progName}: {${reach.map((i) => "s" + i).join(", ")}}.`, boxSafe ? "good" : "warn");
      addReadout(ctx, [
        ["Program α", progName],
        ["Reachable", `{${reach.map((i) => "s" + i).join(", ")}}`],
        [`[${progName}]φ`, boxSafe ? "TRUE" : "FALSE", boxSafe ? "var(--l-on-ink)" : "var(--l-coral-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["SEQ", "a ; b"], ["CHOICE", "a ∪ b"], ["STAR", "a*"]], "SEQ", (v) => {
        prog = v;
        render();
      }),
    );
    render();
  }

  // 6.6: Separation Logic (P * Q) & Frame Rule
  function mountSeparationLogicHeap(ctx) {
    let aliased = false; // true => x == y (not separating!), false => x != y (x↦v1 * y↦v2)
    let valX = 3;
    const valY = 7;

    const svg = ctx.svg("Separation logic heap frame rule", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 34, aliased ? "Aliased (x = y)! x ↦ _ * y ↦ _ is FALSE (overlapping heap!)" : "Separating Conjunction (x ↦ " + valX + ") * (y ↦ " + valY + "): Disjoint Heaplets!", {
        fontSize: 13.5,
        bg: aliased ? "var(--l-coral-soft)" : "var(--l-on-soft)",
        color: aliased ? "var(--l-coral-ink)" : "var(--l-on-ink)",
      });

      // Pointer boxes
      svgBtn(ctx, layer, 54, 88, 134, 62, "Ptr x", () => { valX = (valX % 9) + 1; ctx.sfx.pop(); render(); }, { sub: aliased ? "addr 0x10" : "addr 0x10", active: true });
      svgBtn(ctx, layer, 54, 198, 134, 62, "Ptr y", () => { aliased = !aliased; ctx.sfx.whoosh(); render(); }, { sub: aliased ? "addr 0x10 (ALIAS!)" : "addr 0x24", active: !aliased });

      drawWire(ctx, layer, "M 188 119 L 336 119", true, 4);
      drawWire(ctx, layer, aliased ? "M 188 229 L 336 135" : "M 188 229 L 336 229", !aliased, 4);

      // Heap cells
      ctx.shape(layer, "rect", { x: 336, y: 84, width: 248, height: 68, rx: 14, fill: "var(--l-on-soft)", stroke: "var(--l-on)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 460, y: 124, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--l-on-ink)" }, `Heap[0x10] = ${valX}`);

      ctx.shape(layer, "rect", { x: 336, y: 194, width: 248, height: 68, rx: 14, fill: aliased ? "var(--l-panel)" : "var(--l-sky-soft)", stroke: aliased ? "var(--l-line)" : "var(--l-sky)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 460, y: 234, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: aliased ? "var(--l-muted)" : "var(--l-sky-ink)" }, `Heap[0x24] = ${valY} (Frame R)`);

      svgBtn(ctx, layer, 64, 294, 240, 60, "Mutate [x] := x + 1", () => {
        valX = (valX % 9) + 1;
        ctx.sfx.pop();
        render();
      }, { active: true });
      svgBtn(ctx, layer, 336, 294, 240, 60, aliased ? "Separate x ≠ y" : "Force Alias x = y", () => {
        aliased = !aliased;
        ctx.sfx.whoosh();
        render();
      }, { active: aliased });

      ctx.status(aliased ? "Aliasing violates *! Mutating [x] overwrites [y] too!" : `Frame Rule holds: mutating [x] leaves frame (y ↦ ${valY}) untouched!`, aliased ? "warn" : "good");
      addReadout(ctx, [
        ["Disjoint x * y", aliased ? "FALSE (Aliased)" : "TRUE ✓", aliased ? "var(--l-coral-ink)" : "var(--l-on-ink)"],
        ["Frame [y]", `${valY} (untouched)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Mutate [x] := x+1", () => { valX = (valX % 9) + 1; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Toggle Alias x = y", () => { aliased = !aliased; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 6.7: Description Logic Ontologies (ALC)
  function mountDescriptionLogicAlc(ctx) {
    let isDoc = true;
    let hasChild = true;
    let isChildlessClash = false;

    const svg = ctx.svg("Description logic ALC tableau reasoner", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const happyParent = hasChild && isDoc;
      const clash = isChildlessClash && hasChild;

      callout(ctx, layer, 320, 34, "TBox:  HappyParent ≡ ∃hasChild.Doctor   |   Tap ABox facts below!", { fontSize: 13.5 });

      svgBtn(ctx, layer, 44, 78, 174, 70, "hasChild(alice, bob)", () => { hasChild = !hasChild; ctx.sfx.pop(); render(); }, { sub: hasChild ? "True" : "False", active: hasChild });
      svgBtn(ctx, layer, 234, 78, 174, 70, "Doctor(bob)", () => { isDoc = !isDoc; ctx.sfx.pop(); render(); }, { sub: isDoc ? "True" : "False", active: isDoc });
      svgBtn(ctx, layer, 424, 78, 174, 70, "∀hasChild.⊥ (alice)", () => { isChildlessClash = !isChildlessClash; ctx.sfx.whoosh(); render(); }, { sub: isChildlessClash ? "Active" : "Off", active: isChildlessClash });

      ctx.shape(layer, "rect", {
        x: 64,
        y: 184,
        width: 512,
        height: 152,
        rx: 18,
        fill: clash ? "var(--l-coral-soft)" : happyParent ? "var(--l-on-soft)" : "var(--l-panel)",
        stroke: clash ? "var(--l-coral)" : happyParent ? "var(--l-on)" : "var(--l-line)",
        "stroke-width": 2.4,
      });
      ctx.shape(layer, "text", { x: 320, y: 230, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--l-ink)" }, clash ? "ALC TABLEAU CLASH (⊥)! Inconsistent Ontology" : happyParent ? "Inferred: HappyParent(alice) ✓" : "Not yet HappyParent(alice)");
      ctx.shape(layer, "text", { x: 320, y: 266, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--l-muted)" }, clash ? "alice has child bob AND ∀hasChild.⊥ forces bob ∈ ⊥!" : happyParent ? "Witness bob satisfies hasChild(alice,bob) ∧ Doctor(bob)." : "Enable both hasChild(alice,bob) and Doctor(bob).");

      ctx.status(clash ? "Ontology inconsistent! Tableau branch closed with clash ⊥." : happyParent ? "ALC reasoner inferred HappyParent(alice)!" : "Insufficient witnesses for ∃hasChild.Doctor.", clash ? "warn" : happyParent ? "good" : "");
      addReadout(ctx, [
        ["HappyParent(alice)", happyParent ? "YES" : "NO", happyParent ? "var(--l-on-ink)" : "var(--l-muted)"],
        ["Ontology", clash ? "CLASH (⊥)" : "Consistent", clash ? "var(--l-coral-ink)" : "var(--l-on-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Reset Consistent", () => { hasChild = true; isDoc = true; isChildlessClash = false; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Trigger Clash ⊥", () => { hasChild = true; isChildlessClash = true; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 6.8: Coq / Lean Tactic Proof Stepper
  function mountTacticProofStepper(ctx) {
    // Interactive goal state machine for proving: P → Q → (P ∧ Q)
    let stage = 0;
    const states = [
      { hyps: [], goals: ["P → Q → (P ∧ Q)"], hint: "Use `intro hP` to move P into hypotheses." },
      { hyps: ["hP : P"], goals: ["Q → (P ∧ Q)"], hint: "Use `intro hQ` to move Q into hypotheses." },
      { hyps: ["hP : P", "hQ : Q"], goals: ["P ∧ Q"], hint: "Use `split` to break ∧ into two subgoals." },
      { hyps: ["hP : P", "hQ : Q"], goals: ["P", "Q"], hint: "Use `exact hP` to close the first goal!" },
      { hyps: ["hP : P", "hQ : Q"], goals: ["Q"], hint: "Use `exact hQ` to finish the proof!" },
      { hyps: ["hP : P", "hQ : Q"], goals: [], hint: "No goals remaining — Q.E.D.!" },
    ];
    let msg = "";

    const svg = ctx.svg("Coq and Lean tactic proof stepper", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function applyTactic(tactic) {
      msg = "";
      if ((stage === 0 || stage === 1) && tactic === "intro") {
        stage++;
        ctx.sfx.pop();
      } else if (stage === 2 && tactic === "split") {
        stage++;
        ctx.sfx.pop();
      } else if (stage === 3 && tactic === "exact_p") {
        stage++;
        ctx.sfx.pop();
      } else if (stage === 4 && tactic === "exact_q") {
        stage++;
        ctx.sfx.win();
      } else {
        msg = "Tactic doesn't apply here — check the hint!";
        ctx.sfx.whoosh();
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const st = states[stage];
      const qed = st.goals.length === 0;

      ctx.shape(layer, "rect", { x: 40, y: 24, width: 560, height: 112, rx: 14, fill: "var(--l-panel)", stroke: "var(--l-line)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 60, y: 50, "font-size": 13, "font-weight": 900, fill: "var(--l-muted)" }, "Context (Hypotheses):");
      if (!st.hyps.length) {
        ctx.shape(layer, "text", { x: 60, y: 82, "font-size": 14, "font-weight": 700, fill: "var(--l-muted)" }, "(empty context)");
      } else {
        st.hyps.forEach((h, i) => {
          ctx.shape(layer, "text", { x: 60, y: 78 + i * 24, "font-size": 15, "font-weight": 900, fill: "var(--l-sky-ink)" }, h);
        });
      }

      ctx.shape(layer, "rect", { x: 40, y: 148, width: 560, height: 110, rx: 14, fill: qed ? "var(--l-on-soft)" : "var(--l-card)", stroke: qed ? "var(--l-on)" : "var(--l-axis)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 60, y: 174, "font-size": 13, "font-weight": 900, fill: qed ? "var(--l-on-ink)" : "var(--l-muted)" }, qed ? "Proof Complete!" : `Remaining Subgoals (${st.goals.length}):`);
      if (qed) {
        ctx.shape(layer, "text", { x: 320, y: 218, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--l-on-ink)" }, "🎉 No goals remaining! (Qed)");
      } else {
        st.goals.forEach((g, i) => {
          ctx.shape(layer, "text", { x: 64, y: 204 + i * 26, "font-size": 16, "font-weight": 900, fill: "var(--l-ink)" }, `⊢  ${g}`);
        });
      }

      // Clickable tactic buttons on stage
      svgBtn(ctx, layer, 40, 268, 128, 60, "intro", () => applyTactic("intro"), { active: stage <= 1 });
      svgBtn(ctx, layer, 184, 268, 128, 60, "split", () => applyTactic("split"), { active: stage === 2 });
      svgBtn(ctx, layer, 328, 268, 128, 60, "exact hP", () => applyTactic("exact_p"), { active: stage === 3 });
      svgBtn(ctx, layer, 472, 268, 128, 60, "exact hQ", () => applyTactic("exact_q"), { active: stage === 4 });

      callout(ctx, layer, 320, 360, msg || st.hint, { fontSize: 13 });
      ctx.status(msg || st.hint, qed ? "good" : msg ? "warn" : "");
      addReadout(ctx, [
        ["Subgoals", String(st.goals.length), qed ? "var(--l-on-ink)" : "var(--l-ink)"],
        ["Next Tactic", stage <= 1 ? "intro" : stage === 2 ? "split" : stage === 3 ? "exact hP" : stage === 4 ? "exact hQ" : "Qed!"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↺ Reset Proof", () => { stage = 0; msg = ""; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  const unit6Chapters = [
    {
      id: "sequent-lk-cut-elim",
      tier: "ms",
      icon: "📜",
      title: "Sequent Calculus LK Cut-Elimination",
      prompt: "Eliminate the intermediate Cut lemma to transform the derivation into an analytic cut-free proof!",
      speech: {
        en: "Eliminate the cut rule in Gentzen's sequent calculus to obtain a subformula-clean proof!",
        fr: "Élimine la règle de coupure dans le calcul des séquents LK pour retrouver la propriété de sous-formule !",
        zh: "在根岑相继式演算LK中消去切割规则，得到仅包含子公式的解析证明！",
        yue: "喺根岑相繼式演算LK消去切割規則，得到只含子公式嘅解析證明！",
      },
      biggerIdea: {
        summary: "Gentzen's Hauptsatz proves that any detour through an auxiliary lemma (Cut) can be eliminated, leaving a direct proof whose lines only use subformulas of the goal!",
        formula: "Cut: (Γ ⊢ Δ, A)  &  (A, Σ ⊢ Π)   ⇒   (Γ, Σ ⊢ Δ, Π)",
        note: "Cut-elimination immediately implies consistency: the empty sequent ⊢ cannot be proved!",
      },
      mount: (ctx) => mountSequentLkCutElim(wrapCtx(ctx)),
    },
    {
      id: "godel-diagonalization",
      tier: "phd",
      icon: "🔑",
      title: "Gödel Numbering & Fixed Point",
      prompt: "Tap symbols to encode formulas as unique prime products, then construct Gödel's fixed-point G!",
      speech: {
        en: "Encode logical formulas as prime powers and build Godel's self-referential fixed point G!",
        fr: "Code les formules en produits de nombres premiers et construis le point fixe de Gödel !",
        zh: "把逻辑符号编成素数幂乘积的哥德尔数，并构造自指不动点命题G！",
        yue: "將邏輯符號編成質數次方乘積嘅哥德爾數，再構造自指不動點G！",
      },
      biggerIdea: {
        summary: "Unique prime factorization turns syntax into arithmetic. The Diagonal Lemma then builds G stating 'I am not provable in PA'!",
        formula: "⌈s₁…s_k⌉ = ∏ p_i^{code(s_i)}   |   PA ⊢ G ↔ ¬Prov_PA(⌈G⌉)",
        note: "Because PA cannot prove a false statement if consistent, G must be true yet unprovable!",
      },
      mount: (ctx) => mountGodelDiagonalization(wrapCtx(ctx)),
    },
    {
      id: "peano-vs-presburger",
      tier: "ms",
      icon: "🧮",
      title: "Peano vs Presburger Decidability",
      prompt: "Switch between (ℕ, +) Presburger arithmetic and (ℕ, +, ×) Peano arithmetic to see where decidability breaks!",
      speech: {
        en: "Compare decidable Presburger addition against undecidable Peano arithmetic with multiplication!",
        fr: "Compare l'arithmétique décidable de Presburger avec l'arithmétique indécidable de Peano !",
        zh: "对比只含加法的普莱斯伯格可判定算术与加入乘法后不可判定的皮亚诺算术！",
        yue: "對比只有加法嘅可判定Presburger算術同加入乘法後不可判定嘅Peano算術！",
      },
      biggerIdea: {
        summary: "Without multiplication, quantifier elimination + congruence checks decide every sentence of (ℕ, +). Multiplication lets formulas encode Turing machines!",
        formula: "Th(ℕ, +) is Decidable   |   Th(ℕ, +, ×) is Undecidable",
        note: "SMT solvers use Presburger's linear integer arithmetic (LIA) heavily in software verification.",
      },
      mount: (ctx) => mountPeanoVsPresburger(wrapCtx(ctx)),
    },
    {
      id: "epistemic-muddy-children",
      tier: "ms",
      icon: "🧒",
      title: "Epistemic Muddy Children",
      prompt: "Choose k muddy children and broadcast 'No one knows' rounds until common knowledge unlocks!",
      speech: {
        en: "Step through public announcements in the Muddy Children puzzle to watch higher-order knowledge update!",
        fr: "Enchaîne les annonces publiques dans l'énigme des enfants boueux pour voir la connaissance évoluer !",
        zh: "逐轮广播公共宣告“没人知道自己脏”，观察克里普克认知边如何消除并达成共识！",
        yue: "逐輪廣播「冇人知自己污糟」，睇下認知邊點樣消除直到一齊舉手！",
      },
      biggerIdea: {
        summary: "Even though every child already sees mud on others, the father's public announcement creates COMMON KNOWLEDGE—each 'I don't know' rules out one smaller k!",
        formula: "With k muddy children, all k know at Round k",
        note: "Dynamic Epistemic Logic formalizes how public announcements prune Kripke accessibility graphs.",
      },
      mount: (ctx) => mountEpistemicMuddyChildren(wrapCtx(ctx)),
    },
    {
      id: "dynamic-logic-pdl",
      tier: "ms",
      icon: "⚡",
      title: "Dynamic Logic & Programs ([α]φ)",
      prompt: "Switch regular programs a;b, a∪b, a* and toggle safe states to test [α]φ and ⟨α⟩φ!",
      speech: {
        en: "Toggle state safety and test sequential, choice, and star programs in Propositional Dynamic Logic!",
        fr: "Teste la sûreté et la vivacité des programmes a;b, a∪b et a* en logique dynamique PDL !",
        zh: "切换顺序、选择与克林星号程序，检验动态逻辑安全性[α]φ与活性⟨α⟩φ！",
        yue: "切換順序、選擇同星號程式，檢驗動態邏輯安全性[α]φ同活性⟨α⟩φ！",
      },
      biggerIdea: {
        summary: "[α]φ says EVERY run of program α ends in a φ-state (safety); ⟨α⟩φ says SOME run reaches φ (liveness).",
        formula: "[a;b]φ ↔ [a][b]φ   |   [a*]φ ↔ φ ∧ [a][a*]φ",
        note: "PDL unifies modal logic and Hoare program verification into one decidable algebra.",
      },
      mount: (ctx) => mountDynamicLogicPdl(wrapCtx(ctx)),
    },
    {
      id: "separation-logic-heap",
      tier: "phd",
      icon: "🧠",
      title: "Separation Logic (P * Q) Frame Rule",
      prompt: "Mutate pointer [x] and toggle aliasing x = y to test the Separating Conjunction * and Frame Rule!",
      speech: {
        en: "Mutate heap pointers and toggle aliasing to see why Separating Conjunction isolates memory frames!",
        fr: "Modifie les pointeurs du tas et teste l'aliasing pour voir la règle du cadre en logique de séparation !",
        zh: "修改堆指针并切换别名冲突，理解分离逻辑合取*与局部框架规则如何隔离内存！",
        yue: "修改堆指標並切換別名衝突，睇清分離邏輯*同Frame規則點樣隔離記憶體！",
      },
      biggerIdea: {
        summary: "P * Q asserts that the heap splits into TWO DISJOINT parts satisfying P and Q. That disjointness makes local reasoning via the Frame Rule sound!",
        formula: "{P} C {Q}   ⇒   {P * R} C {Q * R}   (when C doesn't modify vars(R))",
        note: "Separation logic powers industrial static analyzers like Meta's Infer.",
      },
      mount: (ctx) => mountSeparationLogicHeap(wrapCtx(ctx)),
    },
    {
      id: "description-logic-alc",
      tier: "phd",
      icon: "🏛️",
      title: "Description Logic Ontologies (ALC)",
      prompt: "Toggle ABox assertions and ∀hasChild.⊥ constraints to run ALC ontology classification and clash detection!",
      speech: {
        en: "Toggle ontology assertions and run ALC tableau reasoning to classify individuals or catch clashes!",
        fr: "Active les assertions ABox pour inférer des concepts et détecter les incohérences en logique ALC !",
        zh: "开关本体论ABox断言，运行ALC表推演推理概念归属与矛盾冲突！",
        yue: "開關本體論ABox斷言，運行ALC表推演推理概念歸屬同衝突檢測！",
      },
      biggerIdea: {
        summary: "Description Logic ALC sits behind OWL Web Ontologies—its tableau algorithm expands existential witnesses (∃R.C) and universal rules (∀R.D) until saturation or clash ⊥.",
        formula: "HappyParent ≡ ∃hasChild.Doctor",
        note: "ALC is a syntactic variant of multi-modal logic K, making ontology reasoning decidable!",
      },
      mount: (ctx) => mountDescriptionLogicAlc(wrapCtx(ctx)),
    },
    {
      id: "tactic-proof-stepper",
      tier: "phd",
      icon: "🧭",
      title: "Coq / Lean Tactic Proof Stepper",
      prompt: "Apply intro, split, exact hP, and exact hQ tactics to transform live subgoals into Q.E.D.!",
      speech: {
        en: "Click interactive proof tactics like intro, split, and exact to discharge every Lean or Coq subgoal!",
        fr: "Clique sur les tactiques intro, split et exact pour prouver le but comme dans Coq ou Lean !",
        zh: "点击intro、split、exact等策略按钮，像在Coq或Lean里一样交互式消解全部子目标！",
        yue: "撳intro、split、exact等策略掣，好似用Coq或Lean咁逐步證明晒所有子目標！",
      },
      biggerIdea: {
        summary: "Proof assistants work backward from goals using tactics: `intro` moves hypotheses into context; `split` breaks conjunctions; `exact` supplies a matching proof term!",
        formula: "⊢ P → Q → (P ∧ Q)   —[intro; intro; split; exact]→   Qed",
        note: "Behind the scenes, tactics synthesize a verified λ-term checked by a tiny trusted kernel.",
      },
      mount: (ctx) => mountTacticProofStepper(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("logic", "u6-proof-theory-epistemic", unit6Chapters);
})();
