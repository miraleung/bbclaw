/* Unit 7 (PhD): Verification, Stochastic Control, Sim2Real & Whole-Body Balance (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.RoboticsKit;
  const { clamp, fmt, playWin, wrapCtx, moveHandle, setReadout, ctrlRow, callout } = K;

  // 7.1: Separation Logic Heap Verification
  function mountSeparationLogicHeap(ctx) {
    const svg = ctx.svg("Separation logic disjoint heap cells", "0 0 640 400");
    ctx.stage.append(svg);

    let aliased = false;
    let xVal = 42;
    let yVal = 99;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 44, aliased ? "ALIAS VIOLATION: x = y (Same cell! P * Q is FALSE)" : "DISJOINT HEAP: x ↦ a * y ↦ b (Frame Rule Valid ✅)", {
        bg: aliased ? "var(--rob-coral-soft)" : "var(--rob-green-soft)",
        stroke: aliased ? "var(--rob-coral)" : "var(--rob-green)",
        color: aliased ? "var(--rob-coral-ink)" : "var(--rob-green-ink)",
      });

      // Pointers x, y (ptr y clickable to toggle aliasing)
      ctx.shape(layer, "rect", { x: 64, y: 108, width: 120, height: 64, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-sky)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 124, y: 146, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--rob-ink)", text: "ptr x" });

      const ptrYG = ctx.shape(layer, "g", { role: "button", tabindex: "0", "aria-label": "Toggle pointer y alias", style: "cursor:pointer" });
      const toggleAlias = () => {
        aliased = !aliased;
        ctx.sfx.pop();
        render();
      };
      ptrYG.addEventListener("click", toggleAlias);
      ptrYG.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleAlias(); } });
      ctx.shape(ptrYG, "rect", { x: 64, y: 234, width: 120, height: 64, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-amber)", "stroke-width": 2.4 });
      ctx.shape(ptrYG, "text", { x: 124, y: 268, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--rob-ink)", text: "ptr y" });
      ctx.shape(ptrYG, "text", { x: 124, y: 288, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--rob-muted)", text: "Tap to alias" });

      // Heap cells (clickable to mutate directly on stage!)
      const cellXG = ctx.shape(layer, "g", { role: "button", tabindex: "0", "aria-label": "Mutate heap cell 0x10", style: "cursor:pointer" });
      const mutX = () => {
        xVal++;
        if (aliased) ctx.status("Mutating [x] silently overwrote [y] too!", "warn");
        ctx.sfx.pop();
        render();
      };
      cellXG.addEventListener("click", mutX);
      cellXG.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mutX(); } });
      ctx.shape(cellXG, "rect", { x: 355, y: 102, width: 195, height: 76, rx: 16, fill: "var(--rob-card)", stroke: aliased ? "var(--rob-coral)" : "var(--rob-sky)", "stroke-width": 3 });
      ctx.shape(cellXG, "text", { x: 452, y: 132, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-muted)", text: "Heap 0x10 (tap +1)" });
      ctx.shape(cellXG, "text", { x: 452, y: 164, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--rob-ink)", text: String(xVal) });

      const cellYG = ctx.shape(layer, "g", { role: "button", tabindex: "0", "aria-label": "Mutate heap cell 0x20", style: "cursor:pointer" });
      const mutY = () => {
        if (aliased) {
          aliased = false;
        } else {
          yVal++;
        }
        ctx.sfx.pop();
        render();
      };
      cellYG.addEventListener("click", mutY);
      cellYG.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mutY(); } });
      ctx.shape(cellYG, "rect", { x: 355, y: 228, width: 195, height: 76, rx: 16, fill: "var(--rob-card)", stroke: "var(--rob-amber)", "stroke-width": 2.4, opacity: aliased ? 0.45 : 1 });
      ctx.shape(cellYG, "text", { x: 452, y: 258, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-muted)", text: aliased ? "Heap 0x20 (tap split)" : "Heap 0x20 (tap +1)" });
      ctx.shape(cellYG, "text", { x: 452, y: 290, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--rob-ink)", text: aliased ? "(unused)" : String(yVal) });

      ctx.shape(layer, "line", { x1: 184, y1: 140, x2: 355, y2: 140, stroke: "var(--rob-sky)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: 184, y1: 266, x2: 355, y2: aliased ? 152 : 266, stroke: aliased ? "var(--rob-coral)" : "var(--rob-amber)", "stroke-width": 3.5 });

      setReadout(ctx, [
        ["Separating *", aliased ? "UNSAT (Alias!)" : "SAT (Disjoint)"],
        ["[x] / [y]", `${xVal} / ${aliased ? xVal : yVal}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("[x] := [x] + 1", () => {
        xVal++;
        if (aliased) ctx.status("Mutating [x] silently overwrote [y] too!", "warn");
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Toggle Alias (x=y)", () => {
        aliased = !aliased;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 7.2: Byzantine PBFT 3f+1 Quorum
  function mountPbftByzantineQuorum(ctx) {
    const svg = ctx.svg("Byzantine PBFT 3f+1 quorum verifier", "0 0 640 400");
    ctx.stage.append(svg);

    const nodes = Array.from({ length: 4 }, (_, i) => {
      const a = -Math.PI / 4 + (i / 4) * Math.PI * 2;
      return { id: `R${i}`, x: 320 + Math.cos(a) * 145, y: 205 + Math.sin(a) * 115, byz: false, vote: "YES" };
    });

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-amber-soft)", stroke: "var(--rob-amber)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const f = nodes.filter((n) => n.byz).length;
      const safe = nodes.length >= 3 * f + 1;
      const yesVotes = nodes.filter((n) => (n.byz ? false : n.vote === "YES")).length;

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          ctx.shape(layer, "line", { x1: nodes[i].x, y1: nodes[i].y, x2: nodes[j].x, y2: nodes[j].y, stroke: "var(--rob-line-strong)", "stroke-width": 2 });
        }
      }

      nodes.forEach((n) => {
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          n.byz = !n.byz;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "circle", {
          cx: n.x,
          cy: n.y,
          r: 36,
          fill: n.byz ? "var(--rob-coral-soft)" : "var(--rob-green-soft)",
          stroke: n.byz ? "var(--rob-coral)" : "var(--rob-green)",
          "stroke-width": 3,
        });
        ctx.shape(g, "text", { x: n.x, y: n.y - 4, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--rob-ink)", text: `${n.byz ? "🎭 " : "✅ "}${n.id}` });
        ctx.shape(g, "text", { x: n.x, y: n.y + 15, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--rob-muted)", text: n.byz ? "Byzantine" : "Honest" });
      });

      callout(ctx, layer, 320, 38, "Tap any replica to toggle Honest ✅ vs Byzantine Traitor 🎭", { fontSize: 12 });
      callout(ctx, layer, 320, 360, safe ? `Safe! N=${nodes.length} ≥ 3(${f})+1 · Quorum 2f+1=${2 * f + 1} reached` : `UNSAFE! N=${nodes.length} < 3(${f})+1 (Equivocation possible!)`, {
        bg: safe ? "var(--rob-green-soft)" : "var(--rob-coral-soft)",
        stroke: safe ? "var(--rob-green)" : "var(--rob-coral)",
        color: safe ? "var(--rob-green-ink)" : "var(--rob-coral-ink)",
      });

      setReadout(ctx, [
        ["Replicas N / Faults f", `${nodes.length} / ${f}`],
        ["Bound 3f + 1", `${3 * f + 1} ${safe ? "✅" : "❌"}`],
        ["Honest Quorum", `${yesVotes} / ${nodes.length}`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("+ Add Replica", () => {
        if (nodes.length >= 7) return;
        const n = nodes.length + 1;
        nodes.push({ id: `R${n - 1}`, x: 320, y: 205, byz: false, vote: "YES" });
        nodes.forEach((nd, i) => {
          const a = -Math.PI / 2 + (i / nodes.length) * Math.PI * 2;
          nd.x = 320 + Math.cos(a) * 145;
          nd.y = 205 + Math.sin(a) * 115;
        });
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset 4 Nodes", () => {
        nodes.length = 4;
        nodes.forEach((nd, i) => {
          const a = -Math.PI / 4 + (i / 4) * Math.PI * 2;
          nd.x = 320 + Math.cos(a) * 145;
          nd.y = 205 + Math.sin(a) * 115;
          nd.byz = false;
        });
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 7.3: SMT / DPLL Conflict-Driven Clause Learning (CDCL)
  function mountSmtDpllCdcl(ctx) {
    const svg = ctx.svg("CDCL SAT solver implication graph and learned clause", "0 0 640 400");
    ctx.stage.append(svg);

    let step = 0;
    const STEPS = [
      { title: "Decision @1: x₁ = True", assign: "x₁=T", conflict: false, learned: "None yet" },
      { title: "Decision @2: x₂ = False → Unit Prop x₃ = True", assign: "x₁=T, x₂=F, x₃=T", conflict: false, learned: "None yet" },
      { title: "CONFLICT on (¬x₁ ∨ x₂ ∨ ¬x₃)!", assign: "x₁=T, x₂=F, x₃=T", conflict: true, learned: "Learn (¬x₁ ∨ x₂)" },
      { title: "Backjump @1 & Flip x₂ = True → SAT! ✅", assign: "x₁=T, x₂=T, x₃=T", conflict: false, learned: "(¬x₁ ∨ x₂) active" },
    ];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function render() {
      const s = STEPS[step];
      layer.replaceChildren();
      callout(ctx, layer, 320, 42, s.title, {
        bg: s.conflict ? "var(--rob-coral-soft)" : step === 3 ? "var(--rob-green-soft)" : "var(--rob-card)",
        stroke: s.conflict ? "var(--rob-coral)" : step === 3 ? "var(--rob-green)" : "var(--rob-sky)",
      });

      const nodes = [
        { lbl: "x₁=T @1", x: 130, y: 175, on: step >= 0, col: "var(--rob-sky)", targetStep: 0 },
        { lbl: step === 3 ? "x₂=T (Prop)" : "x₂=F @2", x: 310, y: 120, on: step >= 1, col: step === 3 ? "var(--rob-green)" : "var(--rob-amber)", targetStep: step === 2 ? 3 : 2 },
        { lbl: "x₃=T (Prop)", x: 310, y: 245, on: step >= 1, col: "var(--rob-violet)", targetStep: 1 },
        { lbl: s.conflict ? "⊥ CONFLICT" : step === 3 ? "SAT ✅" : "Check", x: 510, y: 175, on: step >= 2, col: s.conflict ? "var(--rob-coral)" : "var(--rob-green)", targetStep: (step + 1) % STEPS.length },
      ];

      if (step >= 1) {
        ctx.shape(layer, "line", { x1: 130, y1: 175, x2: 310, y2: 245, stroke: "var(--rob-line-strong)", "stroke-width": 2.5 });
      }
      if (step >= 2) {
        ctx.shape(layer, "line", { x1: 310, y1: 120, x2: 510, y2: 175, stroke: s.conflict ? "var(--rob-coral)" : "var(--rob-green)", "stroke-width": 2.8 });
        ctx.shape(layer, "line", { x1: 310, y1: 245, x2: 510, y2: 175, stroke: s.conflict ? "var(--rob-coral)" : "var(--rob-green)", "stroke-width": 2.8 });
      }

      nodes.forEach((n) => {
        const g = ctx.shape(layer, "g", { role: "button", tabindex: "0", "aria-label": `Select CDCL node ${n.lbl}`, style: "cursor:pointer" });
        const activate = () => {
          step = n.targetStep;
          if (step === 3) playWin(ctx);
          else ctx.sfx.pop();
          render();
        };
        g.addEventListener("click", activate);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); } });
        ctx.shape(g, "rect", {
          x: n.x - 66,
          y: n.y - 28,
          width: 132,
          height: 56,
          rx: 14,
          fill: "var(--rob-card)",
          stroke: n.col,
          "stroke-width": n.on ? 3 : 1.5,
          opacity: n.on ? 1 : 0.55,
        });
        ctx.shape(g, "text", { x: n.x, y: n.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rob-ink)", text: n.lbl });
      });

      callout(ctx, layer, 320, 342, `Learned Clause Database: ${s.learned}`, { fontSize: 13 });
      setReadout(ctx, [
        ["Trail Step", `${step + 1} / 4`],
        ["Assignment", s.assign],
        ["Learned Clause", s.learned],
      ]);
    }

    ctx.controls.append(
      ctx.btn("⏭ Next CDCL Step", () => {
        step = (step + 1) % STEPS.length;
        if (step === 3) playWin(ctx);
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset Trace", () => {
        step = 0;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 7.4: Stochastic HJB Optimal Control
  function mountStochasticHjbControl(ctx) {
    const svg = ctx.svg("Stochastic HJB value function and policy", "0 0 640 400");
    ctx.stage.append(svg);

    let sigma = 0.35; // stochastic diffusion noise
    let controlCostR = 1.0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-accent)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 130;
    const bx1 = 510;
    const xFromSig = (s) => bx0 + (s / 1.0) * (bx1 - bx0);
    const sigFromX = (x) => clamp((x - bx0) / (bx1 - bx0), 0.05, 1.0);

    const hSig = ctx.handle(handleLayer, xFromSig(sigma), 348, {
      color: "var(--rob-sky)",
      r: 13,
      hitR: 25,
      label: "σ",
      pulse: true,
      attrs: { "aria-label": "Drag stochastic noise sigma" },
      onDrag: (x) => {
        sigma = sigFromX(x);
        render();
      },
    });

    function solveHJB() {
      // 1D discounted HJB on x in [-2, 2]: V(x) = a*x^2 + c, where c rises with 0.5 * sigma^2 * (2a) / rho
      const rho = 0.4;
      const a = 0.5 * (-rho + Math.sqrt(rho * rho + 4 / controlCostR));
      const c = (sigma * sigma * a) / rho;
      return { a, c };
    }

    function render() {
      moveHandle(hSig, xFromSig(sigma), 348);
      layer.replaceChildren();
      const { a, c } = solveHJB();

      const rx = 64;
      const ry = 46;
      const rw = 512;
      const rh = 250;
      ctx.shape(layer, "rect", { x: rx, y: ry, width: rw, height: rh, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 1.8 });

      const vPts = [];
      const uPts = [];
      for (let i = 0; i <= 60; i++) {
        const x = -2 + (i / 60) * 4;
        const val = a * x * x + c;
        const u = -(a * x) / controlCostR;
        const sx = rx + 24 + (i / 60) * (rw - 48);
        vPts.push({ x: sx, y: clamp(ry + rh - 24 - val * 38, ry + 18, ry + rh - 18) });
        uPts.push({ x: sx, y: clamp(ry + rh * 0.55 - u * 38, ry + 18, ry + rh - 18) });
      }
      ctx.shape(layer, "path", { d: vPts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "), fill: "none", stroke: "var(--rob-violet)", "stroke-width": 3.5 });
      ctx.shape(layer, "path", { d: uPts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "), fill: "none", stroke: "var(--rob-accent)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      callout(ctx, layer, 320, 68, "Solid = Value V(x) (lifts with σ²!)   |   Dashed = Policy u*(x) = −V_x / R", { fontSize: 11.5 });
      ctx.shape(layer, "line", { x1: bx0, y1: 348, x2: bx1, y2: 348, stroke: "var(--rob-line-strong)", "stroke-width": 7, "stroke-linecap": "round" });

      setReadout(ctx, [
        ["Noise σ", fmt(sigma, 2)],
        ["Value Offset V(0)", fmt(c, 2)],
        ["Feedback Gain", fmt(a / controlCostR, 2)],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["0.4", "Cheap Effort R=0.4"],
          ["1.0", "R=1.0"],
          ["2.5", "Expensive R=2.5"],
        ],
        "1.0",
        (v) => {
          controlCostR = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 7.5: Sim2Real Domain Randomization (<canvas>)
  function mountSim2realDomainRand(ctx) {
    const W = 640;
    const H = 400;
    const canvas = ctx.E("canvas", {
      width: W,
      height: H,
      class: "rob-canvas",
      "aria-label": "Sim2Real domain randomization trajectories canvas",
    });
    ctx.stage.append(canvas);
    const g2 = canvas.getContext("2d");

    let spread = 0.45; // domain randomization width
    let seedShift = 0;

    function simSuccessRate() {
      // Narrow sim overfits to mu=1.0; wide DR covers real friction [0.55..1.45]
      return clamp(Math.round(42 + spread * 54), 40, 97);
    }

    function render() {
      if (!g2) return;
      g2.fillStyle = "#0f172a";
      g2.fillRect(0, 0, W, H);
      g2.strokeStyle = "#4ad9a4";
      g2.lineWidth = 3;
      g2.strokeRect(10, 10, W - 20, H - 20);

      // Target zone on right
      g2.fillStyle = "rgba(74, 222, 128, 0.2)";
      g2.fillRect(520, 145, 70, 110);
      g2.strokeStyle = "#4ade80";
      g2.lineWidth = 2;
      g2.strokeRect(520, 145, 70, 110);

      // Draw 32 randomized rollouts
      const count = 32;
      for (let i = 0; i < count; i++) {
        const u = ((i + seedShift) % count) / (count - 1) - 0.5;
        const fricNoise = u * spread * 1.4;
        const fail = spread < 0.25 && Math.abs(u) > 0.22;
        g2.beginPath();
        g2.moveTo(60, 200);
        for (let k = 1; k <= 24; k++) {
          const t = k / 24;
          const x = 60 + t * 495;
          const y = 200 + Math.sin(t * Math.PI) * fricNoise * (fail ? 210 : 75) + (fail ? t * t * 90 * Math.sign(u) : 0);
          g2.lineTo(x, clamp(y, 26, 374));
        }
        g2.strokeStyle = fail ? "rgba(248, 113, 113, 0.72)" : "rgba(56, 189, 248, 0.65)";
        g2.lineWidth = 2;
        g2.stroke();
      }

      g2.fillStyle = "#f8fafc";
      g2.font = "800 13px sans-serif";
      g2.textAlign = "center";
      g2.fillText(`Domain Randomization Width: ±${Math.round(spread * 100)}%   |   Real-World Transfer: ${simSuccessRate()}%`, 320, 40);
      g2.fillStyle = "#bbf7d0";
      g2.fillText("TARGET", 555, 136);

      setReadout(ctx, [
        ["Randomization ±", `${Math.round(spread * 100)}%`],
        ["Sim2Real Transfer", `${simSuccessRate()}%`],
        ["Failure Mode", spread < 0.25 ? "Overfit to Nominal ⚠️" : "Robust Policy ✅"],
      ]);
    }

    canvas.addEventListener("pointerdown", () => {
      seedShift = (seedShift + 5) % 32;
      ctx.sfx.pop();
      render();
    });

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["0.12", "Narrow (±12%)"],
          ["0.45", "Medium (±45%)"],
          ["0.95", "Wide DR (±95%)"],
        ],
        "0.45",
        (v) => {
          spread = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("🎲 Resample Rollouts", () => {
        seedShift = (seedShift + 7) % 32;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 7.6: Differentiable Physics & Adjoint Gradients
  function mountDiffPhysicsAdjoint(ctx) {
    const svg = ctx.svg("Differentiable physics bounce and adjoint optimization", "0 0 640 400");
    ctx.stage.append(svg);

    let v0 = { vx: 135, vy: -95 };
    const hoop = { x: 520, y: 145 };
    let iters = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card-alt)", stroke: "var(--rob-amber)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const hHoop = ctx.handle(handleLayer, hoop.x, hoop.y, {
      color: "var(--rob-coral)",
      r: 15,
      hitR: 25,
      label: "🏀",
      pulse: true,
      attrs: { "aria-label": "Drag target hoop" },
      onDrag: (x, y) => {
        hoop.x = clamp(x, 330, 580);
        hoop.y = clamp(y, 75, 295);
        render();
      },
    });

    function rollout(vx, vy) {
      let x = 75;
      let y = 260;
      let vxC = vx;
      let vyC = vy;
      const dt = 0.04;
      const pts = [{ x, y }];
      for (let i = 0; i < 65; i++) {
        vyC += 280 * dt;
        x += vxC * dt;
        y += vyC * dt;
        if (y > 345) {
          y = 345;
          vyC = -vyC * 0.82;
        }
        pts.push({ x, y });
        if (x >= hoop.x) break;
      }
      return { pts, end: pts.at(-1) };
    }

    function adjointStep() {
      const eps = 2.0;
      const loss = (vx, vy) => {
        const { end } = rollout(vx, vy);
        return (end.x - hoop.x) ** 2 + (end.y - hoop.y) ** 2;
      };
      const gx = (loss(v0.vx + eps, v0.vy) - loss(v0.vx - eps, v0.vy)) / (2 * eps);
      const gy = (loss(v0.vx, v0.vy + eps) - loss(v0.vx, v0.vy - eps)) / (2 * eps);
      v0.vx = clamp(v0.vx - 0.08 * gx, 70, 320);
      v0.vy = clamp(v0.vy - 0.08 * gy, -290, 60);
      iters++;
      if (loss(v0.vx, v0.vy) < 120) playWin(ctx);
      else ctx.sfx.pop();
      render();
    }

    function render() {
      moveHandle(hHoop, hoop.x, hoop.y);
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: 35, y1: 348, x2: 605, y2: 348, stroke: "var(--rob-line-strong)", "stroke-width": 4 });
      const { pts, end } = rollout(v0.vx, v0.vy);
      ctx.shape(layer, "path", {
        d: pts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(clamp(p.x, 20, 620), 1)} ${fmt(clamp(p.y, 20, 360), 1)}`).join(" "),
        fill: "none",
        stroke: "var(--rob-amber)",
        "stroke-width": 3.5,
      });
      ctx.shape(layer, "circle", { cx: 75, cy: 260, r: 10, fill: "var(--rob-sky)" });
      ctx.shape(layer, "circle", { cx: clamp(end.x, 20, 620), cy: clamp(end.y, 20, 360), r: 8, fill: "var(--rob-green)" });

      const miss = Math.hypot(end.x - hoop.x, end.y - hoop.y);
      setReadout(ctx, [
        ["Adjoint Steps", String(iters)],
        ["Launch v₀", `(${Math.round(v0.vx)}, ${Math.round(v0.vy)})`],
        ["Miss Distance", `${Math.round(miss)} px ${miss < 16 ? "🎯" : ""}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("∇ Adjoint Step", adjointStep, { primary: true }),
      ctx.btn("⚡ Converge ×8", () => {
        for (let k = 0; k < 8; k++) adjointStep();
      }, { primary: true }),
      ctx.btn("↺ Reset Throw", () => {
        v0 = { vx: 135, vy: -95 };
        iters = 0;
        render();
      }),
    ]);
    render();
  }

  // 7.7: Whole-Body QP Humanoid Balance (ZMP)
  function mountWholeBodyZmpBalance(ctx) {
    const svg = ctx.svg("Humanoid Zero-Moment Point balance", "0 0 640 400");
    ctx.stage.append(svg);

    let comX = 320;
    let accelX = 0;
    const footMin = 250;
    const footMax = 390;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-green-soft)", stroke: "var(--rob-green)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const hCom = ctx.handle(handleLayer, comX, 145, {
      color: "var(--rob-sky)",
      r: 16,
      hitR: 25,
      label: "CoM",
      pulse: true,
      attrs: { "aria-label": "Drag humanoid center of mass" },
      onDrag: (x) => {
        comX = clamp(x, 160, 480);
        render();
      },
    });

    function render() {
      moveHandle(hCom, comX, 145);
      layer.replaceChildren();
      const zc = 1.0; // normalized z_c / g
      const xZmp = comX - zc * accelX;
      const safe = xZmp >= footMin && xZmp <= footMax;

      // Support polygon (foot)
      ctx.shape(layer, "rect", { x: footMin, y: 318, width: footMax - footMin, height: 26, rx: 8, fill: safe ? "var(--rob-green)" : "var(--rob-coral)" });
      ctx.shape(layer, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rob-ink)", text: "Support Polygon (Foot)" });

      // Inverted pendulum body
      ctx.shape(layer, "line", { x1: 320, y1: 318, x2: comX, y2: 145, stroke: "var(--rob-ink)", "stroke-width": 10, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: comX, y1: 145, x2: clamp(xZmp, 110, 530), y2: 318, stroke: "var(--rob-amber)", "stroke-width": 3, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "circle", { cx: clamp(xZmp, 110, 530), cy: 318, r: 9, fill: "var(--rob-amber)", stroke: "#0f172a", "stroke-width": 2 });

      callout(ctx, layer, 320, 44, safe ? "ZMP inside foot → Balanced Upright! ✅" : "ZMP OUTSIDE foot → Tipping Over! ⚠️", {
        bg: safe ? "var(--rob-card)" : "var(--rob-coral-soft)",
        stroke: safe ? "var(--rob-green)" : "var(--rob-coral)",
      });

      setReadout(ctx, [
        ["CoM Offset", `${Math.round(comX - 320)} px`],
        ["CoM Accel ẍ", `${accelX} px/s²`],
        ["ZMP Position", `${Math.round(xZmp - 320)} px ${safe ? "✅" : "⚠️"}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["0", "Static (ẍ=0)"],
          ["45", "Lean Right (+45)"],
          ["-45", "Lean Left (−45)"],
        ],
        "0",
        (v) => {
          accelX = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("⚖️ QP Recover ZMP", () => {
        // Choose optimal accelX to bring ZMP back to foot center 320
        accelX = Math.round(comX - 320);
        playWin(ctx);
        render();
      }, { primary: true }),
    );
    render();
  }

  // 7.8: Distributed MapReduce / CRDT Convergence
  function mountCrdtMapreduceMerge(ctx) {
    const svg = ctx.svg("CRDT join-semilattice state convergence", "0 0 640 400");
    ctx.stage.append(svg);

    let repA = [2, 1]; // G-Counter vector [A_count, B_count]
    let repB = [0, 3];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function sum(v) {
      return v[0] + v[1];
    }

    function mergeAll() {
      const joined = [Math.max(repA[0], repB[0]), Math.max(repA[1], repB[1])];
      repA = [...joined];
      repB = [...joined];
      playWin(ctx);
      render();
    }

    function render() {
      layer.replaceChildren();
      const converged = repA[0] === repB[0] && repA[1] === repB[1];

      [
        { name: "Replica A", vec: repA, x: 56 },
        { name: "Replica B", vec: repB, x: 356 },
      ].forEach((r) => {
        ctx.shape(layer, "rect", {
          x: r.x,
          y: 72,
          width: 228,
          height: 158,
          rx: 18,
          fill: "var(--rob-card)",
          stroke: converged ? "var(--rob-green)" : "var(--rob-amber)",
          "stroke-width": 2.8,
        });
        ctx.shape(layer, "text", { x: r.x + 114, y: 108, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--rob-ink)", text: r.name });
        ctx.shape(layer, "text", { x: r.x + 114, y: 150, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--rob-sky-ink)", text: `[${r.vec[0]}, ${r.vec[1]}]` });
        ctx.shape(layer, "text", { x: r.x + 114, y: 192, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--rob-muted)", text: `Total = ${sum(r.vec)}` });
      });

      callout(ctx, layer, 320, 294, "Join ⊔ = elementwise max([a₁,a₂], [b₁,b₂]) — Commutative, Associative, Idempotent!", {
        bg: converged ? "var(--rob-green-soft)" : "var(--rob-card)",
        stroke: converged ? "var(--rob-green)" : "var(--rob-line)",
        fontSize: 12,
      });

      setReadout(ctx, [
        ["Replica A / B", `[${repA}] / [${repB}]`],
        ["Converged?", converged ? `Yes (Total ${sum(repA)}) ✅` : "Diverged (Sync!)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("+1 on A", () => { repA[0]++; ctx.sfx.pop(); render(); }),
      ctx.btn("+1 on B", () => { repB[1]++; ctx.sfx.pop(); render(); }),
      ctx.btn("🔀 Merge A ⊔ B", mergeAll, { primary: true }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "separation-logic-heap",
      tier: "phd",
      icon: "🔗",
      title: "Separation Logic Heap",
      prompt: "Mutate heap cells and toggle pointer aliasing to verify the separating conjunction P * Q!",
      speech: {
        en: "Separation logic splits heap memory into disjoint footprints so local proofs compose safely!",
        fr: "La logique de séparation découpe le tas en zones disjointes pour prouver sans alias!",
        zh: "分离逻辑通过分离合取把堆内存拆成互不重叠的区域，从根源杜绝别名冲突！",
        yue: "分離邏輯將堆記憶體拆成互不重疊嘅區域，確保局部證明唔會互相干擾！",
      },
      biggerIdea: {
        summary: "The separating conjunction P * Q asserts that P and Q hold on strictly disjoint heap regions—allowing the Frame Rule to verify pointer mutations modularly.",
        formula: "{P} C {Q}  ⇒  {P * R} C {Q * R}",
        note: "Toggle x = y to watch aliasing break disjointness and corrupt [y].",
      },
      mount: mountSeparationLogicHeap,
    },
    {
      id: "pbft-byzantine-quorum",
      tier: "phd",
      icon: "🏛️",
      title: "Byzantine PBFT 3f+1 Quorum",
      prompt: "Tap replicas to toggle Byzantine traitors and test why consensus needs N ≥ 3f + 1!",
      speech: {
        en: "To tolerate f lying Byzantine nodes, distributed consensus requires at least 3f plus 1 replicas!",
        fr: "Pour tolérer f nœuds byzantins menteurs, il faut au moins 3f plus 1 répliques!",
        zh: "要容忍f个说谎的拜占庭恶意节点，系统至少需要3f加1个副本！",
        yue: "要頂得住f個講大話嘅拜占庭節點，共識系統最少要有3f加1個副本！",
      },
      biggerIdea: {
        summary: "With f crashed/silent nodes plus f lying traitors, any two quorums of size 2f+1 must still intersect in at least one honest node—forcing N ≥ 3f + 1.",
        formula: "N ≥ 3f + 1   |   Quorum Q = 2f + 1",
        note: "Add a 5th replica or flip a 2nd traitor on 4 nodes to see safety break.",
      },
      mount: mountPbftByzantineQuorum,
    },
    {
      id: "smt-dpll-cdcl",
      tier: "phd",
      icon: "🧠",
      title: "CDCL SAT Clause Learning",
      prompt: "Step through the implication graph to watch a conflict synthesize a learned clause!",
      speech: {
        en: "CDCL SAT solvers turn dead-end conflicts into learned clauses and backjump instantly!",
        fr: "Le solveur CDCL transforme chaque conflit en clause apprise pour sauter en arrière!",
        zh: "CDCL求解器把每次冲突分析成新的学习子句，直接非时序回跳跳过无效分支！",
        yue: "CDCL求解器將每次衝突總結成新子句，直接跳返去有效分支！",
      },
      biggerIdea: {
        summary: "Modern SMT/SAT solvers analyze the Unique Implication Point (UIP) cut of a conflict graph to learn a new clause that prunes exponential search trees.",
        formula: "Conflict Cut ⇒ Learned Clause C_new  (Non-chronological Backjump)",
        note: "Notice how learning (¬x₁ ∨ x₂) forces x₂ = True directly at level 1!",
      },
      mount: mountSmtDpllCdcl,
    },
    {
      id: "stochastic-hjb-control",
      tier: "phd",
      icon: "🌊",
      title: "Stochastic HJB Control",
      prompt: "Drag diffusion volatility σ and effort cost R to solve the Hamilton-Jacobi-Bellman PDE!",
      speech: {
        en: "Adding stochastic noise lifts the optimal value function by the second-derivative diffusion term!",
        fr: "Le bruit stochastique relève la fonction valeur via le terme de diffusion d'ordre deux!",
        zh: "随机噪声会通过二阶导数扩散项抬高HJB最优值函数！",
        yue: "隨機噪聲會透過二階導數擴散項拉高HJB最優值函數！",
      },
      biggerIdea: {
        summary: "By Itô's lemma, stochastic dynamics dx = f dt + σ dW introduce ½σ²V_xx into the continuous-time Bellman optimality equation.",
        formula: "ρV(x) = min_u { x² + Ru² + V_x(x)u + ½σ²V_xx(x) }",
        note: "Drag σ up and watch the quadratic bowl V(x) rise while feedback policy slope u*(x) stays invariant!",
      },
      mount: mountStochasticHjbControl,
    },
    {
      id: "sim2real-domain-rand",
      tier: "phd",
      icon: "🎛️",
      title: "Sim2Real Domain Rand",
      prompt: "Widen physics randomization on canvas so the learned robot policy transfers cleanly to reality!",
      speech: {
        en: "Domain randomization trains across varied friction and mass so policies survive the real world!",
        fr: "La randomisation de domaine varie friction et masse pour réussir le transfert Sim2Real!",
        zh: "域随机化在仿真里故意扰动摩擦与质量，让策略迁移到真实机器人依然稳健！",
        yue: "域隨機化喺模擬器故意隨機改變摩擦同重量，令策略搬去真機一樣穩陣！",
      },
      biggerIdea: {
        summary: "Policies trained in one rigid simulator exploit unrealistic physics; randomizing dynamics parameters turns reality into just another sample inside the training distribution.",
        formula: "π* = argmax_π 𝔼_{ξ ∼ 𝒟_rand}[ Σ γ^t r(s_t, a_t) ]",
        note: "Compare Narrow (±12%) red failure trajectories against Wide DR (±95%).",
      },
      mount: mountSim2realDomainRand,
    },
    {
      id: "diff-physics-adjoint",
      tier: "phd",
      icon: "🏀",
      title: "Diff Physics & Adjoints",
      prompt: "Drag the basketball hoop and step adjoint gradients through the bounce to sink the shot!",
      speech: {
        en: "Differentiable physics backpropagates gradients straight through bounces to tune launch velocity!",
        fr: "La physique différentiable rétropropage le gradient à travers les rebonds!",
        zh: "可微物理引擎把梯度反向传播穿过地面反弹，直接优化初始抛射速度！",
        yue: "可微物理引擎將梯度反向傳播穿過彈地反彈，直接優化出手速度！",
      },
      biggerIdea: {
        summary: "By differentiating each time-step and contact impulse, the adjoint method computes exact ∂Loss/∂v₀ without black-box finite-difference trial sweeps.",
        formula: "∂L/∂v₀ = (∂x_T/∂v₀)ᵀ ∂L/∂x_T   (Reverse-Mode Adjoint)",
        note: "Drag the hoop anywhere on the right and hit Converge ×8!",
      },
      mount: mountDiffPhysicsAdjoint,
    },
    {
      id: "whole-body-zmp-balance",
      tier: "phd",
      icon: "🤸",
      title: "Humanoid ZMP Balance",
      prompt: "Drag the Center of Mass and tune acceleration ẍ to keep the Zero-Moment Point inside the foot!",
      speech: {
        en: "A humanoid stays upright as long as its Zero-Moment Point remains inside its foot support polygon!",
        fr: "Un humanoïde reste debout tant que son point ZMP reste dans le polygone du pied!",
        zh: "只要零力矩点保持在脚掌支撑多边形内，人形机器人就不会翻倒！",
        yue: "只要零力矩點保持喺腳板支撐範圍入面，人形機械人就唔會跌低！",
      },
      biggerIdea: {
        summary: "The Linear Inverted Pendulum Model (LIPM) relates horizontal acceleration ẍ_c to the ground Zero-Moment Point (ZMP). Whole-body QP constrains x_ZMP inside the foot.",
        formula: "x_ZMP = x_c − (z_c / g) ẍ_c   ∈ [x_min, x_max]",
        note: "Drag CoM outside the foot, then tap QP Recover ZMP to watch acceleration shift ZMP back inside!",
      },
      mount: mountWholeBodyZmpBalance,
    },
    {
      id: "crdt-mapreduce-merge",
      tier: "phd",
      icon: "🔀",
      title: "CRDT Lattice Convergence",
      prompt: "Increment partitioned replicas A and B offline, then merge via join-semilattice ⊔!",
      speech: {
        en: "Conflict-free replicated data types converge identically across any message order using lattice joins!",
        fr: "Les CRDT convergent toujours de façon identique grâce au joint de treillis!",
        zh: "无冲突复制数据类型利用半格并运算，在任何网络乱序下都能达成强最终一致！",
        yue: "無衝突複製資料類型靠半格並運算，無論訊息點樣亂序都會收斂到同一結果！",
      },
      biggerIdea: {
        summary: "Because elementwise max() is Associative, Commutative, and Idempotent (ACI), replicas can exchange state in any order or duplicate messages with zero coordination locks.",
        formula: "a ⊔ b = [max(a_i, b_i)]   (Strong Eventual Consistency)",
        note: "Notice how both replicas converge to [max_A, max_B] in one merge step.",
      },
      mount: mountCrdtMapreduceMerge,
    },
  ].map((c) => ({ ...c, mount: (ctx) => c.mount(wrapCtx(ctx)) }));

  S.registerUnit("robotics", "u7-verification-wholebody", chapters);
})();
