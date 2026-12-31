(() => {
  const S = window.StemStudio;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function setReadout(ctx, rows) {
    ctx.readout.replaceChildren();
    for (const [label, val] of rows) {
      ctx.readout.append(
        ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          ctx.E("span", { class: "stem-readout-val", text: String(val) }),
        ]),
      );
    }
  }

  function moveHandle(g, nx, ny) {
    g.setAttribute("transform", `translate(${nx.toFixed(1)},${ny.toFixed(1)})`);
  }

  const chapters = [
    // 1. 3-6 · Signs, Crosswalks & Ultrasonic Stop
    {
      id: "signs-stop",
      tier: "3-6",
      icon: "🚦",
      title: "Signs & Ultrasonic Stop",
      prompt: "Drive along the street and stop before the line for Stop signs, Red lights, or Ducks!",
      speech: {
        en: "Watch the ultrasonic waves turn from green to yellow to red, and stop safely before the line.",
        fr: "Regarde les ondes passer du vert au jaune puis au rouge, et arrête la voiture avant la ligne.",
        zh: "观察车头超声波从绿变黄再变红，在停止线前安全刹车停住。",
        yue: "睇住車頭超聲波由綠變黃再變紅，喺停車線前安全煞停架車。",
      },
      biggerIdea: {
        summary: "Ultrasonic bumper sensors send sound pulses that bounce off obstacles—shorter echo time means closer distance, triggering safe braking before the stop line.",
        formula: "d = (v_sound · Δt) / 2   (v_sound ≈ 343 m/s)",
        note: "Green (>4 m), Yellow (1.5–4 m), Red (<1.5 m) zones help prevent collisions at crosswalks.",
      },
      mount(ctx) {
        const svg = ctx.svg("Autonomous Street Stop Sign, Traffic Light, and Duck Crosswalk");
        ctx.stage.append(svg);

        let hazard = "stop"; // stop, red, ducks, green
        let carX = 76;
        let speed = 2.0;
        let driving = true;
        let autoStop = true;
        let braked = false;
        let rafId = null;

        // Sky & Street
        ctx.shape(svg, "rect", { x: 14, y: 16, width: 612, height: 150, rx: 16, fill: "var(--sky-soft)" });
        ctx.shape(svg, "rect", { x: 14, y: 166, width: 612, height: 170, rx: 12, fill: "#334155" });
        ctx.shape(svg, "line", { x1: 24, y1: 252, x2: 616, y2: 252, stroke: "#fde047", "stroke-width": 4, "stroke-dasharray": "18 14" });
        // Crosswalk & Stop Line
        ctx.shape(svg, "rect", { x: 428, y: 172, width: 10, height: 158, fill: "#ffffff" });
        for (let y = 178; y < 326; y += 26) {
          ctx.shape(svg, "rect", { x: 452, y, width: 52, height: 14, rx: 3, fill: "#f8fafc" });
        }

        // Hazard Sign / Light / Ducks at x=478
        const signG = ctx.shape(svg, "g", {});
        const stopHex = ctx.shape(signG, "polygon", { points: "478,48 498,48 512,62 512,82 498,96 478,96 464,82 464,62", fill: "#ef4444", stroke: "#fff", "stroke-width": 3 });
        const stopTxt = ctx.shape(signG, "text", { x: 488, y: 77, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "STOP");

        const lightBox = ctx.shape(svg, "g", {});
        ctx.shape(lightBox, "rect", { x: 468, y: 36, width: 40, height: 84, rx: 10, fill: "#1e293b", stroke: "#94a3b8", "stroke-width": 2 });
        const redBulb = ctx.shape(lightBox, "circle", { cx: 488, cy: 58, r: 12, fill: "#ef4444" });
        const greenBulb = ctx.shape(lightBox, "circle", { cx: 488, cy: 96, r: 12, fill: "#14532d" });

        const duckTxt = ctx.shape(svg, "text", { x: 478, y: 244, "text-anchor": "middle", "font-size": 34 }, "🦆🦆");

        // Ultrasonic arcs + Draggable Car
        const arc1 = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4, "stroke-linecap": "round" });
        const arc2 = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4, "stroke-linecap": "round" });
        const arc3 = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4, "stroke-linecap": "round" });

        const carG = ctx.shape(svg, "g", { style: "cursor:grab" });
        ctx.shape(carG, "rect", { x: 0, y: 210, width: 104, height: 48, rx: 14, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(carG, "rect", { x: 18, y: 192, width: 62, height: 26, rx: 10, fill: "#bae6fd" });
        ctx.shape(carG, "circle", { cx: 24, cy: 258, r: 12, fill: "#0f172a" });
        ctx.shape(carG, "circle", { cx: 80, cy: 258, r: 12, fill: "#0f172a" });
        ctx.shape(carG, "text", { x: 52, y: 238, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent-on)" }, "AUTO");

        ctx.drag(carG, {
          onMove(x) {
            driving = false;
            carX = clamp(x - 52, 24, 500);
            render();
          },
        });

        function step() {
          const stopNeeded = hazard !== "green";
          const distToLine = 424 - (carX + 104);
          if (driving) {
            if (stopNeeded && autoStop && distToLine < 95 && distToLine > 0) {
              speed = Math.max(0, (distToLine - 8) * 0.045);
              if (speed < 0.06) {
                speed = 0;
                driving = false;
                if (!braked) {
                  braked = true;
                  ctx.sfx.chime();
                }
              }
            } else if (stopNeeded && distToLine <= 4 && autoStop) {
              speed = 0;
              driving = false;
            } else {
              speed = 2.1;
            }
            carX += speed;
            if (carX > 520) carX = 40;
            render();
          }
          rafId = requestAnimationFrame(step);
        }
        rafId = requestAnimationFrame(step);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          carG.setAttribute("transform", `translate(${carX.toFixed(1)},0)`);
          signG.setAttribute("opacity", hazard === "stop" ? "1" : "0");
          lightBox.setAttribute("opacity", hazard === "red" || hazard === "green" ? "1" : "0");
          redBulb.setAttribute("fill", hazard === "red" ? "#ef4444" : "#450a0a");
          greenBulb.setAttribute("fill", hazard === "green" ? "#22c55e" : "#052e16");
          duckTxt.setAttribute("opacity", hazard === "ducks" ? "1" : "0");

          const frontX = carX + 108;
          const distPx = Math.max(0, 428 - frontX);
          const distM = (distPx / 28).toFixed(1);
          const stopNeeded = hazard !== "green";
          const arcColor = !stopNeeded || distPx > 140 ? "#22c55e" : distPx > 55 ? "#eab308" : "#ef4444";

          [arc1, arc2, arc3].forEach((a, i) => {
            const r = 18 + i * 16;
            a.setAttribute("d", `M ${frontX + r * 0.6} ${234 - r * 0.7} A ${r} ${r} 0 0 1 ${frontX + r * 0.6} ${234 + r * 0.7}`);
            a.setAttribute("stroke", arcColor);
          });

          const crossed = stopNeeded && frontX > 432;
          if (crossed) {
            ctx.status("⚠️ Crossed the stop line! Pull back or tap Reset.", "danger");
          } else if (stopNeeded && !driving && distPx <= 32) {
            ctx.status("✅ Stopped safely before the line!", "good");
          } else if (!stopNeeded) {
            ctx.status("Green Light! Clear path ahead — cruising smoothly.", "good");
          } else {
            ctx.status(`Distance to line: ${distM} m · Ultrasonic ${arcColor === "#ef4444" ? "RED" : arcColor === "#eab308" ? "YELLOW" : "GREEN"}`);
          }

          setReadout(ctx, [
            ["Street Hazard", hazard === "stop" ? "STOP Sign" : hazard === "red" ? "Red Light" : hazard === "ducks" ? "Duck Crosswalk" : "Green Go!"],
            ["Ultrasonic Dist", `${distM} m`],
            ["Auto-Stop", autoStop ? "Armed (ON)" : "Manual Brake"],
          ]);
        }

        const hzChips = ctx.chipGroup(
          [
            { value: "stop", label: "🛑 Stop" },
            { value: "red", label: "🔴 Red" },
            { value: "ducks", label: "🦆 Ducks" },
            { value: "green", label: "Go!" },
          ],
          "stop",
          (v) => {
            hazard = v;
            braked = false;
            if (v === "green") driving = true;
            render();
          },
        );

        ctx.controls.append(
          hzChips,
          ctx.btn("▶ Drive / Resume", () => {
            if (carX + 108 > 420) carX = 48;
            braked = false;
            driving = true;
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("🛑 Brake Now", () => {
            driving = false;
            speed = 0;
            ctx.sfx.chime();
            render();
          }),
          ctx.btn("🤖 Toggle Auto-Stop", () => {
            autoStop = !autoStop;
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 2. 3-6 · Blind Spots & Surround Sensors
    {
      id: "blind-spots",
      tier: "3-6",
      icon: "👁️",
      title: "Blind Spots & Sensors",
      prompt: "Drag the truck, bike, and walker around the car to discover blind spots—then turn on 360° Fusion!",
      speech: {
        en: "Drag the truck, bicycle, and pedestrian around the car to find blind spots, then toggle full sensor fusion.",
        fr: "Déplace le camion, le vélo et le piéton autour de la voiture pour découvrir les angles morts, puis active la fusion 360°.",
        zh: "拖动卡车、自行车和行人环绕车辆，找出盲区，然后开启全景传感器融合消除盲区。",
        yue: "拖動貨車、單車同行人圍住架車，搵出盲區，再開三百六十度感測融合消滅盲區。",
      },
      biggerIdea: {
        summary: "A single front camera sees a narrow cone and misses vehicles tucked beside rear fenders. Combining cameras, side radar, and 360° LiDAR eliminates blind spots.",
        formula: "FOV_camera ≈ 60° front   vs.   FOV_fused = 360° surround",
        note: "Redundancy means if glare blinds a camera, radar still sees the truck's metal reflection.",
      },
      mount(ctx) {
        const svg = ctx.svg("360 Surround Sensor Blind Spots and Fusion");
        ctx.stage.append(svg);

        let fusionOn = false;
        const actors = [
          { id: "truck", emoji: "🚛", label: "Truck", x: 165, y: 112 },
          { id: "bike", emoji: "🚲", label: "Bike", x: 465, y: 278 },
          { id: "walker", emoji: "🚶", label: "Person", x: 320, y: 74 },
        ];

        ctx.shape(svg, "rect", { x: 16, y: 16, width: 608, height: 368, rx: 18, fill: "#1e293b" });

        // Sensor cones centered on Ego car (320, 220)
        const cx = 320, cy = 220;
        const fusionCircle = ctx.shape(svg, "circle", { cx, cy, r: 174, fill: "rgba(16,185,129,0.16)", stroke: "#10b981", "stroke-width": 2, "stroke-dasharray": "6 5" });
        const frontCam = ctx.shape(svg, "polygon", { points: `${cx},${cy} 224,26 416,26`, fill: "rgba(56,189,248,0.28)", stroke: "#38bdf8", "stroke-width": 1.5 });
        const rearUltra = ctx.shape(svg, "path", { d: `M 280 264 Q 320 356 360 264 Z`, fill: "rgba(250,204,21,0.26)", stroke: "#facc15", "stroke-width": 1.5 });
        const blindL = ctx.shape(svg, "polygon", { points: `${cx - 18},${cy - 10} 90,145 90,340 ${cx - 18},${cy + 40}`, fill: "rgba(239,68,68,0.22)", stroke: "#ef4444", "stroke-dasharray": "5 4" });
        const blindR = ctx.shape(svg, "polygon", { points: `${cx + 18},${cy - 10} 550,145 550,340 ${cx + 18},${cy + 40}`, fill: "rgba(239,68,68,0.22)", stroke: "#ef4444", "stroke-dasharray": "5 4" });

        // Ego car
        ctx.shape(svg, "rect", { x: cx - 22, y: cy - 38, width: 44, height: 76, rx: 12, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--accent-on)" }, "EGO");

        function isSeen(x, y) {
          if (fusionOn) return Math.hypot(x - cx, y - cy) <= 185;
          const dx = x - cx, dy = y - cy;
          // Front camera cone (dy < 0, |dx| <= -dy * 0.52)
          if (dy < -20 && Math.abs(dx) <= -dy * 0.55) return true;
          // Rear narrow ultrasonic (dy > 24 && dy < 130 && |dx| < 42)
          if (dy > 24 && dy < 130 && Math.abs(dx) < 42) return true;
          return false;
        }

        const actorNodes = actors.map((a) => {
          const g = ctx.shape(svg, "g", { style: "cursor:grab" });
          ctx.shape(g, "circle", { cx: 0, cy: 0, r: 28, fill: "transparent" });
          const ring = ctx.shape(g, "circle", { cx: 0, cy: 0, r: 22, fill: "var(--surface)", stroke: "#ef4444", "stroke-width": 3 });
          ctx.shape(g, "text", { x: 0, y: 7, "text-anchor": "middle", "font-size": 22, "pointer-events": "none" }, a.emoji);
          const tag = ctx.shape(g, "text", { x: 0, y: 34, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, a.label);
          ctx.drag(g, {
            onMove(x, y) {
              a.x = clamp(x, 48, 592);
              a.y = clamp(y, 48, 352);
              render();
            },
          });
          return { a, g, ring, tag };
        });

        function render() {
          fusionCircle.setAttribute("opacity", fusionOn ? "1" : "0");
          blindL.setAttribute("opacity", fusionOn ? "0" : "1");
          blindR.setAttribute("opacity", fusionOn ? "0" : "1");

          let hiddenCount = 0;
          actorNodes.forEach(({ a, g, ring, tag }) => {
            g.setAttribute("transform", `translate(${a.x.toFixed(1)},${a.y.toFixed(1)})`);
            const seen = isSeen(a.x, a.y);
            if (!seen) hiddenCount++;
            ring.setAttribute("stroke", seen ? "#22c55e" : "#ef4444");
            tag.textContent = seen ? `${a.label} ✅` : `${a.label} ❓`;
          });

          if (fusionOn) {
            ctx.status("360° Sensor Fusion ON — zero blind spots around the car!", "good");
          } else if (hiddenCount > 0) {
            ctx.status(`⚠️ ${hiddenCount} road user(s) hidden in side blind spots!`, "warn");
          } else {
            ctx.status("All objects in front camera or rear sonar — drag one to the side!");
          }

          setReadout(ctx, [
            ["Sensor Mode", fusionOn ? "360° Camera+Radar+LiDAR" : "Front Cam + Rear Sonar"],
            ["Visible / Hidden", `${actors.length - hiddenCount} seen · ${hiddenCount} blind`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("🛰️ Toggle 360° Fusion", () => {
            fusionOn = !fusionOn;
            ctx.sfx[fusionOn ? "chime" : "pop"]();
            render();
          }, { primary: true }),
          ctx.btn("↺ Reset Positions", () => {
            actors[0].x = 165; actors[0].y = 112;
            actors[1].x = 465; actors[1].y = 278;
            actors[2].x = 320; actors[2].y = 74;
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 3. 7-12 · LiDAR Point Cloud Raycasting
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

        // Ego LiDAR car
        ctx.shape(svg, "rect", { x: 74, y: 176, width: 72, height: 48, rx: 12, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "circle", { cx: lidarOrigin.x, cy: lidarOrigin.y, r: 10, fill: "#38bdf8", stroke: "#fff", "stroke-width": 2 });

        const obsNodes = obstacles.map((o) => {
          const g = ctx.shape(svg, "g", { style: "cursor:grab" });
          ctx.shape(g, "circle", { cx: 0, cy: 0, r: Math.max(26, o.r + 8), fill: "transparent" });
          ctx.shape(g, "circle", { cx: 0, cy: 0, r: o.r, fill: o.color, opacity: 0.72, stroke: "#fff", "stroke-width": 2 });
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
            x: lidarOrigin.x + dx * bestT,
            y: lidarOrigin.y + dy * bestT,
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
            ctx.shape(boxGroup, "text", {
              x: minX,
              y: minY - 6,
              "font-size": 11,
              "font-weight": 800,
              fill: "#fde047",
            }, `${id} ${minDistM}m`);
          });

          ctx.status(`Casting ${rayCount} LiDAR rays · ${totalHits} surface hits · ${clusters.size} object boxes`);
          setReadout(ctx, [
            ["Laser Rays", `${rayCount} beams (158° FOV)`],
            ["Cloud Points", `${totalHits} object returns`],
            ["Fitted Boxes", `${clusters.size} / ${obstacles.length} detected`],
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

    // 4. 7-12 · Lane Keeping & Pure Pursuit
    {
      id: "pure-pursuit",
      tier: "7-12",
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
        const svg = ctx.svg("Pure Pursuit Path Tracking and Lookahead Distance Ld");
        ctx.stage.append(svg);

        let lookahead = 80; // px (25..170)
        let simT = 0;
        let playing = false;
        let trail = [];
        let carState = { x: 118, y: 260, heading: -0.3 };
        let rafId = null;

        function pathY(x) {
          return 184 + Math.sin(((x - 110) / 440) * Math.PI * 2) * 76;
        }

        const defs = ctx.shape(svg, "defs", {});
        const clip = ctx.shape(defs, "clipPath", { id: "pp-stage-clip" });
        ctx.shape(clip, "rect", { x: 14, y: 14, width: 612, height: 306, rx: 18 });

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        // Road & centerline
        const roadPts = [];
        for (let x = 40; x <= 600; x += 12) roadPts.push(`${x === 40 ? "M" : "L"} ${x} ${pathY(x).toFixed(1)}`);
        ctx.shape(svg, "path", { d: roadPts.join(" "), fill: "none", stroke: "#475569", "stroke-width": 44, "stroke-linecap": "round" });
        ctx.shape(svg, "path", { d: roadPts.join(" "), fill: "none", stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "8 6" });

        const trailPath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
        const lookCircle = ctx.shape(svg, "circle", { cx: 118, cy: 184, r: lookahead, fill: "none", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4", "clip-path": "url(#pp-stage-clip)" });
        const chordLine = ctx.shape(svg, "line", { stroke: "#f97316", "stroke-width": 2.5 });
        const targetDot = ctx.shape(svg, "circle", { cx: 188, cy: 184, r: 7, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        const carBox = ctx.shape(svg, "rect", { x: -18, y: -11, width: 36, height: 22, rx: 6, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });

        // Direct Ld drag bar at bottom of stage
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
          carState = { x: 118, y: pathY(118), heading: -0.6 };
          trail = [[carState.x, carState.y]];
          simT = 0;
        }
        resetSim();

        function findLookaheadTarget() {
          let tx = clamp(carState.x + lookahead * 0.85, 60, 595);
          for (let x = carState.x + 6; x <= 600; x += 4) {
            const d = Math.hypot(x - carState.x, pathY(x) - carState.y);
            if (d >= lookahead) {
              tx = x;
              break;
            }
          }
          return { x: tx, y: pathY(tx) };
        }

        function tick() {
          if (playing) {
            const tgt = findLookaheadTarget();
            const angToTgt = Math.atan2(tgt.y - carState.y, tgt.x - carState.x);
            const alpha = Math.atan2(Math.sin(angToTgt - carState.heading), Math.cos(angToTgt - carState.heading));
            const kappa = (2 * Math.sin(alpha)) / Math.max(22, lookahead);
            const speed = 2.6;
            carState.heading += speed * kappa;
            carState.x += Math.cos(carState.heading) * speed;
            carState.y += Math.sin(carState.heading) * speed;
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
          const alpha = Math.atan2(Math.sin(angToTgt - carState.heading), Math.cos(angToTgt - carState.heading));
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
          carBox.setAttribute("transform", `translate(${carState.x.toFixed(1)},${carState.y.toFixed(1)}) rotate(${((carState.heading * 180) / Math.PI).toFixed(1)})`);
          trailPath.setAttribute("d", trail.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          const regime = lookahead < 48 ? "Too Short (Wobble!)" : lookahead > 125 ? "Too Long (Cuts Corner)" : "Sweet Spot (Smooth)";
          ldTxt.textContent = `Lookahead Ld = ${ldMeters} m · ${regime}`;

          ctx.status(`${regime} · Curvature κ = ${(kappa * 10).toFixed(2)} m⁻¹`, lookahead >= 48 && lookahead <= 125 ? "good" : "warn");
          setReadout(ctx, [
            ["Lookahead Ld", `${ldMeters} m`],
            ["Curvature κ", `${(kappa * 10).toFixed(2)} m⁻¹`],
            ["Track Error", `${cte.toFixed(2)} m · ${regime}`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("▶ Drive / Pause", () => {
            playing = !playing;
            ctx.sfx.pop();
          }, { primary: true }),
          ctx.btn("Short (Wobble)", () => { lookahead = 30; resetSim(); playing = true; ctx.sfx.pop(); render(); }),
          ctx.btn("Optimal Ld", () => { lookahead = 88; resetSim(); playing = true; ctx.sfx.chime(); render(); }),
          ctx.btn("Long (Cut)", () => { lookahead = 158; resetSim(); playing = true; ctx.sfx.pop(); render(); }),
        );

        render();
      },
    },

    // 5. HS · Radar Doppler & Adaptive Cruise (ACC)
    {
      id: "radar-acc",
      tier: "hs",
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

        // Ego car at fixed x=90; radar beam -> lead car
        const radarCone = ctx.shape(svg, "polygon", { fill: "rgba(16,185,129,0.22)", stroke: "#10b981", "stroke-width": 1.5 });
        ctx.shape(svg, "rect", { x: 64, y: 148, width: 82, height: 40, rx: 10, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 105, y: 172, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent-on)" }, "EGO ACC");

        const leadCar = ctx.shape(svg, "g", {});
        ctx.shape(leadCar, "rect", { x: 0, y: 148, width: 82, height: 40, rx: 10, fill: "#c2410c", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(leadCar, "text", { x: 41, y: 172, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "LEAD");

        // Lead speed drag bar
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
            ctx.status(`⚠️ Very close (${gapM.toFixed(1)} m)! Toggle ACC ON to brake safely!`, "danger");
          } else if (dvKmh < -3) {
            ctx.status(`Doppler Δv = ${dvKmh.toFixed(1)} km/h closing — ACC braking to hold ${dTarget.toFixed(1)} m`, "warn");
          } else {
            ctx.status(`Safe headway ${gapM.toFixed(1)} m (Target ${dTarget.toFixed(1)} m)`, "good");
          }

          setReadout(ctx, [
            ["Gap / Target", `${gapM.toFixed(1)} m / ${dTarget.toFixed(1)} m`],
            ["Doppler Δv", `${dvKmh >= 0 ? "+" : ""}${dvKmh.toFixed(1)} km/h`],
            ["Ego Speed", `${Math.round(vEgo)} km/h (${accOn ? "ACC" : "Manual"})`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("🛑 Sudden Lead Brake!", () => {
            leadTargetKmh = 10;
            ctx.sfx.boing();
            render();
          }, { variant: "danger" }),
          ctx.btn("🛣️ Cruise 85 km/h", () => {
            leadTargetKmh = 85;
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("🤖 Toggle ACC", () => {
            accOn = !accOn;
            ctx.sfx.chime();
            render();
          }, { primary: true }),
        );

        render();
      },
    },

    // 6. HS · Occluded Pedestrian & TTC Prediction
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
        const svg = ctx.svg("Bus Occlusion Shadow Cone and Phantom Time-to-Collision");
        ctx.stage.append(svg);

        let cautionOn = true;
        let approachKmh = 48;
        let carX = 46;
        let childY = 76;
        let running = false;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 18, width: 612, height: 300, rx: 16, fill: "#334155" });
        // Sidewalk + Crosswalk
        ctx.shape(svg, "rect", { x: 14, y: 18, width: 612, height: 64, rx: 12, fill: "#94a3b8" });
        for (let y = 94; y < 306; y += 30) {
          ctx.shape(svg, "rect", { x: 472, y, width: 64, height: 16, rx: 3, fill: "#f8fafc" });
        }

        // Occlusion shadow polygon from ego car past parked bus
        const shadowCone = ctx.shape(svg, "polygon", { fill: "rgba(15,23,42,0.72)", stroke: "#94a3b8", "stroke-dasharray": "5 4" });
        const phantomZone = ctx.shape(svg, "circle", { cx: 492, cy: 130, r: 34, fill: "rgba(250,204,21,0.3)", stroke: "#facc15", "stroke-width": 2.5, "stroke-dasharray": "4 4" });

        // Parked Bus at (369, 119)
        ctx.shape(svg, "rect", { x: 279, y: 88, width: 180, height: 62, rx: 10, fill: "#eab308", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 369, y: 124, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#111" }, "🚌 BUS (Blocks View)");

        const childIcon = ctx.shape(svg, "text", { x: 492, y: 76, "text-anchor": "middle", "font-size": 30 }, "🚶");
        const carBox = ctx.shape(svg, "rect", { x: 46, y: 196, width: 92, height: 48, rx: 12, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });

        // Speed handle at bottom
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
          // Shadow behind bus corners (279,88) and (459,150)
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
            ctx.status("💥 Near-miss! Without caution field, 48 km/h had <0.8s TTC when child appeared!", "danger");
          } else if (curV < 1 && !running) {
            ctx.status("✅ Pre-braked smoothly for occluded crosswalk!", "good");
          } else {
            ctx.status(`TTC to crosswalk: ${ttc} · Caution Field ${cautionOn ? "ON" : "OFF"}`);
          }

          setReadout(ctx, [
            ["Caution Field", cautionOn ? "ON (Phantom Agent)" : "OFF (Line-of-sight only)"],
            ["Time-to-Collision", ttc],
            ["Ego Speed", `${Math.round(curV)} km/h`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("▶ Run Scenario", () => {
            reset();
            running = true;
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("🛡️ Toggle Caution Field", () => {
            cautionOn = !cautionOn;
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("↺ Reset", () => {
            reset();
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 7. UG · Sensor Fusion: Kalman Filter (GPS + IMU)
    {
      id: "kalman-fusion",
      tier: "ug",
      icon: "🎯",
      title: "Kalman GPS + IMU Fusion",
      prompt: "Toggle GPS multipath noise and IMU drift to see the Kalman Filter shrink the covariance ellipse!",
      speech: {
        en: "Toggle GPS jumps and IMU yaw drift to watch the 2D Kalman filter shrink the uncertainty ellipse onto the true path.",
        fr: "Active les sauts GPS et la dérive IMU pour voir le filtre de Kalman réduire l'ellipse d'incertitude.",
        zh: "切换GPS跳变和IMU漂移，观察二维卡尔曼滤波如何融合传感器并缩小不确定性椭圆。",
        yue: "開關GPS跳動同IMU飄移，睇吓二維卡爾曼濾波點樣融合感測器並縮小誤差橢圓。",
      },
      biggerIdea: {
        summary: "IMU integration is smooth short-term but drifts quadratically; GPS has bounded error but jumps noisily under bridges. Kalman Fusion weights each by inverse covariance P and R.",
        formula: "Predict: x̂⁻ = F x̂,  P⁻ = F P F^T + Q\nUpdate:  K = P⁻ H^T (H P⁻ H^T + R)⁻¹",
        note: "Notice how the 2σ covariance ellipse shrinks right after each GPS measurement update.",
      },
      mount(ctx) {
        const svg = ctx.svg("2D Kalman Filter Fusing Noisy GPS and Drifting IMU");
        ctx.stage.append(svg);

        let gpsMultipath = true;
        let imuDrift = true;
        let kalmanOn = true;
        let t = 0;
        let imuPose = { x: 120, y: 200 };
        let kfPose = { x: 120, y: 200 };
        let covR = 32;
        let gpsPts = [];
        let kfPts = [];
        let imuPts = [];
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#0f172a" });

        // True oval path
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

        // Interactive stage toggle pills on dark canvas
        const makeStageToggle = (x, y, label, onTap) => {
          const g = ctx.shape(svg, "g", { style: "cursor:pointer" });
          const rect = ctx.shape(g, "rect", { x, y, width: 176, height: 30, rx: 15, fill: "#1e293b", stroke: "#64748b", "stroke-width": 1.5 });
          const txt = ctx.shape(g, "text", { x: x + 88, y: y + 19, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#f8fafc", "pointer-events": "none" }, label);
          g.addEventListener("click", onTap);
          return { rect, txt };
        };
        const gpsBadge = makeStageToggle(28, 28, "🛰️ GPS Noise: ON", () => { gpsMultipath = !gpsMultipath; ctx.sfx.pop(); updateStageBadges(); });
        const imuBadge = makeStageToggle(214, 28, "🧭 IMU Drift: ON", () => { imuDrift = !imuDrift; ctx.sfx.pop(); updateStageBadges(); });
        const kfBadge = makeStageToggle(400, 28, "🎯 Kalman: ON", () => { kalmanOn = !kalmanOn; ctx.sfx.chime(); updateStageBadges(); });

        function updateStageBadges() {
          gpsBadge.txt.textContent = `🛰️ GPS Noise: ${gpsMultipath ? "ON" : "OFF"}`;
          gpsBadge.rect.setAttribute("stroke", gpsMultipath ? "#38bdf8" : "#475569");
          imuBadge.txt.textContent = `🧭 IMU Drift: ${imuDrift ? "ON" : "OFF"}`;
          imuBadge.rect.setAttribute("stroke", imuDrift ? "#f97316" : "#475569");
          kfBadge.txt.textContent = `🎯 Kalman: ${kalmanOn ? "ON" : "OFF"}`;
          kfBadge.rect.setAttribute("stroke", kalmanOn ? "#a855f7" : "#ef4444");
        }
        updateStageBadges();

        ctx.drag(trueDot, {
          onMove(x, y) {
            t = Math.atan2((y - 200) / 124, (x - 320) / 210);
            const nx = 320 + Math.cos(t) * 210;
            const ny = 200 + Math.sin(t) * 124;
            kfPose = { x: nx, y: ny };
            imuPose = { x: nx, y: ny };
          },
        });

        function resetTrack() {
          t = 0;
          imuPose = { x: 530, y: 200 };
          kfPose = { x: 530, y: 200 };
          covR = 32;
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

          // IMU integration with optional bias drift
          const driftX = imuDrift ? 0.55 : 0;
          const driftY = imuDrift ? -0.35 : 0;
          imuPose.x += dxTrue + driftX;
          imuPose.y += dyTrue + driftY;
          imuPts.push([imuPose.x, imuPose.y]);
          if (imuPts.length > 140) imuPts.shift();

          // GPS measurement every 6 frames
          let gx = tx + (Math.sin(frameCount * 1.7) * (gpsMultipath ? 34 : 5));
          let gy = ty + (Math.cos(frameCount * 2.3) * (gpsMultipath ? 30 : 5));
          if (frameCount % 5 === 0) {
            gpsPts.push([gx, gy]);
            if (gpsPts.length > 28) gpsPts.shift();
          }

          if (kalmanOn) {
            // Predict + Update
            const predX = kfPose.x + dxTrue + driftX * 0.25;
            const predY = kfPose.y + dyTrue + driftY * 0.25;
            const gain = gpsMultipath ? 0.24 : 0.45;
            kfPose.x = predX + gain * (gx - predX);
            kfPose.y = predY + gain * (gy - predY);
            covR = gpsMultipath ? 16 : 8;
          } else {
            kfPose.x = imuPose.x;
            kfPose.y = imuPose.y;
            covR = 46;
          }
          kfPts.push([kfPose.x, kfPose.y]);
          if (kfPts.length > 140) kfPts.shift();

          // Render
          trueDot.setAttribute("cx", tx.toFixed(1));
          trueDot.setAttribute("cy", ty.toFixed(1));
          kfDot.setAttribute("cx", kfPose.x.toFixed(1));
          kfDot.setAttribute("cy", kfPose.y.toFixed(1));
          covEllipse.setAttribute("cx", kfPose.x.toFixed(1));
          covEllipse.setAttribute("cy", kfPose.y.toFixed(1));
          covEllipse.setAttribute("rx", covR);
          covEllipse.setAttribute("ry", Math.round(covR * 0.78));

          imuPathEl.setAttribute("d", imuPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));
          kfPathEl.setAttribute("d", kfPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "));

          gpsDotsG.replaceChildren();
          gpsPts.forEach(([x, y]) => {
            ctx.shape(gpsDotsG, "circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 3.5, fill: "#38bdf8", opacity: 0.75 });
          });

          const errM = (Math.hypot(kfPose.x - tx, kfPose.y - ty) / 14).toFixed(2);
          ctx.status(
            kalmanOn
              ? `Kalman Fusion Active · Error ${errM} m · 2σ radius ${(covR / 14).toFixed(1)} m`
              : `Open-loop IMU drifting! Error ${errM} m`,
            kalmanOn ? "good" : "warn",
          );
          setReadout(ctx, [
            ["Pose Error", `${errM} m`],
            ["GPS Noise", gpsMultipath ? "±2.5 m Multipath" : "±0.4 m Clean"],
            ["IMU Drift", imuDrift ? "Active Drift" : "Calibrated"],
          ]);

          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        ctx.controls.append(
          ctx.btn("🛰️ Toggle GPS Multipath", () => { gpsMultipath = !gpsMultipath; ctx.sfx.pop(); updateStageBadges(); }),
          ctx.btn("🧭 Toggle IMU Drift", () => { imuDrift = !imuDrift; ctx.sfx.pop(); updateStageBadges(); }),
          ctx.btn("🎯 Toggle Kalman Fusion", () => { kalmanOn = !kalmanOn; ctx.sfx.chime(); updateStageBadges(); }, { primary: true }),
          ctx.btn("↺ Reset Trace", () => { resetTrack(); ctx.sfx.pop(); }),
        );
      },
    },

    // 8. UG · Occupancy Grid & A* Path Planning
    {
      id: "astar-planner",
      tier: "ug",
      icon: "🗺️",
      title: "Occupancy Grid & A*",
      prompt: "Tap grid cells to place roadblocks and drag the Goal star to watch A* (f = g + h) search!",
      speech: {
        en: "Tap grid squares to add roadblocks and drag the goal star to run A-star path planning.",
        fr: "Touche la grille pour ajouter des obstacles et déplace la cible pour calculer le chemin A-étoile.",
        zh: "点击网格放置路障，拖动终点星标，实时运行A*路径规划算法。",
        yue: "撳方格放路障，拖動終點星標，實時睇A*路徑規劃點樣搵路。",
      },
      biggerIdea: {
        summary: "A* searches an occupancy grid by prioritizing nodes with lowest f(n) = g(n) + h(n), combining true cost-so-far g(n) with an admissible Euclidean heuristic h(n) to the goal.",
        formula: "f(n) = g(n) + h(n)\nh(n) = √((x − x_goal)² + (y − y_goal)²)",
        note: "An admissible heuristic never overestimates true distance, guaranteeing the shortest collision-free path.",
      },
      mount(ctx) {
        const svg = ctx.svg("Occupancy Grid and A-Star Path Planner");
        ctx.stage.append(svg);

        const cols = 14, rows = 8;
        const cw = 39, ch = 41, ox = 46, oy = 32;
        const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
        // Default obstacle wall
        [2, 3, 4, 5].forEach((r) => (grid[r][5] = 1));
        [1, 2, 3].forEach((r) => (grid[r][9] = 1));

        const start = { c: 1, r: 4 };
        const goal = { c: 12, r: 3 };

        const cellsGroup = ctx.shape(svg, "g", {});
        const pathLine = ctx.shape(svg, "path", { fill: "none", stroke: "#10b981", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" });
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
            ctx.status(`A* found optimal path (${res.path.length} steps, ${res.explored} nodes explored)!`, "good");
          } else {
            pathLine.setAttribute("d", "");
            ctx.status("No valid path! Remove a roadblock so A* can reach the star.", "danger");
          }

          setReadout(ctx, [
            ["Path Length", res.path.length ? `${res.path.length} cells` : "Blocked"],
            ["Explored Nodes", `${res.explored} / ${cols * rows}`],
            ["Goal Cell", `(${goal.c}, ${goal.r})`],
          ]);
        }

        ctx.controls.append(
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
        );

        render();
      },
    },

    // 9. MS · Graph-SLAM & Loop Closure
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

        // True loop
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
          const lg = ctx.shape(svg, "g", { style: "cursor:pointer" });
          ctx.shape(lg, "circle", { cx: p.x, cy: p.y, r: 22, fill: "transparent" });
          ctx.shape(lg, "circle", { cx: p.x, cy: p.y, r: 10, fill: "#eab308", stroke: "#fff", "stroke-width": 2 });
          const lx = li === 1 ? p.x + 26 : li === 3 ? p.x - 26 : p.x;
          const ly = li === 0 ? p.y - 28 : li === 2 ? p.y + 37 : p.y + 4;
          const anchor = li === 1 ? "start" : li === 3 ? "end" : "middle";
          ctx.shape(lg, "text", { x: lx, y: ly, "text-anchor": anchor, "font-size": 11, "font-weight": 800, fill: "#fde047", "pointer-events": "none" }, lm.label);
          lg.addEventListener("click", () => {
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
          });
        });

        const egoDot = ctx.shape(svg, "circle", { cx: 320, cy: 76, r: 11, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5, style: "cursor:pointer" });
        egoDot.addEventListener("click", () => {
          playing = false;
          if (stepIdx >= totalSteps) { stepIdx = 0; closed = false; }
          else stepIdx = Math.min(totalSteps, stepIdx + 2);
          if (stepIdx === totalSteps) { closed = true; ctx.sfx.win(); }
          else ctx.sfx.pop();
          render();
        });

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
            ctx.status("Loop Closure at L1 Fountain! Pose-graph snapped onto ground truth!", "good");
          } else {
            ctx.status(`Step ${stepIdx}/${totalSteps} · Accumulated Drift: ${driftM} m`);
          }

          setReadout(ctx, [
            ["Pose Nodes", `${stepIdx + 1} / ${totalSteps + 1}`],
            ["Loop Closure", closed ? "Solved (0.00 m)" : "Open Loop"],
            ["Drift Error", `${driftM} m`],
          ]);
        }

        ctx.controls.append(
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
        );

        render();
      },
    },

    // 10. MS · POMDP Unprotected Left Turn & V2X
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
        const svg = ctx.svg("POMDP Unprotected Left Turn with Occlusion and V2X");
        ctx.stage.append(svg);

        let egoCreep = 0; // 0..3
        let v2xOn = false;
        let trueYield = Math.random() > 0.45;
        let belief = 0.5;
        let outcome = "";

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#334155" });
        // Intersection cross-roads
        ctx.shape(svg, "rect", { x: 220, y: 14, width: 200, height: 372, fill: "#1e293b" });
        ctx.shape(svg, "rect", { x: 14, y: 120, width: 612, height: 160, fill: "#1e293b" });
        ctx.shape(svg, "line", { x1: 320, y1: 20, x2: 320, y2: 380, stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "10 8" });

        // Occluding Truck in opposite left lane
        ctx.shape(svg, "rect", { x: 252, y: 126, width: 62, height: 78, rx: 10, fill: "#64748b", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 283, y: 168, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "Truck");

        // Oncoming Car
        const oncomingCar = ctx.shape(svg, "rect", { x: 248, y: 36, width: 48, height: 64, rx: 10, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        const v2xWave = ctx.shape(svg, "circle", { cx: 272, cy: 68, r: 46, fill: "none", stroke: "#38bdf8", "stroke-width": 2.5, "stroke-dasharray": "5 4", opacity: 0 });
        const v2xBeacon = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(v2xBeacon, "rect", { x: 144, y: 42, width: 76, height: 36, rx: 10, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 1.8 });
        ctx.shape(v2xBeacon, "text", { x: 182, y: 65, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#bae6fd", "pointer-events": "none" }, "📡 V2X");
        v2xBeacon.addEventListener("click", () => {
          v2xOn = !v2xOn;
          outcome = "";
          ctx.sfx.chime();
          render();
        });

        // Ego Car (tap on stage to creep forward!)
        const egoCar = ctx.shape(svg, "rect", { x: 332, y: 288, width: 48, height: 68, rx: 10, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5, style: "cursor:pointer" });
        egoCar.addEventListener("click", () => {
          egoCreep = Math.min(3, egoCreep + 1);
          outcome = "";
          ctx.sfx.pop();
          render();
        });

        // Belief Meter on right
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
            ctx.status("✅ High b(yield) confirmed — completed safe left turn!", "good");
          } else if (outcome === "safe_wait") {
            ctx.status("✅ Correctly waited for speeding oncoming car to pass!", "good");
          } else if (outcome === "unsafe") {
            ctx.status("⚠️ Unsafe! Turned across oncoming car before resolving b(yield)!", "danger");
          } else {
            ctx.status(`Creep ${egoCreep}/3 · b(yield) = ${belief.toFixed(2)} · Choose Creep, V2X, Wait, or Turn`);
          }

          setReadout(ctx, [
            ["b(yield)", `${(belief * 100).toFixed(0)}%`],
            ["V2X Beacon", v2xOn ? "Connected" : "Off (Occluded)"],
            ["Creep Step", `${egoCreep} / 3`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("🐢 Creep +0.5m", () => {
            egoCreep = Math.min(3, egoCreep + 1);
            outcome = "";
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("📡 Toggle V2X", () => {
            v2xOn = !v2xOn;
            outcome = "";
            ctx.sfx.chime();
            render();
          }),
          ctx.btn("✋ Wait", () => {
            outcome = "safe_wait";
            ctx.sfx.chime();
            render();
          }),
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
        );

        render();
      },
    },

    // 11. PhD · Modular vs. End-to-End Planner & OOD Stress
    {
      id: "ood-planners",
      tier: "phd",
      icon: "🧠",
      title: "Modular vs. E2E under OOD",
      prompt: "Inject rain glare, an upside-down stop sign, or cone maze to compare Modular vs. End-to-End safety!",
      speech: {
        en: "Stress test both an interpretable modular stack and an end-to-end neural policy under out-of-distribution weather and signage.",
        fr: "Teste la pile modulaire interprétable et le modèle bout en bout face aux intempéries et panneaux inhabituels.",
        zh: "在强逆光雨天、倒挂标志或锥桶迷宫等分布外场景下，对比模块化与端到端规划器的可靠性。",
        yue: "喺大雨反光、倒轉路牌或者雪糕筒陣等異常場景下，比較模組化同端到端規劃器。",
      },
      biggerIdea: {
        summary: "Modular pipelines separate Perception, Costmap, and Optimization—making faults auditable and allowing rule-based fallbacks. End-to-End policies map pixels straight to steering, offering smooth human-like driving in-distribution but unpredictable OOD confidence drops.",
        formula: "Modular:  I → Boxes + Costmap C(x,y) → min J(τ)\nE2E:      I → π_θ(a | I)  (Epistemic uncertainty rises on OOD)",
        note: "Modern hybrids pair end-to-end proposals with a formal safety costmap filter.",
      },
      mount(ctx) {
        const svg = ctx.svg("Modular Pipeline vs End-to-End Policy under OOD Shift");
        ctx.stage.append(svg);

        const scenarios = {
          clear: { name: "Clear Day", modConf: 98, e2eConf: 97, modSteer: 0, e2eSteer: 0, note: "Both stacks agree in-distribution." },
          rain: { name: "Rain Glare", modConf: 86, e2eConf: 54, modSteer: -2, e2eSteer: 14, note: "Radar keeps Modular costmap sharp while glare confuses E2E pixels." },
          inverted: { name: "Upside-Down Stop", modConf: 79, e2eConf: 42, modSteer: 0, e2eSteer: 18, note: "Geometric LiDAR stop-line + rule fallback holds Modular; E2E hesitates." },
          cones: { name: "Dense Cone Maze", modConf: 91, e2eConf: 63, modSteer: -12, e2eSteer: -5, note: "A* costmap threads cones cleanly; E2E clips left boundary." },
        };
        let cur = "clear";

        // Split Cards
        ctx.shape(svg, "rect", { x: 14, y: 16, width: 298, height: 368, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 328, y: 16, width: 298, height: 368, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 163, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Modular Stack (Interpretable)");
        ctx.shape(svg, "text", { x: 477, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. End-to-End Neural Policy");

        // Modular boxes
        ["Perception + Radar", "Occupancy Costmap", "Trajectory Optimizer"].map((lbl, i) => {
          ctx.shape(svg, "rect", { x: 38, y: 60 + i * 52, width: 250, height: 38, rx: 10, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2 });
          ctx.shape(svg, "text", { x: 163, y: 84 + i * 52, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, lbl);
        });
        // E2E single blackbox
        ctx.shape(svg, "rect", { x: 352, y: 60, width: 250, height: 142, rx: 14, fill: "#1e1b4b", stroke: "#7c3aed", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: 477, y: 122, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#ede9fe" }, "Pixels → π_θ(steer, accel)");
        const e2eWarn = ctx.shape(svg, "text", { x: 477, y: 154, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fbbf24" }, "Confidence: 97%");

        // Trajectory previews at bottom of each card
        ctx.shape(svg, "rect", { x: 38, y: 226, width: 250, height: 138, rx: 12, fill: "#0f172a" });
        ctx.shape(svg, "rect", { x: 352, y: 226, width: 250, height: 138, rx: 12, fill: "#0f172a" });
        const modPath = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 5, "stroke-linecap": "round" });
        const e2ePath = ctx.shape(svg, "path", { fill: "none", stroke: "#c084fc", "stroke-width": 5, "stroke-linecap": "round" });
        const modConfTxt = ctx.shape(svg, "text", { x: 163, y: 252, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#4ade80" }, "Safe Confidence: 98%");
        const e2eConfTxt = ctx.shape(svg, "text", { x: 477, y: 252, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#c084fc" }, "Policy Confidence: 97%");

        function render() {
          const s = scenarios[cur];
          modPath.setAttribute("d", `M 163 354 Q 163 300 ${163 + s.modSteer * 3} 264`);
          e2ePath.setAttribute("d", `M 477 354 Q 477 300 ${477 + s.e2eSteer * 3} 264`);
          e2ePath.setAttribute("stroke", s.e2eConf < 65 ? "#ef4444" : "#c084fc");
          modConfTxt.textContent = `Costmap Certainty: ${s.modConf}%`;
          e2eConfTxt.textContent = `Policy Confidence: ${s.e2eConf}%`;
          e2eWarn.textContent = s.e2eConf < 65 ? `⚠️ OOD Drift (${s.e2eConf}%)` : `Confidence: ${s.e2eConf}%`;

          ctx.status(`${s.name}: ${s.note}`, cur === "clear" ? "good" : "warn");
          setReadout(ctx, [
            ["Test Condition", s.name],
            ["Modular Certainty", `${s.modConf}% (Auditable)`],
            ["E2E Confidence", `${s.e2eConf}% (${s.e2eConf < 65 ? "OOD Shift!" : "Nominal"})`],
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
          (v) => {
            cur = v;
            render();
          },
        );
        ctx.controls.append(chips);
        render();
      },
    },

    // 12. PhD · Formal Safety: RSS & Control Barrier Functions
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
        const svg = ctx.svg("Responsibility-Sensitive Safety Envelope and Control Barrier Function Filter");
        ctx.stage.append(svg);

        let gamma = 1.1; // 0.3 .. 2.5
        let uDes = 2.8; // -5 .. +4 m/s^2
        let gapM = 24;
        let vEgo = 22; // m/s
        let vLead = 20;
        let cbfEnabled = true;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 170, rx: 16, fill: "#1e293b" });
        // Safe RSS envelope bar behind lead car
        const rssZone = ctx.shape(svg, "rect", { x: 240, y: 66, width: 140, height: 64, rx: 8, fill: "rgba(239,68,68,0.28)", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(svg, "text", { x: 310, y: 56, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fca5a5" }, "RSS d_min Envelope");

        ctx.shape(svg, "rect", { x: 64, y: 78, width: 82, height: 40, rx: 10, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 105, y: 102, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent-on)" }, "EGO");
        const leadCar = ctx.shape(svg, "rect", { x: 410, y: 78, width: 82, height: 40, rx: 10, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });

        // Bottom Controls on SVG: u_des and gamma handles
        ctx.shape(svg, "rect", { x: 14, y: 198, width: 612, height: 186, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 60, y: 244, width: 220, height: 12, rx: 6, fill: "#cbd5e1" });
        ctx.shape(svg, "rect", { x: 360, y: 244, width: 220, height: 12, rx: 6, fill: "#cbd5e1" });
        const uDesTxt = ctx.shape(svg, "text", { x: 170, y: 226, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "AI u_des: +2.8 m/s²");
        const gammaTxt = ctx.shape(svg, "text", { x: 470, y: 226, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "CBF γ: 1.10");
        const filterBanner = ctx.shape(svg, "rect", { x: 60, y: 286, width: 520, height: 74, rx: 12, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2 });
        const filterTxt = ctx.shape(svg, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "CBF Filter Active");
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
          // h_dot = vLead - vEgo - u * rho >= -gamma * h => u <= (vLead - vEgo + gamma * h) / rho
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
            ? `🛡️ CBF Override: ${uDes.toFixed(1)} → ${uSafe.toFixed(2)} m/s²`
            : cbfEnabled
            ? `✅ u_safe = u_des (${uSafe.toFixed(2)} m/s²)`
            : `⚠️ Filter OFF: Raw u = ${uDes.toFixed(1)} m/s²`;
          filterSub.textContent = `h(x) = d − d_min = ${h.toFixed(1)} m  |  ḣ + γh = ${((vLead - vEgo - uSafe * rho) + gamma * h).toFixed(2)} ≥ 0`;

          if (!cbfEnabled && h < 0) {
            ctx.status("⚠️ RSS Safety Envelope violated with CBF Filter OFF!", "danger");
          } else if (overridden) {
            ctx.status(`CBF-QP clamped unsafe +${uDes.toFixed(1)} m/s² down to ${uSafe.toFixed(2)} m/s²!`, "warn");
          } else {
            ctx.status(`Safe RSS Margin h(x) = +${h.toFixed(1)} m · Forward Invariance Held`, "good");
          }

          setReadout(ctx, [
            ["RSS d_min / Gap", `${dMin.toFixed(1)} m / ${gapM.toFixed(1)} m`],
            ["Barrier h(x)", `${h.toFixed(2)} m`],
            ["u_des → u_safe", `${uDes.toFixed(1)} → ${uSafe.toFixed(2)} m/s²`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("⚡ Trigger Cut-In (12m)", () => {
            gapM = 12;
            uDes = 3.2;
            ctx.sfx.boing();
            render();
          }, { variant: "danger" }),
          ctx.btn("🛣️ Nominal Gap (24m)", () => {
            gapM = 24;
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("🛡️ Toggle CBF Filter", () => {
            cbfEnabled = !cbfEnabled;
            ctx.sfx.chime();
            render();
          }, { primary: true }),
        );

        render();
      },
    },
  ];

  S.create({
    id: "self_driving",
    title: "Autopilot Lab",
    icon: "🛰️",
    subtitle: "Sweep LiDAR beams, follow waypoints, build SLAM maps & guard safe lanes.",
    help: "Drag cars, cones, and lookahead targets right on the stage, or jump between all 12 tiers!",
    chapters,
  });
})();
