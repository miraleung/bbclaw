/* Unit 3 (High School): Perspective IPM, RANSAC, Pure Pursuit, Kinematic Bicycle & A* (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySelfDrivingKit;
  const ALGO = window.StemEngines?.algo;
  const { clamp, safeDiv, fmt, wrapCtx, setHandlePos, moveHandle, addReadout, ctrlRow, drawCarTop, drawArrow } = K;

  const chapters = [
    // 3.1 · Perspective Pinhole & Bird's-Eye IPM Transform
    {
      id: "pinhole-ipm-birdseye",
      tier: "hs",
      icon: "📷",
      title: "Pinhole & Bird's-Eye IPM",
      prompt: "Drag the camera tilt pitch handle or trapezoid corners to warp converging perspective lanes into parallel Bird's-Eye lines!",
      speech: {
        en: "Drag the camera pitch handle to see how Inverse Perspective Mapping flattens converging road stripes back into parallel lanes.",
        fr: "Fais glisser l'inclinaison de la caméra pour redresser les voies convergentes en vue aérienne parallèle.",
        zh: "拖动摄像头俯仰角，观察逆透视变换怎样把近大远小的斜线还原成笔直平行的俯视图车道。",
        yue: "拖動鏡頭俯仰角，睇吓逆透視變換點樣將收窄嘅車道線拉返直變做鳥瞰平行線。",
      },
      biggerIdea: {
        summary: "A pinhole camera projects parallel road rails to a vanishing point on the horizon. Assuming a flat ground plane z=0 lets a 3×3 homography H_IPM project pixels straight onto metric Bird's-Eye-View coordinates.",
        formula: "p_bev ~ H_IPM · [u, v, 1]^T   |   y_ground = f · h_cam / (v − v_horizon)",
        note: "Speed bumps or steep hills violate the flat-ground assumption and temporarily distort IPM lane width.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Perspective Pinhole Camera and Inverse Perspective Mapping (IPM)");
        ctx.stage.append(svg);

        let pitchPx = 92; // horizon y in left view (60..145)
        let srcShift = 0; // -40..40 lateral trapezoid shear

        // Split panels
        ctx.shape(svg, "rect", { x: 14, y: 16, width: 296, height: 300, rx: 16, fill: "#0f172a" });
        ctx.shape(svg, "rect", { x: 330, y: 16, width: 296, height: 300, rx: 16, fill: "#0f172a" });
        ctx.shape(svg, "text", { x: 162, y: 38, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc" }, "1. Front Pinhole View");
        ctx.shape(svg, "text", { x: 478, y: 38, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#4ade80" }, "2. Warped Bird's-Eye (IPM)");

        // Left perspective lane & trapezoid
        const horizonLine = ctx.shape(svg, "line", { x1: 24, y1: pitchPx, x2: 300, y2: pitchPx, stroke: "#38bdf8", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
        const laneLeft = ctx.shape(svg, "line", { stroke: "#fde047", "stroke-width": 4 });
        const laneRight = ctx.shape(svg, "line", { stroke: "#f8fafc", "stroke-width": 4 });
        const roiPoly = ctx.shape(svg, "polygon", { fill: "rgba(34,211,238,0.18)", stroke: "#22d3ee", "stroke-width": 2, "stroke-dasharray": "4 3" });

        // Right Bird's Eye parallel grid + warped lanes
        for (let gy = 70; gy <= 290; gy += 44) {
          ctx.shape(svg, "line", { x1: 348, y1: gy, x2: 608, y2: gy, stroke: "#1e293b", "stroke-width": 1.2 });
        }
        const bevLeft = ctx.shape(svg, "line", { stroke: "#fde047", "stroke-width": 4 });
        const bevRight = ctx.shape(svg, "line", { stroke: "#f8fafc", "stroke-width": 4 });
        drawCarTop(ctx, svg, 478, 286, -90, { color: "var(--accent)", label: "EGO", w: 50, h: 24 });

        // Handles: horizon/vanishing point & trapezoid top shift
        const vpHandle = ctx.handle(svg, 162, pitchPx, {
          color: "#38bdf8",
          r: 12,
          hitR: 25,
          label: "VP",
          pulse: true,
          attrs: { "aria-label": "Drag horizon vanishing point" },
          onDrag: (px, py) => {
            pitchPx = clamp(py, 58, 150);
            srcShift = clamp(px - 162, -45, 45);
            render();
          },
        });

        // Bottom calibration bar
        ctx.shape(svg, "rect", { x: 14, y: 328, width: 612, height: 56, rx: 14, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        const infoTxt = ctx.shape(svg, "text", { x: 320, y: 360, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Drag the blue VP handle in Panel 1 to test horizon pitch & homography!");

        function render() {
          const vpX = 162 + srcShift;
          setHandlePos(vpHandle, vpX, pitchPx);
          horizonLine.setAttribute("y1", pitchPx.toFixed(1));
          horizonLine.setAttribute("y2", pitchPx.toFixed(1));

          const botLX = 66, botRX = 258, botY = 304;
          const topY = pitchPx + 42;
          const tFrac = (topY - pitchPx) / (botY - pitchPx);
          const topLX = vpX + (botLX - vpX) * tFrac;
          const topRX = vpX + (botRX - vpX) * tFrac;

          laneLeft.setAttribute("x1", botLX); laneLeft.setAttribute("y1", botY);
          laneLeft.setAttribute("x2", vpX.toFixed(1)); laneLeft.setAttribute("y2", pitchPx.toFixed(1));
          laneRight.setAttribute("x1", botRX); laneRight.setAttribute("y1", botY);
          laneRight.setAttribute("x2", vpX.toFixed(1)); laneRight.setAttribute("y2", pitchPx.toFixed(1));
          roiPoly.setAttribute("points", `${botLX},${botY} ${botRX},${botY} ${topRX.toFixed(1)},${topY.toFixed(1)} ${topLX.toFixed(1)},${topY.toFixed(1)}`);

          // BEV warped lines stay parallel when calibrated (pitchPx ~ 92, srcShift ~ 0), skew otherwise!
          const pitchErr = (pitchPx - 92) * 0.45;
          const skew = srcShift * 0.65;
          bevLeft.setAttribute("x1", 430); bevLeft.setAttribute("y1", 296);
          bevLeft.setAttribute("x2", (430 + skew - pitchErr).toFixed(1)); bevLeft.setAttribute("y2", 74);
          bevRight.setAttribute("x1", 526); bevRight.setAttribute("y1", 296);
          bevRight.setAttribute("x2", (526 + skew + pitchErr).toFixed(1)); bevRight.setAttribute("y2", 74);

          const parallelErr = Math.abs(pitchErr) + Math.abs(skew);
          const pitchDeg = ((92 - pitchPx) * 0.18).toFixed(1);
          infoTxt.textContent = parallelErr < 8 ? "Calibrated IPM: Bird's-Eye lane rails are strictly parallel!" : "Pitch/Yaw offset detected: BEV lines diverge or shear!";
          ctx.status(`Camera Pitch ${pitchDeg}° · IPM parallel error ${fmt(parallelErr, 1)} px`, parallelErr < 8 ? "good" : "warn");
          addReadout(ctx, [
            ["Horizon y", `${Math.round(pitchPx)} px`],
            ["Yaw Shear", `${Math.round(srcShift)} px`],
            ["BEV Alignment", parallelErr < 8 ? "Parallel (3.6m)" : "Distorted"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🎯 Auto-Calibrate VP", () => { pitchPx = 92; srcShift = 0; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("⛰️ Steep Crest", () => { pitchPx = 64; srcShift = 0; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 3.2 · RANSAC Lane-Line Outlier Rejection
    {
      id: "ransac-lane-lines",
      tier: "hs",
      icon: "📈",
      title: "RANSAC Lane Outlier Filter",
      prompt: "Drag noisy puddle glint outliers or step RANSAC iterations to lock onto the true lane line!",
      speech: {
        en: "Drag false glint dots onto the road and step RANSAC random consensus to reject outliers and recover the true lane boundary.",
        fr: "Déplace des faux reflets sur la route et lance RANSAC pour rejeter les points aberrants et tracer la vraie ligne.",
        zh: "拖动路面水洼反光噪点，运行RANSAC随机采样一致性算法，剔除离群点拟合真实车道线。",
        yue: "拖動路面反光雜點，行RANSAC算法剔除異常點，搵返真正嘅車道線。",
      },
      biggerIdea: {
        summary: "Standard least-squares gets dragged sideways by a few bright puddle glints. RANSAC repeatedly picks 2 random points, draws a candidate line, and keeps the line with the most inliers within ±ε.",
        formula: "θ* = argmax_θ Σ_i 𝟙(|y_i − (m_θ x_i + b_θ)| < ε)",
        note: "With 50% outliers, 20 trials gives >99.9% probability of hitting a clean 2-point pair.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("RANSAC Robust Lane Fitting vs Least Squares");
        ctx.stage.append(svg);

        // Points in SVG coordinates inside [50..590] x [40..360]
        const inliers = [
          { x: 90, y: 310 }, { x: 155, y: 274 }, { x: 225, y: 235 },
          { x: 300, y: 194 }, { x: 375, y: 152 }, { x: 455, y: 108 }, { x: 535, y: 66 },
        ];
        const outliers = [
          { x: 180, y: 95 }, { x: 295, y: 325 }, { x: 430, y: 295 },
        ];
        let eps = 24;
        let stepSeed = 0;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        const bandPoly = ctx.shape(svg, "polygon", { fill: "rgba(34,197,94,0.16)", stroke: "none" });
        const olsLine = ctx.shape(svg, "line", { stroke: "#ef4444", "stroke-width": 2.6, "stroke-dasharray": "7 5" });
        const ransacLine = ctx.shape(svg, "line", { stroke: "#22c55e", "stroke-width": 4 });
        const ptsG = ctx.shape(svg, "g", {});

        ctx.shape(svg, "text", { x: 32, y: 40, "font-size": 12, "font-weight": 800, fill: "#22c55e" }, "— RANSAC Robust Fit");
        ctx.shape(svg, "text", { x: 204, y: 40, "font-size": 12, "font-weight": 800, fill: "#fca5a5" }, "--- Least Squares (Pulled!)");

        const outHandles = outliers.map((o, idx) =>
          ctx.handle(svg, o.x, o.y, {
            color: "#f97316",
            r: 12,
            hitR: 25,
            label: "!",
            pulse: idx === 0,
            attrs: { "aria-label": `Drag noisy outlier ${idx + 1}` },
            onDrag: (nx, ny) => {
              o.x = clamp(nx, 44, 596);
              o.y = clamp(ny, 54, 356);
              render();
            },
          }),
        );

        function fitOLS(pts) {
          let sx = 0, sy = 0, sxx = 0, sxy = 0;
          const n = pts.length;
          for (const p of pts) { sx += p.x; sy += p.y; sxx += p.x * p.x; sxy += p.x * p.y; }
          const den = n * sxx - sx * sx;
          const m = Math.abs(den) < 1e-6 ? 0 : (n * sxy - sx * sy) / den;
          const b = (sy - m * sx) / n;
          return { m, b };
        }

        function fitRANSAC(pts) {
          let best = { m: -0.55, b: 360, count: -1 };
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const dx = pts[j].x - pts[i].x;
              if (Math.abs(dx) < 12) continue;
              const m = (pts[j].y - pts[i].y) / dx;
              const b = pts[i].y - m * pts[i].x;
              let cnt = 0;
              for (const p of pts) {
                const dist = Math.abs(m * p.x - p.y + b) / Math.hypot(m, 1);
                if (dist <= eps) cnt++;
              }
              if (cnt > best.count) best = { m, b, count: cnt };
            }
          }
          return best;
        }

        function render() {
          outliers.forEach((o, i) => setHandlePos(outHandles[i], o.x, o.y));
          const allPts = [...inliers, ...outliers];
          const ols = fitOLS(allPts);
          const ran = fitRANSAC(allPts);

          const x1 = 44, x2 = 596;
          olsLine.setAttribute("x1", x1); olsLine.setAttribute("y1", clamp(ols.m * x1 + ols.b, 20, 380).toFixed(1));
          olsLine.setAttribute("x2", x2); olsLine.setAttribute("y2", clamp(ols.m * x2 + ols.b, 20, 380).toFixed(1));

          const ry1 = clamp(ran.m * x1 + ran.b, 20, 380);
          const ry2 = clamp(ran.m * x2 + ran.b, 20, 380);
          ransacLine.setAttribute("x1", x1); ransacLine.setAttribute("y1", ry1.toFixed(1));
          ransacLine.setAttribute("x2", x2); ransacLine.setAttribute("y2", ry2.toFixed(1));

          const dyBand = eps * Math.hypot(ran.m, 1);
          bandPoly.setAttribute("points", `${x1},${clamp(ry1 - dyBand, 18, 382)} ${x2},${clamp(ry2 - dyBand, 18, 382)} ${x2},${clamp(ry2 + dyBand, 18, 382)} ${x1},${clamp(ry1 + dyBand, 18, 382)}`);

          ptsG.replaceChildren();
          inliers.forEach((p) => {
            const d = Math.abs(ran.m * p.x - p.y + ran.b) / Math.hypot(ran.m, 1);
            ctx.shape(ptsG, "circle", { cx: p.x, cy: p.y, r: 6, fill: d <= eps ? "#4ade80" : "#94a3b8", stroke: "#fff", "stroke-width": 1.5 });
          });

          ctx.status(`RANSAC found ${ran.count}/${allPts.length} inliers (±${eps}px) — ignoring outliers!`, "good");
          addReadout(ctx, [
            ["RANSAC Inliers", `${ran.count} / ${allPts.length}`],
            ["RANSAC Slope", fmt(ran.m, 3)],
            ["OLS Slope (Biased)", fmt(ols.m, 3)],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🎲 Shuffle Outliers", () => {
            stepSeed++;
            outliers[0] = { x: 140 + ((stepSeed * 73) % 180), y: 70 + ((stepSeed * 41) % 70) };
            outliers[1] = { x: 240 + ((stepSeed * 53) % 180), y: 270 + ((stepSeed * 31) % 70) };
            outliers[2] = { x: 380 + ((stepSeed * 47) % 170), y: 240 + ((stepSeed * 37) % 100) };
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("Tighter ±14px", () => { eps = eps === 24 ? 14 : 24; ctx.sfx.chime(); render(); }),
        ]);

        render();
      },
    },

    // 3.3 (Existing pure-pursuit preserved & powered by StemEngines.algo.purePursuitStep!)
    {
      id: "pure-pursuit",
      tier: "hs",
      icon: "〰️",
      title: "Pure Pursuit Steering",
      prompt: "Drag the lookahead target Ld along the track and watch how steering curvature responds!",
      speech: {
        en: "Drag the lookahead distance shorter or longer to compare wobbly steering against smooth lane tracking.",
        fr: "Ajuste la distance de visée pour comparer un louvoiement nerveux et un suivi de voie fluide.",
        zh: "拖动前视距离圆点，对比前视过短时的画龙摆动与适中时的平滑过弯。",
        yue: "拖動前瞻距離點，比較睇太近嘅擺動同睇啱距離嘅順滑轉彎。",
      },
      biggerIdea: {
        summary: "Pure Pursuit aims the car's front axle toward a lookahead point at distance Ld on the path, forming a circular arc of curvature κ = 2 sin(α) / Ld.",
        formula: "κ = 2 · sin(α) / L_d   (Steering δ = atan(κ · L_wheelbase))",
        note: "Too short Ld causes oscillation; too long Ld cuts corners; adaptive Ld scales with speed.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Pure Pursuit Path Tracking and Lookahead Distance Ld");
        ctx.stage.append(svg);

        let lookahead = 80;
        let simT = 0;
        let playing = false;
        let trail = [];
        let carState = { x: 118, y: 260, theta: -0.3 };
        let rafId = null;

        function pathY(x) {
          return 184 + Math.sin(((x - 110) / 440) * Math.PI * 2) * 76;
        }
        const pathPts = [];
        for (let x = 60; x <= 600; x += 6) pathPts.push({ x, y: pathY(x) });

        const defs = ctx.shape(svg, "defs", {});
        const clip = ctx.shape(defs, "clipPath", { id: "pp-stage-clip" });
        ctx.shape(clip, "rect", { x: 14, y: 14, width: 612, height: 306, rx: 18 });

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        const roadD = [];
        for (let x = 40; x <= 600; x += 12) roadD.push(`${x === 40 ? "M" : "L"} ${x} ${pathY(x).toFixed(1)}`);
        ctx.shape(svg, "path", { d: roadD.join(" "), fill: "none", stroke: "#475569", "stroke-width": 44, "stroke-linecap": "round" });
        ctx.shape(svg, "path", { d: roadD.join(" "), fill: "none", stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "8 6" });

        const trailPath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
        const lookCircle = ctx.shape(svg, "circle", { cx: 118, cy: 184, r: lookahead, fill: "none", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4", "clip-path": "url(#pp-stage-clip)" });
        const chordLine = ctx.shape(svg, "line", { stroke: "#f97316", "stroke-width": 2.5 });
        const targetDot = ctx.shape(svg, "circle", { cx: 188, cy: 184, r: 7, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        const carBox = ctx.shape(svg, "rect", { x: -18, y: -11, width: 36, height: 22, rx: 6, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });

        ctx.shape(svg, "rect", { x: 150, y: 344, width: 340, height: 12, rx: 6, fill: "#cbd5e1" });
        const ldTxt = ctx.shape(svg, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Lookahead Ld");
        const ldHandle = ctx.handle(svg, 0, 0, {
          color: "#f97316",
          r: 13,
          hitR: 26,
          onDrag: {
            onMove(x) {
              lookahead = Math.round(clamp(25 + ((x - 150) / 340) * 145, 25, 170));
              render();
            },
          },
        });

        function resetSim() {
          carState = { x: 118, y: pathY(118), theta: -0.6 };
          trail = [[carState.x, carState.y]];
          simT = 0;
        }
        resetSim();

        function findLookaheadTarget() {
          const forwardPts = pathPts.filter((p) => p.x >= carState.x - 10);
          for (const pt of forwardPts) {
            if (Math.hypot(pt.x - carState.x, pt.y - carState.y) >= lookahead) return pt;
          }
          return pathPts[pathPts.length - 1];
        }

        function tick() {
          if (playing) {
            const forwardPts = pathPts.filter((p) => p.x >= carState.x + 2);
            if (ALGO?.purePursuitStep && forwardPts.length) {
              const next = ALGO.purePursuitStep(carState, forwardPts, lookahead, 2.6, 1.0);
              carState = { x: next.x, y: next.y, theta: next.theta };
            } else {
              const tgt = findLookaheadTarget();
              const angToTgt = Math.atan2(tgt.y - carState.y, tgt.x - carState.x);
              const alpha = Math.atan2(Math.sin(angToTgt - carState.theta), Math.cos(angToTgt - carState.theta));
              const kappa = (2 * Math.sin(alpha)) / Math.max(22, lookahead);
              carState.theta += 2.6 * kappa;
              carState.x += Math.cos(carState.theta) * 2.6;
              carState.y += Math.sin(carState.theta) * 2.6;
            }
            trail.push([carState.x, carState.y]);
            simT++;
            if (carState.x > 585 || simT > 320) resetSim();
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          const handleX = 150 + ((lookahead - 25) / 145) * 340;
          moveHandle(ldHandle, handleX, 350);

          const tgt = findLookaheadTarget();
          const angToTgt = Math.atan2(tgt.y - carState.y, tgt.x - carState.x);
          const alpha = Math.atan2(Math.sin(angToTgt - carState.theta), Math.cos(angToTgt - carState.theta));
          const kappa = (2 * Math.sin(alpha)) / lookahead;
          const ldMeters = (lookahead / 9.5).toFixed(1);
          const cte = Math.abs(carState.y - pathY(carState.x)) / 10;

          lookCircle.setAttribute("cx", carState.x.toFixed(1));
          lookCircle.setAttribute("cy", carState.y.toFixed(1));
          lookCircle.setAttribute("r", lookahead);
          chordLine.setAttribute("x1", carState.x.toFixed(1));
          chordLine.setAttribute("y1", carState.y.toFixed(1));
          chordLine.setAttribute("x2", tgt.x.toFixed(1));
          chordLine.setAttribute("y2", tgt.y.toFixed(1));
          targetDot.setAttribute("cx", tgt.x.toFixed(1));
          targetDot.setAttribute("cy", tgt.y.toFixed(1));
          carBox.setAttribute("transform", `translate(${carState.x.toFixed(1)},${carState.y.toFixed(1)}) rotate(${((carState.theta * 180) / Math.PI).toFixed(1)})`);
          trailPath.setAttribute("d", trail.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          const regime = lookahead < 48 ? "Too Short (Wobble!)" : lookahead > 125 ? "Too Long (Cuts Corner)" : "Sweet Spot (Smooth)";
          ldTxt.textContent = `Lookahead Ld = ${ldMeters} m · ${regime}`;

          ctx.status(`${regime} · κ = ${(kappa * 10).toFixed(2)} m⁻¹`, lookahead >= 48 && lookahead <= 125 ? "good" : "warn");
          addReadout(ctx, [
            ["Lookahead Ld", `${ldMeters} m`],
            ["Curvature κ", `${(kappa * 10).toFixed(2)} m⁻¹`],
            ["Track Error", `${cte.toFixed(2)} m`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Drive / Pause", () => { playing = !playing; ctx.sfx.pop(); }, { primary: true }),
          ctx.btn("Short (Wobble)", () => { lookahead = 30; resetSim(); playing = true; ctx.sfx.pop(); render(); }),
          ctx.btn("Optimal Ld", () => { lookahead = 88; resetSim(); playing = true; ctx.sfx.chime(); render(); }),
          ctx.btn("Long (Cut)", () => { lookahead = 158; resetSim(); playing = true; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 3.4 · Kinematic Bicycle Model (x, y, theta, v)
    {
      id: "kinematic-bicycle",
      tier: "hs",
      icon: "🚲",
      title: "Kinematic Bicycle Model",
      prompt: "Drag the front steering wheel δ and watch the instantaneous turning center ICR and predicted arc bend!",
      speech: {
        en: "Drag the front steering wheel handle left or right to see how wheelbase L and steering angle delta determine the turning radius R.",
        fr: "Tourne le volant avant à gauche ou à droite pour voir le rayon de braquage du modèle bicyclette cinématique.",
        zh: "左右拖动前轮转向角，观察轴距和转角如何决定车辆的瞬时转弯半径与运动轨迹。",
        yue: "左右拖動前輪轉向角，睇吓軸距同轉角點樣決定架車嘅轉彎半徑同軌跡。",
      },
      biggerIdea: {
        summary: "Four-wheel cars turn smoothly when all wheel perpendiculars intersect at one Instantaneous Center of Rotation (ICR). The 2-wheel bicycle model captures this with wheelbase L and steering angle δ.",
        formula: "ẋ = v cosθ,   ẏ = v sinθ,   θ̇ = (v / L) tan δ\nTurning radius R = L / |tan δ|",
        note: "At small steering angles, turning rate scales linearly with speed v and angle δ.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Kinematic Bicycle Model and Turning Radius ICR");
        ctx.stage.append(svg);

        let deltaDeg = 22; // -38 .. +38 deg
        let wheelbase = 110; // px (represents 2.8m)
        let speedMs = 10;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        const icrLine1 = ctx.shape(svg, "line", { stroke: "#64748b", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
        const icrLine2 = ctx.shape(svg, "line", { stroke: "#64748b", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
        const icrDot = ctx.shape(svg, "circle", { cx: 320, cy: 100, r: 7, fill: "#facc15" });
        const arcPath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 4, "stroke-linecap": "round" });

        // Car centered vertically on rear axle at (180, 230), pointing +x
        const rx = 180, ry = 230;
        const fx = rx + wheelbase;
        ctx.shape(svg, "line", { x1: rx, y1: ry, x2: fx, y2: ry, stroke: "#94a3b8", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(svg, "rect", { x: rx - 18, y: ry - 9, width: 36, height: 18, rx: 5, fill: "#475569", stroke: "#fff", "stroke-width": 2 });
        const frontWheel = ctx.shape(svg, "rect", { x: -18, y: -9, width: 36, height: 18, rx: 5, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });

        const steerHandle = ctx.handle(svg, fx + 40, ry - 30, {
          color: "#f97316",
          r: 13,
          hitR: 26,
          label: "δ",
          pulse: true,
          attrs: { "aria-label": "Drag front steering wheel angle" },
          onDrag: (px, py) => {
            const ang = Math.atan2(py - ry, Math.max(20, px - fx));
            deltaDeg = Math.round(clamp((ang * 180) / Math.PI, -38, 38));
            render();
          },
        });

        function render() {
          const delta = (deltaDeg * Math.PI) / 180;
          frontWheel.setAttribute("transform", `translate(${fx}, ${ry}) rotate(${deltaDeg})`);
          setHandlePos(steerHandle, fx + Math.cos(delta) * 72, ry + Math.sin(delta) * 72);

          // Simulate bicycle trajectory forward
          const L = 2.8;
          let x = rx, y = ry, th = 0;
          const pts = [[x, y]];
          const dt = 0.08;
          for (let i = 0; i < 42; i++) {
            const thDot = (speedMs / L) * Math.tan(delta);
            th += thDot * dt;
            x += Math.cos(th) * speedMs * dt * 8;
            y += Math.sin(th) * speedMs * dt * 8;
            pts.push([clamp(x, 22, 618), clamp(y, 22, 378)]);
          }
          arcPath.setAttribute("d", pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          const tanD = Math.tan(delta);
          const R_m = Math.abs(tanD) < 0.02 ? Infinity : L / Math.abs(tanD);
          if (Math.abs(tanD) >= 0.04) {
            const rPx = (wheelbase / tanD);
            const icrY = clamp(ry + rPx, 28, 372);
            icrDot.setAttribute("opacity", "1");
            icrDot.setAttribute("cx", rx);
            icrDot.setAttribute("cy", icrY.toFixed(1));
            icrLine1.setAttribute("opacity", "1");
            icrLine2.setAttribute("opacity", "1");
            icrLine1.setAttribute("x1", rx); icrLine1.setAttribute("y1", ry);
            icrLine1.setAttribute("x2", rx); icrLine1.setAttribute("y2", icrY.toFixed(1));
            icrLine2.setAttribute("x1", fx); icrLine2.setAttribute("y1", ry);
            icrLine2.setAttribute("x2", rx); icrLine2.setAttribute("y2", icrY.toFixed(1));
          } else {
            icrDot.setAttribute("opacity", "0");
            icrLine1.setAttribute("opacity", "0");
            icrLine2.setAttribute("opacity", "0");
          }

          const yawDeg = ((speedMs / L) * Math.tan(delta) * 180) / Math.PI;
          ctx.status(`δ = ${deltaDeg}° · R = ${Number.isFinite(R_m) ? fmt(R_m, 1) + " m" : "Straight"} · θ̇ = ${fmt(yawDeg, 1)}°/s`, "good");
          addReadout(ctx, [
            ["Steer Angle δ", `${deltaDeg}°`],
            ["Turn Radius R", Number.isFinite(R_m) ? `${fmt(R_m, 2)} m` : "∞ (Straight)"],
            ["Yaw Rate θ̇", `${fmt(yawDeg, 1)} °/s`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⬅ Left -25°", () => { deltaDeg = -25; ctx.sfx.pop(); render(); }),
          ctx.btn("⬆ Straight 0°", () => { deltaDeg = 0; ctx.sfx.pop(); render(); }),
          ctx.btn("➡ Right +25°", () => { deltaDeg = 25; ctx.sfx.pop(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 3.5 · Occupancy Grid Raycasting Log-Odds
    {
      id: "occupancy-grid-logodds",
      tier: "hs",
      icon: "🗺️",
      title: "Occupancy Grid Log-Odds",
      prompt: "Drag the LiDAR robot around the parked blocks to watch Bayesian log-odds carve white free space and dark walls!",
      speech: {
        en: "Drag the scanning robot across the arena to accumulate Bayesian log-odds updates. Rays clear white free space and darken solid wall cells.",
        fr: "Déplace le robot LiDAR dans l'arène pour mettre à jour la grille d'occupation bayésienne en log-cotes.",
        zh: "拖动扫雷小车在场地内移动，观察对数几率栅格地图如何逐步涂白空闲区并加黑障碍物边界。",
        yue: "拖動掃描車仔圍住場地行，睇吓對數幾率佔用柵格點樣慢慢標白空地同畫黑牆壁。",
      },
      biggerIdea: {
        summary: "Rather than storing brittle raw probabilities p ∈ (0,1), mapping stores additive log-odds l = log(p / (1−p)). Free rays subtract Δl and laser hits add Δl, filtering out single-scan noise!",
        formula: "l_t(m_i) = l_{t−1}(m_i) + l_sensor(m_i | z_t)   |   p = 1 / (1 + e^{−l})",
        note: "Additive log-odds updates take one simple addition per grid cell.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("2D Occupancy Grid Raycasting with Bayesian Log-Odds");
        ctx.stage.append(svg);

        const cols = 16, rows = 10;
        const cw = 36, ch = 35, ox = 32, oy = 25;
        const logOdds = Array.from({ length: rows }, () => Array(cols).fill(0));
        // Hidden ground-truth obstacles
        const truth = new Set(["4,4", "4,5", "5,4", "5,5", "2,11", "3,11", "4,11", "7,9", "7,10"]);
        let bot = { x: ox + 2.5 * cw, y: oy + 5 * ch };
        let scans = 0;

        const cellsG = ctx.shape(svg, "g", {});
        const raysG = ctx.shape(svg, "g", { "pointer-events": "none" });

        const botHandle = ctx.handle(svg, bot.x, bot.y, {
          color: "var(--accent)",
          r: 14,
          hitR: 26,
          label: "📡",
          pulse: true,
          attrs: { "aria-label": "Drag LiDAR robot to scan occupancy grid" },
          onDrag: (nx, ny) => {
            bot.x = clamp(nx, ox + 16, ox + cols * cw - 16);
            bot.y = clamp(ny, oy + 16, oy + rows * ch - 16);
            castScan();
            render();
          },
        });

        function castScan() {
          scans++;
          const numRays = 28;
          raysG.replaceChildren();
          for (let i = 0; i < numRays; i++) {
            const ang = (i / numRays) * Math.PI * 2;
            const dx = Math.cos(ang), dy = Math.sin(ang);
            let hitX = bot.x, hitY = bot.y;
            const seenCells = new Set();
            for (let step = 10; step < 300; step += 12) {
              const px = bot.x + dx * step;
              const py = bot.y + dy * step;
              const c = Math.floor((px - ox) / cw);
              const r = Math.floor((py - oy) / ch);
              if (c < 0 || c >= cols || r < 0 || r >= rows) break;
              const k = `${r},${c}`;
              hitX = px; hitY = py;
              if (truth.has(k)) {
                logOdds[r][c] = clamp(logOdds[r][c] + 0.85, -3.5, 4.0);
                break;
              } else if (!seenCells.has(k)) {
                seenCells.add(k);
                logOdds[r][c] = clamp(logOdds[r][c] - 0.35, -3.5, 4.0);
              }
            }
            ctx.shape(raysG, "line", { x1: bot.x, y1: bot.y, x2: hitX.toFixed(1), y2: hitY.toFixed(1), stroke: "rgba(56,189,248,0.32)", "stroke-width": 1.2 });
          }
        }

        function render() {
          setHandlePos(botHandle, bot.x, bot.y);
          cellsG.replaceChildren();
          let mappedCount = 0;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const l = logOdds[r][c];
              const p = 1 / (1 + Math.exp(-l));
              if (Math.abs(l) > 0.3) mappedCount++;
              const shade = Math.round(clamp(235 - p * 210, 20, 248));
              ctx.shape(cellsG, "rect", {
                x: ox + c * cw + 1,
                y: oy + r * ch + 1,
                width: cw - 2,
                height: ch - 2,
                rx: 4,
                fill: `rgb(${shade},${shade},${Math.min(255, shade + 10)})`,
                stroke: "var(--line)",
                "stroke-width": 0.8,
              });
            }
          }
          ctx.status(`Scans: ${scans} · Mapped ${mappedCount}/${cols * rows} cells`, "good");
          addReadout(ctx, [
            ["LiDAR Scans", String(scans)],
            ["Mapped Cells", `${mappedCount} / ${cols * rows}`],
            ["Dark = Occupied", "White = Free"],
          ]);
        }

        castScan();
        ctrlRow(ctx, [
          ctx.btn("📡 Pulse Scan", () => { castScan(); ctx.sfx.pop(); render(); }, { primary: true }),
          ctx.btn("🧹 Clear Map", () => {
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) logOdds[r][c] = 0;
            scans = 0;
            castScan();
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 3.6 (Existing astar-planner preserved!) · Occupancy Grid & A*
    {
      id: "astar-planner",
      tier: "hs",
      icon: "🧭",
      title: "Occupancy Grid & A*",
      prompt: "Tap grid cells to place roadblocks and drag the Goal star to watch A* (f = g + h) search!",
      speech: {
        en: "Tap grid squares to add roadblocks and drag the goal star to run A-star path planning.",
        fr: "Touche la grille pour ajouter des obstacles et déplace la cible pour calculer le chemin A-étoile.",
        zh: "点击网格放置路障，拖动终点星标，实时运行A星路径规划算法。",
        yue: "撳方格放路障，拖動終點星標，實時睇A星路徑規劃點樣搵路。",
      },
      biggerIdea: {
        summary: "A* searches an occupancy grid by prioritizing nodes with lowest f(n) = g(n) + h(n), combining true cost-so-far g(n) with an admissible Euclidean heuristic h(n) to the goal.",
        formula: "f(n) = g(n) + h(n)\nh(n) = √((x − x_goal)² + (y − y_goal)²)",
        note: "An admissible heuristic never overestimates true distance, guaranteeing the shortest collision-free path.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Occupancy Grid and A-Star Path Planner");
        ctx.stage.append(svg);

        const cols = 14, rows = 8;
        const cw = 39, ch = 41, ox = 46, oy = 32;
        const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
        [2, 3, 4, 5].forEach((r) => (grid[r][5] = 1));
        [1, 2, 3].forEach((r) => (grid[r][9] = 1));

        const start = { c: 1, r: 4 };
        const goal = { c: 12, r: 3 };

        const cellsGroup = ctx.shape(svg, "g", {});
        const pathLine = ctx.shape(svg, "path", { fill: "none", stroke: "#10b981", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round", "pointer-events": "none" });
        ctx.shape(svg, "circle", { cx: ox + (start.c + 0.5) * cw, cy: oy + (start.r + 0.5) * ch, r: 12, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: ox + (start.c + 0.5) * cw, y: oy + (start.r + 0.5) * ch + 4, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "var(--accent-on)" }, "S");

        const goalHandle = ctx.handle(svg, 0, 0, {
          color: "#f59e0b",
          r: 14,
          hitR: 24,
          label: "★",
          onDrag: {
            onMove(x, y) {
              const nc = clamp(Math.floor((x - ox) / cw), 0, cols - 1);
              const nr = clamp(Math.floor((y - oy) / ch), 0, rows - 1);
              if ((nc !== start.c || nr !== start.r) && !grid[nr][nc]) {
                goal.c = nc;
                goal.r = nr;
                render();
              }
            },
          },
        });

        function runAStar() {
          const key = (c, r) => `${c},${r}`;
          const open = [{ c: start.c, r: start.r, g: 0, f: Math.hypot(goal.c - start.c, goal.r - start.r) }];
          const cameFrom = new Map();
          const gScore = new Map([[key(start.c, start.r), 0]]);
          const closed = new Set();

          while (open.length) {
            open.sort((a, b) => a.f - b.f);
            const cur = open.shift();
            const ck = key(cur.c, cur.r);
            if (cur.c === goal.c && cur.r === goal.r) {
              const path = [[cur.c, cur.r]];
              let k = ck;
              while (cameFrom.has(k)) {
                const prev = cameFrom.get(k);
                path.unshift(prev);
                k = key(prev[0], prev[1]);
              }
              return { path, explored: closed.size };
            }
            closed.add(ck);

            for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
              const nc = cur.c + dc, nr = cur.r + dr;
              if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || grid[nr][nc]) continue;
              if (dc !== 0 && dr !== 0 && (grid[cur.r][nc] || grid[nr][cur.c])) continue;
              const nk = key(nc, nr);
              if (closed.has(nk)) continue;
              const stepCost = dc !== 0 && dr !== 0 ? 1.414 : 1;
              const tentG = (gScore.get(ck) ?? Infinity) + stepCost;
              if (tentG < (gScore.get(nk) ?? Infinity)) {
                cameFrom.set(nk, [cur.c, cur.r]);
                gScore.set(nk, tentG);
                const f = tentG + Math.hypot(goal.c - nc, goal.r - nr);
                const ex = open.find((n) => n.c === nc && n.r === nr);
                if (ex) ex.f = f;
                else open.push({ c: nc, r: nr, g: tentG, f });
              }
            }
          }
          return { path: [], explored: closed.size };
        }

        function render() {
          moveHandle(goalHandle, ox + (goal.c + 0.5) * cw, oy + (goal.r + 0.5) * ch);
          const res = runAStar();
          const pathSet = new Set(res.path.map(([c, r]) => `${c},${r}`));

          cellsGroup.replaceChildren();
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const blocked = grid[r][c] === 1;
              const onPath = pathSet.has(`${c},${r}`);
              const rect = ctx.shape(cellsGroup, "rect", {
                x: ox + c * cw + 1,
                y: oy + r * ch + 1,
                width: cw - 2,
                height: ch - 2,
                rx: 6,
                fill: blocked ? "#334155" : onPath ? "var(--success-soft)" : "var(--surface)",
                stroke: "var(--line)",
                style: "cursor:pointer",
              });
              rect.addEventListener("click", () => {
                if ((c === start.c && r === start.r) || (c === goal.c && r === goal.r)) return;
                grid[r][c] = grid[r][c] ? 0 : 1;
                ctx.sfx.pop();
                render();
              });
            }
          }

          if (res.path.length) {
            pathLine.setAttribute(
              "d",
              res.path
                .map(([c, r], i) => `${i === 0 ? "M" : "L"} ${(ox + (c + 0.5) * cw).toFixed(1)} ${(oy + (r + 0.5) * ch).toFixed(1)}`)
                .join(" "),
            );
            ctx.status(`A* found optimal path (${res.path.length} steps, ${res.explored} explored)!`, "good");
          } else {
            pathLine.setAttribute("d", "");
            ctx.status("No valid path! Tap a block to open a corridor.", "danger");
          }

          addReadout(ctx, [
            ["Path Length", res.path.length ? `${res.path.length} cells` : "Blocked"],
            ["Explored Nodes", `${res.explored} / ${cols * rows}`],
            ["Goal Cell", `(${goal.c}, ${goal.r})`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🧱 U-Trap Preset", () => {
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) grid[r][c] = 0;
            [1, 2, 3, 4, 5].forEach((r) => (grid[r][7] = 1));
            [5, 6].forEach((c) => { grid[1][c] = 1; grid[5][c] = 1; });
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("🧹 Clear Obstacles", () => {
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) grid[r][c] = 0;
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 3.7 · CV vs CTRV Motion Prediction
    {
      id: "cv-vs-ctrv-prediction",
      tier: "hs",
      icon: "🔮",
      title: "CV vs CTRV Motion Prediction",
      prompt: "Drag the turning car's yaw-rate handle ω to see why straight CV prediction misses curved turns while CTRV nails them!",
      speech: {
        en: "Drag the yaw rate handle to bend the car's trajectory and compare straight constant velocity prediction against curved constant turn rate prediction.",
        fr: "Fais varier la vitesse de lacet pour comparer la prédiction rectiligne CV et la prédiction courbe CTRV.",
        zh: "拖动转向角速度把手，对比恒定速度直线预测与恒定转率弧线预测在转弯路口处的偏差。",
        yue: "拖動轉彎角速度點，比較直線CV預測同弧線CTRV預測喺彎位嘅準確度。",
      },
      biggerIdea: {
        summary: "Constant Velocity (CV) assumes a_x = a_y = 0 and projects a straight tangent line. Constant Turn Rate & Velocity (CTRV) tracks yaw rate ω so predicted arcs curve cleanly around intersections.",
        formula: "CTRV:  Δx = (v/ω)[sin(θ + ωΔt) − sinθ],  Δy = (v/ω)[cosθ − cos(θ + ωΔt)]",
        note: "Choosing the right motion model keeps Kalman prediction residuals small during turns.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Constant Velocity vs Constant Turn Rate and Velocity Motion Prediction");
        ctx.stage.append(svg);

        let omega = 0.45; // -0.8 .. 0.8 rad/s
        const start = { x: 118, y: 215, theta: -0.15, v: 14 };

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "text", { x: 32, y: 40, "font-size": 12, "font-weight": 800, fill: "#fca5a5" }, "--- CV (Straight Tangent)");
        ctx.shape(svg, "text", { x: 230, y: 40, "font-size": 12, "font-weight": 800, fill: "#22c55e" }, "— CTRV (Curved Arc)");

        const cvLine = ctx.shape(svg, "line", { stroke: "#ef4444", "stroke-width": 3, "stroke-dasharray": "7 5" });
        const ctrvPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4 });
        const diffLine = ctx.shape(svg, "line", { stroke: "#fde047", "stroke-width": 2, "stroke-dasharray": "3 3" });
        drawCarTop(ctx, svg, start.x, start.y, (start.theta * 180) / Math.PI, { color: "var(--accent)", label: "OBS", w: 48, h: 24 });

        const omegaHandle = ctx.handle(svg, 460, 150, {
          color: "#22c55e",
          r: 14,
          hitR: 26,
          label: "ω",
          pulse: true,
          attrs: { "aria-label": "Drag yaw rate omega for CTRV prediction" },
          onDrag: (px, py) => {
            omega = clamp((py - 200) / 140, -0.75, 0.75);
            render();
          },
        });

        function render() {
          const dtTotal = 2.6;
          const scale = 12;
          // CV endpoint
          const cvX = start.x + Math.cos(start.theta) * start.v * dtTotal * scale;
          const cvY = start.y + Math.sin(start.theta) * start.v * dtTotal * scale;
          cvLine.setAttribute("x1", start.x); cvLine.setAttribute("y1", start.y);
          cvLine.setAttribute("x2", clamp(cvX, 24, 600).toFixed(1));
          cvLine.setAttribute("y2", clamp(cvY, 24, 376).toFixed(1));

          // CTRV path
          let x = start.x, y = start.y, th = start.theta;
          const pts = [[x, y]];
          const steps = 26;
          const dt = dtTotal / steps;
          for (let i = 0; i < steps; i++) {
            th += omega * dt;
            x += Math.cos(th) * start.v * dt * scale;
            y += Math.sin(th) * start.v * dt * scale;
            pts.push([clamp(x, 24, 604), clamp(y, 24, 376)]);
          }
          ctrvPath.setAttribute("d", pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          const endPt = pts[pts.length - 1];
          setHandlePos(omegaHandle, endPt[0], endPt[1]);

          diffLine.setAttribute("x1", clamp(cvX, 24, 600).toFixed(1));
          diffLine.setAttribute("y1", clamp(cvY, 24, 376).toFixed(1));
          diffLine.setAttribute("x2", endPt[0].toFixed(1));
          diffLine.setAttribute("y2", endPt[1].toFixed(1));

          const divM = Math.hypot(cvX - endPt[0], cvY - endPt[1]) / scale;
          ctx.status(`Yaw ω = ${fmt(omega, 2)} rad/s · 2.6 s divergence = ${fmt(divM, 1)} m`, divM > 3 ? "warn" : "good");
          addReadout(ctx, [
            ["Turn Rate ω", `${fmt(omega, 2)} rad/s`],
            ["CV vs CTRV Gap", `${fmt(divM, 1)} m`],
            ["Horizon", "2.6 s"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⤴ Left Turn", () => { omega = -0.55; ctx.sfx.pop(); render(); }),
          ctx.btn("➡ Straight", () => { omega = 0; ctx.sfx.pop(); render(); }),
          ctx.btn("⤵ Right Turn", () => { omega = 0.55; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 3.8 (Existing ttc-occlusion preserved!) · Occlusion & TTC Risk
    {
      id: "ttc-occlusion",
      tier: "hs",
      icon: "🚌",
      title: "Occlusion & TTC Risk",
      prompt: "A parked bus hides the crosswalk! Toggle Phantom Caution Field to see TTC braking save the pedestrian.",
      speech: {
        en: "A parked bus hides the crosswalk. Turn on phantom caution prediction to calculate time to collision and yield early.",
        fr: "Un bus masque le passage piéton. Active la prédiction de risque fantôme pour freiner avant l'impact.",
        zh: "停靠的公交车遮挡了人行横道视野，开启遮挡风险预测以提前计算碰撞时间并礼让行人。",
        yue: "停低嘅巴士遮住咗斑馬線視線，開咗遮擋風險預測就會提早計TTC並減速讓行人。",
      },
      biggerIdea: {
        summary: "When a tall bus blocks line-of-sight rays, a naive planner assumes empty space. Safe autonomy spawns a 'phantom pedestrian' at the shadow boundary and bounds speed via Time-to-Collision.",
        formula: "TTC = d_long / v_rel   (Trigger pre-braking if TTC_phantom < 2.2 s)",
        note: "Yielding near blind occlusions prevents unrecoverable last-millisecond stops.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Bus Occlusion Shadow Cone and Phantom Time-to-Collision");
        ctx.stage.append(svg);

        let cautionOn = true;
        let approachKmh = 48;
        let carX = 46;
        let childY = 76;
        let running = false;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 18, width: 612, height: 300, rx: 16, fill: "#334155" });
        ctx.shape(svg, "rect", { x: 14, y: 18, width: 612, height: 64, rx: 12, fill: "#94a3b8" });
        for (let y = 94; y < 306; y += 30) {
          ctx.shape(svg, "rect", { x: 472, y, width: 64, height: 16, rx: 3, fill: "#f8fafc" });
        }

        const shadowCone = ctx.shape(svg, "polygon", { fill: "rgba(15,23,42,0.72)", stroke: "#94a3b8", "stroke-dasharray": "5 4" });
        const phantomZone = ctx.shape(svg, "circle", { cx: 492, cy: 130, r: 34, fill: "rgba(250,204,21,0.3)", stroke: "#facc15", "stroke-width": 2.5, "stroke-dasharray": "4 4" });

        ctx.shape(svg, "rect", { x: 279, y: 88, width: 180, height: 62, rx: 10, fill: "#eab308", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 369, y: 124, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#111" }, "🚌 BUS (Blocks View)");

        const childIcon = ctx.shape(svg, "text", { x: 492, y: 76, "text-anchor": "middle", "font-size": 30 }, "🚶");
        const carBox = ctx.shape(svg, "rect", { x: 46, y: 196, width: 92, height: 48, rx: 12, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });

        ctx.shape(svg, "rect", { x: 150, y: 346, width: 340, height: 12, rx: 6, fill: "#cbd5e1" });
        const spdTxt = ctx.shape(svg, "text", { x: 320, y: 336, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Approach Speed: 48 km/h");
        const spdHandle = ctx.handle(svg, 0, 0, {
          color: "var(--sky)",
          r: 13,
          hitR: 25,
          onDrag: {
            onMove(x) {
              approachKmh = Math.round(clamp(20 + ((x - 150) / 340) * 45, 20, 65));
              render();
            },
          },
        });

        let curV = approachKmh;
        function reset() {
          carX = 46;
          childY = 76;
          curV = approachKmh;
          running = false;
        }

        function step() {
          if (running) {
            const distToCross = 466 - (carX + 92);
            if (carX > 210 && childY < 224) childY += 1.9;
            const childVisible = childY > 148;
            if (cautionOn && distToCross < 220) {
              curV = Math.max(0, curV - 1.15);
            } else if (childVisible && distToCross > 0) {
              curV = Math.max(0, curV - 1.35);
            }
            carX += curV * 0.065;
            if (carX + 92 >= 474 && childY > 180) {
              running = false;
              ctx.sfx.boing();
            } else if (curV <= 0.5 && distToCross > 10) {
              running = false;
              ctx.sfx.chime();
            }
            render();
          }
          rafId = requestAnimationFrame(step);
        }
        rafId = requestAnimationFrame(step);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          moveHandle(spdHandle, 150 + ((approachKmh - 20) / 45) * 340, 352);
          carBox.setAttribute("x", carX.toFixed(1));
          childIcon.setAttribute("y", childY.toFixed(1));

          const sx = carX + 82, sy = 216;
          const p1x = 626, p1y = clamp(sy + ((88 - sy) / Math.max(20, 279 - sx)) * (626 - sx), 18, 280);
          const p2x = 626, p2y = clamp(sy + ((150 - sy) / Math.max(20, 459 - sx)) * (626 - sx), 18, 280);
          shadowCone.setAttribute("points", `279,88 ${p1x},${p1y.toFixed(1)} ${p2x},${p2y.toFixed(1)} 459,150`);
          phantomZone.setAttribute("opacity", cautionOn ? "1" : "0");

          const distM = Math.max(0.1, (472 - (carX + 92)) / 18);
          const vMs = Math.max(0.1, curV / 3.6);
          const ttc = curV < 1 ? "∞ (Stopped)" : `${(distM / vMs).toFixed(2)} s`;
          spdTxt.textContent = `Approach: ${approachKmh} km/h · Live: ${Math.round(curV)} km/h`;

          const nearMiss = carX + 92 >= 472 && childY > 175;
          if (nearMiss) {
            ctx.status("Near-miss! Caution Field ON gives early TTC braking!", "danger");
          } else if (curV < 1 && !running) {
            ctx.status("Pre-braked smoothly for occluded crosswalk!", "good");
          } else {
            ctx.status(`TTC to crosswalk: ${ttc} · Caution ${cautionOn ? "ON" : "OFF"}`);
          }

          addReadout(ctx, [
            ["Caution Field", cautionOn ? "ON (Phantom)" : "OFF (LOS only)"],
            ["Time-to-Collision", ttc],
            ["Ego Speed", `${Math.round(curV)} km/h`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Run Scenario", () => { reset(); running = true; ctx.sfx.pop(); render(); }, { primary: true }),
          ctx.btn("🛡️ Caution Field", () => { cautionOn = !cautionOn; ctx.sfx.pop(); render(); }),
          ctx.btn("↺ Reset", () => { reset(); ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },
  ];

  S.registerUnit("self_driving", "u3-geometry-planning", chapters);
})();
