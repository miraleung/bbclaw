/* Circuit Studio — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function addReadout(ctx, rows) {
    ctx.readout.replaceChildren();
    for (const [label, value, color] of rows) {
      const valNode = ctx.E("span", { class: "stem-readout-val", text: String(value) });
      if (color) valNode.style.color = color;
      ctx.readout.append(
        ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          valNode,
        ]),
      );
    }
  }

  function rafLoop(ctx, fn) {
    let id = 0;
    let last = performance.now();
    let stopped = false;
    function tick(now) {
      if (stopped) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      fn(dt, now / 1000);
      if (!stopped) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    ctx.onCleanup(() => {
      stopped = true;
      cancelAnimationFrame(id);
    });
  }

  function drawBattery(ctx, parent, x, y, label = "6 V") {
    const g = ctx.shape(parent, "g", {});
    // Vertical battery aligned with top (+) and bottom (−) circuit wires
    ctx.shape(g, "rect", {
      x: x - 9,
      y: y - 30,
      width: 18,
      height: 7,
      rx: 2,
      fill: "var(--ink)",
    });
    ctx.shape(g, "rect", {
      x: x - 20,
      y: y - 24,
      width: 40,
      height: 48,
      rx: 7,
      fill: "var(--surface)",
      stroke: "var(--ink)",
      "stroke-width": 2.5,
    });
    ctx.shape(g, "rect", {
      x: x - 18,
      y: y - 22,
      width: 36,
      height: 20,
      rx: 4,
      fill: "#ef4444",
    });
    ctx.shape(g, "rect", {
      x: x - 18,
      y: y + 4,
      width: 36,
      height: 18,
      rx: 4,
      fill: "#f59e0b",
    });
    ctx.shape(g, "text", {
      x,
      y: y - 7,
      "text-anchor": "middle",
      "font-size": 15,
      "font-weight": 900,
      fill: "#ffffff",
      text: "+",
    });
    ctx.shape(g, "text", {
      x,
      y: y + 18,
      "text-anchor": "middle",
      "font-size": 16,
      "font-weight": 900,
      fill: "#0f172a",
      text: "−",
    });
    ctx.shape(g, "text", {
      x: x + 28,
      y: y + 4,
      "text-anchor": "start",
      "font-size": 12,
      "font-weight": 800,
      fill: "var(--muted)",
      text: label,
    });
    return g;
  }

  function drawBulb(ctx, parent, x, y, brightness = 0, label = "", broken = false) {
    const g = ctx.shape(parent, "g", {});
    const b = clamp(brightness, 0, 1.4);
    const halo = ctx.shape(g, "circle", {
      cx: x,
      cy: y - 8,
      r: 24 + b * 14,
      fill: "#facc15",
      opacity: b > 0.02 ? clamp(b * 0.38, 0.05, 0.55) : 0,
    });
    const rays = ctx.shape(g, "g", { opacity: b > 0.1 ? clamp(b, 0, 1) : 0 });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.shape(rays, "line", {
        x1: x + Math.cos(a) * 28,
        y1: y - 8 + Math.sin(a) * 28,
        x2: x + Math.cos(a) * (35 + b * 10),
        y2: y - 8 + Math.sin(a) * (35 + b * 10),
        stroke: "#eab308",
        "stroke-width": 3,
        "stroke-linecap": "round",
      });
    }
    const glass = ctx.shape(g, "circle", {
      cx: x,
      cy: y - 8,
      r: 21,
      fill: b > 0.04 ? `rgba(253, 224, 71, ${clamp(0.25 + b * 0.65, 0.25, 0.95)})` : "var(--surface)",
      stroke: broken ? "var(--coral)" : b > 0.04 ? "#ca8a04" : "var(--ink)",
      "stroke-width": 2.5,
      "stroke-dasharray": broken ? "4 3" : "none",
    });
    ctx.shape(g, "path", {
      d: `M ${x - 7} ${y + 6} L ${x - 4} ${y - 10} L ${x} ${y - 4} L ${x + 4} ${y - 10} L ${x + 7} ${y + 6}`,
      fill: "none",
      stroke: b > 0.05 ? "#b45309" : "var(--muted)",
      "stroke-width": 2.4,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
    ctx.shape(g, "rect", {
      x: x - 11,
      y: y + 11,
      width: 22,
      height: 11,
      rx: 3,
      fill: "#94a3b8",
      stroke: "var(--ink)",
      "stroke-width": 1.8,
    });
    if (label) {
      ctx.shape(g, "text", {
        x,
        y: y + 45,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--ink)",
        text: label,
      });
    }
    return { g, halo, rays, glass };
  }

  function solveLinear(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
      }
      if (Math.abs(M[pivot][col]) < 1e-12) return null;
      if (pivot !== col) [M[col], M[pivot]] = [M[pivot], M[col]];
      const div = M[col][col];
      for (let j = col; j <= n; j++) M[col][j] /= div;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = M[r][col];
        for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
      }
    }
    return M.map((row) => row[n]);
  }

  const chapters = [
    // 1. 3-6 Complete the Loop
    {
      id: "complete-loop",
      tier: "3-6",
      icon: "💡",
      title: "Complete the Loop",
      prompt: "Snap all wires and close the switch to light the bulb!",
      speech: {
        en: "Snap the wires and close the switch to make a complete circle for electricity.",
        fr: "Branche les fils et ferme l'interrupteur pour allumer l'ampoule.",
        zh: "把电线接好并合上开关，让电流形成完整的回路，小灯泡就会亮起来。",
        yue: "將啲電線駁好再冚埋開關，電流行到成個圈，燈泡就會著燈啦。",
      },
      biggerIdea: {
        summary:
          "Electric charges only flow steadily when they have an unbroken conducting loop from the battery's positive side, through the lamp, and back to the negative side.",
        formula: "Closed Loop = Continuous Charge Flow (I > 0)",
        note: "An open switch or missing wire creates an air gap that blocks current.",
      },
      mount(ctx) {
        const svg = ctx.svg("Complete the circuit loop", "0 0 640 400");
        ctx.stage.append(svg);

        const state = {
          wires: [true, false, false], // top-left, right, bottom
          switchClosed: false,
          phase: 0,
        };

        // Background board
        ctx.shape(svg, "rect", {
          x: 24,
          y: 24,
          width: 592,
          height: 352,
          rx: 22,
          fill: "var(--surface-low)",
          stroke: "var(--line)",
          "stroke-width": 2,
        });

        // Wire path geometries
        const segDefs = [
          {
            id: 0,
            label: "Wire 1",
            d: "M 135 200 L 135 88 L 285 88",
            trayX: 205,
            trayY: 325,
            hit: { x: 120, y: 72, w: 175, h: 125 },
          },
          {
            id: 1,
            label: "Wire 2",
            d: "M 365 88 L 505 88 L 505 170",
            trayX: 320,
            trayY: 325,
            hit: { x: 355, y: 72, w: 168, h: 112 },
          },
          {
            id: 2,
            label: "Wire 3",
            d: "M 505 245 L 505 296 L 135 296 L 135 225",
            trayX: 435,
            trayY: 325,
            hit: { x: 125, y: 245, w: 395, h: 65 },
          },
        ];

        const slotGuides = [];
        const wirePaths = [];
        const trayTokens = [];

        for (const s of segDefs) {
          slotGuides.push(
            ctx.shape(svg, "path", {
              d: s.d,
              fill: "none",
              stroke: "var(--line-strong)",
              "stroke-width": 9,
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              "stroke-dasharray": "10 10",
            }),
          );
          const wp = ctx.shape(svg, "path", {
            d: s.d,
            fill: "none",
            stroke: "#d97706",
            "stroke-width": 9,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            opacity: 0,
          });
          wirePaths.push(wp);

          const hit = ctx.shape(svg, "rect", {
            x: s.hit.x,
            y: s.hit.y,
            width: s.hit.w,
            height: s.hit.h,
            fill: "transparent",
            style: "cursor: pointer",
          });
          hit.addEventListener("click", () => toggleWire(s.id));

          // Draggable / tappable tray wire token
          const token = ctx.shape(svg, "g", { class: "stem-draggable", style: "cursor: grab" });
          ctx.shape(token, "rect", {
            x: s.trayX - 46,
            y: s.trayY - 18,
            width: 92,
            height: 36,
            rx: 18,
            fill: "var(--surface)",
            stroke: "#d97706",
            "stroke-width": 2.5,
          });
          ctx.shape(token, "line", {
            x1: s.trayX - 28,
            y1: s.trayY,
            x2: s.trayX + 8,
            y2: s.trayY,
            stroke: "#d97706",
            "stroke-width": 6,
            "stroke-linecap": "round",
          });
          ctx.shape(token, "text", {
            x: s.trayX + 24,
            y: s.trayY + 4,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": 800,
            text: s.label,
          });
          ctx.drag(token, {
            onStart() {
              ctx.sfx.pop();
            },
            onMove(px, py) {
              token.setAttribute("transform", `translate(${px - s.trayX}, ${py - s.trayY})`);
            },
            onEnd(px, py) {
              token.setAttribute("transform", "translate(0,0)");
              const distToTray = Math.hypot(px - s.trayX, py - s.trayY);
              if (distToTray < 28) {
                toggleWire(s.id);
              } else if (py < 305) {
                state.wires[s.id] = true;
                ctx.sfx.chime();
                update();
              }
            },
          });
          trayTokens.push(token);
        }

        // Knife switch at top center (285..365, y=88)
        const switchGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        ctx.shape(switchGroup, "circle", { cx: 285, cy: 88, r: 7, fill: "var(--ink)" });
        ctx.shape(switchGroup, "circle", { cx: 365, cy: 88, r: 7, fill: "var(--ink)" });
        const switchArm = ctx.shape(switchGroup, "line", {
          x1: 285,
          y1: 88,
          x2: 355,
          y2: 48,
          stroke: "#0284c7",
          "stroke-width": 7,
          "stroke-linecap": "round",
        });
        const switchKnob = ctx.shape(switchGroup, "circle", {
          cx: 355,
          cy: 48,
          r: 10,
          fill: "#0284c7",
          stroke: "#ffffff",
          "stroke-width": 2,
        });
        ctx.shape(switchGroup, "rect", {
          x: 268,
          y: 32,
          width: 112,
          height: 88,
          fill: "transparent",
        });
        const switchLbl = ctx.shape(switchGroup, "text", {
          x: 325,
          y: 114,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--muted)",
          text: "Switch: OPEN",
        });
        switchGroup.addEventListener("click", () => {
          state.switchClosed = !state.switchClosed;
          ctx.sfx.pop();
          update();
        });

        drawBattery(ctx, svg, 135, 200, "3.0 V");
        const bulb = drawBulb(ctx, svg, 505, 195, 0, "Lamp");

        // Charge dots along loop
        const dotsLayer = ctx.shape(svg, "g", { opacity: 0 });
        const dots = Array.from({ length: 14 }, () =>
          ctx.shape(dotsLayer, "circle", {
            r: 5,
            fill: "#fde047",
            stroke: "#ca8a04",
            "stroke-width": 1.5,
          }),
        );

        const loopPts = [
          [135, 200],
          [135, 88],
          [505, 88],
          [505, 296],
          [135, 296],
          [135, 200],
        ];
        const segLens = [];
        let totalLen = 0;
        for (let i = 0; i < loopPts.length - 1; i++) {
          const l = Math.hypot(loopPts[i + 1][0] - loopPts[i][0], loopPts[i + 1][1] - loopPts[i][1]);
          segLens.push(l);
          totalLen += l;
        }
        function sampleLoop(t) {
          let d = (((t % 1) + 1) % 1) * totalLen;
          for (let i = 0; i < segLens.length; i++) {
            if (d <= segLens[i]) {
              const u = d / segLens[i];
              return [
                loopPts[i][0] + (loopPts[i + 1][0] - loopPts[i][0]) * u,
                loopPts[i][1] + (loopPts[i + 1][1] - loopPts[i][1]) * u,
              ];
            }
            d -= segLens[i];
          }
          return loopPts[0];
        }

        function toggleWire(idx) {
          state.wires[idx] = !state.wires[idx];
          ctx.sfx.pop();
          update();
        }

        const btnSwitch = ctx.btn("Toggle Switch", () => {
          state.switchClosed = !state.switchClosed;
          ctx.sfx.pop();
          update();
        }, { primary: true });
        const btnAll = ctx.btn("Snap All Wires", () => {
          state.wires = [true, true, true];
          state.switchClosed = true;
          ctx.sfx.win();
          update();
        });
        const btnReset = ctx.btn("Reset", () => {
          state.wires = [true, false, false];
          state.switchClosed = false;
          ctx.sfx.pop();
          update();
        });
        ctx.controls.append(btnSwitch, btnAll, btnReset);

        let wasLit = false;
        function update() {
          const wiredCount = state.wires.filter(Boolean).length;
          const isClosed = wiredCount === 3 && state.switchClosed;

          wirePaths.forEach((p, i) => p.setAttribute("opacity", state.wires[i] ? "1" : "0"));
          slotGuides.forEach((g, i) => g.setAttribute("opacity", state.wires[i] ? "0.18" : "1"));
          trayTokens.forEach((t, i) => t.setAttribute("opacity", state.wires[i] ? "0.35" : "1"));

          const tipX = state.switchClosed ? 365 : 355;
          const tipY = state.switchClosed ? 88 : 48;
          switchArm.setAttribute("x2", String(tipX));
          switchArm.setAttribute("y2", String(tipY));
          switchKnob.setAttribute("cx", String(tipX));
          switchKnob.setAttribute("cy", String(tipY));
          switchLbl.textContent = "Switch: " + (state.switchClosed ? "CLOSED" : "OPEN");

          bulb.halo.setAttribute("opacity", isClosed ? "0.42" : "0");
          bulb.rays.setAttribute("opacity", isClosed ? "1" : "0");
          bulb.glass.setAttribute("fill", isClosed ? "#fde047" : "var(--surface)");
          bulb.glass.setAttribute("stroke", isClosed ? "#ca8a04" : "var(--ink)");
          dotsLayer.setAttribute("opacity", isClosed ? "1" : "0");

          if (isClosed && !wasLit) ctx.sfx.win();
          wasLit = isClosed;

          btnSwitch.textContent = state.switchClosed ? "Open Switch" : "Close Switch";
          ctx.status(
            isClosed
              ? "💡 Complete Loop! Current is flowing!"
              : `Wires snapped: ${wiredCount}/3 · Switch ${state.switchClosed ? "Closed" : "Open"}`,
            isClosed ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Circuit State", isClosed ? "Closed Loop ✓" : "Open Gap", isClosed ? "var(--success)" : "var(--coral)"],
            ["Wires Connected", `${wiredCount} / 3`],
            ["Current Flow", isClosed ? "0.30 A" : "0.00 A"],
            ["Bulb", isClosed ? "Shining Bright" : "Off"],
          ]);
        }

        rafLoop(ctx, (dt) => {
          if (state.wires.every(Boolean) && state.switchClosed) {
            state.phase = (state.phase + dt * 0.25) % 1;
            dots.forEach((d, i) => {
              const [x, y] = sampleLoop(state.phase + i / dots.length);
              d.setAttribute("cx", x.toFixed(1));
              d.setAttribute("cy", y.toFixed(1));
            });
          }
        });

        update();
      },
    },

    // 2. 3-6 Short-Circuit Fuse
    {
      id: "short-fuse",
      tier: "3-6",
      icon: "🔥",
      title: "Switches & Short Fuse",
      prompt: "Keep current safe through the lamp—bypassing it pops the fuse!",
      speech: {
        en: "A short circuit skips the lamp and makes too much heat, so the glass fuse pops to keep wires safe.",
        fr: "Un court-circuit contourne la lampe, chauffe trop fort et fait sauter le fusible pour protéger les fils.",
        zh: "短路会绕过灯泡让电流猛增，玻璃保险丝会熔断来保护电线安全。",
        yue: "短路會飛起個燈泡令電流過大，玻璃保險絲就會燒斷嚟保護電線安全。",
      },
      biggerIdea: {
        summary:
          "A fuse is a thin safety wire designed to melt when current gets dangerously high. Skipping the bulb drops resistance near zero, causing huge current (I = V / R).",
        formula: "I = V / R  (Short Circuit: R -> 0  =>  I >> I_fuse)",
        note: "Tap the blown glass fuse to replace it after opening the bypass wire.",
      },
      mount(ctx) {
        const svg = ctx.svg("Short circuit and fuse protection", "0 0 640 400");
        ctx.stage.append(svg);

        const state = {
          switchOn: true,
          bypassOn: false,
          fuseBlown: false,
          phase: 0,
        };

        ctx.shape(svg, "rect", {
          x: 24,
          y: 24,
          width: 592,
          height: 352,
          rx: 22,
          fill: "var(--surface-low)",
          stroke: "var(--line)",
          "stroke-width": 2,
        });

        // Main loop wires
        const mainWire = ctx.shape(svg, "path", {
          d: "M 130 200 L 130 92 L 510 92 L 510 298 L 130 298 L 130 200",
          fill: "none",
          stroke: "#d97706",
          "stroke-width": 8,
          "stroke-linejoin": "round",
        });

        // Bypass short wire (x=330, y=92 to 298)
        const bypassGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        const bypassLine = ctx.shape(bypassGroup, "line", {
          x1: 330,
          y1: 92,
          x2: 330,
          y2: 298,
          stroke: "var(--line-strong)",
          "stroke-width": 8,
          "stroke-dasharray": "9 8",
        });
        ctx.shape(bypassGroup, "rect", { x: 270, y: 110, width: 120, height: 170, fill: "transparent" });
        const bypassTag = ctx.shape(bypassGroup, "rect", {
          x: 270,
          y: 176,
          width: 120,
          height: 34,
          rx: 17,
          fill: "var(--surface)",
          stroke: "var(--line-strong)",
          "stroke-width": 2,
        });
        const bypassTxt = ctx.shape(bypassGroup, "text", {
          x: 330,
          y: 198,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          text: "Bypass: OFF",
        });
        bypassGroup.addEventListener("click", () => {
          state.bypassOn = !state.bypassOn;
          ctx.sfx.pop();
          evaluate();
        });

        // Glass Fuse at top-left (x=225, y=92)
        const fuseGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        ctx.shape(fuseGroup, "rect", {
          x: 185,
          y: 74,
          width: 80,
          height: 36,
          rx: 14,
          fill: "var(--surface)",
          stroke: "#0284c7",
          "stroke-width": 2.5,
        });
        ctx.shape(fuseGroup, "rect", { x: 185, y: 74, width: 14, height: 36, rx: 4, fill: "#94a3b8" });
        ctx.shape(fuseGroup, "rect", { x: 251, y: 74, width: 14, height: 36, rx: 4, fill: "#94a3b8" });
        const fuseIntact = ctx.shape(fuseGroup, "line", {
          x1: 199,
          y1: 92,
          x2: 251,
          y2: 92,
          stroke: "#eab308",
          "stroke-width": 4,
        });
        const fuseBroken = ctx.shape(fuseGroup, "path", {
          d: "M 199 92 L 218 84 M 232 100 L 251 92",
          fill: "none",
          stroke: "#ef4444",
          "stroke-width": 4,
          "stroke-linecap": "round",
          opacity: 0,
        });
        const fuseLabel = ctx.shape(fuseGroup, "text", {
          x: 225,
          y: 62,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--ink)",
          text: "2 A Fuse (OK)",
        });
        fuseGroup.addEventListener("click", () => {
          if (state.fuseBlown) {
            state.fuseBlown = false;
            ctx.sfx.chime();
            evaluate();
          }
        });

        // Switch at top-right (x=390..450, y=92)
        const swGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        ctx.shape(swGroup, "rect", { x: 382, y: 52, width: 80, height: 55, fill: "var(--surface-low)" });
        ctx.shape(swGroup, "circle", { cx: 388, cy: 92, r: 6, fill: "var(--ink)" });
        ctx.shape(swGroup, "circle", { cx: 452, cy: 92, r: 6, fill: "var(--ink)" });
        const swArm = ctx.shape(swGroup, "line", {
          x1: 388,
          y1: 92,
          x2: 452,
          y2: 92,
          stroke: "#0284c7",
          "stroke-width": 6,
          "stroke-linecap": "round",
        });
        ctx.shape(swGroup, "text", {
          x: 420,
          y: 62,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          text: "Switch",
        });
        swGroup.addEventListener("click", () => {
          state.switchOn = !state.switchOn;
          ctx.sfx.pop();
          evaluate();
        });

        drawBattery(ctx, svg, 130, 200, "6 V");
        const bulb = drawBulb(ctx, svg, 510, 198, 1, "Lamp (12 Ω)");

        const spark = ctx.shape(svg, "text", {
          x: 225,
          y: 138,
          "text-anchor": "middle",
          "font-size": 24,
          opacity: 0,
          text: "⚡ POP!",
        });

        const dotsLayer = ctx.shape(svg, "g", {});
        const dots = Array.from({ length: 10 }, () =>
          ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
        );

        const btnSwitch = ctx.btn("Switch: ON", () => {
          state.switchOn = !state.switchOn;
          ctx.sfx.pop();
          evaluate();
        });
        const btnBypass = ctx.btn("Bypass Wire: OFF", () => {
          state.bypassOn = !state.bypassOn;
          ctx.sfx.pop();
          evaluate();
        });
        const btnFuse = ctx.btn("Replace Fuse", () => {
          state.fuseBlown = false;
          ctx.sfx.chime();
          evaluate();
        }, { primary: true });
        ctx.controls.append(btnSwitch, btnBypass, btnFuse);

        function evaluate() {
          if (state.switchOn && state.bypassOn && !state.fuseBlown) {
            state.fuseBlown = true;
            ctx.sfx.boing();
          }
          const flowing = state.switchOn && !state.fuseBlown && !state.bypassOn;
          const overHot = state.bypassOn && state.fuseBlown;

          swArm.setAttribute("x2", state.switchOn ? "452" : "442");
          swArm.setAttribute("y2", state.switchOn ? "92" : "60");
          btnSwitch.textContent = "Switch: " + (state.switchOn ? "ON" : "OFF");

          bypassLine.setAttribute("stroke", state.bypassOn ? "#ef4444" : "var(--line-strong)");
          bypassLine.setAttribute("stroke-dasharray", state.bypassOn ? "none" : "9 8");
          bypassTag.setAttribute("stroke", state.bypassOn ? "#ef4444" : "var(--line-strong)");
          bypassTxt.textContent = "Bypass: " + (state.bypassOn ? "SHORT!" : "OFF");
          btnBypass.textContent = "Bypass: " + (state.bypassOn ? "ON (Short)" : "OFF");

          mainWire.setAttribute("stroke", overHot ? "#ef4444" : "#d97706");
          fuseIntact.setAttribute("opacity", state.fuseBlown ? "0" : "1");
          fuseBroken.setAttribute("opacity", state.fuseBlown ? "1" : "0");
          fuseLabel.textContent = state.fuseBlown ? "POPPED! Tap me" : "2 A Fuse (OK)";
          spark.setAttribute("opacity", state.fuseBlown ? "1" : "0");
          btnFuse.disabled = !state.fuseBlown;

          bulb.halo.setAttribute("opacity", flowing ? "0.42" : "0");
          bulb.rays.setAttribute("opacity", flowing ? "1" : "0");
          bulb.glass.setAttribute("fill", flowing ? "#fde047" : "var(--surface)");
          dotsLayer.setAttribute("opacity", flowing ? "1" : "0");

          if (state.fuseBlown) {
            ctx.status("🔥 Fuse popped! Open Bypass, then tap the glass fuse.", "danger");
          } else if (flowing) {
            ctx.status("✅ Safe current flowing through lamp (0.50 A).", "good");
          } else {
            ctx.status("Switch is OFF — safe, no current flowing.", "warn");
          }

          addReadout(ctx, [
            ["Fuse Status", state.fuseBlown ? "BLOWN (Open)" : "Intact (2 A max)", state.fuseBlown ? "var(--coral)" : "var(--success)"],
            ["Current", flowing ? "0.50 A" : state.fuseBlown ? "0 A (Tripped!)" : "0.00 A"],
            ["Bypass Path", state.bypassOn ? "Shorted (0.1 Ω)" : "Open"],
            ["Lamp", flowing ? "Glowing" : "Off"],
          ]);
        }

        const pathPts = [
          [130, 200], [130, 92], [510, 92], [510, 298], [130, 298], [130, 200],
        ];
        rafLoop(ctx, (dt) => {
          if (state.switchOn && !state.fuseBlown && !state.bypassOn) {
            state.phase = (state.phase + dt * 0.28) % 1;
            dots.forEach((d, i) => {
              const t = (state.phase + i / dots.length) % 1;
              const seg = Math.floor(t * 5);
              const u = (t * 5) % 1;
              const p0 = pathPts[seg];
              const p1 = pathPts[seg + 1];
              d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
              d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
            });
          }
        });

        evaluate();
      },
    },

    // 3. 7-12 Series vs Parallel Branches
    {
      id: "series-parallel",
      tier: "7-12",
      icon: "🔀",
      title: "Series vs. Parallel",
      prompt: "Switch wiring modes and tap either bulb to unscrew it!",
      speech: {
        en: "In series, one unscrewed bulb breaks the whole chain. In parallel, each branch keeps its own full voltage.",
        fr: "En série, dévisser une ampoule éteint tout. En parallèle, chaque branche garde sa tension.",
        zh: "在串联电路中，拧掉一个灯泡全部都会熄灭；在并联电路中，每条支路保持满电压，另一个依然明亮。",
        yue: "串聯電路擰甩一個燈泡就會全部熄晒；並聯電路每條支路各自有電，另一個依然咁光。",
      },
      biggerIdea: {
        summary:
          "Series bulbs share one current path so voltage splits (V/2 each) and breaking one stops all. Parallel branches share the full source voltage independently.",
        formula: "Series: R_eq = R1 + R2   |   Parallel: 1/R_eq = 1/R1 + 1/R2",
        note: "Household outlets are wired in parallel so turning off one lamp never turns off your fridge.",
      },
      mount(ctx) {
        const svg = ctx.svg("Series and parallel circuits", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { mode: "parallel", bulbA: true, bulbB: true, phase: 0 };

        ctx.shape(svg, "rect", {
          x: 24,
          y: 24,
          width: 592,
          height: 352,
          rx: 22,
          fill: "var(--surface-low)",
          stroke: "var(--line)",
          "stroke-width": 2,
        });

        const wireLayer = ctx.shape(svg, "g", {});
        const dotsLayer = ctx.shape(svg, "g", {});
        const bulbLayer = ctx.shape(svg, "g", {});

        drawBattery(ctx, svg, 110, 200, "9 V");

        const modeChips = ctx.chipGroup(
          [
            { value: "series", label: "Series Chain" },
            { value: "parallel", label: "Parallel Branches" },
          ],
          state.mode,
          (v) => {
            state.mode = v;
            render();
          },
        );
        const btnA = ctx.btn("Bulb A: Screwed In", () => {
          state.bulbA = !state.bulbA;
          ctx.sfx.pop();
          render();
        });
        const btnB = ctx.btn("Bulb B: Screwed In", () => {
          state.bulbB = !state.bulbB;
          ctx.sfx.pop();
          render();
        });
        ctx.controls.append(modeChips, btnA, btnB);

        const dotsA = Array.from({ length: 8 }, () =>
          ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
        );
        const dotsB = Array.from({ length: 6 }, () =>
          ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#38bdf8", stroke: "#0284c7", "stroke-width": 1.2 }),
        );

        function render() {
          wireLayer.replaceChildren();
          bulbLayer.replaceChildren();

          const R = 10; // 10 ohm per bulb
          let bA = 0;
          let bB = 0;
          let iTotal = 0;
          let iA = 0;
          let iB = 0;

          if (state.mode === "series") {
            ctx.shape(wireLayer, "path", {
              d: "M 110 180 L 110 92 L 520 92 L 520 308 L 110 308 L 110 220",
              fill: "none",
              stroke: "#d97706",
              "stroke-width": 7,
              "stroke-linejoin": "round",
            });
            const closed = state.bulbA && state.bulbB;
            if (closed) {
              iTotal = 9 / (2 * R);
              iA = iTotal;
              iB = iTotal;
              bA = 0.52;
              bB = 0.52;
            }
            const gA = drawBulb(ctx, bulbLayer, 285, 92, bA, "Bulb A (Tap)", !state.bulbA);
            const gB = drawBulb(ctx, bulbLayer, 455, 92, bB, "Bulb B (Tap)", !state.bulbB);
            gA.g.style.cursor = "pointer";
            gB.g.style.cursor = "pointer";
            gA.g.addEventListener("click", () => {
              state.bulbA = !state.bulbA;
              ctx.sfx.pop();
              render();
            });
            gB.g.addEventListener("click", () => {
              state.bulbB = !state.bulbB;
              ctx.sfx.pop();
              render();
            });
          } else {
            // Parallel topology: rails at y=92 and y=308, branches at x=310 and x=490
            ctx.shape(wireLayer, "path", {
              d: "M 110 180 L 110 92 L 490 92 M 110 220 L 110 308 L 490 308",
              fill: "none",
              stroke: "#d97706",
              "stroke-width": 7,
              "stroke-linejoin": "round",
            });
            ctx.shape(wireLayer, "line", { x1: 310, y1: 92, x2: 310, y2: 308, stroke: "#d97706", "stroke-width": 7 });
            ctx.shape(wireLayer, "line", { x1: 490, y1: 92, x2: 490, y2: 308, stroke: "#d97706", "stroke-width": 7 });

            if (state.bulbA) {
              iA = 9 / R;
              bA = 1.0;
            }
            if (state.bulbB) {
              iB = 9 / R;
              bB = 1.0;
            }
            iTotal = iA + iB;

            const gA = drawBulb(ctx, bulbLayer, 310, 198, bA, "Bulb A (Tap)", !state.bulbA);
            const gB = drawBulb(ctx, bulbLayer, 490, 198, bB, "Bulb B (Tap)", !state.bulbB);
            gA.g.style.cursor = "pointer";
            gB.g.style.cursor = "pointer";
            gA.g.addEventListener("click", () => {
              state.bulbA = !state.bulbA;
              ctx.sfx.pop();
              render();
            });
            gB.g.addEventListener("click", () => {
              state.bulbB = !state.bulbB;
              ctx.sfx.pop();
              render();
            });

            ctx.shape(wireLayer, "text", {
              x: 310,
              y: 76,
              "text-anchor": "middle",
              "font-size": 12,
              "font-weight": 800,
              fill: "var(--sky)",
              text: `I_A = ${iA.toFixed(2)} A`,
            });
            ctx.shape(wireLayer, "text", {
              x: 490,
              y: 76,
              "text-anchor": "middle",
              "font-size": 12,
              "font-weight": 800,
              fill: "var(--sky)",
              text: `I_B = ${iB.toFixed(2)} A`,
            });
          }

          btnA.textContent = "Bulb A: " + (state.bulbA ? "In" : "Unscrewed");
          btnB.textContent = "Bulb B: " + (state.bulbB ? "In" : "Unscrewed");

          ctx.status(
            state.mode === "series"
              ? state.bulbA && state.bulbB
                ? "Series: both bulbs share 9 V (4.5 V each — dimmer)."
                : "Series broken! Unscrewing one bulb turns BOTH off."
              : `Parallel: ${[state.bulbA && "A", state.bulbB && "B"].filter(Boolean).join(" & ") || "None"} shining at full 9 V!`,
            iTotal > 0 ? "good" : "warn",
          );

          addReadout(ctx, [
            ["Topology", state.mode === "series" ? "Series" : "Parallel"],
            ["Source Current", iTotal.toFixed(2) + " A"],
            ["Branch A / B", `${iA.toFixed(2)} A / ${iB.toFixed(2)} A`],
            ["Voltage per Lit Bulb", state.mode === "series" ? (iTotal > 0 ? "4.5 V" : "0 V") : "9.0 V"],
          ]);
        }

        const seriesPts = [[110, 200], [110, 92], [520, 92], [520, 308], [110, 308], [110, 200]];
        const parAPts = [[110, 200], [110, 92], [310, 92], [310, 308], [110, 308], [110, 200]];
        const parBPts = [[110, 200], [110, 92], [490, 92], [490, 308], [110, 308], [110, 200]];

        function placeDots(list, pts, phase) {
          list.forEach((d, i) => {
            const t = (phase + i / list.length) % 1;
            const seg = Math.floor(t * (pts.length - 1));
            const u = (t * (pts.length - 1)) % 1;
            const p0 = pts[seg];
            const p1 = pts[seg + 1];
            d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
            d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
          });
        }

        rafLoop(ctx, (dt) => {
          state.phase = (state.phase + dt * 0.25) % 1;
          if (state.mode === "series") {
            const on = state.bulbA && state.bulbB;
            dotsA.forEach((d) => d.setAttribute("opacity", on ? "1" : "0"));
            dotsB.forEach((d) => d.setAttribute("opacity", "0"));
            if (on) placeDots(dotsA, seriesPts, state.phase * 0.7);
          } else {
            dotsA.forEach((d) => d.setAttribute("opacity", state.bulbA ? "1" : "0"));
            dotsB.forEach((d) => d.setAttribute("opacity", state.bulbB ? "1" : "0"));
            if (state.bulbA) placeDots(dotsA, parAPts, state.phase);
            if (state.bulbB) placeDots(dotsB, parBPts, state.phase);
          }
        });

        render();
      },
    },

    // 4. 7-12 LED Polarity & Diodes
    {
      id: "diode-polarity",
      tier: "7-12",
      icon: "🔺",
      title: "LED Polarity & Diodes",
      prompt: "Align both the 1N4007 diode and LED arrows, and pick a safe resistor!",
      speech: {
        en: "Diodes act like one-way doors for electric current, and a resistor protects the LED from too much current.",
        fr: "Les diodes agissent comme des portes à sens unique, et la résistance protège la DEL contre un courant trop fort.",
        zh: "二极管就像电流的单向门，而串联电阻能限制电流，保护发光二极管不被烧坏。",
        yue: "二極管好似電流嘅單行道，串聯電阻幫手限流，保護發光二極管唔會燒壞。",
      },
      biggerIdea: {
        summary:
          "Silicon diodes conduct forward current once V > 0.7 V, and LEDs drop ~2.0 V. Without a current-limiting resistor, current spikes and damages the LED.",
        formula: "I_LED = (V_source - V_diode - V_LED) / R",
        note: "Try flipping either component to see reverse-bias blocking.",
      },
      mount(ctx) {
        const svg = ctx.svg("Diode and LED polarity circuit", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { diodeFwd: true, ledFwd: true, rOhm: 330, phase: 0 };

        ctx.shape(svg, "rect", {
          x: 24,
          y: 24,
          width: 592,
          height: 352,
          rx: 22,
          fill: "var(--surface-low)",
          stroke: "var(--line)",
          "stroke-width": 2,
        });

        ctx.shape(svg, "path", {
          d: "M 110 180 L 110 100 L 530 100 L 530 300 L 110 300 L 110 220",
          fill: "none",
          stroke: "#d97706",
          "stroke-width": 7,
          "stroke-linejoin": "round",
        });

        drawBattery(ctx, svg, 110, 200, "5.0 V");

        // 1N4007 Diode at top (x=245, y=100)
        const diodeGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        ctx.shape(diodeGroup, "rect", { x: 205, y: 65, width: 80, height: 70, rx: 12, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 2 });
        const diodeSym = ctx.shape(diodeGroup, "g", {});
        ctx.shape(diodeGroup, "text", { x: 245, y: 152, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "1N4007 (Tap to Flip)" });
        diodeGroup.addEventListener("click", () => {
          state.diodeFwd = !state.diodeFwd;
          ctx.sfx.pop();
          render();
        });

        // Series resistor at top-right (x=420, y=100)
        const resGroup = ctx.shape(svg, "g", {});
        ctx.shape(resGroup, "rect", { x: 375, y: 80, width: 90, height: 40, rx: 10, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
        const bands = [0, 1, 2].map((i) =>
          ctx.shape(resGroup, "rect", { x: 394 + i * 18, y: 82, width: 9, height: 36, fill: "#f97316" }),
        );
        const resLabel = ctx.shape(resGroup, "text", { x: 420, y: 140, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "330 Ω" });

        // LED at right side (x=530, y=200)
        const ledGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        const ledHalo = ctx.shape(ledGroup, "circle", { cx: 530, cy: 200, r: 42, fill: "#22c55e", opacity: 0 });
        ctx.shape(ledGroup, "rect", { x: 492, y: 162, width: 76, height: 76, rx: 16, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 2 });
        const ledSym = ctx.shape(ledGroup, "g", {});
        ctx.shape(ledGroup, "text", { x: 440, y: 205, "text-anchor": "end", "font-size": 12, "font-weight": 800, text: "LED (Tap Flip)" });
        ledGroup.addEventListener("click", () => {
          state.ledFwd = !state.ledFwd;
          ctx.sfx.pop();
          render();
        });

        const warnBanner = ctx.shape(svg, "text", {
          x: 320,
          y: 235,
          "text-anchor": "middle",
          "font-size": 18,
          "font-weight": 900,
          fill: "#ef4444",
          opacity: 0,
          text: "⚠️ OVER-CURRENT! Add a resistor!",
        });

        const dotsLayer = ctx.shape(svg, "g", {});
        const dots = Array.from({ length: 10 }, () =>
          ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#4ade80", stroke: "#15803d", "stroke-width": 1.2 }),
        );

        const btnFlipD = ctx.btn("Flip 1N4007", () => {
          state.diodeFwd = !state.diodeFwd;
          ctx.sfx.pop();
          render();
        });
        const btnFlipL = ctx.btn("Flip LED", () => {
          state.ledFwd = !state.ledFwd;
          ctx.sfx.pop();
          render();
        });
        const rChips = ctx.chipGroup(
          [
            { value: 330, label: "330 Ω" },
            { value: 1000, label: "1 kΩ" },
            { value: 0, label: "0 Ω (None)" },
          ],
          state.rOhm,
          (v) => {
            state.rOhm = Number(v);
            render();
          },
        );
        ctx.controls.append(btnFlipD, btnFlipL, rChips);

        let flowSpeed = 0;
        function render() {
          diodeSym.replaceChildren();
          if (state.diodeFwd) {
            ctx.shape(diodeSym, "polygon", { points: "228,84 228,116 256,100", fill: "#0284c7" });
            ctx.shape(diodeSym, "line", { x1: 258, y1: 82, x2: 258, y2: 118, stroke: "var(--ink)", "stroke-width": 4 });
          } else {
            ctx.shape(diodeSym, "polygon", { points: "262,84 262,116 234,100", fill: "#ef4444" });
            ctx.shape(diodeSym, "line", { x1: 232, y1: 82, x2: 232, y2: 118, stroke: "var(--ink)", "stroke-width": 4 });
          }

          ledSym.replaceChildren();
          const forward = state.diodeFwd && state.ledFwd;
          const overCurrent = forward && state.rOhm === 0;
          const currentMa = !forward ? 0 : state.rOhm === 0 ? 180 : ((5 - 0.7 - 2.0) / state.rOhm) * 1000;

          if (state.ledFwd) {
            ctx.shape(ledSym, "polygon", { points: "515,184 545,184 530,212", fill: overCurrent ? "#ef4444" : forward ? "#22c55e" : "#94a3b8" });
            ctx.shape(ledSym, "line", { x1: 513, y1: 214, x2: 547, y2: 214, stroke: "var(--ink)", "stroke-width": 4 });
          } else {
            ctx.shape(ledSym, "polygon", { points: "515,216 545,216 530,188", fill: "#ef4444" });
            ctx.shape(ledSym, "line", { x1: 513, y1: 186, x2: 547, y2: 186, stroke: "var(--ink)", "stroke-width": 4 });
          }

          // Resistor bands
          const palette =
            state.rOhm === 330
              ? ["#f97316", "#f97316", "#92400e"]
              : state.rOhm === 1000
                ? ["#92400e", "#111827", "#ef4444"]
                : ["#94a3b8", "#94a3b8", "#94a3b8"];
          bands.forEach((b, i) => b.setAttribute("fill", palette[i]));
          resLabel.textContent = state.rOhm === 0 ? "0 Ω (Short!)" : state.rOhm === 1000 ? "1.0 kΩ" : "330 Ω";

          ledHalo.setAttribute("fill", overCurrent ? "#ef4444" : "#22c55e");
          ledHalo.setAttribute("opacity", forward ? (state.rOhm === 1000 ? "0.28" : "0.55") : "0");
          warnBanner.setAttribute("opacity", overCurrent ? "1" : "0");
          dotsLayer.setAttribute("opacity", forward ? "1" : "0");
          flowSpeed = !forward ? 0 : state.rOhm === 0 ? 0.9 : state.rOhm === 330 ? 0.35 : 0.16;

          if (overCurrent) {
            ctx.sfx.boing();
            ctx.status("⚠️ Over-current (180 mA)! Pick 330 Ω or 1 kΩ to protect the LED.", "danger");
          } else if (forward) {
            ctx.status(`💡 Forward biased! LED shines at ${currentMa.toFixed(1)} mA.`, "good");
          } else {
            ctx.status("🚫 Reverse biased — diode blocks current flow (0.0 mA).", "warn");
          }

          addReadout(ctx, [
            ["1N4007 Bias", state.diodeFwd ? "Forward (▶|)" : "Reverse (|◀)", state.diodeFwd ? "var(--success)" : "var(--coral)"],
            ["LED Polarity", state.ledFwd ? "Forward (+ → −)" : "Reversed", state.ledFwd ? "var(--success)" : "var(--coral)"],
            ["Resistor", resLabel.textContent],
            ["LED Current", `${currentMa.toFixed(1)} mA`, overCurrent ? "var(--coral)" : undefined],
          ]);
        }

        const loopPts = [[110, 200], [110, 100], [530, 100], [530, 300], [110, 300], [110, 200]];
        rafLoop(ctx, (dt) => {
          if (flowSpeed > 0) {
            state.phase = (state.phase + dt * flowSpeed) % 1;
            dots.forEach((d, i) => {
              const t = (state.phase + i / dots.length) % 1;
              const seg = Math.floor(t * 5);
              const u = (t * 5) % 1;
              const p0 = loopPts[seg];
              const p1 = loopPts[seg + 1];
              d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
              d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
            });
          }
        });

        render();
      },
    },

    // 5. HS Ohm's Law & Voltage Divider
    {
      id: "ohms-divider",
      tier: "hs",
      icon: "📏",
      title: "Ohm's Law & Divider",
      prompt: "Tap R1 & R2 color bands and drag the oscilloscope probe to test nodes!",
      speech: {
        en: "Tap the resistor color bands to change their ohms, and move the probe to measure how the voltage splits.",
        fr: "Touche les anneaux des résistances pour changer leur valeur et déplace la sonde pour mesurer le diviseur de tension.",
        zh: "点击电阻色环改变阻值，并拖动示波器探头测量分压电路各节点的电压。",
        yue: "撳電阻色環改阻值，再拖動示波器探棒度吓分壓電路唔同節點嘅電壓。",
      },
      biggerIdea: {
        summary:
          "By Ohm's Law V = I·R, two resistors in series share the same current I = Vin / (R1 + R2), so the middle node voltage is proportional to R2.",
        formula: "I = Vin / (R1 + R2)   |   Vout = Vin · R2 / (R1 + R2)",
        note: "Color bands follow standard EIA digits: Brown(1), Black(0), Red(2), Orange(3), Yellow(4), Violet(7).",
      },
      mount(ctx) {
        const svg = ctx.svg("Voltage divider and oscilloscope probe", "0 0 640 400");
        ctx.stage.append(svg);

        const rOpts = [
          { ohm: 1000, label: "1.0 kΩ", bands: ["#92400e", "#111827", "#ef4444"] },
          { ohm: 2000, label: "2.0 kΩ", bands: ["#ef4444", "#111827", "#ef4444"] },
          { ohm: 4700, label: "4.7 kΩ", bands: ["#eab308", "#7c3aed", "#ef4444"] },
          { ohm: 10000, label: "10 kΩ", bands: ["#92400e", "#111827", "#f97316"] },
        ];
        const state = { vin: 12, r1Idx: 0, r2Idx: 1, probeNode: "Vout", px: 285, py: 200 };

        ctx.shape(svg, "rect", {
          x: 20,
          y: 20,
          width: 600,
          height: 360,
          rx: 22,
          fill: "var(--surface-low)",
          stroke: "var(--line)",
          "stroke-width": 2,
        });

        // Left circuit diagram
        ctx.shape(svg, "path", {
          d: "M 95 170 L 95 68 L 220 68 L 220 332 L 95 332 L 95 230",
          fill: "none",
          stroke: "#d97706",
          "stroke-width": 6,
          "stroke-linejoin": "round",
        });
        drawBattery(ctx, svg, 95, 200, "12.0 V");

        // R1 block (top vertical x=220, y=95..175)
        function makeResistorNode(cx, cy, key, title) {
          const g = ctx.shape(svg, "g", { style: "cursor: pointer" });
          ctx.shape(g, "rect", { x: cx - 22, y: cy - 38, width: 44, height: 76, rx: 10, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2.2 });
          const bEls = [0, 1, 2].map((i) =>
            ctx.shape(g, "rect", { x: cx - 20, y: cy - 24 + i * 18, width: 40, height: 8, fill: "#92400e" }),
          );
          const lbl = ctx.shape(g, "text", { x: cx - 34, y: cy + 5, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, text: title });
          g.addEventListener("click", () => {
            state[key] = (state[key] + 1) % rOpts.length;
            ctx.sfx.pop();
            update();
          });
          return { bEls, lbl };
        }
        const r1UI = makeResistorNode(220, 134, "r1Idx", "R1");
        const r2UI = makeResistorNode(220, 266, "r2Idx", "R2");

        // Probe test pads
        const nodes = [
          { id: "Vin", x: 220, y: 68, color: "#ef4444" },
          { id: "Vout", x: 220, y: 200, color: "#0ea5e9" },
          { id: "GND", x: 220, y: 332, color: "#16a34a" },
        ];
        nodes.forEach((n) => {
          ctx.shape(svg, "circle", { cx: n.x, cy: n.y, r: 9, fill: n.color, stroke: "#ffffff", "stroke-width": 2.5 });
          ctx.shape(svg, "text", { x: n.x + 16, y: n.y + 4, "font-size": 12, "font-weight": 800, fill: n.color, text: n.id });
        });

        // Mini oscilloscope panel on right
        ctx.shape(svg, "rect", { x: 355, y: 55, width: 240, height: 290, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: 375, y: 84, "font-size": 13, "font-weight": 800, fill: "#94a3b8", text: "OSCILLOSCOPE PROBE" });
        for (let gy = 115; gy <= 305; gy += 38) {
          ctx.shape(svg, "line", { x1: 375, y1: gy, x2: 575, y2: gy, stroke: "#1e293b", "stroke-width": 1.2 });
        }
        const scopeLine = ctx.shape(svg, "line", { x1: 375, y1: 200, x2: 575, y2: 200, stroke: "#38bdf8", "stroke-width": 4 });
        const scopeVolts = ctx.shape(svg, "text", { x: 475, y: 112, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "#38bdf8", text: "8.00 V" });
        const scopeNodeTxt = ctx.shape(svg, "text", { x: 475, y: 330, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#cbd5e1", text: "Node: Vout" });

        // Draggable probe wire & handle
        const probeWire = ctx.shape(svg, "path", { d: "M 355 200 L 285 200", fill: "none", stroke: "#38bdf8", "stroke-width": 3, "stroke-dasharray": "5 4" });
        const probeHandle = ctx.handle(svg, state.px, state.py, {
          color: "#0ea5e9",
          r: 13,
          hitR: 26,
          label: "📍",
          pulse: true,
          onDrag: {
            onMove(px, py) {
              state.px = clamp(px, 195, 345);
              state.py = clamp(py, 52, 348);
              let best = nodes[0];
              let bestD = Infinity;
              for (const n of nodes) {
                const d = Math.hypot(state.px - n.x, state.py - n.y);
                if (d < bestD) {
                  bestD = d;
                  best = n;
                }
              }
              state.probeNode = best.id;
              update();
            },
            onEnd() {
              const target = nodes.find((n) => n.id === state.probeNode) || nodes[1];
              state.px = target.x + 28;
              state.py = target.y;
              ctx.sfx.pop();
              update();
            },
          },
        });

        function moveHandle(g, x, y) {
          g.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", x);
            c.setAttribute("cy", y);
          });
          const t = g.querySelector("text");
          if (t) {
            t.setAttribute("x", x);
            t.setAttribute("y", y + 5);
          }
        }

        ctx.controls.append(
          ctx.btn("Cycle R1", () => {
            state.r1Idx = (state.r1Idx + 1) % rOpts.length;
            ctx.sfx.pop();
            update();
          }),
          ctx.btn("Cycle R2", () => {
            state.r2Idx = (state.r2Idx + 1) % rOpts.length;
            ctx.sfx.pop();
            update();
          }),
          ctx.btn("Equal R1 = R2", () => {
            state.r1Idx = 0;
            state.r2Idx = 0;
            ctx.sfx.chime();
            update();
          }, { primary: true }),
        );

        function update() {
          const r1 = rOpts[state.r1Idx];
          const r2 = rOpts[state.r2Idx];
          r1.bands.forEach((c, i) => r1UI.bEls[i].setAttribute("fill", c));
          r2.bands.forEach((c, i) => r2UI.bEls[i].setAttribute("fill", c));
          r1UI.lbl.textContent = "R1 " + r1.label;
          r2UI.lbl.textContent = "R2 " + r2.label;

          const currentMa = (state.vin / (r1.ohm + r2.ohm)) * 1000;
          const vout = state.vin * (r2.ohm / (r1.ohm + r2.ohm));
          const vProbe = state.probeNode === "Vin" ? state.vin : state.probeNode === "GND" ? 0 : vout;

          moveHandle(probeHandle, state.px, state.py);
          probeWire.setAttribute("d", `M 355 200 Q ${(355 + state.px) / 2} ${state.py}, ${state.px} ${state.py}`);

          const scopeY = 305 - (vProbe / 12) * 190;
          scopeLine.setAttribute("y1", scopeY.toFixed(1));
          scopeLine.setAttribute("y2", scopeY.toFixed(1));
          scopeVolts.textContent = vProbe.toFixed(2) + " V";
          scopeNodeTxt.textContent = `Probing ${state.probeNode} (${((vProbe / state.vin) * 100).toFixed(0)}% of Vin)`;

          ctx.status(`Probe @ ${state.probeNode}: ${vProbe.toFixed(2)} V · Divider I = ${currentMa.toFixed(2)} mA`, "good");
          addReadout(ctx, [
            ["R1 / R2", `${r1.label} / ${r2.label}`],
            ["Series Current", currentMa.toFixed(2) + " mA"],
            ["Vout (Middle)", vout.toFixed(2) + " V", "var(--sky)"],
            ["Probed Node", `${state.probeNode} = ${vProbe.toFixed(2)} V`],
          ]);
        }

        update();
      },
    },

    // 6. HS RC Charging & Time Constant
    {
      id: "rc-transient",
      tier: "hs",
      icon: "⏱️",
      title: "RC Charging & Tau",
      prompt: "Flip Charge/Discharge and adjust R & C to watch the τ = RC curve!",
      speech: {
        en: "Capacitors store electric energy on metal plates, charging along an exponential curve set by R times C.",
        fr: "Les condensateurs stockent l'énergie entre deux plaques et se chargent selon la constante de temps R fois C.",
        zh: "电容器把电荷储存在金属极板上，充放电快慢由时间常数 R 乘 C 决定。",
        yue: "電容器喺金屬極板儲起電荷，充電快慢由時間常數 R 乘 C 決定。",
      },
      biggerIdea: {
        summary:
          "During charging, capacitor voltage climbs exponentially toward V0, reaching 63.2% of V0 after one time constant τ = R·C.",
        formula: "τ = R·C   |   Charge: V(t) = V0(1 − e^(−t/τ))   |   Discharge: V(t) = V0·e^(−t/τ)",
        note: "Larger capacitance or larger resistance slows down how fast the voltage settles.",
      },
      mount(ctx) {
        const svg = ctx.svg("RC transient charging curve", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { charging: true, rK: 4.7, cUf: 470, t: 0, vc: 0 };
        const V0 = 5.0;

        ctx.shape(svg, "rect", {
          x: 20,
          y: 20,
          width: 600,
          height: 360,
          rx: 22,
          fill: "var(--surface-low)",
          stroke: "var(--line)",
          "stroke-width": 2,
        });

        // Left circuit panel
        ctx.shape(svg, "path", {
          d: "M 70 155 L 70 85 L 250 85 L 250 315 L 70 315 L 70 215",
          fill: "none",
          stroke: "#d97706",
          "stroke-width": 5,
        });
        drawBattery(ctx, svg, 70, 185, "5 V");

        // Resistor box (clickable)
        const rGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        ctx.shape(rGroup, "rect", { x: 132, y: 70, width: 64, height: 30, rx: 8, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
        const rTxt = ctx.shape(rGroup, "text", { x: 164, y: 90, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: "4.7k" });
        ctx.shape(rGroup, "rect", { x: 124, y: 58, width: 80, height: 52, fill: "transparent" });

        // Capacitor plates at x=250, y=200 (clickable)
        const cGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        ctx.shape(cGroup, "rect", { x: 215, y: 170, width: 70, height: 60, fill: "var(--surface-low)" });
        const plateTop = ctx.shape(cGroup, "rect", { x: 216, y: 184, width: 68, height: 7, rx: 3, fill: "#0284c7" });
        const plateBot = ctx.shape(cGroup, "rect", { x: 216, y: 209, width: 68, height: 7, rx: 3, fill: "#0284c7" });
        const capGlow = ctx.shape(cGroup, "rect", { x: 220, y: 192, width: 60, height: 16, fill: "#38bdf8", opacity: 0 });
        const cTxt = ctx.shape(cGroup, "text", { x: 250, y: 244, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "470 µF" });
        ctx.shape(cGroup, "rect", { x: 200, y: 164, width: 100, height: 92, fill: "transparent" });

        // Graph on right (x=315..595, y=70..320)
        const gx0 = 330, gx1 = 595, gy0 = 75, gy1 = 310;
        ctx.shape(svg, "rect", { x: 305, y: 48, width: 300, height: 304, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 462, y: 336, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)", text: "Time t (0 to 12 s)" });
        ctx.shape(svg, "text", { x: 324, y: 80, "text-anchor": "end", "font-size": 11, "font-weight": 700, text: "5V" });
        ctx.shape(svg, "text", { x: 324, y: 312, "text-anchor": "end", "font-size": 11, "font-weight": 700, text: "0V" });

        const tauLine = ctx.shape(svg, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "#7c3aed", "stroke-width": 2, "stroke-dasharray": "5 5" });
        const tauLbl = ctx.shape(svg, "text", { x: gx0, y: 66, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--violet)", text: "τ" });
        const curvePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#0ea5e9", "stroke-width": 3.5, "stroke-linecap": "round" });
        const dot = ctx.shape(svg, "circle", { cx: gx0, cy: gy1, r: 7, fill: "#f59e0b", stroke: "#ffffff", "stroke-width": 2 });

        const btnMode = ctx.btn("Mode: Charging", () => {
          state.charging = !state.charging;
          state.t = 0;
          ctx.sfx.pop();
          drawCurve();
        }, { primary: true });

        const rChips = ctx.chipGroup(
          [
            { value: 1, label: "R 1k" },
            { value: 4.7, label: "R 4.7k" },
            { value: 10, label: "R 10k" },
          ],
          state.rK,
          (v) => {
            state.rK = Number(v);
            state.t = 0;
            state.vc = state.charging ? 0 : V0;
            drawCurve();
          },
        );
        const cChips = ctx.chipGroup(
          [
            { value: 100, label: "100µF" },
            { value: 470, label: "470µF" },
            { value: 1000, label: "1000µF" },
          ],
          state.cUf,
          (v) => {
            state.cUf = Number(v);
            state.t = 0;
            state.vc = state.charging ? 0 : V0;
            drawCurve();
          },
        );
        ctx.controls.append(btnMode, rChips, cChips);

        const rValues = [1, 4.7, 10];
        const cValues = [100, 470, 1000];
        rGroup.addEventListener("click", () => {
          state.rK = rValues[(rValues.indexOf(state.rK) + 1) % rValues.length];
          rChips.setValue(state.rK);
          state.t = 0;
          state.vc = state.charging ? 0 : V0;
          ctx.sfx.pop();
          drawCurve();
        });
        cGroup.addEventListener("click", () => {
          state.cUf = cValues[(cValues.indexOf(state.cUf) + 1) % cValues.length];
          cChips.setValue(state.cUf);
          state.t = 0;
          state.vc = state.charging ? 0 : V0;
          ctx.sfx.pop();
          drawCurve();
        });

        function drawCurve() {
          const tau = (state.rK * 1000) * (state.cUf * 1e-6);
          const tMax = 12;
          const plateW = state.cUf === 100 ? 44 : state.cUf === 470 ? 64 : 84;
          plateTop.setAttribute("x", String(250 - plateW / 2));
          plateTop.setAttribute("width", String(plateW));
          plateBot.setAttribute("x", String(250 - plateW / 2));
          plateBot.setAttribute("width", String(plateW));
          rTxt.textContent = state.rK + "kΩ";
          cTxt.textContent = state.cUf + " µF";
          btnMode.textContent = state.charging ? "Switch: Discharge" : "Switch: Charge";

          const tauX = gx0 + clamp(tau / tMax, 0, 1) * (gx1 - gx0);
          tauLine.setAttribute("x1", tauX.toFixed(1));
          tauLine.setAttribute("x2", tauX.toFixed(1));
          tauLbl.setAttribute("x", tauX.toFixed(1));
          tauLbl.textContent = `τ=${tau.toFixed(2)}s`;

          let d = "";
          for (let i = 0; i <= 60; i++) {
            const t = (i / 60) * tMax;
            const v = state.charging ? V0 * (1 - Math.exp(-t / tau)) : V0 * Math.exp(-t / tau);
            const x = gx0 + (t / tMax) * (gx1 - gx0);
            const y = gy1 - (v / V0) * (gy1 - gy0);
            d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          curvePath.setAttribute("d", d);
        }

        rafLoop(ctx, (dt) => {
          const tau = (state.rK * 1000) * (state.cUf * 1e-6);
          state.t = Math.min(12, state.t + dt);
          const target = state.charging ? V0 : 0;
          state.vc += (target - state.vc) * (1 - Math.exp(-dt / tau));

          const x = gx0 + (state.t / 12) * (gx1 - gx0);
          const y = gy1 - (state.vc / V0) * (gy1 - gy0);
          dot.setAttribute("cx", x.toFixed(1));
          dot.setAttribute("cy", y.toFixed(1));
          capGlow.setAttribute("opacity", (state.vc / V0 * 0.65).toFixed(2));

          const iMa = Math.abs((target - state.vc) / (state.rK * 1000)) * 1000;
          ctx.status(
            `${state.charging ? "Charging" : "Discharging"} · Vc = ${state.vc.toFixed(2)} V · τ = ${tau.toFixed(2)} s`,
            "good",
          );
          addReadout(ctx, [
            ["Time Constant τ", tau.toFixed(2) + " s"],
            ["Capacitor Voltage", state.vc.toFixed(2) + " V", "var(--sky)"],
            ["Instant Current", iMa.toFixed(2) + " mA"],
            ["Stored Energy", (0.5 * (state.cUf * 1e-6) * state.vc * state.vc * 1000).toFixed(2) + " mJ"],
          ]);
        });

        drawCurve();
      },
    },

    // 7. UG Transistor & Relay Logic Gates
    {
      id: "transistor-gates",
      tier: "ug",
      icon: "🖥️",
      title: "Transistor Logic Gates",
      prompt: "Toggle inputs A and B to steer current through the NPN/MOSFET gate!",
      speech: {
        en: "Transistors act as tiny voltage-controlled switches that build NOT, NAND, and NOR logic gates.",
        fr: "Les transistors sont de minuscules interrupteurs qui forment les portes logiques NON, NON-ET et NON-OU.",
        zh: "晶体管就像受电压控制的微型开关，可以搭出非门、与非门和或非门逻辑电路。",
        yue: "晶體管就好似受電壓控制嘅微型開關，可以砌出非門、與非門同或非門邏輯電路。",
      },
      biggerIdea: {
        summary:
          "Pull-up resistors hold Y HIGH (+5 V) until active transistor switches pull Y down to GND (0 V). Series transistors form NAND; parallel transistors form NOR.",
        formula: "NOT: Y = ¬A  |  NAND: Y = ¬(A·B)  |  NOR: Y = ¬(A+B)",
        note: "Every modern CPU combines billions of CMOS transistor gates.",
      },
      mount(ctx) {
        const svg = ctx.svg("Transistor logic gate schematic", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { gate: "NAND", a: 1, b: 0 };

        ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });
        const schemLayer = ctx.shape(svg, "g", {});
        const tableLayer = ctx.shape(svg, "g", {});

        const gateChips = ctx.chipGroup(["NOT", "NAND", "NOR"], state.gate, (v) => {
          state.gate = v;
          render();
        });
        const btnA = ctx.btn("Input A = 1", () => {
          state.a = state.a ? 0 : 1;
          ctx.sfx.pop();
          render();
        });
        const btnB = ctx.btn("Input B = 0", () => {
          state.b = state.b ? 0 : 1;
          ctx.sfx.pop();
          render();
        });
        ctx.controls.append(gateChips, btnA, btnB);

        function evalGate(g, a, b) {
          if (g === "NOT") return a ? 0 : 1;
          if (g === "NAND") return a && b ? 0 : 1;
          return a || b ? 0 : 1;
        }

        function drawSwitchPad(x, y, label, val, onToggle) {
          const g = ctx.shape(schemLayer, "g", { style: "cursor: pointer" });
          ctx.shape(g, "rect", {
            x: x - 44,
            y: y - 22,
            width: 88,
            height: 44,
            rx: 12,
            fill: val ? "#dcfce7" : "var(--surface)",
            stroke: val ? "#16a34a" : "var(--line-strong)",
            "stroke-width": 2.5,
          });
          ctx.shape(g, "text", {
            x,
            y: y + 5,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 900,
            fill: val ? "#14532d" : "var(--ink)",
            text: `${label} = ${val}`,
          });
          g.addEventListener("click", onToggle);
        }

        function drawNPN(cx, cy, name, active) {
          ctx.shape(schemLayer, "circle", {
            cx,
            cy,
            r: 22,
            fill: active ? "rgba(56, 189, 248, 0.25)" : "var(--surface)",
            stroke: active ? "#0ea5e9" : "var(--ink)",
            "stroke-width": 2.5,
          });
          ctx.shape(schemLayer, "line", { x1: cx - 8, y1: cy - 11, x2: cx - 8, y2: cy + 11, stroke: "var(--ink)", "stroke-width": 3 });
          ctx.shape(schemLayer, "line", { x1: cx - 8, y1: cy - 5, x2: cx + 10, y2: cy - 16, stroke: active ? "#0ea5e9" : "var(--ink)", "stroke-width": 2.5 });
          ctx.shape(schemLayer, "line", { x1: cx - 8, y1: cy + 5, x2: cx + 10, y2: cy + 16, stroke: active ? "#0ea5e9" : "var(--ink)", "stroke-width": 2.5 });
          ctx.shape(schemLayer, "text", { x: cx + 28, y: cy + 4, "font-size": 12, "font-weight": 800, text: name + (active ? " ON" : " OFF") });
        }

        function render() {
          schemLayer.replaceChildren();
          tableLayer.replaceChildren();
          const yOut = evalGate(state.gate, state.a, state.b);
          btnA.textContent = `Input A = ${state.a}`;
          btnB.textContent = `Input B = ${state.b}`;
          btnB.disabled = state.gate === "NOT";

          // Supply rail +5V and pull-up resistor
          ctx.shape(schemLayer, "text", { x: 245, y: 54, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ef4444", text: "+5 V (Vcc)" });
          ctx.shape(schemLayer, "line", { x1: 245, y1: 62, x2: 245, y2: 140, stroke: yOut ? "#16a34a" : "#ef4444", "stroke-width": 5 });
          ctx.shape(schemLayer, "rect", { x: 233, y: 76, width: 24, height: 38, rx: 6, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
          ctx.shape(schemLayer, "text", { x: 215, y: 100, "text-anchor": "end", "font-size": 11, "font-weight": 800, text: "Rc 1k" });

          // Output node Y
          ctx.shape(schemLayer, "line", { x1: 245, y1: 132, x2: 355, y2: 132, stroke: yOut ? "#16a34a" : "var(--muted)", "stroke-width": 5 });
          ctx.shape(schemLayer, "circle", { cx: 365, cy: 132, r: 18, fill: yOut ? "#22c55e" : "#334155", stroke: "var(--ink)", "stroke-width": 2.5 });
          ctx.shape(schemLayer, "text", { x: 365, y: 137, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ffffff", text: `Y=${yOut}` });

          // Ground symbol
          ctx.shape(schemLayer, "line", { x1: 225, y1: 332, x2: 265, y2: 332, stroke: "var(--ink)", "stroke-width": 4 });
          ctx.shape(schemLayer, "text", { x: 245, y: 352, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "GND (0 V)" });

          drawSwitchPad(85, 200, "A", state.a, () => {
            state.a = state.a ? 0 : 1;
            ctx.sfx.pop();
            render();
          });
          if (state.gate !== "NOT") {
            drawSwitchPad(85, 280, "B", state.b, () => {
              state.b = state.b ? 0 : 1;
              ctx.sfx.pop();
              render();
            });
          }

          if (state.gate === "NOT") {
            ctx.shape(schemLayer, "line", { x1: 245, y1: 140, x2: 245, y2: 332, stroke: state.a ? "#0ea5e9" : "var(--line-strong)", "stroke-width": 5 });
            ctx.shape(schemLayer, "line", { x1: 129, y1: 200, x2: 223, y2: 200, stroke: state.a ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
            drawNPN(245, 200, "Q1", Boolean(state.a));
          } else if (state.gate === "NAND") {
            const pathOn = state.a && state.b;
            ctx.shape(schemLayer, "line", { x1: 245, y1: 140, x2: 245, y2: 332, stroke: pathOn ? "#0ea5e9" : "var(--line-strong)", "stroke-width": 5 });
            ctx.shape(schemLayer, "line", { x1: 129, y1: 200, x2: 223, y2: 200, stroke: state.a ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
            ctx.shape(schemLayer, "line", { x1: 129, y1: 280, x2: 223, y2: 280, stroke: state.b ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
            drawNPN(245, 200, "Q1", Boolean(state.a));
            drawNPN(245, 280, "Q2", Boolean(state.b));
          } else {
            // NOR: parallel Q1 (x=215) and Q2 (x=305)
            ctx.shape(schemLayer, "path", { d: "M 215 140 L 305 140 L 305 316 L 215 316 Z", fill: "none", stroke: "var(--line-strong)", "stroke-width": 4 });
            ctx.shape(schemLayer, "line", { x1: 245, y1: 140, x2: 245, y2: 140, stroke: "var(--ink)" });
            ctx.shape(schemLayer, "line", { x1: 245, y1: 316, x2: 245, y2: 332, stroke: "var(--ink)", "stroke-width": 5 });
            ctx.shape(schemLayer, "line", { x1: 129, y1: 200, x2: 193, y2: 200, stroke: state.a ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
            ctx.shape(schemLayer, "line", { x1: 129, y1: 280, x2: 283, y2: 280, stroke: state.b ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
            drawNPN(215, 200, "Q1", Boolean(state.a));
            drawNPN(305, 280, "Q2", Boolean(state.b));
          }

          // Truth table on right
          ctx.shape(tableLayer, "rect", { x: 425, y: 60, width: 175, height: 245, rx: 14, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
          ctx.shape(tableLayer, "text", { x: 512, y: 88, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: state.gate + " Truth Table" });
          const rows =
            state.gate === "NOT"
              ? [[0], [1]]
              : [[0, 0], [0, 1], [1, 0], [1, 1]];
          rows.forEach((r, idx) => {
            const ry = 122 + idx * 42;
            const activeRow = state.gate === "NOT" ? r[0] === state.a : r[0] === state.a && r[1] === state.b;
            if (activeRow) {
              ctx.shape(tableLayer, "rect", { x: 435, y: ry - 20, width: 155, height: 32, rx: 8, fill: "var(--soft)", stroke: "var(--accent)", "stroke-width": 2 });
            }
            const out = state.gate === "NOT" ? evalGate("NOT", r[0], 0) : evalGate(state.gate, r[0], r[1]);
            const txt = state.gate === "NOT" ? `A=${r[0]}   →   Y=${out}` : `A=${r[0]}  B=${r[1]}  →  Y=${out}`;
            ctx.shape(tableLayer, "text", { x: 512, y: ry, "text-anchor": "middle", "font-size": 13, "font-weight": activeRow ? 900 : 700, text: txt });
          });

          ctx.status(`${state.gate} Gate Output: Y = ${yOut} (${yOut ? "+5 V HIGH" : "0 V Pulled Down"})`, yOut ? "good" : "warn");
          addReadout(ctx, [
            ["Gate Type", state.gate],
            ["Inputs", state.gate === "NOT" ? `A = ${state.a}` : `A=${state.a}, B=${state.b}`],
            ["Output Y", yOut ? "1 (+5.0 V)" : "0 (0.1 V)", yOut ? "var(--success)" : "var(--sky)"],
            ["Active Pull-Down", yOut ? "Blocked" : "Conducting to GND"],
          ]);
        }

        render();
      },
    },

    // 8. UG Wheatstone Bridge & Nodal KCL
    {
      id: "wheatstone-bridge",
      tier: "ug",
      icon: "⚖️",
      title: "Wheatstone Bridge",
      prompt: "Tap the bridge resistor arms until R1·R4 = R2·R3 and the meter reads 0.00 mA!",
      speech: {
        en: "Balance the four resistor arms so both middle nodes sit at the same voltage and zero current crosses the meter.",
        fr: "Équilibre les quatre résistances du pont pour annuler le courant dans le galvanomètre.",
        zh: "调节电桥四条臂的电阻，使 R1·R4 等于 R2·R3，中间检流计指针归零。",
        yue: "調節電橋四條臂嘅電阻，令 R1·R4 等於 R2·R3，中間電流錶就會指返正零。",
      },
      biggerIdea: {
        summary:
          "A Wheatstone bridge measures unknown resistance with extreme precision by detecting when Va − Vb = 0. Strain gauges use this exact bridge.",
        formula: "Va = V·R3/(R1+R3)   |   Vb = V·R4/(R2+R4)   |   Balanced: R1·R4 = R2·R3",
        note: "When balanced, zero current flows through the center galvanometer (Ig = 0).",
      },
      mount(ctx) {
        const svg = ctx.svg("Wheatstone bridge circuit", "0 0 640 400");
        ctx.stage.append(svg);

        const rChoices = [100, 150, 200, 300, 400, 600];
        const state = { r1: 100, r2: 200, r3: 150, r4: 200 };
        const Vs = 10.0;
        const Rg = 50;

        ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Diamond wires: Top(320,56), Left(150,200), Right(490,200), Bottom(320,344)
        ctx.shape(svg, "polygon", { points: "320,56 490,200 320,344 150,200", fill: "none", stroke: "#d97706", "stroke-width": 6, "stroke-linejoin": "round" });
        ctx.shape(svg, "line", { x1: 150, y1: 200, x2: 490, y2: 200, stroke: "#0284c7", "stroke-width": 4.5 });
        ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ef4444", text: "+10.0 V Top" });
        ctx.shape(svg, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--muted)", text: "0.0 V (GND)" });

        // Center galvanometer
        const meterCircle = ctx.shape(svg, "circle", { cx: 320, cy: 200, r: 44, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 3 });
        ctx.shape(svg, "path", { d: "M 290 198 A 30 30 0 0 1 350 198", fill: "none", stroke: "var(--line-strong)", "stroke-width": 4 });
        ctx.shape(svg, "line", { x1: 320, y1: 164, x2: 320, y2: 174, stroke: "#16a34a", "stroke-width": 3 });
        const needle = ctx.shape(svg, "line", { x1: 320, y1: 215, x2: 320, y2: 172, stroke: "#ef4444", "stroke-width": 3.5, "stroke-linecap": "round" });
        ctx.shape(svg, "circle", { cx: 320, cy: 215, r: 5, fill: "var(--ink)" });
        const meterTxt = ctx.shape(svg, "text", { x: 320, y: 234, "text-anchor": "middle", "font-size": 11, "font-weight": 800, text: "0.00 mA" });

        function makeArm(cx, cy, key, label) {
          const g = ctx.shape(svg, "g", { style: "cursor: pointer" });
          ctx.shape(g, "rect", { x: cx - 44, y: cy - 22, width: 88, height: 44, rx: 12, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2.5 });
          const txt = ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#78350f", text: "" });
          g.addEventListener("click", () => {
            const idx = rChoices.indexOf(state[key]);
            state[key] = rChoices[(idx + 1) % rChoices.length];
            ctx.sfx.pop();
            update();
          });
          return txt;
        }
        const tR1 = makeArm(225, 122, "r1", "R1");
        const tR2 = makeArm(415, 122, "r2", "R2");
        const tR3 = makeArm(225, 278, "r3", "R3");
        const tR4 = makeArm(415, 278, "r4", "R4");

        ctx.controls.append(
          ctx.btn("Step R4 (+)", () => {
            const idx = rChoices.indexOf(state.r4);
            state.r4 = rChoices[(idx + 1) % rChoices.length];
            ctx.sfx.pop();
            update();
          }),
          ctx.btn("Balance Bridge", () => {
            state.r4 = (state.r2 * state.r3) / state.r1;
            ctx.sfx.win();
            update();
          }, { primary: true }),
          ctx.btn("Unbalance", () => {
            state.r1 = 100;
            state.r2 = 200;
            state.r3 = 150;
            state.r4 = 200;
            ctx.sfx.pop();
            update();
          }),
        );

        let wasBalanced = false;
        function update() {
          tR1.textContent = `R1: ${state.r1}Ω`;
          tR2.textContent = `R2: ${state.r2}Ω`;
          tR3.textContent = `R3: ${state.r3}Ω`;
          tR4.textContent = `R4: ${Math.round(state.r4)}Ω`;

          // Exact 2-node KCL for Va (left) and Vb (right):
          // (Va - Vs)/R1 + Va/R3 + (Va - Vb)/Rg = 0
          // (Vb - Vs)/R2 + Vb/R4 + (Vb - Va)/Rg = 0
          const G1 = 1 / state.r1, G2 = 1 / state.r2, G3 = 1 / state.r3, G4 = 1 / state.r4, Gg = 1 / Rg;
          const sol = solveLinear(
            [
              [G1 + G3 + Gg, -Gg],
              [-Gg, G2 + G4 + Gg],
            ],
            [Vs * G1, Vs * G2],
          );
          const va = sol[0];
          const vb = sol[1];
          const igMa = ((va - vb) / Rg) * 1000;
          const balanced = Math.abs(igMa) < 0.05;

          const angle = clamp(igMa * 3.5, -48, 48);
          const rad = ((angle - 90) * Math.PI) / 180;
          needle.setAttribute("x2", (320 + Math.cos(rad) * 42).toFixed(1));
          needle.setAttribute("y2", (215 + Math.sin(rad) * 42).toFixed(1));
          needle.setAttribute("stroke", balanced ? "#16a34a" : "#ef4444");
          meterCircle.setAttribute("stroke", balanced ? "#16a34a" : "var(--ink)");
          meterTxt.textContent = igMa.toFixed(2) + " mA";

          if (balanced && !wasBalanced) ctx.sfx.win();
          wasBalanced = balanced;

          ctx.status(
            balanced
              ? "⚖️ Bridge Balanced! Va = Vb and Ig = 0.00 mA!"
              : `Bridge unbalanced (Ig = ${igMa.toFixed(2)} mA) — tap arms so R1·R4 = R2·R3.`,
            balanced ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Va / Vb", `${va.toFixed(2)} V / ${vb.toFixed(2)} V`],
            ["Galvanometer Ig", igMa.toFixed(2) + " mA", balanced ? "var(--success)" : "var(--coral)"],
            ["R1·R4 vs R2·R3", `${Math.round(state.r1 * state.r4)} vs ${Math.round(state.r2 * state.r3)}`],
            ["State", balanced ? "NULL BALANCED ✓" : "Off-Balance"],
          ]);
        }

        update();
      },
    },

    // 9. MS RLC Resonance & AC Phasors
    {
      id: "rlc-resonance",
      tier: "ms",
      icon: "🌀",
      title: "RLC Resonance & Phasors",
      prompt: "Drag the frequency marker on the Bode plot to cancel L and C reactances!",
      speech: {
        en: "Drag the frequency marker to the resonant dip where inductive and capacitive phasors cancel completely.",
        fr: "Fais glisser le marqueur de fréquence vers la résonance où les phaseurs d'inductance et de capacité s'annulent.",
        zh: "拖动频率标记到谐振谷点，电感与电容的相量刚好大小相等、方向相反并相互抵消。",
        yue: "拖動頻率標記去到諧振谷點，電感同電容嘅相量啱啱好互相抵消。",
      },
      biggerIdea: {
        summary:
          "In a series RLC circuit driven at ω = 2πf, inductive reactance +jωL opposes capacitive reactance −j/(ωC). At resonance f0 = 1/(2π√LC), impedance reaches its pure-resistance minimum R.",
        formula: "Z(ω) = R + j(ωL − 1/(ωC))   |   f0 = 1 / (2π√(LC))",
        note: "Lower series R produces a narrower, higher-Q resonant notch.",
      },
      mount(ctx) {
        const svg = ctx.svg("RLC Bode impedance and AC phasor diagram", "0 0 640 400");
        ctx.stage.append(svg);

        // L = 10 mH, C = 10 uF => f0 = 1/(2*pi*sqrt(1e-7)) = 503.3 Hz
        const L = 0.01;
        const C = 10e-6;
        const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
        const state = { f: 280, R: 20, angle: 0 };

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Left: Bode |Z(f)| plot (100 Hz .. 2500 Hz log scale)
        const px0 = 58, px1 = 365, py0 = 60, py1 = 325;
        ctx.shape(svg, "rect", { x: 34, y: 40, width: 350, height: 316, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 208, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Series RLC Impedance |Z(f)|" });
        ctx.shape(svg, "line", { x1: px0, y1: py1, x2: px1, y2: py1, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: px0, y1: py0, x2: px0, y2: py1, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 210, y: 345, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)", text: "Frequency (100 Hz – 2.5 kHz, log)" });

        const fMin = 100, fMax = 2500;
        const fToX = (f) => px0 + (Math.log10(f / fMin) / Math.log10(fMax / fMin)) * (px1 - px0);
        const xToF = (x) => fMin * Math.pow(fMax / fMin, clamp((x - px0) / (px1 - px0), 0, 1));

        // f0 guide
        const x0 = fToX(f0);
        ctx.shape(svg, "line", { x1: x0, y1: 72, x2: x0, y2: py1, stroke: "#16a34a", "stroke-width": 2, "stroke-dasharray": "5 5" });
        ctx.shape(svg, "text", { x: x0, y: 84, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#16a34a", text: `f0=${f0.toFixed(0)}Hz` });

        const zPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#0ea5e9", "stroke-width": 3.5 });

        // Right: Phasor Diagram (cx=500, cy=200)
        const pcx = 500, pcy = 205;
        ctx.shape(svg, "rect", { x: 400, y: 40, width: 204, height: 316, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: pcx, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "AC Phasors (V_R, V_L, V_C)" });
        ctx.shape(svg, "circle", { cx: pcx, cy: pcy, r: 82, fill: "none", stroke: "var(--line)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
        ctx.shape(svg, "line", { x1: pcx - 86, y1: pcy, x2: pcx + 86, y2: pcy, stroke: "var(--line)", "stroke-width": 1.5 });
        ctx.shape(svg, "line", { x1: pcx, y1: pcy - 92, x2: pcx, y2: pcy + 92, stroke: "var(--line)", "stroke-width": 1.5 });

        const vecR = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx + 50, y2: pcy, stroke: "#16a34a", "stroke-width": 4, "stroke-linecap": "round" });
        const vecL = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx, y2: pcy - 50, stroke: "#ef4444", "stroke-width": 4, "stroke-linecap": "round" });
        const vecC = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx, y2: pcy + 50, stroke: "#0ea5e9", "stroke-width": 4, "stroke-linecap": "round" });
        const vecZ = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx + 50, y2: pcy, stroke: "#7c3aed", "stroke-width": 4.5, "stroke-linecap": "round" });
        ctx.shape(svg, "text", { x: pcx, y: 330, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--muted)", text: "Green: R · Red: jωL · Blue: −j/ωC" });

        function calcZ(f) {
          const w = 2 * Math.PI * f;
          const xl = w * L;
          const xc = 1 / (w * C);
          const xNet = xl - xc;
          const zMag = Math.hypot(state.R, xNet);
          const phaseDeg = (Math.atan2(xNet, state.R) * 180) / Math.PI;
          return { xl, xc, xNet, zMag, phaseDeg };
        }

        function zToY(z) {
          return py1 - clamp(z / 180, 0, 1) * (py1 - 92);
        }

        const fHandle = ctx.handle(svg, fToX(state.f), zToY(calcZ(state.f).zMag), {
          color: "#7c3aed",
          r: 12,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(px) {
              state.f = xToF(px);
              render();
            },
          },
        });

        const rChips = ctx.chipGroup(
          [
            { value: 10, label: "R = 10 Ω" },
            { value: 20, label: "R = 20 Ω" },
            { value: 60, label: "R = 60 Ω" },
          ],
          state.R,
          (v) => {
            state.R = Number(v);
            render();
          },
        );
        const snapBtn = ctx.btn("Snap to f0", () => {
          state.f = f0;
          ctx.sfx.win();
          render();
        }, { primary: true });
        ctx.controls.append(rChips, snapBtn);

        function render() {
          let d = "";
          for (let i = 0; i <= 80; i++) {
            const f = fMin * Math.pow(fMax / fMin, i / 80);
            const x = fToX(f);
            const y = zToY(calcZ(f).zMag);
            d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          zPath.setAttribute("d", d);

          const res = calcZ(state.f);
          const hx = fToX(state.f);
          const hy = zToY(res.zMag);
          fHandle.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", hx.toFixed(1));
            c.setAttribute("cy", hy.toFixed(1));
          });

          const nearRes = Math.abs(res.phaseDeg) < 3.5;
          ctx.status(
            nearRes
              ? `🌀 Resonance! f ≈ ${f0.toFixed(0)} Hz · X_L cancels X_C (Phase 0°)!`
              : `f = ${state.f.toFixed(0)} Hz · |Z| = ${res.zMag.toFixed(1)} Ω · Phase ${res.phaseDeg.toFixed(1)}°`,
            nearRes ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Frequency f", `${state.f.toFixed(0)} Hz (f0 = ${f0.toFixed(0)} Hz)`],
            ["XL / XC", `${res.xl.toFixed(1)} Ω / ${res.xc.toFixed(1)} Ω`],
            ["Impedance |Z|", res.zMag.toFixed(1) + " Ω", nearRes ? "var(--success)" : undefined],
            ["Phase Angle", res.phaseDeg.toFixed(1) + "°"],
          ]);
        }

        rafLoop(ctx, (dt) => {
          state.angle = (state.angle + dt * (1.2 + state.f / 600)) % (Math.PI * 2);
          const res = calcZ(state.f);
          const scale = 0.72;
          const rLen = clamp(state.R * scale, 10, 75);
          const lLen = clamp(res.xl * scale, 6, 84);
          const cLen = clamp(res.xc * scale, 6, 84);

          const a = state.angle;
          vecR.setAttribute("x2", (pcx + Math.cos(a) * rLen).toFixed(1));
          vecR.setAttribute("y2", (pcy - Math.sin(a) * rLen).toFixed(1));
          vecL.setAttribute("x2", (pcx + Math.cos(a + Math.PI / 2) * lLen).toFixed(1));
          vecL.setAttribute("y2", (pcy - Math.sin(a + Math.PI / 2) * lLen).toFixed(1));
          vecC.setAttribute("x2", (pcx + Math.cos(a - Math.PI / 2) * cLen).toFixed(1));
          vecC.setAttribute("y2", (pcy - Math.sin(a - Math.PI / 2) * cLen).toFixed(1));

          const zx = Math.cos(a) * rLen + Math.cos(a + Math.PI / 2) * (lLen - cLen);
          const zy = Math.sin(a) * rLen + Math.sin(a + Math.PI / 2) * (lLen - cLen);
          vecZ.setAttribute("x2", (pcx + zx).toFixed(1));
          vecZ.setAttribute("y2", (pcy - zy).toFixed(1));
        });

        render();
      },
    },

    // 10. MS Op-Amp Negative Feedback
    {
      id: "opamp-feedback",
      tier: "ms",
      icon: "📐",
      title: "Op-Amp Feedback",
      prompt: "Switch Inverting / Non-Inverting and drag input amplitude to test rail clipping!",
      speech: {
        en: "Negative feedback forces the op-amp inputs to match, setting a crisp gain until the output clips at the power rails.",
        fr: "La contre-réaction fixe le gain de l'amplificateur opérationnel jusqu'à la saturation aux rails d'alimentation.",
        zh: "负反馈使运放正负输入端虚短，电路增益由反馈电阻比决定，超过供电轨时输出会削波饱和。",
        yue: "負反饋令運放兩個輸入端幾乎同電壓，增益由電阻比例決定，過咗供電極限就會削波。",
      },
      biggerIdea: {
        summary:
          "With negative feedback, an ideal op-amp drives V− ≈ V+ (virtual short). Closed-loop gain depends only on external resistors, bounded by ±12 V supply rails.",
        formula: "Inverting: Av = −Rf/Rin   |   Non-Inverting: Av = 1 + Rf/Rin",
        note: "When |Av·Vin| > 12 V, the output saturates flat at ±12 V.",
      },
      mount(ctx) {
        const svg = ctx.svg("Op-amp feedback and saturation waveform", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { mode: "inverting", ratio: 5, vinPeak: 2.0 };
        const VRAIL = 12;

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Left: Op-amp schematic
        ctx.shape(svg, "rect", { x: 34, y: 40, width: 252, height: 316, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "polygon", { points: "115,145 115,255 215,200", fill: "var(--soft)", stroke: "var(--accent)", "stroke-width": 3 });
        ctx.shape(svg, "text", { x: 160, y: 72, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--coral)", text: "+12 V Rail" });
        ctx.shape(svg, "text", { x: 160, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--sky)", text: "−12 V Rail" });
        ctx.shape(svg, "line", { x1: 160, y1: 80, x2: 160, y2: 170, stroke: "var(--line-strong)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: 160, y1: 230, x2: 160, y2: 316, stroke: "var(--line-strong)", "stroke-width": 2 });
        // Feedback loop Rf
        ctx.shape(svg, "path", { d: "M 92 175 L 92 118 L 238 118 L 238 200", fill: "none", stroke: "#7c3aed", "stroke-width": 3 });
        ctx.shape(svg, "rect", { x: 138, y: 105, width: 52, height: 26, rx: 6, fill: "#ede9fe", stroke: "#7c3aed", "stroke-width": 2 });
        const rfTxt = ctx.shape(svg, "text", { x: 164, y: 122, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#5b21b6", text: "Rf 5k" });
        ctx.shape(svg, "line", { x1: 52, y1: 175, x2: 115, y2: 175, stroke: "var(--ink)", "stroke-width": 3 });
        ctx.shape(svg, "line", { x1: 52, y1: 225, x2: 115, y2: 225, stroke: "var(--ink)", "stroke-width": 3 });
        ctx.shape(svg, "line", { x1: 215, y1: 200, x2: 266, y2: 200, stroke: "#f59e0b", "stroke-width": 3.5 });
        const signTop = ctx.shape(svg, "text", { x: 125, y: 180, "font-size": 16, "font-weight": 900, text: "−" });
        const signBot = ctx.shape(svg, "text", { x: 125, y: 230, "font-size": 16, "font-weight": 900, text: "+" });
        const inTopLbl = ctx.shape(svg, "text", { x: 50, y: 164, "font-size": 11, "font-weight": 800, text: "Vin" });
        const inBotLbl = ctx.shape(svg, "text", { x: 50, y: 244, "font-size": 11, "font-weight": 800, text: "GND" });

        // Right: Oscilloscope plot
        const wx0 = 318, wx1 = 590, wyMid = 200, wyAmp = 105;
        ctx.shape(svg, "rect", { x: 300, y: 40, width: 306, height: 316, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 453, y: 62, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Vin (cyan) vs Vout (gold, ±12V rails)" });
        // Rail lines at ±12V (scaled so ±15V fits in wyAmp=105 => 12V = 84px)
        const railPx = (12 / 15) * wyAmp;
        ctx.shape(svg, "line", { x1: wx0, y1: wyMid - railPx, x2: wx1, y2: wyMid - railPx, stroke: "#ef4444", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
        ctx.shape(svg, "line", { x1: wx0, y1: wyMid + railPx, x2: wx1, y2: wyMid + railPx, stroke: "#ef4444", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
        ctx.shape(svg, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.5 });

        const vinPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 2.8 });
        const voutPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3.5 });

        const ampToY = (v) => wyMid - (v / 15) * wyAmp;
        const yToAmp = (y) => clamp(((wyMid - y) / wyAmp) * 15, 0.5, 6.0);
        const ampX = wx0 + 0.25 * (wx1 - wx0);

        const ampHandle = ctx.handle(svg, ampX, ampToY(state.vinPeak), {
          color: "#38bdf8",
          r: 11,
          hitR: 25,
          pulse: true,
          onDrag: {
            onMove(_, py) {
              state.vinPeak = yToAmp(py);
              render();
            },
          },
        });

        const modeChips = ctx.chipGroup(
          [
            { value: "inverting", label: "Inverting" },
            { value: "noninv", label: "Non-Inverting" },
          ],
          state.mode,
          (v) => {
            state.mode = v;
            render();
          },
        );
        const rChips = ctx.chipGroup(
          [
            { value: 1, label: "Rf/Rin=1" },
            { value: 2, label: "Rf/Rin=2" },
            { value: 5, label: "Rf/Rin=5" },
            { value: 10, label: "Rf/Rin=10" },
          ],
          state.ratio,
          (v) => {
            state.ratio = Number(v);
            render();
          },
        );
        ctx.controls.append(modeChips, rChips);

        function render() {
          const gain = state.mode === "inverting" ? -state.ratio : 1 + state.ratio;
          rfTxt.textContent = `Rf ${state.ratio}k`;
          inTopLbl.textContent = state.mode === "inverting" ? "Vin → Rin" : "GND → Rin";
          inBotLbl.textContent = state.mode === "inverting" ? "GND (0V)" : "Vin";
          signTop.textContent = "−";
          signBot.textContent = "+";

          let dIn = "", dOut = "";
          let clipped = false;
          for (let i = 0; i <= 90; i++) {
            const u = i / 90;
            const s = Math.sin(u * Math.PI * 2);
            const vin = state.vinPeak * s;
            let vout = gain * vin;
            if (Math.abs(vout) > VRAIL) {
              clipped = true;
              vout = clamp(vout, -VRAIL, VRAIL);
            }
            const x = wx0 + u * (wx1 - wx0);
            dIn += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${ampToY(vin).toFixed(1)}`;
            dOut += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${ampToY(vout).toFixed(1)}`;
          }
          vinPath.setAttribute("d", dIn);
          voutPath.setAttribute("d", dOut);

          const hy = ampToY(state.vinPeak);
          ampHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cy", hy.toFixed(1)));

          const peakIdeal = Math.abs(gain * state.vinPeak);
          const peakActual = Math.min(VRAIL, peakIdeal);

          ctx.status(
            clipped
              ? `⚠️ Rail Clipping at ±12 V! Ideal peak ${peakIdeal.toFixed(1)} V exceeds supply.`
              : `Gain Av = ${gain > 0 ? "+" : ""}${gain} · Linear output ±${peakActual.toFixed(1)} V`,
            clipped ? "warn" : "good",
          );
          addReadout(ctx, [
            ["Gain Av", `${gain > 0 ? "+" : ""}${gain} V/V`],
            ["Input Peak", state.vinPeak.toFixed(2) + " V"],
            ["Output Peak", `±${peakActual.toFixed(2)} V`, clipped ? "var(--coral)" : "var(--success)"],
            ["Virtual Short", "V+ ≈ V− (" + (clipped ? "Lost in saturation" : "Active") + ")"],
          ]);
        }

        render();
      },
    },

    // 11. PhD MNA SPICE Nodal Solver & Shockley Diode
    {
      id: "mna-spice",
      tier: "phd",
      icon: "🔬",
      title: "MNA SPICE & Diode NR",
      prompt: "Click circuit branches on the 4-node breadboard to run Newton-Raphson MNA!",
      speech: {
        en: "Toggle resistors or the Shockley diode to solve Modified Nodal Analysis with Newton-Raphson iterations.",
        fr: "Active ou coupe les branches pour résoudre l'analyse nodale modifiée avec la méthode de Newton-Raphson.",
        zh: "点击切换四节点电路中的电阻与肖克利二极管，实时求解改进节点分析矩阵与牛顿迭代收敛。",
        yue: "撳四節點電路入面嘅電阻同蕭克利二極管，即時求解改良節點分析矩陣同牛頓迭代收斂。",
      },
      biggerIdea: {
        summary:
          "SPICE simulators stamp linear conductances into G·v = i and linearize nonlinear Shockley diodes Id = Is(exp(Vd/nVt) − 1) at each Newton-Raphson step until ||Δv|| < 1e−9.",
        formula: "[G + J_D(v^k)] · v^(k+1) = i + I_eq(v^k)",
        note: "Try toggling the diode direction or opening R3 to watch the NR iteration count and node voltages adapt.",
      },
      mount(ctx) {
        const svg = ctx.svg("4-node MNA SPICE breadboard", "0 0 640 400");
        ctx.stage.append(svg);

        // 4 nodes: 0=GND, 1=Vs+, 2=Mid, 3=Diode Cathode
        const state = { vs: 5.0, r1: 1000, r2: 2000, r3: 1000, diodeMode: "fwd" }; // fwd | rev | open
        const r1Opts = [1000, 2000, 4700];
        const r2Opts = [2000, 1000, 1e9];
        const r3Opts = [1000, 470, 4700];

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Breadboard schematic left (x=32..365)
        ctx.shape(svg, "rect", { x: 32, y: 36, width: 334, height: 328, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });

        // Wires connecting Node 0 (y=315), Node 1 (88,100), Node 2 (205,100), Node 3 (322,100)
        ctx.shape(svg, "line", { x1: 78, y1: 100, x2: 324, y2: 100, stroke: "var(--line-strong)", "stroke-width": 4 });
        ctx.shape(svg, "line", { x1: 78, y1: 315, x2: 324, y2: 315, stroke: "var(--ink)", "stroke-width": 5 });
        ctx.shape(svg, "line", { x1: 78, y1: 100, x2: 78, y2: 315, stroke: "#d97706", "stroke-width": 4 });
        ctx.shape(svg, "line", { x1: 205, y1: 100, x2: 205, y2: 315, stroke: "#d97706", "stroke-width": 4 });
        ctx.shape(svg, "line", { x1: 324, y1: 100, x2: 324, y2: 315, stroke: "#d97706", "stroke-width": 4 });

        function branchBox(x, y, w, h, fill, stroke, onClick) {
          const g = ctx.shape(svg, "g", { style: "cursor: pointer" });
          ctx.shape(g, "rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 10, fill, stroke, "stroke-width": 2.2 });
          const t = ctx.shape(g, "text", { x, y: y + 4, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#0f172a", text: "" });
          g.addEventListener("click", onClick);
          return t;
        }

        const vsTxt = branchBox(78, 205, 68, 42, "#fee2e2", "#ef4444", () => {
          state.vs = state.vs === 5 ? 9 : state.vs === 9 ? 3.3 : 5;
          ctx.sfx.pop();
          solveAndRender();
        });
        const r1Txt = branchBox(142, 100, 68, 34, "#fef3c7", "#b45309", () => {
          state.r1 = r1Opts[(r1Opts.indexOf(state.r1) + 1) % r1Opts.length];
          ctx.sfx.pop();
          solveAndRender();
        });
        const r2Txt = branchBox(205, 205, 72, 40, "#fef3c7", "#b45309", () => {
          state.r2 = r2Opts[(r2Opts.indexOf(state.r2) + 1) % r2Opts.length];
          ctx.sfx.pop();
          solveAndRender();
        });
        const dTxt = branchBox(266, 100, 72, 34, "#e0f2fe", "#0284c7", () => {
          state.diodeMode = state.diodeMode === "fwd" ? "rev" : state.diodeMode === "rev" ? "open" : "fwd";
          ctx.sfx.pop();
          solveAndRender();
        });
        const r3Txt = branchBox(324, 205, 68, 40, "#fef3c7", "#b45309", () => {
          state.r3 = r3Opts[(r3Opts.indexOf(state.r3) + 1) % r3Opts.length];
          ctx.sfx.pop();
          solveAndRender();
        });

        // Node badges
        const nBadges = [
          { x: 78, y: 74, label: "N1" },
          { x: 205, y: 74, label: "N2" },
          { x: 324, y: 74, label: "N3" },
        ].map((n) => {
          ctx.shape(svg, "circle", { cx: n.x, cy: 100, r: 7, fill: "var(--accent)" });
          return ctx.shape(svg, "text", { x: n.x, y: n.y, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--accent)", text: n.label });
        });
        ctx.shape(svg, "text", { x: 205, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "Node 0 = GND (0.000 V)" });

        // Right: Live MNA Matrix & Newton-Raphson readout card
        ctx.shape(svg, "rect", { x: 382, y: 36, width: 224, height: 328, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 494, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#38bdf8", text: "MNA MATRIX  G·v = i" });
        const matLines = [0, 1, 2, 3, 4, 5, 6].map((i) =>
          ctx.shape(svg, "text", { x: 398, y: 98 + i * 34, "font-size": 11.5, "font-family": "var(--font-mono)", "font-weight": 700, fill: "#e2e8f0", text: "" }),
        );

        ctx.controls.append(
          ctx.btn("Cycle Diode (Fwd/Rev/Open)", () => {
            state.diodeMode = state.diodeMode === "fwd" ? "rev" : state.diodeMode === "rev" ? "open" : "fwd";
            ctx.sfx.pop();
            solveAndRender();
          }, { primary: true }),
          ctx.btn("Cycle Vs (3.3 / 5 / 9 V)", () => {
            state.vs = state.vs === 5 ? 9 : state.vs === 9 ? 3.3 : 5;
            ctx.sfx.pop();
            solveAndRender();
          }),
          ctx.btn("Reset Netlist", () => {
            state.vs = 5.0;
            state.r1 = 1000;
            state.r2 = 2000;
            state.r3 = 1000;
            state.diodeMode = "fwd";
            ctx.sfx.pop();
            solveAndRender();
          }),
        );

        function solveAndRender() {
          const Is = 1e-14;
          const Vt = 0.026; // Silicon thermal voltage kT/q ≈ 26 mV
          const g1 = 1 / state.r1;
          const g2 = state.r2 >= 1e8 ? 0 : 1 / state.r2;
          const g3 = 1 / state.r3;

          // Unknowns: [v1, v2, v3, i_vs]
          const sign = state.diodeMode === "fwd" ? 1 : state.diodeMode === "rev" ? -1 : 0;
          let vdEval = sign === 1 ? 0.6 : sign === -1 ? -0.6 : 0;
          let v1 = state.vs;
          let v2 = state.vs * 0.5;
          let v3 = state.vs * 0.2;
          let ivs = 0;
          let iters = 0;
          let id = 0;
          let gd = 0;

          for (let k = 1; k <= 30; k++) {
            iters = k;
            if (sign === 0) {
              id = 0;
              gd = 1e-12;
            } else {
              const expTerm = Math.exp(clamp(vdEval / Vt, -40, 48));
              id = Is * (expTerm - 1);
              gd = (Is / Vt) * expTerm + 1e-12;
            }
            const ieq = id - gd * vdEval;

            // If sign === 1 (2 -> 3), I_23 = gd*(v2-v3) + ieq
            // If sign === -1 (3 -> 2), I_23 = gd*(v2-v3) - ieq
            const stampI = sign * ieq;

            const G = [
              [g1, -g1, 0, 1],
              [-g1, g1 + g2 + gd, -gd, 0],
              [0, -gd, g3 + gd, 0],
              [1, 0, 0, 0],
            ];
            const rhs = [0, -stampI, stampI, state.vs];
            const sol = solveLinear(G, rhs);
            if (!sol) break;

            v1 = sol[0];
            v2 = sol[1];
            v3 = sol[2];
            ivs = sol[3];

            if (sign === 0) break;
            const vdTarget = sign * (v2 - v3);
            const deltaVd = clamp(vdTarget - vdEval, -0.15, 0.15);
            const vdNext = clamp(vdEval + deltaVd, -10, 1.2);
            const err = Math.abs(vdTarget - vdEval);
            vdEval = vdNext;
            if (err < 1e-8) break;
          }
          const idSigned = sign * id;

          vsTxt.textContent = `Vs ${state.vs}V`;
          r1Txt.textContent = `R1 ${state.r1 >= 1000 ? state.r1 / 1000 + "k" : state.r1}`;
          r2Txt.textContent = state.r2 >= 1e8 ? "R2 Open" : `R2 ${state.r2 / 1000}k`;
          r3Txt.textContent = `R3 ${state.r3 >= 1000 ? state.r3 / 1000 + "k" : state.r3}`;
          dTxt.textContent = state.diodeMode === "fwd" ? "D1 ▶|" : state.diodeMode === "rev" ? "D1 |◀" : "D1 Open";

          nBadges[0].textContent = `N1: ${v1.toFixed(2)}V`;
          nBadges[1].textContent = `N2: ${v2.toFixed(2)}V`;
          nBadges[2].textContent = `N3: ${v3.toFixed(2)}V`;

          const mS = (g) => (g * 1000).toFixed(2);
          matLines[0].textContent = `[${mS(g1)}  -${mS(g1)}   0    1 ] [V1]`;
          matLines[1].textContent = `[-${mS(g1)} ${(g1 + g2 + gd).toFixed(3)} -${gd.toFixed(3)} 0 ] [V2]`;
          matLines[2].textContent = `[  0  -${gd.toFixed(3)} ${(g3 + gd).toFixed(3)} 0 ] [V3]`;
          matLines[3].textContent = `[  1     0     0    0 ] [Is]`;
          matLines[4].textContent = `──────────────────────────`;
          matLines[5].textContent = `NR Converged: ${iters} iters`;
          matLines[6].textContent = `Id = ${(idSigned * 1000).toFixed(3)} mA`;

          ctx.status(`MNA Solved in ${iters} NR iterations · V2=${v2.toFixed(2)}V · V3=${v3.toFixed(2)}V`, "good");
          addReadout(ctx, [
            ["Node Voltages", `V1=${v1.toFixed(2)} V, V2=${v2.toFixed(2)} V, V3=${v3.toFixed(2)} V`],
            ["Diode Drop Vd", `${(v2 - v3).toFixed(3)} V`],
            ["Diode Current Id", (idSigned * 1000).toFixed(3) + " mA", Math.abs(idSigned) > 1e-4 ? "var(--sky)" : undefined],
            ["NR Convergence", `${iters} steps (Δv < 1e-8)`],
          ]);
        }

        solveAndRender();
      },
    },

    // 12. PhD CMOS Inverter & Transmission Line Reflections
    {
      id: "cmos-tline",
      tier: "phd",
      icon: "📡",
      title: "CMOS & T-Line TDR",
      prompt: "Drag the W/L ratio handle on the VTC and test coax termination ZL!",
      speech: {
        en: "Size PMOS versus NMOS transistors to shift the CMOS trip point, and match load impedance to stop transmission line reflections.",
        fr: "Ajuste le rapport PMOS/NMOS pour déplacer le seuil CMOS et adapte l'impédance pour éviter les réflexions sur la ligne.",
        zh: "调节 PMOS 与 NMOS 宽长比改变反相器翻转阈值，并匹配传输线终端阻抗以消除反射波。",
        yue: "調節 PMOS 同 NMOS 寬長比去移動 CMOS 翻轉閾值，再匹配終端阻抗嚟消除反射波。",
      },
      biggerIdea: {
        summary:
          "Matched CMOS switches at VDD/2 when μp(W/L)p = μn(W/L)n. Down a Z0 = 50 Ω coax, any mismatch ZL ≠ Z0 reflects a fraction Γ = (ZL − Z0)/(ZL + Z0) back to the driver.",
        formula: "Γ = (ZL − Z0) / (ZL + Z0)   |   β_ratio = (μp·Wp/Lp) / (μn·Wn/Ln)",
        note: "Open circuit (ZL = ∞) reflects +100% (+1); short circuit (ZL = 0) reflects −100% (−1); 50 Ω absorbs cleanly (Γ = 0).",
      },
      mount(ctx) {
        const svg = ctx.svg("CMOS VTC and transmission line TDR reflections", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { betaRatio: 1.0, zL: 50, pulseT: 0 };
        const VDD = 5.0;
        const Z0 = 50;

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Left: CMOS VTC plot (Vin 0..5V vs Vout 0..5V)
        const vx0 = 62, vx1 = 278, vy0 = 72, vy1 = 312;
        ctx.shape(svg, "rect", { x: 34, y: 38, width: 270, height: 322, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 169, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "CMOS Inverter VTC (Drag V_M)" });
        ctx.shape(svg, "line", { x1: vx0, y1: vy1, x2: vx1, y2: vy1, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: vx0, y1: vy0, x2: vx0, y2: vy1, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: vx0, y1: vy1, x2: vx1, y2: vy0, stroke: "var(--line)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
        const vtcPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });
        const vmLine = ctx.shape(svg, "line", { x1: 170, y1: vy0, x2: 170, y2: vy1, stroke: "#16a34a", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
        ctx.shape(svg, "text", { x: 170, y: 340, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)", text: "Vin (0 to 5 V)" });

        // Right: Transmission line TDR wave
        const tx0 = 338, tx1 = 588, tyMid = 205;
        ctx.shape(svg, "rect", { x: 318, y: 38, width: 288, height: 322, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 462, y: 60, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Coax Line (Z0 = 50 Ω) TDR Wave" });
        ctx.shape(svg, "rect", { x: tx0, y: 120, width: tx1 - tx0, height: 22, rx: 11, fill: "#1e293b", stroke: "#475569", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: tx0 + 18, y: 108, "font-size": 11, "font-weight": 800, fill: "#38bdf8", text: "CMOS Driver" });
        const loadTxt = ctx.shape(svg, "text", { x: tx1 - 4, y: 108, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#facc15", text: "Load: 50 Ω" });

        // TDR waveform plot
        ctx.shape(svg, "line", { x1: tx0, y1: tyMid + 40, x2: tx1, y2: tyMid + 40, stroke: "#334155", "stroke-width": 1.5 });
        const tdrWave = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
        const gammaLabel = ctx.shape(svg, "text", { x: 462, y: 334, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#4ade80", text: "Γ = 0.00 (Matched!)" });

        function computeVM(betaRatio) {
          const vtn = 0.9;
          const vtp = 0.9;
          const s = Math.sqrt(betaRatio);
          return (VDD - vtp + vtn * (1 / s)) / (1 + 1 / s);
        }

        const vmHandle = ctx.handle(svg, (vx0 + vx1) / 2, (vy0 + vy1) / 2, {
          color: "#7c3aed",
          r: 12,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(px) {
              const targetVm = clamp(((px - vx0) / (vx1 - vx0)) * VDD, 1.4, 3.6);
              // Invert Vm formula roughly to betaRatio in [0.25, 4.0]
              const ratio = clamp(Math.pow((targetVm - 0.9) / (VDD - 0.9 - targetVm), 2), 0.25, 4.0);
              state.betaRatio = ratio;
              renderStatic();
            },
          },
        });

        const zChips = ctx.chipGroup(
          [
            { value: 25, label: "25 Ω" },
            { value: 50, label: "50 Ω" },
            { value: 1e6, label: "Open" },
            { value: 0, label: "Short" },
          ],
          state.zL,
          (v) => {
            state.zL = Number(v);
            state.pulseT = 0;
            renderStatic();
          },
        );
        const rePulseBtn = ctx.btn("Send TDR Step", () => {
          state.pulseT = 0;
          ctx.sfx.pop();
        }, { primary: true });
        ctx.controls.append(zChips, rePulseBtn);

        function gammaVal() {
          if (state.zL >= 1e5) return 1.0;
          return (state.zL - Z0) / (state.zL + Z0);
        }

        function renderStatic() {
          const vm = computeVM(state.betaRatio);
          let d = "";
          for (let i = 0; i <= 60; i++) {
            const vin = (i / 60) * VDD;
            const vout = VDD / (1 + Math.exp((vin - vm) * 7.5));
            const x = vx0 + (vin / VDD) * (vx1 - vx0);
            const y = vy1 - (vout / VDD) * (vy1 - vy0);
            d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          vtcPath.setAttribute("d", d);
          const hx = vx0 + (vm / VDD) * (vx1 - vx0);
          const hy = (vy0 + vy1) / 2;
          vmLine.setAttribute("x1", hx.toFixed(1));
          vmLine.setAttribute("x2", hx.toFixed(1));
          vmHandle.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", hx.toFixed(1));
            c.setAttribute("cy", hy.toFixed(1));
          });

          const g = gammaVal();
          loadTxt.textContent = "Load: " + (state.zL >= 1e5 ? "Open (∞)" : state.zL === 0 ? "Short (0 Ω)" : `${state.zL} Ω`);
          gammaLabel.textContent = `Γ = ${g >= 0 ? "+" : ""}${g.toFixed(2)} ${Math.abs(g) < 0.05 ? "(Zero Reflection ✓)" : "(Echo!)"}`;
          gammaLabel.setAttribute("fill", Math.abs(g) < 0.05 ? "#4ade80" : "#fb923c");

          ctx.status(`CMOS V_M = ${vm.toFixed(2)} V · T-Line Reflection Γ = ${g >= 0 ? "+" : ""}${g.toFixed(2)}`, Math.abs(g) < 0.05 ? "good" : "warn");
          addReadout(ctx, [
            ["βp / βn Ratio", state.betaRatio.toFixed(2)],
            ["Trip Point V_M", vm.toFixed(2) + " V"],
            ["Termination ZL", state.zL >= 1e5 ? "Open (∞)" : state.zL + " Ω"],
            ["Reflection Γ", `${g >= 0 ? "+" : ""}${g.toFixed(2)}`, Math.abs(g) < 0.05 ? "var(--success)" : "var(--coral)"],
          ]);
        }

        rafLoop(ctx, (dt) => {
          state.pulseT = (state.pulseT + dt * 0.45) % 1.4;
          const g = gammaVal();
          const frontFwd = clamp(state.pulseT * 1.4, 0, 1);
          const frontRef = state.pulseT > 0.714 ? clamp((state.pulseT - 0.714) * 1.4, 0, 1) : 0;

          let d = "";
          for (let i = 0; i <= 70; i++) {
            const u = i / 70;
            let amp = u <= frontFwd ? 1.0 : 0.0;
            if (frontRef > 0 && u >= 1 - frontRef) amp += g;
            amp = clamp(amp, -0.1, 2.1);
            const x = tx0 + u * (tx1 - tx0);
            const y = tyMid + 40 - amp * 46;
            d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          tdrWave.setAttribute("d", d);
        });

        renderStatic();
      },
    },
  ];

  StemStudio.create({
    id: "circuits",
    title: "Circuit Studio",
    icon: "⚡",
    subtitle: "Wire loops, test diodes, balance bridges, and solve SPICE circuits!",
    help: "Tap and drag wires, switches, probes, and handles directly on the circuit board. Use the top bar or All Chapters to jump freely across any level from Ages 3–6 to PhD.",
    chapters,
  });
})();
