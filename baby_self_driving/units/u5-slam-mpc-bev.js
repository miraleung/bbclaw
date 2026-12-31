/* Unit 5 (Master's): UKF, Graph-SLAM, Hybrid A*, MPC, CBF, POMDP, BEV & Multi-Modal Forecasting (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySelfDrivingKit;
  const { clamp, safeDiv, fmt, wrapCtx, setHandlePos, addReadout, makeButton, ctrlRow, drawCarTop, drawArrow } = K;

  const chapters = [
    // 5.1 · Unscented Kalman Filter (UKF) Sigma Points
    {
      id: "ukf-sigma-points",
      tier: "ms",
      icon: "🎯",
      title: "UKF Sigma Points",
      prompt: "Drag the polar radar bearing spread σ_θ to watch 5 UKF sigma points trace the curved banana uncertainty!",
      speech: {
        en: "Drag the radar range and bearing uncertainty handles to see how five unscented sigma points capture nonlinear banana-shaped covariance without Jacobians.",
        fr: "Fais varier l'incertitude en angle et distance pour voir cinq points sigma UKF capturer la covariance non linéaire en forme de banane.",
        zh: "拖动雷达测距与方位角不确定性，观察五个无迹卡尔曼Sigma点如何免求雅可比捕获香蕉形非线性分布。",
        yue: "拖動雷達距離同角度誤差，睇吓五粒UKF Sigma點點樣唔使計雅可比就捕捉到香蕉形非線性分佈。",
      },
      biggerIdea: {
        summary: "EKF linearizes polar radar (r, θ) → (r cosθ, r sinθ) at a single tangent, underestimating curvature when bearing noise σ_θ is wide. The Unscented Transform passes 2n+1 deterministic sigma points χ_i through the true nonlinear map to capture exact mean & covariance up to 2nd order!",
        formula: "χ₀ = μ,   χ_{±i} = μ ± √((n + λ) P)_i   ⇒   y_i = h(χ_i)",
        note: "Notice the UKF mean shifts slightly inward compared to the linearized EKF center—just like the true cloud!",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Unscented Kalman Filter Sigma Points Nonlinear Banana Transform");
        ctx.stage.append(svg);

        let r0 = 240; // px
        let sigTheta = 0.42; // 0.1 .. 0.8 rad
        let sigR = 24; // 10 .. 55 px
        const ox = 110, oy = 210;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        ctx.shape(svg, "circle", { cx: ox, cy: oy, r: 8, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: ox, y: oy + 24, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#cbd5e1" }, "Radar Origin");

        const bananaPoly = ctx.shape(svg, "polygon", { fill: "rgba(56,189,248,0.16)", stroke: "#38bdf8", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
        const ekfEllipse = ctx.shape(svg, "ellipse", { cx: 350, cy: 210, rx: 24, ry: 80, fill: "none", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "6 4" });
        const sigmaG = ctx.shape(svg, "g", {});
        const meanDot = ctx.shape(svg, "circle", { cx: 350, cy: 210, r: 7, fill: "#22c55e", stroke: "#fff", "stroke-width": 2 });

        ctx.shape(svg, "text", { x: 32, y: 40, "font-size": 12, "font-weight": 800, fill: "#fca5a5" }, "--- EKF Linearized Ellipse");
        ctx.shape(svg, "text", { x: 220, y: 40, "font-size": 12, "font-weight": 800, fill: "#facc15" }, "● 5 UKF Sigma Points");

        const thHandle = ctx.handle(svg, ox + r0 * Math.cos(sigTheta), oy - r0 * Math.sin(sigTheta), {
          color: "#facc15",
          r: 13,
          hitR: 25,
          label: "σθ",
          pulse: true,
          attrs: { "aria-label": "Drag bearing uncertainty sigma theta" },
          onDrag: (px, py) => {
            const ang = Math.atan2(oy - py, Math.max(40, px - ox));
            sigTheta = clamp(ang, 0.08, 0.78);
            r0 = clamp(Math.hypot(px - ox, py - oy), 140, 420);
            render();
          },
        });

        function render() {
          const hx = clamp(ox + r0 * Math.cos(sigTheta), 140, 590);
          const hy = clamp(oy - r0 * Math.sin(sigTheta), 66, 200);
          setHandlePos(thHandle, hx, hy);

          // Draw true nonlinear banana boundary in polar (r0 ± sigR, ± sigTheta)
          const poly = [];
          for (let i = -10; i <= 10; i++) {
            const a = (i / 10) * sigTheta;
            poly.push(`${(ox + (r0 + sigR) * Math.cos(a)).toFixed(1)},${(oy + (r0 + sigR) * Math.sin(a)).toFixed(1)}`);
          }
          for (let i = 10; i >= -10; i--) {
            const a = (i / 10) * sigTheta;
            poly.push(`${(ox + (r0 - sigR) * Math.cos(a)).toFixed(1)},${(oy + (r0 - sigR) * Math.sin(a)).toFixed(1)}`);
          }
          bananaPoly.setAttribute("points", poly.join(" "));

          // EKF linearized ellipse at (ox + r0, oy)
          ekfEllipse.setAttribute("cx", (ox + r0).toFixed(1));
          ekfEllipse.setAttribute("cy", oy);
          ekfEllipse.setAttribute("rx", sigR.toFixed(1));
          ekfEllipse.setAttribute("ry", (r0 * sigTheta).toFixed(1));

          // 5 UKF sigma points (n=2, kappa=1 -> sqrt(n+lambda) = sqrt(3))
          const kScale = 1.15;
          const sigPts = [
            { r: r0, th: 0, w: 0.33 },
            { r: r0 + kScale * sigR, th: 0, w: 0.167 },
            { r: r0 - kScale * sigR, th: 0, w: 0.167 },
            { r: r0, th: kScale * sigTheta, w: 0.167 },
            { r: r0, th: -kScale * sigTheta, w: 0.167 },
          ];
          sigmaG.replaceChildren();
          let ukfX = 0, ukfY = 0;
          sigPts.forEach((sp, i) => {
            const px = ox + sp.r * Math.cos(sp.th);
            const py = oy + sp.r * Math.sin(sp.th);
            ukfX += sp.w * px;
            ukfY += sp.w * py;
            ctx.shape(sigmaG, "circle", { cx: clamp(px, 24, 616).toFixed(1), cy: clamp(py, 24, 376).toFixed(1), r: i === 0 ? 8 : 6.5, fill: "#facc15", stroke: "#0f172a", "stroke-width": 1.8 });
          });
          meanDot.setAttribute("cx", ukfX.toFixed(1));
          meanDot.setAttribute("cy", ukfY.toFixed(1));

          const meanShiftPx = (ox + r0) - ukfX;
          ctx.status(`Bearing σ_θ = ${fmt((sigTheta * 180) / Math.PI, 0)}° · Nonlinear UKF mean shift = ${fmt(meanShiftPx / 12, 2)} m`, "good");
          addReadout(ctx, [
            ["Bearing σ_θ", `${fmt((sigTheta * 180) / Math.PI, 1)}°`],
            ["EKF vs UKF Bias", `${fmt(meanShiftPx / 12, 2)} m`],
            ["Sigma Points", "2n + 1 = 5 pts"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("Wide Bearing (42°)", () => { sigTheta = 0.73; r0 = 260; ctx.sfx.pop(); render(); }, { primary: true }),
          ctx.btn("Tight Bearing (10°)", () => { sigTheta = 0.17; r0 = 260; ctx.sfx.chime(); render(); }),
        ]);

        render();
      },
    },

    // 5.2 (Existing graph-slam preserved!) · Graph-SLAM Loop Closure
    {
      id: "graph-slam",
      tier: "ms",
      icon: "🔄",
      title: "Graph-SLAM Loop Closure",
      prompt: "Drive around the city block as odometry drifts, then trigger Loop Closure at Landmark #1!",
      speech: {
        en: "Drive around the loop as wheel odometry drifts, then re-observe landmark one to snap the whole graph onto the true map.",
        fr: "Fais le tour du bloc alors que l'odométrie dérive, puis referme la boucle sur le premier repère.",
        zh: "绕街区行驶观察里程计漂移误差累积，回到一号地标触发闭环优化瞬间修正整张地图。",
        yue: "圍住街區行一圈睇里程計飄移，返到一號地標觸發閉環優化即刻修正成張地圖。",
      },
      biggerIdea: {
        summary: "Dead-reckoning odometry drifts step by step. Recognizing a previously visited landmark creates a loop-closure constraint edge, allowing nonlinear least-squares optimization to distribute error across the entire pose graph.",
        formula: "min_x Σ || e_odom(x_i, x_{i+1}) ||²_Ω + || e_loop(x_N, x_0) ||²_Ω",
        note: "Without loop closure, map error grows monotonically with travel distance.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Graph-SLAM Odometry Drift and Loop Closure Optimization");
        ctx.stage.append(svg);

        const totalSteps = 24;
        let stepIdx = 0;
        let closed = false;
        let playing = false;
        let timer = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });

        function truePose(i) {
          const a = -Math.PI / 2 + (i / totalSteps) * Math.PI * 2;
          return { x: 320 + Math.cos(a) * 185, y: 200 + Math.sin(a) * 124 };
        }
        function driftedPose(i) {
          const p = truePose(i);
          if (closed) return p;
          const driftFrac = i / totalSteps;
          return { x: p.x + driftFrac * 56, y: p.y + Math.sin(driftFrac * Math.PI) * 32 + driftFrac * 24 };
        }

        const trueD = Array.from({ length: totalSteps + 1 }, (_, i) => {
          const p = truePose(i);
          return `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        }).join(" ");
        ctx.shape(svg, "path", { d: trueD, fill: "none", stroke: "#22c55e", "stroke-width": 4, opacity: 0.45 });

        const landmarks = [
          { idx: 0, label: "L1 Fountain" },
          { idx: 6, label: "L2 Tower" },
          { idx: 12, label: "L3 Arch" },
          { idx: 18, label: "L4 Cafe" },
        ];
        const odomPath = ctx.shape(svg, "path", { fill: "none", stroke: "#a855f7", "stroke-width": 3.5, "pointer-events": "none" });
        const odomDots = ctx.shape(svg, "g", { "pointer-events": "none" });
        const loopEdge = ctx.shape(svg, "line", { stroke: "#38bdf8", "stroke-width": 3, "stroke-dasharray": "5 4", opacity: 0, "pointer-events": "none" });

        landmarks.forEach((lm, li) => {
          const p = truePose(lm.idx);
          const lg = ctx.shape(svg, "g", {});
          ctx.shape(lg, "circle", { cx: p.x, cy: p.y, r: 22, fill: "transparent" });
          ctx.shape(lg, "circle", { cx: p.x, cy: p.y, r: 10, fill: "#eab308", stroke: "#fff", "stroke-width": 2 });
          const lx = li === 1 ? p.x + 26 : li === 3 ? p.x - 26 : p.x;
          const ly = li === 0 ? p.y - 28 : li === 2 ? p.y + 37 : p.y + 4;
          const anchor = li === 1 ? "start" : li === 3 ? "end" : "middle";
          ctx.shape(lg, "text", { x: lx, y: ly, "text-anchor": anchor, "font-size": 11, "font-weight": 800, fill: "#fde047", "pointer-events": "none" }, lm.label);
          makeButton(lg, () => {
            playing = false;
            if (lm.idx === 0 && stepIdx >= 12) {
              stepIdx = totalSteps;
              closed = true;
              ctx.sfx.win();
            } else {
              stepIdx = lm.idx;
              closed = false;
              ctx.sfx.pop();
            }
            render();
          }, `Jump to ${lm.label}`);
        });

        const egoDot = ctx.shape(svg, "circle", { cx: 320, cy: 76, r: 11, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });
        makeButton(egoDot, () => {
          playing = false;
          if (stepIdx >= totalSteps) { stepIdx = 0; closed = false; }
          else stepIdx = Math.min(totalSteps, stepIdx + 2);
          if (stepIdx === totalSteps) { closed = true; ctx.sfx.win(); }
          else ctx.sfx.pop();
          render();
        }, "Advance ego car along loop");

        timer = setInterval(() => {
          if (!playing) return;
          if (stepIdx < totalSteps) {
            stepIdx++;
            if (stepIdx === totalSteps) {
              playing = false;
              closed = true;
              ctx.sfx.win();
            }
            render();
          }
        }, 190);
        ctx.onCleanup(() => clearInterval(timer));

        function render() {
          const pts = [];
          odomDots.replaceChildren();
          for (let i = 0; i <= stepIdx; i++) {
            const p = driftedPose(i);
            pts.push(`${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
            ctx.shape(odomDots, "circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 3.8, fill: closed ? "#4ade80" : "#c084fc" });
          }
          odomPath.setAttribute("d", pts.join(" "));
          odomPath.setAttribute("stroke", closed ? "#22c55e" : "#a855f7");

          const cur = driftedPose(stepIdx);
          egoDot.setAttribute("cx", cur.x.toFixed(1));
          egoDot.setAttribute("cy", cur.y.toFixed(1));
          loopEdge.setAttribute("opacity", stepIdx === totalSteps ? "1" : "0");
          const p0 = truePose(0);
          loopEdge.setAttribute("x1", cur.x.toFixed(1));
          loopEdge.setAttribute("y1", cur.y.toFixed(1));
          loopEdge.setAttribute("x2", p0.x.toFixed(1));
          loopEdge.setAttribute("y2", p0.y.toFixed(1));

          const driftM = closed ? 0 : (Math.hypot(cur.x - truePose(stepIdx).x, cur.y - truePose(stepIdx).y) / 14).toFixed(2);
          if (closed) {
            ctx.status("Loop Closure at L1 Fountain! Pose-graph snapped onto truth!", "good");
          } else {
            ctx.status(`Step ${stepIdx}/${totalSteps} · Drift: ${driftM} m`);
          }

          addReadout(ctx, [
            ["Pose Nodes", `${stepIdx + 1} / ${totalSteps + 1}`],
            ["Loop Closure", closed ? "Solved (0.00 m)" : "Open Loop"],
            ["Drift Error", `${driftM} m`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Drive Loop", () => {
            if (stepIdx >= totalSteps) { stepIdx = 0; closed = false; }
            playing = !playing;
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("Step +2", () => {
            playing = false;
            stepIdx = Math.min(totalSteps, stepIdx + 2);
            if (stepIdx === totalSteps) { closed = true; ctx.sfx.win(); }
            else ctx.sfx.pop();
            render();
          }),
          ctx.btn("↺ Reset Loop", () => {
            playing = false;
            stepIdx = 0;
            closed = false;
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 5.3 · Lattice + Hybrid A* Nonholonomic Planner
    {
      id: "hybrid-astar-parking",
      tier: "ms",
      icon: "🧩",
      title: "Hybrid A* Nonholonomic Plan",
      prompt: "Drag the parked obstacle car into the aisle and watch Hybrid A* expand feasible turning-radius arcs!",
      speech: {
        en: "Drag the blocking car inside the parking lot to watch Hybrid A-star expand nonholonomic forward and reverse motion primitives around it.",
        fr: "Déplace la voiture gênante dans le parking et regarde Hybrid A-étoile explorer des primitives de braquage non holonomes.",
        zh: "拖动阻挡车辆改变通道空间，观察混合A星怎样基于最小转弯半径展开非完整约束前倒车搜索树。",
        yue: "拖動阻擋汽車改變車道闊度，睇吓混合A星點樣跟住轉彎半徑展開前去同倒後搜尋樹。",
      },
      biggerIdea: {
        summary: "Grid A* allows sharp 90° corners a real car cannot drive. Hybrid A* searches continuous (x, y, θ) poses using forward/reverse steering motion primitives, guided by max(holonomic_obstacle_heuristic, Reeds_Shepp_heuristic).",
        formula: "f(x, y, θ) = g + max( h_2D_grid(x, y),  h_ReedsShepp(x, y, θ) )",
        note: "Tree edges preserve kinematic feasibility at every meter of the parking maneuver.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Hybrid A-Star Nonholonomic Parking Search Tree");
        ctx.stage.append(svg);

        let blocker = { x: 315, y: 185 };
        let allowRev = true;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        // Parking bay walls
        ctx.shape(svg, "rect", { x: 465, y: 80, width: 115, height: 82, rx: 8, fill: "#0f172a", stroke: "#475569", "stroke-width": 2 });
        ctx.shape(svg, "rect", { x: 465, y: 244, width: 115, height: 82, rx: 8, fill: "#0f172a", stroke: "#475569", "stroke-width": 2 });
        ctx.shape(svg, "rect", { x: 465, y: 168, width: 115, height: 70, rx: 8, fill: "rgba(34,197,94,0.18)", stroke: "#22c55e", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
        ctx.shape(svg, "text", { x: 522, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#4ade80" }, "GOAL BAY");

        const treeG = ctx.shape(svg, "g", {});
        const bestPath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 4.5, "stroke-linecap": "round" });
        drawCarTop(ctx, svg, 96, 204, 0, { color: "var(--accent)", label: "EGO", w: 54, h: 28 });

        const blkHandle = ctx.handle(svg, blocker.x, blocker.y, {
          color: "#ef4444",
          r: 22,
          hitR: 30,
          label: "🚧",
          pulse: true,
          attrs: { "aria-label": "Drag blocking obstacle car" },
          onDrag: (nx, ny) => {
            blocker.x = clamp(nx, 175, 430);
            blocker.y = clamp(ny, 62, 338);
            render();
          },
        });

        function evalArc(ctrlY, revBranch = false) {
          const pts = [];
          let hit = false;
          for (let i = 0; i <= 24; i++) {
            const t = i / 24;
            const x = (1 - t) * (1 - t) * 96 + 2 * (1 - t) * t * 285 + t * t * 518;
            const y = (1 - t) * (1 - t) * 204 + 2 * (1 - t) * t * ctrlY + t * t * 203;
            if (Math.hypot(x - blocker.x, y - blocker.y) < 38) hit = true;
            pts.push([x, y]);
          }
          const len = Math.hypot(285 - 96, ctrlY - 204) + Math.hypot(518 - 285, 203 - ctrlY) + (revBranch ? 25 : 0);
          return { pts, hit, len };
        }

        function render() {
          setHandlePos(blkHandle, blocker.x, blocker.y);
          treeG.replaceChildren();
          const cands = [58, 108, 155, 204, 255, 305, 348].map((cy, idx) => ({
            cy,
            rev: idx === 0 || idx === 6,
            ...evalArc(cy, idx === 0 || idx === 6),
          }));

          let best = null;
          cands.forEach((c) => {
            if (c.rev && !allowRev) return;
            const d = c.pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
            ctx.shape(treeG, "path", {
              d,
              fill: "none",
              stroke: c.hit ? "rgba(239,68,68,0.3)" : c.rev ? "rgba(250,204,21,0.48)" : "rgba(148,163,184,0.35)",
              "stroke-width": 2,
              "stroke-dasharray": c.rev ? "4 3" : null,
            });
            if (!c.hit && (!best || c.len < best.len)) best = c;
          });

          if (best) {
            bestPath.setAttribute("d", best.pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));
            ctx.status(`Hybrid A* expanded ${cands.length} motion primitives · Clear arc ${fmt(best.len / 20, 1)} m`, "good");
          } else {
            bestPath.setAttribute("d", "");
            ctx.status("All forward arcs blocked! Enable Reverse Primitives or drag obstacle.", "danger");
          }

          addReadout(ctx, [
            ["Search Primitives", `${allowRev ? "Fwd + Rev" : "Fwd Only"}`],
            ["Feasible Arcs", `${cands.filter((c) => !c.hit && (allowRev || !c.rev)).length}`],
            ["Best Cost", best ? `${fmt(best.len / 20, 1)} m` : "Blocked"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🔄 Toggle Reverse Arcs", () => { allowRev = !allowRev; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("🚧 Center Block", () => { blocker = { x: 285, y: 204 }; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 5.4 · Model Predictive Control (MPC) Corridor Constraints
    {
      id: "mpc-corridor",
      tier: "ms",
      icon: "🛤️",
      title: "MPC Corridor Horizon",
      prompt: "Drag the cone into the lane and tune horizon N to watch MPC optimize smoothly inside corridor bounds!",
      speech: {
        en: "Drag the orange obstacle inside the road corridor and adjust prediction horizon N to see Model Predictive Control bend the trajectory smoothly within lane bounds.",
        fr: "Déplace l'obstacle dans le couloir et règle l'horizon de prédiction N pour voir la commande prédictive MPC contourner sans sortir des limites.",
        zh: "把障碍物拖入车道，调节预测时域N，观察模型预测控制MPC如何在车道硬约束内优化平滑避障轨迹。",
        yue: "將障礙物拖入車道再調較預測步數N，睇吓MPC點樣喺車道邊界內計出最順滑嘅避障軌跡。",
      },
      biggerIdea: {
        summary: "Model Predictive Control solves a finite-horizon optimal control problem every 50 ms: minimize tracking error + steering effort subject to hard corridor walls y_min ≤ y_k ≤ y_max and obstacle clearance.",
        formula: "min_{u_0…u_{N-1}} Σ (w_y e_k² + w_δ δ_k² + w_Δ Δδ_k²)   s.t.   y_min ≤ y_k ≤ y_max",
        note: "Longer horizon N sees the obstacle earlier so steering effort stays smooth and inside corridor limits.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Model Predictive Control Receding Horizon Corridor Optimization");
        ctx.stage.append(svg);

        let obs = { x: 330, y: 185 };
        let horizonN = 12; // 4 .. 16

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 272, rx: 18, fill: "#1e293b" });
        // Corridor hard walls y=70 .. y=250
        ctx.shape(svg, "line", { x1: 28, y1: 70, x2: 612, y2: 70, stroke: "#ef4444", "stroke-width": 3.5 });
        ctx.shape(svg, "line", { x1: 28, y1: 250, x2: 612, y2: 250, stroke: "#ef4444", "stroke-width": 3.5 });
        ctx.shape(svg, "line", { x1: 28, y1: 160, x2: 612, y2: 160, stroke: "#fde047", "stroke-width": 2, "stroke-dasharray": "10 8" });
        ctx.shape(svg, "text", { x: 42, y: 60, "font-size": 11, "font-weight": 800, fill: "#fca5a5" }, "Corridor Upper Wall y_max");

        const mpcPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22d3ee", "stroke-width": 4.5, "stroke-linecap": "round" });
        const knotsG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, svg, 76, 160, 0, { color: "var(--accent)", label: "MPC", w: 48, h: 24 });

        const obsHandle = ctx.handle(svg, obs.x, obs.y, {
          color: "#f97316",
          r: 18,
          hitR: 28,
          label: "🚧",
          pulse: true,
          attrs: { "aria-label": "Drag obstacle inside MPC lane corridor" },
          onDrag: (nx, ny) => {
            obs.x = clamp(nx, 170, 540);
            obs.y = clamp(ny, 92, 228);
            render();
          },
        });

        // Horizon handle bar
        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 120, y: 344, width: 400, height: 12, rx: 6, fill: "#cbd5e1" });
        const hTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Prediction Horizon N = 12 steps");
        const hHandle = ctx.handle(svg, 380, 350, {
          color: "#7c3aed",
          r: 13,
          hitR: 25,
          label: "N",
          attrs: { "aria-label": "Drag MPC prediction horizon N" },
          onDrag: (nx) => {
            horizonN = Math.round(clamp(4 + ((nx - 120) / 400) * 12, 4, 16));
            render();
          },
        });

        function render() {
          setHandlePos(obsHandle, obs.x, obs.y);
          setHandlePos(hHandle, 120 + ((horizonN - 4) / 12) * 400, 350);

          const startX = 102;
          const stepPx = 30;
          const avoidSign = obs.y >= 160 ? -1 : 1;
          const clearR = 54;
          const pts = [[startX, 160]];
          let maxSteerCost = 0;
          let violated = false;

          knotsG.replaceChildren();
          for (let k = 1; k <= horizonN; k++) {
            const x = Math.min(596, startX + k * stepPx);
            const distToObsX = Math.abs(x - obs.x);
            const spread = 45 + horizonN * 6;
            const bump = Math.exp(-(distToObsX * distToObsX) / (2 * spread * spread));
            const targetPush = Math.max(0, clearR - Math.abs(160 - obs.y));
            const y = clamp(160 + avoidSign * targetPush * bump, 82, 238);
            if (Math.hypot(x - obs.x, y - obs.y) < 30) violated = true;
            const dy = y - pts[pts.length - 1][1];
            maxSteerCost += dy * dy;
            pts.push([x, y]);
            ctx.shape(knotsG, "circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 4, fill: "#38bdf8", stroke: "#fff", "stroke-width": 1 });
          }

          mpcPath.setAttribute("d", pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));
          mpcPath.setAttribute("stroke", violated ? "#ef4444" : "#22d3ee");

          hTxt.textContent = `MPC Horizon N = ${horizonN} steps (${fmt(horizonN * 0.2, 1)} s lookahead)`;
          ctx.status(
            violated ? "Horizon too short — obstacle too close for smooth bend!" : `MPC solved N=${horizonN} within corridor [y_min, y_max]`,
            violated ? "danger" : "good",
          );
          addReadout(ctx, [
            ["Horizon N", `${horizonN} steps`],
            ["Corridor Bounds", violated ? "Tight Clearance!" : "Satisfied"],
            ["Control Cost J", fmt(maxSteerCost / 100, 2)],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("Short N=5", () => { horizonN = 5; ctx.sfx.pop(); render(); }),
          ctx.btn("Long N=15", () => { horizonN = 15; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 5.5 · 2D CBF Safety Filter
    {
      id: "cbf-safety-filter",
      tier: "ms",
      icon: "🛡️",
      title: "2D CBF Safety Filter",
      prompt: "Drag the desired velocity arrow u_des straight into the danger circle—watch the CBF-QP deflect u_safe tangentially!",
      speech: {
        en: "Aim the desired velocity arrow straight into the obstacle safety circle and watch the Control Barrier Function QP bend your safe velocity cleanly around the boundary.",
        fr: "Dirige la vitesse désirée vers le cercle d'obstacle et vois la barrière de contrôle CBF dévier la commande le long de la tangente.",
        zh: "把期望速度箭头直接指入障碍物保护圈，观察二维控制障碍函数怎样将危险速度切向偏转绕行。",
        yue: "將期望速度箭嘴直接指入障礙物安全圈，睇吓CBF安全過濾器點樣將速度切線偏轉繞過危險。",
      },
      biggerIdea: {
        summary: "Given a circular obstacle barrier h(p) = ||p − p_obs||² − R² ≥ 0, any nominal command u_des that would shrink h faster than −γ h(p) is minimally projected onto the half-space 2(p − p_obs)^T u ≥ −γ h(p).",
        formula: "u_safe = argmin_u ||u − u_des||²   s.t.   ∇h(p)^T u + γ h(p) ≥ 0",
        note: "Near the circle boundary h → 0, the inward normal velocity is strictly clamped to ≤ 0.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("2D Control Barrier Function Tangent Safety Deflection");
        ctx.stage.append(svg);

        let ego = { x: 165, y: 205 };
        let uTip = { x: 286, y: 198 };
        const obs = { x: 340, y: 200, R: 74 };
        let gamma = 1.5;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        ctx.shape(svg, "circle", { cx: obs.x, cy: obs.y, r: obs.R, fill: "rgba(239,68,68,0.22)", stroke: "#ef4444", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(svg, "circle", { cx: obs.x, cy: obs.y, r: 22, fill: "#b91c1c", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: obs.x, y: obs.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "OBS");

        const vecG = ctx.shape(svg, "g", {});
        ctx.shape(svg, "text", { x: 30, y: 40, "font-size": 12, "font-weight": 800, fill: "#f97316" }, "→ Nominal u_des");
        ctx.shape(svg, "text", { x: 175, y: 40, "font-size": 12, "font-weight": 800, fill: "#22c55e" }, "→ CBF Filtered u_safe");

        const egoHandle = ctx.handle(svg, ego.x, ego.y, {
          color: "var(--accent)",
          r: 14,
          hitR: 26,
          label: "p",
          attrs: { "aria-label": "Drag robot position near obstacle" },
          onDrag: (nx, ny) => {
            ego.x = clamp(nx, 48, 592);
            ego.y = clamp(ny, 48, 352);
            render();
          },
        });

        const uHandle = ctx.handle(svg, uTip.x, uTip.y, {
          color: "#f97316",
          r: 13,
          hitR: 26,
          label: "u",
          pulse: true,
          attrs: { "aria-label": "Drag desired velocity vector u_des" },
          onDrag: (nx, ny) => {
            uTip.x = clamp(nx, 48, 592);
            uTip.y = clamp(ny, 48, 352);
            render();
          },
        });

        function render() {
          setHandlePos(egoHandle, ego.x, ego.y);
          setHandlePos(uHandle, uTip.x, uTip.y);
          vecG.replaceChildren();

          const dx = ego.x - obs.x;
          const dy = ego.y - obs.y;
          const dist2 = dx * dx + dy * dy;
          const h = (dist2 - obs.R * obs.R) / 2500; // normalized
          const ux = (uTip.x - ego.x) / 30;
          const uy = (uTip.y - ego.y) / 30;
          // grad h = 2*(ego - obs)/2500
          const gx = (2 * dx) / 2500;
          const gy = (2 * dy) / 2500;
          const gNorm2 = gx * gx + gy * gy + 1e-8;
          const slack = gx * ux + gy * uy + gamma * h;

          let sx = ux, sy = uy;
          let overridden = false;
          if (slack < 0) {
            overridden = true;
            const lam = -slack / gNorm2;
            sx = ux + lam * gx;
            sy = uy + lam * gy;
          }

          drawArrow(ctx, vecG, ego.x, ego.y, uTip.x, uTip.y, "#f97316", { width: 3, dash: "5 4" });
          const safeEndX = clamp(ego.x + sx * 30, 28, 612);
          const safeEndY = clamp(ego.y + sy * 30, 28, 372);
          drawArrow(ctx, vecG, ego.x, ego.y, safeEndX, safeEndY, "#22c55e", { width: 4.5 });

          ctx.status(
            overridden ? `CBF Active! Deflected unsafe velocity tangentially (h = ${fmt(h, 2)})` : `Inside safe cone (h = ${fmt(h, 2)}) — u_safe = u_des`,
            h < 0 ? "danger" : overridden ? "warn" : "good",
          );
          addReadout(ctx, [
            ["Barrier h(x)", fmt(h, 2)],
            ["CBF Override", overridden ? "YES (Tangent)" : "No (Safe)"],
            ["γ Gain", fmt(gamma, 1)],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🎯 Aim At Obstacle", () => { ego = { x: 206, y: 200 }; uTip = { x: 294, y: 200 }; ctx.sfx.pop(); render(); }, { primary: true }),
          ctx.btn("🛡️ γ = 0.6 vs 2.5", () => { gamma = gamma < 1.2 ? 2.5 : 0.6; ctx.sfx.chime(); render(); }),
        ]);

        render();
      },
    },

    // 5.6 (Existing pomdp-left-turn preserved!) · POMDP Left Turn & V2X
    {
      id: "pomdp-left-turn",
      tier: "ms",
      icon: "🤔",
      title: "POMDP Left Turn & V2X",
      prompt: "Creep forward or toggle the V2X Beacon to resolve oncoming yield belief b(yield) before turning!",
      speech: {
        en: "Creep forward or turn on the roadside V2X beacon to resolve hidden intent belief before making an unprotected left turn.",
        fr: "Avance doucement ou active la balise V2X pour connaître l'intention cachée avant de tourner à gauche.",
        zh: "向前试探或开启路侧V2X协同感知，更新对向车辆让行信念后再安全左转。",
        yue: "慢慢爬前啲或者開路邊V2X訊號，確認對頭車會唔會讓先至安全左轉。",
      },
      biggerIdea: {
        summary: "An occluded unprotected left turn is a Partially Observable Markov Decision Process (POMDP): the car maintains a belief state b(yield) ∈ [0,1] and takes information-gathering creep actions or receives V2X broadcasts.",
        formula: "b'(s') ∝ P(o | s', a) · Σ_s P(s' | s, a) b(s)\nInformation gain + V2X collapses entropy H(b) → 0",
        note: "Never commit across an oncoming lane while b(yield) sits near maximum uncertainty (0.50).",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("POMDP Unprotected Left Turn with Occlusion and V2X");
        ctx.stage.append(svg);

        let egoCreep = 0;
        let v2xOn = false;
        let trueYield = Math.random() > 0.45;
        let belief = 0.5;
        let outcome = "";

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#334155" });
        ctx.shape(svg, "rect", { x: 220, y: 14, width: 200, height: 372, fill: "#1e293b" });
        ctx.shape(svg, "rect", { x: 14, y: 120, width: 612, height: 160, fill: "#1e293b" });
        ctx.shape(svg, "line", { x1: 320, y1: 20, x2: 320, y2: 380, stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "10 8" });

        ctx.shape(svg, "rect", { x: 252, y: 126, width: 62, height: 78, rx: 10, fill: "#475569", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 283, y: 168, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "Truck");

        ctx.shape(svg, "rect", { x: 248, y: 36, width: 48, height: 64, rx: 10, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        const v2xWave = ctx.shape(svg, "circle", { cx: 272, cy: 68, r: 46, fill: "none", stroke: "#38bdf8", "stroke-width": 2.5, "stroke-dasharray": "5 4", opacity: 0 });
        const v2xBeacon = ctx.shape(svg, "g", {});
        ctx.shape(v2xBeacon, "rect", { x: 144, y: 42, width: 76, height: 36, rx: 10, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 1.8 });
        ctx.shape(v2xBeacon, "text", { x: 182, y: 65, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#bae6fd", "pointer-events": "none" }, "📡 V2X");
        makeButton(v2xBeacon, () => {
          v2xOn = !v2xOn;
          outcome = "";
          ctx.sfx.chime();
          render();
        }, "Toggle roadside V2X beacon");

        const egoCar = ctx.shape(svg, "rect", { x: 332, y: 288, width: 48, height: 68, rx: 10, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });
        makeButton(egoCar, () => {
          egoCreep = Math.min(3, egoCreep + 1);
          outcome = "";
          ctx.sfx.pop();
          render();
        }, "Creep ego car forward");

        ctx.shape(svg, "rect", { x: 448, y: 28, width: 162, height: 96, rx: 12, fill: "var(--surface)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 529, y: 50, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Belief b(Yield)");
        ctx.shape(svg, "rect", { x: 464, y: 64, width: 130, height: 18, rx: 9, fill: "#e2e8f0" });
        const beliefBar = ctx.shape(svg, "rect", { x: 464, y: 64, width: 65, height: 18, rx: 9, fill: "#f59e0b" });
        const beliefTxt = ctx.shape(svg, "text", { x: 529, y: 106, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "50% Uncertain");

        function updateBelief() {
          if (v2xOn) {
            belief = trueYield ? 0.96 : 0.04;
          } else {
            const obsGain = egoCreep * 0.14;
            belief = trueYield ? clamp(0.5 + obsGain, 0.5, 0.92) : clamp(0.5 - obsGain, 0.08, 0.5);
          }
        }

        function render() {
          updateBelief();
          egoCar.setAttribute("y", (288 - egoCreep * 22).toFixed(1));
          v2xWave.setAttribute("opacity", v2xOn ? "1" : "0");
          beliefBar.setAttribute("width", (130 * belief).toFixed(1));
          beliefBar.setAttribute("fill", belief > 0.75 ? "#22c55e" : belief < 0.25 ? "#ef4444" : "#f59e0b");
          beliefTxt.textContent = `${Math.round(belief * 100)}% ${belief > 0.75 ? "Yielding" : belief < 0.25 ? "Not Yielding" : "Uncertain"}`;

          if (outcome === "safe_turn") {
            ctx.status("High b(yield) confirmed — completed safe left turn!", "good");
          } else if (outcome === "safe_wait") {
            ctx.status("Correctly waited for oncoming car to pass!", "good");
          } else if (outcome === "unsafe") {
            ctx.status("Unsafe! Turned before resolving b(yield)!", "danger");
          } else {
            ctx.status(`Creep ${egoCreep}/3 · b(yield) = ${belief.toFixed(2)}`);
          }

          addReadout(ctx, [
            ["b(yield)", `${(belief * 100).toFixed(0)}%`],
            ["V2X Beacon", v2xOn ? "Connected" : "Off"],
            ["Creep Step", `${egoCreep} / 3`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🐢 Creep +0.5m", () => { egoCreep = Math.min(3, egoCreep + 1); outcome = ""; ctx.sfx.pop(); render(); }),
          ctx.btn("📡 Toggle V2X", () => { v2xOn = !v2xOn; outcome = ""; ctx.sfx.chime(); render(); }),
        ]);
        ctrlRow(ctx, [
          ctx.btn("✋ Wait", () => { outcome = "safe_wait"; ctx.sfx.chime(); render(); }),
          ctx.btn("↪ Turn Left", () => {
            if (!trueYield || (belief < 0.7 && !v2xOn)) {
              outcome = "unsafe";
              ctx.sfx.boing();
            } else {
              outcome = "safe_turn";
              ctx.sfx.win();
            }
            render();
          }, { primary: true }),
          ctx.btn("🎲 New Traffic", () => {
            trueYield = Math.random() > 0.45;
            egoCreep = 0;
            outcome = "";
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 5.7 · Bird's-Eye-View (BEV) Multi-Camera Transformer Fusion
    {
      id: "bev-transformer-fusion",
      tier: "ms",
      icon: "🦅",
      title: "BEV Multi-Camera Transformer",
      prompt: "Drag the BEV Query token around the top-down grid and toggle cameras to inspect spatial cross-attention!",
      speech: {
        en: "Drag the bird's-eye-view query token around the car to watch transformer cross-attention pull features from matching surround cameras.",
        fr: "Déplace le jeton de requête BEV autour de la voiture pour voir l'attention croisée fusionner les caméras environnantes.",
        zh: "在俯视图网格中拖动BEV查询点，观察Transformer空间交叉注意力怎样从多视角相机拉取特征。",
        yue: "喺鳥瞰網格拖動BEV查詢點，睇吓Transformer交叉注意力點樣從四面八方鏡頭抽取特徵。",
      },
      biggerIdea: {
        summary: "BEVFormer places learned 3D query pillars across a Bird's-Eye-View grid, projects each query onto overlapping surround cameras via intrinsics/extrinsics, and fuses multi-view image tokens via spatial cross-attention.",
        formula: "BEV(x,y) = Σ_{cam ∈ V_hit} Attn(Q_{x,y}, K_{cam}(π(x,y,z)), V_{cam})",
        note: "Overlapping fields of view prevent seams between front, side, and rear cameras.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Bird's-Eye-View Multi-Camera Transformer Spatial Cross-Attention");
        ctx.stage.append(svg);

        const cams = [
          { id: "front", label: "Front Cam", on: true, ang: -Math.PI / 2, spread: 0.72, col: "#38bdf8" },
          { id: "left", label: "Left Cam", on: true, ang: Math.PI, spread: 0.65, col: "#22c55e" },
          { id: "right", label: "Right Cam", on: true, ang: 0, spread: 0.65, col: "#f59e0b" },
          { id: "rear", label: "Rear Cam", on: true, ang: Math.PI / 2, spread: 0.72, col: "#c084fc" },
        ];
        let query = { x: 380, y: 120 };
        const cx = 320, cy = 200;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        // BEV Grid lines
        for (let gx = 60; gx <= 580; gx += 40) ctx.shape(svg, "line", { x1: gx, y1: 24, x2: gx, y2: 376, stroke: "#1e293b", "stroke-width": 1 });
        for (let gy = 40; gy <= 360; gy += 40) ctx.shape(svg, "line", { x1: 28, y1: gy, x2: 612, y2: gy, stroke: "#1e293b", "stroke-width": 1 });

        const conesG = ctx.shape(svg, "g", {});
        const attnG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, svg, cx, cy, -90, { color: "var(--accent)", label: "EGO", w: 48, h: 24 });

        const qHandle = ctx.handle(svg, query.x, query.y, {
          color: "#fde047",
          r: 13,
          hitR: 26,
          label: "Q",
          pulse: true,
          attrs: { "aria-label": "Drag BEV query point across the grid" },
          onDrag: (nx, ny) => {
            query.x = clamp(nx, 46, 594);
            query.y = clamp(ny, 46, 354);
            render();
          },
        });

        function inCamFov(cam, px, py) {
          const ang = Math.atan2(py - cy, px - cx);
          const diff = Math.abs(Math.atan2(Math.sin(ang - cam.ang), Math.cos(ang - cam.ang)));
          return diff <= cam.spread;
        }

        function render() {
          setHandlePos(qHandle, query.x, query.y);
          conesG.replaceChildren();
          attnG.replaceChildren();

          let hits = [];
          cams.forEach((c) => {
            if (!c.on) return;
            const r = 165;
            const p1x = cx + Math.cos(c.ang - c.spread) * r;
            const p1y = cy + Math.sin(c.ang - c.spread) * r;
            const p2x = cx + Math.cos(c.ang + c.spread) * r;
            const p2y = cy + Math.sin(c.ang + c.spread) * r;
            ctx.shape(conesG, "polygon", {
              points: `${cx},${cy} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`,
              fill: c.col,
              opacity: 0.16,
              stroke: c.col,
              "stroke-width": 1.5,
            });
            if (inCamFov(c, query.x, query.y)) {
              hits.push(c.label.split(" ")[0]);
              const cxCam = cx + Math.cos(c.ang) * 20;
              const cyCam = cy + Math.sin(c.ang) * 20;
              ctx.shape(attnG, "line", { x1: cxCam.toFixed(1), y1: cyCam.toFixed(1), x2: query.x.toFixed(1), y2: query.y.toFixed(1), stroke: c.col, "stroke-width": 3, "stroke-dasharray": "5 3" });
            }
          });

          ctx.status(
            hits.length ? `BEV Query Q attending to ${hits.length} view(s): ${hits.join(" + ")}` : "BEV Query in blind sector — enable missing camera!",
            hits.length >= 2 ? "good" : hits.length === 1 ? "" : "warn",
          );
          addReadout(ctx, [
            ["Active Cameras", `${cams.filter((c) => c.on).length} / 4`],
            ["Cross-Attn Views", hits.length ? hits.join(", ") : "None (Occluded)"],
          ]);
        }

        ctrlRow(ctx, cams.map((c) =>
          ctx.btn(c.label.split(" ")[0], () => {
            c.on = !c.on;
            ctx.sfx.pop();
            render();
          }, { active: true }),
        ));

        render();
      },
    },

    // 5.8 · Probabilistic Risk-Aware Multi-Modal Motion Forecasting
    {
      id: "multimodal-forecasting",
      tier: "ms",
      icon: "🌿",
      title: "Multi-Modal Motion Forecast",
      prompt: "Drag the human car's Turn-Signal Bias handle to shift a 3-mode Gaussian mixture forecast across intersection forks!",
      speech: {
        en: "Drag the blinker bias handle to reshape the probability weights of a three-mode Gaussian mixture forecast: straight, left turn, or slow yield.",
        fr: "Déplace le biais de clignotant pour rééquilibrer les trois modes probables du mélange gaussien à l'intersection.",
        zh: "拖动转向意图偏置点，观察交叉口处直行、左转、减速三种高斯混合预测轨迹概率扇面的动态变化。",
        yue: "拖動轉向意圖偏置點，睇吓路口直行、左轉、減速三條高斯混合預測軌跡機率扇面點樣變化。",
      },
      biggerIdea: {
        summary: "An intersection car won't drive the average of 'left' and 'straight' into a median! Multi-modal forecasters output a Mixture of Gaussians over K discrete intentions (straight, turn, yield) with probabilities π_k summing to 1.",
        formula: "p(Y | X) = Σ_{k=1}^K π_k · 𝒩(Y; μ_k(t), Σ_k(t))   (Σ π_k = 1)",
        note: "Risk-aware planners check collision cost against all modes whose π_k exceeds a safety threshold.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Multi-Modal Gaussian Mixture Trajectory Forecasting at Intersection");
        ctx.stage.append(svg);

        let bias = 0.0; // -1 (Left) .. +1 (Right/Yield)

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        // T/Cross fork
        ctx.shape(svg, "rect", { x: 240, y: 14, width: 160, height: 274, fill: "#334155" });
        ctx.shape(svg, "rect", { x: 14, y: 74, width: 612, height: 112, fill: "#334155" });

        const fanG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, svg, 320, 248, -90, { color: "#f97316", label: "AGT", w: 46, h: 24, lidar: false });

        // Bottom bias handle
        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const bTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Intent Bias: Balanced");
        const bHandle = ctx.handle(svg, 320, 350, {
          color: "#a855f7",
          r: 13,
          hitR: 25,
          label: "π",
          pulse: true,
          attrs: { "aria-label": "Drag turn intent bias between left, straight, and right" },
          onDrag: (nx) => {
            bias = clamp(((nx - 110) / 420) * 2 - 1, -1, 1);
            render();
          },
        });

        function render() {
          setHandlePos(bHandle, 110 + ((bias + 1) / 2) * 420, 350);
          // Softmax weights over 3 modes: Left (-0.8), Straight (0), Right (+0.8)
          const l1 = Math.exp(-3.2 * Math.pow(bias + 0.85, 2));
          const l2 = Math.exp(-3.2 * Math.pow(bias, 2));
          const l3 = Math.exp(-3.2 * Math.pow(bias - 0.85, 2));
          const sum = l1 + l2 + l3;
          const modes = [
            { name: "Left", p: l1 / sum, col: "#38bdf8", d: "M 320 226 Q 315 130 120 126" },
            { name: "Straight", p: l2 / sum, col: "#22c55e", d: "M 320 226 L 320 34" },
            { name: "Right", p: l3 / sum, col: "#f59e0b", d: "M 320 226 Q 325 130 520 126" },
          ];

          fanG.replaceChildren();
          modes.forEach((m) => {
            ctx.shape(fanG, "path", {
              d: m.d,
              fill: "none",
              stroke: m.col,
              "stroke-width": (4 + m.p * 26).toFixed(1),
              opacity: (0.14 + m.p * 0.35).toFixed(2),
              "stroke-linecap": "round",
            });
            ctx.shape(fanG, "path", {
              d: m.d,
              fill: "none",
              stroke: m.col,
              "stroke-width": (1.8 + m.p * 4).toFixed(1),
              opacity: (0.35 + m.p * 0.65).toFixed(2),
              "stroke-linecap": "round",
            });
          });

          const top = modes.reduce((a, b) => (b.p > a.p ? b : a));
          bTxt.textContent = `Left ${Math.round(modes[0].p * 100)}% · Straight ${Math.round(modes[1].p * 100)}% · Right ${Math.round(modes[2].p * 100)}%`;
          ctx.status(`Dominant mode: ${top.name} (${Math.round(top.p * 100)}%) — multi-modal planner hedges all >10%!`, "good");
          addReadout(ctx, [
            ["π₁ Left", `${Math.round(modes[0].p * 100)}%`],
            ["π₂ Straight", `${Math.round(modes[1].p * 100)}%`],
            ["π₃ Right", `${Math.round(modes[2].p * 100)}%`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⬅ Blinker Left", () => { bias = -0.9; ctx.sfx.pop(); render(); }),
          ctx.btn("⬆ Straight", () => { bias = 0; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("➡ Blinker Right", () => { bias = 0.9; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },
  ];

  S.registerUnit("self_driving", "u5-slam-mpc-bev", chapters);
})();
