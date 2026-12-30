// Deep interactive CS, ML, Algorithms, Distributed Systems, Systems, Web & Theory
// labs. Every lab runs a live mathematical/algorithmic model with direct tap play
// and computes its worked solution dynamically from the current board.
(() => {
  const { svg, shape } = LessonKit;

  function add(subject, name, tier, play) {
    (Experiments[subject] ||= []).push({ name, tier, play });
  }

  // =========================================================================
  // 1. MACHINE LEARNING & AI (learning)
  // =========================================================================

  // 1a. Forward pass: tune neuron weights
  add("learning", "Forward pass: tune a neuron", "3-6", ({ E, stage, solution, feedback }, round) => {
    const cases = [
      { x: [2, 1], target: 5, sol: [2, 1, 0] },
      { x: [1, 3], target: 7, sol: [1, 2, 0] },
      { x: [2, 2], target: 6, sol: [2, 1, 0] },
    ];
    const c = cases[round % cases.length];
    let w1 = 0, w2 = 0, b = 0;
    const out = E("output", { class: "lab-output" });
    const row = E("div", { class: "cs-nodes" });
    function paint() {
      const pre = w1 * c.x[0] + w2 * c.x[1] + b;
      const y = Math.max(0, pre);
      const ok = y === c.target;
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
      feedback.textContent = ok
        ? "★ Exact lantern brightness! Weights scale inputs and ReLU keeps negatives at 0."
        : "Tap + or − on the neuron weights until the output matches the goal.";
    }
    stage.append(E("h2", { text: "Tune weights so the neuron lights to " + c.target }), row, out);
    solution(`Set w₁=${c.sol[0]}, w₂=${c.sol[1]}, b=${c.sol[2]}\nForward pass: y = max(0, w₁x₁ + w₂x₂ + b) = ${c.target}.\nUndergrad note: A single ReLU neuron computes a piecewise-linear half-space activation.`);
    paint();
  });

  // 1b. Backpropagation: trace the blame (chain rule)
  add("learning", "Backpropagation: trace the blame", "deep", ({ E, stage, solution, feedback }, round) => {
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
    const graph = E("div", { class: "model-state" }, [
      E("div", {}, [E("small", { text: "Input x" }), E("strong", { text: String(c.x) })]),
      E("div", {}, [E("small", { text: "Prediction z = wx+b" }), E("strong", { text: String(z) })]),
      E("div", {}, [E("small", { text: "Target y" }), E("strong", { text: String(c.y) })]),
      E("div", {}, [E("small", { text: "Loss (z−y)²" }), E("strong", { text: String(err * err) })]),
    ]);
    const controls = E("div", { class: "cs-nodes" });
    function paint() {
      const ok = pickW === bestW && pickB === bestB;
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
      feedback.textContent = ok
        ? `★ Chain rule nailed! ∂L/∂w = ${dLdw}, ∂L/∂b = ${dLdb}; stepping opposite the gradient shrinks loss.`
        : pickW && pickB
          ? "Check the sign of x! When x is negative, increasing w lowers z."
          : "Pick the downhill direction for both w and b.";
    }
    stage.append(E("h2", { text: "Which way should w and b step to shrink the loss?" }), graph, controls);
    solution(`w → ${bestW === "down" ? "Smaller" : "Bigger"}, b → ${bestB === "down" ? "Smaller" : "Bigger"}\n∂L/∂z = 2(z−y) = ${2 * err}\n∂L/∂w = (∂L/∂z)·x = ${dLdw} → step ${bestW}\n∂L/∂b = ∂L/∂z = ${dLdb} → step ${bestB}`);
    paint();
  });

  // 1c. Transformer Attention Spotlight
  add("learning", "Transformer attention spotlight", "deep", ({ E, stage, solution, feedback }, round) => {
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
    function paint() {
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
      feedback.textContent = ok
        ? `★ Attention focused on "${sc.keys[sc.goalIdx].word}" (${Math.round(weights[sc.goalIdx] * 100)}%)! Matching q·k raises softmax weight.`
        : `Aim the query vector for "IT" so attention spotlights "${sc.keys[sc.goalIdx].word}".`;
    }
    stage.append(E("h2", { text: sc.sentence }), bars, qRow);
    solution(`Choose Query ${presets[sc.goalIdx].label}\nScaled dot-product attention: α = softmax(q·Kᵀ / √d).\nAligning q with k_${sc.keys[sc.goalIdx].word} puts >80% spotlight on "${sc.keys[sc.goalIdx].word}".`);
    paint();
  });

  // 1d. XOR with a Hidden Layer (Feature Lift)
  add("learning", "Solve XOR with a hidden layer", "7-12", ({ E, stage, solution, feedback }) => {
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
    function paint() {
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
      feedback.textContent = score === 4
        ? "★ All 4 XOR corners solved! Two hidden linear gates lift XOR into linearly separable features."
        : `${score} / 4 corners match XOR. Tap each neuron to cycle its gate.`;
    }
    stage.append(E("h2", { text: "Combine two hidden neurons to compute XOR" }), pickers, table);
    solution("Hidden 1 = OR, Hidden 2 = NAND, Output = AND\n(Also valid: Hidden 1 = NAND, Hidden 2 = OR, Output = AND, or NOR + AND → NOR).\nMinsky-Papert theorem: XOR is not linearly separable in 1 layer, but 1 hidden layer solves it.");
    paint();
  });

  // 1e. Bellman Q-Value Backup (Reinforcement Learning)
  add("learning", "Bellman backup: value from treasure", "deep", ({ E, stage, solution, feedback }, round) => {
    const reward = [8, 12, 16][round % 3];
    const gamma = 0.5;
    const expected = [reward * 0.25, reward * 0.5, reward];
    const vals = [0, 0, reward];
    const strip = E("div", { class: "cs-nodes" });
    function paint() {
      const ok = vals[0] === expected[0] && vals[1] === expected[1];
      strip.replaceChildren(
        ...vals.map((v, i) =>
          E("button", {
            class: "cs-tile" + (v === expected[i] ? " cs-hit" : ""),
            disabled: i === 2,
            onclick: () => {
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
      feedback.textContent = ok
        ? `★ Bellman fixed point reached! V = [${expected.join(", ")}] with discount γ = ${gamma}.`
        : "Tap Room 2 first, then Room 1, to pull future treasure value backward (γ = 0.5).";
    }
    stage.append(E("h2", { text: `Pull treasure value (${reward}) back with discount γ = 0.5` }), strip);
    solution(`1. Tap Room 2 → V₂ = 0.5 × ${reward} = ${expected[1]}\n2. Tap Room 1 → V₁ = 0.5 × ${expected[1]} = ${expected[0]}\nBellman optimality equation: V*(s) = max_a [R(s,a) + γ V*(s')].`);
    paint();
  });

  // 1f. Multi-Armed Bandit (Explore vs Exploit / UCB)
  add("learning", "Bandit machines: explore vs exploit", "7-12", ({ E, stage, solution, feedback }, round) => {
    const arms = [
      { name: "🍎 Apple", mean: 0.5, pulls: 4, sum: 2 },
      { name: "🍇 Grape", mean: 0.7, pulls: 1, sum: 0.7 },
      { name: "🍋 Lemon", mean: 0.85, pulls: 1, sum: 0.85 },
    ];
    if (round % 2) { arms[1].sum = 0.9; arms[1].mean = 0.9; arms[2].sum = 0.4; arms[2].mean = 0.4; }
    const total = arms.reduce((s, a) => s + a.pulls, 0);
    const ucb = (a) => a.sum / a.pulls + Math.sqrt((2 * Math.log(total)) / a.pulls);
    const scores = arms.map(ucb);
    const best = scores.indexOf(Math.max(...scores));
    let picked = -1;
    const tray = E("div", { class: "cs-nodes" });
    function paint() {
      tray.replaceChildren(
        ...arms.map((a, i) =>
          E("button", {
            class: "cs-tile" + (picked === i ? (i === best ? " cs-hit" : " try-again") : ""),
            onclick: () => { picked = i; paint(); },
          }, [
            E("strong", { text: a.name }),
            E("small", { text: `avg ${(a.sum / a.pulls).toFixed(2)} (${a.pulls} tries)` }),
            E("small", { text: `UCB = ${scores[i].toFixed(2)}` }),
          ]),
        ),
      );
      feedback.textContent = picked === best
        ? `★ Best UCB choice: ${arms[best].name}! High average + uncertainty bonus balances explore & exploit.`
        : picked >= 0
          ? "Compare both the average AND how few tries it has (the UCB bonus)."
          : "Tap the machine that UCB1 picks next.";
    }
    stage.append(E("h2", { text: "Which machine should an explorer try next (UCB1)?" }), tray);
    solution(`${arms[best].name} (UCB = ${scores[best].toFixed(2)})\nUCB1(i) = μ̂ᵢ + √(2 ln t / nᵢ) achieves O(log T) regret.`);
    paint();
  });

  // =========================================================================
  // 2. BITS, ERROR CORRECTION, CRYPTO & COMPRESSION
  // =========================================================================

  // 2a. Binary Full-Adder Ripple Carry (boolean)
  add("boolean", "Ripple-carry binary adder", "7-12", ({ E, stage, solution, feedback }, round) => {
    const target = [5, 6, 7][round % 3];
    let A = [0, 0, 1], B = [0, 0, 0];
    const grid = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const aVal = A[0] * 4 + A[1] * 2 + A[2];
      const bVal = B[0] * 4 + B[1] * 2 + B[2];
      let carry = 0;
      const carries = [0, 0, 0];
      for (let i = 2; i >= 0; i--) {
        const s = A[i] + B[i] + carry;
        carry = s >= 2 ? 1 : 0;
        carries[i] = carry;
      }
      const sum = aVal + bVal;
      const ok = sum === target && aVal > 0 && bVal > 0;
      out.textContent = `${aVal} (${A.join("")}) + ${bVal} (${B.join("")}) = ${sum} (${sum.toString(2).padStart(4, "0")}) · Carries [${carries.join(",")}]`;
      out.classList.toggle("matched", ok);
      grid.replaceChildren(
        ...[["Number A", A], ["Number B", B]].map(([label, bits]) =>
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
      feedback.textContent = ok
        ? `★ ${aVal} + ${bVal} = ${target}! Each bit position computes sum = a⊕b⊕c_in and carry = majority(a,b,c_in).`
        : `Flip bits in A and B (both > 0) so A + B = ${target}.`;
    }
    stage.append(E("h2", { text: `Build two positive binary numbers that add to ${target}` }), grid, out);
    const aSol = Math.floor(target / 2), bSol = target - aSol;
    solution(`A = ${aSol} (${aSol.toString(2).padStart(3, "0")}), B = ${bSol} (${bSol.toString(2).padStart(3, "0")}) → ${target}\nFull adder: sᵢ = aᵢ ⊕ bᵢ ⊕ cᵢ, cᵢ₊₁ = (aᵢ∧bᵢ) ∨ (cᵢ∧(aᵢ⊕bᵢ)).`);
    paint();
  });

  // 2b. Hamming(7,4) Error-Correcting Code (terminals)
  add("terminals", "Hamming(7,4): heal the flipped bit", "deep", ({ E, stage, solution, feedback }, round) => {
    // Valid codeword for data [1,0,1,1] at positions 3,5,6,7 -> [0,1,1,0,0,1,1] (1-indexed)
    const clean = [0, 1, 1, 0, 0, 1, 1];
    const brokenPos = [3, 5, 6, 7][round % 4]; // 1-indexed bit flipped
    const bits = clean.slice();
    bits[brokenPos - 1] ^= 1;
    const lamps = E("div", { class: "model-state" });
    const row = E("div", { class: "cs-bit-row" });
    function paint() {
      const p1 = bits[0] ^ bits[2] ^ bits[4] ^ bits[6];
      const p2 = bits[1] ^ bits[2] ^ bits[5] ^ bits[6];
      const p4 = bits[3] ^ bits[4] ^ bits[5] ^ bits[6];
      const syndrome = p1 + 2 * p2 + 4 * p4;
      const ok = syndrome === 0;
      lamps.replaceChildren(
        E("div", {}, [E("small", { text: "Parity 1 (1,3,5,7)" }), E("strong", { text: p1 ? "🔴 Odd" : "🟢 Even" })]),
        E("div", {}, [E("small", { text: "Parity 2 (2,3,6,7)" }), E("strong", { text: p2 ? "🔴 Odd" : "🟢 Even" })]),
        E("div", {}, [E("small", { text: "Parity 4 (4,5,6,7)" }), E("strong", { text: p4 ? "🔴 Odd" : "🟢 Even" })]),
        E("div", {}, [E("small", { text: "Syndrome" }), E("strong", { text: syndrome ? "Bit #" + syndrome : "0 · Clean!" })]),
      );
      row.replaceChildren(
        ...bits.map((b, i) =>
          E("button", {
            class: "cs-tile" + (ok ? " cs-hit" : ""),
            onclick: () => { bits[i] ^= 1; paint(); },
          }, [E("small", { text: "#" + (i + 1) }), E("strong", { text: String(b) })]),
        ),
      );
      feedback.textContent = ok
        ? "★ Codeword healed! All 3 parity checks are even (syndrome 000)."
        : `Add the failing parity weights (1, 2, 4): syndrome points straight to Bit #${syndrome}. Tap it!`;
    }
    stage.append(E("h2", { text: "A cosmic ray flipped 1 bit! Use parity lamps to heal it." }), lamps, row);
    solution(`Flip Bit #${brokenPos}\nParity checks on positions (1,3,5,7), (2,3,6,7), (4,5,6,7) give binary syndrome ${brokenPos.toString(2).padStart(3, "0")}₂ = ${brokenPos}.\nHamming(7,4) has minimum distance d=3, correcting any 1-bit error.`);
    paint();
  });

  // 2c. Two's Complement Signed Integers (computers)
  add("computers", "Two’s complement negative numbers", "7-12", ({ E, stage, solution, feedback }, round) => {
    const target = [-5, -3, -6, -1][round % 4];
    const weights = [-8, 4, 2, 1];
    const bits = [0, 0, 0, 0];
    const row = E("div", { class: "cs-bit-row" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const val = bits.reduce((s, b, i) => s + b * weights[i], 0);
      const ok = val === target;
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
      feedback.textContent = ok
        ? `★ ${bits.join("")}₂ = ${target}! Making the top bit −8 lets one adder handle positives and negatives.`
        : `Tap the 4 bits (weights −8, +4, +2, +1) to make ${target}.`;
    }
    const solBits = ((target + 16) % 16).toString(2).padStart(4, "0");
    stage.append(E("h2", { text: `Build ${target} in 4-bit two’s complement` }), row, out);
    solution(`${solBits}₂ = ${target}\nWeights: −8·b₃ + 4·b₂ + 2·b₁ + 1·b₀ = ${target}.\nRange of n-bit two’s complement is [−2ⁿ⁻¹, 2ⁿ⁻¹−1].`);
    paint();
  });

  // 2d. IEEE-754 Toy Floating Point (computers)
  add("computers", "Floating-point mantissa & exponent", "deep", ({ E, stage, solution, feedback }, round) => {
    const targets = [
      { goal: -3, bits: [1, 1, 0, 1, 0] },   // -1 * 1.5 * 2^1 = -3
      { goal: 1.5, bits: [0, 0, 1, 1, 0] },  // +1 * 1.5 * 2^0 = 1.5
      { goal: 2.5, bits: [0, 1, 0, 0, 1] },  // +1 * 1.25 * 2^1 = 2.5
    ];
    const t = targets[round % targets.length];
    const bits = [0, 0, 1, 0, 0];
    const labels = ["Sign ±", "Exp 2", "Exp 1", "Frac ½", "Frac ¼"];
    const row = E("div", { class: "cs-bit-row" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const sign = bits[0] ? -1 : 1;
      const exp = bits[1] * 2 + bits[2] - 1;
      const mant = 1 + bits[3] * 0.5 + bits[4] * 0.25;
      const val = sign * mant * 2 ** exp;
      const ok = val === t.goal;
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
      feedback.textContent = ok
        ? `★ Exact floating-point match (${t.goal})! Scientific notation in base 2.`
        : `Flip Sign, Exponent (bias 1), and Mantissa bits to build ${t.goal}.`;
    }
    stage.append(E("h2", { text: `Build ${t.goal} in 5-bit floating point` }), row, out);
    solution(`Bits ${t.bits.join("")} → ${t.goal}\nFormula: (−1)^s × (1 + f₁/2 + f₂/4) × 2^(e − 1).\nIEEE-754 trades uniform spacing for huge dynamic range.`);
    paint();
  });

  // 2e. Diffie-Hellman Paint Mixing & Modular Key Exchange (internet)
  add("internet", "Diffie-Hellman secret paint mixing", "3-6", ({ E, stage, solution, feedback }, round) => {
    const p = 23, g = 5;
    const a = [6, 4, 3][round % 3], b = [15, 7, 5][round % 3];
    const modPow = (base, exp, mod) => { let r = 1; for (let i = 0; i < exp; i++) r = (r * base) % mod; return r; };
    const A = modPow(g, a, p), B = modPow(g, b, p), S = modPow(B, a, p);
    let step = 0;
    const cards = E("div", { class: "model-state" });
    const btn = E("button", {
      class: "primary",
      onclick: () => {
        step = step < 3 ? step + 1 : 0;
        paint();
      },
    });
    const labels = [
      "1. Mix public yellow (g=5) with secret colors",
      "2. Trade public mixes across the open wire",
      "3. Mix your secret into your friend’s mix",
      "★ Shared secret unlocked!",
    ];
    function paint() {
      cards.replaceChildren(
        E("div", {}, [E("small", { text: "🦊 Alice (secret a=" + a + ")" }), E("strong", { text: step === 0 ? "Public g=5" : step < 3 ? `Sends A = ${A}` : `Secret S = ${S}` })]),
        E("div", {}, [E("small", { text: "👀 Eve on wire" }), E("strong", { text: step < 2 ? "Sees g=5, p=23" : `Sees A=${A}, B=${B} (stuck!)` })]),
        E("div", {}, [E("small", { text: "🦉 Bob (secret b=" + b + ")" }), E("strong", { text: step === 0 ? "Public g=5" : step < 3 ? `Sends B = ${B}` : `Secret S = ${S}` })]),
      );
      btn.textContent = step < 3 ? "▶ " + labels[step] : "↺ Mix again";
      feedback.textContent = step === 3
        ? `★ Both reach S = ${S} (g^(ab) mod ${p}), while Eve cannot un-mix paint (Discrete Log hardness)!`
        : "Tap the step button to watch Alice and Bob agree on a secret in public.";
    }
    stage.append(E("h2", { text: "Make a shared secret even while Eve watches the wire" }), cards, btn);
    solution(`1. Alice computes A = ${g}^${a} mod ${p} = ${A}; Bob computes B = ${g}^${b} mod ${p} = ${B}\n2. Exchange A and B publicly\n3. Shared secret S = B^a mod p = A^b mod p = ${S}\nSecurity relies on the Discrete Logarithm / CDH assumption.`);
    paint();
  });

  // 2f. Huffman Coding: Merge the Two Lightest Piles (algorithms)
  add("algorithms", "Huffman tree: merge the lightest piles", "7-12", ({ E, stage, solution, feedback }, round) => {
    const startPiles = [
      [["A", 5], ["B", 2], ["C", 1], ["D", 4]],
      [["A", 6], ["B", 3], ["C", 2], ["D", 1]],
    ][round % 2];
    let piles = startPiles.map(([name, w]) => ({ name, w }));
    let picked = [], cost = 0, merges = [];
    const tray = E("div", { class: "cs-nodes" });
    const readout = E("output", { class: "lab-output" });
    // Compute optimal Huffman merge cost
    const optPiles = startPiles.map(([, w]) => w);
    let optCost = 0;
    while (optPiles.length > 1) {
      optPiles.sort((x, y) => x - y);
      const m = optPiles.shift() + optPiles.shift();
      optCost += m;
      optPiles.push(m);
    }
    function paint() {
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
      feedback.textContent = ok
        ? "★ Optimal prefix-free Huffman code! Always merging the two smallest weights minimizes expected code length."
        : done
          ? `Cost ${cost} > optimal ${optCost}. Restart and always merge the two lightest piles!`
          : "Tap two piles to merge them into one branch.";
    }
    const reset = E("button", { text: "↺ Reset piles", onclick: () => { piles = startPiles.map(([n, w]) => ({ name: n, w })); picked = []; cost = 0; merges = []; paint(); } });
    stage.append(E("h2", { text: "Merge two piles at a time to build the shortest code" }), tray, readout, reset);
    solution(`Always merge the two lightest piles.\nOptimal total bit cost = ${optCost} (avg ${(optCost / startPiles.reduce((s, [, w]) => s + w, 0)).toFixed(2)} bits/symbol).\nHuffman’s greedy algorithm is provably optimal among prefix-free codes.`);
    paint();
  });

  // 2g. Shannon Entropy & Optimal Yes/No Split (computation)
  add("computation", "Shannon entropy: best 50/50 split", "deep", ({ E, stage, solution, feedback }, round) => {
    const sets = [
      { items: [["🌞", 4], ["🌧️", 2], ["❄️", 1], ["🌈", 1]], best: "🌞 vs {🌧️,❄️,🌈}" },
      { items: [["🐱", 8], ["🐶", 4], ["🦊", 2], ["🦉", 2]], best: "🐱 vs {🐶,🦊,🦉}" },
    ];
    const s = sets[round % sets.length];
    const total = s.items.reduce((a, [, w]) => a + w, 0);
    const H = -s.items.reduce((a, [, w]) => a + (w / total) * Math.log2(w / total), 0);
    const choices = [
      { label: s.best, left: s.items[0][1], right: total - s.items[0][1] },
      { label: `{${s.items[0][0]},${s.items[1][0]}} vs {${s.items[2][0]},${s.items[3][0]}}`, left: s.items[0][1] + s.items[1][1], right: s.items[2][1] + s.items[3][1] },
      { label: `${s.items[3][0]} vs rest`, left: s.items[3][1], right: total - s.items[3][1] },
    ];
    let pick = -1;
    const tray = E("div", { class: "cs-nodes" });
    function paint() {
      tray.replaceChildren(
        ...choices.map((c, i) =>
          E("button", {
            class: "cs-tile" + (pick === i ? (i === 0 ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = i; paint(); },
          }, [
            E("strong", { text: c.label }),
            E("small", { text: `${Math.round((100 * c.left) / total)}% / ${Math.round((100 * c.right) / total)}%` }),
          ]),
        ),
      );
      feedback.textContent = pick === 0
        ? `★ Exact 50% / 50% split gains 1 full bit of information! Entropy H = ${H.toFixed(2)} bits.`
        : pick > 0
          ? "Uneven splits gain less than 1 bit per question. Look for the 50% / 50% split!"
          : `Entropy H = ${H.toFixed(2)} bits. Which first yes/no question gains 1 full bit?`;
    }
    stage.append(E("h2", { text: "Pick the first yes/no question that splits probability 50/50" }), tray);
    solution(`${s.best} (50% / 50%)\nShannon entropy H(X) = −∑ pᵢ log₂ pᵢ = ${H.toFixed(2)} bits — the lower bound on average yes/no questions.`);
    paint();
  });

  // =========================================================================
  // 3. ALGORITHMS, DISTRIBUTED SYSTEMS, OS, DB, WEB & THEORY
  // =========================================================================

  // 3a. Minimum Spanning Tree — Kruskal's Algorithm (algorithms)
  add("algorithms", "Minimum spanning tree (Kruskal)", "7-12", ({ E, stage, solution, feedback }, round) => {
    const coords = [[80, 140], [220, 50], [220, 220], [380, 50], [460, 140]];
    const edges = round % 2 === 0
      ? [[0, 1, 2], [0, 2, 4], [1, 2, 3], [1, 3, 5], [2, 3, 1], [3, 4, 2], [2, 4, 6]]
      : [[0, 1, 1], [0, 2, 5], [1, 2, 2], [1, 3, 4], [2, 3, 3], [3, 4, 2], [2, 4, 7]];
    // Compute MST weight via Kruskal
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
    function paint() {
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
        shape(g, "text", { x: mx, y: my + 5, "text-anchor": "middle", "font-size": 15, "font-weight": "bold" }, w);
      });
      const colors = ["#ef8d7d", "#89c9ab", "#8bb8dd", "#d4a2d1", "#f2c560"];
      coords.forEach(([x, y], i) => {
        shape(board, "circle", { cx: x, cy: y, r: 18, fill: colors[find(i)], stroke: "#223d3a", "stroke-width": 3 });
        shape(board, "text", { x, y: y + 6, "text-anchor": "middle", "font-size": 16, "font-weight": "bold" }, String.fromCharCode(65 + i));
      });
      feedback.textContent = ok
        ? `★ Minimum spanning tree built (cost ${total})! Kruskal’s cut property guarantees global optimality.`
        : hasCycle
          ? "That bridge closes a loop (cycle)! Tap a loop bridge to remove it."
          : `Bridges cost ${total}. Connect all 5 islands using the cheapest cycle-free bridges (goal ${optWeight}).`;
    }
    stage.append(E("h2", { text: "Tap bridges to connect all 5 islands at minimum cost" }), board);
    solution(`Pick bridges: ${opt.map((e) => `${String.fromCharCode(65 + e[0])}–${String.fromCharCode(65 + e[1])}(${e[2]})`).join(", ")}\nTotal MST weight = ${optWeight}.\nKruskal’s algorithm runs in O(E log E) with Union-Find.`);
    paint();
  });

  // 3b. Dynamic Programming Coin Change (algorithms)
  add("algorithms", "Dynamic programming: beat greedy coins", "7-12", ({ E, stage, solution, feedback }, round) => {
    const coins = round % 2 === 0 ? [1, 3, 4] : [1, 4, 5];
    const target = round % 2 === 0 ? 6 : 8;
    // Exact DP
    const dp = Array(target + 1).fill(Infinity);
    dp[0] = 0;
    for (let x = 1; x <= target; x++)
      for (const c of coins) if (x >= c) dp[x] = Math.min(dp[x], dp[x - c] + 1);
    let bag = [];
    const tray = E("div", { class: "choices" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const sum = bag.reduce((a, b) => a + b, 0);
      const ok = sum === target && bag.length === dp[target];
      out.textContent = `Sum = ${sum} / ${target} · Coins used: ${bag.length} [${bag.join(" + ") || "none"}]`;
      out.classList.toggle("matched", ok);
      feedback.textContent = ok
        ? `★ Optimal ${dp[target]} coins! Greedy picks ${coins[2]} first and needs 3 coins, while DP finds ${dp[target]}.`
        : sum > target
          ? "Over target! Tap Reset coins and try a smarter combination."
          : sum === target
            ? `You made ${target} in ${bag.length} coins — can you beat greedy in just ${dp[target]} coins?`
            : `Tap coins [${coins.join(", ")}] to make ${target} in the fewest coins.`;
    }
    coins.forEach((c) => tray.append(E("button", { text: `🪙 +${c}`, onclick: () => { bag.push(c); paint(); } })));
    tray.append(E("button", { text: "↺ Reset", onclick: () => { bag = []; paint(); } }));
    stage.append(E("h2", { text: `Make ${target} with the fewest coins from {${coins.join(", ")}}` }), tray, out);
    solution(`Use ${coins[1]} + ${coins[1]} = ${target} (${dp[target]} coins)\nDP table dp[0..${target}] = [${dp.join(", ")}].\nGreedy takes ${coins[2]} first and uses 3 coins; DP solves optimal substructure.`);
    paint();
  });

  // 3c. Bloom Filter Hash Probes (algorithms)
  add("algorithms", "Bloom filter: hash bit probes", "deep", ({ E, stage, solution, feedback }, round) => {
    const items = [
      { name: "🐱 Cat", h: [1, 4] },
      { name: "🦊 Fox", h: [3, 6] },
    ];
    const query = round % 2 === 0
      ? { name: "🦉 Owl", h: [1, 6], present: "maybe" }
      : { name: "🐸 Frog", h: [2, 4], present: "no" };
    const bits = Array(8).fill(0);
    items.forEach((it) => it.h.forEach((i) => (bits[i] = 1)));
    let choice = "";
    const row = E("div", { class: "cs-bit-row" });
    bits.forEach((b, i) =>
      row.append(
        E("div", { class: "cs-tile" + (query.h.includes(i) ? " cs-hit" : "") }, [
          E("small", { text: "b" + i }),
          E("strong", { text: String(b) }),
        ]),
      ),
    );
    const btns = E("div", { class: "choices" });
    function paint() {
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
      feedback.textContent = ok
        ? query.present === "maybe"
          ? "★ False positive! Both bits 1 and 6 were set by Cat & Fox — Bloom filters never have false negatives, only false positives."
          : "★ Definitely absent! Bit 2 is 0, so Frog could never have been inserted."
        : choice
          ? `Check bits ${query.h.join(" and ")} in the 8-bit filter above!`
          : `Inserted Cat {1,4} & Fox {3,6}. Query ${query.name} hashes to {${query.h.join(",")}}.`;
    }
    stage.append(E("h2", { text: `Check Bloom filter for ${query.name} (hashes ${query.h.join(", ")})` }), row, btns);
    solution(`${query.present === "maybe" ? "Possibly in set (false positive)" : "Definitely NOT in set"}\nBits at ${query.h.join(", ")} are [${query.h.map((i) => bits[i]).join(", ")}].\nSpace-efficient membership: 0 false negatives, false positive rate ≈ (1 − e^(−kn/m))^k.`);
    paint();
  });

  // 3d. Vector Clocks & Concurrency (distributed)
  add("distributed", "Vector clocks: spot concurrent events", "deep", ({ E, stage, solution, feedback }, round) => {
    const scenarios = [
      {
        events: [
          { id: "e1", who: "🦊 Fox", vc: [1, 0] },
          { id: "e2", who: "🦊 Fox", vc: [2, 0] },
          { id: "e3", who: "🦉 Owl", vc: [0, 1] },
          { id: "e4", who: "🦉 Owl (after e1)", vc: [1, 2] },
        ],
        pair: ["e2", "e4"],
      },
      {
        events: [
          { id: "e1", who: "🦊 Fox", vc: [1, 0] },
          { id: "e2", who: "🦉 Owl", vc: [0, 1] },
          { id: "e3", who: "🦊 Fox (after e2)", vc: [2, 1] },
          { id: "e4", who: "🦉 Owl", vc: [0, 2] },
        ],
        pair: ["e3", "e4"],
      },
    ];
    const sc = scenarios[round % scenarios.length];
    let picked = [];
    const leq = (a, b) => a[0] <= b[0] && a[1] <= b[1];
    const concurrent = (a, b) => !leq(a, b) && !leq(b, a);
    const tray = E("div", { class: "cs-nodes" });
    function paint() {
      let ok = false;
      if (picked.length === 2) {
        const [u, v] = picked.map((i) => sc.events[i]);
        ok = concurrent(u.vc, v.vc);
      }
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
      feedback.textContent = ok
        ? "★ Concurrent pair! Neither vector is ≤ the other in every coordinate (V(a) ∥ V(b))."
        : picked.length === 2
          ? "One of those causally happened before the other (every entry is ≤). Pick an incomparable pair!"
          : "Tap two events that happened concurrently (neither caused the other).";
    }
    stage.append(E("h2", { text: "Tap two concurrent events using their vector clocks" }), tray);
    solution(`Pick ${sc.pair.join(" and ")}\nLamport/Mattern/Fidge theorem: a → b iff V(a) < V(b); events are concurrent iff neither dominates component-wise.`);
    paint();
  });

  // 3e. Byzantine Fault Tolerance 3f+1 Quorum (distributed)
  add("distributed", "Byzantine quorum: survive traitors", "deep", ({ E, stage, solution, feedback }, round) => {
    const f = 1 + (round % 2); // f=1 -> n=4, quorum=3; f=2 -> n=7, quorum=5
    const n = 3 * f + 1;
    const needed = 2 * f + 1;
    const votes = Array(n).fill(false);
    const tray = E("div", { class: "cs-bit-row" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const count = votes.filter(Boolean).length;
      const ok = count === needed;
      const minOverlap = Math.max(0, 2 * count - n);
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
      feedback.textContent = ok
        ? `★ Safe BFT quorum of ${needed}! Any two quorums share ≥ ${f + 1} nodes, so ≥ 1 honest node always witnesses both.`
        : `With n = ${n} and f = ${f} traitors, pick the smallest safe quorum size (2f + 1).`;
    }
    stage.append(E("h2", { text: `Pick the smallest safe quorum for n = ${n} nodes (f = ${f} Byzantine)` }), tray, out);
    solution(`Select ${needed} nodes (= 2f + 1)\nTwo quorums of size 2f+1 among 3f+1 nodes overlap in at least (4f+2)−(3f+1) = f+1 nodes, ensuring ≥1 honest intersection (PBFT / Lamport-Shostak-Pease).`);
    paint();
  });

  // 3f. CRDT G-Counter Convergence (distributed)
  add("distributed", "CRDT merge: converge without a boss", "deep", ({ E, stage, solution, feedback }, round) => {
    const a = [3 + (round % 2), 1], b = [2, 4 + (round % 2)];
    const merged = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    const choices = [
      { label: `[${merged}] (max per replica)`, ok: true },
      { label: `[${a[0] + b[0]}, ${a[1] + b[1]}] (add counts)`, ok: false },
      { label: `[${Math.min(a[0], b[0])}, ${Math.min(a[1], b[1])}] (min per replica)`, ok: false },
    ];
    let pick = -1;
    const state = E("div", { class: "model-state" }, [
      E("div", {}, [E("small", { text: "Replica A" }), E("strong", { text: `[${a}]` })]),
      E("div", {}, [E("small", { text: "Replica B" }), E("strong", { text: `[${b}]` })]),
    ]);
    const tray = E("div", { class: "cs-nodes" });
    function paint() {
      tray.replaceChildren(
        ...choices.map((c, i) =>
          E("button", {
            class: "cs-tile" + (pick === i ? (c.ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = i; paint(); },
          }, [E("strong", { text: c.label })]),
        ),
      );
      feedback.textContent = pick === 0
        ? `★ Semilattice join! max(${a}, ${b}) = [${merged}] is commutative, associative & idempotent — retries never double-count.`
        : pick > 0
          ? "Watch out: adding double-counts retried messages, and min loses updates!"
          : "Pick the merge rule that stays exact even if messages arrive twice.";
    }
    stage.append(E("h2", { text: "How should two offline counters merge without double-counting?" }), state, tray);
    solution(`Element-wise max: [${merged}] (total = ${merged[0] + merged[1]})\nA state-based CRDT forms a join-semilattice: merge is associative, commutative, and idempotent.`);
    paint();
  });

  // 3g. Deadlock Cycle Breaker (systems)
  add("systems", "Break the deadlock cycle", "7-12", ({ E, stage, solution, feedback }) => {
    let p1Order = ["🔑 Lock 1", "🔐 Lock 2"];
    let p2Order = ["🔐 Lock 2", "🔑 Lock 1"];
    const board = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const deadlocked = p1Order[0] !== p2Order[0];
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
      feedback.textContent = !deadlocked
        ? "★ Circular wait broken! Global lock ordering eliminates Coffman’s 4th deadlock condition."
        : "Tap either cook to reverse their lock order so both acquire locks in the same global order.";
    }
    stage.append(E("h2", { text: "Stop the two cooks from deadlocking over two locks" }), board, out);
    solution("Give both cooks the same lock order (Lock 1 → Lock 2 or Lock 2 → Lock 1).\nCoffman’s 4 conditions: mutual exclusion, hold & wait, no preemption, circular wait. Total lock ordering prevents circular wait.");
    paint();
  });

  // 3h. B-Tree Node Split on Overflow (backend)
  add("backend", "B-Tree node split: promote the middle", "deep", ({ E, stage, solution, feedback }, round) => {
    const keys = round % 2 === 0 ? [10, 20, 25, 30] : [5, 14, 19, 28];
    const medianIdx = 1; // 4 keys: promoting 2nd or 3rd key yields balanced children; highlight 2nd/3rd
    let picked = -1;
    const row = E("div", { class: "cs-bit-row" });
    const result = E("output", { class: "lab-output" });
    function paint() {
      const ok = picked === 1 || picked === 2;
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
      feedback.textContent = ok
        ? `★ Balanced B-Tree split! Left and right children both stay half-full, keeping height O(log_B N).`
        : picked >= 0
          ? "Promoting an edge key leaves one side empty! Pick a middle (median) key."
          : "Tap the key that should move up to the parent when this B-Tree node overflows.";
    }
    stage.append(E("h2", { text: "Leaf overflow! Which key promotes to split the B-Tree node?" }), row, result);
    solution(`Promote median key ${keys[medianIdx]} (or ${keys[medianIdx + 1]})\nSplitting at the median keeps every child ≥ half full, guaranteeing O(log_B N) disk reads.`);
    paint();
  });

  // 3i. Browser Event Loop: Call Stack, Microtasks & Macrotasks (web)
  add("web", "Event loop: microtasks before timers", "deep", ({ E, stage, solution, feedback }) => {
    const order = ["1. Sync console.log", "2. Promise.then (microtask)", "3. setTimeout(0) (macrotask)"];
    let step = 0;
    const slots = E("div", { class: "path" }, order.map((_, i) => E("span", { text: "Step " + (i + 1) })));
    const tray = E("div", { class: "choices" });
    [order[2], order[0], order[1]].forEach((item) =>
      tray.append(
        E("button", {
          text: item,
          onclick: (e) => {
            if (item !== order[step]) {
              feedback.textContent = "Remember: Call stack runs first, then ALL microtasks drain before the next macrotask timer!";
              return;
            }
            slots.children[step++].textContent = item;
            e.currentTarget.disabled = true;
            feedback.textContent = step === 3
              ? "★ Exact browser event loop order! Sync → Microtask queue → Macrotask queue."
              : "Great! What runs next?";
          },
        }),
      ),
    );
    stage.append(E("h2", { text: "Tap tasks in the exact order the browser runs them" }), slots, tray);
    solution(order.join(" → ") + "\nHTML Event Loop spec: after each task completes, the microtask checkpoint drains all Promises before the next timer or paint.");
  });

  // 3j. Interactive Turing Machine Tape Stepper (computation)
  add("computation", "Turing machine: unary addition stepper", "7-12", ({ E, stage, solution, feedback }, round) => {
    // Adds 1+1 or 2+1 in unary: replace '+' with '1', then walk right and erase last '1'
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
    function paint() {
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
                feedback.textContent = `Check current state (${state}) and tape symbol ("${tape[head]}").`;
                return;
              }
              r.run();
              paint();
            },
          }),
        ),
      );
      if (done) feedback.textContent = "★ Unary addition complete on a universal tape machine!";
    }
    stage.append(E("h2", { text: "Step the Turing machine rule that matches (state, symbol)" }), tapeEl, status, tray);
    solution("Follow (state, symbol): skip 1s in q0 → change + to 1 (q1) → scan to blank _ → step left (q2) → erase final 1 and HALT.\nChurch-Turing thesis: simple local tape rules capture all effectively computable functions.");
    paint();
  });

  // 3k. Zero-Knowledge Proof: 3-Coloring Edge Verifier (computation)
  add("computation", "Zero-knowledge proof: 3-coloring check", "deep", ({ E, stage, solution, feedback }) => {
    const coords = [[90, 60], [340, 60], [90, 200], [340, 200]];
    const edges = [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3]];
    const baseColors = [0, 1, 1, 2]; // valid 3-coloring of diamond graph
    const palette = ["#ef8d7d", "#8bb8dd", "#f5cb61"];
    let checks = 0, revealed = null, perm = [0, 1, 2];
    const board = svg("Zero-knowledge 3-coloring graph");
    board.setAttribute("viewBox", "0 0 430 250");
    board.classList.add("road-map");
    const meter = E("output", { class: "lab-output" });
    function shufflePerm() {
      const a = [0, 1, 2];
      for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }
    function paint() {
      board.replaceChildren();
      const cheatProb = ((1 - 1 / edges.length) ** checks) * 100;
      meter.textContent = `Rounds verified: ${checks} / 3 · Max cheater survival: ${cheatProb.toFixed(0)}%`;
      meter.classList.toggle("matched", checks >= 3);
      edges.forEach(([u, v], i) => {
        const [x1, y1] = coords[u], [x2, y2] = coords[v];
        const g = shape(board, "g", { role: "button", tabindex: 0, "aria-label": `Check edge ${u}-${v}` });
        g.onclick = () => {
          perm = shufflePerm();
          revealed = [u, v];
          checks++;
          paint();
        };
        shape(g, "line", { x1, y1, x2, y2, stroke: revealed && revealed[0] === u && revealed[1] === v ? "#236b57" : "#9db6ad", "stroke-width": 8 });
      });
      coords.forEach(([x, y], i) => {
        const shown = revealed?.includes(i);
        shape(board, "circle", { cx: x, cy: y, r: 22, fill: shown ? palette[perm[baseColors[i]]] : "#364642", stroke: "#223d3a", "stroke-width": 3 });
        shape(board, "text", { x, y: y + 6, "text-anchor": "middle", "font-size": 16, fill: shown ? "#223d3a" : "#fff" }, shown ? "✓" : "?");
      });
      feedback.textContent = checks >= 3
        ? "★ Convinced with zero knowledge! Colors re-shuffled each round, so you never learned the secret coloring."
        : "Tap any edge to peek at just its two endpoints (colors re-shuffle every round!).";
    }
    stage.append(E("h2", { text: "Verify 3 edges without ever seeing the whole coloring" }), board, meter);
    solution("Tap any 3 edges to test.\nCompleteness: honest prover always passes. Soundness: a fake coloring fails with prob ≥ 1/|E| per round. Zero-Knowledge: random color permutation reveals no information (Goldreich-Micali-Wigderson).");
    paint();
  });
})();
