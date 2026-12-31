// Direct-manipulation CS Theory, Cryptography, Systems & Distributed Systems
// visualizers. Each chapter registers on window.Experiments[subject] with live
// SVG/DOM interaction, theme-aware --algo-* colors, and worked CS solutions.
(() => {
  const NS = "http://www.w3.org/2000/svg";

  function add(subject, name, tier, play) {
    (window.Experiments[subject] ||= []).push({ name, tier, play });
  }

  function makeSvg(label, viewBox, maxH = "min(33dvh,205px)") {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
    svg.classList.add("algo-svg");
    svg.style.height = maxH;
    return svg;
  }

  function shape(parent, tag, attrs = {}, text) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      node.setAttribute(k, String(v));
    }
    if (text !== undefined) node.textContent = String(text);
    parent.append(node);
    return node;
  }

  function addDefs(svg) {
    const defs = shape(svg, "defs");
    const specs = [
      ["arr-muted", "var(--algo-muted)"],
      ["arr-blue", "var(--algo-blue)"],
      ["arr-green", "var(--algo-green)"],
      ["arr-amber", "var(--algo-amber)"],
      ["arr-coral", "var(--algo-coral)"],
    ];
    for (const [id, fill] of specs) {
      const m = shape(defs, "marker", {
        id,
        viewBox: "0 0 10 10",
        refX: 8,
        refY: 5,
        markerWidth: 6,
        markerHeight: 6,
        orient: "auto-start-reverse",
      });
      shape(m, "path", { d: "M 0 1 L 10 5 L 0 9 z", fill });
    }
  }

  function hitAction(node, handler) {
    node.onclick = handler;
    node.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handler(e);
      }
    };
  }

  // =========================================================================
  // 1. computation · "Interactive DFA & Regex state runner" (7-12)
  // =========================================================================
  add("computation", "Interactive DFA & Regex state runner", "7-12", ({ B, E, stage, solution, feedback }) => {
    const modes = {
      ends_ab: {
        label: "Ends ab",
        regex: ".*ab",
        togglePrompt: (edgeFixed) =>
          edgeFixed ? "q₁—b→q₂ ✓" : "q₁—b→q₀ ✗",
        tests: [
          { s: "ab", want: true },
          { s: "aab", want: true },
          { s: "aba", want: false },
          { s: "bb", want: false },
        ],
        nextState(q, sym, edgeFixed) {
          if (q === 0) return sym === "a" ? 1 : 0;
          if (q === 1) return sym === "a" ? 1 : (edgeFixed ? 2 : 0);
          return sym === "a" ? 1 : 0;
        },
      },
      a_star_b_plus: {
        label: "Regex a*b+",
        regex: "a*b+",
        togglePrompt: (edgeFixed) =>
          edgeFixed ? "Edge q₁ —b→ q₂ (Accept)" : "Edge q₁ —b→ q₀ (Loop)",
        tests: [
          { s: "ab", want: true },
          { s: "aaab", want: true },
          { s: "b", want: false },
          { s: "aba", want: false },
        ],
        // Here q0 = a*, q1 = saw 'a' or ready for final 'b' transition:
        // Wait: to keep exact 3-state q0->q1->q2 where q1--b-->q2 vs q0 cleanly models a+b+:
        // For "a*b+": q0 --a--> q0, q0 --b--> q2 (if 1 b needed), OR q0 --a--> q1, q1 --a--> q1, q1 --b--> q2, q2 --b--> q2, q2 --a--> q0(trap)!
        // Let's make a*b+ exact on 3 states with q1--b-->q2 vs q0:
        // Wait: if q0 = start, q0 --a--> q1, q0 --b--> q2, q1 --a--> q1, q1 --b--> (q2 or q0), q2 --b--> q2, q2 --a--> q0(Wait: if q2--a-->q0 and q0 is trap? No, q0 is start!)
        // Cleanest 3-state a*b+ with q1--b-->q2 toggle:
        // q0 (start): a->q1, b->q2(or q1) -> let's test "a+b+" vs "a*b+"!
        // In a*b+: if b arrives at q0, it's accepted! Wait: if q0--b-->q2 directly, then "b" is accepted, and q1 is dead trap (q2--a-->q1, q1--a,b-->q1)!
        // Wait: the prompt specifically says: "3-state automaton SVG (q₀ start, q₁, q₂ accepting double-circle) accepting strings matching a*b+ or "ends with ab". Users toggle an edge transition (q₁ --b--> q₂ vs q₀)".
        // Using "a+b+"? No, if "Ends with ab" uses q₁ --b--> q₂ vs q₀, let's check a*b+ with q₀ --a--> q₀, q₀ --b--> q₁? If q₁ is non-accepting and q₂ is accepting, "b" only takes 1 step so it wouldn't reach q₂ unless q₀--b-->q₂ or q₁--b-->q₂ (which is a*bb+).
        // Wait: if we let "a*b+" have q₀ --a--> q₀, q₀ --b--> q₂, q₂ --b--> q₂, q₂ --a--> q₁ (trap), AND for "Ends with ab" q₁ --b--> q₂ vs q₀, OR let the user toggle q₁ --b--> q₂ vs q₀ in BOTH (in "a*b+" mode: q₀=start a*, q₁=saw first b? No, if q₁--b-->q₂ accepts a*b+, wait: in "Ends with ab" it is exact!).
        // Let's make "Ends with ab" the default where q₁ --b--> q₂ vs q₀ is the exact toggle, AND "a*b+" mode where q₁ is the saw-b state? No, in "a*b+" q₂ is accepting: q₀ --a--> q₀, q₀ --b--> q₂, q₂ --b--> q₂, q₂ --a--> q₁(trap), where the user can toggle q₂ --a--> q₁(trap) vs q₂ --a--> q₀(reset)! That way BOTH languages are 100% mathematically exact!
      },
    };
    // Fix a_star_b_plus exact DFA:
    modes.a_star_b_plus = {
      label: "a*b+",
      regex: "a*b+",
      togglePrompt: (edgeFixed) =>
        edgeFixed ? "q₂—a→q₁ (Trap)" : "q₂—a→q₀ (Bug)",
      tests: [
        { s: "b", want: true },
        { s: "aaabbb", want: true },
        { s: "aaa", want: false },
        { s: "aba", want: false },
      ],
      nextState(q, sym, edgeFixed) {
        if (q === 0) return sym === "a" ? 0 : 2;
        if (q === 2) return sym === "b" ? 2 : (edgeFixed ? 1 : 0);
        return 1; // q1 is dead trap
      },
    };

    let modeKey = "ends_ab";
    let edgeFixed = true;
    let inputStr = "aab";
    let stepIdx = 0;
    let curState = 0;
    let lastEdge = "";
    let suiteResults = null;
    let lastAction = "";

    const svg = makeSvg("3-state DFA state machine diagram", "0 0 560 175", "min(25dvh,160px)");
    const row1 = E("div", { class: "algo-controls" });
    const row2 = E("div", { class: "algo-controls" });
    const meter = E("output", { class: "algo-meter" });

    function evalWord(word) {
      const m = modes[modeKey];
      let q = 0;
      for (const ch of word) q = m.nextState(q, ch, edgeFixed);
      return q === 2;
    }

    function resetTrace() {
      stepIdx = 0;
      curState = 0;
      lastEdge = "";
      suiteResults = null;
    }

    function paint(silent) {
      const m = modes[modeKey];
      const accepted = inputStr.length > 0 && stepIdx === inputStr.length && curState === 2;
      const finished = inputStr.length > 0 && stepIdx >= inputStr.length;

      svg.replaceChildren();
      addDefs(svg);

      const pos = [
        { x: 110, y: 92, name: "q₀", sub: modeKey === "ends_ab" ? "start" : "a* loop" },
        { x: 280, y: 92, name: "q₁", sub: modeKey === "ends_ab" ? "saw …a" : "trap" },
        { x: 450, y: 92, name: "q₂", sub: "accept" },
      ];

      // Start arrow into q0
      shape(svg, "line", {
        x1: 32, y1: 92, x2: 70, y2: 92,
        stroke: "var(--algo-ink)", "stroke-width": 2.5, "marker-end": "url(#arr-muted)",
      });
      shape(svg, "text", { x: 46, y: 80, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--algo-muted)" }, "start");

      const drawEdge = (d, lx, ly, label, active, toggleable) => {
        const stroke = toggleable
          ? (edgeFixed ? "var(--algo-green)" : "var(--algo-coral)")
          : active ? "var(--algo-amber)" : "var(--algo-muted)";
        const marker = toggleable
          ? (edgeFixed ? "url(#arr-green)" : "url(#arr-coral)")
          : active ? "url(#arr-amber)" : "url(#arr-muted)";
        const g = shape(svg, "g", toggleable ? { role: "button", tabindex: 0, "aria-label": "Toggle edge transition" } : {});
        if (toggleable) {
          shape(g, "path", { d, fill: "none", stroke: "transparent", "stroke-width": 20 });
          hitAction(g, () => {
            edgeFixed = !edgeFixed;
            resetTrace();
            B.sfx?.pop();
            paint(false);
          });
        }
        shape(g, "path", {
          d,
          fill: "none",
          stroke,
          "stroke-width": active || toggleable ? 3 : 2,
          "stroke-dasharray": toggleable && !edgeFixed ? "5 4" : "none",
          "marker-end": marker,
        });
        shape(g, "rect", {
          x: lx - 15, y: ly - 10, width: 30, height: 18, rx: 6,
          fill: toggleable ? (edgeFixed ? "var(--algo-green-fill)" : "var(--algo-coral-fill)") : "var(--surface-lowest, #fff)",
          stroke, "stroke-width": 1.2,
        });
        shape(g, "text", {
          x: lx, y: ly + 3, "text-anchor": "middle", "font-size": 12, "font-weight": 800,
          fill: toggleable ? (edgeFixed ? "var(--algo-green)" : "var(--algo-coral)") : "var(--algo-ink)",
        }, label);
      };

      if (modeKey === "ends_ab") {
        // q0 self-loop b
        drawEdge("M 92 64 C 78 24, 142 24, 128 64", 110, 24, "b", lastEdge === "0->0", false);
        // q0 --a--> q1
        drawEdge("M 142 84 Q 195 62 246 84", 195, 62, "a", lastEdge === "0->1", false);
        // q1 self-loop a
        drawEdge("M 262 64 C 248 24, 312 24, 298 64", 280, 24, "a", lastEdge === "1->1", false);
        // Toggleable edge: q1 --b--> q2 (if edgeFixed) OR q1 --b--> q0 (if !edgeFixed)
        if (edgeFixed) {
          drawEdge("M 312 86 Q 365 62 414 86", 365, 62, "b", lastEdge === "1->2", true);
        } else {
          drawEdge("M 252 112 Q 195 148 138 112", 195, 145, "b", lastEdge === "1->0", true);
        }
        // q2 --a--> q1
        drawEdge("M 420 112 Q 365 142 312 112", 365, 138, "a", lastEdge === "2->1", false);
        // q2 --b--> q0
        drawEdge("M 434 120 Q 280 172 126 120", 280, 160, "b", lastEdge === "2->0", false);
      } else {
        // a*b+ mode
        drawEdge("M 92 64 C 78 24, 142 24, 128 64", 110, 24, "a", lastEdge === "0->0", false);
        drawEdge("M 134 68 Q 280 14 426 68", 280, 26, "b", lastEdge === "0->2", false);
        drawEdge("M 432 64 C 418 24, 482 24, 468 64", 450, 24, "b", lastEdge === "2->2", false);
        drawEdge("M 262 64 C 248 24, 312 24, 298 64", 280, 24, "a,b", lastEdge === "1->1", false);
        if (edgeFixed) {
          drawEdge("M 418 96 L 314 96", 366, 86, "a", lastEdge === "2->1", true);
        } else {
          drawEdge("M 430 118 Q 280 166 130 118", 280, 154, "a", lastEdge === "2->0", true);
        }
      }

      pos.forEach((p, idx) => {
        const isActive = curState === idx;
        const isAccept = idx === 2;
        const fill = isActive
          ? (isAccept ? "var(--algo-green-fill)" : "var(--algo-amber-fill)")
          : (isAccept ? "var(--algo-blue-fill)" : "var(--surface-lowest, #fff)");
        const stroke = isActive
          ? (isAccept ? "var(--algo-green)" : "var(--algo-amber)")
          : (isAccept ? "var(--algo-blue)" : "var(--line-strong, #64748b)");
        if (isActive) {
          shape(svg, "circle", { cx: p.x, cy: p.y, r: 35, fill: "none", stroke, "stroke-width": 2.5, "stroke-dasharray": "4 3" });
        }
        shape(svg, "circle", { cx: p.x, cy: p.y, r: 28, fill, stroke, "stroke-width": isActive ? 3.5 : 2.5 });
        if (isAccept) {
          shape(svg, "circle", { cx: p.x, cy: p.y, r: 22, fill: "none", stroke, "stroke-width": 1.8 });
        }
        shape(svg, "text", { x: p.x, y: p.y - 2, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--algo-ink)" }, p.name);
        shape(svg, "text", { x: p.x, y: p.y + 13, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "var(--algo-muted)" }, p.sub);
      });

      row1.replaceChildren(
        ...Object.entries(modes).map(([k, spec]) =>
          E("button", {
            type: "button",
            text: spec.label,
            "aria-pressed": String(modeKey === k),
            onclick: () => {
              modeKey = k;
              edgeFixed = true;
              inputStr = k === "ends_ab" ? "aab" : "ab";
              resetTrace();
              lastAction = "mode";
              B.sfx?.pop();
              paint(false);
            },
          }),
        ),
        E("button", {
          type: "button",
          text: m.togglePrompt(edgeFixed),
          "aria-pressed": String(edgeFixed),
          onclick: () => {
            edgeFixed = !edgeFixed;
            resetTrace();
            lastAction = "toggle";
            B.sfx?.pop();
            paint(false);
          },
        }),
      );

      row2.replaceChildren(
        E("button", {
          type: "button",
          text: "+a",
          onclick: () => {
            if (inputStr.length >= 8) {
              inputStr = "";
              resetTrace();
            }
            inputStr += "a";
            suiteResults = null;
            lastAction = "append";
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          text: "+b",
          onclick: () => {
            if (inputStr.length >= 8) {
              inputStr = "";
              resetTrace();
            }
            inputStr += "b";
            suiteResults = null;
            lastAction = "append";
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          class: "primary",
          text: finished ? "Replay ↻" : (inputStr.length ? `Step (${stepIdx}/${inputStr.length})` : "Step"),
          onclick: () => {
            suiteResults = null;
            if (!inputStr.length) inputStr = "ab";
            if (stepIdx >= inputStr.length) {
              resetTrace();
              lastAction = "step";
              B.sfx?.pop();
              paint(false);
              return;
            }
            const sym = inputStr[stepIdx];
            const prev = curState;
            curState = m.nextState(prev, sym, edgeFixed);
            lastEdge = `${prev}->${curState}`;
            stepIdx++;
            lastAction = "step";
            if (stepIdx === inputStr.length && curState === 2) {
              B.sfx?.win();
            } else {
              B.sfx?.pop();
            }
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          text: "Test Suite",
          onclick: () => {
            suiteResults = m.tests.map((t) => ({ ...t, got: evalWord(t.s) }));
            lastAction = "suite";
            const allPass = suiteResults.every((r) => r.got === r.want);
            if (allPass) B.sfx?.win();
            else B.sfx?.boing();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          text: "Clear",
          onclick: () => {
            inputStr = "";
            resetTrace();
            lastAction = "clear";
            B.sfx?.whoosh();
            paint(false);
          },
        }),
      );

      const tapeChars = inputStr
        ? [...inputStr].map((ch, idx) =>
            E("span", {
              class: "algo-pill " + (idx < stepIdx ? "is-green" : idx === stepIdx ? "is-amber" : ""),
              text: ch,
            }),
          )
        : [E("span", { class: "algo-pill", text: "ε (empty)" })];

      const passCount = suiteResults ? suiteResults.filter((r) => r.got === r.want).length : 0;
      const allPass = suiteResults && passCount === suiteResults.length;
      const suitePills = suiteResults
        ? [
            E("span", {
              class: "algo-pill " + (allPass ? "is-green" : "is-coral"),
              text: `Test Suite: ${passCount}/${suiteResults.length} ${allPass ? "passed" : "failed"}`,
            }),
          ]
        : [];

      meter.className = "algo-meter" + (accepted || allPass ? " is-done" : (finished && !accepted) || (suiteResults && !allPass) ? " is-warn" : "");
      meter.replaceChildren(
        E("span", { text: `State: q${curState} · Input:` }),
        ...tapeChars,
        ...suitePills,
      );

      if (!silent) {
        if (allPass) {
          feedback.textContent = `★ 4/4 suite passed! This DFA remembers just enough finite state to recognize "${m.regex}".`;
        } else if (suiteResults && !allPass) {
          feedback.textContent = `Suite failed (${suiteResults.filter((r) => r.got === r.want).length}/4). Toggle the broken edge to repair the DFA!`;
        } else if (lastAction === "clear") {
          feedback.textContent = `Tape cleared! Tap +a or +b to build a new input string.`;
        } else if (lastAction === "append") {
          feedback.textContent = `Added '${inputStr.slice(-1)}' → tape is "${inputStr}". Tap Step to advance from q${curState}!`;
        } else if (accepted) {
          feedback.textContent = `★ Accepted "${inputStr}" in double-circle state q₂! Try toggling the edge or running Test Suite.`;
        } else if (finished) {
          feedback.textContent = `Stopped in q${curState} (not accepted yet). Feed +a/+b or toggle the edge transition!`;
        } else if (lastAction === "toggle") {
          feedback.textContent = `Toggled transition! Tap Step or Test Suite to test the updated DFA.`;
        } else {
          feedback.textContent = `Read '${inputStr[stepIdx - 1] || ""}' → now in q${curState}. Tap Step to consume the next symbol.`;
        }
      } else {
        feedback.textContent = `Build input with +a / +b and tap Step or Test Suite, or click the edge to toggle it.`;
      }

      solution(
        `DFA for "${m.label}" (${m.regex}):\n` +
        `• Start in q₀; double-circle q₂ is the sole accepting state.\n` +
        `• ${modeKey === "ends_ab" ? "q₁ remembers the string currently ends in 'a', so reading 'b' reaches q₂ iff q₁ —b→ q₂." : "q₂ accepts after at least one 'b'; seeing 'a' after 'b' must enter trap q₁."}\n` +
        `Deterministic Finite Automata decide regular languages in O(n) time and O(1) memory.`,
      );
    }

    stage.append(E("h2", { text: "Step symbols through a 3-state DFA" }), svg, row1, row2, meter);
    paint(true);
  });

  // =========================================================================
  // 2. computation · "Lexer & recursive-descent AST builder" (ug)
  // =========================================================================
  add("computation", "Lexer & recursive-descent AST builder", "ug", ({ B, E, stage, solution, feedback }) => {
    const presets = [
      {
        expr: "3 + 4 * 2",
        tokens: ["3", "+", "4", "*", "2"],
        highLabel: "2. High (*)",
        lowLabel: "3. Low (+)",
        firstOpIdx: 3, // *
        secondOpIdx: 1, // +
        valHigh: 8,
        valRoot: 11,
        tree: (step) => {
          if (step <= 1) return null;
          if (step === 2) {
            return { op: "*", left: "4", right: "2", val: step >= 4 ? "8" : null, pendingLeft: "3 +" };
          }
          return {
            op: "+",
            left: { op: null, label: "3", val: "3" },
            right: { op: "*", left: { label: "4" }, right: { label: "2" }, val: step >= 4 ? "8" : null },
            val: step >= 4 ? "11" : null,
          };
        },
      },
      {
        expr: "(3 + 4) * 2",
        tokens: ["(", "3", "+", "4", ")", "*", "2"],
        highLabel: "2. Group ( )",
        lowLabel: "3. Outer (*)",
        firstOpIdx: 2, // + inside ()
        secondOpIdx: 5, // *
        valHigh: 7,
        valRoot: 14,
        tree: (step) => {
          if (step <= 1) return null;
          if (step === 2) {
            return { op: "+", left: "3", right: "4", val: step >= 4 ? "7" : null, pendingRight: "* 2" };
          }
          return {
            op: "*",
            left: { op: "+", left: { label: "3" }, right: { label: "4" }, val: step >= 4 ? "7" : null },
            right: { op: null, label: "2", val: "2" },
            val: step >= 4 ? "14" : null,
          };
        },
      },
      {
        expr: "8 - 2 * 3",
        tokens: ["8", "-", "2", "*", "3"],
        highLabel: "2. High (*)",
        lowLabel: "3. Low (−)",
        firstOpIdx: 3, // *
        secondOpIdx: 1, // -
        valHigh: 6,
        valRoot: 2,
        tree: (step) => {
          if (step <= 1) return null;
          if (step === 2) {
            return { op: "*", left: "2", right: "3", val: step >= 4 ? "6" : null, pendingLeft: "8 −" };
          }
          return {
            op: "−",
            left: { op: null, label: "8", val: "8" },
            right: { op: "*", left: { label: "2" }, right: { label: "3" }, val: step >= 4 ? "6" : null },
            val: step >= 4 ? "2" : null,
          };
        },
      },
    ];

    let presetIdx = 0;
    let step = 0; // 0: raw, 1: tokenized, 2: high parsed, 3: full AST, 4: evaluated

    const svg = makeSvg("Recursive-descent Abstract Syntax Tree", "0 0 560 175", "min(23dvh,148px)");
    const presetRow = E("div", { class: "algo-controls" });
    const stripRow = E("div", { class: "algo-controls" });
    const pipeRow = E("div", { class: "algo-controls" });
    const meter = E("output", { class: "algo-meter" });

    function tokenKind(tok) {
      if (tok === "(" || tok === ")") return "PAREN";
      if (["+", "-", "*"].includes(tok)) return "OP";
      return "NUM";
    }

    function drawAstNode(x, y, label, isOp, valText, highlight) {
      const fill = highlight
        ? "var(--algo-green-fill)"
        : isOp ? "var(--algo-blue-fill)" : "var(--surface-lowest, #fff)";
      const stroke = highlight
        ? "var(--algo-green)"
        : isOp ? "var(--algo-blue)" : "var(--line-strong, #64748b)";
      if (isOp) {
        shape(svg, "circle", { cx: x, cy: y, r: 22, fill, stroke, "stroke-width": 2.5 });
      } else {
        shape(svg, "rect", { x: x - 24, y: y - 18, width: 48, height: 36, rx: 10, fill, stroke, "stroke-width": 2.2 });
      }
      shape(svg, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--algo-ink)" }, label);
      if (valText) {
        shape(svg, "rect", { x: x + 16, y: y - 24, width: 32, height: 18, rx: 9, fill: "var(--algo-amber-fill)", stroke: "var(--algo-amber)", "stroke-width": 1.3 });
        shape(svg, "text", { x: x + 32, y: y - 11, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--algo-amber)" }, `=${valText}`);
      }
    }

    function paint(silent) {
      const p = presets[presetIdx];
      svg.replaceChildren();

      if (step === 0) {
        shape(svg, "rect", { x: 110, y: 52, width: 340, height: 64, rx: 16, fill: "var(--surface-lowest, #fff)", stroke: "var(--line-strong)", "stroke-width": 2 });
        shape(svg, "text", { x: 280, y: 80, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "var(--algo-ink)" }, p.expr);
        shape(svg, "text", { x: 280, y: 102, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--algo-muted)" }, "Raw character stream → tap 1. Tokenize");
      } else if (step === 1) {
        const n = p.tokens.length;
        const w = 54;
        const gap = 10;
        const startX = 280 - (n * w + (n - 1) * gap) / 2;
        p.tokens.forEach((tok, i) => {
          const x = startX + i * (w + gap);
          const kind = tokenKind(tok);
          const fill = kind === "OP" ? "var(--algo-amber-fill)" : kind === "PAREN" ? "var(--algo-violet-fill)" : "var(--algo-blue-fill)";
          const ink = kind === "OP" ? "var(--algo-amber)" : kind === "PAREN" ? "var(--algo-violet)" : "var(--algo-blue)";
          shape(svg, "rect", { x, y: 54, width: w, height: 56, rx: 12, fill, stroke: ink, "stroke-width": 2 });
          shape(svg, "text", { x: x + w / 2, y: 82, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--algo-ink)" }, tok);
          shape(svg, "text", { x: x + w / 2, y: 101, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: ink }, kind);
        });
      } else if (step === 2) {
        const sub = p.tree(2);
        if (sub.pendingLeft) {
          shape(svg, "rect", { x: 64, y: 46, width: 120, height: 48, rx: 12, fill: "var(--surface-lowest,#fff)", stroke: "var(--line-strong)", "stroke-dasharray": "5 4", "stroke-width": 2 });
          shape(svg, "text", { x: 124, y: 76, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--algo-muted)" }, sub.pendingLeft + " …");
        }
        if (sub.pendingRight) {
          shape(svg, "rect", { x: 376, y: 46, width: 120, height: 48, rx: 12, fill: "var(--surface-lowest,#fff)", stroke: "var(--line-strong)", "stroke-dasharray": "5 4", "stroke-width": 2 });
          shape(svg, "text", { x: 436, y: 76, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--algo-muted)" }, "… " + sub.pendingRight);
        }
        const cx = sub.pendingLeft ? 340 : 220;
        shape(svg, "line", { x1: cx, y1: 52, x2: cx - 64, y2: 128, stroke: "var(--algo-blue)", "stroke-width": 3 });
        shape(svg, "line", { x1: cx, y1: 52, x2: cx + 64, y2: 128, stroke: "var(--algo-blue)", "stroke-width": 3 });
        drawAstNode(cx, 52, sub.op, true, null, false);
        drawAstNode(cx - 64, 128, sub.left, false, null, false);
        drawAstNode(cx + 64, 128, sub.right, false, null, false);
      } else {
        const root = p.tree(step);
        const leftIsOp = !!root.left.op;
        const rx = 280, ry = 36;
        const lx = leftIsOp ? 185 : 175, ly = 94;
        const rrx = leftIsOp ? 385 : 375, rry = 94;
        shape(svg, "line", { x1: rx, y1: ry, x2: lx, y2: ly, stroke: step === 4 ? "var(--algo-green)" : "var(--algo-blue)", "stroke-width": 3 });
        shape(svg, "line", { x1: rx, y1: ry, x2: rrx, y2: rry, stroke: step === 4 ? "var(--algo-green)" : "var(--algo-blue)", "stroke-width": 3 });
        if (leftIsOp) {
          shape(svg, "line", { x1: lx, y1: ly, x2: lx - 58, y2: 148, stroke: "var(--algo-blue)", "stroke-width": 2.5 });
          shape(svg, "line", { x1: lx, y1: ly, x2: lx + 58, y2: 148, stroke: "var(--algo-blue)", "stroke-width": 2.5 });
          drawAstNode(lx - 58, 148, root.left.left.label, false, null, false);
          drawAstNode(lx + 58, 148, root.left.right.label, false, null, false);
          drawAstNode(lx, ly, root.left.op, true, root.left.val, step === 4);
          drawAstNode(rrx, rry, root.right.label, false, null, false);
        } else {
          shape(svg, "line", { x1: rrx, y1: rry, x2: rrx - 58, y2: 148, stroke: "var(--algo-blue)", "stroke-width": 2.5 });
          shape(svg, "line", { x1: rrx, y1: rry, x2: rrx + 58, y2: 148, stroke: "var(--algo-blue)", "stroke-width": 2.5 });
          drawAstNode(lx, ly, root.left.label, false, null, false);
          drawAstNode(rrx - 58, 148, root.right.left.label, false, null, false);
          drawAstNode(rrx + 58, 148, root.right.right.label, false, null, false);
          drawAstNode(rrx, rry, root.right.op, true, root.right.val, step === 4);
        }
        drawAstNode(rx, ry, root.op, true, root.val, step === 4);
      }

      presetRow.replaceChildren(
        ...presets.map((item, idx) =>
          E("button", {
            type: "button",
            text: item.expr,
            "aria-pressed": String(idx === presetIdx),
            onclick: () => {
              presetIdx = idx;
              step = 0;
              B.sfx?.pop();
              paint(false);
            },
          }),
        ),
      );

      stripRow.replaceChildren(
        E("span", { class: "algo-pill", text: "Tap op:" }),
        ...p.tokens.map((tok, idx) => {
          const isOp = tokenKind(tok) === "OP";
          const reduced = (step >= 2 && idx === p.firstOpIdx) || (step >= 3 && idx === p.secondOpIdx);
          return E("button", {
            type: "button",
            class: "algo-token-btn",
            style: "min-width:44px;min-height:44px;padding:4px 8px",
            text: tok,
            disabled: !isOp || reduced,
            "aria-pressed": String(reduced),
            onclick: () => {
              if (step <= 1 && idx === p.firstOpIdx) {
                step = 2;
                B.sfx?.pop();
                paint(false);
              } else if (step === 2 && idx === p.secondOpIdx) {
                step = 3;
                B.sfx?.pop();
                paint(false);
              } else {
                if (step === 0) {
                  step = 1;
                  paint(true);
                }
                B.sfx?.boing();
                feedback.textContent = `Precedence check! Parse "${p.tokens[step < 2 ? p.firstOpIdx : p.secondOpIdx]}" before "${tok}".`;
              }
            },
          });
        }),
      );

      pipeRow.replaceChildren(
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: "1. Tokenize",
          "aria-pressed": String(step >= 1),
          onclick: () => { step = 1; B.sfx?.pop(); paint(false); },
        }),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: p.highLabel,
          "aria-pressed": String(step >= 2),
          onclick: () => {
            if (step < 1) { step = 2; }
            else step = Math.max(step, 2);
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: p.lowLabel,
          "aria-pressed": String(step >= 3),
          onclick: () => {
            step = 3;
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          class: "primary",
          style: "padding:4px 9px;font-size:13px",
          text: "4. Evaluate",
          "aria-pressed": String(step === 4),
          onclick: () => {
            step = 4;
            B.sfx?.win();
            paint(false);
          },
        }),
      );

      const stageNames = ["Raw String", "Tokens Lexed", "Inner / Higher Subtree", "Full AST Built", `Evaluated = ${p.valRoot}`];
      meter.className = "algo-meter" + (step === 4 ? " is-done" : "");
      meter.textContent = `Stage ${step}/4: ${stageNames[step]} · Expression: ${p.expr}`;

      if (!silent) {
        if (step === 4) {
          feedback.textContent = `★ AST evaluated "${p.expr}" = ${p.valRoot}! Inner/higher-precedence subtrees evaluate bottom-up first.`;
        } else if (step === 3) {
          feedback.textContent = `Full AST built with "${p.tokens[p.secondOpIdx]}" at the root! Tap 4. Evaluate to compute ${p.valRoot}.`;
        } else if (step === 2) {
          feedback.textContent = `Higher-precedence subtree built (= ${p.valHigh} later)! Now parse "${p.tokens[p.secondOpIdx]}".`;
        } else if (step === 1) {
          feedback.textContent = `Lexed ${p.tokens.length} tokens. Tap the highest-precedence operator on the strip or 2. Parse Higher.`;
        }
      } else {
        feedback.textContent = `Follow stages 1 → 4 or tap operator tokens in precedence order to grow the AST.`;
      }

      solution(
        `Recursive-descent grammar:\n` +
        `Expr → Term ((+|−) Term)* · Term → Factor ((*|/) Factor)* · Factor → NUM | '(' Expr ')'\n` +
        `For "${p.expr}": first bind (${p.tokens[p.firstOpIdx]} → ${p.valHigh}), then bind (${p.tokens[p.secondOpIdx]} → ${p.valRoot}).\n` +
        `Lower-precedence operators sit closer to the AST root so tighter operations execute first.`,
      );
    }

    stage.append(E("h2", { text: "Lex tokens & build a precedence-correct AST" }), svg, presetRow, stripRow, pipeRow, meter);
    paint(true);
  });

  // =========================================================================
  // 3. computation · "P vs NP: 3-SAT to Vertex Cover gadget" (phd)
  // =========================================================================
  add("computation", "P vs NP: 3-SAT to Vertex Cover gadget", "phd", ({ B, E, stage, solution, feedback }) => {
    // Formula: (x1 v !x2 v x3) ^ (!x1 v x2 v x3)
    // Start at x1=F, x2=T, x3=F so C1 is FALSE (cover needs 8 > 7), inviting user to flip a variable!
    let assign = [false, true, false];

    const svg = makeSvg("3-SAT to Vertex Cover reduction graph", "0 0 560 195", "min(30dvh,190px)");
    const row = E("div", { class: "algo-controls" });
    const meter = E("output", { class: "algo-meter" });

    function clauseState() {
      const [x1, x2, x3] = assign;
      const lits1 = [x1, !x2, x3];
      const lits2 = [!x1, x2, x3];
      return [
        { name: "C₁", lits: ["x₁", "¬x₂", "x₃"], vals: lits1, sat: lits1.some(Boolean) },
        { name: "C₂", lits: ["¬x₁", "x₂", "x₃"], vals: lits2, sat: lits2.some(Boolean) },
      ];
    }

    function paint(silent) {
      const clauses = clauseState();
      const allSat = clauses.every((c) => c.sat);
      // In variable gadgets: 1 vertex per variable (the TRUE literal).
      // In each clause triangle: if satisfied by a true literal at index tIdx, pick the OTHER 2 vertices!
      // If unsatisfied (all 3 literals false), we are forced to pick all 3 vertices of that triangle!
      const vcSize = 3 + clauses.reduce((s, c) => s + (c.sat ? 2 : 3), 0);

      svg.replaceChildren();

      // Variable gadget positions: pairs (x_i, !x_i)
      const varPos = [
        [{ x: 65, y: 38, lbl: "x₁", val: assign[0] }, { x: 145, y: 38, lbl: "¬x₁", val: !assign[0] }],
        [{ x: 240, y: 38, lbl: "x₂", val: assign[1] }, { x: 320, y: 38, lbl: "¬x₂", val: !assign[1] }],
        [{ x: 415, y: 38, lbl: "x₃", val: assign[2] }, { x: 495, y: 38, lbl: "¬x₃", val: !assign[2] }],
      ];

      // Clause triangle node positions (3 vertices each)
      const c1Nodes = [
        { x: 120, y: 122, litPos: varPos[0][0], sat: clauses[0].vals[0], lbl: "a₁" },
        { x: 215, y: 122, litPos: varPos[1][1], sat: clauses[0].vals[1], lbl: "a₂" },
        { x: 168, y: 172, litPos: varPos[2][0], sat: clauses[0].vals[2], lbl: "a₃" },
      ];
      const c2Nodes = [
        { x: 345, y: 122, litPos: varPos[0][1], sat: clauses[1].vals[0], lbl: "b₁" },
        { x: 440, y: 122, litPos: varPos[1][0], sat: clauses[1].vals[1], lbl: "b₂" },
        { x: 392, y: 172, litPos: varPos[2][0], sat: clauses[1].vals[2], lbl: "b₃" },
      ];

      // Choose which triangle vertices enter VC:
      const pickTriangleNodes = (nodes, cSat) => {
        if (!cSat) return [true, true, true];
        const firstTrue = nodes.findIndex((n) => n.sat);
        return nodes.map((_, i) => i !== firstTrue);
      };
      const c1Picked = pickTriangleNodes(c1Nodes, clauses[0].sat);
      const c2Picked = pickTriangleNodes(c2Nodes, clauses[1].sat);

      // Draw cross-edges from literals to clause triangle nodes first
      for (const [nodes, picked] of [[c1Nodes, c1Picked], [c2Nodes, c2Picked]]) {
        nodes.forEach((n, idx) => {
          const coveredByVar = n.sat;
          const coveredByClause = picked[idx];
          shape(svg, "line", {
            x1: n.litPos.x, y1: n.litPos.y, x2: n.x, y2: n.y,
            stroke: coveredByVar ? "var(--algo-green)" : coveredByClause ? "var(--algo-coral)" : "var(--algo-muted)",
            "stroke-width": coveredByVar ? 2.5 : 1.8,
            "stroke-dasharray": coveredByVar ? "none" : "4 3",
            opacity: coveredByVar ? "0.9" : "0.75",
          });
        });
      }

      // Variable gadget horizontal edges
      varPos.forEach(([posT, posF]) => {
        shape(svg, "line", { x1: posT.x, y1: posT.y, x2: posF.x, y2: posF.y, stroke: "var(--algo-blue)", "stroke-width": 3.5 });
      });

      // Clause triangle edges
      for (const [nodes, cSat] of [[c1Nodes, clauses[0].sat], [c2Nodes, clauses[1].sat]]) {
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
          shape(svg, "line", {
            x1: nodes[i].x, y1: nodes[i].y, x2: nodes[j].x, y2: nodes[j].y,
            stroke: cSat ? "var(--algo-green)" : "var(--algo-coral)",
            "stroke-width": 2.8,
          });
        }
      }

      // Variable literal vertices (clickable)
      varPos.forEach(([posT, posF], vIdx) => {
        [posT, posF].forEach((node) => {
          const g = shape(svg, "g", { role: "button", tabindex: 0, "aria-label": `Toggle x${vIdx + 1}` });
          hitAction(g, () => {
            assign[vIdx] = !assign[vIdx];
            paint(false);
          });
          shape(g, "circle", {
            cx: node.x, cy: node.y, r: 36,
            fill: "transparent", stroke: "none", "pointer-events": "all",
          });
          shape(g, "circle", {
            cx: node.x, cy: node.y, r: 19,
            fill: node.val ? "var(--algo-green-fill)" : "var(--surface-lowest,#fff)",
            stroke: node.val ? "var(--algo-green)" : "var(--line-strong,#64748b)",
            "stroke-width": node.val ? 3 : 2,
          });
          shape(g, "text", {
            x: node.x, y: node.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800,
            fill: node.val ? "var(--algo-green)" : "var(--algo-muted)",
          }, node.lbl);
        });
      });

      // Clause triangle vertices + labels
      const drawClauseGroup = (nodes, picked, label, cx, sat) => {
        shape(svg, "text", {
          x: cx, y: 102, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800,
          fill: sat ? "var(--algo-green)" : "var(--algo-coral)",
        }, `${label}: ${sat ? "SAT (2 nodes)" : "UNSAT (3 nodes!)"}`);
        nodes.forEach((n, idx) => {
          const inVC = picked[idx];
          const warn = !sat;
          shape(svg, "circle", {
            cx: n.x, cy: n.y, r: 15,
            fill: warn ? "var(--algo-coral-fill)" : inVC ? "var(--algo-amber-fill)" : "var(--surface-lowest,#fff)",
            stroke: warn ? "var(--algo-coral)" : inVC ? "var(--algo-amber)" : "var(--line-strong,#64748b)",
            "stroke-width": inVC ? 2.8 : 1.8,
          });
          shape(svg, "text", {
            x: n.x, y: n.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800,
            fill: warn ? "var(--algo-coral)" : inVC ? "var(--algo-amber)" : "var(--algo-muted)",
          }, n.lbl);
        });
      };
      drawClauseGroup(c1Nodes, c1Picked, "C₁ (x₁∨¬x₂∨x₃)", 168, clauses[0].sat);
      drawClauseGroup(c2Nodes, c2Picked, "C₂ (¬x₁∨x₂∨x₃)", 392, clauses[1].sat);

      row.replaceChildren(
        ...assign.map((val, i) =>
          E("button", {
            type: "button",
            text: `x${i + 1} = ${val ? "T" : "F"}`,
            "aria-pressed": String(val),
            onclick: () => {
              assign[i] = !assign[i];
              paint(false);
            },
          }),
        ),
        E("button", {
          type: "button",
          text: "Reset Unsat (F,T,F)",
          onclick: () => {
            assign = [false, true, false];
            B.sfx?.whoosh();
            paint(true);
          },
        }),
      );

      meter.className = "algo-meter" + (allSat ? " is-done" : " is-warn");
      meter.textContent = `C₁:${clauses[0].sat ? "T" : "F"} · C₂:${clauses[1].sat ? "T" : "F"} · Vertex Cover size = ${vcSize} (Target k = 7)`;

      if (!silent) {
        if (allSat) {
          B.sfx?.win();
          feedback.textContent = `★ Both clauses satisfied → valid Vertex Cover of size k = 7 (3 variable + 4 clause nodes)!`;
        } else {
          B.sfx?.boing();
          feedback.textContent = `Clause C₁ is FALSE, leaving all 3 cross-edges uncovered → needs ${vcSize} > 7 vertices! Flip a variable.`;
        }
      } else {
        feedback.textContent = `Currently (F, T, F) fails C₁ so Vertex Cover needs 8 > 7. Toggle x₁, x₂, or x₃ to reach k = 7!`;
      }

      solution(
        `Reduction φ = (x₁ ∨ ¬x₂ ∨ x₃) ∧ (¬x₁ ∨ x₂ ∨ x₃) → Graph with 3 variable edges + 2 clause triangles (k = 3 + 2×2 = 7).\n` +
        `Every variable edge forces 1 literal vertex; every triangle forces ≥ 2 vertices. A clause triangle needs only 2 vertices iff ≥ 1 of its 3 literals is True (covering the 3rd cross-edge).\n` +
        `Thus φ ∈ 3-SAT ⟺ G has a Vertex Cover of size k = 7 (proving Vertex Cover is NP-complete).`,
      );
    }

    stage.append(E("h2", { text: "Satisfy 3-SAT to build a size-7 Vertex Cover" }), svg, row, meter);
    paint(true);
  });

  // =========================================================================
  // 4. internet · "RSA public-key lockbox (mᵉ mod n)" (hs)
  // =========================================================================
  add("internet", "RSA public-key lockbox (mᵉ mod n)", "hs", ({ B, E, stage, solution, feedback }) => {
    const pairs = [
      { p: 3, q: 11, n: 33, phi: 20, e: 3, d: 7, badD: 5 },
      { p: 5, q: 11, n: 55, phi: 40, e: 3, d: 27, badD: 11 },
    ];
    let pairIdx = 0;
    let m = 4;
    let c = null;
    let unlocked = null;
    let usedWrong = false;

    function modPow(base, exp, mod) {
      let res = 1;
      let b = base % mod;
      let e = exp;
      while (e > 0) {
        if (e & 1) res = (res * b) % mod;
        b = (b * b) % mod;
        e >>= 1;
      }
      return res;
    }

    const svg = makeSvg("RSA public-key encryption and private-key decryption", "0 0 560 170", "min(25dvh,160px)");
    const row1 = E("div", { class: "algo-controls" });
    const row2 = E("div", { class: "algo-controls" });
    const meter = E("output", { class: "algo-meter" });

    function resetCipher() {
      c = null;
      unlocked = null;
      usedWrong = false;
    }

    function paint(silent) {
      const k = pairs[pairIdx];
      svg.replaceChildren();
      addDefs(svg);

      // Left box: Plaintext m & Public Key (n, e)
      shape(svg, "rect", { x: 24, y: 28, width: 132, height: 112, rx: 16, fill: "var(--algo-blue-fill)", stroke: "var(--algo-blue)", "stroke-width": 2.2 });
      shape(svg, "text", { x: 90, y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--algo-blue)" }, "Alice (Public e)");
      shape(svg, "text", { x: 90, y: 88, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: "var(--algo-ink)" }, `m = ${m}`);
      shape(svg, "text", { x: 90, y: 116, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--algo-muted)" }, `n=${k.n}, e=${k.e}`);

      // Arrow 1 -> Lockbox
      shape(svg, "line", { x1: 160, y1: 84, x2: 204, y2: 84, stroke: c !== null ? "var(--algo-amber)" : "var(--algo-muted)", "stroke-width": 3, "marker-end": c !== null ? "url(#arr-amber)" : "url(#arr-muted)" });

      // Center Lockbox: Ciphertext c
      const boxFill = unlocked === m ? "var(--algo-green-fill)" : usedWrong ? "var(--algo-coral-fill)" : c !== null ? "var(--algo-amber-fill)" : "var(--surface-lowest,#fff)";
      const boxStroke = unlocked === m ? "var(--algo-green)" : usedWrong ? "var(--algo-coral)" : c !== null ? "var(--algo-amber)" : "var(--line-strong,#64748b)";
      const boxTextFill = unlocked === m ? "var(--algo-green)" : usedWrong ? "var(--algo-coral)" : c !== null ? "var(--algo-amber)" : "var(--algo-muted)";
      shape(svg, "rect", { x: 212, y: 24, width: 136, height: 120, rx: 18, fill: boxFill, stroke: boxStroke, "stroke-width": 2.5 });
      shape(svg, "text", { x: 280, y: 54, "text-anchor": "middle", "font-size": 22 }, unlocked === m ? "🔓" : "🔒");
      shape(svg, "text", { x: 280, y: 88, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "var(--algo-ink)" }, c === null ? "c = ?" : `c = ${c}`);
      shape(svg, "text", { x: 280, y: 116, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: boxTextFill }, c === null ? `${m}^${k.e} mod ${k.n}` : `Public ciphertext`);

      // Arrow 2 -> Bob
      shape(svg, "line", { x1: 352, y1: 84, x2: 396, y2: 84, stroke: unlocked === m ? "var(--algo-green)" : usedWrong ? "var(--algo-coral)" : "var(--algo-muted)", "stroke-width": 3, "marker-end": unlocked === m ? "url(#arr-green)" : usedWrong ? "url(#arr-coral)" : "url(#arr-muted)" });

      // Right box: Bob & Private Key d
      const bobFill = unlocked === m ? "var(--algo-green-fill)" : usedWrong ? "var(--algo-coral-fill)" : "var(--algo-violet-fill)";
      const bobStroke = unlocked === m ? "var(--algo-green)" : usedWrong ? "var(--algo-coral)" : "var(--algo-violet)";
      shape(svg, "rect", { x: 404, y: 28, width: 132, height: 112, rx: 16, fill: bobFill, stroke: bobStroke, "stroke-width": 2.2 });
      shape(svg, "text", { x: 470, y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: bobStroke }, usedWrong ? `Wrong d'=${k.badD}` : `Bob (Secret d=${k.d})`);
      shape(svg, "text", { x: 470, y: 88, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "var(--algo-ink)" }, unlocked === null ? "m' = ?" : `m' = ${unlocked}`);
      shape(svg, "text", { x: 470, y: 116, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--algo-muted)" }, unlocked === m ? "Exact match ✓" : usedWrong ? `≠ ${m} (Jammed!)` : `c^d mod ${k.n}`);

      row1.replaceChildren(
        ...pairs.map((item, idx) =>
          E("button", {
            type: "button",
            style: "padding:4px 9px;font-size:13px",
            text: `(${item.p},${item.q}) n=${item.n},d=${item.d}`,
            "aria-pressed": String(idx === pairIdx),
            onclick: () => {
              pairIdx = idx;
              resetCipher();
              B.sfx?.pop();
              paint(false);
            },
          }),
        ),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: "m−1",
          disabled: m <= 2,
          onclick: () => { m = Math.max(2, m - 1); resetCipher(); B.sfx?.pop(); paint(false); },
        }),
        E("span", { class: "algo-pill is-blue", text: `m=${m}` }),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: "m+1",
          disabled: m >= 9,
          onclick: () => { m = Math.min(9, m + 1); resetCipher(); B.sfx?.pop(); paint(false); },
        }),
      );

      row2.replaceChildren(
        E("button", {
          type: "button",
          class: c === null ? "primary" : "",
          style: "padding:4px 10px;font-size:13px",
          text: "🔒 Lock (mᵉ mod n)",
          onclick: () => {
            c = modPow(m, k.e, k.n);
            unlocked = null;
            usedWrong = false;
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          class: c !== null && unlocked !== m ? "primary" : "",
          style: "padding:4px 10px;font-size:13px",
          text: "🔓 Unlock (cᵈ mod n)",
          onclick: () => {
            if (c === null) c = modPow(m, k.e, k.n);
            unlocked = modPow(c, k.d, k.n);
            usedWrong = false;
            B.sfx?.win();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          style: "padding:4px 10px;font-size:13px",
          text: `🗝️ Wrong d'=${k.badD}`,
          onclick: () => {
            if (c === null) c = modPow(m, k.e, k.n);
            unlocked = modPow(c, k.badD, k.n);
            usedWrong = true;
            B.sfx?.boing();
            paint(false);
          },
        }),
      );

      meter.className = "algo-meter" + (unlocked === m ? " is-done" : usedWrong ? " is-warn" : "");
      meter.textContent =
        unlocked !== null
          ? `n=${k.n}, φ=${k.phi} · c=${c} → m=${unlocked} ${unlocked === m && !usedWrong ? "✓" : "✗"}`
          : c !== null
            ? `n=${k.n}, φ=${k.phi}, e=${k.e}, d=${k.d} · c=${c}`
            : `p=${k.p}, q=${k.q}, n=${k.n}, φ=${k.phi}, e·d≡1 (mod ${k.phi})`;

      if (!silent) {
        if (unlocked === m && !usedWrong) {
          feedback.textContent = `★ Unlocked exact m = ${m}! Since e·d ≡ 1 (mod ${k.phi}), Euler’s theorem guarantees (m^e)^d ≡ m (mod ${k.n}).`;
        } else if (usedWrong) {
          feedback.textContent = `Wrong key d'=${k.badD} produced ${unlocked} instead of ${m} because ${k.e}×${k.badD} = ${k.e * k.badD} ≢ 1 (mod ${k.phi})!`;
        } else if (c !== null) {
          feedback.textContent = `Locked m=${m} into ciphertext c = ${m}^${k.e} mod ${k.n} = ${c}. Now tap 🔓 Unlock or try wrong key d'!`;
        }
      } else {
        feedback.textContent = `Pick a prime pair and message m ∈ {2..9}, then tap 🔒 Lock and 🔓 Unlock.`;
      }

      const cipherVal = modPow(m, k.e, k.n);
      solution(
        `1. Keygen: n = ${k.p}×${k.q} = ${k.n}, φ(n) = (${k.p}−1)(${k.q}−1) = ${k.phi}, e = ${k.e}, d = ${k.d} (${k.e}×${k.d} = ${k.e * k.d} ≡ 1 mod ${k.phi}).\n` +
        `2. Encrypt: c = ${m}^${k.e} mod ${k.n} = ${cipherVal}.\n` +
        `3. Decrypt: ${cipherVal}^${k.d} mod ${k.n} = ${m}. Wrong key d'=${k.badD} fails (${modPow(cipherVal, k.badD, k.n)} ≠ ${m}).`,
      );
    }

    stage.append(E("h2", { text: "Encrypt with public e, unlock with private d" }), svg, row1, row2, meter);
    paint(true);
  });

  // =========================================================================
  // 5. internet · "Merkle tree tamper-proof audit" (ug)
  // =========================================================================
  add("internet", "Merkle tree tamper-proof audit", "ug", ({ B, E, stage, solution, feedback }) => {
    const originals = ["Pay $5", "Pay $2", "Save $9", "Fee $1"];
    const tamperedAlts = ["Pay $9", "Pay $8", "Save $0", "Fee $7"];
    let leaves = originals.slice();

    // Deterministic 16-bit FNV-1a mix -> 4-char uppercase hex
    function shortHash(txt) {
      let h = 0x811c9dc5;
      for (let i = 0; i < txt.length; i++) {
        h ^= txt.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      h ^= h >>> 16;
      return ((h >>> 0) & 0xffff).toString(16).toUpperCase().padStart(4, "0");
    }

    function computeTree(arr) {
      const h = arr.map((s) => shortHash(s));
      const h01 = shortHash(h[0] + h[1]);
      const h23 = shortHash(h[2] + h[3]);
      const root = shortHash(h01 + h23);
      return { h, h01, h23, root };
    }

    const trusted = computeTree(originals);
    let lastTouched = -1;

    const svg = makeSvg("Merkle tree inclusion proof and tamper audit", "0 0 560 185", "min(27dvh,170px)");
    const leafRow = E("div", { class: "algo-controls" });
    const meter = E("output", { class: "algo-meter" });

    function toggleLeaf(idx) {
      leaves[idx] = leaves[idx] === originals[idx] ? tamperedAlts[idx] : originals[idx];
      lastTouched = idx;
      const cur = computeTree(leaves);
      if (cur.root !== trusted.root) B.sfx?.boing();
      else B.sfx?.win();
      paint(false);
    }

    function paint(silent) {
      const cur = computeTree(leaves);
      const changed = leaves.map((v, i) => v !== originals[i]);
      const anyTampered = changed.some(Boolean);
      const bad01 = cur.h01 !== trusted.h01;
      const bad23 = cur.h23 !== trusted.h23;
      const badRoot = cur.root !== trusted.root;

      svg.replaceChildren();

      const leafXs = [80, 210, 350, 480];
      const midXs = [145, 415];
      const rootX = 280;

      // Edges: Root -> Mid
      shape(svg, "line", { x1: rootX, y1: 42, x2: midXs[0], y2: 88, stroke: bad01 ? "var(--algo-coral)" : "var(--algo-green)", "stroke-width": bad01 ? 3.5 : 2.5 });
      shape(svg, "line", { x1: rootX, y1: 42, x2: midXs[1], y2: 88, stroke: bad23 ? "var(--algo-coral)" : "var(--algo-green)", "stroke-width": bad23 ? 3.5 : 2.5 });

      // Edges: Mid -> Leaves
      leafXs.forEach((lx, i) => {
        const mx = i < 2 ? midXs[0] : midXs[1];
        const bad = changed[i];
        shape(svg, "line", { x1: mx, y1: 102, x2: lx, y2: 142, stroke: bad ? "var(--algo-coral)" : "var(--algo-green)", "stroke-width": bad ? 3.5 : 2.2 });
      });

      // Root node
      shape(svg, "rect", {
        x: rootX - 74, y: 10, width: 148, height: 34, rx: 12,
        fill: badRoot ? "var(--algo-coral-fill)" : "var(--algo-green-fill)",
        stroke: badRoot ? "var(--algo-coral)" : "var(--algo-green)",
        "stroke-width": 2.5,
      });
      shape(svg, "text", {
        x: rootX, y: 31, "text-anchor": "middle", "font-size": 13, "font-weight": 800,
        fill: badRoot ? "var(--algo-coral)" : "var(--algo-green)",
      }, `Root #${cur.root} ${badRoot ? "✗" : "✓"}`);

      // Mid hash nodes
      [
        { x: midXs[0], lbl: "H₀₁", val: cur.h01, bad: bad01, isSibProof: !bad01 && bad23 },
        { x: midXs[1], lbl: "H₂₃", val: cur.h23, bad: bad23, isSibProof: !bad23 && bad01 },
      ].forEach((m) => {
        const fill = m.bad ? "var(--algo-coral-fill)" : m.isSibProof ? "var(--algo-blue-fill)" : "var(--algo-green-fill)";
        const stroke = m.bad ? "var(--algo-coral)" : m.isSibProof ? "var(--algo-blue)" : "var(--algo-green)";
        shape(svg, "rect", { x: m.x - 62, y: 74, width: 124, height: 32, rx: 10, fill, stroke, "stroke-width": 2.2 });
        shape(svg, "text", { x: m.x, y: 94, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: stroke }, `${m.lbl} #${m.val}${m.isSibProof ? " Proof" : ""}`);
      });

      // 4 clickable leaf nodes
      leaves.forEach((txt, i) => {
        const lx = leafXs[i];
        const bad = changed[i];
        const sibChanged = changed[i ^ 1];
        const isSibProof = !bad && sibChanged;
        const fill = bad ? "var(--algo-coral-fill)" : isSibProof ? "var(--algo-blue-fill)" : "var(--surface-lowest,#fff)";
        const stroke = bad ? "var(--algo-coral)" : isSibProof ? "var(--algo-blue)" : "var(--algo-green)";
        const g = shape(svg, "g", { role: "button", tabindex: 0, "aria-label": `Tamper or restore leaf ${i + 1}: ${txt}` });
        hitAction(g, () => toggleLeaf(i));
        shape(g, "rect", { x: lx - 56, y: 132, width: 112, height: 44, rx: 11, fill, stroke, "stroke-width": bad || isSibProof ? 2.6 : 2 });
        shape(g, "text", { x: lx, y: 151, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--algo-ink)" }, `"${txt}"`);
        shape(g, "text", { x: lx, y: 168, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: stroke }, `#${cur.h[i]}${isSibProof ? " · Sibling ✓" : ""}`);
      });

      leafRow.replaceChildren(
        ...leaves.map((txt, i) =>
          E("button", {
            type: "button",
            style: "padding:4px 9px;font-size:13px",
            text: changed[i] ? `Fix ${originals[i]}` : `Edit "${txt}"`,
            "aria-pressed": String(changed[i]),
            onclick: () => toggleLeaf(i),
          }),
        ),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: "↺ Reset",
          disabled: !anyTampered,
          onclick: () => {
            leaves = originals.slice();
            lastTouched = -1;
            B.sfx?.win();
            paint(false);
          },
        }),
      );

      const tamperedCount = changed.filter(Boolean).length;
      const singleIdx = changed.indexOf(true);
      const midName = singleIdx < 2 ? "H₀₁" : "H₂₃";
      const sibMid = singleIdx < 2 ? "H₂₃" : "H₀₁";
      const sibLeaf = `h${singleIdx ^ 1}`;

      meter.className = "algo-meter" + (anyTampered ? " is-warn" : " is-done");
      meter.textContent = anyTampered
        ? `Trusted #${trusted.root} ≠ #${cur.root} · log₂(4)=2 broken hops`
        : `Trusted Root #${trusted.root} ✓ · Tap any leaf to tamper`;

      if (!silent) {
        if (tamperedCount === 1) {
          B.sfx?.win();
          feedback.textContent = `★ Tamper caught in log₂(4) = 2 hops! Only Leaf ${singleIdx + 1} → ${midName} → Root changed; siblings (${sibLeaf}, ${sibMid}) prove inclusion!`;
        } else if (tamperedCount > 1) {
          feedback.textContent = `★ ${tamperedCount} leaves tampered — Root #${cur.root} fails audit against #${trusted.root}!`;
        } else if (lastTouched >= 0) {
          feedback.textContent = `★ Leaf restored! All hashes match trusted Root #${trusted.root}.`;
        }
      } else {
        feedback.textContent = `Tap any data leaf to tamper 1 character and watch ONLY its log₂(n) ancestor path turn coral-red!`;
      }

      solution(
        `Merkle Audit Tree (4 leaves → Root #${trusted.root}):\n` +
        `• Leaf hashes: ${trusted.h.map((v, i) => `h${i}=#${v}`).join(", ")}\n` +
        `• Internal hashes: H₀₁=#${trusted.h01}, H₂₃=#${trusted.h23}, Root=#${trusted.root}\n` +
        `• Proof size = O(log₂ n) = 2 sibling hashes, letting auditors spot any 1-character change without reading other blocks.`,
      );
    }

    stage.append(E("h2", { text: "Tamper a leaf & inspect the O(log n) proof path" }), svg, leafRow, meter);
    paint(true);
  });

  // =========================================================================
  // 6. systems · "Concurrency race & Mutex fix" (ug)
  // =========================================================================
  add("systems", "Concurrency race & Mutex fix", "ug", ({ B, E, stage, solution, feedback }) => {
    const opsA = ["LOAD regA ← bal", "ADD regA += 50", "STORE bal ← regA"];
    const opsB = ["LOAD regB ← bal", "ADD regB += 20", "STORE bal ← regB"];

    let balance = 100;
    let pcA = 0, pcB = 0;
    let regA = null, regB = null;
    let mutexOn = false;
    let holder = null; // null | "A" | "B"
    let blockedMsg = "";
    let trace = [];

    const svg = makeSvg("Thread A and Thread B interleaving with optional Mutex", "0 0 600 185", "min(24dvh,155px)");
    const row = E("div", { class: "algo-controls" });
    const meter = E("output", {
      class: "algo-meter",
      style: "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:13px;padding:6px 10px",
    });

    function resetSim() {
      balance = 100;
      pcA = 0;
      pcB = 0;
      regA = null;
      regB = null;
      holder = null;
      blockedMsg = "";
      trace = [];
    }

    function stepThread(who) {
      blockedMsg = "";
      const isA = who === "A";
      const pc = isA ? pcA : pcB;
      if (pc >= 3) return;

      if (mutexOn && holder && holder !== who) {
        blockedMsg = `Thread ${who} blocked — Mutex held by Thread ${holder}!`;
        B.sfx?.boing();
        paint(false);
        return;
      }

      if (mutexOn && pc === 0 && !holder) {
        holder = who;
      }

      if (isA) {
        if (pcA === 0) regA = balance;
        else if (pcA === 1) regA += 50;
        else if (pcA === 2) {
          balance = regA;
          if (holder === "A") holder = null;
        }
        trace.push(`A:${["L", "+", "S"][pcA]}`);
        pcA++;
      } else {
        if (pcB === 0) regB = balance;
        else if (pcB === 1) regB += 20;
        else if (pcB === 2) {
          balance = regB;
          if (holder === "B") holder = null;
        }
        trace.push(`B:${["L", "+", "S"][pcB]}`);
        pcB++;
      }

      const bothDone = pcA === 3 && pcB === 3;
      if (bothDone && mutexOn && balance === 170) B.sfx?.win();
      else if (bothDone && balance !== 170) B.sfx?.boing();
      else B.sfx?.pop();
      paint(false);
    }

    function paint(silent) {
      const bothDone = pcA === 3 && pcB === 3;
      const lostUpdate = bothDone && balance !== 170;
      const fixedWin = bothDone && mutexOn && balance === 170;

      svg.replaceChildren();

      const drawThread = (x, title, ops, pc, regVal, accentVar, accentFill, isBlocked) => {
        const fill = pc === 3 ? "var(--algo-green-fill)" : isBlocked ? "var(--algo-coral-fill)" : "var(--surface-lowest,#fff)";
        const stroke = pc === 3 ? "var(--algo-green)" : isBlocked ? "var(--algo-coral)" : accentVar;
        shape(svg, "rect", { x, y: 14, width: 178, height: 156, rx: 14, fill, stroke, "stroke-width": 2.4 });
        shape(svg, "text", { x: x + 89, y: 36, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: accentVar }, title);
        ops.forEach((op, idx) => {
          const cur = pc === idx;
          const done = pc > idx;
          shape(svg, "rect", {
            x: x + 10, y: 46 + idx * 30, width: 158, height: 24, rx: 7,
            fill: cur ? accentFill : done ? "var(--algo-green-fill)" : "var(--surface-low,#f4efe4)",
            stroke: cur ? accentVar : "transparent", "stroke-width": 1.6,
          });
          shape(svg, "text", {
            x: x + 18, y: 63 + idx * 30, "font-size": 11.5, "font-weight": cur ? 800 : 700,
            fill: cur ? accentVar : done ? "var(--algo-green)" : "var(--algo-muted)",
          }, `${done ? "✓" : cur ? "▶" : "·"} ${op}`);
        });
        shape(svg, "text", {
          x: x + 89, y: 154, "text-anchor": "middle", "font-size": 12, "font-weight": 800,
          fill: "var(--algo-ink)",
        }, `${title.includes("A") ? "regA" : "regB"} = ${regVal === null ? "?" : regVal}`);
      };

      drawThread(16, "Thread A (+50)", opsA, pcA, regA, "var(--algo-blue)", "var(--algo-blue-fill)", blockedMsg.includes("Thread A"));
      drawThread(406, "Thread B (+20)", opsB, pcB, regB, "var(--algo-violet)", "var(--algo-violet-fill)", blockedMsg.includes("Thread B"));

      // Shared Memory + Mutex center box
      const memFill = fixedWin ? "var(--algo-green-fill)" : lostUpdate ? "var(--algo-coral-fill)" : "var(--algo-amber-fill)";
      const memStroke = fixedWin ? "var(--algo-green)" : lostUpdate ? "var(--algo-coral)" : "var(--algo-amber)";
      shape(svg, "rect", { x: 218, y: 20, width: 164, height: 142, rx: 16, fill: memFill, stroke: memStroke, "stroke-width": 2.5 });
      shape(svg, "text", { x: 300, y: 44, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: memStroke }, "SHARED MEMORY");
      shape(svg, "text", { x: 300, y: 82, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: "var(--algo-ink)" }, `$${balance}`);
      shape(svg, "text", { x: 300, y: 103, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--algo-muted)" }, "Goal: $170");

      // Mutex badge inside memory box
      const mFill = mutexOn ? (holder ? "var(--algo-coral-fill)" : "var(--algo-green-fill)") : "var(--surface-lowest,#fff)";
      const mStroke = mutexOn ? (holder ? "var(--algo-coral)" : "var(--algo-green)") : "var(--line-strong)";
      const mTextFill = mutexOn ? (holder ? "var(--algo-coral)" : "var(--algo-green)") : "var(--algo-muted)";
      shape(svg, "rect", { x: 232, y: 116, width: 136, height: 30, rx: 10, fill: mFill, stroke: mStroke, "stroke-width": 1.8 });
      shape(svg, "text", { x: 300, y: 135, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: mTextFill },
        mutexOn ? (holder ? `🔒 HELD BY ${holder}` : "🔒 MUTEX FREE") : "🔓 MUTEX OFF");

      row.replaceChildren(
        E("button", {
          type: "button",
          text: pcA < 3 ? `Step A (${["LOAD", "ADD", "STORE"][pcA]})` : "Thread A Done",
          disabled: pcA >= 3,
          onclick: () => stepThread("A"),
        }),
        E("button", {
          type: "button",
          text: pcB < 3 ? `Step B (${["LOAD", "ADD", "STORE"][pcB]})` : "Thread B Done",
          disabled: pcB >= 3,
          onclick: () => stepThread("B"),
        }),
        E("button", {
          type: "button",
          text: mutexOn ? "🔒 Mutex Lock ON" : "🔓 Mutex Lock OFF",
          "aria-pressed": String(mutexOn),
          onclick: () => {
            mutexOn = !mutexOn;
            resetSim();
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          text: "↺ Reset",
          onclick: () => {
            resetSim();
            B.sfx?.whoosh();
            paint(true);
          },
        }),
      );

      meter.className = "algo-meter" + (fixedWin ? " is-done" : lostUpdate || blockedMsg ? " is-warn" : "");
      meter.textContent = `Bal $${balance} · ${trace.length ? trace.join("→") : "ready"}`;

      if (!silent) {
        if (blockedMsg) {
          feedback.textContent = `⏳ ${blockedMsg} Finish Thread ${holder} to release the lock.`;
        } else if (fixedWin) {
          feedback.textContent = `★ Mutex serialized the critical section! Final balance = $170 guaranteed with zero lost updates.`;
        } else if (lostUpdate) {
          feedback.textContent = `⚡ Lost Update! Balance = $${balance} instead of $170 — toggle 🔒 Mutex Lock ON!`;
        } else if (bothDone && !mutexOn) {
          feedback.textContent = `Sequential run gave $170 — hit Reset and interleave Step A → Step B before STORE to trigger a Lost Update!`;
        } else {
          feedback.textContent = mutexOn
            ? `Mutex ON: try stepping the other thread while ${holder || "a thread"} is inside its critical section!`
            : `Interleave Step A and Step B before STORE to cause a race condition!`;
        }
      } else {
        feedback.textContent = `Tap Step A and Step B to interleave LOAD → ADD → STORE and see why shared memory needs a Mutex.`;
      }

      solution(
        `Race Condition (TOCTOU Read-Modify-Write):\n` +
        `• Interleaving A:LOAD(100) → B:LOAD(100) → A:ADD(150) → B:ADD(120) → A:STORE(150) → B:STORE(120) loses A's +50 update!\n` +
        `• Mutual Exclusion (Mutex): only 1 thread enters LOAD→ADD→STORE at a time; others block until unlock, guaranteeing 100 + 50 + 20 = 170.`,
      );
    }

    stage.append(E("h2", { text: "Interleave threads to trigger & fix a Lost Update" }), svg, row, meter);
    paint(true);
  });

  // =========================================================================
  // 7. systems · "Mark-and-Sweep garbage collector" (ms)
  // =========================================================================
  add("systems", "Mark-and-Sweep garbage collector", "ms", ({ B, E, stage, solution, feedback }) => {
    // Nodes: Root -> A -> B -> E, Root -> C <-> D, plus F (already orphan)
    const nodes = [
      { id: "A", x: 185, y: 50 },
      { id: "B", x: 315, y: 50 },
      { id: "E", x: 455, y: 50 },
      { id: "C", x: 195, y: 135 },
      { id: "D", x: 335, y: 135 },
      { id: "F", x: 465, y: 135 },
    ];
    const initialEdges = [
      { id: "R->A", from: "Root", to: "A", on: true, toggleable: true },
      { id: "R->C", from: "Root", to: "C", on: true, toggleable: true },
      { id: "A->B", from: "A", to: "B", on: true, toggleable: true },
      { id: "B->E", from: "B", to: "E", on: true, toggleable: true },
      { id: "C->D", from: "C", to: "D", on: true, toggleable: false },
      { id: "D->C", from: "D", to: "C", on: true, toggleable: false },
    ];

    let edges = initialEdges.map((e) => ({ ...e }));
    let marked = new Set();
    let freed = new Set();
    let phase = "idle"; // idle | marked | swept

    const svg = makeSvg("Mark-and-Sweep heap graph with cyclic island C <-> D", "0 0 560 180", "min(29dvh,180px)");
    const row = E("div", { class: "algo-controls" });
    const meter = E("output", { class: "algo-meter" });

    function computeReachable() {
      const vis = new Set();
      const q = [];
      for (const e of edges) {
        if (e.from === "Root" && e.on && !freed.has(e.to)) {
          vis.add(e.to);
          q.push(e.to);
        }
      }
      while (q.length) {
        const cur = q.shift();
        for (const e of edges) {
          if (e.from === cur && e.on && !freed.has(e.to) && !vis.has(e.to)) {
            vis.add(e.to);
            q.push(e.to);
          }
        }
      }
      return vis;
    }

    function resetHeap() {
      edges = initialEdges.map((e) => ({ ...e }));
      marked = new Set();
      freed = new Set();
      phase = "idle";
    }

    function posOf(id) {
      if (id === "Root") return { x: 64, y: 92 };
      return nodes.find((n) => n.id === id);
    }

    function paint(silent, lastSweptCount = 0) {
      svg.replaceChildren();
      addDefs(svg);

      // Draw edges
      edges.forEach((e) => {
        if (freed.has(e.from) || freed.has(e.to)) return;
        const p1 = posOf(e.from), p2 = posOf(e.to);
        const isCycle = e.id === "C->D" || e.id === "D->C";
        const g = shape(svg, "g", e.toggleable ? { role: "button", tabindex: 0, "aria-label": `Toggle reference ${e.id}` } : {});
        if (e.toggleable) {
          hitAction(g, () => {
            e.on = !e.on;
            marked.clear();
            phase = "idle";
            B.sfx?.pop();
            paint(false);
          });
        }
        let d;
        if (e.id === "C->D") d = `M ${p1.x + 30} ${p1.y - 8} Q 265 102 ${p2.x - 30} ${p2.y - 8}`;
        else if (e.id === "D->C") d = `M ${p1.x - 30} ${p1.y + 8} Q 265 168 ${p2.x + 30} ${p2.y + 8}`;
        else {
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const x1 = p1.x + (dx / len) * 32, y1 = p1.y + (dy / len) * 32;
          const x2 = p2.x - (dx / len) * 34, y2 = p2.y - (dy / len) * 34;
          d = `M ${x1} ${y1} L ${x2} ${y2}`;
        }
        if (e.toggleable) {
          shape(g, "path", { d, fill: "none", stroke: "transparent", "stroke-width": 18 });
        }
        const stroke = !e.on ? "var(--algo-coral)" : isCycle ? "var(--algo-amber)" : "var(--algo-blue)";
        const marker = !e.on ? "url(#arr-coral)" : isCycle ? "url(#arr-amber)" : "url(#arr-blue)";
        shape(g, "path", {
          d,
          fill: "none",
          stroke,
          "stroke-width": e.on ? 2.6 : 1.8,
          "stroke-dasharray": e.on ? "none" : "5 4",
          "marker-end": marker,
          opacity: e.on ? "1" : "0.55",
        });
      });

      // Root node
      shape(svg, "rect", { x: 20, y: 66, width: 76, height: 52, rx: 12, fill: "var(--algo-violet-fill)", stroke: "var(--algo-violet)", "stroke-width": 2.5 });
      shape(svg, "text", { x: 58, y: 90, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--algo-violet)" }, "Root");
      shape(svg, "text", { x: 58, y: 106, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "var(--algo-muted)" }, "stack ptr");

      // Heap nodes A..F
      nodes.forEach((n) => {
        const isFreed = freed.has(n.id);
        const isMarked = marked.has(n.id);
        const fill = isFreed ? "var(--surface-low,#f4efe4)" : isMarked ? "var(--algo-green-fill)" : "var(--surface-lowest,#fff)";
        const stroke = isFreed ? "var(--line-strong)" : isMarked ? "var(--algo-green)" : "var(--algo-blue)";
        shape(svg, "circle", {
          cx: n.x, cy: n.y, r: 29,
          fill, stroke,
          "stroke-width": isMarked ? 3 : 2,
          "stroke-dasharray": isFreed ? "4 3" : "none",
          opacity: isFreed ? "0.55" : "1",
        });
        shape(svg, "text", {
          x: n.x, y: isFreed ? n.y + 5 : n.y - 1, "text-anchor": "middle", "font-size": 15, "font-weight": 800,
          fill: isFreed ? "var(--algo-muted)" : "var(--algo-ink)",
        }, isFreed ? "free" : n.id);
        if (!isFreed) {
          shape(svg, "text", {
            x: n.x, y: n.y + 13, "text-anchor": "middle", "font-size": 8.5, "font-weight": 700,
            fill: isMarked ? "var(--algo-green)" : "var(--algo-muted)",
          }, isMarked ? "MARK ✓" : (n.id === "C" || n.id === "D" ? "cycle" : "unmarked"));
        }
      });

      const rootToC = edges.find((e) => e.id === "R->C");
      row.replaceChildren(
        E("button", {
          type: "button",
          text: rootToC.on ? "✂️ Sever Root → C" : "🔗 Restore Root → C",
          "aria-pressed": String(!rootToC.on),
          onclick: () => {
            rootToC.on = !rootToC.on;
            marked.clear();
            phase = "idle";
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          class: phase === "idle" ? "primary" : "",
          text: "1. Mark Reachable",
          onclick: () => {
            marked = computeReachable();
            phase = "marked";
            B.sfx?.pop();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          class: phase === "marked" ? "primary" : "",
          text: "2. Sweep Garbage",
          disabled: phase !== "marked",
          onclick: () => {
            let sweptNow = 0;
            for (const n of nodes) {
              if (!freed.has(n.id) && !marked.has(n.id)) {
                freed.add(n.id);
                sweptNow++;
              }
            }
            marked.clear();
            phase = "swept";
            if (sweptNow > 0 && freed.has("C") && freed.has("D")) B.sfx?.win();
            else if (sweptNow > 0) B.sfx?.whoosh();
            else B.sfx?.boing();
            paint(false, sweptNow);
          },
        }),
        E("button", {
          type: "button",
          text: "↺ Reset Heap",
          onclick: () => {
            resetHeap();
            B.sfx?.whoosh();
            paint(true);
          },
        }),
      );

      const liveCount = nodes.length - freed.size;
      meter.className = "algo-meter" + (phase === "swept" && freed.has("C") ? " is-done" : phase === "marked" ? " is-warn" : "");
      meter.textContent = `Live objects: ${liveCount}/6 · Reclaimed: ${freed.size} [${[...freed].join(", ") || "none"}] · Root→C: ${rootToC.on ? "connected" : "severed"}`;

      if (!silent) {
        if (phase === "swept" && freed.has("C") && freed.has("D")) {
          feedback.textContent = `★ Swept unreachable cyclic island C ↔ D (plus F)! Tracing GC reclaims reference cycles automatically.`;
        } else if (phase === "swept") {
          feedback.textContent = `Swept ${lastSweptCount} unmarked object(s). Sever Root → C to watch Mark-and-Sweep catch the C ↔ D cycle!`;
        } else if (phase === "marked") {
          const unmarked = nodes.filter((n) => !freed.has(n.id) && !marked.has(n.id)).map((n) => n.id);
          feedback.textContent = `Marked ${marked.size} reachable object(s) from Root. Unmarked garbage [${unmarked.join(", ") || "none"}] ready for 2. Sweep!`;
        } else {
          feedback.textContent = rootToC.on
            ? `Edge updated. Click 1. Mark Reachable to trace live pointers from Root.`
            : `Root → C severed! C ↔ D still point to each other (refcount = 1), so run 1. Mark Reachable then 2. Sweep!`;
        }
      } else {
        feedback.textContent = `Click any edge (or ✂️ Sever Root → C), then run 1. Mark Reachable → 2. Sweep Garbage.`;
      }

      solution(
        `Mark-and-Sweep GC:\n` +
        `1. Mark: DFS/BFS from Root stack pointers marks every reachable object (ignores unreachable cycles).\n` +
        `2. Sweep: scans the heap and frees all unmarked objects, then clears remaining mark bits.\n` +
        `Why it beats naive Reference Counting: when Root → C is severed, C ↔ D keep refCount = 1 forever, whereas Mark-and-Sweep reclaims both!`,
      );
    }

    stage.append(E("h2", { text: "Sever Root → C, Mark reachable nodes & Sweep cycles" }), svg, row, meter);
    paint(true);
  });

  // =========================================================================
  // 8. distributed · "Raft leader election & split-vote recovery" (ms)
  // =========================================================================
  add("distributed", "Raft leader election & split-vote recovery", "ms", ({ B, E, stage, solution, feedback }) => {
    let clusterN = 5;
    let partitioned = false; // separates N0 (and N1 if 5? No: separates N0 from {N1..N4}, or in 3-node separates N0 from {N1,N2})
    let nodes = [];
    let pendingMsgs = [];
    let splitRecovered = false;
    let lastEvent = "";

    function makeCluster(n) {
      clusterN = n;
      partitioned = false;
      splitRecovered = false;
      lastEvent = "";
      pendingMsgs = [];
      nodes = Array.from({ length: n }, (_, i) => ({
        id: i,
        role: "Follower",
        term: 1,
        votedFor: null,
        votes: 0,
      }));
    }
    makeCluster(5);

    const svg = makeSvg("Raft consensus cluster leader election diagram", "0 0 560 185", "min(27dvh,170px)");
    const row = E("div", { class: "algo-controls" });
    const meter = E("output", { class: "algo-meter" });

    function quorum() {
      return Math.floor(clusterN / 2) + 1;
    }

    function canTalk(u, v) {
      if (!partitioned) return true;
      // Minority side: {0} (or {0,1} in 5-node? Keeping {0} vs {1..N-1} is clean & clear visually, or {0,1} vs {2,3,4}!)
      const leftSide = clusterN === 5 ? new Set([0, 1]) : new Set([0]);
      return leftSide.has(u) === leftSide.has(v);
    }

    function startElection(idx, bumpTerm = true) {
      const cand = nodes[idx];
      if (bumpTerm) cand.term += 1;
      cand.role = "Candidate";
      cand.votedFor = idx;
      cand.votes = 1;
      // Queue RequestVote RPCs to all reachable peers
      pendingMsgs = pendingMsgs.filter((m) => m.from !== idx);
      for (let j = 0; j < clusterN; j++) {
        if (j !== idx && canTalk(idx, j)) {
          pendingMsgs.push({ from: idx, to: j, term: cand.term });
        }
      }
      lastEvent = `N${idx} timed out → Candidate (Term ${cand.term})`;
      B.sfx?.pop();
    }

    function triggerSplitVote() {
      // Force simultaneous candidates in the same new term so votes split below quorum!
      const nextTerm = Math.max(...nodes.map((n) => n.term)) + 1;
      pendingMsgs = [];
      nodes.forEach((n) => {
        n.term = nextTerm;
        n.role = "Follower";
        n.votedFor = null;
        n.votes = 0;
      });
      if (clusterN === 3) {
        // All 3 timeout at once: 1 vote each (< quorum 2)
        [0, 1, 2].forEach((idx) => {
          nodes[idx].role = "Candidate";
          nodes[idx].votedFor = idx;
          nodes[idx].votes = 1;
        });
        lastEvent = `Split vote T${nextTerm}: N0/N1/N2 tied (1-1-1 < 2)`;
      } else {
        // In 5-node cluster: N0, N1, N2 timeout simultaneously; N3->N0, N4->N1 => 2-2-1 (< quorum 3)!
        [0, 1, 2].forEach((idx) => {
          nodes[idx].role = "Candidate";
          nodes[idx].votedFor = idx;
          nodes[idx].votes = 1;
        });
        if (canTalk(0, 3)) pendingMsgs.push({ from: 0, to: 3, term: nextTerm });
        if (canTalk(1, 4)) pendingMsgs.push({ from: 1, to: 4, term: nextTerm });
        lastEvent = `Split vote T${nextTerm}: N0/N1/N2 tied (max 2 < 3)`;
      }
      splitRecovered = false;
      B.sfx?.boing();
    }

    function stepRpcs() {
      if (!pendingMsgs.length) {
        const cands = nodes.filter((n) => n.role === "Candidate");
        if (!cands.length) {
          startElection(clusterN === 5 ? 2 : 1, true);
          paint(false);
          return;
        }
        cands.forEach((c) => {
          for (let j = 0; j < clusterN; j++) {
            if (j !== c.id && canTalk(c.id, j)) pendingMsgs.push({ from: c.id, to: j, term: c.term });
          }
        });
      }

      const batch = pendingMsgs.splice(0, pendingMsgs.length);
      let newLeader = null;
      let rejectedNote = "";

      // Phase 1: Enforce Raft term monotonicity — any reachable receiver with term > sender.term
      // rejects the stale RequestVote and forces the sender to step down immediately!
      for (const msg of batch) {
        if (!canTalk(msg.from, msg.to)) continue;
        const sender = nodes[msg.from];
        const recv = nodes[msg.to];
        if (recv.term > sender.term) {
          const higher = recv.term;
          const staleTerm = sender.term;
          sender.role = "Follower";
          sender.term = higher;
          sender.votedFor = null;
          sender.votes = 0;
          rejectedNote = `N${recv.id}(T${higher}) rejected stale T${staleTerm} from N${sender.id}`;
        }
      }

      // Phase 2: Only candidates not stepped down in Phase 1 can collect votes from nodes with term <= sender.term
      for (const msg of batch) {
        if (!canTalk(msg.from, msg.to)) continue;
        const sender = nodes[msg.from];
        const recv = nodes[msg.to];
        if (sender.role !== "Candidate" || msg.term !== sender.term) continue;
        if (recv.term > sender.term) continue;
        if (recv.term < sender.term) {
          recv.term = sender.term;
          recv.role = "Follower";
          recv.votedFor = null;
          recv.votes = 0;
        }
        if (recv.term === sender.term && recv.votedFor === null) {
          recv.votedFor = msg.from;
          sender.votes += 1;
          if (sender.votes >= quorum()) {
            // Never overwrite any node's term backward when syncing reachable followers
            nodes.forEach((n) => {
              if (n.id !== sender.id && canTalk(sender.id, n.id) && n.term <= sender.term) {
                n.role = "Follower";
                n.term = Math.max(n.term, sender.term);
              }
            });
            sender.role = "Leader";
            newLeader = sender;
          }
        }
      }

      if (newLeader) {
        lastEvent = `N${newLeader.id} won ${newLeader.votes}/${clusterN} → 👑 Leader (T${newLeader.term})`;
        B.sfx?.win();
      } else if (rejectedNote) {
        lastEvent = rejectedNote;
        B.sfx?.boing();
      } else {
        const cands = nodes.filter((n) => n.role === "Candidate");
        const stuckSplit = cands.length >= 2;
        lastEvent = stuckSplit
          ? `Split vote: ${cands.map((c) => `N${c.id}:${c.votes}`).join(" ")} (< ${quorum()}). Try 🎲`
          : `Stepped RPCs (${cands.map((c) => `N${c.id}:${c.votes}/${quorum()}`).join(", ") || "idle"}).`;
        B.sfx?.boing();
      }
    }

    let lastRandomWinner = -1;
    function randomTimeoutRecover() {
      const topTerm = Math.max(...nodes.map((n) => n.term)) + 1;
      const anchor = clusterN === 5 ? 2 : 1;
      let eligible = nodes
        .filter((n) => !partitioned || canTalk(anchor, n.id))
        .map((n) => n.id);
      if (eligible.length > 1) {
        const alt = eligible.filter((id) => id !== lastRandomWinner);
        if (alt.length) eligible = alt;
      }
      const winnerIdx = eligible[Math.floor(Math.random() * eligible.length)];
      lastRandomWinner = winnerIdx;
      nodes.forEach((n) => {
        if (canTalk(winnerIdx, n.id)) {
          n.term = topTerm;
          n.role = "Follower";
          n.votedFor = null;
          n.votes = 0;
        }
      });
      startElection(winnerIdx, false);
      stepRpcs();
      splitRecovered = true;
    }

    function nodeCoords() {
      if (clusterN === 3) {
        return [
          { x: 120, y: 95 },
          { x: 350, y: 48 },
          { x: 350, y: 142 },
        ];
      }
      return [
        { x: 100, y: 54 },
        { x: 100, y: 136 },
        { x: 280, y: 38 },
        { x: 455, y: 66 },
        { x: 410, y: 148 },
      ];
    }

    function paint(silent) {
      const coords = nodeCoords();
      const leaders = nodes.filter((n) => n.role === "Leader");
      svg.replaceChildren();
      addDefs(svg);

      // Links between nodes
      for (let i = 0; i < clusterN; i++) {
        for (let j = i + 1; j < clusterN; j++) {
          const ok = canTalk(i, j);
          if (!ok) continue;
          const isMsg = pendingMsgs.some((m) => (m.from === i && m.to === j) || (m.from === j && m.to === i));
          shape(svg, "line", {
            x1: coords[i].x, y1: coords[i].y, x2: coords[j].x, y2: coords[j].y,
            stroke: isMsg ? "var(--algo-amber)" : "var(--line-strong,#94a3b8)",
            "stroke-width": isMsg ? 2.8 : 1.5,
            "stroke-dasharray": isMsg ? "5 3" : "none",
            opacity: isMsg ? "1" : "0.5",
          });
        }
      }

      // Partition wall if active
      if (partitioned) {
        shape(svg, "line", { x1: 192, y1: 10, x2: 192, y2: 175, stroke: "var(--algo-coral)", "stroke-width": 3, "stroke-dasharray": "6 5" });
        shape(svg, "rect", { x: 144, y: 76, width: 96, height: 22, rx: 8, fill: "var(--algo-coral-fill)", stroke: "var(--algo-coral)", "stroke-width": 1.5 });
        shape(svg, "text", { x: 192, y: 91, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--algo-coral)" }, "PARTITION");
      }

      // Nodes
      nodes.forEach((n, idx) => {
        const { x, y } = coords[idx];
        const fill = n.role === "Leader"
          ? "var(--algo-green-fill)"
          : n.role === "Candidate" ? "var(--algo-amber-fill)" : "var(--algo-blue-fill)";
        const stroke = n.role === "Leader"
          ? "var(--algo-green)"
          : n.role === "Candidate" ? "var(--algo-amber)" : "var(--algo-blue)";
        const g = shape(svg, "g", { role: "button", tabindex: 0, "aria-label": `Timeout node N${idx}` });
        hitAction(g, () => {
          startElection(idx, true);
          paint(false);
        });
        shape(g, "rect", { x: x - 48, y: y - 27, width: 96, height: 54, rx: 14, fill, stroke, "stroke-width": n.role === "Leader" ? 3.2 : 2.2 });
        shape(g, "text", { x, y: y - 8, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--algo-ink)" }, `${n.role === "Leader" ? "👑 " : ""}N${idx} · T${n.term}`);
        shape(g, "text", { x, y: y + 8, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: stroke }, n.role);
        shape(g, "text", { x, y: y + 21, "text-anchor": "middle", "font-size": 9.5, "font-weight": 700, fill: "var(--algo-muted)" },
          n.role === "Candidate" || n.role === "Leader" ? `votes ${n.votes}/${quorum()}` : `voted: ${n.votedFor === null ? "–" : "N" + n.votedFor}`);
      });

      row.replaceChildren(
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: clusterN === 5 ? "5 Nodes" : "3 Nodes",
          onclick: () => {
            makeCluster(clusterN === 5 ? 3 : 5);
            B.sfx?.pop();
            paint(true);
          },
        }),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: "📨 Step RPC",
          onclick: () => {
            stepRpcs();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: "⚡ Split Vote",
          onclick: () => {
            triggerSplitVote();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: "🎲 Random Timeout",
          onclick: () => {
            randomTimeoutRecover();
            paint(false);
          },
        }),
        E("button", {
          type: "button",
          style: "padding:4px 9px;font-size:13px",
          text: partitioned ? "🔗 Heal Link" : "✂️ Partition",
          "aria-pressed": String(partitioned),
          onclick: () => {
            partitioned = !partitioned;
            lastEvent = partitioned
              ? `Partitioned! Minority cannot reach quorum ${quorum()}.`
              : `Healed! Majority leader syncs all nodes.`;
            B.sfx?.pop();
            paint(false);
          },
        }),
      );

      const hasLeader = leaders.length === 1;
      meter.className = "algo-meter" + (hasLeader ? " is-done" : nodes.filter((n) => n.role === "Candidate").length >= 2 || partitioned ? " is-warn" : "");
      meter.textContent = lastEvent || `Quorum = ${quorum()}/${clusterN} · Click node to start election or ⚡ Split Vote`;

      if (!silent) {
        if (hasLeader && splitRecovered) {
          feedback.textContent = `★ Random timeout triggered N${leaders[0].id} first in Term ${leaders[0].term}, delivering RequestVote RPCs to win ${leaders[0].votes}/${clusterN} majority → 👑 Leader!`;
        } else if (hasLeader) {
          feedback.textContent = `★ Majority quorum (${leaders[0].votes}/${clusterN}) elected Leader N${leaders[0].id} in Term ${leaders[0].term}!`;
        } else {
          feedback.textContent = lastEvent;
        }
      } else {
        feedback.textContent = `Click a node to Timeout, step RequestVote RPCs, or try ⚡ Split Vote + 🎲 Random Timeout.`;
      }

      solution(
        `Raft Consensus Leader Election (Majority Quorum = ⌊N/2⌋ + 1 = ${quorum()} of ${clusterN}):\n` +
        `• Election Safety: each node grants at most 1 vote per Term, so at most 1 candidate can reach > N/2 votes.\n` +
        `• Partition Safety: a minority partition (< ${quorum()} nodes) can never elect a conflicting leader.\n` +
        `• Split-Vote Liveness: randomized election timeouts break symmetry cleanly in the next term.`,
      );
    }

    stage.append(E("h2", { text: "Elect a Raft leader & recover from split votes" }), svg, row, meter);
    paint(true);
  });
})();
