/* Unit 6 (Master's / PhD): Compilers, Concurrency, SLAM & Swarm Autonomy (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.RoboticsKit;
  const { clamp, fmt, playWin, wrapCtx, moveHandle, setReadout, ctrlRow, callout } = K;

  // 6.1: Hindley-Milner Type Inference
  function mountHindleyMilnerTypes(ctx) {
    const svg = ctx.svg("Hindley-Milner type unification tree", "0 0 640 400");
    ctx.stage.append(svg);

    const EXPRS = [
      {
        label: "λx. x + 1",
        steps: [
          { node: "x : α,  1 : Int", unify: "Assume fresh α", res: "α → ?" },
          { node: "(+) : Int → Int → Int", unify: "Unify α = Int", res: "Int → Int" },
        ],
      },
      {
        label: "λf. λx. f (f x)",
        steps: [
          { node: "f : α,  x : β", unify: "Apply f(x): α = β → γ", res: "Church 2" },
          { node: "Apply f(f x): γ = β", unify: "Unify α = β → β", res: "(β → β) → β → β" },
        ],
      },
      {
        label: "map inc [1, 2]",
        steps: [
          { node: "map : (α→β) → [α] → [β]", unify: "inc : Int→Int ⇒ α=Int, β=Int", res: "[Int] → [Int]" },
          { node: "Apply [1, 2] : [Int]", unify: "Check [α] = [Int] ✓", res: "[Int]" },
        ],
      },
    ];
    let exprIdx = 0;
    let stepIdx = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function render() {
      const ex = EXPRS[exprIdx];
      const st = ex.steps[stepIdx];
      layer.replaceChildren();

      callout(ctx, layer, 320, 44, `Expression: ${ex.label}`, { bg: "var(--rob-card)", stroke: "var(--rob-violet)", fontSize: 15 });

      ex.steps.forEach((item, i) => {
        const y = 96 + i * 108;
        const active = i <= stepIdx;
        ctx.shape(layer, "rect", {
          x: 64,
          y,
          width: 512,
          height: 82,
          rx: 16,
          fill: active ? "var(--rob-card)" : "var(--rob-panel)",
          stroke: i === stepIdx ? "var(--rob-amber)" : active ? "var(--rob-green)" : "var(--rob-line)",
          "stroke-width": i === stepIdx ? 3 : 1.8,
          opacity: active ? 1 : 0.45,
        });
        ctx.shape(layer, "text", { x: 320, y: y + 32, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--rob-ink)", text: `Step ${i + 1}: ${item.node}` });
        ctx.shape(layer, "text", { x: 320, y: y + 60, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-accent)", text: `${item.unify}  ⇒  ${item.res}` });
      });

      callout(ctx, layer, 320, 344, `Inferred Principal Type: ${st.res}`, {
        bg: "var(--rob-green-soft)",
        stroke: "var(--rob-green)",
        color: "var(--rob-green-ink)",
        fontSize: 14,
      });

      setReadout(ctx, [
        ["Lambda Term", ex.label],
        ["Unification", st.unify],
        ["Principal Type", st.res],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        EXPRS.map((e, i) => [String(i), e.label]),
        "0",
        (v) => {
          exprIdx = Number(v);
          stepIdx = 0;
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("⏭ Step Unify", () => {
        stepIdx = (stepIdx + 1) % EXPRS[exprIdx].steps.length;
        if (stepIdx === 1) playWin(ctx);
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
    );
    render();
  }

  // 6.2: Compiler SSA & Liveness Register Coloring
  function mountCompilerSsaColoring(ctx) {
    const svg = ctx.svg("SSA liveness intervals and register graph coloring", "0 0 640 400");
    ctx.stage.append(svg);

    let kRegs = 3;
    const VARS = [
      { id: "v₁", start: 0, end: 3, x: 430, y: 112 },
      { id: "v₂", start: 1, end: 4, x: 545, y: 158 },
      { id: "v₃", start: 2, end: 5, x: 495, y: 278 },
      { id: "v₄", start: 4, end: 6, x: 390, y: 245 },
    ];
    const COLORS = ["#0369a1", "#166534", "#b45309", "#6d28d9"];
    const REG_NAMES = ["R0", "R1", "R2", "R3"];
    let userColors = [0, 1, 2, 0];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card-alt)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function overlaps(a, b) {
      return Math.max(a.start, b.start) < Math.min(a.end, b.end);
    }

    function render() {
      layer.replaceChildren();

      // Left: Liveness intervals
      ctx.shape(layer, "rect", { x: 28, y: 34, width: 296, height: 316, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 176, y: 58, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-ink)", text: "SSA Live Intervals (t=0..6)" });
      VARS.forEach((v, i) => {
        const y = 92 + i * 60;
        const cIdx = userColors[i] % kRegs;
        ctx.shape(layer, "text", { x: 52, y: y + 18, "font-size": 13, "font-weight": 900, fill: "var(--rob-ink)", text: v.id });
        ctx.shape(layer, "rect", {
          x: 84 + v.start * 36,
          y,
          width: (v.end - v.start) * 36,
          height: 26,
          rx: 8,
          fill: COLORS[cIdx],
        });
        ctx.shape(layer, "text", {
          x: 84 + ((v.start + v.end) / 2) * 36,
          y: y + 17,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "#ffffff",
          text: REG_NAMES[cIdx],
        });
      });

      // Right: Interference graph (tap node to cycle register color)
      ctx.shape(layer, "rect", { x: 344, y: 34, width: 268, height: 316, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 478, y: 58, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-ink)", text: "Interference Graph (Tap Node)" });

      let conflicts = 0;
      for (let i = 0; i < VARS.length; i++) {
        for (let j = i + 1; j < VARS.length; j++) {
          if (!overlaps(VARS[i], VARS[j])) continue;
          const bad = (userColors[i] % kRegs) === (userColors[j] % kRegs);
          if (bad) conflicts++;
          ctx.shape(layer, "line", {
            x1: VARS[i].x,
            y1: VARS[i].y,
            x2: VARS[j].x,
            y2: VARS[j].y,
            stroke: bad ? "var(--rob-coral)" : "var(--rob-line-strong)",
            "stroke-width": bad ? 3.5 : 2,
          });
        }
      }

      VARS.forEach((v, i) => {
        const cIdx = userColors[i] % kRegs;
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          userColors[i] = (userColors[i] + 1) % kRegs;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "circle", { cx: v.x, cy: v.y, r: 24, fill: COLORS[cIdx], stroke: "#ffffff", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: v.x, y: v.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ffffff", text: `${v.id}:${REG_NAMES[cIdx]}` });
      });

      setReadout(ctx, [
        ["Registers k", `${kRegs} (χ = 3)`],
        ["Conflicts", conflicts === 0 ? "0 (Valid! ✅)" : `${conflicts} spill needed ⚠️`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["2", "k = 2 Regs"],
          ["3", "k = 3 Regs"],
          ["4", "k = 4 Regs"],
        ],
        "3",
        (v) => {
          kRegs = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("🎨 Auto-Color", () => {
        userColors = [0, 1, 2, 0];
        playWin(ctx);
        render();
      }, { primary: true }),
    );
    render();
  }

  // 6.3: Garbage Collection Mark-Sweep vs Generational
  function mountGcMarkSweepGen(ctx) {
    const svg = ctx.svg("Garbage collection mark-sweep vs generational heap", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "mark"; // "mark" | "gen"
    let objs = [
      { id: "A", root: true, links: [1], alive: true, gen: "old", x: 150, y: 110 },
      { id: "B", root: false, links: [2], alive: true, gen: "young", x: 295, y: 110 },
      { id: "C", root: false, links: [], alive: true, gen: "young", x: 440, y: 110 },
      { id: "D", root: false, links: [4], alive: true, gen: "young", x: 225, y: 245 },
      { id: "E", root: false, links: [3], alive: true, gen: "young", x: 385, y: 245 },
      { id: "F", root: true, links: [], alive: true, gen: "old", x: 525, y: 245 },
    ];
    let swept = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-green-soft)", stroke: "var(--rob-green)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function reachableSet() {
      const seen = new Set();
      const q = objs.map((o, i) => (o.root && o.alive ? i : -1)).filter((i) => i >= 0);
      q.forEach((i) => seen.add(i));
      while (q.length) {
        const u = q.shift();
        for (const v of objs[u].links) {
          if (objs[v]?.alive && !seen.has(v)) {
            seen.add(v);
            q.push(v);
          }
        }
      }
      return seen;
    }

    function runSweep() {
      const reach = reachableSet();
      let freed = 0;
      objs.forEach((o, i) => {
        if (!o.alive) return;
        if (mode === "gen" && o.gen === "old") return; // minor GC skips old gen!
        if (!reach.has(i)) {
          o.alive = false;
          freed++;
        } else if (mode === "gen") {
          o.gen = "old";
        }
      });
      swept += freed;
      if (freed > 0) playWin(ctx);
      else ctx.sfx.pop();
      render();
    }

    function render() {
      const reach = reachableSet();
      layer.replaceChildren();
      callout(ctx, layer, 320, 38, "Tap any edge-owner object to toggle Root pin, then Run GC!", { fontSize: 12 });

      objs.forEach((o) => {
        if (!o.alive) return;
        o.links.forEach((tIdx) => {
          const t = objs[tIdx];
          if (!t.alive) return;
          ctx.shape(layer, "line", { x1: o.x, y1: o.y, x2: t.x, y2: t.y, stroke: "var(--rob-line-strong)", "stroke-width": 2.4 });
        });
      });

      objs.forEach((o, idx) => {
        const isReach = reach.has(idx);
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          if (!o.alive) return;
          o.root = !o.root;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "circle", {
          cx: o.x,
          cy: o.y,
          r: 32,
          fill: !o.alive ? "var(--rob-panel)" : isReach ? "var(--rob-card)" : "var(--rob-coral-soft)",
          stroke: !o.alive ? "var(--rob-line)" : o.root ? "var(--rob-amber)" : isReach ? "var(--rob-green)" : "var(--rob-coral)",
          "stroke-width": o.root ? 3.5 : 2.2,
          opacity: o.alive ? 1 : 0.35,
        });
        ctx.shape(g, "text", { x: o.x, y: o.y - 2, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--rob-ink)", text: o.alive ? `${o.root ? "📌" : ""}${o.id}` : "Freed" });
        ctx.shape(g, "text", { x: o.x, y: o.y + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--rob-muted)", text: o.alive ? o.gen : "" });
      });

      callout(ctx, layer, 320, 342, "Notice D ⇄ E cycle: Reference Counting leaks it, Mark-Sweep frees it!", { fontSize: 12 });

      setReadout(ctx, [
        ["GC Mode", mode === "mark" ? "Mark & Sweep" : "Generational Minor"],
        ["Live Reachable", `${reach.size}`],
        ["Freed Objects", String(swept)],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["mark", "🧹 Mark-Sweep"],
          ["gen", "⚡ Generational"],
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("▶ Run GC", runSweep, { primary: true }),
      ctx.btn("↺ Refill Heap", () => {
        objs.forEach((o, i) => {
          o.alive = true;
          o.root = i === 0 || i === 5;
          o.gen = i === 0 || i === 5 ? "old" : "young";
        });
        swept = 0;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 6.4: Lock-Free CAS ABA Ring Buffer
  function mountLockfreeCasAba(ctx) {
    const svg = ctx.svg("Lock-free CAS ABA bug and tagged pointer fix", "0 0 640 400");
    ctx.stage.append(svg);

    let tagged = false;
    let stack = ["A", "B", "C"];
    let headVer = 1;
    let t1Read = null; // { val, ver }
    let step = 0;
    let outcome = "Ready";

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-amber)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function runStep() {
      if (step === 0) {
        t1Read = { val: stack[0], ver: headVer };
        outcome = `T1 reads head = <${t1Read.val}, v${t1Read.ver}> (next=B) then pauses`;
        step = 1;
      } else if (step === 1) {
        stack.shift(); // pop A
        stack.shift(); // pop B
        headVer += 2;
        stack.unshift("A"); // push A back!
        headVer += 1;
        outcome = `T2 pops A, pops B, pushes A back! Head is <A, v${headVer}>`;
        step = 2;
      } else if (step === 2) {
        const match = tagged ? t1Read.val === stack[0] && t1Read.ver === headVer : t1Read.val === stack[0];
        if (match) {
          stack = ["B (FREED!)"];
          outcome = "ABA CORRUPTION! T1's CAS succeeded & linked freed node B!";
        } else {
          outcome = "SAFE! Tagged CAS saw v1 ≠ v4 and aborted safely! ✅";
          playWin(ctx);
        }
        step = 3;
      }
      ctx.sfx.pop();
      render();
    }

    function resetSim() {
      stack = ["A", "B", "C"];
      headVer = 1;
      t1Read = null;
      step = 0;
      outcome = "Ready — tap Step ABA Trace";
      render();
    }

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 44, outcome, {
        bg: outcome.includes("CORRUPTION") ? "var(--rob-coral-soft)" : outcome.includes("SAFE") ? "var(--rob-green-soft)" : "var(--rob-card)",
        stroke: outcome.includes("CORRUPTION") ? "var(--rob-coral)" : outcome.includes("SAFE") ? "var(--rob-green)" : "var(--rob-line)",
        color: "var(--rob-ink)",
      });

      // Stack nodes
      stack.forEach((lbl, idx) => {
        const x = 110 + idx * 168;
        ctx.shape(layer, "rect", {
          x,
          y: 130,
          width: 124,
          height: 74,
          rx: 14,
          fill: lbl.includes("FREED") ? "var(--rob-coral-soft)" : "var(--rob-card)",
          stroke: idx === 0 ? "var(--rob-amber)" : "var(--rob-sky)",
          "stroke-width": idx === 0 ? 3 : 2,
        });
        ctx.shape(layer, "text", { x: x + 62, y: 164, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--rob-ink)", text: lbl });
        ctx.shape(layer, "text", { x: x + 62, y: 188, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rob-muted)", text: idx === 0 ? `HEAD (v${headVer})` : "Next" });
        if (idx < stack.length - 1) {
          ctx.shape(layer, "line", { x1: x + 124, y1: 167, x2: x + 168, y2: 167, stroke: "var(--rob-line-strong)", "stroke-width": 3 });
        }
      });

      ctx.shape(layer, "rect", { x: 84, y: 248, width: 472, height: 88, rx: 16, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 2 });
      ctx.shape(layer, "text", {
        x: 320,
        y: 284,
        "text-anchor": "middle",
        "font-size": 14,
        "font-weight": 800,
        fill: "var(--rob-ink)",
        text: t1Read ? `Thread 1 expects: <${t1Read.val}${tagged ? `, v${t1Read.ver}` : ""}>  |  Current: <${stack[0]}${tagged ? `, v${headVer}` : ""}>` : "Thread 1 has not read Head yet.",
      });
      ctx.shape(layer, "text", {
        x: 320,
        y: 314,
        "text-anchor": "middle",
        "font-size": 12.5,
        "font-weight": 700,
        fill: "var(--rob-muted)",
        text: tagged ? "Protection ON: 64-bit pointer + version counter" : "Vulnerable: Pointer-only CAS ignores version reuse",
      });

      setReadout(ctx, [
        ["CAS Mode", tagged ? "Tagged <ptr, ver>" : "Untagged ptr only"],
        ["Head Version", `v${headVer}`],
        ["Trace Step", `${step} / 3`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["plain", "⚠️ Plain CAS (ABA)"],
          ["tag", "🛡️ Tagged CAS"],
        ],
        "plain",
        (v) => {
          tagged = v === "tag";
          resetSim();
        },
      ),
      ctx.btn("⏭ Step Trace", runStep, { primary: true }),
      ctx.btn("↺ Reset", resetSim),
    );
    render();
  }

  // 6.5: Factor-Graph Pose-Graph SLAM Optimization
  function mountPoseGraphSlam(ctx) {
    const svg = ctx.svg("Factor graph pose-graph SLAM optimization", "0 0 640 400");
    ctx.stage.append(svg);

    const anchor = { x: 115, y: 205 };
    const poses = [
      { x: 115, y: 205 },
      { x: 245, y: 120 },
      { x: 405, y: 110 },
      { x: 485, y: 235 },
      { x: 350, y: 310 },
      { x: 185, y: 275 }, // drifted end pose that should loop-close to P0!
    ];
    let loopClosed = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const hEnd = ctx.handle(handleLayer, poses[5].x, poses[5].y, {
      color: "var(--rob-coral)",
      r: 14,
      hitR: 25,
      label: "x₅",
      pulse: true,
      attrs: { "aria-label": "Drag drifted loop pose x5" },
      onDrag: (x, y) => {
        poses[5].x = clamp(x, 60, 580);
        poses[5].y = clamp(y, 50, 350);
        loopClosed = false;
        render();
      },
    });

    function relaxGraph() {
      // Pull x5 toward anchor and distribute spring residuals around the ring
      for (let it = 0; it < 10; it++) {
        poses[5].x += (anchor.x + 5 - poses[5].x) * 0.25;
        poses[5].y += (anchor.y + 45 - poses[5].y) * 0.25;
        for (let i = 1; i < poses.length - 1; i++) {
          poses[i].x = poses[i].x * 0.78 + 0.11 * (poses[i - 1].x + poses[i + 1].x);
          poses[i].y = poses[i].y * 0.78 + 0.11 * (poses[i - 1].y + poses[i + 1].y);
        }
      }
      loopClosed = true;
      playWin(ctx);
      render();
    }

    function render() {
      moveHandle(hEnd, poses[5].x, poses[5].y);
      layer.replaceChildren();

      // Odometry edges
      for (let i = 0; i < poses.length - 1; i++) {
        ctx.shape(layer, "line", { x1: poses[i].x, y1: poses[i].y, x2: poses[i + 1].x, y2: poses[i + 1].y, stroke: "var(--rob-sky)", "stroke-width": 3.5 });
      }
      // Loop-closure factor edge (x5 -> x0)
      ctx.shape(layer, "line", {
        x1: poses[5].x,
        y1: poses[5].y,
        x2: poses[0].x,
        y2: poses[0].y,
        stroke: "var(--rob-coral)",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });

      poses.forEach((p, i) => {
        if (i === 5) return;
        ctx.shape(layer, "circle", { cx: fmt(p.x, 1), cy: fmt(p.y, 1), r: 16, fill: i === 0 ? "#166534" : "var(--rob-card)", stroke: "var(--rob-sky)", "stroke-width": 2.6 });
        ctx.shape(layer, "text", { x: fmt(p.x, 1), y: fmt(p.y + 5, 1), "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: i === 0 ? "#ffffff" : "var(--rob-ink)", text: `x${i}` });
      });

      const gap = Math.hypot(poses[5].x - poses[0].x, poses[5].y - poses[0].y);
      setReadout(ctx, [
        ["Loop Gap ‖e‖", `${Math.round(gap)} px`],
        ["Optimizer", loopClosed ? "Gauss-Newton Converged ✅" : "Loop Drift Present"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Optimize Loop Closure", relaxGraph, { primary: true }),
      ctx.btn("↺ Inject Drift", () => {
        poses[1] = { x: 245, y: 120 };
        poses[2] = { x: 405, y: 110 };
        poses[3] = { x: 485, y: 235 };
        poses[4] = { x: 350, y: 310 };
        poses[5] = { x: 185, y: 275 };
        loopClosed = false;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 6.6: Visual-Inertial IMU Preintegration
  function mountVioImuPreint(ctx) {
    const svg = ctx.svg("Visual-inertial odometry IMU preintegration", "0 0 640 400");
    ctx.stage.append(svg);

    let gyroBias = 0.035;
    let camRate = "high"; // "high" | "low"

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-accent)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 130;
    const bx1 = 510;
    const xFromBias = (b) => bx0 + (b / 0.08) * (bx1 - bx0);
    const biasFromX = (x) => clamp(((x - bx0) / (bx1 - bx0)) * 0.08, 0, 0.08);

    const hBias = ctx.handle(handleLayer, xFromBias(gyroBias), 348, {
      color: "var(--rob-coral)",
      r: 13,
      hitR: 25,
      label: "b_g",
      pulse: true,
      attrs: { "aria-label": "Drag IMU gyro bias" },
      onDrag: (x) => {
        gyroBias = biasFromX(x);
        render();
      },
    });

    function render() {
      moveHandle(hBias, xFromBias(gyroBias), 348);
      layer.replaceChildren();

      // True S-curve vs IMU-only drift vs VIO fused keyframes
      const truePts = [];
      const imuPts = [];
      const vioPts = [];
      let ix = 65;
      let iy = 185;
      let ith = 0;
      let vx = 65;
      let vy = 185;
      let vth = 0;
      const kfInterval = camRate === "high" ? 12 : 28;

      for (let k = 0; k <= 60; k++) {
        const tx = 65 + k * 8.4;
        const ty = 185 - Math.sin(k * 0.12) * 72;
        truePts.push({ x: tx, y: ty });

        const dthTrue = k === 0 ? 0 : Math.atan2(ty - truePts[k - 1].y, tx - truePts[k - 1].x) - ith;
        ith += dthTrue * 0.3 + gyroBias * 0.28;
        ix = clamp(ix + Math.cos(ith) * 8.5, 45, 600);
        iy = clamp(iy + Math.sin(ith) * 8.5, 45, 305);
        imuPts.push({ x: ix, y: iy });

        if (k % kfInterval === 0) {
          vx = tx;
          vy = ty;
          vth = Math.atan2(-Math.cos(k * 0.12) * 72 * 0.12, 8.4);
        } else {
          vth += gyroBias * 0.18;
          vx = clamp(vx + Math.cos(vth) * 8.4, 45, 600);
          vy = clamp(vy + Math.sin(vth) * 8.4, 45, 305);
        }
        vioPts.push({ x: vx, y: vy });
      }

      const toD = (arr) => arr.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" ");
      ctx.shape(layer, "path", { d: toD(truePts), fill: "none", stroke: "var(--rob-muted)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: toD(imuPts), fill: "none", stroke: "var(--rob-coral)", "stroke-width": 2.6 });
      ctx.shape(layer, "path", { d: toD(vioPts), fill: "none", stroke: "var(--rob-green)", "stroke-width": 3.5 });

      for (let k = 0; k <= 60; k += kfInterval) {
        ctx.shape(layer, "circle", { cx: truePts[k].x, cy: truePts[k].y, r: 6, fill: "var(--rob-sky)", stroke: "#ffffff", "stroke-width": 1.5 });
      }

      ctx.shape(layer, "line", { x1: bx0, y1: 348, x2: bx1, y2: 348, stroke: "var(--rob-line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
      callout(ctx, layer, 320, 38, "Dashed = True  |  Red = IMU-only  |  Green = VIO Preintegrated", { fontSize: 11.5 });

      const imuErr = Math.hypot(imuPts.at(-1).x - truePts.at(-1).x, imuPts.at(-1).y - truePts.at(-1).y);
      setReadout(ctx, [
        ["Gyro Bias b_g", `${fmt(gyroBias, 3)} rad/s`],
        ["Camera Keyframes", camRate === "high" ? "Every 12 steps" : "Every 28 steps"],
        ["IMU-Only Drift", `${Math.round(imuErr)} px`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["high", "📷 Frequent Keyframes"],
          ["low", "📷 Sparse Keyframes"],
        ],
        camRate,
        (v) => {
          camRate = v;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 6.7 (Preserved ID): Impedance Compliance & CBF Safety Barrier
  function mountImpedanceControl(ctx) {
    const svg = ctx.svg("Impedance force compliance and CBF safety barrier lab", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "egg"; // "egg" | "cbf"
    let K = 0.25;
    let B = 0.65;
    let target = { x: 465, y: 200 };
    let ee = { x: 180, y: 200, vx: 0, vy: 0 };
    const eggWallX = 390;
    let cracked = false;
    let contactForce = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-amber-soft)", stroke: "var(--rob-amber)", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    const targetHandle = ctx.handle(svg, target.x, target.y, {
      color: "#eab308",
      r: 14,
      hitR: 25,
      label: "⭐",
      pulse: true,
      attrs: { "aria-label": "Drag desired target" },
      onDrag: (x, y) => {
        target = { x: clamp(x, 80, 560), y: clamp(y, 70, 330) };
        render();
      },
    });

    function render() {
      moveHandle(targetHandle, target.x, target.y);
      simLayer.replaceChildren();

      if (mode === "egg") {
        ctx.shape(simLayer, "rect", {
          x: eggWallX,
          y: 60,
          width: 48,
          height: 280,
          rx: 12,
          fill: cracked ? "var(--rob-coral-soft)" : "var(--rob-green-soft)",
          stroke: cracked ? "var(--rob-coral)" : "var(--rob-green)",
          "stroke-width": 3,
        });
        ctx.shape(simLayer, "text", { x: eggWallX + 24, y: 212, "text-anchor": "middle", "font-size": 32, text: cracked ? "💥" : "🥚" });
      } else {
        ctx.shape(simLayer, "circle", { cx: 430, cy: 200, r: 62, fill: "var(--rob-coral-soft)", stroke: "var(--rob-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(simLayer, "text", { x: 430, y: 206, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--rob-coral-ink)", text: "CBF h(x)≥0" });
      }

      ctx.shape(simLayer, "line", { x1: ee.x, y1: ee.y, x2: target.x, y2: target.y, stroke: "var(--rob-amber)", "stroke-width": 3, "stroke-dasharray": "5 4" });
      ctx.shape(simLayer, "line", { x1: 60, y1: 200, x2: ee.x, y2: ee.y, stroke: "#334155", "stroke-width": 12, "stroke-linecap": "round" });
      ctx.shape(simLayer, "circle", { cx: ee.x, cy: ee.y, r: 18, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 3 });

      ctx.shape(simLayer, "rect", { x: 45, y: 24, width: 230, height: 18, rx: 9, fill: "var(--rob-line)" });
      ctx.shape(simLayer, "rect", { x: 45, y: 24, width: clamp(contactForce * 4.2, 4, 230), height: 18, rx: 9, fill: contactForce > 34 ? "var(--rob-coral)" : "var(--rob-green)" });
      callout(ctx, simLayer, 160, 62, `Force: ${contactForce.toFixed(1)} N (Limit 34 N)`, { fontSize: 11.5 });

      setReadout(ctx, [
        ["Stiffness K / B", `${K.toFixed(2)} / ${B.toFixed(2)}`],
        ["Contact Force", `${contactForce.toFixed(1)} N`],
        ["Safety Status", mode === "cbf" ? "CBF Barrier Active 🛡️" : cracked ? "Cracked! 💥" : "Intact 🥚 ✅"],
      ]);
    }

    const timer = setInterval(() => {
      let fx = K * (target.x - ee.x) - B * ee.vx;
      let fy = K * (target.y - ee.y) - B * ee.vy;

      if (mode === "cbf") {
        // Control Barrier Function: h(x) = dist(ee, obs) - R_safe >= 0
        const dx = ee.x - 430;
        const dy = ee.y - 200;
        const d = Math.max(1, Math.hypot(dx, dy));
        const h = d - 62;
        if (h < 35) {
          const push = (35 - h) * 0.45;
          fx += (dx / d) * push;
          fy += (dy / d) * push;
        }
      }

      ee.vx = (ee.vx + fx * 0.16) * 0.88;
      ee.vy = (ee.vy + fy * 0.16) * 0.88;
      ee.x = clamp(ee.x + ee.vx, 70, 560);
      ee.y = clamp(ee.y + ee.vy, 70, 330);

      if (mode === "egg" && ee.x > eggWallX - 18) {
        const pen = ee.x - (eggWallX - 18);
        contactForce = Math.max(0, K * Math.max(0, target.x - (eggWallX - 18)) + pen * 0.45);
        ee.x = eggWallX - 18;
        ee.vx = Math.min(0, ee.vx);
        if (contactForce > 34 && !cracked) {
          cracked = true;
          ctx.status("Too stiff! Lower K for safe compliance!", "danger");
        }
      } else {
        contactForce = Math.hypot(fx, fy) * 0.2;
      }
      render();
    }, 45);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["egg", "🥚 Egg Force"],
          ["cbf", "🛡️ CBF Barrier"],
        ],
        mode,
        (v) => {
          mode = v;
          cracked = false;
          ee = { x: 180, y: 200, vx: 0, vy: 0 };
          render();
        },
      ),
      ctx.chipGroup(
        [
          ["soft", "Soft (K=0.25)"],
          ["med", "Med (0.55)"],
          ["rigid", "Rigid (1.3)"],
        ],
        "soft",
        (v) => {
          K = v === "soft" ? 0.25 : v === "med" ? 0.55 : 1.3;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("↺ Fresh Egg / Reset", () => {
        cracked = false;
        ee = { x: 180, y: 200, vx: 0, vy: 0 };
        target = { x: 350, y: 200 };
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 6.8 (Preserved): Multi-Robot Consensus & Swarm RL
  function mountSwarmRL(ctx) {
    const svg = ctx.svg("Multi-agent swarm consensus and RL formation", "0 0 640 400");
    ctx.stage.append(svg);

    let target = { x: 460, y: 195 };
    let cohesion = 0.015;
    let alignment = 0.08;
    let separation = 1.8;
    let collisions = 0;

    let agents = Array.from({ length: 6 }, (_, i) => ({
      x: 95 + (i % 2) * 45,
      y: 110 + Math.floor(i / 2) * 85,
      vx: 1.5,
      vy: 0,
    }));

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "#2563eb", "stroke-width": 2 });
    const swarmLayer = ctx.shape(svg, "g", {});

    const beaconHandle = ctx.handle(svg, target.x, target.y, {
      color: "#eab308",
      r: 15,
      hitR: 25,
      label: "⭐",
      pulse: true,
      attrs: { "aria-label": "Drag swarm target star" },
      onDrag: (x, y) => {
        target = { x: clamp(x, 60, 580), y: clamp(y, 50, 350) };
        render();
      },
    });

    function render() {
      moveHandle(beaconHandle, target.x, target.y);
      swarmLayer.replaceChildren();
      for (let i = 0; i < agents.length; i++) {
        for (let j = i + 1; j < agents.length; j++) {
          if (Math.hypot(agents[i].x - agents[j].x, agents[i].y - agents[j].y) < 120) {
            ctx.shape(swarmLayer, "line", { x1: agents[i].x, y1: agents[i].y, x2: agents[j].x, y2: agents[j].y, stroke: "var(--rob-sky)", opacity: 0.5, "stroke-width": 1.8 });
          }
        }
      }
      agents.forEach((a, idx) => {
        ctx.shape(swarmLayer, "circle", { cx: a.x, cy: a.y, r: 14, fill: "#2563eb", stroke: "#ffffff", "stroke-width": 2.5 });
        ctx.shape(swarmLayer, "line", { x1: a.x, y1: a.y, x2: a.x + a.vx * 8, y2: a.y + a.vy * 8, stroke: "#fde047", "stroke-width": 2.5 });
        ctx.shape(swarmLayer, "text", { x: a.x, y: a.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff", text: String(idx + 1) });
      });

      const meanDist = agents.reduce((s, a) => s + Math.hypot(a.x - target.x, a.y - target.y), 0) / agents.length;
      setReadout(ctx, [
        ["Mean Dist to ⭐", `${Math.round(meanDist)} px`],
        ["Collisions", String(collisions)],
        ["Policy", separation > 1.2 ? "Safe Formation ✅" : "Tight Cluster ⚠️"],
      ]);
    }

    const timer = setInterval(() => {
      const cx = agents.reduce((s, a) => s + a.x, 0) / agents.length;
      const cy = agents.reduce((s, a) => s + a.y, 0) / agents.length;
      const mvx = agents.reduce((s, a) => s + a.vx, 0) / agents.length;
      const mvy = agents.reduce((s, a) => s + a.vy, 0) / agents.length;

      agents.forEach((a, i) => {
        let fx = (cx - a.x) * cohesion + (mvx - a.vx) * alignment + (target.x - a.x) * 0.012;
        let fy = (cy - a.y) * cohesion + (mvy - a.vy) * alignment + (target.y - a.y) * 0.012;
        agents.forEach((b, j) => {
          if (i === j) return;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < 44 && d > 0.1) {
            fx += (dx / d) * separation * (44 - d) * 0.12;
            fy += (dy / d) * separation * (44 - d) * 0.12;
          }
          if (d < 24 && i < j) collisions++;
        });
        a.vx = clamp(a.vx + fx * 0.2, -3.5, 3.5);
        a.vy = clamp(a.vy + fy * 0.2, -3.5, 3.5);
        a.x = clamp(a.x + a.vx, 30, 610);
        a.y = clamp(a.y + a.vy, 30, 370);
      });
      render();
    }, 50);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["balanced", "Safe Swarm"],
          ["tight", "High Cohesion"],
          ["spread", "High Separation"],
        ],
        "balanced",
        (v) => {
          if (v === "balanced") { cohesion = 0.015; alignment = 0.08; separation = 1.8; }
          else if (v === "tight") { cohesion = 0.045; alignment = 0.12; separation = 0.5; }
          else { cohesion = 0.008; alignment = 0.06; separation = 3.2; }
          render();
        },
      ),
      ctx.btn("↺ Reset Swarm", () => {
        collisions = 0;
        agents = Array.from({ length: 6 }, (_, i) => ({
          x: 95 + (i % 2) * 45,
          y: 110 + Math.floor(i / 2) * 85,
          vx: 1.5,
          vy: 0,
        }));
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  const chapters = [
    {
      id: "hindley-milner-types",
      tier: "ms",
      icon: "🔠",
      title: "Hindley-Milner Inference",
      prompt: "Pick lambda expressions and step unification to infer principal polymorphic types!",
      speech: {
        en: "Hindley-Milner deduces exact polymorphic types with zero manual type annotations!",
        fr: "Hindley-Milner déduit le type polymorphe exact par unification sans annotations!",
        zh: "Hindley-Milner通过合一算法自动推导出最一般的多态类型！",
        yue: "Hindley-Milner透過合一演算法自動推導出最通用嘅多態類型！",
      },
      biggerIdea: {
        summary: "By assigning fresh type variables (α, β) and solving equality constraints via Robinson unification, the compiler catches type bugs before code ever runs.",
        formula: "Γ ⊢ e : τ   (Algorithm W + Occurs Check)",
        note: "Try λf. λx. f (f x) to see Church numeral 2 infer (β → β) → β → β.",
      },
      mount: mountHindleyMilnerTypes,
    },
    {
      id: "compiler-ssa-coloring",
      tier: "ms",
      icon: "🎨",
      title: "Compiler SSA & Graph Color",
      prompt: "Tap interference graph nodes to color variables into k CPU registers with zero spills!",
      speech: {
        en: "Overlapping variable lifetimes cannot share a CPU register—that turns allocation into graph coloring!",
        fr: "Deux variables vivantes ensemble ne peuvent partager un registre—c'est du coloriage de graphe!",
        zh: "生命周期重叠的变量不能共用寄存器，寄存器分配于是等价于图着色！",
        yue: "生存時間重疊嘅變數唔可以共用寄存器，所以寄存器分配就係圖著色！",
      },
      biggerIdea: {
        summary: "Static Single Assignment (SSA) builds crisp live intervals; any two overlapping intervals share an edge in the interference graph and need distinct register colors.",
        formula: "χ(G_interference) ≤ k_regs ⇒ Zero Memory Spills",
        note: "Notice k=2 forces a spill conflict on the 3-clique (v₁, v₂, v₃), while k=3 succeeds cleanly.",
      },
      mount: mountCompilerSsaColoring,
    },
    {
      id: "gc-mark-sweep-gen",
      tier: "ms",
      icon: "🧹",
      title: "GC Mark-Sweep vs Gen",
      prompt: "Toggle Root pins and run Mark-Sweep vs Generational GC to reclaim cyclic garbage!",
      speech: {
        en: "Tracing garbage collectors walk from roots to mark live objects and sweep unreachable cycles!",
        fr: "Le ramasse-miettes parcourt les racines pour marquer le vivant et libérer les cycles!",
        zh: "追踪式垃圾回收从根指针出发标记可达对象，轻松回收互相引用的孤立环！",
        yue: "追蹤式垃圾回收由根節點出發標記可達物件，輕鬆清走互相指住嘅死環！",
      },
      biggerIdea: {
        summary: "Simple reference counting fails on cycles (D ⇄ E). Tracing Mark-Sweep frees any subgraph unreachable from stack/global roots.",
        formula: "Live = Reachable(Roots)   |   Generational Minor scans Young only",
        note: "Notice D and E form an unreachable cycle that Mark-Sweep reclaims immediately.",
      },
      mount: mountGcMarkSweepGen,
    },
    {
      id: "lockfree-cas-aba",
      tier: "phd",
      icon: "💍",
      title: "Lock-Free CAS & ABA Bug",
      prompt: "Step CAS interleavings to trigger an ABA pointer reuse bug, then fix with version tags!",
      speech: {
        en: "Comparing pointers alone misses when memory is popped, freed, and pushed at the same address!",
        fr: "Comparer seulement l'adresse rate l'effet ABA; un compteur de version le corrige!",
        zh: "只比较指针地址会掉进ABA陷阱，给指针加上递增版本号就能彻底防止！",
        yue: "淨係比較指標地址會中ABA伏，加埋版本編號一齊CAS就安全晒！",
      },
      biggerIdea: {
        summary: "Wait-free and lock-free stacks rely on atomic Compare-And-Swap (CAS). Double-wide CAS ⟨pointer, version⟩ ensures stale threads detect intermediate reuse.",
        formula: "CAS(&head, ⟨A, v₁⟩, ⟨B, v₁+1⟩)",
        note: "Run Plain CAS first to witness corruption, then switch to Tagged CAS.",
      },
      mount: mountLockfreeCasAba,
    },
    {
      id: "pose-graph-slam",
      tier: "phd",
      icon: "📍",
      title: "Pose-Graph SLAM Optimization",
      prompt: "Drag the drifted loop pose x₅ and run Gauss-Newton optimization to snap drift shut!",
      speech: {
        en: "Loop-closure constraints pull drifted robot trajectories back into global consistency!",
        fr: "Les contraintes de fermeture de boucle corrigent la dérive globale par Gauss-Newton!",
        zh: "回环约束通过非线性最小二乘把整条漂移轨迹拉回全局一致！",
        yue: "閉環約束透過非線性最小二乘將成條漂移軌跡拉返去全局一致！",
      },
      biggerIdea: {
        summary: "Odometry accumulates drift along loops. Recognizing a revisited landmark x₅ ≈ x₀ creates a factor-graph residual minimized over all poses simultaneously.",
        formula: "x* = argmin_x Σ_{(i,j)} e_ij(x)ᵀ Ω_ij e_ij(x)",
        note: "Watch intermediate poses x₁..x₄ smoothly distribute the correction around the ring.",
      },
      mount: mountPoseGraphSlam,
    },
    {
      id: "vio-imu-preint",
      tier: "phd",
      icon: "📡",
      title: "VIO IMU Preintegration",
      prompt: "Drag gyro bias b_g and toggle camera keyframe spacing to compare IMU-only vs VIO!",
      speech: {
        en: "Visual-inertial odometry fuses high-rate IMU preintegration with crisp camera keyframes!",
        fr: "L'odométrie visuo-inertielle fusionne l'IMU préintégré aux images clés de caméra!",
        zh: "视觉惯性里程计将高频IMU预积分与稀疏相机关键帧紧耦合融合！",
        yue: "視覺慣性里程計將高頻IMU預積分同相機關鍵幀緊密融合，壓低漂移！",
      },
      biggerIdea: {
        summary: "Integrating noisy IMU accelerations drifts quadratically over seconds; camera keyframes bound drift while IMU bridges fast motion between frames.",
        formula: "Δp_ij = ∬ R(t)(a_m − b_a) dt²   on manifold SE(3)",
        note: "Increase gyro bias b_g to see IMU-only diverge while VIO stays anchored.",
      },
      mount: mountVioImuPreint,
    },
    {
      id: "impedance-control",
      tier: "ms",
      icon: "🛡️",
      title: "Impedance & CBF Safety",
      prompt: "Drag the target behind the egg or obstacle and tune stiffness K and CBF safety barrier!",
      speech: {
        en: "Soft impedance and control barrier functions keep contact forces safe!",
        fr: "L'impédance souple et les barrières CBF garantissent des contacts sûrs!",
        zh: "柔顺阻抗控制与控制障碍函数共同保证人机与环境接触安全！",
        yue: "柔順阻抗控制同控制障礙函數一齊確保機械人接觸安全！",
      },
      biggerIdea: {
        summary: "Impedance control models virtual spring-damper compliance; Control Barrier Functions (CBFs) enforce forward invariance of a safe set h(x) ≥ 0.",
        formula: "F_ext = K(x_d − x) + B(ẋ_d − ẋ)   |   ḣ(x, u) ≥ −α(h(x))",
        note: "Switch between 🥚 Egg Force and 🛡️ CBF Barrier to test both safety paradigms.",
      },
      mount: mountImpedanceControl,
    },
    {
      id: "swarm-rl",
      tier: "phd",
      icon: "🐝",
      title: "Swarm Consensus & RL",
      prompt: "Drag the target star and tune cohesion, alignment, and separation weights!",
      speech: {
        en: "Six robots coordinate by balancing cohesion, alignment, and collision avoidance.",
        fr: "Six robots se coordonnent par cohésion, alignement et séparation.",
        zh: "六个机器人通过聚合、对齐与避碰权重实现群体协同。",
        yue: "六部機械人透過聚合、對齊同避碰權重實現群體協同。",
      },
      biggerIdea: {
        summary: "Decentralized multi-agent consensus combines local attraction, velocity alignment, and repulsive potential fields to reach goals collision-free.",
        formula: "u_i = w_c(x̄−x_i) + w_a(v̄−v_i) + w_s Σ (x_i−x_j)/‖x_i−x_j‖²",
        note: "High cohesion with low separation triggers collisions; balanced weights converge cleanly.",
      },
      mount: mountSwarmRL,
    },
  ].map((c) => ({ ...c, mount: (ctx) => c.mount(wrapCtx(ctx)) }));

  S.registerUnit("robotics", "u6-compilers-autonomy", chapters);
})();
