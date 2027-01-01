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
  add("biology", "DNA to mRNA codon translator", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const CODON_POOL = [
      [["T","A","C"], ["A","U","G"], "Start (Met)"],
      [["C","C","G"], ["G","G","C"], "Glycine (Gly)"],
      [["C","T","T"], ["G","A","A"], "Glutamate (Glu)"],
      [["A","T","T"], ["U","A","A"], "Stop (Ochre)"],
      [["A","T","C"], ["U","A","G"], "Stop (Amber)"],
      [["A","C","T"], ["U","G","A"], "Stop (Opal)"],
      [["T","T","T"], ["A","A","A"], "Lysine (Lys)"],
      [["T","T","C"], ["A","A","G"], "Lysine (Lys)"],
      [["A","A","A"], ["U","U","U"], "Phenylalanine (Phe)"],
      [["A","A","G"], ["U","U","C"], "Phenylalanine (Phe)"],
      [["G","G","T"], ["C","C","A"], "Proline (Pro)"],
      [["G","G","A"], ["C","C","U"], "Proline (Pro)"],
      [["G","G","C"], ["C","C","G"], "Proline (Pro)"],
      [["G","G","G"], ["C","C","C"], "Proline (Pro)"],
      [["G","C","T"], ["C","G","A"], "Arginine (Arg)"],
      [["G","C","A"], ["C","G","U"], "Arginine (Arg)"],
      [["G","C","G"], ["C","G","C"], "Arginine (Arg)"],
      [["C","G","A"], ["G","C","U"], "Alanine (Ala)"],
      [["C","G","T"], ["G","C","A"], "Alanine (Ala)"],
      [["C","G","C"], ["G","C","G"], "Alanine (Ala)"],
      [["C","G","G"], ["G","C","C"], "Alanine (Ala)"],
      [["T","G","G"], ["A","C","C"], "Threonine (Thr)"],
      [["T","G","A"], ["A","C","U"], "Threonine (Thr)"],
      [["T","G","C"], ["A","C","G"], "Threonine (Thr)"],
      [["T","G","T"], ["A","C","A"], "Threonine (Thr)"],
      [["G","T","A"], ["C","A","U"], "Histidine (His)"],
      [["G","T","G"], ["C","A","C"], "Histidine (His)"],
      [["C","A","T"], ["G","U","A"], "Valine (Val)"],
      [["C","A","A"], ["G","U","U"], "Valine (Val)"],
      [["C","A","C"], ["G","U","G"], "Valine (Val)"],
      [["C","A","G"], ["G","U","C"], "Valine (Val)"],
      [["A","C","A"], ["U","G","U"], "Cysteine (Cys)"],
      [["A","C","G"], ["U","G","C"], "Cysteine (Cys)"],
      [["A","C","C"], ["U","G","G"], "Tryptophan (Trp)"],
      [["A","T","G"], ["U","A","C"], "Tyrosine (Tyr)"],
      [["A","T","A"], ["U","A","U"], "Tyrosine (Tyr)"],
      [["G","T","T"], ["C","A","A"], "Glutamine (Gln)"],
      [["G","T","C"], ["C","A","G"], "Glutamine (Gln)"],
      [["C","T","G"], ["G","A","C"], "Aspartate (Asp)"],
      [["C","T","A"], ["G","A","U"], "Aspartate (Asp)"],
      [["A","G","C"], ["U","C","G"], "Serine (Ser)"],
      [["A","G","A"], ["U","C","U"], "Serine (Ser)"],
      [["A","G","G"], ["U","C","C"], "Serine (Ser)"],
      [["A","G","T"], ["U","C","A"], "Serine (Ser)"],
      [["T","A","T"], ["A","U","A"], "Isoleucine (Ile)"],
      [["T","A","G"], ["A","U","C"], "Isoleucine (Ile)"],
      [["T","A","A"], ["A","U","U"], "Isoleucine (Ile)"],
      [["T","T","G"], ["A","A","C"], "Asparagine (Asn)"],
      [["T","T","A"], ["A","A","U"], "Asparagine (Asn)"],
      [["G","A","G"], ["C","U","C"], "Leucine (Leu)"],
    ];
    const ex = exercises
      ? exercises({
          seed: "bio_dna_mrna",
          count: 50,
          makeExercise: (i) => {
            const [dna, rna, amino] = CODON_POOL[i % CODON_POOL.length];
            return { dna, rna, amino, key: dna.join("") };
          },
        })
      : null;
    const c = ex || { dna: CODON_POOL[0][0], rna: CODON_POOL[0][1], amino: CODON_POOL[0][2] };
    const bases = ["A", "U", "C", "G"];
    const picked = c.rna.every((b) => b === "A") ? ["U", "U", "U"] : ["A", "A", "A"];
    const dnaSvg = compactSvg("DNA double helix unzipping to mRNA codon and ribosome", "0 0 540 98", "min(14dvh,94px)");
    const row = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const ok = picked.every((b, i) => b === c.rna[i]);
      dnaSvg.replaceChildren();
      // DNA 3'->5' backbone & mRNA 5'->3' ribbon + ribosome dock
      shape(dnaSvg, "line", { x1: 30, y1: 24, x2: 345, y2: 24, stroke: "#0284c7", "stroke-width": 4, "stroke-linecap": "round" });
      shape(dnaSvg, "line", { x1: 30, y1: 74, x2: 345, y2: 74, stroke: "#d97706", "stroke-width": 4, "stroke-linecap": "round" });
      shape(dnaSvg, "text", { x: 24, y: 28, "text-anchor": "end", "font-size": 10.5, "font-weight": "bold", fill: "#0369a1" }, "3'");
      shape(dnaSvg, "text", { x: 352, y: 28, "font-size": 10.5, "font-weight": "bold", fill: "#0369a1" }, "5' DNA");
      shape(dnaSvg, "text", { x: 24, y: 78, "text-anchor": "end", "font-size": 10.5, "font-weight": "bold", fill: "#b45309" }, "5'");
      shape(dnaSvg, "text", { x: 352, y: 78, "font-size": 10.5, "font-weight": "bold", fill: "#b45309" }, "3' mRNA");
      c.dna.forEach((base, i) => {
        const cx = 92 + i * 96;
        const match = picked[i] === c.rna[i];
        shape(dnaSvg, "line", { x1: cx, y1: 36, x2: cx, y2: 60, stroke: match ? "#16a34a" : "#94a3b8", "stroke-width": 2.5, "stroke-dasharray": match ? "none" : "3 3" });
        shape(dnaSvg, "rect", { x: cx - 22, y: 10, width: 44, height: 26, rx: 7, fill: "#d9effd", stroke: "#0284c7", "stroke-width": 1.8 });
        shape(dnaSvg, "text", { x: cx, y: 27, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: "#0b4166" }, base);
        shape(dnaSvg, "rect", { x: cx - 22, y: 60, width: 44, height: 26, rx: 7, fill: match ? "#dcfce7" : "#fde9c6", stroke: match ? "#15803d" : "#d97706", "stroke-width": 2 });
        shape(dnaSvg, "text", { x: cx, y: 77, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: match ? "#14532d" : "#78350f" }, picked[i]);
      });
      shape(dnaSvg, "rect", { x: 400, y: 14, width: 126, height: 70, rx: 16, fill: ok ? "#dcfce7" : "#f1f5f9", stroke: ok ? "#15803d" : "#94a3b8", "stroke-width": 2 });
      shape(dnaSvg, "text", { x: 463, y: 38, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#334155" }, "Ribosome");
      shape(dnaSvg, "text", { x: 463, y: 62, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: ok ? "#15803d" : "#64748b" }, ok ? c.amino : "Pairing…");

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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Exact transcription! ${c.dna.join("")} → ${c.rna.join("")} encodes ${c.amino} (Central Dogma).`
        : "Pair DNA bases to RNA: A→U, T→A, C→G, G→C.";
    }
    stage.append(E("h2", { text: "Transcribe the DNA triplet into mRNA (A→U, T→A, C↔G)" }), dnaSvg, row, out);
    solution(`mRNA = ${c.rna.join("-")} → ${c.amino}\nWatson-Crick RNA transcription replaces Thymine (T) with Uracil (U). 4³ = 64 codons encode 20 amino acids + stop signals.`);
    paint(true);
  });

  // 2. Biology: Hardy-Weinberg Allele Equilibrium (Punnett Area Square SVG)
  add("biology", "Hardy-Weinberg allele balance", "hs", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const baseTargets = [
      { pNum: 5, initP: 3, label: "50% carriers (2pq = 0.50)" },
      { pNum: 8, initP: 3, label: "64% AA (p² = 0.64)" },
      { pNum: 2, initP: 6, label: "64% aa (q² = 0.64)" },
      { pNum: 6, initP: 2, label: "36% AA (p² = 0.36)" },
      { pNum: 4, initP: 7, label: "36% aa (q² = 0.36)" },
      { pNum: 7, initP: 2, label: "49% AA (p² = 0.49)" },
      { pNum: 3, initP: 8, label: "49% aa (q² = 0.49)" },
      { pNum: 9, initP: 4, label: "81% AA (p² = 0.81)" },
      { pNum: 1, initP: 5, label: "81% aa (q² = 0.81)" },
    ];
    const ex = exercises
      ? exercises({
          seed: "bio_hw",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return baseTargets[0];
            const b = baseTargets[i % baseTargets.length];
            const startP = ((b.pNum + 1 + (i % 7)) % 9) + 1;
            const safeStart = startP === b.pNum ? ((b.pNum % 9) + 1) : startP;
            return { pNum: b.pNum, initP: safeStart, label: b.label, key: `${b.pNum}:${safeStart}:${i}` };
          },
        })
      : null;
    const t = ex || baseTargets[round % baseTargets.length];
    let pNum = t.initP ?? 3;
    const punnett = compactSvg("Hardy-Weinberg Punnett area square", "0 0 520 112", "min(16dvh,106px)");
    const cards = E("div", { class: "model-state" });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const p = pNum / 10, q = 1 - p;
      const ok = pNum === t.pNum;
      punnett.replaceChildren();
      const sz = 92, sx = 120, sy = 10, pw = p * sz, qw = q * sz;
      shape(punnett, "rect", { x: sx, y: sy, width: pw, height: pw, fill: "#86efac", stroke: "#15803d", "stroke-width": 1.5 });
      shape(punnett, "rect", { x: sx + pw, y: sy, width: qw, height: pw, fill: "#fde68a", stroke: "#b45309", "stroke-width": 1.5 });
      shape(punnett, "rect", { x: sx, y: sy + pw, width: pw, height: qw, fill: "#fde68a", stroke: "#b45309", "stroke-width": 1.5 });
      shape(punnett, "rect", { x: sx + pw, y: sy + pw, width: qw, height: qw, fill: "#bfdbfe", stroke: "#1d4ed8", "stroke-width": 1.5 });
      if (pw > 18) shape(punnett, "text", { x: sx + pw / 2, y: sy + pw / 2 + 4, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#14532d" }, "AA");
      if (qw > 18) shape(punnett, "text", { x: sx + pw + qw / 2, y: sy + pw + qw / 2 + 4, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e3a8a" }, "aa");
      shape(punnett, "text", { x: sx + pw / 2, y: sy - 1, "text-anchor": "middle", "font-size": 10.5, fill: "var(--ink,#334155)" }, `p=${p.toFixed(1)}`);
      shape(punnett, "text", { x: sx + pw + qw / 2, y: sy - 1, "text-anchor": "middle", "font-size": 10.5, fill: "var(--ink,#334155)" }, `q=${q.toFixed(1)}`);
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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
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
  add("medicine", "Bayesian test: watch the base rate", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "med_bayes",
          count: 50,
          makeExercise: (i, rng) => {
            if (i === 0) return { sick: 10, tp: 9, fp: 9, acc: 90, key: "10:9:9" };
            if (i === 1) return { sick: 20, tp: 18, fp: 8, acc: 90, key: "20:18:8" };
            const sick = [4, 5, 6, 8, 10, 12, 15, 16, 20, 25, 30, 40][i % 12];
            const acc = [80, 85, 90, 95][Math.floor(i / 12) % 4];
            const tp = Math.max(1, Math.min(sick, Math.round((sick * acc) / 100)));
            const fp = Math.max(1, Math.min(100 - sick, Math.round(((100 - sick) * (100 - acc)) / 100) + (i % 3)));
            return { sick, tp, fp, acc, key: `${sick}:${tp}:${fp}:${i}` };
          },
        })
      : null;
    const c = ex || { sick: 10, tp: 9, fp: 9, acc: 90 };
    const truePct = Math.round((100 * c.tp) / (c.tp + c.fp));
    const options = shuffle([
      { label: `${truePct}% (${c.tp} of ${c.tp + c.fp} positives)`, ok: true },
      { label: `${c.acc || 90}% (same as test accuracy)`, ok: false },
      { label: `${c.sick}% (same as base rate)`, ok: false },
    ]);
    let pick = -1;
    const iconArray = compactSvg("100 people natural-frequency icon array", "0 0 540 105", "min(15dvh,102px)");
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
    shape(iconArray, "text", { x: 306, y: 30, "font-size": 11.5, "font-weight": "bold", fill: "#dc2626" }, `● ${c.sick} Truly sick (${c.tp} test +)`);
    shape(iconArray, "text", { x: 306, y: 54, "font-size": 11.5, "font-weight": "bold", fill: "var(--ink,#475569)" }, `● ${100 - c.sick} Healthy (${c.fp} false +)`);
    shape(iconArray, "text", { x: 306, y: 78, "font-size": 11.5, "font-weight": "bold", fill: "#b45309" }, `◯ Gold ring = tested positive (${c.tp + c.fp})`);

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
        if (chosen?.ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = chosen?.ok
        ? `★ Bayes’ rule! Out of ${c.tp + c.fp} gold rings, ${c.tp} are red (${truePct}%) — ignoring the base rate causes big diagnostic errors.`
        : chosen
          ? `Count ALL gold-ringed dots (${c.tp} red + ${c.fp} grey = ${c.tp + c.fp}), then find what share are red!`
          : "Look at the 100 people: out of everyone wearing a gold + ring, how many are actually red?";
    }
    stage.append(E("h2", { text: `Test is ${c.acc || 90}% accurate. Given a + result, what is P(Sick | +)?` }), iconArray, tray);
    solution(`${truePct}% = ${c.tp} / (${c.tp} + ${c.fp})\nBayes’ theorem: P(D|+) = P(+|D)P(D) / [P(+|D)P(D) + P(+|¬D)P(¬D)]. When prevalence is low, false positives rival true positives.`);
    paint(true);
  });

  // 4. Medicine: Pharmacokinetics Half-Life Dosing Window (Sawtooth Curve SVG)
  add("medicine", "Medicine half-life: stay in the green zone", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "med_pk",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { initLevel: 8, lo: 4, hi: 8, dose: 4, stepsGoal: 3, halfHours: 4, key: "0:4-8" };
            const presets = [
              [8, 4, 8, 4, 3, 4],
              [6, 3, 6, 3, 3, 4],
              [10, 5, 10, 5, 3, 6],
              [12, 6, 12, 6, 3, 6],
              [16, 4, 8, 4, 4, 4], // Wait first! 16->8 (+0), then +4...
              [12, 3, 6, 3, 4, 4],
              [8, 4, 8, 4, 4, 5],
            ];
            const [initLevel, lo, hi, dose, stepsGoal, halfHours] = presets[i % presets.length];
            return { initLevel, lo, hi, dose, stepsGoal, halfHours, key: `${i}:${initLevel}:${lo}-${hi}:${stepsGoal}` };
          },
        })
      : null;
    const cfg = ex || { initLevel: 8, lo: 4, hi: 8, dose: 4, stepsGoal: 3, halfHours: 4 };
    let level = cfg.initLevel, step = 0, failed = false;
    let history = [cfg.initLevel];
    const pkSvg = compactSvg("Pharmacokinetics decay sawtooth curve", "0 0 540 105", "min(15dvh,102px)");
    const meter = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function act(addDose) {
      if (step >= cfg.stepsGoal || failed) return;
      const decayed = level / 2;
      history.push(decayed);
      level = decayed + (addDose ? cfg.dose : 0);
      history.push(level);
      step++;
      if (level < cfg.lo || level > cfg.hi) failed = true;
      paint();
    }
    function paint(silent) {
      const ok = !failed && step === cfg.stepsGoal;
      pkSvg.replaceChildren();
      const maxScale = Math.max(11, cfg.hi * 1.4, cfg.initLevel + 2);
      const yOf = (v) => 96 - Math.min(maxScale, Math.max(0, v)) * (84 / maxScale);
      shape(pkSvg, "rect", { x: 40, y: 8, width: 470, height: Math.max(2, yOf(cfg.hi) - 8), fill: "#fee2e2" });
      shape(pkSvg, "rect", { x: 40, y: yOf(cfg.hi), width: 470, height: Math.max(4, yOf(cfg.lo) - yOf(cfg.hi)), fill: "#dcfce7" });
      shape(pkSvg, "rect", { x: 40, y: yOf(cfg.lo), width: 470, height: Math.max(2, 96 - yOf(cfg.lo)), fill: "#fef9c3" });
      shape(pkSvg, "text", { x: 48, y: yOf(cfg.hi) + 14, "font-size": 10.5, "font-weight": "bold", fill: "#15803d" }, `Safe [${cfg.lo}–${cfg.hi} mg/L]`);
      shape(pkSvg, "text", { x: 48, y: 20, "font-size": 10, fill: "#b91c1c" }, `Too high (>${cfg.hi})`);
      const stepW = Math.floor(450 / cfg.stepsGoal);
      const pts = [[40, yOf(cfg.initLevel)]];
      for (let i = 1; i < history.length; i += 2) {
        const sIdx = (i + 1) / 2;
        const x = 40 + sIdx * stepW;
        pts.push([x, yOf(history[i])]);
        if (i + 1 < history.length) pts.push([x, yOf(history[i + 1])]);
      }
      shape(pkSvg, "polyline", { points: pts.map((p) => p.join(",")).join(" "), fill: "none", stroke: failed ? "#dc2626" : "#0f766e", "stroke-width": 3.5 });
      const last = pts.at(-1);
      shape(pkSvg, "circle", { cx: last[0], cy: last[1], r: 5.5, fill: failed ? "#dc2626" : "#0f766e" });

      meter.textContent = `Hour ${step * cfg.halfHours}: Blood level = ${level.toFixed(1)} mg/L · Safe window [${cfg.lo}.0, ${cfg.hi}.0]`;
      meter.classList.toggle("matched", ok);
      btns.replaceChildren(
        E("button", { class: "primary", text: `💊 Give +${cfg.dose} mg dose`, disabled: step >= cfg.stepsGoal || failed, onclick: () => act(true) }),
        E("button", { text: "⏳ Wait (no dose)", disabled: step >= cfg.stepsGoal || failed, onclick: () => act(false) }),
        E("button", { text: "↺ Restart", onclick: () => { level = cfg.initLevel; step = 0; failed = false; history = [cfg.initLevel]; paint(); } }),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (failed) B.sfx?.boing();
        else B.sfx?.chime();
      }
      feedback.textContent = ok
        ? `★ Steady state reached! Maintenance dose +${cfg.dose} mg keeps concentration inside [${cfg.lo}, ${cfg.hi}] mg/L.`
        : failed
          ? level < cfg.lo
            ? `Too low (< ${cfg.lo} mg/L)! Medicine wore off — restart and dose in time.`
            : `Too high (> ${cfg.hi} mg/L)! Toxicity risk — wait a half-life when starting high!`
          : `Each ${cfg.halfHours} hours the body clears half the medicine. Choose Dose (+${cfg.dose}) or Wait to stay in the green band!`;
    }
    stage.append(E("h2", { text: `Keep medicine in the safe zone [${cfg.lo}, ${cfg.hi}] for ${cfg.stepsGoal} half-lives` }), pkSvg, meter, btns);
    solution(`Keep concentration in [${cfg.lo}, ${cfg.hi}] by giving +${cfg.dose} mg whenever half-life decay brings level to ${cfg.lo} mg/L.\nFirst-order pharmacokinetics: C(t) = C₀·(1/2)^(t/t½).`);
    paint(true);
  });

  // 5. Medicine: Neuron Action Potential Sequence (Oscilloscope + Axon Gates SVG)
  add("medicine", "Action potential: fire a nerve spike", "hs", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const NEURO_CASES = [
      {
        title: "Trigger the ion channels in exact order to fire a neuron",
        rest: "Resting membrane: −70 mV",
        seq: [
          { label: "Open Na⁺ channels (inflow → +40 mV)", mv: "+40 mV (Depolarized)" },
          { label: "Open K⁺ channels (outflow → −80 mV)", mv: "−80 mV (Repolarized)" },
          { label: "Na⁺/K⁺ pump restores −70 mV", mv: "−70 mV (Resting)" },
        ],
      },
      {
        title: "Trace how an action potential triggers neurotransmitter release at a synapse",
        rest: "Spike arrives at axon terminal (−70 mV → +30 mV)",
        seq: [
          { label: "Voltage-gated Ca²⁺ enters terminal", mv: "Ca²⁺ influx triggers SNARE" },
          { label: "Vesicles fuse & release neurotransmitter", mv: "Cleft signal crossing" },
          { label: "Ligand-gated Na⁺ opens on next neuron", mv: "Post-synaptic EPSP" },
        ],
      },
      {
        title: "Trace how a myelinated axon conducts impulses rapidly (saltatory jump)",
        rest: "Signal waits at Node of Ranvier #1",
        seq: [
          { label: "Na⁺ spike fires at Node #1", mv: "Local +40 mV spike" },
          { label: "Charge races under myelin sheath", mv: "Fast passive cable jump" },
          { label: "Node #2 hits −55 mV threshold & fires", mv: "Refreshed spike at Node #2" },
        ],
      },
    ];
    const ex = exercises
      ? exercises({
          seed: "med_ap",
          count: 50,
          makeExercise: (i) => {
            const c = NEURO_CASES[i === 0 ? 0 : i % NEURO_CASES.length];
            return { ...c, variant: i, key: `${i}:${c.title}` };
          },
        })
      : null;
    const nc = ex || NEURO_CASES[0];
    const seq = nc.seq;
    const order = shuffle(seq);
    let idx = 0;
    const scopeSvg = compactSvg("Membrane voltage oscilloscope and axon ion gates", "0 0 540 105", "min(11dvh,72px)");
    const out = E("output", { class: "lab-output" });
    const tray = E("div", { class: "choices" });
    function paint(silent) {
      const done = idx === 3;
      scopeSvg.replaceChildren();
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
      shape(scopeSvg, "rect", { x: 325, y: 12, width: 198, height: 80, rx: 12, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": 1.5 });
      shape(scopeSvg, "rect", { x: 335, y: 46, width: 178, height: 12, rx: 4, fill: "#cbd5e1" });
      shape(scopeSvg, "rect", { x: 365, y: 40, width: 32, height: 24, rx: 6, fill: idx === 1 ? "#fb923c" : "#e2e8f0", stroke: "#ea580c", "stroke-width": 2 });
      shape(scopeSvg, "text", { x: 381, y: 56, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e293b" }, "Na⁺");
      shape(scopeSvg, "rect", { x: 445, y: 40, width: 32, height: 24, rx: 6, fill: idx === 2 ? "#60a5fa" : "#e2e8f0", stroke: "#2563eb", "stroke-width": 2 });
      shape(scopeSvg, "text", { x: 461, y: 56, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e293b" }, "K⁺");
      shape(scopeSvg, "text", { x: 424, y: 30, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#334155" }, idx === 1 ? "Ion inflow ↓" : idx === 2 ? "Outflow / Jump ↑" : idx === 3 ? "Signal complete ✓" : "At rest (−70 mV)");

      out.textContent = idx === 0 ? nc.rest : seq[idx - 1].mv;
      out.classList.toggle("matched", done);
      tray.replaceChildren(
        ...order.map((item) =>
          E("button", {
            text: item.label,
            disabled: done || seq.indexOf(item) < idx,
            onclick: () => {
              if (item !== seq[idx]) {
                B.sfx?.boing();
                feedback.textContent = "Check the voltage and biological order! Look at which gate must open first.";
                return;
              }
              idx++;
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
      if (done) feedback.textContent = "★ Textbook Hodgkin-Huxley nerve signal fired and reset!";
    }
    stage.append(E("h2", { text: nc.title }), scopeSvg, out, tray);
    solution(seq.map((s) => s.label).join(" → ") + "\nNa⁺ in → K⁺ out → ATPase.");
    paint(true);
  });

  // 6. Geometry: Euler Characteristic V - E + F = 2 vs Torus (Wireframes SVG)
  add("geometry_lab", "Euler’s formula: V − E + F = 2", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const SETS = [
      [
        { name: "🔺 Tetrahedron", V: 4, E: 6, F: 4, hole: false },
        { name: "🎲 Cube", V: 8, E: 12, F: 6, hole: false },
        { name: "💎 Octahedron", V: 6, E: 12, F: 8, hole: false },
        { name: "🍩 Donut (Torus)", V: 16, E: 32, F: 16, hole: true },
      ],
      [
        { name: "⬟ Dodecahedron", V: 20, E: 30, F: 12, hole: false },
        { name: "🌐 Icosahedron", V: 12, E: 30, F: 20, hole: false },
        { name: "🥨 Double Torus (g=2)", V: 18, E: 40, F: 20, hole: true },
        { name: "🏠 Triangular Prism", V: 6, E: 9, F: 5, hole: false },
      ],
      [
        { name: "⬡ Hexagonal Prism", V: 12, E: 18, F: 8, hole: false },
        { name: "🔺 Square Pyramid", V: 5, E: 8, F: 5, hole: false },
        { name: "🕸️ Triple Torus (g=3)", V: 24, E: 56, F: 28, hole: true },
        { name: "📦 Pentagonal Prism", V: 10, E: 15, F: 7, hole: false },
      ],
    ];
    const ex = exercises
      ? exercises({
          seed: "geo_euler",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { solids: SETS[0], key: "0" };
            const base = SETS[i % SETS.length];
            const shift = i % 4;
            const rotated = base.map((_, k) => base[(k + shift) % 4]);
            return { solids: rotated, variant: i, key: `${i}:${rotated.map((s) => s.name).join(",")}` };
          },
        })
      : null;
    const solids = ex?.solids || SETS[0];
    let pick = -1;
    const wireSvg = compactSvg("3D wireframe polyhedra and torus", "0 0 540 100", "min(14dvh,96px)");
    function drawWireframes() {
      wireSvg.replaceChildren();
      shape(wireSvg, "polygon", { points: "75,14 40,82 110,82", fill: "#fde9c6", stroke: "#b45309", "stroke-width": 2.5 });
      shape(wireSvg, "line", { x1: 75, y1: 14, x2: 82, y2: 64, stroke: "#b45309", "stroke-width": 1.8 });
      shape(wireSvg, "line", { x1: 40, y1: 82, x2: 82, y2: 64, stroke: "#b45309", "stroke-width": 1.8, "stroke-dasharray": "3 3" });
      shape(wireSvg, "line", { x1: 110, y1: 82, x2: 82, y2: 64, stroke: "#b45309", "stroke-width": 1.8, "stroke-dasharray": "3 3" });
      shape(wireSvg, "rect", { x: 175, y: 30, width: 48, height: 48, fill: "#d9effd", stroke: "#0369a1", "stroke-width": 2.5 });
      shape(wireSvg, "rect", { x: 193, y: 16, width: 48, height: 48, fill: "none", stroke: "#0369a1", "stroke-width": 2, "stroke-dasharray": "3 2" });
      shape(wireSvg, "line", { x1: 175, y1: 30, x2: 193, y2: 16, stroke: "#0369a1", "stroke-width": 2 });
      shape(wireSvg, "line", { x1: 223, y1: 30, x2: 241, y2: 16, stroke: "#0369a1", "stroke-width": 2 });
      shape(wireSvg, "line", { x1: 223, y1: 78, x2: 241, y2: 64, stroke: "#0369a1", "stroke-width": 2 });
      shape(wireSvg, "polygon", { points: "335,12 372,50 335,88 298,50", fill: "#e4e4fd", stroke: "#4f46e5", "stroke-width": 2.5 });
      shape(wireSvg, "line", { x1: 298, y1: 50, x2: 372, y2: 50, stroke: "#4f46e5", "stroke-width": 2 });
      shape(wireSvg, "line", { x1: 335, y1: 12, x2: 335, y2: 88, stroke: "#4f46e5", "stroke-width": 1.8 });
      shape(wireSvg, "ellipse", { cx: 465, cy: 50, rx: 46, ry: 28, fill: "#fce7f3", stroke: "#be185d", "stroke-width": 2.5 });
      shape(wireSvg, "ellipse", { cx: 465, cy: 50, rx: 16, ry: 9, fill: "#ffffff", stroke: "#be185d", "stroke-width": 2 });
      shape(wireSvg, "text", { x: 465, y: 92, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "#be185d" }, "holes g ≥ 1");
    }
    drawWireframes();
    const tray = E("div", { class: "cs-nodes" });
    const out = E("output", { class: "lab-output" });
    function paint(silent) {
      const s = pick >= 0 ? solids[pick] : null;
      const chi = s ? s.V - s.E + s.F : null;
      out.textContent = s
        ? `${s.name}: V=${s.V}, E=${s.E}, F=${s.F} ⇒ V − E + F = ${chi}`
        : "Tap each shape to compute V − E + F, and find the one with hole(s)!";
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
        if (s?.hole) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = s?.hole
        ? `★ Found the topological invariant! χ = ${chi} ≠ 2 because χ = 2 − 2g.`
        : s
          ? `${s.name} has V − E + F = ${chi} (sphere topology, 0 holes). Which shape breaks χ = 2?`
          : "Tap shapes to inspect V − E + F and find the one whose Euler characteristic is NOT 2.";
    }
    const holeSolid = solids.find((s) => s.hole) || solids[3];
    stage.append(E("h2", { text: "Which 3D shape does NOT satisfy V − E + F = 2?" }), wireSvg, tray, out);
    solution(`${holeSolid.name}: V − E + F = ${holeSolid.V} − ${holeSolid.E} + ${holeSolid.F} = ${holeSolid.V - holeSolid.E + holeSolid.F}.\nEuler-Poincaré formula: χ = V − E + F = 2 − 2g, where g is the genus (number of holes).`);
    paint(true);
  });

  // 7. Geometry: Spherical Triangle Excess (Orthographic Globe SVG)
  add("geometry_lab", "Curved globe triangle (> 180°)", "ms", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "geo_sphere",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { goalSum: 270, initEq: 30, arcs: [30, 60, 90, 120], key: "270:30" };
            const turn = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150][i % 10];
            const goalSum = 180 + turn;
            const arcs = [Math.max(15, turn - 30), turn, Math.min(165, turn + 30), Math.min(175, turn + 60)].filter((v, idx, a) => a.indexOf(v) === idx);
            while (arcs.length < 4) arcs.push(15 * (arcs.length + 1));
            arcs.sort((a, b) => a - b);
            const initEq = arcs.find((a) => a !== turn) || 30;
            return { goalSum, initEq, arcs, variant: i, key: `${goalSum}:${initEq}:${i}` };
          },
        })
      : null;
    const goalSum = ex?.goalSum || 270;
    const goalTurn = goalSum - 180;
    const arcs = ex?.arcs || [30, 60, 90, 120];
    let eqAngle = ex?.initEq || 30;
    const globeSvg = compactSvg("Orthographic globe showing spherical triangle wedge", "0 0 540 112", "min(16dvh,106px)");
    const out = E("output", { class: "lab-output" });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const sum = 90 + 90 + eqAngle;
      const ok = sum === goalSum;
      globeSvg.replaceChildren();
      const cx = 270, cy = 58, R = 48;
      shape(globeSvg, "circle", { cx, cy, r: R, fill: "#d9effd", stroke: "#0369a1", "stroke-width": 2.5 });
      shape(globeSvg, "path", { d: `M ${cx - R} ${cy + 12} Q ${cx} ${cy + 28} ${cx + R} ${cy + 12}`, fill: "none", stroke: "#0284c7", "stroke-width": 2 });
      const span = Math.min(1.1, eqAngle / 120) * (R * 0.85);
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
        ...arcs.map((deg) =>
          E("button", {
            text: `Equator arc ${deg}°`,
            "aria-pressed": String(eqAngle === deg),
            onclick: () => { eqAngle = deg; paint(); },
          }),
        ),
      );
      if (!silent) {
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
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
  add("physical", "Relativity light clock: time slows down", "ms", (api, round) => {
    const { B, E, stage, solution, feedback, onCleanup, exercises, markSolved } = api;
    const SPEED_SETS = [
      [
        { label: "0.0 c (Parked)", v: 0, gamma: 1.0 },
        { label: "0.6 c (Fast)", v: 0.6, gamma: 1.25 },
        { label: "0.8 c (Super fast)", v: 0.8, gamma: 1.67 },
      ],
      [
        { label: "0.0 c (Parked)", v: 0, gamma: 1.0 },
        { label: "0.866 c (Relativistic)", v: 0.866, gamma: 2.0 },
        { label: "0.943 c (Ultra)", v: 0.943, gamma: 3.0 },
      ],
    ];
    const ex = exercises
      ? exercises({
          seed: "phys_relativity",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { speeds: SPEED_SETS[0], targetIdx: 1, shipSec: 10, key: "0:0.6:10" };
            const set = SPEED_SETS[i % 2];
            const targetIdx = (i % 2) + 1;
            const shipSec = [10, 12, 20, 30, 40, 60, 80, 100][Math.floor(i / 2) % 8];
            return { speeds: set, targetIdx, shipSec, variant: i, key: `${i}:${targetIdx}:${shipSec}` };
          },
        })
      : null;
    const speeds = ex?.speeds || SPEED_SETS[0];
    const targetIdx = ex?.targetIdx ?? 1;
    const shipSec = ex?.shipSec || 10;
    let pick = 0;
    const clockSvg = compactSvg("Stationary Earth light clock vs moving Rocket light clock", "0 0 540 112", "min(15dvh,104px)");
    shape(clockSvg, "rect", { x: 20, y: 12, width: 150, height: 84, rx: 12, fill: "#f1f5f9", stroke: "#64748b", "stroke-width": 1.5 });
    shape(clockSvg, "rect", { x: 75, y: 18, width: 40, height: 5, rx: 2, fill: "#334155" });
    shape(clockSvg, "rect", { x: 75, y: 72, width: 40, height: 5, rx: 2, fill: "#334155" });
    shape(clockSvg, "line", { x1: 95, y1: 23, x2: 95, y2: 72, stroke: "#cbd5e1", "stroke-width": 2, "stroke-dasharray": "3 3" });
    const earthPhoton = shape(clockSvg, "circle", { cx: 95, cy: 48, r: 5.5, fill: "#eab308", stroke: "#854d0e", "stroke-width": 1.5 });
    shape(clockSvg, "text", { x: 95, y: 92, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "#334155" }, "🌍 Earth Clock");

    shape(clockSvg, "rect", { x: 190, y: 12, width: 330, height: 84, rx: 12, fill: "#0f172a" });
    const diagPath = shape(clockSvg, "polyline", { points: "230,80 355,25 480,80", fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-dasharray": "4 3" });
    const rocketTop = shape(clockSvg, "rect", { x: 215, y: 20, width: 36, height: 5, rx: 2, fill: "#e2e8f0" });
    const rocketBot = shape(clockSvg, "rect", { x: 215, y: 80, width: 36, height: 5, rx: 2, fill: "#e2e8f0" });
    const rocketPhoton = shape(clockSvg, "circle", { cx: 233, cy: 52, r: 5.5, fill: "#fde047" });
    const tickLabel = shape(clockSvg, "text", { x: 355, y: 108, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: "var(--ink,#334155)" }, "🚀 Rocket Clock");

    let rafId = 0, tStart = performance.now();
    function frame(now) {
      const s = speeds[pick];
      const dt = ((now - tStart) / 1000) % 4;
      const ePhase = (dt * 2) % 2;
      const eFrac = ePhase <= 1 ? ePhase : 2 - ePhase;
      earthPhoton.setAttribute("cy", String(72 - eFrac * 49));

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
      out.textContent = `Speed ${s.label} → γ = ${s.gamma.toFixed(2)}× (${shipSec} s on ship = ${(shipSec * s.gamma).toFixed(1)} s on Earth)`;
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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ γ = 1 / √(1 − ${s.v}²) = ${s.gamma.toFixed(2)}! The diagonal photon path is longer while light speed c stays constant.`
        : `Pick the rocket speed where ${shipSec} ship seconds stretch to ${(shipSec * speeds[targetIdx].gamma).toFixed(1)} Earth seconds.`;
    }
    stage.append(E("h2", { text: `Make ${shipSec} s on the rocket equal ${(shipSec * speeds[targetIdx].gamma).toFixed(1)} s on Earth` }), clockSvg, btns, out);
    solution(`${speeds[targetIdx].label} (γ = ${speeds[targetIdx].gamma.toFixed(2)})\nTime dilation: Δt = γ·Δτ where γ = 1 / √(1 − v²/c²). By Pythagoras on the light clock, (cΔt)² = (cΔτ)² + (vΔt)².`);
    paint(true);
  });

  // 9. Electricity: Nyquist Sampling & Aliasing
  add("electricity", "Nyquist rate: stop signal aliasing", "ug", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const ex = exercises
      ? exercises({
          seed: "elec_nyquist",
          count: 50,
          makeExercise: (i) => {
            if (i === 0) return { f: 2, rates: [2, 3, 4, 8], key: "2:8" };
            const f = 1 + (i % 10);
            const rates = [f, Math.ceil(1.5 * f), 2 * f, 3 * f + (i % 3)];
            return { f, rates, variant: i, key: `${f}:${rates.join(",")}:${i}` };
          },
        })
      : null;
    const f = ex?.f || 2;
    const rates = ex?.rates || [2, 3, 4, 8];
    let samples = rates[0];
    const graph = svg("True wave vs sampled reconstruction");
    graph.setAttribute("viewBox", "0 0 500 180");
    graph.classList.add("nyquist-graph");
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      graph.replaceChildren();
      const truePts = Array.from({ length: 121 }, (_, i) => {
        const t = i / 120;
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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ Nyquist-Shannon satisfied (f_s = ${samples} > 2·${f} = ${2 * f} Hz)! No aliasing — the true wave is faithfully captured.`
        : `At ${samples} samples/sec for a ${f} Hz wave, the orange dots alias into a flat or fake slow wave! Sample strictly faster than 2 × ${f} = ${2 * f} Hz.`;
    }
    stage.append(E("h2", { text: `Choose a sampling rate fast enough to capture this ${f} Hz wave` }), graph, btns);
    solution(`${rates.at(-1)} samples/sec (> 2 × ${f} Hz)\nNyquist-Shannon sampling theorem: bandlimited signals of max frequency B require f_s > 2B to avoid aliasing.`);
    paint(true);
  });

  // 10. Music Theory: Authentic Cadence & Circle of Fifths (NO prompt spoiler!)
  add("music_theory", "Build a musical cadence (I → IV → V → I)", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const CADENCES = [
      { title: "Build and hear a classic 4-chord authentic cadence returning home", goal: ["I", "IV", "V", "I"], sol: "I (C) → IV (F) → V (G) → I (C)", hint: "Start at Home, step Away, build Tension, and resolve back Home!" },
      { title: "Build a Plagal ('Amen') cadence: Home → Away → Color → Home", goal: ["I", "IV", "vi", "I"], sol: "I (C) → IV (F) → vi (Am) → I (C)", hint: "Try Home (I) → Away (IV) → Color (vi) → Home (I)!" },
      { title: "Build a Deceptive cadence: Home → Away → Tension → Color", goal: ["I", "IV", "V", "vi"], sol: "I (C) → IV (F) → V (G) → vi (Am)", hint: "Start I → IV → V, then surprise the listener by resolving to Color (vi)!" },
      { title: "Build a Pop progression: Home → Tension → Color → Away", goal: ["I", "V", "vi", "IV"], sol: "I (C) → V (G) → vi (Am) → IV (F)", hint: "Try I → V → vi → IV!" },
      { title: "Build a Circle-of-Fifths turnaround: Color → Away → Tension → Home", goal: ["vi", "IV", "V", "I"], sol: "vi (Am) → IV (F) → V (G) → I (C)", hint: "Begin with Color (vi), move to IV → V, and finish on Home (I)!" },
    ];
    const ex = exercises
      ? exercises({
          seed: "music_cadence",
          count: 50,
          makeExercise: (i) => {
            const base = CADENCES[i === 0 ? 0 : i % CADENCES.length];
            return { ...base, variant: i, key: `${i}:${base.goal.join("-")}` };
          },
        })
      : null;
    const cad = ex || CADENCES[0];
    const chords = {
      I: { name: "I · C Major (Home)", freqs: [261.63, 329.63, 392.0] },
      IV: { name: "IV · F Major (Away)", freqs: [349.23, 440.0, 523.25] },
      V: { name: "V · G Major (Tension)", freqs: [392.0, 493.88, 587.33] },
      vi: { name: "vi · A Minor (Color)", freqs: [220.0, 261.63, 329.63] },
    };
    const goal = cad.goal;
    let seq = [];
    const playChord = (freqs) => window.BabySynth.playChord(freqs, 0.55);
    const pianoSvg = compactSvg("Piano chord tones indicator", "0 0 540 62", "min(9dvh,58px)");
    const line = E("div", { class: "path" });
    const tray = E("div", { class: "choices" });
    function paint(silent) {
      const ok = seq.length === 4 && seq.every((c, i) => c === goal[i]);
      pianoSvg.replaceChildren();
      const notes = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5"];
      const last = seq.at(-1);
      const litMap = { I: [0, 2, 4], IV: [3, 5, 7], V: [4, 6, 8], vi: [5, 0, 2] };
      const lit = last ? litMap[last] || [] : [];
      notes.forEach((n, idx) => {
        const x = 60 + idx * 46;
        const on = lit.includes(idx);
        shape(pianoSvg, "rect", { x, y: 6, width: 42, height: 50, rx: 6, fill: on ? "#fde68a" : "#ffffff", stroke: on ? "#d97706" : "#94a3b8", "stroke-width": on ? 2.5 : 1.5 });
        shape(pianoSvg, "text", { x: x + 21, y: 44, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e293b" }, n);
      });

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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else if (seq.length === 4) B.sfx?.boing();
      }
      feedback.textContent = ok
        ? `★ ${cad.sol} complete! Notice how leading tones pull toward resolution.`
        : seq.length === 4
          ? `Listen closely and try again: ${cad.hint}`
          : cad.hint;
    }
    stage.append(E("h2", { text: cad.title }), pianoSvg, line, tray);
    solution(`${cad.sol}\nFunctional harmony: I (home) → IV (away) → V (tension) → I (resolve).`);
    paint(true);
  });

  // 11. Law: Standards of Proof & Legal Reasoning (Gauge SVG + shuffled)
  add("law", "Standards of proof: civil vs criminal", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const CASES = [
      { title: "A baker sues a delivery van for a dented fence (Civil Tort).", best: "Preponderance (> 50%)", why: "Civil damages require preponderance of the evidence: more likely than not (>50%)." },
      { title: "The state accuses someone of a crime carrying prison time (Criminal).", best: "Beyond a reasonable doubt", why: "Criminal convictions require proof beyond a reasonable doubt to protect liberty." },
      { title: "A city law treats people differently based on race (Constitutional).", best: "Strict scrutiny", why: "Suspect classifications trigger strict scrutiny: compelling interest + narrowly tailored." },
      { title: "A carpenter sues a supplier for unpaid lumber invoices (Contract).", best: "Preponderance (> 50%)", why: "Contract breach claims use the civil preponderance (>50%) standard." },
      { title: "A prosecutor seeks conviction for felony theft (Criminal Trial).", best: "Beyond a reasonable doubt", why: "Every element of a crime must be proved beyond a reasonable doubt." },
      { title: "A town bans peaceful political speeches in a public park (1st Amendment).", best: "Strict scrutiny", why: "Content-based speech restrictions face strict scrutiny: compelling government interest + narrow tailoring." },
      { title: "Two neighbors dispute who owns a fallen apple tree branch (Property Tort).", best: "Preponderance (> 50%)", why: "Civil property disputes weigh evidence on the >50% balance of probabilities." },
      { title: "A defendant faces criminal jury verdict on an arson charge (Criminal).", best: "Beyond a reasonable doubt", why: "High certainty protects innocent people from wrongful criminal punishment." },
      { title: "A law restricts voting access based on a suspect class (Equal Protection).", best: "Strict scrutiny", why: "Fundamental rights and suspect classifications trigger strict scrutiny." },
    ];
    const ex = exercises
      ? exercises({
          seed: "law_proof",
          count: 50,
          makeExercise: (i) => {
            const c = CASES[i === 0 ? 0 : i % CASES.length];
            return { ...c, variant: i, key: `${i}:${c.title}` };
          },
        })
      : null;
    const c = ex || CASES[round % CASES.length];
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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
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
  add("writing", "Spot the hidden logic flaw (syllogism)", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const CASES = [
      {
        claim: "Premise 1: All dogs are mammals.\nPremise 2: All cats are mammals.\nConclusion: Therefore, all cats are dogs.",
        best: "Undistributed middle (both live inside Mammals without overlapping)",
        choices: ["Undistributed middle (both live inside Mammals without overlapping)", "Valid deduction — the conclusion must be true", "Premise 1 is false"],
        outer: "Mammals", left: "🐶 Dogs", right: "🐱 Cats",
      },
      {
        claim: "Premise 1: If it rains, the sidewalk gets wet.\nPremise 2: The sidewalk is wet.\nConclusion: Therefore, it rained.",
        best: "Affirming the consequent (a sprinkler could wet the sidewalk!)",
        choices: ["Affirming the consequent (a sprinkler could wet the sidewalk!)", "Valid modus ponens deduction", "Contradictory premises"],
        outer: "Wet Sidewalk", left: "🌧️ Rain", right: "💦 Sprinkler",
      },
      {
        claim: "Premise 1: If you study daily, you learn fast.\nPremise 2: You did NOT study daily.\nConclusion: Therefore, you did NOT learn fast.",
        best: "Denying the antecedent (other habits can also help you learn fast)",
        choices: ["Denying the antecedent (other habits can also help you learn fast)", "Valid modus tollens deduction", "Circular reasoning"],
        outer: "Fast Learning", left: "📚 Daily Study", right: "🧠 Tutor / Labs",
      },
      {
        claim: "Premise 1: All squares are rectangles.\nPremise 2: Shape S is a square.\nConclusion: Therefore, Shape S is a rectangle.",
        best: "Valid deduction (Modus Ponens / Universal Instantiation)",
        choices: ["Valid deduction (Modus Ponens / Universal Instantiation)", "Undistributed middle fallacy", "Affirming the consequent"],
        outer: "Rectangles", left: "🟦 Squares", right: "Shape S ✓",
      },
      {
        claim: "Premise 1: All whales live in water.\nPremise 2: All trout live in water.\nConclusion: Therefore, all whales are trout.",
        best: "Undistributed middle (both live in water separately)",
        choices: ["Undistributed middle (both live in water separately)", "Valid syllogism", "False dilemma"],
        outer: "Water Dwellers", left: "🐋 Whales", right: "🐟 Trout",
      },
      {
        claim: "Premise 1: If a polygon is a triangle, it has 3 sides.\nPremise 2: This shape has 4 sides (not 3).\nConclusion: Therefore, it is not a triangle.",
        best: "Valid deduction (Modus Tollens: ¬Q ⇒ ¬P)",
        choices: ["Valid deduction (Modus Tollens: ¬Q ⇒ ¬P)", "Denying the antecedent fallacy", "Undistributed middle"],
        outer: "3-Sided Shapes", left: "🔺 Triangles", right: "⬜ 4-Sided",
      },
    ];
    const ex = exercises
      ? exercises({
          seed: "writing_syllogism",
          count: 50,
          makeExercise: (i) => {
            const c = CASES[i === 0 ? 0 : i % CASES.length];
            return { ...c, variant: i, key: `${i}:${c.outer}` };
          },
        })
      : null;
    const c = ex || CASES[round % CASES.length];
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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ Sharp critical reasoning! Naming exact logical structure keeps essays airtight."
        : pick
          ? "Check the Euler circles: can all premises be TRUE while the conclusion is FALSE?"
          : "Is this argument logically valid, or what exact fallacy does it commit?";
    }
    stage.append(E("h2", { text: "Test this essay argument for logical validity" }), eulerSvg, box, tray);
    solution(`${c.best}\nValid iff no counterexample has true premises & false conclusion.`);
    paint(true);
  });

  // 13. Linux: chmod Octal Permissions Builder
  add("linux", "chmod bits: build Unix permissions", "7-12", (api, round) => {
    const { B, E, stage, solution, feedback, exercises, markSolved } = api;
    const MODES = [
      { octal: "755", desc: "Owner rwx, Group r-x, Other r-x (executable script)" },
      { octal: "644", desc: "Owner rw-, Group r--, Other r-- (readable document)" },
      { octal: "700", desc: "Owner rwx, Group ---, Other --- (private folder)" },
      { octal: "600", desc: "Owner rw-, Group ---, Other --- (SSH private key)" },
      { octal: "750", desc: "Owner rwx, Group r-x, Other --- (team tool)" },
      { octal: "640", desc: "Owner rw-, Group r--, Other --- (team config)" },
      { octal: "775", desc: "Owner rwx, Group rwx, Other r-x (shared project)" },
      { octal: "555", desc: "Owner r-x, Group r-x, Other r-x (read-only script)" },
      { octal: "444", desc: "Owner r--, Group r--, Other r-- (locked archive)" },
      { octal: "711", desc: "Owner rwx, Group --x, Other --x (traversable home)" },
      { octal: "664", desc: "Owner rw-, Group rw-, Other r-- (group-editable doc)" },
      { octal: "744", desc: "Owner rwx, Group r--, Other r-- (personal script)" },
    ];
    const ex = exercises
      ? exercises({
          seed: "linux_chmod",
          count: 50,
          makeExercise: (i) => {
            const m = MODES[i % MODES.length];
            const init = i === 0 ? [[1, 0, 0], [0, 0, 0], [0, 0, 0]] : [[i % 2, 0, 1], [0, (i >> 1) % 2, 0], [0, 0, (i >> 2) % 2]];
            return { ...m, init, variant: i, key: `${i}:${m.octal}` };
          },
        })
      : null;
    const t = ex || MODES[round % MODES.length];
    const perms = (t.init || [[1, 0, 0], [0, 0, 0], [0, 0, 0]]).map((g) => g.slice());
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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.pop();
      }
      feedback.textContent = ok
        ? `★ chmod ${t.octal} (${sym})! Each octal digit packs 3 permission bits (4=r, 2=w, 1=x).`
        : `Flip r/w/x bits to match ${t.desc}.`;
    }
    stage.append(E("h2", { text: `Build chmod ${t.octal}: ${t.desc}` }), grid, out);
    solution(`chmod ${t.octal}\n${t.desc} (r=4, w=2, x=1).`);
    paint(true);
  });

  // 14. Computer Vision: 1D Edge Detector vs Blur Convolution Kernel (NO "(Edge)" spoiler!)
  add("vision", "Convolution kernel: detect the edge", "hs", (api, round) => {
    const { B, E, stage, solution, feedback, shuffle, exercises, markSolved } = api;
    const SIGNALS = [
      [0, 0, 0, 10, 10, 10],
      [10, 10, 10, 0, 0, 0],
      [0, 0, 8, 8, 0, 0],
      [2, 2, 2, 12, 12, 12],
      [0, 10, 10, 10, 0, 0],
    ];
    const ex = exercises
      ? exercises({
          seed: "vision_conv",
          count: 50,
          makeExercise: (i) => ({
            signal: SIGNALS[i === 0 ? 0 : i % SIGNALS.length],
            variant: i,
            key: `${i}:${SIGNALS[i % SIGNALS.length].join(",")}`,
          }),
        })
      : null;
    const signal = ex?.signal || SIGNALS[0];
    const kernels = shuffle([
      { name: "Kernel [−1, 0, +1]", k: [-1, 0, 1], isEdge: true },
      { name: "Kernel [⅓, ⅓, ⅓]", k: [1 / 3, 1 / 3, 1 / 3], isEdge: false },
      { name: "Kernel [0, 1, 0]", k: [0, 1, 0], isEdge: false },
    ]);
    let pick = kernels.findIndex((item) => !item.isEdge);
    let center = 2;
    const stripSvg = compactSvg("Shaded pixel strip with sliding 3-pixel kernel bracket", "0 0 540 94", "min(11dvh,72px)");
    const strip = E("div", { class: "cs-bit-row" });
    const btns = E("div", { class: "choices" });
    function paint(silent) {
      const k = kernels[pick].k;
      const resp = [1, 2, 3, 4].map((i) => Math.round(signal[i - 1] * k[0] + signal[i] * k[1] + signal[i + 1] * k[2]));
      const ok = kernels[pick].isEdge;
      stripSvg.replaceChildren();
      signal.forEach((v, i) => {
        const x = 65 + i * 70;
        shape(stripSvg, "rect", { x, y: 20, width: 62, height: 46, rx: 8, fill: v > 3 ? "#f8fafc" : "#1e293b", stroke: "#64748b", "stroke-width": 2 });
        shape(stripSvg, "text", { x: x + 31, y: 48, "text-anchor": "middle", "font-size": 14, "font-weight": "bold", fill: v > 3 ? "#0f172a" : "#f8fafc" }, String(v));
      });
      const bx = 65 + (center - 1) * 70 - 4;
      shape(stripSvg, "rect", { x: bx, y: 14, width: 210, height: 58, rx: 12, fill: "none", stroke: "#f59e0b", "stroke-width": 3.5 });
      shape(stripSvg, "text", { x: 270, y: 88, "text-anchor": "middle", "font-size": 11.5, "font-weight": "bold", fill: "var(--ink,#334155)" },
        `Window around px ${center} → response = ${resp[center - 1]} (tap output tiles below to slide!)`);

      strip.replaceChildren(
        ...resp.map((v, i) =>
          E("button", {
            class: "cs-tile" + (ok && v !== 0 ? " cs-hit" : ""),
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
        if (ok) {
          B.sfx?.win();
          markSolved?.(round);
        } else B.sfx?.boing();
      }
      feedback.textContent = ok
        ? "★ Edge isolated! [−1, 0, +1] outputs 0 on flat dark/bright regions and spikes right at the brightness jump."
        : "Watch the flat regions: an edge detector should output 0 where brightness doesn’t change and spike at the jump!";
    }
    stage.append(E("h2", { text: `Input brightness [${signal.join(", ")}]: pick the edge-detecting filter` }), stripSvg, btns, strip);
    solution("Derivative kernel [−1, 0, +1] → 0 on flat regions, spikes at edges.\nDiscrete convolution (f * g)[n] = ∑ f[n−m]g[m] ≈ ∂I/∂x.");
    paint(true);
  });

  // 15. Concept-specific multi-page direct-illustration SVG comics & 4-section textbooks
  // Attached directly onto chapter objects so script load order cannot miss ExplanationKit.
  const CHAPTER_EXPLANATIONS = {};
  {
    const svgWrap = (inner, label) =>
      `<svg viewBox="0 0 280 150" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${inner}</svg>`;
    const registerTopic = (id, summaryParas, formula, note, pages, workedEx, formalNote, pitfalls) => {
      CHAPTER_EXPLANATIONS[id] = {
        summary: { paragraphs: summaryParas, formula, note },
        comic: { pages },
        textbook: {
          sections: [
            { heading: "1. Core Intuition", body: summaryParas[0] },
            { heading: "2. Step-by-Step Worked Example", body: workedEx, formula },
            { heading: "3. Formal Rule, Notation & Edge Cases", body: formalNote },
            { heading: "4. Real-World Application & Common Pitfalls", body: pitfalls },
          ],
        },
      };
    };

    registerTopic(
      "Hardy-Weinberg allele balance",
      [
        "Inside a large randomly mating population, allele frequencies p (for A) and q = 1 − p (for a) act like independent coins tossed twice per offspring.",
        "Drawing a p × q Punnett square shows why genotypes settle into p² (AA), 2pq (Aa carriers), and q² (aa) in a single generation.",
      ],
      "p + q = 1   |   p² + 2pq + q² = 1",
      "At p = q = 0.5, heterozygote carriers (2pq = 50%) reach their maximum.",
      [
        {
          title: "Page 1 · Punnett Probability Square",
          panels: [{
            title: "Area = Genotype Share",
            caption: "Splitting a unit square at p and q automatically carves out p², two pq rectangles, and q².",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="40" y="26" width="60" height="50" fill="#86efac" stroke="#15803d"/><text x="70" y="55" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">AA (p²)</text>` +
                `<rect x="100" y="26" width="60" height="50" fill="#fde68a" stroke="#b45309"/><text x="130" y="55" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">Aa (pq)</text>` +
                `<rect x="40" y="76" width="60" height="50" fill="#fde68a" stroke="#b45309"/><text x="70" y="105" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">Aa (pq)</text>` +
                `<rect x="100" y="76" width="60" height="50" fill="#bfdbfe" stroke="#1d4ed8"/><text x="130" y="105" text-anchor="middle" font-size="11" font-weight="800" fill="#1e3a8a">aa (q²)</text>` +
                `<text x="216" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="#0f766e">2pq Peak = 50%</text>` +
                `<text x="216" y="90" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">when p = q = 0.5</text>`,
              "Hardy-Weinberg Punnett square diagram",
            ),
          }],
        },
        {
          title: "Page 2 · Five Equilibrium Conditions",
          panels: [{
            title: "When Frequencies Stay Constant",
            caption: "No selection, no mutation, no migration, large population, and random mating keep p and q locked.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<path d="M 32 114 Q 140 24 248 114" fill="none" stroke="#d97706" stroke-width="3"/>` +
                `<circle cx="140" cy="69" r="5" fill="#15803d"/>` +
                `<text x="140" y="54" text-anchor="middle" font-size="10.5" font-weight="800" fill="#14532d">Peak 2pq = 0.50 at p = 0.5</text>` +
                `<text x="140" y="132" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">Deviation signals evolution in action</text>`,
              "Heterozygote peak curve 2p(1-p)",
            ),
          }],
        },
      ],
      "If 9% of beetles are homozygous recessive (q² = 0.09), then q = √0.09 = 0.30, p = 0.70, and carriers are 2pq = 2(0.70)(0.30) = 42%.",
      "Hardy-Weinberg equilibrium is a null model: significant χ² departure from (p², 2pq, q²) reveals natural selection, assortative mating, drift, or gene flow.",
      "Medical geneticists use 2pq to estimate hidden recessive carrier rates from rare disease incidence q². Common pitfall: taking q = q² directly instead of √q².",
    );

    registerTopic(
      "Bayesian test: watch the base rate",
      [
        "Even a 90%-accurate medical test can produce surprisingly many false positives when a condition is rare in the population.",
        "Drawing 100 people as a concrete grid lets you count true positives and false positives directly instead of guessing.",
      ],
      "P(Sick | +) = TP / (TP + FP)",
      "Base rate (prevalence) anchors every diagnostic interpretation.",
      [
        {
          title: "Page 1 · Natural Frequencies out of 100",
          panels: [{
            title: "Split Sick vs Healthy First",
            caption: "With 10 sick and 90 healthy people, 10% false alarms on 90 healthy people create 9 false positives!",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="20" y="34" width="110" height="44" rx="8" fill="#fee2e2" stroke="#dc2626"/><text x="75" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">10 Sick</text><text x="75" y="70" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">9 True +</text>` +
                `<rect x="150" y="34" width="110" height="44" rx="8" fill="#f1f5f9" stroke="#64748b"/><text x="205" y="54" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">90 Healthy</text><text x="205" y="70" text-anchor="middle" font-size="10" font-weight="700" fill="#b45309">9 False +</text>` +
                `<text x="140" y="114" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0f766e">9 / (9 + 9) = 50% truly sick!</text>`,
              "100 people base rate tree diagram",
            ),
          }],
        },
        {
          title: "Page 2 · Positive Predictive Value",
          panels: [{
            title: "Compare Gold Rings Only",
            caption: "Once the test says +, restrict attention to the 18 flagged people: half are false alarms.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="30" y="44" width="110" height="36" rx="6" fill="#dc2626"/><text x="85" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">9 True +</text>` +
                `<rect x="140" y="44" width="110" height="36" rx="6" fill="#f59e0b"/><text x="195" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">9 False +</text>` +
                `<text x="140" y="112" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">P(D|+) climbs steeply when prevalence rises</text>`,
              "Positive predictive value bar comparison",
            ),
          }],
        },
      ],
      "Out of 100 people, 10 have the condition (9 test +) and 90 are healthy (9 test + falsely). Among all 18 positive tests, P(Sick|+) = 9/18 = 50%.",
      "Bayes' Theorem: P(D|+) = P(+|D)P(D) / [P(+|D)P(D) + P(+|¬D)P(¬D)]. Sensitivity alone does not equal positive predictive value.",
      "Explains why confirmatory second tests or symptom screening raise pre-test probability before running broad panels.",
    );

    registerTopic(
      "Medicine half-life: stay in the green zone",
      [
        "Your liver and kidneys clear a fixed fraction of medicine every half-life t½, forming a smooth exponential decay.",
        "Giving half the ceiling dose every half-life produces a steady sawtooth wave right inside the safe therapeutic window.",
      ],
      "C(t) = C₀ · (1/2)^(t / t½)   |   D_maint = ½ C_peak",
      "Too early = toxic spike; too late = below minimum effective concentration.",
      [
        {
          title: "Page 1 · Exponential Half-Life Decay",
          panels: [{
            title: "Halving Every t½",
            caption: "8 mg/L drops to 4 mg/L after 1 half-life, then 2 mg/L after 2 half-lives.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="30" y="46" width="220" height="44" fill="#dcfce7"/>` +
                `<polyline points="30,46 105,90 105,46 180,90 180,46 250,90" fill="none" stroke="#0f766e" stroke-width="3"/>` +
                `<text x="140" y="30" text-anchor="middle" font-size="10.5" font-weight="800" fill="#dc2626">Toxic above 8 mg/L</text>` +
                `<text x="140" y="114" text-anchor="middle" font-size="10.5" font-weight="800" fill="#15803d">Sawtooth stays in [4, 8] safe band</text>`,
              "Pharmacokinetic steady-state sawtooth",
            ),
          }],
        },
        {
          title: "Page 2 · Loading vs Maintenance",
          panels: [{
            title: "Avoid Double-Dosing Early",
            caption: "Wait when blood level starts high; dose +4 mg only once clearance creates room.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="28" y="40" width="98" height="50" rx="10" fill="#fee2e2" stroke="#dc2626"/><text x="77" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#991b1b">Skip if &gt; ½Max</text>` +
                `<rect x="154" y="40" width="98" height="50" rx="10" fill="#d4f3e0" stroke="#15803d"/><text x="203" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">Dose at ½Max</text>` +
                `<text x="140" y="122" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">Steady state balances intake = clearance</text>`,
              "Dosing threshold decision rule",
            ),
          }],
        },
      ],
      "Starting at 8 mg/L with t½ = 4 h: after 4 h, concentration halves to 4 mg/L. Adding +4 mg restores peak 8 mg/L cleanly.",
      "First-order elimination follows dC/dt = −k·C with t½ = ln(2)/k. Drugs with narrow therapeutic indices require strict timing.",
      "Clinical dosing intervals (q8h, q12h) match drug half-lives to keep plasma levels therapeutic without toxicity.",
    );

    registerTopic(
      "Action potential: fire a nerve spike",
      [
        "A neuron rests at −70 mV like a charged battery; when a stimulus hits threshold (−55 mV), voltage-gated Na⁺ channels snap open.",
        "Positive sodium floods inward to +40 mV, then K⁺ rushes outward to repolarize before the Na⁺/K⁺ pump resets the gradient.",
      ],
      "Rest (−70 mV) → Na⁺ influx (+40 mV) → K⁺ efflux (−80 mV) → Pump",
      "All-or-none digital pulse travels down axons without losing strength.",
      [
        {
          title: "Page 1 · Depolarization & Repolarization",
          panels: [{
            title: "Na⁺ In, K⁺ Out",
            caption: "Fast Na⁺ channels drive the upward spike; slower K⁺ channels bring voltage back down.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>` +
                `<polyline points="24,104 74,104 114,32 164,118 214,104 256,104" fill="none" stroke="#34d399" stroke-width="3"/>` +
                `<text x="114" y="24" text-anchor="middle" font-size="10" font-weight="800" fill="#fb923c">+40mV Na⁺ in</text>` +
                `<text x="164" y="135" text-anchor="middle" font-size="10" font-weight="800" fill="#60a5fa">−80mV K⁺ out</text>`,
              "Action potential voltage waveform",
            ),
          }],
        },
        {
          title: "Page 2 · Refractory One-Way Signal",
          panels: [{
            title: "Inactivated Na⁺ Prevents Backflow",
            caption: "Temporary Na⁺ inactivation keeps nerve impulses marching forward toward the synapse.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="24" y="48" width="66" height="40" rx="8" fill="#fde68a" stroke="#d97706"/><text x="57" y="72" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">Node 1</text>` +
                `<line x1="94" y1="68" x2="176" y2="68" stroke="#0284c7" stroke-width="3"/>` +
                `<rect x="180" y="48" width="76" height="40" rx="8" fill="#dcfce7" stroke="#15803d"/><text x="218" y="72" text-anchor="middle" font-size="10.5" font-weight="800" fill="#14532d">Node 2 →</text>` +
                `<text x="140" y="122" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">Myelin sheath speeds saltatory conduction</text>`,
              "Saltatory conduction along myelinated axon",
            ),
          }],
        },
      ],
      "1) Stimulus reaches −55 mV; 2) Na⁺ rushes IN (+40 mV); 3) K⁺ exits (−80 mV undershoot); 4) 3Na⁺/2K⁺ ATPase restores −70 mV.",
      "Hodgkin-Huxley conductance equations model m³h·g_Na and n⁴·g_K across the phospholipid bilayer.",
      "Local anesthetics block voltage-gated Na⁺ channels so pain spikes never reach the brain.",
    );

    registerTopic(
      "Build a musical cadence (I → IV → V → I)",
      [
        "Musical chords feel like home, travel, or suspense depending on their scale degrees and half-step voice leading.",
        "In C Major, G7's leading tone B sits just one semitone below C, pulling the ear homeward in an authentic V → I cadence.",
      ],
      "Tonic (I) → Subdominant (IV) → Dominant (V) → Tonic (I)",
      "Half-step B → C and F → E voice-leading tension creates harmonic resolution.",
      [
        {
          title: "Page 1 · Harmonic Tension & Home",
          panels: [{
            title: "Departure and Return",
            caption: "Chords move from stable Home (I), step Away (IV), build Tension (V), and resolve back to I.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="18" y="48" width="52" height="44" rx="8" fill="#d4f3e0" stroke="#15803d"/><text x="44" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">I (C)</text>` +
                `<rect x="82" y="48" width="52" height="44" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="108" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#0b4166">IV (F)</text>` +
                `<rect x="146" y="48" width="52" height="44" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="172" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#78350f">V (G)</text>` +
                `<rect x="210" y="48" width="52" height="44" rx="8" fill="#d4f3e0" stroke="#15803d"/><text x="236" y="74" text-anchor="middle" font-size="12" font-weight="800" fill="#14532d">I (C)</text>` +
                `<text x="140" y="122" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">Home → Away → Tension → Home</text>`,
              "I IV V I chord progression diagram",
            ),
          }],
        },
        {
          title: "Page 2 · Leading-Tone Pull",
          panels: [{
            title: "Semitone Gravity (B → C)",
            caption: "Note B in G major (G–B–D) pulls up 1 semitone to C, giving V → I unmistakable finality.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="38" y="42" width="84" height="50" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="80" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#78350f">G–B–D (V)</text>` +
                `<line x1="126" y1="67" x2="154" y2="67" stroke="#15803d" stroke-width="3"/>` +
                `<rect x="158" y="42" width="84" height="50" rx="8" fill="#d4f3e0" stroke="#15803d"/><text x="200" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">C–E–G (I)</text>` +
                `<text x="140" y="120" text-anchor="middle" font-size="10.5" font-weight="800" fill="#15803d">B → C (+1 semitone) resolves tension</text>`,
              "Leading tone B resolving to C",
            ),
          }],
        },
      ],
      "In C major: C–E–G (I) → F–A–C (IV) → G–B–D (V) → C–E–G (I). Replacing the final I with Am (vi) creates a deceptive cadence.",
      "Tonic (I, vi), Predominant (IV, ii), and Dominant (V, vii°) form the phrase grammar of classical, folk, and jazz harmony.",
      "Movie composers use deceptive cadences (V → vi) to keep suspense alive instead of ending a scene.",
    );

    registerTopic(
      "Standards of proof: civil vs criminal",
      [
        "Courts match how certain a decision-maker must be to the stakes of the case.",
        "Money disputes tip at >50% preponderance, whereas criminal imprisonment demands proof beyond a reasonable doubt.",
      ],
      "Civil: >50%   |   Criminal: Beyond Reasonable Doubt   |   Rights: Strict Scrutiny",
      "Higher personal-liberty stakes require stricter evidentiary burdens.",
      [
        {
          title: "Page 1 · Legal Burden Ladder",
          panels: [{
            title: "Three Distinct Thresholds",
            caption: "Civil cases weigh a tipping scale (>50%); criminal trials require near-certainty; suspect laws face strict scrutiny.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="24" y="38" width="118" height="22" rx="6" fill="#fde68a" stroke="#d97706"/><text x="150" y="54" font-size="10.5" font-weight="800" fill="#78350f">51% Civil Tort</text>` +
                `<rect x="24" y="70" width="206" height="22" rx="6" fill="#bae6fd" stroke="#0284c7"/><text x="127" y="85" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">95%+ Criminal Doubt</text>` +
                `<rect x="24" y="102" width="224" height="22" rx="6" fill="#ede6fe" stroke="#6d28d9"/><text x="136" y="117" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4c1d95">Strict Scrutiny (Rights)</text>`,
              "Legal standards of proof meter",
            ),
          }],
        },
        {
          title: "Page 2 · Matching Case Type",
          panels: [{
            title: "Ask: Money, Prison, or Rights?",
            caption: "Identify the stakes first: damages → preponderance; prison → reasonable doubt; discrimination → strict scrutiny.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="20" y="44" width="74" height="50" rx="8" fill="#fef3c7" stroke="#d97706"/><text x="57" y="73" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">Damages</text>` +
                `<rect x="100" y="44" width="74" height="50" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="137" y="73" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">Liberty</text>` +
                `<rect x="180" y="44" width="78" height="50" rx="8" fill="#ede6fe" stroke="#6d28d9"/><text x="219" y="73" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4c1d95">Constitutional</text>`,
              "Three legal categories comparison",
            ),
          }],
        },
      ],
      "A dented fence lawsuit is a civil tort seeking money damages, so >50% preponderance applies—not the criminal beyond-a-reasonable-doubt bar.",
      "Strict scrutiny requires (1) a compelling government interest and (2) narrow tailoring / least restrictive means.",
      "Explains why a person can be acquitted in criminal court yet held liable in a civil lawsuit over the same event.",
    );

    registerTopic(
      "Spot the hidden logic flaw (syllogism)",
      [
        "A valid deductive argument guarantees that if every premise is true, the conclusion MUST be true with zero exceptions.",
        "Drawing Euler circles reveals hidden flaws instantly: two separate circles can both sit inside a bigger category without touching.",
      ],
      "Valid: P → Q, P ⊢ Q (Modus Ponens)   |   Invalid: P → Q, Q ⊢ P",
      "One single counterexample disproves deductive validity.",
      [
        {
          title: "Page 1 · Euler Circles Reveal Gaps",
          panels: [{
            title: "Separate Subsets Inside Mammals",
            caption: "Dogs and Cats both live inside Mammals, yet their circles do not overlap.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<ellipse cx="140" cy="80" rx="112" ry="44" fill="#f1f5f9" stroke="#64748b" stroke-width="1.8"/>` +
                `<text x="140" y="50" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">Mammals</text>` +
                `<ellipse cx="92" cy="86" rx="40" ry="22" fill="#fde9c6" stroke="#d97706"/><text x="92" y="90" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">Dogs</text>` +
                `<ellipse cx="188" cy="86" rx="40" ry="22" fill="#d9effd" stroke="#0284c7"/><text x="188" y="90" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">Cats</text>`,
              "Euler circles showing undistributed middle",
            ),
          }],
        },
        {
          title: "Page 2 · Affirming the Consequent",
          panels: [{
            title: "Reverse Arrows Fail",
            caption: "Rain ⇒ Wet sidewalk does NOT mean Wet sidewalk ⇒ Rain (a sprinkler works too!).",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="24" y="46" width="84" height="36" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="66" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">Rain (P)</text>` +
                `<line x1="112" y1="64" x2="162" y2="64" stroke="#15803d" stroke-width="3"/>` +
                `<rect x="166" y="46" width="90" height="36" rx="8" fill="#dcfce7" stroke="#15803d"/><text x="211" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">Wet (Q)</text>` +
                `<text x="140" y="116" text-anchor="middle" font-size="10" font-weight="800" fill="#dc2626">P → Q is true, but Q → P is NOT guaranteed!</text>`,
              "P implies Q vs affirming consequent fallacy",
            ),
          }],
        },
      ],
      "Premises 'All dogs are mammals' and 'All cats are mammals' leave the middle term 'mammals' undistributed, so Dogs and Cats remain disjoint.",
      "Valid rules: Modus Ponens (P→Q, P ⊢ Q) and Modus Tollens (P→Q, ¬Q ⊢ ¬P). Fallacies: Affirming Consequent, Denying Antecedent, Undistributed Middle.",
      "Critical readers spot hidden assumptions in persuasive essays and legal briefs by sketching subset diagrams.",
    );

    registerTopic(
      "chmod bits: build Unix permissions",
      [
        "Every file on Linux stores three 3-bit permission switches for Owner, Group, and Other: Read (4), Write (2), and Execute (1).",
        "Adding those three weights turns rwxr-xr-x directly into the compact octal code 755.",
      ],
      "r = 4, w = 2, x = 1   |   7 = 4+2+1 (rwx), 5 = 4+0+1 (r-x)",
      "Three octal digits encode 9 independent binary permission flags.",
      [
        {
          title: "Page 1 · Octal Weights 4-2-1",
          panels: [{
            title: "One Digit Per Role",
            caption: "Owner, Group, and Other each sum their own 4 (r), 2 (w), and 1 (x) bits.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="22" y="44" width="72" height="52" rx="8" fill="#d4f3e0" stroke="#15803d"/><text x="58" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">Owner: 7</text><text x="58" y="84" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">4+2+1 rwx</text>` +
                `<rect x="104" y="44" width="72" height="52" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="140" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">Group: 5</text><text x="140" y="84" text-anchor="middle" font-size="10" font-weight="700" fill="#0284c7">4+0+1 r-x</text>` +
                `<rect x="186" y="44" width="72" height="52" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="222" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">Other: 5</text><text x="222" y="84" text-anchor="middle" font-size="10" font-weight="700" fill="#b45309">4+0+1 r-x</text>`,
              "chmod 755 octal breakdown",
            ),
          }],
        },
        {
          title: "Page 2 · Least Privilege Security",
          panels: [{
            title: "Lock Private Keys to 600",
            caption: "SSH refuses keys readable by Group/Other; chmod 600 gives rw- to Owner only.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="34" y="46" width="212" height="44" rx="10" fill="#ede6fe" stroke="#6d28d9"/><text x="140" y="72" text-anchor="middle" font-size="12" font-weight="800" fill="#4c1d95">chmod 600 ⇒ rw-------</text>` +
                `<text x="140" y="118" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">Zero bits block unintended read/write</text>`,
              "chmod 600 private key protection",
            ),
          }],
        },
      ],
      "chmod 755 sets Owner = 4+2+1 (rwx), Group = 4+1 (r-x), Other = 4+1 (r-x).",
      "Octal base-8 maps cleanly onto 3-bit groups (0..7). Directories also require x (execute) bit to cd/traverse inside.",
      "Common pitfall: granting chmod 777 exposes scripts and config secrets to any local user on a shared host.",
    );

    registerTopic(
      "Euler’s formula: V − E + F = 2",
      [
        "No matter how you inflate, stretch, or split the faces of a closed polyhedron, corners minus edges plus faces always stays locked at 2.",
        "Drawing one missing diagonal across a quadrilateral face adds +1 edge and +1 face at the same time—so V − E + F cancels out unchanged.",
      ],
      "V − E + F = 2   (spherical topology χ = 2)",
      "Splitting a face adds ΔE = +1 and ΔF = +1, leaving Δ(V − E + F) = 0.",
      [
        {
          title: "Page 1 · Count Corners, Edges, Faces",
          panels: [{
            title: "Cube Example: 8 − 12 + 6 = 2",
            caption: "A cube has 8 corners (V), 12 edges (E), and 6 square faces (F): 8 − 12 + 6 equals 2.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<polygon points="48,54 102,54 126,34 72,34" fill="#d9effd" stroke="#0284c7" stroke-width="2"/>` +
                `<rect x="48" y="54" width="54" height="54" fill="#fde9c6" stroke="#d97706" stroke-width="2"/>` +
                `<polygon points="102,54 126,34 126,88 102,108" fill="#d4f3e0" stroke="#15803d" stroke-width="2"/>` +
                `<text x="196" y="52" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0f172a">V = 8 corners</text>` +
                `<text x="196" y="74" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0b4166">E = 12 edges</text>` +
                `<text x="196" y="96" text-anchor="middle" font-size="11.5" font-weight="800" fill="#15803d">F = 6 faces</text>` +
                `<text x="140" y="130" text-anchor="middle" font-size="11" font-weight="800" fill="#0f766e">8 − 12 + 6 = 2 always!</text>`,
              "Cube vertices edges faces diagram",
            ),
          }],
        },
        {
          title: "Page 2 · Topological Invariance",
          panels: [{
            title: "Why Diagonal Splits Preserve 2",
            caption: "Adding an edge across a square adds +1 E (subtracted) and +1 F (added), keeping χ = 2.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="28" y="34" width="70" height="70" fill="#fde9c6" stroke="#d97706" stroke-width="2"/>` +
                `<line x1="112" y1="69" x2="146" y2="69" stroke="#0f766e" stroke-width="3"/>` +
                `<polygon points="164,34 234,34 164,104" fill="#d4f3e0" stroke="#15803d" stroke-width="2"/>` +
                `<polygon points="234,34 234,104 164,104" fill="#d9effd" stroke="#0284c7" stroke-width="2"/>` +
                `<text x="140" y="128" text-anchor="middle" font-size="10.5" font-weight="800" fill="#334155">ΔE = +1, ΔF = +1 ⇒ V − E + F unchanged</text>`,
              "Diagonal split preserving Euler characteristic",
            ),
          }],
        },
      ],
      "Tetrahedron: V=4, E=6, F=4 → 4−6+4=2. Octahedron: V=6, E=12, F=8 → 6−12+8=2.",
      "Euler characteristic χ = 2 − 2g depends only on genus g (handles/holes). A donut (torus, g=1) has V − E + F = 0.",
      "Computer graphics triangle meshes check V − E + F to validate watertight 3D models before 3D printing.",
    );

    registerTopic(
      "Curved globe triangle (> 180°)",
      [
        "On a flat sheet of paper, triangle angles always total 180°. On a curved sphere like Earth, triangles bulge outward and carry extra angle!",
        "Walk from the North Pole down to the Equator, turn 90° along the Equator for a quarter-earth, and turn 90° straight back north: 90° + 90° + 90° = 270°!",
      ],
      "α + β + γ = 180° + E   (Spherical Excess E = Area / R²)",
      "Positive Gaussian curvature makes triangles fatter (> 180°).",
      [
        {
          title: "Page 1 · Three Right Angles on Earth",
          panels: [{
            title: "Two Meridians + Equator",
            caption: "Both meridians hit the Equator at 90° AND can meet at 90° at the North Pole!",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<circle cx="140" cy="74" r="52" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>` +
                `<path d="M140 22 Q105 56 105 84 Q140 94 175 84 Q175 56 140 22 Z" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>` +
                `<text x="140" y="70" text-anchor="middle" font-size="11.5" font-weight="800" fill="#78350f">90°+90°+90°</text>` +
                `<text x="140" y="138" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">Sphere excess grows with triangle area</text>`,
              "Spherical triangle with three right angles",
            ),
          }],
        },
        {
          title: "Page 2 · Flat vs Sphere vs Saddle",
          panels: [{
            title: "Curvature Dictates Angle Sum",
            caption: "Flat = 180°, Sphere > 180°, Saddle (hyperbolic) < 180°.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="20" y="44" width="72" height="52" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="56" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">Flat</text><text x="56" y="84" text-anchor="middle" font-size="10" fill="#0284c7">= 180°</text>` +
                `<rect x="104" y="44" width="72" height="52" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="140" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">Sphere</text><text x="140" y="84" text-anchor="middle" font-size="10" fill="#b45309">&gt; 180°</text>` +
                `<rect x="188" y="44" width="72" height="52" rx="8" fill="#ede6fe" stroke="#6d28d9"/><text x="224" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="#4c1d95">Saddle</text><text x="224" y="84" text-anchor="middle" font-size="10" fill="#6d28d9">&lt; 180°</text>`,
              "Flat spherical hyperbolic angle sums",
            ),
          }],
        },
      ],
      "An octant of Earth (1/8 of the sphere surface) has angles 90° + 90° + 90° = 270° (90° spherical excess).",
      "Girard's theorem: Area = R²(α + β + γ − π) in radians. Small backyard triangles have tiny area so excess ≈ 0°.",
      "Surveyors mapping entire continents and airline navigators flying great circles must apply non-Euclidean spherical trigonometry.",
    );

    registerTopic(
      "Relativity light clock: time slows down",
      [
        "A light clock bounces a photon straight up and down between two mirrors—tick, tock.",
        "When the ship zooms sideways past Earth at speed v, the photon must trace a longer diagonal zigzag while still traveling at fixed speed c, so Earth clocks count fewer ticks.",
      ],
      "γ = 1 / √(1 − v²/c²)   |   Δt_obs = γ · Δt₀",
      "Faster horizontal speed stretches the photon's diagonal path and slows proper time.",
      [
        {
          title: "Page 1 · Straight Bounce vs Diagonal Zigzag",
          panels: [{
            title: "Same Speed c, Longer Hypotenuse",
            caption: "By Pythagoras, diagonal path c·Δt is longer than vertical mirror gap c·Δt₀.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>` +
                `<line x1="60" y1="32" x2="60" y2="108" stroke="#38bdf8" stroke-width="3"/>` +
                `<text x="60" y="126" text-anchor="middle" font-size="10" font-weight="800" fill="#bae6fd">Rest: vertical</text>` +
                `<polyline points="144,108 190,32 236,108" fill="none" stroke="#facc15" stroke-width="3"/>` +
                `<text x="190" y="126" text-anchor="middle" font-size="10" font-weight="800" fill="#fde047">Moving: diagonal</text>`,
              "Light clock vertical vs diagonal path",
            ),
          }],
        },
        {
          title: "Page 2 · Time Dilation Factor γ",
          panels: [{
            title: "At v = 0.6c, γ = 1.25",
            caption: "Using the 3-4-5 right triangle: √(1 − 0.6²) = 0.8, so 1/0.8 = 1.25× slower ticks.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<polygon points="56,104 186,104 186,42" fill="#fde9c6" stroke="#d97706" stroke-width="2.5"/>` +
                `<text x="120" y="120" text-anchor="middle" font-size="10.5" font-weight="800" fill="#78350f">Ship moves v·Δt</text>` +
                `<text x="218" y="76" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0b4166">c·Δt₀</text>` +
                `<text x="108" y="64" text-anchor="middle" font-size="10.5" font-weight="800" fill="#dc2626">c·Δt</text>`,
              "Pythagorean triangle light clock derivation",
            ),
          }],
        },
      ],
      "At v = 0.8c, √(1 − 0.64) = 0.6, giving γ = 1 / 0.6 ≈ 1.67. Every 3 ship ticks take 5 Earth ticks!",
      "Special relativity rests on two postulates: laws of physics match in all inertial frames, and light speed c is constant for every observer.",
      "GPS satellites move fast enough that engineers correct for both special-relativistic slowing and general-relativistic gravitational speedup every day.",
    );

    registerTopic(
      "Nyquist rate: stop signal aliasing",
      [
        "A spinning wheel filmed at too slow a frame rate looks like it is standing still or spinning backward!",
        "Sampling a sine wave at least twice every cycle (> 2·f_max) captures every peak and trough cleanly instead of fabricating a fake low-frequency alias.",
      ],
      "f_sample > 2 · f_max   (Nyquist Frequency = f_sample / 2)",
      "Under-sampling folds high frequencies downward into false slow waves.",
      [
        {
          title: "Page 1 · Sample Points Meet Fake Wave",
          panels: [{
            title: "Below 2× Creates Ghost Aliases",
            caption: "Too few sample dots line up along an entirely different, slower dashed curve.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<path d="M24 74 Q44 30 64 74 T104 74 T144 74 T184 74 T224 74" fill="none" stroke="#0284c7" stroke-width="2.5"/>` +
                `<path d="M24 74 Q124 124 224 74" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="5 4"/>` +
                `<circle cx="24" cy="74" r="4.5" fill="#d97706"/><circle cx="124" cy="99" r="4.5" fill="#d97706"/><circle cx="224" cy="74" r="4.5" fill="#d97706"/>` +
                `<text x="140" y="130" text-anchor="middle" font-size="10.5" font-weight="800" fill="#dc2626">Sparse dots invent a fake red alias!</text>`,
              "Aliasing slow dashed wave through sparse samples",
            ),
          }],
        },
        {
          title: "Page 2 · Above 2× f_max Locks the Signal",
          panels: [{
            title: "CD Audio Uses 44.1 kHz",
            caption: "Humans hear up to ~20 kHz, so CD audio samples at 44,100 Hz (> 2 × 20 kHz) with filter margin.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f0fdf4" stroke="#86efac" stroke-width="1.5"/>` +
                `<rect x="30" y="46" width="96" height="44" rx="8" fill="#d4f3e0" stroke="#15803d"/><text x="78" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#14532d">f_max 20 kHz</text>` +
                `<line x1="130" y1="68" x2="152" y2="68" stroke="#15803d" stroke-width="3"/>` +
                `<rect x="156" y="46" width="96" height="44" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="204" y="72" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0b4166">fs 44.1 kHz</text>` +
                `<text x="140" y="122" text-anchor="middle" font-size="10.5" font-weight="800" fill="#166534">Nyquist-Shannon guarantees perfect reconstruction</text>`,
              "44.1 kHz sampling for 20 kHz audio",
            ),
          }],
        },
      ],
      "For a 5 Hz vibration, sample strictly above 2 × 5 = 10 Hz (for example 12 Hz) so each cycle has more than two samples.",
      "Anti-aliasing analog low-pass filters strip frequencies above fs/2 BEFORE the ADC samples the signal.",
      "Explains moiré stripes on striped shirts in camera photos and wagon-wheel illusions in cinema.",
    );

    registerTopic(
      "Convolution kernel: detect the edge",
      [
        "How do computer-vision filters find object outlines inside millions of raw pixels? They slide a tiny weight template—a kernel—across neighbors and compute a weighted sum.",
        "An edge kernel like [−1, 0, +1] subtracts left brightness from right brightness: flat regions cancel to 0, while sharp steps spike loudly!",
      ],
      "(f * g)[n] = ∑ f[n − m] · g[m]   |   [−1, 0, +1] ≈ ∂I / ∂x",
      "Flat brightness cancels to 0; dark-to-bright transitions jump sharply.",
      [
        {
          title: "Page 1 · Flat Cancels, Jump Spikes",
          panels: [{
            title: "Slide [−1, 0, +1] Left to Right",
            caption: "Over [2, 2, 2], −1·2 + 0·2 + 1·2 = 0. Over [2, 2, 9], −1·2 + 0·2 + 1·9 = +7 edge!",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="28" y="34" width="44" height="36" rx="6" fill="#1e293b"/><text x="50" y="57" text-anchor="middle" font-size="12" font-weight="800" fill="#f8fafc">2</text>` +
                `<rect x="78" y="34" width="44" height="36" rx="6" fill="#1e293b"/><text x="100" y="57" text-anchor="middle" font-size="12" font-weight="800" fill="#f8fafc">2</text>` +
                `<rect x="128" y="34" width="44" height="36" rx="6" fill="#f8fafc" stroke="#64748b"/><text x="150" y="57" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">9</text>` +
                `<rect x="178" y="34" width="44" height="36" rx="6" fill="#f8fafc" stroke="#64748b"/><text x="200" y="57" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">9</text>` +
                `<rect x="74" y="30" width="102" height="44" rx="8" fill="none" stroke="#f59e0b" stroke-width="3"/>` +
                `<text x="140" y="106" text-anchor="middle" font-size="11" font-weight="800" fill="#b45309">−1(2) + 0(2) + 1(9) = +7 EDGE!</text>`,
              "1D edge convolution window sliding across step edge",
            ),
          }],
        },
        {
          title: "Page 2 · Blur vs Edge Kernels",
          panels: [{
            title: "Weights Shape Behavior",
            caption: "Positive average weights [1/3, 1/3, 1/3] smooth noise; opposing ± weights extract edges.",
            svgHtml: svgWrap(
              `<rect x="4" y="4" width="272" height="142" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>` +
                `<rect x="24" y="44" width="106" height="48" rx="8" fill="#d9effd" stroke="#0284c7"/><text x="77" y="65" text-anchor="middle" font-size="11" font-weight="800" fill="#0b4166">[+1, +1, +1]</text><text x="77" y="82" text-anchor="middle" font-size="10" fill="#0284c7">Blur (sum &gt; 0)</text>` +
                `<rect x="150" y="44" width="106" height="48" rx="8" fill="#fde9c6" stroke="#d97706"/><text x="203" y="65" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">[−1, 0, +1]</text><text x="203" y="82" text-anchor="middle" font-size="10" fill="#b45309">Edge (sum = 0)</text>`,
              "Blur kernel vs edge detection kernel",
            ),
          }],
        },
      ],
      "Input [2, 2, 9, 9] with [−1, 0, +1] gives 0 over the dark flat patch, spikes +7 across the boundary, and returns to 0 over bright pixels.",
      "Zero-sum filters annihilate constant DC offsets while maximizing response to high-frequency spatial gradients (Sobel, Prewitt, Laplacian).",
      "Convolutional neural networks (CNNs) learn stacks of 2D kernels automatically—first layers learn edges and textures, deeper layers combine them into faces and objects.",
    );

    for (const list of Object.values(Experiments)) {
      for (const ch of list) {
        if (CHAPTER_EXPLANATIONS[ch.name] && !ch.explanation) {
          ch.explanation = CHAPTER_EXPLANATIONS[ch.name];
        }
      }
    }
  }
})();
