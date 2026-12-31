/* Unit 6 (MS / PhD): LIO, E2E Covariate Shift, HJ Reachability, RSS/CBF, POMDP, Conformal OOD, Adversarial & V2X (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySelfDrivingKit;
  const { clamp, safeDiv, fmt, wrapCtx, setHandlePos, moveHandle, addReadout, makeButton, ctrlRow, drawCarTop, canvasStage } = K;

  const chapters = [
    // 6.1 · Tightly Coupled LiDAR-Inertial-Odometry (LIO) Preintegration
    {
      id: "lio-imu-preintegration",
      tier: "ms",
      icon: "🧭",
      title: "LIO IMU Preintegration",
      prompt: "Drag road bump yaw vibration higher to see LiDAR-only scans skew—then turn on IMU Preintegration!",
      speech: {
        en: "Increase rough-road yaw motion to see uncompensated LiDAR scans smear, then toggle tightly coupled IMU preintegration to deskew every laser point.",
        fr: "Augmente les secousses de lacet pour voir le nuage LiDAR se tordre, puis active la préintégration IMU pour redresser chaque point.",
        zh: "调大颠簸路面的角速度抖动，观察纯激光雷达扫描点云产生的畸变，然后开启紧耦合IMU预积分完成去畸变。",
        yue: "推大顛簸路面嘅轉動震盪，睇吓純激光雷達點雲點樣拉歪，再開IMU預積分即時還原。",
      },
      biggerIdea: {
        summary: "A spinning LiDAR takes ~100 ms per 360° sweep while the car moves and pitches. Tightly coupled LIO preintegrates 400 Hz IMU gyro/accel measurements on the SO(3) rotation manifold to deskew every point and constrain factor-graph optimization.",
        formula: "ΔR_{ij} = Π_{k=i}^{j-1} Exp((ω_k − b_g) Δt) ∈ SO(3)",
        note: "Without IMU deskewing, sharp turns turn straight building walls into curved bananas!",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Tightly Coupled LiDAR-Inertial-Odometry IMU Preintegration Deskew");
        ctx.stage.append(svg);

        let yawShake = 0.45; // 0 .. 1.0
        let lioOn = true;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#0f172a" });
        // True wall outline (straight corridor walls)
        ctx.shape(svg, "line", { x1: 90, y1: 66, x2: 550, y2: 66, stroke: "#22c55e", "stroke-width": 2, "stroke-dasharray": "6 4", opacity: 0.6 });
        ctx.shape(svg, "line", { x1: 90, y1: 236, x2: 550, y2: 236, stroke: "#22c55e", "stroke-width": 2, "stroke-dasharray": "6 4", opacity: 0.6 });
        const ptsG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, svg, 130, 151, 0, { color: "var(--accent)", label: "LIO", w: 48, h: 24 });

        // Shake control bar
        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const sTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Vehicle Yaw Rate: 45%");
        const sHandle = ctx.handle(svg, 299, 350, {
          color: "#f97316",
          r: 13,
          hitR: 25,
          label: "ω",
          pulse: true,
          attrs: { "aria-label": "Drag vehicle yaw shake intensity" },
          onDrag: (nx) => {
            yawShake = clamp((nx - 110) / 420, 0, 1);
            render();
          },
        });

        function render() {
          setHandlePos(sHandle, 110 + yawShake * 420, 350);
          ptsG.replaceChildren();
          let maxSkew = 0;
          for (let i = 0; i <= 22; i++) {
            const frac = i / 22;
            const x = 90 + frac * 460;
            const skewErr = lioOn ? yawShake * 3.5 : yawShake * 42 * Math.sin(frac * Math.PI * 1.4);
            maxSkew = Math.max(maxSkew, Math.abs(skewErr));
            const col = lioOn ? "#22d3ee" : "#f97316";
            ctx.shape(ptsG, "circle", { cx: x.toFixed(1), cy: clamp(66 + skewErr, 26, 276).toFixed(1), r: 4, fill: col });
            ctx.shape(ptsG, "circle", { cx: x.toFixed(1), cy: clamp(236 - skewErr * 0.85, 26, 276).toFixed(1), r: 4, fill: col });
          }

          const errM = maxSkew / 18;
          sTxt.textContent = `Yaw Disturbance: ${Math.round(yawShake * 100)}% · ${lioOn ? "IMU Deskew ON" : "LiDAR-Only Skew"}`;
          ctx.status(
            lioOn ? `Tight LIO Preintegration keeps wall skew < ${fmt(errM, 2)} m!` : `Uncompensated scan warped by ${fmt(errM, 2)} m!`,
            lioOn ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Odometry Mode", lioOn ? "Tightly Coupled LIO" : "LiDAR-Only"],
            ["Wall Distortion", `${fmt(errM, 2)} m`],
            ["IMU Rate", lioOn ? "400 Hz SO(3)" : "Disabled"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🧭 Toggle LIO Deskew", () => { lioOn = !lioOn; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("🌊 High Shake", () => { yawShake = 0.92; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 6.2 (Existing ood-planners preserved + enhanced with stage buttons & shift handle!)
    {
      id: "ood-planners",
      tier: "phd",
      icon: "🧠",
      title: "Modular vs. E2E under OOD",
      prompt: "Inject rain glare, upside-down signs, or drag covariate shift to test Modular vs E2E safety!",
      speech: {
        en: "Stress test both an interpretable modular stack and an end-to-end neural policy under out-of-distribution weather, signage, and closed-loop covariate shift.",
        fr: "Teste la pile modulaire interprétable et le modèle bout en bout face aux intempéries et à la dérive hors distribution.",
        zh: "在强逆光雨天、倒挂标志和闭环协变量偏移等分布外场景下，对比模块化与端到端规划器的可靠性。",
        yue: "喺大雨反光、倒轉路牌同閉環分佈偏移下，比較模組化同端到端規劃器。",
      },
      biggerIdea: {
        summary: "Modular pipelines separate Perception, Costmap, and Optimization—making faults auditable with rule-based fallbacks. End-to-End policies map pixels straight to steering, offering smooth driving in-distribution but compounding covariate-shift drift OOD.",
        formula: "Modular:  I → Boxes + Costmap C(x,y) → min J(τ)\nE2E:      I → π_θ(a | I)  (Closed-loop O(T² ε) compounding error)",
        note: "Modern hybrids pair end-to-end proposals with a formal safety costmap filter.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Modular Pipeline vs End-to-End Policy under OOD Shift");
        ctx.stage.append(svg);

        const scenarios = {
          clear: { name: "Clear Day", modConf: 98, e2eConf: 97, modSteer: 0, e2eSteer: 0, note: "Both stacks agree in-distribution." },
          rain: { name: "Rain Glare", modConf: 86, e2eConf: 54, modSteer: -2, e2eSteer: 14, note: "Radar keeps Modular sharp while glare confuses E2E pixels." },
          inverted: { name: "Upside-Down Stop", modConf: 79, e2eConf: 42, modSteer: 0, e2eSteer: 18, note: "Geometric stop-line holds Modular; E2E hesitates." },
          cones: { name: "Dense Cone Maze", modConf: 91, e2eConf: 63, modSteer: -12, e2eSteer: -5, note: "A* costmap threads cones; E2E clips left." },
        };
        let cur = "clear";
        let shiftScale = 0.4; // 0 .. 1.0 covariate shift amplifier

        const modCard = ctx.shape(svg, "rect", { x: 14, y: 16, width: 298, height: 312, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        const e2eCard = ctx.shape(svg, "rect", { x: 328, y: 16, width: 298, height: 312, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        makeButton(modCard, () => { cur = cur === "clear" ? "rain" : "clear"; ctx.sfx.pop(); render(); }, "Cycle scenario on modular card");
        makeButton(e2eCard, () => { const keys = Object.keys(scenarios); cur = keys[(keys.indexOf(cur) + 1) % keys.length]; ctx.sfx.pop(); render(); }, "Cycle OOD scenario");

        ctx.shape(svg, "text", { x: 163, y: 40, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "1. Modular Stack (Auditable)");
        ctx.shape(svg, "text", { x: 477, y: 40, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "2. End-to-End Neural Policy");

        ["Perception + Radar", "Occupancy Costmap", "Trajectory Optimizer"].forEach((lbl, i) => {
          ctx.shape(svg, "rect", { x: 38, y: 54 + i * 42, width: 250, height: 32, rx: 9, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2 });
          ctx.shape(svg, "text", { x: 163, y: 74 + i * 42, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, lbl);
        });
        ctx.shape(svg, "rect", { x: 352, y: 54, width: 250, height: 118, rx: 14, fill: "#1e1b4b", stroke: "#7c3aed", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: 477, y: 104, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#ede9fe" }, "Pixels → π_θ(steer, accel)");
        const e2eWarn = ctx.shape(svg, "text", { x: 477, y: 136, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fbbf24" }, "Confidence: 97%");

        ctx.shape(svg, "rect", { x: 38, y: 188, width: 250, height: 126, rx: 12, fill: "#0f172a" });
        ctx.shape(svg, "rect", { x: 352, y: 188, width: 250, height: 126, rx: 12, fill: "#0f172a" });
        const modPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 5, "stroke-linecap": "round" });
        const e2ePath = ctx.shape(svg, "path", { fill: "none", stroke: "#c084fc", "stroke-width": 5, "stroke-linecap": "round" });
        const modConfTxt = ctx.shape(svg, "text", { x: 163, y: 212, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#4ade80" }, "Certainty: 98%");
        const e2eConfTxt = ctx.shape(svg, "text", { x: 477, y: 212, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#c084fc" }, "Confidence: 97%");

        // Bottom covariate shift handle
        ctx.shape(svg, "rect", { x: 14, y: 336, width: 612, height: 50, rx: 14, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 200, y: 355, width: 320, height: 12, rx: 6, fill: "#cbd5e1" });
        const shTxt = ctx.shape(svg, "text", { x: 188, y: 365, "text-anchor": "end", "font-size": 11.5, "font-weight": 800 }, "OOD Shift σ: 40%");
        const shHandle = ctx.handle(svg, 328, 361, {
          color: "#7c3aed",
          r: 12,
          hitR: 25,
          label: "σ",
          pulse: true,
          attrs: { "aria-label": "Drag OOD covariate shift severity" },
          onDrag: (nx) => {
            shiftScale = clamp((nx - 200) / 320, 0, 1);
            render();
          },
        });

        function render() {
          setHandlePos(shHandle, 200 + shiftScale * 320, 361);
          const s = scenarios[cur];
          const modEff = Math.round(clamp(s.modConf - shiftScale * 8, 40, 99));
          const e2eEff = Math.round(clamp(s.e2eConf - shiftScale * 22, 18, 99));
          const drift = s.e2eSteer * (0.6 + shiftScale * 0.9);

          modPath.setAttribute("d", `M 163 302 Q 163 256 ${163 + s.modSteer * 2.8} 226`);
          e2ePath.setAttribute("d", `M 477 302 Q 477 256 ${clamp(477 + drift * 2.8, 370, 585).toFixed(1)} 226`);
          e2ePath.setAttribute("stroke", e2eEff < 65 ? "#ef4444" : "#c084fc");
          modConfTxt.textContent = `Costmap Certainty: ${modEff}%`;
          e2eConfTxt.textContent = `Policy Confidence: ${e2eEff}%`;
          e2eWarn.textContent = e2eEff < 65 ? `OOD Drift (${e2eEff}%)` : `Confidence: ${e2eEff}%`;
          shTxt.textContent = `OOD Shift σ: ${Math.round(shiftScale * 100)}%`;

          ctx.status(`${s.name}: ${s.note}`, cur === "clear" && shiftScale < 0.5 ? "good" : "warn");
          addReadout(ctx, [
            ["Test Condition", s.name],
            ["Modular Certainty", `${modEff}%`],
            ["E2E Confidence", `${e2eEff}%`],
          ]);
        }

        const chips = ctx.chipGroup(
          [
            { value: "clear", label: "☀️ Clear" },
            { value: "rain", label: "🌧️ Rain Glare" },
            { value: "inverted", label: "🛑 Upside-Down" },
            { value: "cones", label: "🚧 Cone Maze" },
          ],
          "clear",
          (v) => { cur = v; render(); },
        );
        ctx.controls.append(chips);
        render();
      },
    },

    // 6.3 · Hamilton-Jacobi (HJ) Backward Reachability Safety Tubes (<canvas> + SVG)
    {
      id: "hj-reachability-tubes",
      tier: "phd",
      icon: "🌀",
      title: "HJ Backward Safety Tubes",
      prompt: "Drag the opponent disturbance bound d_max and test state (e, v) to inspect the exact Hamilton-Jacobi safe tube!",
      speech: {
        en: "Drag the disturbance bound handle and probe point across the phase plane to inspect the Hamilton-Jacobi backward reachable avoid tube.",
        fr: "Fais varier la perturbation maximale et déplace la sonde sur le plan de phase pour visualiser le tube de sécurité de Hamilton-Jacobi.",
        zh: "拖动未知干扰上界和状态探针，观察哈密顿-雅可比向后可达避碰安全管在相平面上的膨胀与收缩。",
        yue: "拖動干擾上界同狀態探針，睇吓Hamilton-Jacobi向後可達避撞管喺相平面點樣擴張。",
      },
      biggerIdea: {
        summary: "Hamilton-Jacobi Reachability computes the exact zero-sublevel set V(x, t) ≤ 0 from which no control u ∈ U can prevent collision under worst-case disturbance d ∈ D, solving a two-player differential game backward in time!",
        formula: "∂_t V + min_{u∈U} max_{d∈D} ⟨∇V(x,t), f(x,u,d)⟩ = 0   (Safe iff V(x) > 0)",
        note: "When disturbance bound d_max grows, the red inevitable-collision tube swells outward in (gap, Δv) space.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const { g2d, svg, W, H } = canvasStage(ctx, "Hamilton-Jacobi Backward Reachability Avoid Tube");

        let dMax = 1.6; // 0.2 .. 3.2 m/s^2 adversary decel uncertainty
        let probe = { gap: 14, dv: -8 }; // gap in [2..32]m, dv in [-18..+6]m/s

        const toPxX = (gap) => 60 + ((gap - 2) / 30) * 520;
        const toPxY = (dv) => 330 - ((dv + 18) / 24) * 280;
        const toGap = (px) => clamp(2 + ((px - 60) / 520) * 30, 2, 32);
        const toDv = (py) => clamp(-18 + ((330 - py) / 280) * 24, -18, 6);

        // Axes & labels
        ctx.shape(svg, "line", { x1: 60, y1: 50, x2: 60, y2: 330, stroke: "#cbd5e1", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: 60, y1: 330, x2: 580, y2: 330, stroke: "#cbd5e1", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "Longitudinal Gap d (2 m → 32 m)");
        ctx.shape(svg, "text", { x: 74, y: 66, "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "Rel Vel Δv (m/s)");

        const probeHandle = ctx.handle(svg, toPxX(probe.gap), toPxY(probe.dv), {
          color: "#38bdf8",
          r: 12,
          hitR: 25,
          label: "x",
          pulse: true,
          attrs: { "aria-label": "Drag ego state (gap, delta v) in HJ phase plane" },
          onDrag: (px, py) => {
            probe.gap = toGap(px);
            probe.dv = toDv(py);
            render();
          },
        });

        const dHandle = ctx.handle(svg, 320, 38, {
          color: "#f97316",
          r: 12,
          hitR: 25,
          label: "d",
          attrs: { "aria-label": "Drag worst-case adversary disturbance bound d_max" },
          onDrag: (px) => {
            dMax = clamp(0.2 + ((px - 180) / 280) * 3.0, 0.2, 3.2);
            render();
          },
        });

        function hjValue(gap, dv) {
          // Minimum safe gap to avoid collision under max ego decel (6.5) vs disturbance dMax
          const netDecel = Math.max(1.5, 6.5 - dMax);
          const closing = Math.max(0, -dv);
          const dRequired = 2.0 + (closing * closing) / (2 * netDecel);
          return gap - dRequired; // >0 safe, <=0 inside backward avoid tube!
        }

        function render() {
          setHandlePos(probeHandle, toPxX(probe.gap), toPxY(probe.dv));
          setHandlePos(dHandle, 180 + ((dMax - 0.2) / 3.0) * 280, 34);

          if (g2d) {
            g2d.fillStyle = "#0f172a";
            g2d.fillRect(0, 0, W, H);
            const cols = 52, rows = 28;
            const cw = 520 / cols, ch = 280 / rows;
            for (let ix = 0; ix < cols; ix++) {
              for (let iy = 0; iy < rows; iy++) {
                const gap = 2 + ((ix + 0.5) / cols) * 30;
                const dv = -18 + ((iy + 0.5) / rows) * 24;
                const v = hjValue(gap, dv);
                g2d.fillStyle = v <= 0 ? "rgba(239, 68, 68, 0.45)" : v < 3 ? "rgba(250, 204, 21, 0.22)" : "rgba(34, 197, 94, 0.20)";
                g2d.fillRect(60 + ix * cw, 330 - (iy + 1) * ch, Math.ceil(cw), Math.ceil(ch));
              }
            }
          }

          const val = hjValue(probe.gap, probe.dv);
          const safe = val > 0;
          ctx.status(
            safe ? `Outside Avoid Tube! HJ Value V(x) = +${fmt(val, 1)} m (Safe control exists)` : `Inside Backward Avoid Tube! V(x) = ${fmt(val, 1)} m`,
            safe ? "good" : "danger",
          );
          addReadout(ctx, [
            ["State (d, Δv)", `(${fmt(probe.gap, 1)}m, ${fmt(probe.dv, 1)}m/s)`],
            ["HJ Value V(x)", `${fmt(val, 2)} m`],
            ["Disturbance d_max", `${fmt(dMax, 2)} m/s²`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("Mild d=0.6", () => { dMax = 0.6; ctx.sfx.chime(); render(); }),
          ctx.btn("Worst-Case d=2.8", () => { dMax = 2.8; ctx.sfx.boing(); render(); }, { variant: "danger" }),
        ]);

        render();
      },
    },

    // 6.4 (Existing rss-cbf preserved!) · RSS & Control Barrier Filter
    {
      id: "rss-cbf",
      tier: "phd",
      icon: "🛡️",
      title: "RSS & Control Barrier Filter",
      prompt: "Trigger a cut-in, drag desired acceleration, and tune CBF gain γ to enforce h(x) ≥ 0!",
      speech: {
        en: "Trigger a sudden cut-in and tune the control barrier function gain to override unsafe acceleration and preserve the RSS envelope.",
        fr: "Déclenche une queue de poisson et règle le gain CBF pour filtrer toute commande dangereuse sous l'enveloppe RSS.",
        zh: "触发前车切入干扰并调节控制障碍函数增益，实时将危险加速指令修正至RSS安全包络内。",
        yue: "觸發前車切線干擾同調較CBF增益，實時攔截危險加速並守住RSS安全距離。",
      },
      biggerIdea: {
        summary: "Responsibility-Sensitive Safety (RSS) defines the exact mathematical safe distance d_min. A Control Barrier Function (CBF) quadratic program filters any desired AI control u_des into the closest safe control u_safe.",
        formula: "h(x) = d − d_min(v_ego, v_lead) ≥ 0\nCBF-QP:  min ||u − u_des||²   s.t.   ḣ(x, u) + γ · h(x) ≥ 0",
        note: "Higher γ allows closer approach before braking harder; lower γ brakes gently earlier.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Responsibility-Sensitive Safety Envelope and Control Barrier Function Filter");
        ctx.stage.append(svg);

        let gamma = 1.1;
        let uDes = 2.8;
        let gapM = 24;
        const vEgo = 22;
        const vLead = 20;
        let cbfEnabled = true;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 170, rx: 16, fill: "#1e293b" });
        const rssZone = ctx.shape(svg, "rect", { x: 240, y: 66, width: 140, height: 64, rx: 8, fill: "rgba(239,68,68,0.28)", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(svg, "text", { x: 310, y: 56, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fca5a5" }, "RSS d_min Envelope");

        ctx.shape(svg, "rect", { x: 64, y: 78, width: 82, height: 40, rx: 10, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 105, y: 102, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent-on)" }, "EGO");
        const leadCar = ctx.shape(svg, "rect", { x: 410, y: 78, width: 82, height: 40, rx: 10, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });

        ctx.shape(svg, "rect", { x: 14, y: 198, width: 612, height: 186, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 60, y: 244, width: 220, height: 12, rx: 6, fill: "#cbd5e1" });
        ctx.shape(svg, "rect", { x: 360, y: 244, width: 220, height: 12, rx: 6, fill: "#cbd5e1" });
        const uDesTxt = ctx.shape(svg, "text", { x: 170, y: 226, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "AI u_des: +2.8 m/s²");
        const gammaTxt = ctx.shape(svg, "text", { x: 470, y: 226, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "CBF γ: 1.10");
        const filterBanner = ctx.shape(svg, "rect", { x: 60, y: 286, width: 520, height: 74, rx: 12, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2 });
        const filterTxt = ctx.shape(svg, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "CBF Filter Active");
        const filterSub = ctx.shape(svg, "text", { x: 320, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, "h(x) ≥ 0 Forward Invariance Preserved");

        const uHandle = ctx.handle(svg, 0, 0, {
          color: "#f97316",
          r: 13,
          hitR: 25,
          onDrag: {
            onMove(x) {
              uDes = Number(clamp(-5 + ((x - 60) / 220) * 9, -5, 4).toFixed(1));
              render();
            },
          },
        });
        const gHandle = ctx.handle(svg, 0, 0, {
          color: "#7c3aed",
          r: 13,
          hitR: 25,
          onDrag: {
            onMove(x) {
              gamma = Number(clamp(0.3 + ((x - 360) / 220) * 2.2, 0.3, 2.5).toFixed(2));
              render();
            },
          },
        });

        function render() {
          moveHandle(uHandle, 60 + ((uDes + 5) / 9) * 220, 250);
          moveHandle(gHandle, 360 + ((gamma - 0.3) / 2.2) * 220, 250);

          const rho = 0.6;
          const dMin = Math.max(4, vEgo * rho + 0.5 * 3 * rho * rho + (vEgo * vEgo) / 14 - (vLead * vLead) / 16);
          const h = gapM - dMin;
          const uMaxSafe = (vLead - vEgo + gamma * h) / rho;
          const uSafe = cbfEnabled ? Math.min(uDes, uMaxSafe) : uDes;
          const overridden = cbfEnabled && uSafe < uDes - 0.05;

          const leadX = clamp(150 + gapM * 10, 175, 520);
          leadCar.setAttribute("x", leadX.toFixed(1));
          const rssW = clamp(dMin * 10, 30, 260);
          rssZone.setAttribute("x", (leadX - rssW).toFixed(1));
          rssZone.setAttribute("width", rssW.toFixed(1));

          uDesTxt.textContent = `AI u_des: ${uDes >= 0 ? "+" : ""}${uDes.toFixed(1)} m/s²`;
          gammaTxt.textContent = `CBF Gain γ: ${gamma.toFixed(2)} s⁻¹`;
          filterBanner.setAttribute("stroke", overridden ? "#f59e0b" : h < 0 ? "#ef4444" : "#10b981");
          filterTxt.textContent = overridden
            ? `CBF Override: ${uDes.toFixed(1)} → ${uSafe.toFixed(2)} m/s²`
            : cbfEnabled
            ? `u_safe = u_des (${uSafe.toFixed(2)} m/s²)`
            : `Filter OFF: Raw u = ${uDes.toFixed(1)} m/s²`;
          filterSub.textContent = `h(x) = d − d_min = ${h.toFixed(1)} m | ḣ + γh = ${((vLead - vEgo - uSafe * rho) + gamma * h).toFixed(2)} ≥ 0`;

          if (!cbfEnabled && h < 0) {
            ctx.status("RSS Safety Envelope violated with CBF Filter OFF!", "danger");
          } else if (overridden) {
            ctx.status(`CBF-QP clamped +${uDes.toFixed(1)} → ${uSafe.toFixed(2)} m/s²!`, "warn");
          } else {
            ctx.status(`Safe RSS Margin h(x) = +${h.toFixed(1)} m · Invariance Held`, "good");
          }

          addReadout(ctx, [
            ["RSS d_min / Gap", `${dMin.toFixed(1)} m / ${gapM.toFixed(1)} m`],
            ["Barrier h(x)", `${h.toFixed(2)} m`],
            ["u_des → u_safe", `${uDes.toFixed(1)} → ${uSafe.toFixed(2)} m/s²`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⚡ Cut-In (12m)", () => { gapM = 12; uDes = 3.2; ctx.sfx.boing(); render(); }, { variant: "danger" }),
          ctx.btn("🛣️ Gap (24m)", () => { gapM = 24; ctx.sfx.pop(); render(); }),
          ctx.btn("🛡️ Toggle CBF", () => { cbfEnabled = !cbfEnabled; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 6.5 · POMDP Occluded Pedestrian Belief Planning
    {
      id: "pomdp-occluded-pedestrian",
      tier: "ms",
      icon: "🚸",
      title: "POMDP Occluded Crosswalk",
      prompt: "Drag the occluding truck sideways to shrink visibility and watch POMDP belief-space speed planning adapt!",
      speech: {
        en: "Drag the parked truck closer to the crosswalk to widen the blind shadow cone, and watch the POMDP planner slow down proactively until hidden belief probability drops.",
        fr: "Approche le camion du passage piéton pour agrandir la zone d'ombre et voir le planificateur POMDP ralentir sous l'incertitude.",
        zh: "把遮挡卡车拖近斑马线扩大视野阴影，观察POMDP信念空间规划器怎样在未观测区自动降速保证安全。",
        yue: "拖近遮擋貨車擴大視線盲區，睇吓POMDP信念規劃器點樣主動減慢車速確保安全。",
      },
      biggerIdea: {
        summary: "In an occluded crosswalk POMDP, each empty frame observed in the visible gap shrinks the posterior probability of an emerging sprinter, letting the car smoothly creep and then accelerate once the belief tail vanishes.",
        formula: "v_max(d_shadow) ≤ √(2 · a_brake · (d_stop − v_ped_max · τ_react))",
        note: "Belief-space planning naturally produces human-like cautious creeping.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("POMDP Belief-Space Planning at Occluded Crosswalk");
        ctx.stage.append(svg);

        let truckX = 330; // 210 .. 450
        let egoX = 110;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#334155" });
        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 54, rx: 12, fill: "#94a3b8" });
        for (let y = 78; y < 274; y += 28) {
          ctx.shape(svg, "rect", { x: 492, y, width: 58, height: 15, rx: 3, fill: "#f8fafc" });
        }

        const shadowPoly = ctx.shape(svg, "polygon", { fill: "rgba(15,23,42,0.78)", stroke: "#94a3b8", "stroke-dasharray": "5 4" });
        const beliefArc = ctx.shape(svg, "circle", { cx: 520, cy: 112, r: 28, fill: "rgba(250,204,21,0.34)", stroke: "#fde047", "stroke-width": 2.5 });
        drawCarTop(ctx, svg, egoX, 212, 0, { color: "var(--accent)", label: "POMDP", w: 72, h: 30 });

        const truckHandle = ctx.handle(svg, truckX, 118, {
          color: "#eab308",
          r: 22,
          hitR: 30,
          label: "🚚",
          pulse: true,
          attrs: { "aria-label": "Drag occluding truck horizontally" },
          onDrag: (nx) => {
            truckX = clamp(nx, 200, 445);
            render();
          },
        });

        // Belief readout panel at bottom
        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        const barBg = ctx.shape(svg, "rect", { x: 64, y: 344, width: 512, height: 18, rx: 9, fill: "#cbd5e1" });
        const riskBar = ctx.shape(svg, "rect", { x: 64, y: 344, width: 200, height: 18, rx: 9, fill: "#f59e0b" });
        const bTxt = ctx.shape(svg, "text", { x: 320, y: 326, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Hidden Runner Belief b(ped) & Safe Speed Cap");

        function render() {
          setHandlePos(truckHandle, truckX, 118);
          const sx = egoX + 24, sy = 212;
          const bx1 = truckX - 42, by1 = 92;
          const bx2 = truckX + 42, by2 = 144;
          const p1y = clamp(sy + ((by1 - sy) / Math.max(20, bx1 - sx)) * (624 - sx), 16, 286);
          const p2y = clamp(sy + ((by2 - sy) / Math.max(20, bx2 - sx)) * (624 - sx), 16, 286);
          shadowPoly.setAttribute("points", `${bx1},${by1} 624,${p1y.toFixed(1)} 624,${p2y.toFixed(1)} ${bx2},${by2}`);

          // Closer truck -> larger hidden belief & lower POMDP speed cap!
          const closeness = clamp((truckX - 200) / 245, 0, 1);
          const bHidden = 0.12 + closeness * 0.76;
          const vCapMs = clamp(15 - bHidden * 10.5, 4.0, 15.0);

          beliefArc.setAttribute("r", (14 + bHidden * 30).toFixed(1));
          riskBar.setAttribute("width", (512 * bHidden).toFixed(1));
          riskBar.setAttribute("fill", bHidden > 0.6 ? "#ef4444" : bHidden > 0.35 ? "#f59e0b" : "#22c55e");
          bTxt.textContent = `Hidden Risk Belief b(ped) = ${Math.round(bHidden * 100)}% → POMDP Speed Cap = ${fmt(vCapMs, 1)} m/s`;

          ctx.status(`Occlusion belief ${Math.round(bHidden * 100)}% → Safe creep speed ${fmt(vCapMs, 1)} m/s`, bHidden > 0.6 ? "warn" : "good");
          addReadout(ctx, [
            ["b(Hidden Ped)", `${Math.round(bHidden * 100)}%`],
            ["POMDP Speed Cap", `${fmt(vCapMs, 1)} m/s`],
            ["Shadow Gap", `${Math.round((492 - truckX) / 14)} m`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🚚 Near Crosswalk", () => { truckX = 430; ctx.sfx.pop(); render(); }),
          ctx.btn("🚚 Clear Margin", () => { truckX = 220; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 6.6 · Conformal OOD Perception Uncertainty
    {
      id: "conformal-ood-perception",
      tier: "phd",
      icon: "📊",
      title: "Conformal OOD Uncertainty",
      prompt: "Drag OOD scene shift higher and switch risk α to watch Conformal Prediction inflate guaranteed bounding boxes!",
      speech: {
        en: "Increase out-of-distribution weather shift and choose risk level alpha to watch conformal prediction inflate bounding boxes with guaranteed coverage.",
        fr: "Augmente le décalage hors distribution et ajuste le seuil alpha pour voir la prédiction conforme élargir les boîtes avec couverture garantie.",
        zh: "调高分布外场景偏移并切换显著性水平，观察保形预测怎样动态扩大包围盒半径以保证覆盖概率。",
        yue: "推高異常場景偏移同調較顯著水平，睇吓保形預測點樣自動放大安全包圍盒來確保覆蓋率。",
      },
      biggerIdea: {
        summary: "Deep neural detectors become overconfident on unseen rain or glare. Split Conformal Prediction computes empirical nonconformity scores on a calibration set and wraps predicted boxes in quantile radius q_{1−α}, mathematically guaranteeing 1 − α coverage!",
        formula: "P( y_true ∈ C_α(x) ) ≥ 1 − α   where   C_α = [ŷ − q_{1−α}, ŷ + q_{1−α}]",
        note: "Adaptive conformal inference scales q dynamically when distribution shift raises residual errors.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Conformal Prediction Uncertainty Sets under OOD Shift");
        ctx.stage.append(svg);

        let oodShift = 0.25; // 0 .. 1
        let alpha = 0.1; // 0.05 (95%), 0.10 (90%), 0.20 (80%)

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#0f172a" });
        // True pedestrian + neural prediction box + conformal outer envelope
        const confBox = ctx.shape(svg, "rect", { x: 240, y: 80, width: 160, height: 140, rx: 14, fill: "rgba(56,189,248,0.16)", stroke: "#38bdf8", "stroke-width": 3, "stroke-dasharray": "6 4" });
        const rawBox = ctx.shape(svg, "rect", { x: 280, y: 112, width: 80, height: 76, rx: 8, fill: "rgba(168,85,247,0.22)", stroke: "#c084fc", "stroke-width": 2.2 });
        const pedDot = ctx.shape(svg, "circle", { cx: 320, cy: 150, r: 10, fill: "#22c55e", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 320, y: 180, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#4ade80" }, "True Object");

        ctx.shape(svg, "text", { x: 30, y: 40, "font-size": 12, "font-weight": 800, fill: "#c084fc" }, "■ Raw NN Box");
        ctx.shape(svg, "text", { x: 160, y: 40, "font-size": 12, "font-weight": 800, fill: "#38bdf8" }, "⬚ Conformal 1−α Set");

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const oTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "OOD Shift: 25%");
        const oHandle = ctx.handle(svg, 215, 350, {
          color: "#38bdf8",
          r: 13,
          hitR: 25,
          label: "Δ",
          pulse: true,
          attrs: { "aria-label": "Drag OOD distribution shift level" },
          onDrag: (nx) => {
            oodShift = clamp((nx - 110) / 420, 0, 1);
            render();
          },
        });

        function render() {
          setHandlePos(oHandle, 110 + oodShift * 420, 350);
          // True object drifts slightly from raw NN box under OOD shift
          const errPx = oodShift * 46;
          const trueX = 320 + errPx * 0.72;
          const trueY = 150 - errPx * 0.42;
          pedDot.setAttribute("cx", trueX.toFixed(1));
          pedDot.setAttribute("cy", trueY.toFixed(1));

          const qScale = alpha === 0.05 ? 1.55 : alpha === 0.1 ? 1.25 : 0.9;
          const pad = 16 + oodShift * 54 * qScale;
          const cw = 80 + pad * 2, ch = 76 + pad * 2;
          confBox.setAttribute("x", (320 - cw / 2).toFixed(1));
          confBox.setAttribute("y", (150 - ch / 2).toFixed(1));
          confBox.setAttribute("width", cw.toFixed(1));
          confBox.setAttribute("height", ch.toFixed(1));

          const covered = Math.abs(trueX - 320) <= cw / 2 && Math.abs(trueY - 150) <= ch / 2;
          confBox.setAttribute("stroke", covered ? "#38bdf8" : "#ef4444");

          oTxt.textContent = `OOD Shift: ${Math.round(oodShift * 100)}% · Target Coverage ${Math.round((1 - alpha) * 100)}% (q = ±${fmt(pad / 20, 2)} m)`;
          ctx.status(
            covered ? `Conformal Guarantee Held (${Math.round((1 - alpha) * 100)}%): True object inside ±${fmt(pad / 20, 2)} m set!` : "Raw box missed! Lower α to widen conformal radius!",
            covered ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Target 1 − α", `${Math.round((1 - alpha) * 100)}%`],
            ["Conformal Radius q", `±${fmt(pad / 20, 2)} m`],
            ["Object Covered", covered ? "YES" : "Missed"],
          ]);
        }

        const aChips = ctx.chipGroup(
          [
            { value: 0.2, label: "80% (α=0.2)" },
            { value: 0.1, label: "90% (α=0.1)" },
            { value: 0.05, label: "95% (α=0.05)" },
          ],
          0.1,
          (v) => { alpha = Number(v); render(); },
        );
        ctx.controls.append(aChips);
        render();
      },
    },

    // 6.7 · Adversarial LiDAR / Camera Patch Robustness
    {
      id: "adversarial-patch-robustness",
      tier: "phd",
      icon: "🔒",
      title: "Adversarial Patch Defense",
      prompt: "Drag the adversarial sticker onto the Stop sign to trick the camera—then turn on Smoothing + LiDAR Defense!",
      speech: {
        en: "Drag the adversarial sticker onto the red stop sign to watch a raw vision classifier flip to speed limit, then enable randomized smoothing and LiDAR geometry check.",
        fr: "Place le patch adversaire sur le panneau Stop pour tromper la caméra, puis active le lissage aléatoire et la vérification LiDAR.",
        zh: "把对抗贴纸拖到停车牌上欺骗视觉神经网络，然后开启随机平滑与激光雷达几何校验防御。",
        yue: "將對抗貼紙拖落停車牌度欺騙鏡頭，再開啟隨機平滑同激光雷達幾何核對防禦。",
      },
      biggerIdea: {
        summary: "Small printed patches can fool unverified CNNs into misreading 'STOP' as 'Speed 45'. Combining Randomized Smoothing (certifying prediction radius under Gaussian noise ε) with LiDAR octagonal sign geometry + HD map cross-checks defeats physical attacks!",
        formula: "g(x) = argmax_c ℙ_{ε~𝒩(0,σ²I)}( f(x + ε) = c )   (Certified L₂ radius R)",
        note: "Multi-modal consistency ensures no single sticker controls vehicle braking.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Adversarial Physical Patch Attack and Certified Multi-Sensor Defense");
        ctx.stage.append(svg);

        let patch = { x: 165, y: 185 };
        let defenseOn = false;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        // Stop sign at (320, 170)
        ctx.shape(svg, "rect", { x: 312, y: 245, width: 16, height: 120, fill: "#94a3b8" });
        ctx.shape(svg, "polygon", { points: "276,94 364,94 406,136 406,224 364,266 276,266 234,224 234,136", fill: "#dc2626", stroke: "#fff", "stroke-width": 5 });
        ctx.shape(svg, "text", { x: 320, y: 192, "text-anchor": "middle", "font-size": 34, "font-weight": 900, fill: "#fff" }, "STOP");

        // Prediction readout cards
        const predCard = ctx.shape(svg, "rect", { x: 432, y: 46, width: 176, height: 112, rx: 14, fill: "#0f172a", stroke: "#ef4444", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: 520, y: 74, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1" }, "Classifier Output");
        const predLbl = ctx.shape(svg, "text", { x: 520, y: 112, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "#4ade80" }, "STOP (99%)");
        const defLbl = ctx.shape(svg, "text", { x: 520, y: 142, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#94a3b8" }, "Raw CNN");

        const patchHandle = ctx.handle(svg, patch.x, patch.y, {
          color: "#facc15",
          r: 18,
          hitR: 28,
          label: "⚡",
          pulse: true,
          attrs: { "aria-label": "Drag adversarial sticker onto stop sign" },
          onDrag: (nx, ny) => {
            patch.x = clamp(nx, 56, 584);
            patch.y = clamp(ny, 56, 344);
            render();
          },
        });

        function render() {
          setHandlePos(patchHandle, patch.x, patch.y);
          const distToSign = Math.hypot(patch.x - 320, patch.y - 180);
          const attacked = distToSign < 76;

          let label = "STOP (99%)";
          let safe = true;
          if (attacked && !defenseOn) {
            label = "SPEED 45 (92%)";
            safe = false;
          } else if (attacked && defenseOn) {
            label = "STOP (Certified)";
            safe = true;
          }

          predCard.setAttribute("stroke", safe ? "#22c55e" : "#ef4444");
          predLbl.setAttribute("fill", safe ? "#4ade80" : "#ef4444");
          predLbl.textContent = label;
          defLbl.textContent = defenseOn ? "Smoothing + LiDAR Octagon" : "Unverified Raw CNN";

          ctx.status(
            safe ? (attacked ? "Defense defeated adversarial sticker! STOP certified!" : "Clean STOP detection — drag yellow patch onto sign!") : "FOOLED! Sticker flipped STOP → Speed 45! Enable Defense!",
            safe ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Patch On Sign", attacked ? "YES (Active Attack)" : "No"],
            ["Defense Stack", defenseOn ? "Smoothing + LiDAR" : "OFF (Vulnerable)"],
            ["Decision", safe ? "STOP Safely" : "MISCLASSIFIED!"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⚡ Stick On Sign", () => { patch = { x: 320, y: 150 }; ctx.sfx.boing(); render(); }),
          ctx.btn("🛡️ Toggle Defense", () => { defenseOn = !defenseOn; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 6.8 · Fleet-Wide V2X Cooperative Merging
    {
      id: "v2x-cooperative-merging",
      tier: "ms",
      icon: "📡",
      title: "Fleet V2X Cooperative Merge",
      prompt: "Turn on V2X Fleet Coordination and drag the ramp car to watch mainline cars smoothly open a merge slot!",
      speech: {
        en: "Drag the highway ramp car forward and toggle V2X cooperative coordination to watch mainline vehicles share slots smoothly without shockwaves.",
        fr: "Déplace la voiture sur la bretelle d'accès et active la coordination V2X pour ouvrir un créneau fluide sur l'autoroute.",
        zh: "拖动匝道车辆位置并开启V2X车路协同，观察主线车队怎样主动礼让空档消除拥堵冲击波。",
        yue: "拖動入口匯入車位置並開V2X車隊協同，睇吓主線車流點樣自動讓出空位避免急煞車。",
      },
      biggerIdea: {
        summary: "Uncoordinated merging forces sudden last-second braking that ripples backward as phantom traffic jams. V2X cooperative consensus assigns virtual slot gaps d_slot before the merge gore point, minimizing fleet-wide acceleration jerk.",
        formula: "u_i = −k_p (s_i − s_{i−1} − d_slot) − k_v (v_i − v_{i−1})   ∀ i ∈ Platoon",
        note: "Smooth cooperative spacing improves highway throughput and saves fuel.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Fleet-Wide V2X Cooperative Highway Merging");
        ctx.stage.append(svg);

        let v2xCoop = true;
        let rampProgress = 0.45; // 0 .. 1

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        // Mainline + merging ramp
        ctx.shape(svg, "rect", { x: 14, y: 82, width: 612, height: 94, fill: "#334155" });
        ctx.shape(svg, "polygon", { points: "14,274 260,274 440,176 14,176", fill: "#334155" });
        ctx.shape(svg, "line", { x1: 24, y1: 129, x2: 616, y2: 129, stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "12 8" });

        const linksG = ctx.shape(svg, "g", {});
        const fleetG = ctx.shape(svg, "g", {});

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const pTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Merge Progress: 45%");
        const pHandle = ctx.handle(svg, 299, 350, {
          color: "var(--accent)",
          r: 13,
          hitR: 25,
          label: "M",
          pulse: true,
          attrs: { "aria-label": "Drag merge progression along ramp" },
          onDrag: (nx) => {
            rampProgress = clamp((nx - 110) / 420, 0, 1);
            render();
          },
        });

        function render() {
          setHandlePos(pHandle, 110 + rampProgress * 420, 350);
          linksG.replaceChildren();
          fleetG.replaceChildren();

          const mergeX = 110 + rampProgress * 390;
          const mergeY = rampProgress < 0.72 ? 236 - (rampProgress / 0.72) * 86 : 150;
          const mergeDeg = rampProgress < 0.72 ? -18 : 0;

          // Mainline cars: lead C1 ahead, follower C2 opens slot when V2X ON!
          const c1x = 240 + rampProgress * 280;
          const c2x = v2xCoop ? c1x - 165 : c1x - 86;
          const c3x = c2x - 95;

          const cars = [
            { x: c1x, y: 150, col: "#38bdf8", lbl: "C1" },
            { x: c2x, y: 150, col: "#38bdf8", lbl: "C2" },
            { x: c3x, y: 150, col: "#38bdf8", lbl: "C3" },
          ];
          cars.forEach((c) => {
            if (c.x < 36 || c.x > 604) return;
            drawCarTop(ctx, fleetG, c.x, c.y, 0, { color: c.col, label: c.lbl, w: 48, h: 24, lidar: false });
            if (v2xCoop) {
              ctx.shape(linksG, "line", { x1: c.x, y1: c.y, x2: mergeX, y2: mergeY, stroke: "#22d3ee", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.7 });
            }
          });
          drawCarTop(ctx, fleetG, mergeX, mergeY, mergeDeg, { color: "var(--accent)", label: "MERGE", w: 66, h: 26 });

          const slotGapM = Math.max(0, (c1x - c2x - 50) / 10);
          const conflict = !v2xCoop && rampProgress > 0.55;
          pTxt.textContent = `Merge Progress: ${Math.round(rampProgress * 100)}% · Slot Gap = ${fmt(slotGapM, 1)} m`;

          ctx.status(
            conflict ? "Tight conflict! Enable V2X Cooperation so C2 & C3 open a slot!" : `V2X ${v2xCoop ? "Coordinated" : "Uncoordinated"} · Slot ${fmt(slotGapM, 1)} m`,
            conflict ? "danger" : "good",
          );
          addReadout(ctx, [
            ["V2X Consensus", v2xCoop ? "ON (Slot Open)" : "OFF (Selfish)"],
            ["Merge Slot Gap", `${fmt(slotGapM, 1)} m`],
            ["Shockwave Risk", conflict ? "High Braking!" : "Smooth Flow"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("📡 Toggle V2X Coop", () => { v2xCoop = !v2xCoop; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("▶ Test Merge Point", () => { rampProgress = 0.78; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },
  ];

  S.registerUnit("self_driving", "u6-safety-verification", chapters);
})();
