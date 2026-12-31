/* Unit 2 (Ages 7–12): Junior Ranger Field Skills (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySurvKit;
  const { clamp, lerp, safeDiv, fmt, dist, playWin, wrapCtx, wrapCtxLight, moveHandle, addReadout, ctrlRow, drawArrow, callout, makeStageBtn } = K;

  // 2.1 (Preserved): Shelter Building & Ground Insulation
  function mountShelterLoft(ctx) {
    const svg = ctx.svg("Wilderness shelter loft and heat loss lab", "0 0 640 400");
    ctx.stage.append(svg);

    let hasRidgepole = true;
    let hasTarp = false;
    let padDepth = 2;
    let pitchDeg = 35;
    let windSpeed = 28;
    let tick = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 2 });
    const weatherLayer = ctx.shape(svg, "g", {});
    const groundLayer = ctx.shape(svg, "g", {});
    const shelterLayer = ctx.shape(svg, "g", {});

    const handlePos = () => {
      const rad = (pitchDeg * Math.PI) / 180;
      return { x: 280, y: 295 - Math.tan(rad) * 140 };
    };
    const p0 = handlePos();
    const pitchHandle = ctx.handle(svg, p0.x, p0.y, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "⛰",
      pulse: true,
      attrs: { "aria-label": "Drag shelter peak up or down to change roof pitch" },
      onDrag: (x, y) => {
        const dy = clamp(295 - y, 50, 210);
        pitchDeg = Math.round(clamp((Math.atan2(dy, 140) * 180) / Math.PI, 20, 62));
        render();
      },
    });

    function computeThermal() {
      const condLoss = Math.round(120 / (1 + padDepth * 0.38));
      const tarpFactor = hasTarp ? (pitchDeg >= 35 && pitchDeg <= 55 ? 0.18 : 0.38) : 1.0;
      const convLoss = Math.round(windSpeed * 4.2 * tarpFactor);
      const totalLoss = condLoss + convLoss;
      const rainShed = hasTarp && pitchDeg >= 32 ? "Sheds Rain ✅" : hasTarp ? "Water Pools ⚠️" : "Exposed 🌧️";
      return { condLoss, convLoss, totalLoss, rainShed };
    }

    function render() {
      const pos = handlePos();
      moveHandle(pitchHandle, pos.x, pos.y);

      weatherLayer.replaceChildren();
      for (let i = 0; i < 6; i++) {
        const wx = 30 + ((tick * 16 + i * 95) % 580);
        const wy = 46 + (i % 3) * 32;
        ctx.shape(weatherLayer, "path", {
          d: `M ${wx} ${wy} L ${wx + 34} ${wy}`,
          stroke: "#0284c7",
          "stroke-width": 2.5,
          "stroke-linecap": "round",
          opacity: 0.55,
        });
        const rx = 60 + ((i * 88 + tick * 7) % 520);
        const ry = 35 + ((tick * 24 + i * 50) % 240);
        ctx.shape(weatherLayer, "line", {
          x1: rx,
          y1: ry,
          x2: rx - 7,
          y2: ry + 14,
          stroke: "#38bdf8",
          "stroke-width": 2,
          opacity: 0.65,
        });
      }

      groundLayer.replaceChildren();
      ctx.shape(groundLayer, "rect", { x: 10, y: 295, width: 620, height: 95, rx: 14, fill: "#78350f" });
      ctx.shape(groundLayer, "text", { x: 320, y: 374, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#fde68a", text: "Cold Damp Ground (Conduction Drain)" });

      if (padDepth > 0) {
        ctx.shape(groundLayer, "rect", {
          x: 185,
          y: 295 - padDepth * 1.4,
          width: 190,
          height: padDepth * 1.4,
          rx: 8,
          fill: "#ca8a04",
          stroke: "#fde047",
          "stroke-width": 2,
        });
      }

      shelterLayer.replaceChildren();
      ctx.shape(shelterLayer, "ellipse", { cx: 280, cy: 282 - padDepth * 1.4, rx: 46, ry: 12, fill: "#ef4444" });
      ctx.shape(shelterLayer, "circle", { cx: 230, cy: 277 - padDepth * 1.4, r: 12, fill: "#fed7aa", stroke: "#7c2d12", "stroke-width": 2 });

      if (hasRidgepole) {
        ctx.shape(shelterLayer, "line", { x1: 150, y1: 295, x2: pos.x, y2: pos.y, stroke: "#92400e", "stroke-width": 8, "stroke-linecap": "round" });
        ctx.shape(shelterLayer, "line", { x1: 410, y1: 295, x2: pos.x, y2: pos.y, stroke: "#92400e", "stroke-width": 8, "stroke-linecap": "round" });
      }
      if (hasTarp) {
        ctx.shape(shelterLayer, "polygon", {
          points: `145,295 ${pos.x},${pos.y} 415,295`,
          fill: "rgba(22, 163, 74, 0.34)",
          stroke: "#15803d",
          "stroke-width": 5,
        });
      }

      const { condLoss, convLoss, totalLoss, rainShed } = computeThermal();
      ctx.shape(shelterLayer, "rect", { x: 455, y: 55, width: 155, height: 170, rx: 14, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(shelterLayer, "text", { x: 532, y: 78, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Heat Loss (Watts)" });
      ctx.shape(shelterLayer, "text", { x: 468, y: 105, "font-size": 12, "font-weight": 700, text: `Ground: ${condLoss} W` });
      ctx.shape(shelterLayer, "rect", { x: 468, y: 112, width: clamp(condLoss, 8, 128), height: 14, rx: 7, fill: "#c2410c" });
      ctx.shape(shelterLayer, "text", { x: 468, y: 148, "font-size": 12, "font-weight": 700, text: `Wind: ${convLoss} W` });
      ctx.shape(shelterLayer, "rect", { x: 468, y: 155, width: clamp(convLoss, 8, 128), height: 14, rx: 7, fill: "#0369a1" });
      ctx.shape(shelterLayer, "text", {
        x: 532,
        y: 205,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 800,
        fill: totalLoss < 60 ? "#15803d" : "#b91c1c",
        text: totalLoss < 60 ? "✅ Warm Shelter!" : `Total: ${totalLoss} W`,
      });

      addReadout(ctx, [
        ["Roof Pitch", `${pitchDeg}° (${rainShed})`],
        ["Ground Pad", `${padDepth} cm dry loft`],
        ["Conduction Loss", `${condLoss} W`],
        ["Convection Loss", `${convLoss} W`],
      ]);

      if (hasTarp && padDepth >= 16 && pitchDeg >= 35 && pitchDeg <= 55) {
        ctx.status("Low ground conduction + windbreak shed! Warm dry shelter ready.", "good");
      } else {
        ctx.status("Drag peak handle for 40°–50° roof pitch & add thick dry ground loft.");
      }
    }

    const timer = setInterval(() => {
      tick++;
      render();
    }, 110);
    ctx.onCleanup(() => clearInterval(timer));

    ctrlRow(ctx, [
      ctx.btn("⛺ Toggle Windbreak Tarp", () => {
        hasTarp = !hasTarp;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🍂 Ground Pad: 0 / 8 / 18cm", () => {
        padDepth = padDepth === 0 ? 8 : padDepth === 8 ? 18 : 0;
        ctx.sfx.pop();
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("💨 Wind: 14 / 28 / 48 km/h", () => {
        windSpeed = windSpeed === 14 ? 28 : windSpeed === 28 ? 48 : 14;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 2.2 (Preserved): Safe Fire Triangle & Extinguish
  function mountFireTriangle(ctx) {
    const svg = ctx.svg("Fire triangle and safe extinguish lab", "0 0 640 400");
    ctx.stage.append(svg);

    let cleared = false;
    let tinder = false;
    let kindling = false;
    let logs = false;
    let airGap = true;
    let lit = false;
    let doused = false;
    let stirred = false;
    let feltCold = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fefce8", stroke: "#ca8a04", "stroke-width": 2 });
    const triLayer = ctx.shape(svg, "g", {});
    const pitLayer = ctx.shape(svg, "g", {});

    function clearRingAction() {
      cleared = true;
      ctx.sfx.pop();
      ctx.status("Mineral soil ring cleared! Now stack Tinder & Kindling.");
      render();
    }
    function stackFuelAction() {
      if (!cleared) return ctx.status("Clear a rock ring away from dry grass first!", "warn");
      tinder = true;
      kindling = true;
      logs = true;
      ctx.sfx.pop();
      ctx.status("Teepee fuel stack ready! Strike a spark to ignite.");
      render();
    }
    function toggleAirGapAction() {
      airGap = !airGap;
      if (!airGap && lit) {
        lit = false;
        ctx.status("No oxygen! Fire smothered.", "warn");
      }
      ctx.sfx.pop();
      render();
    }
    function strikeSparkAction() {
      if (!cleared || !tinder || !kindling) return ctx.status("Clear ring and stack tinder + kindling first!", "warn");
      if (!airGap) return ctx.status("Wood packed too tight — open the air gap for oxygen!", "warn");
      lit = true;
      doused = false;
      stirred = false;
      feltCold = false;
      playWin(ctx);
      ctx.status("Fire lit! Now practice safe Douse -> Stir -> Feel Cold.", "good");
      render();
    }
    function douseAction() {
      if (!lit) return ctx.status("Light the fire first before dousing.", "warn");
      lit = false;
      doused = true;
      ctx.sfx.pop();
      ctx.status("Water poured! Now stir ashes to expose hidden embers.");
      render();
    }
    function stirColdAction() {
      if (!doused) return ctx.status("Douse flames with water first!", "warn");
      stirred = true;
      feltCold = true;
      playWin(ctx);
      ctx.status("Dead out and cold to the touch! Campfire safe.", "good");
      render();
    }
    function resetFireAction() {
      cleared = false;
      tinder = false;
      kindling = false;
      logs = false;
      airGap = true;
      lit = false;
      doused = false;
      stirred = false;
      feltCold = false;
      ctx.sfx.pop();
      ctx.status("Reset! Tap the grass ring on stage to clear a safe pit.");
      render();
    }

    function render() {
      triLayer.replaceChildren();
      const hasFuel = tinder && kindling;
      const hasOxygen = airGap;
      const hasHeat = lit;
      ctx.shape(triLayer, "polygon", {
        points: "145,74 58,230 232,230",
        fill: lit ? "rgba(251, 146, 60, 0.28)" : "rgba(226, 232, 240, 0.5)",
        stroke: lit ? "#ea580c" : "#64748b",
        "stroke-width": 4,
      });
      ctx.shape(triLayer, "text", { x: 145, y: 56, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: hasHeat ? "#b91c1c" : "#334155", text: `⚡ Heat ${hasHeat ? "✅" : "○"}` });
      ctx.shape(triLayer, "text", { x: 75, y: 256, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: hasFuel ? "#15803d" : "#334155", text: `🌲 Fuel ${hasFuel ? "✅" : "○"}` });
      ctx.shape(triLayer, "text", { x: 215, y: 256, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: hasOxygen ? "#0369a1" : "#b91c1c", text: `🌬️ O₂ ${hasOxygen ? "✅" : "Smothered"}` });

      const stageActions = [
        { label: "⚡ Spark", x: 35, y: 288, w: 94, fill: "#fef3c7", stroke: "#d97706", fn: strikeSparkAction },
        { label: "🌬️ Air Gap", x: 139, y: 288, w: 102, fill: airGap ? "#e0f2fe" : "#fee2e2", stroke: "#0284c7", fn: toggleAirGapAction },
        { label: "💧 Douse", x: 35, y: 336, w: 94, fill: "#dbeafe", stroke: "#2563eb", fn: douseAction },
        { label: "🔄 Stir Cold", x: 139, y: 336, w: 102, fill: "#dcfce7", stroke: "#16a34a", fn: stirColdAction },
      ];
      stageActions.forEach((act) => {
        const g = ctx.shape(triLayer, "g", { role: "button", tabindex: "0", style: "cursor:pointer", onclick: act.fn });
        ctx.shape(g, "rect", { x: act.x, y: act.y, width: act.w, height: 38, rx: 10, fill: act.fill, stroke: act.stroke, "stroke-width": 2 });
        ctx.shape(g, "text", { x: act.x + act.w / 2, y: act.y + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: act.label });
      });

      pitLayer.replaceChildren();
      const cx = 435, cy = 225;
      const pitG = ctx.shape(pitLayer, "g", {
        role: "button",
        tabindex: "0",
        style: "cursor:pointer",
        onclick: () => {
          if (!cleared) clearRingAction();
          else if (!tinder) stackFuelAction();
          else if (!lit && !doused) strikeSparkAction();
          else if (lit) douseAction();
          else if (doused && !stirred) stirColdAction();
        },
      });
      ctx.shape(pitG, "circle", { cx, cy, r: 108, fill: cleared ? "#e7e5e4" : "#bbf7d0", stroke: cleared ? "#78716c" : "#16a34a", "stroke-width": 3 });
      if (!cleared) {
        ctx.shape(pitG, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Tap to Clear Safe Ring!" });
      } else {
        for (let a = 0; a < 12; a++) {
          const ang = (a * Math.PI * 2) / 12;
          ctx.shape(pitG, "circle", {
            cx: cx + Math.cos(ang) * 98,
            cy: cy + Math.sin(ang) * 98,
            r: 14,
            fill: "#78716c",
            stroke: "#44403c",
            "stroke-width": 2,
          });
        }
        if (!tinder) {
          ctx.shape(pitG, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, text: "Tap Pit to Stack Fuel 🌲" });
        }
        if (tinder) ctx.shape(pitG, "ellipse", { cx, cy: cy + 16, rx: 38, ry: 16, fill: "#d97706" });
        if (kindling) {
          ctx.shape(pitG, "line", { x1: cx - 44, y1: cy + 18, x2: cx + 10, y2: cy - 30, stroke: "#92400e", "stroke-width": 6, "stroke-linecap": "round" });
          ctx.shape(pitG, "line", { x1: cx + 44, y1: cy + 18, x2: cx - 10, y2: cy - 30, stroke: "#92400e", "stroke-width": 6, "stroke-linecap": "round" });
        }
        if (logs) {
          ctx.shape(pitG, "line", { x1: cx - 55, y1: cy + 28, x2: cx + 55, y2: cy + 28, stroke: "#451a03", "stroke-width": 12, "stroke-linecap": "round" });
          if (!airGap) ctx.shape(pitG, "rect", { x: cx - 45, y: cy - 10, width: 90, height: 34, rx: 8, fill: "#451a03", opacity: 0.9 });
        }
        if (lit) {
          ctx.shape(pitG, "text", { x: cx, y: cy - 12, "text-anchor": "middle", "font-size": 58, text: "🔥" });
        } else if (doused && !stirred) {
          ctx.shape(pitG, "circle", { cx: cx + 12, cy: cy + 10, r: 8, fill: "#ef4444" });
          ctx.shape(pitG, "text", { x: cx, y: cy - 32, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#b91c1c", text: "Hidden ember glowing! Stir ashes!" });
        } else if (feltCold) {
          ctx.shape(pitG, "text", { x: cx, y: cy - 20, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#15803d", text: "✅ Dead Out & Cold!" });
        }
      }

      addReadout(ctx, [
        ["Cleared Ring", cleared ? "Yes ✅" : "No"],
        ["Fuel Stack", [tinder && "Tinder", kindling && "Kindling", logs && "Logs"].filter(Boolean).join(" + ") || "Empty"],
        ["Oxygen Gap", airGap ? "Open 🌬️" : "Smothered ⚠️"],
        ["Fire State", lit ? "Burning 🔥" : feltCold ? "Cold & Safe ✅" : "Ready"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1. Clear Ring", clearRingAction),
      ctx.btn("2. Stack Fuel", stackFuelAction),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌬️ Air Gap", toggleAirGapAction),
      ctx.btn("⚡ Strike Spark", strikeSparkAction, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("💧 Douse", douseAction),
      ctx.btn("🔄 Stir Cold", stirColdAction),
      ctx.btn("↺ Reset", resetFireAction),
    ]);
    render();
  }

  // 2.3 (Preserved): Interactive Knot Tying & Lashing
  function mountKnotTying(ctx) {
    const svg = ctx.svg("Interactive knot tying waypoint board", "0 0 640 400");
    ctx.stage.append(svg);

    const knots = {
      bowline: {
        name: "Bowline (Rescue Loop)",
        pts: [
          { x: 165, y: 310, label: "1. Make Loop" },
          { x: 255, y: 155, label: "2. Up Rabbit Hole" },
          { x: 375, y: 120, label: "3. Round Tree" },
          { x: 265, y: 215, label: "4. Down Hole" },
        ],
        anchor: { x: 155, y: 70 },
      },
      square: {
        name: "Square (Reef) Knot",
        pts: [
          { x: 205, y: 210, label: "1. Right Over Left" },
          { x: 315, y: 130, label: "2. Tuck Under" },
          { x: 420, y: 210, label: "3. Left Over Right" },
          { x: 315, y: 270, label: "4. Cinch Flat" },
        ],
        anchor: { x: 105, y: 210 },
      },
      clove: {
        name: "Clove Hitch",
        pts: [
          { x: 215, y: 135, label: "1. Wrap Post" },
          { x: 415, y: 165, label: "2. Cross Diagonal" },
          { x: 215, y: 220, label: "3. Second Wrap" },
          { x: 350, y: 245, label: "4. Tuck Under X" },
        ],
        anchor: { x: 120, y: 175 },
      },
    };

    let knotKey = "bowline";
    let step = 0;
    let pullLoad = 0;
    let dragPt = null;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f8fafc", stroke: "#64748b", "stroke-width": 2 });
    const bgGroup = ctx.shape(svg, "g", {});
    const ropeLayer = ctx.shape(svg, "g", {});
    const wpLayer = ctx.shape(svg, "g", {});

    const k0 = knots[knotKey];
    const ropeHandle = ctx.handle(svg, k0.anchor.x, k0.anchor.y, {
      color: "#ea580c",
      r: 14,
      hitR: 26,
      label: "➰",
      pulse: true,
      attrs: { "aria-label": "Drag rope end through knot waypoints" },
      onDrag: (x, y) => {
        dragPt = { x: clamp(x, 30, 610), y: clamp(y, 30, 370) };
        const spec = knots[knotKey];
        if (step < spec.pts.length) {
          const target = spec.pts[step];
          if (dist(dragPt.x, dragPt.y, target.x, target.y) < 34) {
            step++;
            ctx.sfx.pop();
            if (step === spec.pts.length) {
              playWin(ctx);
              ctx.status(`${spec.name} tied! Now run the Pull-Load Test!`, "good");
            } else {
              ctx.status(`Step ${step}/${spec.pts.length}: Next -> ${spec.pts[step].label}`);
            }
          }
        }
        render();
      },
    });

    function render() {
      const spec = knots[knotKey];
      const curHandlePos =
        dragPt ||
        (step === 0 ? spec.anchor : spec.pts[Math.min(step - 1, spec.pts.length - 1)]);
      moveHandle(ropeHandle, curHandlePos.x, curHandlePos.y);

      bgGroup.replaceChildren();
      if (knotKey === "clove") {
        ctx.shape(bgGroup, "rect", { x: 280, y: 55, width: 64, height: 290, rx: 14, fill: "#a16207", stroke: "#713f12", "stroke-width": 3 });
      } else {
        ctx.shape(bgGroup, "circle", { cx: 255, cy: 175, r: 42, fill: "none", stroke: "#cbd5e1", "stroke-width": 8, "stroke-dasharray": "8 6" });
      }
      ctx.shape(bgGroup, "text", { x: 320, y: 40, "text-anchor": "middle", "font-size": 16, "font-weight": 800, text: spec.name });

      ropeLayer.replaceChildren();
      const pathPts = [spec.anchor, ...spec.pts.slice(0, step)];
      if (dragPt) pathPts.push(dragPt);
      if (pathPts.length >= 2) {
        let d = `M ${pathPts[0].x} ${pathPts[0].y}`;
        for (let i = 1; i < pathPts.length; i++) {
          const prev = pathPts[i - 1];
          const curr = pathPts[i];
          const mx = (prev.x + curr.x) / 2;
          d += ` Q ${mx} ${prev.y - 22} ${curr.x} ${curr.y}`;
        }
        ctx.shape(ropeLayer, "path", {
          d,
          fill: "none",
          stroke: pullLoad > 0 && step < spec.pts.length ? "#dc2626" : "#ea580c",
          "stroke-width": 10,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
        ctx.shape(ropeLayer, "path", {
          d,
          fill: "none",
          stroke: "#fed7aa",
          "stroke-width": 3,
          "stroke-dasharray": "7 9",
          "stroke-linecap": "round",
        });
      }

      wpLayer.replaceChildren();
      spec.pts.forEach((pt, idx) => {
        const done = idx < step;
        const isNext = idx === step;
        const g = ctx.shape(wpLayer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": pt.label,
          style: "cursor:pointer",
          onclick: () => {
            if (idx === step) {
              step++;
              dragPt = null;
              ctx.sfx.pop();
              if (step === spec.pts.length) ctx.status(`${spec.name} tied! Run Pull-Load Test!`, "good");
              render();
            }
          },
        });
        ctx.shape(g, "circle", {
          cx: pt.x,
          cy: pt.y,
          r: 22,
          fill: done ? "#dcfce7" : isNext ? "#fef3c7" : "#f1f5f9",
          stroke: done ? "#16a34a" : isNext ? "#d97706" : "#94a3b8",
          "stroke-width": isNext ? 3.5 : 2,
        });
        ctx.shape(g, "text", {
          x: pt.x,
          y: pt.y + 5,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          text: done ? "✓" : String(idx + 1),
        });
        ctx.shape(g, "text", {
          x: pt.x,
          y: idx === 1 ? pt.y - 30 : pt.y + 38,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          text: pt.label,
        });
      });

      const tied = step === spec.pts.length;
      addReadout(ctx, [
        ["Knot", spec.name],
        ["Waypoints", `${step} / ${spec.pts.length}`],
        ["Load Applied", `${pullLoad} kgf`],
        ["Integrity", pullLoad === 0 ? (tied ? "Ready" : "Incomplete") : tied ? "Holds 100% ✅" : "Slipped! ⚠️"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["bowline", "Bowline"],
          ["square", "Square Knot"],
          ["clove", "Clove Hitch"],
        ],
        knotKey,
        (val) => {
          knotKey = val;
          step = 0;
          pullLoad = 0;
          dragPt = null;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🏋️ Pull Test (150 kgf)", () => {
        pullLoad = 150;
        const tied = step === knots[knotKey].pts.length;
        ctx.sfx.pop();
        ctx.status(
          tied
            ? `${knots[knotKey].name} holds 150 kgf without slipping!`
            : "Incomplete knot slipped under load! Route all 4 waypoints.",
          tied ? "good" : "danger",
        );
        render();
      }, { primary: true }),
      ctx.btn("↺ Untie", () => {
        step = 0;
        pullLoad = 0;
        dragPt = null;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 2.4: Shadow-Stick Sun Compass (7-12)
  function mountShadowStick(ctx) {
    const svg = ctx.svg("Shadow-stick sun compass West-East alignment", "0 0 640 400");
    ctx.stage.append(svg);

    let sunT = 0.25; // 0 (morning east) .. 1 (afternoon west)
    let mark1 = null;
    let mark2 = null;

    const stickBase = { x: 320, y: 248 };
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function sunCoords(t) {
      const ang = lerp(Math.PI * 0.85, Math.PI * 0.15, t);
      return { x: 320 + Math.cos(ang) * 235, y: 225 - Math.sin(ang) * 165 };
    }

    function shadowTip(t) {
      // Morning (sun in East = right x>320 -> shadow points West = left x<320)
      // Shadow tip moves from West toward East as sun crosses South sky
      const sx = lerp(180, 460, t);
      const sy = 258 + Math.sin(t * Math.PI) * 38;
      return { x: sx, y: sy };
    }

    const s0 = sunCoords(sunT);
    const sunHandle = ctx.handle(handleLayer, s0.x, s0.y, {
      color: "#d97706",
      r: 15,
      hitR: 26,
      label: "☀️",
      pulse: true,
      attrs: { "aria-label": "Drag sun along arc to watch shadow tip move West to East" },
      onDrag: (px) => {
        sunT = clamp((px - 90) / 460, 0.08, 0.92);
        render();
      },
    });

    function dropPebble() {
      const tip = shadowTip(sunT);
      if (!mark1) {
        mark1 = { t: sunT, ...tip };
        ctx.sfx.pop();
      } else if (!mark2 && Math.abs(sunT - mark1.t) > 0.12) {
        mark2 = { t: sunT, ...tip };
        playWin(ctx);
      } else {
        ctx.status("Slide the sun forward ~15 min before dropping Pebble #2!", "warn");
        return;
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const sun = sunCoords(sunT);
      const tip = shadowTip(sunT);
      moveHandle(sunHandle, sun.x, sun.y);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 220, rx: 20, fill: "var(--surv-sky)" });
      ctx.shape(layer, "rect", { x: 14, y: 224, width: 612, height: 162, rx: 16, fill: "var(--surv-amber)" });

      // Sky arc guide
      ctx.shape(layer, "path", {
        d: "M 85 180 Q 320 -10 555 180",
        fill: "none",
        stroke: "var(--surv-svg-amber)",
        "stroke-width": 2,
        "stroke-dasharray": "6 6",
        opacity: 0.65,
      });

      // Sun ray to stick top (320, 178) down to shadow tip
      ctx.shape(layer, "line", { x1: sun.x, y1: sun.y, x2: tip.x, y2: tip.y, stroke: "#f59e0b", "stroke-width": 2, "stroke-dasharray": "5 5", opacity: 0.75 });

      // Stick & shadow
      ctx.shape(layer, "line", { x1: stickBase.x, y1: stickBase.y, x2: tip.x, y2: tip.y, stroke: "#0f172a", "stroke-width": 7, "stroke-linecap": "round", opacity: 0.55 });
      ctx.shape(layer, "line", { x1: stickBase.x, y1: stickBase.y, x2: stickBase.x, y2: 178, stroke: "#78350f", "stroke-width": 8, "stroke-linecap": "round" });

      if (mark1) {
        ctx.shape(layer, "circle", { cx: mark1.x, cy: mark1.y, r: 9, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2 });
        callout(ctx, layer, mark1.x, mark1.y + 24, "Pebble 1 (W)", { fontSize: 11 });
      }
      if (mark2) {
        ctx.shape(layer, "circle", { cx: mark2.x, cy: mark2.y, r: 9, fill: "#0d7a5f", stroke: "#ffffff", "stroke-width": 2 });
        callout(ctx, layer, mark2.x, mark2.y + 24, "Pebble 2 (E)", { fontSize: 11 });
        const leftP = mark1.x <= mark2.x ? mark1 : mark2;
        const rightP = mark1.x <= mark2.x ? mark2 : mark1;
        drawArrow(ctx, layer, leftP.x, leftP.y, rightP.x, rightP.y, "var(--surv-svg-green)", { width: 3.5 });
        const midX = (leftP.x + rightP.x) / 2;
        const midY = (leftP.y + rightP.y) / 2;
        drawArrow(ctx, layer, midX, midY, midX, midY - 64, "var(--surv-svg-coral)", { width: 3.5 });
        callout(ctx, layer, midX, midY - 80, "True North ↑", { color: "var(--surv-svg-coral)", fontSize: 12 });
      }

      const timeHrs = 8 + sunT * 8;
      const hh = Math.floor(timeHrs);
      const mm = Math.round((timeHrs - hh) * 60);
      ctx.status(
        mark2
          ? "West→East line locked! Perpendicular with West on left points True North!"
          : !mark1
            ? "Drop Pebble #1 at the shadow tip, drag the sun, then drop Pebble #2!"
            : "Now drag the sun eastward→westward and drop Pebble #2!",
        mark2 ? "good" : "",
      );
      addReadout(ctx, [
        ["Solar Time", `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`],
        ["Pebble #1", mark1 ? "Marked ✅" : "Drop now"],
        ["W→E Line", mark2 ? "North Locked ✅" : "Need Pebble #2"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("● Drop Pebble Marker", dropPebble, { primary: true }),
      ctx.btn("↺ Clear Pebbles", () => {
        mark1 = null;
        mark2 = null;
        sunT = 0.25;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 2.5: Solar Still Condensation (7-12)
  function mountSolarStill(ctx) {
    const svg = ctx.svg("Solar still evaporation and condensation chamber", "0 0 640 400");
    ctx.stage.append(svg);

    let pebbleDepth = 38; // 0..68 px sag
    let hasGreens = true;
    let sunPower = 850; // W/m2
    let phase = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rockHandle = ctx.handle(handleLayer, 320, 148 + pebbleDepth, {
      color: "#475569",
      r: 13,
      hitR: 26,
      label: "◆",
      pulse: true,
      attrs: { "aria-label": "Drag center weight down to form a condensation cone" },
      onDrag: (_, py) => {
        pebbleDepth = clamp(Math.round(py - 148), 4, 72);
        render();
      },
    });

    function calcYield() {
      const coneOk = pebbleDepth >= 28 && pebbleDepth <= 64;
      const moistFactor = hasGreens ? 1.0 : 0.42;
      const coneEff = coneOk ? 1.0 : pebbleDepth < 28 ? 0.22 : 0.65;
      const mlDay = Math.round((sunPower / 1000) * 950 * moistFactor * coneEff);
      return { coneOk, mlDay };
    }

    function render() {
      layer.replaceChildren();
      const coneY = 148 + pebbleDepth;
      moveHandle(rockHandle, 320, coneY);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 140, rx: 18, fill: "var(--surv-sky)" });
      ctx.shape(layer, "circle", { cx: 550, cy: 64, r: 28, fill: "#fbbf24" });
      ctx.shape(layer, "text", { x: 550, y: 74, "text-anchor": "middle", "font-size": 28, text: "☀️" });

      // Soil pit cross section
      ctx.shape(layer, "rect", { x: 14, y: 148, width: 612, height: 238, rx: 18, fill: "#92400e" });
      ctx.shape(layer, "polygon", { points: "130,148 510,148 455,342 185,342", fill: "#fef3c7", stroke: "#78350f", "stroke-width": 3 });

      // Green foliage inside pit
      if (hasGreens) {
        [205, 235, 405, 435].forEach((gx) => {
          ctx.shape(layer, "ellipse", { cx: gx, cy: 318, rx: 22, ry: 12, fill: "#16a34a" });
        });
      }

      // Catch cup centered under cone vertex
      ctx.shape(layer, "rect", { x: 286, y: 274, width: 68, height: 62, rx: 8, fill: "#ffffff", stroke: "#0284c7", "stroke-width": 2.5 });
      const { coneOk, mlDay } = calcYield();
      const waterH = clamp(Math.round((mlDay / 950) * 48), 6, 48);
      ctx.shape(layer, "rect", { x: 290, y: 332 - waterH, width: 60, height: waterH, rx: 4, fill: "#38bdf8" });

      // Clear plastic tarp V-cone
      ctx.shape(layer, "polyline", {
        points: `118,148 320,${coneY} 522,148`,
        fill: "none",
        stroke: "#0284c7",
        "stroke-width": 4.5,
      });

      // Vapor rising & condensation droplets sliding down cone to drip!
      for (let i = 0; i < 4; i++) {
        const vx = 210 + i * 74;
        const vy = 290 - ((phase * 14 + i * 25) % 85);
        ctx.shape(layer, "circle", { cx: vx, cy: vy, r: 3.5, fill: "#38bdf8", opacity: 0.7 });
      }
      if (coneOk) {
        const dy = coneY + 8 + ((phase * 18) % Math.max(18, 272 - coneY));
        ctx.shape(layer, "circle", { cx: 320, cy: dy, r: 5, fill: "#0284c7" });
      }

      callout(ctx, layer, 230, 56, `Solar Yield: ${mlDay} mL / day`, {
        color: mlDay >= 700 ? "var(--surv-svg-green)" : "var(--surv-svg-amber)",
        fontSize: 13.5,
      });

      ctx.status(
        coneOk ? "Steep plastic cone channels clean distilled drops straight into the cup!" : "Pull the stone weight down deeper so droplets roll into the cup!",
        coneOk && hasGreens ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Cone Sag", `${pebbleDepth} px (${coneOk ? "Steep ✅" : "Too Flat"})`],
        ["Plant Moisture", hasGreens ? "Green Leaves ✅" : "Dry Soil Only"],
        ["Solar Flux", `${sunPower} W/m²`],
        ["Daily Water", `${mlDay} mL / day`],
      ]);
    }

    const timer = setInterval(() => {
      phase += 0.3;
      render();
    }, 100);
    ctx.onCleanup(() => clearInterval(timer));

    ctrlRow(ctx, [
      ctx.btn("🌿 Toggle Green Leaves", () => { hasGreens = !hasGreens; ctx.sfx.pop(); render(); }),
      ctx.btn("☀️ Sun: Low / High", () => { sunPower = sunPower === 850 ? 450 : 850; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 2.6: Windchill & Wet-Fabric Heat Loss (7-12)
  function mountWindchillWetFabric(ctx) {
    const svg = ctx.svg("Windchill and wet fabric heat loss comparison", "0 0 640 400");
    ctx.stage.append(svg);

    let airC = 2;
    let windKmh = 30;
    let wetState = "wet-cotton"; // "dry-wool" | "wet-wool" | "wet-cotton"

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const windHandle = ctx.handle(handleLayer, 90 + (windKmh / 60) * 440, 326, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Drag wind speed handle from 5 to 60 km/h" },
      onDrag: (px) => {
        windKmh = clamp(Math.round(((px - 90) / 440) * 60), 5, 60);
        render();
      },
    });

    function calc() {
      const wc =
        windKmh >= 5 && airC <= 10
          ? 13.12 + 0.6215 * airC - 11.37 * Math.pow(windKmh, 0.16) + 0.3965 * airC * Math.pow(windKmh, 0.16)
          : airC;
      const condFactor = wetState === "dry-wool" ? 1 : wetState === "wet-wool" ? 2.4 : 23;
      const lossW = Math.round(clamp(75 * (1 + windKmh / 45) * (wetState === "dry-wool" ? 1 : wetState === "wet-wool" ? 1.7 : 3.4), 60, 480));
      return { wc, condFactor, lossW };
    }

    function render() {
      layer.replaceChildren();
      moveHandle(windHandle, 90 + (windKmh / 60) * 440, 326);
      const { wc, condFactor, lossW } = calc();

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `Air ${airC}°C · Wind ${windKmh} km/h ⇒ Windchill ${fmt(wc, 1)}°C`, { color: "var(--surv-svg-blue)", fontSize: 13.5 });

      // Three comparison panels (title clear above max bar top)
      const items = [
        { key: "dry-wool", title: "Dry Wool", mult: "1× Loss", val: 85, col: "var(--surv-svg-green)", x: 48 },
        { key: "wet-wool", title: "Damp Wool", mult: "2.4× Loss", val: 155, col: "var(--surv-svg-amber)", x: 235 },
        { key: "wet-cotton", title: "Wet Cotton", mult: "23× Cond.", val: 340, col: "var(--surv-svg-coral)", x: 422 },
      ];
      items.forEach((it) => {
        const active = wetState === it.key;
        const barH = clamp(Math.round((it.val * (1 + windKmh / 50)) / 3.4), 22, 126);
        const card = makeStageBtn(ctx, layer, `Select ${it.title}`, () => {
          wetState = it.key;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(card, "rect", {
          x: it.x,
          y: 78,
          width: 170,
          height: 208,
          rx: 16,
          fill: "var(--surv-svg-panel-alt)",
          stroke: active ? it.col : "var(--surv-svg-panel-stroke)",
          "stroke-width": active ? 3.5 : 1.8,
        });
        ctx.shape(card, "text", { x: it.x + 85, y: 102, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: it.title });
        ctx.shape(card, "rect", { x: it.x + 56, y: 252 - barH, width: 58, height: barH, rx: 8, fill: it.col });
        ctx.shape(card, "text", { x: it.x + 85, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: it.col, text: it.mult });
      });

      // Wind track line
      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 530, y2: 326, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 310, y: 365, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag 💨 Wind Speed: ${windKmh} km/h` });

      ctx.status(
        wetState === "wet-cotton"
          ? "Water conducts heat ~23× faster than air! Cotton traps sweat & chills fast!"
          : "Wool fibers hold warm air pockets even when damp.",
        wetState === "dry-wool" ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Windchill", `${fmt(wc, 1)} °C`],
        ["Fabric State", wetState.replace("-", " ").toUpperCase()],
        ["Conductivity", `${condFactor}× air`],
        ["Heat Loss", `${lossW} W`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["dry-wool", "🧣 Dry Wool"],
          ["wet-wool", "🌧️ Damp Wool"],
          ["wet-cotton", "💧 Wet Cotton"],
        ],
        wetState,
        (v) => { wetState = v; render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌡️ Air: +8 / +2 / -6°C", () => {
        airC = airC === 8 ? 2 : airC === 2 ? -6 : 8;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 2.7: Water Boiling vs UV & Chlorine Drops (7-12)
  function mountWaterMethods(ctx) {
    const svg = ctx.svg("Boiling altitude, UV SODIS, and chlorine drop treatment", "0 0 640 400");
    ctx.stage.append(svg);

    let method = "boil"; // "boil" | "uv" | "drops"
    let altKm = 0; // 0..4 km
    let turbidityClear = true;
    let waitMins = 30;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const paramHandle = ctx.handle(handleLayer, 320, 324, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag parameter handle along bottom bar" },
      onDrag: (px) => {
        const t = clamp((px - 90) / 460, 0, 1);
        if (method === "boil") altKm = Number((t * 4.5).toFixed(1));
        else waitMins = Math.round(t * 360);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const tVal = method === "boil" ? altKm / 4.5 : waitMins / 360;
      moveHandle(paramHandle, 90 + clamp(tVal, 0, 1) * 460, 324);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });

      const boilC = 100 - 3.3 * altKm;
      const safe =
        method === "boil"
          ? true
          : method === "uv"
            ? turbidityClear && waitMins >= 360
            : turbidityClear ? waitMins >= 30 : waitMins >= 60;

      if (method === "boil") {
        callout(ctx, layer, 320, 42, `Altitude ${fmt(altKm, 1)} km ⇒ Water Boils at ${fmt(boilC, 1)}°C`, { color: "var(--surv-svg-coral)", fontSize: 13.5 });
        ctx.shape(layer, "polygon", { points: "120,270 250,115 390,270", fill: "#94a3b8", opacity: 0.45 });
        const elevY = 270 - (altKm / 4.5) * 145;
        ctx.shape(layer, "circle", { cx: 250, cy: elevY, r: 10, fill: "#ef4444" });
        ctx.shape(layer, "rect", { x: 410, y: 105, width: 120, height: 145, rx: 14, fill: "var(--surv-sky)", stroke: "var(--surv-svg-blue)", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: 470, y: 175, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--surv-sky-ink)", text: `${fmt(boilC, 1)}°C` });
        ctx.shape(layer, "text", { x: 470, y: 205, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--surv-sky-ink)", text: "1 min rolling boil" });
      } else if (method === "uv") {
        callout(ctx, layer, 320, 42, `Solar UV-A (SODIS): ${turbidityClear ? "Clear PET Bottle" : "Cloudy — Must Filter First!"}`, {
          color: safe ? "var(--surv-svg-green)" : "var(--surv-svg-amber)",
          fontSize: 13,
        });
        ctx.shape(layer, "rect", { x: 185, y: 125, width: 270, height: 95, rx: 28, fill: turbidityClear ? "#bae6fd" : "#a16207", stroke: "#0284c7", "stroke-width": 3, opacity: 0.85 });
        ctx.shape(layer, "text", { x: 320, y: 180, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#0f172a", text: `${waitMins} min in Sun (Need 360m)` });
      } else {
        callout(ctx, layer, 320, 42, `Chlorine Dioxide / Halogens: ${waitMins} min Contact Time`, {
          color: safe ? "var(--surv-svg-green)" : "var(--surv-svg-amber)",
          fontSize: 13.5,
        });
        ctx.shape(layer, "circle", { cx: 320, cy: 176, r: 68, fill: turbidityClear ? "#bae6fd" : "#d97706", stroke: "#0284c7", "stroke-width": 3, opacity: 0.78 });
        ctx.shape(layer, "text", { x: 320, y: 184, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "#0f172a", text: safe ? "✅ Pathogens Neutralized" : "⏳ Wait Longer!" });
      }

      ctx.shape(layer, "line", { x1: 90, y1: 324, x2: 550, y2: 324, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", {
        x: 320,
        y: 365,
        "text-anchor": "middle",
        "font-size": 12.5,
        "font-weight": 800,
        text: method === "boil" ? `Drag ↔ Elevation: ${fmt(altKm, 1)} km` : `Drag ↔ Wait Time: ${waitMins} min`,
      });

      ctx.status(
        safe ? "Safe drinking water achieved!" : "Filter cloudy sediment first and give enough time/UV dose!",
        safe ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Method", method.toUpperCase()],
        ["Boiling Pt", `${fmt(boilC, 1)} °C`],
        ["Water Clarity", turbidityClear ? "Clear ✅" : "Turbid ⚠️"],
        ["Potable Status", safe ? "Safe ✅" : "Unsafe ⚠️"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["boil", "🔥 Boil"],
          ["uv", "☀️ UV SODIS"],
          ["drops", "💧 Chlorine Drops"],
        ],
        method,
        (v) => { method = v; render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌊 Toggle Clear / Muddy", () => { turbidityClear = !turbidityClear; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 2.8: Trail-Blaze Triangles & Stone Cairns (7-12)
  function mountTrailBlazeCairns(ctx) {
    const svg = ctx.svg("Trail blaze markers and stone cairns navigation puzzle", "0 0 640 400");
    ctx.stage.append(svg);

    const missions = [
      { id: "right", prompt: "Fork ahead! Set the tree blaze & cairn for TURN RIGHT!", target: "right" },
      { id: "left", prompt: "Steep drop straight! Signal TURN LEFT onto the safe ridge!", target: "left" },
      { id: "straight", prompt: "Meadow crossing! Mark GO STRAIGHT ahead!", target: "straight" },
    ];

    let missionIdx = 0;
    let blazeDir = "straight"; // "left" | "straight" | "right"
    let cairnWing = "none"; // "left" | "none" | "right"

    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const m = missions[missionIdx];
      const matched = blazeDir === m.target && (m.target === "straight" ? cairnWing === "none" : cairnWing === m.target);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-mint)", stroke: "var(--surv-svg-green)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, m.prompt, { color: matched ? "var(--surv-svg-green)" : "var(--surv-svg-ink)", fontSize: 13 });

      // Tree trunk with interactive dual paint blazes
      ctx.shape(layer, "rect", { x: 120, y: 88, width: 130, height: 248, rx: 18, fill: "#78350f", stroke: "#451a03", "stroke-width": 3 });
      // Top blaze shifts left/right for turn!
      const topShift = blazeDir === "left" ? -20 : blazeDir === "right" ? 20 : 0;
      const bBtn = makeStageBtn(ctx, layer, "Cycle tree blaze sign", () => {
        blazeDir = blazeDir === "straight" ? "right" : blazeDir === "right" ? "left" : "straight";
        if (blazeDir === m.target && (m.target === "straight" ? cairnWing === "none" : cairnWing === m.target)) playWin(ctx);
        else ctx.sfx.pop();
        render();
      });
      ctx.shape(bBtn, "rect", { x: 168 + topShift, y: 126, width: 34, height: 58, rx: 4, fill: "#ffffff", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(bBtn, "rect", { x: 168, y: 202, width: 34, height: 58, rx: 4, fill: "#ffffff", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 185, y: 362, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Tree Blaze: ${blazeDir.toUpperCase()}` });

      // Stone cairn duck on right (tappable to shift duck pointer stone)
      const cBtn = makeStageBtn(ctx, layer, "Cycle stone cairn direction", () => {
        cairnWing = cairnWing === "none" ? "right" : cairnWing === "right" ? "left" : "none";
        if (blazeDir === m.target && (m.target === "straight" ? cairnWing === "none" : cairnWing === m.target)) playWin(ctx);
        else ctx.sfx.pop();
        render();
      });
      // 3 stacked cairn ovals (avoiding banned rock emoji)
      ctx.shape(cBtn, "ellipse", { cx: 455, cy: 300, rx: 56, ry: 22, fill: "#94a3b8", stroke: "#334155", "stroke-width": 2.5 });
      ctx.shape(cBtn, "ellipse", { cx: 455, cy: 262, rx: 40, ry: 18, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 2.5 });
      ctx.shape(cBtn, "ellipse", { cx: 455, cy: 230, rx: 24, ry: 13, fill: "#e2e8f0", stroke: "#334155", "stroke-width": 2.5 });
      if (cairnWing !== "none") {
        const wx = cairnWing === "left" ? 392 : 518;
        ctx.shape(cBtn, "ellipse", { cx: wx, cy: 304, rx: 18, ry: 11, fill: "#f59e0b", stroke: "#78350f", "stroke-width": 2 });
      }
      ctx.shape(layer, "text", { x: 455, y: 362, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Cairn Wing: ${cairnWing.toUpperCase()}` });

      ctx.status(
        matched ? "Blaze and stone cairn match! Trail crew stays on course!" : "Tap the tree blaze & cairn stones on stage to match the fork!",
        matched ? "good" : "",
      );
      addReadout(ctx, [
        ["Trail Signal", m.target.toUpperCase()],
        ["Tree Blaze", blazeDir.toUpperCase()],
        ["Cairn Pointer", cairnWing.toUpperCase()],
        ["Status", matched ? "Aligned ✅" : "Adjust markers"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ Turn Left", () => { blazeDir = "left"; cairnWing = "left"; ctx.sfx.pop(); render(); }),
      ctx.btn("▲ Straight", () => { blazeDir = "straight"; cairnWing = "none"; ctx.sfx.pop(); render(); }),
      ctx.btn("▶ Turn Right", () => { blazeDir = "right"; cairnWing = "right"; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🗺️ Next Trail Fork", () => {
        missionIdx = (missionIdx + 1) % missions.length;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "shelter-loft",
      tier: "7-12",
      icon: "⛺",
      title: "Shelter & Loft",
      prompt: "Drag the roof peak and add dry ground padding to stop heat loss.",
      speech: {
        en: "A dry leaf pad stops the cold ground, and a sloped tarp blocks wind and rain.",
        fr: "Un matelas de feuilles isole du sol froid et la bâche coupe le vent.",
        zh: "干燥的树叶垫隔绝地面寒气，倾斜的遮雨布挡风挡雨。",
        yue: "乾樹葉墊隔開凍地，斜篷布可以擋風擋雨。",
      },
      biggerIdea: {
        summary: "Trapped dead air is a great thermal insulator. Ground conduction drains body heat far faster than air unless you build thick dry loft underneath.",
        formula: "Q_cond = k·A·ΔT / d   |   Q_conv = h(v_wind)·A·ΔT",
        note: "Roof angles around 40°–50° shed rain cleanly without catching excessive wind load.",
      },
      mount: (ctx) => mountShelterLoft(wrapCtxLight(ctx)),
    },
    {
      id: "fire-triangle",
      tier: "7-12",
      icon: "🔥",
      title: "Fire Triangle",
      prompt: "Clear a ring, balance fuel + air gap, spark it, then douse & stir cold.",
      speech: {
        en: "Fire needs fuel, oxygen, and heat. Always douse and stir ashes until cold.",
        fr: "Le feu demande combustible, oxygène et chaleur. Éteins et remue jusqu'au froid.",
        zh: "燃烧需要燃料、氧气和热量。熄火一定要浇水搅凉。",
        yue: "生火需要燃料、氧氣同熱力。熄火一定要淋水攪凍。",
      },
      biggerIdea: {
        summary: "Combustion stops whenever any side of the Fire Triangle (Fuel, Oxygen, Heat) is removed. Safe extinguishing removes heat with water and exposes hidden embers by stirring.",
        formula: "Combustion ⟺ Fuel ∧ O₂ ∧ Heat(T ≥ T_ignition)",
        note: "Always feel ashes with the back of your hand from a safe distance before leaving camp.",
      },
      mount: (ctx) => mountFireTriangle(wrapCtxLight(ctx)),
    },
    {
      id: "knot-tying",
      tier: "7-12",
      icon: "➰",
      title: "Knot Tying Lab",
      prompt: "Drag the rope end through waypoints 1 → 4, then pull-test 150 kgf.",
      speech: {
        en: "Tie a strong bowline loop through each step and test the load.",
        fr: "Fais un nœud de chaise étape par étape et teste la charge.",
        zh: "按步骤系好布林结并测试承重拉力。",
        yue: "跟住步驟綁好稱人結，再測試拉力。",
      },
      biggerIdea: {
        summary: "Knots convert tension into capstan friction across rope crossings. A Bowline forms a secure loop that won't slip or jam even after heavy rescue loading.",
        formula: "T_hold = T_tail · exp(μ · θ_wrap)",
        note: "Over-under crossing geometry determines whether friction locks cleanly or spills under cyclic load.",
      },
      mount: (ctx) => mountKnotTying(wrapCtxLight(ctx)),
    },
    {
      id: "shadow-stick-compass",
      tier: "7-12",
      icon: "🧭",
      title: "Shadow-Stick Compass",
      prompt: "Drag the sun from morning to afternoon to mark two shadow tips and find North!",
      speech: {
        en: "Mark two shadow tips fifteen minutes apart—the line from first to second points East!",
        fr: "Marque deux pointes d'ombre : la ligne du premier au second pointe vers l'Est !",
        zh: "相隔十五分钟标出两次树影尖端，连线方向正好指向正东！",
        yue: "相隔十五分鐘標記兩次影尖，連線方向就係正東！",
      },
      biggerIdea: {
        summary: "Because Earth rotates eastward, the sun sweeps westward across the sky and shadows sweep strictly eastward—turning any sunny stick into an accurate compass.",
        formula: "Shadow Tip₁ → Tip₂ = West → East",
        note: "Put your left foot on Pebble #1 (West) and right on Pebble #2 (East) to face True North.",
      },
      mount: (ctx) => mountShadowStick(wrapCtx(ctx)),
    },
    {
      id: "solar-still-condensation",
      tier: "7-12",
      icon: "☀️",
      title: "Solar Still Moisture",
      prompt: "Pull the center stone weight down to condense clean sun-distilled water drops!",
      speech: {
        en: "Sunlight warms damp plants into vapor, and a sloped plastic cone drips pure water into your cup!",
        fr: "Le soleil évapore l'humidité des feuilles et le cône récupère l'eau pure !",
        zh: "阳光把绿叶水分蒸成水汽，塑料漏斗把纯净水滴进杯子里！",
        yue: "陽光蒸發綠葉水分，膠膜漏斗將純淨水滴落杯入面！",
      },
      biggerIdea: {
        summary: "A solar still mimics Earth's water cycle in miniature: solar radiation drives evaporation, leaving dirt and salt behind, while cool plastic condenses pure freshwater.",
        formula: "Distillation = Evaporation(Heat) + Condensation(T_film < T_dew)",
        note: "The cone angle must stay steep enough that surface tension doesn't drip water back into soil.",
      },
      mount: (ctx) => mountSolarStill(wrapCtx(ctx)),
    },
    {
      id: "windchill-wet-fabric",
      tier: "7-12",
      icon: "🌬️",
      title: "Windchill & Wet Fabric",
      prompt: "Drag wind speed and compare dry wool against soaked cotton heat loss!",
      speech: {
        en: "Water steals heat twenty-three times faster than air—never wear wet cotton in wind!",
        fr: "L'eau vole la chaleur vingt-trois fois plus vite que l'air : évite le coton mouillé !",
        zh: "水导热比空气快二十三倍，刮风天绝不能穿湿棉衣！",
        yue: "水導熱比空氣快二十三倍，大風天千祈唔好著濕棉衫！",
      },
      biggerIdea: {
        summary: "Moving wind strips away the thin warm air boundary layer around your skin, while water filling cotton pores replaces insulating air with fast-conducting liquid.",
        formula: "T_wc = 13.12 + 0.6215 T − 11.37 v^{0.16} + 0.3965 T v^{0.16}",
        note: "Wool crimps retain springy air pockets even when wet, preserving critical insulation.",
      },
      mount: (ctx) => mountWindchillWetFabric(wrapCtx(ctx)),
    },
    {
      id: "water-boil-uv-drops",
      tier: "7-12",
      icon: "💧",
      title: "Boil vs UV & Drops",
      prompt: "Test high-altitude boiling point, clear-bottle UV SODIS, and drop wait times!",
      speech: {
        en: "High mountains boil water cooler, while clear bottles in sunlight disinfect over six hours.",
        fr: "En altitude l'eau bout plus bas ; au soleil, les bouteilles claires purifient en six heures.",
        zh: "高原沸点较低，清澈塑料瓶在阳光下暴晒六小时也能紫外杀菌。",
        yue: "高山水滾溫度低啲，清澈膠樽曬太陽六個鐘都可以紫外殺菌。",
      },
      biggerIdea: {
        summary: "Lower air pressure on high peaks drops water's boiling point, yet even 70°C kills pathogens quickly—whereas UV-A light and chlorine drops require clear water and patience.",
        formula: "T_boil(z) ≈ 100 − 3.3·z_km   |   UV Dose = Intensity × Time",
        note: "Always pre-filter cloudy water before UV or drops so germs can't hide behind silt.",
      },
      mount: (ctx) => mountWaterMethods(wrapCtx(ctx)),
    },
    {
      id: "trail-blaze-cairns",
      tier: "7-12",
      icon: "⛰️",
      title: "Trail Blazes & Cairns",
      prompt: "Tap the tree blaze and cairn pointer stone to signal straight, left, or right!",
      speech: {
        en: "Offset tree blazes and pointer stones warn hikers before a tricky trail fork!",
        fr: "Les balises décalées et les cairns indiquent la bonne direction à chaque bifurcation !",
        zh: "错位树标与指向叠石能提醒徒步者在岔路口选对方向！",
        yue: "錯位樹標同指路石堆可以提醒行山者喺叉路行啱方向！",
      },
      biggerIdea: {
        summary: "Two stacked rectangles aligned vertically mean Continue Straight; shifting the upper rectangle left or right signals an upcoming turn, while stone cairns mark rocky alpine paths.",
        formula: "Δx_blaze > 0 ⇒ Turn Right | Δx_blaze < 0 ⇒ Turn Left",
        note: "Build cairns only where trail markers are authorized so wild landscapes stay clean.",
      },
      mount: (ctx) => mountTrailBlazeCairns(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("survival", "u2-field-skills", chapters);
})();
