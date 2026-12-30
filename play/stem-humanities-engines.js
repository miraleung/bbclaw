// Deep interactive Biology, Medicine, Geometry, Physics, Electricity, Music,
// Law, Writing, Linux, and Vision/Graphics labs.
(() => {
  const { svg, shape } = LessonKit;
  let sharedCtx = null;
  function getAudio() {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedCtx || sharedCtx.state === "closed") sharedCtx = new Ctor();
    if (sharedCtx.state === "suspended") sharedCtx.resume().catch(() => {});
    return sharedCtx;
  }
  window.BabySynth = {
    getAudio,
    playChord(freqs, dur = 0.55) {
      try {
        const ctx = getAudio();
        if (!ctx) return;
        const now = ctx.currentTime;
        for (const f of freqs) {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = f;
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.09, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, now + dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.03);
        }
      } catch {}
    },
  };

  function add(subject, name, tier, play) {
    (Experiments[subject] ||= []).push({ name, tier, play });
  }

  // 1. Biology: DNA -> mRNA -> Amino Acid Codon Decoder
  add("biology", "DNA to mRNA codon translator", "7-12", ({ E, stage, solution, feedback }, round) => {
    const cases = [
      { dna: ["T", "A", "C"], rna: ["A", "U", "G"], amino: "Start (Met)" },
      { dna: ["C", "C", "G"], rna: ["G", "G", "C"], amino: "Glycine (Gly)" },
      { dna: ["C", "T", "T"], rna: ["G", "A", "A"], amino: "Glutamate (Glu)" },
    ];
    const c = cases[round % cases.length];
    const bases = ["A", "U", "C", "G"];
    const picked = ["A", "A", "A"];
    const row = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const ok = picked.every((b, i) => b === c.rna[i]);
      out.textContent = `DNA ${c.dna.join("-")} → mRNA ${picked.join("-")} ${ok ? "⇒ 🧬 " + c.amino : ""}`;
      out.classList.toggle("matched", ok);
      row.replaceChildren(
        ...c.dna.map((base, i) =>
          E("button", {
            class: "cs-tile" + (picked[i] === c.rna[i] ? " cs-hit" : ""),
            onclick: () => {
              picked[i] = bases[(bases.indexOf(picked[i]) + 1) % 4];
              paint();
            },
          }, [
            E("small", { text: "DNA: " + base }),
            E("strong", { text: "mRNA: " + picked[i] }),
            E("small", { text: "Tap to pair" }),
          ]),
        ),
      );
      feedback.textContent = ok
        ? `★ Exact transcription! ${c.dna.join("")} → ${c.rna.join("")} encodes ${c.amino} (Central Dogma).`
        : "Pair DNA bases to RNA: A→U, T→A, C→G, G→C.";
    }
    stage.append(E("h2", { text: "Transcribe the DNA triplet into mRNA (A→U, T→A, C↔G)" }), row, out);
    solution(`mRNA = ${c.rna.join("-")} → ${c.amino}\nWatson-Crick RNA transcription replaces Thymine (T) with Uracil (U). 4³ = 64 codons encode 20 amino acids + stop signals.`);
    paint();
  });

  // 2. Biology: Hardy-Weinberg Allele Equilibrium
  add("biology", "Hardy-Weinberg allele balance", "deep", ({ E, stage, solution, feedback }, round) => {
    const targets = [
      { pNum: 5, label: "50% carriers (2pq = 0.50)" },
      { pNum: 8, label: "64% AA (p² = 0.64)" },
      { pNum: 2, label: "64% aa (q² = 0.64)" },
    ];
    const t = targets[round % targets.length];
    let pNum = 3; // p = pNum / 10
    const cards = E("div", { class: "model-state" });
    const btns = E("div", { class: "choices" });
    function paint() {
      const p = pNum / 10, q = 1 - p;
      const ok = pNum === t.pNum;
      cards.replaceChildren(
        E("div", {}, [E("small", { text: "AA (p²)" }), E("strong", { text: Math.round(p * p * 100) + "%" })]),
        E("div", {}, [E("small", { text: "Aa carriers (2pq)" }), E("strong", { text: Math.round(2 * p * q * 100) + "%" })]),
        E("div", {}, [E("small", { text: "aa (q²)" }), E("strong", { text: Math.round(q * q * 100) + "%" })]),
      );
      btns.replaceChildren(
        E("button", { text: "− Fewer A (p=" + p.toFixed(1) + ")", disabled: pNum <= 1, onclick: () => { pNum--; paint(); } }),
        E("button", { text: "+ More A (p=" + p.toFixed(1) + ")", disabled: pNum >= 9, onclick: () => { pNum++; paint(); } }),
      );
      feedback.textContent = ok
        ? `★ Exact Hardy-Weinberg equilibrium! p=${p.toFixed(1)}, q=${q.toFixed(1)} → p²+2pq+q² = 1.`
        : `Adjust allele A frequency p until the population reaches ${t.label}.`;
    }
    stage.append(E("h2", { text: "Tune allele frequency p to reach " + t.label }), cards, btns);
    solution(`Set p = ${(t.pNum / 10).toFixed(1)}, q = ${(1 - t.pNum / 10).toFixed(1)}\nHardy-Weinberg law: without selection, mutation, drift or migration, genotype frequencies stay (p², 2pq, q²).`);
    paint();
  });

  // 3. Medicine: Bayesian Diagnosis & Base-Rate Paradox
  add("medicine", "Bayesian test: watch the base rate", "deep", ({ E, stage, solution, feedback, shuffle }, round) => {
    // Out of 100 people: sickCount are truly sick; test has 90% sensitivity & 90% specificity
    const cases = [
      { sick: 10, tp: 9, fp: 9 },   // P(sick|+) = 9/18 = 50%
      { sick: 20, tp: 18, fp: 8 },  // P(sick|+) = 18/26 ≈ 69%
    ];
    const c = cases[round % cases.length];
    const truePct = Math.round((100 * c.tp) / (c.tp + c.fp));
    const options = shuffle([
      { label: `${truePct}% (${c.tp} of ${c.tp + c.fp} positives)`, ok: true },
      { label: "90% (same as test accuracy)", ok: false },
      { label: `${c.sick}% (same as base rate)`, ok: false },
    ]);
    let pick = -1;
    const summary = E("div", { class: "model-state" }, [
      E("div", {}, [E("small", { text: `Truly sick (${c.sick}/100)` }), E("strong", { text: `🔴 ${c.tp} test +` })]),
      E("div", {}, [E("small", { text: `Healthy (${100 - c.sick}/100)` }), E("strong", { text: `🟡 ${c.fp} false +` })]),
      E("div", {}, [E("small", { text: "Total positive tests" }), E("strong", { text: String(c.tp + c.fp) })]),
    ]);
    const tray = E("div", { class: "cs-nodes" });
    function paint() {
      const chosen = pick >= 0 ? options[pick] : null;
      tray.replaceChildren(
        ...options.map((o, i) =>
          E("button", {
            class: "cs-tile" + (pick === i ? (o.ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = i; paint(); },
          }, [E("strong", { text: o.label })]),
        ),
      );
      feedback.textContent = chosen?.ok
        ? `★ Bayes’ rule! Out of ${c.tp + c.fp} positive tests, ${c.tp} are truly sick (${truePct}%) — ignoring the base rate causes big diagnostic errors.`
        : chosen
          ? `Count ALL positive tests (${c.tp} true + ${c.fp} false = ${c.tp + c.fp}), then find the fraction that are truly sick!`
          : "A test is 90% accurate. If a patient tests positive, how likely are they truly sick?";
    }
    stage.append(E("h2", { text: "Test is 90% accurate. Given a + result, what is P(Sick | +)?" }), summary, tray);
    solution(`${truePct}% = ${c.tp} / (${c.tp} + ${c.fp})\nBayes’ theorem: P(D|+) = P(+|D)P(D) / [P(+|D)P(D) + P(+|¬D)P(¬D)]. When prevalence is low, false positives rival true positives.`);
    paint();
  });

  // 4. Medicine: Pharmacokinetics Half-Life Dosing Window
  add("medicine", "Medicine half-life: stay in the green zone", "7-12", ({ E, stage, solution, feedback }) => {
    // Goal: stay in therapeutic window [4, 8] for 3 half-life steps after initial dose 8
    let level = 8, step = 0, failed = false;
    const meter = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function act(addDose) {
      if (step >= 3 || failed) return;
      level = level / 2 + (addDose ? 4 : 0);
      step++;
      if (level < 4 || level > 8) failed = true;
      paint();
    }
    function paint() {
      const ok = !failed && step === 3;
      meter.textContent = `Hour ${step * 4}: Blood level = ${level.toFixed(1)} mg/L · Safe window [4.0, 8.0]`;
      meter.classList.toggle("matched", ok);
      btns.replaceChildren(
        E("button", { class: "primary", text: "💊 Give +4 mg dose", disabled: step >= 3 || failed, onclick: () => act(true) }),
        E("button", { text: "⏳ Wait (no dose)", disabled: step >= 3 || failed, onclick: () => act(false) }),
        E("button", { text: "↺ Restart", onclick: () => { level = 8; step = 0; failed = false; paint(); } }),
      );
      feedback.textContent = ok
        ? "★ Steady state reached! Giving half the peak dose every half-life holds concentration right at 8 mg/L."
        : failed
          ? level < 4
            ? "Too low (< 4 mg/L)! Medicine wore off — restart and dose every half-life."
            : "Too high (> 8 mg/L)! Toxicity risk."
          : "Each 4 hours the body clears half the medicine. Choose Dose (+4) or Wait to stay in [4, 8]!";
    }
    stage.append(E("h2", { text: "Keep medicine in the safe zone [4, 8] for 3 half-lives" }), meter, btns);
    solution("Give +4 mg at each half-life (8 → 8/2+4 = 8 → 8 → 8).\nFirst-order pharmacokinetics: C(t) = C₀·(1/2)^(t/t½). Maintenance dose D = ½ C_max maintains steady state.");
    paint();
  });

  // 5. Medicine: Neuron Action Potential Sequence
  add("medicine", "Action potential: fire a nerve spike", "deep", ({ E, stage, solution, feedback, shuffle }) => {
    const seq = [
      { label: "Open Na⁺ channels (inflow → +40 mV)", mv: "+40 mV (Depolarized)" },
      { label: "Open K⁺ channels (outflow → −80 mV)", mv: "−80 mV (Repolarized)" },
      { label: "Na⁺/K⁺ pump restores −70 mV", mv: "−70 mV (Resting)" },
    ];
    const order = shuffle(seq);
    let idx = 0;
    const out = E("output", { class: "lab-output" });
    const tray = E("div", { class: "choices" });
    function paint() {
      const done = idx === 3;
      out.textContent = idx === 0 ? "Resting membrane: −70 mV" : seq[idx - 1].mv;
      out.classList.toggle("matched", done);
      tray.replaceChildren(
        ...order.map((item) =>
          E("button", {
            text: item.label,
            disabled: done || seq.indexOf(item) < idx,
            onclick: () => {
              if (item !== seq[idx]) {
                feedback.textContent = "Check the voltage! Sodium (Na⁺) rushes IN first to spike positive, then Potassium (K⁺) rushes OUT.";
                return;
              }
              idx++;
              paint();
            },
          }),
        ),
      );
      if (done) feedback.textContent = "★ Textbook Hodgkin-Huxley action potential fired and reset!";
    }
    stage.append(E("h2", { text: "Trigger the ion channels in exact order to fire a neuron" }), out, tray);
    solution(seq.map((s) => s.label).join(" → ") + "\nAll-or-none spike: voltage-gated Na⁺ influx drives depolarization, K⁺ efflux drives repolarization & refractory period.");
    paint();
  });

  // 6. Geometry: Euler Characteristic V - E + F = 2 vs Torus
  add("geometry_lab", "Euler’s formula: V − E + F = 2", "7-12", ({ E, stage, solution, feedback }) => {
    const solids = [
      { name: "🔺 Tetrahedron", V: 4, E: 6, F: 4, hole: false },
      { name: "🎲 Cube", V: 8, E: 12, F: 6, hole: false },
      { name: "💎 Octahedron", V: 6, E: 12, F: 8, hole: false },
      { name: "🍩 Donut (Torus)", V: 16, E: 32, F: 16, hole: true },
    ];
    let pick = -1;
    const tray = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const s = pick >= 0 ? solids[pick] : null;
      const chi = s ? s.V - s.E + s.F : null;
      out.textContent = s
        ? `${s.name}: V=${s.V}, E=${s.E}, F=${s.F} ⇒ V − E + F = ${chi}`
        : "Tap each shape to compute V − E + F, and find the one with a hole!";
      out.classList.toggle("matched", !!s?.hole);
      tray.replaceChildren(
        ...solids.map((item, i) =>
          E("button", {
            class: "cs-tile" + (pick === i ? (item.hole ? " cs-hit" : "") : ""),
            onclick: () => { pick = i; paint(); },
          }, [
            E("strong", { text: item.name }),
            E("small", { text: `V=${item.V} · E=${item.E} · F=${item.F}` }),
          ]),
        ),
      );
      feedback.textContent = s?.hole
        ? "★ Found the topological invariant! Every sphere-like polyhedron has χ = 2, while a 1-hole torus has χ = 2 − 2g = 0."
        : s
          ? `${s.name} has V − E + F = ${chi} (sphere topology, 0 holes). Which shape breaks χ = 2?`
          : "Tap shapes to inspect V − E + F and find the one whose Euler characteristic is NOT 2.";
    }
    stage.append(E("h2", { text: "Which 3D shape does NOT satisfy V − E + F = 2?" }), tray, out);
    solution("🍩 Donut (Torus): V − E + F = 16 − 32 + 16 = 0.\nEuler-Poincaré formula: χ = V − E + F = 2 − 2g, where g is the genus (number of holes).");
    paint();
  });

  // 7. Geometry: Spherical Triangle Excess (Gauss-Bonnet)
  add("geometry_lab", "Curved globe triangle (> 180°)", "deep", ({ E, stage, solution, feedback }, round) => {
    const goalSum = [270, 240, 210][round % 3];
    const goalTurn = goalSum - 180;
    let eqAngle = 30;
    const out = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function paint() {
      const sum = 90 + 90 + eqAngle;
      const ok = sum === goalSum;
      out.textContent = `Angles: 90° + 90° + ${eqAngle}° = ${sum}° (Excess = +${eqAngle}° over 180°) · Goal ${goalSum}°`;
      out.classList.toggle("matched", ok);
      btns.replaceChildren(
        ...[30, 60, 90, 120].map((deg) =>
          E("button", {
            text: `Equator arc ${deg}°`,
            "aria-pressed": String(eqAngle === deg),
            onclick: () => { eqAngle = deg; paint(); },
          }),
        ),
      );
      feedback.textContent = ok
        ? `★ ${goalSum}° triangle on a sphere! Positive Gaussian curvature K > 0 adds angle excess proportional to area.`
        : `Two legs meet the equator at 90° each. Choose the equator arc to make angle sum = ${goalSum}°.`;
    }
    stage.append(E("h2", { text: `Walk a globe triangle whose angles sum to ${goalSum}°` }), btns, out);
    solution(`Choose Equator arc ${goalTurn}° → 90° + 90° + ${goalTurn}° = ${goalSum}°.\nGirard / Gauss-Bonnet theorem: on a unit sphere, α + β + γ − π = Area(triangle).`);
    paint();
  });

  // 8. Physics: Special Relativity Light-Clock Time Dilation
  add("physical", "Relativity light clock: time slows down", "deep", ({ E, stage, solution, feedback }, round) => {
    const speeds = [
      { label: "0.0 c (Parked)", v: 0, gamma: 1.0 },
      { label: "0.6 c (Fast)", v: 0.6, gamma: 1.25 },
      { label: "0.8 c (Super fast)", v: 0.8, gamma: 1.67 },
    ];
    const targetIdx = round % 2 === 0 ? 1 : 2;
    let pick = 0;
    const out = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function paint() {
      const s = speeds[pick];
      const ok = pick === targetIdx;
      out.textContent = `Speed ${s.label} → Lorentz factor γ = ${s.gamma.toFixed(2)}× (10 s on ship = ${(10 * s.gamma).toFixed(1)} s on Earth)`;
      out.classList.toggle("matched", ok);
      btns.replaceChildren(
        ...speeds.map((sp, i) =>
          E("button", {
            text: "🚀 " + sp.label,
            "aria-pressed": String(pick === i),
            onclick: () => { pick = i; paint(); },
          }),
        ),
      );
      feedback.textContent = ok
        ? `★ γ = 1 / √(1 − ${s.v}²) = ${s.gamma.toFixed(2)}! The diagonal photon path is longer while light speed c stays constant.`
        : `Pick the rocket speed where 10 ship seconds stretch to ${(10 * speeds[targetIdx].gamma).toFixed(1)} Earth seconds.`;
    }
    stage.append(E("h2", { text: `Make 10 s on the rocket equal ${(10 * speeds[targetIdx].gamma).toFixed(1)} s on Earth` }), btns, out);
    solution(`${speeds[targetIdx].label} (γ = ${speeds[targetIdx].gamma.toFixed(2)})\nTime dilation: Δt = γ·Δτ where γ = 1 / √(1 − v²/c²). By Pythagoras on the light clock, (cΔt)² = (cΔτ)² + (vΔt)².`);
    paint();
  });

  // 9. Electricity: Nyquist Sampling & Aliasing
  add("electricity", "Nyquist rate: stop signal aliasing", "deep", ({ E, stage, solution, feedback }) => {
    // True signal: 2 cycles across width. Need > 4 samples (> 2× frequency) to avoid aliasing!
    const rates = [2, 3, 4, 8];
    let samples = 2;
    const graph = svg("True wave vs sampled reconstruction");
    graph.setAttribute("viewBox", "0 0 500 180");
    graph.classList.add("nyquist-graph");
    const btns = E("div", { class: "choices" });
    function paint() {
      graph.replaceChildren();
      const f = 2; // 2 Hz across [0, 1]
      const truePts = Array.from({ length: 101 }, (_, i) => {
        const t = i / 100;
        return `${20 + t * 460},${90 - 65 * Math.sin(2 * Math.PI * f * t)}`;
      }).join(" ");
      shape(graph, "polyline", { points: truePts, fill: "none", stroke: "#236b57", "stroke-width": 4 });
      const samplePts = Array.from({ length: samples + 1 }, (_, i) => {
        const t = i / samples;
        const x = 20 + t * 460, y = 90 - 65 * Math.sin(2 * Math.PI * f * t);
        shape(graph, "circle", { cx: x, cy: y, r: 7, fill: "#e69c3a", stroke: "#223d3a", "stroke-width": 2 });
        return `${x},${y}`;
      }).join(" ");
      shape(graph, "polyline", { points: samplePts, fill: "none", stroke: "#e69c3a", "stroke-width": 3, "stroke-dasharray": "6 5" });
      const ok = samples > 2 * f;
      btns.replaceChildren(
        ...rates.map((r) =>
          E("button", {
            text: `${r} samples/sec`,
            "aria-pressed": String(samples === r),
            onclick: () => { samples = r; paint(); },
          }),
        ),
      );
      feedback.textContent = ok
        ? "★ Nyquist-Shannon satisfied (f_s = 8 > 2·f = 4 Hz)! No aliasing — the true wave is faithfully captured."
        : `At ${samples} samples/sec for a 2 Hz wave, the orange dots alias into a flat or fake slow wave! Sample faster than 2 × 2 = 4 Hz.`;
    }
    stage.append(E("h2", { text: "Choose a sampling rate fast enough to capture this 2 Hz wave" }), graph, btns);
    solution("8 samples/sec (> 2 × 2 Hz)\nNyquist-Shannon sampling theorem: bandlimited signals of max frequency B require f_s > 2B to avoid aliasing.");
    paint();
  });

  // 10. Music Theory: Authentic Cadence & Circle of Fifths (with real Web Audio!)
  add("music_theory", "Build a musical cadence (I → IV → V → I)", "7-12", ({ E, stage, solution, feedback }) => {
    const chords = {
      I: { name: "I · C Major (Home)", freqs: [261.63, 329.63, 392.0] },
      IV: { name: "IV · F Major (Away)", freqs: [349.23, 440.0, 523.25] },
      V: { name: "V · G Major (Tension)", freqs: [392.0, 493.88, 587.33] },
      vi: { name: "vi · A Minor (Color)", freqs: [220.0, 261.63, 329.63] },
    };
    const goal = ["I", "IV", "V", "I"];
    let seq = [];
    const playChord = (freqs) => window.BabySynth.playChord(freqs, 0.55);
    const line = E("div", { class: "path" });
    const tray = E("div", { class: "choices" });
    function paint() {
      const ok = seq.length === 4 && seq.every((c, i) => c === goal[i]);
      line.replaceChildren(...[0, 1, 2, 3].map((i) => E("span", { text: seq[i] || `Beat ${i + 1}` })));
      tray.replaceChildren(
        ...Object.entries(chords).map(([k, ch]) =>
          E("button", {
            text: "🎵 " + ch.name,
            onclick: () => {
              playChord(ch.freqs);
              if (seq.length >= 4) seq = [];
              seq.push(k);
              paint();
            },
          }),
        ),
        E("button", { text: "↺ Clear", onclick: () => { seq = []; paint(); } }),
      );
      feedback.textContent = ok
        ? "★ Authentic cadence I → IV → V → I! Leading tone B in V pulls strongly home to C in I."
        : seq.length === 4
          ? "Listen to the tension! Try Home (I) → Away (IV) → Tension (V) → Home (I)."
          : "Tap chords to hear them and build the classic I → IV → V → I progression.";
    }
    stage.append(E("h2", { text: "Tap chords to build and hear a I → IV → V → I cadence" }), line, tray);
    solution("I (C) → IV (F) → V (G) → I (C)\nFunctional harmony: tonic (I) establishes key, subdominant (IV) prepares, dominant (V) creates tritone/leading-tone tension resolving to tonic (I).");
    paint();
  });

  // 11. Law: Standards of Proof & Legal Reasoning
  add("law", "Standards of proof: civil vs criminal", "7-12", ({ E, stage, solution, feedback }, round) => {
    const cases = [
      {
        title: "A baker sues a delivery van for a dented fence (Civil Tort).",
        best: "Preponderance (> 50%)",
        why: "Civil damages require preponderance of the evidence: more likely than not (>50%).",
      },
      {
        title: "The state accuses someone of a crime carrying prison time (Criminal).",
        best: "Beyond a reasonable doubt",
        why: "Criminal convictions require proof beyond a reasonable doubt to protect liberty.",
      },
      {
        title: "A city law treats people differently based on race (Constitutional).",
        best: "Strict scrutiny",
        why: "Suspect classifications trigger strict scrutiny: compelling interest + narrowly tailored.",
      },
    ];
    const c = cases[round % cases.length];
    const standards = ["Preponderance (> 50%)", "Beyond a reasonable doubt", "Strict scrutiny"];
    let pick = "";
    const tray = E("div", { class: "cs-nodes" });
    function paint() {
      const ok = pick === c.best;
      tray.replaceChildren(
        ...standards.map((st) =>
          E("button", {
            class: "cs-tile" + (pick === st ? (ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = st; paint(); },
          }, [E("strong", { text: st })]),
        ),
      );
      feedback.textContent = ok
        ? "★ " + c.why
        : pick
          ? "Ask: Is this a civil money dispute, criminal liberty, or a constitutional classification?"
          : "Tap the legal standard a court must apply to this case.";
    }
    stage.append(E("h2", { text: c.title }), tray);
    solution(`${c.best}\n${c.why}`);
    paint();
  });

  // 12. Writing: Syllogism Validity & Counterexample
  add("writing", "Spot the hidden logic flaw (syllogism)", "7-12", ({ E, stage, solution, feedback, shuffle }, round) => {
    const cases = [
      {
        claim: "Premise 1: All dogs are mammals.\nPremise 2: All cats are mammals.\nConclusion: Therefore, all cats are dogs.",
        best: "Undistributed middle (both live inside Mammals without overlapping)",
        choices: [
          "Undistributed middle (both live inside Mammals without overlapping)",
          "Valid deduction — the conclusion must be true",
          "Premise 1 is false",
        ],
      },
      {
        claim: "Premise 1: If it rains, the sidewalk gets wet.\nPremise 2: The sidewalk is wet.\nConclusion: Therefore, it rained.",
        best: "Affirming the consequent (a sprinkler could wet the sidewalk!)",
        choices: [
          "Affirming the consequent (a sprinkler could wet the sidewalk!)",
          "Valid modus ponens deduction",
          "Contradictory premises",
        ],
      },
    ];
    const c = cases[round % cases.length];
    const shuffledChoices = shuffle(c.choices);
    let pick = "";
    const box = E("p", { class: "case-note", style: "white-space:pre-line", text: c.claim });
    const tray = E("div", { class: "cs-nodes" });
    function paint() {
      const ok = pick === c.best;
      tray.replaceChildren(
        ...shuffledChoices.map((ch) =>
          E("button", {
            class: "cs-tile" + (pick === ch ? (ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = ch; paint(); },
          }, [E("small", { text: ch })]),
        ),
      );
      feedback.textContent = ok
        ? "★ Sharp critical reasoning! Naming the exact logical fallacy lets you refute weak essays cleanly."
        : pick
          ? "Can both premises be TRUE while the conclusion is FALSE? Look for a counterexample!"
          : "Is this argument logically valid, or what exact fallacy does it commit?";
    }
    stage.append(E("h2", { text: "Test this essay argument for logical validity" }), box, tray);
    solution(`${c.best}\nA deductive argument is valid iff no counterexample makes all premises true and the conclusion false.`);
    paint();
  });

  // 13. Linux: chmod Octal Permissions Builder
  add("linux", "chmod bits: build Unix permissions", "7-12", ({ E, stage, solution, feedback }, round) => {
    const targets = [
      { octal: "755", desc: "Owner rwx, Group r-x, Other r-x (executable script)" },
      { octal: "644", desc: "Owner rw-, Group r--, Other r-- (readable document)" },
      { octal: "700", desc: "Owner rwx, Group ---, Other --- (private folder)" },
    ];
    const t = targets[round % targets.length];
    const perms = [[1, 0, 0], [0, 0, 0], [0, 0, 0]]; // [owner, group, other] x [r,w,x]
    const roles = ["Owner", "Group", "Other"];
    const flags = [["r (4)", 4], ["w (2)", 2], ["x (1)", 1]];
    const grid = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint() {
      const code = perms.map((g) => g[0] * 4 + g[1] * 2 + g[2]).join("");
      const sym = perms.map((g) => (g[0] ? "r" : "-") + (g[1] ? "w" : "-") + (g[2] ? "x" : "-")).join("");
      const ok = code === t.octal;
      out.textContent = `chmod ${code} (${sym}) · Goal ${t.octal}`;
      out.classList.toggle("matched", ok);
      grid.replaceChildren(
        ...perms.map((g, ri) =>
          E("div", { class: "cs-tile" }, [
            E("small", { text: roles[ri] }),
            E("div", { class: "cs-mini-row" }, flags.map(([lbl, ], fi) =>
              E("button", {
                text: lbl,
                "aria-pressed": String(!!g[fi]),
                onclick: () => { g[fi] ^= 1; paint(); },
              }),
            )),
          ]),
        ),
      );
      feedback.textContent = ok
        ? `★ chmod ${t.octal} (${sym})! Each octal digit packs 3 permission bits (4=r, 2=w, 1=x).`
        : `Flip r/w/x bits to match ${t.desc}.`;
    }
    stage.append(E("h2", { text: `Build chmod ${t.octal}: ${t.desc}` }), grid, out);
    solution(`chmod ${t.octal}\n${t.desc}\nPOSIX mode bits pack Owner/Group/Other as three 3-bit octal digits (r=4, w=2, x=1).`);
    paint();
  });

  // 14. Computer Vision: 1D Edge Detector vs Blur Convolution Kernel
  add("vision", "Convolution kernel: detect the edge", "deep", ({ E, stage, solution, feedback, shuffle }) => {
    // Step edge signal: [0, 0, 0, 10, 10, 10]
    const signal = [0, 0, 0, 10, 10, 10];
    const kernels = shuffle([
      { name: "Derivative [−1, 0, +1] (Edge)", k: [-1, 0, 1], isEdge: true },
      { name: "Box Blur [⅓, ⅓, ⅓] (Smooth)", k: [1 / 3, 1 / 3, 1 / 3], isEdge: false },
      { name: "Identity [0, 1, 0] (Copy)", k: [0, 1, 0], isEdge: false },
    ]);
    let pick = kernels.findIndex((item) => !item.isEdge);
    const strip = E("div", { class: "cs-bit-row" });
    const btns = E("div", { class: "choices" });
    function paint() {
      const k = kernels[pick].k;
      const resp = [1, 2, 3, 4].map((i) => Math.round(signal[i - 1] * k[0] + signal[i] * k[1] + signal[i + 1] * k[2]));
      const ok = kernels[pick].isEdge;
      strip.replaceChildren(
        ...resp.map((v, i) =>
          E("div", { class: "cs-tile" + (ok && v === 10 ? " cs-hit" : "") }, [
            E("small", { text: "px " + (i + 1) }),
            E("strong", { text: String(v) }),
          ]),
        ),
      );
      btns.replaceChildren(
        ...kernels.map((item, i) =>
          E("button", {
            text: item.name,
            "aria-pressed": String(pick === i),
            onclick: () => { pick = i; paint(); },
          }),
        ),
      );
      feedback.textContent = ok
        ? "★ Edge isolated! [−1, 0, +1] outputs 0 on flat dark/bright regions and spikes (+10) right at the boundary."
        : "Watch the flat regions: an edge detector should output 0 where brightness doesn’t change and spike at the jump!";
    }
    stage.append(E("h2", { text: "Input brightness [0, 0, 0, 10, 10, 10]: pick the edge-detecting filter" }), btns, strip);
    solution("Derivative kernel [−1, 0, +1] → response [0, 10, 10, 0]\nDiscrete convolution (f * g)[n] = ∑ f[n−m]g[m] approximates ∂I/∂x (Sobel/Prewitt edge operators).");
    paint();
  });
})();
