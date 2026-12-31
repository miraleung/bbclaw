/* Power & Signal Lab — 12 interactive Electrical Engineering chapters from Ages 3–6 to PhD. */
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

  function moveHandle(g, x, y) {
    g.querySelectorAll("circle").forEach((c) => {
      c.setAttribute("cx", x.toFixed(1));
      c.setAttribute("cy", y.toFixed(1));
    });
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x.toFixed(1));
      t.setAttribute("y", (y + 5).toFixed(1));
    }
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
    // 1. 3-6 Static Charge & Electric Fields
    {
      id: "static-fields",
      tier: "3-6",
      icon: "⚡",
      title: "Static Charge & Fields",
      prompt: "Drag the + and − spheres to bend electric field arrows and spark!",
      speech: {
        en: "Drag the positive and negative charges to bend the electric field arrows and watch opposite charges spark.",
        fr: "Déplace les charges positive et négative pour courber les flèches du champ électrique et créer une étincelle.",
        zh: "拖动正负电荷球，观察电场箭头如何弯曲，靠近时异种电荷还会放出电火花。",
        yue: "拖動正負電荷球，睇吓電場箭嘴點樣彎曲，行埋一齊仲會擦出電火花。",
      },
      biggerIdea: {
        summary:
          "Every electric charge creates an invisible force field pointing away from + and toward −. Bringing opposite charges close intensifies the field until air ionizes in a spark!",
        formula: "E = k · q / r²   (Coulomb's Law: F = q1·q2 / (4πε0·r²))",
        note: "Try toggling both charges to +/+ to watch the field push apart instead of pulling together.",
      },
      mount(ctx) {
        const svg = ctx.svg("Interactive static electric field", "0 0 640 400");
        ctx.stage.append(svg);

        const state = {
          c1: { x: 200, y: 200, q: 1 },
          c2: { x: 440, y: 200, q: -1 },
          test: { x: 320, y: 120, vx: 0, vy: 0 },
        };

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0b1523", stroke: "#1e293b", "stroke-width": 2 });

        // Field arrow grid (11 x 7)
        const gridArrows = [];
        for (let gx = 65; gx <= 575; gx += 51) {
          for (let gy = 55; gy <= 345; gy += 48) {
            const line = ctx.shape(svg, "line", {
              x1: gx,
              y1: gy,
              x2: gx + 12,
              y2: gy,
              stroke: "#38bdf8",
              "stroke-width": 2,
              "stroke-linecap": "round",
              opacity: 0.7,
            });
            const head = ctx.shape(svg, "circle", { cx: gx + 12, cy: gy, r: 2.3, fill: "#bae6fd" });
            gridArrows.push({ gx, gy, line, head });
          }
        }

        const sparkPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#fde047", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 });
        const testDot = ctx.shape(svg, "circle", { cx: 320, cy: 120, r: 8, fill: "#4ade80", stroke: "#ffffff", "stroke-width": 2 });

        function fieldAt(x, y) {
          let ex = 0, ey = 0;
          for (const c of [state.c1, state.c2]) {
            const dx = x - c.x;
            const dy = y - c.y;
            const r2 = Math.max(400, dx * dx + dy * dy);
            const r = Math.sqrt(r2);
            const mag = (c.q * 4800) / r2;
            ex += (mag * dx) / r;
            ey += (mag * dy) / r;
          }
          return [ex, ey];
        }

        const h1 = ctx.handle(svg, state.c1.x, state.c1.y, {
          color: "#ef4444",
          r: 20,
          hitR: 30,
          label: "+",
          pulse: true,
          onDrag: {
            onMove(px, py) {
              state.c1.x = clamp(px, 60, 580);
              state.c1.y = clamp(py, 60, 340);
              renderField();
            },
          },
        });
        const h2 = ctx.handle(svg, state.c2.x, state.c2.y, {
          color: "#3b82f6",
          r: 20,
          hitR: 30,
          label: "−",
          pulse: true,
          onDrag: {
            onMove(px, py) {
              state.c2.x = clamp(px, 60, 580);
              state.c2.y = clamp(py, 60, 340);
              renderField();
            },
          },
        });

        const btnFlip2 = ctx.btn("Charge 2: − (Tap Flip)", () => {
          state.c2.q *= -1;
          ctx.sfx.pop();
          renderField();
        });
        const btnLaunch = ctx.btn("Drop Test Charge", () => {
          state.test = { x: state.c1.x + 28, y: state.c1.y - 26, vx: 0, vy: 0 };
          ctx.sfx.whoosh();
        }, { primary: true });
        const btnReset = ctx.btn("Reset", () => {
          state.c1 = { x: 200, y: 200, q: 1 };
          state.c2 = { x: 440, y: 200, q: -1 };
          state.test = { x: 320, y: 120, vx: 0, vy: 0 };
          ctx.sfx.pop();
          renderField();
        });
        ctx.controls.append(btnFlip2, btnLaunch, btnReset);

        let wasSparking = false;
        function renderField() {
          moveHandle(h1, state.c1.x, state.c1.y);
          moveHandle(h2, state.c2.x, state.c2.y);
          const lbl2 = h2.querySelector("text");
          if (lbl2) lbl2.textContent = state.c2.q > 0 ? "+" : "−";
          h2.querySelector(".stem-handle-core").setAttribute("stroke", state.c2.q > 0 ? "#ef4444" : "#3b82f6");
          h2.querySelector(".stem-handle-halo").setAttribute("fill", state.c2.q > 0 ? "#ef4444" : "#3b82f6");
          btnFlip2.textContent = `Charge 2: ${state.c2.q > 0 ? "+ (Like)" : "− (Opposite)"}`;

          for (const a of gridArrows) {
            const [ex, ey] = fieldAt(a.gx, a.gy);
            const mag = Math.hypot(ex, ey);
            const len = clamp(8 + mag * 9, 8, 22);
            const ux = mag > 1e-5 ? ex / mag : 1;
            const uy = mag > 1e-5 ? ey / mag : 0;
            a.line.setAttribute("x1", (a.gx - ux * len * 0.45).toFixed(1));
            a.line.setAttribute("y1", (a.gy - uy * len * 0.45).toFixed(1));
            a.line.setAttribute("x2", (a.gx + ux * len * 0.55).toFixed(1));
            a.line.setAttribute("y2", (a.gy + uy * len * 0.55).toFixed(1));
            a.head.setAttribute("cx", (a.gx + ux * len * 0.55).toFixed(1));
            a.head.setAttribute("cy", (a.gy + uy * len * 0.55).toFixed(1));
            a.line.setAttribute("opacity", clamp(0.35 + mag * 0.35, 0.35, 1).toFixed(2));
          }

          const dist = Math.hypot(state.c2.x - state.c1.x, state.c2.y - state.c1.y);
          const opposite = state.c1.q * state.c2.q < 0;
          const sparking = opposite && dist < 96;
          if (sparking) {
            const mx = (state.c1.x + state.c2.x) / 2;
            const my = (state.c1.y + state.c2.y) / 2;
            sparkPath.setAttribute("d", `M ${state.c1.x} ${state.c1.y} L ${mx - 6} ${my - 12} L ${mx + 8} ${my + 10} L ${state.c2.x} ${state.c2.y}`);
            sparkPath.setAttribute("opacity", "1");
            if (!wasSparking) ctx.sfx.chime();
          } else {
            sparkPath.setAttribute("opacity", "0");
          }
          wasSparking = sparking;

          const forceWord = opposite ? "Attracting" : "Repelling";
          ctx.status(
            sparking
              ? "⚡ SPARK! Opposite charges jumped the air gap!"
              : `${forceWord} · Separation = ${(dist / 40).toFixed(1)} cm`,
            sparking ? "warn" : "good",
          );
          addReadout(ctx, [
            ["Charges", `+1 µC & ${state.c2.q > 0 ? "+1" : "−1"} µC`],
            ["Interaction", forceWord, opposite ? "var(--sky)" : "var(--coral)"],
            ["Separation", (dist / 40).toFixed(2) + " cm"],
            ["Midpoint Field", Math.hypot(...fieldAt((state.c1.x + state.c2.x) / 2, (state.c1.y + state.c2.y) / 2)).toFixed(2) + " N/C"],
          ]);
        }

        rafLoop(ctx, (dt) => {
          const [ex, ey] = fieldAt(state.test.x, state.test.y);
          state.test.vx = (state.test.vx + ex * dt * 160) * 0.94;
          state.test.vy = (state.test.vy + ey * dt * 160) * 0.94;
          state.test.x += state.test.vx * dt;
          state.test.y += state.test.vy * dt;
          const d2 = Math.hypot(state.test.x - state.c2.x, state.test.y - state.c2.y);
          if (state.test.x < 35 || state.test.x > 605 || state.test.y < 35 || state.test.y > 365 || (state.c2.q < 0 && d2 < 24)) {
            state.test = { x: state.c1.x + 26, y: state.c1.y - 24, vx: 0, vy: 0 };
          }
          testDot.setAttribute("cx", state.test.x.toFixed(1));
          testDot.setAttribute("cy", state.test.y.toFixed(1));
        });

        renderField();
      },
    },

    // 2. 3-6 Magnets & Faraday Induction
    {
      id: "faraday-induction",
      tier: "3-6",
      icon: "🧲",
      title: "Magnets & Induction",
      prompt: "Drag the bar magnet quickly through the copper coil to light the bulb!",
      speech: {
        en: "Move the magnet fast through the copper coil to create electricity by Faraday's law of induction.",
        fr: "Déplace rapidement l'aimant dans la bobine de cuivre pour produire du courant par induction de Faraday.",
        zh: "在铜线圈中快速来回移动磁铁，利用法拉第电磁感应产生电流点亮灯泡。",
        yue: "喺銅線圈入面快速郁動磁石，用電磁感應發電點著個燈泡。",
      },
      biggerIdea: {
        summary:
          "A stationary magnet produces zero voltage. Only a CHANGING magnetic flux through the coil induces electromotive force (EMF) and lights the bulb.",
        formula: "EMF = −N · (dΦ_B / dt)",
        note: "Reversing direction flips the meter needle to the opposite polarity!",
      },
      mount(ctx) {
        const svg = ctx.svg("Faraday electromagnetic induction", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { magX: 165, prevX: 165, polarity: 1, turns: 12, emf: 0, dragging: false, slideRaf: 0 };
        const coilX = 355, coilY = 230;
        ctx.onCleanup(() => {
          if (state.slideRaf) cancelAnimationFrame(state.slideRaf);
        });

        ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Track rail for magnet
        ctx.shape(svg, "line", { x1: 75, y1: coilY, x2: 565, y2: coilY, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-dasharray": "6 6" });

        // Back loops of copper coil
        for (let i = -3; i <= 3; i++) {
          ctx.shape(svg, "ellipse", { cx: coilX + i * 16, cy: coilY, rx: 14, ry: 44, fill: "none", stroke: "#b45309", "stroke-width": 5 });
        }

        // Draggable Bar Magnet (centered at magX, coilY)
        const magGroup = ctx.shape(svg, "g", { class: "stem-draggable", style: "cursor: grab" });
        const magLeft = ctx.shape(magGroup, "rect", { x: -55, y: -20, width: 55, height: 40, rx: 6, fill: "#ef4444" });
        const magRight = ctx.shape(magGroup, "rect", { x: 0, y: -20, width: 55, height: 40, rx: 6, fill: "#2563eb" });
        const magN = ctx.shape(magGroup, "text", { x: -28, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#ffffff", text: "N" });
        const magS = ctx.shape(magGroup, "text", { x: 28, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#ffffff", text: "S" });
        ctx.shape(magGroup, "rect", { x: -65, y: -32, width: 130, height: 64, fill: "transparent" });

        // Front arches of copper coil so magnet passes THROUGH the coil visually!
        for (let i = -3; i <= 3; i++) {
          ctx.shape(svg, "path", {
            d: `M ${coilX + i * 16} ${coilY - 44} A 14 44 0 0 1 ${coilX + i * 16} ${coilY + 44}`,
            fill: "none",
            stroke: "#f59e0b",
            "stroke-width": 5.5,
            "stroke-linecap": "round",
          });
        }

        // Wires up to Galvanometer & Bulb
        ctx.shape(svg, "path", { d: `M ${coilX - 48} ${coilY - 44} L ${coilX - 48} 88 L 220 88`, fill: "none", stroke: "#d97706", "stroke-width": 4.5 });
        ctx.shape(svg, "path", { d: `M ${coilX + 48} ${coilY - 44} L ${coilX + 48} 88 L 495 88`, fill: "none", stroke: "#d97706", "stroke-width": 4.5 });

        // Center-zero Galvanometer at (220, 88)
        ctx.shape(svg, "circle", { cx: 220, cy: 96, r: 44, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2.5 });
        ctx.shape(svg, "path", { d: "M 188 96 A 32 32 0 0 1 252 96", fill: "none", stroke: "var(--line-strong)", "stroke-width": 4 });
        const needle = ctx.shape(svg, "line", { x1: 220, y1: 112, x2: 220, y2: 68, stroke: "#ef4444", "stroke-width": 3.5, "stroke-linecap": "round" });
        ctx.shape(svg, "text", { x: 220, y: 128, "text-anchor": "middle", "font-size": 11, "font-weight": 800, text: "EMF Meter" });

        // Bulb at (495, 94)
        const bulbHalo = ctx.shape(svg, "circle", { cx: 495, cy: 88, r: 44, fill: "#fde047", opacity: 0 });
        const bulbGlass = ctx.shape(svg, "circle", { cx: 495, cy: 88, r: 22, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: 495, y: 128, "text-anchor": "middle", "font-size": 11, "font-weight": 800, text: "Induced Bulb" });

        ctx.drag(magGroup, {
          onStart() {
            if (state.slideRaf) {
              cancelAnimationFrame(state.slideRaf);
              state.slideRaf = 0;
            }
          },
          onMove(px) {
            state.magX = clamp(px, 95, 545);
            magGroup.setAttribute("transform", `translate(${state.magX.toFixed(1)}, ${coilY})`);
          },
        });
        magGroup.setAttribute("transform", `translate(${state.magX}, ${coilY})`);

        const turnChips = ctx.chipGroup(
          [
            { value: 6, label: "6 Turns" },
            { value: 12, label: "12 Turns" },
            { value: 24, label: "24 Turns" },
          ],
          state.turns,
          (v) => {
            state.turns = Number(v);
          },
        );
        const btnFlip = ctx.btn("Flip Magnet N↔S", () => {
          state.polarity *= -1;
          magLeft.setAttribute("fill", state.polarity > 0 ? "#ef4444" : "#2563eb");
          magRight.setAttribute("fill", state.polarity > 0 ? "#2563eb" : "#ef4444");
          magN.textContent = state.polarity > 0 ? "N" : "S";
          magS.textContent = state.polarity > 0 ? "S" : "N";
          ctx.sfx.pop();
        });
        const btnPulse = ctx.btn("Auto Slide Magnet", () => {
          if (state.slideRaf) cancelAnimationFrame(state.slideRaf);
          const startX = state.magX;
          const targetX = state.magX < coilX ? 515 : 135;
          const startTime = performance.now();
          const duration = 680;
          ctx.sfx.whoosh();
          function stepSlide(now) {
            const p = clamp((now - startTime) / duration, 0, 1);
            const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
            state.magX = startX + (targetX - startX) * ease;
            magGroup.setAttribute("transform", `translate(${state.magX.toFixed(1)}, ${coilY})`);
            if (p < 1) {
              state.slideRaf = requestAnimationFrame(stepSlide);
            } else {
              state.slideRaf = 0;
            }
          }
          state.slideRaf = requestAnimationFrame(stepSlide);
        }, { primary: true });
        ctx.controls.append(turnChips, btnFlip, btnPulse);

        function fluxAt(x) {
          const dx = (x - coilX) / 58;
          return state.polarity * Math.exp(-dx * dx);
        }

        rafLoop(ctx, (dt) => {
          const phiPrev = fluxAt(state.prevX);
          const phiNow = fluxAt(state.magX);
          const dPhiDt = (phiNow - phiPrev) / dt;
          state.prevX = state.magX;

          const targetEmf = -state.turns * dPhiDt * 0.65;
          state.emf += (targetEmf - state.emf) * Math.min(1, dt * 12);

          const mag = Math.abs(state.emf);
          const glow = clamp(mag / 8, 0, 1);
          bulbHalo.setAttribute("opacity", (glow * 0.7).toFixed(2));
          bulbGlass.setAttribute("fill", glow > 0.08 ? `rgba(253,224,71,${clamp(0.2 + glow * 0.8, 0.2, 1)})` : "var(--surface)");

          const ang = ((clamp(state.emf * 5, -52, 52) - 90) * Math.PI) / 180;
          needle.setAttribute("x2", (220 + Math.cos(ang) * 40).toFixed(1));
          needle.setAttribute("y2", (112 + Math.sin(ang) * 40).toFixed(1));

          ctx.status(
            mag > 0.6
              ? `⚡ Induced EMF = ${state.emf.toFixed(1)} V! Motion generates electricity!`
              : "Drag the magnet quickly back & forth inside the coil!",
            mag > 0.6 ? "good" : "",
          );
          addReadout(ctx, [
            ["Induced EMF", state.emf.toFixed(2) + " V", mag > 0.6 ? "var(--success)" : undefined],
            ["Coil Turns N", String(state.turns)],
            ["Magnetic Flux Φ", phiNow.toFixed(2) + " mWb"],
            ["Bulb Power", (glow * 100).toFixed(0) + "%"],
          ]);
        });
      },
    },

    // 3. 7-12 Transformers & High-Voltage Grid
    {
      id: "transformers-grid",
      tier: "7-12",
      icon: "🗼",
      title: "Transformers & Grid",
      prompt: "Compare 120 V vs 12 kV step-up transmission to slash I²R heat losses!",
      speech: {
        en: "Stepping voltage up with a transformer lowers current on power lines, slashing wasted heat losses.",
        fr: "Élever la tension avec un transformateur réduit le courant et limite les pertes thermiques en ligne.",
        zh: "用升压变压器提高输电电压可以大幅减小电流，从而显著降低输电线的焦耳热损耗。",
        yue: "用升壓變壓器升高輸電電壓可以大減電流，令電纜發熱損耗跌到最低。",
      },
      biggerIdea: {
        summary:
          "Since power P = V · I, raising voltage 10× cuts current by 10×. Because wire heat loss scales as P_loss = I² · R_line, cutting current 10× cuts wasted heat by 100×!",
        formula: "V2 / V1 = N2 / N1   |   I_line = P / V_line   |   P_loss = I_line² · R_line",
        note: "Real power grids step up to 110–500 kV for cross-country lines, then step down near homes.",
      },
      mount(ctx) {
        const svg = ctx.svg("Transformer step-up transmission grid", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { ratio: "1:10", loadKw: 24 };
        const Vgen = 1200; // 1.2 kV generator baseline
        const Rline = 40; // 40 ohm transmission cable

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Power Plant (left)
        ctx.shape(svg, "rect", { x: 34, y: 145, width: 94, height: 110, rx: 14, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2.2 });
        ctx.shape(svg, "text", { x: 81, y: 192, "text-anchor": "middle", "font-size": 24, text: "🏭" });
        ctx.shape(svg, "text", { x: 81, y: 218, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "Generator" });
        ctx.shape(svg, "text", { x: 81, y: 236, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)", text: "1.2 kV AC" });

        // Transformer Iron Core (center-left x=190, clickable to cycle ratio)
        const txGroup = ctx.shape(svg, "g", { style: "cursor: pointer" });
        ctx.shape(txGroup, "rect", { x: 168, y: 138, width: 78, height: 124, rx: 10, fill: "#94a3b8", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(txGroup, "rect", { x: 186, y: 160, width: 42, height: 80, rx: 6, fill: "var(--surface-low)" });
        ctx.shape(txGroup, "rect", { x: 158, y: 128, width: 98, height: 144, fill: "transparent" });
        const txRatioLbl = ctx.shape(svg, "text", { x: 207, y: 124, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, text: "1 : 10 Step-Up" });

        // Transmission Wires & Towers (x=246..475)
        const lineGlow = ctx.shape(svg, "path", { d: "M 246 168 Q 360 205 475 168", fill: "none", stroke: "#ef4444", "stroke-width": 12, opacity: 0.2 });
        const lineTop = ctx.shape(svg, "path", { d: "M 246 168 Q 360 205 475 168", fill: "none", stroke: "#d97706", "stroke-width": 5 });
        ctx.shape(svg, "path", { d: "M 246 232 Q 360 268 475 232", fill: "none", stroke: "#64748b", "stroke-width": 4 });
        ctx.shape(svg, "text", { x: 360, y: 145, "text-anchor": "middle", "font-size": 26, text: "🗼" });
        const heatBadge = ctx.shape(svg, "text", { x: 360, y: 296, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ef4444", text: "Line Loss" });

        // City / Homes (right x=480)
        ctx.shape(svg, "rect", { x: 482, y: 145, width: 122, height: 110, rx: 14, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2.2 });
        const cityBulb = ctx.shape(svg, "circle", { cx: 543, cy: 185, r: 22, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 2 });
        const cityTxt = ctx.shape(svg, "text", { x: 543, y: 232, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "City: 100%" });

        const ratioChips = ctx.chipGroup(
          [
            { value: "10:1", label: "10:1 (120 V)" },
            { value: "1:1", label: "1:1 (1.2 kV)" },
            { value: "1:10", label: "1:10 (12 kV)" },
          ],
          state.ratio,
          (v) => {
            state.ratio = v;
            update();
          },
        );
        const loadChips = ctx.chipGroup(
          [
            { value: 12, label: "12 kW Town" },
            { value: 36, label: "36 kW City" },
          ],
          state.loadKw,
          (v) => {
            state.loadKw = Number(v);
            update();
          },
        );
        ctx.controls.append(ratioChips, loadChips);

        const ratioOrder = ["10:1", "1:1", "1:10"];
        txGroup.addEventListener("click", () => {
          state.ratio = ratioOrder[(ratioOrder.indexOf(state.ratio) + 1) % ratioOrder.length];
          ratioChips.setValue(state.ratio);
          ctx.sfx.pop();
          update();
        });

        function update() {
          const mult = state.ratio === "1:10" ? 10 : state.ratio === "10:1" ? 0.1 : 1;
          const vLine = Vgen * mult;
          const pTarget = state.loadKw * 1000;
          const iLine = pTarget / vLine;
          const pLoss = iLine * iLine * Rline;
          const eff = (pTarget / (pTarget + pLoss)) * 100;
          const heatFrac = clamp(pLoss / pTarget, 0, 1);

          txRatioLbl.textContent = `${state.ratio} (${vLine >= 1000 ? vLine / 1000 + " kV" : vLine + " V"})`;
          lineGlow.setAttribute("opacity", clamp(heatFrac * 1.4, 0.04, 0.85).toFixed(2));
          lineTop.setAttribute("stroke", heatFrac > 0.25 ? "#ef4444" : "#22c55e");
          heatBadge.textContent = `I²R Heat Loss: ${(pLoss / 1000).toFixed(2)} kW (${(100 - eff).toFixed(1)}%)`;
          heatBadge.setAttribute("fill", heatFrac > 0.25 ? "#ef4444" : "#16a34a");

          cityBulb.setAttribute("opacity", clamp(eff / 100, 0.2, 1).toFixed(2));
          cityTxt.textContent = `Delivered: ${eff.toFixed(1)}%`;

          ctx.status(
            eff > 95
              ? `✅ High-Voltage ${vLine / 1000} kV: only ${iLine.toFixed(1)} A! Efficiency ${eff.toFixed(1)}%`
              : `🔥 Low-Voltage ${vLine} V wastes ${(pLoss / 1000).toFixed(1)} kW as red-hot wire heat!`,
            eff > 95 ? "good" : "danger",
          );
          addReadout(ctx, [
            ["Line Voltage", vLine >= 1000 ? (vLine / 1000).toFixed(1) + " kV" : vLine + " V"],
            ["Line Current I", iLine.toFixed(1) + " A"],
            ["Heat Loss (I²R)", (pLoss / 1000).toFixed(2) + " kW", heatFrac > 0.25 ? "var(--coral)" : "var(--success)"],
            ["Grid Efficiency", eff.toFixed(1) + "%"],
          ]);
        }

        update();
      },
    },

    // 4. 7-12 3-Phase Rotating Field & Motor
    {
      id: "three-phase-motor",
      tier: "7-12",
      icon: "⚙️",
      title: "3-Phase AC Motor",
      prompt: "Watch 3-phase coils create a spinning magnetic field—swap B↔C to reverse!",
      speech: {
        en: "Three alternating currents spaced 120 degrees apart create a smooth rotating magnetic field that spins the motor.",
        fr: "Trois courants alternatifs déphasés de 120 degrés créent un champ magnétique tournant qui entraîne le rotor.",
        zh: "相差 120 度的三相交流电合成一个平稳旋转的磁场，交换 B、C 两相就能让电机反转。",
        yue: "相差 120 度嘅三相交流電會合成一個旋轉磁場帶動轉子，對調 B 同 C 兩相就會立即反轉。",
      },
      biggerIdea: {
        summary:
          "Summing three fixed coils at 0°, 120°, and 240° driven by sin(ωt), sin(ωt − 120°), sin(ωt − 240°) produces a constant-magnitude rotating magnetic vector B_net.",
        formula: "B_net(t) = 1.5 · B_max · [cos(ωt − φ) x̂ + sin(ωt − φ) ŷ]",
        note: "Swapping any two phases (B ↔ C) reverses the rotation direction—used in every EV drive & industrial motor.",
      },
      mount(ctx) {
        const svg = ctx.svg("3-phase stator magnetic field and rotor", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { running: true, swapped: false, speed: 1, theta: 0, rotorAngle: 0 };
        const cx = 200, cy = 200;

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Stator ring
        ctx.shape(svg, "circle", { cx, cy, r: 126, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 4 });
        ctx.shape(svg, "circle", { cx, cy, r: 88, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

        // 3 stator coils (A top 90deg, B bottom-left 210deg, C bottom-right 330deg in math coords)
        const coilSpecs = [
          { name: "Phase A", angle: Math.PI / 2, color: "#ef4444" },
          { name: "Phase B", angle: Math.PI / 2 + (2 * Math.PI) / 3, color: "#f59e0b" },
          { name: "Phase C", angle: Math.PI / 2 + (4 * Math.PI) / 3, color: "#0ea5e9" },
        ];
        const coilCircles = coilSpecs.map((c, idx) => {
          const x = cx + Math.cos(c.angle) * 106;
          const y = cy - Math.sin(c.angle) * 106;
          const g = ctx.shape(svg, "g", { style: "cursor: pointer" });
          const circle = ctx.shape(g, "circle", { cx: x, cy: y, r: 18, fill: c.color, stroke: "#ffffff", "stroke-width": 2 });
          const lbl = ctx.shape(g, "text", { x, y: y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#ffffff", text: c.name.slice(-1) });
          g.addEventListener("click", () => {
            if (idx === 0) {
              state.running = !state.running;
              btnRun.textContent = state.running ? "Pause" : "Run Motor";
              ctx.sfx.pop();
            } else {
              state.swapped = !state.swapped;
              ctx.sfx.chime();
            }
          });
          return { circle, lbl, color: c.color, angle: c.angle };
        });

        // Spinning Rotor
        const rotor = ctx.shape(svg, "g", { transform: `translate(${cx}, ${cy})` });
        ctx.shape(rotor, "circle", { cx: 0, cy: 0, r: 44, fill: "#334155", stroke: "#94a3b8", "stroke-width": 3 });
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          ctx.shape(rotor, "line", { x1: 0, y1: 0, x2: Math.cos(a) * 40, y2: Math.sin(a) * 40, stroke: "#cbd5e1", "stroke-width": 4 });
        }
        ctx.shape(rotor, "circle", { cx: 0, cy: 0, r: 10, fill: "#38bdf8" });

        // Composite B_net arrow
        const bVec = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy - 75, stroke: "#fde047", "stroke-width": 5, "stroke-linecap": "round" });

        // Right side: 3-phase sine graph
        const gx0 = 370, gx1 = 595, gyMid = 200, gyAmp = 82;
        ctx.shape(svg, "rect", { x: 350, y: 42, width: 256, height: 316, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 478, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "3-Phase Currents (120° apart)" });
        ctx.shape(svg, "line", { x1: gx0, y1: gyMid, x2: gx1, y2: gyMid, stroke: "#334155", "stroke-width": 1.5 });
        const wavePaths = coilSpecs.map((c) => ctx.shape(svg, "path", { d: "", fill: "none", stroke: c.color, "stroke-width": 2.8 }));
        const dirBadge = ctx.shape(svg, "text", { x: 478, y: 336, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#4ade80", text: "Rotation: CCW ⟲ (A-B-C)" });

        const btnRun = ctx.btn("Pause", () => {
          state.running = !state.running;
          btnRun.textContent = state.running ? "Pause" : "Run Motor";
          ctx.sfx.pop();
        });
        const btnSwap = ctx.btn("Swap B ↔ C", () => {
          state.swapped = !state.swapped;
          ctx.sfx.chime();
        }, { primary: true });
        const spdChips = ctx.chipGroup(
          [
            { value: 0.5, label: "Slow" },
            { value: 1, label: "Normal" },
            { value: 2, label: "Fast" },
          ],
          state.speed,
          (v) => {
            state.speed = Number(v);
          },
        );
        ctx.controls.append(btnRun, btnSwap, spdChips);

        rafLoop(ctx, (dt) => {
          if (state.running) {
            state.theta += dt * 2.4 * state.speed;
            // SVG rotate(+) is CW and rotate(-) is CCW; A-B-C spins CCW, A-C-B spins CW
            state.rotorAngle += (state.swapped ? 1 : -1) * dt * 135 * state.speed;
          }
          const phases = state.swapped
            ? [0, (4 * Math.PI) / 3, (2 * Math.PI) / 3]
            : [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

          let bx = 0, by = 0;
          coilCircles.forEach((c, i) => {
            const val = Math.sin(state.theta - phases[i]);
            c.circle.setAttribute("opacity", clamp(0.35 + Math.abs(val) * 0.65, 0.35, 1).toFixed(2));
            c.circle.setAttribute("r", (15 + Math.abs(val) * 6).toFixed(1));
            bx += val * Math.cos(c.angle);
            by += val * Math.sin(c.angle);
          });

          const bLen = Math.hypot(bx, by) || 1;
          bVec.setAttribute("x2", (cx + (bx / bLen) * 74).toFixed(1));
          bVec.setAttribute("y2", (cy - (by / bLen) * 74).toFixed(1));
          rotor.setAttribute("transform", `translate(${cx}, ${cy}) rotate(${state.rotorAngle.toFixed(1)})`);

          for (let k = 0; k < 3; k++) {
            let d = "";
            for (let s = 0; s <= 48; s++) {
              const u = s / 48;
              const x = gx0 + u * (gx1 - gx0);
              const y = gyMid - Math.sin(state.theta + u * Math.PI * 2 - phases[k]) * gyAmp;
              d += (s === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
            }
            wavePaths[k].setAttribute("d", d);
          }

          dirBadge.textContent = state.swapped ? "Rotation: CW ⟳ (A-C-B Swapped)" : "Rotation: CCW ⟲ (A-B-C)";
          ctx.status(
            `${state.running ? "Spinning" : "Paused"} · Sequence ${state.swapped ? "A-C-B (CW)" : "A-B-C (CCW)"} · Speed ${state.speed}×`,
            "good",
          );
          addReadout(ctx, [
            ["Phase Sequence", state.swapped ? "A → C → B (Reversed)" : "A → B → C (Forward)"],
            ["Stator B_net", "1.50 B_max (Constant)"],
            ["Rotor Direction", state.swapped ? "Clockwise ⟳" : "Counter-CW ⟲"],
            ["Mechanical Speed", state.running ? `${Math.round(1800 * state.speed)} RPM` : "0 RPM"],
          ]);
        });
      },
    },

    // 5. HS Waveforms & Fourier Harmonics
    {
      id: "fourier-harmonics",
      tier: "hs",
      icon: "〰️",
      title: "Fourier Harmonics",
      prompt: "Drag the f, 3f, 5f, 7f bars up and down to sculpt a square or triangle wave!",
      speech: {
        en: "Drag the harmonic bars to see how adding odd sine waves builds a sharp square wave or triangle wave.",
        fr: "Ajuste la hauteur des harmoniques pour voir comment des sinus impairs forment une onde carrée ou triangulaire.",
        zh: "拖动各次谐波柱的高度，看看奇次正弦波叠加如何拼出方波和三角波。",
        yue: "拖動唔同諧波柱嘅高度，睇吓奇次正弦波點樣砌出方波同埋三角波。",
      },
      biggerIdea: {
        summary:
          "Jean-Baptiste Fourier proved any periodic signal can be synthesized from sine waves. Adding odd harmonics 1, 1/3, 1/5, 1/7 forms a square wave!",
        formula: "Square: y(t) = (4/π) Σ [sin((2k−1)ωt) / (2k−1)]",
        note: "Alternating the sign of 3f and 7f with 1/n² decay produces a triangle wave.",
      },
      mount(ctx) {
        const svg = ctx.svg("Fourier harmonic spectrum and synthesized waveform", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { amps: [1.0, 0.33, 0.2, 0.14], signs: [1, 1, 1, 1] };
        const orders = [1, 3, 5, 7];

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Top: Synthesized time waveform
        const wx0 = 46, wx1 = 594, wyMid = 115, wyAmp = 68;
        ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 162, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.5 });
        const wavePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5, "stroke-linejoin": "round" });

        // Bottom: Draggable Harmonic Spectrum Bars
        ctx.shape(svg, "rect", { x: 32, y: 208, width: 576, height: 158, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        const barBaseY = 336, barMaxH = 98;
        const barXs = [125, 255, 385, 515];
        const barColors = ["#0ea5e9", "#7c3aed", "#f59e0b", "#16a34a"];

        const bars = orders.map((n, idx) => {
          const x = barXs[idx];
          ctx.shape(svg, "line", { x1: x, y1: barBaseY - barMaxH, x2: x, y2: barBaseY, stroke: "var(--line)", "stroke-width": 8, "stroke-linecap": "round" });
          const rect = ctx.shape(svg, "rect", { x: x - 24, y: barBaseY - 40, width: 48, height: 40, rx: 8, fill: barColors[idx], opacity: 0.85 });
          const lbl = ctx.shape(svg, "text", { x, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `${n}f` });
          const h = ctx.handle(svg, x, barBaseY - state.amps[idx] * barMaxH, {
            color: barColors[idx],
            r: 11,
            hitR: 25,
            pulse: idx === 1,
            onDrag: {
              onMove(_, py) {
                state.amps[idx] = clamp((barBaseY - py) / barMaxH, 0, 1.0);
                state.signs[idx] = 1;
                render();
              },
            },
          });
          return { rect, lbl, h, x };
        });

        ctx.controls.append(
          ctx.btn("Square Wave", () => {
            state.amps = [1.0, 1 / 3, 1 / 5, 1 / 7];
            state.signs = [1, 1, 1, 1];
            ctx.sfx.chime();
            render();
          }, { primary: true }),
          ctx.btn("Triangle Wave", () => {
            state.amps = [1.0, 1 / 9, 1 / 25, 1 / 49];
            state.signs = [1, -1, 1, -1];
            ctx.sfx.chime();
            render();
          }),
          ctx.btn("Pure Sine (f)", () => {
            state.amps = [1.0, 0, 0, 0];
            state.signs = [1, 1, 1, 1];
            ctx.sfx.pop();
            render();
          }),
        );

        function render() {
          bars.forEach((b, i) => {
            const hPx = state.amps[i] * barMaxH;
            b.rect.setAttribute("y", (barBaseY - hPx).toFixed(1));
            b.rect.setAttribute("height", Math.max(4, hPx).toFixed(1));
            moveHandle(b.h, b.x, barBaseY - hPx);
            b.lbl.textContent = `${orders[i]}f: ${(state.signs[i] * state.amps[i]).toFixed(2)}`;
          });

          let d = "";
          for (let s = 0; s <= 180; s++) {
            const u = s / 180;
            const theta = u * Math.PI * 4;
            let yVal = 0;
            for (let k = 0; k < 4; k++) {
              yVal += state.signs[k] * state.amps[k] * Math.sin(orders[k] * theta);
            }
            const x = wx0 + u * (wx1 - wx0);
            const y = wyMid - (yVal / 1.35) * wyAmp;
            d += (s === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          wavePath.setAttribute("d", d);

          const fund = Math.max(0.01, state.amps[0]);
          const harmSq = state.amps[1] ** 2 + state.amps[2] ** 2 + state.amps[3] ** 2;
          const thd = (Math.sqrt(harmSq) / fund) * 100;

          ctx.status(`Fourier Synthesis · Total Harmonic Distortion (THD) = ${thd.toFixed(1)}%`, "good");
          addReadout(ctx, [
            ["Fundamental (1f)", state.amps[0].toFixed(2)],
            ["3f / 5f / 7f", `${state.amps[1].toFixed(2)} / ${state.amps[2].toFixed(2)} / ${state.amps[3].toFixed(2)}`],
            ["THD", thd.toFixed(1) + "%"],
          ]);
        }

        render();
      },
    },

    // 6. HS AM/FM Modulation & Radio Tuning
    {
      id: "am-fm-radio",
      tier: "hs",
      icon: "📻",
      title: "AM/FM Radio Tuning",
      prompt: "Slide the tuner needle onto a carrier peak and compare AM vs FM waves!",
      speech: {
        en: "Slide the radio tuner onto a carrier peak to lock the signal and compare AM amplitude with FM frequency shifts.",
        fr: "Fais glisser le curseur sur un pic de fréquence pour capter la station et comparer l'AM à la FM.",
        zh: "拖动收音机调谐指针锁定电台载波峰值，对比调幅波的振幅变化与调频波的疏密变化。",
        yue: "拖動收音機調諧指針鎖定電台載波峰值，比較調幅 AM 同調頻 FM 嘅波形變化。",
      },
      biggerIdea: {
        summary:
          "Radio stations ride audio m(t) onto a fast carrier cos(ωc·t). AM varies carrier height; FM varies carrier frequency—making FM much tougher against static noise!",
        formula: "AM: [1 + m(t)]·cos(ωc t)   |   FM: cos(ωc t + β∫m(τ)dτ)",
        note: "Locking within ±0.8 MHz of 91.5, 98.7, or 104.3 MHz clears out the static.",
      },
      mount(ctx) {
        const svg = ctx.svg("AM FM radio spectrum and modulated carrier", "0 0 640 400");
        ctx.stage.append(svg);

        const stations = [
          { freq: 91.5, name: "91.5 Jazz", msgFreq: 2 },
          { freq: 98.7, name: "98.7 STEM", msgFreq: 3 },
          { freq: 104.3, name: "104.3 Pop", msgFreq: 4.5 },
        ];
        const state = { freq: 98.7, mod: "FM", phase: 0 };

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Top: RF Spectrum (88 .. 108 MHz)
        const sx0 = 48, sx1 = 592, syBase = 148;
        ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 136, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: sx0, y1: syBase, x2: sx1, y2: syBase, stroke: "#475569", "stroke-width": 2 });

        const fToX = (f) => sx0 + ((f - 88) / 20) * (sx1 - sx0);
        const xToF = (x) => clamp(88 + ((x - sx0) / (sx1 - sx0)) * 20, 88, 108);

        for (const st of stations) {
          const x = fToX(st.freq);
          ctx.shape(svg, "path", { d: `M ${x - 24} ${syBase} Q ${x} ${syBase - 95} ${x + 24} ${syBase}`, fill: "rgba(56, 189, 248, 0.28)", stroke: "#38bdf8", "stroke-width": 2.5 });
          ctx.shape(svg, "text", { x, y: 54, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#bae6fd", text: st.name });
        }

        const tunerLine = ctx.shape(svg, "line", { x1: fToX(state.freq), y1: 42, x2: fToX(state.freq), y2: syBase, stroke: "#facc15", "stroke-width": 3 });
        const tunerHandle = ctx.handle(svg, fToX(state.freq), 116, {
          color: "#facc15",
          r: 12,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(px) {
              state.freq = xToF(px);
              updateTuner();
            },
          },
        });

        // Bottom: Modulated Carrier & Recovered Audio
        ctx.shape(svg, "rect", { x: 32, y: 184, width: 576, height: 182, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        const modTitle = ctx.shape(svg, "text", { x: 48, y: 206, "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "FM Modulated Carrier (Gold) & Audio (Green)" });
        const carrierPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 2.2 });
        const audioPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 2.8 });

        const modChips = ctx.chipGroup(["AM", "FM"], state.mod, (v) => {
          state.mod = v;
          updateTuner();
        });
        const btnLock = ctx.btn("Tune 98.7 STEM", () => {
          state.freq = 98.7;
          ctx.sfx.chime();
          updateTuner();
        }, { primary: true });
        ctx.controls.append(modChips, btnLock);

        function nearestStation() {
          let best = stations[0];
          let minD = Infinity;
          for (const st of stations) {
            const d = Math.abs(state.freq - st.freq);
            if (d < minD) {
              minD = d;
              best = st;
            }
          }
          return { st: best, dist: minD, strength: Math.exp(-(minD * minD) / 0.35) };
        }

        function updateTuner() {
          const x = fToX(state.freq);
          tunerLine.setAttribute("x1", x.toFixed(1));
          tunerLine.setAttribute("x2", x.toFixed(1));
          moveHandle(tunerHandle, x, 116);
          modTitle.textContent = `${state.mod} Modulated RF Carrier (Gold) & Recovered Audio (Green)`;
        }

        rafLoop(ctx, (dt) => {
          state.phase += dt * 3.0;
          const { st, strength } = nearestStation();
          const locked = strength > 0.55;

          let dCar = "", dAud = "";
          for (let i = 0; i <= 150; i++) {
            const u = i / 150;
            const x = sx0 + u * (sx1 - sx0);
            const msg = Math.sin(u * Math.PI * 2 * st.msgFreq - state.phase);
            const noise = (1 - strength) * (Math.sin(i * 19.3 + state.phase * 9) * 0.7);
            const yAud = 326 - (msg * strength + noise * 0.6) * 24;

            let yCar;
            if (state.mod === "AM") {
              const env = 0.55 + 0.4 * msg * strength;
              yCar = 248 - env * Math.sin(u * Math.PI * 36) * 34;
            } else {
              const instPhase = u * Math.PI * 32 + 3.8 * strength * Math.cos(u * Math.PI * 2 * st.msgFreq - state.phase);
              yCar = 248 - Math.sin(instPhase) * 34;
            }
            dCar += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${yCar.toFixed(1)}`;
            dAud += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${yAud.toFixed(1)}`;
          }
          carrierPath.setAttribute("d", dCar);
          audioPath.setAttribute("d", dAud);

          ctx.status(
            locked
              ? `📻 Locked: ${st.name} (${state.mod}) · Signal ${(strength * 100).toFixed(0)}%`
              : `Tuning ${state.freq.toFixed(1)} MHz · Static noise — slide toward 91.5, 98.7, or 104.3`,
            locked ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Tuner Freq", state.freq.toFixed(1) + " MHz"],
            ["Station Lock", locked ? st.name : "Static / Searching", locked ? "var(--success)" : "var(--coral)"],
            ["Modulation", state.mod === "AM" ? "AM (Amplitude)" : "FM (Frequency)"],
            ["Signal SNR", (strength * 32).toFixed(1) + " dB"],
          ]);
        });

        updateTuner();
      },
    },

    // 7. UG Active Low-Pass / High-Pass Filter & Bode Plot
    {
      id: "bode-filter",
      tier: "ug",
      icon: "🎚️",
      title: "Active Filters & Bode",
      prompt: "Drag the cutoff handle fc on the Bode plot to clean noise off the signal!",
      speech: {
        en: "Drag the cutoff frequency on the Bode plot to pass clean low frequencies and block high-frequency noise.",
        fr: "Fais glisser la fréquence de coupure sur le diagramme de Bode pour éliminer le bruit haute fréquence.",
        zh: "在波特图上拖动截止频率手柄，滤除叠加在有用信号上的高频噪声。",
        yue: "喺波特圖上面拖動截止頻率手柄，隔走混入去嘅高頻雜訊。",
      },
      biggerIdea: {
        summary:
          "A 1st-order filter rolls off at −20 dB/decade past fc; a 2nd-order Sallen-Key filter rolls off twice as steeply at −40 dB/decade.",
        formula: "1st-Order LPF: |H(f)| = 1 / √(1 + (f/fc)²)   |   fc = 1/(2πRC)",
        note: "Try switching between Low-Pass (keeps 25 Hz signal) and High-Pass (keeps 400 Hz hiss).",
      },
      mount(ctx) {
        const svg = ctx.svg("Bode magnitude plot and filtered waveform", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { fc: 120, order: 2, type: "LP", phase: 0 };
        const fMin = 10, fMax = 1000;

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Top: Bode plot (x=64..588, y=52..176)
        const bx0 = 64, bx1 = 588, by0 = 52, by1 = 176;
        ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 162, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: bx0, y1: by1, x2: bx1, y2: by1, stroke: "var(--ink)", "stroke-width": 1.8 });
        ctx.shape(svg, "line", { x1: bx0, y1: by0, x2: bx0, y2: by1, stroke: "var(--ink)", "stroke-width": 1.8 });
        ctx.shape(svg, "text", { x: 58, y: 60, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, text: "0dB" });
        ctx.shape(svg, "text", { x: 58, y: 174, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, text: "-40" });
        ctx.shape(svg, "text", { x: 320, y: 50, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Bode Magnitude |H(f)| (10 Hz – 1 kHz)" });

        const fToX = (f) => bx0 + (Math.log10(f / fMin) / Math.log10(fMax / fMin)) * (bx1 - bx0);
        const xToF = (x) => fMin * Math.pow(fMax / fMin, clamp((x - bx0) / (bx1 - bx0), 0, 1));
        const bodePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });
        const fcLine = ctx.shape(svg, "line", { x1: fToX(state.fc), y1: by0, x2: fToX(state.fc), y2: by1, stroke: "#0ea5e9", "stroke-width": 2, "stroke-dasharray": "4 4" });

        // Bottom: Noisy Input (gray) vs Filtered Output (emerald)
        const wx0 = 58, wx1 = 588, wyMid = 286;
        ctx.shape(svg, "rect", { x: 32, y: 208, width: 576, height: 158, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 48, y: 228, "font-size": 11.5, "font-weight": 800, fill: "#cbd5e1", text: "Raw Noisy Signal (Slate) vs Filtered Output (Green)" });
        const rawPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#64748b", "stroke-width": 2 });
        const outPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 3.2 });

        function magAt(f) {
          const r = state.type === "LP" ? f / state.fc : state.fc / f;
          const mag1 = 1 / Math.sqrt(1 + r * r);
          return state.order === 2 ? mag1 * mag1 : mag1;
        }

        const fcHandle = ctx.handle(svg, fToX(state.fc), by0 + 25, {
          color: "#0ea5e9",
          r: 12,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(px) {
              state.fc = xToF(px);
              renderBode();
            },
          },
        });

        ctx.controls.append(
          ctx.chipGroup(
            [
              { value: "LP", label: "Low-Pass" },
              { value: "HP", label: "High-Pass" },
            ],
            state.type,
            (v) => {
              state.type = v;
              renderBode();
            },
          ),
          ctx.chipGroup(
            [
              { value: 1, label: "1st Order (−20dB/dec)" },
              { value: 2, label: "2nd Order (−40dB/dec)" },
            ],
            state.order,
            (v) => {
              state.order = Number(v);
              renderBode();
            },
          ),
        );

        function renderBode() {
          let d = "";
          for (let i = 0; i <= 80; i++) {
            const f = fMin * Math.pow(fMax / fMin, i / 80);
            const db = clamp(20 * Math.log10(Math.max(1e-3, magAt(f))), -40, 0);
            const x = fToX(f);
            const y = by0 + (-db / 40) * (by1 - by0);
            d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          bodePath.setAttribute("d", d);
          const fx = fToX(state.fc);
          const fy = by0 + (-clamp(20 * Math.log10(magAt(state.fc)), -40, 0) / 40) * (by1 - by0);
          fcLine.setAttribute("x1", fx.toFixed(1));
          fcLine.setAttribute("x2", fx.toFixed(1));
          moveHandle(fcHandle, fx, fy);
        }

        rafLoop(ctx, (dt) => {
          state.phase += dt * 2.5;
          const gSig = magAt(25);
          const gNoise = magAt(450);

          let dRaw = "", dOut = "";
          for (let i = 0; i <= 150; i++) {
            const u = i / 150;
            const x = wx0 + u * (wx1 - wx0);
            const sLow = Math.sin(u * Math.PI * 4 - state.phase);
            const sHigh = 0.45 * Math.sin(u * Math.PI * 48 - state.phase * 4);
            const yRaw = wyMid - (sLow + sHigh) * 34;
            const yOut = wyMid - (gSig * sLow + gNoise * sHigh) * 34;
            dRaw += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${yRaw.toFixed(1)}`;
            dOut += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${yOut.toFixed(1)}`;
          }
          rawPath.setAttribute("d", dRaw);
          outPath.setAttribute("d", dOut);

          const clean = gSig > 0.7 && gNoise < 0.25;
          ctx.status(
            clean
              ? `✅ Clean 25 Hz signal preserved (${(gSig * 100).toFixed(0)}%), 450 Hz noise rejected!`
              : `fc = ${state.fc.toFixed(0)} Hz · Signal ${(gSig * 100).toFixed(0)}% · Noise ${(gNoise * 100).toFixed(0)}%`,
            clean ? "good" : "",
          );
          addReadout(ctx, [
            ["Cutoff fc", state.fc.toFixed(0) + " Hz"],
            ["Slope", state.order === 2 ? "−40 dB/decade" : "−20 dB/decade"],
            ["25 Hz Gain", (20 * Math.log10(gSig)).toFixed(1) + " dB"],
            ["450 Hz Noise", (20 * Math.log10(gNoise)).toFixed(1) + " dB"],
          ]);
        });

        renderBode();
      },
    },

    // 8. UG Power Electronics: Buck / Boost PWM
    {
      id: "buck-boost-pwm",
      tier: "ug",
      icon: "🔋",
      title: "Buck / Boost PWM",
      prompt: "Drag the PWM duty-cycle handle D to regulate Vout and watch inductor ripple!",
      speech: {
        en: "Drag the PWM duty cycle to step voltage down in Buck mode or step voltage up in Boost mode.",
        fr: "Fais glisser le rapport cyclique PWM pour abaisser la tension en Buck ou l'élever en Boost.",
        zh: "拖动 PWM 占空比手柄，在降压或升压拓扑下调节输出电压与电感三角纹波电流。",
        yue: "拖動 PWM 佔空比手柄，喺降壓或者升壓模式調節輸出電壓同電感電流紋波。",
      },
      biggerIdea: {
        summary:
          "By inductor volt-second balance over one switching period T, a Buck converter outputs Vout = D·Vin, while a Boost converter steps up to Vout = Vin / (1 − D).",
        formula: "Buck: Vout = D · Vin   |   Boost: Vout = Vin / (1 − D)",
        note: "Inductor current ramps linearly upward while the MOSFET conducts and downward while the diode freewheels.",
      },
      mount(ctx) {
        const svg = ctx.svg("Buck and Boost PWM converter", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { mode: "buck", duty: 0.5 };
        const Vin = 12.0;

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Top: Simplified converter schematic + live Vout bar
        ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 112, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "rect", { x: 54, y: 66, width: 72, height: 48, rx: 10, fill: "#fef3c7", stroke: "#d97706", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 90, y: 95, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#0f172a", text: "12 V In" });
        ctx.shape(svg, "line", { x1: 126, y1: 90, x2: 472, y2: 90, stroke: "#d97706", "stroke-width": 4 });
        const swBox = ctx.shape(svg, "rect", { x: 188, y: 68, width: 88, height: 44, rx: 10, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 2.2 });
        const swLbl = ctx.shape(svg, "text", { x: 232, y: 94, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: "MOSFET" });
        ctx.shape(svg, "rect", { x: 318, y: 72, width: 92, height: 36, rx: 10, fill: "#ede9fe", stroke: "#7c3aed", "stroke-width": 2.2 });
        ctx.shape(svg, "text", { x: 364, y: 94, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: "Inductor L" });
        ctx.shape(svg, "rect", { x: 472, y: 60, width: 112, height: 60, rx: 12, fill: "#dcfce7", stroke: "#16a34a", "stroke-width": 2.5 });
        const voutTxt = ctx.shape(svg, "text", { x: 528, y: 96, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#0f172a", text: "6.0 V" });

        // Bottom: PWM Gate Pulse & Inductor Ripple I_L (two cycles)
        const gx0 = 64, gx1 = 584;
        ctx.shape(svg, "rect", { x: 32, y: 160, width: 576, height: 206, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 52, y: 184, "font-size": 12, "font-weight": 800, fill: "#38bdf8", text: "PWM Gate Pulse (Drag Duty Handle D)" });
        ctx.shape(svg, "text", { x: 52, y: 274, "font-size": 12, "font-weight": 800, fill: "#facc15", text: "Inductor Current Ripple I_L(t)" });
        const pwmPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
        const ilPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3.2 });

        const periodW = (gx1 - gx0) / 2;
        const dutyHandle = ctx.handle(svg, gx0 + state.duty * periodW, 218, {
          color: "#38bdf8",
          r: 12,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(px) {
              state.duty = clamp((px - gx0) / periodW, 0.15, 0.85);
              render();
            },
          },
        });

        ctx.controls.append(
          ctx.chipGroup(
            [
              { value: "buck", label: "Buck (Step-Down)" },
              { value: "boost", label: "Boost (Step-Up)" },
            ],
            state.mode,
            (v) => {
              state.mode = v;
              render();
            },
          ),
          ctx.btn("Duty D = 50%", () => {
            state.duty = 0.5;
            ctx.sfx.pop();
            render();
          }),
        );

        function render() {
          const D = state.duty;
          const vout = state.mode === "buck" ? D * Vin : Vin / (1 - D);
          const iLoad = vout / 12; // 12 ohm load
          const ripple = state.mode === "buck" ? (Vin - vout) * D * 0.45 : Vin * D * 0.45;
          const iAvg = state.mode === "buck" ? iLoad : iLoad / (1 - D);

          voutTxt.textContent = vout.toFixed(1) + " V";
          swLbl.textContent = state.mode === "buck" ? "Buck SW" : "Boost SW";
          swBox.setAttribute("fill", state.mode === "buck" ? "#e0f2fe" : "#ffedd5");

          // Two PWM periods
          const hiY = 196, loY = 242;
          let dPwm = `M ${gx0} ${loY} L ${gx0} ${hiY}`;
          for (let c = 0; c < 2; c++) {
            const sx = gx0 + c * periodW;
            const ex = sx + D * periodW;
            const nx = sx + periodW;
            dPwm += ` L ${ex.toFixed(1)} ${hiY} L ${ex.toFixed(1)} ${loY} L ${nx.toFixed(1)} ${loY}`;
            if (c === 0) dPwm += ` L ${nx.toFixed(1)} ${hiY}`;
          }
          pwmPath.setAttribute("d", dPwm);

          // Triangle I_L waveform
          const iMidY = 318;
          const ampPx = clamp(ripple * 18, 6, 36);
          let dIl = `M ${gx0} ${(iMidY + ampPx).toFixed(1)}`;
          for (let c = 0; c < 2; c++) {
            const sx = gx0 + c * periodW;
            const ex = sx + D * periodW;
            const nx = sx + periodW;
            dIl += ` L ${ex.toFixed(1)} ${(iMidY - ampPx).toFixed(1)} L ${nx.toFixed(1)} ${(iMidY + ampPx).toFixed(1)}`;
          }
          ilPath.setAttribute("d", dIl);

          moveHandle(dutyHandle, gx0 + D * periodW, 219);

          ctx.status(`${state.mode.toUpperCase()} · Duty D = ${(D * 100).toFixed(0)}% · Vout = ${vout.toFixed(2)} V`, "good");
          addReadout(ctx, [
            ["Topology", state.mode === "buck" ? "Buck (D·Vin)" : "Boost (Vin/(1−D))"],
            ["Duty Cycle D", (D * 100).toFixed(0) + "%"],
            ["Output Vout", vout.toFixed(2) + " V", "var(--success)"],
            ["Avg / Ripple I_L", `${iAvg.toFixed(2)} A / ±${ripple.toFixed(2)} A`],
          ]);
        }

        render();
      },
    },

    // 9. MS Control Systems: PID & s-Plane Poles
    {
      id: "pid-control",
      tier: "ms",
      icon: "🎯",
      title: "PID Control & s-Plane",
      prompt: "Drag the target setpoint and tune Kp/Kd to see step overshoot & s-plane poles!",
      speech: {
        en: "Drag the target setpoint and tune PID gains to tame overshoot and move poles safely into the left half plane.",
        fr: "Déplace la consigne et règle les gains PID pour réduire le dépassement et stabiliser les pôles.",
        zh: "拖动目标设定值并调节 PID 增益，观察阶跃超调量与 s 平面闭环极点位置的变化。",
        yue: "拖動目標設定值再調校 PID 增益，睇吓階躍響應超調同埋 s 平面極點點樣郁動。",
      },
      biggerIdea: {
        summary:
          "Closed-loop poles s = σ ± jω govern transient response: negative real part (Re(s) < 0, Left Half-Plane) gives exponential decay; imaginary part ω gives oscillation.",
        formula: "u(t) = Kp·e + Ki∫e dt + Kd·de/dt   |   Re(s) < 0 => Stable",
        note: "Increasing derivative damping Kd shifts poles leftward and reduces overshoot!",
      },
      mount(ctx) {
        const svg = ctx.svg("PID step response and s-plane pole plot", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { setpoint: 1.0, kp: 8.0, ki: 2.0, kd: 2.6 };

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Left: Step Response (x=54..382, y=60..326)
        const tx0 = 56, tx1 = 382, ty0 = 64, ty1 = 326;
        ctx.shape(svg, "rect", { x: 32, y: 36, width: 368, height: 328, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 216, y: 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Closed-Loop Step Response y(t)" });
        ctx.shape(svg, "line", { x1: tx0, y1: ty1, x2: tx1, y2: ty1, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "line", { x1: tx0, y1: ty0, x2: tx0, y2: ty1, stroke: "var(--ink)", "stroke-width": 2 });

        const spLine = ctx.shape(svg, "line", { x1: tx0, y1: 180, x2: tx1, y2: 180, stroke: "#16a34a", "stroke-width": 2, "stroke-dasharray": "6 5" });
        const respPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#0ea5e9", "stroke-width": 3.5 });

        // Right: s-Plane (Re vs Im)
        const sx0 = 414, sx1 = 594, sy0 = 64, sy1 = 326;
        const sOriginX = 548, sOriginY = 195; // Re=0 line near right so LHP is big
        ctx.shape(svg, "rect", { x: 408, y: 36, width: 200, height: 328, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 508, y: 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "s-Plane Poles (LHP Stable)" });
        ctx.shape(svg, "rect", { x: sOriginX, y: sy0, width: sx1 - sOriginX, height: sy1 - sy0, fill: "rgba(239, 68, 68, 0.16)" });
        ctx.shape(svg, "line", { x1: sx0, y1: sOriginY, x2: sx1, y2: sOriginY, stroke: "#475569", "stroke-width": 1.5 });
        ctx.shape(svg, "line", { x1: sOriginX, y1: sy0, x2: sOriginX, y2: sy1, stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "4 4" });
        const poleMarkers = [0, 1, 2].map((idx) =>
          ctx.shape(svg, "text", {
            x: sOriginX - 30,
            y: sOriginY,
            "text-anchor": "middle",
            "font-size": 18,
            "font-weight": 900,
            fill: idx === 0 ? "#4ade80" : "#38bdf8",
            text: "×",
          }),
        );

        const yToVal = (y) => clamp(((ty1 - y) / (ty1 - ty0)) * 1.8, 0.3, 1.4);
        const valToY = (v) => ty1 - clamp(v / 1.8, 0, 1.05) * (ty1 - ty0);

        const spHandle = ctx.handle(svg, tx1 - 24, valToY(state.setpoint), {
          color: "#16a34a",
          r: 11,
          hitR: 25,
          pulse: true,
          onDrag: {
            onMove(_, py) {
              state.setpoint = yToVal(py);
              render();
            },
          },
        });

        ctx.controls.append(
          ctx.chipGroup(
            [
              { value: "under", label: "Underdamped" },
              { value: "crit", label: "Crisp PID" },
              { value: "over", label: "Overdamped" },
            ],
            "crit",
            (v) => {
              if (v === "under") {
                state.kp = 16;
                state.ki = 4;
                state.kd = 0.7;
              } else if (v === "crit") {
                state.kp = 8;
                state.ki = 2;
                state.kd = 4.2;
              } else {
                state.kp = 4;
                state.ki = 1;
                state.kd = 7.0;
              }
              render();
            },
          ),
          ctx.btn("Boost Kd (+Damping)", () => {
            state.kd = clamp(state.kd + 1.2, 0.2, 9.0);
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("Boost Kp (+Speed)", () => {
            state.kp = clamp(state.kp + 3.0, 2.0, 22.0);
            ctx.sfx.pop();
            render();
          }),
        );

        function render() {
          // Simulate plant: y'' + 1.2 y' + 1.0 y = u(t)
          // u = kp*e + ki*intE - kd*y'
          const dt = 0.02;
          const tEnd = 5.0;
          const steps = Math.round(tEnd / dt);
          let y = 0, yd = 0, intE = 0, maxY = 0;
          let d = "";
          for (let i = 0; i <= steps; i++) {
            const e = state.setpoint - y;
            intE += e * dt;
            const u = state.kp * e + state.ki * intE - state.kd * yd;
            const ydd = u - 1.2 * yd - y;
            yd += ydd * dt;
            y += yd * dt;
            if (y > maxY) maxY = y;
            const px = tx0 + (i / steps) * (tx1 - tx0);
            const py = valToY(y);
            d += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
          }
          respPath.setAttribute("d", d);

          const spy = valToY(state.setpoint);
          spLine.setAttribute("y1", spy.toFixed(1));
          spLine.setAttribute("y2", spy.toFixed(1));
          moveHandle(spHandle, tx1 - 24, spy);

          // Solve 3rd-order characteristic cubic: s^3 + (1.2 + kd)s^2 + (1 + kp)s + ki = 0
          const a2 = 1.2 + state.kd;
          const a1 = 1.0 + state.kp;
          const a0 = state.ki;
          const poly = (s) => ((s + a2) * s + a1) * s + a0;
          let lo = -30, hi = 5;
          for (let step = 0; step < 50; step++) {
            const mid = 0.5 * (lo + hi);
            if (poly(mid) <= 0) lo = mid;
            else hi = mid;
          }
          const r1 = 0.5 * (lo + hi);
          const b1 = a2 + r1;
          const b0 = a1 + r1 * b1;
          const disc = b1 * b1 - 4 * b0;
          const p1 = { re: r1, im: 0 };
          let p2, p3;
          if (disc >= 0) {
            p2 = { re: (-b1 + Math.sqrt(disc)) / 2, im: 0 };
            p3 = { re: (-b1 - Math.sqrt(disc)) / 2, im: 0 };
          } else {
            p2 = { re: -b1 / 2, im: Math.sqrt(-disc) / 2 };
            p3 = { re: -b1 / 2, im: -Math.sqrt(-disc) / 2 };
          }

          [p1, p2, p3].forEach((p, idx) => {
            const px = clamp(sOriginX + p.re * 18, sx0 + 12, sx1 - 12);
            const py = clamp(sOriginY - p.im * 22, sy0 + 16, sy1 - 16);
            poleMarkers[idx].setAttribute("x", px.toFixed(1));
            poleMarkers[idx].setAttribute("y", (py + 6).toFixed(1));
          });

          const overshoot = Math.max(0, ((maxY - state.setpoint) / state.setpoint) * 100);
          const allStable = p1.re < 0 && p2.re < 0 && p3.re < 0;
          ctx.status(
            `Setpoint = ${state.setpoint.toFixed(2)} · Overshoot = ${overshoot.toFixed(1)}% · 3 Poles in ${allStable ? "LHP ✓" : "RHP ⚠️"}`,
            allStable && overshoot < 8 ? "good" : "warn",
          );
          addReadout(ctx, [
            ["PID Gains", `Kp=${state.kp.toFixed(1)}, Ki=${state.ki.toFixed(1)}, Kd=${state.kd.toFixed(1)}`],
            ["Overshoot", overshoot.toFixed(1) + "%", overshoot < 8 ? "var(--success)" : "var(--coral)"],
            ["Integrator Pole", `s1 = ${p1.re.toFixed(2)}`],
            ["Oscillatory Poles", `${p2.re.toFixed(2)} ± j${Math.abs(p2.im).toFixed(2)}`],
          ]);
        }

        render();
      },
    },

    // 10. MS RF Antennas & Standing Waves
    {
      id: "rf-antennas",
      tier: "ms",
      icon: "📡",
      title: "RF Antennas & VSWR",
      prompt: "Drag dipole length toward 0.50λ to eliminate standing waves & focus the lobe!",
      speech: {
        en: "Resize the dipole antenna toward half a wavelength to minimize VSWR reflection and radiate maximum power.",
        fr: "Ajuste le dipôle vers une demi-longueur d'onde pour minimiser le TOS et maximiser le rayonnement.",
        zh: "把偶极子天线臂长调节到半波长附近，降低驻波比反射并增强辐射方向图。",
        yue: "將偶極天線長度調去半波長附近，減低駐波比反射同時集中輻射能量。",
      },
      biggerIdea: {
        summary:
          "A half-wave dipole (L = 0.50λ) cancels reactive impedance (X ≈ 0, R_r ≈ 73 Ω), closely matching a 50 Ω coax feedline for low VSWR and clean figure-8 radiation.",
        formula: "Γ = (Z_A − Z0)/(Z_A + Z0)   |   VSWR = (1 + |Γ|) / (1 − |Γ|)",
        note: "A quarter-wave stub match cancels remaining mismatch reactance to pull VSWR toward 1.0.",
      },
      mount(ctx) {
        const svg = ctx.svg("RF dipole standing wave and polar radiation lobe", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { lenLambda: 0.34, stub: false, phase: 0 };

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Left: Coax Standing Wave & Dipole Rods
        ctx.shape(svg, "rect", { x: 32, y: 36, width: 316, height: 328, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 190, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Feedline Standing Wave & Dipole" });
        ctx.shape(svg, "line", { x1: 56, y1: 200, x2: 266, y2: 200, stroke: "#475569", "stroke-width": 2 });
        const swPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3 });

        // Dipole vertical arms at x=286
        const rodTop = ctx.shape(svg, "line", { x1: 286, y1: 192, x2: 286, y2: 110, stroke: "#facc15", "stroke-width": 7, "stroke-linecap": "round" });
        const rodBot = ctx.shape(svg, "line", { x1: 286, y1: 208, x2: 286, y2: 290, stroke: "#facc15", "stroke-width": 7, "stroke-linecap": "round" });
        const lenTxt = ctx.shape(svg, "text", { x: 286, y: 344, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#facc15", text: "L = 0.50λ" });

        // Right: Polar Radiation Pattern (cx=482, cy=205)
        const pcx = 482, pcy = 205;
        ctx.shape(svg, "rect", { x: 364, y: 36, width: 242, height: 328, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: pcx, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Polar Radiation Pattern" });
        [35, 70, 100].forEach((r) => ctx.shape(svg, "circle", { cx: pcx, cy: pcy, r, fill: "none", stroke: "var(--line)", "stroke-width": 1.3 }));
        const lobePath = ctx.shape(svg, "path", { d: "", fill: "rgba(14, 165, 233, 0.25)", stroke: "#0284c7", "stroke-width": 3 });

        const lenToY = (l) => 190 - ((l - 0.15) / 0.7) * 110;
        const yToLen = (y) => clamp(0.15 + ((190 - y) / 110) * 0.7, 0.15, 0.85);

        const lenHandle = ctx.handle(svg, 286, lenToY(state.lenLambda), {
          color: "#facc15",
          r: 12,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(_, py) {
              state.lenLambda = yToLen(py);
              updateStatic();
            },
          },
        });

        const btnStub = ctx.btn("Stub Match: OFF", () => {
          state.stub = !state.stub;
          btnStub.textContent = "Stub Match: " + (state.stub ? "ON" : "OFF");
          ctx.sfx.pop();
          updateStatic();
        });
        const btnTune = ctx.btn("Tune λ/2 (0.50λ)", () => {
          state.lenLambda = 0.5;
          ctx.sfx.win();
          updateStatic();
        }, { primary: true });
        ctx.controls.append(btnStub, btnTune);

        function calcMetrics() {
          const dL = state.lenLambda - 0.5;
          const R = clamp(73 * Math.pow(state.lenLambda / 0.5, 2.2), 12, 180);
          const X = state.stub ? dL * 40 : dL * 460;
          const z0 = 50;
          const num = Math.hypot(R - z0, X);
          const den = Math.hypot(R + z0, X);
          const gamma = clamp(num / den, 0.02, 0.96);
          const vswr = (1 + gamma) / (1 - gamma);
          const eff = (1 - gamma * gamma) * 100;
          return { R, X, gamma, vswr, eff };
        }

        function updateStatic() {
          const topY = lenToY(state.lenLambda);
          const span = 192 - topY;
          rodTop.setAttribute("y2", topY.toFixed(1));
          rodBot.setAttribute("y2", (208 + span).toFixed(1));
          moveHandle(lenHandle, 286, topY);
          lenTxt.textContent = `L = ${state.lenLambda.toFixed(2)} λ`;

          const m = calcMetrics();
          const scale = (m.eff / 100) * 95;
          let dLobe = "";
          for (let i = 0; i <= 72; i++) {
            const ang = (i / 72) * Math.PI * 2;
            const pattern = Math.pow(Math.abs(Math.cos(ang)), state.lenLambda > 0.65 ? 0.7 : 1.1);
            const r = pattern * scale;
            const x = pcx + Math.cos(ang) * r;
            const y = pcy + Math.sin(ang) * r;
            dLobe += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          lobePath.setAttribute("d", dLobe + " Z");

          ctx.status(
            m.vswr < 1.6
              ? `📡 Tuned! VSWR = ${m.vswr.toFixed(2)} : 1 · ${m.eff.toFixed(0)}% Radiated`
              : `Mismatch! VSWR = ${m.vswr.toFixed(2)} : 1 · Reflected wave bouncing back!`,
            m.vswr < 1.6 ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Dipole Length", state.lenLambda.toFixed(2) + " λ"],
            ["Antenna Z_A", `${m.R.toFixed(0)} ${m.X >= 0 ? "+" : "−"} j${Math.abs(m.X).toFixed(0)} Ω`],
            ["VSWR", m.vswr.toFixed(2) + " : 1", m.vswr < 1.6 ? "var(--success)" : "var(--coral)"],
            ["Radiated Power", m.eff.toFixed(1) + "%"],
          ]);
        }

        rafLoop(ctx, (dt) => {
          state.phase += dt * 4.5;
          const m = calcMetrics();
          let d = "";
          for (let i = 0; i <= 90; i++) {
            const u = i / 90;
            const x = 56 + u * 210;
            const fwd = Math.sin(u * 14 - state.phase);
            const ref = m.gamma * Math.sin(u * 14 + state.phase);
            const y = 200 - (fwd + ref) * 28;
            d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          swPath.setAttribute("d", d);
        });

        updateStatic();
      },
    },

    // 11. PhD Semiconductor PN Junction & Band Diagram
    {
      id: "pn-junction",
      tier: "phd",
      icon: "🔬",
      title: "PN Junction & Bands",
      prompt: "Drag bias voltage Va to bend Ec/Ev bands, shrink depletion W, and turn on current!",
      speech: {
        en: "Forward bias shrinks the depletion barrier and lowers the energy bands so carriers flood across the junction.",
        fr: "La polarisation directe rétrécit la zone de déplétion et abaisse la barrière énergétique pour laisser passer le courant.",
        zh: "正向偏置电压会压窄耗尽层并降低能带势垒，使载流子大量越过 PN 结形成指数级电流。",
        yue: "正向偏壓會縮窄耗盡層兼降低能帶勢壘，令載流子湧過 PN 結產生指數級電流。",
      },
      biggerIdea: {
        summary:
          "At zero bias, built-in potential Vbi creates a depletion barrier W. Reverse bias (Va < 0) widens W; forward bias (Va > 0) lowers the barrier q(Vbi − Va) for exponential Shockley injection.",
        formula: "W(Va) = √(2ε(Vbi − Va)(Na+Nd)/(q·Na·Nd))   |   I = Is(e^(Va/nVt) − 1)",
        note: "Heavier doping increases Vbi slightly and makes the depletion width thinner.",
      },
      mount(ctx) {
        const svg = ctx.svg("Semiconductor PN junction bands and I-V curve", "0 0 640 400");
        ctx.stage.append(svg);

        const state = { va: 0.45, doping: "med" };

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        // Top-left: PN Physical Block + Depletion Width W
        ctx.shape(svg, "rect", { x: 32, y: 34, width: 326, height: 112, rx: 14, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "rect", { x: 46, y: 54, width: 149, height: 68, rx: 8, fill: "#fee2e2", stroke: "#ef4444", "stroke-width": 2 });
        ctx.shape(svg, "rect", { x: 195, y: 54, width: 149, height: 68, rx: 8, fill: "#dbeafe", stroke: "#2563eb", "stroke-width": 2 });
        const depZone = ctx.shape(svg, "rect", { x: 170, y: 54, width: 50, height: 68, fill: "#94a3b8", opacity: 0.65 });
        ctx.shape(svg, "text", { x: 80, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#991b1b", text: "P-Type" });
        ctx.shape(svg, "text", { x: 310, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#1e40af", text: "N-Type" });
        const wLbl = ctx.shape(svg, "text", { x: 195, y: 138, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, text: "Depletion W = 0.50 µm" });

        // Bottom-left: Energy Band Diagram (Ec, Ev, Ef)
        ctx.shape(svg, "rect", { x: 32, y: 158, width: 326, height: 206, rx: 14, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 195, y: 180, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Energy Band Bending (Ec, Ef, Ev)" });
        const ecPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3 });
        const evPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#f97316", "stroke-width": 3 });
        const efP = ctx.shape(svg, "line", { x1: 50, y1: 270, x2: 185, y2: 270, stroke: "#4ade80", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
        const efN = ctx.shape(svg, "line", { x1: 205, y1: 270, x2: 340, y2: 270, stroke: "#4ade80", "stroke-width": 1.8, "stroke-dasharray": "5 4" });

        // Right: Shockley I-V Curve (Va = -3 .. +0.85 V)
        const ix0 = 392, ix1 = 592, iy0 = 64, iy1 = 330;
        const iZeroX = 515, iZeroY = 278;
        ctx.shape(svg, "rect", { x: 372, y: 34, width: 236, height: 330, rx: 14, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 490, y: 54, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Shockley I-V (Drag Bias Va)" });
        ctx.shape(svg, "line", { x1: ix0, y1: iZeroY, x2: ix1, y2: iZeroY, stroke: "var(--ink)", "stroke-width": 1.8 });
        ctx.shape(svg, "line", { x1: iZeroX, y1: iy0, x2: iZeroX, y2: iy1, stroke: "var(--ink)", "stroke-width": 1.8 });
        const ivPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });

        const vaToX = (v) => (v < 0 ? iZeroX + (v / 3.0) * (iZeroX - ix0) : iZeroX + (v / 0.85) * (ix1 - iZeroX));
        const xToVa = (x) => (x < iZeroX ? clamp(((x - iZeroX) / (iZeroX - ix0)) * 3.0, -3.0, 0) : clamp(((x - iZeroX) / (ix1 - iZeroX)) * 0.85, 0, 0.85));

        function currentMa(v) {
          const is = state.doping === "light" ? 2e-10 : state.doping === "med" ? 1e-9 : 5e-9;
          return is * (Math.exp(v / 0.042) - 1) * 1000;
        }

        const vaHandle = ctx.handle(svg, vaToX(state.va), iZeroY, {
          color: "#7c3aed",
          r: 12,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(px) {
              state.va = xToVa(px);
              render();
            },
          },
        });

        ctx.controls.append(
          ctx.chipGroup(
            [
              { value: "light", label: "Light Doping" },
              { value: "med", label: "Medium" },
              { value: "heavy", label: "Heavy" },
            ],
            state.doping,
            (v) => {
              state.doping = v;
              render();
            },
          ),
          ctx.btn("Forward (+0.7 V)", () => {
            state.va = 0.7;
            ctx.sfx.chime();
            render();
          }, { primary: true }),
          ctx.btn("Reverse (−2.0 V)", () => {
            state.va = -2.0;
            ctx.sfx.pop();
            render();
          }),
        );

        function render() {
          const vbi = state.doping === "light" ? 0.68 : state.doping === "med" ? 0.76 : 0.84;
          const dopScale = state.doping === "light" ? 1.4 : state.doping === "med" ? 1.0 : 0.68;
          const barrier = Math.max(0.04, vbi - state.va);
          const wUm = 0.45 * dopScale * Math.sqrt(barrier / vbi);
          const wPx = clamp(wUm * 76, 12, 130);

          depZone.setAttribute("x", (195 - wPx / 2).toFixed(1));
          depZone.setAttribute("width", wPx.toFixed(1));
          wLbl.textContent = `Depletion Width W = ${wUm.toFixed(2)} µm`;

          // Energy bands: P-side higher than N-side by barrier
          const drop = clamp(barrier * 44, 4, 118);
          const yMid = 265;
          const ecLeft = yMid - 42 - drop / 2;
          const ecRight = yMid - 42 + drop / 2;
          const evLeft = ecLeft + 46;
          const evRight = ecRight + 46;

          ecPath.setAttribute("d", `M 50 ${ecLeft.toFixed(1)} L 155 ${ecLeft.toFixed(1)} C 195 ${ecLeft.toFixed(1)}, 195 ${ecRight.toFixed(1)}, 235 ${ecRight.toFixed(1)} L 340 ${ecRight.toFixed(1)}`);
          evPath.setAttribute("d", `M 50 ${evLeft.toFixed(1)} L 155 ${evLeft.toFixed(1)} C 195 ${evLeft.toFixed(1)}, 195 ${evRight.toFixed(1)}, 235 ${evRight.toFixed(1)} L 340 ${evRight.toFixed(1)}`);
          efP.setAttribute("y1", (evLeft - 10).toFixed(1));
          efP.setAttribute("y2", (evLeft - 10).toFixed(1));
          efN.setAttribute("y1", (ecRight + 10).toFixed(1));
          efN.setAttribute("y2", (ecRight + 10).toFixed(1));

          // I-V curve
          let dIv = "";
          for (let i = 0; i <= 70; i++) {
            const v = -3.0 + (i / 70) * 3.85;
            const im = clamp(currentMa(v), -2, 80);
            const x = vaToX(v);
            const y = iZeroY - (im / 80) * (iZeroY - iy0);
            dIv += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
          }
          ivPath.setAttribute("d", dIv);

          const iNow = currentMa(state.va);
          const hx = vaToX(state.va);
          const hy = iZeroY - (clamp(iNow, -2, 80) / 80) * (iZeroY - iy0);
          moveHandle(vaHandle, hx, hy);

          ctx.status(
            state.va > 0.55
              ? `⚡ Forward Conducting! Va = +${state.va.toFixed(2)} V · I = ${iNow.toFixed(1)} mA`
              : state.va < 0
                ? `Reverse Bias (${state.va.toFixed(2)} V) · Wide depletion blocks current`
                : `Bias Va = +${state.va.toFixed(2)} V · Barrier = ${barrier.toFixed(2)} eV`,
            state.va > 0.55 ? "good" : "warn",
          );
          addReadout(ctx, [
            ["Applied Bias Va", (state.va >= 0 ? "+" : "") + state.va.toFixed(2) + " V"],
            ["Barrier Height", barrier.toFixed(2) + " eV"],
            ["Depletion W", wUm.toFixed(2) + " µm"],
            ["Diode Current", iNow.toFixed(2) + " mA", iNow > 5 ? "var(--success)" : undefined],
          ]);
        }

        render();
      },
    },

    // 12. PhD Smart Grid Optimal Power Flow (OPF)
    {
      id: "smart-grid-opf",
      tier: "phd",
      icon: "🌐",
      title: "Smart Grid OPF",
      prompt: "Dispatch Solar, Wind, Hydro & Gas to meet 240 MW demand with zero line overloads!",
      speech: {
        en: "Balance the four generators across the ring grid to serve all city demand at lowest cost without overloading any line.",
        fr: "Répartis la production des quatre centrales sur le réseau bouclé pour satisfaire la demande au moindre coût sans surcharge.",
        zh: "在环形电网中调度光伏、风电、水电与燃气出力，以最低成本满足总负荷并防止输电线路热过载。",
        yue: "喺環形電網入面調度太陽能、風力、水電同燃氣發電量，用最低成本滿足負荷同時避免輸電線過載。",
      },
      biggerIdea: {
        summary:
          "DC Optimal Power Flow minimizes total fuel cost Σ c_i·P_i subject to power balance (Σ P_gen = Σ P_load) and linearized Kirchhoff angle flows P_ij = B_ij(θ_i − θ_j) ≤ P_max.",
        formula: "min Σ c_i·P_i   s.t.  B·θ = P_gen − P_load ,  |P_ij| ≤ 100 MW",
        note: "Clean renewables are cheapest ($0–15/MWh), but pushing too much through one corner overloads transmission lines!",
      },
      mount(ctx) {
        const svg = ctx.svg("4-bus smart grid DC optimal power flow", "0 0 640 400");
        ctx.stage.append(svg);

        // 4-bus ring + diagonal 1-3: Loads [20, 90, 90, 40] = 240 MW total
        const loads = [20, 90, 90, 40];
        const gens = [
          { name: "Solar", bus: 0, x: 145, y: 105, max: 110, cost: 8, mw: 70, color: "#eab308" },
          { name: "Wind", bus: 1, x: 495, y: 105, max: 110, cost: 12, mw: 60, color: "#0ea5e9" },
          { name: "Hydro", bus: 2, x: 495, y: 295, max: 100, cost: 22, mw: 60, color: "#16a34a" },
          { name: "Gas", bus: 3, x: 145, y: 295, max: 120, cost: 65, mw: 50, color: "#f97316" },
        ];
        // Lines: [u, v, susceptance b, limitMW]
        const linesSpec = [
          [0, 1, 10, 100],
          [1, 2, 10, 100],
          [2, 3, 10, 100],
          [3, 0, 10, 100],
          [0, 2, 8, 100],
        ];

        ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

        const lineVisuals = linesSpec.map(([u, v]) => {
          const a = gens[u], b = gens[v];
          const path = ctx.shape(svg, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#16a34a", "stroke-width": 6, "stroke-linecap": "round" });
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          const badge = ctx.shape(svg, "rect", { x: mx - 47, y: my - 12, width: 94, height: 24, rx: 8, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 1.5 });
          const txt = ctx.shape(svg, "text", { x: mx, y: my + 4, "text-anchor": "middle", "font-size": 10, "font-weight": 800, text: "0 MW" });
          return { path, badge, txt };
        });

        // Interactive +/- dispatch cards at each bus
        const busCards = gens.map((g, idx) => {
          const grp = ctx.shape(svg, "g", {});
          ctx.shape(grp, "rect", { x: g.x - 86, y: g.y - 44, width: 172, height: 88, rx: 14, fill: "var(--surface)", stroke: g.color, "stroke-width": 2.5 });
          ctx.shape(grp, "text", { x: g.x, y: g.y - 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, text: `Bus ${idx + 1} · ${g.name} ($${g.cost})` });
          const valTxt = ctx.shape(grp, "text", { x: g.x, y: g.y + 4, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ink)", text: `${g.mw} MW` });
          ctx.shape(grp, "text", { x: g.x, y: g.y + 24, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--muted)", text: `Load: ${loads[idx]} MW · Max ${g.max}` });

          // − button
          const minus = ctx.shape(grp, "g", { style: "cursor: pointer" });
          ctx.shape(minus, "circle", { cx: g.x - 62, cy: g.y + 4, r: 16, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 1.8 });
          ctx.shape(minus, "text", { x: g.x - 62, y: g.y + 9, "text-anchor": "middle", "font-size": 16, "font-weight": 900, text: "−" });
          minus.addEventListener("click", () => {
            g.mw = clamp(g.mw - 10, 0, g.max);
            ctx.sfx.pop();
            solveOPF();
          });

          // + button
          const plus = ctx.shape(grp, "g", { style: "cursor: pointer" });
          ctx.shape(plus, "circle", { cx: g.x + 62, cy: g.y + 4, r: 16, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 1.8 });
          ctx.shape(plus, "text", { x: g.x + 62, y: g.y + 9, "text-anchor": "middle", "font-size": 16, "font-weight": 900, text: "+" });
          plus.addEventListener("click", () => {
            g.mw = clamp(g.mw + 10, 0, g.max);
            ctx.sfx.pop();
            solveOPF();
          });

          return { valTxt };
        });

        ctx.controls.append(
          ctx.btn("Solve Min-Cost OPF", () => {
            // True constrained DC-OPF optimum under 100 MW line limit: Solar 110, Wind 110, Hydro 20, Gas 0 -> $2,640/hr
            gens[0].mw = 110;
            gens[1].mw = 110;
            gens[2].mw = 20;
            gens[3].mw = 0;
            ctx.sfx.win();
            solveOPF();
          }, { primary: true }),
          ctx.btn("Test Congestion", () => {
            gens[0].mw = 110;
            gens[1].mw = 10;
            gens[2].mw = 10;
            gens[3].mw = 110;
            ctx.sfx.boing();
            solveOPF();
          }),
          ctx.btn("Reset", () => {
            gens[0].mw = 70;
            gens[1].mw = 60;
            gens[2].mw = 60;
            gens[3].mw = 50;
            ctx.sfx.pop();
            solveOPF();
          }),
        );

        function solveOPF() {
          const totalGen = gens.reduce((s, g) => s + g.mw, 0);
          const totalLoad = loads.reduce((s, l) => s + l, 0);
          const mismatch = totalGen - totalLoad;
          // Net injection P_inj at each bus (Bus 3 slack absorbs imbalance for DC power flow angle calc)
          const pInj = gens.map((g, i) => g.mw - loads[i]);

          // Build 3x3 B-matrix for buses 0, 1, 2 (reference slack bus 3: theta_3 = 0)
          const B = [
            [0, 0, 0],
            [0, 0, 0],
            [0, 0, 0],
          ];
          for (const [u, v, b] of linesSpec) {
            if (u < 3) B[u][u] += b;
            if (v < 3) B[v][v] += b;
            if (u < 3 && v < 3) {
              B[u][v] -= b;
              B[v][u] -= b;
            }
          }
          const angles3 = solveLinear(B, [pInj[0], pInj[1], pInj[2]]) || [0, 0, 0];
          const theta = [angles3[0], angles3[1], angles3[2], 0];

          let overloads = 0;
          linesSpec.forEach(([u, v, b, lim], idx) => {
            const pFlow = b * (theta[u] - theta[v]);
            const pct = (Math.abs(pFlow) / lim) * 100;
            const lv = lineVisuals[idx];
            const color = pct > 100 ? "#ef4444" : pct > 80 ? "#f59e0b" : "#16a34a";
            if (pct > 100) overloads++;
            lv.path.setAttribute("stroke", color);
            lv.badge.setAttribute("stroke", color);
            lv.txt.textContent = `${Math.round(Math.abs(pFlow))}MW (${Math.round(pct)}%)`;
          });

          busCards.forEach((c, i) => {
            c.valTxt.textContent = `${gens[i].mw} MW`;
          });

          const totalCost = gens.reduce((s, g) => s + g.mw * g.cost, 0);
          const balanced = Math.abs(mismatch) === 0;
          const ok = balanced && overloads === 0;

          ctx.status(
            overloads > 0
              ? `🔥 Thermal Overload on ${overloads} line(s)! Re-dispatch generators.`
              : !balanced
                ? `⚠️ Power Imbalance: ${mismatch > 0 ? "+" : ""}${mismatch} MW (Need 240 MW total)`
                : `✅ DC Power Flow Feasible · Total Cost = $${totalCost}/hr`,
            ok ? "good" : overloads > 0 ? "danger" : "warn",
          );

          addReadout(ctx, [
            ["Total Gen / Load", `${totalGen} MW / ${totalLoad} MW`, balanced ? "var(--success)" : "var(--coral)"],
            ["Overloaded Lines", overloads ? `${overloads} (>100 MW!)` : "0 (All Safe ✓)", overloads ? "var(--coral)" : "var(--success)"],
            ["Dispatch Cost", `$${totalCost} / hr`],
            ["Optimum Target", "$2,640 / hr (0 Gas)"],
          ]);
        }

        solveOPF();
      },
    },
  ];

  StemStudio.create({
    id: "electrical",
    title: "Power & Signal Lab",
    icon: "🔌",
    subtitle: "Spin 3-phase motors, shape Fourier waves, aim antennas & balance smart grids!",
    help: "Drag charges, magnets, cutoff frequencies, duty-cycle handles, and grid dispatchers directly on the stage. Jump freely across all 12 chapters from Ages 3–6 to PhD.",
    chapters,
  });
})();
