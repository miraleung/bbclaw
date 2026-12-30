/* Machine Studio — Mechanical Engineering interactive workbench (3-6 through PhD). */
(() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function metricRow(E, label, value, color = "") {
    const valNode = E("span", { class: "stem-readout-val", text: value });
    if (color) valNode.style.color = color;
    return E("div", { class: "stem-readout-row" }, [
      E("span", { class: "stem-readout-label", text: label }),
      valNode,
    ]);
  }

  // Solve symmetric positive semi-definite / general linear system A x = b via Gaussian elimination with partial pivoting
  function solveLinear(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let piv = col;
      let maxV = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r++) {
        const av = Math.abs(M[r][col]);
        if (av > maxV) {
          maxV = av;
          piv = r;
        }
      }
      if (maxV < 1e-12) continue;
      if (piv !== col) {
        const tmp = M[col];
        M[col] = M[piv];
        M[piv] = tmp;
      }
      const diag = M[col][col];
      for (let r = col + 1; r < n; r++) {
        const f = M[r][col] / diag;
        if (f === 0) continue;
        for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
      }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      if (Math.abs(M[r][r]) < 1e-12) continue;
      let s = M[r][n];
      for (let c = r + 1; c < n; c++) s -= M[r][c] * x[c];
      x[r] = s / M[r][r];
    }
    return x;
  }

  const chapters = [
    // =========================================================================
    // 1. 3-6 · Levers & Seesaw Balance
    // =========================================================================
    {
      id: "levers-balance",
      tier: "3-6",
      icon: "⚖️",
      title: "Levers & Balance",
      prompt: "Drag weights onto the notches and slide the pivot to balance the beam!",
      speech: {
        en: "Place weights and move the pivot to balance the seesaw!",
        fr: "Place les poids et déplace le pivot pour équilibrer la balançoire !",
        zh: "把砝码放到横梁上，移动支点让跷跷板平衡！",
        yue: "將砝碼放上橫樑，郁動支點令搖搖板平衡！",
      },
      biggerIdea: {
        summary:
          "A lever balances when turning force (torque) on the left equals turning force on the right. A light weight far from the pivot can balance a heavy weight close to the pivot!",
        formula: "τ = Σ (rᵢ × Fᵢ) = 0   where rᵢ = xᵢ − x_pivot",
        note: "Model assumes a rigid, massless beam with discrete notch positions and static equilibrium check within ±0.3 N·m.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, drag, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Interactive lever seesaw balance", "0 0 640 400");
        ctx.stage.append(root);

        const NOTCH_COUNT = 9; // -4 .. +4
        const notchX = (n) => 320 + n * 52;
        let fulcrum = 0; // -2 .. +2
        let angle = 0;
        let targetAngle = 0;
        let wasBalanced = false;

        const weights = [
          { id: "w1", label: "4 kg", icon: "🐘", mass: 4, color: "#0ea5e9", notch: -2, dockX: 110, dockY: 344 },
          { id: "w2", label: "2 kg", icon: "🐻", mass: 2, color: "#f59e0b", notch: 4, dockX: 210, dockY: 344 },
          { id: "w3", label: "1 kg", icon: "🐦", mass: 1, color: "#10b981", notch: null, dockX: 310, dockY: 344 },
          { id: "w4", label: "2 kg", icon: "🐻", mass: 2, color: "#8b5cf6", notch: null, dockX: 410, dockY: 344 },
        ];

        // Background ground & dock tray
        shape(root, "rect", { x: 24, y: 292, width: 592, height: 90, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 520, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, "Weight Tray");
        shape(root, "line", { x: 70, y: 274, x2: 570, y2: 274, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

        const beamGroup = shape(root, "g", {});
        const beamBar = shape(beamGroup, "rect", { x: 78, y: -12, width: 484, height: 24, rx: 12, fill: "#d97706", stroke: "#92400e", "stroke-width": 2.5 });
        const notchDots = [];
        for (let n = -4; n <= 4; n++) {
          const nx = notchX(n);
          const g = shape(beamGroup, "g", {});
          shape(g, "circle", { cx: nx, cy: 0, r: 6, fill: "#fef3c7", stroke: "#92400e", "stroke-width": 1.5 });
          shape(g, "text", { x: nx, y: 28, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, n === 0 ? "0" : (n > 0 ? `+${n}` : `${n}`));
          notchDots.push(g);
        }

        const weightLayer = shape(root, "g", {});
        const sparkleLayer = shape(root, "g", { "pointer-events": "none" });
        const fulcrumGroup = shape(root, "g", {});
        const fulcrumTri = shape(fulcrumGroup, "polygon", { points: "0,-26 -24,18 24,18", fill: "#0d7a5f", stroke: "#064e3b", "stroke-width": 2.5 });
        const fulcrumHandle = handle(root, notchX(fulcrum), 274, {
          color: "#0d7a5f",
          r: 13,
          hitR: 26,
          label: "▲",
          pulse: true,
          attrs: { "aria-label": "Fulcrum position" },
          onDrag: {
            onMove(x) {
              const nearest = clamp(Math.round((x - 320) / 52), -2, 2);
              if (nearest !== fulcrum) {
                fulcrum = nearest;
                sfx.pop();
                updatePhysics();
              }
            },
          },
        });

        const weightEls = weights.map((w) => {
          const g = shape(weightLayer, "g", { class: "stem-draggable", cursor: "grab" });
          const sz = 20 + w.mass * 4.5;
          const boxH = sz * 1.38 + 10;
          shape(g, "circle", { cx: 0, cy: -boxH * 0.5, r: sz + 10, fill: "transparent" });
          shape(g, "rect", { x: -sz, y: -boxH, width: sz * 2, height: boxH, rx: 10, fill: w.color, stroke: "#0f172a", "stroke-width": 2 });
          shape(g, "text", { x: 0, y: -boxH * 0.52, "text-anchor": "middle", "font-size": 15 + w.mass * 1.2 }, w.icon);
          shape(g, "text", { x: 0, y: -5, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#ffffff" }, w.label);
          drag(g, {
            onMove(x, y) {
              w.dragX = clamp(x, 60, 580);
              w.dragY = clamp(y, 60, 360);
              w.isDragging = true;
              if (y < 275) {
                const candidate = clamp(Math.round((x - 320) / 52), -4, 4);
                const occupied = weights.some((o) => o !== w && o.notch === candidate);
                if (!occupied) w.previewNotch = candidate;
              } else {
                w.previewNotch = null;
              }
              renderPositions();
            },
            onEnd(x, y) {
              w.isDragging = false;
              if (y < 275) {
                const candidate = clamp(Math.round((x - 320) / 52), -4, 4);
                const occupied = weights.some((o) => o !== w && o.notch === candidate);
                w.notch = occupied ? w.notch : candidate;
                sfx.pop();
              } else {
                w.notch = null;
                sfx.whoosh();
              }
              w.previewNotch = null;
              updatePhysics();
            },
          });
          return { w, g };
        });

        function computeTorque() {
          let leftT = 0;
          let rightT = 0;
          let net = 0;
          let onBeam = 0;
          for (const w of weights) {
            if (w.notch === null) continue;
            onBeam++;
            const r = w.notch - fulcrum;
            const tau = r * w.mass; // in kg·notch units
            net += tau;
            if (tau < 0) leftT += Math.abs(tau);
            else rightT += tau;
          }
          return { leftT, rightT, net, onBeam };
        }

        function showSparkles() {
          sparkleLayer.replaceChildren();
          const fx = notchX(fulcrum);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            shape(sparkleLayer, "circle", {
              cx: fx + Math.cos(a) * 44,
              cy: 170 + Math.sin(a) * 32,
              r: 4,
              fill: i % 2 ? "#fbbf24" : "#34d399",
            });
          }
        }

        function updatePhysics() {
          const { leftT, rightT, net, onBeam } = computeTorque();
          targetAngle = clamp(net * 3.2, -16, 16);
          const balanced = onBeam >= 1 && Math.abs(net) < 0.05 && (leftT > 0 || rightT > 0 || weights.some((w) => w.notch === fulcrum));

          if (balanced && !wasBalanced && onBeam >= 2) {
            sfx.win();
            showSparkles();
          } else if (!balanced) {
            sparkleLayer.replaceChildren();
          }
          wasBalanced = balanced;

          const fx = notchX(fulcrum);
          fulcrumGroup.setAttribute("transform", `translate(${fx}, 256)`);
          const hCore = fulcrumHandle.querySelectorAll("circle, text");
          hCore.forEach((n) => {
            if (n.tagName === "circle") n.setAttribute("cx", fx);
            else n.setAttribute("x", fx);
          });

          readout.replaceChildren(
            metricRow(E, "Left Torque", `${leftT.toFixed(1)} kg·u`, "#0284c7"),
            metricRow(E, "Right Torque", `${rightT.toFixed(1)} kg·u`, "#d97706"),
            metricRow(E, "Net Torque", `${net >= 0 ? "+" : ""}${net.toFixed(1)} kg·u`, balanced ? "#16a34a" : "#dc2626"),
            metricRow(E, "Pivot Notch", fulcrum > 0 ? `+${fulcrum}` : `${fulcrum}`),
          );

          if (onBeam === 0) {
            status("Drag weights onto the beam!", "warn");
          } else if (balanced) {
            status("⚖️ Perfectly Balanced! Στ = 0", "good");
          } else if (net < 0) {
            status("⬅️ Left side is heavier — slide weight or pivot!", "warn");
          } else {
            status("➡️ Right side is heavier — slide weight or pivot!", "warn");
          }
        }

        function renderPositions() {
          const fx = notchX(fulcrum);
          const rad = (angle * Math.PI) / 180;
          const beamPivotY = 230;
          beamGroup.setAttribute("transform", `translate(${fx}, ${beamPivotY}) rotate(${angle.toFixed(2)}) translate(${-fx}, 0)`);

          for (const { w, g } of weightEls) {
            if (w.isDragging) {
              g.setAttribute("transform", `translate(${w.dragX}, ${w.dragY})`);
            } else if (w.notch !== null) {
              const dx = notchX(w.notch) - fx;
              const dy = -12;
              const wx = fx + dx * Math.cos(rad) - dy * Math.sin(rad);
              const wy = beamPivotY + dx * Math.sin(rad) + dy * Math.cos(rad);
              g.setAttribute("transform", `translate(${wx.toFixed(1)}, ${wy.toFixed(1)}) rotate(${angle.toFixed(2)})`);
            } else {
              g.setAttribute("transform", `translate(${w.dockX}, ${w.dockY})`);
            }
          }
        }

        let raf = 0;
        const tick = () => {
          angle += (targetAngle - angle) * 0.16;
          renderPositions();
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        onCleanup(() => cancelAnimationFrame(raf));

        const resetBtn = btn("Reset Beam", () => {
          fulcrum = 0;
          weights[0].notch = -2;
          weights[1].notch = 4;
          weights[2].notch = null;
          weights[3].notch = null;
          sfx.pop();
          updatePhysics();
        });
        const balanceBtn = btn("Auto-Balance", () => {
          fulcrum = 0;
          weights[0].notch = -2;
          weights[1].notch = 4;
          weights[2].notch = null;
          weights[3].notch = null;
          updatePhysics();
          ctx.speakCue();
        }, { primary: true });

        ctx.controls.append(balanceBtn, resetBtn);
        updatePhysics();
      },
    },

    // =========================================================================
    // 2. 3-6 · Gears & Gear Ratios
    // =========================================================================
    {
      id: "gear-ratios",
      tier: "3-6",
      icon: "⚙️",
      title: "Gears & Ratios",
      prompt: "Tap gears to swap teeth (8T / 16T / 24T) and spin the crank handle!",
      speech: {
        en: "Snap different sized gears and turn the crank to watch speeds change!",
        fr: "Change la taille des engrenages et tourne la manivelle pour voir la vitesse changer !",
        zh: "更换不同齿数的齿轮，转动摇柄看看转速怎么变化！",
        yue: "換唔同大細嘅齒輪，轉動手柄睇下轉速點變！",
      },
      biggerIdea: {
        summary:
          "Meshing gears always spin in opposite directions. A small gear driving a big gear slows down speed but multiplies turning force (torque).",
        formula: "ω_out / ω_in = (−1)^(n−1) × (N_in / N_out)",
        note: "Each tooth pitch is identical (module m = 4.2 px) so 8T, 16T, and 24T gears mesh cleanly when center distances equal (R₁ + R₂).",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, chipGroup, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Interactive meshing gear train", "0 0 640 400");
        ctx.stage.append(root);

        const SIZES = [8, 16, 24];
        const MODULE = 4.2;
        const COLORS = { 8: "#0ea5e9", 16: "#f59e0b", 24: "#10b981" };
        let slots = [16, 8, 24]; // input, idler, output
        let thetaIn = 0;
        let autoSpin = true;
        let rpmIn = 30;

        shape(root, "rect", { x: 26, y: 26, width: 588, height: 348, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)" });
        const gearsLayer = shape(root, "g", {});
        const labelLayer = shape(root, "g", { "pointer-events": "none" });
        const crankLayer = shape(root, "g", {});

        function buildGearPath(teeth, rPitch) {
          const rOut = rPitch + MODULE * 0.9;
          const rIn = Math.max(10, rPitch - MODULE * 1.1);
          const pts = [];
          const step = (Math.PI * 2) / teeth;
          for (let i = 0; i < teeth; i++) {
            const a0 = i * step;
            const a1 = a0 + step * 0.22;
            const a2 = a0 + step * 0.48;
            const a3 = a0 + step * 0.72;
            pts.push(`${(Math.cos(a0) * rIn).toFixed(1)},${(Math.sin(a0) * rIn).toFixed(1)}`);
            pts.push(`${(Math.cos(a1) * rOut).toFixed(1)},${(Math.sin(a1) * rOut).toFixed(1)}`);
            pts.push(`${(Math.cos(a2) * rOut).toFixed(1)},${(Math.sin(a2) * rOut).toFixed(1)}`);
            pts.push(`${(Math.cos(a3) * rIn).toFixed(1)},${(Math.sin(a3) * rIn).toFixed(1)}`);
          }
          return "M " + pts.join(" L ") + " Z";
        }

        const gearGroups = [];
        let centers = [];

        function computeCenters() {
          const r0 = slots[0] * MODULE;
          const r1 = slots[1] * MODULE;
          const r2 = slots[2] * MODULE;
          const x0 = 320 - r1 - r2;
          const x1 = x0 + r0 + r1;
          const x2 = x1 + r1 + r2;
          centers = [
            { x: x0, y: 195, r: r0, teeth: slots[0] },
            { x: x1, y: 195, r: r1, teeth: slots[1] },
            { x: x2, y: 195, r: r2, teeth: slots[2] },
          ];
        }

        function rebuildGears() {
          computeCenters();
          gearsLayer.replaceChildren();
          labelLayer.replaceChildren();
          gearGroups.length = 0;

          centers.forEach((c, idx) => {
            const g = shape(gearsLayer, "g", { class: "stem-draggable", cursor: "pointer" });
            const rotG = shape(g, "g", {});
            shape(rotG, "path", {
              d: buildGearPath(c.teeth, c.r),
              fill: COLORS[c.teeth],
              stroke: "#0f172a",
              "stroke-width": 2.2,
              "fill-opacity": 0.9,
            });
            // Spokes & hub
            shape(rotG, "circle", { cx: 0, cy: 0, r: Math.max(8, c.r * 0.48), fill: "var(--surface)", stroke: "#0f172a", "stroke-width": 2 });
            for (let k = 0; k < 4; k++) {
              const ka = (k * Math.PI) / 2;
              shape(rotG, "line", { x1: 0, y1: 0, x2: Math.cos(ka) * c.r * 0.72, y2: Math.sin(ka) * c.r * 0.72, stroke: "#0f172a", "stroke-width": 3, "stroke-linecap": "round" });
            }
            shape(rotG, "circle", { cx: 0, cy: 0, r: 8, fill: "#0f172a" });
            g.setAttribute("transform", `translate(${c.x}, ${c.y})`);

            g.addEventListener("click", () => {
              const nextIdx = (SIZES.indexOf(slots[idx]) + 1) % SIZES.length;
              slots[idx] = SIZES[nextIdx];
              sfx.pop();
              rebuildGears();
              updateTelemetry();
            });

            shape(labelLayer, "text", {
              x: c.x,
              y: 332,
              "text-anchor": "middle",
              "font-size": 13,
              "font-weight": 800,
              fill: "var(--ink)",
            }, `${idx === 0 ? "In" : idx === 1 ? "Mid" : "Out"}: ${c.teeth}T`);

            gearGroups.push(rotG);
          });

          updateCrankHandle();
        }

        let lastAngle = 0;
        const crankHandle = handle(crankLayer, 160, 195, {
          color: "#ef4444",
          r: 13,
          hitR: 26,
          label: "↻",
          pulse: true,
          attrs: { "aria-label": "Spin input crank" },
          onDrag: {
            onStart(x, y) {
              autoSpin = false;
              spinBtn.textContent = "▶ Auto Spin";
              lastAngle = Math.atan2(y - centers[0].y, x - centers[0].x);
            },
            onMove(x, y) {
              const a = Math.atan2(y - centers[0].y, x - centers[0].x);
              let da = a - lastAngle;
              if (da > Math.PI) da -= Math.PI * 2;
              if (da < -Math.PI) da += Math.PI * 2;
              thetaIn += da;
              lastAngle = a;
              renderAngles();
            },
          },
        });

        function updateCrankHandle() {
          const c0 = centers[0];
          const rad = thetaIn;
          const hx = c0.x + Math.cos(rad) * Math.max(24, c0.r * 0.72);
          const hy = c0.y + Math.sin(rad) * Math.max(24, c0.r * 0.72);
          crankHandle.querySelectorAll("circle").forEach((n) => {
            n.setAttribute("cx", hx.toFixed(1));
            n.setAttribute("cy", hy.toFixed(1));
          });
          crankHandle.querySelectorAll("text").forEach((n) => {
            n.setAttribute("x", hx.toFixed(1));
            n.setAttribute("y", (hy + 5).toFixed(1));
          });
        }

        function renderAngles() {
          const a0 = thetaIn;
          const a1 = -thetaIn * (slots[0] / slots[1]) + Math.PI / slots[1];
          const a2 = thetaIn * (slots[0] / slots[2]);
          const deg = (r) => ((r * 180) / Math.PI).toFixed(2);
          if (gearGroups[0]) gearGroups[0].setAttribute("transform", `rotate(${deg(a0)})`);
          if (gearGroups[1]) gearGroups[1].setAttribute("transform", `rotate(${deg(a1)})`);
          if (gearGroups[2]) gearGroups[2].setAttribute("transform", `rotate(${deg(a2)})`);
          updateCrankHandle();
        }

        function updateTelemetry() {
          const ratio = slots[0] / slots[2];
          const outRpm = rpmIn * ratio;
          const mechAdv = slots[2] / slots[0];
          readout.replaceChildren(
            metricRow(E, "Input → Output", `${slots[0]}T → ${slots[1]}T → ${slots[2]}T`),
            metricRow(E, "Speed Ratio", `${ratio.toFixed(2)}× (${outRpm.toFixed(1)} RPM)`, "#0284c7"),
            metricRow(E, "Torque Boost", `${mechAdv.toFixed(2)}×`, "#16a34a"),
            metricRow(E, "Directions", "CW ↻ → CCW ↺ → CW ↻"),
          );
          status(`⚙️ ${slots[0]}T drives ${slots[2]}T · Output ${ratio >= 1 ? "faster" : "stronger"} (${ratio.toFixed(2)}×)`, "good");
        }

        const spinBtn = btn("⏸ Pause Spin", () => {
          autoSpin = !autoSpin;
          spinBtn.textContent = autoSpin ? "⏸ Pause Spin" : "▶ Auto Spin";
          sfx.pop();
        }, { primary: true });

        const speedChips = chipGroup(
          [
            { value: "15", label: "Slow" },
            { value: "30", label: "Medium" },
            { value: "60", label: "Fast" },
          ],
          "30",
          (val) => {
            rpmIn = Number(val);
            autoSpin = true;
            spinBtn.textContent = "⏸ Pause Spin";
            updateTelemetry();
          },
        );

        let lastT = performance.now();
        let raf = 0;
        const loop = (now) => {
          const dt = Math.min(0.05, (now - lastT) / 1000);
          lastT = now;
          if (autoSpin) {
            thetaIn += ((rpmIn * Math.PI * 2) / 60) * dt;
            renderAngles();
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        ctx.controls.append(spinBtn, speedChips);
        rebuildGears();
        updateTelemetry();
      },
    },

    // =========================================================================
    // 3. 7-12 · Pulleys & Mechanical Advantage
    // =========================================================================
    {
      id: "pulleys-advantage",
      tier: "7-12",
      icon: "⛓️",
      title: "Pulleys & Advantage",
      prompt: "Switch pulley rigging (1×, 2×, 4×) and pull the rope handle downward!",
      speech: {
        en: "More rope strands cut your pull force, but you pull farther!",
        fr: "Plus il y a de brins de corde, moins il faut tirer fort, mais plus on tire long !",
        zh: "滑轮组绳股越多越省力，但拉绳子的距离也更长！",
        yue: "滑輪組繩數越多越省力，但拉繩嘅距離亦會變長！",
      },
      biggerIdea: {
        summary:
          "Energy is conserved: ideal pulleys multiply force by the number of load-supporting rope segments n, while requiring n times the rope travel distance.",
        formula: "F_pull = W / n     and     d_rope = n · h_load",
        note: "Assumes ideal frictionless sheaves and massless rope; real sheaves lose ~3–5% per sheave to bearing friction.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, btn, readout, status, sfx } = ctx;
        const root = svg("Pulley mechanical advantage simulator", "0 0 640 400");
        ctx.stage.append(root);

        const LOAD_N = 400;
        let rig = 2; // 1, 2, or 4
        let pullDist = 20; // 0 .. 180 px

        // Beam & floor
        shape(root, "rect", { x: 90, y: 22, width: 320, height: 18, rx: 6, fill: "#475569" });
        shape(root, "line", { x: 40, y: 368, x2: 600, y2: 368, stroke: "var(--line-strong)", "stroke-width": 4 });

        const ropeLayer = shape(root, "g", {});
        const pulleyLayer = shape(root, "g", {});
        const crateGroup = shape(root, "g", {});

        // Work bar chart on right
        shape(root, "rect", { x: 430, y: 50, width: 184, height: 295, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 522, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Force vs Distance");
        const forceBar = shape(root, "rect", { x: 460, y: 110, width: 42, height: 140, rx: 8, fill: "#0ea5e9" });
        const distBar = shape(root, "rect", { x: 540, y: 110, width: 42, height: 140, rx: 8, fill: "#f59e0b" });
        const forceBarLbl = shape(root, "text", { x: 481, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Force");
        const distBarLbl = shape(root, "text", { x: 561, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Travel");
        const workEqLbl = shape(root, "text", { x: 522, y: 320, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--accent)" }, "Work = F × d");

        const pullHandle = handle(root, 340, 140, {
          color: "#ef4444",
          r: 14,
          hitR: 28,
          label: "↓",
          pulse: true,
          attrs: { "aria-label": "Pull rope handle down" },
          onDrag: {
            onMove(_x, y) {
              pullDist = clamp(y - 95, 0, 220);
              render();
            },
          },
        });

        function drawSheave(cx, cy, r = 20) {
          shape(pulleyLayer, "circle", { cx, cy, r, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 3 });
          shape(pulleyLayer, "circle", { cx, cy, r: 5, fill: "#0f172a" });
        }

        function render() {
          ropeLayer.replaceChildren();
          pulleyLayer.replaceChildren();
          crateGroup.replaceChildren();

          const minBlockY = rig === 1 ? 115 : 118;
          const blockY = Math.max(minBlockY, 250 - pullDist / rig);
          const hy = 95 + pullDist;
          const ropeAttrs = { stroke: "#d97706", "stroke-width": 4, fill: "none", "stroke-linecap": "round" };

          if (rig === 1) {
            shape(ropeLayer, "line", { x1: 220, y1: 66, x2: 220, y2: blockY, ...ropeAttrs });
            shape(ropeLayer, "line", { x1: 260, y1: 66, x2: 340, y2: hy, ...ropeAttrs });
            drawSheave(240, 66, 20);
            shape(pulleyLayer, "line", { x1: 240, y1: 40, x2: 240, y2: 66, stroke: "#334155", "stroke-width": 4 });
          } else if (rig === 2) {
            shape(ropeLayer, "line", { x1: 205, y1: 40, x2: 205, y2: blockY, ...ropeAttrs });
            shape(ropeLayer, "line", { x1: 245, y1: blockY, x2: 245, y2: 68, ...ropeAttrs });
            shape(ropeLayer, "line", { x1: 285, y1: 68, x2: 340, y2: hy, ...ropeAttrs });
            drawSheave(225, blockY, 20);
            drawSheave(265, 68, 20);
            shape(pulleyLayer, "line", { x1: 265, y1: 40, x2: 265, y2: 68, stroke: "#334155", "stroke-width": 4 });
          } else {
            // 4x block & tackle: 4 supporting vertical strands
            const xs = [185, 212, 238, 265];
            shape(ropeLayer, "line", { x1: xs[0], y1: 40, x2: xs[0], y2: blockY, ...ropeAttrs });
            shape(ropeLayer, "line", { x1: xs[1], y1: blockY, x2: xs[1], y2: 72, ...ropeAttrs });
            shape(ropeLayer, "line", { x1: xs[2], y1: 72, x2: xs[2], y2: blockY, ...ropeAttrs });
            shape(ropeLayer, "line", { x1: xs[3], y1: blockY, x2: xs[3], y2: 72, ...ropeAttrs });
            shape(ropeLayer, "line", { x1: 295, y1: 72, x2: 340, y2: hy, ...ropeAttrs });
            drawSheave(200, blockY, 17);
            drawSheave(252, blockY, 17);
            drawSheave(225, 72, 17);
            drawSheave(278, 72, 17);
            shape(pulleyLayer, "line", { x1: 252, y1: 40, x2: 252, y2: 72, stroke: "#334155", "stroke-width": 4 });
          }

          // Crate attached below movable pulley / rope end
          const crateTop = blockY + (rig === 1 ? 6 : 22);
          shape(crateGroup, "line", { x1: 225, y1: blockY, x2: 225, y2: crateTop + 6, stroke: "#334155", "stroke-width": 3.5 });
          shape(crateGroup, "rect", { x: 185, y: crateTop + 6, width: 80, height: 64, rx: 10, fill: "#0284c7", stroke: "#0f172a", "stroke-width": 2.5 });
          shape(crateGroup, "text", { x: 225, y: crateTop + 44, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fff" }, `${LOAD_N} N`);

          // Update handle position
          pullHandle.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", 340);
            c.setAttribute("cy", hy);
          });
          pullHandle.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", 340);
            t.setAttribute("y", hy + 5);
          });

          const pullForce = LOAD_N / rig;
          const ropeM = pullDist / 100; // meters
          const liftM = (250 - blockY) / 100;
          const workJ = pullForce * ropeM;

          const fH = (pullForce / LOAD_N) * 145;
          const dH = clamp((ropeM / 2.2) * 145, 6, 145);
          forceBar.setAttribute("y", 255 - fH);
          forceBar.setAttribute("height", fH);
          distBar.setAttribute("y", 255 - dH);
          distBar.setAttribute("height", dH);
          forceBarLbl.textContent = `${pullForce.toFixed(0)} N`;
          distBarLbl.textContent = `${ropeM.toFixed(2)} m`;
          workEqLbl.textContent = `Work = ${workJ.toFixed(0)} J`;

          readout.replaceChildren(
            metricRow(E, "Mechanical Adv.", `${rig}×`),
            metricRow(E, "Pull Force F", `${pullForce.toFixed(0)} N`, "#0284c7"),
            metricRow(E, "Rope Pulled d", `${ropeM.toFixed(2)} m`, "#d97706"),
            metricRow(E, "Crate Lift h", `${liftM.toFixed(2)} m`, "#16a34a"),
          );
          status(`⛓️ ${rig}× Rigging: Pull ${pullForce.toFixed(0)} N to lift ${LOAD_N} N (${liftM.toFixed(2)} m up)`, "good");
        }

        const rigChips = chipGroup(
          [
            { value: "1", label: "1× Fixed" },
            { value: "2", label: "2× Pulley" },
            { value: "4", label: "4× Tackle" },
          ],
          "2",
          (val) => {
            rig = Number(val);
            render();
          },
        );
        const resetBtn = btn("Lower Load", () => {
          pullDist = 20;
          sfx.whoosh();
          render();
        });
        ctx.controls.append(rigChips, resetBtn);
        render();
      },
    },

    // =========================================================================
    // 4. 7-12 · Springs, Dampers & Oscillation
    // =========================================================================
    {
      id: "spring-damper",
      tier: "7-12",
      icon: "🌀",
      title: "Springs & Dampers",
      prompt: "Drag the hanging mass down and release to test spring stiffness & oil damping!",
      speech: {
        en: "Pull the mass and let go! Watch how stiffness and oil damping shape the bounce.",
        fr: "Tire la masse et lâche ! Observe comment le ressort et l’amortisseur changent le rebond.",
        zh: "把重物往下拉再松开，看看弹簧刚度和阻尼油怎么改变振动！",
        yue: "將重物拉低再放手，睇下彈簧硬度同阻尼油點樣改變震動！",
      },
      biggerIdea: {
        summary:
          "A mass-spring-damper follows Newton's second law. The damping ratio ζ compares actual damping c to critical damping c_crit = 2√(mk).",
        formula: "m·x'' + c·x' + k·x = 0     ζ = c / (2√(mk))",
        note: "ζ < 1 underdamped (oscillates), ζ = 1 critically damped (fastest return without overshoot), ζ > 1 overdamped (sluggish return).",
      },
      mount(ctx) {
        const { E, shape, svg, drag, chipGroup, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Mass spring damper oscillator", "0 0 640 400");
        ctx.stage.append(root);

        const MASS = 2.0; // kg
        let k = 40; // N/m (20, 40, 80)
        let zetaMode = "under"; // under=0.14, crit=1.0, over=1.8
        let x = 0.65; // displacement (m-scaled, -1..1 -> *70 px)
        let v = 0;
        let dragging = false;
        const eqY = 215;
        const trace = [];

        // Support ceiling
        shape(root, "rect", { x: 42, y: 24, width: 204, height: 18, rx: 6, fill: "#475569" });
        shape(root, "line", { x1: 42, y1: eqY, x2: 246, y2: eqY, stroke: "var(--line-strong)", "stroke-dasharray": "5 5" });

        // Dashpot outer cylinder
        shape(root, "rect", { x: 170, y: 120, width: 32, height: 95, rx: 6, fill: "var(--sky-soft)", stroke: "#0284c7", "stroke-width": 2.5 });
        const springPath = shape(root, "path", { fill: "none", stroke: "#d97706", "stroke-width": 4, "stroke-linejoin": "round" });
        const pistonRod = shape(root, "line", { x1: 186, y1: 42, x2: 186, y2: 165, stroke: "#334155", "stroke-width": 4 });
        const pistonHead = shape(root, "rect", { x: 175, y: 162, width: 22, height: 8, rx: 3, fill: "#0284c7" });

        const massG = shape(root, "g", { class: "stem-draggable", cursor: "grab" });
        shape(massG, "rect", { x: 64, y: -24, width: 150, height: 48, rx: 12, fill: "#0d7a5f", stroke: "#064e3b", "stroke-width": 2.5 });
        shape(massG, "text", { x: 139, y: 6, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#fff" }, "2.0 kg  ↕ Drag");

        // Graph panel
        shape(root, "rect", { x: 266, y: 28, width: 350, height: 344, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 441, y: 52, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Displacement x(t)");
        shape(root, "line", { x1: 284, y1: eqY, x2: 598, y2: eqY, stroke: "var(--line-strong)", "stroke-dasharray": "4 4" });
        const tracePath = shape(root, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 3, "stroke-linecap": "round" });
        const liveDot = shape(root, "circle", { cx: 590, cy: eqY, r: 5.5, fill: "#ef4444" });

        drag(massG, {
          onStart() {
            dragging = true;
            v = 0;
          },
          onMove(_mx, my) {
            x = clamp((my - eqY) / 90, -0.95, 1.0);
            renderGeom();
          },
          onEnd() {
            dragging = false;
            sfx.boing();
          },
        });

        function zetaVal() {
          return zetaMode === "under" ? 0.14 : zetaMode === "crit" ? 1.0 : 1.9;
        }

        function updateReadout() {
          const z = zetaVal();
          const cCrit = 2 * Math.sqrt(MASS * k);
          const c = z * cCrit;
          const wn = Math.sqrt(k / MASS);
          readout.replaceChildren(
            metricRow(E, "Stiffness k", `${k} N/m`),
            metricRow(E, "Damping c", `${c.toFixed(1)} N·s/m`),
            metricRow(E, "Ratio ζ", z.toFixed(2), z < 1 ? "#0284c7" : z === 1 ? "#16a34a" : "#d97706"),
            metricRow(E, "Freq ωₙ", `${wn.toFixed(2)} rad/s`),
          );
          const label = z < 1 ? "Underdamped (Bounces)" : z === 1 ? "Critically Damped (Fastest Stop)" : "Overdamped (Slow Ooze)";
          status(`🌀 ζ = ${z.toFixed(2)} · ${label}`, z === 1 ? "good" : "warn");
        }

        function renderGeom() {
          const massY = eqY + x * 90;
          massG.setAttribute("transform", `translate(0, ${massY.toFixed(1)})`);
          // Helical spring from y=42 to massY-24 at x=112
          const topY = 42;
          const botY = massY - 24;
          const coils = 9;
          let d = `M 112 ${topY}`;
          for (let i = 1; i < coils; i++) {
            const yy = lerp(topY + 8, botY - 8, i / coils);
            const xx = 112 + (i % 2 === 0 ? -18 : 18);
            d += ` L ${xx} ${yy.toFixed(1)}`;
          }
          d += ` L 112 ${botY.toFixed(1)}`;
          springPath.setAttribute("d", d);

          const pHeadY = clamp(massY - 52, 126, 204);
          pistonRod.setAttribute("y1", pHeadY);
          pistonRod.setAttribute("y2", massY - 24);
          pistonHead.setAttribute("y", pHeadY - 4);

          if (trace.length > 1) {
            const pts = trace.map((val, i) => {
              const px = 286 + (i / 140) * 308;
              const py = eqY + val * 90;
              return `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
            });
            tracePath.setAttribute("d", pts.join(" "));
            const last = trace[trace.length - 1];
            liveDot.setAttribute("cx", (286 + ((trace.length - 1) / 140) * 308).toFixed(1));
            liveDot.setAttribute("cy", (eqY + last * 90).toFixed(1));
          }
        }

        let lastT = performance.now();
        let raf = 0;
        const loop = (now) => {
          const dt = Math.min(0.03, (now - lastT) / 1000);
          lastT = now;
          if (!dragging) {
            const c = zetaVal() * 2 * Math.sqrt(MASS * k);
            // Sub-step RK2 for stability
            const sub = 4;
            const h = dt / sub;
            for (let s = 0; s < sub; s++) {
              const a1 = (-k * x - c * v) / MASS;
              const xMid = x + 0.5 * h * v;
              const vMid = v + 0.5 * h * a1;
              const a2 = (-k * xMid - c * vMid) / MASS;
              x += h * vMid;
              v += h * a2;
            }
          }
          trace.push(x);
          if (trace.length > 140) trace.shift();
          renderGeom();
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const kChips = chipGroup(
          [
            { value: "20", label: "Soft k" },
            { value: "40", label: "Med k" },
            { value: "80", label: "Stiff k" },
          ],
          "40",
          (val) => {
            k = Number(val);
            updateReadout();
          },
        );
        const cChips = chipGroup(
          [
            { value: "under", label: "Underdamped" },
            { value: "crit", label: "Critical" },
            { value: "over", label: "Overdamped" },
          ],
          "under",
          (val) => {
            zetaMode = val;
            updateReadout();
          },
        );
        const pluckBtn = btn("Pluck Mass", () => {
          x = 0.85;
          v = 0;
          trace.length = 0;
          sfx.boing();
        }, { primary: true });

        ctx.controls.append(kChips, cChips, pluckBtn);
        updateReadout();
      },
    },

    // =========================================================================
    // 5. HS · 4-Bar Linkages & Grashof Crank
    // =========================================================================
    {
      id: "four-bar-linkage",
      tier: "hs",
      icon: "🔗",
      title: "4-Bar Linkage",
      prompt: "Drag the crank pin and rocker pivot to test Grashof rotation & trace the coupler!",
      speech: {
        en: "Drag the linkage pins to see when a crank can spin a full circle and watch the coupler curve!",
        fr: "Déplace les pivots pour tester la loi de Grashof et tracer la courbe du coupleur !",
        zh: "拖动四杆机构的铰链，检验格拉肖夫条件并观察连杆曲线！",
        yue: "拖動四桿機構嘅鉸鏈，測試格拉肖夫條件同觀察連桿軌跡！",
      },
      biggerIdea: {
        summary:
          "Grashof's law predicts whether a four-bar linkage can make a full 360° revolution: the sum of the shortest (s) and longest (l) links must not exceed the other two (p + q).",
        formula: "s + l ≤ p + q   (Grashof Condition)",
        note: "Used in windshield wipers, walking robots, bicycle suspension, and folding doors. Non-Grashof links lock at toggle angles.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, chipGroup, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Interactive 4-bar linkage simulator", "0 0 640 400");
        ctx.stage.append(root);

        const O2 = { x: 210, y: 245 };
        let O4 = { x: 430, y: 245 };
        let L2 = 66; // crank
        let L3 = 195; // coupler
        let L4 = 128; // rocker
        let theta2 = 0.6;
        let autoRun = true;
        let dir = 1;

        shape(root, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        const curvePath = shape(root, "path", { fill: "none", stroke: "#8b5cf6", "stroke-width": 3, "stroke-dasharray": "4 3" });
        const groundLine = shape(root, "line", { stroke: "#64748b", "stroke-width": 4, "stroke-dasharray": "8 6" });
        const couplerTri = shape(root, "polygon", { fill: "#f59e0b", "fill-opacity": 0.28, stroke: "#d97706", "stroke-width": 2.5 });
        const link2Line = shape(root, "line", { stroke: "#0ea5e9", "stroke-width": 8, "stroke-linecap": "round" });
        const link3Line = shape(root, "line", { stroke: "#f59e0b", "stroke-width": 8, "stroke-linecap": "round" });
        const link4Line = shape(root, "line", { stroke: "#10b981", "stroke-width": 8, "stroke-linecap": "round" });

        // Fixed pivot O2
        shape(root, "polygon", { points: `${O2.x},${O2.y} ${O2.x - 14},${O2.y + 22} ${O2.x + 14},${O2.y + 22}`, fill: "#334155" });
        shape(root, "circle", { cx: O2.x, cy: O2.y, r: 7, fill: "#fff", stroke: "#0f172a", "stroke-width": 2.5 });
        const pDot = shape(root, "circle", { r: 7, fill: "#8b5cf6", stroke: "#fff", "stroke-width": 2 });

        function solvePose(t2) {
          const L1 = Math.hypot(O4.x - O2.x, O4.y - O2.y);
          const ax = O2.x + L2 * Math.cos(t2);
          const ay = O2.y + L2 * Math.sin(t2);
          const dx = O4.x - ax;
          const dy = O4.y - ay;
          const d = Math.hypot(dx, dy);
          if (d < 1e-3 || d > L3 + L4 - 0.5 || d < Math.abs(L3 - L4) + 0.5) return null;
          const a = (L3 * L3 - L4 * L4 + d * d) / (2 * d);
          const h = Math.sqrt(Math.max(0, L3 * L3 - a * a));
          const mx = ax + (a * dx) / d;
          const my = ay + (a * dy) / d;
          // Open configuration (elbow up)
          const bx = mx + (h * dy) / d;
          const by = my - (h * dx) / d;
          const cAngle = Math.atan2(by - ay, bx - ax) - 0.55;
          const px = ax + L3 * 0.62 * Math.cos(cAngle);
          const py = ay + L3 * 0.62 * Math.sin(cAngle);
          return { L1, ax, ay, bx, by, px, py };
        }

        function updateCurveAndStatus() {
          const L1 = Math.hypot(O4.x - O2.x, O4.y - O2.y);
          const arr = [L1, L2, L3, L4].sort((a, b) => a - b);
          const grashof = arr[0] + arr[3] <= arr[1] + arr[2];
          let kind = "Non-Grashof (Triple Rocker)";
          if (grashof) {
            if (Math.abs(arr[0] - L2) < 1) kind = "Crank-Rocker (Full 360°)";
            else if (Math.abs(arr[0] - L1) < 1) kind = "Double-Crank (Drag-Link)";
            else kind = "Double-Rocker (Grashof)";
          }

          // Trace coupler curve across 180 samples
          let dStr = "";
          let penUp = true;
          for (let i = 0; i <= 180; i++) {
            const t = (i / 180) * Math.PI * 2;
            const pose = solvePose(t);
            if (!pose) {
              penUp = true;
              continue;
            }
            dStr += `${penUp ? "M" : "L"} ${pose.px.toFixed(1)} ${pose.py.toFixed(1)} `;
            penUp = false;
          }
          curvePath.setAttribute("d", dStr);

          readout.replaceChildren(
            metricRow(E, "Ground L₁", `${L1.toFixed(0)} px`),
            metricRow(E, "Crank L₂", `${L2.toFixed(0)} px`, "#0ea5e9"),
            metricRow(E, "s + l vs p + q", `${(arr[0] + arr[3]).toFixed(0)} vs ${(arr[1] + arr[2]).toFixed(0)}`, grashof ? "#16a34a" : "#d97706"),
            metricRow(E, "Type", kind),
          );
          status(grashof ? `✅ Grashof True · ${kind}` : `⚠️ Non-Grashof · ${kind}`, grashof ? "good" : "warn");
        }

        function updateHandleEl(hEl, x, y) {
          hEl.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", x.toFixed(1));
            c.setAttribute("cy", y.toFixed(1));
          });
          hEl.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", x.toFixed(1));
            t.setAttribute("y", (y + 5).toFixed(1));
          });
        }

        const crankHandle = handle(root, O2.x + L2, O2.y, {
          color: "#0ea5e9",
          r: 11,
          hitR: 25,
          label: "A",
          pulse: true,
          attrs: { "aria-label": "Drag crank pin" },
          onDrag: {
            onStart() {
              autoRun = false;
              runBtn.textContent = "▶ Spin Crank";
            },
            onMove(x, y) {
              const nextR = clamp(Math.hypot(x - O2.x, y - O2.y), 35, 115);
              const nextT = Math.atan2(y - O2.y, x - O2.x);
              const prevL2 = L2;
              L2 = nextR;
              if (solvePose(nextT)) {
                theta2 = nextT;
              } else {
                L2 = prevL2;
              }
              updateCurveAndStatus();
              renderPose();
            },
          },
        });

        const o4Handle = handle(root, O4.x, O4.y, {
          color: "#10b981",
          r: 12,
          hitR: 25,
          label: "O4",
          attrs: { "aria-label": "Drag ground pivot O4" },
          onDrag: {
            onMove(x, y) {
              O4.x = clamp(x, 300, 560);
              O4.y = clamp(y, 170, 320);
              if (!solvePose(theta2)) {
                // Find a valid angle near theta2
                for (let a = 0; a < Math.PI * 2; a += 0.1) {
                  if (solvePose(a)) {
                    theta2 = a;
                    break;
                  }
                }
              }
              updateHandleEl(o4Handle, O4.x, O4.y);
              updateCurveAndStatus();
              renderPose();
            },
          },
        });

        function renderPose() {
          const pose = solvePose(theta2);
          if (!pose) return;
          groundLine.setAttribute("x1", O2.x);
          groundLine.setAttribute("y1", O2.y);
          groundLine.setAttribute("x2", O4.x);
          groundLine.setAttribute("y2", O4.y);

          link2Line.setAttribute("x1", O2.x);
          link2Line.setAttribute("y1", O2.y);
          link2Line.setAttribute("x2", pose.ax);
          link2Line.setAttribute("y2", pose.ay);

          link3Line.setAttribute("x1", pose.ax);
          link3Line.setAttribute("y1", pose.ay);
          link3Line.setAttribute("x2", pose.bx);
          link3Line.setAttribute("y2", pose.by);

          link4Line.setAttribute("x1", O4.x);
          link4Line.setAttribute("y1", O4.y);
          link4Line.setAttribute("x2", pose.bx);
          link4Line.setAttribute("y2", pose.by);

          couplerTri.setAttribute("points", `${pose.ax},${pose.ay} ${pose.bx},${pose.by} ${pose.px},${pose.py}`);
          pDot.setAttribute("cx", pose.px);
          pDot.setAttribute("cy", pose.py);
          updateHandleEl(crankHandle, pose.ax, pose.ay);
        }

        let raf = 0;
        const loop = () => {
          if (autoRun) {
            const candidate = theta2 + dir * 0.032;
            if (solvePose(candidate)) {
              theta2 = candidate;
            } else {
              dir *= -1; // Bounce at toggle limit for non-Grashof!
              theta2 += dir * 0.032;
            }
            renderPose();
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const runBtn = btn("⏸ Pause Crank", () => {
          autoRun = !autoRun;
          runBtn.textContent = autoRun ? "⏸ Pause Crank" : "▶ Spin Crank";
          sfx.pop();
        }, { primary: true });
        const presets = chipGroup(
          [
            { value: "crank", label: "Crank-Rocker" },
            { value: "non", label: "Non-Grashof" },
            { value: "drag", label: "Double-Crank" },
          ],
          "crank",
          (val) => {
            if (val === "crank") {
              O4 = { x: 430, y: 245 };
              L2 = 66;
              L3 = 195;
              L4 = 128;
            } else if (val === "non") {
              O4 = { x: 485, y: 245 };
              L2 = 95;
              L3 = 145;
              L4 = 105;
            } else {
              O4 = { x: 315, y: 245 };
              L2 = 98;
              L3 = 185;
              L4 = 148;
            }
            if (!solvePose(theta2)) theta2 = 0.2;
            updateHandleEl(o4Handle, O4.x, O4.y);
            updateCurveAndStatus();
            renderPose();
          },
        );
        ctx.controls.append(runBtn, presets);
        updateCurveAndStatus();
        renderPose();
      },
    },

    // =========================================================================
    // 6. HS · Stress, Strain & Young's Modulus
    // =========================================================================
    {
      id: "stress-strain",
      tier: "hs",
      icon: "📈",
      title: "Stress & Strain",
      prompt: "Pick a material and drag the hydraulic grip rightward to stretch it to fracture!",
      speech: {
        en: "Pull the test specimen to compare stiffness, yield point, and fracture!",
        fr: "Tire sur l’éprouvette pour comparer la rigidité, la limite élastique et la rupture !",
        zh: "拉伸不同材料的试件，观察弹性斜率、屈服点和断裂！",
        yue: "拉長唔同材料試件，睇下彈性斜率、屈服點同斷裂過程！",
      },
      biggerIdea: {
        summary:
          "Stress σ = F/A measures internal force intensity, while strain ε = ΔL/L₀ measures relative stretch. Young's modulus E = σ/ε is the slope of the linear elastic region.",
        formula: "σ = E · ε   (Hooke's Law)     E_steel ≈ 200 GPa",
        note: "Ductile metals (Aluminum, Steel) yield and neck before breaking; brittle Glass snaps cleanly right out of the elastic zone.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, btn, readout, status, sfx } = ctx;
        const root = svg("Tensile stress strain tester", "0 0 640 400");
        ctx.stage.append(root);

        const MATERIALS = {
          steel: { name: "Steel", E: 200, yieldS: 400, uts: 560, epsY: 0.025, epsU: 0.14, epsF: 0.22, color: "#475569", ductile: true },
          alum: { name: "Aluminum", E: 70, yieldS: 270, uts: 340, epsY: 270 / (70 * 80), epsU: 0.13, epsF: 0.19, color: "#38bdf8", ductile: true },
          glass: { name: "Glass", E: 72, yieldS: 180, uts: 180, epsY: 180 / (72 * 80), epsU: 180 / (72 * 80), epsF: 180 / (72 * 80), color: "#a5f3fc", ductile: false },
          rubber: { name: "Rubber", E: 0.8, yieldS: 35, uts: 45, epsY: 0.10, epsU: 0.30, epsF: 0.36, color: "#f97316", ductile: true },
        };

        let matKey = "steel";
        let pullNorm = 0.08; // 0 .. 1 mapped to strain 0 .. maxPlotStrain
        let snapped = false;

        // Top panel: tensile tester
        shape(root, "rect", { x: 24, y: 20, width: 592, height: 126, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "rect", { x: 46, y: 48, width: 32, height: 70, rx: 6, fill: "#334155" }); // fixed left jaw
        const specG = shape(root, "g", {});
        const specLeft = shape(specG, "path", { stroke: "#0f172a", "stroke-width": 2 });
        const specRight = shape(specG, "path", { stroke: "#0f172a", "stroke-width": 2 });
        const gripJaw = shape(root, "rect", { x: 280, y: 48, width: 30, height: 70, rx: 6, fill: "#0284c7" });

        // Bottom panel: Stress-Strain Curve
        shape(root, "rect", { x: 24, y: 158, width: 592, height: 222, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        const ox = 86, oy = 342, pw = 490, ph = 152;
        shape(root, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "text", { x: ox + pw / 2, y: 368, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Strain ε (stretch)");
        shape(root, "text", { x: 46, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, transform: `rotate(-90 46 ${oy - ph / 2})` }, "Stress σ (MPa)");

        const fullCurve = shape(root, "path", { fill: "none", stroke: "var(--line-strong)", "stroke-width": 2.5, "stroke-dasharray": "5 5" });
        const activeCurve = shape(root, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 4, "stroke-linecap": "round" });
        const yieldMarker = shape(root, "circle", { r: 5, fill: "#f59e0b", stroke: "#0f172a", "stroke-width": 1.5 });
        const curDot = shape(root, "circle", { r: 6.5, fill: "#ef4444", stroke: "#fff", "stroke-width": 2 });

        function stressAt(eps, m) {
          if (eps > m.epsF) return 0;
          if (!m.ductile) {
            return m.yieldS * clamp(eps / m.epsF, 0, 1);
          }
          // Consistent elastic slope proportional to E (with visual strain scale)
          const eVisual = m.epsY;
          if (eps <= eVisual) {
            return m.yieldS * (eps / eVisual);
          }
          if (eps <= m.epsU) {
            const t = (eps - eVisual) / (m.epsU - eVisual);
            return m.yieldS + (m.uts - m.yieldS) * Math.sin((t * Math.PI) / 2);
          }
          const t = (eps - m.epsU) / (m.epsF - m.epsU);
          return m.uts * (1 - 0.18 * t * t);
        }

        const gripHandle = handle(root, 310, 83, {
          color: "#ef4444",
          r: 13,
          hitR: 26,
          label: "→",
          pulse: true,
          attrs: { "aria-label": "Pull hydraulic tensile grip" },
          onDrag: {
            onMove(x) {
              const prevSnap = snapped;
              pullNorm = clamp((x - 240) / 310, 0, 1);
              const m = MATERIALS[matKey];
              const curEps = pullNorm * 0.36;
              snapped = curEps >= m.epsF;
              if (snapped && !prevSnap) sfx.boing();
              render();
            },
          },
        });

        function render() {
          const m = { ...MATERIALS[matKey], key: matKey };
          const maxEpsPlot = 0.36;
          const curEps = pullNorm * maxEpsPlot;
          snapped = curEps >= m.epsF;
          const curSig = stressAt(curEps, m);

          const gripX = 240 + pullNorm * 310;
          gripJaw.setAttribute("x", gripX);
          gripHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cx", gripX + 15));
          gripHandle.querySelectorAll("text").forEach((t) => t.setAttribute("x", gripX + 15));

          // Draw dogbone specimen from x=78 to gripX
          const len = gripX - 78;
          const midX = 78 + len / 2;
          const neck = snapped ? 0 : curEps > m.epsU && m.ductile ? 11 * ((curEps - m.epsU) / (m.epsF - m.epsU)) : 0;
          const halfH = 18 - neck;
          if (!snapped) {
            specLeft.setAttribute("fill", m.color);
            specLeft.setAttribute("d", `M 78 60 L ${midX - 24} 65 Q ${midX} ${65 + neck} ${midX + 24} 65 L ${gripX} 60 L ${gripX} 106 L ${midX + 24} 101 Q ${midX} ${101 - neck} ${midX - 24} 101 L 78 106 Z`);
            specRight.setAttribute("d", "");
          } else {
            specLeft.setAttribute("fill", m.color);
            specLeft.setAttribute("d", `M 78 62 L ${midX - 10} 72 L ${midX - 16} 94 L 78 104 Z`);
            specRight.setAttribute("fill", m.color);
            specRight.setAttribute("d", `M ${midX + 14} 72 L ${gripX} 62 L ${gripX} 104 L ${midX + 10} 94 Z`);
          }

          // Plot curves
          const maxS = 620;
          const toX = (e) => ox + (e / maxEpsPlot) * pw;
          const toY = (s) => oy - (s / maxS) * ph;

          let dFull = "";
          let dAct = "";
          const N = 80;
          for (let i = 0; i <= N; i++) {
            const e = (i / N) * m.epsF;
            const s = stressAt(e, m);
            const px = toX(e).toFixed(1);
            const py = toY(s).toFixed(1);
            dFull += `${i === 0 ? "M" : "L"} ${px} ${py} `;
            if (e <= curEps) dAct += `${i === 0 ? "M" : "L"} ${px} ${py} `;
          }
          fullCurve.setAttribute("d", dFull);
          activeCurve.setAttribute("d", dAct || `M ${ox} ${oy}`);
          activeCurve.setAttribute("stroke", snapped ? "#94a3b8" : "#ef4444");

          const eYVis = m.epsY;
          yieldMarker.setAttribute("cx", toX(eYVis));
          yieldMarker.setAttribute("cy", toY(m.yieldS));
          curDot.setAttribute("cx", toX(Math.min(curEps, m.epsF)));
          curDot.setAttribute("cy", toY(curSig));

          const zone = snapped ? "FRACTURED" : curEps <= eYVis ? "Elastic (Reversible)" : "Plastic Yielding";
          readout.replaceChildren(
            metricRow(E, "Material", m.name),
            metricRow(E, "Modulus E", `${m.E} GPa`),
            metricRow(E, "Stress σ", `${curSig.toFixed(0)} MPa`, "#ef4444"),
            metricRow(E, "Strain ε", `${(curEps * 100).toFixed(1)}%`, "#0284c7"),
          );
          status(snapped ? `💥 ${m.name} fractured at ε = ${(m.epsF * 100).toFixed(1)}%!` : `📈 ${m.name}: ${zone} · σ = ${curSig.toFixed(0)} MPa`, snapped ? "danger" : curEps > eYVis ? "warn" : "good");
        }

        const matChips = chipGroup(
          [
            { value: "steel", label: "Steel" },
            { value: "alum", label: "Aluminum" },
            { value: "glass", label: "Glass" },
            { value: "rubber", label: "Rubber" },
          ],
          "steel",
          (val) => {
            matKey = val;
            pullNorm = 0.06;
            snapped = false;
            render();
          },
        );
        const resetBtn = btn("New Specimen", () => {
          pullNorm = 0.06;
          snapped = false;
          sfx.pop();
          render();
        });
        ctx.controls.append(matChips, resetBtn);
        render();
      },
    },

    // =========================================================================
    // 7. UG · Truss Forces & Method of Joints
    // =========================================================================
    {
      id: "truss-joints",
      tier: "ug",
      icon: "📐",
      title: "Truss Joints",
      prompt: "Drag the load arrow across the truss joints to inspect tension & compression!",
      speech: {
        en: "Move the load across the truss joints and see members stretch in blue or compress in red!",
        fr: "Déplace la charge sur les nœuds du treillis pour voir la traction en bleu et la compression en rouge !",
        zh: "把荷载拖动到桁架的不同节点，看看蓝色拉杆和红色压杆的受力变化！",
        yue: "將荷載拖去桁架唔同節點，睇下藍色拉力桿同紅色壓力桿點變！",
      },
      biggerIdea: {
        summary:
          "The Method of Joints enforces ΣFₓ = 0 and ΣFᵧ = 0 at every pin joint. Members pulled apart carry Tension (blue); members squished carry Compression (red).",
        formula: "ΣFₓ = 0,   ΣFᵧ = 0   at each pin joint",
        note: "Statically determinate 5-joint Warren truss with left pin support and right roller support. Zero-force members appear pale gray.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, readout, status, sfx } = ctx;
        const root = svg("Static truss method of joints solver", "0 0 640 400");
        ctx.stage.append(root);

        // Equilateral-ish 5-joint Warren truss:
        // Bottom: J0(90, 290), J2(320, 290), J4(550, 290)
        // Top:    J1(205, 130), J3(435, 130)
        const joints = [
          { id: 0, name: "J0 (Pin)", x: 90, y: 290 },
          { id: 1, name: "J1 (Top L)", x: 205, y: 130 },
          { id: 2, name: "J2 (Mid)", x: 320, y: 290 },
          { id: 3, name: "J3 (Top R)", x: 435, y: 130 },
          { id: 4, name: "J4 (Roll)", x: 550, y: 290 },
        ];
        const members = [
          [0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4],
        ];
        const loadTargets = [1, 2, 3];
        let activeJoint = 2;
        let loadKN = 40;

        shape(root, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        // Pin & roller symbols
        shape(root, "polygon", { points: "90,296 72,324 108,324", fill: "#475569" });
        shape(root, "polygon", { points: "550,296 534,316 566,316", fill: "#475569" });
        shape(root, "circle", { cx: 540, cy: 322, r: 5, fill: "#475569" });
        shape(root, "circle", { cx: 560, cy: 322, r: 5, fill: "#475569" });

        const memberLayer = shape(root, "g", {});
        const jointLayer = shape(root, "g", {});
        const loadArrow = shape(root, "line", { stroke: "#7c3aed", "stroke-width": 5, "stroke-linecap": "round" });
        const loadHead = shape(root, "polygon", { fill: "#7c3aed" });
        const rxnLText = shape(root, "text", { x: 90, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0d7a5f" });
        const rxnRText = shape(root, "text", { x: 550, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0d7a5f" });

        function solveTruss() {
          // Build 10x10 equilibrium matrix for 7 member axial forces + Rx0, Ry0, Ry4
          const A = Array.from({ length: 10 }, () => new Array(10).fill(0));
          const b = new Array(10).fill(0);
          members.forEach(([u, v], mIdx) => {
            const dx = joints[v].x - joints[u].x;
            const dy = joints[v].y - joints[u].y;
            const L = Math.hypot(dx, dy);
            const ux = dx / L, uy = dy / L;
            // Force pulled from u -> v adds +ux, +uy to joint u, and -ux, -uy to joint v
            A[2 * u][mIdx] += ux;
            A[2 * u + 1][mIdx] += uy;
            A[2 * v][mIdx] -= ux;
            A[2 * v + 1][mIdx] -= uy;
          });
          // Unknowns 7: Rx0, 8: Ry0, 9: Ry4 (screen y+ is downward, so upward reaction is negative y)
          A[0][7] = 1;
          A[1][8] = -1;
          A[2 * 4 + 1][9] = -1;
          // Applied downward load (+loadKN in +y) at activeJoint -> moved to RHS as -F_ext
          b[2 * activeJoint + 1] = -loadKN;
          const sol = solveLinear(A, b);
          return {
            forces: sol.slice(0, 7),
            Rx0: sol[7],
            Ry0: sol[8],
            Ry4: sol[9],
          };
        }

        const loadHandle = handle(root, 320, 220, {
          color: "#7c3aed",
          r: 13,
          hitR: 28,
          label: "F",
          pulse: true,
          attrs: { "aria-label": "Drag applied load across truss" },
          onDrag: {
            onMove(x, y) {
              let best = activeJoint;
              let bestD = Infinity;
              for (const jId of loadTargets) {
                const d = Math.abs(x - joints[jId].x);
                if (d < bestD) {
                  bestD = d;
                  best = jId;
                }
              }
              if (best !== activeJoint) {
                activeJoint = best;
                sfx.pop();
              }
              const j = joints[activeJoint];
              loadKN = Math.round(clamp((j.y - y) * 0.7, 10, 80));
              render();
            },
          },
        });

        function render() {
          const { forces, Ry0, Ry4 } = solveTruss();
          memberLayer.replaceChildren();
          jointLayer.replaceChildren();

          let maxAbs = 0;
          let maxDesc = "";
          members.forEach(([u, v], idx) => {
            const f = forces[idx]; // + = tension, - = compression
            const af = Math.abs(f);
            if (af > maxAbs) {
              maxAbs = af;
              maxDesc = `J${u}-J${v}: ${f >= 0 ? "+" : ""}${f.toFixed(1)} kN (${f >= 0 ? "T" : "C"})`;
            }
            const col = af < 0.5 ? "#94a3b8" : f > 0 ? "#0284c7" : "#ef4444";
            const w = 4 + clamp((af / 60) * 8, 0, 9);
            const p1 = joints[u], p2 = joints[v];
            shape(memberLayer, "line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: col, "stroke-width": w, "stroke-linecap": "round" });
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            shape(memberLayer, "rect", { x: mx - 24, y: my - 10, width: 48, height: 18, rx: 6, fill: "var(--surface)", stroke: col, "stroke-width": 1.2 });
            shape(memberLayer, "text", { x: mx, y: my + 3, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: col }, `${f >= 0 ? "+" : ""}${f.toFixed(0)}`);
          });

          joints.forEach((j) => {
            shape(jointLayer, "circle", { cx: j.x, cy: j.y, r: 9, fill: j.id === activeJoint ? "#7c3aed" : "var(--surface)", stroke: "#0f172a", "stroke-width": 2.5 });
            shape(jointLayer, "text", { x: j.x, y: j.y - 14, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `J${j.id}`);
          });

          const tj = joints[activeJoint];
          const arrowLen = 28 + loadKN * 0.85;
          const hy = tj.y - arrowLen;
          loadArrow.setAttribute("x1", tj.x);
          loadArrow.setAttribute("y1", hy);
          loadArrow.setAttribute("x2", tj.x);
          loadArrow.setAttribute("y2", tj.y - 11);
          loadHead.setAttribute("points", `${tj.x},${tj.y - 7} ${tj.x - 8},${tj.y - 21} ${tj.x + 8},${tj.y - 21}`);
          loadHandle.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", tj.x);
            c.setAttribute("cy", hy);
          });
          loadHandle.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", tj.x);
            t.setAttribute("y", hy + 5);
          });

          rxnLText.textContent = `R₀ = ${Ry0.toFixed(1)} kN ↑`;
          rxnRText.textContent = `R₄ = ${Ry4.toFixed(1)} kN ↑`;

          readout.replaceChildren(
            metricRow(E, "Load Location", `Joint J${activeJoint} (${loadKN} kN)`),
            metricRow(E, "Reactions", `R₀=${Ry0.toFixed(1)} · R₄=${Ry4.toFixed(1)} kN`, "#0d7a5f"),
            metricRow(E, "Peak Member", maxDesc, "#ef4444"),
            metricRow(E, "Legend", "+Blue Tension / −Red Comp."),
          );
          status(`📐 Equilibrium ΣF=0 solved · Peak: ${maxDesc}`, "good");
        }

        const jChips = chipGroup(
          [
            { value: "1", label: "Load J1" },
            { value: "2", label: "Load J2" },
            { value: "3", label: "Load J3" },
          ],
          "2",
          (val) => {
            activeJoint = Number(val);
            render();
          },
        );
        ctx.controls.append(jChips);
        render();
      },
    },

    // =========================================================================
    // 8. UG · Thermodynamics: Carnot & Otto Cycles
    // =========================================================================
    {
      id: "thermo-cycles",
      tier: "ug",
      icon: "🔥",
      title: "Carnot & Otto Cycles",
      prompt: "Drag the cycle phase handle or switch Carnot vs Otto to integrate work on the P-V loop!",
      speech: {
        en: "Drag through the four engine strokes and see how heat turns into work on the pressure volume loop!",
        fr: "Parcours les quatre temps du moteur et vois comment la chaleur devient du travail !",
        zh: "拖动循环相位滑点，在压力-体积图上观察热机如何把热量变成机械功！",
        yue: "拖動循環相位，喺壓力體積圖上面睇熱機點樣將熱量變做功！",
      },
      biggerIdea: {
        summary:
          "The area enclosed inside a clockwise P–V loop equals net work output W = ∮ P dV. No heat engine operating between T_H and T_C can beat the Carnot efficiency limit.",
        formula: "η = W_net / Q_in ≤ η_Carnot = 1 − T_C / T_H     Otto: η = 1 − 1 / r^(γ−1)",
        note: "Model uses ideal diatomic gas (γ = 1.4), T_C = 300 K, T_H = 900 K (Carnot) and compression ratio r (Otto).",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Carnot and Otto thermodynamic cycle simulator", "0 0 640 400");
        ctx.stage.append(root);

        let cycleType = "otto"; // "otto" or "carnot"
        let rComp = 8; // compression ratio 4..10
        let phase = 0.25; // 0..1 around cycle
        let autoRun = true;

        // Left: Cylinder & Piston
        shape(root, "rect", { x: 24, y: 24, width: 210, height: 352, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 129, y: 48, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Cylinder");
        shape(root, "rect", { x: 64, y: 74, width: 130, height: 210, rx: 8, fill: "none", stroke: "#334155", "stroke-width": 4 });
        const gasChamber = shape(root, "rect", { x: 68, y: 78, width: 122, height: 100, fill: "#fef3c7" });
        const pistonHead = shape(root, "rect", { x: 68, y: 178, width: 122, height: 26, rx: 4, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });
        const conRod = shape(root, "line", { x1: 129, y1: 204, x2: 129, y2: 315, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
        const strokeTag = shape(root, "text", { x: 129, y: 344, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Compression");

        // Right: P-V Diagram
        shape(root, "rect", { x: 248, y: 24, width: 368, height: 352, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        const ox = 292, oy = 330, pw = 298, ph = 250;
        shape(root, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "text", { x: ox + pw / 2, y: 358, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Volume V");
        shape(root, "text", { x: 268, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, transform: `rotate(-90 268 ${oy - ph / 2})` }, "Pressure P");

        const loopFill = shape(root, "path", { fill: "#f97316", "fill-opacity": 0.22, stroke: "#ef4444", "stroke-width": 3.5 });
        const phaseDot = handle(root, ox + 120, oy - 120, {
          color: "#0ea5e9",
          r: 10,
          hitR: 25,
          label: "●",
          pulse: true,
          attrs: { "aria-label": "Drag thermodynamic cycle phase" },
          onDrag: {
            onStart() {
              autoRun = false;
              runBtn.textContent = "▶ Run Cycle";
            },
            onMove(x, y) {
              // Find closest point on sampled loop
              const pts = sampleCycle();
              let bestI = 0, bestD = Infinity;
              pts.forEach((pt, idx) => {
                const px = ox + ((pt.V - 1) / (rComp - 1)) * (pw - 24) + 12;
                const py = oy - (pt.P / 52) * (ph - 16);
                const d = Math.hypot(x - px, y - py);
                if (d < bestD) {
                  bestD = d;
                  bestI = idx;
                }
              });
              phase = bestI / pts.length;
              renderState();
            },
          },
        });

        function sampleCycle() {
          const gamma = 1.4;
          const pts = [];
          const N = 30;
          if (cycleType === "otto") {
            // 1->2 Isentropic compression: V from rComp to 1, P from 1 to rComp^gamma
            const P1 = 1.0;
            const P2 = P1 * Math.pow(rComp, gamma);
            const P3 = P2 * 2.3;
            const P4 = P3 / Math.pow(rComp, gamma);
            for (let i = 0; i < N; i++) {
              const V = lerp(rComp, 1, i / N);
              pts.push({ V, P: P1 * Math.pow(rComp / V, gamma), name: "1→2 Isentropic Compression", temp: 300 * Math.pow(rComp / V, gamma - 1) });
            }
            for (let i = 0; i < N; i++) {
              const P = lerp(P2, P3, i / N);
              pts.push({ V: 1, P, name: "2→3 Heat Addition (Spark)", temp: 300 * (P / P2) * Math.pow(rComp, gamma - 1) });
            }
            for (let i = 0; i < N; i++) {
              const V = lerp(1, rComp, i / N);
              pts.push({ V, P: P3 * Math.pow(1 / V, gamma), name: "3→4 Power Expansion", temp: 900 * Math.pow(1 / V, gamma - 1) });
            }
            for (let i = 0; i < N; i++) {
              const P = lerp(P4, P1, i / N);
              pts.push({ V: rComp, P, name: "4→1 Heat Rejection", temp: 300 + (P - P1) * 40 });
            }
          } else {
            // Carnot: 1->2 Isothermal compression (TC=300), 2->3 Adiabatic comp (TC->TH=900), 3->4 Isothermal exp (TH), 4->1 Adiabatic exp
            const V1 = rComp;
            const V2 = Math.max(2.2, rComp * 0.45);
            const V3 = V2 * Math.pow(300 / 900, 1 / (gamma - 1));
            const V4 = V1 * Math.pow(300 / 900, 1 / (gamma - 1));
            const P1 = 1.6;
            const P2 = (P1 * V1) / V2;
            const P3 = P2 * Math.pow(V2 / V3, gamma);
            const P4 = (P3 * V3) / V4;
            for (let i = 0; i < N; i++) {
              const V = lerp(V1, V2, i / N);
              pts.push({ V, P: (P1 * V1) / V, name: "1→2 Isothermal Compression (T_C)", temp: 300 });
            }
            for (let i = 0; i < N; i++) {
              const V = lerp(V2, V3, i / N);
              pts.push({ V, P: P2 * Math.pow(V2 / V, gamma), name: "2→3 Adiabatic Compression", temp: lerp(300, 900, i / N) });
            }
            for (let i = 0; i < N; i++) {
              const V = lerp(V3, V4, i / N);
              pts.push({ V, P: (P3 * V3) / V, name: "3→4 Isothermal Expansion (T_H)", temp: 900 });
            }
            for (let i = 0; i < N; i++) {
              const V = lerp(V4, V1, i / N);
              pts.push({ V, P: P4 * Math.pow(V4 / V, gamma), name: "4→1 Adiabatic Expansion", temp: lerp(900, 300, i / N) });
            }
          }
          return pts;
        }

        function computeWork(pts) {
          let w = 0;
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            w += 0.5 * (a.P + b.P) * (b.V - a.V);
          }
          return Math.abs(w);
        }

        function renderState() {
          const pts = sampleCycle();
          const maxP = Math.max(45, ...pts.map((p) => p.P)) * 1.08;
          const minV = Math.min(...pts.map((p) => p.V));
          const maxV = Math.max(...pts.map((p) => p.V));

          const toX = (V) => ox + 14 + ((V - minV) / Math.max(0.1, maxV - minV)) * (pw - 28);
          const toY = (P) => oy - (P / maxP) * (ph - 16);

          const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.V).toFixed(1)} ${toY(p.P).toFixed(1)}`).join(" ") + " Z";
          loopFill.setAttribute("d", d);

          const idx = Math.floor(phase * pts.length) % pts.length;
          const cur = pts[idx];
          const px = toX(cur.V);
          const py = toY(cur.P);
          phaseDot.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", px.toFixed(1));
            c.setAttribute("cy", py.toFixed(1));
          });
          phaseDot.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", px.toFixed(1));
            t.setAttribute("y", (py + 4).toFixed(1));
          });

          // Piston height maps cur.V between minV (top=35px) and maxV (bottom=185px)
          const vNorm = (cur.V - minV) / Math.max(0.1, maxV - minV);
          const hGas = 34 + vNorm * 145;
          gasChamber.setAttribute("height", hGas.toFixed(1));
          const hotness = clamp((cur.temp - 300) / 700, 0, 1);
          gasChamber.setAttribute("fill", hotness > 0.55 ? "#fb923c" : hotness > 0.25 ? "#fde047" : "#bae6fd");
          const pY = 78 + hGas;
          pistonHead.setAttribute("y", pY.toFixed(1));
          conRod.setAttribute("y1", (pY + 26).toFixed(1));
          strokeTag.textContent = cur.name;

          const work = computeWork(pts);
          const etaCarnot = 1 - 300 / 900; // 66.7%
          const etaOtto = 1 - 1 / Math.pow(rComp, 0.4);
          const eta = cycleType === "carnot" ? etaCarnot : etaOtto;

          readout.replaceChildren(
            metricRow(E, "Cycle", cycleType === "carnot" ? "Carnot (Ideal)" : `Otto (r=${rComp}:1)`),
            metricRow(E, "Net Work ∮PdV", `${work.toFixed(1)} kJ/kg`, "#ef4444"),
            metricRow(E, "Efficiency η", `${(eta * 100).toFixed(1)}%`, "#16a34a"),
            metricRow(E, "Carnot Bound", `${(etaCarnot * 100).toFixed(1)}%`, "#0284c7"),
          );
          status(`🔥 ${cur.name} · η = ${(eta * 100).toFixed(1)}% (Carnot max 66.7%)`, "good");
        }

        let raf = 0;
        const loop = () => {
          if (autoRun) {
            phase = (phase + 0.0045) % 1;
            renderState();
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const cycleChips = chipGroup(
          [
            { value: "otto", label: "Otto Cycle" },
            { value: "carnot", label: "Carnot Cycle" },
          ],
          "otto",
          (v) => {
            cycleType = v;
            renderState();
          },
        );
        const rChips = chipGroup(
          [
            { value: "5", label: "r = 5:1" },
            { value: "8", label: "r = 8:1" },
            { value: "11", label: "r = 11:1" },
          ],
          "8",
          (v) => {
            rComp = Number(v);
            renderState();
          },
        );
        const runBtn = btn("⏸ Pause", () => {
          autoRun = !autoRun;
          runBtn.textContent = autoRun ? "⏸ Pause" : "▶ Run Cycle";
          sfx.pop();
        }, { primary: true });

        ctx.controls.append(cycleChips, rChips, runBtn);
        renderState();
      },
    },

    // =========================================================================
    // 9. MS · Fluid Dynamics: Bernoulli & Airfoil
    // =========================================================================
    {
      id: "bernoulli-airfoil",
      tier: "ms",
      icon: "✈️",
      title: "Bernoulli & Airfoil",
      prompt: "Drag the airfoil pitch handle to change angle of attack — watch lift & stall!",
      speech: {
        en: "Tilt the wing to speed air over the top for lift, or tilt too far and watch it stall!",
        fr: "Incline l’aile pour créer de la portance grâce à Bernoulli, ou décroche au-delà de l’angle critique !",
        zh: "调整机翼迎角，观察伯努利效应如何产生升力，以及超过临界迎角时的失速涡旋！",
        yue: "調較機翼迎角，睇下伯努利效應點樣產生升力同超過臨界角點解會失速！",
      },
      biggerIdea: {
        summary:
          "Faster airflow over a curved or pitched wing lowers static pressure via Bernoulli's principle, generating upward lift. Beyond α_crit ≈ 15°, boundary layer separation causes stall.",
        formula: "P + ½ρv² = const     C_L ≈ 2π sin(α)  (pre-stall)",
        note: "Switch to Venturi Pipe mode to see fluid speed up inside a narrow throat while manometer pressure columns drop.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Bernoulli airfoil and Venturi simulator", "0 0 640 400");
        ctx.stage.append(root);

        let mode = "airfoil"; // "airfoil" | "venturi"
        let aoaDeg = 6; // -10 .. +24
        let throatFrac = 0.45; // 0.25 .. 0.85
        let tPhase = 0;

        shape(root, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "#0f172a" });
        const fieldLayer = shape(root, "g", {});
        const streamLayer = shape(root, "g", {});
        const bodyLayer = shape(root, "g", {});
        const vecLayer = shape(root, "g", {});

        const pitchHandle = handle(root, 440, 180, {
          color: "#fbbf24",
          r: 13,
          hitR: 28,
          label: "α",
          pulse: true,
          attrs: { "aria-label": "Drag airfoil angle or Venturi throat" },
          onDrag: {
            onMove(_x, y) {
              if (mode === "airfoil") {
                aoaDeg = clamp(Math.round((200 - y) / 4.2), -10, 24);
              } else {
                throatFrac = clamp((y - 70) / 110, 0.24, 0.85);
              }
              updateTelemetry();
            },
          },
        });

        function updateHandle(x, y) {
          pitchHandle.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", x);
            c.setAttribute("cy", y);
          });
          pitchHandle.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", x);
            t.setAttribute("y", y + 5);
          });
        }

        function computeLift() {
          const stalled = aoaDeg > 15;
          const rad = (aoaDeg * Math.PI) / 180;
          const cl = stalled
            ? 1.15 - (aoaDeg - 15) * 0.08
            : clamp(2 * Math.PI * Math.sin(rad + 0.05), -0.8, 1.65);
          const cd = 0.04 + 0.002 * aoaDeg * aoaDeg + (stalled ? (aoaDeg - 15) * 0.045 : 0);
          return { cl, cd, stalled };
        }

        function updateTelemetry() {
          if (mode === "airfoil") {
            const { cl, cd, stalled } = computeLift();
            const dp = cl * 420;
            updateHandle(440, 200 - aoaDeg * 4.2);
            readout.replaceChildren(
              metricRow(E, "Angle α", `${aoaDeg}°`),
              metricRow(E, "Lift Coeff C_L", cl.toFixed(2), stalled ? "#ef4444" : "#34d399"),
              metricRow(E, "Drag Coeff C_D", cd.toFixed(2)),
              metricRow(E, "ΔP (Bot−Top)", `${dp.toFixed(0)} Pa`, "#38bdf8"),
            );
            status(stalled ? `⚠️ STALL at α = ${aoaDeg}°! Boundary layer separated.` : `✈️ Lift Active · α = ${aoaDeg}°, C_L = ${cl.toFixed(2)}`, stalled ? "danger" : "good");
          } else {
            const v1 = 2.0;
            const areaRatio = 1 / throatFrac;
            const v2 = v1 * areaRatio;
            const dp = 0.5 * 1000 * (v2 * v2 - v1 * v1) / 1000; // kPa (water)
            updateHandle(320, 70 + throatFrac * 110);
            readout.replaceChildren(
              metricRow(E, "Throat Ratio", `${(throatFrac * 100).toFixed(0)}%`),
              metricRow(E, "Inlet Speed v₁", `${v1.toFixed(1)} m/s`),
              metricRow(E, "Throat Speed v₂", `${v2.toFixed(1)} m/s`, "#38bdf8"),
              metricRow(E, "Pressure Drop ΔP", `${dp.toFixed(1)} kPa`, "#fbbf24"),
            );
            status(`🌊 Venturi Throat: v₂ = ${v2.toFixed(1)} m/s → Pressure drops by ${dp.toFixed(1)} kPa`, "good");
          }
        }

        function renderFrame() {
          fieldLayer.replaceChildren();
          streamLayer.replaceChildren();
          bodyLayer.replaceChildren();
          vecLayer.replaceChildren();

          if (mode === "airfoil") {
            const { cl, cd, stalled } = computeLift();
            // Pressure glow halos above & below wing
            shape(fieldLayer, "ellipse", { cx: 295, cy: 162, rx: 115, ry: 44, fill: cl > 0 ? "#0ea5e9" : "#f97316", "fill-opacity": clamp(Math.abs(cl) * 0.25, 0.08, 0.35) });
            shape(fieldLayer, "ellipse", { cx: 295, cy: 238, rx: 115, ry: 44, fill: cl > 0 ? "#f97316" : "#0ea5e9", "fill-opacity": clamp(Math.abs(cl) * 0.22, 0.08, 0.32) });

            // Streamlines
            for (let row = -3; row <= 3; row++) {
              const baseY = 200 + row * 38;
              let d = "";
              for (let x = 40; x <= 600; x += 18) {
                const dist = (x - 295) / 135;
                const bell = Math.exp(-dist * dist * 1.4);
                const push = (row <= 0 ? -1 : 1) * 24 * bell + (row <= 0 ? -aoaDeg * 0.9 * bell : 0);
                let stallWobble = 0;
                if (stalled && x > 315 && row <= 0 && row >= -2) {
                  stallWobble = Math.sin((x - tPhase * 180) * 0.08 + row) * 16;
                }
                const yy = baseY + push + stallWobble;
                d += `${x === 40 ? "M" : "L"} ${x} ${yy.toFixed(1)} `;
              }
              shape(streamLayer, "path", { d, fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-opacity": 0.55 });
              // Moving flow tracer dot
              const mx = 40 + ((tPhase * 220 + (row + 4) * 73) % 560);
              const dist = (mx - 295) / 135;
              const bell = Math.exp(-dist * dist * 1.4);
              const speedMul = row <= 0 ? 1 + Math.max(0, cl) * 0.3 * bell : 1;
              const my = baseY + (row <= 0 ? -1 : 1) * 24 * bell;
              shape(streamLayer, "circle", { cx: mx, cy: my, r: 3.5 * speedMul, fill: "#e0f2fe" });
            }

            // Airfoil shape rotated around (300, 200)
            const foil = shape(bodyLayer, "path", {
              d: "M -110 0 C -95 -28, -25 -30, 115 0 C 30 14, -75 16, -110 0 Z",
              fill: "#e2e8f0",
              stroke: "#ffffff",
              "stroke-width": 2,
              transform: `translate(300, 200) rotate(${-aoaDeg})`,
            });
            if (stalled) {
              for (let k = 0; k < 3; k++) {
                const vx = 370 + k * 42 + ((tPhase * 45) % 25);
                const vy = 165 + Math.sin(tPhase * 8 + k) * 14;
                shape(streamLayer, "circle", { cx: vx, cy: vy, r: 14, fill: "none", stroke: "#f87171", "stroke-width": 2.5, "stroke-dasharray": "8 6" });
              }
            }

            // Lift & Drag vectors
            const liftPx = clamp(cl * 65, -75, 110);
            shape(vecLayer, "line", { x1: 300, y1: 200, x2: 300, y2: 200 - liftPx, stroke: "#34d399", "stroke-width": 4.5, "stroke-linecap": "round" });
            shape(vecLayer, "text", { x: 312, y: 200 - liftPx, "font-size": 12.5, "font-weight": 800, fill: "#34d399" }, "Lift");
            const dragPx = clamp(cd * 110, 10, 95);
            shape(vecLayer, "line", { x1: 300, y1: 200, x2: 300 + dragPx, y2: 200, stroke: "#f97316", "stroke-width": 3.5, "stroke-linecap": "round" });
            shape(vecLayer, "text", { x: 306 + dragPx, y: 194, "font-size": 12, "font-weight": 800, fill: "#f97316" }, "Drag");
          } else {
            // Venturi pipe + piezometer tubes
            const halfH = 90;
            const tHalf = halfH * throatFrac;
            const pipePath = `M 50 ${220 - halfH} L 200 ${220 - halfH} C 260 ${220 - halfH}, 280 ${220 - tHalf}, 320 ${220 - tHalf} C 360 ${220 - tHalf}, 380 ${220 - halfH}, 440 ${220 - halfH} L 590 ${220 - halfH} L 590 ${220 + halfH} L 440 ${220 + halfH} C 380 ${220 + halfH}, 360 ${220 + tHalf}, 320 ${220 + tHalf} C 280 ${220 + tHalf}, 260 ${220 + halfH}, 200 ${220 + halfH} L 50 ${220 + halfH} Z`;
            shape(bodyLayer, "path", { d: pipePath, fill: "#0369a1", "fill-opacity": 0.45, stroke: "#bae6fd", "stroke-width": 3 });

            // Manometer tubes at x=140 (inlet) and x=320 (throat)
            const h1 = 92;
            const pDrop = clamp((1 / (throatFrac * throatFrac) - 1) * 18, 4, 82);
            const h2 = Math.max(8, h1 - pDrop);
            shape(vecLayer, "rect", { x: 128, y: 40, width: 24, height: 92, fill: "#1e293b", stroke: "#cbd5e1", "stroke-width": 2 });
            shape(vecLayer, "rect", { x: 130, y: 132 - h1, width: 20, height: h1, fill: "#38bdf8" });
            shape(vecLayer, "rect", { x: 308, y: 40, width: 24, height: 220 - tHalf - 40, fill: "#1e293b", stroke: "#cbd5e1", "stroke-width": 2 });
            shape(vecLayer, "rect", { x: 310, y: 220 - tHalf - h2, width: 20, height: h2, fill: "#fbbf24" });

            // Fast particles in throat
            for (let row = -2; row <= 2; row++) {
              const px = 60 + ((tPhase * 260 + (row + 3) * 95) % 520);
              const inThroat = Math.exp(-Math.pow((px - 320) / 70, 2));
              const localHalf = lerp(halfH, tHalf, inThroat);
              const py = 220 + (row / 3) * localHalf * 0.85;
              shape(streamLayer, "circle", { cx: px, cy: py, r: 4, fill: inThroat > 0.5 ? "#fde047" : "#e0f2fe" });
            }
          }
        }

        let raf = 0;
        const loop = () => {
          tPhase += 0.016;
          renderFrame();
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const modeChips = chipGroup(
          [
            { value: "airfoil", label: "Airfoil Lift" },
            { value: "venturi", label: "Venturi Pipe" },
          ],
          "airfoil",
          (v) => {
            mode = v;
            sfx.pop();
            updateTelemetry();
          },
        );
        ctx.controls.append(modeChips);
        updateTelemetry();
      },
    },

    // =========================================================================
    // 10. MS · Vibrations & Modal Analysis
    // =========================================================================
    {
      id: "modal-vibrations",
      tier: "ms",
      icon: "〰️",
      title: "Modal Vibrations",
      prompt: "Drag the shaker frequency ω along the FRF plot to excite Mode 1, Mode 2, or engage TMD!",
      speech: {
        en: "Sweep the shaker frequency to excite Mode 1 and Mode 2, or add a Tuned Mass Damper!",
        fr: "Balaie la fréquence pour exciter les modes propres ou activer l’amortisseur accordé !",
        zh: "拖动激振频率观察一阶同相与二阶反相模态共振，并体验调谐质量阻尼器！",
        yue: "拖動震動頻率睇一階同相定二階反相共振，試下加調諧質量阻尼器！",
      },
      biggerIdea: {
        summary:
          "A 2-DOF system has two natural frequencies ω₁ (carts move in-phase) and ω₂ (carts move out-of-phase). Attaching a Tuned Mass Damper (TMD) splits and suppresses the target resonance peak.",
        formula: "([K] − ω²[M] + iω[C]) X(ω) = F",
        note: "Same principle protects Taipei 101, bridges, and automotive engine mounts from destructive resonance.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("2-DOF modal vibration & FRF lab", "0 0 640 400");
        ctx.stage.append(root);

        // System params: m1 = 1, m2 = 1, k1 = 10, k2 = 10 -> w1 = sqrt(10*(3-sqrt(5))/2) ≈ 1.95, w2 = sqrt(10*(3+sqrt(5))/2) ≈ 5.12 rad/s
        let omega = 1.95; // 0.5 .. 7.5 rad/s
        let tmdOn = false;
        let simT = 0;

        // Top: 2-DOF Carts
        shape(root, "rect", { x: 24, y: 18, width: 592, height: 158, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "rect", { x: 40, y: 46, width: 18, height: 100, rx: 4, fill: "#475569" });
        shape(root, "line", { x1: 58, y1: 144, x2: 590, y2: 144, stroke: "var(--line-strong)", "stroke-width": 3 });

        const sp1 = shape(root, "path", { fill: "none", stroke: "#d97706", "stroke-width": 3.5 });
        const sp2 = shape(root, "path", { fill: "none", stroke: "#d97706", "stroke-width": 3.5 });
        const cart1 = shape(root, "g", { transform: "translate(225, 112)" });
        shape(cart1, "rect", { x: -34, y: -26, width: 68, height: 52, rx: 10, fill: "#0ea5e9", stroke: "#0f172a", "stroke-width": 2 });
        shape(cart1, "text", { x: 0, y: 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#fff" }, "m₁");

        const cart2 = shape(root, "g", { transform: "translate(450, 112)" });
        shape(cart2, "rect", { x: -34, y: -26, width: 68, height: 52, rx: 10, fill: "#10b981", stroke: "#0f172a", "stroke-width": 2 });
        shape(cart2, "text", { x: 0, y: 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#fff" }, "m₂");

        const tmdNode = shape(root, "g", { display: "none", transform: "translate(450, 112)" });
        shape(tmdNode, "line", { x1: 0, y1: -26, x2: 0, y2: -46, stroke: "#7c3aed", "stroke-width": 3 });
        shape(tmdNode, "circle", { cx: 0, cy: -54, r: 11, fill: "#7c3aed", stroke: "#fff", "stroke-width": 2 });

        // Bottom: FRF Curve
        shape(root, "rect", { x: 24, y: 186, width: 592, height: 194, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        const ox = 72, oy = 352, pw = 514, ph = 132;
        shape(root, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "text", { x: ox + pw / 2, y: 372, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Shaker Frequency ω (rad/s)");
        shape(root, "text", { x: 44, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12, "font-weight": 800, transform: `rotate(-90 44 ${oy - ph / 2})` }, "|X(ω)|");

        const frfPath1 = shape(root, "path", { fill: "none", stroke: "#0ea5e9", "stroke-width": 3 });
        const frfPath2 = shape(root, "path", { fill: "none", stroke: "#10b981", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
        const freqLine = shape(root, "line", { y1: oy - ph, y2: oy, stroke: "#ef4444", "stroke-width": 2.5, "stroke-dasharray": "4 3" });

        // Complex 2x2 / 3x3 FRF solver for X(w) = ([K] - w^2[M] + i w [C])^-1 F
        function evalFRF(w) {
          const m1 = 1, m2 = 1, k1 = 10, k2 = 10, c = 0.55;
          if (!tmdOn) {
            // 4x4 real system for [Re(X1), Im(X1), Re(X2), Im(X2)]
            const d11 = k1 + k2 - w * w * m1;
            const d22 = k2 - w * w * m2;
            const cw = c * w;
            const A = [
              [d11, -cw, -k2, 0],
              [cw, d11, 0, -k2],
              [-k2, 0, d22, -cw],
              [0, -k2, cw, d22],
            ];
            const sol = solveLinear(A, [3.0, 0, 0, 0]);
            return {
              mag1: Math.hypot(sol[0], sol[1]),
              mag2: Math.hypot(sol[2], sol[3]),
              re1: sol[0], im1: sol[1],
              re2: sol[2], im2: sol[3],
              reT: 0, imT: 0,
            };
          } else {
            // TMD tuned near Mode 1 (mt=0.25, kt=0.25*1.95^2, ct=0.18) attached to m2
            const mt = 0.25, kt = mt * 1.95 * 1.95, ct = 0.16;
            const d11 = k1 + k2 - w * w * m1;
            const d22 = k2 + kt - w * w * m2;
            const d33 = kt - w * w * mt;
            const cw = c * w, ctw = ct * w;
            const A = [
              [d11, -cw, -k2, 0, 0, 0],
              [cw, d11, 0, -k2, 0, 0],
              [-k2, 0, d22, -(cw + ctw), -kt, ctw],
              [0, -k2, cw + ctw, d22, -ctw, -kt],
              [0, 0, -kt, ctw, d33, -ctw],
              [0, 0, -ctw, -kt, ctw, d33],
            ];
            const sol = solveLinear(A, [3.0, 0, 0, 0, 0, 0]);
            return {
              mag1: Math.hypot(sol[0], sol[1]),
              mag2: Math.hypot(sol[2], sol[3]),
              re1: sol[0], im1: sol[1],
              re2: sol[2], im2: sol[3],
              reT: sol[4], imT: sol[5],
            };
          }
        }

        const wMin = 0.5, wMax = 7.5;
        const wToX = (w) => ox + ((w - wMin) / (wMax - wMin)) * pw;

        const freqHandle = handle(root, wToX(omega), oy - 12, {
          color: "#ef4444",
          r: 12,
          hitR: 26,
          label: "ω",
          pulse: true,
          attrs: { "aria-label": "Drag shaker frequency" },
          onDrag: {
            onMove(x) {
              omega = clamp(wMin + ((x - ox) / pw) * (wMax - wMin), wMin, wMax);
              updateFRFAndReadout();
            },
          },
        });

        function updateFRFAndReadout() {
          let d1 = "", d2 = "";
          const N = 110;
          for (let i = 0; i <= N; i++) {
            const w = lerp(wMin, wMax, i / N);
            const r = evalFRF(w);
            const px = wToX(w).toFixed(1);
            const y1 = oy - clamp(r.mag1 * 38, 0, ph - 6);
            const y2 = oy - clamp(r.mag2 * 38, 0, ph - 6);
            d1 += `${i === 0 ? "M" : "L"} ${px} ${y1.toFixed(1)} `;
            d2 += `${i === 0 ? "M" : "L"} ${px} ${y2.toFixed(1)} `;
          }
          frfPath1.setAttribute("d", d1);
          frfPath2.setAttribute("d", d2);

          const fx = wToX(omega);
          freqLine.setAttribute("x1", fx);
          freqLine.setAttribute("x2", fx);
          freqHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cx", fx));
          freqHandle.querySelectorAll("text").forEach((t) => t.setAttribute("x", fx));

          const cur = evalFRF(omega);
          const modeLabel = omega < 3.4 ? "Mode 1 (In-Phase ⇉)" : "Mode 2 (Out-of-Phase ⇄)";
          readout.replaceChildren(
            metricRow(E, "Frequency ω", `${omega.toFixed(2)} rad/s`),
            metricRow(E, "Amplitude |X₁|", `${cur.mag1.toFixed(2)} m`, "#0284c7"),
            metricRow(E, "Amplitude |X₂|", `${cur.mag2.toFixed(2)} m`, "#10b981"),
            metricRow(E, "TMD Status", tmdOn ? "ON (Mode 1 damped)" : "OFF"),
          );
          status(`〰️ ω = ${omega.toFixed(2)} rad/s · ${modeLabel}${tmdOn ? " · TMD Active" : ""}`, tmdOn ? "good" : "warn");
        }

        function springPathStr(x1, x2, y) {
          let d = `M ${x1.toFixed(1)} ${y}`;
          for (let i = 1; i < 8; i++) {
            d += ` L ${lerp(x1 + 6, x2 - 6, i / 8).toFixed(1)} ${y + (i % 2 ? -9 : 9)}`;
          }
          return d + ` L ${x2.toFixed(1)} ${y}`;
        }

        let raf = 0;
        const loop = () => {
          simT += 0.024;
          const r = evalFRF(omega);
          const scale = 15;
          const x1 = clamp((r.re1 * Math.cos(omega * simT) - r.im1 * Math.sin(omega * simT)) * scale, -44, 44);
          const x2 = clamp((r.re2 * Math.cos(omega * simT) - r.im2 * Math.sin(omega * simT)) * scale, -44, 44);
          const xt = clamp((r.reT * Math.cos(omega * simT) - r.imT * Math.sin(omega * simT)) * scale, -44, 44);

          const c1x = 225 + x1;
          const c2x = 450 + x2;
          cart1.setAttribute("transform", `translate(${c1x.toFixed(1)}, 112)`);
          cart2.setAttribute("transform", `translate(${c2x.toFixed(1)}, 112)`);
          sp1.setAttribute("d", springPathStr(58, c1x - 34, 112));
          sp2.setAttribute("d", springPathStr(c1x + 34, c2x - 34, 112));

          tmdNode.setAttribute("display", tmdOn ? "inline" : "none");
          if (tmdOn) {
            tmdNode.setAttribute("transform", `translate(${(c2x + xt * 0.6).toFixed(1)}, 112)`);
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const m1Btn = btn("Jump Mode 1", () => {
          omega = 1.95;
          sfx.pop();
          updateFRFAndReadout();
        });
        const m2Btn = btn("Jump Mode 2", () => {
          omega = 5.12;
          sfx.pop();
          updateFRFAndReadout();
        });
        const tmdBtn = btn("Toggle TMD", () => {
          tmdOn = !tmdOn;
          tmdBtn.classList.toggle("is-active", tmdOn);
          tmdBtn.setAttribute("aria-pressed", String(tmdOn));
          sfx.chime();
          updateFRFAndReadout();
        }, { pressed: false });

        ctx.controls.append(m1Btn, m2Btn, tmdBtn);
        updateFRFAndReadout();
      },
    },

    // =========================================================================
    // 11. PhD · Mohr's Circle & Von Mises Yield
    // =========================================================================
    {
      id: "mohrs-circle",
      tier: "phd",
      icon: "🎯",
      title: "Mohr's Circle & Yield",
      prompt: "Drag σₓ, σᵧ, and τₓᵧ handles on the element to rotate Mohr's Circle & test Von Mises!",
      speech: {
        en: "Drag normal and shear stresses to find principal stresses and test the Von Mises yield limit!",
        fr: "Modifie les contraintes pour lire le cercle de Mohr et tester le critère de Von Mises !",
        zh: "拖动正应力与剪应力手柄，实时观察莫尔圆主应力与冯·米塞斯屈服判据！",
        yue: "拖動正應力同剪應力手柄，即時睇莫爾圓主應力同馮·米塞斯屈服準則！",
      },
      biggerIdea: {
        summary:
          "Stress components depend on coordinate orientation, tracing Mohr's Circle of radius R. Ductile metals yield when distortion energy reaches σ_vM ≥ σ_y.",
        formula: "σ₁,₂ = (σₓ+σᵧ)/2 ± √[((σₓ−σᵧ)/2)² + τₓᵧ²]     σ_vM = √(σ₁² − σ₁σ₂ + σ₂²)",
        note: "Assumes plane stress (σ₃ = 0) with yield strength σ_y = 250 MPa.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, readout, status, sfx } = ctx;
        const root = svg("Mohrs circle and Von Mises yield criterion", "0 0 640 400");
        ctx.stage.append(root);

        const SIG_YIELD = 250; // MPa
        let sx = 120; // -220 .. 220
        let sy = -40; // -220 .. 220
        let txy = 70; // -160 .. 160

        // Left: 2D Stress Element
        shape(root, "rect", { x: 20, y: 22, width: 248, height: 356, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 144, y: 46, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Stress Element (MPa)");
        const elemBox = shape(root, "rect", { x: 104, y: 158, width: 80, height: 80, rx: 6, fill: "#fef3c7", stroke: "#0f172a", "stroke-width": 2.5 });
        const sxLine = shape(root, "line", { x1: 184, y1: 198, x2: 230, y2: 198, stroke: "#0284c7", "stroke-width": 4 });
        const syLine = shape(root, "line", { x1: 144, y1: 158, x2: 144, y2: 110, stroke: "#10b981", "stroke-width": 4 });
        const tLine = shape(root, "line", { x1: 194, y1: 198, x2: 194, y2: 158, stroke: "#f97316", "stroke-width": 3.5 });

        // Right: Mohr's Circle
        shape(root, "rect", { x: 280, y: 22, width: 340, height: 356, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        const cx0 = 450, cy0 = 198, scale = 0.44;
        shape(root, "line", { x1: 294, y1: cy0, x2: 606, y2: cy0, stroke: "var(--ink)", "stroke-width": 1.8 });
        shape(root, "line", { x1: cx0, y1: 42, x2: cx0, y2: 342, stroke: "var(--ink)", "stroke-width": 1.8 });
        shape(root, "text", { x: 595, y: cy0 - 6, "text-anchor": "end", "font-size": 11.5, "font-weight": 800 }, "+σ");
        shape(root, "text", { x: cx0 + 8, y: 54, "font-size": 11.5, "font-weight": 800 }, "τ");

        const yieldRing = shape(root, "circle", { cx: cx0, cy: cy0, r: SIG_YIELD * scale, fill: "#16a34a", "fill-opacity": 0.08, stroke: "#16a34a", "stroke-dasharray": "5 4", "stroke-width": 1.8 });
        const mohrCircle = shape(root, "circle", { cx: cx0, cy: cy0, r: 40, fill: "#0ea5e9", "fill-opacity": 0.16, stroke: "#0284c7", "stroke-width": 3 });
        const diamLine = shape(root, "line", { stroke: "#f97316", "stroke-width": 2.5 });
        const ptA = shape(root, "circle", { r: 6, fill: "#0284c7" });
        const ptB = shape(root, "circle", { r: 6, fill: "#10b981" });
        const p1Dot = shape(root, "circle", { r: 5.5, fill: "#ef4444" });
        const p2Dot = shape(root, "circle", { r: 5.5, fill: "#ef4444" });

        function setHandlePos(hEl, x, y) {
          hEl.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", x.toFixed(1));
            c.setAttribute("cy", y.toFixed(1));
          });
          hEl.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", x.toFixed(1));
            t.setAttribute("y", (y + 4).toFixed(1));
          });
        }

        const hSx = handle(root, 240, 198, {
          color: "#0284c7",
          r: 11,
          hitR: 25,
          label: "σx",
          pulse: true,
          attrs: { "aria-label": "Drag normal stress sigma x" },
          onDrag: {
            onMove(x) {
              sx = Math.round(clamp((x - 226) * 8.0, -220, 220));
              render();
            },
          },
        });
        const hSy = handle(root, 144, 112, {
          color: "#10b981",
          r: 11,
          hitR: 25,
          label: "σy",
          attrs: { "aria-label": "Drag normal stress sigma y" },
          onDrag: {
            onMove(_x, y) {
              sy = Math.round(clamp((108 - y) * 6.0, -220, 220));
              render();
            },
          },
        });
        const hTau = handle(root, 194, 158, {
          color: "#f97316",
          r: 11,
          hitR: 25,
          label: "τ",
          attrs: { "aria-label": "Drag shear stress tau xy" },
          onDrag: {
            onMove(_x, y) {
              txy = Math.round(clamp((198 - y) * 3.2, -160, 160));
              render();
            },
          },
        });

        function render() {
          const avg = (sx + sy) / 2;
          const R = Math.hypot((sx - sy) / 2, txy);
          const s1 = avg + R;
          const s2 = avg - R;
          const svm = Math.sqrt(s1 * s1 - s1 * s2 + s2 * s2);
          const safe = svm <= SIG_YIELD;

          const hx = clamp(226 + sx / 8.0, 198, 254);
          const hy = clamp(108 - sy / 6.0, 70, 144);
          const ty = clamp(198 - txy / 3.2, 146, 248);
          setHandlePos(hSx, hx, 198);
          setHandlePos(hSy, 144, hy);
          setHandlePos(hTau, 194, ty);

          sxLine.setAttribute("x2", hx);
          syLine.setAttribute("y2", hy);
          tLine.setAttribute("y2", ty);
          elemBox.setAttribute("fill", safe ? "#fef3c7" : "#fecaca");

          const mCx = cx0 + avg * scale;
          const mR = Math.max(2, R * scale);
          mohrCircle.setAttribute("cx", mCx);
          mohrCircle.setAttribute("r", mR);
          mohrCircle.setAttribute("stroke", safe ? "#0284c7" : "#ef4444");

          const ax = cx0 + sx * scale, ay = cy0 - txy * scale;
          const bx = cx0 + sy * scale, by = cy0 + txy * scale;
          diamLine.setAttribute("x1", ax);
          diamLine.setAttribute("y1", ay);
          diamLine.setAttribute("x2", bx);
          diamLine.setAttribute("y2", by);
          ptA.setAttribute("cx", ax);
          ptA.setAttribute("cy", ay);
          ptB.setAttribute("cx", bx);
          ptB.setAttribute("cy", by);
          p1Dot.setAttribute("cx", cx0 + s1 * scale);
          p1Dot.setAttribute("cy", cy0);
          p2Dot.setAttribute("cx", cx0 + s2 * scale);
          p2Dot.setAttribute("cy", cy0);

          readout.replaceChildren(
            metricRow(E, "Input (σₓ, σᵧ, τ)", `${sx}, ${sy}, ${txy} MPa`),
            metricRow(E, "Principal σ₁, σ₂", `${s1.toFixed(0)}, ${s2.toFixed(0)} MPa`, "#0284c7"),
            metricRow(E, "Max Shear τ_max", `${R.toFixed(0)} MPa`),
            metricRow(E, "Von Mises σ_vM", `${svm.toFixed(0)} / ${SIG_YIELD} MPa`, safe ? "#16a34a" : "#ef4444"),
          );
          status(safe ? `✅ Safe (σ_vM = ${svm.toFixed(0)} ≤ ${SIG_YIELD} MPa)` : `⚠️ YIELDING! σ_vM = ${svm.toFixed(0)} > ${SIG_YIELD} MPa`, safe ? "good" : "danger");
        }

        const uniBtn = btn("Uniaxial", () => {
          sx = 160; sy = 0; txy = 0;
          sfx.pop();
          render();
        });
        const shearBtn = btn("Pure Shear", () => {
          sx = 0; sy = 0; txy = 120;
          sfx.pop();
          render();
        });
        const hydroBtn = btn("Hydrostatic", () => {
          sx = 150; sy = 150; txy = 0;
          sfx.pop();
          render();
        });
        ctx.controls.append(uniBtn, shearBtn, hydroBtn);
        render();
      },
    },

    // =========================================================================
    // 12. PhD · Dual-Mode: Topology Optimization (FEM) & Chaotic Double Pendulum
    // =========================================================================
    {
      id: "topology-fem",
      tier: "phd",
      icon: "🧩",
      title: "Topology & Chaos Lab",
      prompt: "Carve 6×4 FEM elements to stiffen the bracket, or switch to Chaotic Double Pendulum!",
      speech: {
        en: "Carve finite elements to minimize structural compliance, or test chaos in a double pendulum!",
        fr: "Sculpte les éléments finis pour minimiser la souplesse, ou explore le chaos du double pendule !",
        zh: "雕刻有限元网格优化悬臂梁刚度，或切换双摆模式观察混沌运动！",
        yue: "雕刻有限元網格減低柔度，或者切換雙擺模式睇混沌軌跡！",
      },
      biggerIdea: {
        summary:
          "Topology optimization minimizes structural compliance C = fᵀu subject to a volume budget by removing low-strain-energy elements. A double pendulum is deterministic yet exhibits exponential sensitivity to initial conditions.",
        formula: "min C = fᵀu  s.t.  [K(ρ)]u = f,  V ≤ 0.5·V₀   |   d/dt(∂L/∂q̇) − ∂L/∂q = 0",
        note: "Mode A solves a real 35-DOF 2D finite-element stiffness system [K]u=f live; Mode B integrates the coupled Lagrangian ODEs with 4th-order Runge-Kutta (RK4).",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Dual-mode FEM topology optimization and double pendulum", "0 0 640 400");
        ctx.stage.append(root);

        let labMode = "fem"; // "fem" | "chaos"
        shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });

        const femLayer = shape(root, "g", {});
        const chaosLayer = shape(root, "g", {});

        // ---------- MODE A: 6x4 2D Finite Element Topology Optimization ----------
        const NX = 6, NY = 4; // 7x5 = 35 nodes, 70 DOFs
        // Initial connected cantilever load path from clamped left wall to tip element 23 (12/24 = 50% volume)
        const INIT_SOLID = new Set([0, 1, 2, 3, 6, 9, 10, 15, 16, 17, 22, 23]);
        const grid = Array.from({ length: NX * NY }, (_, i) => (INIT_SOLID.has(i) ? 1 : 0));

        // Precompute unit Q4 plane-stress stiffness matrix Ke (8x8, nu=0.3, E=1)
        const Ke = (() => {
          const nu = 0.3;
          const k = [
            1 / 2 - nu / 6, 1 / 8 + nu / 8, -1 / 4 - nu / 12, -1 / 8 + 3 * nu / 8,
            -1 / 4 + nu / 12, -1 / 8 - nu / 8, nu / 6, 1 / 8 - 3 * nu / 8,
          ];
          const M = [
            [k[0], k[1], k[2], k[3], k[4], k[5], k[6], k[7]],
            [k[1], k[0], k[7], k[6], k[5], k[4], k[3], k[2]],
            [k[2], k[7], k[0], k[5], k[6], k[3], k[4], k[1]],
            [k[3], k[6], k[5], k[0], k[7], k[2], k[1], k[4]],
            [k[4], k[5], k[6], k[7], k[0], k[1], k[2], k[3]],
            [k[5], k[4], k[3], k[2], k[1], k[0], k[7], k[6]],
            [k[6], k[3], k[4], k[1], k[2], k[7], k[0], k[5]],
            [k[7], k[2], k[1], k[4], k[3], k[6], k[5], k[0]],
          ];
          const c = 1 / (1 - nu * nu);
          return M.map((r) => r.map((v) => v * c));
        })();

        function solveFEM() {
          const nNodesX = NX + 1, nNodesY = NY + 1;
          const nDof = nNodesX * nNodesY * 2;
          const K = Array.from({ length: nDof }, () => new Array(nDof).fill(0));
          const f = new Array(nDof).fill(0);

          const nid = (ix, iy) => iy * nNodesX + ix;
          for (let ey = 0; ey < NY; ey++) {
            for (let ex = 0; ex < NX; ex++) {
              const rho = grid[ey * NX + ex] ? 1.0 : 0.002;
              // Standard Q4 node order in screen y-down coords: [TL, TR, BR, BL]
              const nodes = [nid(ex, ey), nid(ex + 1, ey), nid(ex + 1, ey + 1), nid(ex, ey + 1)];
              const edofs = nodes.flatMap((n) => [2 * n, 2 * n + 1]);
              for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                  K[edofs[r]][edofs[c]] += rho * Ke[r][c];
                }
              }
            }
          }

          // Clamp left wall (ix = 0) via penalty method
          for (let iy = 0; iy < nNodesY; iy++) {
            const n = nid(0, iy);
            K[2 * n][2 * n] += 1e7;
            K[2 * n + 1][2 * n + 1] += 1e7;
          }
          // Downward tip load at bottom-right (ix = NX, iy = NY)
          const loadNode = nid(NX, NY);
          f[2 * loadNode + 1] = 1.0;

          const u = solveLinear(K, f);
          const strainE = [];
          let totalC = 0;
          for (let ey = 0; ey < NY; ey++) {
            for (let ex = 0; ex < NX; ex++) {
              const rho = grid[ey * NX + ex] ? 1.0 : 0.002;
              const nodes = [nid(ex, ey), nid(ex + 1, ey), nid(ex + 1, ey + 1), nid(ex, ey + 1)];
              const edofs = nodes.flatMap((n) => [2 * n, 2 * n + 1]);
              let ce = 0;
              for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                  ce += u[edofs[r]] * Ke[r][c] * u[edofs[c]];
                }
              }
              const eEnergy = rho * ce;
              strainE.push(eEnergy);
              totalC += eEnergy;
            }
          }
          return { u, strainE, totalC };
        }

        function simpStep() {
          const { strainE } = solveFEM();
          const activeCount = grid.reduce((a, b) => a + b, 0);
          if (activeCount > 12) {
            // Remove lowest-strain active element (except tip load carrier)
            let minI = -1, minE = Infinity;
            for (let i = 0; i < grid.length; i++) {
              if (grid[i] === 1 && i !== NX * NY - 1 && strainE[i] < minE) {
                minE = strainE[i];
                minI = i;
              }
            }
            if (minI >= 0) grid[minI] = 0;
          } else {
            // Swap lowest-energy solid with highest-sensitivity void neighbor
            let minSolid = -1, minE = Infinity;
            let maxVoid = -1, maxE = -1;
            for (let i = 0; i < grid.length; i++) {
              if (grid[i] === 1 && i !== NX * NY - 1 && strainE[i] < minE) {
                minE = strainE[i];
                minSolid = i;
              }
              if (grid[i] === 0 && strainE[i] > maxE) {
                maxE = strainE[i];
                maxVoid = i;
              }
            }
            if (minSolid >= 0 && maxVoid >= 0) {
              grid[minSolid] = 0;
              grid[maxVoid] = 1;
            }
          }
          sfx.chime();
          renderFEM();
        }

        function renderFEM() {
          femLayer.replaceChildren();
          const { u, strainE, totalC } = solveFEM();
          const maxSE = Math.max(0.01, ...strainE);
          const ox = 112, oy = 56, cw = 72, ch = 72;
          const nNodesX = NX + 1;
          let maxNodeDisp = 1e-6;
          for (let i = 0; i < nNodesX * (NY + 1); i++) {
            maxNodeDisp = Math.max(maxNodeDisp, Math.hypot(u[2 * i], u[2 * i + 1]));
          }
          const dispScale = Math.min(22 / maxNodeDisp, 3.0);

          // Fixed wall hatch
          shape(femLayer, "rect", { x: ox - 20, y: oy - 6, width: 20, height: NY * ch + 12, rx: 4, fill: "#475569" });

          const nodePt = (ix, iy) => {
            const n = iy * nNodesX + ix;
            return {
              x: ox + ix * cw + u[2 * n] * dispScale,
              y: oy + iy * ch + u[2 * n + 1] * dispScale,
            };
          };

          for (let ey = 0; ey < NY; ey++) {
            for (let ex = 0; ex < NX; ex++) {
              const idx = ey * NX + ex;
              const solid = grid[idx] === 1;
              const seRatio = clamp(strainE[idx] / (maxSE * 0.7), 0, 1);
              const pts = [nodePt(ex, ey), nodePt(ex + 1, ey), nodePt(ex + 1, ey + 1), nodePt(ex, ey + 1)];
              const polyPts = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
              const fill = !solid
                ? "rgba(148,163,184,0.16)"
                : `hsl(${Math.round(210 - seRatio * 205)}, 86%, ${Math.round(54 - seRatio * 10)}%)`;

              const cell = shape(femLayer, "polygon", {
                points: polyPts,
                fill,
                stroke: solid ? "#0f172a" : "var(--line-strong)",
                "stroke-width": solid ? 2 : 1.2,
                "stroke-dasharray": solid ? null : "4 3",
                cursor: "pointer",
              });
              cell.addEventListener("click", () => {
                grid[idx] = solid ? 0 : 1;
                sfx.pop();
                renderFEM();
              });
            }
          }

          // Tip load arrow
          const tip = nodePt(NX, NY);
          shape(femLayer, "line", { x1: tip.x, y1: tip.y - 44, x2: tip.x, y2: tip.y, stroke: "#ef4444", "stroke-width": 4.5, "stroke-linecap": "round" });
          shape(femLayer, "polygon", { points: `${tip.x},${tip.y + 4} ${tip.x - 8},${tip.y - 12} ${tip.x + 8},${tip.y - 12}`, fill: "#ef4444" });
          shape(femLayer, "text", { x: tip.x + 12, y: tip.y - 16, "font-size": 12.5, "font-weight": 800, fill: "#ef4444" }, "F");

          const solidCount = grid.reduce((a, b) => a + b, 0);
          const volPct = (solidCount / grid.length) * 100;
          const overVol = volPct > 50.1;

          readout.replaceChildren(
            metricRow(E, "Compliance C", totalC.toFixed(2), "#0284c7"),
            metricRow(E, "Volume Used", `${solidCount}/${grid.length} (${volPct.toFixed(0)}%)`, overVol ? "#d97706" : "#16a34a"),
            metricRow(E, "Target Limit", "≤ 50% (12 blocks)"),
          );
          status(overVol ? `⚠️ Volume ${volPct.toFixed(0)}% > 50% — tap blocks to carve!` : `✅ Valid Design · Compliance C = ${totalC.toFixed(2)}`, overVol ? "warn" : "good");
        }

        // ---------- MODE B: Chaotic Double Pendulum (RK4) ----------
        const gAcc = 9.81, L1p = 1.0, L2p = 1.0, m1p = 1.0, m2p = 1.0;
        let stA = [2.2, 2.4, 0, 0]; // [t1, t2, w1, w2]
        let stB = [2.21, 2.4, 0, 0]; // twin 0.01 rad away
        let chaosRunning = true;
        let trailA = [];
        let trailB = [];
        let phasePts = [];

        function deriv([t1, t2, w1, w2]) {
          const d = t1 - t2;
          const den1 = (2 * m1p + m2p - m2p * Math.cos(2 * d));
          const dw1 =
            (-gAcc * (2 * m1p + m2p) * Math.sin(t1) -
              m2p * gAcc * Math.sin(t1 - 2 * t2) -
              2 * Math.sin(d) * m2p * (w2 * w2 * L2p + w1 * w1 * L1p * Math.cos(d))) /
            (L1p * den1);
          const dw2 =
            (2 * Math.sin(d) *
              (w1 * w1 * L1p * (m1p + m2p) +
                gAcc * (m1p + m2p) * Math.cos(t1) +
                w2 * w2 * L2p * m2p * Math.cos(d))) /
            (L2p * den1);
          return [w1, w2, dw1, dw2];
        }

        function rk4Step(s, h) {
          const k1 = deriv(s);
          const k2 = deriv(s.map((v, i) => v + 0.5 * h * k1[i]));
          const k3 = deriv(s.map((v, i) => v + 0.5 * h * k2[i]));
          const k4 = deriv(s.map((v, i) => v + h * k3[i]));
          return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
        }

        // Chaos static UI
        const pivX = 210, pivY = 178, pxLen = 76;
        const trailPathB = shape(chaosLayer, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-opacity": 0.65 });
        const trailPathA = shape(chaosLayer, "path", { fill: "none", stroke: "#f97316", "stroke-width": 2.5 });
        const rodB1 = shape(chaosLayer, "line", { stroke: "#38bdf8", "stroke-width": 3, "stroke-opacity": 0.45 });
        const rodB2 = shape(chaosLayer, "line", { stroke: "#38bdf8", "stroke-width": 3, "stroke-opacity": 0.45 });
        const rodA1 = shape(chaosLayer, "line", { stroke: "#0f172a", "stroke-width": 5, "stroke-linecap": "round" });
        const rodA2 = shape(chaosLayer, "line", { stroke: "#0f172a", "stroke-width": 5, "stroke-linecap": "round" });
        shape(chaosLayer, "circle", { cx: pivX, cy: pivY, r: 6, fill: "#0f172a" });

        // Phase space box on right
        shape(chaosLayer, "rect", { x: 405, y: 42, width: 192, height: 284, rx: 12, fill: "var(--surface)", stroke: "var(--line)" });
        shape(chaosLayer, "text", { x: 501, y: 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Phase Space (θ₁, ω₁)");
        shape(chaosLayer, "line", { x1: 418, y1: 192, x2: 584, y2: 192, stroke: "var(--line-strong)" });
        shape(chaosLayer, "line", { x1: 501, y1: 78, x2: 501, y2: 312, stroke: "var(--line-strong)" });
        const phasePath = shape(chaosLayer, "path", { fill: "none", stroke: "#8b5cf6", "stroke-width": 2 });

        const bob1H = handle(chaosLayer, pivX, pivY + pxLen, {
          color: "#0ea5e9",
          r: 10,
          hitR: 24,
          label: "1",
          attrs: { "aria-label": "Drag pendulum bob 1 angle" },
          onDrag: {
            onStart() { chaosRunning = false; },
            onMove(x, y) {
              stA[0] = Math.atan2(x - pivX, y - pivY);
              stA[2] = 0; stA[3] = 0;
              stB = [stA[0] + 0.01, stA[1], 0, 0];
              trailA = []; trailB = []; phasePts = [];
              renderChaos();
            },
            onEnd() { chaosRunning = true; sfx.whoosh(); },
          },
        });
        const bob2H = handle(chaosLayer, pivX, pivY + pxLen * 2, {
          color: "#f97316",
          r: 11,
          hitR: 25,
          label: "2",
          attrs: { "aria-label": "Drag pendulum bob 2 angle" },
          onDrag: {
            onStart() { chaosRunning = false; },
            onMove(x, y) {
              const x1 = pivX + pxLen * Math.sin(stA[0]);
              const y1 = pivY + pxLen * Math.cos(stA[0]);
              stA[1] = Math.atan2(x - x1, y - y1);
              stA[2] = 0; stA[3] = 0;
              stB = [stA[0] + 0.01, stA[1], 0, 0];
              trailA = []; trailB = []; phasePts = [];
              renderChaos();
            },
            onEnd() { chaosRunning = true; sfx.whoosh(); },
          },
        });

        function moveH(hEl, x, y) {
          hEl.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", x.toFixed(1));
            c.setAttribute("cy", y.toFixed(1));
          });
          hEl.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", x.toFixed(1));
            t.setAttribute("y", (y + 4).toFixed(1));
          });
        }

        function renderChaos() {
          const ax1 = pivX + pxLen * Math.sin(stA[0]);
          const ay1 = pivY + pxLen * Math.cos(stA[0]);
          const ax2 = ax1 + pxLen * Math.sin(stA[1]);
          const ay2 = ay1 + pxLen * Math.cos(stA[1]);

          const bx1 = pivX + pxLen * Math.sin(stB[0]);
          const by1 = pivY + pxLen * Math.cos(stB[0]);
          const bx2 = bx1 + pxLen * Math.sin(stB[1]);
          const by2 = by1 + pxLen * Math.cos(stB[1]);

          rodA1.setAttribute("x1", pivX); rodA1.setAttribute("y1", pivY);
          rodA1.setAttribute("x2", ax1); rodA1.setAttribute("y2", ay1);
          rodA2.setAttribute("x1", ax1); rodA2.setAttribute("y1", ay1);
          rodA2.setAttribute("x2", ax2); rodA2.setAttribute("y2", ay2);

          rodB1.setAttribute("x1", pivX); rodB1.setAttribute("y1", pivY);
          rodB1.setAttribute("x2", bx1); rodB1.setAttribute("y2", by1);
          rodB2.setAttribute("x1", bx1); rodB2.setAttribute("y1", by1);
          rodB2.setAttribute("x2", bx2); rodB2.setAttribute("y2", by2);

          moveH(bob1H, ax1, ay1);
          moveH(bob2H, ax2, ay2);

          const toD = (arr) => arr.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
          trailPathA.setAttribute("d", toD(trailA));
          trailPathB.setAttribute("d", toD(trailB));
          phasePath.setAttribute("d", toD(phasePts));

          const div = Math.hypot(stA[0] - stB[0], stA[1] - stB[1]);
          readout.replaceChildren(
            metricRow(E, "Angles (θ₁, θ₂)", `${((stA[0] * 180) / Math.PI).toFixed(0)}°, ${((stA[1] * 180) / Math.PI).toFixed(0)}°`),
            metricRow(E, "Twin Offset Δθ", `${div.toFixed(2)} rad`, "#0284c7"),
            metricRow(E, "Solver", "RK4 Δt = 0.008 s"),
          );
          status(`🌀 Chaotic Double Pendulum · Twin Divergence Δθ = ${div.toFixed(2)} rad`, "good");
        }

        let raf = 0;
        const loop = () => {
          if (labMode === "chaos" && chaosRunning) {
            for (let s = 0; s < 3; s++) {
              stA = rk4Step(stA, 0.008);
              stB = rk4Step(stB, 0.008);
            }
            const ax2 = pivX + pxLen * (Math.sin(stA[0]) + Math.sin(stA[1]));
            const ay2 = pivY + pxLen * (Math.cos(stA[0]) + Math.cos(stA[1]));
            const bx2 = pivX + pxLen * (Math.sin(stB[0]) + Math.sin(stB[1]));
            const by2 = pivY + pxLen * (Math.cos(stB[0]) + Math.cos(stB[1]));
            trailA.push([ax2, ay2]); if (trailA.length > 110) trailA.shift();
            trailB.push([bx2, by2]); if (trailB.length > 110) trailB.shift();

            const wrapT1 = ((stA[0] + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
            phasePts.push([501 + (wrapT1 / Math.PI) * 78, 192 - clamp(stA[2] * 14, -105, 105)]);
            if (phasePts.length > 160) phasePts.shift();
            renderChaos();
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        function rebuildControls() {
          ctx.controls.replaceChildren(modeChips);
          if (labMode === "fem") {
            const simpBtn = btn("Auto-SIMP Step", simpStep, { primary: true });
            const resetBtn = btn("Reset 6×4 Mesh", () => {
              grid.fill(1);
              sfx.pop();
              renderFEM();
            });
            ctx.controls.append(simpBtn, resetBtn);
            femLayer.setAttribute("display", "inline");
            chaosLayer.setAttribute("display", "none");
            renderFEM();
          } else {
            const resetChaos = btn("Reset Twin (Δ=0.01)", () => {
              stA = [2.2, 2.4, 0, 0];
              stB = [2.21, 2.4, 0, 0];
              trailA = []; trailB = []; phasePts = [];
              chaosRunning = true;
              sfx.pop();
              renderChaos();
            }, { primary: true });
            ctx.controls.append(resetChaos);
            femLayer.setAttribute("display", "none");
            chaosLayer.setAttribute("display", "inline");
            renderChaos();
          }
        }

        const modeChips = chipGroup(
          [
            { value: "fem", label: "Mode A: Topology FEM" },
            { value: "chaos", label: "Mode B: Double Pendulum" },
          ],
          "fem",
          (val) => {
            labMode = val;
            rebuildControls();
          },
        );
        rebuildControls();
      },
    },
  ];

  window.StemStudio.create({
    id: "mechanical",
    title: "Machine Studio",
    icon: "⚙️",
    subtitle: "Forces, linkages, thermodynamics, vibrations & finite elements",
    help: "Drag handles, snap gears, and test real machines from age 3 balance beams to PhD finite-element topology.",
    chapters,
  });
})();
