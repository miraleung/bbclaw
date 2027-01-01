// Deep interactive CS, ML, Algorithms, Distributed Systems, Systems, Web & Theory
// labs. Every lab runs a live mathematical/algorithmic model with direct tap play
// and computes its worked solution dynamically from the current board.
(() => {
  const { svg, shape } = LessonKit;

  function add(subject, name, tier, play) {
    (Experiments[subject] ||= []).push({ name, tier, play });
  }

  function compactSvg(label, viewBox, h = "min(15dvh,105px)") {
    const g = svg(label);
    g.setAttribute("viewBox", viewBox);
    g.style.cssText = `width:100%;height:${h};display:block`;
    return g;
  }

  // =========================================================================
  // 1. MACHINE LEARNING & AI (learning)
  // =========================================================================

  // 1a. Forward pass: tune neuron weights
  add("learning", "Forward pass: tune a neuron", "3-6", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const CASES = [
      { x: [2, 1], target: 5, sol: [2, 1, 0] },
      { x: [1, 3], target: 7, sol: [1, 2, 0] },
      { x: [2, 2], target: 6, sol: [2, 1, 0] },
      { x: [3, 1], target: 8, sol: [2, 2, 0] },
      { x: [1, 2], target: 5, sol: [2, 1, 1] },
      { x: [2, 3], target: 9, sol: [3, 1, 0] },
      { x: [3, 2], target: 11, sol: [3, 1, 0] },
      { x: [1, 1], target: 4, sol: [2, 1, 1] },
      { x: [2, 1], target: 7, sol: [3, 1, 0] },
      { x: [1, 3], target: 10, sol: [1, 3, 0] },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_neuron",
          count: 50,
          makeExercise: (i) => {
            if (i < 3) return { ...CASES[i], key: `${i}:${CASES[i].x}:${CASES[i].target}` };
            const x1 = 1 + (i % 3);
            const x2 = 1 + ((i * 2) % 3);
            const w1s = ((i * 3) % 3) + 1;
            const w2s = ((i * 5) % 3) + 1;
            const bs = (i % 3) - 1;
            const target = Math.max(1, w1s * x1 + w2s * x2 + bs);
            return { x: [x1, x2], target, sol: [w1s, w2s, bs], variant: i, key: `${i}:${x1},${x2}:${target}` };
          },
        })
      : null;
    const c = ex || CASES[round % CASES.length];
    let w1 = 0, w2 = 0, b = 0;
    const diagram = compactSvg("Neuron weights and ReLU activation curve", "0 0 520 110");
    const out = E("output", { class: "lab-output" });
    const row = E("div", { class: "cs-nodes" });
    function paint(silent) {
      const pre = w1 * c.x[0] + w2 * c.x[1] + b;
      const y = Math.max(0, pre);
      const ok = y === c.target;
      diagram.replaceChildren();
      const wireColor = (w) => (w > 0 ? "#16a34a" : w < 0 ? "#dc2626" : "#94a3b8");
      const wireW = (w) => 2 + Math.abs(w) * 2.5;
      shape(diagram, "line", { x1: 72, y1: 28, x2: 195, y2: 55, stroke: wireColor(w1), "stroke-width": wireW(w1), "stroke-linecap": "round" });
      shape(diagram, "line", { x1: 72, y1: 82, x2: 195, y2: 55, stroke: wireColor(w2), "stroke-width": wireW(w2), "stroke-linecap": "round" });
      shape(diagram, "line", { x1: 225, y1: 55, x2: 325, y2: 55, stroke: y > 0 ? "#d97706" : "#94a3b8", "stroke-width": 4 });
      for (const [yy, lbl] of [[28, `x₁=${c.x[0]}`], [82, `x₂=${c.x[1]}`]]) {
        shape(diagram, "circle", { cx: 52, cy: yy, r: 21, fill: "#d9EFFD", stroke: "#0369a1", "stroke-width": 2 });
        shape(diagram, "text", { x: 52, y: yy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: "#0b4166" }, lbl);
      }
      shape(diagram, "text", { x: 132, y: 31, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, `×${w1}`);
      shape(diagram, "text", { x: 132, y: 84, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, `×${w2}`);
      const glow = Math.min(1, y / Math.max(1, c.target));
      shape(diagram, "circle", { cx: 215, cy: 55, r: 28, fill: ok ? "#fde68a" : y > 0 ? `rgba(251,191,36,${0.25 + 0.6 * glow})` : "#e2e8f0", stroke: ok ? "#15803d" : "#475569", "stroke-width": 3 });
      shape(diagram, "text", { x: 215, y: 51, "text-anchor": "middle", "font-size": 11, fill: "#1e293b" }, `sum=${pre}`);
      shape(diagram, "text", { x: 215, y: 67, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: "#1e293b" }, `y=${y}`);
      shape(diagram, "text", { x: 215, y: 100, "text-anchor": "middle", "font-size": 11.5, fill: "var(--ink,#334155)" }, `bias b = ${b}`);
      shape(diagram, "rect", { x: 335, y: 10, width: 170, height: 90, rx: 12, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": 1.5 });
      shape(diagram, "line", { x1: 350, y1: 80, x2: 490, y2: 80, stroke: "#94a3b8", "stroke-width": 1.5 });
      shape(diagram, "line", { x1: 415, y1: 20, x2: 415, y2: 88, stroke: "#cbd5e1", "stroke-width": 1.5 });
      shape(diagram, "polyline", { points: "355,80 415,80 485,22", fill: "none", stroke: "#2563eb", "stroke-width": 3 });
      const clampedPre = Math.max(-6, Math.min(8, pre));
      const dotX = 415 + clampedPre * 8.5;
      const dotY = 80 - Math.max(0, clampedPre) * 7.2;
      shape(diagram, "circle", { cx: dotX, cy: dotY, r: 6, fill: ok ? "#16a34a" : "#ea580c", stroke: "#fff", "stroke-width": 2 });
      shape(diagram, "text", { x: 344, y: 25, "font-size": 10.5, "font-weight": "bold", fill: "#334155" }, "ReLU(z) = max(0, z)");

      out.textContent = `ReLU(${w1}×${c.x[0]} + ${w2}×${c.x[1]} + ${b}) = ReLU(${pre}) = ${y} · Goal ${c.target}`;
      out.classList.toggle("matched", ok);
      row.replaceChildren(
        ...[["w₁ (for x₁=" + c.x[0] + ")", w1, (d) => (w1 = Math.max(-2, Math.min(3, w1 + d)))],
            ["w₂ (for x₂=" + c.x[1] + ")", w2, (d) => (w2 = Math.max(-2, Math.min(3, w2 + d)))],
            ["bias b", b, (d) => (b = Math.max(-2, Math.min(3, b + d)))]].map(([label, val, step]) =>
          E("div", { class: "cs-tile" }, [
            E("small", { text: label }),
            E("strong", { text: String(val) }),
            E("div", { class: "cs-mini-row" }, [
              E("button", { text: "−", "aria-label": "Decrease " + label, onclick: () => { step(-1); paint(); } }),
              E("button", { text: "+", "aria-label": "Increase " + label, onclick: () => { step(1); paint(); } }),
            ]),
          ]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? "★ Spot-on lantern brightness! Weights scale inputs and ReLU keeps negatives at 0."
        : "Nudge + or − on the neuron weights until the output matches the goal.";
    }
    stage.append(E("h2", { text: "Tune weights so the neuron lights to " + c.target }), diagram, row, out);
    solution(`Set w₁=${c.sol[0]}, w₂=${c.sol[1]}, b=${c.sol[2]}\nForward pass: y = max(0, w₁x₁ + w₂x₂ + b) = ${c.target}.\nUndergrad note: A single ReLU neuron computes a piecewise-linear half-space activation.`);
    paint(true);
  });

  // 1b. Backpropagation: trace the blame (chain rule)
  add("learning", "Backpropagation: trace the blame", "hs", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const CASES = [
      { x: 2, w: 3, b: 1, y: 3 },
      { x: -2, w: 1, b: 2, y: 4 },
      { x: 3, w: 0, b: 1, y: 7 },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_backprop",
          count: 50,
          makeExercise: (i) => {
            if (i < 3) return { ...CASES[i], key: `${i}:${CASES[i].x}:${CASES[i].y}` };
            const xs = [-3, -2, -1, 1, 2, 3, 4];
            const x = xs[i % xs.length];
            const w = ((i * 2) % 5) - 1;
            const b = ((i * 3) % 4) - 1;
            const z = w * x + b;
            const shift = (i % 2 === 0 ? 1 : -1) * (2 + (i % 5));
            const y = z + shift;
            return { x, w, b, y, variant: i, key: `${i}:${x}:${w}:${b}:${y}` };
          },
        })
      : null;
    const c = ex || CASES[round % CASES.length];
    const z = c.w * c.x + c.b;
    const err = z - c.y;
    const dLdw = 2 * err * c.x;
    const dLdb = 2 * err;
    const bestW = dLdw > 0 ? "down" : "up";
    const bestB = dLdb > 0 ? "down" : "up";
    let pickW = null, pickB = null;
    const diagram = compactSvg("Computation graph with backward gradient flow", "0 0 540 108");
    const graph = E("div", { class: "model-state" }, [
      E("div", {}, [E("small", { text: "Input x" }), E("strong", { text: String(c.x) })]),
      E("div", {}, [E("small", { text: "Prediction z = wx+b" }), E("strong", { text: String(z) })]),
      E("div", {}, [E("small", { text: "Target y" }), E("strong", { text: String(c.y) })]),
      E("div", {}, [E("small", { text: "Loss (z−y)²" }), E("strong", { text: String(err * err) })]),
    ]);
    const controls = E("div", { class: "cs-nodes" });
    function paint(silent) {
      const ok = pickW === bestW && pickB === bestB;
      diagram.replaceChildren();
      const nodes = [
        [48, `x=${c.x}`, "#d9effd"],
        [152, `×w (${c.w})`, "#fde9c6"],
        [258, `+b (${c.b})`, "#fde9c6"],
        [362, `z=${z}`, "#e4e4fd"],
        [476, `L=${err * err}`, ok ? "#d4f3e0" : "#fee2e2"],
      ];
      for (let i = 0; i < nodes.length - 1; i++) {
        shape(diagram, "line", { x1: nodes[i][0] + 36, y1: 36, x2: nodes[i + 1][0] - 36, y2: 36, stroke: "#64748b", "stroke-width": 2.5 });
      }
      nodes.forEach(([nx, txt, fill]) => {
        shape(diagram, "rect", { x: nx - 36, y: 16, width: 72, height: 38, rx: 10, fill, stroke: "#475569", "stroke-width": 2 });
        shape(diagram, "text", { x: nx, y: 40, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: "#1e293b" }, txt);
      });
      shape(diagram, "path", { d: "M 455 68 Q 360 95 262 64", fill: "none", stroke: "#dc2626", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
      shape(diagram, "path", { d: "M 250 64 Q 195 95 154 64", fill: "none", stroke: "#dc2626", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
      shape(diagram, "text", { x: 358, y: 98, "text-anchor": "middle", "font-size": 11.5, "font-weight": "bold", fill: "#dc2626" }, `∂L/∂b = 2(${err}) = ${dLdb}`);
      shape(diagram, "text", { x: 185, y: 98, "text-anchor": "middle", "font-size": 11.5, "font-weight": "bold", fill: "#dc2626" }, `∂L/∂w = (∂L/∂b)·x = ${dLdw}`);

      controls.replaceChildren(
        ...[["Move w (" + c.w + ")", pickW, (v) => (pickW = v)],
            ["Move b (" + c.b + ")", pickB, (v) => (pickB = v)]].map(([label, cur, set]) =>
          E("div", { class: "cs-tile" }, [
            E("small", { text: label }),
            E("div", { class: "cs-mini-row" }, [
              E("button", { text: "↓ Smaller", "aria-pressed": String(cur === "down"), onclick: () => { set("down"); paint(); } }),
              E("button", { text: "↑ Bigger", "aria-pressed": String(cur === "up"), onclick: () => { set("up"); paint(); } }),
            ]),
          ]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (pickW && pickB) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Chain rule nailed! ∂L/∂w = ${dLdw}, ∂L/∂b = ${dLdb}; stepping opposite the gradient shrinks loss.`
        : pickW && pickB
          ? "Watch the sign of x! When x is negative, nudging w up actually lowers z."
          : "Pick the downhill direction for both w and b.";
    }
    stage.append(E("h2", { text: "Which way should w and b step to shrink the loss?" }), diagram, graph, controls);
    solution(`w → ${bestW === "down" ? "Smaller" : "Bigger"}, b → ${bestB === "down" ? "Smaller" : "Bigger"}\n∂L/∂z = 2(z−y) = ${2 * err}\n∂L/∂w = (∂L/∂z)·x = ${dLdw} → step ${bestW}\n∂L/∂b = ∂L/∂z = ${dLdb} → step ${bestB}`);
    paint(true);
  });

  // 1c. Transformer Attention Spotlight
  add("learning", "Transformer attention spotlight", "ms", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const SCENARIOS = [
      {
        sentence: "The trophy didn’t fit the suitcase because IT was too big.",
        goalIdx: 0,
        keys: [{ word: "trophy", k: [2, 0] }, { word: "suitcase", k: [0, 2] }, { word: "fit", k: [-1, -1] }],
      },
      {
        sentence: "The trophy didn’t fit the suitcase because IT was too small.",
        goalIdx: 1,
        keys: [{ word: "trophy", k: [2, 0] }, { word: "suitcase", k: [0, 2] }, { word: "fit", k: [-1, -1] }],
      },
      {
        sentence: "The dog chased the squirrel until IT climbed the oak tree.",
        goalIdx: 1,
        keys: [{ word: "dog", k: [2, 0] }, { word: "squirrel", k: [0, 2] }, { word: "tree", k: [-1, -1] }],
      },
      {
        sentence: "The scientist praised the intern because SHE solved the bug.",
        goalIdx: 1,
        keys: [{ word: "scientist", k: [2, 0] }, { word: "intern", k: [0, 2] }, { word: "bug", k: [-1, -1] }],
      },
      {
        sentence: "The river flooded the meadow after IT overflowed its banks.",
        goalIdx: 0,
        keys: [{ word: "river", k: [2, 0] }, { word: "meadow", k: [0, 2] }, { word: "banks", k: [-1, -1] }],
      },
      {
        sentence: "The key opened the chest because IT matched the brass lock.",
        goalIdx: 0,
        keys: [{ word: "key", k: [2, 0] }, { word: "chest", k: [0, 2] }, { word: "lock", k: [-1, -1] }],
      },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_attn",
          count: 50,
          makeExercise: (i) => {
            const sc = SCENARIOS[i === 0 ? 0 : i % SCENARIOS.length];
            return { ...sc, variant: i, key: `${i}:${sc.sentence}` };
          },
        })
      : null;
    const sc = ex || SCENARIOS[round % SCENARIOS.length];
    let q = [0, 0];
    const bars = E("div", { class: "cs-nodes" });
    const qRow = E("div", { class: "choices" });
    const presets = [
      { label: round === 0 ? "Size-Big [2, 0]" : `Focus ${sc.keys[0].word} [2, 0]`, v: [2, 0] },
      { label: round === 0 ? "Container [0, 2]" : `Focus ${sc.keys[1].word} [0, 2]`, v: [0, 2] },
      { label: "Context [-1, -1]", v: [-1, -1] },
      { label: "Neutral [0, 0]", v: [0, 0] },
    ];
    function softmax(scores) {
      const m = Math.max(...scores);
      const exps = scores.map((s) => Math.exp(s - m));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map((e) => e / sum);
    }
    function paint(silent) {
      const raw = sc.keys.map(({ k }) => (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2);
      const weights = softmax(raw);
      const best = weights.indexOf(Math.max(...weights));
      const ok = best === sc.goalIdx && weights[sc.goalIdx] > 0.7;
      bars.replaceChildren(
        ...sc.keys.map((item, i) =>
          E("div", { class: "cs-tile" + (i === best && weights[i] > 0.5 ? " cs-hit" : "") }, [
            E("strong", { text: item.word }),
            E("small", { text: `k=[${item.k}] · score ${raw[i].toFixed(1)}` }),
            E("div", { class: "experiment-meter" }, [
              E("i", { style: "width:" + Math.round(weights[i] * 100) + "%" }),
            ]),
            E("small", { text: Math.round(weights[i] * 100) + "% attention" }),
          ]),
        ),
      );
      qRow.replaceChildren(
        ...presets.map((p) =>
          E("button", {
            text: "Query " + p.label,
            "aria-pressed": String(q[0] === p.v[0] && q[1] === p.v[1]),
            onclick: () => { q = p.v.slice(); paint(); },
          }),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (q[0] || q[1]) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Attention locked onto "${sc.keys[sc.goalIdx].word}" (${Math.round(weights[sc.goalIdx] * 100)}%)! Matching q·k boosts softmax weight.`
        : `Read the sentence clue and aim the query vector toward "${sc.keys[sc.goalIdx].word}"!`;
    }
    stage.append(E("h2", { text: sc.sentence }), bars, qRow);
    solution(`Choose Query ${presets[sc.goalIdx].label}\nScaled dot-product attention: α = softmax(q·Kᵀ / √d).\nAligning q with k_${sc.keys[sc.goalIdx].word} puts >80% spotlight on "${sc.keys[sc.goalIdx].word}".`);
    paint(true);
  });

  // 1d. XOR with a Hidden Layer (Feature Lift)
  add("learning", "Solve XOR with a hidden layer", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const TABLES = [
      { name: "XOR", out: [0, 1, 1, 0], sol: "Hidden 1 = OR, Hidden 2 = NAND, Output = AND" },
      { name: "XNOR (Equals)", out: [1, 0, 0, 1], sol: "Hidden 1 = OR, Hidden 2 = NAND, Output = NAND" },
      { name: "XOR (Mirror)", out: [0, 1, 1, 0], sol: "Hidden 1 = NOR, Hidden 2 = AND, Output = NOR" },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_xor",
          count: 50,
          makeExercise: (i) => {
            const t = TABLES[i === 0 ? 0 : i % TABLES.length];
            const gates = ["AND", "OR", "NAND", "NOR"];
            const init = i === 0 ? ["AND", "AND", "OR"] : [gates[i % 4], gates[(i + 1) % 4], gates[(i + 2) % 4]];
            return { ...t, init, variant: i, key: `${i}:${t.name}:${init.join(",")}` };
          },
        })
      : null;
    const tbl = ex || TABLES[0];
    const inputs = [[0, 0, tbl.out[0]], [0, 1, tbl.out[1]], [1, 0, tbl.out[2]], [1, 1, tbl.out[3]]];
    const gateFns = {
      OR: (a, b) => a | b,
      AND: (a, b) => a & b,
      NAND: (a, b) => (a & b ? 0 : 1),
      NOR: (a, b) => (a | b ? 0 : 1),
    };
    const names = Object.keys(gateFns);
    let [h1, h2, outG] = tbl.init || ["AND", "AND", "OR"];
    const pickers = E("div", { class: "cs-nodes" });
    const table = E("div", { class: "truth-tiles" });
    function paint(silent) {
      let score = 0;
      table.replaceChildren(
        ...inputs.map(([a, b, want]) => {
          const u = gateFns[h1](a, b), v = gateFns[h2](a, b), y = gateFns[outG](u, v);
          const hit = y === want;
          if (hit) score++;
          return E("div", { class: "cs-tile" + (hit ? " cs-hit" : "") }, [
            E("small", { text: `(${a},${b}) → want ${want}` }),
            E("strong", { text: `got ${y} ${hit ? "✓" : "✗"}` }),
          ]);
        }),
      );
      pickers.replaceChildren(
        ...[["Hidden 1", h1, (g) => (h1 = g)],
            ["Hidden 2", h2, (g) => (h2 = g)],
            ["Output", outG, (g) => (outG = g)]].map(([label, cur, set]) =>
          E("button", {
            class: "cs-tile",
            onclick: () => { set(names[(names.indexOf(cur) + 1) % names.length]); paint(); },
          }, [E("small", { text: label }), E("strong", { text: cur })]),
        ),
      );
      if (!silent) {
        if (score === 4) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = score === 4
        ? `★ All 4 ${tbl.name} corners solved! Two hidden linear gates lift non-separable features.`
        : `${score} / 4 corners match ${tbl.name}. Tap each neuron to cycle its gate.`;
    }
    stage.append(E("h2", { text: `Combine two hidden neurons to compute ${tbl.name}` }), pickers, table);
    solution(`${tbl.sol}\nMinsky-Papert theorem: XOR/XNOR are not linearly separable in 1 layer, but 1 hidden layer solves them.`);
    paint(true);
  });

  // 1e. Bellman Q-Value Backup (Reinforcement Learning)
  add("learning", "Bellman backup: value from treasure", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_bellman",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { reward: 8, gamma: 0.5, key: "8:0.5" };
            const rewards = [8, 12, 16, 20, 24, 32, 40, 100];
            const gammas = [0.5, 0.25, 0.75, 0.5];
            const reward = rewards[i % rewards.length];
            const gamma = gammas[Math.floor(i / rewards.length) % gammas.length];
            return { reward, gamma, variant: i, key: `${i}:${reward}:${gamma}` };
          },
        })
      : null;
    const reward = ex?.reward || 8;
    const gamma = ex?.gamma || 0.5;
    const expected = [+(reward * gamma * gamma).toFixed(2), +(reward * gamma).toFixed(2), reward];
    const vals = [0, 0, reward];
    const corridor = compactSvg("Dungeon corridor showing discounted treasure wave", "0 0 540 96", "min(13dvh,92px)");
    const strip = E("div", { class: "cs-nodes" });
    function paint(silent, wrongOrder = false) {
      const ok = Math.abs(vals[0] - expected[0]) < 0.05 && Math.abs(vals[1] - expected[1]) < 0.05;
      corridor.replaceChildren();
      const xs = [90, 270, 450];
      for (let i = 0; i < 2; i++) {
        const lit = Math.abs(vals[i] - expected[i]) < 0.05;
        shape(corridor, "line", { x1: xs[i + 1] - 62, y1: 48, x2: xs[i] + 68, y2: 48, stroke: lit ? "#d97706" : "#94a3b8", "stroke-width": 4, "stroke-dasharray": lit ? "none" : "5 4" });
        shape(corridor, "polygon", { points: `${xs[i] + 60},48 ${xs[i] + 72},41 ${xs[i] + 72},55`, fill: lit ? "#d97706" : "#94a3b8" });
        shape(corridor, "text", { x: (xs[i] + xs[i + 1]) / 2, y: 34, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "var(--ink,#334155)" }, `× γ (${gamma})`);
      }
      vals.forEach((v, i) => {
        const barH = Math.max(4, Math.round((v / reward) * 44));
        const hit = Math.abs(v - expected[i]) < 0.05;
        shape(corridor, "rect", { x: xs[i] - 58, y: 14, width: 116, height: 68, rx: 14, fill: hit ? "#fef3c7" : "#f1f5f9", stroke: hit ? "#d97706" : "#94a3b8", "stroke-width": 2.5 });
        shape(corridor, "rect", { x: xs[i] + 28, y: 72 - barH, width: 18, height: barH, rx: 4, fill: "#f59e0b" });
        shape(corridor, "text", { x: xs[i] - 12, y: 42, "text-anchor": "middle", "font-size": 12, fill: "#334155" }, i === 2 ? "💎 Goal" : "Room " + (i + 1));
        shape(corridor, "text", { x: xs[i] - 12, y: 63, "text-anchor": "middle", "font-size": 15, "font-weight": "bold", fill: "#1e293b" }, `V=${v}`);
      });
      strip.replaceChildren(
        ...vals.map((v, i) =>
          E("button", {
            class: "cs-tile" + (Math.abs(v - expected[i]) < 0.05 ? " cs-hit" : ""),
            disabled: i === 2,
            onclick: () => {
              if (i === 0 && vals[1] === 0) {
                paint(false, true);
                return;
              }
              vals[i] = +(gamma * vals[i + 1]).toFixed(2);
              paint();
            },
          }, [
            E("small", { text: i === 2 ? "💎 Treasure" : "Room " + (i + 1) }),
            E("strong", { text: "V = " + v }),
            E("small", { text: i === 2 ? "Fixed reward" : "Tap: γ·V(next)" }),
          ]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (wrongOrder) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Bellman fixed point reached! V = [${expected.join(", ")}] with discount γ = ${gamma}.`
        : wrongOrder
          ? "Room 2 still has V = 0! Pull the treasure into Room 2 first, then backward into Room 1."
          : `Tap Room 2 first, then Room 1, to ripple future treasure value backward (γ = ${gamma}).`;
    }
    stage.append(E("h2", { text: `Pull treasure value (${reward}) back with discount γ = ${gamma}` }), corridor, strip);
    solution(`1. Tap Room 2 → V₂ = ${gamma} × ${reward} = ${expected[1]}\n2. Tap Room 1 → V₁ = ${gamma} × ${expected[1]} = ${expected[0]}\nBellman optimality equation: V*(s) = max_a [R(s,a) + γ V*(s')].`);
    paint(true);
  });

  // 1f. Multi-Armed Bandit (Explore vs Exploit / UCB) — NO UCB spoiler!
  add("learning", "Bandit machines: explore vs exploit", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_bandit",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) {
              return {
                arms: [
                  { name: "🍎 Apple", pulls: 4, sum: 2.0 },
                  { name: "🍇 Grape", pulls: 1, sum: 0.7 },
                  { name: "🍋 Lemon", pulls: 1, sum: 0.85 },
                ],
                key: "0",
              };
            }
            const p0 = 2 + (i % 5);
            const p1 = 1 + ((i * 2) % 3);
            const p2 = 1 + ((i * 3) % 4);
            const s0 = +(p0 * (0.4 + ((i * 7) % 5) * 0.1)).toFixed(2);
            const s1 = +(p1 * (0.5 + ((i * 3) % 4) * 0.1)).toFixed(2);
            const s2 = +(p2 * (0.45 + ((i * 5) % 4) * 0.12)).toFixed(2);
            return {
              arms: [
                { name: "🍎 Apple", pulls: p0, sum: s0 },
                { name: "🍇 Grape", pulls: p1, sum: s1 },
                { name: "🍋 Lemon", pulls: p2, sum: s2 },
              ],
              variant: i,
              key: `${i}:${p0}:${s0}:${p1}:${s1}:${p2}:${s2}`,
            };
          },
        })
      : null;
    const arms = (ex?.arms || [
      { name: "🍎 Apple", pulls: 4, sum: 2.0 },
      { name: "🍇 Grape", pulls: 1, sum: 0.7 },
      { name: "🍋 Lemon", pulls: 1, sum: 0.85 },
    ]).map((a) => ({ ...a }));
    const total = () => arms.reduce((s, a) => s + a.pulls, 0);
    const bonus = (a) => Math.sqrt((2 * Math.log(total())) / a.pulls);
    const ucb = (a) => a.sum / a.pulls + bonus(a);
    const initialScores = arms.map(ucb);
    const best = initialScores.indexOf(Math.max(...initialScores));
    let picked = -1;
    const chart = compactSvg("Observed average plus uncertainty halo per arm", "0 0 520 112", "min(16dvh,106px)");
    const tray = E("div", { class: "cs-nodes" });
    function paint(silent) {
      const t = total();
      const scores = arms.map(ucb);
      chart.replaceChildren();
      shape(chart, "line", { x1: 30, y1: 92, x2: 490, y2: 92, stroke: "#94a3b8", "stroke-width": 2 });
      const maxH = Math.max(2.6, ...scores);
      arms.forEach((a, i) => {
        const cx = 110 + i * 150;
        const avg = a.sum / a.pulls;
        const bon = Math.sqrt((2 * Math.log(t)) / a.pulls);
        const avgPx = (avg / maxH) * 72;
        const bonPx = (bon / maxH) * 72;
        shape(chart, "rect", { x: cx - 34, y: 92 - avgPx - bonPx, width: 68, height: bonPx, rx: 6, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 1.5, "stroke-dasharray": "4 3" });
        shape(chart, "rect", { x: cx - 34, y: 92 - avgPx, width: 68, height: avgPx, rx: 5, fill: picked === i ? "#f59e0b" : "#34d399", stroke: "#065f46", "stroke-width": 1.5 });
        shape(chart, "text", { x: cx, y: 105, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, `${a.name} (${a.pulls}×)`);
        shape(chart, "text", { x: cx, y: 92 - avgPx - bonPx - 5, "text-anchor": "middle", "font-size": 10.5, fill: "#0369a1" }, `+bonus`);
      });
      tray.replaceChildren(
        ...arms.map((a, i) =>
          E("button", {
            class: "cs-tile" + (picked === i ? (i === best ? " cs-hit" : " try-again") : ""),
            onclick: () => { picked = i; paint(); },
          }, [
            E("strong", { text: a.name }),
            E("small", { text: `avg ${(a.sum / a.pulls).toFixed(2)} · ${a.pulls} ${a.pulls === 1 ? "try" : "tries"}` }),
            E("small", { text: `uncertainty: ${a.pulls === 1 ? "wide halo" : "narrow"}` }),
          ]),
        ),
      );
      if (!silent) {
        if (picked === best) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = picked === best
        ? `★ Smart UCB choice: ${arms[best].name}! Strong average plus a tall uncertainty halo wins the tie between exploring and exploiting.`
        : picked >= 0
          ? "Look at the tallest total bar (green average + dashed blue uncertainty bonus) — fewer tries give a bigger exploration halo!"
          : "Compare each machine’s average plus its blue uncertainty bonus, then tap the UCB1 pick!";
    }
    stage.append(E("h2", { text: "Which machine gives the highest Average + Uncertainty Bonus?" }), chart, tray);
    solution(`${arms[best].name} (UCB = ${initialScores[best].toFixed(2)})\nUCB1(i) = μ̂ᵢ + √(2 ln t / nᵢ) achieves O(log T) regret.`);
    paint(true);
  });

  // =========================================================================
  // 2. BITS, ERROR CORRECTION, CRYPTO & COMPRESSION
  // =========================================================================

  // 2a. Binary Full-Adder Ripple Carry (boolean)
  add("boolean", "Ripple-carry binary adder", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_adder",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { target: 5, A: [0, 0, 1], Bv: [0, 0, 0], key: "5:0" };
            const target = 2 + (i % 13);
            const aInit = [0, 0, (i % 2)];
            const bInit = [0, 0, ((i >> 1) % 2)];
            return { target, A: aInit, Bv: bInit, variant: i, key: `${i}:${target}` };
          },
        })
      : null;
    const target = ex?.target || 5;
    let A = (ex?.A || [0, 0, 1]).slice(), Bv = (ex?.Bv || [0, 0, 0]).slice();
    const adderSvg = compactSvg("3-bit ripple-carry full adder stages", "0 0 540 72", "min(10dvh,68px)");
    const grid = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const aVal = A[0] * 4 + A[1] * 2 + A[2];
      const bVal = Bv[0] * 4 + Bv[1] * 2 + Bv[2];
      let carry = 0;
      const carries = [0, 0, 0];
      for (let i = 2; i >= 0; i--) {
        const s = A[i] + Bv[i] + carry;
        carry = s >= 2 ? 1 : 0;
        carries[i] = carry;
      }
      const sum = aVal + bVal;
      const ok = sum === target && aVal > 0 && bVal > 0;
      adderSvg.replaceChildren();
      [0, 1, 2].forEach((col) => {
        const x = 90 + col * 150;
        const cIn = col === 2 ? 0 : carries[col + 1];
        const bitSum = (A[col] + Bv[col] + cIn) % 2;
        shape(adderSvg, "rect", { x, y: 10, width: 112, height: 52, rx: 10, fill: ok ? "#dcfce7" : "#f1f5f9", stroke: carries[col] ? "#d97706" : "#64748b", "stroke-width": 2 });
        shape(adderSvg, "text", { x: x + 56, y: 31, "text-anchor": "middle", "font-size": 11.5, "font-weight": "bold", fill: "#1e293b" }, `${A[col]}+${Bv[col]}+c${cIn}`);
        shape(adderSvg, "text", { x: x + 56, y: 50, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: carries[col] ? "#b45309" : "#0284c7" }, `s=${bitSum} c_out=${carries[col]}`);
      });

      out.textContent = `${aVal} (${A.join("")}) + ${bVal} (${Bv.join("")}) = ${sum} (${sum.toString(2).padStart(4, "0")}) · Carries [${carries.join(",")}]`;
      out.classList.toggle("matched", ok);
      grid.replaceChildren(
        ...[["Number A", A], ["Number B", Bv]].map(([label, bits]) =>
          E("div", { class: "cs-tile" }, [
            E("small", { text: label }),
            E("div", { class: "cs-mini-row" }, bits.map((bit, i) =>
              E("button", {
                text: `${bit} (${4 >> i})`,
                "aria-pressed": String(!!bit),
                onclick: () => { bits[i] ^= 1; paint(); },
              }),
            )),
          ]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ ${aVal} + ${bVal} = ${target}! Each bit position computes sum = a⊕b⊕c_in and carry = majority(a,b,c_in).`
        : `Flip bits in A and B (both > 0) so A + B = ${target}.`;
    }
    stage.append(E("h2", { text: `Build two positive binary numbers that add to ${target}` }), adderSvg, grid, out);
    const aSol = Math.floor(target / 2), bSol = target - aSol;
    solution(`A = ${aSol} (${aSol.toString(2).padStart(3, "0")}), B = ${bSol} (${bSol.toString(2).padStart(3, "0")}) → ${target}\nFull adder: sᵢ = aᵢ ⊕ bᵢ ⊕ cᵢ, cᵢ₊₁ = (aᵢ∧bᵢ) ∨ (cᵢ∧(aᵢ⊕bᵢ)).`);
    paint(true);
  });

  // 2b. Hamming(7,4) Error-Correcting Code (terminals) — NO Bit #N spoiler!
  add("terminals", "Hamming(7,4): heal the flipped bit", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const CODEWORDS = [
      [0, 1, 1, 0, 0, 1, 1],
      [1, 0, 1, 0, 1, 0, 1],
      [1, 1, 0, 0, 1, 1, 0],
      [0, 0, 0, 1, 1, 1, 1],
      [1, 0, 0, 1, 1, 0, 0],
      [0, 1, 0, 1, 0, 1, 0],
      [0, 0, 1, 1, 0, 0, 1],
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_hamming",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { clean: CODEWORDS[0], brokenPos: 3, key: "0:3" };
            const clean = CODEWORDS[Math.floor(i / 7) % CODEWORDS.length];
            const brokenPos = 1 + (i % 7);
            return { clean, brokenPos, variant: i, key: `${i}:${brokenPos}:${clean.join("")}` };
          },
        })
      : null;
    const clean = ex?.clean || CODEWORDS[0];
    const brokenPos = ex?.brokenPos || 3;
    const bits = clean.slice();
    bits[brokenPos - 1] ^= 1;
    const lamps = E("div", { class: "model-state" });
    const row = E("div", { class: "cs-bit-row" });
    function paint(silent) {
      const p1 = bits[0] ^ bits[2] ^ bits[4] ^ bits[6];
      const p2 = bits[1] ^ bits[2] ^ bits[5] ^ bits[6];
      const p4 = bits[3] ^ bits[4] ^ bits[5] ^ bits[6];
      const syndrome = p1 + 2 * p2 + 4 * p4;
      const ok = syndrome === 0;
      lamps.replaceChildren(
        E("div", {}, [E("small", { text: "P1 (1,3,5,7)" }), E("strong", { text: p1 ? "🔴 +1" : "🟢 0" })]),
        E("div", {}, [E("small", { text: "P2 (2,3,6,7)" }), E("strong", { text: p2 ? "🔴 +2" : "🟢 0" })]),
        E("div", {}, [E("small", { text: "P4 (4,5,6,7)" }), E("strong", { text: p4 ? "🔴 +4" : "🟢 0" })]),
        E("div", {}, [E("small", { text: "Syndrome" }), E("strong", { text: ok ? "000 ✓" : `${p4}${p2}${p1}₂` })]),
      );
      row.replaceChildren(
        ...bits.map((b, i) =>
          E("button", {
            class: "cs-tile" + (ok ? " cs-hit" : ""),
            onclick: () => { bits[i] ^= 1; paint(); },
          }, [E("small", { text: "#" + (i + 1) }), E("strong", { text: String(b) })]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ Codeword healed! All 3 parity checks are even (syndrome 000)."
        : "Add weights (1, 2, 4) of the red parity lamps to locate the flipped bit!";
    }
    stage.append(E("h2", { text: "Heal the 1 flipped bit!" }), lamps, row);
    solution(`Flip Bit #${brokenPos}\nSyndrome ${brokenPos.toString(2).padStart(3, "0")}₂ = ${brokenPos} (P1+2·P2+4·P4, distance d=3).`);
    paint(true);
  });

  // 2c. Two's Complement Signed Integers (computers)
  add("computers", "Two’s complement negative numbers", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_2comp",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { target: -5, init: [0, 0, 0, 0], key: "-5:0000" };
            const targets = [-5, -3, -6, -1, -8, -7, -4, -2, 1, 2, 3, 4, 5, 6, 7];
            const target = targets[i % targets.length];
            const init = [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1];
            if (-8 * init[0] + 4 * init[1] + 2 * init[2] + init[3] === target) init[3] ^= 1;
            return { target, init, variant: i, key: `${i}:${target}:${init.join("")}` };
          },
        })
      : null;
    const target = ex?.target ?? -5;
    const weights = [-8, 4, 2, 1];
    const bits = (ex?.init || [0, 0, 0, 0]).slice();
    const wheel = compactSvg("4-bit two's complement circular wrap wheel", "0 0 540 108", "min(16dvh,106px)");
    const row = E("div", { class: "cs-bit-row" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const val = bits.reduce((s, b, i) => s + b * weights[i], 0);
      const ok = val === target;
      wheel.replaceChildren();
      shape(wheel, "line", { x1: 24, y1: 58, x2: 516, y2: 58, stroke: "#94a3b8", "stroke-width": 2.5 });
      for (let n = -8; n <= 7; n++) {
        const x = 36 + (n + 8) * 31;
        const isVal = n === val, isGoal = n === target;
        shape(wheel, "line", { x1: x, y1: 50, x2: x, y2: 66, stroke: n === 0 ? "#0f172a" : "#64748b", "stroke-width": n === 0 ? 2.5 : 1.5 });
        if (isGoal) {
          shape(wheel, "circle", { cx: x, cy: 30, r: 11, fill: "none", stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "3 2" });
          shape(wheel, "text", { x, y: 15, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "#b45309" }, "Goal");
        }
        if (isVal) {
          shape(wheel, "circle", { cx: x, cy: 30, r: 8, fill: ok ? "#16a34a" : "#0284c7" });
        }
        shape(wheel, "text", { x, y: 82, "text-anchor": "middle", "font-size": 11.5, "font-weight": isVal || isGoal ? "bold" : "normal", fill: n < 0 ? "#b91c1c" : "#0f172a" }, String(n));
        if (n === -8 || n === -1 || n === 0 || n === 7) {
          const bStr = ((n + 16) % 16).toString(2).padStart(4, "0");
          shape(wheel, "text", { x, y: 98, "text-anchor": "middle", "font-size": 9.5, fill: "#64748b" }, bStr);
        }
      }
      out.textContent = `${bits.join("")}₂ = ${val} · Goal ${target}`;
      out.classList.toggle("matched", ok);
      row.replaceChildren(
        ...bits.map((b, i) =>
          E("button", {
            class: "cs-tile" + (b ? " cs-hit" : ""),
            "aria-pressed": String(!!b),
            onclick: () => { bits[i] ^= 1; paint(); },
          }, [E("small", { text: (weights[i] > 0 ? "+" : "") + weights[i] }), E("strong", { text: String(b) })]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ ${bits.join("")}₂ = ${target}! Making the top bit −8 lets one adder handle positives and negatives.`
        : `Tap the 4 bits (weights −8, +4, +2, +1) to land on ${target}.`;
    }
    const solBits = ((target + 16) % 16).toString(2).padStart(4, "0");
    stage.append(E("h2", { text: `Build ${target} in 4-bit two’s complement` }), wheel, row, out);
    solution(`${solBits}₂ = ${target}\nWeights: −8·b₃ + 4·b₂ + 2·b₁ + 1·b₀ = ${target}.\nRange of n-bit two’s complement is [−2ⁿ⁻¹, 2ⁿ⁻¹−1].`);
    paint(true);
  });

  // 2d. IEEE-754 Toy Floating Point (computers)
  add("computers", "Floating-point mantissa & exponent", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const TARGETS = [
      { goal: -3, bits: [1, 1, 0, 1, 0] },
      { goal: 1.5, bits: [0, 0, 1, 1, 0] },
      { goal: 2.5, bits: [0, 1, 0, 0, 1] },
      { goal: 3.5, bits: [0, 1, 0, 1, 1] },
      { goal: -1.5, bits: [1, 0, 1, 1, 0] },
      { goal: 0.75, bits: [0, 0, 0, 1, 0] },
      { goal: -6, bits: [1, 1, 1, 1, 0] },
      { goal: 5, bits: [0, 1, 1, 0, 1] },
      { goal: -2.5, bits: [1, 1, 0, 0, 1] },
      { goal: 7, bits: [0, 1, 1, 1, 1] },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_float",
          count: 50,
          makeExercise: (i) => {
            const t = TARGETS[i === 0 ? 0 : i % TARGETS.length];
            const init = i === 0 ? [0, 0, 1, 0, 0] : [i % 2, 0, (i >> 1) % 2, 0, 0];
            return { ...t, init, variant: i, key: `${i}:${t.goal}` };
          },
        })
      : null;
    const t = ex || TARGETS[round % TARGETS.length];
    const bits = (t.init || [0, 0, 1, 0, 0]).slice();
    const labels = ["Sign ±", "Exp 2", "Exp 1", "Frac ½", "Frac ¼"];
    const lineSvg = compactSvg("Color-coded floating-point bits and octave number line", "0 0 540 100", "min(15dvh,98px)");
    const row = E("div", { class: "cs-bit-row" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const sign = bits[0] ? -1 : 1;
      const exp = bits[1] * 2 + bits[2] - 1;
      const mant = 1 + bits[3] * 0.5 + bits[4] * 0.25;
      const val = sign * mant * 2 ** exp;
      const ok = val === t.goal;
      lineSvg.replaceChildren();
      const colors = ["#fca5a5", "#fde68a", "#fde68a", "#bae6fd", "#bae6fd"];
      bits.forEach((b, i) => {
        shape(lineSvg, "rect", { x: 110 + i * 64, y: 8, width: 58, height: 28, rx: 7, fill: b ? colors[i] : "#f1f5f9", stroke: "#475569", "stroke-width": 1.5 });
        shape(lineSvg, "text", { x: 139 + i * 64, y: 27, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: "#1e293b" }, `${labels[i].split(" ")[0]}:${b}`);
      });
      shape(lineSvg, "line", { x1: 30, y1: 68, x2: 510, y2: 68, stroke: "#94a3b8", "stroke-width": 2.5 });
      const toX = (v) => 270 + Math.max(-7.5, Math.min(7.5, v)) * 29;
      for (const n of [-4, -2, -1, 0, 1, 2, 4]) {
        const nx = toX(n);
        shape(lineSvg, "line", { x1: nx, y1: 61, x2: nx, y2: 75, stroke: "#64748b", "stroke-width": 1.5 });
        shape(lineSvg, "text", { x: nx, y: 90, "text-anchor": "middle", "font-size": 11, fill: "var(--ink,#334155)" }, String(n));
      }
      shape(lineSvg, "circle", { cx: toX(t.goal), cy: 52, r: 9, fill: "none", stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "3 2" });
      shape(lineSvg, "circle", { cx: toX(val), cy: 52, r: 6.5, fill: ok ? "#16a34a" : "#0284c7" });

      out.textContent = `${sign < 0 ? "−" : "+"}${mant.toFixed(2)} × 2^${exp} = ${val} · Goal ${t.goal}`;
      out.classList.toggle("matched", ok);
      row.replaceChildren(
        ...bits.map((b, i) =>
          E("button", {
            class: "cs-tile" + (b ? " cs-hit" : ""),
            "aria-pressed": String(!!b),
            onclick: () => { bits[i] ^= 1; paint(); },
          }, [E("small", { text: labels[i] }), E("strong", { text: String(b) })]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Spot-on floating-point match (${t.goal})! Scientific notation in base 2.`
        : `Flip Sign, Exponent (bias 1), and Mantissa bits to build ${t.goal}.`;
    }
    stage.append(E("h2", { text: `Build ${t.goal} in 5-bit floating point` }), lineSvg, row, out);
    solution(`Bits ${t.bits.join("")} → ${t.goal}\nFormula: (−1)^s × (1 + f₁/2 + f₂/4) × 2^(e − 1).\nIEEE-754 trades uniform spacing for huge dynamic range.`);
    paint(true);
  });

  // 2e. Diffie-Hellman Paint Mixing & Modular Key Exchange (internet)
  add("internet", "Diffie-Hellman secret paint mixing", "hs", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const DH_PARAMS = [
      { p: 23, g: 5, a: 6 },
      { p: 23, g: 5, a: 4 },
      { p: 23, g: 5, a: 3 },
      { p: 19, g: 2, a: 5 },
      { p: 19, g: 2, a: 7 },
      { p: 29, g: 2, a: 6 },
      { p: 31, g: 3, a: 4 },
      { p: 17, g: 3, a: 5 },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_dh",
          count: 50,
          makeExercise: (i) => {
            const dh = DH_PARAMS[i === 0 ? 0 : i % DH_PARAMS.length];
            return { ...dh, variant: i, key: `${i}:${dh.p}:${dh.g}:${dh.a}` };
          },
        })
      : null;
    const { p, g, a } = ex || DH_PARAMS[round % DH_PARAMS.length];
    const modPow = (base, exp, mod) => { let r = 1; for (let i = 0; i < exp; i++) r = (r * base) % mod; return r; };
    const A = modPow(g, a, p);
    const bobSecrets = [
      { b: 2, color: "#10b981", label: "Mint (b=2)" },
      { b: 3, color: "#3b82f6", label: "Cobalt (b=3)" },
      { b: 5, color: "#a855f7", label: "Violet (b=5)" },
    ];
    let bChoice = bobSecrets[round % bobSecrets.length].b;
    let pickedS = null;
    let won = false;

    const beakers = compactSvg("Alice and Bob mixing paint beakers while Eve watches", "0 0 540 88", "min(11dvh,68px)");
    const cards = E("output", { class: "lab-output", style: "padding:4px 10px;font-size:13px" });
    const secretRow = E("div", { class: "cs-mini-row", style: "align-items:center" });
    const guessRow = E("div", { class: "cs-nodes", style: "grid-template-columns:repeat(4,minmax(0,1fr))" });

    function buildCandidates(Bv, S) {
      const addTrap = (A + Bv) % p;
      const mulTrap = (A * Bv) % p;
      const set = new Set([S]);
      for (const c of [addTrap, mulTrap, (S + 3) % p, (S + 7) % p, (S + 11) % p]) {
        if (set.size < 4) set.add(c);
      }
      return [...set].sort((x, y) => x - y);
    }

    function drawInteractiveBox(x, y, w, h, label, onClick) {
      const hit = shape(beakers, "rect", {
        x, y, width: w, height: h, rx: 10, fill: "transparent", style: "cursor:pointer",
        role: "button", tabindex: "0", "aria-label": label,
      });
      hit.onclick = onClick;
      hit.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); }
      };
    }

    function paint(silent) {
      const bobObj = bobSecrets.find((item) => item.b === bChoice) || bobSecrets[0];
      const Bv = modPow(g, bChoice, p);
      const S = modPow(A, bChoice, p);
      const addTrap = (A + Bv) % p;
      const mulTrap = (A * Bv) % p;

      beakers.replaceChildren();
      const drawBeaker = (cx, cy, liquidColor, labelTxt) => {
        shape(beakers, "rect", { x: cx - 52, y: cy - 20, width: 104, height: 42, rx: 8, fill: "#ffffff", stroke: "#475569", "stroke-width": 2.5 });
        shape(beakers, "rect", { x: cx - 48, y: cy - 3, width: 96, height: 22, rx: 5, fill: liquidColor });
        shape(beakers, "text", { x: cx, y: cy + 35, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, labelTxt);
      };

      drawBeaker(76, 36, won ? "#78350f" : "#fb923c", won ? `🦊 Shared (S=${S})` : `🦊 Orange (A=${A})`);
      drawBeaker(464, 36, won ? "#78350f" : bobObj.color, won ? `🦉 Shared (S=${S})` : `🦉 Mix (B=${Bv})`);
      shape(beakers, "line", { x1: 132, y1: 36, x2: 408, y2: 36, stroke: "#0284c7", "stroke-width": 4 });
      shape(beakers, "rect", { x: 200, y: 10, width: 140, height: 46, rx: 12, fill: "#f1f5f9", stroke: "#64748b", "stroke-width": 2 });
      shape(beakers, "text", { x: 270, y: 29, "text-anchor": "middle", "font-size": 14 }, "👀");
      shape(beakers, "text", { x: 270, y: 46, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#334155" }, `Eve sees ${A} & ${Bv}`);

      drawInteractiveBox(12, 12, 128, 72, "Inspect Alice beaker", () => {
        B.sfx?.pop();
        feedback.textContent = `🦊 Alice mixed g=${g} with secret a=${a} → sent A=${A}. Now she computes B^a mod ${p}.`;
      });
      drawInteractiveBox(200, 10, 140, 46, "Test Eve wiretapper", () => {
        B.sfx?.boing();
        feedback.textContent = `👀 Eve sees g=${g}, p=${p}, A=${A}, B=${Bv}, but reversing 5^a ≡ ${A} (mod ${p}) is the hard Discrete Log problem!`;
      });
      drawInteractiveBox(400, 12, 128, 72, "Inspect Bob beaker", () => {
        B.sfx?.pop();
        feedback.textContent = `🦉 Bob mixed g=${g} with your secret b=${bChoice} → sent B=${Bv}. Raise A=${A} to power ${bChoice} mod ${p}!`;
      });

      cards.textContent = `🦊 Alice (a=${a}) sends A=${A} · 👀 Eve sees A=${A}, B=${Bv} (stuck!) · 🦉 Bob (b=${bChoice}) sends B=${Bv}`;

      secretRow.replaceChildren(
        E("span", { text: "🦉 Bob’s secret:", style: "font-weight:700;font-size:13px" }),
        ...bobSecrets.map((item) =>
          E("button", {
            class: item.b === bChoice ? "primary" : "",
            "aria-pressed": String(item.b === bChoice),
            text: item.label,
            onclick: () => {
              bChoice = item.b;
              pickedS = null;
              won = false;
              B.sfx?.pop();
              paint(true);
            },
          }),
        ),
      );

      const candidates = buildCandidates(Bv, S);
      guessRow.replaceChildren(
        ...candidates.map((val) => {
          const isPicked = pickedS === val;
          const cls = "cs-tile" + (isPicked ? (val === S ? " cs-hit" : " try-again") : "");
          return E("button", {
            class: cls,
            style: "min-height:46px;padding:4px 6px;gap:2px",
            "data-secret": String(val),
            onclick: () => {
              pickedS = val;
              if (val === S) {
                won = true;
                paint(true);
                B.sfx?.win();
                markSolved?.(round);
                feedback.textContent = `★ Shared secret S = ${S} unlocked! Both A^${bChoice} and B^${a} equal ${S} (mod ${p}), while Eve cannot un-mix paint.`;
              } else {
                won = false;
                paint(true);
                B.sfx?.boing();
                if (val === addTrap) {
                  feedback.textContent = `Not ${val}! That’s A + B mod ${p} — Eve can add public mixes too! Raise A^${bChoice} mod ${p} instead.`;
                } else if (val === mulTrap) {
                  feedback.textContent = `Not ${val}! That’s A × B mod ${p} — Eve sees A and B on the wire! Use exponentiation A^${bChoice} mod ${p}.`;
                } else {
                  feedback.textContent = `Not ${val}! Mix Bob’s secret power b=${bChoice} into Alice’s A=${A}: compute ${A}^${bChoice} mod ${p}.`;
                }
              }
            },
          }, [E("small", { text: "S =" }), E("strong", { text: String(val) })]);
        }),
      );

      solution(`A = ${g}^${a} mod ${p} = ${A}; B = ${g}^${bChoice} mod ${p} = ${Bv}\nShared secret S = ${A}^${bChoice} mod ${p} = ${S} (Discrete Log hides a, b).`);
      if (!silent && !won) {
        feedback.textContent = `Pick Bob’s secret b, then tap the shared secret S = A^b mod ${p} (Eve can’t deduce it from A + B or A × B)!`;
      }
    }

    stage.append(
      E("h2", { text: `Pick Bob’s secret & find S = A^b mod ${p} (g=${g})` }),
      beakers,
      cards,
      secretRow,
      guessRow,
    );
    paint(false);
  });

  // 2f. Huffman Coding: Merge the Two Lightest Piles (algorithms)
  add("algorithms", "Huffman tree: merge the lightest piles", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_huffman",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { startPiles: [["A", 5], ["B", 2], ["C", 1], ["D", 4]], key: "0" };
            if (i === 1) return { startPiles: [["A", 6], ["B", 3], ["C", 2], ["D", 1]], key: "1" };
            const w1 = 1 + (i % 4);
            const w2 = w1 + 1 + ((i * 2) % 3);
            const w3 = w2 + 1 + ((i * 3) % 4);
            const w4 = w3 + 1 + (i % 5);
            const p = [["A", w4], ["B", w2], ["C", w1], ["D", w3]];
            return { startPiles: p, variant: i, key: `${i}:${w1},${w2},${w3},${w4}` };
          },
        })
      : null;
    const startPiles = ex?.startPiles || [["A", 5], ["B", 2], ["C", 1], ["D", 4]];
    let piles = startPiles.map(([name, w]) => ({ name, w }));
    let picked = [], cost = 0, merges = [];
    const huffSvg = compactSvg("Huffman merge progress bars", "0 0 540 68", "min(9dvh,64px)");
    const tray = E("div", { class: "cs-nodes" });
    const readout = E("output", { class: "lab-output" });
    const optPiles = startPiles.map(([, w]) => w);
    let optCost = 0;
    while (optPiles.length > 1) {
      optPiles.sort((x, y) => x - y);
      const m = optPiles.shift() + optPiles.shift();
      optCost += m;
      optPiles.push(m);
    }
    function paint(silent) {
      const done = piles.length === 1;
      const ok = done && cost === optCost;
      huffSvg.replaceChildren();
      const maxW = Math.max(10, ...piles.map((p) => p.w));
      piles.forEach((p, idx) => {
        const bw = Math.min(115, Math.floor(480 / piles.length) - 10);
        const x = 30 + idx * (bw + 12);
        const h = Math.max(14, Math.round((p.w / maxW) * 40));
        shape(huffSvg, "rect", { x, y: 50 - h, width: bw, height: h, rx: 6, fill: picked.includes(idx) ? "#fde68a" : "#bae6fd", stroke: picked.includes(idx) ? "#d97706" : "#0284c7", "stroke-width": 2 });
        shape(huffSvg, "text", { x: x + bw / 2, y: 63, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, `${p.name.slice(0, 8)}:${p.w}`);
      });

      readout.textContent = done
        ? `Total weighted bits = ${cost} (Optimal = ${optCost})`
        : `Merged bit cost so far: ${cost} · Pick the 2 lightest piles`;
      readout.classList.toggle("matched", ok);
      tray.replaceChildren(
        ...piles.map((p, i) =>
          E("button", {
            class: "cs-tile" + (picked.includes(i) ? " cs-hit" : ""),
            disabled: done,
            onclick: () => {
              if (picked.includes(i)) picked = picked.filter((x) => x !== i);
              else picked.push(i);
              if (picked.length === 2) {
                const [i1, i2] = picked.sort((a, b) => a - b);
                const a = piles[i1], b = piles[i2];
                const merged = { name: `(${a.name}+${b.name})`, w: a.w + b.w };
                cost += merged.w;
                merges.push(`${a.name}:${a.w} + ${b.name}:${b.w} = ${merged.w}`);
                piles = piles.filter((_, k) => k !== i1 && k !== i2).concat(merged);
                picked = [];
              }
              paint();
            },
          }, [E("strong", { text: p.name }), E("small", { text: "weight " + p.w })]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (done) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? "★ Optimal prefix-free Huffman code! Always merging the two smallest weights minimizes expected code length."
        : done
          ? `Cost ${cost} > optimal ${optCost}. Restart and always merge the two lightest piles!`
          : "Tap two piles to merge them into one branch.";
    }
    const reset = E("button", { text: "↺ Reset piles", onclick: () => { piles = startPiles.map(([n, w]) => ({ name: n, w })); picked = []; cost = 0; merges = []; paint(); } });
    stage.append(E("h2", { text: "Merge two piles at a time to build the shortest code" }), huffSvg, tray, readout, reset);
    solution(`Merge the two lightest piles.\nMin cost = ${optCost} (avg ${(optCost / startPiles.reduce((s, [, w]) => s + w, 0)).toFixed(2)} b/sym, prefix-free optimal).`);
    paint(true);
  });

  // 2g. Shannon Entropy & Optimal Yes/No Split (computation)
  add("computation", "Shannon entropy: best 50/50 split", "hs", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const SETS = [
      { items: [["🌞", 4], ["🌧️", 2], ["❄️", 1], ["🌈", 1]], best: "🌞 vs {🌧️,❄️,🌈}" },
      { items: [["🐱", 8], ["🐶", 4], ["🦊", 2], ["🦉", 2]], best: "🐱 vs {🐶,🦊,🦉}" },
      { items: [["🍎", 6], ["🍐", 3], ["🍊", 2], ["🍋", 1]], best: "🍎 vs {🍐,🍊,🍋}" },
      { items: [["🚀", 10], ["🛰️", 5], ["🛸", 3], ["🌟", 2]], best: "🚀 vs {🛰️,🛸,🌟}" },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_entropy",
          count: 50,
          makeExercise: (i) => {
            const s = SETS[i === 0 ? 0 : i % SETS.length];
            const scale = 1 + Math.floor(i / SETS.length);
            return {
              items: s.items.map(([ic, w]) => [ic, w * scale]),
              best: s.best,
              variant: i,
              key: `${i}:${s.best}:${scale}`,
            };
          },
        })
      : null;
    const s = ex || SETS[round % SETS.length];
    const total = s.items.reduce((a, [, w]) => a + w, 0);
    const H = -s.items.reduce((a, [, w]) => a + (w / total) * Math.log2(w / total), 0);
    const choices = shuffle([
      { label: s.best, left: s.items[0][1], right: total - s.items[0][1], ok: true },
      { label: `{${s.items[0][0]},${s.items[1][0]}} vs {${s.items[2][0]},${s.items[3][0]}}`, left: s.items[0][1] + s.items[1][1], right: s.items[2][1] + s.items[3][1], ok: false },
      { label: `${s.items[3][0]} vs rest`, left: s.items[3][1], right: total - s.items[3][1], ok: false },
    ]);
    let pick = -1;
    const scaleSvg = compactSvg("Probability balance scale for yes/no split", "0 0 540 105", "min(15dvh,102px)");
    const tray = E("div", { class: "cs-nodes" });
    function paint(silent) {
      scaleSvg.replaceChildren();
      const sel = pick >= 0 ? choices[pick] : { left: s.items[0][1], right: total - s.items[0][1] };
      const diff = (sel.right - sel.left) / total;
      const tilt = pick < 0 ? 0 : diff * 26;
      const infoGain = pick < 0 ? 0 : -(sel.left / total) * Math.log2(sel.left / total) - (sel.right / total) * Math.log2(sel.right / total);
      shape(scaleSvg, "polygon", { points: "185,95 200,62 215,95", fill: "#64748b" });
      shape(scaleSvg, "line", { x1: 85, y1: 62 - tilt, x2: 315, y2: 62 + tilt, stroke: "#334155", "stroke-width": 5, "stroke-linecap": "round" });
      shape(scaleSvg, "rect", { x: 45, y: 36 - tilt, width: 80, height: 24, rx: 8, fill: "#fde9c6", stroke: "#d97706", "stroke-width": 2 });
      shape(scaleSvg, "rect", { x: 275, y: 36 + tilt, width: 80, height: 24, rx: 8, fill: "#d9effd", stroke: "#0284c7", "stroke-width": 2 });
      shape(scaleSvg, "text", { x: 85, y: 52 - tilt, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, pick < 0 ? "Yes ?" : `${Math.round((100 * sel.left) / total)}%`);
      shape(scaleSvg, "text", { x: 315, y: 52 + tilt, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, pick < 0 ? "No ?" : `${Math.round((100 * sel.right) / total)}%`);
      shape(scaleSvg, "rect", { x: 385, y: 20, width: 130, height: 22, rx: 11, fill: "#e2e8f0" });
      shape(scaleSvg, "rect", { x: 385, y: 20, width: Math.round(130 * infoGain), height: 22, rx: 11, fill: infoGain > 0.99 ? "#16a34a" : "#f59e0b" });
      shape(scaleSvg, "text", { x: 450, y: 62, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, `Gain: ${infoGain.toFixed(2)} / 1.00 bit`);

      tray.replaceChildren(
        ...choices.map((c, i) =>
          E("button", {
            class: "cs-tile" + (pick === i ? (c.ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = i; paint(); },
          }, [
            E("strong", { text: c.label }),
            E("small", { text: `Yes ${c.left}/${total} · No ${c.right}/${total}` }),
          ]),
        ),
      );
      const chosen = pick >= 0 ? choices[pick] : null;
      if (!silent) {
        if (chosen?.ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = chosen?.ok
        ? `★ Exact 50% / 50% split gains 1 full bit of information! Entropy H = ${H.toFixed(2)} bits.`
        : chosen
          ? "Uneven splits tip the scale and gain less than 1 bit! Look for a balanced 50/50 split."
          : `Weights: ${s.items.map(([ic, w]) => `${ic}×${w}`).join(" ")}. Which yes/no question balances 50/50?`;
    }
    stage.append(E("h2", { text: "Pick the first yes/no question that splits probability 50/50" }), scaleSvg, tray);
    solution(`${s.best} (50% / 50%)\nShannon entropy H(X) = −∑ pᵢ log₂ pᵢ = ${H.toFixed(2)} bits — the lower bound on average yes/no questions.`);
    paint(true);
  });

  // =========================================================================
  // 3. ALGORITHMS, DISTRIBUTED SYSTEMS, OS, DB, WEB & THEORY
  // =========================================================================

  // 3a. Minimum Spanning Tree — Kruskal's Algorithm (algorithms)
  add("algorithms", "Minimum spanning tree (Kruskal)", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const coords = [[80, 140], [220, 50], [220, 220], [380, 50], [460, 140]];
    const baseTopology = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4], [2, 4]];
    const ex = exercises
      ? exercises({
          seed: "cs_kruskal",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { weights: [2, 4, 3, 5, 1, 2, 6], key: "0" };
            if (i === 1) return { weights: [1, 5, 2, 4, 3, 2, 7], key: "1" };
            const weights = baseTopology.map((_, k) => 1 + ((i * 3 + k * 5) % 9));
            return { weights, variant: i, key: `${i}:${weights.join(",")}` };
          },
        })
      : null;
    const wArr = ex?.weights || [2, 4, 3, 5, 1, 2, 6];
    const edges = baseTopology.map(([u, v], i) => [u, v, wArr[i]]);
    const kruskal = () => {
      const p = [0, 1, 2, 3, 4];
      const find = (x) => (p[x] === x ? x : (p[x] = find(p[x])));
      const picked = [];
      for (const e of edges.map((e, i) => [...e, i]).sort((a, b) => a[2] - b[2])) {
        const ra = find(e[0]), rb = find(e[1]);
        if (ra !== rb) { p[ra] = rb; picked.push(e); }
      }
      return picked;
    };
    const opt = kruskal();
    const optWeight = opt.reduce((s, e) => s + e[2], 0);
    const chosen = new Set();
    const board = svg("Minimum spanning tree island graph");
    board.setAttribute("viewBox", "0 0 540 265");
    board.classList.add("road-map");
    function paint(silent) {
      board.replaceChildren();
      const parent = [0, 1, 2, 3, 4];
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      let hasCycle = false, total = 0;
      for (const i of chosen) {
        const [u, v, w] = edges[i];
        total += w;
        const ru = find(u), rv = find(v);
        if (ru === rv) hasCycle = true;
        else parent[ru] = rv;
      }
      const connected = new Set([0, 1, 2, 3, 4].map(find)).size === 1;
      const ok = connected && !hasCycle && total === optWeight;
      edges.forEach(([u, v, w], i) => {
        const [x1, y1] = coords[u], [x2, y2] = coords[v];
        const on = chosen.has(i);
        const g = shape(board, "g", { role: "button", tabindex: 0, "aria-label": `Bridge ${u}-${v} weight ${w}` });
        g.onclick = () => { chosen.has(i) ? chosen.delete(i) : chosen.add(i); paint(); };
        shape(g, "line", { x1, y1, x2, y2, stroke: on ? "#236b57" : "#c7d4cc", "stroke-width": on ? 8 : 5 });
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        shape(g, "circle", { cx: mx, cy: my, r: 15, fill: on ? "#f5cb61" : "#fff", stroke: "#236b57", "stroke-width": 2 });
        shape(g, "text", { x: mx, y: my + 5, "text-anchor": "middle", "font-size": 15, "font-weight": "bold", fill: "#1e293b" }, w);
      });
      const colors = ["#ef8d7d", "#89c9ab", "#8bb8dd", "#d4a2d1", "#f2c560"];
      coords.forEach(([x, y], i) => {
        shape(board, "circle", { cx: x, cy: y, r: 18, fill: colors[find(i)], stroke: "#223d3a", "stroke-width": 3 });
        shape(board, "text", { x, y: y + 6, "text-anchor": "middle", "font-size": 16, "font-weight": "bold", fill: "#1e293b" }, String.fromCharCode(65 + i));
      });
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (hasCycle) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Minimum spanning tree built (cost ${total})! Kruskal’s cut property guarantees global optimality.`
        : hasCycle
          ? "That bridge closes a loop (cycle)! Tap a loop bridge to remove it."
          : `Bridges cost ${total}. Connect all 5 islands using the cheapest cycle-free bridges (goal ${optWeight}).`;
    }
    stage.append(E("h2", { text: "Tap bridges to connect all 5 islands at minimum cost" }), board);
    solution(`Pick bridges: ${opt.map((e) => `${String.fromCharCode(65 + e[0])}–${String.fromCharCode(65 + e[1])}(${e[2]})`).join(", ")}\nTotal MST weight = ${optWeight}.\nKruskal’s algorithm runs in O(E log E) with Union-Find.`);
    paint(true);
  });

  // 3b. Dynamic Programming Coin Change (algorithms)
  add("algorithms", "Dynamic programming: beat greedy coins", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const CASES = [
      { coins: [1, 3, 4], target: 6 },
      { coins: [1, 4, 5], target: 8 },
      { coins: [1, 3, 5], target: 6 },
      { coins: [1, 5, 6], target: 10 },
      { coins: [1, 4, 7], target: 8 },
      { coins: [1, 6, 9], target: 12 },
      { coins: [1, 3, 4], target: 9 },
      { coins: [1, 5, 8], target: 10 },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_dp_coins",
          count: 50,
          makeExercise: (i) => {
            const c = CASES[i === 0 ? 0 : i % CASES.length];
            const mult = i < CASES.length ? 1 : 1 + Math.floor(i / CASES.length);
            return { coins: c.coins.map((v) => v * mult), target: c.target * mult, variant: i, key: `${i}:${c.target * mult}` };
          },
        })
      : null;
    const coins = ex?.coins || [1, 3, 4];
    const target = ex?.target || 6;
    const dp = Array(target + 1).fill(Infinity);
    dp[0] = 0;
    for (let x = 1; x <= target; x++)
      for (const c of coins) if (x >= c) dp[x] = Math.min(dp[x], dp[x - c] + 1);
    let bag = [];
    const dpSvg = compactSvg("DP target meter", "0 0 540 52", "min(8dvh,50px)");
    const tray = E("div", { class: "choices" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const sum = bag.reduce((a, b) => a + b, 0);
      const ok = sum === target && bag.length === dp[target];
      dpSvg.replaceChildren();
      shape(dpSvg, "rect", { x: 40, y: 14, width: 460, height: 24, rx: 12, fill: "#e2e8f0" });
      shape(dpSvg, "rect", { x: 40, y: 14, width: Math.min(460, Math.round((sum / target) * 460)), height: 24, rx: 12, fill: ok ? "#16a34a" : sum > target ? "#dc2626" : "#0284c7" });
      shape(dpSvg, "text", { x: 270, y: 30, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: sum > target * 0.45 ? "#fff" : "#1e293b" }, `${sum} / ${target} (${bag.length} coins vs optimal ${dp[target]})`);

      out.textContent = `Sum = ${sum} / ${target} · Coins used: ${bag.length} [${bag.join(" + ") || "none"}]`;
      out.classList.toggle("matched", ok);
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (sum > target) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Optimal ${dp[target]} coins! Greedy picks ${coins[2]} first and needs more coins, while DP finds ${dp[target]}.`
        : sum > target
          ? "Over target! Tap Reset and try a smarter combination."
          : sum === target
            ? `You made ${target} in ${bag.length} coins — can you beat greedy in just ${dp[target]} coins?`
            : `Tap coins [${coins.join(", ")}] to make ${target} in the fewest coins.`;
    }
    coins.forEach((c) => tray.append(E("button", { text: `💰 +${c}`, onclick: () => { bag.push(c); paint(); } })));
    tray.append(E("button", { text: "↺ Reset", onclick: () => { bag = []; paint(); } }));
    stage.append(E("h2", { text: `Make ${target} with the fewest coins from {${coins.join(", ")}}` }), dpSvg, tray, out);
    solution(`Use ${dp[target]} coins (e.g. ${coins[1]}s) to reach ${target}.\nDP table dp[0..${target}] optimal min = ${dp[target]}.\nGreedy takes ${coins[2]} first and misses the shorter optimal split!`);
    paint(true);
  });

  // 3c. Bloom Filter Hash Probes (algorithms)
  add("algorithms", "Bloom filter: hash bit probes", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_bloom",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { h1: [1, 4], h2: [3, 6], qName: "🦉 Owl", qh: [1, 6], present: "maybe", key: "0" };
            if (i === 1) return { h1: [1, 4], h2: [3, 6], qName: "🐸 Frog", qh: [2, 4], present: "no", key: "1" };
            const a1 = i % 4, a2 = (a1 + 3) % 8;
            const b1 = (i + 2) % 4 + 4 > 7 ? (i + 2) % 8 : ((i + 2) % 4) + 2;
            const b2 = (b1 + 3) % 8;
            const litSet = new Set([a1, a2, b1, b2]);
            const qA = i % 8, qB = (i * 3 + 1) % 8;
            const qh = qA === qB ? [qA, (qA + 1) % 8] : [qA, qB];
            const present = qh.every((b) => litSet.has(b)) ? "maybe" : "no";
            return { h1: [a1, a2], h2: [b1, b2], qName: present === "maybe" ? "🦉 Owl" : "🐸 Frog", qh, present, variant: i, key: `${i}:${qh.join(",")}:${present}` };
          },
        })
      : null;
    const c = ex || { h1: [1, 4], h2: [3, 6], qName: "🦉 Owl", qh: [1, 6], present: "maybe" };
    const items = [
      { name: "🐱 Cat", h: c.h1, color: "#0284c7" },
      { name: "🦊 Fox", h: c.h2, color: "#ea580c" },
    ];
    const query = { name: c.qName, h: c.qh, present: c.present };
    const bits = Array(8).fill(0);
    items.forEach((it) => it.h.forEach((i) => (bits[i] = 1)));
    let choice = "";
    const laserSvg = compactSvg("Hash probes firing at 8-bit Bloom array", "0 0 540 100", "min(14dvh,96px)");
    items.forEach((it, idx) => {
      const sx = idx === 0 ? 115 : 425;
      shape(laserSvg, "text", { x: sx, y: 18, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: it.color }, `${it.name} {${it.h.join(",")}}`);
      it.h.forEach((bi) => {
        shape(laserSvg, "line", { x1: sx, y1: 24, x2: 52 + bi * 62, y2: 58, stroke: it.color, "stroke-width": 2, opacity: 0.7 });
      });
    });
    shape(laserSvg, "text", { x: 270, y: 18, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: "#7c3aed" }, `Query: ${query.name} → {${query.h.join(",")}}`);
    query.h.forEach((bi) => {
      shape(laserSvg, "line", { x1: 270, y1: 24, x2: 52 + bi * 62, y2: 58, stroke: "#7c3aed", "stroke-width": 2.8, "stroke-dasharray": "5 3" });
    });
    bits.forEach((b, i) => {
      const hit = query.h.includes(i);
      shape(laserSvg, "rect", { x: 28 + i * 62, y: 58, width: 48, height: 34, rx: 8, fill: b ? "#bbf7d0" : "#f1f5f9", stroke: hit ? "#7c3aed" : "#64748b", "stroke-width": hit ? 3 : 1.5 });
      shape(laserSvg, "text", { x: 52 + i * 62, y: 80, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: "#1e293b" }, `b${i}:${b}`);
    });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const ok = choice === query.present;
      btns.replaceChildren(
        ...[
          ["no", "Definitely NOT in set"],
          ["maybe", "Possibly in set (or false positive)"],
        ].map(([val, label]) =>
          E("button", {
            text: label,
            "aria-pressed": String(choice === val),
            onclick: () => { choice = val; paint(); },
          }),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? query.present === "maybe"
          ? `★ False positive! Both bits ${query.h.join(" and ")} were lit by Cat & Fox — Bloom filters never have false negatives.`
          : "★ Definitely absent! At least one probed bit is 0, so the item was never inserted."
        : choice
          ? `Follow the purple dashed lasers to bits ${query.h.join(" and ")}!`
          : `Inserted Cat {${c.h1.join(",")}} & Fox {${c.h2.join(",")}}. Watch where ${query.name}’s laser probes land.`;
    }
    stage.append(E("h2", { text: `Check Bloom filter for ${query.name} (hashes ${query.h.join(", ")})` }), laserSvg, btns);
    solution(`${query.present === "maybe" ? "Possibly in set (false positive)" : "Definitely NOT in set"}\nBits at ${query.h.join(", ")} are [${query.h.map((i) => bits[i]).join(", ")}].\nSpace-efficient membership: 0 false negatives, false positive rate ≈ (1 − e^(−kn/m))^k.`);
    paint(true);
  });

  // 3d. Vector Clocks & Concurrency (distributed)
  add("distributed", "Vector clocks: spot concurrent events", "ms", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const SCENARIOS = [
      {
        events: [
          { id: "e1", who: "🦊 Fox", lane: 0, x: 110, vc: [1, 0] },
          { id: "e2", who: "🦊 Fox", lane: 0, x: 340, vc: [2, 0] },
          { id: "e3", who: "🦉 Owl", lane: 1, x: 140, vc: [0, 1] },
          { id: "e4", who: "🦉 Owl (after e1)", lane: 1, x: 370, vc: [1, 2], from: 0 },
        ],
        pair: ["e2", "e4"],
      },
      {
        events: [
          { id: "e1", who: "🦊 Fox", lane: 0, x: 110, vc: [1, 0] },
          { id: "e2", who: "🦉 Owl", lane: 1, x: 110, vc: [0, 1] },
          { id: "e3", who: "🦊 Fox (after e2)", lane: 0, x: 360, vc: [2, 1], from: 1 },
          { id: "e4", who: "🦉 Owl", lane: 1, x: 360, vc: [0, 2] },
        ],
        pair: ["e3", "e4"],
      },
      {
        events: [
          { id: "e1", who: "🦊 Fox", lane: 0, x: 110, vc: [1, 0] },
          { id: "e2", who: "🦊 Fox", lane: 0, x: 240, vc: [2, 0] },
          { id: "e3", who: "🦉 Owl", lane: 1, x: 140, vc: [0, 1] },
          { id: "e4", who: "🦊 Fox (after e3)", lane: 0, x: 380, vc: [3, 1], from: 2 },
        ],
        pair: ["e2", "e3"],
      },
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_vc",
          count: 50,
          makeExercise: (i) => {
            const sc = SCENARIOS[i === 0 ? 0 : i % SCENARIOS.length];
            const k = i < 3 ? 0 : 1 + Math.floor(i / 3);
            return {
              events: sc.events.map((ev) => ({ ...ev, vc: [ev.vc[0] + (ev.vc[0] ? k : 0), ev.vc[1] + (ev.vc[1] ? k : 0)] })),
              pair: sc.pair,
              variant: i,
              key: `${i}:${sc.pair.join("-")}:${k}`,
            };
          },
        })
      : null;
    const sc = ex || SCENARIOS[round % SCENARIOS.length];
    let picked = [];
    const leq = (a, b) => a[0] <= b[0] && a[1] <= b[1];
    const concurrent = (a, b) => !leq(a, b) && !leq(b, a);
    const spacetime = compactSvg("Lamport spacetime diagram with Fox and Owl timelines", "0 0 540 102", "min(15dvh,100px)");
    const tray = E("div", { class: "cs-nodes" });
    function paint(silent) {
      let ok = false;
      if (picked.length === 2) {
        const [u, v] = picked.map((i) => sc.events[i]);
        ok = concurrent(u.vc, v.vc);
      }
      spacetime.replaceChildren();
      shape(spacetime, "text", { x: 26, y: 34, "font-size": 15, fill: "var(--ink)" }, "🦊");
      shape(spacetime, "line", { x1: 58, y1: 30, x2: 500, y2: 30, stroke: "#cbd5e1", "stroke-width": 3 });
      shape(spacetime, "text", { x: 26, y: 80, "font-size": 15, fill: "var(--ink)" }, "🦉");
      shape(spacetime, "line", { x1: 58, y1: 76, x2: 500, y2: 76, stroke: "#cbd5e1", "stroke-width": 3 });
      sc.events.forEach((ev) => {
        if (ev.from !== undefined) {
          const src = sc.events[ev.from];
          shape(spacetime, "line", { x1: src.x, y1: src.lane ? 76 : 30, x2: ev.x, y2: ev.lane ? 76 : 30, stroke: "#0284c7", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
        }
      });
      if (picked.length === 2) {
        const [u, v] = picked.map((i) => sc.events[i]);
        shape(spacetime, "line", { x1: u.x, y1: u.lane ? 76 : 30, x2: v.x, y2: v.lane ? 76 : 30, stroke: ok ? "#16a34a" : "#dc2626", "stroke-width": 3 });
      }
      sc.events.forEach((ev, i) => {
        const y = ev.lane ? 76 : 30;
        const active = picked.includes(i);
        shape(spacetime, "circle", { cx: ev.x, cy: y, r: 12, fill: active ? (ok ? "#bbf7d0" : "#fde68a") : "#fff", stroke: active ? "#0f766e" : "#475569", "stroke-width": 2.5 });
        shape(spacetime, "text", { x: ev.x, y: y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e293b" }, ev.id);
        shape(spacetime, "text", { x: ev.x + 18, y: y + 4, "font-size": 11, fill: "var(--ink,#334155)" }, `[${ev.vc}]`);
      });

      tray.replaceChildren(
        ...sc.events.map((ev, i) =>
          E("button", {
            class: "cs-tile" + (picked.includes(i) ? " cs-hit" : ""),
            onclick: () => {
              if (picked.includes(i)) picked = picked.filter((x) => x !== i);
              else picked = picked.length === 2 ? [i] : [...picked, i];
              paint();
            },
          }, [E("small", { text: ev.who }), E("strong", { text: `${ev.id}: [${ev.vc}]` })]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (picked.length === 2) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? "★ Concurrent pair! Neither vector is ≤ the other in every coordinate (V(a) ∥ V(b))."
        : picked.length === 2
          ? "One of those causally happened before the other (every entry is ≤). Pick an incomparable pair!"
          : "Tap two events that happened concurrently (neither caused the other).";
    }
    stage.append(E("h2", { text: "Tap two concurrent events using their vector clocks" }), spacetime, tray);
    solution(`Pick ${sc.pair.join(" and ")}\nLamport/Mattern/Fidge theorem: a → b iff V(a) < V(b); events are concurrent iff neither dominates component-wise.`);
    paint(true);
  });

  // 3e. Byzantine Fault Tolerance 3f+1 Quorum (distributed)
  add("distributed", "Byzantine quorum: survive traitors", "phd", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_bft",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { f: 1, key: "1:0" };
            const f = 1 + (i % 2);
            return { f, variant: i, key: `${i}:${f}` };
          },
        })
      : null;
    const f = ex?.f || 1;
    const n = 3 * f + 1;
    const needed = 2 * f + 1;
    const votes = Array(n).fill(false);
    const ring = compactSvg("Byzantine node ring showing quorum intersection", "0 0 540 105", "min(14dvh,96px)");
    const tray = E("div", { class: "cs-bit-row" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const count = votes.filter(Boolean).length;
      const ok = count === needed;
      const minOverlap = Math.max(0, 2 * count - n);
      ring.replaceChildren();
      for (let i = 0; i < n; i++) {
        const cx = 42 + i * (n === 4 ? 66 : 40);
        const on = votes[i];
        const traitor = i >= n - f;
        shape(ring, "circle", { cx, cy: 52, r: n === 4 ? 22 : 16, fill: on ? "#bbf7d0" : "#f1f5f9", stroke: traitor ? "#dc2626" : on ? "#15803d" : "#64748b", "stroke-width": 2.5 });
        shape(ring, "text", { x: cx, y: 56, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, `N${i + 1}`);
        if (traitor) shape(ring, "text", { x: cx, y: 20, "text-anchor": "middle", "font-size": 10, fill: "#dc2626" }, "traitor");
      }
      shape(ring, "rect", { x: 330, y: 18, width: 195, height: 68, rx: 12, fill: ok ? "#dcfce7" : "#f8fafc", stroke: "#cbd5e1", "stroke-width": 1.5 });
      shape(ring, "text", { x: 427, y: 44, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, `Overlap A ∩ B ≥ ${minOverlap}`);
      shape(ring, "text", { x: 427, y: 66, "text-anchor": "middle", "font-size": 11.5, fill: minOverlap > f ? "#15803d" : "#b91c1c" }, `Up to ${f} traitors → need ≥ ${f + 1}`);

      out.textContent = `Quorum = ${count} / ${n} · Worst-case overlap = ${minOverlap} (need ≥ ${f + 1} honest overlap)`;
      out.classList.toggle("matched", ok);
      tray.replaceChildren(
        ...votes.map((on, i) =>
          E("button", {
            class: "cs-tile" + (on ? " cs-hit" : ""),
            "aria-pressed": String(on),
            onclick: () => { votes[i] = !votes[i]; paint(); },
          }, [E("small", { text: "Node " + (i + 1) }), E("strong", { text: on ? "🗳️" : "⬜" })]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Safe BFT quorum of ${needed}! Any two quorums share ≥ ${f + 1} nodes, so ≥ 1 honest node always witnesses both.`
        : `With n = ${n} and f = ${f} traitors, pick the smallest safe quorum size (2f + 1).`;
    }
    stage.append(E("h2", { text: `Pick the smallest safe quorum for n = ${n} nodes (f = ${f} Byzantine)` }), ring, tray, out);
    solution(`Select ${needed} nodes (= 2f + 1)\nOverlap ≥ f+1 among 3f+1 nodes ensures ≥1 honest witness (PBFT).`);
    paint(true);
  });

  // 3f. CRDT G-Counter Convergence (distributed)
  add("distributed", "CRDT merge: converge without a boss", "ms", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_crdt",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { a: [3, 1], b: [2, 4], key: "3,1:2,4" };
            const a = [2 + (i % 6), 1 + ((i * 2) % 4)];
            const b = [1 + ((i * 3) % 4), 2 + (i % 5)];
            return { a, b, variant: i, key: `${i}:${a}:${b}` };
          },
        })
      : null;
    const { a, b } = ex || { a: [3, 1], b: [2, 4] };
    const merged = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    const choices = shuffle([
      { label: `[${merged}] (max per replica)`, ok: true, mode: "max" },
      { label: `[${a[0] + b[0]}, ${a[1] + b[1]}] (add counts)`, ok: false, mode: "add" },
      { label: `[${Math.min(a[0], b[0])}, ${Math.min(a[1], b[1])}] (min per replica)`, ok: false, mode: "min" },
    ]);
    let pick = -1;
    const simSvg = compactSvg("Duplicate retry merge simulation between Replica A and Replica B", "0 0 540 94", "min(14dvh,94px)");
    const state = E("div", { class: "model-state" }, [
      E("div", {}, [E("small", { text: "Replica A" }), E("strong", { text: `[${a}]` })]),
      E("div", {}, [E("small", { text: "Replica B" }), E("strong", { text: `[${b}]` })]),
    ]);
    const tray = E("div", { class: "cs-nodes" });
    function paint(silent) {
      const sel = pick >= 0 ? choices[pick] : null;
      simSvg.replaceChildren();
      shape(simSvg, "rect", { x: 24, y: 18, width: 130, height: 56, rx: 12, fill: "#d9effd", stroke: "#0284c7", "stroke-width": 2 });
      shape(simSvg, "text", { x: 89, y: 42, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, `A: [${a}]`);
      shape(simSvg, "text", { x: 89, y: 60, "text-anchor": "middle", "font-size": 11, fill: "#334155" }, `B: [${b}]`);
      shape(simSvg, "line", { x1: 162, y1: 36, x2: 280, y2: 36, stroke: "#64748b", "stroke-width": 2.5 });
      shape(simSvg, "line", { x1: 162, y1: 56, x2: 280, y2: 56, stroke: "#f59e0b", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      shape(simSvg, "text", { x: 220, y: 28, "text-anchor": "middle", "font-size": 10.5, fill: "var(--ink,#334155)" }, "Packet #1 + Retry ×2");
      const retryOut = !sel
        ? "Pick rule →"
        : sel.mode === "max"
          ? `[${merged}] ✓`
          : sel.mode === "add"
            ? `[${a[0] + b[0] * 2}, ${a[1] + b[1] * 2}] 💥`
            : `[${Math.min(a[0], b[0])}, ${Math.min(a[1], b[1])}] 📉`;
      shape(simSvg, "rect", { x: 290, y: 16, width: 225, height: 60, rx: 12, fill: sel?.ok ? "#d4f3e0" : sel ? "#fee2e2" : "#f1f5f9", stroke: sel?.ok ? "#15803d" : "#64748b", "stroke-width": 2 });
      shape(simSvg, "text", { x: 402, y: 40, "text-anchor": "middle", "font-size": 11.5, fill: "#334155" }, "After duplicate delivery:");
      shape(simSvg, "text", { x: 402, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": "bold", fill: "#1e293b" }, retryOut);

      tray.replaceChildren(
        ...choices.map((c, i) =>
          E("button", {
            class: "cs-tile" + (pick === i ? (c.ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = i; paint(); },
          }, [E("strong", { text: c.label })]),
        ),
      );
      if (!silent) {
        if (sel?.ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = sel?.ok
        ? `★ Semilattice join! max(${a}, ${b}) = [${merged}] is commutative, associative & idempotent — retries never double-count.`
        : sel
          ? "Watch the retry simulation: adding explodes on duplicate packets, and min drops updates!"
          : "Pick the merge rule that stays exact even if messages arrive twice.";
    }
    stage.append(E("h2", { text: "How should two offline counters merge without double-counting?" }), simSvg, state, tray);
    solution(`Element-wise max: [${merged}] (total = ${merged[0] + merged[1]})\nA state-based CRDT forms a join-semilattice: merge is associative, commutative, and idempotent.`);
    paint(true);
  });

  // 3g. Deadlock Cycle Breaker (systems)
  add("systems", "Break the deadlock cycle", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const LOCK_PAIRS = [
      ["🔑 Lock 1", "🔐 Lock 2"],
      ["🗄️ DB Table A", "📦 Cache B"],
      ["🖨️ Printer", "💾 Tape Drive"],
      ["🔒 Mutex X", "🔐 Mutex Y"],
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_deadlock",
          count: 50,
          makeExercise: (i) => {
            const pair = LOCK_PAIRS[i === 0 ? 0 : i % LOCK_PAIRS.length];
            const flipStart = i % 2 === 1;
            return {
              p1: flipStart ? [pair[1], pair[0]] : [pair[0], pair[1]],
              p2: flipStart ? [pair[0], pair[1]] : [pair[1], pair[0]],
              variant: i,
              key: `${i}:${pair[0]}:${flipStart}`,
            };
          },
        })
      : null;
    let p1Order = ex?.p1?.slice() || ["🔑 Lock 1", "🔐 Lock 2"];
    let p2Order = ex?.p2?.slice() || ["🔐 Lock 2", "🔑 Lock 1"];
    const waitSvg = compactSvg("Wait-for cycle graph between two cooks and two locks", "0 0 540 105", "min(15dvh,102px)");
    const board = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const deadlocked = p1Order[0] !== p2Order[0];
      waitSvg.replaceChildren();
      const c = deadlocked ? "#dc2626" : "#16a34a";
      if (deadlocked) {
        shape(waitSvg, "rect", { x: 140, y: 24, width: 260, height: 58, rx: 22, fill: "none", stroke: "#dc2626", "stroke-width": 3, "stroke-dasharray": "6 4" });
        shape(waitSvg, "text", { x: 270, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: "#dc2626" }, "🔄 CIRCULAR WAIT CYCLE!");
      } else {
        shape(waitSvg, "line", { x1: 165, y1: 52, x2: 375, y2: 52, stroke: "#16a34a", "stroke-width": 3.5 });
        shape(waitSvg, "text", { x: 270, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: "#15803d" }, `✅ Both acquire ${p1Order[0]} first (No cycle!)`);
      }
      for (const [nx, ny, lbl, bg] of [
        [95, 28, "👩‍🍳 Cook 1", "#fde9c6"],
        [445, 28, p1Order[0], "#d9effd"],
        [95, 78, "👨‍🍳 Cook 2", "#fde9c6"],
        [445, 78, p2Order[0], "#d9effd"],
      ]) {
        shape(waitSvg, "rect", { x: nx - 65, y: ny - 16, width: 130, height: 32, rx: 10, fill: bg, stroke: c, "stroke-width": 2 });
        shape(waitSvg, "text", { x: nx, y: ny + 4, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, lbl);
      }

      out.textContent = deadlocked
        ? `⚠️ Deadlock! Cook 1 holds ${p1Order[0]} waiting for ${p1Order[1]}; Cook 2 holds ${p2Order[0]} waiting for ${p2Order[1]}.`
        : "✓ No cycle! Both cooks request " + p1Order[0] + " first, so one finishes and unlocks for the other.";
      out.classList.toggle("matched", !deadlocked);
      board.replaceChildren(
        ...[["👩‍🍳 Cook 1", p1Order, () => (p1Order = [p1Order[1], p1Order[0]])],
            ["👨‍🍳 Cook 2", p2Order, () => (p2Order = [p2Order[1], p2Order[0]])]].map(([who, ord, flip]) =>
          E("button", { class: "cs-tile" + (!deadlocked ? " cs-hit" : ""), onclick: () => { flip(); paint(); } }, [
            E("small", { text: who + " · tap to swap order" }),
            E("strong", { text: ord.join(" → ") }),
          ]),
        ),
      );
      if (!silent) {
        if (!deadlocked) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.whoosh();
      }
      feedback.textContent = !deadlocked
        ? "★ Circular wait broken! Global lock ordering eliminates Coffman’s 4th deadlock condition."
        : "Tap either cook to reverse their lock order so both acquire locks in the same global order.";
    }
    stage.append(E("h2", { text: "Stop the two cooks from deadlocking over two locks" }), waitSvg, board, out);
    solution(`Same lock order (${p1Order.join(" → ")})\nGlobal lock ordering prevents circular wait (Coffman).`);
    paint(true);
  });

  // 3h. B-Tree Node Split on Overflow (backend)
  add("backend", "B-Tree node split: promote the middle", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_btree",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { keys: [10, 20, 25, 30], key: "10,20,25,30" };
            if (i === 1) return { keys: [5, 14, 19, 28], key: "5,14,19,28" };
            const base = 2 + (i % 7);
            const keys = [base, base + 4 + (i % 3), base + 10 + (i % 5), base + 18 + (i % 4)];
            return { keys, variant: i, key: `${i}:${keys.join(",")}` };
          },
        })
      : null;
    const keys = ex?.keys || [10, 20, 25, 30];
    const medianIdx = 1;
    let picked = -1;
    const treeSvg = compactSvg("Splitting B-Tree node preview", "0 0 540 105", "min(15dvh,102px)");
    const row = E("div", { class: "cs-bit-row" });
    const result = E("output", { class: "lab-output" });
    function paint(silent) {
      const ok = picked === 1 || picked === 2;
      treeSvg.replaceChildren();
      if (picked < 0) {
        shape(treeSvg, "rect", { x: 110, y: 28, width: 320, height: 48, rx: 12, fill: "#fee2e2", stroke: "#dc2626", "stroke-width": 2.5 });
        shape(treeSvg, "text", { x: 270, y: 58, "text-anchor": "middle", "font-size": 16, "font-weight": "bold", fill: "#1e293b" }, `[ ${keys.join("  |  ")} ]  (OVERFLOW!)`);
      } else {
        const left = keys.slice(0, picked), right = keys.slice(picked + 1);
        shape(treeSvg, "line", { x1: 270, y1: 42, x2: 145, y2: 72, stroke: "#475569", "stroke-width": 2.5 });
        shape(treeSvg, "line", { x1: 270, y1: 42, x2: 395, y2: 72, stroke: "#475569", "stroke-width": 2.5 });
        shape(treeSvg, "rect", { x: 225, y: 8, width: 90, height: 34, rx: 9, fill: ok ? "#bbf7d0" : "#fde68a", stroke: "#15803d", "stroke-width": 2 });
        shape(treeSvg, "text", { x: 270, y: 30, "text-anchor": "middle", "font-size": 14, "font-weight": "bold", fill: "#1e293b" }, `↑ ${keys[picked]}`);
        shape(treeSvg, "rect", { x: 65, y: 62, width: 160, height: 34, rx: 9, fill: left.length ? "#d9effd" : "#fee2e2", stroke: "#475569", "stroke-width": 2 });
        shape(treeSvg, "text", { x: 145, y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: "#1e293b" }, left.length ? `[${left.join(", ")}]` : "[empty!]");
        shape(treeSvg, "rect", { x: 315, y: 62, width: 160, height: 34, rx: 9, fill: right.length ? "#d9effd" : "#fee2e2", stroke: "#475569", "stroke-width": 2 });
        shape(treeSvg, "text", { x: 395, y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: "#1e293b" }, right.length ? `[${right.join(", ")}]` : "[empty!]");
      }

      result.textContent = picked < 0
        ? "Overfull leaf (max 3 keys): tap the middle key to promote up!"
        : `Parent ↑[${keys[picked]}] · Left [${keys.slice(0, picked)}] · Right [${keys.slice(picked + 1)}]`;
      result.classList.toggle("matched", ok);
      row.replaceChildren(
        ...keys.map((k, i) =>
          E("button", {
            class: "cs-tile" + (picked === i ? (ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { picked = i; paint(); },
          }, [E("small", { text: "key" }), E("strong", { text: String(k) })]),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? `★ Balanced B-Tree split! Left and right children both stay half-full, keeping height O(log_B N).`
        : picked >= 0
          ? "Promoting an edge key leaves one side empty! Pick a middle (median) key."
          : "Tap the key that should move up to the parent when this B-Tree node overflows.";
    }
    stage.append(E("h2", { text: "Leaf overflow! Which key promotes to split the B-Tree node?" }), treeSvg, row, result);
    solution(`Promote median key ${keys[medianIdx]} (or ${keys[medianIdx + 1]})\nSplitting at the median keeps every child ≥ half full, guaranteeing O(log_B N) disk reads.`);
    paint(true);
  });

  // 3i. Browser Event Loop: Call Stack, Microtasks & Macrotasks (web) — NO "1./2./3." spoilers!
  add("web", "Event loop: microtasks before timers", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const ORDERS = [
      ["Sync console.log", "Promise.then (microtask)", "setTimeout(0) (macrotask)"],
      ["Sync DOM update", "queueMicrotask(cb)", "requestAnimationFrame / Timer"],
      ["Sync fetch() call", "await res.json() (.then)", "setTimeout(fn, 0)"],
      ["Sync click handler", "Promise.resolve().then()", "MessageChannel macrotask"],
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_eventloop",
          count: 50,
          makeExercise: (i) => {
            const ord = ORDERS[i === 0 ? 0 : i % ORDERS.length];
            return { order: ord, variant: i, key: `${i}:${ord[0]}` };
          },
        })
      : null;
    const order = ex?.order || ORDERS[0];
    let step = 0;
    const loopSvg = compactSvg("Browser Event Loop queues", "0 0 540 94", "min(11dvh,72px)");
    const slots = E("div", { class: "path" }, order.map((_, i) => E("span", { text: "Step " + (i + 1) })));
    const tray = E("div", { class: "choices" });
    function drawLoop() {
      loopSvg.replaceChildren();
      const boxes = [
        [90, "Call Stack", step >= 1 ? "✓ Sync" : order[0].slice(0, 14), step >= 1],
        [270, "Microtasks", step >= 2 ? "✓ Micro" : order[1].slice(0, 14), step >= 2],
        [450, "Macrotasks", step >= 3 ? "✓ Timer" : order[2].slice(0, 14), step >= 3],
      ];
      for (let i = 0; i < 2; i++) {
        shape(loopSvg, "line", { x1: boxes[i][0] + 64, y1: 48, x2: boxes[i + 1][0] - 68, y2: 48, stroke: step > i ? "#16a34a" : "#94a3b8", "stroke-width": 3.5 });
        shape(loopSvg, "polygon", { points: `${boxes[i + 1][0] - 62},48 ${boxes[i + 1][0] - 72},42 ${boxes[i + 1][0] - 72},54`, fill: step > i ? "#16a34a" : "#94a3b8" });
      }
      boxes.forEach(([x, title, sub, done], i) => {
        const cur = i === step;
        shape(loopSvg, "rect", { x: x - 62, y: 16, width: 124, height: 62, rx: 14, fill: done ? "#d4f3e0" : cur ? "#fde68a" : "#f1f5f9", stroke: done ? "#15803d" : cur ? "#d97706" : "#94a3b8", "stroke-width": cur ? 3 : 2 });
        shape(loopSvg, "text", { x, y: 38, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, title);
        shape(loopSvg, "text", { x, y: 60, "text-anchor": "middle", "font-size": 11.5, fill: "#334155" }, sub);
      });
    }
    shuffle(order).forEach((item) =>
      tray.append(
        E("button", {
          text: item,
          onclick: (e) => {
            if (item !== order[step]) {
              B.sfx?.boing();
              feedback.textContent = "Remember: Call stack runs first, then ALL microtasks drain before the next macrotask timer!";
              return;
            }
            slots.children[step++].textContent = item;
            e.currentTarget.disabled = true;
            drawLoop();
            if (step === 3) {
              B.sfx?.win();
              markSolved?.(round);
            } else B.sfx?.pop();
            feedback.textContent = step === 3
              ? "★ Exact browser event loop order! Sync → Microtask queue → Macrotask queue."
              : "Great! What runs next?";
          },
        }),
      ),
    );
    drawLoop();
    stage.append(E("h2", { text: "Tap tasks in the exact order the browser runs them" }), loopSvg, slots, tray);
    solution(order.join(" → ") + "\nStack first, then all microtasks before timers.");
  });

  // 3j. Interactive Turing Machine Tape Stepper (computation)
  add("computation", "Turing machine: unary addition stepper", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "cs_tm",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { startTape: ["1", "+", "1", "_"], key: "1+1" };
            const a = 1 + (i % 3), b = 1 + (Math.floor(i / 3) % 3);
            const t = [...Array(a).fill("1"), "+", ...Array(b).fill("1"), "_"];
            return { startTape: t, variant: i, key: `${i}:${a}+${b}` };
          },
        })
      : null;
    const startTape = ex?.startTape || ["1", "+", "1", "_"];
    let tape = startTape.slice(), head = 0, state = "q0";
    const tapeEl = E("div", { class: "cs-bit-row" });
    const status = E("output", { class: "lab-output" });
    const rules = [
      { id: "skip1", label: "(q0, 1) → keep 1, R, q0", ok: () => state === "q0" && tape[head] === "1", run: () => { head++; } },
      { id: "plus", label: "(q0, +) → write 1, R, q1", ok: () => state === "q0" && tape[head] === "+", run: () => { tape[head] = "1"; head++; state = "q1"; } },
      { id: "scan1", label: "(q1, 1) → keep 1, R, q1", ok: () => state === "q1" && tape[head] === "1", run: () => { head++; } },
      { id: "blank", label: "(q1, _) → L, q2", ok: () => state === "q1" && tape[head] === "_", run: () => { head--; state = "q2"; } },
      { id: "erase", label: "(q2, 1) → write _, HALT", ok: () => state === "q2" && tape[head] === "1", run: () => { tape[head] = "_"; state = "HALT"; } },
    ];
    const tray = E("div", { class: "choices" });
    function paint(silent) {
      const done = state === "HALT";
      const ones = tape.filter((c) => c === "1").length;
      status.textContent = done
        ? `★ HALTED! Tape has ${ones} ones (sum = ${ones}).`
        : `State: ${state} · Head reads: "${tape[head]}"`;
      status.classList.toggle("matched", done);
      tapeEl.replaceChildren(
        ...tape.map((ch, i) =>
          E("div", { class: "cs-tile" + (i === head ? " cs-hit" : "") }, [
            E("small", { text: i === head ? "▼ head" : "cell " + i }),
            E("strong", { text: ch }),
          ]),
        ),
      );
      tray.replaceChildren(
        ...rules.map((r) =>
          E("button", {
            text: r.label,
            disabled: done,
            onclick: () => {
              if (!r.ok()) {
                B.sfx?.boing();
                feedback.textContent = `Check current state (${state}) and tape symbol ("${tape[head]}").`;
                return;
              }
              r.run();
              paint();
            },
          }),
        ),
      );
      if (!silent) {
        if (done) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      if (done) feedback.textContent = "★ Unary addition complete on a universal tape machine!";
    }
    stage.append(E("h2", { text: "Step the Turing machine rule that matches (state, symbol)" }), tapeEl, status, tray);
    solution("q0: skip 1s, '+'→'1' (q1) → blank→L (q2) → erase tail '1' & HALT.");
    paint(true);
  });

  // 3k. Zero-Knowledge Proof: 3-Coloring Edge Verifier (computation) — require 3 DISTINCT edges!
  add("computation", "Zero-knowledge proof: 3-coloring check", "phd", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const COLORINGS = [
      [0, 1, 1, 2],
      [1, 2, 2, 0],
      [2, 0, 0, 1],
      [0, 2, 2, 1],
    ];
    const ex = exercises
      ? exercises({
          seed: "cs_zkp",
          count: 50,
          makeExercise: (i) => ({
            baseColors: COLORINGS[i % COLORINGS.length],
            required: i < 25 ? 3 : 4,
            variant: i,
            key: `${i}:${i < 25 ? 3 : 4}`,
          }),
        })
      : null;
    const coords = [[90, 60], [340, 60], [90, 200], [340, 200]];
    const edges = [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3]];
    const baseColors = ex?.baseColors || [0, 1, 1, 2];
    const needed = ex?.required || 3;
    const palette = ["#ef8d7d", "#8bb8dd", "#f5cb61"];
    const checked = new Set();
    let revealed = null, perm = [0, 1, 2];
    const board = svg("Zero-knowledge 3-coloring graph");
    board.setAttribute("viewBox", "0 0 430 250");
    board.classList.add("road-map");
    const meter = E("output", { class: "lab-output" });
    function shufflePerm() {
      const a = [0, 1, 2];
      for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }
    function paint(silent, duplicateTap = false) {
      board.replaceChildren();
      const count = checked.size;
      const cheatProb = ((1 - 1 / edges.length) ** count) * 100;
      meter.textContent = `Distinct edges verified: ${count} / ${needed} · Max cheater survival: ${cheatProb.toFixed(0)}%`;
      meter.classList.toggle("matched", count >= needed);
      edges.forEach(([u, v], i) => {
        const [x1, y1] = coords[u], [x2, y2] = coords[v];
        const g = shape(board, "g", { role: "button", tabindex: 0, "aria-label": `Check edge ${u}-${v}` });
        g.onclick = () => {
          const isNew = !checked.has(i);
          checked.add(i);
          perm = shufflePerm();
          revealed = [u, v];
          paint(false, !isNew);
        };
        const isLit = revealed && revealed[0] === u && revealed[1] === v;
        shape(g, "line", { x1, y1, x2, y2, stroke: isLit ? "#236b57" : checked.has(i) ? "#4d9a92" : "#9db6ad", "stroke-width": isLit ? 9 : 7 });
      });
      coords.forEach(([x, y], i) => {
        const shown = revealed?.includes(i);
        shape(board, "circle", { cx: x, cy: y, r: 22, fill: shown ? palette[perm[baseColors[i]]] : "#364642", stroke: "#223d3a", "stroke-width": 3 });
        shape(board, "text", { x, y: y + 6, "text-anchor": "middle", "font-size": 16, fill: shown ? "#223d3a" : "#fff" }, shown ? "✓" : "?");
      });
      if (!silent) {
        if (count >= needed) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (duplicateTap) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = count >= needed
        ? `★ Convinced with zero knowledge! Colors re-shuffled every round across ${needed} distinct edges, so you never learned the secret coloring.`
        : duplicateTap
          ? "You already tested that edge! Tap a different edge so a cheater can’t hide a bad coloring elsewhere."
          : `Tap ${needed} different edges to peek at just their endpoints (colors re-shuffle every round!).`;
    }
    stage.append(E("h2", { text: `Verify ${needed} different edges without ever seeing the whole coloring` }), board, meter);
    solution(`Tap ${needed} distinct edges.\nFresh re-coloring gives zero knowledge; bad proof fails ≥1/|E|.`);
    paint(true);
  });

  // =========================================================================
  // 4. CONCEPT-SPECIFIC MULTI-PAGE SVG COMICS & 4-SECTION TEXTBOOKS
  // =========================================================================
  // Attached directly onto chapter objects so script load order cannot miss ExplanationKit.
  const CS_EXPLANATIONS = {};
  {
    const svgWrap = (inner, label) =>
      `<svg viewBox="0 0 280 150" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${inner}</svg>`;
    const reg = (id, s1, s2, f, n, p1, p2, worked, formal, app) => {
      CS_EXPLANATIONS[id] = {
        summary: { paragraphs: [s1, s2], formula: f, note: n },
        comic: {
          pages: [
            { title: "Page 1 · Mechanism", panels: p1 },
            { title: "Page 2 · Proof & Edge Cases", panels: p2 },
          ],
        },
        textbook: {
          sections: [
            { heading: "1. Core Intuition", body: s1 },
            { heading: "2. Step-by-Step Worked Example", body: worked, formula: f },
            { heading: "3. Formal Rule, Notation & Edge Cases", body: formal },
            { heading: "4. Real-World Application & Common Pitfalls", body: app },
          ],
        },
      };
    };

    reg(
      "Backpropagation: trace the blame",
      "During training, a neural net compares its guess z = wx + b against truth y and sends blame backward using the chain rule.",
      "Because error (z − y)² is nested around wx + b, multiplying ∂L/∂z by local slope x tells weight w exactly which direction shrinks loss.",
      "∂L/∂w = 2(z − y)·x   |   w_new = w − η · (∂L/∂w)",
      "Negative input x flips the sign of ∂L/∂w—always multiply by x before stepping.",
      [{
        title: "Forward vs Backward Chain",
        caption: "Data flows right through ×w and +b; gradients flow left along the red dashed chain.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="18" y="34" width="54" height="32" rx="7" fill="#d9effd" stroke="#0284c7"/><text x="45" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">x · w</text>` +
            `<rect x="108" y="34" width="54" height="32" rx="7" fill="#fde9c6" stroke="#d97706"/><text x="135" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">z + b</text>` +
            `<rect x="198" y="34" width="62" height="32" rx="7" fill="#fee2e2" stroke="#dc2626"/><text x="229" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">(z−y)²</text>` +
            `<path d="M 220 78 Q 140 116 50 78" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="4 3"/>` +
            `<text x="140" y="124" text-anchor="middle" font-size="10.5" font-weight="800" fill="#dc2626">Chain rule: ∂L/∂w = (∂L/∂z)·x</text>`,
          "Backpropagation chain rule forward and backward pass",
        ),
      }],
      [{
        title: "Downhill Parameter Step",
        caption: "Stepping opposite the gradient (−η∇L) moves weights cleanly toward the valley floor.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<path d="M 30 38 Q 140 132 250 38" fill="none" stroke="#0284c7" stroke-width="3"/>` +
            `<circle cx="72" cy="70" r="5" fill="#dc2626"/><circle cx="140" cy="85" r="5" fill="#16a34a"/>` +
            `<text x="140" y="126" text-anchor="middle" font-size="10.5" font-weight="800" fill="#15803d">Step −∇L to minimize loss</text>`,
          "Loss parabola gradient descent step",
        ),
      }],
      "With x=2, w=3, b=1, y=3: z=7, err=+4, ∂L/∂b=8, ∂L/∂w=16. Both gradients are positive, so decreasing w and b lowers loss.",
      "Reverse-mode automatic differentiation caches intermediate activations in O(nodes) time regardless of parameter count.",
      "Common pitfall: forgetting negative x flips ∂L/∂w sign, or setting learning rate η too high and overshooting the valley.",
    );

    reg(
      "Transformer attention spotlight",
      "Self-attention lets each token (Query) score every word in the sentence (Keys) and blend matching Value meanings.",
      "Dividing dot-products q·k by √d keeps softmax gradients smooth and focuses probability onto the strongest match.",
      "Attention(Q, K, V) = softmax(Q Kᵀ / √d_k) V",
      "Higher dot-product alignment grabs >80% of the attention spotlight.",
      [{
        title: "Query Meets Keys",
        caption: "IT sends a query vector; dot-product with trophy vs suitcase chooses who IT refers to.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="20" y="34" width="160" height="22" rx="6" fill="#16a34a"/><text x="100" y="49" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff">trophy: 88%</text>` +
            `<rect x="20" y="66" width="44" height="22" rx="6" fill="#38bdf8"/><text x="106" y="81" font-size="10.5" font-weight="800" fill="#0b4166">suitcase: 9%</text>` +
            `<rect x="20" y="98" width="20" height="22" rx="6" fill="#94a3b8"/><text x="76" y="113" font-size="10.5" font-weight="800" fill="#475569">fit: 3%</text>`,
          "Attention softmax weights bar chart",
        ),
      }],
      [{
        title: "Context-Dependent Blending",
        caption: "Swapping 'big' to 'small' flips the Query vector so attention shifts cleanly to 'suitcase'.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="24" y="48" width="66" height="40" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="57" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">Q · Kᵀ</text>` +
            `<line x1="94" y1="68" x2="122" y2="68" stroke="#0f766e" stroke-width="2.5"/>` +
            `<rect x="124" y="48" width="62" height="40" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="155" y="72" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">Softmax</text>` +
            `<line x1="188" y1="68" x2="210" y2="68" stroke="#0f766e" stroke-width="2.5"/>` +
            `<rect x="212" y="48" width="48" height="40" rx="8" fill="#dcfce7" stroke="#15803d"/><text x="236" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">Σ αV</text>`,
          "Transformer QKV softmax pipeline",
        ),
      }],
      "With q=[2,0], k_trophy=[2,0] gives q·k/√2 = 2.83 while k_suitcase=[0,2] gives 0, yielding ~90% weight on trophy.",
      "Scaling by 1/√d_k prevents large dimensions from pushing softmax into tiny-gradient saturation.",
      "Multi-head attention runs parallel spotlights so one head tracks grammar while another resolves pronouns.",
    );

    reg(
      "Diffie-Hellman secret paint mixing",
      "Alice and Bob mix a public color g with private secret exponents a and b, sending only the mixed remainders A and B.",
      "Even though Eve sees g, p, A, and B, raising A^b mod p gives Alice and Bob the identical shared key S while reversing g^a mod p is hard.",
      "A = g^a mod p,   B = g^b mod p   ⇒   S = A^b mod p = B^a mod p = g^(ab) mod p",
      "Never add or multiply A and B—only modular exponentiation commutes safely.",
      [{
        title: "Public Channel vs Private Powers",
        caption: "Alice computes g^a mod p, Bob computes g^b mod p; both raise the other's public value to their secret.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="18" y="36" width="76" height="48" rx="9" fill="#ffedd5" stroke="#ea580c"/><text x="56" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#9a3412">Alice (a)</text><text x="56" y="74" text-anchor="middle" font-size="10" font-weight="700" fill="#ea580c">Sends A=gᵃ</text>` +
            `<rect x="108" y="42" width="64" height="36" rx="8" fill="#f1f5f9" stroke="#64748b"/><text x="140" y="64" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">Eve: A, B</text>` +
            `<rect x="186" y="36" width="76" height="48" rx="9" fill="#dbeafe" stroke="#2563eb"/><text x="224" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#1e3a8a">Bob (b)</text><text x="224" y="74" text-anchor="middle" font-size="10" font-weight="700" fill="#2563eb">Sends B=gᵇ</text>` +
            `<text x="140" y="118" text-anchor="middle" font-size="11" font-weight="800" fill="#15803d">Shared Secret: Aᵇ ≡ Bᵃ ≡ gᵃᵇ (mod p)</text>`,
          "Diffie-Hellman key exchange flow",
        ),
      }],
      [{
        title: "One-Way Modular Trapdoor",
        caption: "Computing 5^6 mod 23 takes milliseconds; solving 5^a ≡ 8 (mod 23) for large primes is infeasible.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="26" y="44" width="228" height="44" rx="10" fill="#dcfce7" stroke="#15803d"/>` +
            `<text x="140" y="70" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">Discrete Log Hardness Protects S</text>`,
          "Discrete logarithm security summary",
        ),
      }],
      "With p=23, g=5, a=6, b=3: A = 5⁶ mod 23 = 8, B = 5³ mod 23 = 10, S = 8³ mod 23 = 6 = 10⁶ mod 23.",
      "Modern TLS 1.3 uses Elliptic Curve Diffie-Hellman (X25519) for the same commutative group trick with smaller keys.",
      "Common pitfall: unauthenticated DH is vulnerable to active man-in-the-middle swaps, so TLS signs ephemeral shares with certificates.",
    );

    reg(
      "Hamming(7,4): heal the flipped bit",
      "Hamming(7,4) places 3 parity lamps at positions 1, 2, and 4 so every data bit participates in a unique combination of checks.",
      "When a single bit flips, the broken parity lamps light up the exact binary address of the damaged bit!",
      "Syndrome = p₁ + 2·p₂ + 4·p₄   (000 = clean; 1..7 = flipped bit)",
      "Three parity bits guard four data bits against any 1-bit flip.",
      [{
        title: "Overlapping Parity Circles",
        caption: "Parity 1 checks (1,3,5,7), Parity 2 checks (2,3,6,7), Parity 4 checks (4,5,6,7).",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<circle cx="114" cy="64" r="36" fill="#d9effd" fill-opacity="0.6" stroke="#0284c7" stroke-width="2"/>` +
            `<circle cx="166" cy="64" r="36" fill="#fde9c6" fill-opacity="0.6" stroke="#d97706" stroke-width="2"/>` +
            `<circle cx="140" cy="100" r="36" fill="#dcfce7" fill-opacity="0.6" stroke="#15803d" stroke-width="2"/>` +
            `<text x="90" y="54" font-size="10.5" font-weight="800" fill="#0b4166">P1</text>` +
            `<text x="180" y="54" font-size="10.5" font-weight="800" fill="#78350f">P2</text>` +
            `<text x="140" y="124" text-anchor="middle" font-size="10.5" font-weight="800" fill="#14532d">P4 · Bit #3 in P1∩P2</text>`,
          "Hamming 7,4 overlapping parity circles",
        ),
      }],
      [{
        title: "Binary Syndrome Address",
        caption: "If P1 and P2 are odd while P4 is even, binary 011₂ points straight to Bit #3.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="34" y="46" width="212" height="44" rx="10" fill="#fee2e2" stroke="#dc2626"/>` +
            `<text x="140" y="72" text-anchor="middle" font-size="12" font-weight="800" fill="#991b1b">p4=0, p2=1, p1=1 ⇒ Bit #3</text>`,
          "Hamming syndrome binary decode",
        ),
      }],
      "If bits [1..7] have P1 odd (+1) and P2 odd (+2) with P4 even (+0), syndrome = 1 + 2 = 3. Flipping bit #3 restores 000.",
      "Minimum Hamming distance d_min = 3 guarantees single-error correction (SEC) or double-error detection.",
      "ECC RAM in spacecraft and data centers runs Hamming / SECDED codes on every memory read to heal cosmic-ray bit flips.",
    );

    reg(
      "Byzantine quorum: survive traitors",
      "Even when up to f nodes lie or send conflicting votes, keeping N = 3f + 1 nodes and quorums of 2f + 1 guarantees honest agreement.",
      "Why? Any two quorums of size 2f + 1 overlap in at least f + 1 nodes—so at least one honest node witnesses both!",
      "N ≥ 3f + 1   |   Q = 2f + 1   |   |Q₁ ∩ Q₂| ≥ f + 1",
      "At least 1 honest witness inside every intersection prevents split-brain.",
      [{
        title: "Quorum Intersection ≥ f + 1",
        caption: "With 4 nodes and 1 traitor, two size-3 quorums overlap in ≥ 2 nodes (at least 1 honest!).",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<circle cx="106" cy="74" r="38" fill="#d9effd" fill-opacity="0.7" stroke="#0284c7" stroke-width="2"/>` +
            `<circle cx="174" cy="74" r="38" fill="#dcfce7" fill-opacity="0.7" stroke="#15803d" stroke-width="2"/>` +
            `<text x="140" y="78" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">∩ ≥ f+1</text>` +
            `<text x="140" y="130" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0f766e">2(2f+1) − (3f+1) = f + 1</text>`,
          "Byzantine quorum overlap Venn diagram",
        ),
      }],
      [{
        title: "Why 3f Is Not Enough",
        caption: "With only 3f nodes, f unresponsive nodes force quorums of 2f—whose f-node overlap could be 100% traitors!",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#ede6fe" stroke="#6d28d9"/>` +
            `<text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#4c1d95">PBFT: N=3f+1 · Q=2f+1</text>`,
          "PBFT 3f+1 bound",
        ),
      }],
      "For f = 1 traitor: N = 4 nodes, Q = 3 votes. Overlap ≥ 3 + 3 − 4 = 2 nodes, guaranteeing ≥ 2 − 1 = 1 honest witness.",
      "Lamport-Shostak-Pease (1982) proved 3f + 1 is tight for asynchronous / partially synchronous Byzantine consensus.",
      "Used in Tendermint, HotStuff, and spacecraft triple/quad-modular redundant flight computers.",
    );

    reg(
      "Solve XOR with a hidden layer",
      "A single straight line cannot separate the opposite corners (0,0)/(1,1) from (0,1)/(1,0) of XOR—this famous limitation ended the 1969 single-perceptron wave.",
      "Adding one hidden layer bends the plane: OR detects ≥1 hot bit, NAND rejects both hot bits, and AND combines them!",
      "XOR(x, y) = AND( OR(x, y), NAND(x, y) )",
      "Depth turns linearly inseparable regions into nested half-spaces.",
      [{
        title: "One Line Cannot Split Diagonals",
        caption: "Same-color XOR corners sit on opposite diagonals, forcing two parallel cuts.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<line x1="72" y1="98" x2="178" y2="26" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>` +
            `<line x1="102" y1="118" x2="208" y2="46" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>` +
            `<circle cx="96" cy="102" r="10" fill="#94a3b8"/><circle cx="184" cy="42" r="10" fill="#94a3b8"/>` +
            `<circle cx="96" cy="42" r="10" fill="#16a34a"/><circle cx="184" cy="102" r="10" fill="#16a34a"/>` +
            `<text x="140" y="134" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">Two parallel boundaries enclose the green XOR band</text>`,
          "XOR opposite diagonals needing two lines",
        ),
      }],
      [{
        title: "Two Hidden Neurons Combine",
        caption: "h₁ = OR lights (0,1),(1,0),(1,1); h₂ = NAND lights (0,0),(0,1),(1,0); AND hits only (0,1),(1,0).",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="26" y="34" width="76" height="34" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="64" y="55" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">h₁: OR</text>` +
            `<rect x="26" y="82" width="76" height="34" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="64" y="103" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">h₂: NAND</text>` +
            `<line x1="106" y1="51" x2="152" y2="75" stroke="#15803d" stroke-width="2.5"/>` +
            `<line x1="106" y1="99" x2="152" y2="75" stroke="#15803d" stroke-width="2.5"/>` +
            `<rect x="156" y="54" width="96" height="42" rx="9" fill="#dcfce7" stroke="#15803d"/><text x="204" y="79" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">AND ⇒ XOR</text>`,
          "Hidden layer OR plus NAND to AND for XOR",
        ),
      }],
      "For (1,1): OR=1, NAND=0 → AND(1,0)=0. For (1,0): OR=1, NAND=1 → AND(1,1)=1.",
      "Universal approximation: a single hidden layer with nonlinear activations (ReLU/step/sigmoid) computes any Boolean function.",
      "Minsky & Papert (1969) highlighted single-layer XOR impossibility; multi-layer backprop solved it directly.",
    );

    reg(
      "Bellman backup: value from treasure",
      "In reinforcement learning, a state's value comes from looking one step ahead: immediate reward plus discounted value of the best next state.",
      "Repeating Bellman backups propagates future treasure backward across grids like ripples in water.",
      "V(s) = max_a [ R(s,a) + γ · V(s') ]",
      "γ ∈ [0,1) trades off instant reward against long-term returns.",
      [{
        title: "One-Step Lookahead Update",
        caption: "Each cell checks its best neighbor and pulls γ·V(s') + R back by one step.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="30" y="50" width="60" height="44" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="60" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">V = 8.1</text>` +
            `<line x1="94" y1="72" x2="118" y2="72" stroke="#0f766e" stroke-width="2.5"/>` +
            `<rect x="120" y="50" width="60" height="44" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="150" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">V = 9.0</text>` +
            `<line x1="184" y1="72" x2="206" y2="72" stroke="#0f766e" stroke-width="2.5"/>` +
            `<rect x="208" y="50" width="48" height="44" rx="8" fill="#dcfce7" stroke="#15803d"/><text x="232" y="76" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">10</text>`,
          "Bellman value propagation backward from goal",
        ),
      }],
      [{
        title: "Discount γ Shrinks Far Loops",
        caption: "Because γ < 1, delayed rewards fade geometrically so the agent prefers shortest paths.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="26" y="46" width="228" height="44" rx="10" fill="#e0f2fe" stroke="#0284c7"/><text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0b4166">γ = 0.9 ⇒ 10, 9.0, 8.1, 7.29…</text>`,
          "Discount factor geometric series",
        ),
      }],
      "With step cost −0.1, goal +10, and γ=0.9, neighbor distance 1 has V = −0.1 + 0.9(10) = 8.9.",
      "Because Bellman operator T is a γ-contraction in ∞-norm, repeated updates converge to unique V* regardless of start values.",
      "Powers AlphaGo tree backups, robotics path planning, and Q-learning (where max over Q(s',a') replaces model lookup).",
    );

    reg(
      "Bandit machines: explore vs exploit",
      "A machine with a great average from only 1 pull could be lucky—meanwhile an untested arm might pay out double.",
      "Upper Confidence Bound (UCB1) adds an uncertainty bonus √(2 ln t / n_i) that shrinks cleanly as you gather pulls.",
      "UCB = x̄_i + c · √( ln(N) / n_i )",
      "Exploit high means while giving under-sampled arms a bonus.",
      [{
        title: "Average + Uncertainty Bonus",
        caption: "Blue bar = observed mean reward; gold top = exploration bonus that narrows with more pulls.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="44" y="66" width="52" height="46" fill="#0284c7"/><rect x="44" y="48" width="52" height="18" fill="#fbbf24"/>` +
            `<text x="70" y="128" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">Arm A (n=10)</text>` +
            `<rect x="164" y="82" width="52" height="30" fill="#0284c7"/><rect x="164" y="28" width="52" height="54" fill="#fbbf24"/>` +
            `<text x="190" y="128" text-anchor="middle" font-size="10.5" font-weight="800" fill="#b45309">Arm B (n=1)</text>`,
          "UCB bar chart showing mean plus exploration bonus",
        ),
      }],
      [{
        title: "Sublinear Logarithmic Regret",
        caption: "Testing poorly-sampled arms early prevents getting stuck forever on a suboptimal favorite.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#dcfce7" stroke="#15803d"/><text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">Pure greedy stalls · UCB finds best arm</text>`,
          "Exploration avoids local optimum",
        ),
      }],
      "At N=16 total pulls: Arm A (mean 0.7, n=12) gets 0.7 + √(2.77/12)=1.18, while Arm B (mean 0.5, n=1) gets 0.5 + √2.77 = 2.16 → explore B!",
      "Auer et al. proved UCB1 achieves O(log N) cumulative regret—matching Lai-Robbins' asymptotic lower bound.",
      "Used in A/B website rollouts, clinical adaptive trials, and Monte Carlo Tree Search (UCT in game AI).",
    );

    reg(
      "Ripple-carry binary adder",
      "Adding binary digits mirrors decimal column addition: 1 + 1 writes 0 and carries 1 left to the next power of two.",
      "Each Full Adder combines A, B, and Carry-In using XOR for the Sum bit and Majority(A, B, Cin) for the Carry-Out.",
      "Sum = A ⊕ B ⊕ C_in   |   C_out = (A·B) ∨ (C_in·(A ⊕ B))",
      "Carries ripple right-to-left from bit 0 to the highest bit.",
      [{
        title: "One-Bit Full Adder Gate",
        caption: "Odd count of 1s makes Sum = 1; two or more 1s fires Carry-Out = 1.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="86" y="38" width="108" height="62" rx="10" fill="#d9effd" stroke="#0284c7" stroke-width="2"/>` +
            `<text x="140" y="64" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0b4166">Full Adder</text>` +
            `<text x="140" y="84" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0284c7">A + B + Cin</text>` +
            `<text x="42" y="64" font-size="10.5" font-weight="800" fill="#334155">Cin →</text>` +
            `<text x="228" y="64" font-size="10.5" font-weight="800" fill="#15803d">→ Cout</text>`,
          "Full adder block with inputs and carry",
        ),
      }],
      [{
        title: "Chaining 4-Bit Ripple",
        caption: "Carry ripples across bit stages; fast CPUs replace waiting with carry-lookahead logic.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="24" y="48" width="48" height="40" rx="7" fill="#fde9c6" stroke="#d97706"/><text x="48" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">FA₃</text>` +
            `<rect x="84" y="48" width="48" height="40" rx="7" fill="#fde9c6" stroke="#d97706"/><text x="108" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">FA₂</text>` +
            `<rect x="144" y="48" width="48" height="40" rx="7" fill="#fde9c6" stroke="#d97706"/><text x="168" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">FA₁</text>` +
            `<rect x="204" y="48" width="48" height="40" rx="7" fill="#dcfce7" stroke="#15803d"/><text x="228" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">FA₀</text>` +
            `<text x="140" y="118" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">Carry ripples right-to-left across bits</text>`,
          "4-bit ripple carry chain",
        ),
      }],
      "Add 0101 (5) + 0011 (3): bit0: 1+1=10₂ (sum 0, c1); bit1: 0+1+1=10₂ (sum 0, c1); bit2: 1+0+1=10₂ (sum 0, c1); bit3: 0+0+1=1 → 1000₂ (8).",
      "Critical path delay is O(n) gate delays for an n-bit ripple adder; carry-lookahead shrinks it to O(log n).",
      "Every CPU Arithmetic Logic Unit (ALU) uses multi-bit adders for addition, subtraction (via B̄ + 1), and memory addressing.",
    );

    reg(
      "Two’s complement negative numbers",
      "Instead of wasting a code on 'negative zero', CPUs assign the top bit a NEGATIVE weight (−8 in 4-bit signed numbers).",
      "Now the exact same binary adder circuit adds positive and negative numbers seamlessly modulo 2ⁿ!",
      "Value = −bₙ₋₁·2ⁿ⁻¹ + ∑ bᵢ·2ᵢ   |   −x = (~x) + 1",
      "Invert all bits and add 1 to negate any two's complement integer.",
      [{
        title: "Negative Weight Top Bit (−8)",
        caption: "In 4 bits: weights are [−8, +4, +2, +1]. So 1101 = −8 + 4 + 1 = −3.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="26" y="40" width="50" height="44" rx="7" fill="#fee2e2" stroke="#dc2626"/><text x="51" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="#991b1b">−8</text>` +
            `<rect x="84" y="40" width="50" height="44" rx="7" fill="#d4f3e0" stroke="#15803d"/><text x="109" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">+4</text>` +
            `<rect x="142" y="40" width="50" height="44" rx="7" fill="#d4f3e0" stroke="#15803d"/><text x="167" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">+2</text>` +
            `<rect x="200" y="40" width="50" height="44" rx="7" fill="#d4f3e0" stroke="#15803d"/><text x="225" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">+1</text>` +
            `<text x="140" y="116" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">1101₂ = −8 + 4 + 0 + 1 = −3</text>`,
          "4-bit two's complement positional weights",
        ),
      }],
      [{
        title: "Wrap-Around Clock Circle",
        caption: "Adding 1 to +7 (0111) wraps cleanly across the boundary to −8 (1000) just like an odometer.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="34" y="46" width="212" height="44" rx="10" fill="#fde9c6" stroke="#d97706"/><text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#78350f">Range [−8, +7] · Only ONE zero (0000)</text>`,
          "4-bit two's complement range asymmetric",
        ),
      }],
      "Convert −5 in 4 bits: +5 = 0101 → invert 1010 → +1 = 1011 (−8+2+1 = −5). Check: 0101 + 1011 = 10000 ≡ 0 (mod 16).",
      "Range of n-bit two's complement is [−2ⁿ⁻¹, 2ⁿ⁻¹ − 1]. Signed overflow occurs iff carry-into-MSB differs from carry-out-of-MSB.",
      "Common pitfall: calling abs(INT_MIN) (-2³¹) in C/Rust/Java wraps around because +2³¹ overflows signed 32-bit range!",
    );

    reg(
      "Floating-point mantissa & exponent",
      "Like scientific notation in base 2, IEEE 754 splits bits into a sign, biased exponent (scale), and fraction mantissa (precision).",
      "Because fixed mantissa bits cover a growing gap at huge scales, large floats lose the +1 precision step before overflowing.",
      "Value = (−1)^s · (1.fraction) · 2^(E − bias)",
      "Exponent sets the spacing gap 2^(e−p); mantissa selects steps inside that octave.",
      [{
        title: "Sign | Exponent | Mantissa",
        caption: "Doubling the exponent doubles the step size between consecutive representable floats.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="20" y="44" width="38" height="42" rx="6" fill="#fee2e2" stroke="#dc2626"/><text x="39" y="69" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">S</text>` +
            `<rect x="64" y="44" width="82" height="42" rx="6" fill="#d9effd" stroke="#0284c7"/><text x="105" y="69" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">Exponent</text>` +
            `<rect x="152" y="44" width="108" height="42" rx="6" fill="#d4f3e0" stroke="#15803d"/><text x="206" y="69" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">1.Mantissa</text>` +
            `<text x="140" y="116" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">Value = ±(1 + m) × 2ᵉ</text>`,
          "IEEE 754 floating point bit layout",
        ),
      }],
      [{
        title: "Why 0.1 + 0.2 ≠ 0.3 Exactly",
        caption: "1/10 repeats forever in base 2 (0.000110011…₂), leaving tiny 1-ULP rounding dust.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#ede9fe" stroke="#6d28d9"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#4c1d95">Spacing grows every power of 2</text>`,
          "Exponent spacing growth",
        ),
      }],
      "1.5 × 2² = (1 + 1/2) × 4 = 6.0. With hidden leading 1 bit, mantissa bit pattern .100₂ stores 1.5 without wasting a bit!",
      "Subnormal numbers (E=0) omit the implicit leading 1 to represent tiny values smoothly down to zero (gradual underflow).",
      "In financial software, avoid binary floats—use exact decimal or integer cents; in ML, bfloat16 trades mantissa bits for float32's wide exponent range.",
    );

    reg(
      "Huffman tree: merge the lightest piles",
      "To compress text without losing a single letter, give frequent characters short bit codes and rare characters longer codes.",
      "Always merging the two lowest-weight nodes bottom-up guarantees no code is a prefix of another and minimizes expected bits!",
      "L_avg = ∑ pᵢ · length(codeᵢ)   ≥   H(X)",
      "Prefix-free tree leaves need zero delimiter commas between characters.",
      [{
        title: "Merge Lightest Two First",
        caption: "Combining rare letters earliest pushes them deepest (longest codes) while keeping E/T near the root.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<circle cx="140" cy="34" r="14" fill="#d4f3e0" stroke="#15803d"/><text x="140" y="38" text-anchor="middle" font-size="10.5" font-weight="800" fill="#14532d">10</text>` +
            `<line x1="128" y1="44" x2="84" y2="80" stroke="#64748b" stroke-width="2"/><line x1="152" y1="44" x2="196" y2="80" stroke="#64748b" stroke-width="2"/>` +
            `<rect x="64" y="80" width="40" height="30" rx="6" fill="#d9effd" stroke="#0284c7"/><text x="84" y="99" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">A:6</text>` +
            `<rect x="176" y="80" width="40" height="30" rx="6" fill="#fde9c6" stroke="#d97706"/><text x="196" y="99" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">B+C:4</text>`,
          "Huffman greedy tree merge",
        ),
      }],
      [{
        title: "Prefix-Free = Zero Ambiguity",
        caption: "Every codeword stops at a leaf—so decoding 01101 requires no separators.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#dcfce7" stroke="#15803d"/><text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">Frequent → 1 bit · Rare → 3+ bits</text>`,
          "Variable-length prefix-free property",
        ),
      }],
      "Weights [5, 2, 1, 1]: merge 1+1=2 → merge 2+2=4 → merge 5+4=9. Total bit-cost = 5×1 + 2×2 + 1×3 + 1×3 = 15 bits (vs 18 fixed-width).",
      "Huffman coding runs in O(k log k) using a min-heap and is provably optimal among all symbol-by-symbol prefix codes.",
      "Used inside PNG, JPEG entropy stages, ZIP/DEFLATE, and HTTP/2 HPACK headers.",
    );

    reg(
      "Shannon entropy: best 50/50 split",
      "A single yes/no question splits remaining possibilities into two buckets—each balanced 50/50 split removes exactly 1 full bit of surprise.",
      "Weighted average −∑ pᵢ log₂ pᵢ measures minimum average yes/no guesses needed to name a random outcome.",
      "H(X) = −∑ pᵢ · log₂(pᵢ)   bits",
      "Fair 50/50 binary outcomes have max 1.00 bit; skewed 90/10 outcomes average only 0.47 bits.",
      [{
        title: "Peak Surprise at 50 / 50",
        caption: "Predictable events carry low entropy; maximally uncertain 50/50 splits carry 1.0 bit.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<path d="M 32 114 Q 140 16 248 114" fill="none" stroke="#0284c7" stroke-width="3"/>` +
            `<circle cx="140" cy="65" r="5" fill="#d97706"/>` +
            `<text x="140" y="50" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">Peak 1.0 bit at p=0.5</text>` +
            `<text x="140" y="132" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">Certainty (p=0 or 1) has H = 0 bits</text>`,
          "Binary entropy curve H(p)",
        ),
      }],
      [{
        title: "Halving Search Space Each Ask",
        caption: "Asking 'top half?' cuts 8 cards → 4 → 2 → 1 in log₂(8) = 3 questions.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="28" y="46" width="224" height="44" rx="10" fill="#d9effd" stroke="#0284c7"/><text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0b4166">Balanced Split = 1.0 Bit Gained</text>`,
          "Information gain per binary split",
        ),
      }],
      "Four outcomes [1/2, 1/4, 1/8, 1/8]: H = ½(1) + ¼(2) + ⅛(3) + ⅛(3) = 1.75 bits per symbol!",
      "Shannon's Source Coding Theorem proves no lossless compressor can average fewer than H(X) bits per symbol.",
      "Decision-tree classifiers pick whichever feature split drops entropy the most (Information Gain).",
    );

    reg(
      "Minimum spanning tree (Kruskal)",
      "How do you wire every town together for the lowest total cable cost? Sort roads from cheapest to costliest and add any road that doesn't close a cycle!",
      "Because an MST connects n towns with exactly n − 1 edges and zero redundant loops, Kruskal's greedy cut rule always hits the global minimum.",
      "Total Edges = V − 1   |   Sort edges ascending, accept if Disjoint-Set find(u) ≠ find(v)",
      "Skip any road whose endpoints are already connected to avoid wasted cycles.",
      [{
        title: "Cheap Safe Bridges vs Cycles",
        caption: "Pick cheapest edges in green; skip red edges that bridge two towns already in the same tree.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<line x1="64" y1="92" x2="140" y2="42" stroke="#15803d" stroke-width="4"/>` +
            `<line x1="140" y1="42" x2="216" y2="92" stroke="#15803d" stroke-width="4"/>` +
            `<line x1="64" y1="92" x2="216" y2="92" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="5 4"/>` +
            `<circle cx="64" cy="92" r="14" fill="#d9effd" stroke="#0284c7"/><text x="64" y="96" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">A</text>` +
            `<circle cx="140" cy="42" r="14" fill="#d9effd" stroke="#0284c7"/><text x="140" y="46" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">B</text>` +
            `<circle cx="216" cy="92" r="14" fill="#d9effd" stroke="#0284c7"/><text x="216" y="96" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">C</text>` +
            `<text x="140" y="128" text-anchor="middle" font-size="10.5" font-weight="800" fill="#dc2626">Skip costly A–C cycle!</text>`,
          "Kruskal MST cycle rejection",
        ),
      }],
      [{
        title: "Cut Property Guarantees Optimality",
        caption: "The cheapest edge crossing any partition of towns is always safe to include in an MST.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#dcfce7" stroke="#15803d"/><text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">Sort edges · Union-Find in O(E log E)</text>`,
          "Kruskal union-find complexity",
        ),
      }],
      "Given edges (A-B:2, B-C:3, A-C:5): take 2, take 3 → all 3 nodes connected (cost 5), skip edge 5 because A and C already share a root.",
      "With path-compressed Union-Find, cycle checks take inverse-Ackermann α(V) ≈ O(1) time per edge.",
      "Used in power-grid backbone design, cluster linkage in data science, and broadcast spanning-tree protocols.",
    );

    reg(
      "Dynamic programming: beat greedy coins",
      "Taking the biggest coin first works for US quarters, dimes, and nickels—but fails badly on tricky coin sets like {1, 3, 4} for target 6!",
      "Greedy picks 4 + 1 + 1 (3 coins), whereas dynamic programming compares every subproblem dp[x − c] + 1 and discovers 3 + 3 (2 coins).",
      "dp[x] = 1 + min_{c ≤ x} dp[x − c]   with dp[0] = 0",
      "Cache optimal smaller sub-amounts instead of trusting local greed.",
      [{
        title: "Greedy (3 Coins) vs DP (2 Coins)",
        caption: "Picking the biggest coin traps greedy into 4+1+1 instead of balanced 3+3.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="20" y="38" width="110" height="52" rx="8" fill="#fee2e2" stroke="#dc2626"/><text x="75" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">Greedy: 4+1+1</text><text x="75" y="78" text-anchor="middle" font-size="10" fill="#dc2626">3 coins</text>` +
            `<rect x="150" y="38" width="110" height="52" rx="8" fill="#dcfce7" stroke="#15803d"/><text x="205" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">DP: 3 + 3</text><text x="205" y="78" text-anchor="middle" font-size="10" fill="#15803d">2 coins!</text>` +
            `<text x="140" y="122" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">Table dp[0..6] evaluates all choices</text>`,
          "Greedy 3 coins vs dynamic programming 2 coins",
        ),
      }],
      [{
        title: "Build Up Table 0 → Target",
        caption: "Each entry dp[x] reuses already-solved optimal counts dp[x−1], dp[x−3], dp[x−4] in O(1) lookback.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="26" y="46" width="228" height="44" rx="10" fill="#d9effd" stroke="#0284c7"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">dp=[0, 1, 2, 1, 1, 2, 2] for {1,3,4}</text>`,
          "Bottom-up DP table values",
        ),
      }],
      "Compute dp for {1,3,4}: dp[0]=0, dp[1]=1, dp[2]=2, dp[3]=1, dp[4]=1, dp[5]=2, dp[6]=min(dp[5],dp[3],dp[2])+1 = 2.",
      "Requires two hallmarks: optimal substructure (best whole uses best parts) and overlapping subproblems (cached in dp[]).",
      "Used in git diff (edit distance), route planners (Bellman-Ford), genomics sequence alignment, and compiler instruction selection.",
    );

    reg(
      "Bloom filter: hash bit probes",
      "Need to test whether a URL is malicious out of 100 million entries using only a tiny sliver of RAM? Hash each item to k bit slots and flip them to 1!",
      "If ANY probed bit is 0, the item is 100% NOT in the set (zero false negatives); if all k are 1, it is PROBABLY in the set.",
      "Zero False Negatives   |   P(FP) ≈ (1 − e^(−kn/m))^k",
      "All 1s = 'maybe yes'; any 0 = 'definitely no'.",
      [{
        title: "Probe k Independent Hash Slots",
        caption: "Hash functions map keys onto a shared bit array; collisions can light all k bits for an unseen key.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="20" y="54" width="34" height="34" fill="#d4f3e0" stroke="#15803d"/><text x="37" y="76" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">1</text>` +
            `<rect x="58" y="54" width="34" height="34" fill="#f1f5f9" stroke="#64748b"/><text x="75" y="76" text-anchor="middle" font-size="12" font-weight="800" fill="#334155">0</text>` +
            `<rect x="96" y="54" width="34" height="34" fill="#d4f3e0" stroke="#15803d"/><text x="113" y="76" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">1</text>` +
            `<rect x="134" y="54" width="34" height="34" fill="#d4f3e0" stroke="#15803d"/><text x="151" y="76" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">1</text>` +
            `<rect x="172" y="54" width="34" height="34" fill="#f1f5f9" stroke="#64748b"/><text x="189" y="76" text-anchor="middle" font-size="12" font-weight="800" fill="#334155">0</text>` +
            `<rect x="210" y="54" width="34" height="34" fill="#d4f3e0" stroke="#15803d"/><text x="227" y="76" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">1</text>` +
            `<text x="140" y="118" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0f766e">Hits a 0? Definitely absent!</text>`,
          "Bloom filter bit array lookup",
        ),
      }],
      [{
        title: "No Plain Delete in Standard Bloom",
        caption: "Clearing a bit to 0 could erase another colliding key—use Counting Bloom filters if deletions are required.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#fde9c6" stroke="#d97706"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">10 bits/item ≈ 1% false positive rate</text>`,
          "Bloom filter memory budget rule of thumb",
        ),
      }],
      "Inserting 'cat' flips bits {1, 4}. Querying 'dog' checking {1, 5} sees bit 5 = 0 → definitely absent! Querying 'bat' checking {1, 4} sees both 1 → false positive.",
      "Optimal hash count k = (m/n)·ln 2 balances array saturation against probe thoroughness.",
      "Used by Chrome Safe Browsing, RocksDB/Cassandra SSTable disk skips, and CDN one-hit-wonder caches.",
    );

    reg(
      "Vector clocks: spot concurrent events",
      "Distributed servers lack a single shared wall clock. Instead, each replica maintains a vector of counters—one per machine.",
      "Event A causally happened BEFORE B iff every component A[i] ≤ B[i] (and at least one is strictly smaller). Otherwise, neither vector dominates: they are CONCURRENT!",
      "A < B ⇔ ∀i: A[i] ≤ B[i] ∧ A ≠ B   |   Otherwise A ∥ B",
      "Neither vector all-≤ the other means concurrent edits!",
      [{
        title: "Comparing Clock Vectors Elementwise",
        caption: "[2, 1] ≤ [3, 2] shows causal ancestry; [2, 0] vs [1, 1] crosses over → concurrent!",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="20" y="40" width="106" height="44" rx="8" fill="#d4f3e0" stroke="#15803d"/><text x="73" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">[2,1] → [3,2]</text>` +
            `<rect x="154" y="40" width="106" height="44" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="207" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">[2,0] ∥ [1,1]</text>` +
            `<text x="140" y="118" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">2 &gt; 1 AND 0 &lt; 1 ⇒ Concurrent conflict!</text>`,
          "Vector clock causal vs concurrent comparison",
        ),
      }],
      [{
        title: "Three Vector Clock Rules",
        caption: "Tick local counter on event; copy own vector onto sent message; take elementwise max + local tick on receive.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="28" y="46" width="224" height="44" rx="10" fill="#d9effd" stroke="#0284c7"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">Recv: V[i] = max(V[i], Msg[i])</text>`,
          "Vector clock merge rule on message receive",
        ),
      }],
      "Compare [2, 1, 0] and [1, 2, 0]: index 0 is 2 > 1, index 1 is 1 < 2 → neither dominates → concurrent!",
      "Mattern (1988) & Fidge (1988) proved vector clocks capture the exact partial order of Lamport's happened-before relation.",
      "Used by Amazon Dynamo shopping carts and distributed versioned stores to detect conflicting offline edits rather than silently overwriting them.",
    );

    reg(
      "CRDT merge: converge without a boss",
      "A Conflict-Free Replicated Data Type (CRDT) lets phones edit offline and sync peer-to-peer in ANY arrival order with zero central coordinator!",
      "Why? Every merge runs an associative, commutative, idempotent join (like per-replica max for a Grow-Only Counter)—making duplicate or reordered sync harmless.",
      "merge(A, B) = max_i(A[i], B[i])   |   Idempotent · Commutative · Associative",
      "Because max(x, x) = x, receiving the same packet twice never double-counts!",
      [{
        title: "Per-Slot Max Beats Blind Addition",
        caption: "Adding deltas fails if a message arrives twice; taking slotwise max across replicas converges cleanly.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="22" y="38" width="96" height="44" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="70" y="64" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">[A:3, B:1]</text>` +
            `<rect x="162" y="38" width="96" height="44" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="210" y="64" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">[A:2, B:4]</text>` +
            `<text x="140" y="116" text-anchor="middle" font-size="11" font-weight="800" fill="#15803d">Merge = [max(3,2), max(1,4)] = [3, 4] → Sum 7</text>`,
          "G-Counter slotwise max merge",
        ),
      }],
      [{
        title: "Join-Semilattice Guarantees",
        caption: "Every merge moves strictly upward in a finite lattice, guaranteeing strong eventual consistency.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="28" y="46" width="224" height="44" rx="10" fill="#dcfce7" stroke="#15803d"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">A⊔B = B⊔A and A⊔A = A (no double count!)</text>`,
          "Join semilattice algebraic properties",
        ),
      }],
      "Phone A has [3,1] and Phone B has [2,4]. Merging gives [max(3,2), max(1,4)] = [3,4], total 7 regardless of sync order.",
      "For decrements (PN-Counter), keep two G-Counters (P minus N). Text editors use RGA / LSEQ sequence CRDTs.",
      "Powers Figma multiplayer cursors, Apple Notes sync, and Redis Enterprise active-active geo-replication.",
    );

    reg(
      "Break the deadlock cycle",
      "Two workers freeze forever when Worker 1 holds Lock A waiting for Lock B while Worker 2 holds Lock B waiting for Lock A.",
      "Deadlock demands four simultaneous conditions—imposing one global lock order (always acquire Lock A before Lock B) breaks circular wait permanently!",
      "Coffman 4: Mutual Exclusion + Hold&Wait + No Preemption + Circular Wait",
      "Global lock numbering prevents cycles by topological ordering.",
      [{
        title: "Circular Wait Freeze",
        caption: "A closed loop in the wait-for graph guarantees nobody can make progress.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="28" y="46" width="76" height="42" rx="8" fill="#fee2e2" stroke="#dc2626"/><text x="66" y="71" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">Task 1</text>` +
            `<rect x="176" y="46" width="76" height="42" rx="8" fill="#fee2e2" stroke="#dc2626"/><text x="214" y="71" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">Task 2</text>` +
            `<path d="M 108 54 Q 140 32 172 54" fill="none" stroke="#dc2626" stroke-width="2.5"/>` +
            `<path d="M 172 80 Q 140 102 108 80" fill="none" stroke="#dc2626" stroke-width="2.5"/>` +
            `<text x="140" y="124" text-anchor="middle" font-size="10.5" font-weight="800" fill="#991b1b">Both hold one lock &amp; wait on the other!</text>`,
          "Two-thread deadlock cycle diagram",
        ),
      }],
      [{
        title: "Order Locks: Always Lower ID First",
        caption: "Because every edge goes low→high, no directed cycle can ever close in the graph.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="28" y="46" width="224" height="44" rx="10" fill="#dcfce7" stroke="#15803d"/><text x="140" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">Acquire min(A,B) → max(A,B) ⇒ Cycle-Free</text>`,
          "Lock ordering breaks circular wait",
        ),
      }],
      "Transfer($50, acc1, acc2) and Transfer($20, acc2, acc1): lock min(acc1,acc2) first! Then both grab acc1 before acc2—zero deadlock.",
      "Operating systems also detect deadlocks via Banker's algorithm or kill/rollback victims in SQL databases.",
      "Dining Philosophers is the classic model: breaking symmetry (last philosopher picks up right chopstick first) kills the cycle.",
    );

    reg(
      "B-Tree node split: promote the middle",
      "Databases store billions of sorted keys inside shallow, wide disk pages (B-Trees) so lookup hits disk only 3–4 times.",
      "When a node overflows its max fanout, split its keys into a smaller left half and bigger right half—and push ONLY the middle separator key upward!",
      "Split M keys → Left (⌊M/2⌋) + Promote Middle + Right (⌈M/2⌉−1)",
      "B-Trees grow UPWARD from splits, keeping every leaf at identical depth.",
      [{
        title: "Overflow Node Splits Around Median",
        caption: "Keys [10, 20, 30] in a max-2 node promote median 20 up to parent and leave [10] & [30].",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="112" y="24" width="56" height="30" rx="6" fill="#d4f3e0" stroke="#15803d"/><text x="140" y="43" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">20 ↑</text>` +
            `<line x1="126" y1="54" x2="74" y2="84" stroke="#64748b" stroke-width="2"/><line x1="154" y1="54" x2="206" y2="84" stroke="#64748b" stroke-width="2"/>` +
            `<rect x="44" y="84" width="60" height="32" rx="6" fill="#d9effd" stroke="#0284c7"/><text x="74" y="104" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0b4166">[10]</text>` +
            `<rect x="176" y="84" width="60" height="32" rx="6" fill="#fde9c6" stroke="#d97706"/><text x="206" y="104" text-anchor="middle" font-size="11.5" font-weight="800" fill="#78350f">[30]</text>`,
          "B-Tree middle key promotion split",
        ),
      }],
      [{
        title: "Shallow Height O(log_B N)",
        caption: "A branching factor B = 1,000 indexes 1,000,000,000 rows in height just 3!",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#d9effd" stroke="#0284c7"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">Every leaf stays at the exact same depth</text>`,
          "Balanced B-Tree depth property",
        ),
      }],
      "Insert 25 into full [10, 20, 30]: sorted [10, 20, 25, 30] promotes 20 (or 25), leaving balanced children on both sides.",
      "B+Trees (PostgreSQL/InnoDB) copy middle keys up when splitting leaves and link all leaves sequentially for fast range scans.",
      "Random UUID primary keys scatter B-Tree inserts across random pages and fragment caches compared to monotonic/time-prefixed IDs.",
    );

    reg(
      "Event loop: microtasks before timers",
      "JavaScript runs your synchronous call stack to empty first—then drains the ENTIRE microtask queue (Promises) before touching macrotasks like setTimeout!",
      "Knowing this strict priority explains why Promise.resolve().then(...) always cuts ahead of setTimeout(..., 0).",
      "1. Call Stack  →  2. Drain ALL Microtasks (Promises)  →  3. One Macrotask (Timer)",
      "Microtasks generated during microtasks ALSO run before timers!",
      [{
        title: "Three Queues, Strict Priority",
        caption: "Call stack finishes first; then VIP microtasks drain completely before the next timer fires.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="18" y="44" width="72" height="44" rx="8" fill="#d4f3e0" stroke="#15803d"/><text x="54" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="#14532d">1. Stack</text>` +
            `<rect x="100" y="44" width="80" height="44" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">2. Promises</text>` +
            `<rect x="190" y="44" width="72" height="44" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="226" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">3. Timer</text>`,
          "JS event loop stack microtask macrotask priority",
        ),
      }],
      [{
        title: "Avoid Infinite Microtask Loops",
        caption: "Chaining infinite Promise microtasks starves rendering frames and UI clicks because the queue must empty first.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="28" y="46" width="224" height="44" rx="10" fill="#fee2e2" stroke="#dc2626"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">Microtasks drain 100% before render/timers</text>`,
          "Microtask starvation warning",
        ),
      }],
      "Sync log('A') → setTimeout(log('C'), 0) → Promise.then(log('B')) → Sync log('D') prints: A, D, B, C!",
      "Between each macrotask turn, browsers may perform style/layout/paint; Node.js additionally runs process.nextTick ahead of Promise microtasks.",
      "Used by React batching and async/await schedulers—knowing queue order prevents subtle race bugs in UI tests.",
    );

    reg(
      "Turing machine: unary addition stepper",
      "Alan Turing proved that an astonishingly tiny machine—just a paper tape, a read/write head, and a small state table—can compute anything any supercomputer can.",
      "To add two tally strings like 11 + 111, simply overwrite the '+' separator with '1', erase the final '1' at the right end, and halt!",
      "11 + 111  →  replace '+' with '1'  →  erase trailing '1'  →  11111",
      "Finite states + tape memory = universal computation.",
      [{
        title: "Read / Write / Move Tape Head",
        caption: "Each transition reads symbol under the head, writes a new symbol, steps L or R, and switches state.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<rect x="28" y="54" width="36" height="36" fill="#d9effd" stroke="#0284c7"/><text x="46" y="77" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">1</text>` +
            `<rect x="64" y="54" width="36" height="36" fill="#d9effd" stroke="#0284c7"/><text x="82" y="77" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">1</text>` +
            `<rect x="100" y="54" width="36" height="36" fill="#fde9c6" stroke="#d97706" stroke-width="2.5"/><text x="118" y="77" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">+</text>` +
            `<rect x="136" y="54" width="36" height="36" fill="#d9effd" stroke="#0284c7"/><text x="154" y="77" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">1</text>` +
            `<rect x="172" y="54" width="36" height="36" fill="#d9effd" stroke="#0284c7"/><text x="190" y="77" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">1</text>` +
            `<rect x="208" y="54" width="36" height="36" fill="#f1f5f9" stroke="#64748b"/><text x="226" y="77" text-anchor="middle" font-size="12" font-weight="800" fill="#475569">_</text>` +
            `<text x="140" y="120" text-anchor="middle" font-size="10.5" font-weight="800" fill="#b45309">Overwrite '+' → '1', erase tail '1'</text>`,
          "Turing machine unary addition tape",
        ),
      }],
      [{
        title: "Church-Turing Thesis",
        caption: "Any algorithm expressible in Python, C, or lambda calculus can run on a 2-symbol Turing machine.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="30" y="46" width="220" height="44" rx="10" fill="#ede9fe" stroke="#6d28d9"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#4c1d95">δ(state, symbol) → (newSym, L/R, nextState)</text>`,
          "Turing transition function",
        ),
      }],
      "Tape 11+11 → q0 skips 1s right → reads '+' writes '1', enters q1 → skips 1s to '_' → backs left one step to q2 → erases trailing '1' → 1111!",
      "Decidability limits (the Halting Problem) show no Turing machine can decide whether every arbitrary program halts.",
      "Modern CPUs implement random-access Turing machines with finite registers plus addressable RAM.",
    );

    reg(
      "Zero-knowledge proof: 3-coloring check",
      "How do you convince someone you solved a hard graph 3-coloring puzzle WITHOUT revealing even one vertex's actual color?",
      "Randomly permute all 3 colors every round, lock them in boxes, and open ONLY the single edge the verifier asks for!",
      "Completeness (honest passes) · Soundness (cheater caught) · Zero-Knowledge (permutation hides solution)",
      "A cheater fails at least 1/|E| per round—50 rounds cuts cheating below 10⁻¹⁰!",
      [{
        title: "Re-Shuffle Colors & Open 1 Edge",
        caption: "Fresh random color permutations turn every opened pair into two random unequal colors—teaching nothing global.",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1"/>` +
            `<line x1="78" y1="68" x2="198" y2="68" stroke="#15803d" stroke-width="5"/>` +
            `<circle cx="78" cy="68" r="20" fill="#fde68a" stroke="#d97706" stroke-width="2"/><text x="78" y="73" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">C1</text>` +
            `<circle cx="198" cy="68" r="20" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/><text x="198" y="73" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">C2</text>` +
            `<text x="140" y="118" text-anchor="middle" font-size="10.5" font-weight="800" fill="#15803d">C1 ≠ C2 verified · Other nodes stay sealed</text>`,
          "Zero-knowledge 3-coloring single edge check",
        ),
      }],
      [{
        title: "Why Fresh Shuffles Matter",
        caption: "Without re-shuffling colors between edge queries, inspecting multiple edges would slowly leak the full coloring!",
        svgHtml: svgWrap(
          `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>` +
            `<rect x="28" y="46" width="224" height="44" rx="10" fill="#d4f3e0" stroke="#15803d"/><text x="140" y="72" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">Fresh random π every round = 0 leaked bits</text>`,
          "Zero knowledge simulator property",
        ),
      }],
      "For a 6-edge graph, a dishonest prover has ≤ 5/6 chance per round. After 30 independent rounds, (5/6)³⁰ ≈ 0.4%.",
      "Because graph 3-coloring is NP-complete, Goldreich-Micali-Wigderson (1986) showed every NP statement has a zero-knowledge proof!",
      "Powers privacy-preserving authentication, anonymous credentials, and zk-SNARK rollups.",
    );

    for (const list of Object.values(Experiments)) {
      for (const ch of list) {
        if (CS_EXPLANATIONS[ch.name] && !ch.explanation) {
          ch.explanation = CS_EXPLANATIONS[ch.name];
        }
      }
    }
  }
})();
