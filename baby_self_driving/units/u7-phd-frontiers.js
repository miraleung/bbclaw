/* Unit 7 (PhD Frontiers): Differential Games, 3DGS, STL, CVaR MPC, Sim2Real, MaxEnt IRL, Topological & Simplex (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySelfDrivingKit;
  const { clamp, safeDiv, fmt, wrapCtx, setHandlePos, addReadout, makeButton, ctrlRow, drawCarTop, drawArrow } = K;

  const chapters = [
    // 7.1 · Stackelberg & Nash Differential Games at Merges
    {
      id: "stackelberg-nash-games",
      tier: "phd",
      icon: "♟️",
      title: "Stackelberg & Nash Merge Games",
      prompt: "Drag human aggressiveness β_H and toggle Stackelberg vs Nash to watch equilibrium merge trajectories separate!",
      speech: {
        en: "Adjust the human driver's aggressiveness and switch between Stackelberg leader-follower and symmetric Nash differential games at a tight highway merge.",
        fr: "Ajuste l'agressivité du conducteur humain et compare les équilibres de Stackelberg et de Nash lors d'une insertion serrée.",
        zh: "拖动人类驾驶员激进系数，对比斯塔克尔伯格主从博弈与纳什均衡博弈下的匝道汇入轨迹。",
        yue: "拖動人類司機進取係數，比較Stackelberg主從博弈同Nash均衡博弈下嘅匯入軌跡。",
      },
      biggerIdea: {
        summary: "In a Stackelberg game, the autonomous car commits to trajectory u_E knowing the human's best response u_H*(u_E), nudging slightly to signal intent and claim or yield the slot cleanly. In symmetric Nash, both solve coupled best responses simultaneously.",
        formula: "Stackelberg:  min_{u_E} J_E(u_E, u_H*(u_E))   |   Nash:  u_i* = argmin J_i(u_i, u_{-i}*)",
        note: "Game-theoretic planners avoid the 'freezing robot' deadlock by modeling mutual responsiveness.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Stackelberg vs Nash Differential Game at Highway Merge");
        ctx.stage.append(svg);

        let betaH = 0.45; // 0 (polite) .. 1 (aggressive)
        let gameType = "stackelberg"; // stackelberg | nash

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "rect", { x: 14, y: 90, width: 612, height: 76, fill: "#334155" });
        ctx.shape(svg, "polygon", { points: "14,254 270,254 450,166 14,166", fill: "#334155" });

        const egoPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22d3ee", "stroke-width": 4 });
        const humPath = ctx.shape(svg, "path", { fill: "none", stroke: "#f97316", "stroke-width": 4 });
        drawCarTop(ctx, svg, 110, 128, 0, { color: "#f97316", label: "HUM", w: 46, h: 24, lidar: false });
        drawCarTop(ctx, svg, 110, 224, -14, { color: "var(--accent)", label: "EGO", w: 46, h: 24 });

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const bTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Human Aggressiveness β_H: 45%");
        const bHandle = ctx.handle(svg, 299, 350, {
          color: "#f97316",
          r: 13,
          hitR: 25,
          label: "β",
          pulse: true,
          attrs: { "aria-label": "Drag human aggressiveness beta_H" },
          onDrag: (nx) => {
            betaH = clamp((nx - 110) / 420, 0, 1);
            render();
          },
        });

        function render() {
          setHandlePos(bHandle, 110 + betaH * 420, 350);
          const egoLeads = gameType === "stackelberg" ? betaH < 0.62 : betaH < 0.45;
          const egoEnd = egoLeads ? 540 : 410;
          const humEnd = egoLeads ? 390 : 550;

          egoPath.setAttribute("d", `M 134 220 C 260 206, 320 132, ${egoEnd} 128`);
          humPath.setAttribute("d", `M 134 128 L ${humEnd} 128`);

          bTxt.textContent = `${gameType === "stackelberg" ? "Stackelberg" : "Nash"} · β_H = ${Math.round(betaH * 100)}% → ${egoLeads ? "Ego Merges Ahead" : "Ego Yields Behind"}`;
          ctx.status(
            `${gameType.toUpperCase()} Equilibrium: ${egoLeads ? "Human yields cleanly as Ego commits!" : "Ego yields slot behind aggressive Human!"}`,
            "good",
          );
          addReadout(ctx, [
            ["Game Type", gameType === "stackelberg" ? "Stackelberg Leader" : "Symmetric Nash"],
            ["Human β_H", `${Math.round(betaH * 100)}%`],
            ["Merge Order", egoLeads ? "Ego Ahead" : "Human Ahead"],
          ]);
        }

        const gChips = ctx.chipGroup(
          [
            { value: "stackelberg", label: "Stackelberg" },
            { value: "nash", label: "Nash Eq." },
          ],
          "stackelberg",
          (v) => { gameType = v; render(); },
        );
        ctx.controls.append(gChips);
        render();
      },
    },

    // 7.2 · Neural Radiance / 3D Gaussian Splatting Closed-Loop Sim
    {
      id: "nerf-3dgs-closed-loop",
      tier: "phd",
      icon: "✨",
      title: "3D Gaussian Splatting Sim",
      prompt: "Drag the virtual ego camera sideways off the recorded log path to watch 3D Gaussian splats synthesize novel views!",
      speech: {
        en: "Drag the simulated ego camera laterally off the original recording trajectory to inspect how 3D Gaussian Splatting projects anisotropic splats into crisp novel viewpoints.",
        fr: "Déplace la caméra virtuelle hors de la trajectoire enregistrée pour voir le splatting gaussien 3D synthétiser de nouvelles vues.",
        zh: "把仿真相机横向拖离原始采集轨迹，观察3D高斯溅射如何把各向异性椭球投影渲染出全新视角。",
        yue: "將虛擬鏡頭橫向拖離原錄製路線，睇吓3D高斯潑濺點樣實時合成新視角畫面。",
      },
      biggerIdea: {
        summary: "Static video logs break the instant a closed-loop planner steers 1.5 m off the recorded track. 3D Gaussian Splatting fits millions of 3D ellipsoids (μ_i, Σ_i, α_i, SH_i) so any novel camera pose renders photorealistic pixels in real time via differentiable α-blending.",
        formula: "C(p) = Σ_{i=1}^N c_i · α_i' · Π_{j=1}^{i-1} (1 − α_j')   (Covariance Σ' = J W Σ W^T J^T)",
        note: "Near sparse observation edges, elongated splats reveal view-extrapolation uncertainty.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("3D Gaussian Splatting Novel View Synthesis for Closed-Loop Simulation");
        ctx.stage.append(svg);

        let latOffM = 1.2; // -3 .. +3 m off log track

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#0f172a" });
        // Left: top-down splat field + recorded track vs novel camera; Right: synthesized camera view
        ctx.shape(svg, "rect", { x: 26, y: 26, width: 280, height: 248, rx: 14, fill: "#1e293b", stroke: "#334155" });
        ctx.shape(svg, "rect", { x: 322, y: 26, width: 290, height: 248, rx: 14, fill: "#090e18", stroke: "#38bdf8" });
        ctx.shape(svg, "text", { x: 166, y: 46, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1" }, "3DGS Splat Scene (Top)");
        ctx.shape(svg, "text", { x: 467, y: 46, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#38bdf8" }, "Synthesized Novel View");

        // Recorded path line & Gaussian splat ellipses
        ctx.shape(svg, "line", { x1: 166, y1: 60, x2: 166, y2: 260, stroke: "#22c55e", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        const splats = [
          { x: 96, y: 110, rx: 18, ry: 8, rot: 25, col: "#38bdf8" },
          { x: 236, y: 120, rx: 20, ry: 9, rot: -20, col: "#4ade80" },
          { x: 106, y: 168, rx: 16, ry: 7, rot: 12, col: "#facc15" },
          { x: 226, y: 184, rx: 18, ry: 8, rot: -15, col: "#c084fc" },
        ];
        splats.forEach((s) => {
          ctx.shape(svg, "ellipse", {
            cx: s.x, cy: s.y, rx: s.rx, ry: s.ry,
            transform: `rotate(${s.rot} ${s.x} ${s.y})`,
            fill: s.col, opacity: 0.48, stroke: s.col, "stroke-width": 1.5,
          });
        });

        const camCone = ctx.shape(svg, "polygon", { fill: "rgba(56,189,248,0.22)", stroke: "#38bdf8", "stroke-width": 1.5 });
        const synLaneL = ctx.shape(svg, "line", { stroke: "#fde047", "stroke-width": 4 });
        const synLaneR = ctx.shape(svg, "line", { stroke: "#f8fafc", "stroke-width": 4 });
        const synCar = ctx.shape(svg, "rect", { x: 446, y: 146, width: 42, height: 28, rx: 6, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        const psnrTxt = ctx.shape(svg, "text", { x: 467, y: 258, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#4ade80" }, "PSNR: 31.4 dB");

        const camHandle = ctx.handle(svg, 166 + latOffM * 26, 232, {
          color: "#38bdf8",
          r: 13,
          hitR: 25,
          label: "📷",
          pulse: true,
          attrs: { "aria-label": "Drag novel camera lateral offset" },
          onDrag: (px) => {
            latOffM = clamp((px - 166) / 26, -3.0, 3.0);
            render();
          },
        });

        // Bottom quick bar
        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        const dTxt = ctx.shape(svg, "text", { x: 320, y: 348, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Drag 📷 off the green log line to test novel view extrapolation!");

        function render() {
          const camX = 166 + latOffM * 26;
          setHandlePos(camHandle, camX, 232);
          camCone.setAttribute("points", `${camX.toFixed(1)},232 ${clamp(camX - 68, 34, 298).toFixed(1)},70 ${clamp(camX + 68, 34, 298).toFixed(1)},70`);

          // Parallax shift in synthesized perspective view
          const shift = -latOffM * 26;
          synLaneL.setAttribute("x1", clamp(370 + shift, 330, 590).toFixed(1));
          synLaneL.setAttribute("y1", 242);
          synLaneL.setAttribute("x2", clamp(446 + shift * 0.3, 330, 590).toFixed(1));
          synLaneL.setAttribute("y2", 112);

          synLaneR.setAttribute("x1", clamp(564 + shift, 330, 596).toFixed(1));
          synLaneR.setAttribute("y1", 242);
          synLaneR.setAttribute("x2", clamp(488 + shift * 0.3, 330, 596).toFixed(1));
          synLaneR.setAttribute("y2", 112);

          synCar.setAttribute("x", clamp(446 + shift * 0.4, 340, 558).toFixed(1));

          const psnr = clamp(33.2 - Math.abs(latOffM) * 2.4, 21.0, 33.2);
          psnrTxt.textContent = `Novel View PSNR: ${fmt(psnr, 1)} dB`;
          psnrTxt.setAttribute("fill", psnr > 27 ? "#4ade80" : "#fbbf24");
          dTxt.textContent = `Lateral Offset Δy = ${latOffM >= 0 ? "+" : ""}${fmt(latOffM, 2)} m · Alpha-Blended 3DGS Render`;

          ctx.status(`Offset Δy = ${fmt(latOffM, 2)} m · Render quality ${fmt(psnr, 1)} dB`, psnr > 27 ? "good" : "warn");
          addReadout(ctx, [
            ["Camera Offset Δy", `${fmt(latOffM, 2)} m`],
            ["PSNR Quality", `${fmt(psnr, 1)} dB`],
            ["Render Speed", "120 FPS (Splat)"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("On Log (0m)", () => { latOffM = 0; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("Lane Shift (+2.2m)", () => { latOffM = 2.2; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 7.3 · Formal STL (Signal Temporal Logic) Rulebook Planning
    {
      id: "stl-rulebook-planning",
      tier: "phd",
      icon: "📜",
      title: "STL Rulebook Planning",
      prompt: "Drag the trajectory knot to clear the obstacle while staying below the speed rulebook ceiling—maximize robustness ρ!",
      speech: {
        en: "Drag the planned path clearance handle to satisfy both Signal Temporal Logic rules simultaneously and turn quantitative robustness rho positive.",
        fr: "Déplace le point de passage pour satisfaire simultanément les règles de logique temporelle STL et rendre la robustesse rho positive.",
        zh: "拖动轨迹节点同时满足信号时序逻辑规则手册中的安全间距与限速要求，使鲁棒裕度大于零。",
        yue: "拖動軌跡控制點同時滿足信號時序邏輯規則書嘅安全距離同限速，令魯棒度大於零。",
      },
      biggerIdea: {
        summary: "Signal Temporal Logic (STL) turns driving laws ('Always keep ≥1.5 m clearance AND Eventually pass within 4 s') into smooth quantitative robustness ρ(φ, x) ∈ ℝ. Maximizing ρ finds the safest rule-abiding trajectory!",
        formula: "ρ(□_{[0,T]} (d ≥ d_min), x) = min_{t∈[0,T]} (d(t) − d_min) > 0",
        note: "Rulebook hierarchies break ties cleanly when an unavoidable obstacle forces bending a minor comfort rule.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Signal Temporal Logic (STL) Quantitative Robustness Planning");
        ctx.stage.append(svg);

        let knotY = 175; // 64 .. 270 (lane top wall=56, obstacle at (320, 215))

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        // Lane boundary rule phi_1: y >= 68
        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 54, rx: 14, fill: "rgba(239,68,68,0.2)" });
        ctx.shape(svg, "line", { x1: 24, y1: 68, x2: 616, y2: 68, stroke: "#ef4444", "stroke-width": 3 });
        ctx.shape(svg, "text", { x: 40, y: 46, "font-size": 12, "font-weight": 800, fill: "#fca5a5" }, "STL Rule φ₁: Always stay inside lane (y ≥ 68)");

        // Obstacle rule phi_2: clear cone at (320, 224) with R=56
        ctx.shape(svg, "circle", { cx: 320, cy: 224, r: 58, fill: "rgba(239,68,68,0.22)", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(svg, "circle", { cx: 320, cy: 224, r: 16, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 320, y: 304, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fdba74" }, "STL Rule φ₂: Always keep ≥ 1.5 m clearance");

        const trajPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4.5 });
        drawCarTop(ctx, svg, 84, 210, 0, { color: "var(--accent)", label: "STL", w: 48, h: 24 });

        const kHandle = ctx.handle(svg, 320, knotY, {
          color: "#38bdf8",
          r: 14,
          hitR: 26,
          label: "ρ",
          pulse: true,
          attrs: { "aria-label": "Drag STL path clearance midpoint" },
          onDrag: (px, py) => {
            knotY = clamp(py, 46, 260);
            render();
          },
        });

        function render() {
          setHandlePos(kHandle, 320, knotY);
          trajPath.setAttribute("d", `M 108 210 Q 320 ${knotY.toFixed(1)} 548 210`);
          // Midpoint of quadratic Bezier is 0.25*210 + 0.5*knotY + 0.25*210 = 105 + 0.5*knotY
          const midY = 105 + 0.5 * knotY;
          const rhoLane = (midY - 68) / 28; // positive if inside lane
          const rhoObs = (Math.abs(224 - midY) - 58) / 28; // positive if outside R=58
          const rhoTotal = Math.min(rhoLane, rhoObs);

          trajPath.setAttribute("stroke", rhoTotal > 0 ? "#22c55e" : "#ef4444");
          ctx.status(
            rhoTotal > 0 ? `STL φ₁ ∧ φ₂ SATISFIED! Robustness ρ = +${fmt(rhoTotal, 2)} m` : `STL Violation! ρ = ${fmt(rhoTotal, 2)} m`,
            rhoTotal > 0 ? "good" : "danger",
          );
          addReadout(ctx, [
            ["ρ(φ₁ Lane)", `${fmt(rhoLane, 2)} m`],
            ["ρ(φ₂ Clear)", `${fmt(rhoObs, 2)} m`],
            ["Total ρ(φ₁∧φ₂)", `${fmt(rhoTotal, 2)} m`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🎯 Optimal STL Apex", () => { knotY = 48; ctx.sfx.win(); render(); }, { primary: true }),
          ctx.btn("💥 Clip Cone", () => { knotY = 210; ctx.sfx.boing(); render(); }),
        ]);

        render();
      },
    },

    // 7.4 · Risk-Sensitive CVaR Stochastic MPC
    {
      id: "cvar-stochastic-mpc",
      tier: "phd",
      icon: "📉",
      title: "CVaR Risk-Sensitive MPC",
      prompt: "Drag risk quantile α from Mean (100%) to worst-5% CVaR to watch MPC brace early against erratic cut-in tails!",
      speech: {
        en: "Drag the CVaR quantile slider from risk-neutral mean down to the worst five percent tail to watch stochastic MPC leave extra cushion for rare aggressive cut-ins.",
        fr: "Fais glisser le quantile CVaR de la moyenne vers la pire queue de cinq pour cent pour voir le MPC prudent anticiper les queues de poisson rares.",
        zh: "把风险分位数从均值拖到最坏百分之五条件风险价值CVaR，观察随机MPC怎样提前留出裕度防范小概率切入。",
        yue: "將風險分位數由平均值拖去最壞百分之五CVaR，睇吓隨機MPC點樣提早留足安全位應對罕見切線。",
      },
      biggerIdea: {
        summary: "Expected-value MPC ignores rare 5% tail catastrophes if 95% of rollouts stay clear. Conditional Value-at-Risk (CVaR_α) optimizes the average loss over only the worst α-fraction of scenarios, forming a coherent convex risk measure!",
        formula: "CVaR_α(L) = min_{η} ( η + (1/α) E[ max(L − η, 0) ] )",
        note: "As α → 0, CVaR approaches robust minimax worst-case planning.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("CVaR Alpha Tail-Risk Stochastic MPC Cut-In Defense");
        ctx.stage.append(svg);

        let alpha = 0.25; // 0.05 .. 1.0

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#0f172a" });
        // Left: distribution of cut-in gap losses; Right: road gap chosen by MPC
        ctx.shape(svg, "rect", { x: 26, y: 26, width: 276, height: 248, rx: 14, fill: "#1e293b" });
        ctx.shape(svg, "text", { x: 164, y: 48, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "Cut-In Risk Distribution");
        const tailBarsG = ctx.shape(svg, "g", {});

        ctx.shape(svg, "rect", { x: 318, y: 26, width: 294, height: 248, rx: 14, fill: "#1e293b" });
        ctx.shape(svg, "text", { x: 465, y: 48, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#38bdf8" }, "Chosen Cruise Gap");
        ctx.shape(svg, "line", { x1: 330, y1: 160, x2: 600, y2: 160, stroke: "#64748b", "stroke-width": 2, "stroke-dasharray": "8 6" });
        const egoCarG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, svg, 550, 160, 0, { color: "#f97316", label: "CUT", w: 46, h: 24, lidar: false });

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const aTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "CVaR α = 25%");
        const aHandle = ctx.handle(svg, 210, 350, {
          color: "#ec4899",
          r: 13,
          hitR: 25,
          label: "α",
          pulse: true,
          attrs: { "aria-label": "Drag CVaR tail risk quantile alpha" },
          onDrag: (nx) => {
            alpha = clamp(0.05 + ((nx - 110) / 420) * 0.95, 0.05, 1.0);
            render();
          },
        });

        function render() {
          setHandlePos(aHandle, 110 + ((alpha - 0.05) / 0.95) * 420, 350);
          tailBarsG.replaceChildren();

          const bins = 12;
          const cutoffIdx = Math.floor((1 - alpha) * bins);
          for (let i = 0; i < bins; i++) {
            const x = 44 + i * 20;
            const normH = Math.exp(-Math.pow((i - 3.5) / 3.2, 2)) * 130 + (i >= 9 ? 28 : 0);
            const inTail = i >= cutoffIdx;
            ctx.shape(tailBarsG, "rect", {
              x, y: (242 - normH).toFixed(1), width: 15, height: normH.toFixed(1), rx: 3,
              fill: inTail ? "#ef4444" : "#475569",
            });
          }

          // Smaller alpha -> larger safety buffer gap
          const gapM = 14 + (1 - alpha) * 22;
          egoCarG.replaceChildren();
          drawCarTop(ctx, egoCarG, 550 - gapM * 5.2, 160, 0, { color: "var(--accent)", label: "MPC", w: 46, h: 24 });

          const modeName = alpha <= 0.12 ? "Ultra-Safe Tail CVaR" : alpha >= 0.85 ? "Risk-Neutral Mean" : "Risk-Sensitive CVaR";
          aTxt.textContent = `${modeName} (α = ${Math.round(alpha * 100)}%) → Buffer ${fmt(gapM, 1)} m`;
          ctx.status(`${modeName}: worst-${Math.round(alpha * 100)}% tail sets ${fmt(gapM, 1)} m cushion`, alpha <= 0.35 ? "good" : "warn");
          addReadout(ctx, [
            ["Quantile α", `${Math.round(alpha * 100)}%`],
            ["Safety Buffer", `${fmt(gapM, 1)} m`],
            ["Regime", modeName],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("Tail CVaR (5%)", () => { alpha = 0.05; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("Mean (100%)", () => { alpha = 1.0; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 7.5 · Sim-to-Real Domain Randomization for Wet/Snowy Physics
    {
      id: "sim2real-wet-snow",
      tier: "phd",
      icon: "🌨️",
      title: "Sim-to-Real Friction Random",
      prompt: "Drag simulator domain randomization width Δμ and test the policy on Surprise Slush (μ = 0.22)!",
      speech: {
        en: "Widen the simulated friction randomization range during training, then deploy the policy onto surprise icy slush to watch domain-randomized control survive.",
        fr: "Élargis la randomisation de friction en simulation pendant l'entraînement, puis teste la politique sur la neige fondue réelle.",
        zh: "调宽仿真训练时的路面摩擦随机化区间，然后部署到突如其来的真实湿滑冰泥路面上检验Sim-to-Real迁移能力。",
        yue: "拉闊模擬訓練嘅路面摩擦隨機範圍，再部署落真實濕滑融雪路測試Sim-to-Real遷移表現。",
      },
      biggerIdea: {
        summary: "Policies trained only on nominal dry asphalt (μ ≈ 0.85) overfit to high tire grip and spin out in real-world slush. Domain Randomization samples friction μ ~ U(μ_min, μ_max) and latency every episode so one robust policy generalizes zero-shot!",
        formula: "θ* = argmax_θ 𝔼_{μ ~ U(0.2, 0.9), τ ~ Sim} [ R(π_θ, μ) ]",
        note: "Too narrow randomization fails out-of-domain; full range yields zero-shot sim-to-real transfer.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Sim-to-Real Domain Randomization on Surprise Wet Slush");
        ctx.stage.append(svg);

        let trainMinMu = 0.72; // 0.18 .. 0.80
        let testMu = 0.22; // Surprise slush!
        let deployed = false;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        // Curved snowy corner
        ctx.shape(svg, "path", { d: "M 64 235 Q 290 235 510 68", fill: "none", stroke: "#475569", "stroke-width": 56, "stroke-linecap": "round" });
        ctx.shape(svg, "path", { d: "M 64 235 Q 290 235 510 68", fill: "none", stroke: "#bae6fd", "stroke-width": 3, "stroke-dasharray": "8 6" });
        const simPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4.5 });
        drawCarTop(ctx, svg, 88, 235, 0, { color: "var(--accent)", label: "RL", w: 48, h: 24 });

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const rTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Train μ Range: [0.72, 0.90]");
        const muHandle = ctx.handle(svg, 460, 350, {
          color: "#38bdf8",
          r: 13,
          hitR: 25,
          label: "μ",
          pulse: true,
          attrs: { "aria-label": "Drag training domain randomization lower bound mu_min" },
          onDrag: (nx) => {
            trainMinMu = Number(clamp(0.18 + ((nx - 110) / 420) * 0.62, 0.18, 0.8).toFixed(2));
            deployed = false;
            render();
          },
        });

        function render() {
          setHandlePos(muHandle, 110 + ((trainMinMu - 0.18) / 0.62) * 420, 350);
          const covered = testMu >= trainMinMu - 0.04;
          const drift = covered ? 0 : (trainMinMu - testMu) * 140;
          simPath.setAttribute("d", `M 112 235 Q 290 ${235 + drift * 0.4} ${clamp(510 + drift * 0.3, 450, 595).toFixed(1)} ${clamp(68 + drift, 68, 260).toFixed(1)}`);
          simPath.setAttribute("stroke", covered ? "#22c55e" : "#ef4444");

          rTxt.textContent = `Sim Training Range μ ∈ [${fmt(trainMinMu, 2)}, 0.90] · Real Slush μ = ${testMu}`;
          ctx.status(
            covered ? `Zero-Shot Transfer! Policy trained down to μ=${fmt(trainMinMu, 2)} nails slush!` : `Spinout! Training range [${fmt(trainMinMu, 2)}, 0.90] missed real slush (${testMu})!`,
            covered ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Sim Train Range", `[${fmt(trainMinMu, 2)}, 0.90]`],
            ["Real Test Road", `Slush μ = ${testMu}`],
            ["Sim-to-Real", covered ? "Safe Transfer" : "OOD Spinout!"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🌨️ Wide Random [0.18..0.9]", () => { trainMinMu = 0.18; ctx.sfx.win(); render(); }, { primary: true }),
          ctx.btn("☀️ Dry Only [0.78..0.9]", () => { trainMinMu = 0.78; ctx.sfx.boing(); render(); }),
        ]);

        render();
      },
    },

    // 7.6 · MaxEnt Inverse RL from Human Driving
    {
      id: "irl-human-driving",
      tier: "phd",
      icon: "🧬",
      title: "MaxEnt Inverse RL Driving",
      prompt: "Drag the human demonstration path closer or wider around the parked car to infer reward weights w!",
      speech: {
        en: "Drag the human demonstration arc around the parked truck to see Maximum-Entropy Inverse Reinforcement Learning recover hidden reward weights for clearance, comfort, and speed.",
        fr: "Déplace la trajectoire humaine autour du camion pour voir l'apprentissage par renforcement inverse MaxEnt déduire les poids de récompense.",
        zh: "拖动人类示范绕行弧线，观察最大熵逆强化学习怎样反推出人类驾驶隐含的安全间距、舒适度与速度权重。",
        yue: "拖動人類示範繞路弧線，睇吓最大熵逆強化學習點樣推斷出人手駕駛嘅安全距離同舒適度權重。",
      },
      biggerIdea: {
        summary: "Hand-tuning autonomous driving cost weights often feels robotic. MaxEnt Inverse RL infers reward weights w from human demonstrations τ_demo by matching feature expectations: P(τ) ∝ exp(w^T φ(τ)).",
        formula: "∇_w ℒ = φ(τ_demo) − 𝔼_{τ ~ π_w}[ φ(τ) ]   ⇒   Match human feature counts",
        note: "Wider passing arcs reveal higher weight on lateral clearance relative to steering jerk.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Maximum-Entropy Inverse RL Reward Weight Recovery");
        ctx.stage.append(svg);

        let passY = 115; // 62 .. 170 (parked car at (320, 210))

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "line", { x1: 24, y1: 150, x2: 616, y2: 150, stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "10 8" });
        drawCarTop(ctx, svg, 320, 214, 0, { color: "#475569", label: "PARKED", w: 80, h: 34, lidar: false });
        drawCarTop(ctx, svg, 90, 214, 0, { color: "var(--accent)", label: "EGO", w: 48, h: 24 });

        const demoPath = ctx.shape(svg, "path", { fill: "none", stroke: "#facc15", "stroke-width": 4.5, "stroke-dasharray": "8 5" });
        const irlPath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 3 });

        const demoHandle = ctx.handle(svg, 320, passY, {
          color: "#facc15",
          r: 14,
          hitR: 26,
          label: "τ",
          pulse: true,
          attrs: { "aria-label": "Drag human demonstration passing offset" },
          onDrag: (px, py) => {
            passY = clamp(py, 58, 172);
            render();
          },
        });

        // Bottom weight bars
        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        const w1Bar = ctx.shape(svg, "rect", { x: 155, y: 318, width: 100, height: 14, rx: 7, fill: "#22c55e" });
        const w2Bar = ctx.shape(svg, "rect", { x: 155, y: 348, width: 100, height: 14, rx: 7, fill: "#38bdf8" });
        ctx.shape(svg, "text", { x: 145, y: 330, "text-anchor": "end", "font-size": 11.5, "font-weight": 800 }, "w_clearance");
        ctx.shape(svg, "text", { x: 145, y: 360, "text-anchor": "end", "font-size": 11.5, "font-weight": 800 }, "w_comfort");
        const w1Txt = ctx.shape(svg, "text", { x: 430, y: 330, "font-size": 12, "font-weight": 800 }, "0.60");
        const w2Txt = ctx.shape(svg, "text", { x: 430, y: 360, "font-size": 12, "font-weight": 800 }, "0.40");

        function render() {
          setHandlePos(demoHandle, 320, passY);
          const ctrlY = 2 * passY - 214; // quadratic Bezier midpoint passes near passY
          demoPath.setAttribute("d", `M 114 214 Q 320 ${clamp(ctrlY, -40, 200).toFixed(1)} 540 214`);
          irlPath.setAttribute("d", `M 114 218 Q 320 ${clamp(ctrlY + 6, -34, 204).toFixed(1)} 540 218`);

          const clearNorm = clamp((172 - passY) / 114, 0.1, 0.92);
          const wClear = clearNorm;
          const wComf = 1 - clearNorm;

          w1Bar.setAttribute("width", (240 * wClear).toFixed(1));
          w2Bar.setAttribute("width", (240 * wComf).toFixed(1));
          w1Txt.textContent = `${fmt(wClear, 2)} (Margin ${fmt((214 - passY) / 28, 1)} m)`;
          w2Txt.textContent = `${fmt(wComf, 2)} (Low Jerk)`;

          ctx.status(`IRL Recovered: w_clear=${fmt(wClear, 2)}, w_comfort=${fmt(wComf, 2)}`, "good");
          addReadout(ctx, [
            ["w_clearance", fmt(wClear, 2)],
            ["w_comfort", fmt(wComf, 2)],
            ["IRL Policy Fit", "98% Feature Match"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("Wide Polite Pass", () => { passY = 74; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("Tight Lane Hug", () => { passY = 154; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 7.7 · Continual Map-Free Topological Memory Navigation
    {
      id: "mapfree-topological-memory",
      tier: "phd",
      icon: "🕸️",
      title: "Map-Free Topological Memory",
      prompt: "Tap visual place nodes to explore and connect a shortcut edge—navigate without GPS or HD maps!",
      speech: {
        en: "Click visual landmarks along the street to stitch a topological memory graph and discover a map-free shortcut straight to the destination.",
        fr: "Touche les repères visuels pour tisser une carte topologique sans GPS et découvrir un raccourci vers l'objectif.",
        zh: "点击街道视觉地标节点，不依赖高精地图和GPS建立拓扑记忆图并发现捷径。",
        yue: "撳街景地標節點，唔靠GPS同高精地圖建立拓撲記憶圖兼搵出捷徑。",
      },
      biggerIdea: {
        summary: "Humans navigate cities using connected visual landmarks ('turn left at the clock tower') rather than millimeter metric grids. Topological memory stores a graph G = (V_places, E_traversable) updated continually as visual loop-closures discover shortcuts!",
        formula: "Shortest Path on Place Graph G = (V, E)   via   Visual Place Recognition",
        note: "Topological maps scale across continents using megabytes instead of terabytes of point clouds.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Map-Free Continual Topological Memory Graph");
        ctx.stage.append(svg);

        const nodes = [
          { id: "Home", x: 96, y: 200 },
          { id: "Bakery", x: 210, y: 92 },
          { id: "Park", x: 230, y: 300 },
          { id: "Bridge", x: 390, y: 96 },
          { id: "Alley", x: 375, y: 210 },
          { id: "Station", x: 540, y: 200 },
        ];
        const baseEdges = [
          ["Home", "Bakery", 4], ["Bakery", "Bridge", 5], ["Bridge", "Station", 4],
          ["Home", "Park", 4], ["Park", "Alley", 4],
        ];
        let shortcutFound = false;
        let current = "Home";

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        const edgesG = ctx.shape(svg, "g", {});
        const nodesG = ctx.shape(svg, "g", {});

        function render() {
          edgesG.replaceChildren();
          nodesG.replaceChildren();

          const allEdges = [...baseEdges];
          if (shortcutFound) allEdges.push(["Alley", "Station", 2], ["Bakery", "Alley", 3]);

          allEdges.forEach(([u, v, w]) => {
            const nu = nodes.find((n) => n.id === u);
            const nv = nodes.find((n) => n.id === v);
            const isShort = (u === "Alley" && v === "Station") || (u === "Bakery" && v === "Alley");
            ctx.shape(edgesG, "line", {
              x1: nu.x, y1: nu.y, x2: nv.x, y2: nv.y,
              stroke: isShort ? "#22c55e" : "#475569",
              "stroke-width": isShort ? 4 : 2.5,
              "stroke-dasharray": isShort ? "6 4" : null,
            });
            ctx.shape(edgesG, "text", {
              x: ((nu.x + nv.x) / 2).toFixed(1),
              y: ((nu.y + nv.y) / 2 - 6).toFixed(1),
              "text-anchor": "middle", "font-size": 10.5, "font-weight": 800,
              fill: isShort ? "#4ade80" : "#cbd5e1",
            }, `${w}m`);
          });

          nodes.forEach((n) => {
            const active = n.id === current;
            const g = ctx.shape(nodesG, "g", {});
            ctx.shape(g, "circle", { cx: n.x, cy: n.y, r: 28, fill: "transparent" });
            ctx.shape(g, "circle", {
              cx: n.x, cy: n.y, r: 20,
              fill: active ? "var(--accent)" : n.id === "Station" ? "#f59e0b" : "#1e293b",
              stroke: active ? "#ffffff" : "#38bdf8",
              "stroke-width": active ? 3 : 2,
            });
            ctx.shape(g, "text", { x: n.x, y: n.y + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: active ? "var(--accent-on)" : n.id === "Station" ? "#0f172a" : "#ffffff", "pointer-events": "none" }, n.id);
            makeButton(g, () => {
              current = n.id;
              if (n.id === "Alley" || n.id === "Station") {
                if (!shortcutFound && n.id === "Alley") {
                  shortcutFound = true;
                  ctx.sfx.win();
                } else {
                  ctx.sfx.pop();
                }
              } else {
                ctx.sfx.pop();
              }
              render();
            }, `Visit landmark ${n.id}`);
          });

          const bestCost = shortcutFound ? 10 : 13;
          ctx.status(
            shortcutFound ? `Visual closure at Alley! Shortcut Home→Park→Alley→Station = ${bestCost}m` : `At ${current} · Tap Alley to discover a topological shortcut!`,
            shortcutFound ? "good" : "",
          );
          addReadout(ctx, [
            ["Current Place", current],
            ["Shortcut Edge", shortcutFound ? "Discovered (10m)" : "Long Loop (13m)"],
            ["HD Map / GPS", "None (Map-Free)"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🔗 Discover Alley Shortcut", () => { shortcutFound = true; current = "Alley"; ctx.sfx.win(); render(); }, { primary: true }),
          ctx.btn("↺ Forget Shortcut", () => { shortcutFound = false; current = "Home"; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 7.8 · Verifiable Runtime Safety Simplex Architecture
    {
      id: "simplex-runtime-assurance",
      tier: "phd",
      icon: "🛟",
      title: "Runtime Safety Simplex",
      prompt: "Drag the AI steering glitch handle outside the green Safety Invariant to trigger the Simplex Fallback Switch!",
      speech: {
        en: "Drag the unverified AI steering command out toward the guardrail. The formal Simplex safety monitor switches cleanly to the certified fallback controller before crossing the invariant boundary.",
        fr: "Pousse la commande IA vers la barrière pour voir le moniteur formel Simplex basculer vers le contrôleur de secours certifié.",
        zh: "把未验证AI转向指令拖向护栏边缘，观察Simplex安全监控器怎样在越界前瞬间切换至经过验证的兜底控制器。",
        yue: "將未驗證AI轉向指令推向護欄，睇吓Simplex安全監控器點樣喺出界前即刻切換去安全兜底控制器。",
      },
      biggerIdea: {
        summary: "A Simplex architecture pairs (1) a high-performance unverified AI controller, (2) a formally verified Safety Fallback controller, and (3) a tiny verifiable Decision Switch that overrides whenever the predicted 1-step state exits the recoverable invariant set Inv!",
        formula: "u_out = ( Φ_1step(x, u_AI) ∈ Inv_safe ) ? u_AI : u_verified_fallback",
        note: "Proving safety of the tiny Decision Switch + Fallback is tractable even when the AI is a billion-parameter network.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Simplex Runtime Assurance Monitor and Certified Fallback");
        ctx.stage.append(svg);

        let aiSteer = 0.2; // -1.0 .. +1.0 (safe invariant inside |steer| <= 0.55)
        let glitchActive = false;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        // Recoverable Invariant green band
        ctx.shape(svg, "rect", { x: 64, y: 84, width: 512, height: 112, rx: 14, fill: "rgba(34,197,94,0.16)", stroke: "#22c55e", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(svg, "text", { x: 320, y: 74, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#4ade80" }, "Verified Recoverable Invariant Set Inv");

        const aiPath = ctx.shape(svg, "path", { fill: "none", stroke: "#c084fc", "stroke-width": 3, "stroke-dasharray": "6 4" });
        const outPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 5 });
        const muxBadge = ctx.shape(svg, "rect", { x: 230, y: 224, width: 180, height: 42, rx: 12, fill: "#0f172a", stroke: "#22c55e", "stroke-width": 2.5 });
        const muxTxt = ctx.shape(svg, "text", { x: 320, y: 250, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#4ade80" }, "MUX: AI Active");
        drawCarTop(ctx, svg, 96, 140, 0, { color: "var(--accent)", label: "CAR", w: 48, h: 24 });

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const sTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "AI Command u_AI: +0.20");
        const aiHandle = ctx.handle(svg, 362, 350, {
          color: "#c084fc",
          r: 13,
          hitR: 25,
          label: "AI",
          pulse: true,
          attrs: { "aria-label": "Drag AI steering command u_AI" },
          onDrag: (nx) => {
            aiSteer = clamp(((nx - 110) / 420) * 2 - 1, -1, 1);
            glitchActive = Math.abs(aiSteer) > 0.55;
            render();
          },
        });

        function render() {
          setHandlePos(aiHandle, 110 + ((aiSteer + 1) / 2) * 420, 350);
          const triggered = Math.abs(aiSteer) > 0.55;
          const aiEndY = clamp(140 + aiSteer * 115, 24, 266);
          const safeSteer = triggered ? clamp(aiSteer, -0.45, 0.45) : aiSteer;
          const safeEndY = clamp(140 + safeSteer * 115, 92, 188);

          aiPath.setAttribute("d", `M 120 140 Q 320 ${((140 + aiEndY) / 2).toFixed(1)} 540 ${aiEndY.toFixed(1)}`);
          outPath.setAttribute("d", `M 120 140 Q 320 ${((140 + safeEndY) / 2).toFixed(1)} 540 ${safeEndY.toFixed(1)}`);

          muxBadge.setAttribute("stroke", triggered ? "#f59e0b" : "#22c55e");
          muxTxt.setAttribute("fill", triggered ? "#fbbf24" : "#4ade80");
          muxTxt.textContent = triggered ? "SIMPLEX FALLBACK!" : "MUX: AI Active";
          sTxt.textContent = `AI Command u_AI = ${aiSteer >= 0 ? "+" : ""}${fmt(aiSteer, 2)} (Invariant |u| ≤ 0.55)`;

          ctx.status(
            triggered ? "Unsafe AI exit predicted! Simplex switched to Certified Fallback!" : "AI inside invariant Inv — zero override needed.",
            triggered ? "warn" : "good",
          );
          addReadout(ctx, [
            ["AI Command", `${aiSteer >= 0 ? "+" : ""}${fmt(aiSteer, 2)}`],
            ["Simplex Mux", triggered ? "Verified Fallback" : "AI Policy"],
            ["Invariant Inv", "Always Preserved"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("💥 Inject AI Glitch", () => { aiSteer = -0.92; glitchActive = true; ctx.sfx.boing(); render(); }, { variant: "danger" }),
          ctx.btn("✅ Nominal AI", () => { aiSteer = 0.15; glitchActive = false; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },
  ];

  S.registerUnit("self_driving", "u7-phd-frontiers", chapters);
})();
