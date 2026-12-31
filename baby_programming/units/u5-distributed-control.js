/* Unit 5 (Master's): Distributed Systems, NP, Particle Filter, RRT*, MPC & LQR (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.RoboticsKit;
  const { clamp, fmt, safeDiv, playWin, wrapCtx, moveHandle, setReadout, ctrlRow, callout, canvasTheme } = K;

  // 5.1: NP-Completeness (3-SAT -> Vertex Cover Reduction)
  function mountNp3satVertexCover(ctx) {
    const svg = ctx.svg("3-SAT to Vertex Cover NP reduction", "0 0 640 400");
    ctx.stage.append(svg);

    // Formula: (x1 v ~x2 v x3) ^ (~x1 v x2 v x3)
    const vars = { x1: true, x2: false, x3: true };
    const clauses = [
      [
        { v: "x1", neg: false, label: "x₁" },
        { v: "x2", neg: true, label: "¬x₂" },
        { v: "x3", neg: false, label: "x₃" },
      ],
      [
        { v: "x1", neg: true, label: "¬x₁" },
        { v: "x2", neg: false, label: "x₂" },
        { v: "x3", neg: false, label: "x₃" },
      ],
    ];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function litVal(l) {
      return l.neg ? !vars[l.v] : vars[l.v];
    }

    function render() {
      layer.replaceChildren();
      const satList = clauses.map((cl) => cl.some(litVal));
      const allSat = satList.every(Boolean);

      // Variable gadget pairs (top)
      ["x1", "x2", "x3"].forEach((vk, i) => {
        const bx = 66 + i * 188;
        const val = vars[vk];
        const g = ctx.shape(layer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": `Toggle variable ${vk}`,
          style: "cursor:pointer",
        });
        const toggleVar = () => {
          vars[vk] = !vars[vk];
          ctx.sfx.pop();
          render();
        };
        g.addEventListener("click", toggleVar);
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleVar();
          }
        });
        ctx.shape(g, "line", { x1: bx, y1: 68, x2: bx + 84, y2: 68, stroke: "var(--rob-line-strong)", "stroke-width": 3 });
        ctx.shape(g, "circle", { cx: bx, cy: 68, r: 22, fill: val ? "var(--rob-green-soft)" : "var(--rob-card)", stroke: val ? "var(--rob-green)" : "var(--rob-line)", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: bx, y: 73, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--rob-ink)", text: vk });
        ctx.shape(g, "circle", { cx: bx + 84, cy: 68, r: 22, fill: !val ? "var(--rob-green-soft)" : "var(--rob-card)", stroke: !val ? "var(--rob-green)" : "var(--rob-line)", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: bx + 84, y: 73, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--rob-ink)", text: `¬${vk}` });
      });

      // Clause triangle gadgets (bottom)
      let coverSize = 3; // 1 per var
      clauses.forEach((cl, ci) => {
        const cx = 185 + ci * 270;
        const cy = 246;
        const pts = [
          { x: cx, y: cy - 58 },
          { x: cx - 72, y: cy + 48 },
          { x: cx + 72, y: cy + 48 },
        ];
        // Choose 1 true literal to skip from VC if satisfied
        const trueIdx = cl.findIndex(litVal);
        if (trueIdx >= 0) coverSize += 2;
        else coverSize += 3;

        for (let a = 0; a < 3; a++) {
          const b = (a + 1) % 3;
          ctx.shape(layer, "line", { x1: pts[a].x, y1: pts[a].y, x2: pts[b].x, y2: pts[b].y, stroke: "var(--rob-line-strong)", "stroke-width": 2.4 });
        }
        cl.forEach((lit, li) => {
          const inCover = trueIdx >= 0 ? li !== trueIdx : true;
          ctx.shape(layer, "circle", {
            cx: pts[li].x,
            cy: pts[li].y,
            r: 23,
            fill: inCover ? "var(--rob-amber-soft)" : "var(--rob-green-soft)",
            stroke: inCover ? "var(--rob-amber)" : "var(--rob-green)",
            "stroke-width": 2.5,
          });
          ctx.shape(layer, "text", { x: pts[li].x, y: pts[li].y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rob-ink)", text: lit.label });
        });
        callout(ctx, layer, cx, 344, `Clause ${ci + 1}: ${satList[ci] ? "SAT ✓" : "UNSAT ✗"}`, {
          bg: satList[ci] ? "var(--rob-green-soft)" : "var(--rob-coral-soft)",
          stroke: satList[ci] ? "var(--rob-green)" : "var(--rob-coral)",
          color: satList[ci] ? "var(--rob-green-ink)" : "var(--rob-coral-ink)",
        });
      });

      setReadout(ctx, [
        ["3-SAT Formula", allSat ? "SATISFIED ✅" : "UNSAT ❌"],
        ["Target Cover k", "3 + 2·2 = 7"],
        ["Induced Cover", `${coverSize} (${coverSize <= 7 ? "Valid VC ≤ 7 ✅" : "Needs 8 ❌"})`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("Toggle x₁", () => { vars.x1 = !vars.x1; ctx.sfx.pop(); render(); }),
      ctx.btn("Toggle x₂", () => { vars.x2 = !vars.x2; ctx.sfx.pop(); render(); }),
      ctx.btn("Toggle x₃", () => { vars.x3 = !vars.x3; ctx.sfx.pop(); render(); }),
    );
    render();
  }

  // 5.2: Raft Leader Election & Log Replication
  function mountRaftLeaderLog(ctx) {
    const svg = ctx.svg("Raft 5-node consensus cluster", "0 0 640 400");
    ctx.stage.append(svg);

    let term = 1;
    let leaderIdx = 0;
    let committed = 1;
    const nodes = Array.from({ length: 5 }, (_, i) => {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      return {
        id: `N${i + 1}`,
        x: 320 + Math.cos(a) * 145,
        y: 202 + Math.sin(a) * 120,
        alive: true,
        log: 1,
      };
    });

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function aliveCount() {
      return nodes.filter((n) => n.alive).length;
    }

    function clientWrite() {
      if (!nodes[leaderIdx]?.alive || aliveCount() < 3) {
        ctx.status("No majority quorum (need ≥ 3 alive nodes)!", "warn");
        return;
      }
      const nextIdx = nodes[leaderIdx].log + 1;
      nodes.forEach((n) => {
        if (n.alive) n.log = nextIdx;
      });
      committed = nextIdx;
      playWin(ctx);
      render();
    }

    function triggerElection() {
      const candidates = nodes.map((n, i) => (n.alive && i !== leaderIdx ? i : -1)).filter((i) => i >= 0);
      if (aliveCount() < 3 || !candidates.length) {
        ctx.status("Election failed: < 3 alive nodes for majority quorum.", "warn");
        return;
      }
      term++;
      leaderIdx = candidates[term % candidates.length];
      ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const quorumOk = aliveCount() >= 3 && nodes[leaderIdx]?.alive;

      // Mesh links
      for (let i = 0; i < 5; i++) {
        for (let j = i + 1; j < 5; j++) {
          if (!nodes[i].alive || !nodes[j].alive) continue;
          const isLeaderEdge = i === leaderIdx || j === leaderIdx;
          ctx.shape(layer, "line", {
            x1: nodes[i].x,
            y1: nodes[i].y,
            x2: nodes[j].x,
            y2: nodes[j].y,
            stroke: isLeaderEdge ? "var(--rob-accent)" : "var(--rob-line)",
            "stroke-width": isLeaderEdge ? 2.4 : 1.2,
          });
        }
      }

      nodes.forEach((n, idx) => {
        const isLeader = idx === leaderIdx && n.alive;
        const g = ctx.shape(layer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": `Toggle node ${n.id} (${n.alive ? "alive" : "crashed"})`,
          style: "cursor:pointer",
        });
        const toggleNode = () => {
          n.alive = !n.alive;
          ctx.sfx.pop();
          render();
        };
        g.addEventListener("click", toggleNode);
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleNode();
          }
        });
        ctx.shape(g, "circle", {
          cx: n.x,
          cy: n.y,
          r: 36,
          fill: !n.alive ? "var(--rob-coral-soft)" : isLeader ? "var(--rob-amber-soft)" : "var(--rob-card)",
          stroke: !n.alive ? "var(--rob-coral)" : isLeader ? "var(--rob-amber)" : "var(--rob-sky)",
          "stroke-width": isLeader ? 3.5 : 2.2,
        });
        ctx.shape(g, "text", { x: n.x, y: n.y - 4, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--rob-ink)", text: `${isLeader ? "👑 " : ""}${n.id}` });
        ctx.shape(g, "text", { x: n.x, y: n.y + 15, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rob-muted)", text: n.alive ? `log:${n.log}` : "CRASHED" });
      });

      callout(ctx, layer, 320, 368, "Tap any node to crash/restart it · Majority Quorum = 3 / 5", { fontSize: 12 });

      setReadout(ctx, [
        ["Term / Leader", `T${term} / ${nodes[leaderIdx]?.alive ? nodes[leaderIdx].id : "None"}`],
        ["Alive Quorum", `${aliveCount()} / 5 ${quorumOk ? "✅" : "⚠️"}`],
        ["Commit Index", String(committed)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📝 Client Write", clientWrite, { primary: true }),
      ctx.btn("🗳️ New Election", triggerElection),
      ctx.btn("↺ Revive All", () => {
        nodes.forEach((n) => (n.alive = true));
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 5.3: Vector Clocks & Causal Consistency
  function mountVectorClocksCausal(ctx) {
    const svg = ctx.svg("Lamport vector clocks spacetime diagram", "0 0 640 400");
    ctx.stage.append(svg);

    const EVENTS = [
      { id: "a1", p: 0, x: 130, v: [1, 0, 0], label: "a₁" },
      { id: "a2", p: 0, x: 310, v: [2, 1, 0], label: "a₂" },
      { id: "a3", p: 0, x: 505, v: [3, 1, 0], label: "a₃" },
      { id: "b1", p: 1, x: 195, v: [1, 1, 0], label: "b₁" },
      { id: "b2", p: 1, x: 425, v: [1, 2, 1], label: "b₂" },
      { id: "c1", p: 2, x: 165, v: [0, 0, 1], label: "c₁" },
      { id: "c2", p: 2, x: 355, v: [1, 1, 2], label: "c₂" },
    ];
    const MSGS = [
      ["a1", "b1"],
      ["b1", "a2"],
      ["b1", "c2"],
      ["c2", "b2"],
    ];
    let selA = "a1";
    let selB = "c1";

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-accent)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function relation(va, vb) {
      const le = va.every((x, i) => x <= vb[i]);
      const ge = vb.every((x, i) => x <= va[i]);
      if (le && !ge) return "Causal: e₁ → e₂";
      if (ge && !le) return "Causal: e₂ → e₁";
      if (le && ge) return "Same Event";
      return "Concurrent: e₁ || e₂";
    }

    function render() {
      layer.replaceChildren();
      const ys = [102, 202, 302];
      ["Node A", "Node B", "Node C"].forEach((nm, i) => {
        ctx.shape(layer, "text", { x: 48, y: ys[i] + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rob-ink)", text: nm });
        ctx.shape(layer, "line", { x1: 88, y1: ys[i], x2: 590, y2: ys[i], stroke: "var(--rob-line-strong)", "stroke-width": 3 });
      });

      const byId = new Map(EVENTS.map((e) => [e.id, e]));
      MSGS.forEach(([uId, vId]) => {
        const u = byId.get(uId);
        const v = byId.get(vId);
        ctx.shape(layer, "line", { x1: u.x, y1: ys[u.p], x2: v.x, y2: ys[v.p], stroke: "var(--rob-sky)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      });

      EVENTS.forEach((ev) => {
        const y = ys[ev.p];
        const isSel = ev.id === selA || ev.id === selB;
        const g = ctx.shape(layer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": `Select event ${ev.label}`,
          style: "cursor:pointer",
        });
        const selectEv = () => {
          selA = selB;
          selB = ev.id;
          ctx.sfx.pop();
          render();
        };
        g.addEventListener("click", selectEv);
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectEv();
          }
        });
        ctx.shape(g, "circle", {
          cx: ev.x,
          cy: y,
          r: 18,
          fill: isSel ? "var(--rob-amber-soft)" : "var(--rob-card)",
          stroke: isSel ? "var(--rob-amber)" : "var(--rob-accent)",
          "stroke-width": isSel ? 3 : 2,
        });
        ctx.shape(g, "text", { x: ev.x, y: y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rob-ink)", text: ev.label });
        callout(ctx, layer, ev.x, y + 32, `[${ev.v.join(",")}]`, { fontSize: 10.5, padX: 5, padY: 2 });
      });

      const ea = byId.get(selA);
      const eb = byId.get(selB);
      const rel = relation(ea.v, eb.v);
      callout(ctx, layer, 320, 36, `Tap 2 events: ${ea.label} vs ${eb.label} → ${rel}`, {
        bg: "var(--rob-card)",
        stroke: "var(--rob-accent)",
      });

      setReadout(ctx, [
        [`${ea.label} Vector`, `[${ea.v.join(", ")}]`],
        [`${eb.label} Vector`, `[${eb.v.join(", ")}]`],
        ["Order", rel],
      ]);
    }

    ctx.controls.append(
      ctx.btn("Compare a₁ vs c₁ (Concurrent)", () => { selA = "a1"; selB = "c1"; ctx.sfx.pop(); render(); }),
      ctx.btn("Compare a₁ vs c₂ (Causal)", () => { selA = "a1"; selB = "c2"; ctx.sfx.pop(); render(); }),
    );
    render();
  }

  // 5.4 (Preserved ID, upgraded to <canvas>!): Particle Filter Localization
  function mountParticleFilter(ctx) {
    const N = 250;
    const W = 640;
    const H = 400;
    const canvas = ctx.E("canvas", {
      width: W,
      height: H,
      class: "rob-canvas",
      "aria-label": "Monte Carlo particle filter localization canvas",
    });
    ctx.stage.append(canvas);
    const g2 = canvas.getContext("2d");

    const pillars = [
      { x: 135, y: 110 },
      { x: 295, y: 285 },
      { x: 445, y: 115 },
      { x: 545, y: 270 },
    ];
    let trueBot = { x: 100, y: 200 };
    let particles = [];
    let stepCount = 0;

    function initParticles() {
      particles = Array.from({ length: N }, () => ({
        x: 40 + Math.random() * 560,
        y: 45 + Math.random() * 310,
        w: 1 / N,
      }));
      stepCount = 0;
    }
    initParticles();

    function senseDist(px, py) {
      return Math.min(...pillars.map((p) => Math.hypot(px - p.x, py - p.y)));
    }

    function moveAndResample(dx, dy) {
      trueBot.x = clamp(trueBot.x + dx, 42, 598);
      trueBot.y = clamp(trueBot.y + dy, 48, 352);
      stepCount++;

      const zTrue = senseDist(trueBot.x, trueBot.y);
      let sumW = 0;
      particles.forEach((pt) => {
        pt.x = clamp(pt.x + dx + (Math.random() - 0.5) * 18, 36, 604);
        pt.y = clamp(pt.y + dy + (Math.random() - 0.5) * 18, 42, 358);
        const err = senseDist(pt.x, pt.y) - zTrue;
        pt.w = Math.exp(-(err * err) / (2 * 26 * 26)) + 0.002;
        sumW += pt.w;
      });
      particles.forEach((pt) => (pt.w /= sumW));

      const next = [];
      let c = particles[0].w;
      let i = 0;
      const r0 = Math.random() / N;
      for (let m = 0; m < N; m++) {
        const u = r0 + m / N;
        while (u > c && i < N - 1) {
          i++;
          c += particles[i].w;
        }
        next.push({
          x: clamp(particles[i].x + (Math.random() - 0.5) * 10, 36, 604),
          y: clamp(particles[i].y + (Math.random() - 0.5) * 10, 42, 358),
          w: 1 / N,
        });
      }
      particles = next;
      ctx.sfx.pop();
      render();
    }

    // Direct canvas tap/drag moves the true robot toward pointer and resamples
    canvas.addEventListener("pointerdown", (ev) => {
      const rect = canvas.getBoundingClientRect();
      const tx = ((ev.clientX - rect.left) / rect.width) * W;
      const ty = ((ev.clientY - rect.top) / rect.height) * H;
      moveAndResample(clamp(tx - trueBot.x, -65, 65), clamp(ty - trueBot.y, -65, 65));
    });

    function render() {
      const th = canvasTheme();
      if (g2) {
        g2.fillStyle = "#0f172a";
        g2.fillRect(0, 0, W, H);
        g2.strokeStyle = "#38bdf8";
        g2.lineWidth = 3;
        g2.strokeRect(10, 10, W - 20, H - 20);

        pillars.forEach((p, idx) => {
          g2.beginPath();
          g2.arc(p.x, p.y, 22, 0, Math.PI * 2);
          g2.fillStyle = "#334155";
          g2.fill();
          g2.strokeStyle = "#94a3b8";
          g2.lineWidth = 3;
          g2.stroke();
          g2.fillStyle = "#ffffff";
          g2.font = "800 12px sans-serif";
          g2.textAlign = "center";
          g2.fillText(`P${idx + 1}`, p.x, p.y + 4);
        });

        g2.fillStyle = "rgba(56, 189, 248, 0.72)";
        for (const pt of particles) {
          g2.beginPath();
          g2.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
          g2.fill();
        }

        const meanX = particles.reduce((s, p) => s + p.x, 0) / N;
        const meanY = particles.reduce((s, p) => s + p.y, 0) / N;
        const spread = Math.sqrt(particles.reduce((s, p) => s + (p.x - meanX) ** 2 + (p.y - meanY) ** 2, 0) / N);

        // True bot
        g2.beginPath();
        g2.arc(trueBot.x, trueBot.y, 15, 0, Math.PI * 2);
        g2.fillStyle = "#22c55e";
        g2.fill();
        g2.strokeStyle = "#ffffff";
        g2.lineWidth = 3;
        g2.stroke();
        g2.fillStyle = "#0f172a";
        g2.font = "800 10px sans-serif";
        g2.fillText("BOT", trueBot.x, trueBot.y + 4);

        // Mean ring
        g2.beginPath();
        g2.arc(meanX, meanY, 10, 0, Math.PI * 2);
        g2.strokeStyle = "#facc15";
        g2.lineWidth = 2.5;
        g2.stroke();

        ctx.status(
          spread < 34
            ? `Localized! ${N} particles collapsed within ${Math.round(spread)} px.`
            : "Tap anywhere on the arena or drive past pillars to resample!",
          spread < 34 ? "good" : "",
        );
        setReadout(ctx, [
          ["Particles", `${N} Monte Carlo`],
          ["Cloud Spread σ", `${Math.round(spread)} px`],
          ["Pose Error", `${Math.round(Math.hypot(meanX - trueBot.x, meanY - trueBot.y))} px`],
          ["Resample Steps", String(stepCount)],
        ]);
      }
    }

    const themeObs = new MutationObserver(render);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ctx.onCleanup(() => themeObs.disconnect());

    ctrlRow(ctx, [
      ctx.btn("➡ East", () => moveAndResample(55, 0), { primary: true }),
      ctx.btn("⬆ North", () => moveAndResample(0, -45)),
      ctx.btn("⬇ South", () => moveAndResample(0, 45)),
      ctx.btn("↺ Scatter", () => {
        trueBot = { x: 100, y: 200 };
        initParticles();
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 5.5: RRT* Sampling-Based Motion Planning
  function mountRrtStarPlanner(ctx) {
    const svg = ctx.svg("RRT star sampling motion planning tree", "0 0 640 400");
    ctx.stage.append(svg);

    const start = { x: 76, y: 200 };
    const goal = { x: 560, y: 200 };
    const obs = { x: 320, y: 200, r: 62 };
    let nodes = [{ x: start.x, y: start.y, parent: -1, cost: 0 }];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card-alt)", stroke: "var(--rob-green)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const obsHandle = ctx.handle(handleLayer, obs.x, obs.y, {
      color: "#dc2626",
      r: 22,
      hitR: 25,
      label: "🚧",
      pulse: true,
      attrs: { "aria-label": "Drag RRT* obstacle" },
      onDrag: (x, y) => {
        obs.x = clamp(x, 160, 480);
        obs.y = clamp(y, 75, 325);
        resetTree();
      },
    });

    function edgeClear(a, b) {
      for (let t = 0; t <= 1; t += 0.1) {
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;
        if (Math.hypot(px - obs.x, py - obs.y) < obs.r + 6) return false;
      }
      return true;
    }

    function growBatch(count = 25) {
      for (let k = 0; k < count; k++) {
        if (nodes.length >= 220) break;
        const sample = Math.random() < 0.14 ? goal : { x: 36 + Math.random() * 568, y: 36 + Math.random() * 328 };
        let nearIdx = 0;
        let nearDist = Infinity;
        nodes.forEach((n, idx) => {
          const d = Math.hypot(n.x - sample.x, n.y - sample.y);
          if (d < nearDist) {
            nearDist = d;
            nearIdx = idx;
          }
        });
        const near = nodes[nearIdx];
        const step = Math.min(38, Math.max(1, nearDist));
        const ang = Math.atan2(sample.y - near.y, sample.x - near.x);
        const pt = { x: clamp(near.x + Math.cos(ang) * step, 32, 608), y: clamp(near.y + Math.sin(ang) * step, 32, 368) };
        if (!edgeClear(near, pt)) continue;

        let bestP = nearIdx;
        let bestCost = near.cost + Math.hypot(pt.x - near.x, pt.y - near.y);
        const rNeigh = 68;
        nodes.forEach((n, idx) => {
          const d = Math.hypot(n.x - pt.x, n.y - pt.y);
          if (d <= rNeigh && n.cost + d < bestCost && edgeClear(n, pt)) {
            bestP = idx;
            bestCost = n.cost + d;
          }
        });
        const newIdx = nodes.length;
        nodes.push({ x: pt.x, y: pt.y, parent: bestP, cost: bestCost });
        // Rewire nearby nodes
        nodes.forEach((n, idx) => {
          if (idx === newIdx || idx === 0) return;
          const d = Math.hypot(n.x - pt.x, n.y - pt.y);
          if (d <= rNeigh && bestCost + d < n.cost && edgeClear(pt, n)) {
            n.parent = newIdx;
            n.cost = bestCost + d;
          }
        });
      }
      render();
    }

    function resetTree() {
      nodes = [{ x: start.x, y: start.y, parent: -1, cost: 0 }];
      growBatch(35);
    }

    function render() {
      moveHandle(obsHandle, obs.x, obs.y);
      layer.replaceChildren();
      ctx.shape(layer, "circle", { cx: obs.x, cy: obs.y, r: obs.r, fill: "var(--rob-coral-soft)", stroke: "var(--rob-coral)", "stroke-width": 2.4 });
      nodes.forEach((n, idx) => {
        if (n.parent < 0) return;
        const p = nodes[n.parent];
        ctx.shape(layer, "line", { x1: fmt(p.x, 1), y1: fmt(p.y, 1), x2: fmt(n.x, 1), y2: fmt(n.y, 1), stroke: "var(--rob-sky)", "stroke-width": 1.6, opacity: 0.75 });
      });

      // Best goal path if connected
      let goalNode = null;
      let minGoalCost = Infinity;
      nodes.forEach((n) => {
        const d = Math.hypot(n.x - goal.x, n.y - goal.y);
        if (d < 46 && edgeClear(n, goal) && n.cost + d < minGoalCost) {
          minGoalCost = n.cost + d;
          goalNode = n;
        }
      });
      if (goalNode) {
        const path = [goal];
        let cur = goalNode;
        while (cur) {
          path.push(cur);
          cur = cur.parent >= 0 ? nodes[cur.parent] : null;
        }
        ctx.shape(layer, "path", {
          d: path.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
          fill: "none",
          stroke: "var(--rob-green)",
          "stroke-width": 4,
        });
      }

      ctx.shape(layer, "text", { x: start.x, y: start.y + 10, "text-anchor": "middle", "font-size": 26, text: "🤖" });
      ctx.shape(layer, "text", { x: goal.x, y: goal.y + 10, "text-anchor": "middle", "font-size": 28, text: "🏁" });

      setReadout(ctx, [
        ["Tree Samples", `${nodes.length} nodes`],
        ["Goal Connected", goalNode ? `${Math.round(minGoalCost)} px ✅` : "Grow more!"],
      ]);
    }

    growBatch(40);
    ctrlRow(ctx, [
      ctx.btn("+35 Samples (Rewire)", () => { growBatch(35); ctx.sfx.pop(); }, { primary: true }),
      ctx.btn("↺ Regrow Tree", () => { resetTree(); ctx.sfx.pop(); }),
    ]);
    render();
  }

  // 5.6 (Preserved): MPC Trajectory Control
  function mountMPCTrajectory(ctx) {
    const svg = ctx.svg("Model predictive control receding horizon planner", "0 0 640 400");
    ctx.stage.append(svg);

    let horizonN = 10;
    let bot = { x: 80, y: 200, theta: 0, v: 3.4 };
    const goal = { x: 560, y: 200 };
    const obs = { x: 320, y: 195, r: 46 };
    let fanPaths = [];
    let bestPath = [];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-green-soft)", stroke: "var(--rob-green)", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    const obsHandle = ctx.handle(svg, obs.x, obs.y, {
      color: "#dc2626",
      r: 22,
      hitR: 25,
      label: "🚧",
      pulse: true,
      attrs: { "aria-label": "Drag MPC obstacle" },
      onDrag: (x, y) => {
        obs.x = clamp(x, 150, 490);
        obs.y = clamp(y, 65, 335);
        render();
      },
    });

    function planMPC() {
      const steerChoices = [-0.26, -0.14, 0, 0.14, 0.26];
      let bestCost = Infinity;
      let bestSteer = 0;
      fanPaths = [];
      bestPath = [];

      for (const s0 of steerChoices) {
        for (const s1 of [-0.15, 0, 0.15]) {
          let x = bot.x;
          let y = bot.y;
          let th = bot.theta;
          let cost = 0;
          const pts = [{ x, y }];
          for (let k = 0; k < horizonN; k++) {
            const delta = k < horizonN / 2 ? s0 : s1;
            th += delta * 0.55;
            x += Math.cos(th) * bot.v * 2.8;
            y += Math.sin(th) * bot.v * 2.8;
            pts.push({ x, y });
            const dObs = Math.hypot(x - obs.x, y - obs.y);
            if (dObs < obs.r + 22) cost += 2500 + (obs.r + 22 - dObs) * 90;
            if (y < 32 || y > 368 || x < 24 || x > 616) cost += 3000;
            cost += 0.35 * Math.hypot(goal.x - x, goal.y - y) + 18 * Math.abs(delta);
          }
          cost += 2.5 * Math.hypot(goal.x - x, goal.y - y);
          fanPaths.push(pts);
          if (cost < bestCost) {
            bestCost = cost;
            bestSteer = s0;
            bestPath = pts;
          }
        }
      }
      return bestSteer;
    }

    function render() {
      moveHandle(obsHandle, obs.x, obs.y);
      simLayer.replaceChildren();
      ctx.shape(simLayer, "circle", { cx: obs.x, cy: obs.y, r: obs.r + 16, fill: "var(--rob-coral-soft)", opacity: 0.65, stroke: "var(--rob-coral)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(simLayer, "text", { x: goal.x, y: goal.y + 10, "text-anchor": "middle", "font-size": 34, text: "🏁" });

      fanPaths.forEach((pts) => {
        ctx.shape(simLayer, "path", {
          d: pts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
          fill: "none",
          stroke: "var(--rob-sky)",
          opacity: 0.25,
          "stroke-width": 1.5,
        });
      });
      if (bestPath.length > 1) {
        ctx.shape(simLayer, "path", {
          d: bestPath.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
          fill: "none",
          stroke: "var(--rob-green)",
          "stroke-width": 4,
        });
      }

      ctx.shape(simLayer, "circle", { cx: bot.x, cy: bot.y, r: 16, fill: "#059669", stroke: "#ffffff", "stroke-width": 3 });
      setReadout(ctx, [
        ["Horizon N", `${horizonN} steps`],
        ["Rollouts", String(fanPaths.length)],
        ["Goal Distance", `${Math.round(Math.hypot(goal.x - bot.x, goal.y - bot.y))} px`],
      ]);
    }

    const timer = setInterval(() => {
      if (Math.hypot(goal.x - bot.x, goal.y - bot.y) < 24) bot = { x: 80, y: 200, theta: 0, v: 3.4 };
      const steer = planMPC();
      bot.theta += steer * 0.45;
      bot.x = clamp(bot.x + Math.cos(bot.theta) * bot.v, 30, 610);
      bot.y = clamp(bot.y + Math.sin(bot.theta) * bot.v, 30, 370);
      render();
    }, 60);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["4", "Horizon N=4"],
          ["10", "N=10"],
          ["18", "N=18"],
        ],
        "10",
        (v) => {
          horizonN = Number(v);
          render();
        },
      ),
      ctx.btn("↺ Restart", () => {
        bot = { x: 80, y: 200, theta: 0, v: 3.4 };
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 5.7: LQR Riccati Feedback Poles
  function mountLqrRiccatiPoles(ctx) {
    const svg = ctx.svg("LQR Riccati poles and step response", "0 0 640 400");
    ctx.stage.append(svg);

    let qState = 4.0; // position penalty Q
    let rCtrl = 1.0; // effort penalty R

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 130;
    const bx1 = 510;
    const xFromQ = (q) => bx0 + ((Math.log10(q) + 0.5) / 2.5) * (bx1 - bx0);
    const qFromX = (x) => clamp(Math.pow(10, ((x - bx0) / (bx1 - bx0)) * 2.5 - 0.5), 0.35, 80);

    const hQ = ctx.handle(handleLayer, xFromQ(qState), 348, {
      color: "var(--rob-violet)",
      r: 13,
      hitR: 25,
      label: "Q/R",
      pulse: true,
      attrs: { "aria-label": "Drag LQR Q/R ratio" },
      onDrag: (x) => {
        qState = qFromX(x);
        render();
      },
    });

    function solveLqr() {
      // Double integrator x'' = u with Q = diag(qState, 0.4), R = rCtrl
      // Closed-form continuous ARE for double integrator with Q=diag(q1, q2), R=r:
      const k1 = Math.sqrt(qState / rCtrl);
      const k2 = Math.sqrt(0.4 / rCtrl + 2 * k1);
      // s^2 + k2*s + k1 = 0 -> poles
      const disc = k2 * k2 - 4 * k1;
      const re = -k2 / 2;
      const im = disc < 0 ? Math.sqrt(-disc) / 2 : 0;
      const re2 = disc >= 0 ? (-k2 + Math.sqrt(disc)) / 2 : re;
      return { k1, k2, re, im, re2 };
    }

    function render() {
      moveHandle(hQ, xFromQ(qState), 348);
      layer.replaceChildren();
      const { k1, k2, re, im } = solveLqr();

      // Left box: s-plane poles
      ctx.shape(layer, "rect", { x: 34, y: 34, width: 256, height: 266, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 1.8 });
      ctx.shape(layer, "line", { x1: 245, y1: 48, x2: 245, y2: 286, stroke: "var(--rob-coral)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "line", { x1: 48, y1: 168, x2: 278, y2: 168, stroke: "var(--rob-line-strong)", "stroke-width": 1.5 });
      const px = clamp(245 + re * 38, 56, 238);
      const py1 = clamp(168 - im * 38, 56, 276);
      const py2 = clamp(168 + im * 38, 56, 276);
      [py1, py2].forEach((py) => {
        ctx.shape(layer, "text", { x: px, y: py + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--rob-violet)", text: "✕" });
      });
      ctx.shape(layer, "text", { x: 162, y: 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rob-ink)", text: "Left-Half s-Plane Poles" });

      // Right box: closed-loop step response
      ctx.shape(layer, "rect", { x: 314, y: 34, width: 292, height: 266, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 1.8 });
      let x = 1.0;
      let v = 0;
      const dt = 0.05;
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        pts.push({ x: 332 + (i / 90) * 256, y: 245 - x * 135 });
        const u = -k1 * x - k2 * v;
        v += u * dt;
        x += v * dt;
      }
      ctx.shape(layer, "line", { x1: 332, y1: 245, x2: 588, y2: 245, stroke: "var(--rob-line-strong)", "stroke-width": 1.5 });
      ctx.shape(layer, "path", {
        d: pts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(clamp(p.y, 64, 286), 1)}`).join(" "),
        fill: "none",
        stroke: "var(--rob-accent)",
        "stroke-width": 3.5,
      });
      ctx.shape(layer, "text", { x: 460, y: 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rob-ink)", text: "LQR State x(t) → 0" });

      ctx.shape(layer, "line", { x1: bx0, y1: 348, x2: bx1, y2: 348, stroke: "var(--rob-line-strong)", "stroke-width": 7, "stroke-linecap": "round" });

      setReadout(ctx, [
        ["Q / R Ratio", fmt(qState / rCtrl, 2)],
        ["Riccati K", `[${fmt(k1, 2)}, ${fmt(k2, 2)}]`],
        ["Poles s", `${fmt(re, 2)} ± ${fmt(im, 2)}j`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["eco", "Eco (Low Q)"],
          ["bal", "Balanced"],
          ["fast", "Aggressive (High Q)"],
        ],
        "bal",
        (v) => {
          qState = v === "eco" ? 0.6 : v === "bal" ? 4.0 : 36.0;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 5.8: Jacobian Manipulability Ellipsoid & Singularities
  function mountJacobianManipulability(ctx) {
    const svg = ctx.svg("Jacobian manipulability velocity ellipsoid", "0 0 640 400");
    ctx.stage.append(svg);

    const base = { x: 265, y: 205 };
    const L1 = 102;
    const L2 = 82;
    let th1 = -0.6;
    let th2 = 1.4;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-amber-soft)", stroke: "var(--rob-amber)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    function fk() {
      const j1 = { x: base.x + L1 * Math.cos(th1), y: base.y + L1 * Math.sin(th1) };
      const ee = { x: j1.x + L2 * Math.cos(th1 + th2), y: j1.y + L2 * Math.sin(th1 + th2) };
      return { j1, ee };
    }

    const init = fk();
    const hJoint = ctx.handle(handleLayer, init.ee.x, init.ee.y, {
      color: "var(--rob-coral)",
      r: 14,
      hitR: 25,
      label: "θ₂",
      pulse: true,
      attrs: { "aria-label": "Drag end effector to inspect ellipsoid" },
      onDrag: (x, y) => {
        const dx = x - base.x;
        const dy = y - base.y;
        const r = clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 2, L1 + L2 - 1);
        const c2 = clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
        th2 = Math.acos(c2);
        th1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(th2), L1 + L2 * Math.cos(th2));
        render();
      },
    });

    function render() {
      const { j1, ee } = fk();
      moveHandle(hJoint, ee.x, ee.y);
      layer.replaceChildren();

      // Compute 2x2 Jacobian J
      const j11 = -L1 * Math.sin(th1) - L2 * Math.sin(th1 + th2);
      const j12 = -L2 * Math.sin(th1 + th2);
      const j21 = L1 * Math.cos(th1) + L2 * Math.cos(th1 + th2);
      const j22 = L2 * Math.cos(th1 + th2);

      // Sample unit joint-velocity circle -> end-effector velocity ellipse
      const scale = 0.36;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const q1d = Math.cos(a);
        const q2d = Math.sin(a);
        const vx = (j11 * q1d + j12 * q2d) * scale;
        const vy = (j21 * q1d + j22 * q2d) * scale;
        pts.push(`${fmt(clamp(ee.x + vx, 24, 616), 1)},${fmt(clamp(ee.y + vy, 24, 376), 1)}`);
      }
      ctx.shape(layer, "polygon", { points: pts.join(" "), fill: "var(--rob-sky-soft)", opacity: 0.72, stroke: "var(--rob-sky)", "stroke-width": 2.4 });

      ctx.shape(layer, "line", { x1: base.x, y1: base.y, x2: j1.x, y2: j1.y, stroke: "#0284c7", "stroke-width": 13, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: j1.x, y1: j1.y, x2: ee.x, y2: ee.y, stroke: "#6d28d9", "stroke-width": 10, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: base.x, cy: base.y, r: 9, fill: "var(--rob-ink)" });

      const mu = Math.abs(L1 * L2 * Math.sin(th2));
      const sing = mu < 1600;
      ctx.status(sing ? "Singularity! Ellipsoid collapsed flat—radial motion blocked!" : "Well-conditioned pose: smooth velocity in all directions.", sing ? "warn" : "good");
      setReadout(ctx, [
        ["Elbow θ₂", `${Math.round((th2 * 180) / Math.PI)}°`],
        ["Manipulability μ", `${Math.round(mu)} ${sing ? "⚠️" : "✅"}`],
        ["Condition", sing ? "Near Singularity" : "Isotropic"],
      ]);
    }

    ctx.controls.append(
      ctx.btn("Max Dexterity (90°)", () => { th2 = Math.PI / 2; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Singularity (4°)", () => { th2 = 0.07; ctx.sfx.pop(); render(); }),
    );
    render();
  }

  const chapters = [
    {
      id: "np-3sat-vertex-cover",
      tier: "ms",
      icon: "🧩",
      title: "NP Reduction: 3-SAT → VC",
      prompt: "Toggle variables x₁, x₂, x₃ to watch 3-SAT truth satisfy the Vertex Cover gadget!",
      speech: {
        en: "Every 3-SAT puzzle translates into a graph Vertex Cover of size k in polynomial time!",
        fr: "Chaque formule 3-SAT se réduit en une couverture de sommets en temps polynomial!",
        zh: "任何3-SAT问题都能在多项式时间内规约成图上的最小点覆盖问题！",
        yue: "任何3-SAT問題都可以喺多項式時間內歸約成圖論嘅頂點覆蓋！",
      },
      biggerIdea: {
        summary: "Polynomial-time reductions prove Vertex Cover is at least as hard as 3-SAT: if you can solve Vertex Cover fast, you can solve every NP problem fast!",
        formula: "3-SAT ≤_p Vertex Cover   (k = |Vars| + 2·|Clauses|)",
        note: "When a clause is satisfied, its triangle needs only 2 vertices in the cover instead of 3.",
      },
      mount: mountNp3satVertexCover,
    },
    {
      id: "raft-leader-log",
      tier: "ms",
      icon: "🗳️",
      title: "Raft Leader & Log Quorum",
      prompt: "Tap cluster nodes to crash/revive them, trigger elections, and commit client writes!",
      speech: {
        en: "Raft elects one leader by majority vote and commits logs only when a quorum agrees!",
        fr: "Raft élit un chef à la majorité et valide les journaux sur un quorum!",
        zh: "Raft通过多数票选出唯一领导者，并只在超过半数节点确认后提交日志！",
        yue: "Raft透過過半數選票選出領袖，並只喺多數節點確認先至提交日誌！",
      },
      biggerIdea: {
        summary: "Any two majorities of N nodes overlap in at least one node—that overlap guarantees a newly elected leader holds every committed log entry.",
        formula: "Quorum = ⌊N/2⌋ + 1   (3 of 5 nodes)",
        note: "Crash 3 nodes and watch both elections and writes safely stall until quorum returns.",
      },
      mount: mountRaftLeaderLog,
    },
    {
      id: "vector-clocks-causal",
      tier: "ms",
      icon: "🕰️",
      title: "Vector Clocks & Causality",
      prompt: "Tap any two events across nodes A, B, C to distinguish causal order from concurrency!",
      speech: {
        en: "Vector clocks stamp every event so distributed nodes tell cause-and-effect from concurrent writes!",
        fr: "Les horloges vectorielles distinguent la causalité stricte des écritures concurrentes!",
        zh: "向量时钟给每个事件打上向量时间戳，一眼分辨因果先后与并发冲突！",
        yue: "向量時鐘幫每個事件打上向量時間戳，分辨邊啲有因果關係邊啲係並發！",
      },
      biggerIdea: {
        summary: "Lamport timestamps miss concurrency, whereas comparing componentwise vectors V(a) ≤ V(b) captures the exact happens-before partial order.",
        formula: "V(a) < V(b) ⟺ a → b   |   otherwise a ∥ b",
        note: "Notice a₁=[1,0,0] and c₁=[0,0,1] have neither ≤ the other, so they are concurrent!",
      },
      mount: mountVectorClocksCausal,
    },
    {
      id: "particle-filter",
      tier: "ms",
      icon: "✨",
      title: "Particle Filter Localization",
      prompt: "Tap the canvas or drive past pillars; 250 Monte Carlo particles collapse onto pose!",
      speech: {
        en: "Two hundred fifty candidate particles converge onto the true robot pose using landmarks.",
        fr: "Deux cent cinquante particules convergent vers la vraie position grâce aux repères.",
        zh: "二百五十个蒙特卡洛粒子借助地标测距收敛到真实位姿。",
        yue: "二百五十粒蒙特卡洛粒子靠地標測距收斂到真實位置。",
      },
      biggerIdea: {
        summary: "Monte Carlo Localization represents arbitrary non-Gaussian beliefs bel(x_t) using weighted samples on <canvas> and systematic resampling.",
        formula: "w_t^(i) ∝ p(z_t | x_t^(i))   |   bel(x_t) ≈ Σ w_t^(i) δ(x − x_t^(i))",
        note: "Drive diagonally past asymmetric pillars to break symmetry immediately.",
      },
      mount: mountParticleFilter,
    },
    {
      id: "rrt-star-planner",
      tier: "ms",
      icon: "🌿",
      title: "RRT* Sampling Motion Plan",
      prompt: "Drag the obstacle and grow RRT* samples to watch asymptotic rewiring!",
      speech: {
        en: "RRT-star grows a random exploration tree and rewires nearby branches for shorter paths!",
        fr: "RRT-star étend un arbre aléatoire et reconnecte les branches pour raccourcir le chemin!",
        zh: "RRT*随机采样长出探索树，并通过局部重连不断把路径拉直变短！",
        yue: "RRT*隨機採樣生出探索樹，仲會局部重新接線令路徑越嚟越短！",
      },
      biggerIdea: {
        summary: "Unlike grid search in high-dimensional robot arms, RRT* samples continuous space directly and rewires local neighborhoods to converge asymptotically toward the global optimum.",
        formula: "cost(x_new) = min_{x ∈ B(x_new, r)} [cost(x) + ‖x − x_new‖]",
        note: "Click +35 Samples repeatedly to watch sharp zig-zags smooth into a green optimal path.",
      },
      mount: mountRrtStarPlanner,
    },
    {
      id: "mpc-trajectory",
      tier: "ms",
      icon: "🚀",
      title: "MPC Trajectory Control",
      prompt: "Drag the obstacle and tune horizon N to watch receding-horizon optimization!",
      speech: {
        en: "Model predictive control rolls out future paths and executes the safest step.",
        fr: "La commande prédictive simule plusieurs trajectoires et choisit la plus sûre.",
        zh: "模型预测控制滚动优化未来多步轨迹并避开障碍。",
        yue: "模型預測控制滾動優化未來多步軌跡同避開障礙。",
      },
      biggerIdea: {
        summary: "Receding-horizon MPC solves a constrained finite-horizon optimal control problem at every step, applying u₀* and re-planning as obstacles move.",
        formula: "min_U Σ_{k=0}^{N−1} (‖x_k − x_goal‖²_Q + ‖u_k‖²_R)",
        note: "Short horizons (N=4) react too late; longer horizons (N=18) steer smoothly.",
      },
      mount: mountMPCTrajectory,
    },
    {
      id: "lqr-riccati-poles",
      tier: "ms",
      icon: "🎚️",
      title: "LQR Riccati Feedback Poles",
      prompt: "Drag the Q/R trade-off handle to place closed-loop poles and tune damping!",
      speech: {
        en: "LQR solves the Riccati equation to balance fast state error reduction against motor effort!",
        fr: "LQR résout l'équation de Riccati pour équilibrer précision et énergie moteur!",
        zh: "LQR求解黎卡提方程，在更快归零与更省力之间找到最优反馈增益！",
        yue: "LQR解開Riccati方程，喺歸零速度同埋慳電之間搵到最優反饋增益！",
      },
      biggerIdea: {
        summary: "Raising state weight Q pushes closed-loop poles deeper into the left-half s-plane for faster settling; raising input cost R saves actuator energy.",
        formula: "K = R⁻¹BᵀP   |   AᵀP + PA − PBR⁻¹BᵀP + Q = 0",
        note: "Notice the poles always keep negative real parts—guaranteeing asymptotic stability!",
      },
      mount: mountLqrRiccatiPoles,
    },
    {
      id: "jacobian-manipulability",
      tier: "ms",
      icon: "🥚",
      title: "Jacobian Manipulability",
      prompt: "Drag the arm tip near full extension or folding to watch the velocity ellipsoid flatten!",
      speech: {
        en: "The manipulability ellipsoid shows how effortlessly a robot arm moves in every direction!",
        fr: "L'ellipsoïde de manipulabilité révèle les directions faciles ou bloquées du bras!",
        zh: "可操作度椭球直观展示机械臂末端在各个方向上的运动灵活性！",
        yue: "可操作度橢球顯示機械臂末端喺唔同方向有幾靈活，伸直就會扁晒！",
      },
      biggerIdea: {
        summary: "Mapping unit joint velocities ‖q̇‖ ≤ 1 through Jacobian J produces the velocity ellipsoid vᵀ(JJᵀ)⁻¹v ≤ 1. At singularities, one axis shrinks to zero.",
        formula: "μ = √det(JJᵀ) = L₁L₂|sin θ₂|",
        note: "Compare Max Dexterity (θ₂ = 90°) against Singularity (θ₂ = 4°).",
      },
      mount: mountJacobianManipulability,
    },
  ].map((c) => ({ ...c, mount: (ctx) => c.mount(wrapCtx(ctx)) }));

  S.registerUnit("robotics", "u5-distributed-control", chapters);
})();
