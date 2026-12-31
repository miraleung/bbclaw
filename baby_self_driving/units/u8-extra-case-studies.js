/* Unit 8 (Extra Material · Ages 3–6 to PhD): Real-World Case Studies & Challenge Labs (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySelfDrivingKit;
  const { clamp, safeDiv, fmt, wrapCtx, setHandlePos, addReadout, makeButton, ctrlRow, drawCarTop, drawArrow } = K;

  const chapters = [
    // 8.1 · Case Study (3-6): San Francisco Foggy Bridge Sensor Fusion
    {
      id: "waymo-sf-foggy-bridge",
      tier: "3-6",
      isExtra: true,
      icon: "🌉",
      title: "Case Study: SF Foggy Bridge",
      prompt: "Sweep thick Golden Gate fog over the bridge and switch Camera, LiDAR, or Radar to spot the stopped car!",
      speech: {
        en: "Drag the San Francisco fog bank across the bridge and switch between Camera, LiDAR, and Radar to see which sensor shines right through thick fog!",
        fr: "Fais glisser le brouillard sur le pont et compare Caméra, LiDAR et Radar pour repérer la voiture arrêtée.",
        zh: "把旧金山大雾拖过金门大桥，切换摄像头、激光雷达和毫米波雷达，看看谁能穿透浓雾发现前车！",
        yue: "將三藩市大霧拖過金門大橋，切換鏡頭、激光雷達同毫米波雷達，睇吓邊個睇穿濃霧！",
      },
      biggerIdea: {
        summary: "Coastal fog droplets scatter visible camera light and bounce short-wavelength LiDAR lasers back as mist noise. Millimeter-wave radar (λ ≈ 4 mm) passes right around tiny 10 µm fog droplets to spot stopped cars ahead!",
        formula: "λ_cam ≈ 0.5 µm < d_fog  |  λ_radar ≈ 4000 µm >> d_fog",
        note: "Sensor diversity lets bridge shuttles brake safely even when visibility drops to 10 meters.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("San Francisco Foggy Bridge Multi-Sensor Comparison");
        ctx.stage.append(svg);

        let fogLevel = 0.75; // 0 .. 1
        let sensor = "camera"; // camera | lidar | radar

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        // Bridge towers silhouette + road deck
        ctx.shape(svg, "line", { x1: 180, y1: 24, x2: 180, y2: 150, stroke: "#dc2626", "stroke-width": 10 });
        ctx.shape(svg, "line", { x1: 480, y1: 24, x2: 480, y2: 150, stroke: "#dc2626", "stroke-width": 10 });
        ctx.shape(svg, "path", { d: "M 14 100 Q 180 40 180 40 Q 330 140 480 40 L 626 100", fill: "none", stroke: "#ef4444", "stroke-width": 3 });
        ctx.shape(svg, "rect", { x: 14, y: 148, width: 612, height: 140, rx: 10, fill: "#334155" });
        ctx.shape(svg, "line", { x1: 24, y1: 218, x2: 616, y2: 218, stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "16 12" });

        // Stopped car ahead at x=470
        const stoppedG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, stoppedG, 470, 218, 0, { color: "#f97316", label: "STOPPED", w: 94, h: 38, lidar: false });
        const stoppedLabel = stoppedG.querySelector("text");
        const fogOverlay = ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#cbd5e1", opacity: 0.72, "pointer-events": "none" });
        const sensorBeam = ctx.shape(svg, "polygon", { fill: "rgba(56,189,248,0.28)", stroke: "#38bdf8", "stroke-width": 2 });
        const lockBox = ctx.shape(svg, "rect", { x: 416, y: 190, width: 108, height: 56, rx: 10, fill: "none", stroke: "#22c55e", "stroke-width": 3, "stroke-dasharray": "5 4" });
        const lockBadge = K.callout(ctx, svg, 470, 170, "STOPPED CAR", { dark: true, fontSize: 10.5, padX: 7, padY: 3, color: "#4ade80", stroke: "#22c55e" });
        drawCarTop(ctx, svg, 94, 218, 0, { color: "var(--accent)", label: "EGO", w: 68, h: 34 });

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const fTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Golden Gate Fog Density: 75%");
        const fHandle = ctx.handle(svg, 425, 350, {
          color: "#0284c7",
          r: 13,
          hitR: 25,
          label: "🌫",
          pulse: true,
          attrs: { "aria-label": "Drag bridge fog density" },
          onDrag: (nx) => {
            fogLevel = clamp((nx - 110) / 420, 0, 1);
            render();
          },
        });

        function render() {
          setHandlePos(fHandle, 110 + fogLevel * 420, 350);
          fogOverlay.setAttribute("opacity", (fogLevel * 0.84).toFixed(2));

          const rangeFactor = sensor === "radar" ? 1.0 : sensor === "lidar" ? clamp(1 - fogLevel * 0.65, 0.25, 1) : clamp(1 - fogLevel * 0.88, 0.12, 1);
          const beamEnd = 128 + rangeFactor * 360;
          sensorBeam.setAttribute("points", `128,218 ${beamEnd.toFixed(1)},168 ${beamEnd.toFixed(1)},268`);
          const beamCol = sensor === "radar" ? "#22c55e" : sensor === "lidar" ? "#38bdf8" : "#facc15";
          sensorBeam.setAttribute("stroke", beamCol);
          sensorBeam.setAttribute("fill", sensor === "radar" ? "rgba(34,197,94,0.22)" : "rgba(56,189,248,0.22)");

          const detected = beamEnd >= 435;
          lockBox.setAttribute("opacity", detected ? "1" : "0");
          lockBadge.g.setAttribute("opacity", detected ? "1" : "0");
          if (stoppedLabel) {
            stoppedLabel.setAttribute("opacity", detected || fogLevel < 0.35 ? "1" : "0");
          }
          if (detected) {
            svg.insertBefore(stoppedG, lockBox);
          } else {
            svg.insertBefore(stoppedG, fogOverlay);
          }

          fTxt.textContent = `Fog: ${Math.round(fogLevel * 100)}% · ${sensor.toUpperCase()} Range = ${Math.round(rangeFactor * 120)} m`;
          ctx.status(
            detected ? `${sensor.toUpperCase()} sees the stopped car through fog! Safe brake!` : `Fog blocks ${sensor.toUpperCase()}! Switch to Radar!`,
            detected ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Active Sensor", sensor.toUpperCase()],
            ["Fog Density", `${Math.round(fogLevel * 100)}%`],
            ["Target Lock", detected ? "Locked (Safe)" : "Blinded!"],
          ]);
        }

        const sChips = ctx.chipGroup(
          [
            { value: "camera", label: "📷 Camera" },
            { value: "lidar", label: "📡 LiDAR" },
            { value: "radar", label: "📶 Radar" },
          ],
          "camera",
          (v) => { sensor = v; render(); },
        );
        ctx.controls.append(sChips);
        render();
      },
    },

    // 8.2 · Case Study (7-12): Formula Student Driverless (FSD) Cone SLAM
    {
      id: "fsd-cone-slam",
      tier: "7-12",
      isExtra: true,
      icon: "🏎️",
      title: "Case Study: Formula Cone SLAM",
      prompt: "Drag the blue left cones and yellow right cones to reshape the hairpin and see the racing centerline adapt!",
      speech: {
        en: "Drag the blue and yellow track cones to bend the Formula Student chicane and watch Delaunay midpoint planning compute a smooth racing line.",
        fr: "Déplace les cônes bleus et jaunes pour remodeler la chicane et voir la trajectoire de course s'adapter automatiquement.",
        zh: "拖动蓝色左边界锥桶和黄色右边界锥桶改变赛道弯度，实时观察无人方程式赛车中线与最优走线生成。",
        yue: "拖動藍色左邊雪糕筒同黃色右邊雪糕筒改彎形狀，睇吓無人駕駛方程式賽車線點樣即時計算。",
      },
      biggerIdea: {
        summary: "Formula Student Driverless cars map blue cones (left edge) and yellow cones (right edge) via LiDAR+camera SLAM, triangulate pairs with Delaunay edges, and smooth the midpoints into a high-speed apex line.",
        formula: "Midpoint_i = 0.5 · (Cone_Blue + Cone_Yellow)   ⇒   Min-Curvature Apex",
        note: "Smooth apex lines carry higher cornering speed within tire friction limits.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Formula Student Driverless Cone SLAM and Apex Racing Line");
        ctx.stage.append(svg);

        const blueCones = [{ x: 180, y: 120 }, { x: 320, y: 100 }, { x: 460, y: 130 }];
        const yellowCones = [{ x: 180, y: 260 }, { x: 320, y: 240 }, { x: 460, y: 270 }];

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        const triG = ctx.shape(svg, "g", {});
        const centerPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4.5, "stroke-linecap": "round" });
        drawCarTop(ctx, svg, 88, 195, 0, { color: "#dc2626", label: "FSD", w: 48, h: 22 });

        const bHandles = blueCones.map((c, i) =>
          ctx.handle(svg, c.x, c.y, {
            color: "#38bdf8",
            r: 12,
            hitR: 25,
            label: "B",
            pulse: i === 1,
            attrs: { "aria-label": `Drag blue left cone ${i + 1}` },
            onDrag: (nx, ny) => { c.x = clamp(nx, 140, 560); c.y = clamp(ny, 44, 190); render(); },
          }),
        );
        const yHandles = yellowCones.map((c, i) =>
          ctx.handle(svg, c.x, c.y, {
            color: "#facc15",
            r: 12,
            hitR: 25,
            label: "Y",
            attrs: { "aria-label": `Drag yellow right cone ${i + 1}` },
            onDrag: (nx, ny) => { c.x = clamp(nx, 140, 560); c.y = clamp(ny, 200, 356); render(); },
          }),
        );

        function render() {
          blueCones.forEach((c, i) => setHandlePos(bHandles[i], c.x, c.y));
          yellowCones.forEach((c, i) => setHandlePos(yHandles[i], c.x, c.y));
          triG.replaceChildren();

          const mids = [[112, 195]];
          let minWidth = Infinity;
          for (let i = 0; i < 3; i++) {
            const b = blueCones[i], y = yellowCones[i];
            ctx.shape(triG, "line", { x1: b.x, y1: b.y, x2: y.x, y2: y.y, stroke: "rgba(148,163,184,0.4)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
            const mx = (b.x + y.x) / 2, my = (b.y + y.y) / 2;
            mids.push([mx, my]);
            minWidth = Math.min(minWidth, Math.hypot(b.x - y.x, b.y - y.y) / 24);
            ctx.shape(triG, "circle", { cx: mx.toFixed(1), cy: my.toFixed(1), r: 5, fill: "#4ade80" });
          }
          mids.push([568, (blueCones[2].y + yellowCones[2].y) / 2]);
          centerPath.setAttribute("d", mids.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          ctx.status(`Cone SLAM Track · Narrowest gate ${fmt(minWidth, 1)} m · Racing path live!`, minWidth > 2.6 ? "good" : "warn");
          addReadout(ctx, [
            ["Mapped Cones", "3 Blue + 3 Yellow"],
            ["Min Gate Width", `${fmt(minWidth, 1)} m`],
            ["Target Speed", `${Math.round(clamp(minWidth * 18, 25, 85))} km/h`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🏁 Chicane Preset", () => {
            blueCones[0] = { x: 190, y: 76 }; yellowCones[0] = { x: 190, y: 210 };
            blueCones[1] = { x: 330, y: 155 }; yellowCones[1] = { x: 330, y: 310 };
            blueCones[2] = { x: 470, y: 80 }; yellowCones[2] = { x: 470, y: 225 };
            ctx.sfx.chime();
            render();
          }, { primary: true }),
          ctx.btn("↺ Straight Gate", () => {
            blueCones[0] = { x: 180, y: 120 }; yellowCones[0] = { x: 180, y: 260 };
            blueCones[1] = { x: 320, y: 120 }; yellowCones[1] = { x: 320, y: 260 };
            blueCones[2] = { x: 460, y: 120 }; yellowCones[2] = { x: 460, y: 260 };
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 8.3 · Case Study (HS): Truck Platooning Aerodynamic Draft Spacing
    {
      id: "truck-platooning-draft",
      tier: "hs",
      isExtra: true,
      icon: "🚛",
      title: "Case Study: Truck Platoon Draft",
      prompt: "Drag the follower semi closer behind the lead truck to cut aero drag—without breaking V2V string stability!",
      speech: {
        en: "Drag the trailing freight truck closer into the aerodynamic slipstream pocket to slash fuel burn, while keeping V2V cooperative cruise string-stable.",
        fr: "Rapproche le second camion dans la poche d'aspiration pour réduire la traînée aérodynamique tout en gardant la stabilité CACC.",
        zh: "把后方卡车拖近前车尾流减阻区以降低风阻油耗，同时验证车队V2V队列弦稳定性。",
        yue: "拖近後面貨車入去氣流尾流區減少風阻慳油，同時守住V2V車隊穩定性。",
      },
      biggerIdea: {
        summary: "Drafting 8–12 m behind a lead semi cuts aerodynamic drag on trailing trucks by 25–40%. Cooperative ACC (CACC) broadcasts lead-truck braking instantly via V2V so short headways remain string-stable (||G(jω)||_∞ ≤ 1).",
        formula: "F_aero = ½ ρ C_d(d) A v²   |   String Stable iff ||a_{i} / a_{i−1}||_∞ ≤ 1",
        note: "Without V2V preview, radar-only ACC amplifies braking waves down a tight platoon!",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Autonomous Semi-Truck Platoon Aerodynamic Drafting and CACC");
        ctx.stage.append(svg);

        let gapM = 12; // 4 .. 35 m
        let caccV2V = true;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "line", { x1: 24, y1: 180, x2: 616, y2: 180, stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "16 14" });
        const slipPoly = ctx.shape(svg, "polygon", { fill: "rgba(56,189,248,0.22)", stroke: "#38bdf8", "stroke-width": 1.5, "stroke-dasharray": "5 4" });
        // Lead semi at x = 490
        ctx.shape(svg, "rect", { x: 430, y: 108, width: 148, height: 48, rx: 8, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 504, y: 136, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, "LEAD SEMI");

        const followRect = ctx.shape(svg, "rect", { x: 200, y: 108, width: 148, height: 48, rx: 8, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        const followTxt = ctx.shape(svg, "text", { x: 274, y: 136, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent-on)" }, "FOLLOW");
        const v2vArc = ctx.shape(svg, "path", { fill: "none", stroke: "#22d3ee", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const gTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Platoon Gap: 12 m");
        const gHandle = ctx.handle(svg, 230, 350, {
          color: "#38bdf8",
          r: 13,
          hitR: 25,
          label: "d",
          pulse: true,
          attrs: { "aria-label": "Drag platoon spacing gap" },
          onDrag: (nx) => {
            gapM = Math.round(clamp(4 + ((nx - 110) / 420) * 31, 4, 35));
            render();
          },
        });

        function render() {
          setHandlePos(gHandle, 110 + ((gapM - 4) / 31) * 420, 350);
          const followRight = 430 - gapM * 6.5;
          const followX = clamp(followRight - 148, 28, 390);
          followRect.setAttribute("x", followX.toFixed(1));
          followTxt.setAttribute("x", (followX + 74).toFixed(1));
          slipPoly.setAttribute("points", `430,110 430,154 ${(followX + 148).toFixed(1)},142 ${(followX + 148).toFixed(1)},122`);

          v2vArc.setAttribute("opacity", caccV2V ? "1" : "0");
          v2vArc.setAttribute("d", `M 504 104 Q ${(followX + 74 + 504) / 2} 54 ${(followX + 74).toFixed(1)} 104`);

          const dragDropPct = Math.round(clamp(42 * Math.exp(-gapM / 15), 4, 38));
          const stringStable = caccV2V ? gapM >= 8 : gapM >= 22;
          gTxt.textContent = `Gap: ${gapM} m · Aero Drag Savings: −${dragDropPct}% · ${stringStable ? "String Stable" : "Unstable!"}`;

          ctx.status(
            stringStable ? `Platoon saving −${dragDropPct}% aero drag cleanly at ${gapM} m!` : `Gap ${gapM} m unstable without V2V CACC!`,
            stringStable ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Gap Spacing", `${gapM} m`],
            ["Drag Savings", `-${dragDropPct}% C_d`],
            ["String Stability", stringStable ? "Stable (||G|| ≤ 1)" : "Wave Amplify!"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("📡 Toggle V2V CACC", () => { caccV2V = !caccV2V; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("Sweet Spot (10 m)", () => { gapM = 10; caccV2V = true; ctx.sfx.win(); render(); }),
        ]);

        render();
      },
    },

    // 8.4 · Challenge Lab (UG): Thread an Occluded Crosswalk at 15 m/s with Zero RSS/CBF Violation
    {
      id: "challenge-occluded-crosswalk",
      tier: "ug",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: 15 m/s Crosswalk",
      prompt: "Challenge Lab: Thread the occluded crosswalk starting at 15 m/s! Tune caution braking distance so h(x) ≥ 0!",
      speech: {
        en: "Challenge Lab: your car approaches an occluded crosswalk at fifteen meters per second. Drag the pre-brake marker and tune CBF gain to clear safely with zero RSS violation.",
        fr: "Défi : approche un passage piéton masqué à quinze mètres par seconde et règle le freinage préventif sans violer RSS ni CBF.",
        zh: "挑战实验：以每秒15米速度驶向遮挡斑马线！调节预减速起始点与CBF安全增益，确保全程零RSS违规通过。",
        yue: "挑戰任務：以每秒15米駛向遮擋斑馬線！調較預先減速點同CBF安全增益，做到零違規安全通過。",
      },
      biggerIdea: {
        summary: "At 15 m/s (54 km/h), stopping requires d_stop = v²/(2a_max) ≈ 22.5 m plus reaction margin. To pass an occluded zone with zero RSS/CBF violation, the car must shed speed BEFORE the shadow line-of-sight opens.",
        formula: "h(x) = d_crosswalk − d_RSS(v) ≥ 0   ∀ t ∈ [0, T]",
        note: "Try setting the pre-brake trigger ≥ 34 m ahead of the crosswalk!",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Challenge Lab: Occluded Crosswalk at 15 m/s with Zero RSS Violation");
        ctx.stage.append(svg);

        let triggerM = 20; // 10 .. 46 m before crosswalk (crosswalk at 500)
        let carX = 48; // starts at 50m out (1m = 9px, crosswalk = 498)
        let vMs = 15;
        let running = false;
        let minH = 10;
        let runnerY = 64;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#334155" });
        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 52, rx: 12, fill: "#94a3b8" });
        for (let y = 76; y < 276; y += 28) {
          ctx.shape(svg, "rect", { x: 498, y, width: 58, height: 15, rx: 3, fill: "#f8fafc" });
        }
        ctx.shape(svg, "rect", { x: 310, y: 76, width: 150, height: 52, rx: 10, fill: "#eab308", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 385, y: 106, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#111" }, "🚚 Blind Truck");

        const runnerTxt = ctx.shape(svg, "text", { x: 522, y: runnerY, "text-anchor": "middle", "font-size": 28 }, "🏃");
        const trigLine = ctx.shape(svg, "line", { x1: 300, y1: 148, x2: 300, y2: 276, stroke: "#facc15", "stroke-width": 3, "stroke-dasharray": "6 4" });
        const carG = ctx.shape(svg, "g", {});

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const tTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Caution Pre-Brake Trigger: 20 m ahead");
        const tHandle = ctx.handle(svg, 226, 350, {
          color: "#f97316",
          r: 13,
          hitR: 25,
          label: "B",
          pulse: true,
          attrs: { "aria-label": "Drag pre-brake trigger distance ahead of crosswalk" },
          onDrag: (nx) => {
            triggerM = Math.round(clamp(10 + ((nx - 110) / 420) * 36, 10, 46));
            if (!running) reset();
            render();
          },
        });

        function reset() {
          carX = 48;
          vMs = 15;
          runnerY = 64;
          minH = 10;
          running = false;
        }

        function tick() {
          if (running) {
            const distM = Math.max(0, (498 - (carX + 26)) / 9);
            const dt = 0.03;
            if (distM <= triggerM && vMs > 0) {
              vMs = Math.max(0, vMs - 4.8 * dt);
            }
            if (distM < 28 && runnerY < 210) runnerY += 2.2;
            carX += vMs * dt * 9;

            const dRss = 2 + (vMs * vMs) / 10;
            const h = distM - dRss;
            minH = Math.min(minH, h);

            if (vMs <= 0.1 || carX + 26 >= 498) {
              running = false;
              ctx.sfx[minH >= 0 && carX + 26 < 498 ? "win" : "boing"]();
            }
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(tHandle, 110 + ((triggerM - 10) / 36) * 420, 350);
          const trigPx = clamp(498 - triggerM * 9, 44, 480);
          trigLine.setAttribute("x1", trigPx.toFixed(1));
          trigLine.setAttribute("x2", trigPx.toFixed(1));
          runnerTxt.setAttribute("y", runnerY.toFixed(1));

          carG.replaceChildren();
          drawCarTop(ctx, carG, carX, 212, 0, { color: "var(--accent)", label: "15m/s", w: 68, h: 28 });

          const passed = !running && carX > 120 && minH >= 0 && carX + 26 < 498;
          const failed = !running && (minH < 0 || carX + 26 >= 498);
          tTxt.textContent = `Pre-Brake Trigger: ${triggerM} m ahead · Speed: ${fmt(vMs, 1)} m/s`;

          if (passed) {
            ctx.status(`CHALLENGE CLEARED! Min RSS barrier h = +${fmt(minH, 2)} m!`, "good");
          } else if (failed) {
            ctx.status(`RSS Violation! Min h = ${fmt(minH, 2)} m — drag trigger ≥ 32 m!`, "danger");
          } else {
            ctx.status(`Pre-brake ${triggerM} m ahead · Hit Run Challenge!`);
          }
          addReadout(ctx, [
            ["Trigger Dist", `${triggerM} m`],
            ["Live Speed", `${fmt(vMs, 1)} m/s`],
            ["Min RSS h(x)", `${fmt(minH, 2)} m`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🏆 Run Challenge", () => { reset(); running = true; ctx.sfx.pop(); render(); }, { primary: true }),
          ctx.btn("↺ Reset", () => { reset(); ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 8.5 · Case Study (UG): Autonomous Snowplow GPS-Denied LiDAR Poles
    {
      id: "autonomous-snowplow-poles",
      tier: "ug",
      isExtra: true,
      icon: "🚜",
      title: "Case Study: GPS-Denied Snowplow",
      prompt: "Blizzard whiteout! Drag the snowplow off-center and lock onto high-reflectivity snow poles to stay on the mountain pass!",
      speech: {
        en: "In a mountain whiteout where lane paint is buried under snow, drag the snowplow laterally and toggle LiDAR retro-reflective pole localization to stay centered.",
        fr: "Dans le blizzard sans lignes visibles, déplace le chasse-neige et active la localisation LiDAR par poteaux réfléchissants.",
        zh: "暴风雪掩埋了车道线且峡谷没有GPS信号，拖动扫雪车位置并开启高反光雪杆激光雷达定位保持居中。",
        yue: "大風雪遮晒啲線又無GPS，拖動鏟雪車再開高反光雪柱激光雷達定位守住山路中心。",
      },
      biggerIdea: {
        summary: "When snow buries lane markings and steep cliffs block GPS, autonomous snowplows match LiDAR high-intensity returns from roadside retro-reflective snow poles against a prior pole map!",
        formula: "min_{Δy, Δθ} Σ || R(Δθ) p_pole + Δt − m_pole ||²",
        note: "Retro-reflective sleeves pop out with >3× LiDAR intensity even through swirling snow flurries.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("GPS-Denied Snowplow Matching High-Reflectivity Roadside Poles");
        ctx.stage.append(svg);

        let plowY = 232; // center = 200
        let poleLock = true;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#334155" });
        // Snow-covered pass (no lane paint) + roadside reflector poles
        ctx.shape(svg, "rect", { x: 14, y: 110, width: 612, height: 180, fill: "#e2e8f0" });
        ctx.shape(svg, "text", { x: 320, y: 132, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#475569" }, "Snow-Buried Mountain Pass (Zero Paint / Zero GPS)");

        const poles = [
          { x: 140, y: 98 }, { x: 280, y: 98 }, { x: 420, y: 98 }, { x: 560, y: 98 },
          { x: 140, y: 302 }, { x: 280, y: 302 }, { x: 420, y: 302 }, { x: 560, y: 302 },
        ];
        const raysG = ctx.shape(svg, "g", {});
        poles.forEach((p) => {
          ctx.shape(svg, "circle", { cx: p.x, cy: p.y, r: 7, fill: "#ef4444", stroke: "#fde047", "stroke-width": 2.5 });
        });

        const plowHandle = ctx.handle(svg, 160, plowY, {
          color: "#f97316",
          r: 18,
          hitR: 28,
          label: "🚜",
          pulse: true,
          attrs: { "aria-label": "Drag snowplow lateral offset in whiteout" },
          onDrag: (px, py) => {
            plowY = clamp(py, 128, 272);
            render();
          },
        });

        function render() {
          setHandlePos(plowHandle, 160, plowY);
          raysG.replaceChildren();
          if (poleLock) {
            poles.forEach((p) => {
              ctx.shape(raysG, "line", { x1: 160, y1: plowY.toFixed(1), x2: p.x, y2: p.y, stroke: "#0284c7", "stroke-width": 2, "stroke-dasharray": "5 3" });
            });
          }

          const offM = (plowY - 200) / 28;
          const locErr = poleLock ? 0.08 : 2.4;
          ctx.status(
            poleLock ? `Pole-SLAM Locked (±${locErr} m) · Pass offset ${fmt(offM, 2)} m` : `GPS-Denied Drift! Turn Pole Matching ON!`,
            poleLock ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Pole Localization", poleLock ? "Locked (±8 cm)" : "Lost (Whiteout!)"],
            ["Lateral Offset", `${offM >= 0 ? "+" : ""}${fmt(offM, 2)} m`],
            ["Reflector Hits", poleLock ? "8 / 8 Poles" : "Ignored"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("📡 Toggle Pole Lock", () => { poleLock = !poleLock; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("🎯 Center Pass", () => { plowY = 200; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 8.6 · Case Study (MS): Lunar Rover Delayed-Teleop Hazard Avoidance
    {
      id: "lunar-rover-delayed-teleop",
      tier: "ms",
      isExtra: true,
      icon: "🌕",
      title: "Case Study: Lunar Teleop Delay",
      prompt: "Feel the 2.6 s Earth-Moon radio delay! Toggle On-Board Autonomy to dodge the deep crater automatically.",
      speech: {
        en: "Drive the lunar rover with a two-point-six second Earth-Moon radio delay, then turn on onboard hazard autonomy so it dodges boulders and craters in real time.",
        fr: "Pilote le rover lunaire avec un délai Terre-Lune de 2,6 secondes, puis active l'autonomie locale pour éviter les cratères à temps.",
        zh: "体验地月之间2.6秒的通信往返延迟！开启月球车本地自主避障，看它如何实时绕开陨石坑。",
        yue: "感受地球同月球之間2.6秒通訊延遲！開啟月球車本地自主避障，睇吓點樣即時避開隕石坑。",
      },
      biggerIdea: {
        summary: "Light takes 1.28 s each way between Earth and the Moon (RTT ≈ 2.56 s). A rover driven blindly from Houston travels several meters into a crater before a human sees the edge—making local stereo + hazard autonomy essential!",
        formula: "Δt_RTT = 2 · d_Moon / c ≈ 2.56 s   ⇒   d_blind = v · Δt_RTT",
        note: "Human teleoperators send high-level waypoints; onboard autonomy picks safe local paths.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Lunar Rover 2.56 Second Earth-Moon Teleop Delay");
        ctx.stage.append(svg);

        let localAuto = true;
        let roverX = 78;
        let roverY = 200;
        let targetY = 200;
        let crater = { x: 350, y: 200, r: 46 };
        let running = false;
        let hit = false;
        let delayTimer = null;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "circle", { cx: crater.x, cy: crater.y, r: crater.r, fill: "#0f172a", stroke: "#94a3b8", "stroke-width": 3, "stroke-dasharray": "6 4" });
        ctx.shape(svg, "text", { x: crater.x, y: crater.y + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1" }, "CRATER");
        const pathPreview = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 3, "stroke-dasharray": "5 4" });
        const roverG = ctx.shape(svg, "g", {});

        const steerHandle = ctx.handle(svg, 520, targetY, {
          color: "#facc15",
          r: 13,
          hitR: 25,
          label: "★",
          pulse: true,
          attrs: { "aria-label": "Drag lunar teleop goal Y" },
          onDrag: (px, py) => {
            const nextY = clamp(py, 56, 344);
            if (localAuto) {
              targetY = nextY;
              render();
            } else {
              // Simulate 1.2s command lag
              clearTimeout(delayTimer);
              delayTimer = setTimeout(() => { targetY = nextY; render(); }, 950);
            }
          },
        });
        ctx.onCleanup(() => clearTimeout(delayTimer));

        function reset() {
          roverX = 78;
          roverY = 200;
          hit = false;
          running = false;
        }

        function tick() {
          if (running) {
            let aimY = targetY;
            if (localAuto) {
              const distC = Math.hypot(roverX - crater.x, roverY - crater.y);
              if (distC < 125 && roverX < crater.x + 20) {
                aimY = roverY <= crater.y ? 96 : 304;
              }
            }
            roverX += 2.4;
            roverY += clamp((aimY - roverY) * 0.08, -2.5, 2.5);
            if (Math.hypot(roverX - crater.x, roverY - crater.y) < crater.r - 4) {
              hit = true;
              running = false;
              ctx.sfx.boing();
            } else if (roverX >= 566) {
              running = false;
              ctx.sfx.win();
            }
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(steerHandle, 520, targetY);
          roverG.replaceChildren();
          drawCarTop(ctx, roverG, roverX, roverY, 0, { color: "var(--accent)", label: "ROVER", w: 68, h: 28 });
          pathPreview.setAttribute("d", localAuto ? `M ${roverX.toFixed(1)} ${roverY.toFixed(1)} Q 350 96 566 ${targetY.toFixed(1)}` : `M ${roverX.toFixed(1)} ${roverY.toFixed(1)} L 566 ${targetY.toFixed(1)}`);

          ctx.status(
            hit ? "Fell into crater during 2.6s Earth-Moon lag! Enable Local Autonomy!" : localAuto ? "Local Stereo Hazard Avoidance active (0 ms local reflex)" : "Delayed Earth Teleop (2.6s RTT lag!)",
            hit ? "danger" : localAuto ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Mode", localAuto ? "Local Auto-Dodge" : "2.6s Teleop Lag"],
            ["Radio RTT", "2.56 s (Earth-Moon)"],
            ["Rover State", hit ? "Crater Trap!" : roverX >= 560 ? "Safe Goal!" : "Traversing"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Drive Traverse", () => { reset(); running = true; ctx.sfx.pop(); render(); }, { primary: true }),
          ctx.btn("🤖 Local Autonomy", () => { localAuto = !localAuto; ctx.sfx.chime(); render(); }),
        ]);

        render();
      },
    },

    // 8.7 · Case Study (MS): Indy Autonomous Challenge 170 mph Oval Overtaking
    {
      id: "indy-autonomous-overtaking",
      tier: "ms",
      isExtra: true,
      icon: "🏁",
      title: "Case Study: 170 mph Indy Pass",
      prompt: "Drag your overtaking arc inside the banked oval while keeping combined tire grip a_x² + a_y² ≤ (μg)²!",
      speech: {
        en: "Adjust your high-speed overtaking speed and pass gap on the banked oval without exceeding the tire friction circle.",
        fr: "Ajuste ta vitesse de dépassement sur l'ovale incliné sans dépasser le cercle de friction des pneus.",
        zh: "调整印第无人赛车在倾斜赛道上的超车速度和横向变道幅度，防止超出轮胎摩擦圆极限。",
        yue: "調較印第無人賽車喺斜彎賽道嘅超車速度同切線幅度，唔好超過輪胎摩擦圓極限。",
      },
      biggerIdea: {
        summary: "At 170 mph (76 m/s), aerodynamic downforce + banked track angle increase vertical tire load F_z, expanding the friction circle—yet sudden steering plus throttle still breaks traction if √(a_x² + a_y²) > μ g_eff!",
        formula: "√(a_x² + a_y²) ≤ μ · (g cosθ + (v²/R) sinθ + F_down/m)",
        note: "Smooth progressive passes keep lateral jerk low near the outside SAFER barrier.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Indy Autonomous Challenge 170 mph Friction Circle Overtake");
        ctx.stage.append(svg);

        let passSpeedMph = 170; // 120 .. 195
        let passSharpness = 0.45; // 0.15 .. 1.0

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#1e293b" });
        // Oval track top lane & bottom lane + friction circle inset
        ctx.shape(svg, "rect", { x: 24, y: 46, width: 396, height: 210, rx: 16, fill: "#334155", stroke: "#ef4444", "stroke-width": 3 });
        ctx.shape(svg, "line", { x1: 30, y1: 151, x2: 414, y2: 151, stroke: "#f8fafc", "stroke-width": 2, "stroke-dasharray": "12 10" });
        drawCarTop(ctx, svg, 240, 194, 0, { color: "#f97316", label: "OPP", w: 48, h: 22, lidar: false });
        drawCarTop(ctx, svg, 88, 194, 0, { color: "var(--accent)", label: "INDY", w: 48, h: 22 });

        const passPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22d3ee", "stroke-width": 4 });

        // Friction circle gauge on right
        ctx.shape(svg, "rect", { x: 436, y: 46, width: 176, height: 210, rx: 16, fill: "#0f172a", stroke: "#334155" });
        ctx.shape(svg, "text", { x: 524, y: 70, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "Friction Circle");
        const gripCircle = ctx.shape(svg, "circle", { cx: 524, cy: 160, r: 64, fill: "rgba(34,197,94,0.14)", stroke: "#22c55e", "stroke-width": 2.5 });
        const accelDot = ctx.shape(svg, "circle", { cx: 524, cy: 120, r: 8, fill: "#38bdf8", stroke: "#fff", "stroke-width": 2 });

        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const iTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Overtake Speed: 170 mph");
        const vHandle = ctx.handle(svg, 390, 350, {
          color: "#ef4444",
          r: 13,
          hitR: 25,
          label: "v",
          pulse: true,
          attrs: { "aria-label": "Drag Indy overtaking speed" },
          onDrag: (nx) => {
            passSpeedMph = Math.round(clamp(120 + ((nx - 110) / 420) * 75, 120, 195));
            render();
          },
        });

        function render() {
          setHandlePos(vHandle, 110 + ((passSpeedMph - 120) / 75) * 420, 350);
          const midX = 240 - passSharpness * 60;
          passPath.setAttribute("d", `M 112 194 C ${midX.toFixed(1)} 194, ${(midX + 40).toFixed(1)} 104, 386 104`);

          const vMs = passSpeedMph * 0.447;
          const ayG = ((vMs * vMs) / 320) * (0.6 + passSharpness * 0.7) / 9.81;
          const axG = 0.45;
          const totalG = Math.hypot(axG, ayG);
          const maxG = 1.85;
          const overGrip = totalG > maxG;

          const dotY = clamp(160 - ayG * 34, 96, 224);
          const dotX = clamp(524 + axG * 34, 460, 588);
          accelDot.setAttribute("cx", dotX.toFixed(1));
          accelDot.setAttribute("cy", dotY.toFixed(1));
          accelDot.setAttribute("fill", overGrip ? "#ef4444" : "#38bdf8");
          gripCircle.setAttribute("stroke", overGrip ? "#ef4444" : "#22c55e");

          iTxt.textContent = `Speed: ${passSpeedMph} mph · Combined Grip: ${fmt(totalG, 2)} g / ${maxG} g limit`;
          ctx.status(
            overGrip ? `Tire Grip Exceeded (${fmt(totalG, 2)} g > ${maxG} g)! Ease steering or speed!` : `Clean 170+ mph slipstream pass (${fmt(totalG, 2)} g)!`,
            overGrip ? "danger" : "good",
          );
          addReadout(ctx, [
            ["Pass Speed", `${passSpeedMph} mph`],
            ["Combined Grip", `${fmt(totalG, 2)} g`],
            ["Limit μ·g_eff", `${maxG} g`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("Smooth Line", () => { passSharpness = 0.25; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("Sharp Dive", () => { passSharpness = 0.95; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 8.8 · Case Study (HS): Emergency-Vehicle Siren Acoustic + Visual Yield
    {
      id: "emergency-siren-yield",
      tier: "hs",
      isExtra: true,
      icon: "🚑",
      title: "Case Study: Siren DOA Yield",
      prompt: "Drag the ambulance around the car to measure acoustic microphone time-delay Δt and pull over right!",
      speech: {
        en: "Move the flashing ambulance around the car to see twin roof microphones compute sound direction of arrival and trigger a safe right-shoulder pull-over.",
        fr: "Déplace l'ambulance autour de la voiture pour voir les microphones calculer la direction de la sirène et déclencher le rangement à droite.",
        zh: "把警笛闪烁的救护车拖到周围不同方位，观察车顶双麦克风如何计算声波到达时间差并安全靠右避让。",
        yue: "將閃燈響號嘅救護車拖到唔同方向，睇吓車頂雙咪點樣測出聲波到達方向再靠右讓路。",
      },
      biggerIdea: {
        summary: "Before an ambulance clears a blind corner, roof microphone arrays measure inter-microphone Time Difference of Arrival (TDOA) Δt = (d_mic / c) sinθ, fusing acoustic bearing with red/blue strobe flash detection to pull safely right!",
        formula: "θ_DOA = arcsin( (c · Δt_mic) / d_mic )   (d_mic = 0.6 m, c = 343 m/s)",
        note: "Audio + vision fusion gives extra seconds of warning before line-of-sight opens.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Emergency Vehicle Acoustic TDOA Siren Localization and Yield");
        ctx.stage.append(svg);

        let amb = { x: 130, y: 245 };
        let yieldRight = true;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        // 2-lane street + right shoulder
        ctx.shape(svg, "rect", { x: 14, y: 90, width: 612, height: 220, fill: "#334155" });
        ctx.shape(svg, "line", { x1: 24, y1: 185, x2: 616, y2: 185, stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "12 10" });
        ctx.shape(svg, "line", { x1: 24, y1: 266, x2: 616, y2: 266, stroke: "#f8fafc", "stroke-width": 3 });
        ctx.shape(svg, "text", { x: 604, y: 294, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#cbd5e1" }, "Right Pull-Over Shoulder");

        const sirenWaves = ctx.shape(svg, "g", {});
        const egoG = ctx.shape(svg, "g", {});

        const ambHandle = ctx.handle(svg, amb.x, amb.y, {
          color: "#ef4444",
          r: 19,
          hitR: 28,
          label: "🚑",
          pulse: true,
          attrs: { "aria-label": "Drag approaching ambulance around ego car" },
          onDrag: (nx, ny) => {
            amb.x = clamp(nx, 48, 592);
            amb.y = clamp(ny, 60, 340);
            render();
          },
        });

        function render() {
          setHandlePos(ambHandle, amb.x, amb.y);
          sirenWaves.replaceChildren();
          [32, 54, 76].forEach((r) => {
            ctx.shape(sirenWaves, "circle", { cx: amb.x, cy: amb.y, r, fill: "none", stroke: "#ef4444", "stroke-width": 1.6, "stroke-dasharray": "5 5", opacity: 0.65 });
          });

          const egoX = 390;
          const egoY = yieldRight ? 286 : 226;
          egoG.replaceChildren();
          drawCarTop(ctx, egoG, egoX, egoY, 0, { color: "var(--accent)", label: "EGO", w: 54, h: 26 });

          const dx = amb.x - egoX, dy = amb.y - egoY;
          const bearingDeg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
          const tdoaMs = (0.6 * Math.sin((bearingDeg * Math.PI) / 180) / 343) * 1000;

          ctx.status(
            yieldRight ? `Siren DOA ${bearingDeg}° (Δt=${fmt(tdoaMs, 2)} ms) → Pulled safely to shoulder!` : `Siren detected at ${bearingDeg}° — pull right!`,
            yieldRight ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Siren Bearing", `${bearingDeg}°`],
            ["Mic TDOA Δt", `${fmt(tdoaMs, 2)} ms`],
            ["Yield Action", yieldRight ? "Right Shoulder" : "In Travel Lane"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("➡ Pull Right (Yield)", () => { yieldRight = !yieldRight; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("🚑 Rear Approach", () => { amb = { x: 110, y: 226 }; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 8.9 · Frontier Case Study (PhD): Urban Air-Taxi eVTOL 4D Corridor Conflict
    {
      id: "urban-evtol-corridor",
      tier: "phd",
      isExtra: true,
      icon: "🚁",
      title: "Frontier: Urban eVTOL 4D Tube",
      prompt: "Drag eVTOL-2's cruise altitude z₂ or departure time slot to clear the 4D crossing sky-corridor!",
      speech: {
        en: "Adjust the second air-taxi's cruise altitude and departure offset to verify strict four-dimensional separation across the urban sky corridor intersection.",
        fr: "Ajuste l'altitude de croisière et le créneau de départ du second taxi aérien pour garantir la séparation 4D dans le couloir urbain.",
        zh: "调节第二架城市空中出租车eVTOL的巡航高度与起飞时隙，确保交叉空域内的四维时空安全间隔。",
        yue: "調較第二架空中出租車eVTOL嘅巡航高度同起飛時隙，確保四維立體空域安全無衝突。",
      },
      biggerIdea: {
        summary: "Urban air mobility packs crossing corridors above cities. Deconflicting in 4D (x, y, z, t) assigns either vertical altitude layers Δz ≥ 60 m or time-slot shifts Δt so ||p₁(t) − p₂(t)||_xyz ≥ d_sep for all t!",
        formula: "min_{t} √( (x₁−x₂)² + (y₁−y₂)² + (z₁−z₂)² ) ≥ d_sep   (4D Trajectory Tube)",
        note: "When two corridors cross in (x, y), a small altitude separation z or departure delay clears conflict cleanly.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Urban Air-Taxi eVTOL 4D Trajectory Deconfliction");
        ctx.stage.append(svg);

        let z2M = 160; // 100 .. 260 m (eVTOL-1 fixed at z1 = 160 m!)
        let dtSlot = 0; // -4 .. +4 s

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 274, rx: 18, fill: "#0f172a" });
        // Left: Top-down (x,y) crossing corridors; Right: Vertical Altitude Profile z(m)
        ctx.shape(svg, "rect", { x: 26, y: 26, width: 320, height: 248, rx: 14, fill: "#1e293b", stroke: "#334155" });
        ctx.shape(svg, "rect", { x: 362, y: 26, width: 250, height: 248, rx: 14, fill: "#1e293b", stroke: "#334155" });
        ctx.shape(svg, "text", { x: 186, y: 46, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1" }, "(x, y) Crossing Corridors");
        ctx.shape(svg, "text", { x: 487, y: 46, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#38bdf8" }, "Altitude Layer z (m)");

        // Crossing corridors
        ctx.shape(svg, "line", { x1: 48, y1: 150, x2: 324, y2: 150, stroke: "#38bdf8", "stroke-width": 16, opacity: 0.25 });
        ctx.shape(svg, "line", { x1: 186, y1: 60, x2: 186, y2: 260, stroke: "#f97316", "stroke-width": 16, opacity: 0.25 });
        const craft1XY = ctx.shape(svg, "circle", { cx: 186, cy: 150, r: 10, fill: "#38bdf8", stroke: "#fff", "stroke-width": 2 });
        const craft2XY = ctx.shape(svg, "circle", { cx: 186, cy: 150, r: 10, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });

        // Altitude layers on right
        ctx.shape(svg, "line", { x1: 382, y1: 165, x2: 592, y2: 165, stroke: "#38bdf8", "stroke-width": 3 });
        ctx.shape(svg, "text", { x: 386, y: 156, "font-size": 11, "font-weight": 800, fill: "#38bdf8" }, "eVTOL-1: 160m");
        const z2Line = ctx.shape(svg, "line", { x1: 382, y1: 165, x2: 592, y2: 165, stroke: "#f97316", "stroke-width": 3, "stroke-dasharray": "6 4" });
        const zHandle = ctx.handle(svg, 560, 165, {
          color: "#f97316",
          r: 13,
          hitR: 25,
          label: "z₂",
          pulse: true,
          attrs: { "aria-label": "Drag eVTOL-2 altitude layer z2" },
          onDrag: (px, py) => {
            z2M = Math.round(clamp(260 - ((py - 70) / 180) * 160, 100, 260));
            render();
          },
        });

        // Bottom time-slot drag bar
        ctx.shape(svg, "rect", { x: 14, y: 300, width: 612, height: 84, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "rect", { x: 110, y: 344, width: 420, height: 12, rx: 6, fill: "#cbd5e1" });
        const sTxt = ctx.shape(svg, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Time Offset Δt: 0.0 s");
        const tHandle = ctx.handle(svg, 320, 350, {
          color: "#22c55e",
          r: 13,
          hitR: 25,
          label: "Δt",
          attrs: { "aria-label": "Drag departure time offset delta t" },
          onDrag: (nx) => {
            dtSlot = Number(clamp(((nx - 110) / 420) * 8 - 4, -4, 4).toFixed(1));
            render();
          },
        });

        function render() {
          const z2Y = 70 + ((260 - z2M) / 160) * 180;
          setHandlePos(zHandle, 560, z2Y);
          z2Line.setAttribute("y1", z2Y.toFixed(1));
          z2Line.setAttribute("y2", z2Y.toFixed(1));
          setHandlePos(tHandle, 110 + ((dtSlot + 4) / 8) * 420, 350);

          // At t = t_cross (when eVTOL-1 is at (186, 150)), eVTOL-2 is shifted by dtSlot * 22 m/s!
          const dy = dtSlot * 20;
          craft2XY.setAttribute("cy", clamp(150 + dy, 66, 248).toFixed(1));

          const sep3d = Math.hypot(dy, z2M - 160);
          const safe = sep3d >= 50;
          sTxt.textContent = `z₂ = ${z2M} m · Δt = ${dtSlot >= 0 ? "+" : ""}${fmt(dtSlot, 1)} s · Min 4D Separation = ${fmt(sep3d, 1)} m`;

          ctx.status(
            safe ? `4D Conflict Cleared! Min separation = ${fmt(sep3d, 1)} m ≥ 50 m` : `Airspace Conflict! ${fmt(sep3d, 1)} m < 50 m — adjust z₂ or Δt!`,
            safe ? "good" : "danger",
          );
          addReadout(ctx, [
            ["eVTOL-1 / 2 Alt", `160 m / ${z2M} m`],
            ["Time Offset Δt", `${dtSlot >= 0 ? "+" : ""}${fmt(dtSlot, 1)} s`],
            ["4D Separation", `${fmt(sep3d, 1)} m`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⬆ Climb +60m", () => { z2M = 220; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("⏳ Delay +3s", () => { dtSlot = 3.0; ctx.sfx.chime(); render(); }),
        ]);

        render();
      },
    },
  ];

  S.registerUnit("self_driving", "u8-extra-case-studies", chapters);
})();
