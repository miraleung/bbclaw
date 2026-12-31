/* Unit 2 (Ages 7–12): LiDAR, Stereo, Radar, Waypoints & Braking (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySelfDrivingKit;
  const { clamp, safeDiv, fmt, wrapCtx, setHandlePos, moveHandle, addReadout, makeButton, ctrlRow, drawCarTop, callout } = K;

  const chapters = [
    // 2.1 (Existing preserved!) · LiDAR Point Cloud
    {
      id: "lidar-raycast",
      tier: "7-12",
      icon: "📡",
      title: "LiDAR Point Cloud",
      prompt: "Drag cones, cars, and trees in the arena to see 2D LiDAR rays, hit points, and bounding boxes!",
      speech: {
        en: "Drag obstacles around the spinning roof LiDAR to watch laser rays reflect and form 2D bounding boxes.",
        fr: "Déplace cônes, voitures et arbres autour du LiDAR pour voir les rayons laser et les boîtes englobantes.",
        zh: "在场地中拖动锥桶、汽车和树木，观察激光雷达射线扫出的点云与包围盒。",
        yue: "喺場地入面拖動雪糕筒、汽車同樹，睇激光雷達掃出嘅點雲同包圍盒。",
      },
      biggerIdea: {
        summary: "Time-of-Flight LiDAR fires tens of thousands of laser pulses per second. Clustering nearby return points lets the car fit 3D bounding boxes around obstacles.",
        formula: "d = (c · Δt) / 2   (c ≈ 3×10⁸ m/s)\nPoint (x, y) = (d·cosθ, d·sinθ)",
        note: "Unlike cameras, LiDAR works in pitch darkness and gives direct metric distance.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("2D LiDAR Raycasting, Point Cloud, and Bounding Boxes");
        ctx.stage.append(svg);

        const lidarOrigin = { x: 110, y: 200 };
        const obstacles = [
          { id: "car", label: "Car", x: 380, y: 120, r: 34, color: "#2563eb" },
          { id: "cone", label: "Cone", x: 280, y: 268, r: 18, color: "#c2410c" },
          { id: "tree", label: "Tree", x: 495, y: 245, r: 28, color: "#047857" },
        ];

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        const raysGroup = ctx.shape(svg, "g", {});
        const boxGroup = ctx.shape(svg, "g", {});
        const ptsGroup = ctx.shape(svg, "g", {});

        ctx.shape(svg, "rect", { x: 74, y: 176, width: 72, height: 48, rx: 12, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "circle", { cx: lidarOrigin.x, cy: lidarOrigin.y, r: 10, fill: "#38bdf8", stroke: "#fff", "stroke-width": 2 });

        const obsNodes = obstacles.map((o) => {
          const g = ctx.shape(svg, "g", { style: "cursor:grab" });
          ctx.shape(g, "circle", { cx: 0, cy: 0, r: Math.max(26, o.r + 8), fill: "transparent" });
          ctx.shape(g, "circle", { cx: 0, cy: 0, r: o.r, fill: o.color, opacity: 0.78, stroke: "#fff", "stroke-width": 2 });
          ctx.shape(g, "text", { x: 0, y: 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, o.label);
          ctx.drag(g, {
            onMove(x, y) {
              o.x = clamp(x, 180, 585);
              o.y = clamp(y, 48, 352);
              render();
            },
          });
          return { o, g };
        });

        let rayCount = 48;

        function castRay(dx, dy) {
          let bestT = 500;
          let hitObs = null;
          for (const o of obstacles) {
            const fx = lidarOrigin.x - o.x;
            const fy = lidarOrigin.y - o.y;
            const b = 2 * (fx * dx + fy * dy);
            const c = fx * fx + fy * fy - o.r * o.r;
            const disc = b * b - 4 * c;
            if (disc >= 0) {
              const t = (-b - Math.sqrt(disc)) / 2;
              if (t > 0 && t < bestT) {
                bestT = t;
                hitObs = o;
              }
            }
          }
          return {
            x: clamp(lidarOrigin.x + dx * bestT, 20, 620),
            y: clamp(lidarOrigin.y + dy * bestT, 20, 380),
            hitObs,
            dist: bestT,
          };
        }

        function render() {
          obsNodes.forEach(({ o, g }) => g.setAttribute("transform", `translate(${o.x.toFixed(1)},${o.y.toFixed(1)})`));
          raysGroup.replaceChildren();
          ptsGroup.replaceChildren();
          boxGroup.replaceChildren();

          const clusters = new Map();
          let totalHits = 0;

          for (let i = 0; i < rayCount; i++) {
            const ang = -Math.PI * 0.44 + (i / (rayCount - 1)) * Math.PI * 0.88;
            const hit = castRay(Math.cos(ang), Math.sin(ang));
            ctx.shape(raysGroup, "line", {
              x1: lidarOrigin.x,
              y1: lidarOrigin.y,
              x2: hit.x.toFixed(1),
              y2: hit.y.toFixed(1),
              stroke: hit.hitObs ? "rgba(56,189,248,0.45)" : "rgba(148,163,184,0.16)",
              "stroke-width": 1.2,
            });
            if (hit.hitObs) {
              totalHits++;
              ctx.shape(ptsGroup, "circle", { cx: hit.x.toFixed(1), cy: hit.y.toFixed(1), r: 3.3, fill: "#22d3ee" });
              if (!clusters.has(hit.hitObs.id)) clusters.set(hit.hitObs.id, []);
              clusters.get(hit.hitObs.id).push(hit);
            }
          }

          clusters.forEach((pts, id) => {
            const xs = pts.map((p) => p.x);
            const ys = pts.map((p) => p.y);
            const minX = Math.min(...xs) - 6;
            const maxX = Math.max(...xs) + 6;
            const minY = Math.min(...ys) - 6;
            const maxY = Math.max(...ys) + 6;
            const minDistM = (Math.min(...pts.map((p) => p.dist)) / 18).toFixed(1);
            const obs = obstacles.find((o) => o.id === id);
            const labelY = Math.max(26, Math.min(minY - 8, (obs ? obs.y - obs.r - 12 : minY - 8)));
            ctx.shape(boxGroup, "rect", {
              x: minX,
              y: minY,
              width: Math.max(14, maxX - minX),
              height: Math.max(14, maxY - minY),
              fill: "none",
              stroke: "#facc15",
              "stroke-width": 2,
              "stroke-dasharray": "4 3",
            });
            callout(ctx, boxGroup, Math.max(54, minX + 26), labelY, `${id} ${minDistM}m`, {
              dark: true,
              fontSize: 10.5,
              padX: 6,
              padY: 3,
              color: "#fde047",
              stroke: "#facc15",
            });
          });

          ctx.status(`Casting ${rayCount} LiDAR rays · ${totalHits} hits · ${clusters.size} boxes`);
          addReadout(ctx, [
            ["Laser Rays", `${rayCount} beams`],
            ["Cloud Points", `${totalHits} returns`],
            ["Fitted Boxes", `${clusters.size} / ${obstacles.length}`],
          ]);
        }

        const rayChips = ctx.chipGroup(
          [
            { value: 24, label: "24 Beams" },
            { value: 48, label: "48 Beams" },
            { value: 84, label: "84 Dense" },
          ],
          48,
          (v) => {
            rayCount = Number(v);
            render();
          },
        );

        ctx.controls.append(
          rayChips,
          ctx.btn("↺ Reset Obstacles", () => {
            obstacles[0].x = 380; obstacles[0].y = 120;
            obstacles[1].x = 280; obstacles[1].y = 268;
            obstacles[2].x = 495; obstacles[2].y = 245;
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 2.2 · Stereo Camera Depth Parallax
    {
      id: "stereo-depth-parallax",
      tier: "7-12",
      icon: "👀",
      title: "Stereo Camera Parallax",
      prompt: "Drag the cone closer or widen the twin camera eyes to measure depth Z from pixel disparity!",
      speech: {
        en: "Move the orange cone closer or pull the two stereo cameras farther apart to see pixel disparity shrink and grow with depth.",
        fr: "Approche le cône ou écarte les deux caméras stéréo pour voir la parallaxe mesurer la profondeur Z.",
        zh: "拖动锥桶靠近或拉宽左右双目相机间距，观察视差怎样反算出精确距离。",
        yue: "拖近雪糕筒或者拉闊左右雙鏡距離，睇吓點樣用視差計出物體距離。",
      },
      biggerIdea: {
        summary: "Like your left and right eyes, two cameras separated by baseline B see the same cone at slightly different horizontal pixel coordinates. Closer objects jump further sideways!",
        formula: "disparity  d = u_L − u_R = (f · B) / Z   ⇒   Z = (f · B) / d",
        note: "Wider baseline B gives sharper long-range depth precision.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Stereo Camera Parallax Triangulation");
        ctx.stage.append(svg);

        let coneX = 390; // 210 .. 580
        let coneY = 200; // 80 .. 310
        let halfB = 54; // 28 .. 95 px (baseline B)
        const camX = 78;
        const centerY = 200;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });
        // Image plane guide at x = 148
        ctx.shape(svg, "line", { x1: 148, y1: 36, x2: 148, y2: 364, stroke: "#475569", "stroke-width": 2, "stroke-dasharray": "5 5" });
        ctx.shape(svg, "text", { x: 156, y: 48, "font-size": 10.5, "font-weight": 800, fill: "#94a3b8" }, "Sensor Plane");

        const rayL = ctx.shape(svg, "line", { stroke: "#38bdf8", "stroke-width": 2, "stroke-dasharray": "4 3" });
        const rayR = ctx.shape(svg, "line", { stroke: "#c084fc", "stroke-width": 2, "stroke-dasharray": "4 3" });
        const baselineLine = ctx.shape(svg, "line", { stroke: "#fde047", "stroke-width": 3 });
        const camL = ctx.shape(svg, "rect", { x: camX - 14, y: 130, width: 28, height: 22, rx: 6, fill: "#38bdf8", stroke: "#fff", "stroke-width": 1.8 });
        const camR = ctx.shape(svg, "rect", { x: camX - 14, y: 248, width: 28, height: 22, rx: 6, fill: "#c084fc", stroke: "#fff", "stroke-width": 1.8 });

        // Bottom disparity bar
        ctx.shape(svg, "rect", { x: 196, y: 332, width: 400, height: 40, rx: 10, fill: "#1e293b", stroke: "#334155" });
        const dispBar = ctx.shape(svg, "rect", { x: 206, y: 344, width: 80, height: 16, rx: 8, fill: "#22d3ee" });
        const dispTxt = ctx.shape(svg, "text", { x: 584, y: 356, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "#f8fafc" }, "d = 24 px");

        const baseHandle = ctx.handle(svg, camX, centerY - halfB, {
          color: "#fde047",
          r: 12,
          hitR: 25,
          label: "B",
          attrs: { "aria-label": "Drag stereo baseline width" },
          onDrag: (px, py) => {
            halfB = clamp(Math.abs(centerY - py), 26, 98);
            render();
          },
        });

        const coneHandle = ctx.handle(svg, coneX, coneY, {
          color: "#f97316",
          r: 16,
          hitR: 28,
          label: "▲",
          pulse: true,
          attrs: { "aria-label": "Drag cone position to change depth Z" },
          onDrag: (px, py) => {
            coneX = clamp(px, 210, 584);
            coneY = clamp(py, 70, 304);
            render();
          },
        });

        function render() {
          const yL = centerY - halfB;
          const yR = centerY + halfB;
          setHandlePos(baseHandle, camX, yL);
          setHandlePos(coneHandle, coneX, coneY);

          camL.setAttribute("y", (yL - 11).toFixed(1));
          camR.setAttribute("y", (yR - 11).toFixed(1));
          baselineLine.setAttribute("x1", camX);
          baselineLine.setAttribute("y1", yL.toFixed(1));
          baselineLine.setAttribute("x2", camX);
          baselineLine.setAttribute("y2", yR.toFixed(1));

          rayL.setAttribute("x1", camX);
          rayL.setAttribute("y1", yL.toFixed(1));
          rayL.setAttribute("x2", coneX.toFixed(1));
          rayL.setAttribute("y2", coneY.toFixed(1));

          rayR.setAttribute("x1", camX);
          rayR.setAttribute("y1", yR.toFixed(1));
          rayR.setAttribute("x2", coneX.toFixed(1));
          rayR.setAttribute("y2", coneY.toFixed(1));

          const zMeters = (coneX - camX) / 22;
          const baselineM = (halfB * 2) / 100;
          const focalPx = 420;
          const disparity = safeDiv(focalPx * baselineM, zMeters, 1);

          dispBar.setAttribute("width", clamp(disparity * 1.3, 8, 250).toFixed(1));
          dispTxt.textContent = `Disparity d = ${fmt(disparity, 1)} px`;

          ctx.status(`Depth Z = ${fmt(zMeters, 1)} m · Baseline B = ${fmt(baselineM, 2)} m · Disparity ${fmt(disparity, 1)} px`, "good");
          addReadout(ctx, [
            ["Depth Z", `${fmt(zMeters, 2)} m`],
            ["Baseline B", `${fmt(baselineM, 2)} m`],
            ["Disparity d", `${fmt(disparity, 1)} px`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("Close (3.5 m)", () => { coneX = 155 + 77; coneY = 200; ctx.sfx.pop(); render(); }),
          ctx.btn("Far (20 m)", () => { coneX = 520; coneY = 200; ctx.sfx.pop(); render(); }),
          ctx.btn("Wide Eyes", () => { halfB = 92; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 2.3 (Existing radar-acc preserved!) · Radar Doppler & ACC
    {
      id: "radar-acc",
      tier: "7-12",
      icon: "🚗",
      title: "Radar Doppler & ACC",
      prompt: "Drag the lead car's target speed or trigger Sudden Brake to test Adaptive Cruise Control!",
      speech: {
        en: "Adjust the lead car velocity and trigger sudden braking to see Doppler radar maintain safe time headway.",
        fr: "Modifie la vitesse du véhicule devant et déclenche un freinage brusque pour tester le régulateur adaptatif.",
        zh: "调节前车速度并触发急刹车，观察多普勒雷达如何控制自适应巡航保持安全车距。",
        yue: "調較前車速度同試急煞車，睇吓多普勒雷達點樣自動保持安全車距。",
      },
      biggerIdea: {
        summary: "77 GHz millimeter-wave radar measures both range d and relative speed Δv directly from the Doppler frequency shift, allowing ACC to keep constant time-headway d₀ + Tₕ·v.",
        formula: "f_D = 2 · v_rel · f_0 / c\nd_target = d_0 + T_h · v_ego   (d_0=5 m, T_h=1.5 s)",
        note: "Time-headway grows with speed so stopping distance scales safely from city streets to highways.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("77GHz Doppler Radar and Adaptive Cruise Control");
        ctx.stage.append(svg);

        let leadTargetKmh = 75;
        let vLead = 75;
        let vEgo = 75;
        let gapM = 36;
        let accOn = true;
        let rafId = null;
        let last = performance.now();

        ctx.shape(svg, "rect", { x: 14, y: 24, width: 612, height: 220, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "line", { x1: 24, y1: 134, x2: 616, y2: 134, stroke: "#64748b", "stroke-width": 3, "stroke-dasharray": "16 14" });

        const radarCone = ctx.shape(svg, "polygon", { fill: "rgba(16,185,129,0.22)", stroke: "#10b981", "stroke-width": 1.5 });
        ctx.shape(svg, "rect", { x: 64, y: 148, width: 82, height: 40, rx: 10, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 105, y: 172, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent-on)" }, "EGO ACC");

        const leadCar = ctx.shape(svg, "g", {});
        ctx.shape(leadCar, "rect", { x: 0, y: 148, width: 82, height: 40, rx: 10, fill: "#c2410c", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(leadCar, "text", { x: 41, y: 172, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "LEAD");

        ctx.shape(svg, "rect", { x: 14, y: 264, width: 612, height: 118, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 120, y: 318, width: 400, height: 14, rx: 7, fill: "#cbd5e1" });
        const spdTxt = ctx.shape(svg, "text", { x: 320, y: 298, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Lead Target Speed: 75 km/h");
        const spdHandle = ctx.handle(svg, 0, 0, {
          color: "#f97316",
          r: 14,
          hitR: 26,
          onDrag: {
            onMove(x) {
              leadTargetKmh = Math.round(clamp((x - 120) / 400, 0, 1) * 110);
              render();
            },
          },
        });

        function tick(now) {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          vLead += (leadTargetKmh - vLead) * Math.min(1, dt * 2.5);
          const vEgoMs = vEgo / 3.6;
          const vLeadMs = vLead / 3.6;
          const dTarget = 5 + 1.5 * vEgoMs;

          if (accOn) {
            const dErr = gapM - dTarget;
            const dv = vLeadMs - vEgoMs;
            const accel = clamp(dErr * 0.45 + dv * 1.1, -6.5, 2.8);
            vEgo = clamp(vEgo + accel * 3.6 * dt, 0, 115);
          }
          gapM = clamp(gapM + (vLeadMs - vEgo / 3.6) * dt * 2.2, 2, 75);
          render();
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          moveHandle(spdHandle, 120 + (leadTargetKmh / 110) * 400, 325);
          const leadX = clamp(150 + gapM * 5.2, 148, 526);
          leadCar.setAttribute("transform", `translate(${leadX.toFixed(1)},0)`);
          radarCone.setAttribute("points", `146,168 ${leadX.toFixed(1)},140 ${leadX.toFixed(1)},196`);
          const dvKmh = vLead - vEgo;
          const dTarget = 5 + 1.5 * (vEgo / 3.6);
          const danger = gapM < 6.5;
          radarCone.setAttribute("fill", danger ? "rgba(239,68,68,0.34)" : dvKmh < -5 ? "rgba(250,204,21,0.3)" : "rgba(16,185,129,0.22)");
          spdTxt.textContent = `Lead Target: ${leadTargetKmh} km/h · Ego ACC: ${Math.round(vEgo)} km/h`;

          if (danger) {
            ctx.status(`Very close (${gapM.toFixed(1)} m)! Turn ACC ON to brake safely!`, "danger");
          } else if (dvKmh < -3) {
            ctx.status(`Doppler Δv = ${dvKmh.toFixed(1)} km/h closing — ACC holding ${dTarget.toFixed(1)} m`, "warn");
          } else {
            ctx.status(`Safe headway ${gapM.toFixed(1)} m (Target ${dTarget.toFixed(1)} m)`, "good");
          }

          addReadout(ctx, [
            ["Gap / Target", `${gapM.toFixed(1)} m / ${dTarget.toFixed(1)} m`],
            ["Doppler Δv", `${dvKmh >= 0 ? "+" : ""}${dvKmh.toFixed(1)} km/h`],
            ["Ego Speed", `${Math.round(vEgo)} km/h (${accOn ? "ACC" : "Manual"})`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🛑 Sudden Brake!", () => { leadTargetKmh = 10; ctx.sfx.boing(); render(); }, { variant: "danger" }),
          ctx.btn("🛣️ Cruise 85", () => { leadTargetKmh = 85; ctx.sfx.pop(); render(); }),
          ctx.btn("🤖 Toggle ACC", () => { accOn = !accOn; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 2.4 · Camera + Radar Sensor Fusion
    {
      id: "camera-radar-fusion",
      tier: "7-12",
      icon: "🎯",
      title: "Camera + Radar Fusion",
      prompt: "Toggle Fog or Sun Glare and drag the fusion weight handle to blend Camera sharpness with Radar reliability!",
      speech: {
        en: "Turn on fog or sun glare and drag the fusion bar between camera and radar to keep the fused distance estimate tight.",
        fr: "Active le brouillard ou l'éblouissement et ajuste la fusion entre caméra et radar pour garder une estimation précise.",
        zh: "开启大雾或强逆光干扰，拖动融合权重滑块结合摄像头与雷达，保持目标位置精准。",
        yue: "開大霧或者強光干擾，拖動融合權重結合鏡頭同雷達，保持追蹤又準又穩。",
      },
      biggerIdea: {
        summary: "Cameras excel at crisp shapes and lanes in clear weather, while radar excels at range in fog. Inverse-variance fusion automatically trusts whichever sensor has lower noise σ².",
        formula: "x̂ = (x_cam / σ_cam² + x_rad / σ_rad²) / (1/σ_cam² + 1/σ_rad²)",
        note: "Fusing two independent sensors shrinks total variance below either sensor alone!",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Inverse-Variance Camera and Radar Sensor Fusion");
        ctx.stage.append(svg);

        let weather = "clear"; // clear | fog | glare
        let wCam = 0.5;
        let t = 0;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 244, rx: 18, fill: "#0f172a" });
        ctx.shape(svg, "rect", { x: 14, y: 272, width: 612, height: 112, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });

        const trueEl = ctx.shape(svg, "circle", { cx: 320, cy: 136, r: 16, fill: "#22c55e", opacity: 0.45, stroke: "#4ade80", "stroke-width": 2 });
        const camEl = ctx.shape(svg, "rect", { x: 300, y: 110, width: 40, height: 52, rx: 6, fill: "none", stroke: "#38bdf8", "stroke-width": 2.5 });
        const radEl = ctx.shape(svg, "circle", { cx: 320, cy: 136, r: 22, fill: "none", stroke: "#f97316", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
        const fusedEl = ctx.shape(svg, "circle", { cx: 320, cy: 136, r: 10, fill: "#c084fc", stroke: "#fff", "stroke-width": 2.5 });

        ctx.shape(svg, "text", { x: 42, y: 42, "font-size": 12, "font-weight": 800, fill: "#38bdf8" }, "■ Camera Box");
        ctx.shape(svg, "text", { x: 158, y: 42, "font-size": 12, "font-weight": 800, fill: "#f97316" }, "◌ Radar Echo");
        ctx.shape(svg, "text", { x: 278, y: 42, "font-size": 12, "font-weight": 800, fill: "#c084fc" }, "● Fused Track");

        // Fusion bar on bottom panel
        ctx.shape(svg, "rect", { x: 120, y: 328, width: 400, height: 14, rx: 7, fill: "#cbd5e1" });
        ctx.shape(svg, "text", { x: 110, y: 340, "text-anchor": "end", "font-size": 12, "font-weight": 800 }, "100% Radar");
        ctx.shape(svg, "text", { x: 530, y: 340, "text-anchor": "start", "font-size": 12, "font-weight": 800 }, "100% Cam");
        const wTxt = ctx.shape(svg, "text", { x: 320, y: 304, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Fusion Weight: 50% Cam / 50% Radar");

        const wHandle = ctx.handle(svg, 320, 335, {
          color: "#7c3aed",
          r: 14,
          hitR: 26,
          label: "⚖",
          pulse: true,
          attrs: { "aria-label": "Drag sensor fusion balance between radar and camera" },
          onDrag: (nx) => {
            wCam = clamp((nx - 120) / 400, 0, 1);
            render();
          },
        });

        function tick() {
          t += 0.04;
          render();
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(wHandle, 120 + wCam * 400, 335);
          const trueX = 320 + Math.sin(t * 0.7) * 140;
          const trueY = 142 + Math.cos(t * 0.5) * 32;

          const camSig = weather === "clear" ? 4 : weather === "fog" ? 44 : 58;
          const radSig = 12;
          const camX = trueX + Math.sin(t * 3.1) * camSig;
          const camY = trueY + Math.cos(t * 2.7) * (camSig * 0.45);
          const radX = trueX + Math.cos(t * 2.3) * radSig;
          const radY = trueY + Math.sin(t * 1.9) * (radSig * 0.45);

          const fusedX = wCam * camX + (1 - wCam) * radX;
          const fusedY = wCam * camY + (1 - wCam) * radY;

          trueEl.setAttribute("cx", trueX.toFixed(1));
          trueEl.setAttribute("cy", trueY.toFixed(1));
          camEl.setAttribute("x", (camX - 20).toFixed(1));
          camEl.setAttribute("y", (camY - 26).toFixed(1));
          radEl.setAttribute("cx", radX.toFixed(1));
          radEl.setAttribute("cy", radY.toFixed(1));
          fusedEl.setAttribute("cx", fusedX.toFixed(1));
          fusedEl.setAttribute("cy", fusedY.toFixed(1));

          const errM = (Math.hypot(fusedX - trueX, fusedY - trueY) / 14).toFixed(2);
          const optWCam = (1 / (camSig * camSig)) / (1 / (camSig * camSig) + 1 / (radSig * radSig));
          wTxt.textContent = `Weight: ${Math.round(wCam * 100)}% Cam / ${Math.round((1 - wCam) * 100)}% Radar (Bayes opt: ${Math.round(optWCam * 100)}% Cam)`;

          ctx.status(`${weather.toUpperCase()} · Track error ${errM} m`, Number(errM) < 1.1 ? "good" : "warn");
          addReadout(ctx, [
            ["Weather", weather === "clear" ? "Clear Sun" : weather === "fog" ? "Dense Fog" : "Sun Glare"],
            ["Fused Error", `${errM} m`],
            ["Bayes Optimal", `${Math.round(optWCam * 100)}% Cam`],
          ]);
        }

        const wChips = ctx.chipGroup(
          [
            { value: "clear", label: "☀️ Clear" },
            { value: "fog", label: "🌫️ Fog" },
            { value: "glare", label: "🔆 Glare" },
          ],
          "clear",
          (v) => {
            weather = v;
            render();
          },
        );
        ctx.controls.append(wChips);
        ctrlRow(ctx, [
          ctx.btn("⚖️ Snap Bayes Optimal", () => {
            const camSig = weather === "clear" ? 4 : weather === "fog" ? 44 : 58;
            const radSig = 12;
            wCam = (1 / (camSig * camSig)) / (1 / (camSig * camSig) + 1 / (radSig * radSig));
            ctx.sfx.chime();
            render();
          }, { primary: true }),
        ]);

        render();
      },
    },

    // 2.5 · Waypoint Dot Steering
    {
      id: "waypoint-dot-steering",
      tier: "7-12",
      icon: "📍",
      title: "Waypoint Dot Steering",
      prompt: "Drag the 4 glowing breadcrumb dots to reshape the test track, then launch the car through every dot!",
      speech: {
        en: "Drag the four waypoint dots around the test track to build your own slalom path, then launch the autonomous car to follow every waypoint.",
        fr: "Déplace les quatre points de passage pour tracer ton propre circuit, puis lance la voiture autonome.",
        zh: "拖动四个发光路径点设计弯道轨迹，点击出发，看看自动驾驶小车怎样依次对准路径点转向。",
        yue: "拖動四粒發光路標點設計彎路，撳出發睇吓架車點樣逐點跟住轉彎。",
      },
      biggerIdea: {
        summary: "Instead of planning every steering twitch from scratch, autonomous cars follow a sequence of GPS/map waypoints (x_i, y_i), steering toward the next active dot until within capture radius R.",
        formula: "θ_goal = atan2(y_wp − y, x_wp − x)   |   Advance when ||p − wp|| < R_capture",
        note: "Smooth paths space waypoints gently so steering doesn't snap sharply.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Draggable Breadcrumb Waypoints and Car Tracking");
        ctx.stage.append(svg);

        const wps = [
          { x: 185, y: 120 },
          { x: 310, y: 270 },
          { x: 435, y: 115 },
          { x: 550, y: 225 },
        ];
        let car = { x: 76, y: 230, heading: -0.4 };
        let wpIdx = 0;
        let running = false;
        let trail = [];
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        const guidePath = ctx.shape(svg, "path", { fill: "none", stroke: "#64748b", "stroke-width": 3, "stroke-dasharray": "7 6" });
        const trailPath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
        const aimLine = ctx.shape(svg, "line", { stroke: "#fde047", "stroke-width": 2.2, "stroke-dasharray": "4 4" });
        const carSprite = ctx.shape(svg, "g", {});

        const wpHandles = wps.map((wp, idx) =>
          ctx.handle(svg, wp.x, wp.y, {
            color: "#f59e0b",
            r: 14,
            hitR: 26,
            label: String(idx + 1),
            pulse: idx === 0,
            attrs: { "aria-label": `Drag waypoint ${idx + 1}` },
            onDrag: (nx, ny) => {
              wp.x = clamp(nx, 110, 594);
              wp.y = clamp(ny, 44, 356);
              render();
            },
          }),
        );

        function resetCar() {
          car = { x: 76, y: 230, heading: -0.4 };
          wpIdx = 0;
          trail = [[car.x, car.y]];
          running = false;
        }
        resetCar();

        function tick() {
          if (running) {
            const tgt = wps[wpIdx];
            if (tgt) {
              const dx = tgt.x - car.x;
              const dy = tgt.y - car.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 22) {
                ctx.sfx.chime();
                wpIdx++;
                if (wpIdx >= wps.length) {
                  running = false;
                  ctx.sfx.win();
                }
              } else {
                const desired = Math.atan2(dy, dx);
                const err = Math.atan2(Math.sin(desired - car.heading), Math.cos(desired - car.heading));
                car.heading += clamp(err * 0.14, -0.09, 0.09);
                car.x += Math.cos(car.heading) * 3.1;
                car.y += Math.sin(car.heading) * 3.1;
                trail.push([car.x, car.y]);
              }
            }
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          wps.forEach((wp, i) => setHandlePos(wpHandles[i], wp.x, wp.y, i < wpIdx ? "#22c55e" : "#f59e0b"));
          const pts = [[76, 230], ...wps.map((w) => [w.x, w.y])];
          guidePath.setAttribute("d", pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));
          trailPath.setAttribute("d", trail.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          const tgt = wps[Math.min(wpIdx, wps.length - 1)];
          aimLine.setAttribute("x1", car.x.toFixed(1));
          aimLine.setAttribute("y1", car.y.toFixed(1));
          aimLine.setAttribute("x2", tgt.x.toFixed(1));
          aimLine.setAttribute("y2", tgt.y.toFixed(1));

          carSprite.replaceChildren();
          drawCarTop(ctx, carSprite, car.x, car.y, (car.heading * 180) / Math.PI, { color: "var(--accent)", label: "AUTO", w: 46, h: 24 });

          if (wpIdx >= wps.length) {
            ctx.status("All 4 waypoints reached cleanly!", "good");
          } else {
            ctx.status(`Aiming at Waypoint #${wpIdx + 1} · Drag dots anytime!`, running ? "good" : "");
          }

          addReadout(ctx, [
            ["Target Dot", wpIdx >= wps.length ? "Finish!" : `#${wpIdx + 1} of ${wps.length}`],
            ["Heading", `${Math.round((car.heading * 180) / Math.PI)}°`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Launch / Pause", () => {
            if (wpIdx >= wps.length) resetCar();
            running = !running;
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("↺ Reset Car", () => { resetCar(); ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 2.6 · Following-Distance Time Gap
    {
      id: "following-time-gap",
      tier: "7-12",
      icon: "⏱️",
      title: "Following-Distance Time Gap",
      prompt: "Drag highway speed faster or slower to watch why a fixed 3-second rule automatically stretches your gap!",
      speech: {
        en: "Drag the car speed up from city streets to highway speed and see how a three-second time gap stretches automatically in meters.",
        fr: "Fais varier la vitesse de la ville à l'autoroute pour voir pourquoi la règle des trois secondes allonge la distance de sécurité.",
        zh: "拖动车速感受从市区到高速的变化，看看为什么三秒安全车距规则会自动随车速拉长。",
        yue: "拖動車速由市區去到高速，睇吓點解三秒跟車時間規則會自動拉長安全距離。",
      },
      biggerIdea: {
        summary: "Keeping a fixed 15 m gap works at 30 km/h (1.8 s reaction) but leaves only 0.5 s at 108 km/h! A constant time-gap law d = v · T_gap scales distance linearly with speed.",
        formula: "d_gap = v · T_gap   (At 100 km/h = 27.8 m/s, 3 s = 83.3 m)",
        note: "Adaptive Cruise Control lets drivers choose 1.5 s, 2.0 s, or 3.0 s time gaps.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Constant Time-Gap Highway Following Distance");
        ctx.stage.append(svg);

        let speedKmh = 60; // 20 .. 120
        let tGap = 2.5; // 1.0, 2.0, 3.0

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 222, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "line", { x1: 24, y1: 125, x2: 616, y2: 125, stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "16 14" });

        // Ego car fixed left, gap bar + lead car right
        drawCarTop(ctx, svg, 76, 166, 0, { color: "var(--accent)", label: "EGO", w: 68, h: 34 });
        const gapRect = ctx.shape(svg, "rect", { x: 112, y: 152, width: 160, height: 28, rx: 6, fill: "rgba(34,197,94,0.3)", stroke: "#22c55e", "stroke-width": 2 });
        const gapLbl = ctx.shape(svg, "text", { x: 192, y: 170, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "42 m");
        const leadG = ctx.shape(svg, "g", {});

        // Bottom speed bar
        ctx.shape(svg, "rect", { x: 14, y: 254, width: 612, height: 128, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 100, y: 318, width: 440, height: 14, rx: 7, fill: "#cbd5e1" });
        const spdTxt = ctx.shape(svg, "text", { x: 320, y: 292, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Speed: 60 km/h (16.7 m/s)");
        const spdHandle = ctx.handle(svg, 276, 325, {
          color: "#0284c7",
          r: 14,
          hitR: 26,
          label: "v",
          pulse: true,
          attrs: { "aria-label": "Drag highway speed from 20 to 120 km/h" },
          onDrag: (nx) => {
            speedKmh = Math.round(clamp(20 + ((nx - 100) / 440) * 100, 20, 120));
            render();
          },
        });

        function render() {
          setHandlePos(spdHandle, 100 + ((speedKmh - 20) / 100) * 440, 325);
          const vMs = speedKmh / 3.6;
          const gapM = vMs * tGap;
          const gapPx = clamp(gapM * 4.2, 30, 420);
          const leadX = Math.min(580, 114 + gapPx + 34);

          gapRect.setAttribute("width", Math.max(30, leadX - 36 - 112).toFixed(1));
          const safe = tGap >= 2.0;
          gapRect.setAttribute("fill", safe ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.32)");
          gapRect.setAttribute("stroke", safe ? "#22c55e" : "#ef4444");
          gapLbl.setAttribute("x", (112 + (leadX - 36 - 112) * 0.5).toFixed(1));
          gapLbl.textContent = `${fmt(gapM, 1)} m`;

          leadG.replaceChildren();
          drawCarTop(ctx, leadG, leadX, 166, 0, { color: "#f97316", label: "LEAD", w: 68, h: 34, lidar: false });

          spdTxt.textContent = `Speed: ${speedKmh} km/h (${fmt(vMs, 1)} m/s) · ${fmt(tGap, 1)} s gap = ${fmt(gapM, 1)} m`;
          ctx.status(safe ? `Safe ${fmt(tGap, 1)} s rule → ${fmt(gapM, 1)} m space` : `Tight ${fmt(tGap, 1)} s tailgating! Increase time gap.`, safe ? "good" : "warn");

          addReadout(ctx, [
            ["Speed", `${speedKmh} km/h (${fmt(vMs, 1)} m/s)`],
            ["Time Gap", `${fmt(tGap, 1)} s`],
            ["Required Space", `${fmt(gapM, 1)} m`],
          ]);
        }

        const gapChips = ctx.chipGroup(
          [
            { value: 1.0, label: "1.0s Tight" },
            { value: 2.0, label: "2.0s City" },
            { value: 3.0, label: "3.0s Safe" },
          ],
          2.5,
          (v) => {
            tGap = Number(v);
            render();
          },
        );
        ctx.controls.append(gapChips);
        ctrlRow(ctx, [
          ctx.btn("🏙️ City 40", () => { speedKmh = 40; ctx.sfx.pop(); render(); }),
          ctx.btn("🛣️ Highway 110", () => { speedKmh = 110; ctx.sfx.pop(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 2.7 · Traffic-Light Countdown Timing
    {
      id: "traffic-light-countdown",
      tier: "7-12",
      icon: "⏳",
      title: "Traffic Light Countdown",
      prompt: "Drag your approach speed to either clear the intersection on Green or stop cleanly before the white line!",
      speech: {
        en: "Adjust your approach speed as the green light counts down. Either cruise cleanly through on green or brake gently before the dilemma zone.",
        fr: "Ajuste ta vitesse pendant le compte à rebours du feu vert : passe avant le rouge ou arrête-toi avant la ligne !",
        zh: "看着绿灯倒计时调节车速，决定加速顺畅通过还是提前减速停在停止线前，避开两难区！",
        yue: "睇住綠燈倒數調較車速，決定順暢過燈定係早啲煞停喺線前，避開兩難區！",
      },
      biggerIdea: {
        summary: "When a traffic light turns amber, a car inside the 'dilemma zone' can neither stop safely before the line nor clear the box before red. Countdown V2I lets planners pick a smooth speed early!",
        formula: "t_cross = d_to_line / v   vs   t_green_left + t_yellow",
        note: "Smooth eco-approach avoids sudden braking and red-light running.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Traffic Light Countdown and Dilemma Zone Timing");
        ctx.stage.append(svg);

        let targetKmh = 45; // 15 .. 75
        let carX = 64;
        let timerSec = 5.0; // 5s green -> 2s yellow -> 3s red
        let running = false;
        let result = "";
        let rafId = null;
        let last = performance.now();

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 226, rx: 18, fill: "#334155" });
        ctx.shape(svg, "rect", { x: 454, y: 18, width: 10, height: 218, fill: "#ffffff" });
        for (let y = 26; y < 226; y += 30) {
          ctx.shape(svg, "rect", { x: 478, y, width: 58, height: 16, rx: 3, fill: "#f8fafc" });
        }

        // Traffic signal box
        ctx.shape(svg, "rect", { x: 462, y: 24, width: 92, height: 42, rx: 12, fill: "#0f172a", stroke: "#94a3b8", "stroke-width": 2 });
        const sigDot = ctx.shape(svg, "circle", { cx: 486, cy: 45, r: 12, fill: "#22c55e" });
        const sigTxt = ctx.shape(svg, "text", { x: 526, y: 50, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#f8fafc" }, "5.0s");

        const carG = ctx.shape(svg, "g", {});

        // Bottom speed control
        ctx.shape(svg, "rect", { x: 14, y: 256, width: 612, height: 126, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 318, width: 420, height: 14, rx: 7, fill: "#cbd5e1" });
        const spdTxt = ctx.shape(svg, "text", { x: 320, y: 292, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Cruise Speed: 45 km/h");
        const spdHandle = ctx.handle(svg, 320, 325, {
          color: "var(--accent)",
          r: 14,
          hitR: 26,
          label: "v",
          pulse: true,
          attrs: { "aria-label": "Drag approach speed before traffic light" },
          onDrag: (nx) => {
            targetKmh = Math.round(clamp(15 + ((nx - 110) / 420) * 60, 15, 75));
            render();
          },
        });

        function reset() {
          carX = 64;
          timerSec = 5.0;
          running = false;
          result = "";
        }

        function lightState() {
          if (timerSec > 2.0) return { name: "GREEN", color: "#22c55e", rem: timerSec - 2.0 };
          if (timerSec > 0) return { name: "YELLOW", color: "#eab308", rem: timerSec };
          return { name: "RED", color: "#ef4444", rem: 0 };
        }

        function tick(now) {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (running) {
            timerSec = Math.max(-3, timerSec - dt);
            const sig = lightState();
            const vPx = (targetKmh / 3.6) * 8.5;
            if (sig.name === "RED" && carX + 36 < 454 && carX + 36 > 420) {
              // Stopped at line
              running = false;
              result = "stopped";
              ctx.sfx.chime();
            } else {
              carX += vPx * dt;
              if (carX + 36 >= 460 && sig.name === "RED" && result === "") {
                result = "red_run";
                running = false;
                ctx.sfx.boing();
              } else if (carX > 556) {
                result = "cleared";
                running = false;
                ctx.sfx.win();
              }
            }
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(spdHandle, 110 + ((targetKmh - 15) / 60) * 420, 325);
          carG.replaceChildren();
          drawCarTop(ctx, carG, carX, 152, 0, { color: "var(--accent)", label: "EGO", w: 72, h: 36 });

          const sig = lightState();
          sigDot.setAttribute("fill", sig.color);
          sigTxt.textContent = sig.name === "RED" ? "RED" : `${fmt(sig.rem, 1)}s`;

          const distM = Math.max(0, (454 - (carX + 36)) / 8.5);
          const etaSec = safeDiv(distM, targetKmh / 3.6, 99);
          spdTxt.textContent = `Speed: ${targetKmh} km/h · ETA to line: ${fmt(etaSec, 1)} s`;

          if (result === "red_run") {
            ctx.status("Ran the red light! Slow down early or go faster before yellow ends.", "danger");
          } else if (result === "cleared") {
            ctx.status("Cleared the intersection cleanly on Green/Yellow!", "good");
          } else if (result === "stopped") {
            ctx.status("Stopped safely behind the white stop line!", "good");
          } else {
            ctx.status(`${sig.name} (${fmt(sig.rem, 1)}s) · ETA ${fmt(etaSec, 1)}s`, etaSec < Math.max(0, timerSec) ? "good" : "warn");
          }

          addReadout(ctx, [
            ["Signal", sig.name],
            ["Dist / ETA", `${fmt(distM, 1)} m / ${fmt(etaSec, 1)} s`],
            ["Approach", `${targetKmh} km/h`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Drive Timing", () => {
            reset();
            running = true;
            last = performance.now();
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("↺ Reset", () => { reset(); ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 2.8 · Winter Ice Braking Stretch
    {
      id: "winter-ice-braking",
      tier: "7-12",
      icon: "❄️",
      title: "Winter Ice Braking Stretch",
      prompt: "Switch road surfaces from Dry Asphalt to Black Ice and drag speed v to see braking distance explode as v²!",
      speech: {
        en: "Switch between dry asphalt, rain, snow, and black ice. Drag the launch speed up and watch braking distance stretch as speed squared divided by friction.",
        fr: "Passe de l'asphalte sec au verglas et augmente la vitesse pour voir la distance de freinage exploser en v au carré.",
        zh: "切换干燥路面、雨天、雪地和黑冰，拖动车速看看刹车距离怎样随速度平方急剧拉长。",
        yue: "切換乾地、落雨、雪地同黑冰，拖動車速睇吓煞車距離點樣隨速度平方急劇拉長。",
      },
      biggerIdea: {
        summary: "Kinetic energy ½mv² must be dissipated by tire friction μmg·d. So stopping distance grows with v² and inversely with grip μ—black ice (μ ≈ 0.12) multiplies stopping distance by 7×!",
        formula: "d_stop = v² / (2 μ g)   (Dry μ=0.85, Rain μ=0.55, Snow μ=0.30, Ice μ=0.12)",
        note: "Doubling speed quadruples stopping distance on every road surface.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Braking Distance Comparison on Dry, Rain, Snow, and Black Ice");
        ctx.stage.append(svg);

        const surfaces = {
          dry: { label: "Dry Asphalt", mu: 0.85, road: "#334155" },
          rain: { label: "Wet Rain", mu: 0.55, road: "#1e293b" },
          snow: { label: "Packed Snow", mu: 0.3, road: "#64748b" },
          ice: { label: "Black Ice", mu: 0.12, road: "#38bdf8" },
        };
        let surf = "dry";
        let speedKmh = 50; // 20 .. 90
        let carX = 64;
        let curV = 0;
        let running = false;
        let rafId = null;

        const roadRect = ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 222, rx: 18, fill: "#334155" });
        ctx.shape(svg, "line", { x1: 24, y1: 125, x2: 616, y2: 125, stroke: "#f8fafc", "stroke-width": 2.5, "stroke-dasharray": "14 12" });
        // Distance markers every 20m (1m = 3.5px from x=84)
        for (let m = 0; m <= 140; m += 20) {
          const mx = 84 + m * 3.5;
          ctx.shape(svg, "line", { x1: mx, y1: 196, x2: mx, y2: 214, stroke: "#f8fafc", "stroke-width": 2 });
          ctx.shape(svg, "text", { x: mx, y: 228, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#f8fafc" }, `${m}m`);
        }

        const predBar = ctx.shape(svg, "rect", { x: 84, y: 162, width: 60, height: 18, rx: 6, fill: "rgba(250,204,21,0.45)", stroke: "#fde047", "stroke-width": 2 });
        const carG = ctx.shape(svg, "g", {});

        ctx.shape(svg, "rect", { x: 14, y: 254, width: 612, height: 128, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 318, width: 420, height: 14, rx: 7, fill: "#cbd5e1" });
        const spdTxt = ctx.shape(svg, "text", { x: 320, y: 292, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Brake Entry Speed: 50 km/h");
        const spdHandle = ctx.handle(svg, 290, 325, {
          color: "#38bdf8",
          r: 14,
          hitR: 26,
          label: "v",
          pulse: true,
          attrs: { "aria-label": "Drag braking entry speed" },
          onDrag: (nx) => {
            speedKmh = Math.round(clamp(20 + ((nx - 110) / 420) * 70, 20, 90));
            if (!running) carX = 84;
            render();
          },
        });

        function calcStopM() {
          const v = speedKmh / 3.6;
          return (v * v) / (2 * surfaces[surf].mu * 9.81);
        }

        function tick() {
          if (running) {
            const decel = surfaces[surf].mu * 9.81;
            const dt = 0.03;
            curV = Math.max(0, curV - decel * dt);
            carX = Math.min(585, carX + curV * dt * 3.5);
            if (curV <= 0.05) {
              running = false;
              ctx.sfx.chime();
            }
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(spdHandle, 110 + ((speedKmh - 20) / 70) * 420, 325);
          const s = surfaces[surf];
          roadRect.setAttribute("fill", s.road);
          const stopM = calcStopM();
          predBar.setAttribute("width", clamp(stopM * 3.5, 8, 510).toFixed(1));

          carG.replaceChildren();
          drawCarTop(ctx, carG, carX, 134, 0, { color: "var(--accent)", label: "ABS", w: 58, h: 30 });

          spdTxt.textContent = `${s.label} (μ=${s.mu}) · ${speedKmh} km/h → Stop in ${fmt(stopM, 1)} m`;
          ctx.status(`${s.label}: braking distance = ${fmt(stopM, 1)} m`, stopM > 60 ? "danger" : stopM > 30 ? "warn" : "good");
          addReadout(ctx, [
            ["Surface μ", `${s.label} (${s.mu})`],
            ["Entry Speed", `${speedKmh} km/h`],
            ["Stopping Dist", `${fmt(stopM, 1)} m`],
          ]);
        }

        const surfChips = ctx.chipGroup(
          [
            { value: "dry", label: "Dry (0.85)" },
            { value: "rain", label: "Rain (0.55)" },
            { value: "snow", label: "Snow (0.30)" },
            { value: "ice", label: "Ice (0.12)" },
          ],
          "dry",
          (v) => {
            surf = v;
            running = false;
            carX = 84;
            render();
          },
        );
        ctx.controls.append(surfChips);
        ctrlRow(ctx, [
          ctx.btn("🛑 Brake Test!", () => {
            carX = 84;
            curV = speedKmh / 3.6;
            running = true;
            ctx.sfx.whoosh();
            render();
          }, { primary: true }),
          ctx.btn("↺ Reset", () => { running = false; carX = 84; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },
  ];

  S.registerUnit("self_driving", "u2-sensors-safety", chapters);
})();
