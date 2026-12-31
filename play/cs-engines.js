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
  add("learning", "Forward pass: tune a neuron", "3-6", ({ B, E, stage, solution, feedback }, round) => {
    const cases = [
      { x: [2, 1], target: 5, sol: [2, 1, 0] },
      { x: [1, 3], target: 7, sol: [1, 2, 0] },
      { x: [2, 2], target: 6, sol: [2, 1, 0] },
    ];
    const c = cases[round % cases.length];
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
      // Inputs -> Neuron body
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
      // Mini ReLU plot on right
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
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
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
  add("learning", "Backpropagation: trace the blame", "hs", ({ B, E, stage, solution, feedback }, round) => {
    const cases = [
      { x: 2, w: 3, b: 1, y: 3 },   // z=7, err=+4, dL/dw=16, dL/db=8 -> move w-, b-
      { x: -2, w: 1, b: 2, y: 4 },  // z=0, err=-4, dL/dw=+16, dL/db=-8 -> move w-, b+
      { x: 3, w: 0, b: 1, y: 7 },   // z=1, err=-6, dL/dw=-36, dL/db=-12 -> move w+, b+
    ];
    const c = cases[round % cases.length];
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
      // Forward chain boxes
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
      // Backward gradient red/green arrows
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
        if (ok) B.sfx?.win();
        else if (pickW && pickB) B.sfx?.boing();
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
  add("learning", "Transformer attention spotlight", "ms", ({ B, E, stage, solution, feedback }, round) => {
    const scenarios = [
      {
        sentence: "The trophy didn’t fit the suitcase because IT was too big.",
        goalIdx: 0,
        keys: [
          { word: "trophy", k: [2, 0] },
          { word: "suitcase", k: [0, 2] },
          { word: "fit", k: [-1, -1] },
        ],
      },
      {
        sentence: "The trophy didn’t fit the suitcase because IT was too small.",
        goalIdx: 1,
        keys: [
          { word: "trophy", k: [2, 0] },
          { word: "suitcase", k: [0, 2] },
          { word: "fit", k: [-1, -1] },
        ],
      },
    ];
    const sc = scenarios[round % scenarios.length];
    let q = [0, 0];
    const bars = E("div", { class: "cs-nodes" });
    const qRow = E("div", { class: "choices" });
    const presets = [
      { label: "Size-Big [2, 0]", v: [2, 0] },
      { label: "Container [0, 2]", v: [0, 2] },
      { label: "Action [-1, -1]", v: [-1, -1] },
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
        if (ok) B.sfx?.win();
        else if (q[0] || q[1]) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Attention locked onto "${sc.keys[sc.goalIdx].word}" (${Math.round(weights[sc.goalIdx] * 100)}%)! Matching q·k boosts softmax weight.`
        : `Read the clue in "IT was too ${sc.goalIdx === 0 ? "big" : "small"}" and aim the query vector for "IT" to the matching word.`;
    }
    stage.append(E("h2", { text: sc.sentence }), bars, qRow);
    solution(`Choose Query ${presets[sc.goalIdx].label}\nScaled dot-product attention: α = softmax(q·Kᵀ / √d).\nAligning q with k_${sc.keys[sc.goalIdx].word} puts >80% spotlight on "${sc.keys[sc.goalIdx].word}".`);
    paint(true);
  });

  // 1d. XOR with a Hidden Layer (Feature Lift)
  add("learning", "Solve XOR with a hidden layer", "7-12", ({ B, E, stage, solution, feedback }) => {
    const inputs = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]];
    const gateFns = {
      OR: (a, b) => a | b,
      AND: (a, b) => a & b,
      NAND: (a, b) => (a & b ? 0 : 1),
      NOR: (a, b) => (a | b ? 0 : 1),
    };
    const names = Object.keys(gateFns);
    let h1 = "AND", h2 = "AND", outG = "OR";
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
        if (score === 4) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = score === 4
        ? "★ All 4 XOR corners solved! Two hidden linear gates lift XOR into linearly separable features."
        : `${score} / 4 corners match XOR. Tap each neuron to cycle its gate.`;
    }
    stage.append(E("h2", { text: "Combine two hidden neurons to compute XOR" }), pickers, table);
    solution("Hidden 1 = OR, Hidden 2 = NAND, Output = AND\n(Also valid: Hidden 1 = NAND, Hidden 2 = OR, Output = AND, or NOR + AND → NOR).\nMinsky-Papert theorem: XOR is not linearly separable in 1 layer, but 1 hidden layer solves it.");
    paint(true);
  });

  // 1e. Bellman Q-Value Backup (Reinforcement Learning)
  add("learning", "Bellman backup: value from treasure", "ug", ({ B, E, stage, solution, feedback }, round) => {
    const reward = [8, 12, 16][round % 3];
    const gamma = 0.5;
    const expected = [reward * 0.25, reward * 0.5, reward];
    const vals = [0, 0, reward];
    const corridor = compactSvg("Dungeon corridor showing discounted treasure wave", "0 0 540 96", "min(13dvh,92px)");
    const strip = E("div", { class: "cs-nodes" });
    function paint(silent, wrongOrder = false) {
      const ok = vals[0] === expected[0] && vals[1] === expected[1];
      corridor.replaceChildren();
      const xs = [90, 270, 450];
      for (let i = 0; i < 2; i++) {
        const lit = vals[i] === expected[i];
        shape(corridor, "line", { x1: xs[i + 1] - 62, y1: 48, x2: xs[i] + 68, y2: 48, stroke: lit ? "#d97706" : "#94a3b8", "stroke-width": 4, "stroke-dasharray": lit ? "none" : "5 4" });
        shape(corridor, "polygon", { points: `${xs[i] + 60},48 ${xs[i] + 72},41 ${xs[i] + 72},55`, fill: lit ? "#d97706" : "#94a3b8" });
        shape(corridor, "text", { x: (xs[i] + xs[i + 1]) / 2, y: 34, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "var(--ink,#334155)" }, `× γ (${gamma})`);
      }
      vals.forEach((v, i) => {
        const barH = Math.max(4, Math.round((v / reward) * 44));
        shape(corridor, "rect", { x: xs[i] - 58, y: 14, width: 116, height: 68, rx: 14, fill: v === expected[i] ? "#fef3c7" : "#f1f5f9", stroke: v === expected[i] ? "#d97706" : "#94a3b8", "stroke-width": 2.5 });
        shape(corridor, "rect", { x: xs[i] + 28, y: 72 - barH, width: 18, height: barH, rx: 4, fill: "#f59e0b" });
        shape(corridor, "text", { x: xs[i] - 12, y: 42, "text-anchor": "middle", "font-size": 12, fill: "#334155" }, i === 2 ? "💎 Goal" : "Room " + (i + 1));
        shape(corridor, "text", { x: xs[i] - 12, y: 63, "text-anchor": "middle", "font-size": 15, "font-weight": "bold", fill: "#1e293b" }, `V=${v}`);
      });
      strip.replaceChildren(
        ...vals.map((v, i) =>
          E("button", {
            class: "cs-tile" + (v === expected[i] ? " cs-hit" : ""),
            disabled: i === 2,
            onclick: () => {
              if (i === 0 && vals[1] === 0) {
                paint(false, true);
                return;
              }
              vals[i] = Math.round(gamma * vals[i + 1]);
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
        if (ok) B.sfx?.win();
        else if (wrongOrder) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Bellman fixed point reached! V = [${expected.join(", ")}] with discount γ = ${gamma}.`
        : wrongOrder
          ? "Room 2 still has V = 0! Pull the treasure into Room 2 first, then backward into Room 1."
          : "Tap Room 2 first, then Room 1, to ripple future treasure value backward (γ = 0.5).";
    }
    stage.append(E("h2", { text: `Pull treasure value (${reward}) back with discount γ = 0.5` }), corridor, strip);
    solution(`1. Tap Room 2 → V₂ = 0.5 × ${reward} = ${expected[1]}\n2. Tap Room 1 → V₁ = 0.5 × ${expected[1]} = ${expected[0]}\nBellman optimality equation: V*(s) = max_a [R(s,a) + γ V*(s')].`);
    paint(true);
  });

  // 1f. Multi-Armed Bandit (Explore vs Exploit / UCB) — NO UCB spoiler!
  add("learning", "Bandit machines: explore vs exploit", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const arms = [
      { name: "🍎 Apple", pulls: 4, sum: 2.0 },
      { name: "🍇 Grape", pulls: 1, sum: 0.7 },
      { name: "🍋 Lemon", pulls: 1, sum: 0.85 },
    ];
    if (round % 2) { arms[1].sum = 0.9; arms[2].sum = 0.4; }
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
      const curBest = scores.indexOf(Math.max(...scores));
      chart.replaceChildren();
      shape(chart, "line", { x1: 30, y1: 92, x2: 490, y2: 92, stroke: "#94a3b8", "stroke-width": 2 });
      const maxH = Math.max(2.6, ...scores);
      arms.forEach((a, i) => {
        const cx = 110 + i * 150;
        const avg = a.sum / a.pulls;
        const bon = Math.sqrt((2 * Math.log(t)) / a.pulls);
        const avgPx = (avg / maxH) * 72;
        const bonPx = (bon / maxH) * 72;
        // Uncertainty bonus halo bar stacked above observed average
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
        if (picked === best) B.sfx?.win();
        else B.sfx?.boing();
      }
      feedback.textContent = picked === best
        ? `★ Smart UCB choice: ${arms[best].name}! Strong average plus a tall uncertainty halo wins the tie between exploring and exploiting.`
        : picked >= 0
          ? "Look at the tallest total bar (green average + dashed blue uncertainty bonus) — fewer tries give a bigger exploration halo!"
          : "Compare each machine’s average plus its blue uncertainty bonus, then tap the UCB1 pick!";
      void curBest;
    }
    stage.append(E("h2", { text: "Which machine gives the highest Average + Uncertainty Bonus?" }), chart, tray);
    solution(`${arms[best].name} (UCB = ${initialScores[best].toFixed(2)})\nUCB1(i) = μ̂ᵢ + √(2 ln t / nᵢ) achieves O(log T) regret.`);
    paint(true);
  });

  // =========================================================================
  // 2. BITS, ERROR CORRECTION, CRYPTO & COMPRESSION
  // =========================================================================

  // 2a. Binary Full-Adder Ripple Carry (boolean)
  add("boolean", "Ripple-carry binary adder", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const target = [5, 6, 7][round % 3];
    let A = [0, 0, 1], Bv = [0, 0, 0];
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
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ ${aVal} + ${bVal} = ${target}! Each bit position computes sum = a⊕b⊕c_in and carry = majority(a,b,c_in).`
        : `Flip bits in A and B (both > 0) so A + B = ${target}.`;
    }
    stage.append(E("h2", { text: `Build two positive binary numbers that add to ${target}` }), grid, out);
    const aSol = Math.floor(target / 2), bSol = target - aSol;
    solution(`A = ${aSol} (${aSol.toString(2).padStart(3, "0")}), B = ${bSol} (${bSol.toString(2).padStart(3, "0")}) → ${target}\nFull adder: sᵢ = aᵢ ⊕ bᵢ ⊕ cᵢ, cᵢ₊₁ = (aᵢ∧bᵢ) ∨ (cᵢ∧(aᵢ⊕bᵢ)).`);
    paint(true);
  });

  // 2b. Hamming(7,4) Error-Correcting Code (terminals) — NO Bit #N spoiler!
  add("terminals", "Hamming(7,4): heal the flipped bit", "ug", ({ B, E, stage, solution, feedback }, round) => {
    const clean = [0, 1, 1, 0, 0, 1, 1];
    const brokenPos = [3, 5, 6, 7][round % 4];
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
        E("div", {}, [E("small", { text: "Parity 1 (1,3,5,7)" }), E("strong", { text: p1 ? "🔴 Odd (+1)" : "🟢 Even" })]),
        E("div", {}, [E("small", { text: "Parity 2 (2,3,6,7)" }), E("strong", { text: p2 ? "🔴 Odd (+2)" : "🟢 Even" })]),
        E("div", {}, [E("small", { text: "Parity 4 (4,5,6,7)" }), E("strong", { text: p4 ? "🔴 Odd (+4)" : "🟢 Even" })]),
        E("div", {}, [E("small", { text: "Binary (p4 p2 p1)" }), E("strong", { text: ok ? "000 · Clean!" : `${p4}${p2}${p1}₂` })]),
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
        if (ok) B.sfx?.win();
        else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ Codeword healed! All 3 parity checks are even (syndrome 000)."
        : "Add the weights (1, 2, 4) of the red Odd parity lamps to find the flipped bit!";
    }
    stage.append(E("h2", { text: "A cosmic ray flipped 1 bit! Use parity lamps to heal it." }), lamps, row);
    solution(`Flip Bit #${brokenPos}\nParity checks on positions (1,3,5,7), (2,3,6,7), (4,5,6,7) give binary syndrome ${brokenPos.toString(2).padStart(3, "0")}₂ = ${brokenPos}.\nHamming(7,4) has minimum distance d=3, correcting any 1-bit error.`);
    paint(true);
  });

  // 2c. Two's Complement Signed Integers (computers)
  add("computers", "Two’s complement negative numbers", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const target = [-5, -3, -6, -1][round % 4];
    const weights = [-8, 4, 2, 1];
    const bits = [0, 0, 0, 0];
    const wheel = compactSvg("4-bit two's complement circular wrap wheel", "0 0 540 108", "min(16dvh,106px)");
    const row = E("div", { class: "cs-bit-row" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const val = bits.reduce((s, b, i) => s + b * weights[i], 0);
      const ok = val === target;
      wheel.replaceChildren();
      // 16-tick signed wrap line / ring from -8 to +7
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
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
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
  add("computers", "Floating-point mantissa & exponent", "ug", ({ B, E, stage, solution, feedback }, round) => {
    const targets = [
      { goal: -3, bits: [1, 1, 0, 1, 0] },
      { goal: 1.5, bits: [0, 0, 1, 1, 0] },
      { goal: 2.5, bits: [0, 1, 0, 0, 1] },
    ];
    const t = targets[round % targets.length];
    const bits = [0, 0, 1, 0, 0];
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
      // Bit bar [S | EE | FF]
      const colors = ["#fca5a5", "#fde68a", "#fde68a", "#bae6fd", "#bae6fd"];
      bits.forEach((b, i) => {
        shape(lineSvg, "rect", { x: 110 + i * 64, y: 8, width: 58, height: 28, rx: 7, fill: b ? colors[i] : "#f1f5f9", stroke: "#475569", "stroke-width": 1.5 });
        shape(lineSvg, "text", { x: 139 + i * 64, y: 27, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: "#1e293b" }, `${labels[i].split(" ")[0]}:${b}`);
      });
      // Number line [-8 .. +8]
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
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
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
  add("internet", "Diffie-Hellman secret paint mixing", "hs", ({ B, E, stage, solution, feedback }, round) => {
    const p = 23, g = 5;
    const a = [6, 4, 3][round % 3];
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

      solution(`1. Alice sends A = ${g}^${a} mod ${p} = ${A}; Bob (b=${bChoice}) sends B = ${g}^${bChoice} mod ${p} = ${Bv}\n2. Shared secret S = ${A}^${bChoice} mod ${p} = ${Bv}^${a} mod ${p} = ${S}\nEve only sees A=${A} and B=${Bv}; finding a or b is the Discrete Logarithm problem.`);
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
  add("algorithms", "Huffman tree: merge the lightest piles", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const startPiles = [
      [["A", 5], ["B", 2], ["C", 1], ["D", 4]],
      [["A", 6], ["B", 3], ["C", 2], ["D", 1]],
    ][round % 2];
    let piles = startPiles.map(([name, w]) => ({ name, w }));
    let picked = [], cost = 0, merges = [];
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
        if (ok) B.sfx?.win();
        else if (done) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? "★ Optimal prefix-free Huffman code! Always merging the two smallest weights minimizes expected code length."
        : done
          ? `Cost ${cost} > optimal ${optCost}. Restart and always merge the two lightest piles!`
          : "Tap two piles to merge them into one branch.";
    }
    const reset = E("button", { text: "↺ Reset piles", onclick: () => { piles = startPiles.map(([n, w]) => ({ name: n, w })); picked = []; cost = 0; merges = []; paint(); } });
    stage.append(E("h2", { text: "Merge two piles at a time to build the shortest code" }), tray, readout, reset);
    solution(`Always merge the two lightest piles.\nOptimal total bit cost = ${optCost} (avg ${(optCost / startPiles.reduce((s, [, w]) => s + w, 0)).toFixed(2)} bits/symbol).\nHuffman’s greedy algorithm is provably optimal among prefix-free codes.`);
    paint(true);
  });

  // 2g. Shannon Entropy & Optimal Yes/No Split (computation)
  add("computation", "Shannon entropy: best 50/50 split", "hs", ({ B, E, stage, solution, feedback, shuffle }, round) => {
    const sets = [
      { items: [["🌞", 4], ["🌧️", 2], ["❄️", 1], ["🌈", 1]], best: "🌞 vs {🌧️,❄️,🌈}" },
      { items: [["🐱", 8], ["🐶", 4], ["🦊", 2], ["🦉", 2]], best: "🐱 vs {🐶,🦊,🦉}" },
    ];
    const s = sets[round % sets.length];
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
      // Fulcrum & beam
      shape(scaleSvg, "polygon", { points: "185,95 200,62 215,95", fill: "#64748b" });
      shape(scaleSvg, "line", { x1: 85, y1: 62 - tilt, x2: 315, y2: 62 + tilt, stroke: "#334155", "stroke-width": 5, "stroke-linecap": "round" });
      shape(scaleSvg, "rect", { x: 45, y: 36 - tilt, width: 80, height: 24, rx: 8, fill: "#fde9c6", stroke: "#d97706", "stroke-width": 2 });
      shape(scaleSvg, "rect", { x: 275, y: 36 + tilt, width: 80, height: 24, rx: 8, fill: "#d9effd", stroke: "#0284c7", "stroke-width": 2 });
      shape(scaleSvg, "text", { x: 85, y: 52 - tilt, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, pick < 0 ? "Yes ?" : `${Math.round((100 * sel.left) / total)}%`);
      shape(scaleSvg, "text", { x: 315, y: 52 + tilt, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, pick < 0 ? "No ?" : `${Math.round((100 * sel.right) / total)}%`);
      // Bit gain gauge on right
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
        if (chosen?.ok) B.sfx?.win();
        else B.sfx?.boing();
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
  add("algorithms", "Minimum spanning tree (Kruskal)", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const coords = [[80, 140], [220, 50], [220, 220], [380, 50], [460, 140]];
    const edges = round % 2 === 0
      ? [[0, 1, 2], [0, 2, 4], [1, 2, 3], [1, 3, 5], [2, 3, 1], [3, 4, 2], [2, 4, 6]]
      : [[0, 1, 1], [0, 2, 5], [1, 2, 2], [1, 3, 4], [2, 3, 3], [3, 4, 2], [2, 4, 7]];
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
        if (ok) B.sfx?.win();
        else if (hasCycle) B.sfx?.boing();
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
  add("algorithms", "Dynamic programming: beat greedy coins", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const coins = round % 2 === 0 ? [1, 3, 4] : [1, 4, 5];
    const target = round % 2 === 0 ? 6 : 8;
    const dp = Array(target + 1).fill(Infinity);
    dp[0] = 0;
    for (let x = 1; x <= target; x++)
      for (const c of coins) if (x >= c) dp[x] = Math.min(dp[x], dp[x - c] + 1);
    let bag = [];
    const tray = E("div", { class: "choices" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const sum = bag.reduce((a, b) => a + b, 0);
      const ok = sum === target && bag.length === dp[target];
      out.textContent = `Sum = ${sum} / ${target} · Coins used: ${bag.length} [${bag.join(" + ") || "none"}]`;
      out.classList.toggle("matched", ok);
      if (!silent) {
        if (ok) B.sfx?.win();
        else if (sum > target) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Optimal ${dp[target]} coins! Greedy picks ${coins[2]} first and needs 3 coins, while DP finds ${dp[target]}.`
        : sum > target
          ? "Over target! Tap Reset and try a smarter combination."
          : sum === target
            ? `You made ${target} in ${bag.length} coins — can you beat greedy in just ${dp[target]} coins?`
            : `Tap coins [${coins.join(", ")}] to make ${target} in the fewest coins.`;
    }
    coins.forEach((c) => tray.append(E("button", { text: `💰 +${c}`, onclick: () => { bag.push(c); paint(); } })));
    tray.append(E("button", { text: "↺ Reset", onclick: () => { bag = []; paint(); } }));
    stage.append(E("h2", { text: `Make ${target} with the fewest coins from {${coins.join(", ")}}` }), tray, out);
    solution(`Use ${coins[1]} + ${coins[1]} = ${target} (${dp[target]} coins)\nDP table dp[0..${target}] = [${dp.join(", ")}].\nGreedy takes ${coins[2]} first and uses 3 coins; DP solves optimal substructure.`);
    paint(true);
  });

  // 3c. Bloom Filter Hash Probes (algorithms)
  add("algorithms", "Bloom filter: hash bit probes", "ug", ({ B, E, stage, solution, feedback }, round) => {
    const items = [
      { name: "🐱 Cat", h: [1, 4], color: "#0284c7" },
      { name: "🦊 Fox", h: [3, 6], color: "#ea580c" },
    ];
    const query = round % 2 === 0
      ? { name: "🦉 Owl", h: [1, 6], present: "maybe" }
      : { name: "🐸 Frog", h: [2, 4], present: "no" };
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
        if (ok) B.sfx?.win();
        else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? query.present === "maybe"
          ? "★ False positive! Both bits 1 and 6 were lit by Cat & Fox — Bloom filters never have false negatives, only false positives."
          : "★ Definitely absent! Bit 2 is 0, so Frog could never have been inserted."
        : choice
          ? `Follow the purple dashed lasers to bits ${query.h.join(" and ")}!`
          : `Inserted Cat {1,4} & Fox {3,6}. Watch where ${query.name}’s laser probes land.`;
    }
    stage.append(E("h2", { text: `Check Bloom filter for ${query.name} (hashes ${query.h.join(", ")})` }), laserSvg, btns);
    solution(`${query.present === "maybe" ? "Possibly in set (false positive)" : "Definitely NOT in set"}\nBits at ${query.h.join(", ")} are [${query.h.map((i) => bits[i]).join(", ")}].\nSpace-efficient membership: 0 false negatives, false positive rate ≈ (1 − e^(−kn/m))^k.`);
    paint(true);
  });

  // 3d. Vector Clocks & Concurrency (distributed)
  add("distributed", "Vector clocks: spot concurrent events", "ms", ({ B, E, stage, solution, feedback }, round) => {
    const scenarios = [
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
    ];
    const sc = scenarios[round % scenarios.length];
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
      shape(spacetime, "text", { x: 26, y: 34, "font-size": 15 }, "🦊");
      shape(spacetime, "line", { x1: 58, y1: 30, x2: 500, y2: 30, stroke: "#cbd5e1", "stroke-width": 3 });
      shape(spacetime, "text", { x: 26, y: 80, "font-size": 15 }, "🦉");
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
        if (ok) B.sfx?.win();
        else if (picked.length === 2) B.sfx?.boing();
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
  add("distributed", "Byzantine quorum: survive traitors", "phd", ({ B, E, stage, solution, feedback }, round) => {
    const f = 1 + (round % 2);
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
      // Draw nodes along left & overlap breakdown bar on right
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
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Safe BFT quorum of ${needed}! Any two quorums share ≥ ${f + 1} nodes, so ≥ 1 honest node always witnesses both.`
        : `With n = ${n} and f = ${f} traitors, pick the smallest safe quorum size (2f + 1).`;
    }
    stage.append(E("h2", { text: `Pick the smallest safe quorum for n = ${n} nodes (f = ${f} Byzantine)` }), ring, tray, out);
    solution(`Select ${needed} nodes (= 2f + 1)\nTwo quorums of size 2f+1 among 3f+1 nodes overlap in at least (4f+2)−(3f+1) = f+1 nodes, ensuring ≥1 honest intersection (PBFT / Lamport-Shostak-Pease).`);
    paint(true);
  });

  // 3f. CRDT G-Counter Convergence (distributed)
  add("distributed", "CRDT merge: converge without a boss", "ms", ({ B, E, stage, solution, feedback, shuffle }, round) => {
    const a = [3 + (round % 2), 1], b = [2, 4 + (round % 2)];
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
        if (sel?.ok) B.sfx?.win();
        else B.sfx?.boing();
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
  add("systems", "Break the deadlock cycle", "7-12", ({ B, E, stage, solution, feedback }) => {
    let p1Order = ["🔑 Lock 1", "🔐 Lock 2"];
    let p2Order = ["🔐 Lock 2", "🔑 Lock 1"];
    const waitSvg = compactSvg("Wait-for cycle graph between two cooks and two locks", "0 0 540 105", "min(15dvh,102px)");
    const board = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const deadlocked = p1Order[0] !== p2Order[0];
      waitSvg.replaceChildren();
      // Draw 4 nodes: Cook 1 (110,28), Lock 1 (410,28), Cook 2 (410,78), Lock 2 (110,78)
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
        ? "⚠️ Deadlock! Cook 1 holds Lock 1 waiting for Lock 2; Cook 2 holds Lock 2 waiting for Lock 1."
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
        if (!deadlocked) B.sfx?.win();
        else B.sfx?.whoosh();
      }
      feedback.textContent = !deadlocked
        ? "★ Circular wait broken! Global lock ordering eliminates Coffman’s 4th deadlock condition."
        : "Tap either cook to reverse their lock order so both acquire locks in the same global order.";
    }
    stage.append(E("h2", { text: "Stop the two cooks from deadlocking over two locks" }), waitSvg, board, out);
    solution("Give both cooks the same lock order (Lock 1 → Lock 2 or Lock 2 → Lock 1).\nCoffman’s 4 conditions: mutual exclusion, hold & wait, no preemption, circular wait. Total lock ordering prevents circular wait.");
    paint(true);
  });

  // 3h. B-Tree Node Split on Overflow (backend)
  add("backend", "B-Tree node split: promote the middle", "ug", ({ B, E, stage, solution, feedback }, round) => {
    const keys = round % 2 === 0 ? [10, 20, 25, 30] : [5, 14, 19, 28];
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
        if (ok) B.sfx?.win();
        else B.sfx?.boing();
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
  add("web", "Event loop: microtasks before timers", "ug", ({ B, E, stage, solution, feedback, shuffle }) => {
    const order = ["Sync console.log", "Promise.then (microtask)", "setTimeout(0) (macrotask)"];
    let step = 0;
    const loopSvg = compactSvg("Browser Event Loop queues", "0 0 540 94", "min(14dvh,94px)");
    const slots = E("div", { class: "path" }, order.map((_, i) => E("span", { text: "Step " + (i + 1) })));
    const tray = E("div", { class: "choices" });
    function drawLoop() {
      loopSvg.replaceChildren();
      const boxes = [
        [90, "Call Stack", step >= 1 ? "✓ Sync" : "Sync log", step >= 1],
        [270, "Microtasks", step >= 2 ? "✓ Promise" : "Promise.then", step >= 2],
        [450, "Macrotasks", step >= 3 ? "✓ Timer" : "setTimeout(0)", step >= 3],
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
            if (step === 3) B.sfx?.win();
            else B.sfx?.pop();
            feedback.textContent = step === 3
              ? "★ Exact browser event loop order! Sync → Microtask queue → Macrotask queue."
              : "Great! What runs next?";
          },
        }),
      ),
    );
    drawLoop();
    stage.append(E("h2", { text: "Tap tasks in the exact order the browser runs them" }), loopSvg, slots, tray);
    solution(order.join(" → ") + "\nHTML Event Loop spec: after each task completes, the microtask checkpoint drains all Promises before the next timer or paint.");
  });

  // 3j. Interactive Turing Machine Tape Stepper (computation)
  add("computation", "Turing machine: unary addition stepper", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const startTape = round % 2 === 0 ? ["1", "+", "1", "_"] : ["1", "1", "+", "1", "_"];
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
        if (done) B.sfx?.win();
        else B.sfx?.pop();
      }
      if (done) feedback.textContent = "★ Unary addition complete on a universal tape machine!";
    }
    stage.append(E("h2", { text: "Step the Turing machine rule that matches (state, symbol)" }), tapeEl, status, tray);
    solution("Follow (state, symbol): skip 1s in q0 → change + to 1 (q1) → scan to blank _ → step left (q2) → erase final 1 and HALT.\nChurch-Turing thesis: simple local tape rules capture all effectively computable functions.");
    paint(true);
  });

  // 3k. Zero-Knowledge Proof: 3-Coloring Edge Verifier (computation) — require 3 DISTINCT edges!
  add("computation", "Zero-knowledge proof: 3-coloring check", "phd", ({ B, E, stage, solution, feedback }) => {
    const coords = [[90, 60], [340, 60], [90, 200], [340, 200]];
    const edges = [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3]];
    const baseColors = [0, 1, 1, 2];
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
      meter.textContent = `Distinct edges verified: ${count} / 3 · Max cheater survival: ${cheatProb.toFixed(0)}%`;
      meter.classList.toggle("matched", count >= 3);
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
        if (count >= 3) B.sfx?.win();
        else if (duplicateTap) B.sfx?.boing();
        else B.sfx?.pop();
      }
      feedback.textContent = count >= 3
        ? "★ Convinced with zero knowledge! Colors re-shuffled every round across 3 distinct edges, so you never learned the secret coloring."
        : duplicateTap
          ? "You already tested that edge! Tap a different edge so a cheater can’t hide a bad coloring elsewhere."
          : "Tap 3 different edges to peek at just their endpoints (colors re-shuffle every round!).";
    }
    stage.append(E("h2", { text: "Verify 3 different edges without ever seeing the whole coloring" }), board, meter);
    solution("Tap any 3 distinct edges to test.\nCompleteness: honest prover always passes. Soundness: a fake coloring fails with prob ≥ 1/|E| per round. Zero-Knowledge: random color permutation reveals no information (Goldreich-Micali-Wigderson).");
    paint(true);
  });
})();
