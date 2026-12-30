/* Structure Lab — Civil Engineering interactive workbench (3-6 through PhD). */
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

  // Standard normal CDF approximation (Abramowitz & Stegun)
  function normCdf(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.39894228 * Math.exp((-z * z) / 2);
    const p =
      d *
      t *
      (0.3193815 +
        t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }

  const chapters = [
    // =========================================================================
    // 1. 3-6 · Foundations: Mud vs. Bedrock
    // =========================================================================
    {
      id: "soil-foundations",
      tier: "3-6",
      icon: "🏛️",
      title: "Soil & Foundations",
      prompt: "Stack tower floors, switch ground type, and drag the concrete footing pad wider!",
      speech: {
        en: "Stack tower blocks and widen the footing pad so your building does not sink in the mud!",
        fr: "Empile les étages et élargis la semelle pour que l’immeuble ne s’enfonce pas dans la boue !",
        zh: "堆叠楼层，加宽混凝土基础底板，看看怎样才不会陷进泥土里！",
        yue: "疊高樓層，拉闊混凝土基礎底板，睇下點樣先唔會沉落泥土度！",
      },
      biggerIdea: {
        summary:
          "Spreading a heavy building's weight F over a wider footing area A lowers soil bearing pressure q = F/A until the ground can safely support it.",
        formula: "q = F / A ≤ q_allow",
        note: "Soft mud holds ~35 kPa, compacted sand holds ~120 kPa, and solid bedrock holds ~400 kPa.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, btn, readout, status, sfx } = ctx;
        const root = svg("Soil bearing capacity and foundation simulator", "0 0 640 400");
        ctx.stage.append(root);

        const SOILS = {
          mud: { name: "Soft Mud", qAllow: 40, color: "#92400e", sub: "#78350f" },
          sand: { name: "Firm Sand", qAllow: 120, color: "#eab308", sub: "#ca8a04" },
          rock: { name: "Bedrock", qAllow: 400, color: "#64748b", sub: "#475569" },
        };
        let soilKey = "mud";
        let floors = 3; // 1..6
        let footingW = 120; // 70..280 px (maps to 1.4..5.6 m^2)
        const groundY = 278;

        // Sky & Soil
        shape(root, "rect", { x: 20, y: 20, width: 600, height: groundY - 20, rx: 16, fill: "var(--sky-soft)" });
        const soilRect = shape(root, "rect", { x: 20, y: groundY, width: 600, height: 102, rx: 12 });
        const soilDots = shape(root, "g", {});
        const buildingGroup = shape(root, "g", {});
        const pressureArrows = shape(root, "g", {});

        const widthHandle = handle(root, 320 + footingW / 2, groundY + 12, {
          color: "#0ea5e9",
          r: 12,
          hitR: 26,
          label: "↔",
          pulse: true,
          attrs: { "aria-label": "Widen concrete footing pad" },
          onDrag: {
            onMove(x) {
              footingW = Math.round(clamp((x - 320) * 2, 72, 280));
              render();
            },
          },
        });

        function render() {
          const soil = SOILS[soilKey];
          soilRect.setAttribute("fill", soil.color);

          soilDots.replaceChildren();
          for (let i = 0; i < 18; i++) {
            shape(soilDots, "circle", {
              cx: 48 + (i * 33) % 550,
              cy: groundY + 26 + ((i * 29) % 58),
              r: soilKey === "rock" ? 7 : 3.5,
              fill: soil.sub,
              opacity: 0.6,
            });
          }

          const loadKN = floors * 80; // 80 kN per floor
          const areaM2 = Math.pow(footingW / 50, 2); // 2.0 .. 31 m^2
          const qApplied = loadKN / areaM2;
          const ratio = qApplied / soil.qAllow;
          const sinking = ratio > 1.0;
          const sinkPx = sinking ? clamp((ratio - 1) * 38, 6, 48) : 0;
          const tiltDeg = sinking ? clamp((ratio - 1) * 6, 1, 7) : 0;

          buildingGroup.replaceChildren();
          buildingGroup.setAttribute("transform", `translate(320, ${groundY + sinkPx}) rotate(${tiltDeg.toFixed(1)})`);
          // Concrete footing
          shape(buildingGroup, "rect", {
            x: -footingW / 2,
            y: -18,
            width: footingW,
            height: 24,
            rx: 4,
            fill: "#cbd5e1",
            stroke: "#334155",
            "stroke-width": 2.5,
          });
          // Tower floors
          for (let f = 0; f < floors; f++) {
            const fy = -18 - (f + 1) * 36;
            shape(buildingGroup, "rect", {
              x: -44,
              y: fy,
              width: 88,
              height: 34,
              rx: 5,
              fill: f % 2 ? "#0ea5e9" : "#0284c7",
              stroke: "#0f172a",
              "stroke-width": 2,
            });
            shape(buildingGroup, "rect", { x: -28, y: fy + 9, width: 18, height: 14, rx: 3, fill: "#fef3c7" });
            shape(buildingGroup, "rect", { x: 10, y: fy + 9, width: 18, height: 14, rx: 3, fill: "#fef3c7" });
          }

          // Soil pressure arrows under footing
          pressureArrows.replaceChildren();
          const pCol = sinking ? "#ef4444" : "#16a34a";
          for (let k = -2; k <= 2; k++) {
            const ax = 320 + (k / 2.5) * (footingW / 2);
            const ay0 = groundY + sinkPx + 30;
            shape(pressureArrows, "line", { x1: ax, y1: ay0, x2: ax, y2: ay0 - clamp(ratio * 16, 6, 22), stroke: pCol, "stroke-width": 3 });
          }

          const hx = 320 + footingW / 2;
          widthHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cx", hx));
          widthHandle.querySelectorAll("text").forEach((t) => t.setAttribute("x", hx));

          readout.replaceChildren(
            metricRow(E, "Ground", `${soil.name} (${soil.qAllow} kPa)`),
            metricRow(E, "Tower Load", `${floors} floors (${loadKN} kN)`),
            metricRow(E, "Footing Area", `${areaM2.toFixed(1)} m²`),
            metricRow(E, "Bearing Stress q", `${qApplied.toFixed(1)} kPa`, sinking ? "#ef4444" : "#16a34a"),
          );
          status(sinking ? `⚠️ Sinking! Stress ${qApplied.toFixed(0)} > ${soil.qAllow} kPa — widen pad!` : `🏛️ Solid! Stress ${qApplied.toFixed(0)} ≤ ${soil.qAllow} kPa`, sinking ? "danger" : "good");
        }

        const soilChips = chipGroup(
          [
            { value: "mud", label: "Mud" },
            { value: "sand", label: "Sand" },
            { value: "rock", label: "Bedrock" },
          ],
          "mud",
          (val) => {
            soilKey = val;
            render();
          },
        );
        const addBtn = btn("+ Floor", () => {
          if (floors < 6) {
            floors++;
            sfx.pop();
            render();
          }
        }, { primary: true });
        const remBtn = btn("− Floor", () => {
          if (floors > 1) {
            floors--;
            sfx.whoosh();
            render();
          }
        });
        ctx.controls.append(soilChips, addBtn, remBtn);
        render();
      },
    },

    // =========================================================================
    // 2. 3-6 · Stone Arches & Keystone
    // =========================================================================
    {
      id: "arch-keystone",
      tier: "3-6",
      icon: "🌉",
      title: "Stone Arch & Keystone",
      prompt: "Tap stone slots to build the arch, then drop the wooden centering!",
      speech: {
        en: "Place every stone wedge and the top keystone, then drop the wooden support!",
        fr: "Place toutes les pierres et la clé de voûte, puis retire l’échafaudage en bois !",
        zh: "把拱石和顶部的拱心石放好，然后撤掉木支撑架看看拱桥稳不稳！",
        yue: "放好啲拱石同頂部拱心石，然後拆走木架睇下條拱橋穩唔穩陣！",
      },
      biggerIdea: {
        summary:
          "A stone arch converts downward gravity into pure compression pushing outward along the curve from stone to stone into the abutments. Removing the crown keystone breaks the thrust line.",
        formula: "Compression Thrust Line inside middle third → Self-Locking Arch",
        note: "Roman stone bridges stood for 2,000 years with zero mortar because wedge geometry locks under gravity.",
      },
      mount(ctx) {
        const { E, shape, svg, btn, readout, status, sfx } = ctx;
        const root = svg("Interactive stone arch and keystone builder", "0 0 640 400");
        ctx.stage.append(root);

        const N = 7; // index 3 is crown keystone
        let placed = [true, true, true, false, true, true, true];
        let centeringUp = true;
        let collapsed = false;

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--sky-soft)", stroke: "var(--line)" });
        // Abutments
        shape(root, "rect", { x: 64, y: 245, width: 96, height: 120, rx: 6, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2.5 });
        shape(root, "rect", { x: 480, y: 245, width: 96, height: 120, rx: 6, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2.5 });

        const timberGroup = shape(root, "g", {});
        const stoneLayer = shape(root, "g", {});
        const thrustPath = shape(root, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 5, "stroke-linecap": "round", "stroke-dasharray": "8 5" });

        const cx = 320, cy = 265, rIn = 128, rOut = 178;

        function stonePoly(idx, dropY = 0, rot = 0) {
          const a0 = Math.PI - (idx / N) * Math.PI;
          const a1 = Math.PI - ((idx + 1) / N) * Math.PI;
          const am = (a0 + a1) / 2;
          const pad = 0.014;
          const b0 = a0 - pad, b1 = a1 + pad;
          const pts = [
            [cx + rIn * Math.cos(b0), cy - rIn * Math.sin(b0)],
            [cx + rOut * Math.cos(b0), cy - rOut * Math.sin(b0)],
            [cx + rOut * Math.cos(b1), cy - rOut * Math.sin(b1)],
            [cx + rIn * Math.cos(b1), cy - rIn * Math.sin(b1)],
          ];
          const mx = cx + ((rIn + rOut) / 2) * Math.cos(am);
          const my = cy - ((rIn + rOut) / 2) * Math.sin(am);
          return {
            pts: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
            mx,
            my,
            dropY,
            rot,
          };
        }

        function render() {
          // Draw timber centering
          timberGroup.replaceChildren();
          const tShift = centeringUp ? 0 : 72;
          timberGroup.setAttribute("transform", `translate(0, ${tShift})`);
          timberGroup.setAttribute("opacity", centeringUp ? "1" : "0.35");
          shape(timberGroup, "path", {
            d: `M ${cx - rIn} ${cy} A ${rIn} ${rIn} 0 0 1 ${cx + rIn} ${cy} L ${cx + rIn} ${cy + 16} L ${cx - rIn} ${cy + 16} Z`,
            fill: "#b45309",
            stroke: "#78350f",
            "stroke-width": 2.5,
          });
          shape(timberGroup, "line", { x1: 250, y1: cy + 16, x2: 250, y2: 360, stroke: "#92400e", "stroke-width": 8 });
          shape(timberGroup, "line", { x1: 390, y1: cy + 16, x2: 390, y2: 360, stroke: "#92400e", "stroke-width": 8 });

          const allIn = placed.every(Boolean);
          collapsed = !centeringUp && !allIn;

          stoneLayer.replaceChildren();
          for (let i = 0; i < N; i++) {
            const isKeystone = i === 3;
            const dropY = collapsed ? 46 + (3 - Math.abs(3 - i)) * 18 : 0;
            const rot = collapsed ? (i < 3 ? -12 : i > 3 ? 12 : 0) : 0;
            const info = stonePoly(i, dropY, rot);
            const g = shape(stoneLayer, "g", { cursor: "pointer" });
            if (placed[i]) {
              const fill = collapsed ? "#fca5a5" : isKeystone ? "#f59e0b" : "#cbd5e1";
              shape(g, "polygon", {
                points: info.pts,
                fill,
                stroke: isKeystone ? "#b45309" : "#334155",
                "stroke-width": isKeystone ? 3 : 2,
                transform: collapsed ? `translate(0, ${dropY}) rotate(${rot} ${info.mx} ${info.my})` : "",
              });
              if (isKeystone) {
                shape(g, "text", {
                  x: info.mx,
                  y: info.my + 5 + dropY,
                  "text-anchor": "middle",
                  "font-size": 12,
                  "font-weight": 800,
                  fill: "#fff",
                }, "KEY");
              }
            } else {
              shape(g, "polygon", {
                points: info.pts,
                fill: "var(--surface)",
                "fill-opacity": 0.55,
                stroke: isKeystone ? "#d97706" : "#94a3b8",
                "stroke-width": 2,
                "stroke-dasharray": "5 4",
              });
              shape(g, "text", {
                x: info.mx,
                y: info.my + 5,
                "text-anchor": "middle",
                "font-size": 15,
                "font-weight": 800,
                fill: isKeystone ? "#d97706" : "var(--ink)",
              }, "+");
            }
            g.addEventListener("click", () => {
              if (!centeringUp) {
                centeringUp = true; // reset support when editing stones
              }
              placed[i] = !placed[i];
              sfx.pop();
              render();
            });
          }

          if (!centeringUp && allIn) {
            const rm = (rIn + rOut) / 2;
            thrustPath.setAttribute("d", `M ${cx - rm} ${cy} A ${rm} ${rm} 0 0 1 ${cx + rm} ${cy}`);
            thrustPath.setAttribute("display", "inline");
          } else {
            thrustPath.setAttribute("display", "none");
          }

          const count = placed.filter(Boolean).length;
          readout.replaceChildren(
            metricRow(E, "Stones Placed", `${count} / ${N}`),
            metricRow(E, "Keystone", placed[3] ? "Seated" : "MISSING", placed[3] ? "#16a34a" : "#ef4444"),
            metricRow(E, "Centering", centeringUp ? "Supporting" : "Dropped"),
            metricRow(E, "Arch State", collapsed ? "COLLAPSED" : !centeringUp && allIn ? "LOCKED!" : "Building"),
          );

          if (collapsed) {
            status("💥 Collapsed! Without the keystone & full ring, stones fall.", "danger");
          } else if (!centeringUp && allIn) {
            status("🌉 Pure Compression! The keystone locks the arch without glue!", "good");
          } else if (allIn) {
            status("✨ All stones ready! Tap 'Drop Centering' to test!", "good");
          } else {
            status("Tap the glowing + gap to place the crown keystone!", "warn");
          }
        }

        const dropBtn = btn("Drop Centering", () => {
          centeringUp = !centeringUp;
          if (!centeringUp) {
            if (placed.every(Boolean)) sfx.win();
            else sfx.boing();
          } else {
            sfx.pop();
          }
          dropBtn.textContent = centeringUp ? "Drop Centering" : "Raise Centering";
          render();
        }, { primary: true });

        const resetBtn = btn("Place All Stones", () => {
          placed = new Array(N).fill(true);
          centeringUp = true;
          dropBtn.textContent = "Drop Centering";
          sfx.chime();
          render();
        });

        ctx.controls.append(dropBtn, resetBtn);
        render();
      },
    },

    // =========================================================================
    // 3. 7-12 · Beam Bending & I-Beam Shape
    // =========================================================================
    {
      id: "beam-bending",
      tier: "7-12",
      icon: "📏",
      title: "Beam Bending & I-Beam",
      prompt: "Drag the downward load along the beam and switch cross-section shape!",
      speech: {
        en: "Press down on the beam and switch to an I-beam to see why tall shapes resist bending!",
        fr: "Appuie sur la poutre et passe à une poutre en I pour voir pourquoi la hauteur augmente la rigidité !",
        zh: "沿着梁拖动荷载并切换截面形状，看看工字梁为什么抗弯刚度这么高！",
        yue: "沿住條樑拖動荷載再轉工字樑，睇下點解高身形狀咁抗彎！",
      },
      biggerIdea: {
        summary:
          "Bending pushes the top of a beam into compression (blue) and pulls the bottom into tension (orange). Putting material far from the neutral axis skyrockets moment of inertia I.",
        formula: "δ = P a² b² / (3 E I L)     I_rect = b h³ / 12",
        note: "Turning a flat plank upright multiplies h³, jumping stiffness more than 4× with the exact same amount of material.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, readout, status, sfx } = ctx;
        const root = svg("Beam bending and cross section stiffness simulator", "0 0 640 400");
        ctx.stage.append(root);

        const SHAPES = {
          plank: { name: "Flat Plank", I: 1.0, hPx: 18 },
          tall: { name: "Tall Box", I: 4.5, hPx: 42 },
          ibeam: { name: "Steel I-Beam", I: 8.2, hPx: 46 },
        };
        let shapeKey = "plank";
        let loadX = 320; // 140 .. 500
        let loadP = 50; // 20 .. 90 kN

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        // Supports at x=90 and x=550
        shape(root, "polygon", { points: "90,224 72,256 108,256", fill: "#475569" });
        shape(root, "polygon", { points: "550,224 532,256 568,256", fill: "#475569" });

        const topZone = shape(root, "path", { fill: "#0284c7", "fill-opacity": 0.85 });
        const botZone = shape(root, "path", { fill: "#f97316", "fill-opacity": 0.85 });
        const neutralLine = shape(root, "path", { fill: "none", stroke: "#ffffff", "stroke-width": 2, "stroke-dasharray": "6 4" });
        const loadLine = shape(root, "line", { stroke: "#ef4444", "stroke-width": 5, "stroke-linecap": "round" });
        const loadTri = shape(root, "polygon", { fill: "#ef4444" });

        // Cross-section preview box on top-right
        shape(root, "rect", { x: 472, y: 34, width: 132, height: 108, rx: 12, fill: "var(--surface)", stroke: "var(--line)" });
        shape(root, "text", { x: 538, y: 52, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Cross Section");
        const secPreview = shape(root, "g", {});

        const loadHandle = handle(root, loadX, 120, {
          color: "#ef4444",
          r: 13,
          hitR: 28,
          label: "↓",
          pulse: true,
          attrs: { "aria-label": "Drag beam load position and magnitude" },
          onDrag: {
            onMove(x, y) {
              loadX = clamp(x, 140, 500);
              loadP = Math.round(clamp((200 - y) * 0.7, 20, 90));
              render();
            },
          },
        });

        function render() {
          const sh = SHAPES[shapeKey];
          const L = 460;
          const a = loadX - 90;
          const b = 550 - loadX;
          // Deflection profile normalized for visual clarity
          const maxDefl = clamp(((loadP * a * a * b * b) / (sh.I * 1.1e11)) * 32, 0, 70);
          const deflAt = (x) => {
            const u = x - 90;
            if (u <= 0 || u >= L) return 0;
            // Exact Euler-Bernoulli point-load shape
            const raw =
              u <= a
                ? (b * u * (L * L - b * b - u * u)) / (6 * L)
                : (a * (L - u) * (L * L - a * a - (L - u) * (L - u))) / (6 * L);
            const rawAtA = (a * a * b * b) / (3 * L);
            return maxDefl * (raw / Math.max(1, rawAtA));
          };

          const hh = sh.hPx / 2;
          const ptsTop = [], ptsMid = [], ptsBot = [];
          for (let x = 90; x <= 550; x += 15) {
            const y0 = 200 + deflAt(x);
            ptsTop.push([x, y0 - hh]);
            ptsMid.push([x, y0]);
            ptsBot.push([x, y0 + hh]);
          }
          const toStr = (arr) => arr.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
          const revStr = (arr) => [...arr].reverse().map((p) => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

          topZone.setAttribute("d", `${toStr(ptsTop)} ${revStr(ptsMid)} Z`);
          botZone.setAttribute("d", `${toStr(ptsMid)} ${revStr(ptsBot)} Z`);
          neutralLine.setAttribute("d", toStr(ptsMid));

          const yBeam = 200 + deflAt(loadX) - hh;
          const hy = 200 - loadP / 0.7;
          loadLine.setAttribute("x1", loadX);
          loadLine.setAttribute("y1", hy);
          loadLine.setAttribute("x2", loadX);
          loadLine.setAttribute("y2", yBeam - 6);
          loadTri.setAttribute("points", `${loadX},${yBeam - 2} ${loadX - 8},${yBeam - 16} ${loadX + 8},${yBeam - 16}`);
          loadHandle.querySelectorAll("circle").forEach((c) => {
            c.setAttribute("cx", loadX);
            c.setAttribute("cy", hy);
          });
          loadHandle.querySelectorAll("text").forEach((t) => {
            t.setAttribute("x", loadX);
            t.setAttribute("y", hy + 5);
          });

          // Cross-section preview
          secPreview.replaceChildren();
          if (shapeKey === "plank") {
            shape(secPreview, "rect", { x: 503, y: 88, width: 70, height: 18, rx: 3, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2 });
          } else if (shapeKey === "tall") {
            shape(secPreview, "rect", { x: 525, y: 64, width: 26, height: 64, rx: 3, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2 });
          } else {
            shape(secPreview, "path", {
              d: "M 510 64 H 566 V 75 H 545 V 117 H 566 V 128 H 510 V 117 H 531 V 75 H 510 Z",
              fill: "#0284c7",
              stroke: "#0f172a",
              "stroke-width": 2,
            });
          }

          const deflMm = (maxDefl * 0.85).toFixed(1);
          readout.replaceChildren(
            metricRow(E, "Section", sh.name),
            metricRow(E, "Stiffness (I)", `${sh.I.toFixed(1)}×`, "#0284c7"),
            metricRow(E, "Load P", `${loadP} kN`),
            metricRow(E, "Deflection δ", `${deflMm} mm`, Number(deflMm) > 22 ? "#ef4444" : "#16a34a"),
          );
          status(`📏 ${sh.name} (${sh.I.toFixed(1)}× stiffer) · Blue = Compression, Orange = Tension`, Number(deflMm) > 22 ? "warn" : "good");
        }

        const shapeChips = chipGroup(
          [
            { value: "plank", label: "Flat Plank (1×)" },
            { value: "tall", label: "Tall Box (4.5×)" },
            { value: "ibeam", label: "I-Beam (8.2×)" },
          ],
          "plank",
          (v) => {
            shapeKey = v;
            render();
          },
        );
        ctx.controls.append(shapeChips);
        render();
      },
    },

    // =========================================================================
    // 4. 7-12 · Truss Bridges & Triangulation
    // =========================================================================
    {
      id: "truss-bridge",
      tier: "7-12",
      icon: "🏗️",
      title: "Truss Bridge Bracing",
      prompt: "Tap bridge bays to install diagonal braces, then drive the heavy truck across!",
      speech: {
        en: "Add diagonal braces to turn wobbly rectangles into rigid triangles before the truck drives over!",
        fr: "Ajoute des diagonales pour transformer les rectangles mous en triangles rigides avant le passage du camion !",
        zh: "在桥框里装上斜撑变成稳定三角形，然后再让大卡车开过去！",
        yue: "喺橋框度裝斜撐變做穩陣三角形，再俾重型貨車行過去！",
      },
      biggerIdea: {
        summary:
          "A pin-jointed rectangle can shear flat into a parallelogram without changing any side length. Adding a diagonal strut splits it into triangles, the only polygon whose shape is fixed by its side lengths.",
        formula: "Triangulation: m ≥ 2j − 3   (4 bays × 2 = 8 triangles)",
        note: "Every bay needs a diagonal strut to transfer vertical truck shear forces across the span.",
      },
      mount(ctx) {
        const { E, shape, svg, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Truss bridge triangulation simulator", "0 0 640 400");
        ctx.stage.append(root);

        const BAYS = 4;
        let braced = [true, false, false, true]; // 4 bays
        let driving = false;
        let truckX = 68;
        let collapsedBay = -1;

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--sky-soft)", stroke: "var(--line)" });
        // Canyon cliffs & water
        shape(root, "rect", { x: 20, y: 268, width: 95, height: 112, fill: "#78716c" });
        shape(root, "rect", { x: 525, y: 268, width: 95, height: 112, fill: "#78716c" });
        shape(root, "rect", { x: 115, y: 332, width: 410, height: 48, fill: "#0284c7", "fill-opacity": 0.65 });

        const bridgeLayer = shape(root, "g", {});
        const truckG = shape(root, "g", {});
        shape(truckG, "rect", { x: -34, y: -32, width: 52, height: 24, rx: 4, fill: "#f59e0b", stroke: "#0f172a", "stroke-width": 2 });
        shape(truckG, "rect", { x: 18, y: -24, width: 18, height: 16, rx: 3, fill: "#ef4444", stroke: "#0f172a", "stroke-width": 2 });
        shape(truckG, "circle", { cx: -20, cy: -6, r: 7, fill: "#0f172a" });
        shape(truckG, "circle", { cx: 22, cy: -6, r: 7, fill: "#0f172a" });

        const x0 = 115, bayW = 102.5, deckY = 268, topY = 178;

        function render() {
          bridgeLayer.replaceChildren();
          const curBay = clamp(Math.floor((truckX - x0) / bayW), 0, BAYS - 1);
          const truckOnBridge = truckX >= x0 && truckX <= x0 + BAYS * bayW;

          for (let i = 0; i < BAYS; i++) {
            const bx = x0 + i * bayW;
            const sag = collapsedBay === i ? 48 : truckOnBridge && curBay === i && !braced[i] ? 32 : 0;
            const shearX = sag * 0.55;
            const g = shape(bridgeLayer, "g", { cursor: "pointer" });

            // Hit area for easy tapping
            shape(g, "rect", { x: bx, y: topY, width: bayW, height: deckY - topY, fill: braced[i] ? "rgba(22,163,74,0.08)" : "rgba(239,68,68,0.12)" });
            // Top & Bottom chords + verticals
            shape(g, "line", { x1: bx + shearX, y1: topY + sag, x2: bx + bayW + shearX, y2: topY + sag, stroke: "#334155", "stroke-width": 6 });
            shape(g, "line", { x1: bx, y1: deckY + sag, x2: bx + bayW, y2: deckY + sag, stroke: "#0f172a", "stroke-width": 8 });
            shape(g, "line", { x1: bx, y1: deckY + sag, x2: bx + shearX, y2: topY + sag, stroke: "#475569", "stroke-width": 5 });
            shape(g, "line", { x1: bx + bayW, y1: deckY + sag, x2: bx + bayW + shearX, y2: topY + sag, stroke: "#475569", "stroke-width": 5 });

            if (braced[i]) {
              const activeLoad = truckOnBridge && curBay === i;
              const diagCol = activeLoad ? "#0284c7" : "#16a34a";
              shape(g, "line", {
                x1: i % 2 === 0 ? bx : bx + bayW,
                y1: deckY,
                x2: i % 2 === 0 ? bx + bayW : bx,
                y2: topY,
                stroke: diagCol,
                "stroke-width": 5.5,
                "stroke-linecap": "round",
              });
            } else {
              shape(g, "line", {
                x1: bx + 8,
                y1: deckY - 8,
                x2: bx + bayW - 8,
                y2: topY + 8,
                stroke: "#ef4444",
                "stroke-width": 2.5,
                "stroke-dasharray": "6 5",
              });
              shape(g, "text", { x: bx + bayW / 2, y: (topY + deckY) / 2 + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ef4444" }, "+ Brace");
            }

            g.addEventListener("click", () => {
              if (driving) return;
              braced[i] = !braced[i];
              collapsedBay = -1;
              truckX = 68;
              sfx.pop();
              render();
            });
          }

          const truckSag = collapsedBay >= 0 ? 46 : 0;
          truckG.setAttribute("transform", `translate(${truckX.toFixed(1)}, ${(deckY + truckSag).toFixed(1)}) rotate(${collapsedBay >= 0 ? 18 : 0})`);

          const count = braced.filter(Boolean).length;
          readout.replaceChildren(
            metricRow(E, "Braced Bays", `${count} / ${BAYS}`, count === BAYS ? "#16a34a" : "#d97706"),
            metricRow(E, "Rigid Triangles", `${count * 2}`),
            metricRow(E, "Status", collapsedBay >= 0 ? "SHEAR COLLAPSE" : count === BAYS ? "Bridge Rigid" : "Needs Bracing"),
          );

          if (collapsedBay >= 0) {
            status(`💥 Bay ${collapsedBay + 1} sheared! Tap the red dashed bay to add a diagonal brace.`, "danger");
          } else if (truckX >= 555) {
            status("🚚 Safe crossing! Every bay had rigid triangles!", "good");
          } else if (count === BAYS) {
            status("✅ All 4 bays triangulated — tap Drive Truck!", "good");
          } else {
            status(`⚠️ ${BAYS - count} unbraced bay(s) will shear — tap bays to brace!`, "warn");
          }
        }

        let raf = 0;
        const loop = () => {
          if (driving) {
            truckX += 3.2;
            const bay = Math.floor((truckX - x0) / bayW);
            if (bay >= 0 && bay < BAYS && !braced[bay]) {
              collapsedBay = bay;
              driving = false;
              sfx.boing();
            } else if (truckX >= 565) {
              driving = false;
              sfx.win();
            }
            render();
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const driveBtn = btn("🚚 Drive Truck", () => {
          collapsedBay = -1;
          truckX = 68;
          driving = true;
          sfx.whoosh();
          render();
        }, { primary: true });

        const resetBtn = btn("Reset Span", () => {
          driving = false;
          collapsedBay = -1;
          truckX = 68;
          braced = [true, false, false, true];
          sfx.pop();
          render();
        });

        ctx.controls.append(driveBtn, resetBtn);
        render();
      },
    },

    // =========================================================================
    // 5. HS · Dams & Hydrostatic Pressure
    // =========================================================================
    {
      id: "dam-hydrostatics",
      tier: "hs",
      icon: "🌊",
      title: "Dams & Water Pressure",
      prompt: "Drag reservoir water height & concrete dam toe width to test overturning & sliding!",
      speech: {
        en: "Raise the water level and widen the dam base so water pressure cannot tip or slide it!",
        fr: "Monte le niveau d’eau et élargis la base du barrage pour résister au renversement et au glissement !",
        zh: "调节水库水位和重力坝底宽，检验抗倾覆和抗滑移安全系数！",
        yue: "調較水庫水位同大壩底闊，測試抗傾覆同抗滑移安全系數！",
      },
      biggerIdea: {
        summary:
          "Water pressure grows linearly with depth P = ρgh, forming a triangular load with resultant F_H = ½ρgH² acting at H/3 above the base. A wider concrete toe shifts the centroid to resist tipping.",
        formula: "F_H = ½ ρ g H²   (at z = H/3)     SF_over = M_resist / M_overturn ≥ 1.5",
        note: "Assumes concrete density 2400 kg/m³, water 1000 kg/m³, base friction μ = 0.65, and dry foundation.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, readout, status, sfx } = ctx;
        const root = svg("Hydrostatic gravity dam stability simulator", "0 0 640 400");
        ctx.stage.append(root);

        const baseY = 326;
        const heelX = 270;
        const damH_m = 20; // 20 m tall dam -> 220 px (11 px/m)
        const pxPerM = 11;
        let waterM = 15; // 4..19.5 m
        let baseM = 12; // 6..20 m

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        // Foundation rock
        shape(root, "rect", { x: 20, y: baseY, width: 600, height: 54, rx: 8, fill: "#475569" });
        const waterRect = shape(root, "rect", { x: 20, y: baseY - 160, width: heelX - 20, height: 160, fill: "#0ea5e9", "fill-opacity": 0.48 });
        const pressureTri = shape(root, "polygon", { fill: "#0284c7", "fill-opacity": 0.42, stroke: "#0369a1", "stroke-width": 2 });
        const damPoly = shape(root, "polygon", { fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2.5 });
        const thrustVec = shape(root, "line", { stroke: "#ef4444", "stroke-width": 4.5, "stroke-linecap": "round" });
        const weightVec = shape(root, "line", { stroke: "#16a34a", "stroke-width": 4.5, "stroke-linecap": "round" });

        function moveH(hEl, x, y) {
          hEl.querySelectorAll("circle").forEach((c) => { c.setAttribute("cx", x); c.setAttribute("cy", y); });
          hEl.querySelectorAll("text").forEach((t) => { t.setAttribute("x", x); t.setAttribute("y", y + 5); });
        }

        const waterHandle = handle(root, 120, baseY - waterM * pxPerM, {
          color: "#0284c7",
          r: 12,
          hitR: 26,
          label: "H",
          pulse: true,
          attrs: { "aria-label": "Drag reservoir water level" },
          onDrag: {
            onMove(_x, y) {
              waterM = clamp((baseY - y) / pxPerM, 3, 19.5);
              render();
            },
          },
        });
        const toeHandle = handle(root, heelX + baseM * pxPerM, baseY, {
          color: "#f59e0b",
          r: 12,
          hitR: 26,
          label: "↔",
          attrs: { "aria-label": "Drag concrete dam toe width" },
          onDrag: {
            onMove(x) {
              baseM = clamp((x - heelX) / pxPerM, 5.5, 22);
              render();
            },
          },
        });

        function render() {
          const topW = 3.0; // m crest
          const damTopY = baseY - damH_m * pxPerM;
          const toeX = heelX + baseM * pxPerM;
          const crestX = heelX + topW * pxPerM;
          const waterY = baseY - waterM * pxPerM;

          waterRect.setAttribute("y", waterY);
          waterRect.setAttribute("height", baseY - waterY);

          // Hydrostatic pressure triangle on left face
          const triW = waterM * 5.2;
          pressureTri.setAttribute("points", `${heelX},${waterY} ${heelX},${baseY} ${heelX - triW},${baseY}`);

          // Physics per meter width (kN)
          const rhoW = 9.81; // kN/m^3
          const rhoC = 23.5; // kN/m^3
          const Fh = 0.5 * rhoW * waterM * waterM; // kN/m
          const M_over = Fh * (waterM / 3); // kN·m around toe

          // Trapezoidal dam: rect(topW x H) + triangle((baseM-topW) x H)
          const W1 = topW * damH_m * rhoC;
          const x1 = baseM - topW / 2; // lever arm from toe
          const W2 = 0.5 * (baseM - topW) * damH_m * rhoC;
          const x2 = ((baseM - topW) * 2) / 3;
          const Wtot = W1 + W2;
          const M_resist = W1 * x1 + W2 * x2;

          const sfOver = M_resist / Math.max(1, M_over);
          const sfSlide = (0.65 * Wtot) / Math.max(1, Fh);
          const minSF = Math.min(sfOver, sfSlide);
          const unsafe = minSF < 1.5;

          const tipAngle = unsafe ? clamp((1.5 - minSF) * 14, 2, 12) : 0;
          damPoly.setAttribute("points", `${heelX},${damTopY} ${crestX},${damTopY} ${toeX},${baseY} ${heelX},${baseY}`);
          damPoly.setAttribute("transform", tipAngle ? `rotate(${tipAngle.toFixed(1)} ${toeX} ${baseY})` : "");
          damPoly.setAttribute("fill", unsafe ? "#fecaca" : "#cbd5e1");

          const fhY = baseY - (waterM / 3) * pxPerM;
          thrustVec.setAttribute("x1", heelX - clamp(Fh / 35, 18, 85));
          thrustVec.setAttribute("y1", fhY);
          thrustVec.setAttribute("x2", heelX - 4);
          thrustVec.setAttribute("y2", fhY);

          const cgX = heelX + (baseM * 0.42) * pxPerM;
          weightVec.setAttribute("x1", cgX);
          weightVec.setAttribute("y1", baseY - 95);
          weightVec.setAttribute("x2", cgX);
          weightVec.setAttribute("y2", baseY - 22);

          moveH(waterHandle, 120, waterY);
          moveH(toeHandle, toeX, baseY);

          readout.replaceChildren(
            metricRow(E, "Water Depth H", `${waterM.toFixed(1)} m`),
            metricRow(E, "Hydro Thrust F_H", `${Fh.toFixed(0)} kN/m`, "#0284c7"),
            metricRow(E, "Overturning SF", sfOver.toFixed(2), sfOver >= 1.5 ? "#16a34a" : "#ef4444"),
            metricRow(E, "Sliding SF", sfSlide.toFixed(2), sfSlide >= 1.5 ? "#16a34a" : "#ef4444"),
          );
          status(unsafe ? `⚠️ Dam Unsafe! SF = ${minSF.toFixed(2)} < 1.50 — widen base!` : `🌊 Stable Gravity Dam · SF = ${minSF.toFixed(2)} ≥ 1.50`, unsafe ? "danger" : "good");
        }

        const floodBtn = btn("Flash Flood (19m)", () => {
          waterM = 19;
          sfx.whoosh();
          render();
        });
        const widenBtn = btn("Safe Toe (16m)", () => {
          baseM = 16;
          sfx.chime();
          render();
        }, { primary: true });
        ctx.controls.append(floodBtn, widenBtn);
        render();
      },
    },

    // =========================================================================
    // 6. HS · Water Towers & Pipe Hydraulics
    // =========================================================================
    {
      id: "water-tower",
      tier: "hs",
      icon: "🗼",
      title: "Water Tower & HGL",
      prompt: "Drag the water tank higher and tap house valves to trace the Hydraulic Grade Line!",
      speech: {
        en: "Lift the water tower and open house valves to see friction steal pressure along the pipe!",
        fr: "Monte le château d’eau et ouvre les vannes pour observer la ligne piézométrique et les pertes de charge !",
        zh: "调高水塔高度并开关房屋阀门，观察沿程水头损失与水力坡度线！",
        yue: "升高水塔同開關屋企水掣，睇下沿途摩擦水頭損失同水力坡度線！",
      },
      biggerIdea: {
        summary:
          "Water towers store gravitational potential head H₀. As water flows through mains, pipe wall friction drops the Hydraulic Grade Line (HGL) downstream by Darcy-Weisbach head loss h_f.",
        formula: "H = z + P/(ρg)     h_f = f (L/D) (v² / 2g)",
        note: "Opening more downstream valves raises flow Q and velocity v, steepening the HGL slope proportionally to v².",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, readout, status, sfx } = ctx;
        const root = svg("Water tower and Hydraulic Grade Line simulator", "0 0 640 400");
        ctx.stage.append(root);

        let tankH_m = 26; // 12 .. 36 m
        let valves = [true, true, true]; // 3 houses along main

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--sky-soft)", stroke: "var(--line)" });
        shape(root, "rect", { x: 20, y: 318, width: 600, height: 62, rx: 8, fill: "#16a34a", "fill-opacity": 0.25 });

        const towerLayer = shape(root, "g", {});
        const pipeLayer = shape(root, "g", {});
        const hglLine = shape(root, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5, "stroke-dasharray": "7 4" });
        const houseLayer = shape(root, "g", {});

        const groundY = 318;
        const pxPerM = 6.2;

        const tankHandle = handle(root, 108, groundY - tankH_m * pxPerM, {
          color: "#0284c7",
          r: 13,
          hitR: 28,
          label: "↕",
          pulse: true,
          attrs: { "aria-label": "Drag water tower elevation" },
          onDrag: {
            onMove(_x, y) {
              tankH_m = clamp((groundY - y) / pxPerM, 10, 38);
              render();
            },
          },
        });

        function render() {
          const tankY = groundY - tankH_m * pxPerM;
          towerLayer.replaceChildren();
          // Legs
          shape(towerLayer, "line", { x1: 82, y1: tankY + 40, x2: 72, y2: groundY, stroke: "#475569", "stroke-width": 5 });
          shape(towerLayer, "line", { x1: 134, y1: tankY + 40, x2: 144, y2: groundY, stroke: "#475569", "stroke-width": 5 });
          shape(towerLayer, "line", { x1: 108, y1: tankY + 40, x2: 108, y2: groundY + 18, stroke: "#0284c7", "stroke-width": 8 });
          // Tank
          shape(towerLayer, "rect", { x: 70, y: tankY - 22, width: 76, height: 62, rx: 10, fill: "#0ea5e9", stroke: "#0f172a", "stroke-width": 2.5 });
          shape(towerLayer, "text", { x: 108, y: tankY + 30, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, `${tankH_m.toFixed(0)} m`);

          tankHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cy", tankY - 22));
          tankHandle.querySelectorAll("text").forEach((t) => t.setAttribute("y", tankY - 17));

          // Main pipe & 3 houses at x=240, 390, 540
          const hxList = [240, 390, 540];
          pipeLayer.replaceChildren();
          shape(pipeLayer, "line", { x1: 108, y1: groundY + 18, x2: 540, y2: groundY + 18, stroke: "#0369a1", "stroke-width": 10, "stroke-linecap": "round" });

          // Flow & Darcy-Weisbach style head loss across segments
          const qSeg = [
            (valves[0] ? 1 : 0) + (valves[1] ? 1 : 0) + (valves[2] ? 1 : 0),
            (valves[1] ? 1 : 0) + (valves[2] ? 1 : 0),
            valves[2] ? 1 : 0,
          ];
          const kLoss = 2.1; // meters per Q^2 per segment
          const heads = [tankH_m];
          for (let i = 0; i < 3; i++) {
            const hf = kLoss * qSeg[i] * qSeg[i];
            heads.push(Math.max(0, heads[i] - hf));
          }

          const hglPts = [
            [108, groundY - heads[0] * pxPerM],
            [240, groundY - heads[1] * pxPerM],
            [390, groundY - heads[2] * pxPerM],
            [540, groundY - heads[3] * pxPerM],
          ];
          hglLine.setAttribute("d", hglPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1].toFixed(1)}`).join(" "));

          houseLayer.replaceChildren();
          hxList.forEach((hx, idx) => {
            const hAvail = heads[idx + 1];
            const open = valves[idx];
            const g = shape(houseLayer, "g", { cursor: "pointer" });
            shape(g, "line", { x1: hx, y1: groundY + 18, x2: hx, y2: groundY - 6, stroke: "#0369a1", "stroke-width": 6 });
            // Piezometer / pressure column
            shape(g, "line", { x1: hx, y1: groundY - 8, x2: hx, y2: groundY - hAvail * pxPerM, stroke: "#38bdf8", "stroke-width": 3, "stroke-dasharray": "3 3" });
            shape(g, "rect", { x: hx - 26, y: groundY - 46, width: 52, height: 40, rx: 4, fill: open ? "#fef3c7" : "#e2e8f0", stroke: "#0f172a", "stroke-width": 2 });
            shape(g, "polygon", { points: `${hx - 32},${groundY - 44} ${hx},${groundY - 70} ${hx + 32},${groundY - 44}`, fill: open ? "#ef4444" : "#64748b" });
            // Valve badge
            shape(g, "circle", { cx: hx, cy: groundY + 18, r: 12, fill: open ? "#16a34a" : "#ef4444", stroke: "#fff", "stroke-width": 2 });
            shape(g, "text", { x: hx, y: groundY + 22, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "#fff" }, open ? "ON" : "OFF");
            shape(g, "text", { x: hx, y: groundY - 22, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#0f172a" }, `${hAvail.toFixed(1)}m`);
            g.addEventListener("click", () => {
              valves[idx] = !valves[idx];
              sfx.pop();
              render();
            });
          });

          const totalLoss = tankH_m - heads[3];
          const pressureEnd = heads[3] * 9.81; // kPa
          readout.replaceChildren(
            metricRow(E, "Tower Head H₀", `${tankH_m.toFixed(1)} m`),
            metricRow(E, "Friction Loss h_f", `${totalLoss.toFixed(1)} m`, "#d97706"),
            metricRow(E, "End House Head", `${heads[3].toFixed(1)} m (${pressureEnd.toFixed(0)} kPa)`, heads[3] < 4 ? "#ef4444" : "#16a34a"),
          );
          status(heads[3] < 4 ? "⚠️ Low end-line pressure! Raise tower or close valves." : `🗼 HGL flowing cleanly · End Pressure = ${pressureEnd.toFixed(0)} kPa`, heads[3] < 4 ? "warn" : "good");
        }

        const allOnBtn = btn("Open All Valves", () => {
          valves = [true, true, true];
          sfx.pop();
          render();
        }, { primary: true });
        const shutFarBtn = btn("Close House 3", () => {
          valves[2] = false;
          sfx.pop();
          render();
        });
        ctx.controls.append(allOnBtn, shutFarBtn);
        render();
      },
    },

    // =========================================================================
    // 7. UG · Reinforced Concrete & Rebar
    // =========================================================================
    {
      id: "rebar-concrete",
      tier: "ug",
      icon: "🧱",
      title: "Reinforced Concrete",
      prompt: "Drag the steel rebar into the true tension zone before applying the heavy load!",
      speech: {
        en: "Put steel rebar where the concrete stretches in tension, or the beam will crack!",
        fr: "Place les barres d’acier dans la zone tendue du béton, sinon la poutre va fissurer !",
        zh: "把钢筋放到受拉区再加载，放错位置混凝土就会开裂！",
        yue: "將鋼筋放喺受拉區先好加載，放錯位混凝土就會裂開！",
      },
      biggerIdea: {
        summary:
          "Concrete is strong in compression but weak in tension (~10% of compressive strength). Simply-supported beams stretch on the Bottom; cantilevers stretch on the Top!",
        formula: "Simply-Supported: M > 0 → Tension Bottom   |   Cantilever: M < 0 → Tension Top",
        note: "Steel rebar carries tensile stress across micro-cracks so the composite reinforced concrete beam stays ductile and safe.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, btn, readout, status, sfx } = ctx;
        const root = svg("Reinforced concrete rebar placement simulator", "0 0 640 400");
        ctx.stage.append(root);

        let beamType = "simple"; // "simple" | "cantilever"
        let rebarZone = "bottom"; // "top" | "mid" | "bottom"
        let loaded = false;

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        const supportLayer = shape(root, "g", {});
        const beamBody = shape(root, "rect", { x: 100, y: 155, width: 440, height: 84, rx: 8, fill: "#cbd5e1", stroke: "#475569", "stroke-width": 2.5 });
        const tensionHint = shape(root, "rect", { rx: 6, fill: "#f97316", "fill-opacity": 0.16 });
        const rebarLine = shape(root, "line", { x1: 114, x2: 526, stroke: "#b45309", "stroke-width": 8, "stroke-linecap": "round", "stroke-dasharray": "12 4" });
        const crackLayer = shape(root, "g", {});
        const loadLayer = shape(root, "g", {});

        const zoneY = { top: 170, mid: 197, bottom: 224 };

        const rebarHandle = handle(root, 320, zoneY[rebarZone], {
          color: "#b45309",
          r: 12,
          hitR: 26,
          label: "↕",
          pulse: true,
          attrs: { "aria-label": "Drag steel rebar vertically" },
          onDrag: {
            onMove(_x, y) {
              loaded = false;
              loadBtn.textContent = "Apply 120 kN Load";
              rebarZone = y < 184 ? "top" : y > 210 ? "bottom" : "mid";
              render();
            },
          },
        });

        function render() {
          const correctZone = beamType === "simple" ? "bottom" : "top";
          const isSafe = rebarZone === correctZone;
          const cracked = loaded && !isSafe;

          supportLayer.replaceChildren();
          if (beamType === "simple") {
            shape(supportLayer, "polygon", { points: "110,239 92,272 128,272", fill: "#334155" });
            shape(supportLayer, "polygon", { points: "530,239 512,272 548,272", fill: "#334155" });
          } else {
            shape(supportLayer, "rect", { x: 64, y: 120, width: 38, height: 154, rx: 4, fill: "#334155" });
          }

          // Tension zone shading
          tensionHint.setAttribute("x", 104);
          tensionHint.setAttribute("width", 432);
          tensionHint.setAttribute("height", 30);
          tensionHint.setAttribute("y", correctZone === "bottom" ? 206 : 158);

          const ry = zoneY[rebarZone];
          rebarLine.setAttribute("y1", ry);
          rebarLine.setAttribute("y2", ry);
          rebarHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cy", ry));
          rebarHandle.querySelectorAll("text").forEach((t) => t.setAttribute("y", ry + 5));

          // Load arrow
          loadLayer.replaceChildren();
          const lx = beamType === "simple" ? 320 : 510;
          shape(loadLayer, "line", { x1: lx, y1: 72, x2: lx, y2: 148, stroke: loaded ? "#ef4444" : "#94a3b8", "stroke-width": 6, "stroke-linecap": "round" });
          shape(loadLayer, "polygon", { points: `${lx},154 ${lx - 10},136 ${lx + 10},136`, fill: loaded ? "#ef4444" : "#94a3b8" });
          shape(loadLayer, "text", { x: lx, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: loaded ? "#ef4444" : "var(--muted)" }, loaded ? "120 kN ACTIVE" : "Ready (0 kN)");

          crackLayer.replaceChildren();
          if (cracked) {
            const cx = beamType === "simple" ? 320 : 128;
            const d =
              beamType === "simple"
                ? `M ${cx} 239 L ${cx - 8} 214 L ${cx + 7} 192 L ${cx - 4} 166`
                : `M ${cx} 155 L ${cx + 9} 182 L ${cx - 6} 204 L ${cx + 5} 228`;
            shape(crackLayer, "path", { d, fill: "none", stroke: "#ef4444", "stroke-width": 4.5, "stroke-linejoin": "round" });
          }

          readout.replaceChildren(
            metricRow(E, "Beam Support", beamType === "simple" ? "Simply-Supported" : "Cantilever"),
            metricRow(E, "Tension Zone", correctZone.toUpperCase(), "#f97316"),
            metricRow(E, "Rebar Placed", rebarZone.toUpperCase(), isSafe ? "#16a34a" : "#ef4444"),
            metricRow(E, "Load Test", cracked ? "TENSION CRACK!" : loaded ? "PASSED (Safe)" : "Not Loaded"),
          );

          if (cracked) {
            status(`💥 Concrete cracked in ${correctZone} tension zone! Drag rebar to ${correctZone.toUpperCase()}!`, "danger");
          } else if (loaded) {
            status(`✅ Rebar in ${correctZone} tension zone carried 120 kN cleanly!`, "good");
          } else {
            status(`🧱 Drag rebar to ${correctZone.toUpperCase()} zone, then tap Apply Load!`, "warn");
          }
        }

        const typeChips = chipGroup(
          [
            { value: "simple", label: "Simply Supported" },
            { value: "cantilever", label: "Cantilever" },
          ],
          "simple",
          (v) => {
            beamType = v;
            loaded = false;
            loadBtn.textContent = "Apply 120 kN Load";
            render();
          },
        );
        const loadBtn = btn("Apply 120 kN Load", () => {
          loaded = !loaded;
          const correctZone = beamType === "simple" ? "bottom" : "top";
          if (loaded) {
            if (rebarZone === correctZone) sfx.win();
            else sfx.boing();
          } else sfx.pop();
          loadBtn.textContent = loaded ? "Unload Beam" : "Apply 120 kN Load";
          render();
        }, { primary: true });

        ctx.controls.append(typeChips, loadBtn);
        render();
      },
    },

    // =========================================================================
    // 8. UG · Banked Curves & Traffic Shockwaves
    // =========================================================================
    {
      id: "traffic-banking",
      tier: "ug",
      icon: "🚗",
      title: "Banked Curves & Traffic",
      prompt: "Drag road bank angle θ for highway speed, and toggle Ramp Metering on the ring road!",
      speech: {
        en: "Bank the curve to match speed without skidding, and use ramp metering to stop phantom traffic jams!",
        fr: "Incline le virage pour la vitesse de croisière et active la régulation pour dissoudre les embouteillages !",
        zh: "调节弯道超高倾角匹配车速，并开启匝道控制消除幽灵堵车波！",
        yue: "調較彎道傾斜角配合車速，開埋匝道控制消除幽靈塞車波！",
      },
      biggerIdea: {
        summary:
          "A banked curve tilts the road normal force inward so gravity supplies centripetal acceleration v²/R at design speed without tire friction. On highways, ramp metering prevents car-following waves from amplifying into stop-and-go jams.",
        formula: "tan(θ_ideal) = v² / (g R)     Shockwave speed w = Δq / Δk",
        note: "Ring road uses a car-following Intelligent Driver / Newell delay model with 14 vehicles.",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Highway curve banking and traffic shockwave simulator", "0 0 640 400");
        ctx.stage.append(root);

        const R_m = 180; // curve radius m
        let speedKmh = 90; // 45 .. 130
        let bankDeg = 12; // 0 .. 28
        let rampMeter = false;

        // Left: Banked Curve Cross-Section
        shape(root, "rect", { x: 20, y: 20, width: 292, height: 360, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 166, y: 44, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Banked Curve (R = 180 m)");
        const roadG = shape(root, "g", { transform: "translate(166, 225)" });
        const roadSlab = shape(roadG, "rect", { x: -105, y: 0, width: 210, height: 18, rx: 4, fill: "#475569" });
        const carBox = shape(roadG, "rect", { x: -26, y: -26, width: 52, height: 24, rx: 6, fill: "#0ea5e9", stroke: "#0f172a", "stroke-width": 2 });
        const normalArrow = shape(roadG, "line", { x1: 0, y1: -14, x2: 0, y2: -74, stroke: "#16a34a", "stroke-width": 4 });
        const frictionArrow = shape(roadG, "line", { x1: 0, y1: -4, x2: 0, y2: -4, stroke: "#ef4444", "stroke-width": 4 });

        // Right: Ring Road Shockwave
        shape(root, "rect", { x: 324, y: 20, width: 296, height: 360, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 472, y: 44, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Ring-Road Traffic Flow");
        shape(root, "circle", { cx: 472, cy: 205, r: 108, fill: "none", stroke: "#475569", "stroke-width": 24 });
        shape(root, "circle", { cx: 472, cy: 205, r: 108, fill: "none", stroke: "#fef3c7", "stroke-width": 2, "stroke-dasharray": "8 8" });

        const N_CARS = 14;
        const cars = Array.from({ length: N_CARS }, (_, i) => ({
          s: (i / N_CARS) * Math.PI * 2,
          v: i === 0 ? 0.008 : 0.025,
        }));
        const carDots = cars.map(() => shape(root, "circle", { r: 7.5, stroke: "#0f172a", "stroke-width": 1.5 }));

        const bankHandle = handle(root, 260, 195, {
          color: "#f59e0b",
          r: 12,
          hitR: 25,
          label: "θ",
          pulse: true,
          attrs: { "aria-label": "Drag road bank angle" },
          onDrag: {
            onMove(_x, y) {
              bankDeg = Math.round(clamp((245 - y) / 4.2, 0, 28));
              renderCurve();
            },
          },
        });

        function renderCurve() {
          const vMs = speedKmh / 3.6;
          const idealRad = Math.atan((vMs * vMs) / (9.81 * R_m));
          const idealDeg = (idealRad * 180) / Math.PI;
          const bankRad = (bankDeg * Math.PI) / 180;
          // Required lateral friction coefficient mu_req
          const muReq = Math.abs((vMs * vMs) / (9.81 * R_m) - Math.tan(bankRad)) / (1 + ((vMs * vMs) / (9.81 * R_m)) * Math.tan(bankRad));
          const skid = muReq > 0.35;

          roadG.setAttribute("transform", `translate(166, 225) rotate(${-bankDeg})`);
          carBox.setAttribute("fill", skid ? "#ef4444" : "#0ea5e9");

          const latErr = (vMs * vMs) / (9.81 * R_m) - Math.tan(bankRad);
          frictionArrow.setAttribute("x2", clamp(-latErr * 120, -65, 65));

          const hy = 245 - bankDeg * 4.2;
          bankHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cy", hy));
          bankHandle.querySelectorAll("text").forEach((t) => t.setAttribute("y", hy + 5));

          readout.replaceChildren(
            metricRow(E, "Speed / Bank", `${speedKmh} km/h · θ=${bankDeg}°`),
            metricRow(E, "Ideal Bank θ*", `${idealDeg.toFixed(1)}°`, "#0284c7"),
            metricRow(E, "Friction μ_req", muReq.toFixed(2), skid ? "#ef4444" : "#16a34a"),
            metricRow(E, "Ramp Meter", rampMeter ? "ON (Smooth)" : "OFF (Shockwave)"),
          );
          status(skid ? `⚠️ Skidding risk! Ideal bank = ${idealDeg.toFixed(1)}°` : `🚗 Smooth Cornering · ${rampMeter ? "Traffic Smooth" : "Phantom Jam Active"}`, skid ? "danger" : "good");
        }

        let raf = 0;
        const loop = () => {
          const targetSpd = 0.026;
          const minGap = (Math.PI * 2) / (N_CARS * 1.45);
          for (let i = 0; i < N_CARS; i++) {
            const lead = cars[(i + 1) % N_CARS];
            const gap = ((lead.s - cars[i].s) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const desiredV = gap < minGap ? 0.002 : clamp((gap - 0.16) * 0.085, 0.002, targetSpd);
            // Ramp metering injects smooth damping vs raw delay oscillation
            const gain = rampMeter ? 0.18 : 0.045;
            cars[i].v += (desiredV - cars[i].v) * gain;
          }
          for (let i = 0; i < N_CARS; i++) {
            cars[i].s = (cars[i].s + cars[i].v) % (Math.PI * 2);
            const cx = 472 + 108 * Math.cos(cars[i].s);
            const cy = 205 + 108 * Math.sin(cars[i].s);
            carDots[i].setAttribute("cx", cx.toFixed(1));
            carDots[i].setAttribute("cy", cy.toFixed(1));
            const slow = cars[i].v < 0.012;
            carDots[i].setAttribute("fill", slow ? "#ef4444" : "#10b981");
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const spdBtn = btn("Speed 120 km/h", () => {
          speedKmh = speedKmh === 90 ? 120 : speedKmh === 120 ? 60 : 90;
          spdBtn.textContent = `Speed: ${speedKmh} km/h`;
          sfx.pop();
          renderCurve();
        });
        const meterBtn = btn("Ramp Metering: OFF", () => {
          rampMeter = !rampMeter;
          meterBtn.textContent = rampMeter ? "Ramp Metering: ON" : "Ramp Metering: OFF";
          meterBtn.classList.toggle("is-active", rampMeter);
          if (rampMeter) {
            cars.forEach((c) => { c.v = 0.02; });
          } else {
            cars[0].v = 0.001; // trigger phantom jam wave
          }
          sfx.chime();
          renderCurve();
        }, { primary: true });

        ctx.controls.append(spdBtn, meterBtn);
        renderCurve();
      },
    },

    // =========================================================================
    // 9. MS · Seismic Base Isolation & Tuned Damper
    // =========================================================================
    {
      id: "seismic-isolation",
      tier: "ms",
      icon: "🌋",
      title: "Seismic Isolation & TMD",
      prompt: "Trigger an earthquake and toggle Base Isolation + Rooftop TMD to protect the 5-story tower!",
      speech: {
        en: "Trigger the earthquake and switch on base isolators and a rooftop pendulum damper to cut floor sway!",
        fr: "Déclenche le séisme et active l’isolation parasismique et l’amortisseur de toit !",
        zh: "触发地震波，切换基础隔震支座与屋顶调谐质量阻尼器，对比楼层层间位移！",
        yue: "觸發地震波，切換基礎隔震支座同天台阻尼器，睇下點樣減低樓層搖晃！",
      },
      biggerIdea: {
        summary:
          "Elastomeric base isolators decouple the building from high-frequency ground shaking, shifting its fundamental period away from peak seismic energy while keeping upper stories rigid.",
        formula: "M x'' + C x' + K x = −M · 1 · ü_g(t)",
        note: "Integrates a real 6-DOF shear-building + base + TMD system under synthetic P-wave and S-wave ground acceleration.",
      },
      mount(ctx) {
        const { E, shape, svg, btn, chipGroup, readout, status, sfx, onCleanup } = ctx;
        const root = svg("5-story seismic base isolation and TMD simulator", "0 0 640 400");
        ctx.stage.append(root);

        let isolated = false;
        let tmdOn = false;
        let quakeAmp = 0;
        let quakeT = 0;

        // 5 floors (0=base/isolator, 1..5=stories) + TMD (index 6)
        const u = new Array(7).fill(0);
        const v = new Array(7).fill(0);
        let peakDriftPct = 0;
        const trace = [];

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        const groundBlock = shape(root, "rect", { x: 48, y: 328, width: 280, height: 34, rx: 6, fill: "#475569" });
        const bldgLayer = shape(root, "g", {});
        const baseHit = shape(root, "g", { cursor: "pointer", "aria-label": "Toggle base isolation" });
        shape(baseHit, "rect", { x: -54, y: 306, width: 108, height: 24, fill: "transparent" });
        const basePadA = shape(baseHit, "rect", { x: -48, y: 314, width: 24, height: 14, rx: 3, fill: "#334155" });
        const basePadB = shape(baseHit, "rect", { x: 24, y: 314, width: 24, height: 14, rx: 3, fill: "#334155" });
        const baseFixedBar = shape(baseHit, "rect", { x: -48, y: 320, width: 96, height: 8, fill: "#334155" });
        baseHit.addEventListener("click", () => {
          isolated = !isolated;
          isoBtn.textContent = isolated ? "Base Isolation: ON" : "Base Isolation: OFF";
          isoBtn.classList.toggle("is-active", isolated);
          sfx.chime();
        });

        const roofHit = shape(root, "g", { cursor: "pointer", "aria-label": "Toggle rooftop TMD" });
        shape(roofHit, "rect", { x: -44, y: -40, width: 88, height: 42, fill: "transparent" });
        const tmdGhost = shape(roofHit, "rect", { x: -18, y: -14, width: 36, height: 12, rx: 4, fill: "none", stroke: "#7c3aed", "stroke-width": 1.5, "stroke-dasharray": "3 2" });
        const tmdPendG = shape(roofHit, "g", { display: "none" });
        shape(tmdPendG, "line", { x1: -20, y1: 0, x2: 0, y2: -30, stroke: "#475569", "stroke-width": 3 });
        shape(tmdPendG, "line", { x1: 20, y1: 0, x2: 0, y2: -30, stroke: "#475569", "stroke-width": 3 });
        const tmdRod = shape(tmdPendG, "line", { x1: 0, y1: -30, x2: 0, y2: -8, stroke: "#7c3aed", "stroke-width": 3 });
        const tmdBall = shape(tmdPendG, "circle", { cx: 0, cy: -8, r: 9, fill: "#7c3aed", stroke: "#fff", "stroke-width": 2 });
        roofHit.addEventListener("click", () => {
          tmdOn = !tmdOn;
          tmdBtn.textContent = tmdOn ? "Rooftop TMD: ON" : "Rooftop TMD: OFF";
          tmdBtn.classList.toggle("is-active", tmdOn);
          sfx.pop();
        });

        // Right: Roof Displacement Trace
        shape(root, "rect", { x: 356, y: 40, width: 244, height: 318, rx: 14, fill: "var(--surface)", stroke: "var(--line)" });
        shape(root, "text", { x: 478, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Roof Drift History");
        shape(root, "line", { x1: 374, y1: 204, x2: 582, y2: 204, stroke: "var(--line-strong)", "stroke-dasharray": "4 4" });
        const tracePath = shape(root, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 2.8 });
        const driftGuide = shape(root, "text", { x: 478, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Max Drift: 0.0%");

        function stepSim(dt) {
          let ugdd = 0;
          if (quakeAmp > 0.02) {
            quakeT += dt;
            quakeAmp *= Math.exp(-0.28 * dt);
            // Rich P + S wave spectrum
            ugdd = quakeAmp * (Math.sin(quakeT * 10.5) * 0.7 + Math.sin(quakeT * 5.2) * 0.55);
          } else {
            quakeAmp = 0;
          }

          const m = 1.0;
          const kFloor = 135;
          const cFloor = 2.6;
          const kBase = isolated ? 18 : 1800;
          const cBase = isolated ? 3.2 : 18;
          const mTmd = 0.65, kTmd = 11.5, cTmd = 1.1;

          const f = new Array(7).fill(0);
          // Base DOF 0
          f[0] = -kBase * u[0] - cBase * v[0] + kFloor * (u[1] - u[0]) + cFloor * (v[1] - v[0]) - m * ugdd;
          for (let i = 1; i <= 4; i++) {
            f[i] = -kFloor * (u[i] - u[i - 1]) - cFloor * (v[i] - v[i - 1]) + kFloor * (u[i + 1] - u[i]) + cFloor * (v[i + 1] - v[i]) - m * ugdd;
          }
          // Roof DOF 5
          f[5] = -kFloor * (u[5] - u[4]) - cFloor * (v[5] - v[4]) - m * ugdd;
          if (tmdOn) {
            f[5] += kTmd * (u[6] - u[5]) + cTmd * (v[6] - v[5]);
            f[6] = -kTmd * (u[6] - u[5]) - cTmd * (v[6] - v[5]) - mTmd * ugdd;
          } else {
            u[6] = u[5];
            v[6] = v[5];
          }

          for (let i = 0; i < 6; i++) {
            v[i] += (f[i] / m) * dt;
            u[i] += v[i] * dt;
          }
          if (tmdOn) {
            v[6] += (f[6] / mTmd) * dt;
            u[6] += v[6] * dt;
          }
          return ugdd;
        }

        function renderScene(ugdd) {
          const gShift = clamp(ugdd * 0.25, -14, 14);
          groundBlock.setAttribute("x", 48 + gShift);

          bldgLayer.replaceChildren();
          const cx0 = 188;
          const floorH = 44;
          const baseY = 328;

          // Update persistent base isolator pads / anchor
          const bx = cx0 + clamp(u[0] * 1.4, -38, 38);
          baseHit.setAttribute("transform", `translate(${bx.toFixed(1)}, 0)`);
          basePadA.setAttribute("display", isolated ? "inline" : "none");
          basePadB.setAttribute("display", isolated ? "inline" : "none");
          basePadA.setAttribute("fill", "#16a34a");
          basePadB.setAttribute("fill", "#16a34a");
          baseFixedBar.setAttribute("display", isolated ? "none" : "inline");

          let maxStoryDrift = 0;
          for (let i = 1; i <= 5; i++) {
            const xBot = cx0 + clamp(u[i - 1] * 1.4, -44, 44);
            const xTop = cx0 + clamp(u[i] * 1.4, -44, 44);
            const yBot = baseY - 14 - (i - 1) * floorH;
            const yTop = yBot - floorH;
            const drift = Math.abs(u[i] - u[i - 1]) * 0.22; // %
            if (drift > maxStoryDrift) maxStoryDrift = drift;

            const colColor = drift > 2.0 ? "#ef4444" : drift > 1.0 ? "#f59e0b" : "#0284c7";
            shape(bldgLayer, "line", { x1: xBot - 42, y1: yBot, x2: xTop - 42, y2: yTop, stroke: colColor, "stroke-width": 5 });
            shape(bldgLayer, "line", { x1: xBot + 42, y1: yBot, x2: xTop + 42, y2: yTop, stroke: colColor, "stroke-width": 5 });
            shape(bldgLayer, "rect", { x: xTop - 48, y: yTop - 6, width: 96, height: 10, rx: 3, fill: "#0f172a" });
          }

          if (maxStoryDrift > peakDriftPct) peakDriftPct = maxStoryDrift;

          const rx = cx0 + clamp(u[5] * 1.4, -44, 44);
          const ry = baseY - 14 - 5 * floorH - 6;
          roofHit.setAttribute("transform", `translate(${rx.toFixed(1)}, ${ry.toFixed(1)})`);
          tmdGhost.setAttribute("display", tmdOn ? "none" : "inline");
          tmdPendG.setAttribute("display", tmdOn ? "inline" : "none");
          if (tmdOn) {
            const dx = clamp((u[6] - u[5]) * 1.4, -22, 22);
            tmdRod.setAttribute("x2", dx.toFixed(1));
            tmdBall.setAttribute("cx", dx.toFixed(1));
          }

          trace.push(u[5]);
          if (trace.length > 100) trace.shift();
          if (trace.length > 1) {
            const d = trace.map((val, idx) => {
              const px = 374 + (idx / 100) * 208;
              const py = 204 + clamp(val * 2.5, -100, 100);
              return `${idx === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
            }).join(" ");
            tracePath.setAttribute("d", d);
          }
          driftGuide.textContent = `Peak Inter-Story Drift: ${peakDriftPct.toFixed(2)}%`;

          readout.replaceChildren(
            metricRow(E, "Foundation", isolated ? "Base Isolated" : "Fixed Base", isolated ? "#16a34a" : "#0284c7"),
            metricRow(E, "Rooftop TMD", tmdOn ? "ON" : "OFF"),
            metricRow(E, "Peak Drift", `${peakDriftPct.toFixed(2)}%`, peakDriftPct > 2.0 ? "#ef4444" : "#16a34a"),
          );
          status(peakDriftPct > 2.0 ? "⚠️ High Drift Damage! Try Base Isolation + TMD!" : "🌋 Low Inter-Story Drift · Structure Safe", peakDriftPct > 2.0 ? "danger" : "good");
        }

        let raf = 0;
        const loop = () => {
          let ugdd = 0;
          for (let s = 0; s < 3; s++) ugdd = stepSim(0.012);
          renderScene(ugdd);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const triggerQuake = btn("🌋 Trigger Quake", () => {
          peakDriftPct = 0;
          quakeAmp = 48;
          quakeT = 0;
          sfx.boing();
        }, { primary: true });

        const isoBtn = btn("Base Isolation: OFF", () => {
          isolated = !isolated;
          isoBtn.textContent = isolated ? "Base Isolation: ON" : "Base Isolation: OFF";
          isoBtn.classList.toggle("is-active", isolated);
          sfx.chime();
        });
        const tmdBtn = btn("Rooftop TMD: OFF", () => {
          tmdOn = !tmdOn;
          tmdBtn.textContent = tmdOn ? "Rooftop TMD: ON" : "Rooftop TMD: OFF";
          tmdBtn.classList.toggle("is-active", tmdOn);
          sfx.pop();
        });

        ctx.controls.append(triggerQuake, isoBtn, tmdBtn);
        // Kick off gentle initial tremor so stage looks alive immediately
        quakeAmp = 26;
      },
    },

    // =========================================================================
    // 10. MS · Matrix Structural Analysis (FEM)
    // =========================================================================
    {
      id: "structural-fem",
      tier: "ms",
      icon: "📐",
      title: "Structural FEM & M(x)",
      prompt: "Drag the girder load and switch support pins (Fixed / Pin / Roller) to solve [K]u = f!",
      speech: {
        en: "Move the load and change support boundary conditions to solve the frame stiffness matrix and bending moments!",
        fr: "Déplace la charge et change les appuis pour résoudre la matrice de rigidité et tracer les moments fléchissants !",
        zh: "移动荷载并切换支座约束，求解框架刚度矩阵并绘制弯矩图与剪力图！",
        yue: "郁動荷載同轉支座約束，解框架剛度矩陣再畫剪力同彎矩圖！",
      },
      biggerIdea: {
        summary:
          "Each frame member contributes a 6×6 Euler-Bernoulli stiffness matrix [k] rotated into global coordinates. Assembling [K]u = f yields nodal deflections and exact internal shear V(x) and moment M(x).",
        formula: "[K] u = f     M(x) = E I v''(x)     V(x) = −dM/dx",
        note: "Switching base supports from Pin to Fixed prevents column-base rotation, cutting mid-span girder bending moment!",
      },
      mount(ctx) {
        const { E, shape, svg, handle, chipGroup, readout, status, sfx } = ctx;
        const root = svg("2D portal frame matrix FEM solver", "0 0 640 400");
        ctx.stage.append(root);

        let leftSupp = "fixed"; // "fixed" | "pin"
        let rightSupp = "roller"; // "pin" | "roller" | "fixed"
        let loadFrac = 0.5; // 0.2 .. 0.8 along girder
        let loadKN = 40;

        // Top: Portal Frame
        shape(root, "rect", { x: 20, y: 18, width: 600, height: 222, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        // Bottom: Shear & Moment diagrams
        shape(root, "rect", { x: 20, y: 248, width: 294, height: 132, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "rect", { x: 326, y: 248, width: 294, height: 132, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 167, y: 268, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Girder Shear V(x)");
        shape(root, "text", { x: 473, y: 268, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Girder Moment M(x)");
        shape(root, "line", { x1: 42, y1: 318, x2: 292, y2: 318, stroke: "var(--line-strong)" });
        shape(root, "line", { x1: 348, y1: 318, x2: 598, y2: 318, stroke: "var(--line-strong)" });

        const vPath = shape(root, "path", { fill: "#0ea5e9", "fill-opacity": 0.28, stroke: "#0284c7", "stroke-width": 2.5 });
        const mPath = shape(root, "path", { fill: "#f97316", "fill-opacity": 0.28, stroke: "#ef4444", "stroke-width": 2.5 });
        const frameLayer = shape(root, "g", {});

        const xL = 140, xR = 500, yBot = 212, yTop = 86;

        const loadHandle = handle(root, 320, 56, {
          color: "#ef4444",
          r: 12,
          hitR: 26,
          label: "F",
          pulse: true,
          attrs: { "aria-label": "Drag frame girder load" },
          onDrag: {
            onMove(x, y) {
              loadFrac = clamp((x - xL) / (xR - xL), 0.15, 0.85);
              loadKN = Math.round(clamp((yTop - y) * 1.1, 15, 70));
              render();
            },
          },
        });

        // 2D Frame Element Stiffness Matrix (6x6) in local -> global
        function elemMatrix(x1, y1, x2, y2, EA, EI) {
          const dx = x2 - x1, dy = y2 - y1;
          const L = Math.hypot(dx, dy);
          const c = dx / L, s = dy / L;
          const L2 = L * L, L3 = L2 * L;
          const kA = EA / L;
          const k1 = (12 * EI) / L3, k2 = (6 * EI) / L2, k3 = (4 * EI) / L, k4 = (2 * EI) / L;
          const kl = [
            [kA, 0, 0, -kA, 0, 0],
            [0, k1, k2, 0, -k1, k2],
            [0, k2, k3, 0, -k2, k4],
            [-kA, 0, 0, kA, 0, 0],
            [0, -k1, -k2, 0, k1, -k2],
            [0, k2, k4, 0, -k2, k3],
          ];
          const T = [
            [c, s, 0, 0, 0, 0],
            [-s, c, 0, 0, 0, 0],
            [0, 0, 1, 0, 0, 0],
            [0, 0, 0, c, s, 0],
            [0, 0, 0, -s, c, 0],
            [0, 0, 0, 0, 0, 1],
          ];
          // K_g = T^T * kl * T
          const kt = Array.from({ length: 6 }, () => new Array(6).fill(0));
          for (let i = 0; i < 6; i++) {
            for (let j = 0; j < 6; j++) {
              let sum = 0;
              for (let m = 0; m < 6; m++) sum += kl[i][m] * T[m][j];
              kt[i][j] = sum;
            }
          }
          const kg = Array.from({ length: 6 }, () => new Array(6).fill(0));
          for (let i = 0; i < 6; i++) {
            for (let j = 0; j < 6; j++) {
              let sum = 0;
              for (let m = 0; m < 6; m++) sum += T[m][i] * kt[m][j];
              kg[i][j] = sum;
            }
          }
          return { kg, kl, T, L };
        }

        function solveFrame() {
          // 5 nodes: 0(BL), 1(TL), 2(Load on girder), 3(TR), 4(BR) -> 15 DOFs
          // Use physical meters: span = 6m, height = 3m (upward y+)
          const Lm = 6.0, Hm = 3.0;
          const xm = loadFrac * Lm;
          const nodes = [
            [0, 0], [0, Hm], [xm, Hm], [Lm, Hm], [Lm, 0],
          ];
          const elems = [[0, 1], [1, 2], [2, 3], [3, 4]];
          const EA = 2e5, EI = 8e3;
          const K = Array.from({ length: 15 }, () => new Array(15).fill(0));
          const f = new Array(15).fill(0);

          const eData = elems.map(([a, b]) => {
            const em = elemMatrix(nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1], EA, EI);
            const dofs = [3 * a, 3 * a + 1, 3 * a + 2, 3 * b, 3 * b + 1, 3 * b + 2];
            for (let r = 0; r < 6; r++) {
              for (let c = 0; c < 6; c++) K[dofs[r]][dofs[c]] += em.kg[r][c];
            }
            return { ...em, dofs };
          });

          // Boundary conditions at node 0 & node 4
          const pen = 1e10;
          // Left support: u0, v0 constrained; theta0 if fixed
          K[0][0] += pen; K[1][1] += pen;
          if (leftSupp === "fixed") K[2][2] += pen;
          // Right support: v4 constrained; u4 if pin/fixed; theta4 if fixed
          K[13][13] += pen;
          if (rightSupp !== "roller") K[12][12] += pen;
          if (rightSupp === "fixed") K[14][14] += pen;

          // Downward point load at node 2 (DOF 3*2 + 1 = 7)
          f[7] = -loadKN;

          const u = solveLinear(K, f);

          // Recover local end forces for girder segments (elems[1] and elems[2])
          const endForces = (ed) => {
            const ug = ed.dofs.map((d) => u[d]);
            const ul = new Array(6).fill(0);
            for (let i = 0; i < 6; i++) {
              for (let j = 0; j < 6; j++) ul[i] += ed.T[i][j] * ug[j];
            }
            const fl = new Array(6).fill(0);
            for (let i = 0; i < 6; i++) {
              for (let j = 0; j < 6; j++) fl[i] += ed.kl[i][j] * ul[j];
            }
            return fl; // [N1, V1, M1, N2, V2, M2]
          };

          const fG1 = endForces(eData[1]);
          const fG2 = endForces(eData[2]);
          return { u, fG1, fG2, Lm, Hm };
        }

        function render() {
          const { u, fG1, fG2, Lm, Hm } = solveFrame();
          frameLayer.replaceChildren();

          const toPx = (xm, ym, ux = 0, uy = 0) => [
            xL + (xm / Lm) * (xR - xL) + ux * 1800,
            yBot - (ym / Hm) * (yBot - yTop) - uy * 1800,
          ];
          const xm = loadFrac * Lm;
          const p0 = toPx(0, 0, u[0], u[1]);
          const p1 = toPx(0, Hm, u[3], u[4]);
          const p2 = toPx(xm, Hm, u[6], u[7]);
          const p3 = toPx(Lm, Hm, u[9], u[10]);
          const p4 = toPx(Lm, 0, u[12], u[13]);

          // Undeformed ghost frame
          shape(frameLayer, "polyline", { points: `${xL},${yBot} ${xL},${yTop} ${xR},${yTop} ${xR},${yBot}`, fill: "none", stroke: "var(--line-strong)", "stroke-width": 4, "stroke-dasharray": "5 5" });
          // Deflected frame
          shape(frameLayer, "polyline", {
            points: `${p0[0].toFixed(1)},${p0[1].toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} ${p3[0].toFixed(1)},${p3[1].toFixed(1)} ${p4[0].toFixed(1)},${p4[1].toFixed(1)}`,
            fill: "none",
            stroke: "#0284c7",
            "stroke-width": 6,
            "stroke-linejoin": "round",
            "stroke-linecap": "round",
          });

          // Draw supports
          const drawSupp = (x, kind) => {
            if (kind === "fixed") {
              shape(frameLayer, "rect", { x: x - 20, y: yBot, width: 40, height: 12, rx: 3, fill: "#334155" });
            } else if (kind === "pin") {
              shape(frameLayer, "polygon", { points: `${x},${yBot} ${x - 14},${yBot + 20} ${x + 14},${yBot + 20}`, fill: "#334155" });
            } else {
              shape(frameLayer, "polygon", { points: `${x},${yBot} ${x - 12},${yBot + 16} ${x + 12},${yBot + 16}`, fill: "#334155" });
              shape(frameLayer, "circle", { cx: x - 7, cy: yBot + 21, r: 4, fill: "#334155" });
              shape(frameLayer, "circle", { cx: x + 7, cy: yBot + 21, r: 4, fill: "#334155" });
            }
          };
          drawSupp(xL, leftSupp);
          drawSupp(xR, rightSupp);

          // Load arrow
          const lx = xL + loadFrac * (xR - xL);
          const hy = yTop - loadKN * 0.85;
          shape(frameLayer, "line", { x1: lx, y1: hy, x2: lx, y2: p2[1] - 4, stroke: "#ef4444", "stroke-width": 4.5 });
          loadHandle.querySelectorAll("circle").forEach((c) => { c.setAttribute("cx", lx); c.setAttribute("cy", hy); });
          loadHandle.querySelectorAll("text").forEach((t) => { t.setAttribute("x", lx); t.setAttribute("y", hy + 5); });

          // V(x) & M(x) diagrams across girder x = 0..Lm
          // Segment 1: V = fG1[1], M(0) = -fG1[2], M(xm) = fG1[5]
          // Segment 2: V = fG2[1], M(xm) = -fG2[2], M(Lm) = fG2[5]
          const V1 = fG1[1], V2 = fG2[1];
          const M_left = -fG1[2], M_mid = fG1[5], M_right = fG2[5];
          const maxV = Math.max(20, Math.abs(V1), Math.abs(V2));
          const maxM = Math.max(25, Math.abs(M_left), Math.abs(M_mid), Math.abs(M_right));

          const vx0 = 42, vx1 = 292, vMid = vx0 + loadFrac * (vx1 - vx0), vy0 = 318;
          const vyA = vy0 - (V1 / maxV) * 38;
          const vyB = vy0 - (V2 / maxV) * 38;
          vPath.setAttribute("d", `M ${vx0} ${vy0} L ${vx0} ${vyA.toFixed(1)} L ${vMid.toFixed(1)} ${vyA.toFixed(1)} L ${vMid.toFixed(1)} ${vyB.toFixed(1)} L ${vx1} ${vyB.toFixed(1)} L ${vx1} ${vy0} Z`);

          const mx0 = 348, mx1 = 598, mMid = mx0 + loadFrac * (mx1 - mx0), my0 = 318;
          // Sagging M > 0 plotted downward (engineering convention) or upward; plot positive sagging downward
          const myL = my0 + (M_left / maxM) * 38;
          const myM = my0 + (M_mid / maxM) * 38;
          const myR = my0 + (M_right / maxM) * 38;
          mPath.setAttribute("d", `M ${mx0} ${my0} L ${mx0} ${myL.toFixed(1)} L ${mMid.toFixed(1)} ${myM.toFixed(1)} L ${mx1} ${myR.toFixed(1)} L ${mx1} ${my0} Z`);

          const peakDeflMm = Math.abs(u[7]) * 1000;
          readout.replaceChildren(
            metricRow(E, "Supports", `L:${leftSupp} · R:${rightSupp}`),
            metricRow(E, "Peak Defl. δ", `${peakDeflMm.toFixed(2)} mm`, "#0284c7"),
            metricRow(E, "Peak Shear V", `${Math.max(Math.abs(V1), Math.abs(V2)).toFixed(1)} kN`),
            metricRow(E, "Mid Moment M", `${M_mid.toFixed(1)} kN·m`, "#ef4444"),
          );
          status(`📐 [K]u=f solved · Mid-span M = ${M_mid.toFixed(1)} kN·m, δ = ${peakDeflMm.toFixed(2)} mm`, "good");
        }

        const lChips = chipGroup(
          [
            { value: "fixed", label: "L: Fixed" },
            { value: "pin", label: "L: Pin" },
          ],
          "fixed",
          (v) => { leftSupp = v; render(); },
        );
        const rChips = chipGroup(
          [
            { value: "roller", label: "R: Roller" },
            { value: "pin", label: "R: Pin" },
            { value: "fixed", label: "R: Fixed" },
          ],
          "roller",
          (v) => { rightSupp = v; render(); },
        );
        ctx.controls.append(lChips, rChips);
        render();
      },
    },

    // =========================================================================
    // 11. PhD · Geotechnical Liquefaction & Slope Stability
    // =========================================================================
    {
      id: "soil-liquefaction",
      tier: "phd",
      icon: "💧",
      title: "Soil Liquefaction",
      prompt: "Trigger seismic shaking cycles to raise pore pressure u, or install gravel drains!",
      speech: {
        en: "Shake saturated sand to watch pore water pressure destroy effective stress, then install gravel drains!",
        fr: "Secoue le sable saturé pour voir la pression interstitielle annuler la contrainte effective, puis installe des drains !",
        zh: "施加地震循环荷载让孔隙水压力升高导致砂土液化，然后安装碎石排水井恢复有效应力！",
        yue: "加地震搖晃令孔隙水壓升高導致砂土液化，再裝碎石排水井恢復有效應力！",
      },
      biggerIdea: {
        summary:
          "Terzaghi's effective stress σ' = σ − u governs soil friction. Cyclic shaking in undrained saturated sand spikes pore pressure u until σ' → 0 (liquefaction), dropping Bishop slip-circle Factor of Safety below 1.0.",
        formula: "σ' = σ − u     τ_f = c' + σ' tan(φ')     FS = Σ τ_f / Σ τ_drive",
        note: "Vertical stone/gravel drains provide short drainage paths so excess pore pressure dissipates before liquefaction triggers slope failure.",
      },
      mount(ctx) {
        const { E, shape, svg, btn, readout, status, sfx, onCleanup } = ctx;
        const root = svg("Geotechnical soil liquefaction and Bishop slope stability simulator", "0 0 640 400");
        ctx.stage.append(root);

        let ru = 0.15; // pore pressure ratio u / sigma_v in [0.05 .. 0.96]
        let drainsOn = false;
        let shaking = false;
        let shakePhase = 0;

        shape(root, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--sky-soft)", stroke: "var(--line)" });
        // Slope geometry (tap slope to toggle gravel drains directly)
        const slopeGroup = shape(root, "g", { cursor: "pointer", "aria-label": "Tap slope to toggle gravel drains" });
        const soilBody = shape(slopeGroup, "path", {
          d: "M 40 130 L 240 130 L 420 290 L 600 290 L 600 365 L 40 365 Z",
          stroke: "#78350f",
          "stroke-width": 2.5,
        });
        const drainLayer = shape(slopeGroup, "g", {});
        const slipArc = shape(slopeGroup, "path", {
          d: "M 135 130 A 165 165 0 0 0 390 263",
          fill: "none",
          stroke: "#ef4444",
          "stroke-width": 3.5,
          "stroke-dasharray": "8 5",
        });
        const slideBlock = shape(slopeGroup, "path", {
          d: "M 135 130 L 240 130 L 390 263 A 165 165 0 0 1 135 130 Z",
          fill: "#f59e0b",
          "fill-opacity": 0.3,
        });
        slopeGroup.addEventListener("click", () => {
          drainsOn = !drainsOn;
          drainBtn.textContent = drainsOn ? "Gravel Drains: ON" : "Gravel Drains: OFF";
          drainBtn.classList.toggle("is-active", drainsOn);
          sfx.chime();
          render();
        });

        // Piezometer / Pore-pressure gauge on right
        shape(root, "rect", { x: 468, y: 42, width: 132, height: 220, rx: 14, fill: "var(--surface)", stroke: "var(--line)" });
        shape(root, "text", { x: 534, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Pore Ratio r_u");
        shape(root, "rect", { x: 512, y: 82, width: 44, height: 148, rx: 8, fill: "var(--surface-low)", stroke: "#475569", "stroke-width": 2 });
        const poreBar = shape(root, "rect", { x: 514, y: 180, width: 40, height: 48, rx: 6, fill: "#0ea5e9" });
        const ruText = shape(root, "text", { x: 534, y: 248, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "0.15");

        function render() {
          const sigmaTotal = 120; // kPa
          const uPore = ru * sigmaTotal;
          const sigmaEff = sigmaTotal - uPore;
          // Simplified Bishop slip-circle Factor of Safety
          const fs = 0.12 + 1.48 * (1 - ru);
          const liquefied = fs < 1.0;

          // Color soil from warm sand (#eab308) to blue-gray slurry (#64748b / #38bdf8)
          const rCol = Math.round(lerp(217, 71, ru));
          const gCol = Math.round(lerp(170, 135, ru));
          const bCol = Math.round(lerp(80, 185, ru));
          soilBody.setAttribute("fill", `rgb(${rCol},${gCol},${bCol})`);

          drainLayer.replaceChildren();
          if (drainsOn) {
            for (const dx of [175, 225, 275, 325]) {
              const topY = dx <= 240 ? 130 : 130 + ((dx - 240) / 180) * 160;
              shape(drainLayer, "rect", { x: dx - 6, y: topY, width: 12, height: 345 - topY, rx: 3, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 1.5, "stroke-dasharray": "4 3" });
            }
          }

          const slideShift = liquefied ? clamp((1.0 - fs) * 60, 4, 24) : 0;
          slideBlock.setAttribute("transform", `translate(${slideShift.toFixed(1)}, ${(slideShift * 0.7).toFixed(1)})`);
          slideBlock.setAttribute("fill", liquefied ? "#ef4444" : "#16a34a");
          slideBlock.setAttribute("fill-opacity", liquefied ? "0.45" : "0.18");
          slipArc.setAttribute("stroke", liquefied ? "#ef4444" : "#16a34a");

          const barH = clamp(ru * 144, 6, 144);
          poreBar.setAttribute("y", 228 - barH);
          poreBar.setAttribute("height", barH);
          poreBar.setAttribute("fill", ru > 0.65 ? "#ef4444" : "#0ea5e9");
          ruText.textContent = `r_u = ${ru.toFixed(2)}`;

          const jx = shaking ? Math.sin(shakePhase * 28) * 6 : 0;
          slopeGroup.setAttribute("transform", `translate(${jx.toFixed(1)}, 0)`);

          readout.replaceChildren(
            metricRow(E, "Total Stress σ", `${sigmaTotal} kPa`),
            metricRow(E, "Pore Pressure u", `${uPore.toFixed(0)} kPa (r_u=${ru.toFixed(2)})`, "#0284c7"),
            metricRow(E, "Effective σ' = σ−u", `${sigmaEff.toFixed(0)} kPa`, sigmaEff < 40 ? "#ef4444" : "#16a34a"),
            metricRow(E, "Bishop FS", fs.toFixed(2), liquefied ? "#ef4444" : "#16a34a"),
          );

          if (liquefied) {
            status(`💥 LIQUEFACTION! σ' = ${sigmaEff.toFixed(0)} kPa, Slope FS = ${fs.toFixed(2)} < 1.0!`, "danger");
          } else {
            status(drainsOn ? `✅ Gravel Drains Active · FS = ${fs.toFixed(2)} (Slope Stable)` : `💧 Saturated Slope · FS = ${fs.toFixed(2)} (Tap Shake to test)`, "good");
          }
        }

        let raf = 0;
        const loop = () => {
          if (shaking) {
            shakePhase += 0.03;
            const build = drainsOn ? 0.0025 : 0.011;
            const drain = drainsOn ? 0.009 : 0.001;
            ru = clamp(ru + build - drain * ru, 0.1, 0.92);
            if (shakePhase > 2.2) shaking = false;
            render();
          } else if (drainsOn && ru > 0.14) {
            ru = Math.max(0.12, ru - 0.01);
            render();
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        onCleanup(() => cancelAnimationFrame(raf));

        const shakeBtn = btn("🌋 Shake Slope (10 Cycles)", () => {
          shaking = true;
          shakePhase = 0;
          sfx.boing();
        }, { primary: true });

        const drainBtn = btn("Gravel Drains: OFF", () => {
          drainsOn = !drainsOn;
          drainBtn.textContent = drainsOn ? "Gravel Drains: ON" : "Gravel Drains: OFF";
          drainBtn.classList.toggle("is-active", drainsOn);
          sfx.chime();
          render();
        });
        const resetBtn = btn("Reset Pore Pressure", () => {
          shaking = false;
          ru = 0.15;
          sfx.pop();
          render();
        });

        ctx.controls.append(shakeBtn, drainBtn, resetBtn);
        render();
      },
    },

    // =========================================================================
    // 12. PhD · Structural Reliability & Resilient Design
    // =========================================================================
    {
      id: "reliability-pareto",
      tier: "phd",
      icon: "📊",
      title: "Reliability & Carbon Pareto",
      prompt: "Drag steel capacity μ_R and toggle Low-Carbon Mix to optimize safety β vs CO₂!",
      speech: {
        en: "Balance structural reliability index beta against embodied carbon on the Pareto frontier!",
        fr: "Optimise l’indice de fiabilité bêta face à l’empreinte carbone sur la frontière de Pareto !",
        zh: "拖动结构抗力均值与低碳材料选项，在可靠性指标与隐含碳帕累托前沿间权衡设计！",
        yue: "拖動結構抗力均值同低碳材料選項，喺可靠度指標同碳排放柏拉圖前沿之間尋優！",
      },
      biggerIdea: {
        summary:
          "Civil structures face uncertain loads S and material resistances R. The Hasofer-Lind reliability index β measures safety in standard deviations; multi-objective design balances failure probability P_f = Φ(−β) against embodied carbon.",
        formula: "β = (μ_R − μ_S) / √(σ_R² + σ_S²)     P_f = Φ(−β)",
        note: "Code targets typically require β ≥ 3.0–3.5 (P_f ≤ 10⁻³). Low-carbon SCM concrete/recycled steel shifts the Pareto frontier downward!",
      },
      mount(ctx) {
        const { E, shape, svg, handle, btn, readout, status, sfx } = ctx;
        const root = svg("Structural reliability index and carbon Pareto frontier", "0 0 640 400");
        ctx.stage.append(root);

        let muR = 320; // 210 .. 460 MPa
        let highHazard = false; // increases muS/sigS
        let lowCarbon = false; // shifts CO2 frontier down by 32%

        // Left: R & S Probability Distributions
        shape(root, "rect", { x: 20, y: 22, width: 298, height: 356, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 169, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Load (S) vs Resistance (R)");
        const ox1 = 40, oy1 = 330, pw1 = 258, ph1 = 225;
        shape(root, "line", { x1: ox1, y1: oy1, x2: ox1 + pw1, y2: oy1, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "text", { x: ox1 + pw1 / 2, y: 356, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Stress / Capacity (MPa)");

        const sPath = shape(root, "path", { fill: "#ef4444", "fill-opacity": 0.24, stroke: "#ef4444", "stroke-width": 2.5 });
        const rPath = shape(root, "path", { fill: "#0ea5e9", "fill-opacity": 0.24, stroke: "#0284c7", "stroke-width": 2.5 });
        const pfFill = shape(root, "path", { fill: "#7c3aed", "fill-opacity": 0.45 });

        // Right: Embodied Carbon vs Failure Prob Pareto Frontier
        shape(root, "rect", { x: 330, y: 22, width: 290, height: 356, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        shape(root, "text", { x: 475, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Carbon vs Risk Pareto");
        const ox2 = 376, oy2 = 330, pw2 = 222, ph2 = 235;
        shape(root, "line", { x1: ox2, y1: oy2, x2: ox2 + pw2, y2: oy2, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "line", { x1: ox2, y1: oy2, x2: ox2, y2: oy2 - ph2, stroke: "var(--ink)", "stroke-width": 2 });
        shape(root, "text", { x: ox2 + pw2 / 2, y: 356, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Reliability Index β (Safer →)");
        shape(root, "text", { x: 348, y: oy2 - ph2 / 2, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, transform: `rotate(-90 348 ${oy2 - ph2 / 2})` }, "Embodied Carbon (tCO₂)");

        const paretoCurve = shape(root, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3, "stroke-dasharray": "6 4" });
        const codeLine = shape(root, "line", { y1: oy2 - ph2, y2: oy2, stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "4 4" });
        const designDot = shape(root, "circle", { r: 8, fill: "#0284c7", stroke: "#fff", "stroke-width": 2.5 });

        const capHandle = handle(root, 180, 120, {
          color: "#0284c7",
          r: 12,
          hitR: 26,
          label: "μR",
          pulse: true,
          attrs: { "aria-label": "Drag mean resistance capacity" },
          onDrag: {
            onMove(x) {
              muR = Math.round(clamp(((x - ox1) / pw1) * 460 + 40, 200, 460));
              render();
            },
          },
        });

        function gauss(x, mu, sig) {
          return Math.exp(-0.5 * Math.pow((x - mu) / sig, 2)) / (sig * Math.sqrt(2 * Math.PI));
        }

        function calcMetrics(cap) {
          const muS = highHazard ? 215 : 175;
          const sigS = highHazard ? 36 : 24;
          const sigR = 26;
          const beta = (cap - muS) / Math.hypot(sigR, sigS);
          const pf = normCdf(-beta);
          const carbBase = 120 + Math.pow((cap - 160) / 14, 1.55) * 4.5;
          const carbon = carbBase * (lowCarbon ? 0.68 : 1.0);
          return { muS, sigS, sigR, beta, pf, carbon };
        }

        function render() {
          const { muS, sigS, sigR, beta, pf, carbon } = calcMetrics(muR);

          const xMin = 40, xMax = 500;
          const toX1 = (val) => ox1 + ((val - xMin) / (xMax - xMin)) * pw1;
          const toY1 = (pdf) => oy1 - clamp(pdf * 11500, 0, ph1);

          let dS = `M ${ox1} ${oy1}`, dR = `M ${ox1} ${oy1}`, dOv = `M ${ox1} ${oy1}`;
          for (let i = 0; i <= 90; i++) {
            const xVal = lerp(xMin, xMax, i / 90);
            const px = toX1(xVal).toFixed(1);
            const pS = gauss(xVal, muS, sigS);
            const pR = gauss(xVal, muR, sigR);
            dS += ` L ${px} ${toY1(pS).toFixed(1)}`;
            dR += ` L ${px} ${toY1(pR).toFixed(1)}`;
            dOv += ` L ${px} ${toY1(Math.min(pS, pR)).toFixed(1)}`;
          }
          sPath.setAttribute("d", `${dS} L ${ox1 + pw1} ${oy1} Z`);
          rPath.setAttribute("d", `${dR} L ${ox1 + pw1} ${oy1} Z`);
          pfFill.setAttribute("d", `${dOv} L ${ox1 + pw1} ${oy1} Z`);

          const hx = toX1(muR);
          const hy = toY1(gauss(muR, muR, sigR));
          capHandle.querySelectorAll("circle").forEach((c) => { c.setAttribute("cx", hx); c.setAttribute("cy", hy); });
          capHandle.querySelectorAll("text").forEach((t) => { t.setAttribute("x", hx); t.setAttribute("y", hy + 4); });

          // Pareto frontier across cap = 200..460
          const bToX = (b) => ox2 + clamp(((b - 0.5) / 5.5) * pw2, 0, pw2);
          const cToY = (c) => oy2 - clamp(((c - 80) / 420) * ph2, 0, ph2);

          let dPar = "";
          for (let i = 0; i <= 30; i++) {
            const cap = lerp(200, 460, i / 30);
            const m = calcMetrics(cap);
            dPar += `${i === 0 ? "M" : "L"} ${bToX(m.beta).toFixed(1)} ${cToY(m.carbon).toFixed(1)} `;
          }
          paretoCurve.setAttribute("d", dPar);

          const xCode = bToX(3.0);
          codeLine.setAttribute("x1", xCode);
          codeLine.setAttribute("x2", xCode);

          designDot.setAttribute("cx", bToX(beta));
          designDot.setAttribute("cy", cToY(carbon));
          const safe = beta >= 3.0;
          designDot.setAttribute("fill", safe ? "#16a34a" : "#ef4444");

          readout.replaceChildren(
            metricRow(E, "Capacity μ_R", `${muR} MPa`),
            metricRow(E, "Reliability β", `${beta.toFixed(2)} (target ≥ 3.0)`, safe ? "#16a34a" : "#ef4444"),
            metricRow(E, "Fail Prob. P_f", pf < 1e-4 ? pf.toExponential(1) : `${(pf * 100).toFixed(2)}%`),
            metricRow(E, "Embodied CO₂", `${carbon.toFixed(0)} tCO₂`, lowCarbon ? "#16a34a" : "#d97706"),
          );
          status(safe ? `✅ Safe Code Target (β=${beta.toFixed(2)} ≥ 3.0) · ${carbon.toFixed(0)} tCO₂` : `⚠️ Below Code Safety (β=${beta.toFixed(2)} < 3.0) — increase μ_R!`, safe ? "good" : "warn");
        }

        const hazBtn = btn("Hazard: Standard", () => {
          highHazard = !highHazard;
          hazBtn.textContent = highHazard ? "Hazard: Severe Wind/Quake" : "Hazard: Standard";
          hazBtn.classList.toggle("is-active", highHazard);
          sfx.pop();
          render();
        });
        const carbBtn = btn("Low-Carbon Mix: OFF", () => {
          lowCarbon = !lowCarbon;
          carbBtn.textContent = lowCarbon ? "Low-Carbon Mix: ON" : "Low-Carbon Mix: OFF";
          carbBtn.classList.toggle("is-active", lowCarbon);
          sfx.chime();
          render();
        }, { primary: true });

        ctx.controls.append(carbBtn, hazBtn);
        render();
      },
    },
  ];

  window.StemStudio.create({
    id: "civil",
    title: "Structure Lab",
    icon: "🏗️",
    subtitle: "Foundations, arches, beams, hydraulics, seismic & reliability engineering",
    help: "Build, load, and test foundations, bridges, dams, and frames from age 3 blocks to PhD structural reliability.",
    chapters,
  });
})();
