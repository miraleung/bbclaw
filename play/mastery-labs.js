// Deep K-12 -> High School -> Undergrad -> Masters -> PhD interactive curriculum
// across all 24 subjects. Communicates deep concepts intuitively for ages 3-12
// while exposing exact formalisms, equations, and theorems in every Solution card.
(() => {
  function add(subject, name, tier, play) {
    (Experiments[subject] ||= []).push({ name, tier, play });
  }

  // Engine 1: Quantitative Parameter & Formula Sandbox (direct tap-to-tune simulator)
  function quantLab(subject, name, tier, cfg) {
    add(subject, name, tier, ({ E, stage, solution, feedback }) => {
      const vals = cfg.params.map((p) => p.init);
      const out = E("output", { class: "lab-output mastery-readout" });
      const grid = E("div", { class: "cs-nodes mastery-params" });
      function paint() {
        const res = cfg.compute(vals);
        out.textContent = res.display;
        out.classList.toggle("matched", !!res.ok);
        if (cfg.onUpdate) cfg.onUpdate(vals, res);
        grid.replaceChildren(
          ...cfg.params.map((p, i) =>
            E("div", { class: "cs-tile" }, [
              E("small", { text: p.label }),
              E("strong", { text: p.fmt ? p.fmt(vals[i]) : String(vals[i]) }),
              E("div", { class: "cs-mini-row" }, [
                E("button", {
                  type: "button",
                  text: "−",
                  "aria-label": "Decrease " + p.label,
                  disabled: vals[i] <= p.min,
                  onclick: () => {
                    vals[i] = Math.max(p.min, +(vals[i] - p.step).toFixed(4));
                    paint();
                  },
                }),
                E("button", {
                  type: "button",
                  text: "+",
                  "aria-label": "Increase " + p.label,
                  disabled: vals[i] >= p.max,
                  onclick: () => {
                    vals[i] = Math.min(p.max, +(vals[i] + p.step).toFixed(4));
                    paint();
                  },
                }),
              ]),
            ]),
          ),
        );
        feedback.textContent = res.ok ? "★ " + res.win : res.hint || cfg.hint;
      }
      stage.append(E("h2", { text: cfg.prompt }), out, grid);
      solution(cfg.solution);
      paint();
    });
  }

  // Engine 2: Interactive State-Space / Invariant Toggle Board
  function toggleLab(subject, name, tier, cfg) {
    add(subject, name, tier, ({ E, stage, solution, feedback }) => {
      const state = cfg.items.map((it) => Boolean(it.init));
      const out = E("output", { class: "lab-output mastery-readout" });
      const grid = E("div", { class: "cs-nodes mastery-toggles" });
      function paint() {
        const res = cfg.check(state);
        out.textContent = res.status;
        out.classList.toggle("matched", !!res.ok);
        grid.replaceChildren(
          ...cfg.items.map((it, i) =>
            E(
              "button",
              {
                type: "button",
                class: "cs-tile" + (state[i] ? " cs-hit" : ""),
                "aria-pressed": String(state[i]),
                onclick: () => {
                  state[i] = !state[i];
                  if (cfg.audio && window.BabySynth) cfg.audio(state, i);
                  paint();
                },
              },
              [
                E("strong", { text: (state[i] ? it.onIcon || "✅ " : it.offIcon || "⬜ ") + it.label }),
                E("small", { text: it.sub || "" }),
              ],
            ),
          ),
        );
        feedback.textContent = res.ok ? "★ " + res.win : res.hint || cfg.hint;
      }
      stage.append(E("h2", { text: cfg.prompt }), out, grid);
      solution(cfg.solution);
      paint();
    });
  }

  // Engine 3: Interactive Concept-Chain / Proof / Mechanism Builder (HS -> UG -> MS -> PhD)
  function chainLab(subject, name, tier, icon, prompt, steps, formal) {
    add(subject, name, tier, ({ E, stage, solution, feedback, shuffle }) => {
      let idx = 0;
      const slots = E(
        "div",
        { class: "path mastery-slots" },
        steps.map((_, i) => E("span", { text: `${i + 1}. ?` })),
      );
      const tray = E("div", { class: "choices mastery-choices" });
      const order = shuffle(steps.map((s, i) => ({ s, i })));
      for (const { s, i } of order) {
        tray.append(
          E("button", {
            type: "button",
            text: s,
            onclick: (e) => {
              if (i !== idx) {
                feedback.textContent =
                  idx === 0
                    ? "Start with the very first step!"
                    : "What comes right after “" + steps[idx - 1] + "”?";
                return;
              }
              slots.children[idx].textContent = `${idx + 1}. ${s}`;
              e.currentTarget.disabled = true;
              e.currentTarget.classList.add("won");
              idx++;
              feedback.textContent =
                idx === steps.length
                  ? "★ Complete! " + formal.split("\n")[0]
                  : `Step ${idx}/${steps.length} locked in! What comes next?`;
            },
          }),
        );
      }
      stage.append(
        E("p", { class: "concept", text: `${icon} ${tier.toUpperCase()} · ${name}` }),
        E("h2", { text: prompt }),
        slots,
        tray,
      );
      solution(steps.join(" → ") + "\n" + formal);
    });
  }

  // =========================================================================
  // PART 1: 24 QUANTITATIVE PARAMETER SANDBOXES (1 PER SUBJECT, UG / MS / PhD)
  // =========================================================================

  quantLab("computers", "Amdahl’s Law: parallel speedup ceiling", "ug", {
    prompt: "Tune parallel fraction P and CPU cores N to exceed 4× speedup!",
    hint: "Even with 16 cores, a large serial bottleneck caps total speedup!",
    params: [
      { label: "Parallel % (P)", min: 50, max: 95, step: 15, init: 50, fmt: (v) => v + "%" },
      { label: "CPU Cores (N)", min: 1, max: 16, step: 3, init: 4 },
    ],
    compute: ([pPct, n]) => {
      const p = pPct / 100;
      const s = 1 / (1 - p + p / n);
      return {
        ok: s >= 4.0,
        display: `Speedup S = ${s.toFixed(2)}× (Ceiling as N→∞: ${(1 / (1 - p)).toFixed(1)}×)`,
        win: `S = ${s.toFixed(2)}×! Cutting the serial part (1−P) unlocks real scaling.`,
      };
    },
    solution: "Set P = 95% with N ≥ 7, or P = 80% with N = 16.\nAmdahl’s Law: S(N) = 1 / ((1 − P) + P/N) ≤ 1/(1 − P).",
  });

  quantLab("internet", "TCP bandwidth-delay product (pipe size)", "ug", {
    prompt: "Size the TCP congestion window (cwnd) to fill an 8 Mbps × RTT pipe (1000 KB/s)!",
    hint: "Match cwnd to Bandwidth × RTT (e.g. 100 KB at 100 ms) so the network pipe stays 100% full without dropping packets.",
    params: [
      { label: "cwnd (KB)", min: 25, max: 200, step: 25, init: 50, fmt: (v) => v + " KB" },
      { label: "RTT (ms)", min: 50, max: 150, step: 50, init: 100, fmt: (v) => v + " ms" },
    ],
    compute: ([cwnd, rtt]) => {
      const bdp = Math.round((8000 / 8) * (rtt / 1000)); // KB for 8 Mbps = 1000 KB/s
      const ok = cwnd === bdp;
      const util = Math.min(100, Math.round((100 * cwnd) / bdp));
      return {
        ok,
        display: `Pipe holds ${bdp} KB · cwnd = ${cwnd} KB · Utilization ${util}%${cwnd > bdp ? " (Queue bloat!)" : ""}`,
        win: `Exact BDP match (${bdp} KB)! Full throughput with zero bufferbloat.`,
      };
    },
    solution: "At RTT=100 ms and 8 Mbps, BDP = 8,000,000 bits/s × 0.1 s / 8 = 100 KB (50 KB at 50 ms; 150 KB at 150 ms).\nThroughput ≈ min(Link, cwnd / RTT).",
  });

  quantLab("algorithms", "Master Theorem: divide-and-conquer growth", "ug", {
    prompt: "Choose branching factor a and split factor b so T(n)=aT(n/b)+O(n) runs in O(n log n)!",
    hint: "In Master Theorem Case 2, a = b gives n^(log_b a) = n^1, matching O(n) work per level!",
    params: [
      { label: "Subproblems (a)", min: 1, max: 8, step: 1, init: 4 },
      { label: "Split factor (b)", min: 2, max: 4, step: 1, init: 2 },
    ],
    compute: ([a, b]) => {
      const exp = Math.log(a) / Math.log(b);
      const ok = Math.abs(exp - 1) < 1e-6;
      const bigO = ok ? "Θ(n log n)" : exp < 1 ? "Θ(n)" : `Θ(n^${exp.toFixed(2)})`;
      return {
        ok,
        display: `T(n) = ${a}T(n/${b}) + n  ⇒  log_${b}(${a}) = ${exp.toFixed(2)}  ⇒  ${bigO}`,
        win: `Case 2 balance! MergeSort (a=2,b=2) and balanced splits achieve Θ(n log n).`,
      };
    },
    solution: "Set a = b (e.g. a=2, b=2 or a=4, b=4).\nMaster Theorem: compare n^(log_b a) vs f(n); when equal, T(n) = Θ(f(n) log n).",
  });

  quantLab("distributed", "Raft quorum: survive node failures", "ms", {
    prompt: "Pick cluster size N and quorum Q so ANY two quorums overlap AND 2 crashes are tolerated!",
    hint: "Need 2Q > N (overlap) AND N − Q ≥ 2 (fault tolerance).",
    params: [
      { label: "Total nodes (N)", min: 3, max: 7, step: 2, init: 3 },
      { label: "Quorum size (Q)", min: 2, max: 5, step: 1, init: 2 },
    ],
    compute: ([n, q]) => {
      const overlap = 2 * q > n;
      const tol = n - q;
      const ok = overlap && tol >= 2 && q <= n;
      return {
        ok,
        display: `N=${n}, Q=${q} · Overlap: ${overlap ? "YES" : "NO"} · Tolerates ${Math.max(0, tol)} crash(es)`,
        win: `N=${n}, Q=${q} satisfies 2Q > N (safe consensus) and survives ${tol} crashes!`,
      };
    },
    solution: "Set N = 5, Q = 3 (or N = 7, Q = 4).\nQuorum intersection: Q_R + Q_W > N ensures every read sees the latest committed write.",
  });

  quantLab("learning", "Softmax temperature: sharpen attention", "ms", {
    prompt: "Lower temperature τ on logits [4, 2, 1] until top token probability exceeds 95%!",
    hint: "Dividing logits by smaller τ magnifies differences before exp().",
    params: [
      { label: "Temperature (τ)", min: 0.25, max: 4.0, step: 0.25, init: 2.0, fmt: (v) => v.toFixed(2) },
    ],
    compute: ([t]) => {
      const logits = [4, 2, 1];
      const exps = logits.map((z) => Math.exp(z / t));
      const sum = exps.reduce((a, b) => a + b, 0);
      const probs = exps.map((e) => (100 * e) / sum);
      return {
        ok: probs[0] >= 95,
        display: `τ=${t.toFixed(2)} → P = [${probs.map((p) => p.toFixed(1) + "%").join(", ")}]`,
        win: `Top token reaches ${probs[0].toFixed(1)}%! Low τ → argmax (greedy); high τ → uniform exploration.`,
      };
    },
    solution: "Set τ ≤ 0.50.\nSoftmax_i(z/τ) = exp(z_i/τ) / ∑_j exp(z_j/τ); used in Transformer scaled dot-product attention (τ = √d_k).",
  });

  quantLab("computation", "Shannon entropy: maximize coin surprise", "ug", {
    prompt: "Tune coin heads probability p to reach maximum Shannon entropy H = 1.00 bit!",
    hint: "A biased coin is predictable (low entropy). Which p makes outcomes maximally surprising?",
    params: [
      { label: "P(Heads)", min: 0.1, max: 0.9, step: 0.1, init: 0.2, fmt: (v) => v.toFixed(1) },
    ],
    compute: ([p]) => {
      const h = -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
      return {
        ok: Math.abs(p - 0.5) < 0.01,
        display: `p=${p.toFixed(1)} ⇒ H(X) = ${h.toFixed(3)} bits`,
        win: `H(0.5) = 1.000 bit! Maximum uncertainty occurs at the uniform distribution.`,
      };
    },
    solution: "Set P(Heads) = 0.5.\nShannon entropy H(X) = −∑ p(x) log₂ p(x) lower-bounds average lossless code length.",
  });

  quantLab("vision", "Pinhole camera: focal length & depth", "ug", {
    prompt: "Adjust focal length f and distance Z so a 2 m giraffe projects to 400 px on the sensor!",
    hint: "Perspective projection follows y = f · Y / Z.",
    params: [
      { label: "Focal f (px)", min: 400, max: 1200, step: 200, init: 600 },
      { label: "Depth Z (m)", min: 2, max: 6, step: 1, init: 5, fmt: (v) => v + " m" },
    ],
    compute: ([f, z]) => {
      const h = Math.round((f * 2) / z);
      return {
        ok: h === 400,
        display: `Sensor height = f·Y/Z = ${f}×2/${z} = ${h} px (Goal: 400 px)`,
        win: `Exact pinhole match! Doubling Z halves image height unless you double focal length f.`,
      };
    },
    solution: "Set f=600, Z=3 (or f=800, Z=4, or f=1000, Z=5).\nCamera intrinsics matrix K maps 3D (X,Y,Z) to 2D (fX/Z + c_x, fY/Z + c_y).",
  });

  quantLab("graphics", "Phong specular highlight: shiny vs matte", "ug", {
    prompt: "Tune shininess exponent α at angle cos θ = 0.8 so the specular highlight drops below 0.15 (tight glint)!",
    hint: "Higher Phong exponent α makes cos(θ)^α fall off much sharper, like polished metal.",
    params: [
      { label: "Shininess α", min: 1, max: 16, step: 3, init: 1 },
    ],
    compute: ([a]) => {
      const spec = Math.pow(0.8, a);
      return {
        ok: spec < 0.15,
        display: `(cos θ)^α = 0.8^${a} = ${spec.toFixed(3)} ${spec < 0.15 ? "(Tight shiny glint!)" : "(Wide matte glow)"}`,
        win: `0.8^${a} = ${spec.toFixed(3)}! High α concentrates specular reflection tightly near R = V.`,
      };
    },
    solution: "Set α ≥ 10.\nPhong/Blinn-Phong BRDF: I_spec = k_s (R·V)^α (or (N·H)^α).",
  });

  quantLab("logic", "Two’s complement 4-bit signed integer", "hs", {
    prompt: "Set signed 4-bit weights (−8, +4, +2, +1) to represent −5!",
    hint: "In two’s complement, the leftmost bit has negative weight −2^(n−1) = −8!",
    params: [
      { label: "Bit 3 (−8)", min: 0, max: 1, step: 1, init: 0 },
      { label: "Bit 2 (+4)", min: 0, max: 1, step: 1, init: 0 },
      { label: "Bit 1 (+2)", min: 0, max: 1, step: 1, init: 0 },
      { label: "Bit 0 (+1)", min: 0, max: 1, step: 1, init: 0 },
    ],
    compute: ([b3, b2, b1, b0]) => {
      const val = -8 * b3 + 4 * b2 + 2 * b1 + b0;
      return {
        ok: val === -5,
        display: `Bits ${b3}${b2}${b1}${b0}₂ = ${val} (Goal: −5)`,
        win: `1011₂ = −8 + 2 + 1 = −5! Same adder hardware handles positive and negative numbers!`,
      };
    },
    solution: "1011₂ = −8 + 0 + 2 + 1 = −5.\n4-bit two’s complement covers [−8, +7] with a single zero and wrap-around modular addition.",
  });

  quantLab("cad", "3D printer overhang & infill strength", "hs", {
    prompt: "Balance overhang angle (≤ 45°) and infill (≥ 40%) for a strong support-free 3D print!",
    hint: "Overhangs steeper than 45° droop without supports; structural parts need ≥ 40% infill.",
    params: [
      { label: "Overhang (°)", min: 30, max: 75, step: 15, init: 60, fmt: (v) => v + "°" },
      { label: "Infill (%)", min: 10, max: 70, step: 15, init: 25, fmt: (v) => v + "%" },
    ],
    compute: ([ang, inf]) => {
      const ok = ang <= 45 && inf >= 40;
      return {
        ok,
        display: `Angle ${ang}° (${ang <= 45 ? "Self-supporting" : "Needs supports"}) · Infill ${inf}%`,
        win: `Clean DFM! ${ang}° prints support-free and ${inf}% gyroid/grid infill handles load.`,
      };
    },
    solution: "Set Overhang ≤ 45° and Infill ≥ 40%.\nDesign for Additive Manufacturing (DfAM) minimizes support material and anisotropic layer shear.",
  });

  quantLab("os", "Little’s Law: queue latency & concurrency", "ms", {
    prompt: "An API receives λ = 20 req/s with avg latency W = 0.25 s. Set worker threads L to avoid queueing!",
    hint: "Little’s Law: average items in system L = λ · W.",
    params: [
      { label: "Arrival λ (/s)", min: 10, max: 40, step: 10, init: 20 },
      { label: "Workers (L)", min: 1, max: 12, step: 1, init: 2 },
    ],
    compute: ([lam, l]) => {
      const needed = lam * 0.25;
      const ok = l === needed;
      return {
        ok,
        display: `λ=${lam}/s × W=0.25s ⇒ Required concurrency L = ${needed} · Current workers = ${l}`,
        win: `L = λW = ${needed} workers keeps the system in steady state without queue buildup!`,
      };
    },
    solution: "At λ=20 req/s and W=0.25 s, L = 20 × 0.25 = 5 workers.\nLittle’s Law (L = λW) holds for any stable stationary queueing system regardless of service distribution.",
  });

  quantLab("civil", "Beam bending stress: height beats width", "ug", {
    prompt: "Double beam height h (instead of width b) to cut bending stress σ ∝ 1/(bh²) below 25%!",
    hint: "Moment of inertia I = bh³/12 grows with the CUBE of height h — that is why I-beams stand tall!",
    params: [
      { label: "Width b", min: 1, max: 4, step: 1, init: 1 },
      { label: "Height h", min: 1, max: 3, step: 1, init: 1 },
    ],
    compute: ([b, h]) => {
      const stressPct = Math.round(100 / (b * h * h));
      return {
        ok: stressPct <= 25 && h >= 2,
        display: `Section modulus S ∝ b·h² = ${b * h * h} · Relative stress = ${stressPct}%`,
        win: `Height h=${h} slashed bending stress to ${stressPct}%! That’s why floor joists stand on edge.`,
      };
    },
    solution: "Set h ≥ 2 (e.g. b=1, h=2 → stress = 25%).\nEuler-Bernoulli flexure formula: σ_max = M·c / I = 6M / (b·h²).",
  });

  quantLab("physical", "Carnot heat engine: thermodynamic limit", "ug", {
    prompt: "Raise hot reservoir T_H or cool T_C until Carnot efficiency η = 1 − T_C/T_H reaches ≥ 60%!",
    hint: "Second Law of Thermodynamics: no engine can beat η_Carnot = 1 − T_C/T_H (in Kelvin!).",
    params: [
      { label: "Hot T_H (K)", min: 400, max: 1000, step: 100, init: 500, fmt: (v) => v + " K" },
      { label: "Cold T_C (K)", min: 200, max: 400, step: 50, init: 300, fmt: (v) => v + " K" },
    ],
    compute: ([th, tc]) => {
      const eff = Math.max(0, 100 * (1 - tc / th));
      return {
        ok: eff >= 60,
        display: `η_max = 1 − ${tc}/${th} = ${eff.toFixed(1)}% (Goal ≥ 60%)`,
        win: `${eff.toFixed(1)}% Carnot efficiency! Wider temperature ratio raises maximum extractable work.`,
      };
    },
    solution: "Set T_H ≥ 750 K with T_C = 300 K (or T_H = 500 K, T_C = 200 K).\nCarnot theorem: η_max = 1 − T_C/T_H follows from ΔS_universe ≥ 0.",
  });

  quantLab("electricity", "RC low-pass filter: time constant τ = RC", "ug", {
    prompt: "Pick resistor R (kΩ) and capacitor C (µF) to set time constant τ = R·C = 100 ms!",
    hint: "τ (in ms) = R (kΩ) × C (µF). After 1τ, a charging capacitor reaches 63.2% of V_in!",
    params: [
      { label: "R (kΩ)", min: 5, max: 25, step: 5, init: 10, fmt: (v) => v + " kΩ" },
      { label: "C (µF)", min: 2, max: 20, step: 2, init: 4, fmt: (v) => v + " µF" },
    ],
    compute: ([r, c]) => {
      const tau = r * c;
      const fc = 1000 / (2 * Math.PI * tau);
      return {
        ok: tau === 100,
        display: `τ = R·C = ${tau} ms · Cutoff f_c = ${fc.toFixed(1)} Hz (Goal: 100 ms)`,
        win: `τ = 100 ms (f_c = ${fc.toFixed(1)} Hz)! V_c(t) = V₀(1 − e^(−t/τ)).`,
      };
    },
    solution: "Set R=10 kΩ, C=10 µF (or R=20 kΩ, C=5 µF / R=5 kΩ, C=20 µF).\nFirst-order RC ODE: RC·dV/dt + V = V_in; cutoff f_c = 1/(2πRC).",
  });

  quantLab("web", "Core Web Vitals: hit 60 fps frame budget", "ug", {
    prompt: "Trim JavaScript + Layout/Paint ms under 16.6 ms so animations stay silky smooth at 60 fps!",
    hint: "1000 ms / 60 frames = 16.67 ms per frame! Heavy layout reflow causes jank.",
    params: [
      { label: "JS work (ms)", min: 2, max: 14, step: 3, init: 11 },
      { label: "Layout/Paint (ms)", min: 2, max: 14, step: 3, init: 11 },
    ],
    compute: ([js, lp]) => {
      const tot = js + lp;
      const fps = Math.min(60, Math.round(1000 / tot));
      return {
        ok: tot <= 16,
        display: `Frame time = ${tot} ms (${fps} fps) · 60 fps budget ≤ 16.6 ms`,
        win: `${tot} ms fits inside the 16.6 ms frame budget! GPU-composited transform/opacity skips layout.`,
      };
    },
    solution: "Reduce JS + Layout/Paint ≤ 16 ms.\nBrowser rendering pipeline: JS → Style → Layout → Paint → Composite.",
  });

  quantLab("backend", "Database B-tree index: height & disk seeks", "ug", {
    prompt: "Increase B-tree branching factor B so 1,000,000 rows fit in ≤ 3 disk page reads!",
    hint: "Height h = ⌈log_B(N)⌉. Wide 4 KB pages hold 100+ keys so B-trees stay astonishingly shallow!",
    params: [
      { label: "Branching B", min: 20, max: 120, step: 20, init: 20 },
    ],
    compute: ([b]) => {
      const h = Math.ceil(Math.log(1e6) / Math.log(b));
      return {
        ok: h <= 3,
        display: `1,000,000 rows with B=${b} ⇒ Tree height = ${h} disk reads (Goal ≤ 3)`,
        win: `Only ${h} page reads for 1 million rows! That’s why PostgreSQL/InnoDB use high-fanout B+ trees.`,
      };
    },
    solution: "Set B ≥ 100 (100³ = 1,000,000).\nB+ trees minimize random I/O by matching node size to OS/SSD page size (4–16 KB).",
  });

  quantLab("linux", "Unix nice value & CPU time share", "ug", {
    prompt: "Lower the interactive audio process’s nice value so it gets ≥ 80% of CPU against a background job (nice +10)!",
    hint: "In Unix/Linux, LOWER nice values (negative) mean HIGHER scheduling priority!",
    params: [
      { label: "Audio nice", min: -10, max: 10, step: 5, init: 10 },
    ],
    compute: ([nice]) => {
      // CFS weight roughly scales by 1.25^(-nice)
      const wAudio = Math.pow(1.25, -nice);
      const wBg = Math.pow(1.25, -10);
      const share = (100 * wAudio) / (wAudio + wBg);
      return {
        ok: share >= 80,
        display: `nice ${nice >= 0 ? "+" + nice : nice} vs bg +10 ⇒ Audio CPU share = ${share.toFixed(1)}%`,
        win: `${share.toFixed(1)}% CPU share! Linux CFS weights scale exponentially (~1.25^(−nice)).`,
      };
    },
    solution: "Set Audio nice ≤ +3 (e.g. 0 or −5).\nLinux CFS assigns each runnable task a weight w ≈ 1024 / 1.25^nice and tracks virtual runtime vruntime.",
  });

  quantLab("terminals", "Baud rate & serial character throughput", "hs", {
    prompt: "Set serial baud rate (10 bits per 8N1 ASCII char) so a 960-char terminal screen paints in ≤ 1.0 s!",
    hint: "Each ASCII byte uses 1 start + 8 data + 1 stop = 10 bits. Speed = baud / 10 chars/sec!",
    params: [
      { label: "Baud (bits/s)", min: 2400, max: 19200, step: 2400, init: 2400 },
    ],
    compute: ([baud]) => {
      const cps = baud / 10;
      const secs = 960 / cps;
      return {
        ok: secs <= 1.0,
        display: `${baud} baud → ${cps} chars/s → 960-char screen in ${secs.toFixed(2)} s`,
        win: `${secs.toFixed(2)} s! Classic 9600+ baud VT100 terminals painted a full screen under a second.`,
      };
    },
    solution: "Set Baud ≥ 9600 (960 chars/sec → 1.0 s).\nUART 8N1 framing sends 10 bits per byte; ANSI escape codes minimized redundant bytes.",
  });

  quantLab("geometry_lab", "Polygon interior angle sum & exterior turn", "hs", {
    prompt: "Grow a regular polygon’s sides n until each interior angle reaches ≥ 150° (nearly a circle)!",
    hint: "Interior angle = 180° − 360°/n. Notice exterior turns ALWAYS sum to 360°!",
    params: [
      { label: "Sides (n)", min: 3, max: 15, step: 1, init: 4 },
    ],
    compute: ([n]) => {
      const intAng = 180 - 360 / n;
      const sum = (n - 2) * 180;
      return {
        ok: intAng >= 150,
        display: `${n}-gon · Interior = ${intAng.toFixed(1)}° · Sum = ${sum}° · Exterior = ${(360 / n).toFixed(1)}°`,
        win: `12-gon (dodecagon) hits 150°! As n → ∞, regular n-gons converge to a smooth circle.`,
      };
    },
    solution: "Set n ≥ 12 (180 − 360/12 = 150°).\nTriangulation proves ∑ interior = (n−2)·180° and ∑ exterior = 360°.",
  });

  quantLab("writing", "Readability & sentence concision balance", "hs", {
    prompt: "Trim bloated words/sentence and passive phrases until clarity score reaches ≥ 85/100!",
    hint: "Clear academic prose pairs active verbs with crisp 14–18 word average sentences.",
    params: [
      { label: "Words / sentence", min: 10, max: 38, step: 4, init: 34 },
      { label: "Bloat words", min: 0, max: 6, step: 1, init: 5 },
    ],
    compute: ([wps, bloat]) => {
      const penalty = Math.max(0, wps - 18) * 2 + bloat * 6;
      const score = Math.max(10, Math.min(100, 100 - penalty));
      return {
        ok: score >= 85,
        display: `Clarity score = ${score}/100 (${wps} words/sent, ${bloat} filler phrases)`,
        win: `Clarity ${score}/100! Active actors + concise clauses sharpen even PhD prose (Williams: Style).`,
      };
    },
    solution: "Set Words/sentence ≤ 22 and Bloat words ≤ 1.\nJoseph Williams’ principle: make main characters subjects and key actions verbs.",
  });

  quantLab("music_theory", "Just intonation vs 12-TET frequency ratio", "ug", {
    prompt: "Tune the upper note ratio (from C4 = 261.6 Hz) to a pure Perfect Fifth (3:2 = 1.50×) and listen!",
    hint: "A Perfect Fifth vibrates at exactly 3:2 (or 2^(7/12) ≈ 1.498 in 12-TET). Tap to hear!",
    params: [
      { label: "Ratio (× f₀)", min: 1.25, max: 2.0, step: 0.05, init: 1.25, fmt: (v) => v.toFixed(2) + "×" },
    ],
    onUpdate: ([r]) => {
      if (window.BabySynth) window.BabySynth.playChord([261.63, 261.63 * r], 0.35);
    },
    compute: ([r]) => {
      const ok = Math.abs(r - 1.5) < 0.01;
      const name =
        Math.abs(r - 1.25) < 0.01
          ? "Just Major 3rd (5:4)"
          : Math.abs(r - 1.5) < 0.01
            ? "Pure Perfect 5th (3:2)!"
            : Math.abs(r - 2.0) < 0.01
              ? "Octave (2:1)"
              : "In-between / beating interval";
      return {
        ok,
        display: `f₁ = 261.6 Hz, f₂ = ${(261.63 * r).toFixed(1)} Hz (${r.toFixed(2)}×) · ${name}`,
        win: `Pure 3:2 Perfect Fifth! Small integer ratios minimize harmonic roughness (Plomp-Levelt).`,
      };
    },
    solution: "Set Ratio = 1.50× (3:2).\n12-TET approximates 3:2 with 2^(7/12) = 1.4983 (only 2 cents flat) so all 12 keys stay playable.",
  });

  quantLab("biology", "Michaelis-Menten enzyme saturation (K_m)", "ug", {
    prompt: "Raise substrate [S] until enzyme speed v = V_max·[S]/(K_m + [S]) reaches ≥ 80% of V_max (K_m = 2)!",
    hint: "At [S] = K_m, speed is exactly ½ V_max. Notice diminishing returns as active sites saturate!",
    params: [
      { label: "Substrate [S]", min: 1, max: 12, step: 1, init: 2, fmt: (v) => v + " mM" },
    ],
    compute: ([s]) => {
      const pct = (100 * s) / (2 + s);
      return {
        ok: pct >= 80,
        display: `[S] = ${s} mM (K_m=2) ⇒ Reaction rate v = ${pct.toFixed(1)}% of V_max`,
        win: `${pct.toFixed(1)}% V_max! At [S] = 4·K_m = 8 mM, enzymes hit 80% saturation.`,
      };
    },
    solution: "Set [S] ≥ 8 mM.\nMichaelis-Menten kinetics: v = V_max [S] / (K_m + [S]); competitive inhibitors raise apparent K_m.",
  });

  quantLab("medicine", "Poiseuille’s Law: vessel radius r⁴ power", "ug", {
    prompt: "Dilate a narrowed artery (radius r = 0.5 → 1.0) and watch blood flow Q ∝ r⁴ skyrocket 16×!",
    hint: "Because flow scales with the FOURTH power of radius (r⁴), even tiny plaque narrowing drastically cuts blood flow!",
    params: [
      { label: "Vessel radius r", min: 0.5, max: 1.2, step: 0.1, init: 0.5, fmt: (v) => v.toFixed(1) },
    ],
    compute: ([r]) => {
      const q = Math.pow(r, 4) * 100;
      return {
        ok: r >= 1.0,
        display: `Radius r = ${r.toFixed(1)} ⇒ Blood flow Q = ${q.toFixed(1)}% of normal (r⁴ law!)`,
        win: `At r=${r.toFixed(1)}, flow is ${q.toFixed(0)}% (vs only 6.3% at r=0.5)!`,
      };
    },
    solution: "Set r ≥ 1.0.\nHagen-Poiseuille law: Q = ΔP·π·r⁴ / (8ηL). Halving arterial radius reduces flow by 2⁴ = 16×!",
  });

  quantLab("law", "Hand Formula: negligence calculus (B < P·L)", "ug", {
    prompt: "Compare safety cost B vs probability P × loss L to see when skipping a safeguard is negligent!",
    hint: "Judge Learned Hand’s rule (Carroll Towing, 1947): a party is negligent when precaution cost B < P × L.",
    params: [
      { label: "Safety cost B ($)", min: 100, max: 800, step: 100, init: 600, fmt: (v) => "$" + v },
      { label: "Harm risk P×L ($)", min: 200, max: 1000, step: 200, init: 400, fmt: (v) => "$" + v },
    ],
    compute: ([b, pl]) => {
      const negligent = b < pl;
      return {
        ok: negligent,
        display: `Cost B = $${b} vs Expected Harm P·L = $${pl} ⇒ ${negligent ? "NEGLIGENT (B < P·L)" : "Not negligent (B ≥ P·L)"}`,
        win: `B ($${b}) < P·L ($${pl}): skipping a cheap safeguard against major expected harm breaches duty of care!`,
      };
    },
    solution: "Set B < P·L (e.g., B=$200, P·L=$600).\nUnited States v. Carroll Towing Co. (1947): Duty of care balances burden B against probability P times gravity L.",
  });

  // =========================================================================
  // PART 2: 24 STATE-SPACE / INVARIANT TOGGLE LABS (1 PER SUBJECT, HS -> PhD)
  // =========================================================================

  toggleLab("computers", "CPU superscalar hazard: pick safe parallel ops", "ms", {
    prompt: "Select TWO instructions that can execute in the SAME clock cycle with ZERO data hazard!",
    hint: "Instruction 2 reads R1 written by Instruction 1 (RAW hazard!). Pick two independent instructions.",
    items: [
      { label: "I1: R1 ← R2 + R3", sub: "Writes R1" },
      { label: "I2: R4 ← R1 + 5", sub: "Reads R1 (depends on I1!)" },
      { label: "I3: R6 ← R7 × R8", sub: "Independent registers" },
      { label: "I4: R5 ← R4 − 1", sub: "Reads R4 (depends on I2!)" },
    ],
    check: (s) => {
      const count = s.filter(Boolean).length;
      const ok = count === 2 && s[0] && s[2];
      return {
        ok,
        status: `Issued: ${count} ops · ${ok ? "Zero RAW/WAW/WAR hazards!" : count === 2 ? "Data dependency hazard!" : "Pick 2 independent ops"}`,
        win: "I1 and I3 touch disjoint registers → safe out-of-order superscalar issue (Tomasulo’s algorithm)!",
      };
    },
    solution: "Select I1 (writes R1) and I3 (writes R6).\nSuperscalar CPUs use register renaming & reservation stations to eliminate false WAR/WAW hazards while respecting true RAW dependencies.",
  });

  toggleLab("internet", "TLS 1.3 handshake: assemble secure tunnel", "ug", {
    prompt: "Turn ON the 3 essential ingredients of a modern HTTPS (TLS 1.3) connection!",
    hint: "You need key exchange (Diffie-Hellman), server identity (X.509 cert), and authenticated encryption (AEAD) — NOT plaintext!",
    items: [
      { label: "Ephemeral ECDHE", sub: "Forward-secret shared key" },
      { label: "Signed Certificate", sub: "Proves server identity" },
      { label: "Plaintext HTTP", sub: "Readable by any Wi-Fi sniffer" },
      { label: "AES-GCM / ChaCha20", sub: "Authenticated encryption" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && !s[2] && s[3],
      status: s[2] ? "Warning: Plaintext leaks secrets!" : `${[s[0], s[1], s[3]].filter(Boolean).length}/3 TLS 1.3 pillars active`,
      win: "TLS 1.3 complete in 1-RTT! Forward secrecy + certificate authentication + AEAD integrity.",
    }),
    solution: "Enable Ephemeral ECDHE, Signed Certificate, and AES-GCM/ChaCha20 (disable Plaintext).\nTLS 1.3 deprecates static RSA key transport to enforce Perfect Forward Secrecy.",
  });

  toggleLab("algorithms", "Bloom filter: probabilistic set membership", "ms", {
    prompt: "Set bit slots h₁('cat')=1 and h₂('cat')=4 so the Bloom filter says 'cat' MAY be in the set!",
    hint: "Inserting 'cat' sets bits 1 and 4 to 1. If ANY hash bit is 0, the item is DEFINITELY absent!",
    items: [
      { label: "Bit 0", sub: "h('dog')" },
      { label: "Bit 1", sub: "h₁('cat')" },
      { label: "Bit 2", sub: "empty" },
      { label: "Bit 3", sub: "h('fox')" },
      { label: "Bit 4", sub: "h₂('cat')" },
    ],
    check: (s) => {
      const ok = s[1] && s[4] && !s[0] && !s[2] && !s[3];
      return {
        ok,
        status: `Bits: [${s.map((b) => (b ? 1 : 0)).join("")}] · 'cat' present? ${s[1] && s[4] ? "MAYBE (no false negatives!)" : "DEFINITELY NO"}`,
        win: "Exact Bloom insertion! O(k) space-efficient membership with zero false negatives and tunable false-positive rate (1 − e^(−kn/m))^k.",
      };
    },
    solution: "Turn ON Bit 1 and Bit 4 only.\nOptimal hash count k = (m/n) ln 2 minimizes false-positive probability.",
  });

  toggleLab("distributed", "CAP theorem: pick 2 during a network split", "ug", {
    prompt: "A transatlantic cable snapped (Partition P is active)! Choose which 1 additional guarantee to keep (CP or AP)!",
    hint: "During a partition, you cannot serve stale writes AND stay strictly linearizable at the same time.",
    items: [
      { label: "P · Partition Active", sub: "Network split right now", init: true },
      { label: "C · Linearizability", sub: "Never return stale data" },
      { label: "A · 100% Availability", sub: "Every node answers every request" },
    ],
    check: (s) => {
      const ok = s[0] && (s[1] !== s[2]);
      return {
        ok,
        status: !s[0]
          ? "Partitions happen in real networks — keep P active!"
          : s[1] && s[2]
            ? "IMPOSSIBLE under CAP! Cannot have C + A during P."
            : ok
              ? s[1]
                ? "Valid CP system (e.g. Raft/Spanner)"
                : "Valid AP system (e.g. Dynamo/CRDTs)"
              : "Pick either C (CP) or A (AP)!",
        win: `Valid ${s[1] ? "CP" : "AP"} tradeoff! Brewer’s CAP theorem proves C+A+P is impossible under asynchronous partitions.`,
      };
    },
    solution: "Keep P active and enable EITHER C (CP: refuse minority-side writes) OR A (AP: accept divergent writes & merge via CRDTs).",
  });

  toggleLab("learning", "Regularization: stop neural net overfitting", "ug", {
    prompt: "Your model gets 99% train accuracy but 58% test accuracy! Enable the 3 real anti-overfitting defenses!",
    hint: "Memorizing noise hurts generalization. Pick dropout, weight decay, and more validation/data — NOT training longer on tiny data!",
    items: [
      { label: "Dropout", sub: "Randomly silence neurons" },
      { label: "L2 Weight Decay", sub: "Penalize huge weights" },
      { label: "Data Augmentation", sub: "More diverse examples" },
      { label: "10× More Epochs", sub: "Memorizes training noise!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Warning: 10× more epochs worsens overfitting!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 regularizers active`,
      win: "Generalization gap closed! Bias-variance tradeoff balanced via implicit & explicit regularization.",
    }),
    solution: "Enable Dropout, L2 Weight Decay, and Data Augmentation (disable 10× More Epochs).\nStructural Risk Minimization adds λ‖w‖₂² to control hypothesis complexity.",
  });

  toggleLab("computation", "3-SAT solver: satisfy all 3 Boolean clauses", "ms", {
    prompt: "Flip x₁, x₂, x₃ to satisfy ALL three clauses: (x₁ ∨ x₂) ∧ (¬x₁ ∨ x₃) ∧ (¬x₂ ∨ ¬x₃)!",
    hint: "Every clause needs at least ONE true literal. Watch which variable breaks the third clause!",
    items: [
      { label: "x₁", sub: "Variable 1" },
      { label: "x₂", sub: "Variable 2" },
      { label: "x₃", sub: "Variable 3" },
    ],
    check: ([x1, x2, x3]) => {
      const c1 = x1 || x2, c2 = !x1 || x3, c3 = !x2 || !x3;
      const ok = c1 && c2 && c3;
      return {
        ok,
        status: `C1(x₁∨x₂):${c1 ? "✓" : "✗"} · C2(¬x₁∨x₃):${c2 ? "✓" : "✗"} · C3(¬x₂∨¬x₃):${c3 ? "✓" : "✗"}`,
        win: `Satisfying assignment (${Number(x1)}, ${Number(x2)}, ${Number(x3)})! Cook-Levin theorem proves SAT is NP-complete.`,
      };
    },
    solution: "Try (x₁=1, x₂=0, x₃=1) or (x₁=0, x₂=1, x₃=0).\nSAT is verifiable in polynomial time (NP) and every NP problem reduces to 3-SAT.",
  });

  toggleLab("vision", "Epipolar stereo: find depth from disparity", "ms", {
    prompt: "Activate the 3 ingredients needed to triangulate 3D depth Z = f·B/d from two cameras!",
    hint: "Stereo vision needs baseline B, focal length f, and pixel disparity d — NOT color saturation!",
    items: [
      { label: "Baseline B", sub: "Distance between cameras" },
      { label: "Focal length f", sub: "Camera lens calibration" },
      { label: "Disparity d", sub: "Left−right pixel shift" },
      { label: "Sepia Filter", sub: "Color tint only" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Color tint doesn’t measure 3D geometry!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 stereo geometry inputs`,
      win: "Triangulation ready! Depth Z = f·B / d (close objects shift more between left & right eyes!).",
    }),
    solution: "Enable Baseline B, Focal length f, and Disparity d.\nEpipolar geometry constrains matching points to 1D epipolar lines (x'ᵀ F x = 0).",
  });

  toggleLab("graphics", "Rendering equation: physically based light", "phd", {
    prompt: "Enable the 3 terms inside Kajiya’s Rendering Equation L_o = L_e + ∫ f_r · L_i · (n·ω_i) dω_i!",
    hint: "Outgoing radiance sums emitted light + integrated BRDF × incoming light × cosine foreshortening (NOT screen DPI!).",
    items: [
      { label: "Emitted L_e", sub: "Light the surface glows" },
      { label: "BRDF f_r", sub: "How surface scatters light" },
      { label: "Cosine (n·ω_i)", sub: "Lambert angle foreshortening" },
      { label: "Monitor Bezel", sub: "Not part of light transport" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Monitor bezel isn’t in Kajiya’s integral!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 light-transport terms`,
      win: "Monte Carlo path tracing estimates Kajiya’s integral by sampling random light paths!",
    }),
    solution: "Select Emitted L_e, BRDF f_r, and Cosine (n·ω_i).\nKajiya (1986) unified ray tracing, radiosity, and global illumination into one integral equation.",
  });

  toggleLab("logic", "Prolog unification: match parent(X, Y) rule", "ug", {
    prompt: "Select the TWO facts that prove grandparent(ada, leo) via parent(X,Z) ∧ parent(Z,Y)!",
    hint: "Chain X → Z → Y so the middle person Z links Ada to Leo!",
    items: [
      { label: "parent(ada, sam)", sub: "Ada is Sam’s parent" },
      { label: "parent(sam, leo)", sub: "Sam is Leo’s parent" },
      { label: "parent(mia, kai)", sub: "Unrelated family" },
      { label: "parent(leo, ada)", sub: "Wrong direction!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && !s[2] && !s[3],
      status: s[0] && s[1] && !s[2] && !s[3] ? "Unified: X=ada, Z=sam, Y=leo!" : "Select the exact chain from ada to leo",
      win: "Resolution proof complete! Logic programming searches Horn clauses via Robinson’s unification.",
    }),
    solution: "Select parent(ada, sam) and parent(sam, leo).\nHorn clause resolution binds Z=sam to deduce grandparent(ada, leo).",
  });

  toggleLab("cad", "Euler-Poincaré solid validity: watertight mesh", "ug", {
    prompt: "Turn ON the 3 properties required for a watertight 3D-printable B-Rep / STL solid!",
    hint: "Every edge must be shared by exactly 2 faces (manifold), normals point outward, with zero holes!",
    items: [
      { label: "2-Manifold Edges", sub: "Exactly 2 faces per edge" },
      { label: "Outward Normals", sub: "Consistent right-hand winding" },
      { label: "Closed Shell", sub: "Zero boundary holes" },
      { label: "Floating Loose Face", sub: "Zero-thickness paper sheet!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Non-manifold loose sheet fails slicer!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 watertight checks`,
      win: "Watertight manifold solid verified! Ready for Boolean CSG and 3D slicing.",
    }),
    solution: "Enable 2-Manifold Edges, Outward Normals, and Closed Shell.\nHalf-edge data structures enforce topological manifold invariants in CAD kernels.",
  });

  toggleLab("os", "Coffman deadlock: break one of 4 conditions", "ug", {
    prompt: "All 4 Coffman deadlock conditions are ON! Disable Circular Wait (by lock ordering) to guarantee deadlock freedom!",
    hint: "Deadlock requires ALL FOUR simultaneously. Numbering locks breaks Circular Wait without giving up Mutual Exclusion!",
    items: [
      { label: "Mutual Exclusion", sub: "Only 1 thread holds a lock", init: true },
      { label: "Hold & Wait", sub: "Keep lock A while asking B", init: true },
      { label: "No Preemption", sub: "Can’t steal a held lock", init: true },
      { label: "Circular Wait", sub: "A waits on B, B waits on A", init: true },
    ],
    check: (s) => ({
      ok: s[0] && !s[3],
      status: s.every(Boolean) ? "🔒 DEADLOCK POSSIBLE (4/4 active!)" : !s[3] ? "✅ Circular Wait broken — deadlock impossible!" : "Try breaking Circular Wait while keeping Mutual Exclusion!",
      win: "Deadlock eliminated! Strict global lock ordering (acquire lower ID first) breaks Circular Wait.",
    }),
    solution: "Turn OFF Circular Wait (keep Mutual Exclusion ON).\nCoffman (1971): breaking any one of the 4 necessary conditions prevents deadlock.",
  });

  toggleLab("civil", "Statically determinate truss: Maxwell’s rule", "ug", {
    prompt: "Select the 3 triangle trusses that stay rigid without wobbling (m + 3 = 2j)!",
    hint: "Triangles are inherently rigid! An unbraced square parallelogram collapses sideways under wind.",
    items: [
      { label: "🔺 3-bar Triangle", sub: "j=3, m=3 → 3+3 = 2(3)" },
      { label: "⧍ Braced Square (5 bars)", sub: "j=4, m=5 → 5+3 = 2(4)" },
      { label: "⬜ Unbraced Square (4 bars)", sub: "j=4, m=4 < 5 (Wobbles!)" },
      { label: "🌉 Warren Bridge Truss", sub: "Chain of rigid triangles" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && !s[2] && s[3],
      status: s[2] ? "Unbraced square collapses into a parallelogram!" : `${[s[0], s[1], s[3]].filter(Boolean).length}/3 rigid trusses`,
      win: "All rigid trusses selected! Maxwell’s rule m + r = 2j governs 2D pin-jointed determinacy.",
    }),
    solution: "Select Triangle, Braced Square, and Warren Bridge Truss (leave Unbraced Square OFF).\nDiagonal bracing converts unstable 4-bar mechanisms into statically determinate trusses.",
  });

  toggleLab("physical", "Conservation laws & Noether symmetries", "ms", {
    prompt: "Select the 3 quantities ALWAYS conserved in an isolated mechanical collision!",
    hint: "Noether’s theorem: time shift → Energy, space shift → Momentum, rotation → Angular Momentum. Velocity itself changes!",
    items: [
      { label: "Total Energy", sub: "Time-translation symmetry" },
      { label: "Linear Momentum", sub: "Space-translation symmetry" },
      { label: "Angular Momentum", sub: "Rotational symmetry" },
      { label: "One Ball’s Speed", sub: "Transfers during impact!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "A single ball’s speed changes when it hits another!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 Noether invariants`,
      win: "Emmy Noether’s 1918 theorem links every continuous symmetry of the Lagrangian to a conservation law!",
    }),
    solution: "Select Total Energy, Linear Momentum, and Angular Momentum.\nNoether’s theorem is a cornerstone of classical mechanics, relativity, and quantum field theory.",
  });

  toggleLab("electricity", "Maxwell’s 4 equations: build a light wave", "ug", {
    prompt: "Turn ON the TWO induction laws that make electric & magnetic fields bootstrap each other into light!",
    hint: "Changing B creates E (Faraday), and changing E creates B (Ampère-Maxwell displacement current)!",
    items: [
      { label: "Faraday’s Law", sub: "∇×E = −∂B/∂t" },
      { label: "Ampère-Maxwell Law", sub: "∇×B = μ₀ε₀ ∂E/∂t" },
      { label: "Static Ohm’s Law", sub: "Needs copper wire, not vacuum" },
      { label: "DC Battery Only", sub: "Constant field doesn’t radiate" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && !s[2] && !s[3],
      status: s[0] && s[1] && !s[2] && !s[3] ? "⚡ E↔B self-propagating wave at c = 1/√(μ₀ε₀)!" : "Pick the two curl laws coupling ∂B/∂t and ∂E/∂t",
      win: "Electromagnetic wave unlocked! Maxwell computed c = 1/√(μ₀ε₀) ≈ 3×10⁸ m/s and realized light IS an EM wave.",
    }),
    solution: "Select Faraday’s Law and Ampère-Maxwell Law.\nTaking the curl of Faraday and substituting Ampère-Maxwell yields the 3D wave equation ∇²E = μ₀ε₀ ∂²E/∂t².",
  });

  toggleLab("web", "Web security: block XSS & CSRF attacks", "ug", {
    prompt: "Enable the 3 browser security defenses that block script injection (XSS) and forged requests (CSRF)!",
    hint: "Use CSP, HttpOnly+SameSite cookies, and textContent escaping — NEVER innerHTML on raw user input!",
    items: [
      { label: "Content-Security-Policy", sub: "Blocks inline untrusted scripts" },
      { label: "HttpOnly + SameSite", sub: "Protects session cookies" },
      { label: "textContent / Escaping", sub: "Treats input as data, not code" },
      { label: "Raw innerHTML(user)", sub: "Executes attacker <script>!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "🚨 XSS vulnerability! Raw innerHTML executes attacker code." : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 web defenses active`,
      win: "Defense-in-depth secured! Separating code from untrusted data stops XSS & CSRF cold.",
    }),
    solution: "Enable CSP, HttpOnly+SameSite, and textContent/Escaping (disable Raw innerHTML).\nSame-Origin Policy + CSP + SameSite form the modern browser security boundary.",
  });

  toggleLab("backend", "ACID database transaction guarantees", "ug", {
    prompt: "Enable the 3 mechanisms that guarantee an atomic, durable bank transfer even if power fails!",
    hint: "Use Write-Ahead Logging (WAL), Locking/MVCC isolation, and Atomic Commit — NOT skipping fsync!",
    items: [
      { label: "Write-Ahead Log (WAL)", sub: "Record before modifying pages" },
      { label: "MVCC / Locks", sub: "Isolate concurrent transfers" },
      { label: "fsync Commit Record", sub: "Survives sudden power loss" },
      { label: "RAM-Only No Flush", sub: "Loses committed money on crash!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Durability broken! Crash wipes committed balances." : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 ACID engines active`,
      win: "Full ACID protection! ARIES recovery replays WAL redo logs and rolls back uncommitted undo records.",
    }),
    solution: "Enable WAL, MVCC/Locks, and fsync Commit Record.\nARIES (Mohan et al.) enforces Atomicity & Durability via Analysis, Redo, and Undo passes.",
  });

  toggleLab("linux", "Container isolation: Linux namespaces & cgroups", "ms", {
    prompt: "Switch ON the 3 Linux kernel primitives that build a lightweight container (like Docker)!",
    hint: "Containers aren’t magic VMs — they combine namespaces (PID/mount/net), cgroups (CPU/RAM caps), and seccomp!",
    items: [
      { label: "PID / Mount Namespaces", sub: "Isolated process & file view" },
      { label: "cgroups v2", sub: "Caps CPU & memory usage" },
      { label: "seccomp-bpf", sub: "Filters dangerous syscalls" },
      { label: "Dual BIOS Hardware", sub: "Not needed for OS containers!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Containers share the host Linux kernel!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 container primitives active`,
      win: "Container sandbox built! Namespaces isolate visibility while cgroups limit resources on one shared kernel.",
    }),
    solution: "Enable Namespaces, cgroups v2, and seccomp-bpf.\nContainers share the host kernel, achieving millisecond startup compared to full hardware hypervisors.",
  });

  toggleLab("terminals", "Punchcard Hollerith code: encode letter 'A'", "hs", {
    prompt: "Punch Zone row 12 + Digit row 1 to encode letter 'A' on an IBM 80-column punchcard!",
    hint: "IBM Hollerith encoding pairs Zone 12 with Digits 1–9 for letters A–I!",
    items: [
      { label: "Row 12 (Zone)", sub: "Letters A–I" },
      { label: "Row 11 (Zone)", sub: "Letters J–R" },
      { label: "Row 1 (Digit)", sub: "1st letter in zone" },
      { label: "Row 2 (Digit)", sub: "2nd letter in zone" },
    ],
    check: (s) => ({
      ok: s[0] && !s[1] && s[2] && !s[3],
      status: s[0] && s[2] && !s[1] && !s[3] ? "Punched: 12-1 = 'A'!" : "Punch exactly Zone 12 + Digit 1 for 'A'",
      win: "IBM 029 keypunch verified! 12-1='A', 12-2='B', ..., 11-1='J' — the direct ancestor of EBCDIC & ASCII!",
    }),
    solution: "Punch Row 12 and Row 1.\nHerman Hollerith’s 1890 census cards evolved into the 80-column IBM punchcard that fixed terminal width at 80 characters!",
  });

  toggleLab("geometry_lab", "Triangle congruence: spot the SSA trap!", "hs", {
    prompt: "Select the 3 rules that ALWAYS guarantee two triangles are congruent (skip the ambiguous SSA trap!)",
    hint: "SSS, SAS, and ASA lock a triangle uniquely. SSA can swing into TWO different triangles!",
    items: [
      { label: "SSS (3 Sides)", sub: "Rigid triangle" },
      { label: "SAS (Side-Angle-Side)", sub: "Included angle locks 3rd side" },
      { label: "ASA (Angle-Side-Angle)", sub: "Rays meet at 1 unique vertex" },
      { label: "SSA (Side-Side-Angle)", sub: "Swinging leg = 2 solutions!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Watch out! SSA is ambiguous (two non-congruent triangles possible)!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 valid congruence theorems`,
      win: "Exact Euclidean rigor! SSS, SAS, ASA (and AAS/HL) prove congruence; SSA fails except right-angle HL.",
    }),
    solution: "Select SSS, SAS, and ASA (leave SSA OFF).\nBy the Law of Sines, sin(B) = b sin(A)/a can yield both acute B and obtuse 180°−B.",
  });

  toggleLab("writing", "Toulmin essay fortress: make claims unshakeable", "ug", {
    prompt: "Attach the 3 core Toulmin pillars (Evidence, Warrant, Steelman Rebuttal) — skip Ad Hominem attacks!",
    hint: "Great essays link Evidence to Claim via a Warrant and address the strongest counterargument fairly.",
    items: [
      { label: "Empirical Evidence", sub: "Verifiable observations/data" },
      { label: "Explicit Warrant", sub: "Why evidence proves claim" },
      { label: "Steelman Rebuttal", sub: "Answers strongest objection" },
      { label: "Name-Calling", sub: "Ad hominem fallacy!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Ad hominem attacks the speaker instead of the argument!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 Toulmin pillars`,
      win: "Publication-grade argument architecture! Stephen Toulmin’s model turns opinions into defensible reasoning.",
    }),
    solution: "Select Empirical Evidence, Explicit Warrant, and Steelman Rebuttal.\nToulmin (1958): Data + Warrant (+ Backing) → Qualifier + Claim, unless Rebuttal.",
  });

  toggleLab("music_theory", "Build a C Major 7th chord (with live audio!)", "hs", {
    prompt: "Light up the 4 notes of Cmaj7 (C – E – G – B) and hear the lush jazz harmony!",
    hint: "Cmaj7 stacks Root (C), Major 3rd (E), Perfect 5th (G), and Major 7th (B)!",
    items: [
      { label: "C (Root)", sub: "261.6 Hz" },
      { label: "D (2nd)", sub: "293.7 Hz" },
      { label: "E (Maj 3rd)", sub: "329.6 Hz" },
      { label: "G (Perf 5th)", sub: "392.0 Hz" },
      { label: "B (Maj 7th)", sub: "493.9 Hz" },
    ],
    audio: (s) => {
      const f = [261.63, 293.66, 329.63, 392.0, 493.88];
      const active = f.filter((_, i) => s[i]);
      if (active.length) window.BabySynth.playChord(active, 0.5);
    },
    check: (s) => ({
      ok: s[0] && !s[1] && s[2] && s[3] && s[4],
      status: s[0] && !s[1] && s[2] && s[3] && s[4] ? "🎵 Cmaj7 (C–E–G–B)!" : "Toggle the 4 chord tones of Cmaj7",
      win: "Cmaj7 built! Notice E–G–B inside Cmaj7 forms an E minor triad stacked on C.",
    }),
    solution: "Select C, E, G, and B (leave D off).\nPitch-class set [0, 4, 7, 11] (Forte 4-20) has major 3rd + perfect 5th + major 7th.",
  });

  toggleLab("biology", "Eukaryotic plant cell: pick plant-unique parts", "7-12", {
    prompt: "Turn ON the 3 structures that plant cells have (which animal cells lack)!",
    hint: "Plants make food from sunlight, stand rigid with cellulose walls, and store water in a giant vacuole!",
    items: [
      { label: "Chloroplast", sub: "Sunlight → glucose" },
      { label: "Cellulose Cell Wall", sub: "Rigid outer box" },
      { label: "Central Vacuole", sub: "Turgor water pressure" },
      { label: "Mitochondria", sub: "Both plants AND animals have it!" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "Wait — plants AND animals both use mitochondria for ATP!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 plant-unique organelles`,
      win: "Botanical cell mastery! Chloroplasts + cellulose walls + large central vacuole define plant cells.",
    }),
    solution: "Select Chloroplast, Cellulose Cell Wall, and Central Vacuole.\nEndosymbiotic theory: both mitochondria and chloroplasts evolved from engulfed ancestral bacteria.",
  });

  toggleLab("medicine", "Cardiac cycle: systole ejection valves", "ug", {
    prompt: "During ventricular SYSTOLE (heart squeezing blood OUT), which 2 valves must be OPEN?",
    hint: "Semilunar valves (Aortic & Pulmonary) open to let blood out; AV valves (Mitral & Tricuspid) slam shut ('Lub' S1)!",
    items: [
      { label: "Aortic Valve", sub: "Left ventricle → Body" },
      { label: "Pulmonary Valve", sub: "Right ventricle → Lungs" },
      { label: "Mitral Valve", sub: "Left atrium → Ventricle" },
      { label: "Tricuspid Valve", sub: "Right atrium → Ventricle" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && !s[2] && !s[3],
      status: s[2] || s[3] ? "Backflow! AV valves must stay CLOSED during systole!" : `${[s[0], s[1]].filter(Boolean).length}/2 ejection valves open`,
      win: "Exact Wiggers cycle! AV closure makes S1 ('Lub'); semilunar closure at diastole start makes S2 ('Dub').",
    }),
    solution: "Open Aortic Valve and Pulmonary Valve (keep Mitral & Tricuspid CLOSED).\nWiggers diagram: ventricular pressure > aortic pressure (80 mmHg) opens the aortic valve for ejection.",
  });

  toggleLab("law", "Formation of a binding contract: 3 elements", "ug", {
    prompt: "Toggle ON the 3 essential elements that turn a casual promise into a legally enforceable contract!",
    hint: "Common law requires Offer, Acceptance, and Consideration (bargained-for exchange) — NOT a one-sided gift!",
    items: [
      { label: "Offer", sub: "Clear terms proposed" },
      { label: "Acceptance", sub: "Mirror-image agreement" },
      { label: "Consideration", sub: "Value exchanged both ways" },
      { label: "Gratuitous Gift", sub: "One-sided promise (no exchange)" },
    ],
    check: (s) => ({
      ok: s[0] && s[1] && s[2] && !s[3],
      status: s[3] ? "A bare gift promise lacks consideration!" : `${[s[0], s[1], s[2]].filter(Boolean).length}/3 contract elements`,
      win: "Binding contract formed! Restatement (Second) of Contracts: Offer + Acceptance + Consideration.",
    }),
    solution: "Select Offer, Acceptance, and Consideration.\nWithout bargained-for consideration (or promissory estoppel reliance), a gratuitous promise is generally unenforceable.",
  });

  // =========================================================================
  // PART 3: 144 DEEP STRUCTURED K-12 -> HS -> UG -> MS -> PhD CONCEPT BUILDERS
  // (6 deep chapters per subject × 24 subjects = 144 chapters!)
  // =========================================================================
  const deepChains = [
    // 1. computers
    ["computers", "Branch prediction & speculative rollback", "ug", "🔮", "How a fast CPU guesses an if-branch and recovers if wrong:", ["Predict branch taken", "Execute speculatively", "Check real condition", "Flush pipeline if mispredicted"], "Modern CPUs achieve >95% branch prediction accuracy; mispredictions flush uncommitted reorder-buffer entries."],
    ["computers", "Cache coherence (MESI protocol)", "ms", "🧩", "Keep two CPU cores seeing the same memory value:", ["Core A reads line (Shared)", "Core A broadcasts Invalidate", "Core A writes (Modified)", "Core B requests fresh line"], "MESI states (Modified, Exclusive, Shared, Invalid) maintain single-writer/multiple-reader cache coherence."],
    ["computers", "SIMD vector lanes: 1 instruction, 8 pixels", "ug", "⚡", "Brighten 8 pixels at once in a single SIMD register:", ["Pack 8 bytes into vector register", "Run single VADD instruction", "Compute all 8 lanes in parallel", "Store vector back to RAM"], "Flynn’s SIMD (AVX/NEON) amortizes fetch/decode energy across wide data-parallel vector ALUs."],
    ["computers", "Out-of-order register renaming", "ms", "🏷️", "Prevent a false name clash (WAR/WAW) between two instructions:", ["Decode architectural register R1", "Map to fresh physical register P42", "Run both ops in parallel", "Commit in original program order"], "Tomasulo’s algorithm + Reorder Buffer (ROB) expose instruction-level parallelism while preserving precise exceptions."],
    ["computers", "Memory hierarchy: L1 to SSD latency gap", "hs", "📶", "Follow a CPU request from fastest to slowest memory tier:", ["Check L1 cache (~1 ns)", "Check L2/L3 cache (~10 ns)", "Fetch from DRAM (~80 ns)", "Page in from NVMe SSD (~50 µs)"], "Temporal and spatial locality make a small fast cache behave almost like huge fast memory."],
    ["computers", "Spectre side-channel timing leak", "phd", "🕵️", "How speculative execution can accidentally leave cache footprints:", ["Speculate past bounds check", "Load secret-indexed cache line", "Rollback architectural state", "Measure cache hit timing"], "Transient execution attacks exploit microarchitectural cache state not cleared on pipeline squashes."],

    // 2. internet
    ["internet", "DNS recursive resolution from root to IP", "hs", "🗺️", "Trace how 'example.com' becomes an IP address:", ["Ask recursive resolver", "Query Root (.) for .com NS", "Query .com TLD for domain NS", "Receive A/AAAA IP record"], "DNS is a globally distributed, cached hierarchical namespace mapping human names to IP addresses."],
    ["internet", "BGP inter-domain routing across ASes", "ug", "🌐", "How autonomous networks advertise internet paths:", ["Announce IP prefix & AS-PATH", "Apply local policy preference", "Detect loops in AS-PATH", "Install best prefix in FIB"], "BGP-4 is a policy-driven path-vector protocol connecting ~75,000 Autonomous Systems worldwide."],
    ["internet", "QUIC & HTTP/3: zero head-of-line blocking", "ms", "🚀", "How QUIC fixes TCP’s single-stream stall over UDP:", ["Encrypt transport headers via TLS 1.3", "Multiplex independent streams", "Drop packet in Stream 1 only", "Stream 2 keeps delivering smoothly"], "RFC 9000 runs multiplexed congestion-controlled streams over UDP with 0-RTT/1-RTT connection migration."],
    ["internet", "CDN anycast & edge caching", "ug", "📡", "Deliver a video from 20 km away instead of 10,000 km:", ["BGP Anycast routes to nearest PoP", "Check edge cache for video chunk", "Fetch origin only on cache miss", "Stream low-latency bytes to user"], "Anycast + tiered edge caching slash RTT and shield origin servers from flash-crowd load."],
    ["internet", "ARP & Ethernet switching on a LAN", "hs", "🔌", "How a frame finds its neighbor’s MAC address on Wi-Fi/Ethernet:", ["Broadcast ARP Who-has IP?", "Target replies with MAC address", "Switch learns MAC-to-port map", "Forward unicast frame directly"], "Layer 2 switches forward by MAC table; Layer 3 routers forward across subnets by longest-prefix IP match."],
    ["internet", "BBR congestion control: bottleneck probing", "phd", "🌊", "Estimate real pipe bandwidth and min RTT without filling queues:", ["Probe higher pacing rate", "Measure max delivery bandwidth", "Drain queue to find min RTT", "Pace packets at BtlBw × RTprop"], "Kleinrock’s optimal operating point maximizes throughput while keeping bottleneck queues near zero."],

    // 3. algorithms
    ["algorithms", "Dijkstra’s shortest paths (non-negative weights)", "ug", "🧭", "Find the shortest road from Start to every town:", ["Set dist[Start]=0, others=∞", "Pop closest unvisited town u", "Relax every edge u → v", "Lock u as permanently optimal"], "With a binary heap, Dijkstra runs in O((V+E) log V); fails with negative edges (use Bellman-Ford)."],
    ["algorithms", "Dynamic programming: memoize overlapping subproblems", "ug", "🧱", "Solve Fibonacci or Knapsack in polynomial time instead of exponential:", ["Spot optimal substructure", "Identify repeated subproblems", "Store answers in DP table", "Build bottom-up or memoize"], "DP trades O(states) memory to collapse exponential recursion trees into polynomial time."],
    ["algorithms", "Amortized analysis: dynamic array doubling", "ug", "📈", "Why appending n items to a resizing array averages O(1) each:", ["Append in O(1) until full", "Allocate 2× capacity array", "Copy existing elements once", "Amortize copy cost across next n adds"], "Potential method Φ = 2·size − capacity proves amortized cost ≤ 3 per push_back."],
    ["algorithms", "Max-Flow Min-Cut & Ford-Fulkerson residual graph", "ms", "🚰", "Push maximum water through pipes and prove no more can fit:", ["Find augmenting path in residual graph", "Push bottleneck flow Δ", "Add backward residual edge Δ", "Stop when S-T cut is saturated"], "Ford-Fulkerson theorem: maximum s-t flow value ALWAYS equals minimum s-t cut capacity."],
    ["algorithms", "Fast Fourier Transform (FFT): O(n log n) convolution", "ms", "🌀", "Multiply two degree-n polynomials faster than O(n²):", ["Evaluate at n roots of unity (FFT)", "Multiply pointwise in O(n)", "Interpolate via inverse FFT", "Recover exact product coefficients"], "Cooley-Tukey exploits ω² symmetry to split size-n DFT into two size-n/2 DFTs: T(n)=2T(n/2)+O(n)."],
    ["algorithms", "Randomized skip lists & Treaps", "phd", "🎲", "Stay O(log n) balanced without tricky rotation code:", ["Flip coin for random node height", "Search from top express lane down", "Drop a level when next key > target", "Insert and wire pointers per level"], "Randomization yields O(log n) expected height with high probability independent of input order."],

    // 4. distributed
    ["distributed", "Chandy-Lamport consistent global snapshot", "ms", "📸", "Photograph a moving distributed system without freezing it:", ["Record local node state", "Send marker on all outgoing channels", "Log incoming messages until marker arrives", "Assemble consistent global cut"], "Captures a causally consistent cut (no effect recorded without its cause) over FIFO channels."],
    ["distributed", "Two-Phase Commit (2PC) atomic coordination", "ug", "🤝", "Make two bank shards commit together or both abort:", ["Coordinator sends Prepare", "Shards log & vote Yes/No", "Coordinator logs global Commit", "Shards apply & release locks"], "2PC guarantees atomicity across shards but blocks if the coordinator crashes after Prepare."],
    ["distributed", "CRDTs: conflict-free replicated merge", "ms", "🔀", "Let two offline tablets edit and merge cleanly without locks:", ["Represent state as a join-semilattice", "Apply local commutative updates", "Exchange states on reconnect", "Merge via idempotent LUB (⊔)"], "Strong Eventual Consistency: any two replicas receiving the same updates converge identically."],
    ["distributed", "Consistent hashing with virtual nodes", "ug", "💍", "Add a new cache server without reshuffling 90% of keys:", ["Hash servers & keys onto 360° ring", "Assign key to next clockwise server", "Add virtual nodes for even balance", "Move only ~1/N keys on resize"], "Consistent hashing (Karger et al.) minimizes key migration to O(K/N) during cluster scaling."],
    ["distributed", "Byzantine Fault Tolerance (PBFT 3f+1)", "phd", "🛡️", "Reach consensus even when f nodes lie maliciously:", ["Need N ≥ 3f+1 total replicas", "Leader broadcasts Pre-Prepare", "Replicas exchange 2f+1 Prepares", "Commit after 2f+1 Commit quorums"], "Lamport-Shostak-Pease proved 3f+1 nodes are necessary and sufficient for asynchronous BFT safety."],
    ["distributed", "Google Spanner TrueTime & external consistency", "phd", "⏱️", "Order global transactions using bounded atomic+GPS clock error:", ["Read TrueTime interval [earliest, latest]", "Pick commit timestamp s = latest", "Commit-wait until earliest > s", "Guarantee real-time linearizability"], "Bounding clock uncertainty ε lets Spanner provide lock-free snapshot reads globally."],

    // 5. learning
    ["learning", "Backpropagation: reverse-mode autodiff", "ug", "🔄", "Teach every weight in a deep network how to fix an error:", ["Run forward pass & cache activations", "Compute output loss gradient ∂L/∂ŷ", "Apply chain rule backward layer by layer", "Step weights opposite gradient (−η∇L)"], "Reverse-mode automatic differentiation computes all parameter gradients in one backward sweep."],
    ["learning", "Transformer self-attention mechanism", "ms", "🔦", "Let every word in a sentence look directly at relevant words:", ["Project tokens into Q, K, V vectors", "Score similarity QKᵀ / √d_k", "Apply Softmax attention weights", "Mix Value vectors into rich context"], "Vaswani et al. (2017): Attention(Q,K,V) = softmax(QKᵀ/√d_k)V replaces sequential recurrence with O(1) path length."],
    ["learning", "Bias-variance decomposition of test error", "ug", "🎯", "Understand why too-simple and too-complex models both fail:", ["Underfitting = high bias (misses pattern)", "Overfitting = high variance (fits noise)", "Cross-validate to tune capacity", "Minimize Bias² + Variance + Noise"], "E[(y − f̂)²] = Bias[f̂]² + Var[f̂] + σ² guides model selection across all statistical learning."],
    ["learning", "Reinforcement learning: Bellman Q-update", "ms", "🕹️", "Learn long-term winning moves from delayed rewards:", ["Observe state s and pick action a", "Receive reward r and next state s′", "Compute TD target r + γ max Q(s′,a′)", "Update Q(s,a) toward TD target"], "Bellman optimality equation Q*(s,a) = E[r + γ max_{a′} Q*(s′,a′)] underpins Q-learning & DQN."],
    ["learning", "Diffusion models: denoising score matching", "phd", "🌫️", "Generate crisp images by reversing gradual Gaussian noise:", ["Forward process adds noise over T steps", "Train U-Net/DiT to predict added noise ε", "Start from pure random static z_T", "Iteratively denoise z_T → clean image x₀"], "Score-based generative models approximate ∇_x log p_t(x) to invert a stochastic differential equation."],
    ["learning", "PAC learning & VC dimension bounds", "phd", "📐", "How many examples guarantee a learned rule generalizes?", ["Measure hypothesis class VC dimension d", "Pick target error ε and confidence 1−δ", "Collect m = O((d + log 1/δ)/ε) samples", "Low training error implies low test error"], "Valiant’s PAC framework + Vapnik-Chervonenkis theory formalize sample complexity of learning."],

    // 6. computation
    ["computation", "DFA vs NFA & subset construction", "ug", "🤖", "Convert a nondeterministic guessing machine into a deterministic one:", ["Track set of all reachable NFA states", "Each subset becomes 1 DFA state", "Compute transitions on each symbol", "Accept if subset hits any accept state"], "Rabin-Scott powerset construction proves NFAs and DFAs recognize the exact same Regular Languages."],
    ["computation", "Pumping Lemma: prove a language isn’t regular", "ug", "🎈", "Show {0ⁿ1ⁿ} cannot be recognized by any finite-memory DFA:", ["Assume a DFA with p states exists", "Feed string 0ᵖ1ᵖ (pigeonhole loop in 0s)", "Pump the repeated loop y twice (xy²z)", "More 0s than 1s → Contradiction!"], "Finite automata cannot count unboundedly; {0ⁿ1ⁿ} requires a stack (Context-Free Grammar)."],
    ["computation", "Turing’s Halting Problem diagonalization", "ug", "♾️", "Prove no program H(P, x) can decide if every program halts:", ["Assume Halting decider H(P,x) exists", "Build paradox D(P): loop if H(P,P)=halts", "Run D on its own source code D(D)", "Halts iff it loops → Contradiction!"], "Turing (1936) diagonalization proves undecidable problems exist beyond any algorithm."],
    ["computation", "NP-completeness & polynomial reductions", "ms", "🔗", "Show a new puzzle B is at least as hard as 3-SAT:", ["Show B ∈ NP (fast solution checker)", "Build poly-time transform 3-SAT ≤_p B", "Preserve Yes↔Yes and No↔No instances", "Conclude B is NP-complete!"], "If ANY NP-complete problem has a polynomial algorithm, then P = NP."],
    ["computation", "Gödel’s First Incompleteness Theorem", "phd", "📜", "Why no consistent formal arithmetic can prove every true statement:", ["Encode formulas & proofs as Gödel numbers", "Construct G saying 'G is not provable'", "If G is provable → system is inconsistent", "Therefore G is true yet unprovable!"], "Gödel (1931) proved truth outruns syntactic provability in any consistent recursive system extending PA."],
    ["computation", "Interactive proofs & IP = PSPACE", "phd", "🧙", "How a tiny verifier checks a giant claim via random challenges:", ["Prover sends polynomial commitment", "Verifier flips secret random coins", "Prover answers sum-check rounds", "Cheating prover fails with high prob"], "Shamir (1992) proved interactive proofs with randomness verify every PSPACE problem."],

    // 7. vision
    ["vision", "Canny edge detection pipeline", "ug", "✏️", "Turn a noisy photo into razor-thin clean object outlines:", ["Gaussian blur to calm pixel noise", "Compute Sobel x/y gradient magnitude", "Non-maximum suppression thins edges", "Hysteresis links strong & weak edges"], "Canny’s optimal edge detector maximizes SNR and localization with single-pixel ridge responses."],
    ["vision", "SIFT / ORB scale-invariant keypoints", "ug", "📍", "Match the same building across zoom, tilt, and brightness:", ["Build Gaussian scale-space pyramid", "Find Difference-of-Gaussians extrema", "Assign dominant gradient orientation", "Match local descriptors via RANSAC"], "Scale-space extrema + orientation normalization yield descriptors invariant to scale and rotation."],
    ["vision", "RANSAC: fit a line despite 40% outliers", "ms", "🧹", "Find the true horizon even when half the matches are bogus:", ["Sample minimal 2-point hypothesis", "Count inliers within distance ε", "Repeat N trials to hit clean sample", "Refit model on largest inlier set"], "Fischler & Bolles (1981): RANSAC resists gross outliers that ruin ordinary least squares."],
    ["vision", "Optical flow: brightness constancy equation", "ms", "🎥", "Measure how fast pixels move between two video frames:", ["Assume pixel brightness stays constant", "Compute spatial gradients I_x, I_y", "Compute time change I_t = I(t+1)−I(t)", "Solve Lucas-Kanade window for (u,v)"], "I_x·u + I_y·v + I_t = 0; combining neighboring pixels resolves the 1D aperture ambiguity."],
    ["vision", "Vision Transformers (ViT) patch tokenization", "phd", "🖼️", "Apply language-style self-attention directly to photographs:", ["Slice image into 16×16 patches", "Linearly embed each patch + position", "Run global Multi-Head Self-Attention", "Read [CLS] token for classification"], "ViT replaces local convolutional inductive bias with global receptive fields from layer 1."],
    ["vision", "NeRF & 3D Gaussian Splatting novel views", "phd", "🧊", "Synthesize brand-new camera angles from a handful of photos:", ["Cast camera rays through 3D scene", "Query density σ and view-dependent color", "Alpha-composite along each ray", "Optimize 3D Gaussians against photos"], "Differentiable volume rendering / splatting reconstructs photorealistic 3D radiance fields."],

    // 8. graphics
    ["graphics", "MVP matrix pipeline: 3D model to screen", "ug", "🎬", "Transform a 3D dragon vertex onto a 2D pixel grid:", ["Model matrix places dragon in world", "View matrix moves relative to camera", "Projection matrix adds perspective", "Viewport maps NDC [−1,1] to pixels"], "p_clip = P · V · M · p_local; perspective divide by w creates foreshortening."],
    ["graphics", "BVH acceleration: ray-trace millions of triangles", "ms", "🌲", "Skip 99.9% of triangles when shooting a ray into a scene:", ["Wrap triangles in bounding boxes (AABB)", "Split recursively by Surface Area Heuristic", "Test ray against parent AABB first", "Descend only hit subtrees (O(log N))"], "Bounding Volume Hierarchies cut ray-scene intersection from O(N) to O(log N)."],
    ["graphics", "Mipmapping & anisotropic texture filtering", "ug", "🏁", "Stop distant checkerboard floors from shimmering and moiré:", ["Precompute 1/2, 1/4, 1/8 mip pyramid", "Measure screen pixel footprint du/dx", "Pick matching mip level(s)", "Trilinearly blend without aliasing"], "Prefiltering textures satisfies Nyquist sampling before rasterization."],
    ["graphics", "Shadow mapping & PCF soft shadows", "ug", "🌒", "Know which pixels lie in shadow from a spotlight:", ["Render scene depth from light’s eye", "Transform camera pixel to light space", "Compare depth > shadow map (+ bias)", "Average neighbors (PCF) for soft penumbra"], "Depth-map comparison casts arbitrary shadows in O(1) per fragment; slope bias prevents shadow acne."],
    ["graphics", "Signed Distance Fields (SDF) & sphere tracing", "ms", "🔮", "Render smooth blobby CSG shapes with pure math formulas:", ["Evaluate exact distance d = SDF(p)", "Step ray forward safely by d", "Repeat until d < ε (surface hit!)", "Estimate normal via ∇SDF"], "Sphere tracing marches conservatively using Lipschitz-1 distance bounds; smooth-min blends organic shapes."],
    ["graphics", "Importance sampling & Multiple Importance Sampling", "phd", "🎲", "Eliminate Monte Carlo path-tracing fireflies and noise:", ["Sample light sources directly (NEE)", "Sample glossy BRDF lobe direction", "Weight both strategies via Veach MIS", "Unbiased convergence with low variance"], "Veach’s balance heuristic combines complementary PDFs without introducing bias."],

    // 9. logic
    ["logic", "De Morgan’s Laws: flip AND/OR through NOT", "hs", "🔁", "Push a NOT gate inside parentheses cleanly:", ["Start with ¬(A ∧ B)", "Negate each input: ¬A, ¬B", "Flip AND (∧) into OR (∨)", "Result: (¬A) ∨ (¬B) — identical truth table!"], "De Morgan duality lets every digital chip be built purely from NAND gates alone."],
    ["logic", "Karnaugh Map (K-map) circuit minimization", "ug", "🗺️", "Shrink a messy Boolean formula into the fewest hardware gates:", ["Arrange minterms in Gray-code grid", "Circle largest power-of-2 groups of 1s", "Drop variables that flip inside group", "OR the minimal prime implicants"], "Gray code guarantees adjacent K-map cells differ by 1 bit, directly simplifying X·Y + X·¬Y = X."],
    ["logic", "First-order quantifiers: ∀x∃y vs ∃y∀x", "ug", "🔍", "Why swapping 'For all' and 'There exists' changes meaning:", ["∀x ∃y Loves(x,y): everyone has someone", "Swap order → ∃y ∀x Loves(x,y)", "Now ONE person is loved by everyone!", "Order of quantifiers is NOT commutative"], "Skolemization makes existential dependence explicit: ∀x∃y P(x,y) ↔ ∃f∀x P(x, f(x))."],
    ["logic", "Lambda calculus β-reduction & Church numerals", "ms", "λ", "Compute numbers using ONLY anonymous functions!", ["Define 2 ≡ λf.λx. f(f(x))", "Apply function argument to body", "Substitute bound variable (β-reduce)", "Evaluate to normal form"], "Church-Turing thesis: untyped λ-calculus is Turing-complete with just abstraction and application."],
    ["logic", "Curry-Howard correspondence: proofs as programs", "phd", "🌉", "Discover that types ARE logical propositions and programs ARE proofs:", ["Proposition A → B ↔ Function type A -> B", "Conjunction A ∧ B ↔ Pair type (A, B)", "Modus ponens ↔ Function application", "Type-checked program = verified proof!"], "Dependent type theories (Coq, Lean, Agda) machine-verify mathematical proofs via Curry-Howard."],
    ["logic", "SMT solvers (DPLL(T) + theory lemmas)", "phd", "⚙️", "Verify software invariants mixing Booleans and arithmetic:", ["Abstract math atoms as Boolean vars", "Run CDCL SAT solver for assignment", "Ask linear-arithmetic solver if feasible", "Learn conflict clause & backtrack"], "SMT solvers (Z3, CVC5) power automated hardware verification, symbolic execution, and static analysis."],

    // 10. cad
    ["cad", "Parametric constraint sketching", "hs", "📐", "Make a bracket resize automatically without breaking holes:", ["Sketch rough 2D profile", "Add perpendicular & tangent constraints", "Link hole diameter to variable D", "Edit D → entire 3D part updates!"], "Parametric CAD solves nonlinear geometric constraint systems to preserve design intent."],
    ["cad", "Bézier & NURBS spline curves", "ug", "〰️", "Sculpt aerodynamic car hoods and airplane wings smoothly:", ["Place control polygon points P₀..P₃", "Evaluate De Casteljau / B-spline blend", "Adjust knot weights for exact circles", "Join patches with G² curvature continuity"], "NURBS unify exact conics and freeform surfaces via rational B-spline basis functions."],
    ["cad", "Finite Element Analysis (FEA) stress check", "ms", "🔥", "Predict where a bridge bracket will bend before cutting metal:", ["Subdivide 3D solid into tetrahedra mesh", "Apply fixed anchor & load forces F", "Solve stiffness system [K]{u} = {F}", "Inspect red von Mises stress hotspots"], "FEA discretizes continuum elasticity PDEs into sparse linear systems over finite elements."],
    ["cad", "Boolean CSG tree: Union, Subtract, Intersect", "hs", "🧱", "Carve a hollow mug from primitive cylinders:", ["Union outer cylinder + handle torus", "Position inner core cylinder", "Subtract inner core to hollow mug", "Fillet sharp lip for comfort"], "Constructive Solid Geometry represents complex parts as regularized Boolean trees over primitives."],
    ["cad", "Inverse kinematics for a 2-link robot arm", "ms", "🦾", "Compute elbow & shoulder angles so the gripper touches (x, y):", ["Measure distance r = √(x²+y²)", "Use Law of Cosines for elbow θ₂", "Solve shoulder offset θ₁", "Drive motors smoothly to target"], "Analytical/Jacobian IK maps Cartesian end-effector goals back to joint-space angles."],
    ["cad", "Topology optimization: grow bionic lightweight parts", "phd", "🦴", "Remove unloaded material so a bracket is 60% lighter yet just as stiff:", ["Start with full solid design block", "Run FEA to map strain energy density", "Erode low-stress voxels (SIMP method)", "Converge to bone-like optimal lattice"], "SIMP topology optimization minimizes compliance subject to volume fraction constraints."],

    // 11. os
    ["os", "System call & user-to-kernel mode switch", "ug", "🚪", "How an app safely asks Linux to read a file without touching hardware:", ["App invokes read() wrapper (Ring 3)", "Execute SYSCALL trap to Ring 0", "Kernel validates permissions & fd", "Copy bytes & SYSRET back to user"], "Hardware privilege rings enforce memory and I/O isolation between untrusted user processes and the kernel."],
    ["os", "Preemptive context switch & timer interrupt", "ug", "⏱️", "Give 100 apps the illusion of running simultaneously on 1 core:", ["Hardware timer fires IRQ", "Save CPU registers & PC to PCB", "Scheduler picks next runnable thread", "Restore next PCB & resume execution"], "Timer interrupts prevent infinite loops from monopolizing the CPU."],
    ["os", "Copy-on-Write (CoW) fork()", "ms", "📄", "Clone a 4 GB process in milliseconds without copying 4 GB:", ["Duplicate page tables only", "Mark shared frames read-only", "Trigger page fault only on first write", "Copy just that single 4 KB page"], "Lazy CoW lets Unix fork()+exec() spawn processes with minimal RAM and latency."],
    ["os", "Multi-level page tables & TLB shootdown", "ms", "🗂️", "Translate 64-bit virtual addresses without wasting gigabytes of tables:", ["Check hardware TLB cache first", "On miss, walk 4-level radix tree", "Allocate leaf tables only for used RAM", "Cache PTE in TLB for 1-cycle hits"], "Hierarchical x86-64/ARM64 page tables keep sparse virtual address spaces compact."],
    ["os", "Log-structured & B-tree filesystems (ext4/ZFS)", "ms", "💾", "Protect files from corruption when power cuts mid-save:", ["Write new data blocks out-of-place", "Record metadata intent in journal/CoW tree", "Atomically flip root superblock pointer", "Mount cleanly with zero fsck delay"], "Copy-on-write trees (ZFS/Btrfs) and journaling (ext4) preserve filesystem invariants across crashes."],
    ["os", "eBPF in-kernel safe bytecode verifier", "phd", "🐝", "Run custom high-speed observability code inside the kernel safely:", ["Compile C hook to eBPF bytecode", "Kernel verifier proves termination & bounds", "JIT-compile to native machine code", "Attach to tracepoint or XDP network hook"], "Static verification guarantees zero kernel panics or infinite loops without kernel-module risk."],

    // 12. civil
    ["civil", "Free-body diagram & static equilibrium", "hs", "⚖️", "Verify a bridge pier won’t slide, sink, or tip over:", ["Isolate structure & draw all loads", "Balance horizontal forces ∑F_x = 0", "Balance vertical forces ∑F_y = 0", "Balance turning moments ∑M = 0"], "Newton’s static equilibrium equations determine support reactions on every statically determinate structure."],
    ["civil", "Shear & bending moment diagrams", "ug", "📏", "Find the exact point along a bridge span where bending peaks:", ["Solve support reactions R_A, R_B", "Integrate load w(x) → Shear V(x)", "Integrate Shear V(x) → Moment M(x)", "Reinforce steel where |M(x)| is max"], "dV/dx = −w(x) and dM/dx = V(x): maximum bending moment occurs where shear crosses zero."],
    ["civil", "Reinforced concrete: steel + stone teamwork", "ug", "🏗️", "Why skyscrapers embed rebar inside concrete beams:", ["Concrete resists huge compression", "Concrete cracks easily under tension", "Place steel rebar in the bottom tension zone", "Composite beam handles full bending"], "Steel’s tensile ductility complements concrete’s compressive strength and matching thermal expansion."],
    ["civil", "Geotechnical bearing capacity & liquefaction", "ms", "⛰️", "Keep a tower standing safely on soft soil or during quakes:", ["Measure soil friction angle φ & cohesion c", "Spread column load across wide footing", "Drive deep piles to bedrock if weak", "Drain pore water to prevent liquefaction"], "Terzaghi effective stress σ′ = σ − u explains why rising pore water pressure during earthquakes liquefies sand."],
    ["civil", "Tuned mass damper against wind & quakes", "ms", "🏢", "Calm skyscraper sway (like Taipei 101’s giant golden pendulum):", ["Measure building natural frequency f₀", "Hang heavy steel pendulum tuned to f₀", "Pendulum swings out-of-phase with wind", "Hydraulic dampers dissipate sway energy"], "A tuned mass damper absorbs resonant kinetic energy and shifts structural modal peaks."],
    ["civil", "Hydrologic watershed & flood-routing model", "phd", "🌧️", "Predict river crest height hours after a mountain storm:", ["Measure rainfall hyetograph & soil absorption", "Convolve excess rain with unit hydrograph", "Route flood wave via Saint-Venant PDEs", "Size levees & detention basins for 100-yr storm"], "Open-channel unsteady flow balances continuity and momentum across watershed networks."],

    // 13. physical
    ["physical", "Lagrangian mechanics: principle of least action", "ug", "🎢", "Derive equations of motion from energy instead of messy force arrows:", ["Write kinetic T and potential V energy", "Form Lagrangian L = T − V", "Apply Euler-Lagrange d/dt(∂L/∂q̇) = ∂L/∂q", "Solve generalized coordinates cleanly"], "Hamilton’s principle δ∫L dt = 0 unifies mechanics, optics (Fermat), and quantum path integrals."],
    ["physical", "Doppler shift & cosmic redshift", "hs", "🚑", "Why a siren sounds higher approaching and lower moving away:", ["Moving source squeezes crests ahead", "Shorter wavelength → higher pitch/blue", "Stretched crests behind → lower pitch/red", "Galaxy redshift proves expanding cosmos"], "f_obs = f_s · (v ± v_o)/(v ∓ v_s); relativistic Doppler redshift measures Hubble expansion."],
    ["physical", "Quantum particle in a box: quantized energy", "ug", "📦", "Why trapped electrons can ONLY occupy discrete energy rungs:", ["Wavefunction ψ(x) must vanish at walls", "Fit integer half-waves n·(λ/2) = L", "Momentum p = nh/(2L) becomes discrete", "Energy E_n = n²h²/(8mL²) (never zero!)"], "Boundary conditions on Schrödinger’s equation quantize bound-state spectra and produce zero-point energy."],
    ["physical", "Statistical mechanics: Boltzmann & entropy S = k ln Ω", "ms", "🎲", "Why perfume spreads across a room and never gathers back:", ["Count microstates Ω for each macrostate", "Spread-out states vastly outnumber clumped", "Entropy S = k_B ln Ω climbs toward max", "Equilibrium maximizes Ω at given energy"], "Boltzmann distribution P_i ∝ e^(−E_i/k_BT) bridges microscopic atoms to macroscopic thermodynamics."],
    ["physical", "Navier-Stokes & Reynolds number turbulence", "ms", "🌪️", "Predict when smooth honey-like laminar flow flips to swirling chaos:", ["Compute inertia vs viscosity Re = ρvL/μ", "Low Re (<2300): smooth laminar layers", "High Re (>4000): chaotic turbulent eddies", "Streamline body to shrink wake drag"], "Navier-Stokes ρ(∂u/∂t + u·∇u) = −∇p + μ∇²u governs aerodynamics, weather, and blood flow."],
    ["physical", "General Relativity: spacetime curvature & orbits", "phd", "🌌", "Why planets orbit without invisible strings pulling them:", ["Mass-energy curves spacetime metric g_μν", "Einstein eq: G_μν = (8πG/c⁴) T_μν", "Free objects follow straightest geodesics", "Curved geodesics bend starlight & orbits"], "General Relativity predicts Mercury’s perihelion precession, GPS clock shifts, and gravitational waves."],

    // 14. electricity
    ["electricity", "MOSFET transistor: voltage-controlled switch", "hs", "🔌", "How a microscopic silicon gate turns 1s and 0s on and off:", ["Apply positive voltage to insulated Gate", "Electric field attracts electron channel", "Current flows from Drain to Source (ON)", "Drop Gate to 0V → channel pinches OFF"], "CMOS pairs complementary nMOS + pMOS transistors for near-zero static power."],
    ["electricity", "Op-Amp negative feedback golden rules", "ug", "🔺", "Build an exact 10× amplifier from an op-amp and two resistors:", ["Wire output back to inverting (−) input", "Golden rule 1: V_+ ≈ V_− (virtual short)", "Golden rule 2: zero current into inputs", "Gain set cleanly by resistor ratio R₂/R₁"], "High open-loop gain + negative feedback makes precision amplifiers insensitive to transistor drift."],
    ["electricity", "Three-phase AC power & rotating fields", "ug", "⚡", "Why electrical grids send 3 sine waves 120° apart:", ["Generate 3 waves shifted by 120°", "Vector sum of balanced phases equals zero", "Delivers constant smooth instantaneous power", "Spins induction motors with zero brushes"], "Nikola Tesla’s polyphase system cuts transmission copper and produces smooth magnetic torque."],
    ["electricity", "Bode plot & feedback control stability", "ms", "📊", "Keep a drone or amplifier from breaking into wild oscillation:", ["Sweep frequency ω and plot gain & phase", "Check phase margin where gain hits 0 dB", "Keep phase margin > 45° for damped response", "Add lead/PID compensator if unstable"], "Nyquist / Bode stability criteria prevent poles from crossing into the unstable right-half s-plane."],
    ["electricity", "Transmission lines & impedance matching", "ms", "📡", "Stop high-speed signals from echoing back along a cable:", ["High-frequency wire acts like distributed LC", "Characteristic impedance Z₀ = √(L/C)", "Match load R_L = Z₀ (reflection Γ = 0)", "Zero ringing and maximum power transfer"], "Telegrapher’s equations govern PCB traces, coaxial cables, and RF antennas whenever L > λ/10."],
    ["electricity", "Kalman filter: fuse noisy sensors optimally", "phd", "🛰️", "Track a rocket’s exact position using shaky GPS + gyroscope:", ["Predict next state & uncertainty covariance", "Compare prediction to noisy sensor reading", "Compute optimal Kalman gain K", "Update minimum-variance state estimate"], "For linear Gaussian systems, the Kalman filter is the provably optimal minimum-MSE recursive estimator."],

    // 15. web
    ["web", "Event loop: call stack, microtasks & paint", "ug", "🔁", "Trace why Promise.then runs BEFORE setTimeout(..., 0):", ["Run synchronous script on Call Stack", "Drain ALL Microtasks (Promises) next", "Render/Paint frame if vsync ready", "Run next Macrotask (setTimeout/click)"], "Understanding the browser event loop prevents UI freezes and subtle async ordering bugs."],
    ["web", "CSS specificity, cascade & layout containment", "hs", "🎨", "Predict which CSS rule wins when two styles target a button:", ["Check !important & cascade layers", "Compare ID > Class/Attr > Element score", "Break ties by later source order", "Isolate repaint cost with CSS contain"], "Knowing the cascade prevents `!important` wars and keeps large stylesheets maintainable."],
    ["web", "Service Worker offline-first caching (PWA)", "ug", "📶", "Make a web app open instantly even in airplane mode:", ["Register sw.js in browser background", "Precache shell assets on install event", "Intercept fetch() requests offline", "Serve cached response or stale-while-revalidate"], "Service Workers + Cache Storage + IndexedDB power resilient offline-first web applications."],
    ["web", "Accessibility tree, ARIA & keyboard focus", "ug", "♿", "Make every interactive canvas usable by screen readers & keyboards:", ["Use semantic buttons, headings, landmarks", "Expose live updates with role='status'", "Support Tab + Arrow keys + Escape in modals", "Maintain ≥4.5:1 color contrast & 44px targets"], "WCAG 2.2 AA accessibility improves usability for children, touch tablets, and assistive technology alike."],
    ["web", "Virtual DOM diffing vs fine-grained signals", "ms", "🌳", "Update just one changing counter without rebuilding the page:", ["Track reactive state dependencies", "Diff changed subtree or notify signal leaf", "Batch minimal DOM attribute mutations", "Avoid forced synchronous layout thrashing"], "Modern reactive architectures minimize O(N) DOM reconciliations to O(changed bindings)."],
    ["web", "WebAssembly (WASM) sandboxed near-native execution", "phd", "⚙️", "Run C++/Rust physics or OCR at near-native speed in a tab:", ["Compile C/Rust to compact WASM bytecode", "Stream-compile & verify linear memory bounds", "Pass typed array buffers across JS boundary", "Execute sandboxed SIMD math at native speed"], "WebAssembly provides a portable, memory-safe compilation target inside the browser sandbox."],

    // 16. backend
    ["backend", "REST idempotency & safe retry keys", "ug", "🔁", "Stop a flaky subway signal from charging a card twice:", ["Client generates unique Idempotency-Key", "Send POST /pay with key header", "Server stores key + result atomically", "Retry returns cached receipt — 1 charge!"], "Idempotency keys make non-idempotent POST mutations safe under at-least-once network retries."],
    ["backend", "Rate limiting: token bucket algorithm", "ug", "🚰", "Protect an API from traffic spikes while allowing short bursts:", ["Fill bucket steadily at rate r tokens/s", "Cap bucket at max burst size B", "Each request spends 1 token", "Return HTTP 429 when bucket is empty"], "Token buckets allow smooth bursts while bounding long-run average request rate."],
    ["backend", "CQRS & event sourcing log", "ms", "📚", "Separate fast read views from an append-only audit trail:", ["Append immutable domain events to log", "Project events into specialized read views", "Scale read replicas independently", "Replay log to rebuild or time-travel state"], "Event sourcing treats the log as source of truth, eliminating destructive state overwrites."],
    ["backend", "Zero-downtime blue-green & canary deploys", "ms", "🐤", "Ship new backend code to millions without dropping a request:", ["Stand up Green version beside live Blue", "Shift 5% canary traffic & watch error rate", "Auto-rollback immediately if latency spikes", "Promote 100% and drain old connections"], "Progressive delivery decouples deployment from release and bounds blast radius."],
    ["backend", "Sharding & consistent key partitioning", "ms", "🧩", "Split a 10-terabyte database across 32 machines cleanly:", ["Choose high-cardinality shard key", "Route queries via hash/range directory", "Avoid hot shards & cross-shard joins", "Rebalance chunks online as data grows"], "Horizontal sharding scales write throughput beyond single-node hardware limits."],
    ["backend", "Distributed tracing & OpenTelemetry spans", "phd", "🔭", "Find which of 20 microservices caused a 2-second p99 slowdown:", ["Generate root Trace-ID at API gateway", "Propagate traceparent header on RPCs", "Record timed parent→child spans", "Inspect critical-path flame graph"], "Context propagation + tail-based sampling expose p99 tail latency across microservice DAGs."],

    // 17. linux
    ["linux", "Unix pipes & stdout/stderr redirection", "hs", "🚰", "Chain tiny tools together to find the 5 most common words:", ["Read file via cat / input stream", "Pipe stdout (|) into sort & uniq -c", "Sort numerically & take head -n 5", "Keep stderr (2>) clean for diagnostics"], "Doug McIlroy’s Unix philosophy: compose single-purpose filters over universal text streams."],
    ["linux", "Inodes, hard links vs symbolic links", "ug", "🏷️", "Why deleting one filename doesn’t erase a file if a hard link exists:", ["File metadata & blocks live in an Inode", "Directory entries map names → Inode #", "Hard link increments Inode link count", "Blocks free only when links & open fds = 0"], "Separating directory names from inodes allows atomic file replacement and unlink-while-open."],
    ["linux", "Signals, process groups & graceful shutdown", "ug", "🚦", "Let a server finish active requests before exiting on SIGTERM:", ["Send SIGTERM (polite stop request)", "Signal handler sets shuttingDown flag", "Stop accepting new sockets & drain active", "Exit 0 cleanly (avoid brutal SIGKILL!)"], "SIGTERM allows clean cleanup; SIGKILL (9) terminates immediately at the kernel level."],
    ["linux", "epoll / io_uring event-driven I/O", "ms", "⚡", "Handle 100,000 simultaneous sockets on a single Linux server:", ["Register sockets once with epoll/io_uring", "Kernel wakes app ONLY for ready fds", "Avoid O(N) scanning of idle sockets", "Zero-copy submit/complete ring buffers"], "epoll (O(ready)) and io_uring ring queues solved the classic C10K/C10M scalability problem."],
    ["linux", "Linux boot chain: UEFI → kernel → systemd", "ug", "🥾", "Follow what happens in the 2 seconds after pressing Power:", ["UEFI firmware loads bootloader (GRUB)", "Bootloader decompresses Linux kernel + initramfs", "Kernel mounts root filesystem & spawns PID 1", "systemd starts network & login services"], "initramfs provides storage/encryption drivers needed before mounting the real root partition."],
    ["linux", "Kernel RCU (Read-Copy-Update) lock-free reads", "phd", "📖", "Let 64 CPU cores read a routing table simultaneously with ZERO locks:", ["Readers traverse pointer with zero locks", "Writer allocates & modifies private copy", "Atomically swap shared pointer to new copy", "Free old copy after grace period ends"], "RCU achieves near-zero read-side overhead for read-mostly Linux kernel data structures."],

    // 18. terminals
    ["terminals", "Teletype (TTY) & pseudo-terminals (PTY)", "ug", "⌨️", "Why modern terminal windows still pretend to be 1960s teletypes:", ["Terminal app opens PTY master/slave pair", "Kernel line discipline handles Ctrl-C & echo", "Shell reads stdin from PTY slave", "PTY master renders ANSI escape colors"], "POSIX PTYs preserve job control, raw/canonical line editing, and SSH remote terminal compatibility."],
    ["terminals", "ANSI VT100 escape sequences: cursor & color", "hs", "🎨", "Move the cursor and paint green text using pure byte streams:", ["Send ESC byte (0x1B) + '[' (CSI)", "Move cursor: ESC[5;10H (row 5, col 10)", "Set color: ESC[32m (green foreground)", "Reset attributes with ESC[0m"], "ECMA-48 / VT100 escape sequences enabled full-screen editors like vi and vim over serial wires."],
    ["terminals", "ASCII (7-bit) → UTF-8 backward compatibility", "ug", "🔤", "How UTF-8 encodes English, French, and 汉字 without breaking old ASCII tools:", ["0xxxxxxx = exact classic 7-bit ASCII", "Multi-byte start: 110xxxxx / 1110xxxx", "Continuation bytes always start 10xxxxxx", "Self-synchronizing & zero embedded NULs!"], "Ken Thompson & Rob Pike designed UTF-8 in 1992 to be ASCII-compatible, prefix-free, and self-syncing."],
    ["terminals", "Batch punchcards → time-sharing (CTSS/Multics)", "hs", "🗂️", "How programmers escaped waiting 24 hours for a card-deck printout:", ["1950s: submit punched deck to operator", "Wait hours for line-printer error listing", "1960s: connect 30 teletypes to 1 CPU", "Time-sharing gives instant interactive feedback!"], "CTSS and Multics birthed interactive shells, hierarchical filesystems, and directly inspired Unix."],
    ["terminals", "Screen buffers & curses diff rendering", "ms", "🖥️", "Update a terminal UI smoothly over a slow SSH connection:", ["Maintain virtual 2D character grid in RAM", "Compare new frame vs previous screen grid", "Emit minimal cursor-jump + changed chars", "Flush single coalesced write() syscall"], "ncurses/terminfo abstracts terminal capabilities and minimizes wire bytes via incremental diffs."],
    ["terminals", "Unicode grapheme clusters & bidi shaping", "phd", "🌍", "Why counting string.length breaks emojis like 👨‍👩‍👧‍👦 and accents:", ["Code points combine via ZWJ & accents", "Segment text into user-perceived graphemes", "Run UAX #9 BiDi for mixed RTL/LTR scripts", "Shape glyphs via HarfBuzz to terminal cells"], "Correct terminal & editor cursor movement operates on UAX #29 grapheme clusters, not UTF-16 code units."],

    // 19. geometry_lab
    ["geometry_lab", "Compass & straightedge: perpendicular bisector", "hs", "📐", "Split a segment AB into two exact halves with zero ruler marks:", ["Sweep circle centered at A (r > AB/2)", "Sweep identical-radius circle at B", "Mark the two arc intersections P and Q", "Connect P–Q: exact 90° midpoint!"], "Symmetry of congruent rhombi guarantees PQ ⊥ AB and AM = MB (Euclid Elements Book I, Prop. 10)."],
    ["geometry_lab", "Inscribed angle & Thales’ semicircle theorem", "hs", "⭕", "Why every triangle sitting on a circle’s diameter has a 90° corner:", ["Central angle on diameter = 180°", "Inscribed angle equals ½ central angle", "½ × 180° = exact 90° right angle!", "Holds at EVERY point on the semicircle"], "Inscribed angle theorem: ∠ACB = ½ ∠AOB for any chord AB and point C on the major arc."],
    ["geometry_lab", "Hyperbolic Poincaré disk: infinitely many parallels", "ug", "🌀", "Explore curved saddle geometry where Euclid’s 5th postulate fails:", ["Represent lines as arcs ⊥ to disk rim", "Pick point P outside hyperbolic line L", "Draw infinitely many arcs through P missing L", "Triangle angle sum drops strictly < 180°"], "Lobachevsky & Bolyai proved hyperbolic geometry is consistent; hyperbolic area equals angular defect π−∑α."],
    ["geometry_lab", "Projective geometry & cross-ratio invariance", "ug", "🛤️", "Why railroad tracks meet on the horizon while ratios survive:", ["Add points at infinity (horizon line)", "Parallel lines now meet cleanly at 1 point", "Lengths & angles distort under perspective", "Cross-ratio (AC·BD)/(AD·BC) stays invariant!"], "Projective duality makes points and lines interchangeable; underpins 3D camera calibration."],
    ["geometry_lab", "Parallel transport & holonomy on a sphere", "ms", "🧭", "Walk a compass arrow around Earth and watch it rotate 90°!", ["Start at North Pole pointing down 0° lon", "Slide straight to Equator without twisting", "Walk 90° east along Equator & back to Pole", "Arrow now points 90° rotated from start!"], "Gauss-Bonnet: holonomy rotation Δθ equals integrated Gaussian curvature ∬ K dA inside the loop."],
    ["geometry_lab", "Persistent homology: find shape in noisy dots", "phd", "🔵", "Discover hidden rings & holes in high-dimensional data clouds:", ["Grow radius-ε balls around every dot", "Connect overlapping balls into simplices", "Track birth & death of loops (Betti β₁)", "Long barcode bars reveal true topology!"], "Topological Data Analysis (Vietoris-Rips persistence) distinguishes robust geometric loops from noise."],

    // 20. writing
    ["writing", "Thesis engineering: from fact to arguable stakes", "hs", "🎯", "Transform a flat report topic into a compelling essay thesis:", ["Replace plain fact with a debatable claim", "Add the 'because' causal mechanism", "Name the 'so what?' stakes for readers", "Preview the road map without listing"], "A strong thesis makes a falsifiable claim that a thoughtful reader could reasonably contest."],
    ["writing", "Known-to-New cohesion chain across sentences", "ug", "🔗", "Make complex paragraphs glide effortlessly from start to finish:", ["Open sentence with familiar (Known) topic", "Deliver surprising (New) insight at end", "Start next sentence with that New idea", "Zero jarring topic jumps for the reader!"], "Joseph Williams’ cohesion principle places familiar context in topic position and emphasis in stress position."],
    ["writing", "Multi-source synthesis matrix (not book reports)", "ug", "🧩", "Weave 3 authors into ONE thematic conversation instead of 3 summaries:", ["Group sources by shared theme/question", "Compare where Author A & B disagree", "Explain why their methods diverged", "Stake your own synthesized position"], "Synthesis organizes by analytical claims rather than one paragraph per author."],
    ["writing", "Rhetorical calibration: Ethos, Pathos, Logos", "hs", "⚖️", "Balance credibility, human stakes, and evidence for your audience:", ["Establish fair-minded credibility (Ethos)", "Ground stakes in concrete human detail (Pathos)", "Anchor claim in verifiable data (Logos)", "Check tone fits the reader & occasion"], "Aristotle’s Rhetoric treats persuasion as the calibrated interplay of character, emotion, and reasoning."],
    ["writing", "Historiography & primary-source triangulation", "ms", "📜", "Test an old historical letter before trusting it as fact:", ["Verify author provenance & date", "Check what audience & bias shaped it", "Cross-check against 2 independent records", "Note whose voices are missing/silent"], "Historical craft distinguishes primary testimony from secondary interpretation and tests corroboration."],
    ["writing", "Peer-review defense: answer Reviewer 2 rigorously", "phd", "🛡️", "Respond to a tough scholarly critique without getting defensive:", ["Restate reviewer’s objection accurately", "Run robustness check or scope boundary", "Revise manuscript text transparently", "Explain why core contribution still holds"], "Constructive scholarly revision strengthens identification, falsifiability, and boundary conditions."],

    // 21. music_theory
    ["music_theory", "Circle of Fifths: unlock every key signature", "hs", "🎡", "Walk clockwise by fifths (C → G → D → A) to predict every sharp:", ["Start at C major (0 sharps)", "Jump up a 5th to G (+1 sharp: F♯)", "Jump up a 5th to D (+2 sharps: F♯, C♯)", "Go counterclockwise for flats (F, B♭, E♭)"], "Order of sharps F-C-G-D-A-E-B reverses order of flats B-E-A-D-G-C-F around the 12-pitch cycle."],
    ["music_theory", "Seven church modes: brighten or darken a scale", "hs", "🌈", "Shift one note of Major to discover Lydian & Mixolydian:", ["Start on Ionian (Major): 1-2-3-4-5-6-7", "Raise 4th (♯4) → dreamy Lydian!", "Lower 7th (♭7) → bluesy Mixolydian!", "Lower 3rd & 7th → soulful Dorian!"], "Rotating the diatonic step pattern W-W-H-W-W-W-H generates all 7 modal color palettes."],
    ["music_theory", "SATB four-part voice leading & avoiding parallels", "ug", "🎼", "Connect chords smoothly like Bach chorales:", ["Keep common tones in the same voice", "Move other voices by smallest step", "Resolve leading tone 7̂ up to 1̂", "Avoid parallel 5ths & octaves (independence!)"], "Contrary and oblique motion preserve the perceptual independence of four simultaneous voices."],
    ["music_theory", "Jazz ii–V–I & tritone substitution", "ms", "🎷", "Swap G7 for D♭7 smoothly because they share the EXACT tritone:", ["Play Dm7 → G7 → Cmaj7", "Spot G7’s guide-tone tritone (B and F)", "D♭7 shares the same B(C♭) and F!", "Resolve chromatically Dm7 → D♭7 → Cmaj7"], "Symmetric division of the octave (6 semitones) lets V7 and ♭II7 resolve identically to I."],
    ["music_theory", "Fugue architecture: subject, answer & stretto", "ug", "🎹", "Weave one catchy melody into a 3-voice polyphonic braid:", ["Voice 1 states Subject in tonic key", "Voice 2 enters with Answer a 5th higher", "Voice 1 weaves contrasting Countersubject", "Overlap entrances tightly in climax Stretto"], "Imitative counterpoint transforms a single motif via transposition, inversion, augmentation, and stretto."],
    ["music_theory", "Neo-Riemannian Tonnetz (P, L, R transforms)", "phd", "🕸️", "Glide smoothly between distant keys by moving just ONE semitone:", ["Start on C major triad (C–E–G)", "P (Parallel): move E→E♭ → C minor", "L (Leading-tone): move C→B → E minor", "R (Relative): move G→A → A minor"], "P, L, and R parsimonious voice-leading operations generate the dihedral group on 24 major/minor triads."],

    // 22. biology
    ["biology", "Photosynthesis: light reactions to Calvin cycle", "hs", "🌿", "Turn sunlight, water, and CO₂ into sugar and breathable oxygen:", ["Chlorophyll absorbs photons & splits H₂O", "Release O₂ and charge ATP + NADPH", "Rubisco fixes CO₂ in Calvin Cycle", "Assemble G3P → glucose plant food"], "6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂ powers nearly all terrestrial ecosystems."],
    ["biology", "Mitosis vs Meiosis: cloning vs diversity", "hs", "🧬", "Why body healing copies identically while gametes shuffle genes:", ["Meiosis pairs homologous chromosomes", "Crossing-over swaps DNA segments", "Two divisions halve chromosomes (2n → n)", "Fertilization restores unique 2n zygote"], "Independent assortment + homologous recombination generate vast heritable variation."],
    ["biology", "CRISPR-Cas9 programmable gene editing", "ug", "✂️", "Guide molecular scissors to one exact 20-letter DNA address:", ["Design guide RNA matching target gene", "Cas9 scans DNA for short PAM motif", "Unzip helix & cut both DNA strands", "Cell repairs via NHEJ or precision HDR"], "Bacterial adaptive immunity repurposed into programmable genome engineering (Doudna & Charpentier)."],
    ["biology", "Natural selection & genetic drift in evolution", "ug", "🦋", "How populations adapt across generations without a blueprint:", ["Heritable mutations create trait variety", "Environments favor higher-fitness traits", "Survivors pass beneficial alleles onward", "Small isolated groups also drift randomly"], "Evolutionary dynamics combine deterministic selection with stochastic Wright-Fisher drift."],
    ["biology", "Turing reaction-diffusion: leopard spots & zebra stripes", "ms", "🐆", "How two simple diffusing chemicals paint animal patterns:", ["Local Activator boosts itself & Inhibitor", "Inhibitor diffuses faster & shuts down edges", "Uniform skin becomes unstable to waves", "Self-organized spots or stripes emerge!"], "Alan Turing (1952) proved coupled reaction-diffusion PDEs spontaneously break symmetry into morphogenesis patterns."],
    ["biology", "AlphaFold & protein folding energy funnel", "phd", "🥨", "Fold a 1D amino-acid ribbon into a precise 3D molecular machine:", ["Read evolutionary MSA co-evolution pairs", "Predict pairwise 3D residue distances", "Minimize hydrophobic core free energy", "Output atomic 3D enzyme structure"], "Anfinsen’s dogma + deep equivariant attention solved the 50-year protein structure prediction grand challenge."],

    // 23. medicine
    ["medicine", "Adaptive immune system: vaccines & memory cells", "hs", "🛡️", "How a harmless practice drill trains your body against real germs:", ["Dendritic cell presents harmless antigen", "Helper T-cells activate matching B-cells", "B-cells produce high-affinity antibodies", "Memory cells stay ready for fast defense"], "Clonal selection + somatic hypermutation provide rapid, durable secondary immunity."],
    ["medicine", "Frank-Starling law of the heart", "ug", "❤️", "Why the heart automatically pumps harder when more blood returns:", ["More venous return stretches ventricle", "Optimal sarcomere actin-myosin overlap", "Stronger contraction boosts stroke volume", "Balances left & right heart output beat-by-beat"], "Intrinsic myocardial length-tension relationship matches cardiac output to venous return."],
    ["medicine", "Acid-base physiology: Henderson-Hasselbalch", "ms", "🧪", "How lungs (CO₂) and kidneys (HCO₃⁻) guard blood pH at 7.40:", ["Blood pH = 6.1 + log([HCO₃⁻] / 0.03·pCO₂)", "Fast breathing blows off acid CO₂ in minutes", "Kidneys reclaim/excrete HCO₃⁻ over days", "Anion gap narrows metabolic acidosis causes"], "Tight regulation of [H⁺] preserves enzyme conformation and membrane excitability."],
    ["medicine", "Randomized Controlled Trial (RCT) & blinding", "ug", "🔬", "Prove a new medicine truly works instead of placebo or luck:", ["Randomize patients to drug vs placebo", "Double-blind patients and doctors", "Analyze by Intention-to-Treat (ITT)", "Check confidence interval & effect size"], "Randomization balances measured and unmeasured confounders for unbiased causal inference."],
    ["medicine", "Antimicrobial resistance & stewardship", "ms", "🦠", "Why stopping antibiotics early or overusing them breeds superbugs:", ["Bacterial population holds rare resistant mutant", "Antibiotic wipes out susceptible competitors", "Surviving resistant bacteria multiply freely", "Targeted narrow therapy slows resistance"], "Darwinian selection inside patients demands exact dosing duration and diagnostic stewardship."],
    ["medicine", "Causal DAGs & collider bias in epidemiology", "phd", "🕸️", "Why conditioning on a hospital-only sample can create fake risk links:", ["Draw causal DAG of exposure → outcome", "Control confounders (common causes)", "NEVER adjust for a collider (common effect)", "Verify identifiability via Pearl’s backdoor criterion"], "Judea Pearl’s do-calculus prevents Berkson’s collider bias and immortal-time bias in clinical studies."],

    // 24. law
    ["law", "IRAC legal analysis: think like a lawyer", "hs", "⚖️", "Structure any legal memo cleanly in four steps:", ["Issue: spot the exact legal question", "Rule: state statute or binding precedent", "Application: weigh facts on BOTH sides", "Conclusion: give clear reasoned outcome"], "IRAC separates abstract rules from fact-specific analogical reasoning."],
    ["law", "Stare decisis: binding vs persuasive precedent", "ug", "📚", "Decide whether a prior court ruling MUST be followed:", ["Check court hierarchy (Supreme > Appeals > Trial)", "Distinguish binding holding from dicta", "Compare key facts to prior case", "Follow if on-point, or distinguish differences"], "Stare decisis balances predictability and equal treatment with incremental common-law adaptation."],
    ["law", "Constitutional checks & judicial review", "hs", "🏛️", "How three branches prevent any single official from holding total power:", ["Legislature drafts and passes statutes", "Executive enforces laws or vetoes bills", "Courts review laws against Constitution", "Each branch checks & balances the others"], "Marbury v. Madison (1803) anchored judicial review of legislative and executive action."],
    ["law", "Criminal mens rea & actus reus", "ug", "🔍", "Why most serious crimes require BOTH a guilty act AND a guilty mind:", ["Actus reus: voluntary prohibited act", "Mens rea: purposeful, knowing, reckless, negligent", "Causation: actual ('but-for') & proximate", "Prove every element beyond reasonable doubt"], "Model Penal Code culpability tiers scale punishment to moral blameworthiness."],
    ["law", "Coase Theorem & property vs liability rules", "ms", "🤝", "When neighbors bargain around pollution vs when courts must step in:", ["Zero transaction costs → bargaining reaches efficiency", "High transaction costs → initial rights matter!", "Property rule protects via injunction", "Liability rule prices harm via damages"], "Coase (1960) & Calabresi-Melamed (1972) anchor modern law-and-economics institutional design."],
    ["law", "Statutory interpretation: text, canon & purpose", "phd", "📖", "Resolve an ambiguous statute like a Supreme Court justice:", ["Read plain ordinary meaning in context", "Apply semantic canons (ejusdem generis)", "Check whole-act statutory structure", "Weigh legislative purpose & constitutional avoidance"], "Textualism, purposivism, and pragmatism offer competing frameworks for constraining judicial discretion."],
  ];

  for (const [subject, name, tier, icon, prompt, steps, formal] of deepChains) {
    chainLab(subject, name, tier, icon, prompt, steps, formal);
  }
})();
