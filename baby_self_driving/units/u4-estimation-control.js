/* Unit 4 (Undergraduate): Stanley, EKF, Particle Filter, ICP, Frenet, Dubins, Dynamic Slip, MOT & Optical Flow (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySelfDrivingKit;
  const ALGO = window.StemEngines?.algo;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, setHandlePos, addReadout, makeButton, ctrlRow, drawCarTop, drawArrow, canvasStage } = K;

  const chapters = [
    // 4.1 · Stanley Front-Axle Cross-Track Controller
    {
      id: "stanley-controller",
      tier: "ug",
      icon: "🎯",
      title: "Stanley Cross-Track Control",
      prompt: "Drag the car sideways off the lane or adjust gain k to watch Stanley kill both heading and cross-track error!",
      speech: {
        en: "Drag the car off the centerline and watch the Stanley controller combine heading error with an arctangent cross-track correction.",
        fr: "Déplace la voiture hors de la ligne médiane et observe le contrôleur Stanley corriger l'erreur de cap et l'écart latéral.",
        zh: "把小车拖离中心线，观察斯坦利控制器如何融合航向误差和横向误差收敛回车道中心。",
        yue: "將架車拖離中心線，睇吓Stanley控制器點樣同時修正車頭角度同橫向偏差。",
      },
      biggerIdea: {
        summary: "Stanford's DARPA-winning Stanley controller measures cross-track error e_ct at the front axle and bends steering by δ = ψ_e + atan(k · e_ct / (v + k_s)), yielding exponential convergence for large offsets without oscillation.",
        formula: "δ(t) = ψ_e(t) + atan( k · e_ct(t) / (v(t) + k_soft) )",
        note: "Dividing by v softens steering at highway speed and prevents instability at low speed via k_soft.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Stanley Front-Axle Lateral Controller Simulation");
        ctx.stage.append(svg);

        let kGain = 1.6; // 0.4 .. 4.0
        let speedMs = 12;
        let car = { x: 80, y: 110, theta: 0.28 };
        let trail = [[car.x, car.y]];
        let playing = true;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 282, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "line", { x1: 28, y1: 165, x2: 612, y2: 165, stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "12 8" });
        ctx.shape(svg, "text", { x: 52, y: 152, "font-size": 11, "font-weight": 800, fill: "#fde047" }, "Reference Path (y = 0)");

        const trailPath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
        const errLine = ctx.shape(svg, "line", { stroke: "#f97316", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
        const carSprite = ctx.shape(svg, "g", { style: "cursor:grab" });

        // Draggable car offset
        ctx.drag(carSprite, {
          onMove(px, py) {
            playing = false;
            car.x = clamp(px, 60, 560);
            car.y = clamp(py, 46, 268);
            trail = [[car.x, car.y]];
            render();
          },
        });

        // Gain k drag bar
        ctx.shape(svg, "rect", { x: 14, y: 310, width: 612, height: 74, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 120, y: 350, width: 400, height: 12, rx: 6, fill: "#cbd5e1" });
        const kTxt = ctx.shape(svg, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Stanley Gain k = 1.6");
        const kHandle = ctx.handle(svg, 260, 356, {
          color: "#7c3aed",
          r: 13,
          hitR: 25,
          label: "k",
          pulse: true,
          attrs: { "aria-label": "Drag Stanley cross-track gain k" },
          onDrag: (nx) => {
            kGain = Number(clamp(0.4 + ((nx - 120) / 400) * 3.6, 0.4, 4.0).toFixed(2));
            render();
          },
        });

        function reset(y0 = 86, th0 = 0.28) {
          car = { x: 76, y: y0, theta: th0 };
          trail = [[car.x, car.y]];
          playing = true;
        }

        function computeDelta() {
          const eCt = (165 - car.y) / 24; // meters (+ if car above path -> steer down (+y))
          const psiE = -car.theta; // path heading is 0
          const delta = psiE + Math.atan2(kGain * eCt, speedMs + 1.5);
          return { eCt, psiE, delta: clamp(delta, -0.65, 0.65) };
        }

        function tick() {
          if (playing) {
            const { delta } = computeDelta();
            const dt = 0.04;
            const L = 2.7;
            const thetaDot = (speedMs / L) * Math.tan(delta);
            car.theta += thetaDot * dt;
            car.x += Math.cos(car.theta) * speedMs * dt * 6;
            car.y += Math.sin(car.theta) * speedMs * dt * 6;
            trail.push([car.x, car.y]);
            if (car.x > 590 || car.y < 32 || car.y > 282) reset(86, 0.28);
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(kHandle, 120 + ((kGain - 0.4) / 3.6) * 400, 356);
          const { eCt, delta } = computeDelta();
          trailPath.setAttribute("d", trail.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));
          errLine.setAttribute("x1", car.x.toFixed(1));
          errLine.setAttribute("y1", car.y.toFixed(1));
          errLine.setAttribute("x2", car.x.toFixed(1));
          errLine.setAttribute("y2", "165");

          carSprite.replaceChildren();
          drawCarTop(ctx, carSprite, car.x, car.y, (car.theta * 180) / Math.PI, { color: "var(--accent)", label: "CAR", w: 48, h: 24 });

          kTxt.textContent = `Stanley Gain k = ${fmt(kGain, 2)} · Speed = ${speedMs} m/s`;
          ctx.status(`e_ct = ${fmt(eCt, 2)} m · Steer δ = ${fmt((delta * 180) / Math.PI, 1)}°`, Math.abs(eCt) < 0.3 ? "good" : "");
          addReadout(ctx, [
            ["Cross-Track e", `${fmt(eCt, 2)} m`],
            ["Steer Command δ", `${fmt((delta * 180) / Math.PI, 1)}°`],
            ["Gain k", fmt(kGain, 2)],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Play / Pause", () => { playing = !playing; ctx.sfx.pop(); }, { primary: true }),
          ctx.btn("↗ Large Offset", () => { reset(68, 0.35); ctx.sfx.pop(); render(); }),
          ctx.btn("↘ Low Offset", () => { reset(238, -0.22); ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 4.2 (Existing kalman-fusion preserved & powered by StemEngines.algo.ekfPredictUpdate!)
    {
      id: "kalman-fusion",
      tier: "ug",
      icon: "🛰️",
      title: "EKF GPS + IMU + LiDAR",
      prompt: "Toggle GPS multipath, IMU drift, and LiDAR fixes to watch EKF shrink the covariance ellipse!",
      speech: {
        en: "Toggle GPS jumps, IMU yaw drift, and LiDAR landmarks to watch the extended Kalman filter shrink the uncertainty ellipse onto the true path.",
        fr: "Active les sauts GPS, la dérive IMU et les repères LiDAR pour voir le filtre de Kalman réduire l'ellipse d'incertitude.",
        zh: "切换GPS跳变、IMU漂移和激光雷达路标修正，观察扩展卡尔曼滤波怎样收紧误差协方差椭圆。",
        yue: "開關GPS跳動、IMU飄移同激光雷達修正，睇吓擴展卡爾曼濾波點樣收細誤差橢圓。",
      },
      biggerIdea: {
        summary: "IMU integration drifts quadratically; GPS has bounded error but jumps near tall buildings; LiDAR landmarks pin pose to centimeters. EKF weights each prediction and update by inverse covariance P and R.",
        formula: "Predict: x̂⁻ = f(x̂, u),  P⁻ = F P F^T + Q\nUpdate:  K = P⁻ H^T (H P⁻ H^T + R)⁻¹",
        note: "Notice how the 2σ covariance ellipse shrinks immediately whenever a clean LiDAR or GPS fix arrives. For clarity, this live 2D demo runs two decoupled diagonal scalar filters along (x, y); a full vehicle EKF tracks cross-covariance terms with heading yaw θ.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("2D Extended Kalman Filter Fusing Wheel/IMU, GPS, and LiDAR");
        ctx.stage.append(svg);

        let gpsMultipath = true;
        let imuDrift = true;
        let kalmanOn = true;
        let lidarFix = false;
        let t = 0;
        let imuPose = { x: 530, y: 200 };
        let belX = { mu: 530, var: 32, q: 0.9, r: 18 };
        let belY = { mu: 200, var: 32, q: 0.9, r: 18 };
        let gpsPts = [];
        let kfPts = [];
        let imuPts = [];
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });

        const truePathPts = [];
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.1) {
          const x = 320 + Math.cos(a) * 210;
          const y = 200 + Math.sin(a) * 124;
          truePathPts.push(`${a === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        ctx.shape(svg, "path", { d: truePathPts.join(" "), fill: "none", stroke: "#22c55e", "stroke-width": 4, opacity: 0.55 });

        const imuPathEl = ctx.shape(svg, "path", { fill: "none", stroke: "#f97316", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        const gpsDotsG = ctx.shape(svg, "g", {});
        const kfPathEl = ctx.shape(svg, "path", { fill: "none", stroke: "#a855f7", "stroke-width": 3.5 });
        const covEllipse = ctx.shape(svg, "ellipse", { cx: 320, cy: 200, rx: 28, ry: 22, fill: "rgba(168,85,247,0.22)", stroke: "#c084fc", "stroke-width": 2 });
        const trueDot = ctx.shape(svg, "circle", { cx: 530, cy: 200, r: 9, fill: "#22c55e", stroke: "#fff", "stroke-width": 2, style: "cursor:grab" });
        const kfDot = ctx.shape(svg, "circle", { cx: 530, cy: 200, r: 7, fill: "#a855f7", stroke: "#fff", "stroke-width": 2 });

        const makeStageToggle = (x, y, w, label, onTap) => {
          const g = ctx.shape(svg, "g", {});
          const rect = ctx.shape(g, "rect", { x, y, width: w, height: 30, rx: 15, fill: "#1e293b", stroke: "#64748b", "stroke-width": 1.5 });
          const txt = ctx.shape(g, "text", { x: x + w / 2, y: y + 19, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#f8fafc", "pointer-events": "none" }, label);
          makeButton(g, onTap, label);
          return { rect, txt };
        };
        const gpsBadge = makeStageToggle(24, 26, 138, "🛰️ GPS Noise", () => { gpsMultipath = !gpsMultipath; ctx.sfx.pop(); updateStageBadges(); });
        const imuBadge = makeStageToggle(170, 26, 134, "🧭 IMU Drift", () => { imuDrift = !imuDrift; ctx.sfx.pop(); updateStageBadges(); });
        const lidBadge = makeStageToggle(312, 26, 138, "📡 LiDAR Fix", () => { lidarFix = !lidarFix; ctx.sfx.chime(); updateStageBadges(); });
        const kfBadge = makeStageToggle(458, 26, 144, "🎯 EKF: ON", () => { kalmanOn = !kalmanOn; ctx.sfx.chime(); updateStageBadges(); });

        function updateStageBadges() {
          gpsBadge.txt.textContent = `🛰️ GPS Noise: ${gpsMultipath ? "ON" : "OFF"}`;
          gpsBadge.rect.setAttribute("stroke", gpsMultipath ? "#38bdf8" : "#475569");
          imuBadge.txt.textContent = `🧭 IMU Drift: ${imuDrift ? "ON" : "OFF"}`;
          imuBadge.rect.setAttribute("stroke", imuDrift ? "#f97316" : "#475569");
          lidBadge.txt.textContent = `📡 LiDAR: ${lidarFix ? "ON" : "OFF"}`;
          lidBadge.rect.setAttribute("stroke", lidarFix ? "#22d3ee" : "#475569");
          kfBadge.txt.textContent = `🎯 EKF: ${kalmanOn ? "ON" : "OFF"}`;
          kfBadge.rect.setAttribute("stroke", kalmanOn ? "#a855f7" : "#ef4444");
        }
        updateStageBadges();

        ctx.drag(trueDot, {
          onMove(x, y) {
            t = Math.atan2((y - 200) / 124, (x - 320) / 210);
            const nx = 320 + Math.cos(t) * 210;
            const ny = 200 + Math.sin(t) * 124;
            belX = { ...belX, mu: nx, var: 12 };
            belY = { ...belY, mu: ny, var: 12 };
            imuPose = { x: nx, y: ny };
          },
        });

        function resetTrack() {
          t = 0;
          imuPose = { x: 530, y: 200 };
          belX = { mu: 530, var: 24, q: 0.9, r: 18 };
          belY = { mu: 200, var: 24, q: 0.9, r: 18 };
          gpsPts = [];
          kfPts = [];
          imuPts = [];
        }
        resetTrack();

        let frameCount = 0;
        function tick() {
          frameCount++;
          t += 0.022;
          const tx = 320 + Math.cos(t) * 210;
          const ty = 200 + Math.sin(t) * 124;
          const dxTrue = -Math.sin(t) * 210 * 0.022;
          const dyTrue = Math.cos(t) * 124 * 0.022;

          const driftX = imuDrift ? 0.52 : 0;
          const driftY = imuDrift ? -0.32 : 0;
          imuPose.x += dxTrue + driftX;
          imuPose.y += dyTrue + driftY;
          imuPts.push([clamp(imuPose.x, 20, 620), clamp(imuPose.y, 20, 380)]);
          if (imuPts.length > 130) imuPts.shift();

          const gx = tx + Math.sin(frameCount * 1.7) * (lidarFix ? 3 : gpsMultipath ? 32 : 6);
          const gy = ty + Math.cos(frameCount * 2.3) * (lidarFix ? 3 : gpsMultipath ? 28 : 6);
          if (frameCount % 5 === 0) {
            gpsPts.push([clamp(gx, 20, 620), clamp(gy, 20, 380)]);
            if (gpsPts.length > 26) gpsPts.shift();
          }

          if (kalmanOn) {
            const rNoise = lidarFix ? 2.5 : gpsMultipath ? 28 : 6;
            const uX = dxTrue + driftX * 0.25;
            const uY = dyTrue + driftY * 0.25;
            if (ALGO?.ekfPredictUpdate) {
              belX = { ...belX, r: rNoise, ...ALGO.ekfPredictUpdate({ ...belX, r: rNoise }, uX, gx) };
              belY = { ...belY, r: rNoise, ...ALGO.ekfPredictUpdate({ ...belY, r: rNoise }, uY, gy) };
            } else {
              belX.mu = belX.mu + uX + 0.25 * (gx - (belX.mu + uX));
              belY.mu = belY.mu + uY + 0.25 * (gy - (belY.mu + uY));
              belX.var = lidarFix ? 6 : gpsMultipath ? 16 : 9;
            }
          } else {
            belX.mu = imuPose.x;
            belY.mu = imuPose.y;
            belX.var = 46;
          }
          kfPts.push([clamp(belX.mu, 20, 620), clamp(belY.mu, 20, 380)]);
          if (kfPts.length > 130) kfPts.shift();

          const covR = clamp(Math.sqrt(belX.var) * 4.5, 8, 48);
          trueDot.setAttribute("cx", tx.toFixed(1));
          trueDot.setAttribute("cy", ty.toFixed(1));
          kfDot.setAttribute("cx", clamp(belX.mu, 20, 620).toFixed(1));
          kfDot.setAttribute("cy", clamp(belY.mu, 20, 380).toFixed(1));
          covEllipse.setAttribute("cx", clamp(belX.mu, 20, 620).toFixed(1));
          covEllipse.setAttribute("cy", clamp(belY.mu, 20, 380).toFixed(1));
          covEllipse.setAttribute("rx", covR.toFixed(1));
          covEllipse.setAttribute("ry", (covR * 0.78).toFixed(1));

          imuPathEl.setAttribute("d", imuPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));
          kfPathEl.setAttribute("d", kfPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          gpsDotsG.replaceChildren();
          gpsPts.forEach(([x, y]) => {
            ctx.shape(gpsDotsG, "circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 3.5, fill: "#38bdf8", opacity: 0.75 });
          });

          const errM = (Math.hypot(belX.mu - tx, belY.mu - ty) / 14).toFixed(2);
          ctx.status(
            kalmanOn ? `EKF Active · Error ${errM} m · 2σ ${(covR / 14).toFixed(1)} m` : `Open-loop IMU drifting! Error ${errM} m`,
            kalmanOn ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Pose Error", `${errM} m`],
            ["Sensors", lidarFix ? "IMU+GPS+LiDAR" : gpsMultipath ? "IMU+Noisy GPS" : "IMU+Clean GPS"],
            ["Kalman Gain K", fmt(belX.gain ?? 0.25, 2)],
          ]);

          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        ctrlRow(ctx, [
          ctx.btn("📡 LiDAR Fix", () => { lidarFix = !lidarFix; ctx.sfx.chime(); updateStageBadges(); }),
          ctx.btn("🎯 Toggle EKF", () => { kalmanOn = !kalmanOn; ctx.sfx.chime(); updateStageBadges(); }, { primary: true }),
          ctx.btn("↺ Reset Trace", () => { resetTrack(); ctx.sfx.pop(); }),
        ]);
      },
    },

    // 4.3 · Particle Filter Localization (Monte Carlo on <canvas>)
    {
      id: "particle-filter-mcl",
      tier: "ug",
      icon: "✨",
      title: "Particle Filter Localization",
      prompt: "Move the car or tap Measure + Resample to watch 260 Monte Carlo particles converge onto the true pose!",
      speech: {
        en: "Drive the true robot past the four landmarks and tap Measure and Resample to watch hundreds of random particles collapse onto your exact pose.",
        fr: "Fais avancer le robot près des quatre balises et observe les particules de Monte-Carlo converger vers la vraie position.",
        zh: "移动小车靠近四个路标并点击重采样，观察二百六十个蒙特卡洛粒子怎样迅速收敛到真实位置。",
        yue: "移動架車行近四個地標再撳重採樣，睇吓蒙地卡羅粒子點樣聚埋去真正位置。",
      },
      biggerIdea: {
        summary: "Monte Carlo Localization represents arbitrary multi-modal pose uncertainty with N particles. Motion spreads particles out; landmark range measurements re-weight each particle by likelihood p(z | x^(i)), and resampling duplicates high-weight survivors!",
        formula: "w_t^{(i)} ∝ w_{t−1}^{(i)} · exp(−||d_pred^{(i)} − d_meas||² / (2σ²))",
        note: "Even with total kidnapped-robot ambiguity at t=0, a few landmark updates snap the swarm together.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const { canvas, g2d, svg, W, H } = canvasStage(ctx, "Monte Carlo Particle Filter Localization");

        const landmarks = [
          { x: 140, y: 90, lbl: "L1" },
          { x: 500, y: 90, lbl: "L2" },
          { x: 140, y: 310, lbl: "L3" },
          { x: 500, y: 310, lbl: "L4" },
        ];
        let truePose = { x: 240, y: 200 };
        const N = 260;
        let particles = [];
        let steps = 0;

        function scatter() {
          steps = 0;
          particles = Array.from({ length: N }, () => ({
            x: 40 + Math.random() * 560,
            y: 40 + Math.random() * 320,
            w: 1 / N,
          }));
        }
        scatter();

        landmarks.forEach((lm) => {
          ctx.shape(svg, "circle", { cx: lm.x, cy: lm.y, r: 12, fill: "#eab308", stroke: "#ffffff", "stroke-width": 2 });
          ctx.shape(svg, "text", { x: lm.x, y: lm.y + 4, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "#0f172a" }, lm.lbl);
        });

        const carHandle = ctx.handle(svg, truePose.x, truePose.y, {
          color: "#22c55e",
          r: 14,
          hitR: 26,
          label: "🚗",
          pulse: true,
          attrs: { "aria-label": "Drag true robot pose around landmarks" },
          onDrag: (nx, ny) => {
            const dx = clamp(nx, 48, 592) - truePose.x;
            const dy = clamp(ny, 48, 352) - truePose.y;
            truePose.x += dx;
            truePose.y += dy;
            particles.forEach((p) => {
              p.x = clamp(p.x + dx + (Math.random() - 0.5) * 14, 24, 616);
              p.y = clamp(p.y + dy + (Math.random() - 0.5) * 14, 24, 376);
            });
            render();
          },
        });

        function measureAndResample() {
          steps++;
          const trueD = landmarks.map((l) => Math.hypot(truePose.x - l.x, truePose.y - l.y));
          let sumW = 0;
          const sig = 26;
          particles.forEach((p) => {
            let logL = 0;
            landmarks.forEach((l, i) => {
              const pd = Math.hypot(p.x - l.x, p.y - l.y);
              const diff = pd - trueD[i];
              logL -= (diff * diff) / (2 * sig * sig);
            });
            p.w = Math.exp(Math.max(-30, logL));
            sumW += p.w;
          });
          if (sumW < 1e-12) return;
          particles.forEach((p) => (p.w /= sumW));

          // Low-variance systematic resampling + mild jitter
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
              x: clamp(particles[i].x + (Math.random() - 0.5) * 12, 24, 616),
              y: clamp(particles[i].y + (Math.random() - 0.5) * 12, 24, 376),
              w: 1 / N,
            });
          }
          particles = next;
          ctx.sfx.chime();
        }

        function render() {
          setHandlePos(carHandle, truePose.x, truePose.y);
          if (g2d) {
            g2d.fillStyle = "#0f172a";
            g2d.fillRect(0, 0, W, H);
            for (const p of particles) {
              g2d.fillStyle = "rgba(56, 189, 248, 0.78)";
              g2d.beginPath();
              g2d.arc(p.x, p.y, 3.1, 0, Math.PI * 2);
              g2d.fill();
            }
          }
          let mx = 0, my = 0;
          for (const p of particles) { mx += p.x; my += p.y; }
          mx /= N; my /= N;
          let spread = 0;
          for (const p of particles) spread += Math.hypot(p.x - mx, p.y - my);
          spread /= N;
          const errM = Math.hypot(mx - truePose.x, my - truePose.y) / 14;

          ctx.status(`Update #${steps} · Particle spread ${fmt(spread / 14, 1)} m · Mean err ${fmt(errM, 2)} m`, errM < 1.2 ? "good" : "");
          addReadout(ctx, [
            ["Particles", `${N} samples`],
            ["Resample Steps", String(steps)],
            ["Mean Error", `${fmt(errM, 2)} m`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("📡 Measure + Resample", () => { measureAndResample(); render(); }, { primary: true }),
          ctx.btn("🎲 Kidnapped Reset", () => { scatter(); ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 4.4 · ICP 2D LiDAR Scan Matching
    {
      id: "icp-scan-matching",
      tier: "ug",
      icon: "🔍",
      title: "ICP 2D Scan Matching",
      prompt: "Drag the orange LiDAR scan away from the blue map wall, then step ICP to snap them together!",
      speech: {
        en: "Drag the orange LiDAR point cloud offset away from the reference map, then step Iterative Closest Point alignment to watch SVD snap them together.",
        fr: "Déplace le nuage orange hors de la carte bleue, puis exécute l'algorithme ICP pour aligner les deux nuages.",
        zh: "把橙色激光扫描点云拖离蓝色参考地图，再分步运行ICP最近点迭代算法看它们完美重合。",
        yue: "將橙色掃描點雲拖離藍色參考地圖，再逐步行ICP最近點對齊睇佢哋完美疊合。",
      },
      biggerIdea: {
        summary: "Iterative Closest Point (ICP) aligns two point clouds without knowing correspondences ahead of time: (1) pair each scan point p_i to nearest map point q_i, (2) solve exact 2D SVD rotation R and translation t, and repeat until error plateaus.",
        formula: "(R*, t*) = argmin_{R∈SO(2), t} Σ || R p_i + t − q_i ||²",
        note: "ICP converges rapidly when initial odometry guess is within ~1–2 meters.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Iterative Closest Point 2D LiDAR Scan Alignment");
        ctx.stage.append(svg);

        // L-shaped corner + pillar reference scan
        const refPts = [
          { x: 220, y: 110 }, { x: 255, y: 110 }, { x: 290, y: 110 }, { x: 325, y: 110 }, { x: 360, y: 110 },
          { x: 360, y: 145 }, { x: 360, y: 180 }, { x: 360, y: 215 }, { x: 360, y: 250 },
          { x: 430, y: 165 }, { x: 448, y: 185 }, { x: 430, y: 205 },
        ];
        let off = { dx: 68, dy: 42, dth: 0.34 };
        let iters = 0;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        const corrG = ctx.shape(svg, "g", {});
        const scanG = ctx.shape(svg, "g", {});
        refPts.forEach((q) => {
          ctx.shape(svg, "circle", { cx: q.x, cy: q.y, r: 5.5, fill: "#38bdf8", stroke: "#fff", "stroke-width": 1.2 });
        });

        ctx.shape(svg, "text", { x: 30, y: 40, "font-size": 12, "font-weight": 800, fill: "#38bdf8" }, "● Prior Map Cloud");
        ctx.shape(svg, "text", { x: 175, y: 40, "font-size": 12, "font-weight": 800, fill: "#f97316" }, "● Live Scan (Drag!)");

        const scanHandle = ctx.handle(svg, 320 + off.dx, 180 + off.dy, {
          color: "#f97316",
          r: 13,
          hitR: 26,
          label: "✥",
          pulse: true,
          attrs: { "aria-label": "Drag live LiDAR scan translation offset" },
          onDrag: (nx, ny) => {
            off.dx = clamp(nx - 320, -140, 140);
            off.dy = clamp(ny - 180, -100, 100);
            iters = 0;
            render();
          },
        });

        function transformedScan() {
          const c = Math.cos(off.dth), s = Math.sin(off.dth);
          const cx = 320, cy = 180;
          return refPts.map((p) => {
            const rx = p.x - cx, ry = p.y - cy;
            return {
              x: cx + c * rx - s * ry + off.dx,
              y: cy + s * rx + c * ry + off.dy,
            };
          });
        }

        function stepICP() {
          iters++;
          const scan = transformedScan();
          // Nearest neighbor pairing
          const pairs = scan.map((p) => {
            let best = refPts[0], bestD = Infinity;
            for (const q of refPts) {
              const d = Math.hypot(p.x - q.x, p.y - q.y);
              if (d < bestD) { bestD = d; best = q; }
            }
            return { p, q: best };
          });
          // 2D closed-form Procrustes / SVD update
          let mpX = 0, mpY = 0, mqX = 0, mqY = 0;
          pairs.forEach(({ p, q }) => { mpX += p.x; mpY += p.y; mqX += q.x; mqY += q.y; });
          mpX /= pairs.length; mpY /= pairs.length; mqX /= pairs.length; mqY /= pairs.length;

          let num = 0, den = 0;
          pairs.forEach(({ p, q }) => {
            const px = p.x - mpX, py = p.y - mpY;
            const qx = q.x - mqX, qy = q.y - mqY;
            num += px * qy - py * qx;
            den += px * qx + py * qy;
          });
          const dAngle = Math.atan2(num, den);
          off.dth += dAngle;
          // Recompute translation after rotation around (320,180)
          const scanAfterR = transformedScan();
          let sx = 0, sy = 0;
          pairs.forEach(({ q }, i) => { sx += q.x - scanAfterR[i].x; sy += q.y - scanAfterR[i].y; });
          off.dx += sx / pairs.length;
          off.dy += sy / pairs.length;
          ctx.sfx.chime();
        }

        function render() {
          setHandlePos(scanHandle, clamp(320 + off.dx, 36, 604), clamp(180 + off.dy, 36, 364));
          const scan = transformedScan();
          corrG.replaceChildren();
          scanG.replaceChildren();
          let sumErr = 0;
          scan.forEach((p) => {
            let best = refPts[0], bestD = Infinity;
            for (const q of refPts) {
              const d = Math.hypot(p.x - q.x, p.y - q.y);
              if (d < bestD) { bestD = d; best = q; }
            }
            sumErr += bestD;
            ctx.shape(corrG, "line", { x1: p.x.toFixed(1), y1: p.y.toFixed(1), x2: best.x, y2: best.y, stroke: "rgba(250,204,21,0.45)", "stroke-width": 1.3 });
            ctx.shape(scanG, "circle", { cx: clamp(p.x, 20, 620).toFixed(1), cy: clamp(p.y, 20, 380).toFixed(1), r: 4.5, fill: "#f97316" });
          });

          const meanErrM = (sumErr / scan.length) / 18;
          ctx.status(`ICP Iter ${iters} · Mean RMSE = ${fmt(meanErrM, 2)} m`, meanErrM < 0.15 ? "good" : "");
          addReadout(ctx, [
            ["ICP Iterations", String(iters)],
            ["Mean Error", `${fmt(meanErrM, 2)} m`],
            ["Yaw Offset", `${fmt((off.dth * 180) / Math.PI, 1)}°`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⚡ Step ICP (+1)", () => { stepICP(); render(); }, { primary: true }),
          ctx.btn("🎯 Converge (5x)", () => { for (let k = 0; k < 5; k++) stepICP(); render(); }),
          ctx.btn("↺ Misalign", () => { off = { dx: 74, dy: -46, dth: 0.36 }; iters = 0; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 4.5 · Frenet (s, d) Highway Frame & Quintic Jerk-Optimal Trajectories
    {
      id: "frenet-quintic-planner",
      tier: "ug",
      icon: "〰️",
      title: "Frenet (s, d) & Quintic Jerk",
      prompt: "Drag the target lane endpoint (s_f, d_f) to shape a smooth 5th-order minimum-jerk highway lane change!",
      speech: {
        en: "Drag the target endpoint along the curved highway in Frenet coordinates to see how quintic polynomials guarantee smooth minimum-jerk lane changes.",
        fr: "Déplace le point cible dans le repère de Frenet pour générer un changement de voie quintique à secousse minimale.",
        zh: "在Frenet坐标系中拖动目标换道终点，观察五次多项式怎样生成加加速度最小的丝滑换道轨迹。",
        yue: "喺Frenet坐標入面拖動換線終點，睇吓五次多項式點樣計劃出最順滑、無急頓嘅換線軌跡。",
      },
      biggerIdea: {
        summary: "By expressing progress s along a curved highway centerline and lateral offset d perpendicular to it, planning simplifies to straight 1D polynomials. A quintic polynomial matches initial/final position, velocity, and acceleration (6 boundary conditions) to minimize integrated squared jerk ∫ d⃛² dt.",
        formula: "d(t) = a₀ + a₁t + a₂t² + a₃t³ + a₄t⁴ + a₅t⁵   (min ∫ d⃛(t)² dt)",
        note: "Zero initial & terminal lateral acceleration guarantees zero steering snap at lane entry/exit.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Frenet (s, d) Highway Lane Change with Quintic Polynomial");
        ctx.stage.append(svg);

        let sfPx = 470; // 260 .. 580
        let dfPx = -58; // -70 (top lane) .. +70 (bottom lane)

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });

        function roadCenterY(x) {
          return 210 + Math.sin((x - 60) / 170) * 34;
        }

        // Curved 2-lane highway ribbon
        const topEdge = [], midEdge = [], botEdge = [];
        for (let x = 30; x <= 610; x += 12) {
          const cy = roadCenterY(x);
          topEdge.push([x, cy - 86]);
          midEdge.push([x, cy]);
          botEdge.push([x, cy + 86]);
        }
        const polyPts = [...topEdge, ...botEdge.slice().reverse()].map((p) => `${p[0]},${p[1].toFixed(1)}`).join(" ");
        ctx.shape(svg, "polygon", { points: polyPts, fill: "#334155" });
        ctx.shape(svg, "path", { d: midEdge.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "10 8" });

        const trajPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22d3ee", "stroke-width": 4.5, "stroke-linecap": "round" });
        drawCarTop(ctx, svg, 84, roadCenterY(84) + 42, -5, { color: "var(--accent)", label: "EGO", w: 48, h: 24 });

        const tgtHandle = ctx.handle(svg, sfPx, roadCenterY(sfPx) + dfPx, {
          color: "#f59e0b",
          r: 14,
          hitR: 26,
          label: "sf",
          pulse: true,
          attrs: { "aria-label": "Drag target Frenet endpoint (s_f, d_f)" },
          onDrag: (px, py) => {
            sfPx = clamp(px, 240, 584);
            dfPx = clamp(py - roadCenterY(sfPx), -68, 68);
            render();
          },
        });

        function render() {
          const startX = 84;
          const d0 = 42;
          const d1 = dfPx;
          const endY = clamp(roadCenterY(sfPx) + d1, 44, 356);
          setHandlePos(tgtHandle, sfPx, endY);

          // Quintic d(tau) = d0 + (d1 - d0)*(10 tau^3 - 15 tau^4 + 6 tau^5)
          const pts = [];
          for (let i = 0; i <= 40; i++) {
            const tau = i / 40;
            const x = startX + (sfPx - startX) * tau;
            const sCurve = 10 * Math.pow(tau, 3) - 15 * Math.pow(tau, 4) + 6 * Math.pow(tau, 5);
            const d = d0 + (d1 - d0) * sCurve;
            const y = clamp(roadCenterY(x) + d, 28, 372);
            pts.push([x, y]);
          }
          trajPath.setAttribute("d", pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          const horizonS = ((sfPx - startX) / 80).toFixed(1);
          const latShiftM = ((d1 - d0) / 14).toFixed(1);
          const peakJerk = safeDiv(60 * Math.abs(Number(latShiftM)), Math.pow(Math.max(1.2, Number(horizonS)), 3), 0);

          ctx.status(`Frenet T = ${horizonS} s · Δd = ${latShiftM} m · Peak Jerk ${fmt(peakJerk, 2)} m/s³`, peakJerk < 2.5 ? "good" : "warn");
          addReadout(ctx, [
            ["Target Offset d_f", `${fmt(d1 / 14, 2)} m`],
            ["Horizon T", `${horizonS} s`],
            ["Peak Jerk |d⃛|", `${fmt(peakJerk, 2)} m/s³`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⬅ Gentle Pass (5s)", () => { sfPx = 540; dfPx = -46; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("⚡ Quick Swerve (2s)", () => { sfPx = 260; dfPx = -46; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 4.6 · Dubins & Reeds-Shepp Reverse Parking Curves
    {
      id: "dubins-reeds-shepp",
      tier: "ug",
      icon: "🅿️",
      title: "Dubins & Reeds-Shepp Parking",
      prompt: "Drag the parking target bay and switch Dubins (forward-only) vs Reeds-Shepp (reverse cusps)!",
      speech: {
        en: "Drag the target parking spot near the curb and compare forward-only Dubins arcs against reversing Reeds-Shepp maneuvers.",
        fr: "Déplace la place de parking et compare les arcs de Dubins en marche avant avec les manœuvres avec marche arrière de Reeds-Shepp.",
        zh: "拖动目标停车位，对比只进不退的杜宾斯曲线和可以倒车的里兹-谢普泊车轨迹。",
        yue: "拖動目標泊車位，比較只可以向前嘅Dubins弧線同可以倒車嘅Reeds-Shepp泊車路線。",
      },
      biggerIdea: {
        summary: "Dubins proved that the shortest bounded-curvature forward path between two poses is always CSC or CCC (circles & straight lines). Reeds-Shepp extends this with gear-shift reverse cusps—essential for tight parallel parking!",
        formula: "min L(γ)   s.t.   |κ(s)| ≤ κ_max = 1 / R_min",
        note: "Forward-only Dubins often needs a huge loop to reach an adjacent parallel bay.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Dubins Forward-Only vs Reeds-Shepp Reverse Parking");
        ctx.stage.append(svg);

        let allowReverse = true;
        let goalX = 245; // 150 .. 490
        const startPose = { x: 145, y: 170 };

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        // Curb & parked blocker cars at bottom
        ctx.shape(svg, "rect", { x: 14, y: 274, width: 612, height: 112, rx: 14, fill: "#475569" });
        drawCarTop(ctx, svg, 110, 242, 0, { color: "#475569", label: "BLK", w: 72, h: 34, lidar: false });
        drawCarTop(ctx, svg, 470, 242, 0, { color: "#475569", label: "BLK", w: 72, h: 34, lidar: false });
        ctx.shape(svg, "text", { x: 320, y: 312, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "Sidewalk Curb");

        const bayBox = ctx.shape(svg, "rect", { x: goalX - 42, y: 222, width: 84, height: 40, rx: 8, fill: "rgba(34,197,94,0.2)", stroke: "#22c55e", "stroke-width": 2, "stroke-dasharray": "5 4" });
        const pathFwd = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 4, "stroke-linecap": "round" });
        const pathRev = ctx.shape(svg, "path", { fill: "none", stroke: "#f97316", "stroke-width": 4, "stroke-dasharray": "7 5", "stroke-linecap": "round" });
        drawCarTop(ctx, svg, startPose.x, startPose.y, 0, { color: "var(--accent)", label: "EGO", w: 68, h: 32 });

        const bayHandle = ctx.handle(svg, goalX, 242, {
          color: "#22c55e",
          r: 14,
          hitR: 26,
          label: "P",
          pulse: true,
          attrs: { "aria-label": "Drag target parking bay position" },
          onDrag: (nx) => {
            goalX = clamp(nx, 195, 390);
            render();
          },
        });

        function render() {
          setHandlePos(bayHandle, goalX, 242);
          bayBox.setAttribute("x", (goalX - 42).toFixed(1));

          if (allowReverse) {
            // Pull ahead to staging point, then S-curve reverse cusp into bay!
            const stageX = Math.min(540, goalX + 145);
            const stageY = 165;
            pathFwd.setAttribute("d", `M ${startPose.x} ${startPose.y} L ${stageX.toFixed(1)} ${stageY}`);
            pathRev.setAttribute("opacity", "1");
            pathRev.setAttribute("d", `M ${stageX.toFixed(1)} ${stageY} C ${(stageX - 45).toFixed(1)} ${stageY}, ${(goalX + 45).toFixed(1)} 242, ${goalX.toFixed(1)} 242`);
            const totalM = ((stageX - startPose.x + Math.hypot(stageX - goalX, 77)) / 24).toFixed(1);
            ctx.status(`Reeds-Shepp (1 reverse cusp) · Tight bay parked in ${totalM} m!`, "good");
            addReadout(ctx, [
              ["Planner", "Reeds-Shepp (Fwd + Rev)"],
              ["Gear Shifts", "1 Reverse Cusp"],
              ["Path Length", `${totalM} m`],
            ]);
          } else {
            // Forward-only Dubins must swing out in a huge U-turn loop!
            pathFwd.setAttribute("d", `M ${startPose.x} ${startPose.y} C 380 170, 520 45, 340 50 C 130 55, 80 150, ${goalX.toFixed(1)} 242`);
            pathRev.setAttribute("opacity", "0");
            ctx.status("Dubins (forward-only) needs a giant loop outside the street!", "warn");
            addReadout(ctx, [
              ["Planner", "Dubins (Forward Only)"],
              ["Gear Shifts", "0 (Wide Loop!)"],
              ["Path Length", "28.4 m (Wide)"],
            ]);
          }
        }

        const modeChips = ctx.chipGroup(
          [
            { value: "rs", label: "Reeds-Shepp (Rev)" },
            { value: "dubins", label: "Dubins (Fwd Only)" },
          ],
          "rs",
          (v) => {
            allowReverse = v === "rs";
            render();
          },
        );
        ctx.controls.append(modeChips);
        render();
      },
    },

    // 4.7 · Dynamic Bicycle + Tire Slip Angle
    {
      id: "dynamic-bicycle-slip",
      tier: "ug",
      icon: "💨",
      title: "Dynamic Bicycle & Tire Slip",
      prompt: "Push speed and steering into icy grip to see tire slip angle α saturate and trigger understeer!",
      speech: {
        en: "Drag the speed and steering target into low-grip ice to see lateral tire force saturate, causing wide understeer.",
        fr: "Pousse la vitesse et le braquage sur sol glissant pour voir l'angle de dérive saturer et provoquer du sous-virage.",
        zh: "提高过弯车速或切换湿滑路面，观察轮胎侧偏角饱和后车辆怎样产生推头转向不足。",
        yue: "推高過彎車速或者轉去濕滑路面，睇吓輪胎側滑角飽和之後架車點樣推頭轉唔入彎。",
      },
      biggerIdea: {
        summary: "Unlike a kinematic bicycle where tires never slide, real rubber deforms sideways by slip angle α = atan((v_y + l_f r)/v_x) − δ. Lateral force rises linearly as C_α·α until hitting the friction limit μF_z!",
        formula: "F_y = −C_α · α   capped at   |F_y| ≤ μ · F_z   (Pacejka / Friction Circle)",
        note: "Once front tires saturate, cranking the wheel further does not add turning force.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Dynamic Bicycle Tire Slip Angle and Understeer");
        ctx.stage.append(svg);

        let speedMs = 18; // 8 .. 32
        let steerDeg = 18; // 4 .. 30
        let mu = 0.85; // 0.85 dry, 0.25 ice

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 248, rx: 18, fill: "#1e293b" });
        // Ideal curved corner lane
        ctx.shape(svg, "path", { d: "M 80 220 Q 320 220 460 56", fill: "none", stroke: "#475569", "stroke-width": 54, "stroke-linecap": "round" });
        ctx.shape(svg, "path", { d: "M 80 220 Q 320 220 460 56", fill: "none", stroke: "#22c55e", "stroke-width": 3, "stroke-dasharray": "8 6" });
        const actualPath = ctx.shape(svg, "path", { fill: "none", stroke: "#f97316", "stroke-width": 4.5 });
        drawCarTop(ctx, svg, 96, 220, 0, { color: "var(--accent)", label: "CAR", w: 50, h: 25 });

        // Bottom control box for speed & steer
        ctx.shape(svg, "rect", { x: 14, y: 276, width: 612, height: 108, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 80, y: 332, width: 480, height: 12, rx: 6, fill: "#cbd5e1" });
        const spdTxt = ctx.shape(svg, "text", { x: 320, y: 308, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Corner Speed: 18 m/s");
        const spdHandle = ctx.handle(svg, 280, 338, {
          color: "#0284c7",
          r: 13,
          hitR: 25,
          label: "v",
          pulse: true,
          attrs: { "aria-label": "Drag cornering speed" },
          onDrag: (nx) => {
            speedMs = Math.round(clamp(8 + ((nx - 80) / 480) * 24, 8, 32));
            render();
          },
        });

        function render() {
          setHandlePos(spdHandle, 80 + ((speedMs - 8) / 24) * 480, 338);
          const L = 2.7;
          const reqLatAccel = (speedMs * speedMs * Math.tan((steerDeg * Math.PI) / 180)) / L;
          const maxLatAccel = mu * 9.81;
          const satRatio = safeDiv(reqLatAccel, maxLatAccel, 1);
          const understeer = satRatio > 1;
          const effectiveTurn = understeer ? 1 / satRatio : 1;

          // Actual curve bends less when saturated!
          const endX = lerp(540, 460, effectiveTurn);
          const endY = lerp(212, 56, effectiveTurn);
          actualPath.setAttribute("d", `M 96 220 Q 320 220 ${endX.toFixed(1)} ${endY.toFixed(1)}`);
          actualPath.setAttribute("stroke", understeer ? "#ef4444" : "#38bdf8");

          const slipDeg = clamp(satRatio * 7.5, 1, 22);
          spdTxt.textContent = `Speed ${speedMs} m/s · Grip μ=${mu} · Lateral a=${fmt(reqLatAccel, 1)} vs μg=${fmt(maxLatAccel, 1)} m/s²`;

          ctx.status(
            understeer ? `Tire Slip α=${fmt(slipDeg, 1)}° Saturated! Wide Understeer!` : `Linear Grip Zone · α=${fmt(slipDeg, 1)}° · Holding Apex`,
            understeer ? "danger" : "good",
          );
          addReadout(ctx, [
            ["Slip Angle α", `${fmt(slipDeg, 1)}°`],
            ["Req / Max a_y", `${fmt(reqLatAccel, 1)} / ${fmt(maxLatAccel, 1)} m/s²`],
            ["Handling", understeer ? "Understeer Slide!" : "Clean Grip"],
          ]);
        }

        const gripChips = ctx.chipGroup(
          [
            { value: 0.85, label: "Dry μ=0.85" },
            { value: 0.45, label: "Wet μ=0.45" },
            { value: 0.22, label: "Ice μ=0.22" },
          ],
          0.85,
          (v) => {
            mu = Number(v);
            render();
          },
        );
        ctx.controls.append(gripChips);
        render();
      },
    },

    // 4.8 · Hungarian / JPDA Multi-Object Tracking
    {
      id: "hungarian-jpda-mot",
      tier: "ug",
      icon: "🔗",
      title: "Hungarian & JPDA Tracking",
      prompt: "Drag the two radar detections near crossing tracks T1 & T2 to see Hungarian assignment vs JPDA soft weights!",
      speech: {
        en: "Drag two sensor detections close together where two car tracks cross, and compare hard Hungarian one-to-one matching against soft JPDA weights.",
        fr: "Approche deux détections où deux trajectoires se croisent pour comparer l'assignation hongroise stricte et les poids souples JPDA.",
        zh: "把两个检测点拖向交叉轨迹中心，对比匈牙利硬匹配与JPDA联合概率数据关联。",
        yue: "拖近兩個偵測點到交叉位置，比較匈牙利一對一配對同JPDA軟權重追蹤。",
      },
      biggerIdea: {
        summary: "When two cars cross paths, associating detections to track IDs is critical so speed estimates don't jump. Hungarian (Munkres) picks the lowest-cost 1-to-1 permutation; Joint Probabilistic Data Association (JPDA) blends weighted hypotheses inside the Mahalanobis gate.",
        formula: "Hungarian: min Σ C_{ij} X_{ij}   |   JPDA: β_{ij} = Σ_{θ: (i,j)∈θ} P(θ | Z)",
        note: "JPDA prevents sudden ID swaps when two tracks overlap inside a noisy clutter gate.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Hungarian Optimal Assignment vs JPDA Soft Association");
        ctx.stage.append(svg);

        const T1 = { x: 220, y: 140 };
        const T2 = { x: 420, y: 260 };
        let D1 = { x: 265, y: 155 };
        let D2 = { x: 380, y: 245 };
        let mode = "hungarian"; // hungarian | jpda

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        // Track predictions & gates
        [
          { t: T1, lbl: "Track 1", col: "#38bdf8" },
          { t: T2, lbl: "Track 2", col: "#c084fc" },
        ].forEach(({ t, lbl, col }) => {
          ctx.shape(svg, "circle", { cx: t.x, cy: t.y, r: 90, fill: "rgba(148,163,184,0.08)", stroke: col, "stroke-width": 1.5, "stroke-dasharray": "5 4" });
          ctx.shape(svg, "circle", { cx: t.x, cy: t.y, r: 14, fill: col, stroke: "#fff", "stroke-width": 2 });
          ctx.shape(svg, "text", { x: t.x, y: t.y - 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: col }, lbl);
        });

        const linksG = ctx.shape(svg, "g", {});
        const d1Handle = ctx.handle(svg, D1.x, D1.y, {
          color: "#f59e0b",
          r: 13,
          hitR: 26,
          label: "D1",
          pulse: true,
          attrs: { "aria-label": "Drag detection D1" },
          onDrag: (nx, ny) => { D1.x = clamp(nx, 44, 596); D1.y = clamp(ny, 44, 356); render(); },
        });
        const d2Handle = ctx.handle(svg, D2.x, D2.y, {
          color: "#22c55e",
          r: 13,
          hitR: 26,
          label: "D2",
          attrs: { "aria-label": "Drag detection D2" },
          onDrag: (nx, ny) => { D2.x = clamp(nx, 44, 596); D2.y = clamp(ny, 44, 356); render(); },
        });

        function render() {
          setHandlePos(d1Handle, D1.x, D1.y);
          setHandlePos(d2Handle, D2.x, D2.y);
          linksG.replaceChildren();

          const d11 = Math.hypot(D1.x - T1.x, D1.y - T1.y) / 20;
          const d12 = Math.hypot(D1.x - T2.x, D1.y - T2.y) / 20;
          const d21 = Math.hypot(D2.x - T1.x, D2.y - T1.y) / 20;
          const d22 = Math.hypot(D2.x - T2.x, D2.y - T2.y) / 20;

          const costA = d11 * d11 + d22 * d22; // T1<-D1, T2<-D2
          const costB = d12 * d12 + d21 * d21; // T1<-D2, T2<-D1
          const pickA = costA <= costB;

          if (mode === "hungarian") {
            const p1 = pickA ? D1 : D2;
            const p2 = pickA ? D2 : D1;
            ctx.shape(linksG, "line", { x1: T1.x, y1: T1.y, x2: p1.x.toFixed(1), y2: p1.y.toFixed(1), stroke: "#38bdf8", "stroke-width": 4 });
            ctx.shape(linksG, "line", { x1: T2.x, y1: T2.y, x2: p2.x.toFixed(1), y2: p2.y.toFixed(1), stroke: "#c084fc", "stroke-width": 4 });
            ctx.status(`Hungarian 1-to-1: T1→${pickA ? "D1" : "D2"}, T2→${pickA ? "D2" : "D1"} (Cost ${fmt(Math.min(costA, costB), 1)})`, "good");
            addReadout(ctx, [
              ["Mode", "Hungarian (Hard 1-to-1)"],
              ["Assignment", `T1←${pickA ? "D1" : "D2"} · T2←${pickA ? "D2" : "D1"}`],
              ["Total Cost", fmt(Math.min(costA, costB), 2)],
            ]);
          } else {
            const wA = Math.exp(-0.35 * costA);
            const wB = Math.exp(-0.35 * costB);
            const betaA = safeDiv(wA, wA + wB, 0.5);
            const betaB = 1 - betaA;
            [
              [T1, D1, betaA, "#38bdf8"],
              [T1, D2, betaB, "#38bdf8"],
              [T2, D2, betaA, "#c084fc"],
              [T2, D1, betaB, "#c084fc"],
            ].forEach(([t, d, w, col]) => {
              ctx.shape(linksG, "line", {
                x1: t.x, y1: t.y, x2: d.x.toFixed(1), y2: d.y.toFixed(1),
                stroke: col, "stroke-width": (1 + w * 4.5).toFixed(1), opacity: (0.25 + w * 0.75).toFixed(2),
              });
            });
            ctx.status(`JPDA Soft Weights: β(T1←D1)=${Math.round(betaA * 100)}%, β(T1←D2)=${Math.round(betaB * 100)}%`, "good");
            addReadout(ctx, [
              ["Mode", "JPDA (Probabilistic)"],
              ["T1 Weights", `${Math.round(betaA * 100)}% D1 / ${Math.round(betaB * 100)}% D2`],
              ["ID Swap Risk", Math.abs(betaA - 0.5) < 0.2 ? "Ambiguous Overlap" : "Clear"],
            ]);
          }
        }

        const modeChips = ctx.chipGroup(
          [
            { value: "hungarian", label: "Hungarian 1-to-1" },
            { value: "jpda", label: "JPDA Soft Weights" },
          ],
          "hungarian",
          (v) => { mode = v; render(); },
        );
        ctx.controls.append(modeChips);
        render();
      },
    },

    // 4.9 · Optical Flow & Time-to-Collision (TTC)
    {
      id: "optical-flow-ttc",
      tier: "ug",
      icon: "👁️",
      title: "Optical Flow & Looming TTC",
      prompt: "Drag the closing speed handle to watch camera optical flow vectors loom outward and compute TTC!",
      speech: {
        en: "Drag the closing speed handle to watch pixels on the lead truck expand radially outward from the focus of expansion and reveal time to collision.",
        fr: "Fais varier la vitesse d'approche pour voir les vecteurs de flux optique rayonner et estimer le temps avant collision.",
        zh: "拖动接近速度，观察前方卡车上的光流矢量如何从扩张中心辐射膨胀并直接估算出碰撞时间。",
        yue: "拖動接近速度，睇吓前方貨車嘅光流箭嘴點樣向外放射擴張並計出碰撞時間TTC。",
      },
      biggerIdea: {
        summary: "When approaching a flat obstacle straight ahead, image features expand radially away from the Focus of Expansion (FOE). Measuring fractional expansion rate Δs / s over Δt gives Time-to-Collision without even knowing metric distance!",
        formula: "TTC = −r / ṙ ≈ Δt / (s_2 / s_1 − 1)   (Pure monocular looming!)",
        note: "Birds, bees, and mobileye-style cameras all use optical expansion tau to brake before impact.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Monocular Optical Flow Expansion and Time-to-Collision");
        ctx.stage.append(svg);

        let vClose = 14; // 0 .. 28 m/s
        let distM = 28; // 8 .. 50 m
        const foe = { x: 320, y: 146 };

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 248, rx: 18, fill: "#0f172a" });
        // Road trapezoid
        ctx.shape(svg, "polygon", { points: "120,262 270,150 370,150 520,262", fill: "#334155" });
        const truckBox = ctx.shape(svg, "rect", { x: 250, y: 84, width: 140, height: 112, rx: 10, fill: "#1e293b", stroke: "#f97316", "stroke-width": 2.5 });
        const flowG = ctx.shape(svg, "g", {});
        ctx.shape(svg, "circle", { cx: foe.x, cy: foe.y, r: 5, fill: "#facc15" });
        ctx.shape(svg, "text", { x: foe.x, y: foe.y - 10, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#fde047" }, "FOE");

        // Bottom handles
        ctx.shape(svg, "rect", { x: 14, y: 276, width: 612, height: 108, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 64, y: 332, width: 220, height: 12, rx: 6, fill: "#cbd5e1" });
        ctx.shape(svg, "rect", { x: 356, y: 332, width: 220, height: 12, rx: 6, fill: "#cbd5e1" });
        const vTxt = ctx.shape(svg, "text", { x: 174, y: 308, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Closing v: 14 m/s");
        const dTxt = ctx.shape(svg, "text", { x: 466, y: 308, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Range r: 28 m");

        const vHandle = ctx.handle(svg, 174, 338, {
          color: "#ef4444",
          r: 13,
          hitR: 25,
          label: "v̇",
          pulse: true,
          attrs: { "aria-label": "Drag closing speed" },
          onDrag: (nx) => { vClose = Math.round(clamp(((nx - 64) / 220) * 28, 0, 28)); render(); },
        });
        const dHandle = ctx.handle(svg, 466, 338, {
          color: "#38bdf8",
          r: 13,
          hitR: 25,
          label: "r",
          attrs: { "aria-label": "Drag range to lead vehicle" },
          onDrag: (nx) => { distM = Math.round(clamp(8 + ((nx - 356) / 220) * 42, 8, 50)); render(); },
        });

        function render() {
          setHandlePos(vHandle, 64 + (vClose / 28) * 220, 338);
          setHandlePos(dHandle, 356 + ((distM - 8) / 42) * 220, 338);

          const scale = clamp(24 / distM, 0.45, 2.1);
          const w = 110 * scale, h = 88 * scale;
          truckBox.setAttribute("x", (foe.x - w / 2).toFixed(1));
          truckBox.setAttribute("y", (foe.y - h / 2 + 12).toFixed(1));
          truckBox.setAttribute("width", w.toFixed(1));
          truckBox.setAttribute("height", h.toFixed(1));

          flowG.replaceChildren();
          const ttc = vClose < 0.5 ? Infinity : distM / vClose;
          const expGain = clamp(safeDiv(vClose, distM, 0) * 42, 0, 44);

          const pts = [
            [-0.4, -0.35], [0, -0.35], [0.4, -0.35],
            [-0.4, 0.1], [0.4, 0.1],
            [-0.4, 0.45], [0, 0.45], [0.4, 0.45],
          ];
          pts.forEach(([ox, oy]) => {
            const sx = foe.x + ox * w;
            const sy = foe.y + 12 + oy * h;
            const dx = sx - foe.x, dy = sy - foe.y;
            const len = Math.hypot(dx, dy) || 1;
            const ex = clamp(sx + (dx / len) * expGain, 28, 612);
            const ey = clamp(sy + (dy / len) * expGain, 28, 250);
            drawArrow(ctx, flowG, sx, sy, ex, ey, ttc < 2.2 ? "#ef4444" : "#22d3ee", { width: 2.2, headSize: 7 });
          });

          vTxt.textContent = `Closing v: ${vClose} m/s`;
          dTxt.textContent = `Range r: ${distM} m`;
          const ttcStr = Number.isFinite(ttc) ? `${fmt(ttc, 2)} s` : "∞";
          ctx.status(`Looming TTC = ${ttcStr} · Expansion rate ṙ/r = ${fmt(safeDiv(vClose, distM, 0), 2)} s⁻¹`, ttc < 2.2 ? "danger" : "good");
          addReadout(ctx, [
            ["Looming TTC", ttcStr],
            ["Expansion ṙ / r", `${fmt(safeDiv(vClose, distM, 0), 2)} s⁻¹`],
            ["Brake Alert", ttc < 2.2 ? "EMERGENCY" : "Nominal"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⚡ Fast Close (24 m/s)", () => { vClose = 24; distM = 18; ctx.sfx.boing(); render(); }, { variant: "danger" }),
          ctx.btn("🛣️ Cruise Match (0 m/s)", () => { vClose = 0; distM = 28; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },
  ];

  S.registerUnit("self_driving", "u4-estimation-control", chapters);
})();
