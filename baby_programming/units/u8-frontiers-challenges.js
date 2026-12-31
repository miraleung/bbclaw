/* Unit 8 (Extra Material · 3–6 through PhD): Rovers, Fleet MAPF, Git DAG, Compilers & Quantum (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.RoboticsKit;
  const { clamp, fmt, normAngle, playWin, wrapCtx, moveHandle, setReadout, ctrlRow, callout } = K;

  // 8.1 (Preserved ID: ultrasonic-avoid): Mars Rover Hazard Sonar (3-6, isExtra)
  function mountUltrasonicAvoid(ctx) {
    const svg = ctx.svg("Mars rover ultrasonic hazard avoidance arena", "0 0 640 400");
    ctx.stage.append(svg);

    let bot = { x: 85, y: 200, theta: 0 };
    const goal = { x: 560, y: 200 };
    const boulders = [
      { x: 245, y: 200, r: 28 },
      { x: 375, y: 125, r: 28 },
      { x: 400, y: 275, r: 28 },
    ];
    let won = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-coral-soft)", stroke: "var(--rob-coral)", "stroke-width": 2 });
    const arenaLayer = ctx.shape(svg, "g", {});

    const boulderHandles = boulders.map((cr, idx) =>
      ctx.handle(svg, cr.x, cr.y, {
        color: "#b45309",
        r: 22,
        hitR: 25,
        label: "🌑",
        pulse: idx === 0,
        attrs: { "aria-label": `Drag Mars boulder ${idx + 1}` },
        onDrag: (x, y) => {
          cr.x = clamp(x, 120, 510);
          cr.y = clamp(y, 50, 350);
          render();
        },
      }),
    );

    function castRay(ang, maxDist = 180) {
      for (let d = 12; d <= maxDist; d += 4) {
        const px = bot.x + Math.cos(ang) * d;
        const py = bot.y + Math.sin(ang) * d;
        if (px < 18 || px > 622 || py < 18 || py > 382) return d;
        for (const cr of boulders) {
          if (Math.hypot(px - cr.x, py - cr.y) <= cr.r) return d;
        }
      }
      return maxDist;
    }

    function render() {
      boulders.forEach((cr, i) => moveHandle(boulderHandles[i], cr.x, cr.y));

      const dL = castRay(bot.theta - 0.52);
      const dC = castRay(bot.theta);
      const dR = castRay(bot.theta + 0.52);

      arenaLayer.replaceChildren();
      ctx.shape(arenaLayer, "text", { x: goal.x, y: goal.y + 10, "text-anchor": "middle", "font-size": 34, text: "🏁" });

      [
        [-0.52, dL],
        [0, dC],
        [0.52, dR],
      ].forEach(([off, dist]) => {
        const a = bot.theta + off;
        const ex = bot.x + Math.cos(a) * dist;
        const ey = bot.y + Math.sin(a) * dist;
        ctx.shape(arenaLayer, "line", {
          x1: bot.x,
          y1: bot.y,
          x2: ex,
          y2: ey,
          stroke: dist < 85 ? "#ef4444" : "#0ea5e9",
          "stroke-width": 3,
          "stroke-dasharray": "6 4",
        });
        ctx.shape(arenaLayer, "circle", { cx: ex, cy: ey, r: 5, fill: dist < 85 ? "#ef4444" : "#0284c7" });
      });

      ctx.shape(arenaLayer, "circle", { cx: bot.x, cy: bot.y, r: 20, fill: "#22c55e", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(arenaLayer, "circle", { cx: bot.x + Math.cos(bot.theta) * 10, cy: bot.y + Math.sin(bot.theta) * 10, r: 5, fill: "#ffffff" });

      setReadout(ctx, [
        ["Left / Center / Right", `${Math.round(dL)} / ${Math.round(dC)} / ${Math.round(dR)} cm`],
        ["Rover Status", won ? "Base Reached 🏁 ✅" : "Navigating Mars…"],
      ]);
    }

    const timer = setInterval(() => {
      if (won) return;
      const dL = castRay(bot.theta - 0.52);
      const dC = castRay(bot.theta);
      const dR = castRay(bot.theta + 0.52);
      const toGoal = Math.atan2(goal.y - bot.y, goal.x - bot.x);
      let turn = normAngle(toGoal - bot.theta) * 0.08;
      if (dC < 95 || dL < 70 || dR < 70) turn = dL > dR ? -0.14 : 0.14;
      bot.theta += turn;
      bot.x = clamp(bot.x + Math.cos(bot.theta) * 3.6, 30, 610);
      bot.y = clamp(bot.y + Math.sin(bot.theta) * 3.6, 30, 370);
      if (Math.hypot(bot.x - goal.x, bot.y - goal.y) < 30) {
        won = true;
        playWin(ctx);
        ctx.status("Mars Rover dodged all boulders and reached base!", "good");
      }
      render();
    }, 50);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("↺ Restart Rover", () => {
        bot = { x: 85, y: 200, theta: 0 };
        won = false;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    );
    render();
  }

  // 8.2: Warehouse Multi-Robot Routing (MAPF)
  function mountWarehouseFleetRouting(ctx) {
    const svg = ctx.svg("Warehouse multi-robot reservation grid", "0 0 640 400");
    ctx.stage.append(svg);

    let tStep = 0;
    let mapfMode = "reserved"; // "reserved" | "naive"
    const ROUTES = [
      { id: "B1", col: "#0369a1", pts: [[1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2]] },
      { id: "B2", col: "#166534", pts: [[4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [4, 4]] },
      { id: "B3", col: "#b45309", pts: [[6, 4], [5, 4], [4, 4], [3, 4], [2, 4], [1, 4]] },
    ];
    // With time-space reservation, B2 waits 1 tick at (4,1) so B1 clears (4,2) safely!
    const RESERVED_B2 = [[4, 0], [4, 1], [4, 1], [4, 2], [4, 3], [4, 4]];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function posAt(botIdx, t) {
      if (mapfMode === "reserved" && botIdx === 1) return RESERVED_B2[t];
      return ROUTES[botIdx].pts[t];
    }

    function render() {
      layer.replaceChildren();
      const ox = 86;
      const oy = 48;
      const cw = 64;
      const ch = 60;

      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 7; c++) {
          ctx.shape(layer, "rect", { x: ox + c * cw, y: oy + r * ch, width: cw - 4, height: ch - 4, rx: 8, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 1.2 });
        }
      }

      const positions = ROUTES.map((_, idx) => posAt(idx, tStep));
      const crash =
        positions[0][0] === positions[1][0] && positions[0][1] === positions[1][1] ||
        positions[1][0] === positions[2][0] && positions[1][1] === positions[2][1];

      ROUTES.forEach((b, idx) => {
        const [c, r] = positions[idx];
        const cx = ox + c * cw + (cw - 4) / 2;
        const cy = oy + r * ch + (ch - 4) / 2;
        ctx.shape(layer, "circle", { cx, cy, r: 20, fill: crash && idx < 2 ? "var(--rob-coral)" : b.col, stroke: "#ffffff", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "#ffffff", text: b.id });
      });

      callout(ctx, layer, 320, 366, crash ? "COLLISION at (4,2)! Switch to Reserved MAPF to yield!" : `Time t=${tStep}: All 3 bots hold unique (x, y, t) cells ✅`, {
        bg: crash ? "var(--rob-coral-soft)" : "var(--rob-green-soft)",
        stroke: crash ? "var(--rob-coral)" : "var(--rob-green)",
      });

      setReadout(ctx, [
        ["Time Tick t", `${tStep} / 5`],
        ["Planner", mapfMode === "reserved" ? "Space-Time Reserved" : "Naive Independent"],
        ["Crossings", crash ? "Collision! 💥" : "Zero Collisions ✅"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["reserved", "🛡️ Reserved (x,y,t)"],
          ["naive", "⚠️ Naive (No Yield)"],
        ],
        mapfMode,
        (v) => {
          mapfMode = v;
          tStep = 0;
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("⏭ Step Tick", () => {
        tStep = (tStep + 1) % 6;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    );
    render();
  }

  // 8.3: Git DAG 3-Way Merge & Rebase
  function mountGitDagRebase(ctx) {
    const svg = ctx.svg("Git commit DAG 3-way merge vs rebase", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "diverged"; // "diverged" | "merge" | "rebase"
    let extraMain = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-green-soft)", stroke: "var(--rob-green)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function drawCommit(x, y, lbl, col, bg) {
      ctx.shape(layer, "circle", { cx: x, cy: y, r: 22, fill: bg, stroke: col, "stroke-width": 3 });
      ctx.shape(layer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--rob-ink)", text: lbl });
    }

    function render() {
      layer.replaceChildren();
      // Base C0 -> C1 -> main C2 (+ optional C3)
      ctx.shape(layer, "line", { x1: 80, y1: 140, x2: 195 + extraMain * 95, y2: 140, stroke: "var(--rob-sky)", "stroke-width": 4 });
      drawCommit(80, 140, "C0", "var(--rob-sky)", "var(--rob-card)");
      drawCommit(195, 140, "C1", "var(--rob-sky)", "var(--rob-card)");
      drawCommit(310, 140, "M1", "var(--rob-sky)", "var(--rob-sky-soft)");
      if (extraMain > 0) drawCommit(405, 140, "M2", "var(--rob-sky)", "var(--rob-sky-soft)");

      const mainTipX = extraMain > 0 ? 405 : 310;
      if (mode === "diverged" || mode === "merge") {
        ctx.shape(layer, "path", { d: "M 195 140 Q 240 245 310 245 L 415 245", fill: "none", stroke: "var(--rob-amber)", "stroke-width": 4 });
        drawCommit(310, 245, "F1", "var(--rob-amber)", "var(--rob-amber-soft)");
        drawCommit(415, 245, "F2", "var(--rob-amber)", "var(--rob-amber-soft)");
        if (mode === "merge") {
          ctx.shape(layer, "line", { x1: mainTipX, y1: 140, x2: 530, y2: 140, stroke: "var(--rob-green)", "stroke-width": 4 });
          ctx.shape(layer, "line", { x1: 415, y1: 245, x2: 530, y2: 140, stroke: "var(--rob-green)", "stroke-width": 4 });
          drawCommit(530, 140, "Mrg", "var(--rob-green)", "var(--rob-green-soft)");
        }
      } else {
        // Rebase: replay F1', F2' linearly after mainTipX
        ctx.shape(layer, "line", { x1: mainTipX, y1: 140, x2: mainTipX + 170, y2: 140, stroke: "var(--rob-violet)", "stroke-width": 4 });
        drawCommit(mainTipX + 85, 140, "F1'", "var(--rob-violet)", "var(--rob-violet-soft)");
        drawCommit(mainTipX + 170, 140, "F2'", "var(--rob-violet)", "var(--rob-violet-soft)");
      }

      callout(ctx, layer, 320, 344, mode === "merge" ? "3-Way Merge preserves true branch topology via 2-parent commit" : mode === "rebase" ? "Rebase replays commits on top of main for a clean linear history" : "Diverged from common ancestor LCA = C1", {
        fontSize: 12,
      });

      setReadout(ctx, [
        ["History Shape", mode === "rebase" ? "Linear DAG" : mode === "merge" ? "Diamond 3-Way" : "Branched"],
        ["Common LCA", "C1"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["diverged", "🌿 Diverged"],
          ["merge", "🔀 3-Way Merge"],
          ["rebase", "➡️ Rebase Linear"],
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("+ Commit on main", () => {
        extraMain = extraMain ? 0 : 1;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 8.4: Compiler Dead-Code & Constant-Folding Optimizer
  function mountCompilerDceFold(ctx) {
    const svg = ctx.svg("Compiler constant folding and dead-code elimination", "0 0 640 400");
    ctx.stage.append(svg);

    let foldOn = false;
    let dceOn = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function buildIR() {
      const lines = [
        { txt: foldOn ? "t1 = 10   // folded 2*5" : "t1 = 2 * 5", dead: dceOn },
        { txt: foldOn ? "t2 = 13   // folded 10+3" : "t2 = t1 + 3", dead: false },
        { txt: "unused = 99 * x", dead: dceOn },
        { txt: foldOn ? "if (true) goto L_ok" : "if (t2 > 0) goto L_ok", dead: dceOn },
        { txt: "dead_err = -1", dead: dceOn },
        { txt: "L_ok: return t2", dead: false },
      ];
      return lines;
    }

    function render() {
      const ir = buildIR();
      const kept = ir.filter((l) => !l.dead).length;
      layer.replaceChildren();
      callout(ctx, layer, 320, 40, "Toggle compiler passes to fold constants & eliminate dead instructions!", { fontSize: 12 });

      ir.forEach((ln, idx) => {
        const y = 72 + idx * 48;
        ctx.shape(layer, "rect", {
          x: 64,
          y,
          width: 512,
          height: 40,
          rx: 10,
          fill: ln.dead ? "var(--rob-coral-soft)" : "var(--rob-card)",
          stroke: ln.dead ? "var(--rob-coral)" : "var(--rob-accent)",
          "stroke-width": 1.8,
          opacity: ln.dead ? 0.45 : 1,
        });
        ctx.shape(layer, "text", {
          x: 86,
          y: y + 25,
          "font-size": 14,
          "font-weight": 800,
          fill: "var(--rob-ink)",
          text: `${idx + 1}:  ${ln.txt}${ln.dead ? "   [ELIMINATED]" : ""}`,
        });
      });

      setReadout(ctx, [
        ["Constant Fold", foldOn ? "ON ✅" : "OFF"],
        ["Dead-Code Elim", dceOn ? "ON ✅" : "OFF"],
        ["Active IR Ops", `${kept} / 6`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Fold Constants", () => { foldOn = !foldOn; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Eliminate Dead Code", () => { dceOn = !dceOn; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ Unoptimized", () => { foldOn = false; dceOn = false; render(); }),
    ]);
    render();
  }

  // 8.5: Challenge Lab: Beat PID Overshoot with LQR / MPC
  function mountPidVsLqrMpcLab(ctx) {
    const svg = ctx.svg("Controller benchmark PID vs LQR vs MPC", "0 0 640 400");
    ctx.stage.append(svg);

    let ctrl = "pid"; // "pid" | "lqr" | "mpc"
    let targetStep = 1.0; // draggable via handle in [0.4 .. 1.2]

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-amber-soft)", stroke: "var(--rob-amber)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const baseY = 312;
    const scaleY = 165;
    const yFromVal = (val) => baseY - val * scaleY;
    const valFromY = (y) => clamp((baseY - y) / scaleY, 0.4, 1.2);

    const hTarget = ctx.handle(handleLayer, 565, yFromVal(targetStep), {
      color: "var(--rob-sky)",
      r: 13,
      hitR: 25,
      label: "x*",
      pulse: true,
      attrs: { "aria-label": "Drag target step reference x*" },
      onDrag: (_x, y) => {
        targetStep = valFromY(y);
        render();
      },
    });

    function sim(kind) {
      let x = 0;
      let v = 0;
      let integ = 0;
      let prevE = targetStep;
      const dt = 0.06;
      const pts = [];
      let peak = 0;
      for (let i = 0; i <= 80; i++) {
        const e = targetStep - x;
        let u = 0;
        if (kind === "pid") {
          integ += e * dt;
          u = 4.2 * e + 1.4 * integ + 0.7 * ((e - prevE) / dt);
        } else if (kind === "lqr") {
          u = 3.2 * e - 2.9 * v;
        } else {
          u = clamp(3.6 * e - 3.3 * v, -2.6, 2.6);
        }
        prevE = e;
        v += u * dt;
        x += v * dt;
        peak = Math.max(peak, x);
        pts.push({ i, x });
      }
      return { pts, overshootPct: Math.max(0, Math.round(((peak - targetStep) / targetStep) * 100)) };
    }

    function render() {
      moveHandle(hTarget, 565, yFromVal(targetStep));
      layer.replaceChildren();
      const targetY = yFromVal(targetStep);
      const x0 = 60;
      const w = 520;

      ctx.shape(layer, "rect", { x: 44, y: 54, width: 552, height: 292, rx: 16, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 1.8 });
      ctx.shape(layer, "line", { x1: x0, y1: targetY, x2: x0 + w, y2: targetY, stroke: "var(--rob-muted)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "line", { x1: x0, y1: baseY, x2: x0 + w, y2: baseY, stroke: "var(--rob-line-strong)", "stroke-width": 1.5 });

      const activeSim = sim(ctrl);
      const d = activeSim.pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${fmt(x0 + (idx / 80) * w, 1)} ${fmt(clamp(baseY - p.x * scaleY, 64, 336), 1)}`).join(" ");
      ctx.shape(layer, "path", {
        d,
        fill: "none",
        stroke: activeSim.overshootPct > 10 ? "var(--rob-coral)" : "var(--rob-green)",
        "stroke-width": 4,
      });

      callout(ctx, layer, 320, 36, `Challenge: Keep Overshoot < 5%! (${ctrl.toUpperCase()} = ${activeSim.overshootPct}%)`, {
        bg: activeSim.overshootPct <= 5 ? "var(--rob-green-soft)" : "var(--rob-coral-soft)",
        stroke: activeSim.overshootPct <= 5 ? "var(--rob-green)" : "var(--rob-coral)",
      });

      setReadout(ctx, [
        ["Controller / x*", `${ctrl.toUpperCase()} / ${fmt(targetStep, 2)}`],
        ["Overshoot M_p", `${activeSim.overshootPct}% ${activeSim.overshootPct <= 5 ? "🏆" : "⚠️"}`],
        ["Final Error", `${Math.abs(targetStep - activeSim.pts.at(-1).x).toFixed(3)}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["pid", "PID (Overshoots)"],
          ["lqr", "LQR Optimal"],
          ["mpc", "MPC Constrained"],
        ],
        ctrl,
        (v) => {
          ctrl = v;
          if (v !== "pid") playWin(ctx);
          else ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 8.6: Self-Healing Raft Cluster Partition
  function mountRaftSplitBrain(ctx) {
    const svg = ctx.svg("Raft network partition split-brain safety", "0 0 640 400");
    ctx.stage.append(svg);

    let partitioned = true;
    let majLog = 2;
    let minLog = 2;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      if (partitioned) {
        ctx.shape(layer, "line", { x1: 265, y1: 54, x2: 265, y2: 346, stroke: "var(--rob-coral)", "stroke-width": 4, "stroke-dasharray": "8 6" });
        callout(ctx, layer, 265, 36, "⚡ PARTITION: 2 Nodes | 3 Nodes", { bg: "var(--rob-coral-soft)", stroke: "var(--rob-coral)" });
      } else {
        callout(ctx, layer, 320, 36, "🌐 CLUSTER HEALED: All 5 Nodes Synced!", { bg: "var(--rob-green-soft)", stroke: "var(--rob-green)" });
      }

      const nodes = [
        { id: "N1", x: 120, y: 130, log: minLog, maj: false },
        { id: "N2", x: 120, y: 265, log: minLog, maj: false },
        { id: "N3 👑", x: 430, y: 110, log: majLog, maj: true },
        { id: "N4", x: 525, y: 215, log: majLog, maj: true },
        { id: "N5", x: 400, y: 295, log: majLog, maj: true },
      ];
      nodes.forEach((n) => {
        ctx.shape(layer, "circle", {
          cx: n.x,
          cy: n.y,
          r: 36,
          fill: !partitioned || n.maj ? "var(--rob-green-soft)" : "var(--rob-amber-soft)",
          stroke: !partitioned || n.maj ? "var(--rob-green)" : "var(--rob-amber)",
          "stroke-width": 2.5,
        });
        ctx.shape(layer, "text", { x: n.x, y: n.y - 4, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--rob-ink)", text: n.id });
        ctx.shape(layer, "text", { x: n.x, y: n.y + 15, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rob-muted)", text: `log:${n.log}` });
      });

      setReadout(ctx, [
        ["Partition", partitioned ? "Split (2 vs 3)" : "Healed (5/5)"],
        ["Majority Log", String(majLog)],
        ["Minority Log", String(minLog)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Write Majority (Commits!)", () => {
        majLog++;
        if (!partitioned) minLog = majLog;
        playWin(ctx);
        render();
      }, { primary: true }),
      ctx.btn("Write Minority (Blocked)", () => {
        if (partitioned) {
          ctx.status("Stalled! Minority (2/5) cannot reach quorum 3.", "warn");
          ctx.sfx.pop();
        } else {
          majLog++;
          minLog = majLog;
          playWin(ctx);
        }
        render();
      }),
      ctx.btn(partitioned ? "🩹 Heal Network" : "⚡ Cut Network", () => {
        partitioned = !partitioned;
        if (!partitioned) minLog = majLog;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 8.7: DNS / BGP Prefix-Trie Longest Match
  function mountBgpPrefixTrie(ctx) {
    const svg = ctx.svg("BGP longest-prefix radix trie lookup", "0 0 640 400");
    ctx.stage.append(svg);

    const PACKETS = [
      { ip: "1010", match: "101*", hop: "AS-Tokyo" },
      { ip: "1001", match: "10*", hop: "AS-Ottawa" },
      { ip: "1110", match: "1*", hop: "AS-Default" },
      { ip: "0101", match: "0*", hop: "AS-Zurich" },
    ];
    let pktIdx = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-accent)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function render() {
      const p = PACKETS[pktIdx];
      layer.replaceChildren();
      callout(ctx, layer, 320, 38, `Packet Prefix: ${p.ip}  →  Longest Match "${p.match}" (${p.hop})`, { bg: "var(--rob-card)", stroke: "var(--rob-accent)" });

      const nodes = [
        { id: "root", x: 320, y: 88, lbl: "Root", match: true },
        { id: "0", x: 170, y: 175, lbl: "0* (Zurich)", match: p.ip.startsWith("0") },
        { id: "1", x: 450, y: 175, lbl: "1* (Default)", match: p.ip.startsWith("1") },
        { id: "10", x: 365, y: 262, lbl: "10* (Ottawa)", match: p.ip.startsWith("10") },
        { id: "11", x: 535, y: 262, lbl: "11*", match: p.ip.startsWith("11") },
        { id: "101", x: 430, y: 344, lbl: "101* (Tokyo)", match: p.ip.startsWith("101") },
      ];
      const edges = [
        ["root", "0", "0"],
        ["root", "1", "1"],
        ["1", "10", "0"],
        ["1", "11", "1"],
        ["10", "101", "1"],
      ];
      const byId = new Map(nodes.map((n) => [n.id, n]));
      edges.forEach(([u, v]) => {
        const a = byId.get(u);
        const b = byId.get(v);
        ctx.shape(layer, "line", {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: b.match ? "var(--rob-green)" : "var(--rob-line)",
          "stroke-width": b.match ? 3.5 : 2,
        });
      });

      nodes.forEach((n) => {
        ctx.shape(layer, "rect", {
          x: n.x - 54,
          y: n.y - 20,
          width: 108,
          height: 40,
          rx: 12,
          fill: n.match ? "var(--rob-green-soft)" : "var(--rob-card)",
          stroke: n.match ? "var(--rob-green)" : "var(--rob-line)",
          "stroke-width": n.match ? 2.8 : 1.6,
        });
        ctx.shape(layer, "text", { x: n.x, y: n.y + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rob-ink)", text: n.lbl });
      });

      setReadout(ctx, [
        ["Address Bits", p.ip],
        ["Longest Prefix", p.match],
        ["Next-Hop AS", p.hop],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        PACKETS.map((p, i) => [String(i), p.ip]),
        "0",
        (v) => {
          pktIdx = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 8.8: Surgical Robot RCM Constraint Kinematics
  function mountSurgicalRcmKinematics(ctx) {
    const svg = ctx.svg("Surgical robot remote center of motion trocar", "0 0 640 400");
    ctx.stage.append(svg);

    const rcm = { x: 320, y: 185 }; // Fixed incision port!
    let tip = { x: 365, y: 310 };

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const hTip = ctx.handle(handleLayer, tip.x, tip.y, {
      color: "var(--rob-coral)",
      r: 13,
      hitR: 25,
      label: "Tip",
      pulse: true,
      attrs: { "aria-label": "Drag surgical tip inside tissue" },
      onDrag: (x, y) => {
        tip.x = clamp(x, 160, 480);
        tip.y = clamp(y, 215, 355);
        render();
      },
    });

    function render() {
      moveHandle(hTip, tip.x, tip.y);
      layer.replaceChildren();

      // Tissue surface line at y=185
      ctx.shape(layer, "rect", { x: 40, y: 185, width: 560, height: 190, rx: 14, fill: "var(--rob-coral-soft)", opacity: 0.45 });
      ctx.shape(layer, "line", { x1: 40, y1: 185, x2: 600, y2: 185, stroke: "var(--rob-coral)", "stroke-width": 3 });

      // Vector from tip through fixed RCM port up to external wrist!
      const dx = rcm.x - tip.x;
      const dy = rcm.y - tip.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      const wrist = { x: rcm.x + ux * 135, y: rcm.y + uy * 135 };

      ctx.shape(layer, "line", { x1: wrist.x, y1: wrist.y, x2: tip.x, y2: tip.y, stroke: "#334155", "stroke-width": 9, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: wrist.x, cy: wrist.y, r: 12, fill: "var(--rob-sky)", stroke: "#ffffff", "stroke-width": 2.5 });
      ctx.shape(layer, "circle", { cx: rcm.x, cy: rcm.y, r: 11, fill: "var(--rob-green)", stroke: "#ffffff", "stroke-width": 2.5 });
      callout(ctx, layer, rcm.x + 88, rcm.y - 20, "Fixed RCM Port (0 Lateral Slip!)", { fontSize: 11 });

      const pitchDeg = Math.round((Math.atan2(tip.x - rcm.x, tip.y - rcm.y) * 180) / Math.PI);
      setReadout(ctx, [
        ["RCM Pivot", `(${rcm.x}, ${rcm.y}) Fixed`],
        ["Insertion Depth", `${Math.round(len)} mm`],
        ["Trocar Tilt", `${pitchDeg}°`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("↺ Center Tip", () => {
        tip = { x: 320, y: 310 };
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 8.9: Quantum Circuit SWAP Routing
  function mountQuantumSwapRouting(ctx) {
    const svg = ctx.svg("Quantum circuit linear coupling SWAP routing", "0 0 640 400");
    ctx.stage.append(svg);

    let map = ["q₀", "q₁", "q₂", "q₃"]; // physical slots 0..3 hold logical qubits
    let swaps = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function adjacentTarget() {
      const i0 = map.indexOf("q₀");
      const i3 = map.indexOf("q₃");
      return Math.abs(i0 - i3) === 1;
    }

    function render() {
      layer.replaceChildren();
      const ready = adjacentTarget();
      callout(ctx, layer, 320, 44, "Goal: Route logical CNOT(q₀, q₃) on a linear 4-qubit chip! Tap a SWAP edge:", { fontSize: 12 });

      // Linear chip topology + clickable SWAP couplers
      for (let i = 0; i < 3; i++) {
        const x1 = 110 + i * 140;
        const x2 = x1 + 140;
        const cx = (x1 + x2) / 2;
        const g = ctx.shape(layer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": `SWAP qubits ${map[i]} and ${map[i + 1]}`,
          style: "cursor:pointer",
        });
        const doSwap = () => {
          [map[i], map[i + 1]] = [map[i + 1], map[i]];
          swaps++;
          if (adjacentTarget()) playWin(ctx);
          else ctx.sfx.pop();
          render();
        };
        g.addEventListener("click", doSwap);
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            doSwap();
          }
        });
        ctx.shape(g, "rect", {
          x: cx - 44,
          y: 122,
          width: 88,
          height: 82,
          rx: 12,
          fill: "transparent",
          "pointer-events": "all",
        });
        ctx.shape(g, "line", { x1, y1: 185, x2, y2: 185, stroke: "var(--rob-violet)", "stroke-width": 5 });
        callout(ctx, g, cx, 145, "⇄ SWAP", { bg: "var(--rob-card)", stroke: "var(--rob-violet)", fontSize: 11 });
      }

      map.forEach((qlbl, phys) => {
        const x = 110 + phys * 140;
        const isTarget = qlbl === "q₀" || qlbl === "q₃";
        ctx.shape(layer, "circle", {
          cx: x,
          cy: 185,
          r: 32,
          fill: isTarget ? (ready ? "var(--rob-green-soft)" : "var(--rob-amber-soft)") : "var(--rob-card)",
          stroke: isTarget ? (ready ? "var(--rob-green)" : "var(--rob-amber)") : "var(--rob-line-strong)",
          "stroke-width": 3,
        });
        ctx.shape(layer, "text", { x, y: 183, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--rob-ink)", text: qlbl });
        ctx.shape(layer, "text", { x, y: 202, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--rob-muted)", text: `P${phys}` });
      });

      callout(ctx, layer, 320, 316, ready ? `CNOT(q₀, q₃) EXECUTED! (${swaps} SWAPs = ${swaps * 3} extra CNOTs)` : "q₀ and q₃ are not neighbors yet — insert SWAP gates!", {
        bg: ready ? "var(--rob-green-soft)" : "var(--rob-card)",
        stroke: ready ? "var(--rob-green)" : "var(--rob-line)",
      });

      setReadout(ctx, [
        ["Qubit Layout", map.join(" — ")],
        ["SWAP Gates", `${swaps} (Optimal = 2)`],
        ["CNOT(q₀,q₃)", ready ? "Adjacent ✅" : "Blocked"],
      ]);
    }

    ctx.controls.append(
      ctx.btn("↺ Reset Layout", () => {
        map = ["q₀", "q₁", "q₂", "q₃"];
        swaps = 0;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  const chapters = [
    {
      id: "ultrasonic-avoid",
      tier: "3-6",
      isExtra: true,
      icon: "📡",
      title: "Mars Rover Hazard Sonar",
      prompt: "Drag Mars boulders into the arena; 3 sonar beams steer the rover to base!",
      speech: {
        en: "Sound waves bounce off Mars boulders so the rover steers safely around obstacles!",
        fr: "Les ondes rebondissent sur les rochers pour guider le rover martien jusqu'au drapeau!",
        zh: "声波碰到火星巨石反射回来，火星车就能绕开障碍安全到达基地！",
        yue: "聲波撞到火星大石反彈返嚟，火星車就會繞開障礙安全去到基地！",
      },
      biggerIdea: {
        summary: "Ultrasonic rangefinders measure time-of-flight (d = c·t/2) across a 3-beam fan, letting the rover choose the clearest steering corridor.",
        formula: "d = (v_sound · t_echo) / 2",
        note: "Narrow cones miss thin obstacles; multi-beam arrays cover the rover's width.",
      },
      mount: mountUltrasonicAvoid,
    },
    {
      id: "warehouse-fleet-routing",
      tier: "7-12",
      isExtra: true,
      icon: "📦",
      title: "Warehouse Fleet Routing",
      prompt: "Step ticks to compare naive bots colliding versus space-time MAPF reservations!",
      speech: {
        en: "Multi-robot warehouses reserve time-space slots so robots pause one tick instead of crashing!",
        fr: "Les entrepôts réservent des créneaux espace-temps pour éviter toute collision!",
        zh: "智能仓库为每台机器人预约时空网格，停等一拍就能零碰撞安全交错！",
        yue: "智能倉庫幫每部機械人預約時空格仔，讓一拍就完全唔會相撞！",
      },
      biggerIdea: {
        summary: "Multi-Agent Path Finding (MAPF) treats time t as a third dimension (x, y, t): yielding for 1 tick at a bottleneck prevents head-on gridlocks.",
        formula: "No conflict iff ∀i≠j, ∀t: pos_i(t) ≠ pos_j(t)",
        note: "Switch to Naive mode and step to t=2 to witness the intersection crash!",
      },
      mount: mountWarehouseFleetRouting,
    },
    {
      id: "git-dag-rebase",
      tier: "hs",
      isExtra: true,
      icon: "🌿",
      title: "Git DAG Merge vs Rebase",
      prompt: "Toggle 3-Way Merge versus Rebase and add commits on main to inspect Git's DAG!",
      speech: {
        en: "Git stores commits as a directed acyclic graph—merge joins branches, rebase replays history!",
        fr: "Git forme un graphe orienté acyclique: merge fusionne, rebase rejoue linéairement!",
        zh: "Git把每次提交存成有向无环图，合并保留分叉而变基把提交重新排成直线！",
        yue: "Git將每次提交存成有向無環圖，Merge保留分叉，Rebase就重新排成一條直線！",
      },
      biggerIdea: {
        summary: "3-Way Merge compares main, feature, and their Lowest Common Ancestor (LCA) C1; Rebase re-applies feature diffs onto the latest main tip.",
        formula: "C' = apply(Feature − LCA(Main, Feature), Main)",
        note: "Never rebase public shared branches because replaying creates brand-new commit hashes!",
      },
      mount: mountGitDagRebase,
    },
    {
      id: "compiler-dce-fold",
      tier: "ug",
      isExtra: true,
      icon: "✂️",
      title: "Compiler Constant Fold & DCE",
      prompt: "Toggle Constant Folding and Dead-Code Elimination passes to shrink IR instructions!",
      speech: {
        en: "Optimizing compilers precompute constants and delete unreachable dead code at compile time!",
        fr: "Le compilateur précalcule les constantes et supprime le code mort avant l'exécution!",
        zh: "优化编译器在编译期折叠常量并删除不可达的死代码，让程序跑得更快！",
        yue: "優化編譯器喺編譯時預先計好常數同刪走死碼，令程式行得更快！",
      },
      biggerIdea: {
        summary: "Constant folding evaluates pure expressions like 2*5 → 10 statically, which exposes constant branches (if true) so Dead-Code Elimination (DCE) can prune unreachable blocks.",
        formula: "Fold(2*5) ⇒ 10  ⇒  Prune unreachable else-blocks",
        note: "Toggle Fold Constants first, then Dead-Code Elim to watch 6 IR ops shrink to 2!",
      },
      mount: mountCompilerDceFold,
    },
    {
      id: "pid-vs-lqr-mpc-lab",
      tier: "ug",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Beat PID Overshoot",
      prompt: "Benchmark PID against LQR and MPC on a lane step to drop overshoot below 5%!",
      speech: {
        en: "Compare reactive PID overshoot against optimal LQR and constrained MPC!",
        fr: "Compare le dépassement PID aux commandes optimales LQR et MPC!",
        zh: "来挑战把超调压到5%以下：对比PID、LQR最优控制与受约束MPC！",
        yue: "挑戰將超調壓低到5%以下：對比PID、LQR最優控制同埋受約束MPC！",
      },
      biggerIdea: {
        summary: "Integral windup in PID overshoots sudden target steps, while LQR and constrained MPC balance position error and velocity damping smoothly within actuator limits.",
        formula: "M_p = max(x(t) − x*) / x* × 100%  ≤ 5%",
        note: "Notice MPC achieves <5% overshoot even with bounded motor torque |u| ≤ 2.6.",
      },
      mount: mountPidVsLqrMpcLab,
    },
    {
      id: "raft-split-brain",
      tier: "ms",
      isExtra: true,
      icon: "⚡",
      title: "Self-Healing Raft Partition",
      prompt: "Test writes on majority vs minority partitions, then heal the network to watch sync!",
      speech: {
        en: "During a network split, only the majority partition can commit—preventing split-brain!",
        fr: "Lors d'une coupure réseau, seule la majorité peut valider—zéro split-brain!",
        zh: "网络分裂时只有多数派分区能提交写入，彻底避免双主脑裂，恢复后自动同步！",
        yue: "網絡斷開時只有多數派分區可以寫入，防止雙主腦裂，接返就自動同步！",
      },
      biggerIdea: {
        summary: "Because a 2-node minority cannot gather 3 votes, Raft guarantees linearizability (CP in CAP theorem) and reconciles minority logs automatically upon heal.",
        formula: "Majority ≥ ⌊5/2⌋ + 1 = 3  ⇒  Unique Commit History",
        note: "Advance Majority log twice, then click Heal Network to watch N1 & N2 catch up!",
      },
      mount: mountRaftSplitBrain,
    },
    {
      id: "bgp-prefix-trie",
      tier: "ms",
      isExtra: true,
      icon: "🌐",
      title: "DNS / BGP Longest-Prefix Trie",
      prompt: "Switch IP bitstrings to trace Longest-Prefix Match down the radix routing trie!",
      speech: {
        en: "Internet routers walk a binary prefix trie and pick the deepest matching subnet route!",
        fr: "Les routeurs parcourent un arbre binaire pour choisir le préfixe le plus long!",
        zh: "互联网路由器沿二进制前缀树逐位匹配，选出最具体的最长前缀路由！",
        yue: "互聯網路由器沿住二進位前綴樹逐位比對，揀出最長最精準嘅路由！",
      },
      biggerIdea: {
        summary: "CIDR routing uses Longest-Prefix Match (LPM): address 1010 matches both 1* and 10* and 101*, so the deepest node 101* (AS-Tokyo) wins.",
        formula: "route(addr) = argmax_{|p|} { p : p ⊑ addr }",
        note: "Hardware TCAMs and compressed radix tries solve LPM in nanoseconds at 100+ Gbps.",
      },
      mount: mountBgpPrefixTrie,
    },
    {
      id: "surgical-rcm-kinematics",
      tier: "phd",
      isExtra: true,
      icon: "🩺",
      title: "Surgical Robot RCM Constraint",
      prompt: "Drag the surgical instrument tip inside tissue while the shaft pivots at the fixed port!",
      speech: {
        en: "Surgical robots enforce a Remote Center of Motion so tools pivot cleanly through one tiny incision!",
        fr: "Un robot chirurgical pivote autour d'un centre déporté RCM sans blesser l'incision!",
        zh: "微创手术机器人通过远程运动中心约束让器械绕微小切口转动而不撕裂组织！",
        yue: "微創手術機械人靠遙距運動中心約束令器械繞住細切口轉動而唔會扯傷組織！",
      },
      biggerIdea: {
        summary: "Minimally invasive surgery restricts the tool shaft to pass through a fixed trocar port p_RCM in workspace, leaving 4 DoF (pitch, yaw, roll, insertion).",
        formula: "p_tip = p_RCM + d · û(θ, φ)   (Zero lateral port velocity)",
        note: "Notice how moving the internal tip left rotates the external wrist right around p_RCM!",
      },
      mount: mountSurgicalRcmKinematics,
    },
    {
      id: "quantum-swap-routing",
      tier: "phd",
      isExtra: true,
      icon: "⚛️",
      title: "Quantum Circuit SWAP Routing",
      prompt: "Tap coupling edges to insert SWAP gates until logical qubits q₀ and q₃ sit side-by-side!",
      speech: {
        en: "Real quantum chips only entangle neighboring qubits, so compilers route gates with SWAPs!",
        fr: "Les puces quantiques n'intriquent que les voisins; le compilateur insère des portes SWAP!",
        zh: "真实量子芯片只支持相邻比特纠缠，编译器必须插入SWAP门把逻辑比特搬到一起！",
        yue: "真實量子晶片只支援相鄰量子位元糾纏，編譯器要插SWAP門將佢哋搬埋一齊！",
      },
      biggerIdea: {
        summary: "Physical coupling graphs restrict two-qubit CNOT gates to adjacent hardware qubits. Routing CNOT(q₀, q₃) on a 4-qubit line requires at least |3 − 0| − 1 = 2 SWAPs.",
        formula: "SWAP = CNOT₁₂ · CNOT₂₁ · CNOT₁₂   (Overhead = 3 CNOTs / SWAP)",
        note: "Can you place q₀ and q₃ side-by-side in exactly 2 SWAP taps?",
      },
      mount: mountQuantumSwapRouting,
    },
  ].map((c) => ({ ...c, mount: (ctx) => c.mount(wrapCtx(ctx)) }));

  S.registerUnit("robotics", "u8-frontiers-challenges", chapters);
})();
