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

  function compactSvg(label, viewBox, h = "min(15dvh,105px)") {
    const g = svg(label);
    g.setAttribute("viewBox", viewBox);
    g.style.cssText = `width:100%;height:${h};display:block`;
    return g;
  }

  // 1. Biology: DNA -> mRNA -> Amino Acid Codon Decoder
  add("biology", "DNA to mRNA codon translator", "7-12", ({ B, E, stage, solution, feedback }, round) => {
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
    function paint(silent) {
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
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Exact transcription! ${c.dna.join("")} → ${c.rna.join("")} encodes ${c.amino} (Central Dogma).`
        : "Pair DNA bases to RNA: A→U, T→A, C→G, G→C.";
    }
    stage.append(E("h2", { text: "Transcribe the DNA triplet into mRNA (A→U, T→A, C↔G)" }), row, out);
    solution(`mRNA = ${c.rna.join("-")} → ${c.amino}\nWatson-Crick RNA transcription replaces Thymine (T) with Uracil (U). 4³ = 64 codons encode 20 amino acids + stop signals.`);
    paint(true);
  });

  // 2. Biology: Hardy-Weinberg Allele Equilibrium (Punnett Area Square SVG)
  add("biology", "Hardy-Weinberg allele balance", "hs", ({ B, E, stage, solution, feedback }, round) => {
    const targets = [
      { pNum: 5, label: "50% carriers (2pq = 0.50)" },
      { pNum: 8, label: "64% AA (p² = 0.64)" },
      { pNum: 2, label: "64% aa (q² = 0.64)" },
    ];
    const t = targets[round % targets.length];
    let pNum = 3;
    const punnett = compactSvg("Hardy-Weinberg Punnett area square", "0 0 520 112", "min(16dvh,106px)");
    const cards = E("div", { class: "model-state" });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const p = pNum / 10, q = 1 - p;
      const ok = pNum === t.pNum;
      punnett.replaceChildren();
      // 96x96 unit square on left (x=130..226, y=8..104) split at p
      const sz = 92, sx = 120, sy = 10, pw = p * sz, qw = q * sz;
      shape(punnett, "rect", { x: sx, y: sy, width: pw, height: pw, fill: "#86efac", stroke: "#15803d", "stroke-width": 1.5 });
      shape(punnett, "rect", { x: sx + pw, y: sy, width: qw, height: pw, fill: "#fde68a", stroke: "#b45309", "stroke-width": 1.5 });
      shape(punnett, "rect", { x: sx, y: sy + pw, width: pw, height: qw, fill: "#fde68a", stroke: "#b45309", "stroke-width": 1.5 });
      shape(punnett, "rect", { x: sx + pw, y: sy + pw, width: qw, height: qw, fill: "#bfdbfe", stroke: "#1d4ed8", "stroke-width": 1.5 });
      if (pw > 18) shape(punnett, "text", { x: sx + pw / 2, y: sy + pw / 2 + 4, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#14532d" }, "AA");
      if (qw > 18) shape(punnett, "text", { x: sx + pw + qw / 2, y: sy + pw + qw / 2 + 4, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e3a8a" }, "aa");
      shape(punnett, "text", { x: sx + pw / 2, y: sy - 1, "text-anchor": "middle", "font-size": 10.5, fill: "var(--ink,#334155)" }, `p=${p.toFixed(1)}`);
      shape(punnett, "text", { x: sx + pw + qw / 2, y: sy - 1, "text-anchor": "middle", "font-size": 10.5, fill: "var(--ink,#334155)" }, `q=${q.toFixed(1)}`);
      // Legend bars on right
      const legend = [
        [`AA = p² = ${Math.round(p * p * 100)}%`, "#86efac", 28],
        [`Aa = 2pq = ${Math.round(2 * p * q * 100)}%`, "#fde68a", 56],
        [`aa = q² = ${Math.round(q * q * 100)}%`, "#bfdbfe", 84],
      ];
      legend.forEach(([txt, fill, yy]) => {
        shape(punnett, "rect", { x: 255, y: yy - 13, width: 16, height: 16, rx: 4, fill, stroke: "#475569", "stroke-width": 1 });
        shape(punnett, "text", { x: 280, y: yy, "font-size": 12.5, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, txt);
      });

      cards.replaceChildren(
        E("div", {}, [E("small", { text: "AA (p²)" }), E("strong", { text: Math.round(p * p * 100) + "%" })]),
        E("div", {}, [E("small", { text: "Aa carriers (2pq)" }), E("strong", { text: Math.round(2 * p * q * 100) + "%" })]),
        E("div", {}, [E("small", { text: "aa (q²)" }), E("strong", { text: Math.round(q * q * 100) + "%" })]),
      );
      btns.replaceChildren(
        E("button", { text: "− Fewer A (p=" + p.toFixed(1) + ")", disabled: pNum <= 1, onclick: () => { pNum--; paint(); } }),
        E("button", { text: "+ More A (p=" + p.toFixed(1) + ")", disabled: pNum >= 9, onclick: () => { pNum++; paint(); } }),
      );
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Exact Hardy-Weinberg equilibrium! p=${p.toFixed(1)}, q=${q.toFixed(1)} → p²+2pq+q² = 1.`
        : `Adjust allele A frequency p until the population reaches ${t.label}.`;
    }
    stage.append(E("h2", { text: "Tune allele frequency p to reach " + t.label }), punnett, cards, btns);
    solution(`Set p = ${(t.pNum / 10).toFixed(1)}, q = ${(1 - t.pNum / 10).toFixed(1)}\nHardy-Weinberg law: without selection, mutation, drift or migration, genotype frequencies stay (p², 2pq, q²).`);
    paint(true);
  });

  // 3. Medicine: Bayesian Diagnosis & Base-Rate Paradox (100-Dot Icon Array)
  add("medicine", "Bayesian test: watch the base rate", "ug", ({ B, E, stage, solution, feedback, shuffle }, round) => {
    const cases = [
      { sick: 10, tp: 9, fp: 9 },
      { sick: 20, tp: 18, fp: 8 },
    ];
    const c = cases[round % cases.length];
    const truePct = Math.round((100 * c.tp) / (c.tp + c.fp));
    const options = shuffle([
      { label: `${truePct}% (${c.tp} of ${c.tp + c.fp} positives)`, ok: true },
      { label: "90% (same as test accuracy)", ok: false },
      { label: `${c.sick}% (same as base rate)`, ok: false },
    ]);
    let pick = -1;
    const iconArray = compactSvg("100 people natural-frequency icon array", "0 0 540 105", "min(15dvh,102px)");
    // 10x10 grid of 100 people (left) + legend (right)
    for (let i = 0; i < 100; i++) {
      const col = i % 20, row = Math.floor(i / 20);
      const isSick = i < c.sick;
      const isPos = isSick ? i < c.tp : i >= c.sick && i < c.sick + c.fp;
      const cx = 24 + col * 14, cy = 16 + row * 18;
      if (isPos) {
        shape(iconArray, "circle", { cx, cy, r: 6.8, fill: "none", stroke: "#f59e0b", "stroke-width": 2.2 });
      }
      shape(iconArray, "circle", { cx, cy, r: 4.2, fill: isSick ? "#dc2626" : "#94a3b8" });
    }
    shape(iconArray, "text", { x: 315, y: 30, "font-size": 12, "font-weight": "bold", fill: "#dc2626" }, `● ${c.sick} Truly sick (${c.tp} test +)`);
    shape(iconArray, "text", { x: 315, y: 54, "font-size": 12, "font-weight": "bold", fill: "var(--ink,#475569)" }, `● ${100 - c.sick} Healthy (${c.fp} false +)`);
    shape(iconArray, "text", { x: 315, y: 78, "font-size": 12, "font-weight": "bold", fill: "#b45309" }, `◯ Gold ring = tested positive (${c.tp + c.fp})`);

    const tray = E("div", { class: "cs-nodes" });
    function paint(silent) {
      const chosen = pick >= 0 ? options[pick] : null;
      tray.replaceChildren(
        ...options.map((o, i) =>
          E("button", {
            class: "cs-tile" + (pick === i ? (o.ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = i; paint(); },
          }, [E("strong", { text: o.label })]),
        ),
      );
      if (!silent) {
        if (chosen?.ok) B.sfx?.win();
        else B.sfx?.boing();
      }
      feedback.textContent = chosen?.ok
        ? `★ Bayes’ rule! Out of ${c.tp + c.fp} gold rings, ${c.tp} are red (${truePct}%) — ignoring the base rate causes big diagnostic errors.`
        : chosen
          ? `Count ALL gold-ringed dots (${c.tp} red + ${c.fp} grey = ${c.tp + c.fp}), then find what share are red!`
          : "Look at the 100 people: out of everyone wearing a gold + ring, how many are actually red?";
    }
    stage.append(E("h2", { text: "Test is 90% accurate. Given a + result, what is P(Sick | +)?" }), iconArray, tray);
    solution(`${truePct}% = ${c.tp} / (${c.tp} + ${c.fp})\nBayes’ theorem: P(D|+) = P(+|D)P(D) / [P(+|D)P(D) + P(+|¬D)P(¬D)]. When prevalence is low, false positives rival true positives.`);
    paint(true);
  });

  // 4. Medicine: Pharmacokinetics Half-Life Dosing Window (Sawtooth Curve SVG)
  add("medicine", "Medicine half-life: stay in the green zone", "7-12", ({ B, E, stage, solution, feedback }) => {
    let level = 8, step = 0, failed = false;
    let history = [8];
    const pkSvg = compactSvg("Pharmacokinetics decay sawtooth curve", "0 0 540 105", "min(15dvh,102px)");
    const meter = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function act(addDose) {
      if (step >= 3 || failed) return;
      const decayed = level / 2;
      history.push(decayed);
      level = decayed + (addDose ? 4 : 0);
      history.push(level);
      step++;
      if (level < 4 || level > 8) failed = true;
      paint();
    }
    function paint(silent) {
      const ok = !failed && step === 3;
      pkSvg.replaceChildren();
      const yOf = (v) => 96 - Math.min(11, Math.max(0, v)) * 8;
      // Red toxic zone (>8), green safe zone [4,8], low fade zone (<4)
      shape(pkSvg, "rect", { x: 40, y: 8, width: 470, height: yOf(8) - 8, fill: "#fee2e2" });
      shape(pkSvg, "rect", { x: 40, y: yOf(8), width: 470, height: yOf(4) - yOf(8), fill: "#dcfce7" });
      shape(pkSvg, "rect", { x: 40, y: yOf(4), width: 470, height: 96 - yOf(4), fill: "#fef9c3" });
      shape(pkSvg, "text", { x: 48, y: yOf(8) + 14, "font-size": 10.5, "font-weight": "bold", fill: "#15803d" }, "Safe [4–8 mg/L]");
      shape(pkSvg, "text", { x: 48, y: 20, "font-size": 10, fill: "#b91c1c" }, "Too high (>8)");
      // Plot sawtooth points across steps 0..3
      const pts = [[40, yOf(8)]];
      for (let i = 1; i < history.length; i += 2) {
        const sIdx = (i + 1) / 2;
        const x = 40 + sIdx * 150;
        pts.push([x, yOf(history[i])]);
        if (i + 1 < history.length) pts.push([x, yOf(history[i + 1])]);
      }
      shape(pkSvg, "polyline", { points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: failed ? "#dc2626" : "#0f766e", "stroke-width": 3.5 });
      const last = pts.at(-1);
      shape(pkSvg, "circle", { cx: last[0], cy: last[1], r: 5.5, fill: failed ? "#dc2626" : "#0f766e" });

      meter.textContent = `Hour ${step * 4}: Blood level = ${level.toFixed(1)} mg/L · Safe window [4.0, 8.0]`;
      meter.classList.toggle("matched", ok);
      btns.replaceChildren(
        E("button", { class: "primary", text: "💊 Give +4 mg dose", disabled: step >= 3 || failed, onclick: () => act(true) }),
        E("button", { text: "⏳ Wait (no dose)", disabled: step >= 3 || failed, onclick: () => act(false) }),
        E("button", { text: "↺ Restart", onclick: () => { level = 8; step = 0; failed = false; history = [8]; paint(); } }),
      );
      if (!silent) {
        if (ok) B.sfx?.win();
        else if (failed) B.sfx?.boing();
        else B.sfx?.chime();
      }
      feedback.textContent = ok
        ? "★ Steady state reached! Giving half the peak dose every half-life holds concentration right at 8 mg/L."
        : failed
          ? level < 4
            ? "Too low (< 4 mg/L)! Medicine wore off — restart and dose every half-life."
            : "Too high (> 8 mg/L)! Toxicity risk."
          : "Each 4 hours the body clears half the medicine. Choose Dose (+4) or Wait to stay in the green band!";
    }
    stage.append(E("h2", { text: "Keep medicine in the safe zone [4, 8] for 3 half-lives" }), pkSvg, meter, btns);
    solution("Give +4 mg at each half-life (8 → 8/2+4 = 8 → 8 → 8).\nFirst-order pharmacokinetics: C(t) = C₀·(1/2)^(t/t½). Maintenance dose D = ½ C_max maintains steady state.");
    paint(true);
  });

  // 5. Medicine: Neuron Action Potential Sequence (Oscilloscope + Axon Gates SVG)
  add("medicine", "Action potential: fire a nerve spike", "hs", ({ B, E, stage, solution, feedback, shuffle }) => {
    const seq = [
      { label: "Open Na⁺ channels (inflow → +40 mV)", mv: "+40 mV (Depolarized)" },
      { label: "Open K⁺ channels (outflow → −80 mV)", mv: "−80 mV (Repolarized)" },
      { label: "Na⁺/K⁺ pump restores −70 mV", mv: "−70 mV (Resting)" },
    ];
    const order = shuffle(seq);
    let idx = 0;
    const scopeSvg = compactSvg("Membrane voltage oscilloscope and axon ion gates", "0 0 540 105", "min(15dvh,102px)");
    const out = E("output", { class: "lab-output" });
    const tray = E("div", { class: "choices" });
    function paint(silent) {
      const done = idx === 3;
      scopeSvg.replaceChildren();
      // Left: Oscilloscope trace
      shape(scopeSvg, "rect", { x: 16, y: 8, width: 290, height: 88, rx: 12, fill: "#0f172a" });
      shape(scopeSvg, "line", { x1: 28, y1: 72, x2: 294, y2: 72, stroke: "#334155", "stroke-dasharray": "4 4" });
      const tracePts = [[30, 72], [85, 72]];
      if (idx >= 1) tracePts.push([135, 18]);
      if (idx >= 2) tracePts.push([195, 84]);
      if (idx >= 3) tracePts.push([250, 72], [290, 72]);
      shape(scopeSvg, "polyline", { points: tracePts.map((p) => p.join(",")).join(" "), fill: "none", stroke: "#34d399", "stroke-width": 3.5 });
      const lastPt = tracePts.at(-1);
      shape(scopeSvg, "circle", { cx: lastPt[0], cy: lastPt[1], r: 5, fill: "#fde047" });
      shape(scopeSvg, "text", { x: 26, y: 24, "font-size": 10.5, fill: "#94a3b8" }, "+40 mV");
      shape(scopeSvg, "text", { x: 26, y: 86, "font-size": 10.5, fill: "#94a3b8" }, "−80 mV");
      // Right: Axon membrane + Na+/K+ gates
      shape(scopeSvg, "rect", { x: 325, y: 12, width: 198, height: 80, rx: 12, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": 1.5 });
      shape(scopeSvg, "rect", { x: 335, y: 46, width: 178, height: 12, rx: 4, fill: "#cbd5e1" });
      shape(scopeSvg, "rect", { x: 365, y: 40, width: 32, height: 24, rx: 6, fill: idx === 1 ? "#fb923c" : "#e2e8f0", stroke: "#ea580c", "stroke-width": 2 });
      shape(scopeSvg, "text", { x: 381, y: 56, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e293b" }, "Na⁺");
      shape(scopeSvg, "rect", { x: 445, y: 40, width: 32, height: 24, rx: 6, fill: idx === 2 ? "#60a5fa" : "#e2e8f0", stroke: "#2563eb", "stroke-width": 2 });
      shape(scopeSvg, "text", { x: 461, y: 56, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e293b" }, "K⁺");
      shape(scopeSvg, "text", { x: 424, y: 30, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#334155" }, idx === 1 ? "Na⁺ floods IN ↓" : idx === 2 ? "K⁺ rushes OUT ↑" : idx === 3 ? "Pump balanced ✓" : "At rest (−70 mV)");

      out.textContent = idx === 0 ? "Resting membrane: −70 mV" : seq[idx - 1].mv;
      out.classList.toggle("matched", done);
      tray.replaceChildren(
        ...order.map((item) =>
          E("button", {
            text: item.label,
            disabled: done || seq.indexOf(item) < idx,
            onclick: () => {
              if (item !== seq[idx]) {
                B.sfx?.boing();
                feedback.textContent = "Check the voltage! Sodium (Na⁺) rushes IN first to spike positive, then Potassium (K⁺) rushes OUT.";
                return;
              }
              idx++;
              paint();
            },
          }),
        ),
      );
      if (!silent) {
        if (done) B.sfx?.win();
        else B.sfx?.pop();
      }
      if (done) feedback.textContent = "★ Textbook Hodgkin-Huxley action potential fired and reset!";
    }
    stage.append(E("h2", { text: "Trigger the ion channels in exact order to fire a neuron" }), scopeSvg, out, tray);
    solution(seq.map((s) => s.label).join(" → ") + "\nAll-or-none spike: voltage-gated Na⁺ influx drives depolarization, K⁺ efflux drives repolarization & refractory period.");
    paint(true);
  });

  // 6. Geometry: Euler Characteristic V - E + F = 2 vs Torus (Wireframes SVG)
  add("geometry_lab", "Euler’s formula: V − E + F = 2", "7-12", ({ B, E, stage, solution, feedback }) => {
    const solids = [
      { name: "🔺 Tetrahedron", V: 4, E: 6, F: 4, hole: false },
      { name: "🎲 Cube", V: 8, E: 12, F: 6, hole: false },
      { name: "💎 Octahedron", V: 6, E: 12, F: 8, hole: false },
      { name: "🍩 Donut (Torus)", V: 16, E: 32, F: 16, hole: true },
    ];
    let pick = -1;
    const wireSvg = compactSvg("3D wireframe polyhedra and torus", "0 0 540 100", "min(14dvh,96px)");
    function drawWireframes() {
      wireSvg.replaceChildren();
      // Tetrahedron at x=75
      shape(wireSvg, "polygon", { points: "75,14 40,82 110,82", fill: "#fde9c6", stroke: "#b45309", "stroke-width": 2.5 });
      shape(wireSvg, "line", { x1: 75, y1: 14, x2: 82, y2: 64, stroke: "#b45309", "stroke-width": 1.8 });
      shape(wireSvg, "line", { x1: 40, y1: 82, x2: 82, y2: 64, stroke: "#b45309", "stroke-width": 1.8, "stroke-dasharray": "3 3" });
      shape(wireSvg, "line", { x1: 110, y1: 82, x2: 82, y2: 64, stroke: "#b45309", "stroke-width": 1.8, "stroke-dasharray": "3 3" });
      // Cube at x=205
      shape(wireSvg, "rect", { x: 175, y: 30, width: 48, height: 48, fill: "#d9effd", stroke: "#0369a1", "stroke-width": 2.5 });
      shape(wireSvg, "rect", { x: 193, y: 16, width: 48, height: 48, fill: "none", stroke: "#0369a1", "stroke-width": 2, "stroke-dasharray": "3 2" });
      shape(wireSvg, "line", { x1: 175, y1: 30, x2: 193, y2: 16, stroke: "#0369a1", "stroke-width": 2 });
      shape(wireSvg, "line", { x1: 223, y1: 30, x2: 241, y2: 16, stroke: "#0369a1", "stroke-width": 2 });
      shape(wireSvg, "line", { x1: 223, y1: 78, x2: 241, y2: 64, stroke: "#0369a1", "stroke-width": 2 });
      // Octahedron at x=335
      shape(wireSvg, "polygon", { points: "335,12 372,50 335,88 298,50", fill: "#e4e4fd", stroke: "#4f46e5", "stroke-width": 2.5 });
      shape(wireSvg, "line", { x1: 298, y1: 50, x2: 372, y2: 50, stroke: "#4f46e5", "stroke-width": 2 });
      shape(wireSvg, "line", { x1: 335, y1: 12, x2: 335, y2: 88, stroke: "#4f46e5", "stroke-width": 1.8 });
      // Torus at x=465
      shape(wireSvg, "ellipse", { cx: 465, cy: 50, rx: 46, ry: 28, fill: "#fce7f3", stroke: "#be185d", "stroke-width": 2.5 });
      shape(wireSvg, "ellipse", { cx: 465, cy: 50, rx: 16, ry: 9, fill: "#ffffff", stroke: "#be185d", "stroke-width": 2 });
      shape(wireSvg, "text", { x: 465, y: 92, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "#be185d" }, "1 hole (g=1)");
    }
    drawWireframes();
    const tray = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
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
      if (!silent) {
        if (s?.hole) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = s?.hole
        ? "★ Found the topological invariant! Every sphere-like polyhedron has χ = 2, while a 1-hole torus has χ = 2 − 2g = 0."
        : s
          ? `${s.name} has V − E + F = ${chi} (sphere topology, 0 holes). Which shape breaks χ = 2?`
          : "Tap shapes to inspect V − E + F and find the one whose Euler characteristic is NOT 2.";
    }
    stage.append(E("h2", { text: "Which 3D shape does NOT satisfy V − E + F = 2?" }), wireSvg, tray, out);
    solution("🍩 Donut (Torus): V − E + F = 16 − 32 + 16 = 0.\nEuler-Poincaré formula: χ = V − E + F = 2 − 2g, where g is the genus (number of holes).");
    paint(true);
  });

  // 7. Geometry: Spherical Triangle Excess (Orthographic Globe SVG)
  add("geometry_lab", "Curved globe triangle (> 180°)", "ms", ({ B, E, stage, solution, feedback }, round) => {
    const goalSum = [270, 240, 210][round % 3];
    const goalTurn = goalSum - 180;
    let eqAngle = 30;
    const globeSvg = compactSvg("Orthographic globe showing spherical triangle wedge", "0 0 540 112", "min(16dvh,106px)");
    const out = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const sum = 90 + 90 + eqAngle;
      const ok = sum === goalSum;
      globeSvg.replaceChildren();
      const cx = 270, cy = 58, R = 48;
      shape(globeSvg, "circle", { cx, cy, r: R, fill: "#d9effd", stroke: "#0369a1", "stroke-width": 2.5 });
      // Equator arc
      shape(globeSvg, "path", { d: `M ${cx - R} ${cy + 12} Q ${cx} ${cy + 28} ${cx + R} ${cy + 12}`, fill: "none", stroke: "#0284c7", "stroke-width": 2 });
      // Spherical triangle wedge from North pole (cx, cy-R) down to two points on equator
      const span = (eqAngle / 120) * (R * 0.85);
      const pL = `${cx - span * 0.3},${cy + 18}`;
      const pR = `${cx + span},${cy + 16}`;
      shape(globeSvg, "path", {
        d: `M ${cx} ${cy - R} Q ${cx - span * 0.45} ${cy - 8} ${pL} Q ${cx + span * 0.35} ${cy + 23} ${pR} Q ${cx + span * 0.85} ${cy - 10} ${cx} ${cy - R} Z`,
        fill: ok ? "rgba(34,197,94,0.45)" : "rgba(251,146,60,0.45)",
        stroke: "#ea580c",
        "stroke-width": 2.5,
      });
      shape(globeSvg, "circle", { cx, cy: cy - R, r: 4, fill: "#1e293b" });
      shape(globeSvg, "text", { x: cx + R + 16, y: 42, "font-size": 12, "font-weight": "bold", fill: "var(--ink,#1e293b)" }, `Pole angle: ${eqAngle}°`);
      shape(globeSvg, "text", { x: cx + R + 16, y: 64, "font-size": 12, fill: "var(--ink,#334155)" }, `Equator corners: 90° + 90°`);
      shape(globeSvg, "text", { x: cx + R + 16, y: 84, "font-size": 12, "font-weight": "bold", fill: ok ? "#15803d" : "#b45309" }, `Sum = ${sum}°`);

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
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ ${goalSum}° triangle on a sphere! Positive Gaussian curvature K > 0 adds angle excess proportional to area.`
        : `Two legs meet the equator at 90° each. Choose the equator arc to make angle sum = ${goalSum}°.`;
    }
    stage.append(E("h2", { text: `Walk a globe triangle whose angles sum to ${goalSum}°` }), globeSvg, btns, out);
    solution(`Choose Equator arc ${goalTurn}° → 90° + 90° + ${goalTurn}° = ${goalSum}°.\nGirard / Gauss-Bonnet theorem: on a unit sphere, α + β + γ − π = Area(triangle).`);
    paint(true);
  });

  // 8. Physics: Special Relativity Light-Clock Time Dilation (rAF Dual Photon Animation!)
  add("physical", "Relativity light clock: time slows down", "ms", ({ B, E, stage, solution, feedback, onCleanup }, round) => {
    const speeds = [
      { label: "0.0 c (Parked)", v: 0, gamma: 1.0 },
      { label: "0.6 c (Fast)", v: 0.6, gamma: 1.25 },
      { label: "0.8 c (Super fast)", v: 0.8, gamma: 1.67 },
    ];
    const targetIdx = round % 2 === 0 ? 1 : 2;
    let pick = 0;
    const clockSvg = compactSvg("Stationary Earth light clock vs moving Rocket light clock", "0 0 540 105", "min(15dvh,102px)");
    // Stationary Earth clock (left)
    shape(clockSvg, "rect", { x: 20, y: 12, width: 150, height: 82, rx: 12, fill: "#f1f5f9", stroke: "#64748b", "stroke-width": 1.5 });
    shape(clockSvg, "rect", { x: 75, y: 20, width: 40, height: 5, rx: 2, fill: "#334155" });
    shape(clockSvg, "rect", { x: 75, y: 80, width: 40, height: 5, rx: 2, fill: "#334155" });
    shape(clockSvg, "line", { x1: 95, y1: 25, x2: 95, y2: 80, stroke: "#cbd5e1", "stroke-width": 2, "stroke-dasharray": "3 3" });
    const earthPhoton = shape(clockSvg, "circle", { cx: 95, cy: 52, r: 5.5, fill: "#eab308", stroke: "#854d0e", "stroke-width": 1.5 });
    shape(clockSvg, "text", { x: 95, y: 98, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "var(--ink,#334155)" }, "🌍 Earth Clock");

    // Moving Rocket clock (right)
    shape(clockSvg, "rect", { x: 190, y: 12, width: 330, height: 82, rx: 12, fill: "#0f172a" });
    const diagPath = shape(clockSvg, "polyline", { points: "230,80 355,25 480,80", fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-dasharray": "4 3" });
    const rocketTop = shape(clockSvg, "rect", { x: 215, y: 20, width: 36, height: 5, rx: 2, fill: "#e2e8f0" });
    const rocketBot = shape(clockSvg, "rect", { x: 215, y: 80, width: 36, height: 5, rx: 2, fill: "#e2e8f0" });
    const rocketPhoton = shape(clockSvg, "circle", { cx: 233, cy: 52, r: 5.5, fill: "#fde047" });
    const tickLabel = shape(clockSvg, "text", { x: 355, y: 98, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "var(--ink,#334155)" }, "🚀 Rocket Clock");

    let rafId = 0, tStart = performance.now();
    function frame(now) {
      const s = speeds[pick];
      const dt = ((now - tStart) / 1000) % 4;
      // Earth photon bounces every 1.0s
      const ePhase = (dt * 2) % 2;
      const eFrac = ePhase <= 1 ? ePhase : 2 - ePhase;
      earthPhoton.setAttribute("cy", String(80 - eFrac * 55));

      // Rocket photon moves at SAME speed c, so diagonal bounce takes gamma× longer!
      const rPhase = ((dt * 2) / s.gamma) % 2;
      const rFrac = rPhase <= 1 ? rPhase : 2 - rPhase;
      const shipX = 230 + (dt / 4) * (s.v * 260);
      rocketTop.setAttribute("x", String(shipX - 18));
      rocketBot.setAttribute("x", String(shipX - 18));
      rocketPhoton.setAttribute("cx", String(shipX));
      rocketPhoton.setAttribute("cy", String(80 - rFrac * 55));
      rafId = requestAnimationFrame(frame);
    }
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      rafId = requestAnimationFrame(frame);
      onCleanup(() => cancelAnimationFrame(rafId));
    }

    const out = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const s = speeds[pick];
      const ok = pick === targetIdx;
      const span = Math.max(10, Math.round(s.v * 150));
      diagPath.setAttribute("points", `${355 - span},80 355,25 ${355 + span},80`);
      tickLabel.textContent = `🚀 Rocket (${s.label}) · γ = ${s.gamma.toFixed(2)}×`;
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
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ γ = 1 / √(1 − ${s.v}²) = ${s.gamma.toFixed(2)}! The diagonal photon path is longer while light speed c stays constant.`
        : `Pick the rocket speed where 10 ship seconds stretch to ${(10 * speeds[targetIdx].gamma).toFixed(1)} Earth seconds.`;
    }
    stage.append(E("h2", { text: `Make 10 s on the rocket equal ${(10 * speeds[targetIdx].gamma).toFixed(1)} s on Earth` }), clockSvg, btns, out);
    solution(`${speeds[targetIdx].label} (γ = ${speeds[targetIdx].gamma.toFixed(2)})\nTime dilation: Δt = γ·Δτ where γ = 1 / √(1 − v²/c²). By Pythagoras on the light clock, (cΔt)² = (cΔτ)² + (vΔt)².`);
    paint(true);
  });

  // 9. Electricity: Nyquist Sampling & Aliasing
  add("electricity", "Nyquist rate: stop signal aliasing", "ug", ({ B, E, stage, solution, feedback }) => {
    const rates = [2, 3, 4, 8];
    let samples = 2;
    const graph = svg("True wave vs sampled reconstruction");
    graph.setAttribute("viewBox", "0 0 500 180");
    graph.classList.add("nyquist-graph");
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      graph.replaceChildren();
      const f = 2;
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
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? "★ Nyquist-Shannon satisfied (f_s = 8 > 2·f = 4 Hz)! No aliasing — the true wave is faithfully captured."
        : `At ${samples} samples/sec for a 2 Hz wave, the orange dots alias into a flat or fake slow wave! Sample faster than 2 × 2 = 4 Hz.`;
    }
    stage.append(E("h2", { text: "Choose a sampling rate fast enough to capture this 2 Hz wave" }), graph, btns);
    solution("8 samples/sec (> 2 × 2 Hz)\nNyquist-Shannon sampling theorem: bandlimited signals of max frequency B require f_s > 2B to avoid aliasing.");
    paint(true);
  });

  // 10. Music Theory: Authentic Cadence & Circle of Fifths (NO prompt spoiler!)
  add("music_theory", "Build a musical cadence (I → IV → V → I)", "7-12", ({ B, E, stage, solution, feedback }) => {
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
    function paint(silent) {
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
      if (!silent) {
        if (ok) B.sfx?.win();
        else if (seq.length === 4) B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ Authentic cadence I → IV → V → I! Leading tone B in V pulls strongly home to C in I."
        : seq.length === 4
          ? "Listen to how each chord feels! Start at Home, step Away, build Tension, and resolve back Home."
          : "Tap 4 chords in sequence: Home → Away → Tension → Home!";
    }
    stage.append(E("h2", { text: "Build and hear a classic 4-chord authentic cadence returning home" }), line, tray);
    solution("I (C) → IV (F) → V (G) → I (C)\nFunctional harmony: tonic (I) establishes key, subdominant (IV) prepares, dominant (V) creates tritone/leading-tone tension resolving to tonic (I).");
    paint(true);
  });

  // 11. Law: Standards of Proof & Legal Reasoning (Gauge SVG + shuffled)
  add("law", "Standards of proof: civil vs criminal", "7-12", ({ B, E, stage, solution, feedback, shuffle }, round) => {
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
    const standards = shuffle(["Preponderance (> 50%)", "Beyond a reasonable doubt", "Strict scrutiny"]);
    let pick = "";
    const gaugeSvg = compactSvg("Legal burden of proof meter", "0 0 540 90", "min(13dvh,88px)");
    const tray = E("div", { class: "cs-nodes" });
    function paint(silent) {
      const ok = pick === c.best;
      gaugeSvg.replaceChildren();
      shape(gaugeSvg, "rect", { x: 40, y: 24, width: 460, height: 22, rx: 11, fill: "#e2e8f0" });
      const pct = pick === "Preponderance (> 50%)" ? 52 : pick === "Beyond a reasonable doubt" ? 96 : pick === "Strict scrutiny" ? 99 : 0;
      const barColor = pick === "Preponderance (> 50%)" ? "#f59e0b" : pick === "Beyond a reasonable doubt" ? "#0284c7" : "#7c3aed";
      if (pct) shape(gaugeSvg, "rect", { x: 40, y: 24, width: Math.round(4.6 * pct), height: 22, rx: 11, fill: barColor });
      for (const [xx, lbl] of [[275, "51% Tipping Scale"], [472, "95%+ Doubt"], [500, "Compelling Shield"]]) {
        shape(gaugeSvg, "line", { x1: xx, y1: 18, x2: xx, y2: 52, stroke: "#475569", "stroke-width": 2 });
        shape(gaugeSvg, "text", { x: xx - 16, y: 70, "text-anchor": "middle", "font-size": 10.5, fill: "var(--ink,#334155)" }, lbl);
      }

      tray.replaceChildren(
        ...standards.map((st) =>
          E("button", {
            class: "cs-tile" + (pick === st ? (ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = st; paint(); },
          }, [E("strong", { text: st })]),
        ),
      );
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ " + c.why
        : pick
          ? "Ask: Is this a civil money dispute, criminal liberty, or a constitutional classification?"
          : "Tap the legal standard a court must apply to this case.";
    }
    stage.append(E("h2", { text: c.title }), gaugeSvg, tray);
    solution(`${c.best}\n${c.why}`);
    paint(true);
  });

  // 12. Writing: Syllogism Validity & Counterexample (Euler/Venn SVG)
  add("writing", "Spot the hidden logic flaw (syllogism)", "7-12", ({ B, E, stage, solution, feedback, shuffle }, round) => {
    const cases = [
      {
        claim: "Premise 1: All dogs are mammals.\nPremise 2: All cats are mammals.\nConclusion: Therefore, all cats are dogs.",
        best: "Undistributed middle (both live inside Mammals without overlapping)",
        choices: [
          "Undistributed middle (both live inside Mammals without overlapping)",
          "Valid deduction — the conclusion must be true",
          "Premise 1 is false",
        ],
        outer: "Mammals", left: "🐶 Dogs", right: "🐱 Cats",
      },
      {
        claim: "Premise 1: If it rains, the sidewalk gets wet.\nPremise 2: The sidewalk is wet.\nConclusion: Therefore, it rained.",
        best: "Affirming the consequent (a sprinkler could wet the sidewalk!)",
        choices: [
          "Affirming the consequent (a sprinkler could wet the sidewalk!)",
          "Valid modus ponens deduction",
          "Contradictory premises",
        ],
        outer: "Wet Sidewalk", left: "🌧️ Rain", right: "💦 Sprinkler",
      },
    ];
    const c = cases[round % cases.length];
    const shuffledChoices = shuffle(c.choices);
    let pick = "";
    const eulerSvg = compactSvg("Euler circles showing sets inside outer circle", "0 0 540 100", "min(14dvh,96px)");
    shape(eulerSvg, "ellipse", { cx: 270, cy: 50, rx: 210, ry: 42, fill: "#f1f5f9", stroke: "#64748b", "stroke-width": 2 });
    shape(eulerSvg, "text", { x: 270, y: 24, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#334155" }, c.outer);
    shape(eulerSvg, "ellipse", { cx: 185, cy: 58, rx: 72, ry: 25, fill: "#fde9c6", stroke: "#b45309", "stroke-width": 2 });
    shape(eulerSvg, "text", { x: 185, y: 62, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, c.left);
    shape(eulerSvg, "ellipse", { cx: 355, cy: 58, rx: 72, ry: 25, fill: "#d9effd", stroke: "#0369a1", "stroke-width": 2 });
    shape(eulerSvg, "text", { x: 355, y: 62, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, c.right);

    const box = E("p", { class: "case-note", style: "white-space:pre-line", text: c.claim });
    const tray = E("div", { class: "cs-nodes" });
    function paint(silent) {
      const ok = pick === c.best;
      tray.replaceChildren(
        ...shuffledChoices.map((ch) =>
          E("button", {
            class: "cs-tile" + (pick === ch ? (ok ? " cs-hit" : " try-again") : ""),
            onclick: () => { pick = ch; paint(); },
          }, [E("small", { text: ch })]),
        ),
      );
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ Sharp critical reasoning! Naming the exact logical fallacy lets you refute weak essays cleanly."
        : pick
          ? "Look at the two separate circles inside the big oval — can both premises be TRUE while the conclusion is FALSE?"
          : "Is this argument logically valid, or what exact fallacy does it commit?";
    }
    stage.append(E("h2", { text: "Test this essay argument for logical validity" }), eulerSvg, box, tray);
    solution(`${c.best}\nA deductive argument is valid iff no counterexample makes all premises true and the conclusion false.`);
    paint(true);
  });

  // 13. Linux: chmod Octal Permissions Builder
  add("linux", "chmod bits: build Unix permissions", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const targets = [
      { octal: "755", desc: "Owner rwx, Group r-x, Other r-x (executable script)" },
      { octal: "644", desc: "Owner rw-, Group r--, Other r-- (readable document)" },
      { octal: "700", desc: "Owner rwx, Group ---, Other --- (private folder)" },
    ];
    const t = targets[round % targets.length];
    const perms = [[1, 0, 0], [0, 0, 0], [0, 0, 0]];
    const roles = ["Owner", "Group", "Other"];
    const flags = [["r (4)", 4], ["w (2)", 2], ["x (1)", 1]];
    const grid = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const code = perms.map((g) => g[0] * 4 + g[1] * 2 + g[2]).join("");
      const sym = perms.map((g) => (g[0] ? "r" : "-") + (g[1] ? "w" : "-") + (g[2] ? "x" : "-")).join("");
      const ok = code === t.octal;
      out.textContent = `chmod ${code} (${sym}) · Goal ${t.octal}`;
      out.classList.toggle("matched", ok);
      grid.replaceChildren(
        ...perms.map((g, ri) =>
          E("div", { class: "cs-tile" }, [
            E("small", { text: roles[ri] }),
            E("div", { class: "cs-mini-row" }, flags.map(([lbl], fi) =>
              E("button", {
                text: lbl,
                "aria-pressed": String(!!g[fi]),
                onclick: () => { g[fi] ^= 1; paint(); },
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
        ? `★ chmod ${t.octal} (${sym})! Each octal digit packs 3 permission bits (4=r, 2=w, 1=x).`
        : `Flip r/w/x bits to match ${t.desc}.`;
    }
    stage.append(E("h2", { text: `Build chmod ${t.octal}: ${t.desc}` }), grid, out);
    solution(`chmod ${t.octal}\n${t.desc}\nPOSIX mode bits pack Owner/Group/Other as three 3-bit octal digits (r=4, w=2, x=1).`);
    paint(true);
  });

  // 14. Computer Vision: 1D Edge Detector vs Blur Convolution Kernel (NO "(Edge)" spoiler!)
  add("vision", "Convolution kernel: detect the edge", "hs", ({ B, E, stage, solution, feedback, shuffle }) => {
    const signal = [0, 0, 0, 10, 10, 10];
    const kernels = shuffle([
      { name: "Kernel [−1, 0, +1]", k: [-1, 0, 1], isEdge: true },
      { name: "Kernel [⅓, ⅓, ⅓]", k: [1 / 3, 1 / 3, 1 / 3], isEdge: false },
      { name: "Kernel [0, 1, 0]", k: [0, 1, 0], isEdge: false },
    ]);
    let pick = kernels.findIndex((item) => !item.isEdge);
    let center = 2; // sliding 3-pixel bracket center in 1..4
    const stripSvg = compactSvg("Shaded pixel strip with sliding 3-pixel kernel bracket", "0 0 540 94", "min(14dvh,94px)");
    const strip = E("div", { class: "cs-bit-row" });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const k = kernels[pick].k;
      const resp = [1, 2, 3, 4].map((i) => Math.round(signal[i - 1] * k[0] + signal[i] * k[1] + signal[i + 1] * k[2]));
      const ok = kernels[pick].isEdge;
      stripSvg.replaceChildren();
      signal.forEach((v, i) => {
        const x = 65 + i * 70;
        shape(stripSvg, "rect", { x, y: 20, width: 62, height: 46, rx: 8, fill: v ? "#f8fafc" : "#1e293b", stroke: "#64748b", "stroke-width": 2 });
        shape(stripSvg, "text", { x: x + 31, y: 48, "text-anchor": "middle", "font-size": 14, "font-weight": "bold", fill: v ? "#0f172a" : "#f8fafc" }, String(v));
      });
      // Sliding gold 3-pixel bracket around center
      const bx = 65 + (center - 1) * 70 - 4;
      shape(stripSvg, "rect", { x: bx, y: 14, width: 210, height: 58, rx: 12, fill: "none", stroke: "#f59e0b", "stroke-width": 3.5 });
      shape(stripSvg, "text", { x: 270, y: 88, "text-anchor": "middle", "font-size": 11.5, "font-weight": "bold", fill: "var(--ink,#334155)" },
        `Window around px ${center} → response = ${resp[center - 1]} (tap output tiles below to slide!)`);

      strip.replaceChildren(
        ...resp.map((v, i) =>
          E("button", {
            class: "cs-tile" + (ok && v === 10 ? " cs-hit" : ""),
            onclick: () => { center = i + 1; paint(true); },
          }, [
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
      if (!silent) {
        if (ok) B.sfx?.win();
        else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ Edge isolated! [−1, 0, +1] outputs 0 on flat dark/bright regions and spikes (+10) right at the boundary."
        : "Watch the flat regions: an edge detector should output 0 where brightness doesn’t change and spike at the jump!";
    }
    stage.append(E("h2", { text: "Input brightness [0, 0, 0, 10, 10, 10]: pick the edge-detecting filter" }), stripSvg, btns, strip);
    solution("Derivative kernel [−1, 0, +1] → response [0, 10, 10, 0]\nDiscrete convolution (f * g)[n] = ∑ f[n−m]g[m] approximates ∂I/∂x (Sobel/Prewitt edge operators).");
    paint(true);
  });
})();
