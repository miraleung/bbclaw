/* Fractions · Pizza Picnic — 14 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x);
      c.setAttribute("cy", y);
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x);
      t.setAttribute("y", Number(y) + 5);
    }
  }

  function addReadout(ctx, rows) {
    ctx.readout.replaceChildren(
      ...rows.map(([label, val, color]) => {
        const vNode = ctx.E("span", { class: "stem-readout-val", text: String(val) });
        if (color) vNode.style.color = color;
        return ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          vNode,
        ]);
      }),
    );
  }

  function ctrlRow(ctx, nodes) {
    const row = ctx.E("div", { class: "fr-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y) [x, y] = [y, x % y];
    return x || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  // 1. 3-6: Pizza Picnic Slicer
  function mountPizzaSlicer(ctx) {
    let den = 4;
    let selected = new Set([0]);
    let split = false;
    let halfMessage = "";

    const svg = ctx.svg("Pizza picnic slicer", "0 0 640 400");
    ctx.stage.append(svg);
    const pizzaLayer = ctx.shape(svg, "g", {});
    const infoLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 212;
    const cy = 200;
    const R = 136;

    const sweepHandle = ctx.handle(handleLayer, cx + R, cy, {
      color: "#c2410c",
      r: 14,
      label: "🍕",
      pulse: true,
      attrs: { "aria-label": "Drag around pizza rim to pick slices" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(py - cy, px - cx) + Math.PI / 2;
          if (ang < 0) ang += 2 * Math.PI;
          const count = clamp(Math.round((ang / (2 * Math.PI)) * den), 0, den);
          const next = new Set(Array.from({ length: count }, (_, i) => i));
          if (next.size !== selected.size) {
            selected = next;
            halfMessage = "";
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      pizzaLayer.replaceChildren();
      infoLayer.replaceChildren();

      // Crust rim
      ctx.shape(pizzaLayer, "circle", {
        cx,
        cy,
        r: R + 12,
        fill: "#d97706",
        stroke: "#92400e",
        "stroke-width": 2.4,
      });

      for (let i = 0; i < den; i++) {
        const a = (i * 2 * Math.PI) / den - Math.PI / 2;
        const b = ((i + 1) * 2 * Math.PI) / den - Math.PI / 2;
        const active = selected.has(i);
        const path = ctx.shape(pizzaLayer, "path", {
          d: `M${cx} ${cy} L${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)} A${R} ${R} 0 ${b - a > Math.PI ? 1 : 0} 1 ${cx + R * Math.cos(b)} ${cy + R * Math.sin(b)} Z`,
          fill: active ? "#fbbf24" : "#fef3c7",
          stroke: "#b45309",
          "stroke-width": 2.5,
          class: "fr-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Slice ${i + 1}`,
          "aria-pressed": String(active),
        });

        // Pepperoni dot on selected slices
        if (active) {
          const mid = (a + b) / 2;
          ctx.shape(pizzaLayer, "circle", {
            cx: cx + R * 0.58 * Math.cos(mid),
            cy: cy + R * 0.58 * Math.sin(mid),
            r: Math.max(6, 13 - den * 0.5),
            fill: "#dc2626",
            opacity: 0.85,
            "pointer-events": "none",
          });
        }

        if (split) {
          const mid = (a + b) / 2;
          ctx.shape(pizzaLayer, "line", {
            x1: cx,
            y1: cy,
            x2: cx + R * Math.cos(mid),
            y2: cy + R * Math.sin(mid),
            stroke: "#ffffff",
            "stroke-width": 3,
            "stroke-dasharray": "5 3",
            "pointer-events": "none",
          });
        }

        const toggle = () => {
          if (selected.has(i)) selected.delete(i);
          else selected.add(i);
          halfMessage = "";
          ctx.sfx.pop();
          render();
        };
        path.onclick = toggle;
        path.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        };
      }

      const num = selected.size;
      const hang = (num / den) * 2 * Math.PI - Math.PI / 2;
      moveHandle(sweepHandle, cx + (R + 12) * Math.cos(hang), cy + (R + 12) * Math.sin(hang));

      // Right plate card
      ctx.shape(infoLayer, "rect", {
        x: 390,
        y: 44,
        width: 214,
        height: 312,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 78, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        "Your Picnic Plate",
      );
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 142, "text-anchor": "middle", "font-size": 40, "font-weight": 800, fill: "var(--warn-ink)" },
        `${num}`,
      );
      ctx.shape(infoLayer, "line", { x1: 454, y1: 158, x2: 540, y2: 158, stroke: "var(--ink)", "stroke-width": 3.5 });
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 202, "text-anchor": "middle", "font-size": 40, "font-weight": 800, fill: "var(--accent)" },
        `${den}`,
      );
      if (split) {
        ctx.shape(
          infoLayer,
          "text",
          { x: 497, y: 248, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "var(--violet)" },
          `= ${num * 2}/${den * 2}`,
        );
      }
      ctx.shape(
        infoLayer,
        "text",
        { x: 497, y: 292, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" },
        `${((100 * num) / den).toFixed(0)}% of a whole pizza`,
      );
      if (halfMessage) {
        ctx.shape(
          infoLayer,
          "text",
          {
            x: 497,
            y: 330,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: num * 2 === den ? "#0f6e56" : "#d97706",
          },
          halfMessage,
        );
      }

      const eqStr = split ? `${num}/${den} = ${num * 2}/${den * 2}` : `${num}/${den}`;
      ctx.status(
        halfMessage || `${num} of ${den} equal slices on your plate (${eqStr}). Tap slices or drag 🍕!`,
        num * 2 === den ? "good" : "",
      );
      addReadout(ctx, [
        ["Fraction", eqStr, "#c2410c"],
        ["Parts (Num / Den)", `${num} / ${den}`],
        ["Whole %", `${((100 * num) / den).toFixed(1)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Slice", () => {
        den = clamp(den - 1, 2, 12);
        selected = new Set([...selected].filter((i) => i < den));
        halfMessage = "";
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+ Slice", () => {
        den = clamp(den + 1, 2, 12);
        halfMessage = "";
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("✂️ Split ×2", () => {
        split = !split;
        ctx.sfx.chime();
        render();
      }, { className: "fr-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("½ Check Half", () => {
        if (selected.size * 2 === den) {
          halfMessage = "🌟 Exactly half!";
          ctx.sfx.win();
        } else if (den % 2 === 1) {
          halfMessage = `Odd slices (${den})! Try even.`;
          ctx.sfx.boing();
        } else {
          halfMessage = `Pick ${den / 2} slices for ½!`;
          ctx.sfx.boing();
        }
        render();
      }, { primary: true }),
      ctx.btn("↺ Clear", () => {
        selected.clear();
        halfMessage = "";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2. 3-6: Fair Bar Splitter (Equivalent Fractions)
  function mountFairBarSplitter(ctx) {
    let num = 1;
    let den = 3;
    let mult = 2;

    const svg = ctx.svg("Equivalent fraction bar splitter", "0 0 640 400");
    ctx.stage.append(svg);
    const barLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 64, bw = 512;
    const widthHandle = ctx.handle(handleLayer, bx0 + (num / den) * bw, 134, {
      color: "#0f6e56",
      r: 13,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag bar shaded width" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - bx0) / bw, 0, 1);
          const next = clamp(Math.round(frac * den), 0, den);
          if (next !== num) {
            num = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawBar(y, parts, shaded, color, label) {
      const h = 68;
      const cellW = bw / parts;
      for (let i = 0; i < parts; i++) {
        const isShaded = i < shaded;
        const r = ctx.shape(barLayer, "rect", {
          x: bx0 + i * cellW,
          y,
          width: cellW,
          height: h,
          fill: isShaded ? color : "var(--surface)",
          stroke: "var(--ink)",
          "stroke-width": 2,
          class: "fr-clickable",
        });
        r.onclick = () => {
          if (parts === den) {
            num = i + 1;
          } else {
            num = Math.ceil((i + 1) / mult);
          }
          ctx.sfx.pop();
          render();
        };
      }
      ctx.shape(
        barLayer,
        "text",
        { x: bx0, y: y - 10, "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        label,
      );
    }

    function render() {
      barLayer.replaceChildren();
      const eqNum = num * mult;
      const eqDen = den * mult;

      ctx.shape(barLayer, "rect", {
        x: 38,
        y: 34,
        width: 564,
        height: 328,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      drawBar(88, den, num, "#f59e0b", `Original Bar: ${num}/${den}`);
      drawBar(228, eqDen, eqNum, "#38bdf8", `Split ×${mult} Bar: ${eqNum}/${eqDen}`);

      // Equivalence dashed guide line showing both shaded edges align!
      const edgeX = bx0 + (num / den) * bw;
      ctx.shape(barLayer, "line", {
        x1: edgeX,
        y1: 80,
        x2: edgeX,
        y2: 306,
        stroke: "#0f6e56",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });
      moveHandle(widthHandle, edgeX, 192);

      ctx.shape(
        barLayer,
        "text",
        { x: 320, y: 340, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--accent)" },
        `${num}/${den}  =  ${eqNum}/${eqDen}  (same chocolate, ${mult}× more pieces!)`,
      );

      ctx.status(`Same shaded length! ${num}/${den} = ${eqNum}/${eqDen}. Drag ↔ or tap Split!`, "good");
      addReadout(ctx, [
        ["Original", `${num} / ${den}`, "#d97706"],
        ["Split ×" + mult, `${eqNum} / ${eqDen}`, "#0284c7"],
        ["Decimal", (num / den).toFixed(3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Reset ×1", () => { mult = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("✂️ Split ×2", () => { mult = 2; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("✂️ Split ×3", () => { mult = 3; ctx.sfx.chime(); render(); }, { className: "fr-btn-violet" }),
      ctx.btn("✂️ Split ×4", () => { mult = 4; ctx.sfx.chime(); render(); }, { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Parts", () => { den = clamp(den - 1, 2, 6); num = Math.min(num, den); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Parts", () => { den = clamp(den + 1, 2, 6); ctx.sfx.pop(); render(); }),
      ctx.btn("− Shaded", () => { num = clamp(num - 1, 0, den); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Shaded", () => { num = clamp(num + 1, 0, den); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3. 7-12: Number-Line Zoom, Improper/Mixed & Ratios/Percents
  function mountNumberLineAndRatios(ctx) {
    let mode = "line"; // "line" | "ratio"
    let den = 4;
    let num = 7; // 7/4 = 1 3/4
    let showMixed = true;
    let ratioA = 3;
    let ratioB = 2;

    const svg = ctx.svg("Number line mixed fractions and ratio tape", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const lx0 = 60, lx1 = 580, ly = 266;

    const mainHandle = ctx.handle(handleLayer, lx0 + (num / (3 * den)) * (lx1 - lx0), ly, {
      color: "#c2410c",
      r: 14,
      label: "●",
      pulse: true,
      attrs: { "aria-label": "Drag along number line or ratio bar" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - lx0) / (lx1 - lx0), 0, 1);
          if (mode === "line") {
            const next = clamp(Math.round(frac * 3 * den), 0, 3 * den);
            if (next !== num) {
              num = next;
              ctx.sfx.pop();
              render();
            }
          } else {
            const total = ratioA + ratioB;
            const nextA = clamp(Math.round(frac * total), 1, total - 1);
            if (nextA !== ratioA) {
              ratioB = total - nextA;
              ratioA = nextA;
              ctx.sfx.pop();
              render();
            }
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      if (mode === "line") {
        // 3 whole chocolate bars above the ruler
        const barGap = 14;
        const barW = (lx1 - lx0 - 2 * barGap) / 3;
        for (let w = 0; w < 3; w++) {
          const bx = lx0 + w * (barW + barGap);
          const cellW = barW / den;
          for (let p = 0; p < den; p++) {
            const idx = w * den + p;
            const filled = idx < num;
            const r = ctx.shape(drawLayer, "rect", {
              x: bx + p * cellW,
              y: 92,
              width: cellW,
              height: 56,
              fill: filled ? "#fbbf24" : "var(--surface)",
              stroke: "var(--ink)",
              "stroke-width": 1.6,
              class: "fr-clickable",
            });
            r.onclick = () => {
              num = idx + 1;
              ctx.sfx.pop();
              render();
            };
          }
          ctx.shape(
            drawLayer,
            "text",
            { x: bx + barW / 2, y: 78, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" },
            `Whole ${w + 1}`,
          );
        }

        // Ruler 0..3
        ctx.shape(drawLayer, "line", { x1: lx0, y1: ly, x2: lx1, y2: ly, stroke: "var(--ink)", "stroke-width": 3 });
        const totalTicks = 3 * den;
        for (let t = 0; t <= totalTicks; t++) {
          const tx = lx0 + (t / totalTicks) * (lx1 - lx0);
          const isWhole = t % den === 0;
          ctx.shape(drawLayer, "line", {
            x1: tx,
            y1: ly - (isWhole ? 14 : 8),
            x2: tx,
            y2: ly + (isWhole ? 14 : 8),
            stroke: isWhole ? "#0f6e56" : "var(--muted)",
            "stroke-width": isWhole ? 3 : 1.5,
          });
          if (isWhole) {
            ctx.shape(
              drawLayer,
              "text",
              { x: tx, y: ly + 34, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--accent)" },
              String(t / den),
            );
          }
        }

        const hx = lx0 + (num / totalTicks) * (lx1 - lx0);
        ctx.shape(drawLayer, "line", { x1: lx0, y1: ly, x2: hx, y2: ly, stroke: "#c2410c", "stroke-width": 6, "stroke-linecap": "round" });
        moveHandle(mainHandle, hx, ly, "#c2410c");

        const whole = Math.floor(num / den);
        const rem = num % den;
        const mixedStr = rem === 0 ? `${whole}` : whole === 0 ? `${rem}/${den}` : `${whole} ${rem}/${den}`;
        const impStr = `${num}/${den}`;

        ctx.shape(
          drawLayer,
          "text",
          { x: 320, y: 342, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--warn-ink)" },
          showMixed ? `Mixed: ${mixedStr}  (= ${impStr})` : `Improper: ${impStr}  (= ${mixedStr})`,
        );

        ctx.status(`Drag ● along 0..3 or tap bars! ${impStr} = ${mixedStr}.`, rem === 0 && num > 0 ? "good" : "");
        addReadout(ctx, [
          ["Improper", impStr, "#c2410c"],
          ["Mixed", mixedStr, "#0f6e56"],
          ["Decimal", (num / den).toFixed(3)],
        ]);
      } else {
        // Ratio A : B Tape Diagram + 100% Bar
        const total = ratioA + ratioB;
        const cellW = (lx1 - lx0) / total;
        ctx.shape(
          drawLayer,
          "text",
          { x: 320, y: 74, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
          `Tape Diagram — Ratio ${ratioA} : ${ratioB} (Total ${total} parts)`,
        );

        for (let i = 0; i < total; i++) {
          const isA = i < ratioA;
          ctx.shape(drawLayer, "rect", {
            x: lx0 + i * cellW,
            y: 96,
            width: cellW,
            height: 76,
            fill: isA ? "#38bdf8" : "#fbbf24",
            stroke: "var(--ink)",
            "stroke-width": 2,
          });
          ctx.shape(
            drawLayer,
            "text",
            {
              x: lx0 + (i + 0.5) * cellW,
              y: 140,
              "text-anchor": "middle",
              "font-size": 14,
              "font-weight": 800,
              fill: "#0f172a",
            },
            isA ? "A" : "B",
          );
        }

        const splitX = lx0 + (ratioA / total) * (lx1 - lx0);
        moveHandle(mainHandle, splitX, 178, "#0f6e56");

        // 100% Meter below
        const pctA = Math.round((ratioA / total) * 100);
        const pctB = 100 - pctA;
        ctx.shape(drawLayer, "rect", { x: lx0, y: 238, width: splitX - lx0, height: 42, rx: 8, fill: "#0284c7" });
        ctx.shape(drawLayer, "rect", { x: splitX, y: 238, width: lx1 - splitX, height: 42, rx: 8, fill: "#d97706" });
        ctx.shape(
          drawLayer,
          "text",
          { x: (lx0 + splitX) / 2, y: 264, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#ffffff" },
          `A: ${pctA}%`,
        );
        ctx.shape(
          drawLayer,
          "text",
          { x: (splitX + lx1) / 2, y: 264, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#ffffff" },
          `B: ${pctB}%`,
        );
        ctx.shape(
          drawLayer,
          "text",
          { x: 320, y: 326, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--accent)" },
          `A/(A+B) = ${ratioA}/${total} = ${pctA}%   ·   B/(A+B) = ${ratioB}/${total} = ${pctB}%`,
        );

        ctx.status(`Drag ● to slide the ${ratioA}:${ratioB} split along the 100% tape!`, "");
        addReadout(ctx, [
          ["Ratio A : B", `${ratioA} : ${ratioB}`, "#0284c7"],
          ["A Share", `${ratioA}/${total} (${pctA}%)`],
          ["B Share", `${ratioB}/${total} (${pctB}%)`],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.btn("📏 Number Line", () => { mode = "line"; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("🎚️ Ratio & %", () => { mode = "ratio"; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Step", () => {
        if (mode === "line") num = clamp(num - 1, 0, 3 * den);
        else { ratioA = clamp(ratioA - 1, 1, 9); }
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+ Step", () => {
        if (mode === "line") num = clamp(num + 1, 0, 3 * den);
        else { ratioA = clamp(ratioA + 1, 1, 9); }
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("− Den / B", () => {
        if (mode === "line") { den = clamp(den - 1, 2, 8); num = Math.min(num, 3 * den); }
        else { ratioB = clamp(ratioB - 1, 1, 9); }
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+ Den / B", () => {
        if (mode === "line") den = clamp(den + 1, 2, 8);
        else ratioB = clamp(ratioB + 1, 1, 9);
        ctx.sfx.pop();
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Toggle Mixed / Improper", () => {
        mode = "line";
        showMixed = !showMixed;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 4. 7-12: Fraction Grid (+ - × ÷)
  function mountFractionOperationsGrid(ctx) {
    let op = "add"; // add | sub | mul | div
    let a = 1, b = 3;
    let c = 1, d = 4;
    let aligned = false;

    const svg = ctx.svg("Fraction operations grid", "0 0 640 400");
    ctx.stage.append(svg);
    const gridLayer = ctx.shape(svg, "g", {});

    function drawBarRow(x0, y, w, h, parts, fillCount, fillColor, subSplits, label) {
      const cellW = w / parts;
      for (let i = 0; i < parts; i++) {
        ctx.shape(gridLayer, "rect", {
          x: x0 + i * cellW,
          y,
          width: cellW,
          height: h,
          fill: i < fillCount ? fillColor : "var(--surface)",
          stroke: "var(--ink)",
          "stroke-width": 2.2,
        });
      }
      if (subSplits > 1) {
        const totalSub = parts * subSplits;
        const subW = w / totalSub;
        for (let k = 1; k < totalSub; k++) {
          ctx.shape(gridLayer, "line", {
            x1: x0 + k * subW,
            y1: y,
            x2: x0 + k * subW,
            y2: y + h,
            stroke: "#0f6e56",
            "stroke-width": 1.6,
            "stroke-dasharray": "4 3",
          });
        }
      }
      ctx.shape(
        gridLayer,
        "text",
        { x: x0, y: y - 9, "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        label,
      );
    }

    function render() {
      gridLayer.replaceChildren();
      ctx.shape(gridLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const L = lcm(b, d);
      const multA = L / b;
      const multB = L / d;
      const na = a * multA;
      const nc = c * multB;

      if (op === "add" || op === "sub") {
        const resNum = op === "add" ? na + nc : Math.max(0, na - nc);
        const sym = op === "add" ? "+" : "−";
        drawBarRow(66, 74, 508, 48, b, a, "#fbbf24", aligned ? multA : 1, `${a}/${b}${aligned ? ` = ${na}/${L}` : ""}`);
        drawBarRow(66, 162, 508, 48, d, c, "#38bdf8", aligned ? multB : 1, `${c}/${d}${aligned ? ` = ${nc}/${L}` : ""}`);

        if (aligned) {
          const wholeNeeded = Math.max(1, Math.ceil(resNum / L));
          const rowW = wholeNeeded === 1 ? 508 : 246;
          for (let w = 0; w < wholeNeeded; w++) {
            const fillHere = clamp(resNum - w * L, 0, L);
            drawBarRow(
              66 + w * (rowW + 16),
              266,
              rowW,
              52,
              L,
              fillHere,
              "#10b981",
              1,
              w === 0 ? `${a}/${b} ${sym} ${c}/${d} = ${resNum}/${L}` : "2nd Whole",
            );
          }
        } else {
          const alignCard = ctx.shape(gridLayer, "rect", {
            x: 96,
            y: 252,
            width: 448,
            height: 68,
            rx: 16,
            fill: "#fef3c7",
            stroke: "#d97706",
            "stroke-width": 2,
            class: "fr-clickable",
          });
          alignCard.onclick = () => {
            aligned = true;
            ctx.sfx.win();
            render();
          };
          ctx.shape(
            gridLayer,
            "text",
            { x: 320, y: 291, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#92400e", "pointer-events": "none" },
            `Cuts don't match — tap to align to ${L}ths!`,
          );
        }

        const gOut = gcd(resNum, L);
        const simp = resNum === 0 ? "0" : `${resNum / gOut}/${L / gOut}`;
        ctx.status(
          aligned
            ? `🌟 ${L}-part grid! ${a}/${b} ${sym} ${c}/${d} = ${resNum}/${L}${gOut > 1 ? ` (= ${simp})` : ""}.`
            : `Tap the yellow box to slice both bars into ${L} parts!`,
          aligned ? "good" : "",
        );
        addReadout(ctx, [
          ["Expression", `${a}/${b} ${sym} ${c}/${d}`],
          ["Common Grid", `${L} equal parts`, "#0284c7"],
          ["Result", aligned ? `${resNum}/${L} (${simp})` : "Align first…", "#0f6e56"],
        ]);
      } else if (op === "mul") {
        // Area Model 1x1 unit square
        const sx = 84, sy = 64, sw = 264, sh = 264;
        const cw = sw / b;
        const ch = sh / d;
        for (let col = 0; col < b; col++) {
          for (let row = 0; row < d; row++) {
            const inA = col < a;
            const inC = row < c;
            const both = inA && inC;
            const cell = ctx.shape(gridLayer, "rect", {
              x: sx + col * cw,
              y: sy + row * ch,
              width: cw,
              height: ch,
              fill: both ? "#10b981" : inA ? "#fde68a" : inC ? "#bae6fd" : "var(--surface)",
              stroke: "var(--ink)",
              "stroke-width": 1.6,
              class: "fr-clickable",
            });
            cell.onclick = () => {
              a = col + 1;
              c = row + 1;
              ctx.sfx.chime();
              render();
            };
          }
        }
        ctx.shape(
          gridLayer,
          "text",
          { x: sx + sw / 2, y: sy - 10, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cat-words-ink)" },
          `Width = ${a}/${b}`,
        );
        ctx.shape(
          gridLayer,
          "text",
          { x: 472, y: 156, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: "var(--accent)" },
          `${a}/${b} × ${c}/${d}`,
        );
        ctx.shape(
          gridLayer,
          "text",
          { x: 472, y: 204, "text-anchor": "middle", "font-size": 28, "font-weight": 800, fill: "var(--success-ink)" },
          `= ${a * c}/${b * d}`,
        );
        ctx.shape(
          gridLayer,
          "text",
          { x: 472, y: 244, "text-anchor": "middle", "font-size": 13.5, "font-weight": 700, fill: "var(--muted)" },
          `${a * c} green overlap tiles\nout of ${b * d} total tiles!`,
        );

        const gOut = gcd(a * c, b * d);
        ctx.status(`Tap any grid cell! Overlap area = (${a}×${c}) / (${b}×${d}) = ${a * c}/${b * d}.`, "good");
        addReadout(ctx, [
          ["Product", `${a}/${b} × ${c}/${d}`],
          ["Overlap Tiles", `${a * c} / ${b * d}`, "#0f6e56"],
          ["Simplified", `${(a * c) / gOut}/${(b * d) / gOut}`],
        ]);
      } else {
        // Division: How many (c/d) scoops fit inside (a/b)?
        const valA = a / b;
        const valC = c / d;
        const quoNum = a * d;
        const quoDen = b * c;
        const scoops = valA / valC;
        const maxLen = Math.max(1, valA);
        const scaleW = 480 / maxLen;

        ctx.shape(
          gridLayer,
          "text",
          { x: 76, y: 76, "font-size": 14.5, "font-weight": 800, fill: "var(--ink)" },
          `Target amount: ${a}/${b} (aligned as ${na}/${L})`,
        );
        ctx.shape(gridLayer, "rect", {
          x: 76,
          y: 92,
          width: valA * scaleW,
          height: 56,
          rx: 10,
          fill: "#fbbf24",
          stroke: "var(--ink)",
          "stroke-width": 2,
        });

        ctx.shape(
          gridLayer,
          "text",
          { x: 76, y: 186, "font-size": 14.5, "font-weight": 800, fill: "var(--ink)" },
          `Measuring scoop: ${c}/${d} (aligned as ${nc}/${L})`,
        );
        const fullScoops = Math.floor(scoops);
        const partScoop = scoops - fullScoops;
        const totalDraw = Math.min(8, Math.ceil(scoops));
        for (let i = 0; i < totalDraw; i++) {
          const w = (i < fullScoops ? 1 : partScoop) * valC * scaleW;
          if (w < 2) continue;
          ctx.shape(gridLayer, "rect", {
            x: 76 + i * valC * scaleW,
            y: 204,
            width: w,
            height: 56,
            rx: 8,
            fill: i < fullScoops ? "#38bdf8" : "#10b981",
            stroke: "var(--ink)",
            "stroke-width": 1.8,
          });
        }
        ctx.shape(
          gridLayer,
          "text",
          { x: 320, y: 316, "text-anchor": "middle", "font-size": 19, "font-weight": 800, fill: "var(--accent)" },
          `${a}/${b} ÷ ${c}/${d}  =  ${quoNum}/${quoDen}  =  ${scoops.toFixed(2)} scoops`,
        );

        ctx.status(`${na} slices divided by ${nc}-slice scoops = ${quoNum}/${quoDen} scoops!`, "good");
        addReadout(ctx, [
          ["Quotient", `${a}/${b} ÷ ${c}/${d}`],
          ["Keep-Change-Flip", `${a}/${b} × ${d}/${c} = ${quoNum}/${quoDen}`, "#0f6e56"],
          ["Scoops", scoops.toFixed(2)],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.btn("+ Add", () => { op = "add"; aligned = false; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("− Sub", () => { op = "sub"; aligned = false; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("× Mul", () => { op = "mul"; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("÷ Div", () => { op = "div"; ctx.sfx.pop(); render(); }, { className: "fr-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− a", () => { a = clamp(a - 1, 1, b); aligned = false; ctx.sfx.pop(); render(); }),
      ctx.btn("+ a", () => { a = clamp(a + 1, 1, b); aligned = false; ctx.sfx.pop(); render(); }),
      ctx.btn("− b", () => { b = clamp(b - 1, 2, 6); a = Math.min(a, b); aligned = false; ctx.sfx.pop(); render(); }),
      ctx.btn("+ b", () => { b = clamp(b + 1, 2, 6); aligned = false; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− c", () => { c = clamp(c - 1, 1, d); aligned = false; ctx.sfx.pop(); render(); }),
      ctx.btn("+ c", () => { c = clamp(c + 1, 1, d); aligned = false; ctx.sfx.pop(); render(); }),
      ctx.btn("− d", () => { d = clamp(d - 1, 2, 6); c = Math.min(c, d); aligned = false; ctx.sfx.pop(); render(); }),
      ctx.btn("+ d", () => { d = clamp(d + 1, 2, 6); aligned = false; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Align Common Grid", () => {
        aligned = true;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 4b. 7-12: Percent, Discount & Tax Bar
  function mountPercentDiscountBar(ctx) {
    let mode = "trap"; // "trap" | "discount" | "whole"
    let pct = 20;
    let price = 100;

    const svg = ctx.svg("Percent discount and tax 100-unit bar model", "0 0 640 400");
    ctx.stage.append(svg);
    const barLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 70;
    const trackX1 = 570;
    const trackY = 338;

    const pctHandle = ctx.handle(handleLayer, trackX0 + (pct / 90) * (trackX1 - trackX0), trackY, {
      color: "#c2410c",
      r: 14,
      hitR: 24,
      label: "🏷️",
      pulse: true,
      attrs: { "aria-label": "Drag percentage along bar" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trackX0) / (trackX1 - trackX0), 0, 1);
          const minPct = mode === "whole" ? 10 : 0;
          const next = clamp(Math.round(frac * 90), minPct, 90);
          if (next !== pct) {
            pct = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawUnitTicks(x0, y, w, h, units = 100) {
      const major = 10;
      for (let i = 1; i < major; i++) {
        const tx = x0 + (i / major) * w;
        ctx.shape(barLayer, "line", {
          x1: tx,
          y1: y,
          x2: tx,
          y2: y + h,
          stroke: "var(--ink)",
          "stroke-opacity": 0.28,
          "stroke-width": 1.2,
        });
      }
      if (units === 100 && w >= 240) {
        for (let u = 1; u < 100; u++) {
          if (u % 10 === 0) continue;
          const ux = x0 + (u / 100) * w;
          ctx.shape(barLayer, "line", {
            x1: ux,
            y1: y + h - 5,
            x2: ux,
            y2: y + h,
            stroke: "var(--ink)",
            "stroke-opacity": 0.18,
            "stroke-width": 0.8,
          });
        }
      }
    }

    function render() {
      barLayer.replaceChildren();

      ctx.shape(barLayer, "rect", {
        x: 28,
        y: 26,
        width: 584,
        height: 348,
        rx: 22,
        fill: "var(--fr-svg-panel)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const minPct = mode === "whole" ? 10 : 0;
      const safePct = clamp(pct, minPct, 90);
      pct = safePct;

      if (mode === "trap") {
        const x0 = 54;
        const w100 = 280; // 190% = 532px -> ends at 586
        const h = 42;
        const afterUpPct = 100 + safePct;
        const finalPct = ((100 + safePct) * (100 - safePct)) / 100;
        const upPrice = price * (1 + safePct / 100);
        const finalPrice = (price * finalPct) / 100;
        const trapLossPct = (safePct * safePct) / 100;

        ctx.shape(
          barLayer,
          "text",
          { x: 54, y: 58, "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
          `Sale + Tax Trap on $${price}:  +${safePct}% then −${safePct}% = ${finalPct.toFixed(1)}% ($${finalPrice.toFixed(2)})`,
        );

        // Row 1: Original 100%
        ctx.shape(barLayer, "text", { x: x0, y: 83, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `1) Start: 100% ($${price.toFixed(2)})`);
        ctx.shape(barLayer, "rect", { x: x0, y: 90, width: w100, height: h, rx: 8, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 1.8 });
        drawUnitTicks(x0, 90, w100, h, 100);
        ctx.shape(barLayer, "text", { x: x0 + w100 / 2, y: 116, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--fr-svg-whole-ink)" }, `100% ($${price})`);

        // Row 2: +pct%
        const addW = (safePct / 100) * w100;
        ctx.shape(barLayer, "text", { x: x0, y: 153, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `2) Add +${safePct}% of $${price} → ${afterUpPct}% ($${upPrice.toFixed(2)})`);
        ctx.shape(barLayer, "rect", { x: x0, y: 160, width: w100, height: h, rx: 8, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 1.5 });
        if (addW > 0) {
          ctx.shape(barLayer, "rect", { x: x0 + w100, y: 160, width: addW, height: h, rx: 8, fill: "var(--fr-svg-tax)", stroke: "var(--fr-svg-tax-stroke)", "stroke-width": 1.8 });
          if (addW >= 44) {
            ctx.shape(barLayer, "text", { x: x0 + w100 + addW / 2, y: 186, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--fr-svg-tax-ink)" }, `+${safePct}%`);
          } else {
            ctx.shape(barLayer, "text", { x: x0 + w100 + addW + 8, y: 186, "text-anchor": "start", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `+${safePct}%`);
          }
        }
        drawUnitTicks(x0, 160, w100, h, 100);

        // Row 3: -pct% of the NEW bar
        const finalW = (finalPct / 100) * w100;
        const removedW = ((afterUpPct - finalPct) / 100) * w100;
        ctx.shape(barLayer, "text", { x: x0, y: 223, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `3) Cut −${safePct}% of $${upPrice.toFixed(2)} (removes ${((afterUpPct * safePct) / 100).toFixed(1)} pts)`);
        ctx.shape(barLayer, "rect", { x: x0, y: 230, width: finalW, height: h, rx: 8, fill: "var(--fr-svg-pay)", stroke: "var(--fr-svg-pay-stroke)", "stroke-width": 1.8 });
        if (removedW > 0) {
          ctx.shape(barLayer, "rect", { x: x0 + finalW, y: 230, width: removedW, height: h, rx: 8, fill: "var(--fr-svg-discount)", stroke: "var(--fr-svg-discount-stroke)", "stroke-width": 1.5, "stroke-dasharray": "4 3" });
        }
        const row3Label = `${finalPct.toFixed(1)}% ($${finalPrice.toFixed(2)})`;
        if (finalW < 105) {
          ctx.shape(barLayer, "text", { x: x0 + finalW + 10, y: 256, "text-anchor": "start", "font-size": 13, "font-weight": 800, fill: "var(--fr-svg-discount-ink)" }, row3Label);
        } else {
          ctx.shape(barLayer, "text", { x: x0 + finalW / 2, y: 256, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--fr-svg-pay-ink)" }, row3Label);
        }

        // Dashed 100% reference line across bars only (never crossing row text labels) + trap gap highlight
        const x100 = x0 + w100;
        ctx.shape(barLayer, "text", { x: x100, y: 83, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--muted)" }, "100%");
        for (const [y1, y2] of [[90, 132], [160, 202], [230, 296]]) {
          ctx.shape(barLayer, "line", { x1: x100, y1, x2: x100, y2, stroke: "var(--ink)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        }
        if (trapLossPct > 0.05) {
          const gapW = x100 - (x0 + finalW);
          ctx.shape(barLayer, "rect", { x: x0 + finalW, y: 278, width: Math.max(2, gapW), height: 18, rx: 5, fill: "var(--fr-svg-trap)", stroke: "var(--fr-svg-trap-stroke)", "stroke-width": 1.3 });
          ctx.shape(barLayer, "text", { x: x100 + 8, y: 291, "font-size": 12, "font-weight": 800, fill: "var(--fr-svg-trap-ink)" }, `Trap gap: −${trapLossPct.toFixed(1)}%`);
        }

        ctx.status(
          safePct === 0
            ? "Drag 🏷️ right! Watch +x% then −x% shrink below 100%!"
            : `+${safePct}% then −${safePct}% leaves ${finalPct.toFixed(1)}% ($${finalPrice.toFixed(2)}) — ${trapLossPct.toFixed(1)}% less than $${price}!`,
          safePct === 20 ? "good" : "",
        );
        addReadout(ctx, [
          ["Percent x", `${safePct}%`, "var(--accent)"],
          [`After +${safePct}%`, `$${upPrice.toFixed(2)} (${afterUpPct}%)`],
          [`Then −${safePct}%`, `$${finalPrice.toFixed(2)} (${finalPct.toFixed(1)}%)`, "#c2410c"],
          ["Net Change", `${trapLossPct > 0 ? "−" : ""}${trapLossPct.toFixed(1)}%`],
        ]);
      } else if (mode === "discount") {
        const x0 = 60;
        const w100 = 520;
        const h = 68;
        const payPct = 100 - safePct;
        const saveAmt = (price * safePct) / 100;
        const payAmt = price - saveAmt;
        const payW = (payPct / 100) * w100;
        const discW = w100 - payW;

        ctx.shape(
          barLayer,
          "text",
          { x: 60, y: 66, "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
          `100-Unit Discount Bar: $${price} with ${safePct}% Off`,
        );

        // Full 100% reference bar
        ctx.shape(barLayer, "text", { x: x0, y: 100, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Original Tag = 100 units ($${price.toFixed(2)})`);
        ctx.shape(barLayer, "rect", { x: x0, y: 108, width: w100, height: 48, rx: 10, fill: "var(--fr-svg-bar-empty)", stroke: "var(--line-strong)", "stroke-width": 1.6 });
        drawUnitTicks(x0, 108, w100, 48, 100);
        ctx.shape(barLayer, "text", { x: x0 + w100 / 2, y: 137, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `100% = $${price.toFixed(2)}`);

        // Split Pay vs Save bar
        ctx.shape(barLayer, "text", { x: x0, y: 186, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Pay ${payPct}% ($${payAmt.toFixed(2)})  +  Discount ${safePct}% ($${saveAmt.toFixed(2)})`);
        if (payW > 0) {
          ctx.shape(barLayer, "rect", { x: x0, y: 196, width: payW, height: h, rx: 10, fill: "var(--fr-svg-pay)", stroke: "var(--fr-svg-pay-stroke)", "stroke-width": 2 });
          const payText = `Pay ${payPct}% ($${payAmt.toFixed(2)})`;
          if (payW < 105) {
            ctx.shape(barLayer, "text", { x: x0 + payW + 10, y: 235, "text-anchor": "start", "font-size": 13.5, "font-weight": 800, fill: "var(--fr-svg-discount-ink)" }, payText);
          } else {
            ctx.shape(barLayer, "text", { x: x0 + payW / 2, y: 235, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--fr-svg-pay-ink)" }, payText);
          }
        }
        if (discW > 0) {
          ctx.shape(barLayer, "rect", { x: x0 + payW, y: 196, width: discW, height: h, rx: 10, fill: "var(--fr-svg-discount)", stroke: "var(--fr-svg-discount-stroke)", "stroke-width": 2 });
          const discText = `−${safePct}% ($${saveAmt.toFixed(2)})`;
          if (discW >= 105) {
            ctx.shape(barLayer, "text", { x: x0 + payW + discW / 2, y: 235, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--fr-svg-discount-ink)" }, discText);
          } else if (payW >= 240) {
            ctx.shape(barLayer, "text", { x: x0 + payW - 10, y: 235, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--fr-svg-pay-ink)" }, discText);
          }
        }
        drawUnitTicks(x0, 196, w100, h, 100);

        ctx.status(`${safePct}% off $${price} saves $${saveAmt.toFixed(2)} — you pay ${payPct}% = $${payAmt.toFixed(2)}!`, "good");
        addReadout(ctx, [
          ["Original (100%)", `$${price.toFixed(2)}`],
          [`Save (${safePct}%)`, `−$${saveAmt.toFixed(2)}`, "#c2410c"],
          [`Pay (${payPct}%)`, `$${payAmt.toFixed(2)}`, "#0f6e56"],
        ]);
      } else {
        // Find Whole from Part: Part = $price is safePct% of Whole
        const x0 = 60;
        const w100 = 520;
        const h = 64;
        const whole = price / (safePct / 100);
        const scale = 100 / safePct;
        const partW = (safePct / 100) * w100;

        ctx.shape(
          barLayer,
          "text",
          { x: 60, y: 66, "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
          `Find the Whole: If ${safePct}% is $${price}, then 100% is $${whole.toFixed(2)}!`,
        );

        ctx.shape(barLayer, "text", { x: x0, y: 102, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Known Part (${safePct} of 100 units) = $${price.toFixed(2)}`);
        ctx.shape(barLayer, "rect", { x: x0, y: 112, width: partW, height: 52, rx: 10, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 2 });
        const partText = `${safePct}% = $${price}`;
        if (partW < 105) {
          ctx.shape(barLayer, "text", { x: x0 + partW + 10, y: 143, "text-anchor": "start", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, partText);
        } else {
          ctx.shape(barLayer, "text", { x: x0 + partW / 2, y: 143, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--fr-svg-whole-ink)" }, partText);
        }

        ctx.shape(barLayer, "text", { x: x0, y: 194, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Scale up ×(100 ÷ ${safePct}) = ${scale.toFixed(2)}× to fill 100%:`);
        ctx.shape(barLayer, "rect", { x: x0, y: 204, width: w100, height: h, rx: 10, fill: "var(--fr-svg-pay)", stroke: "var(--fr-svg-pay-stroke)", "stroke-width": 2 });
        ctx.shape(barLayer, "rect", { x: x0, y: 204, width: partW, height: h, rx: 10, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 2 });
        drawUnitTicks(x0, 204, w100, h, 100);
        const wholeText = `Whole 100% = $${whole.toFixed(2)}`;
        const wholeX = w100 - partW >= 180 ? x0 + partW + (w100 - partW) / 2 : x0 + w100 / 2;
        ctx.shape(barLayer, "text", { x: wholeX, y: 242, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, wholeText);

        ctx.status(`$${price} ÷ (${safePct}/100) = $${whole.toFixed(2)}! (${scale.toFixed(2)} copies of the ${safePct}% block)`, "good");
        addReadout(ctx, [
          [`Part (${safePct}%)`, `$${price.toFixed(2)}`, "#0284c7"],
          ["Multiplier", `${scale.toFixed(2)}×`],
          ["Whole (100%)", `$${whole.toFixed(2)}`, "#0f6e56"],
        ]);
      }

      // Interactive 0..90% track with clickable 10% ticks
      ctx.shape(barLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      const hx = trackX0 + (safePct / 90) * (trackX1 - trackX0);
      ctx.shape(barLayer, "line", { x1: trackX0, y1: trackY, x2: hx, y2: trackY, stroke: "var(--accent)", "stroke-width": 6, "stroke-linecap": "round" });

      for (let t = minPct; t <= 90; t += 10) {
        const tx = trackX0 + (t / 90) * (trackX1 - trackX0);
        const tickG = ctx.shape(barLayer, "g", { class: "fr-clickable" });
        ctx.shape(tickG, "circle", { cx: tx, cy: trackY, r: 14, fill: "transparent" });
        ctx.shape(tickG, "circle", { cx: tx, cy: trackY, r: 4.5, fill: t === safePct ? "var(--accent)" : "var(--muted)" });
        ctx.shape(tickG, "text", { x: tx, y: trackY + 24, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--muted)" }, `${t}%`);
        tickG.onclick = () => {
          pct = t;
          ctx.sfx.pop();
          render();
        };
      }
      moveHandle(pctHandle, hx, trackY);
    }

    const modeChips = ctx.chipGroup(
      [
        { value: "trap", label: "Sale + Tax Trap" },
        { value: "discount", label: "Single Discount" },
        { value: "whole", label: "Find Whole from Part" },
      ],
      mode,
      (val) => {
        mode = val;
        if (mode === "whole" && pct < 10) pct = 20;
        render();
      },
    );
    ctx.controls.append(modeChips);

    ctrlRow(ctx, [
      ctx.btn("$50", () => { price = 50; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("$100", () => { price = 100; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("$120", () => { price = 120; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("−5%", () => { pct = clamp(pct - 5, mode === "whole" ? 10 : 0, 90); ctx.sfx.pop(); render(); }),
      ctx.btn("−1%", () => { pct = clamp(pct - 1, mode === "whole" ? 10 : 0, 90); ctx.sfx.pop(); render(); }),
      ctx.btn("+1%", () => { pct = clamp(pct + 1, mode === "whole" ? 10 : 0, 90); ctx.sfx.pop(); render(); }),
      ctx.btn("+5%", () => { pct = clamp(pct + 5, mode === "whole" ? 10 : 0, 90); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5. HS: Rational Function Asymptotes & Holes (dragChapter!)
  function mountRationalAsymptotes(ctx) {
    let z = 1.5;
    let p = -1.0;
    let secondPole = 2.0;
    let celebratedHole = false;

    const svg = ctx.svg("Rational function asymptotes and holes", "0 0 640 400");
    ctx.stage.append(svg);
    const graphLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 56, gx1 = 584, gy0 = 40, gy1 = 356;
    const ox = (gx0 + gx1) / 2;
    const oy = (gy0 + gy1) / 2;
    const sx = 62; // [-4, 4]
    const sy = 38;

    const zHandle = ctx.handle(handleLayer, ox + z * sx, oy, {
      color: "#d97706",
      r: 13,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag zero z along x axis" },
      onDrag: {
        onMove: (px) => {
          let next = clamp((px - ox) / sx, -3.5, 3.5);
          if (Math.abs(next - p) < 0.16) next = p;
          z = Math.round(next * 20) / 20;
          render();
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ox + p * sx, oy, {
      color: "#0284c7",
      r: 13,
      label: "p",
      attrs: { "aria-label": "Drag pole p along x axis" },
      onDrag: {
        onMove: (px) => {
          let next = clamp((px - ox) / sx, -3.5, 3.5);
          if (Math.abs(next - z) < 0.16) next = z;
          p = Math.round(next * 20) / 20;
          render();
        },
      },
    });

    function evalF(x) {
      return (x - z) / ((x - p) * (x - secondPole));
    }

    function render() {
      graphLayer.replaceChildren();
      const holeActive = Math.abs(z - p) < 0.08;
      if (holeActive && !celebratedHole) {
        celebratedHole = true;
        ctx.sfx.win();
      } else if (!holeActive) {
        celebratedHole = false;
      }

      ctx.shape(graphLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      // Axes
      ctx.shape(graphLayer, "line", { x1: gx0, y1: oy, x2: gx1, y2: oy, stroke: "var(--muted)", "stroke-width": 1.6 });
      ctx.shape(graphLayer, "line", { x1: ox, y1: gy0 + 8, x2: ox, y2: gy1 - 8, stroke: "var(--muted)", "stroke-width": 1.4 });
      ctx.shape(graphLayer, "line", { x1: gx0, y1: oy, x2: gx1, y2: oy, stroke: "var(--line)", "stroke-width": 1, "stroke-dasharray": "4 4" });

      // Fixed second pole asymptote at x = 2
      const p2X = ox + secondPole * sx;
      ctx.shape(graphLayer, "line", { x1: p2X, y1: gy0 + 10, x2: p2X, y2: gy1 - 10, stroke: "#7c3aed", "stroke-width": 2, "stroke-dasharray": "6 4" });

      // Movable pole asymptote at x = p (vanishes if holeActive!)
      const p1X = ox + p * sx;
      if (!holeActive) {
        ctx.shape(graphLayer, "line", { x1: p1X, y1: gy0 + 10, x2: p1X, y2: gy1 - 10, stroke: "#ef4444", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      }

      // Plot branches safely avoiding asymptotes
      let pathD = "";
      let penDown = false;
      for (let i = 0; i <= 220; i++) {
        const x = -4 + (i / 220) * 8;
        if (Math.abs(x - secondPole) < 0.09 || (!holeActive && Math.abs(x - p) < 0.09)) {
          penDown = false;
          continue;
        }
        const y = holeActive ? 1 / (x - secondPole) : evalF(x);
        if (Math.abs(y) > 4.2) {
          penDown = false;
          continue;
        }
        const px = ox + x * sx;
        const py = oy - y * sy;
        pathD += (penDown ? "L" : "M") + `${px.toFixed(1)} ${py.toFixed(1)} `;
        penDown = true;
      }
      ctx.shape(graphLayer, "path", { d: pathD, fill: "none", stroke: "#0f6e56", "stroke-width": 3 });

      if (holeActive) {
        const yHole = 1 / (p - secondPole);
        if (Math.abs(yHole) <= 4.1) {
          ctx.shape(graphLayer, "circle", {
            cx: p1X,
            cy: oy - yHole * sy,
            r: 7.5,
            fill: "var(--surface)",
            stroke: "#d97706",
            "stroke-width": 3,
          });
        }
      }

      moveHandle(zHandle, ox + z * sx, oy - 16);
      moveHandle(pHandle, ox + p * sx, oy + 16);

      ctx.status(
        holeActive
          ? `🌟 Factor (x − ${p.toFixed(1)}) cancelled! Vertical asymptote vanished into a removable hole!`
          : `Drag z (zero) onto p (pole) to cancel the factor and turn the asymptote into a hole!`,
        holeActive ? "good" : "",
      );
      addReadout(ctx, [
        ["Zero z", z.toFixed(2), "#d97706"],
        ["Pole p", p.toFixed(2), "#0284c7"],
        ["At x = p", holeActive ? "Removable Hole ○" : "Vertical Asymptote", holeActive ? "#0f6e56" : "#ef4444"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Make Hole (z = p)", () => { z = p; render(); }, { primary: true }),
      ctx.btn("Separate z & p", () => { z = 1.5; p = -1.0; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("z − 0.5", () => { z = clamp(Math.round((z - 0.5) * 20) / 20, -3.5, 3.5); ctx.sfx.pop(); render(); }),
      ctx.btn("z + 0.5", () => { z = clamp(Math.round((z + 0.5) * 20) / 20, -3.5, 3.5); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 6. HS: Partial Fraction Decomposition
  function mountPartialFractions(ctx) {
    const targets = [
      { label: "(5x − 1) / ((x+1)(x−2))", r1: -1, r2: 2, A: 2, B: 3 },
      { label: "(4x + 2) / ((x−1)(x+2))", r1: 1, r2: -2, A: 2, B: 2 },
      { label: "(x + 7) / ((x−1)(x+3))", r1: 1, r2: -3, A: 2, B: -1 },
    ];
    let tIdx = 0;
    let A = 1.0;
    let B = 1.0;
    let won = false;

    const svg = ctx.svg("Partial fraction curve matcher", "0 0 640 400");
    ctx.stage.append(svg);
    const plotLayer = ctx.shape(svg, "g", {});
    const meterLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 46, gx1 = 420, gy0 = 44, gy1 = 356;
    const ox = (gx0 + gx1) / 2;
    const oy = (gy0 + gy1) / 2;
    const sx = 44, sy = 26;

    const yMin = 72, yMax = 328;
    const valToY = (v) => yMax - ((clamp(v, -4, 4) + 4) / 8) * (yMax - yMin);
    const yToVal = (py) => Math.round((-4 + ((yMax - clamp(py, yMin, yMax)) / (yMax - yMin)) * 8) * 4) / 4;

    const hA = ctx.handle(handleLayer, 488, valToY(A), {
      color: "#d97706",
      r: 13,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag weight A" },
      onDrag: {
        onMove: (_, py) => {
          const next = yToVal(py);
          if (next !== A) {
            A = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });
    const hB = ctx.handle(handleLayer, 558, valToY(B), {
      color: "#0284c7",
      r: 13,
      label: "B",
      attrs: { "aria-label": "Drag weight B" },
      onDrag: {
        onMove: (_, py) => {
          const next = yToVal(py);
          if (next !== B) {
            B = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawCurve(fn, r1, r2, stroke, dash = null) {
      let d = "";
      let down = false;
      for (let i = 0; i <= 180; i++) {
        const x = -4 + (i / 180) * 8;
        if (Math.abs(x - r1) < 0.14 || Math.abs(x - r2) < 0.14) {
          down = false;
          continue;
        }
        const y = fn(x);
        if (Math.abs(y) > 5.5) {
          down = false;
          continue;
        }
        const px = ox + x * sx;
        const py = oy - y * sy;
        d += (down ? "L" : "M") + `${px.toFixed(1)} ${py.toFixed(1)} `;
        down = true;
      }
      ctx.shape(plotLayer, "path", {
        d,
        fill: "none",
        stroke,
        "stroke-width": dash ? 3.5 : 3,
        "stroke-dasharray": dash || undefined,
      });
    }

    function render() {
      plotLayer.replaceChildren();
      meterLayer.replaceChildren();
      const tgt = targets[tIdx];
      const err = Math.hypot(A - tgt.A, B - tgt.B);
      const matched = err < 0.05;
      if (matched && !won) {
        won = true;
        ctx.sfx.win();
      } else if (!matched) {
        won = false;
      }

      ctx.shape(plotLayer, "rect", {
        x: 34,
        y: 34,
        width: 396,
        height: 332,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: matched ? "#10b981" : "var(--line)",
        "stroke-width": matched ? 2.4 : 1.6,
      });
      ctx.shape(plotLayer, "line", { x1: gx0, y1: oy, x2: gx1, y2: oy, stroke: "var(--muted)", "stroke-width": 1.3 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: gy0 + 6, x2: ox, y2: gy1 - 6, stroke: "var(--muted)", "stroke-width": 1.3 });

      drawCurve((x) => tgt.A / (x - tgt.r1) + tgt.B / (x - tgt.r2), tgt.r1, tgt.r2, "#d97706", "7 5");
      drawCurve((x) => A / (x - tgt.r1) + B / (x - tgt.r2), tgt.r1, tgt.r2, "#0f6e56");

      // Right A & B slider tracks
      ctx.shape(meterLayer, "rect", {
        x: 444,
        y: 34,
        width: 162,
        height: 332,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(meterLayer, "line", { x1: 488, y1: yMin, x2: 488, y2: yMax, stroke: "#d97706", "stroke-width": 5, opacity: 0.3 });
      ctx.shape(meterLayer, "line", { x1: 558, y1: yMin, x2: 558, y2: yMax, stroke: "#0284c7", "stroke-width": 5, opacity: 0.3 });
      moveHandle(hA, 488, valToY(A));
      moveHandle(hB, 558, valToY(B));

      ctx.shape(meterLayer, "text", { x: 488, y: 58, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cat-words-ink)" }, `A=${A.toFixed(1)}`);
      ctx.shape(meterLayer, "text", { x: 558, y: 58, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cat-numbers)" }, `B=${B.toFixed(1)}`);
      ctx.shape(meterLayer, "text", { x: 523, y: 352, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: matched ? "var(--accent)" : "var(--muted)" }, matched ? "✓ Locked!" : `Err: ${err.toFixed(2)}`);

      ctx.status(
        matched
          ? `🌟 Exact decomposition! A = ${tgt.A}, B = ${tgt.B} matches the dashed target curve!`
          : `Drag A and B handles until the green curve snaps onto the dashed amber curve!`,
        matched ? "good" : "",
      );
      addReadout(ctx, [
        ["Target", tgt.label],
        ["Your Sum", `${A.toFixed(1)}/(x${tgt.r1 < 0 ? "+" + -tgt.r1 : "−" + tgt.r1}) + ${B.toFixed(1)}/(x${tgt.r2 < 0 ? "+" + -tgt.r2 : "−" + tgt.r2})`, "#0f6e56"],
        ["Distance", err.toFixed(2), matched ? "#0f6e56" : "#d97706"],
      ]);
    }

    ctrlRow(
      ctx,
      targets.map((t, i) =>
        ctx.btn(`Target ${i + 1}`, () => {
          tIdx = i;
          A = 1;
          B = 1;
          won = false;
          ctx.sfx.pop();
          render();
        }, { className: "fr-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("A − 0.5", () => { A = clamp(A - 0.5, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("A + 0.5", () => { A = clamp(A + 0.5, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("B − 0.5", () => { B = clamp(B - 0.5, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("B + 0.5", () => { B = clamp(B + 0.5, -4, 4); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Snap Solution", () => {
        A = targets[tIdx].A;
        B = targets[tIdx].B;
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 7. UG: Farey Sequence & Mediant Explorer
  function mountFareyMediant(ctx) {
    let seq = [
      { p: 0, q: 1 },
      { p: 1, q: 2 },
      { p: 1, q: 1 },
    ];
    let lastSpawned = "1/2";

    const svg = ctx.svg("Farey sequence mediant explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const lineLayer = ctx.shape(svg, "g", {});

    function buildFarey(n) {
      const list = [{ p: 0, q: 1 }];
      let a = 0, b = 1, c = 1, d = n;
      while (c <= n) {
        const k = Math.floor((n + b) / d);
        const na = c, nb = d;
        const nc = k * c - a, nd = k * d - b;
        list.push({ p: na, q: nb });
        a = na; b = nb; c = nc; d = nd;
      }
      return list;
    }

    function render() {
      lineLayer.replaceChildren();
      ctx.shape(lineLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const x0 = 64, x1 = 576, ry = 178;
      ctx.shape(lineLayer, "line", { x1: x0, y1: ry, x2: x1, y2: ry, stroke: "var(--ink)", "stroke-width": 2.6 });

      // Draw sequence nodes & clickable mediant '+' pills between neighbors
      seq.forEach((f, idx) => {
        const fx = x0 + (f.p / f.q) * (x1 - x0);
        const isLast = `${f.p}/${f.q}` === lastSpawned;
        ctx.shape(lineLayer, "circle", {
          cx: fx,
          cy: ry,
          r: isLast ? 10 : 7,
          fill: isLast ? "#10b981" : "#0284c7",
          stroke: "#ffffff",
          "stroke-width": 2,
        });
        const labelY = idx % 2 === 0 ? ry - 26 : ry + 34;
        ctx.shape(lineLayer, "line", { x1: fx, y1: ry, x2: fx, y2: idx % 2 === 0 ? ry - 16 : ry + 16, stroke: "var(--muted)", "stroke-width": 1.4 });
        if (seq.length <= 15 || idx % 2 === 0 || isLast) {
          ctx.shape(
            lineLayer,
            "text",
            { x: fx, y: labelY, "text-anchor": "middle", "font-size": seq.length > 12 ? 11 : 13, "font-weight": 800, fill: "var(--ink)" },
            `${f.p}/${f.q}`,
          );
        }

        if (idx < seq.length - 1 && seq.length < 15) {
          const g = seq[idx + 1];
          const gx = x0 + (g.p / g.q) * (x1 - x0);
          const mx = (fx + gx) / 2;
          const my = 276;
          const med = { p: f.p + g.p, q: f.q + g.q };
          const btn = ctx.shape(lineLayer, "g", { class: "fr-clickable" });
          ctx.shape(btn, "rect", {
            x: mx - 22,
            y: my - 15,
            width: 44,
            height: 30,
            rx: 12,
            fill: "#fef3c7",
            stroke: "#d97706",
            "stroke-width": 1.6,
          });
          ctx.shape(
            btn,
            "text",
            { x: mx, y: my + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#92400e" },
            `${med.p}/${med.q}`,
          );
          btn.onclick = () => {
            seq.splice(idx + 1, 0, med);
            lastSpawned = `${med.p}/${med.q}`;
            ctx.sfx.chime();
            render();
          };
        }
      });

      ctx.shape(
        lineLayer,
        "text",
        { x: 320, y: 74, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--accent)" },
        "Tap any amber mediant pill (a+c)/(b+d) between neighbors!",
      );

      // Unimodularity check on first pair
      const p0 = seq[0], p1 = seq[1];
      const det = p1.p * p0.q - p0.p * p1.q;
      ctx.status(`Last spawned: ${lastSpawned} · Count = ${seq.length} · Neighbor det = ${det}`, "good");
      addReadout(ctx, [
        ["Fractions", String(seq.length)],
        ["Last Mediant", lastSpawned, "#0f6e56"],
        ["bc − ad", `${det} (unimodular!)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("F₂", () => { seq = buildFarey(2); lastSpawned = "1/2"; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("F₃", () => { seq = buildFarey(3); lastSpawned = "1/3"; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("F₄", () => { seq = buildFarey(4); lastSpawned = "1/4"; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("F₅", () => { seq = buildFarey(5); lastSpawned = "2/5"; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("↺ Reset", () => { seq = [{ p: 0, q: 1 }, { p: 1, q: 2 }, { p: 1, q: 1 }]; lastSpawned = "1/2"; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 8. UG: Ford Circles Tangency
  function mountFordCircles(ctx) {
    let center = 0.5;
    let zoom = 1;
    let picked = { p: 1, q: 2 };

    const svg = ctx.svg("Ford circles tangency explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const circleLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 46, x1 = 594, baseY = 336;
    const hCenter = ctx.handle(handleLayer, 320, baseY, {
      color: "#c2410c",
      r: 13,
      label: "⌖",
      pulse: true,
      attrs: { "aria-label": "Pan along [0, 1]" },
      onDrag: {
        onMove: (px) => {
          center = clamp((px - x0) / (x1 - x0), 0.05, 0.95);
          render();
        },
      },
    });

    function coprime(a, b) {
      return gcd(a, b) === 1;
    }

    function render() {
      circleLayer.replaceChildren();
      ctx.shape(circleLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const span = 1 / zoom;
      const lo = clamp(center - span / 2, 0, 1 - span);
      const hi = lo + span;
      const toX = (val) => x0 + ((val - lo) / span) * (x1 - x0);
      const pxScale = (x1 - x0) / span;

      ctx.shape(circleLayer, "line", { x1: x0, y1: baseY, x2: x1, y2: baseY, stroke: "var(--ink)", "stroke-width": 2.4 });

      const maxQ = zoom >= 4 ? 14 : zoom >= 2 ? 10 : 8;
      for (let q = 1; q <= maxQ; q++) {
        for (let p = 0; p <= q; p++) {
          if (p > 0 && !coprime(p, q)) continue;
          const val = p / q;
          if (val < lo - 0.1 || val > hi + 0.1) continue;
          const r = (1 / (2 * q * q)) * pxScale;
          if (r < 2.5) continue;
          const cx = toX(val);
          const cy = baseY - r;
          if (cx - r < 34 || cx + r > 606 || cy - r < 34) continue;
          const isPicked = picked.p === p && picked.q === q;
          const isTangent = Math.abs(picked.p * q - p * picked.q) === 1;

          const cNode = ctx.shape(circleLayer, "circle", {
            cx,
            cy,
            r,
            fill: isPicked ? "#fbbf24" : isTangent ? "#a7f3d0" : "#bae6fd",
            "fill-opacity": 0.72,
            stroke: isPicked ? "#92400e" : isTangent ? "#0f6e56" : "#0284c7",
            "stroke-width": isPicked ? 2.8 : 1.6,
            class: "fr-clickable",
          });
          cNode.onclick = () => {
            picked = { p, q };
            center = p / q;
            ctx.sfx.chime();
            render();
          };
          if (r >= 15) {
            ctx.shape(
              circleLayer,
              "text",
              { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": Math.min(15, r * 0.52), "font-weight": 800, fill: "#0f172a", "pointer-events": "none" },
              `${p}/${q}`,
            );
          }
        }
      }

      moveHandle(hCenter, x0 + center * (x1 - x0), baseY);

      ctx.status(
        `Selected ${picked.p}/${picked.q} (r = 1/${2 * picked.q * picked.q}). Mint circles kiss it!`,
        "good",
      );
      addReadout(ctx, [
        ["Selected", `${picked.p}/${picked.q}`, "#d97706"],
        ["Circle Radius", `1 / ${2 * picked.q * picked.q}`],
        ["Zoom", `${zoom}×`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1×", () => { zoom = 1; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("2×", () => { zoom = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("4×", () => { zoom = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("8×", () => { zoom = 8; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 9. MS: Stern-Brocot Binary Tree Navigator
  function mountSternBrocotTree(ctx) {
    let L = { p: 0, q: 1 };
    let R = { p: 1, q: 0 };
    let path = [];
    let target = { p: 5, q: 8 };

    const svg = ctx.svg("Stern-Brocot binary tree navigator", "0 0 640 400");
    ctx.stage.append(svg);
    const treeLayer = ctx.shape(svg, "g", {});

    const curNode = () => ({ p: L.p + R.p, q: L.q + R.q });

    function goLeft() {
      const m = curNode();
      R = m;
      path.push("L");
      const nxt = curNode();
      if (nxt.p === target.p && nxt.q === target.q) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function goRight() {
      const m = curNode();
      L = m;
      path.push("R");
      const nxt = curNode();
      if (nxt.p === target.p && nxt.q === target.q) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function resetTree() {
      L = { p: 0, q: 1 };
      R = { p: 1, q: 0 };
      path = [];
      render();
    }

    function render() {
      treeLayer.replaceChildren();
      ctx.shape(treeLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const cur = curNode();
      const leftChild = { p: L.p + cur.p, q: L.q + cur.q };
      const rightChild = { p: cur.p + R.p, q: cur.q + R.q };
      const hitTarget = cur.p === target.p && cur.q === target.q;

      // Ancestor bracket labels
      ctx.shape(treeLayer, "text", { x: 110, y: 86, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--muted)" }, `Left Bound: ${L.p}/${L.q}`);
      ctx.shape(treeLayer, "text", { x: 530, y: 86, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--muted)" }, `Right Bound: ${R.p}/${R.q}`);

      // Lines to L & R children
      ctx.shape(treeLayer, "line", { x1: 320, y1: 120, x2: 185, y2: 248, stroke: "#0284c7", "stroke-width": 3 });
      ctx.shape(treeLayer, "line", { x1: 320, y1: 120, x2: 455, y2: 248, stroke: "#d97706", "stroke-width": 3 });

      // Current node
      ctx.shape(treeLayer, "circle", {
        cx: 320,
        cy: 120,
        r: 42,
        fill: hitTarget ? "#10b981" : "#fef3c7",
        stroke: hitTarget ? "#0f6e56" : "#d97706",
        "stroke-width": 3.5,
      });
      ctx.shape(
        treeLayer,
        "text",
        { x: 320, y: 127, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: hitTarget ? "#ffffff" : "#0f172a" },
        `${cur.p}/${cur.q}`,
      );

      // Left child clickable
      const lGroup = ctx.shape(treeLayer, "g", { class: "fr-clickable" });
      ctx.shape(lGroup, "circle", { cx: 185, cy: 248, r: 36, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2.6 });
      ctx.shape(lGroup, "text", { x: 185, y: 244, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#0b4166" }, "↙ L");
      ctx.shape(lGroup, "text", { x: 185, y: 263, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#0f172a" }, `${leftChild.p}/${leftChild.q}`);
      lGroup.onclick = goLeft;

      // Right child clickable
      const rGroup = ctx.shape(treeLayer, "g", { class: "fr-clickable" });
      ctx.shape(rGroup, "circle", { cx: 455, cy: 248, r: 36, fill: "#fde68a", stroke: "#d97706", "stroke-width": 2.6 });
      ctx.shape(rGroup, "text", { x: 455, y: 244, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#662d04" }, "↘ R");
      ctx.shape(rGroup, "text", { x: 455, y: 263, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#0f172a" }, `${rightChild.p}/${rightChild.q}`);
      rGroup.onclick = goRight;

      ctx.shape(
        treeLayer,
        "text",
        { x: 320, y: 336, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--accent)" },
        `Target: ${target.p}/${target.q}   ·   Path: ${path.length ? path.join("") : "(root 1/1)"}`,
      );

      const cmp = cur.p * target.q - target.p * cur.q;
      ctx.status(
        hitTarget
          ? `🌟 Reached ${target.p}/${target.q} via path ${path.join("")}!`
          : cmp > 0
            ? `${cur.p}/${cur.q} > ${target.p}/${target.q} — go ↙ Left!`
            : `${cur.p}/${cur.q} < ${target.p}/${target.q} — go ↘ Right!`,
        hitTarget ? "good" : "",
      );
      addReadout(ctx, [
        ["Current", `${cur.p}/${cur.q}`, "#0f6e56"],
        ["Target", `${target.p}/${target.q}`, "#d97706"],
        ["L/R Path", path.join("") || "Root"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Goal 5/8", () => { target = { p: 5, q: 8 }; resetTree(); ctx.sfx.pop(); }, { className: "fr-btn-sky" }),
      ctx.btn("Goal 7/4", () => { target = { p: 7, q: 4 }; resetTree(); ctx.sfx.pop(); }, { className: "fr-btn-amber" }),
      ctx.btn("Goal 11/7", () => { target = { p: 11, q: 7 }; resetTree(); ctx.sfx.pop(); }, { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↙ Left (L)", goLeft, { className: "fr-btn-sky" }),
      ctx.btn("↘ Right (R)", goRight, { className: "fr-btn-amber" }),
      ctx.btn("↺ Root", () => { ctx.sfx.whoosh(); resetTree(); }),
    ]);

    render();
  }

  // 10. MS: Diophantine & Hurwitz Approximation
  function mountDiophantineHurwitz(ctx) {
    const alphas = [
      { name: "φ − 1", val: (Math.sqrt(5) - 1) / 2 },
      { name: "√2 − 1", val: Math.SQRT2 - 1 },
      { name: "π − 3", val: Math.PI - 3 },
    ];
    let aIdx = 0;
    let maxQ = 13;

    const svg = ctx.svg("Diophantine and Hurwitz approximation bounds", "0 0 640 400");
    ctx.stage.append(svg);
    const chartLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 72, gx1 = 576, gy0 = 60, gy1 = 316;
    const hQ = ctx.handle(handleLayer, gx0 + ((maxQ - 1) / 24) * (gx1 - gx0), gy1, {
      color: "#7c3aed",
      r: 13,
      label: "Q",
      pulse: true,
      attrs: { "aria-label": "Drag denominator ceiling Q" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(1 + ((px - gx0) / (gx1 - gx0)) * 24), 1, 25);
          if (next !== maxQ) {
            maxQ = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function bestApprox(val, qMax) {
      let best = { p: 0, q: 1, err: val };
      const pts = [];
      for (let q = 1; q <= qMax; q++) {
        const p = Math.round(val * q);
        const err = Math.abs(val - p / q);
        if (err < best.err) best = { p, q, err };
        pts.push({ p, q, err, hurwitz: 1 / (Math.sqrt(5) * q * q) });
      }
      return { best, pts };
    }

    function render() {
      chartLayer.replaceChildren();
      ctx.shape(chartLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const al = alphas[aIdx];
      const { best, pts } = bestApprox(al.val, maxQ);

      ctx.shape(chartLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(chartLayer, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });

      // Hurwitz envelope curve 1/(sqrt(5) q^2) mapped on log scale
      const yFromErr = (e) => clamp(gy1 - (Math.log10(1 / Math.max(e, 1e-5)) / 4.2) * (gy1 - gy0), gy0, gy1);
      let hurD = "";
      for (let q = 1; q <= 25; q++) {
        const px = gx0 + ((q - 1) / 24) * (gx1 - gx0);
        const py = yFromErr(1 / (Math.sqrt(5) * q * q));
        hurD += (q === 1 ? "M" : "L") + `${px.toFixed(1)} ${py.toFixed(1)} `;
      }
      ctx.shape(chartLayer, "path", { d: hurD, fill: "none", stroke: "#d97706", "stroke-width": 2.4, "stroke-dasharray": "6 4" });

      pts.forEach((pt) => {
        const px = gx0 + ((pt.q - 1) / 24) * (gx1 - gx0);
        const py = yFromErr(pt.err);
        const beats = pt.err < pt.hurwitz;
        ctx.shape(chartLayer, "circle", {
          cx: px,
          cy: py,
          r: beats ? 6.5 : 4.5,
          fill: beats ? "#10b981" : "#94a3b8",
          stroke: "#ffffff",
          "stroke-width": 1.4,
        });
      });

      moveHandle(hQ, gx0 + ((maxQ - 1) / 24) * (gx1 - gx0), gy1);
      ctx.shape(
        chartLayer,
        "text",
        { x: 320, y: 56, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        `Higher dot = smaller error |α − p/q|  (dashed = Hurwitz bound 1/(√5 q²))`,
      );

      ctx.status(`Best up to q ≤ ${maxQ}: ${best.p}/${best.q} (err ${best.err.toExponential(2)})`, "good");
      addReadout(ctx, [
        ["Target α", `${al.name} (${al.val.toFixed(5)})`],
        ["Best p / q", `${best.p}/${best.q}`, "#0f6e56"],
        ["Error", best.err.toExponential(2)],
      ]);
    }

    ctrlRow(
      ctx,
      alphas.map((a, idx) =>
        ctx.btn(a.name, () => {
          aIdx = idx;
          ctx.sfx.pop();
          render();
        }, { className: "fr-btn-amber" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("− Q", () => { maxQ = clamp(maxQ - 2, 1, 25); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Q", () => { maxQ = clamp(maxQ + 2, 1, 25); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 10b. MS: Continued Fractions & Golden Ratio φ
  function mountGoldenRatioStaircase(ctx) {
    let depth = 5; // 1..8
    let mode = "phi"; // "phi" | "sqrt2" | "compare"
    let showSpiral = true;

    const PHI = (1 + Math.sqrt(5)) / 2;
    const SQRT2 = Math.SQRT2;

    const svg = ctx.svg("Continued fractions golden ratio rectangle and convergent plot", "0 0 640 400");
    ctx.stage.append(svg);
    const leftLayer = ctx.shape(svg, "g", {});
    const plotLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 66;
    const trackX1 = 574;
    const trackY = 342;

    const depthHandle = ctx.handle(handleLayer, trackX0 + ((depth - 1) / 7) * (trackX1 - trackX0), trackY, {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: "🐚",
      pulse: true,
      attrs: { "aria-label": "Drag continued fraction step depth k" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trackX0) / (trackX1 - trackX0), 0, 1);
          const next = clamp(Math.round(1 + frac * 7), 1, 8);
          if (next !== depth) {
            depth = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function getConvergents(terms, maxK) {
      let pPrev = 1, pCur = terms[0];
      let qPrev = 0, qCur = 1;
      const out = [{ p: pCur, q: qCur, val: pCur / qCur }];
      for (let i = 1; i < maxK; i++) {
        const a = terms[i];
        const pNext = a * pCur + pPrev;
        const qNext = a * qCur + qPrev;
        out.push({ p: pNext, q: qNext, val: pNext / qNext });
        pPrev = pCur; pCur = pNext;
        qPrev = qCur; qCur = qNext;
      }
      return out;
    }

    function render() {
      leftLayer.replaceChildren();
      plotLayer.replaceChildren();

      const phiTerms = Array(8).fill(1);
      const sq2Terms = [1, 2, 2, 2, 2, 2, 2, 2];
      const phiConvs = getConvergents(phiTerms, depth);
      const sq2Convs = getConvergents(sq2Terms, depth);

      // Left nested Fibonacci / continued-fraction rectangle peeling card
      ctx.shape(leftLayer, "rect", {
        x: 28,
        y: 26,
        width: 288,
        height: 290,
        rx: 20,
        fill: "var(--fr-svg-panel)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const activeTerms = mode === "sqrt2" ? sq2Terms : phiTerms;
      const activeConvs = mode === "sqrt2" ? sq2Convs : phiConvs;
      const curConv = activeConvs[activeConvs.length - 1];
      const targetName = mode === "sqrt2" ? "√2" : "φ";
      const targetVal = mode === "sqrt2" ? SQRT2 : PHI;

      ctx.shape(
        leftLayer,
        "text",
        { x: 172, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        `${targetName} Rectangle · ${curConv.p}/${curConv.q} (${curConv.val.toFixed(4)})`,
      );

      const boxW = 248;
      const aspect = Math.max(1, curConv.val);
      const rectW = boxW;
      const rectH = Math.min(220, rectW / aspect);
      const ox = 48;
      const oy = 68 + (226 - rectH) / 2;

      ctx.shape(leftLayer, "rect", {
        x: ox,
        y: oy,
        width: rectW,
        height: rectH,
        fill: "var(--fr-svg-card)",
        stroke: "var(--ink)",
        "stroke-width": 2,
      });

      // Peel off squares step-by-step from largest to smallest (L -> T -> R -> B)
      let rx = ox, ry = oy, rw = rectW, rh = rectH;
      let spiralD = "";
      let dir = 0; // 0: left, 1: top, 2: right, 3: bottom
      for (let i = 0; i < depth; i++) {
        const count = activeTerms[i];
        const fillVar = `var(--fr-fib-${i % 6})`;
        for (let c = 0; c < count; c++) {
          const s = Math.min(rw, rh);
          if (s < 1.5) break;
          let sx = rx, sy = ry;
          let x1, y1, x2, y2;
          if (dir === 0) {
            sx = rx; sy = ry;
            x1 = sx; y1 = sy + s;
            x2 = sx + s; y2 = sy;
            rx += s; rw -= s;
          } else if (dir === 1) {
            sx = rx; sy = ry;
            x1 = sx; y1 = sy;
            x2 = sx + s; y2 = sy + s;
            ry += s; rh -= s;
          } else if (dir === 2) {
            sx = rx + rw - s; sy = ry;
            x1 = sx + s; y1 = sy;
            x2 = sx; y2 = sy + s;
            rw -= s;
          } else {
            sx = rx; sy = ry + rh - s;
            x1 = sx + s; y1 = sy + s;
            x2 = sx; y2 = sy;
            rh -= s;
          }
          ctx.shape(leftLayer, "rect", {
            x: sx,
            y: sy,
            width: s,
            height: s,
            fill: fillVar,
            stroke: "var(--ink)",
            "stroke-width": 1.2,
          });
          if (s >= 22) {
            const labelNum = activeConvs[depth - 1 - i] ? activeConvs[depth - 1 - i].q : 1;
            ctx.shape(
              leftLayer,
              "text",
              { x: sx + s / 2, y: sy + s / 2 + 4, "text-anchor": "middle", "font-size": s > 44 ? 12 : 10, "font-weight": 800, fill: "var(--fr-fib-ink)" },
              `${labelNum}×${labelNum}`,
            );
          }
          if (showSpiral && s >= 4) {
            spiralD += (spiralD ? ` L${x1.toFixed(1)} ${y1.toFixed(1)}` : `M${x1.toFixed(1)} ${y1.toFixed(1)}`) + ` A${s.toFixed(1)} ${s.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
          }
        }
        dir = (dir + 1) % 4;
      }
      if (showSpiral && spiralD) {
        ctx.shape(leftLayer, "path", { d: spiralD, fill: "none", stroke: "var(--fr-svg-phi)", "stroke-width": 2.6, "stroke-linecap": "round" });
      }

      // Right convergent zigzag plot
      ctx.shape(plotLayer, "rect", {
        x: 326,
        y: 26,
        width: 286,
        height: 290,
        rx: 20,
        fill: "var(--fr-svg-panel)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      ctx.shape(
        plotLayer,
        "text",
        { x: 469, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        mode === "compare" ? "Convergents: φ vs √2" : `Convergent Zigzag → ${targetName}`,
      );

      const gx0 = 368, gx1 = 592, gy0 = 72, gy1 = 290;
      const yMin = 0.84, yMax = 2.12;
      const toX = (stepIdx) => gx0 + (stepIdx / 7) * (gx1 - gx0);
      const toY = (val) => gy1 - ((clamp(val, yMin, yMax) - yMin) / (yMax - yMin)) * (gy1 - gy0);

      // Axes & guide lines
      ctx.shape(plotLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 1.8 });

      for (const yTick of [1.0, 1.5, 2.0]) {
        const yy = toY(yTick);
        ctx.shape(plotLayer, "line", { x1: gx0 - 4, y1: yy, x2: gx1, y2: yy, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(plotLayer, "text", { x: gx0 - 7, y: yy + 4, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "var(--muted)" }, yTick.toFixed(1));
      }

      if (mode !== "sqrt2") {
        const yPhi = toY(PHI);
        ctx.shape(plotLayer, "line", { x1: gx0, y1: yPhi, x2: gx1, y2: yPhi, stroke: "var(--fr-svg-phi)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(plotLayer, "text", { x: gx1 - 2, y: yPhi - 5, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--fr-svg-phi)" }, "φ ≈ 1.618");
      }
      if (mode !== "phi") {
        const ySq2 = toY(SQRT2);
        ctx.shape(plotLayer, "line", { x1: gx0, y1: ySq2, x2: gx1, y2: ySq2, stroke: "var(--fr-svg-sqrt2)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(plotLayer, "text", { x: gx1 - 2, y: ySq2 + 13, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--fr-svg-sqrt2)" }, "√2 ≈ 1.414");
      }

      function drawSeries(convs, color, showLabels) {
        let dStr = "";
        convs.forEach((pt, idx) => {
          const px = toX(idx);
          const py = toY(pt.val);
          dStr += (idx === 0 ? "M" : "L") + `${px.toFixed(1)} ${py.toFixed(1)} `;
        });
        ctx.shape(plotLayer, "path", { d: dStr, fill: "none", stroke: color, "stroke-width": 2.6 });
        convs.forEach((pt, idx) => {
          const px = toX(idx);
          const py = toY(pt.val);
          const isCur = idx === convs.length - 1;
          const node = ctx.shape(plotLayer, "g", { class: "fr-clickable" });
          ctx.shape(node, "circle", { cx: px, cy: py, r: isCur ? 6.5 : 4.5, fill: color, stroke: "var(--fr-svg-card)", "stroke-width": 1.6 });
          if (showLabels && (idx < 5 || isCur)) {
            const above = idx === 0 || pt.val >= (mode === "sqrt2" ? SQRT2 : PHI);
            ctx.shape(
              node,
              "text",
              {
                x: px,
                y: above ? py - 10 : py + 16,
                "text-anchor": "middle",
                "font-size": 10.5,
                "font-weight": 800,
                fill: color,
              },
              pt.q === 1 ? String(pt.p) : `${pt.p}/${pt.q}`,
            );
          }
          node.onclick = () => {
            depth = idx + 1;
            ctx.sfx.pop();
            render();
          };
        });
      }

      if (mode === "phi") drawSeries(phiConvs, "var(--fr-svg-phi)", true);
      else if (mode === "sqrt2") drawSeries(sq2Convs, "var(--fr-svg-sqrt2)", true);
      else {
        drawSeries(phiConvs, "var(--fr-svg-phi)", true);
        drawSeries(sq2Convs, "var(--fr-svg-sqrt2)", false);
      }

      // Bottom k = 1..8 scrubber bar
      ctx.shape(plotLayer, "rect", { x: 28, y: 322, width: 584, height: 64, rx: 16, fill: "var(--fr-svg-panel)", stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const hx = toX(depth - 1) ? trackX0 + ((depth - 1) / 7) * (trackX1 - trackX0) : trackX0;
      ctx.shape(plotLayer, "line", { x1: trackX0, y1: trackY, x2: hx, y2: trackY, stroke: "var(--fr-svg-phi)", "stroke-width": 5, "stroke-linecap": "round" });

      for (let stepK = 1; stepK <= 8; stepK++) {
        const tx = trackX0 + ((stepK - 1) / 7) * (trackX1 - trackX0);
        const tick = ctx.shape(plotLayer, "g", { class: "fr-clickable" });
        ctx.shape(tick, "circle", { cx: tx, cy: trackY, r: 15, fill: "transparent" });
        ctx.shape(tick, "circle", { cx: tx, cy: trackY, r: 5, fill: stepK <= depth ? "var(--fr-svg-phi)" : "var(--muted)" });
        ctx.shape(tick, "text", { x: tx, y: trackY + 34, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ink)" }, `k=${stepK}`);
        tick.onclick = () => {
          depth = stepK;
          ctx.sfx.pop();
          render();
        };
      }
      moveHandle(depthHandle, hx, trackY);

      const err = Math.abs(curConv.val - targetVal);
      const cfStr = `[${activeTerms[0]}${depth > 1 ? "; " + activeTerms.slice(1, depth).join(", ") : ""}]`;
      ctx.status(
        `Depth k=${depth}: ${cfStr} = ${curConv.p}/${curConv.q} (${curConv.val.toFixed(6)}) · Gap ${err.toExponential(2)}`,
        depth >= 6 ? "good" : "",
      );

      if (mode === "compare") {
        const lastPhi = phiConvs[phiConvs.length - 1];
        const lastSq2 = sq2Convs[sq2Convs.length - 1];
        addReadout(ctx, [
          [`φ (k=${depth})`, `${lastPhi.p}/${lastPhi.q} = ${lastPhi.val.toFixed(5)}`, "#d97706"],
          [`√2 (k=${depth})`, `${lastSq2.p}/${lastSq2.q} = ${lastSq2.val.toFixed(5)}`, "#0284c7"],
          ["|φ − Fₙ₊₁/Fₙ|", Math.abs(lastPhi.val - PHI).toExponential(2)],
          ["|√2 − p/q|", Math.abs(lastSq2.val - SQRT2).toExponential(2)],
        ]);
      } else {
        addReadout(ctx, [
          ["CF Terms", cfStr],
          ["Convergent", `${curConv.p}/${curConv.q} = ${curConv.val.toFixed(6)}`, "#0f6e56"],
          [`Exact ${targetName}`, targetVal.toFixed(6)],
          [`Gap |${targetName} − p/q|`, err.toExponential(2)],
        ]);
      }
    }

    const modeChips = ctx.chipGroup(
      [
        { value: "phi", label: "φ = [1;1,1…]" },
        { value: "sqrt2", label: "√2 = [1;2,2…]" },
        { value: "compare", label: "Compare φ vs √2" },
      ],
      mode,
      (val) => {
        mode = val;
        render();
      },
    );
    ctx.controls.append(modeChips);

    ctrlRow(ctx, [
      ctx.btn("− Step", () => { depth = clamp(depth - 1, 1, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Peel Square", () => {
        depth = clamp(depth + 1, 1, 8);
        if (depth === 8) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌀 Toggle Spiral", () => { showSpiral = !showSpiral; ctx.sfx.chime(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("↺ k = 1", () => { depth = 1; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 11. PhD: p-adic Valuation & Ultrametric Balls
  function mountPAdicUltrametric(ctx) {
    let p = 2;
    let a = 5;
    let b = 13;

    const svg = ctx.svg("p-adic ultrametric nested disks", "0 0 640 400");
    ctx.stage.append(svg);
    const diskLayer = ctx.shape(svg, "g", {});

    function vp(n, prime) {
      if (n === 0) return 99;
      let x = Math.abs(n);
      let v = 0;
      while (x % prime === 0) {
        x /= prime;
        v++;
      }
      return v;
    }

    function render() {
      diskLayer.replaceChildren();
      ctx.shape(diskLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      const v = vp(a - b, p);
      const normP = a === b ? 0 : Math.pow(p, -v);
      const cx = 232, cy = 200;

      // Concentric ultrametric balls around a: mod p, mod p^2, mod p^3
      const radii = [142, 98, 56];
      const colors = ["#e0f2fe", "#fde68a", "#a7f3d0"];
      radii.forEach((rad, idx) => {
        const k = idx + 1;
        ctx.shape(diskLayer, "circle", {
          cx,
          cy,
          r: rad,
          fill: colors[idx],
          stroke: "#0f172a",
          "stroke-width": 1.8,
        });
        ctx.shape(
          diskLayer,
          "text",
          { x: cx, y: cy - rad + 18, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" },
          `≡ ${((a % Math.pow(p, k)) + Math.pow(p, k)) % Math.pow(p, k)} (mod ${p}^${k})`,
        );
      });

      // Center point a
      ctx.shape(diskLayer, "circle", { cx, cy, r: 15, fill: "#0f6e56" });
      ctx.shape(diskLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, `a=${a}`);

      // Place b inside the exact deepest ball it shares with a
      const bDist = v === 0 ? 152 : v === 1 ? 114 : v === 2 ? 74 : 36;
      const bx = cx + bDist * Math.cos(0.45);
      const by = cy + bDist * Math.sin(0.45);
      ctx.shape(diskLayer, "circle", { cx: bx, cy: by, r: 14, fill: "#c2410c", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(diskLayer, "text", { x: bx, y: by + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, "b");
      ctx.shape(diskLayer, "rect", {
        x: bx - 24,
        y: by + 18,
        width: 48,
        height: 20,
        rx: 10,
        fill: "#fff7ed",
        stroke: "#c2410c",
        "stroke-width": 1.5,
      });
      ctx.shape(diskLayer, "text", { x: bx, y: by + 32, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#9a3412" }, `b=${b}`);

      // Right info panel
      ctx.shape(diskLayer, "rect", {
        x: 404,
        y: 54,
        width: 184,
        height: 292,
        rx: 18,
        fill: "var(--surface)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(diskLayer, "text", { x: 496, y: 88, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `${p}-adic Distance`);
      ctx.shape(diskLayer, "text", { x: 496, y: 128, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `a − b = ${a - b}`);
      ctx.shape(diskLayer, "text", { x: 496, y: 164, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "var(--accent)" }, `v_${p}(a−b) = ${v === 99 ? "∞" : v}`);
      ctx.shape(diskLayer, "text", { x: 496, y: 208, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--warn-ink)" }, `|a−b|_${p} = ${a === b ? "0" : `1/${Math.pow(p, v)}`}`);
      ctx.shape(diskLayer, "text", { x: 496, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "More powers of p");
      ctx.shape(diskLayer, "text", { x: 496, y: 286, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "dividing (a − b)");
      ctx.shape(diskLayer, "text", { x: 496, y: 306, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cat-numbers)" }, "= closer in ℚ_p!");

      ctx.status(`In ℚ_${p}, |${a} − ${b}|_${p} = ${normP === 0 ? "0" : `1/${Math.pow(p, v)}`} (v_${p} = ${v === 99 ? "∞" : v}).`, v >= 2 ? "good" : "");
      addReadout(ctx, [
        ["Prime p", `p = ${p}`],
        ["v_p(a − b)", v === 99 ? "∞" : String(v), "#0f6e56"],
        ["|a − b|_p", a === b ? "0" : `1/${Math.pow(p, v)}`, "#c2410c"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("p = 2", () => { p = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("p = 3", () => { p = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("p = 5", () => { p = 5; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− b", () => { b -= 1; ctx.sfx.pop(); render(); }),
      ctx.btn("+ b", () => { b += 1; ctx.sfx.pop(); render(); }),
      ctx.btn("b += p²", () => { b += p * p; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("b = a + p³", () => { b = a + p * p * p; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
    ]);

    render();
  }

  // 12. PhD: Hensel's Lemma & p-adic Roots (Q_p)
  function mountHenselLifting(ctx) {
    const cases = [
      { label: "x² ≡ −1 in ℚ₅ (i!)", p: 5, a: -1, x0: 2 },
      { label: "x² ≡ 2 in ℚ₇ (√2!)", p: 7, a: 2, x0: 3 },
      { label: "x² ≡ 1 in ℚ₃", p: 3, a: 1, x0: 1 },
    ];
    let cIdx = 0;
    let digits = [2]; // base-p digits [d0, d1, d2, d3]
    let feedback = "";

    const svg = ctx.svg("Hensel lifting p-adic digits", "0 0 640 400");
    ctx.stage.append(svg);
    const liftLayer = ctx.shape(svg, "g", {});

    function currentVal() {
      const { p } = cases[cIdx];
      return digits.reduce((sum, d, k) => sum + d * Math.pow(p, k), 0);
    }

    function nextCorrectDigit() {
      const { p, a } = cases[cIdx];
      const k = digits.length;
      const modNext = Math.pow(p, k + 1);
      const xk = currentVal();
      for (let t = 0; t < p; t++) {
        const cand = xk + t * Math.pow(p, k);
        if (((cand * cand - a) % modNext + modNext) % modNext === 0) return t;
      }
      return 0;
    }

    function tryDigit(t) {
      if (digits.length >= 4) return;
      const want = nextCorrectDigit();
      if (t === want) {
        digits.push(t);
        feedback = `✓ Digit ${t} lifts cleanly!`;
        if (digits.length === 4) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        feedback = `Try another digit mod ${cases[cIdx].p} (not ${t})!`;
        ctx.sfx.boing();
      }
      render();
    }

    function render() {
      liftLayer.replaceChildren();
      const item = cases[cIdx];
      const k = digits.length;
      const modK = Math.pow(item.p, k);
      const xVal = currentVal();
      const resMod = ((xVal * xVal - item.a) % modK + modK) % modK;

      ctx.shape(liftLayer, "rect", {
        x: 34,
        y: 34,
        width: 572,
        height: 332,
        rx: 22,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });

      ctx.shape(
        liftLayer,
        "text",
        { x: 320, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" },
        `${item.label}  ·  Base-${item.p} Expansion`,
      );

      // Show 4 digit slots (d0, d1, d2, d3)
      for (let slot = 0; slot < 4; slot++) {
        const sx = 86 + slot * 124;
        const known = slot < digits.length;
        const isNext = slot === digits.length;
        ctx.shape(liftLayer, "rect", {
          x: sx,
          y: 94,
          width: 102,
          height: 112,
          rx: 18,
          fill: known ? "var(--success-soft)" : isNext ? "var(--yellow-soft)" : "var(--surface)",
          stroke: known ? "var(--accent)" : isNext ? "#d97706" : "var(--line)",
          "stroke-width": isNext ? 2.8 : 1.8,
        });
        ctx.shape(
          liftLayer,
          "text",
          { x: sx + 51, y: 122, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" },
          `× ${item.p}^${slot}`,
        );
        ctx.shape(
          liftLayer,
          "text",
          { x: sx + 51, y: 174, "text-anchor": "middle", "font-size": 34, "font-weight": 800, fill: known ? "var(--success-ink)" : "var(--cat-words-ink)" },
          known ? String(digits[slot]) : isNext ? "?" : "·",
        );
      }

      // Digit selector tiles right on SVG for next lift
      if (digits.length < 4) {
        ctx.shape(
          liftLayer,
          "text",
          { x: 320, y: 242, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
          `Tap the unique lift digit t ∈ {0..${item.p - 1}} for mod ${Math.pow(item.p, k + 1)}:`,
        );
        const startX = 320 - (item.p * 52) / 2 + 4;
        for (let t = 0; t < item.p; t++) {
          const g = ctx.shape(liftLayer, "g", { class: "fr-clickable" });
          ctx.shape(g, "rect", {
            x: startX + t * 52,
            y: 256,
            width: 44,
            height: 44,
            rx: 12,
            fill: "#bae6fd",
            stroke: "#0284c7",
            "stroke-width": 2,
          });
          ctx.shape(
            g,
            "text",
            { x: startX + t * 52 + 22, y: 284, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#0b4166" },
            String(t),
          );
          g.onclick = () => tryDigit(t);
        }
      } else {
        ctx.shape(
          liftLayer,
          "text",
          { x: 320, y: 278, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--accent)" },
          `🌟 Lifted to mod ${modK}:  x = ${xVal},  x² ≡ ${item.a} (mod ${modK})!`,
        );
      }

      ctx.shape(
        liftLayer,
        "text",
        { x: 320, y: 338, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--violet)" },
        `Check: ${xVal}² − (${item.a}) = ${xVal * xVal - item.a} ≡ ${resMod} (mod ${item.p}^${k})`,
      );

      ctx.status(
        digits.length >= 4
          ? `🌟 Lifted 4 ${item.p}-adic digits: …${digits.slice().reverse().join("")}_${item.p}!`
          : feedback || `Tap a digit tile on the SVG or Lift Next Digit → to climb mod ${item.p}^${k + 1}!`,
        digits.length >= 4 ? "good" : feedback.startsWith("Try") ? "warn" : "",
      );
      addReadout(ctx, [
        ["Equation", item.label],
        ["x mod " + item.p + "^" + k, String(xVal), "#0f6e56"],
        ["Base-" + item.p + " digits", `…${digits.slice().reverse().join("")}`],
      ]);
    }

    ctrlRow(
      ctx,
      cases.map((c, idx) =>
        ctx.btn(`Case ${idx + 1}`, () => {
          cIdx = idx;
          digits = [c.x0];
          feedback = "";
          ctx.sfx.pop();
          render();
        }, { className: "fr-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Lift Next Digit →", () => {
        if (digits.length < 4) tryDigit(nextCorrectDigit());
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        digits = [cases[cIdx].x0];
        feedback = "";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  S.create({
    id: "fractions",
    title: "Pizza Picnic",
    icon: "🍕",
    subtitle: "Equal slices, number lines, area grids, Farey mediants & p-adic balls.",
    help: "Slice pizzas and split chocolate bars (Ages 3–6), add and multiply fractions on live grids (Ages 7–12), cancel rational holes and split partial fractions (HS), climb Farey and Stern-Brocot trees (UG–MS), and lift p-adic roots (PhD)!",
    chapters: [
      {
        id: "pizza-picnic-slicer",
        tier: "3-6",
        icon: "🍕",
        title: "Pizza Picnic Slicer",
        prompt: "Tap slices to put them on your plate, or drag 🍕 around the crust!",
        speech: {
          en: "Tap equal pizza slices to fill your plate and test if you made one half!",
          fr: "Touche des parts de pizza égales et vérifie si tu as fait exactement la moitié !",
          zh: "点一点同样大小的披萨片装进盘子，试试看能不能拼出刚好一半！",
          yue: "撳一撳一樣大細嘅薄餅塊放入碟度，試下可唔可以砌出啱啱好一半！",
        },
        biggerIdea: {
          summary:
            "A fraction counts equal-sized slices of one whole pizza. The bottom number (denominator) tells how many equal slices cut the whole; the top number (numerator) counts how many sit on your plate.",
          formula: "a / b = (2a) / (2b)   when every slice is cut in two",
          note: "Tap ✂️ Split ×2 to watch the fraction double both numbers without changing the pizza!",
        },
        mount: (ctx) => mountPizzaSlicer(wrapCtx(ctx)),
      },
      {
        id: "fair-bar-splitter",
        tier: "3-6",
        icon: "🍫",
        title: "Fair Bar Splitter",
        prompt: "Split each piece into 2, 3, or 4 smaller bites — notice the shaded bar never shrinks!",
        speech: {
          en: "Cut the chocolate bar into smaller pieces and watch the amount stay exactly the same!",
          fr: "Coupe la barre en plus petits morceaux et vois que la quantité reste identique !",
          zh: "把巧克力棒切成更小的等份，涂色部分的总长度一点都没有变！",
          yue: "將朱古力棒切做更細份，塗色部分嘅總長度完全無變到！",
        },
        biggerIdea: {
          summary:
            "Multiplying both top and bottom by k cuts every piece into k tiny pieces. More pieces, smaller size — exact same amount of chocolate!",
          formula: "a / b  =  (k·a) / (k·b)",
          note: "Drag the ↔ handle to line up both bars.",
        },
        mount: (ctx) => mountFairBarSplitter(wrapCtx(ctx)),
      },
      {
        id: "number-line-ratios",
        tier: "7-12",
        icon: "📏",
        title: "Number Line, Mixed & Ratios",
        prompt: "Slide ● along 0 to 3 to flip between improper and mixed numbers, or switch to Ratio A:B!",
        speech: {
          en: "Slide along the number line past one whole, or switch to see how ratios fill a hundred percent bar!",
          fr: "Glisse sur la droite graduée au-delà de un, ou explore les ratios et pourcentages !",
          zh: "在数轴上滑动到一以上认识带分数，也可以切换成比例和百分比条！",
          yue: "喺數線上面滑過一去認識帶分數，亦可以切換去比例同百分比條！",
        },
        biggerIdea: {
          summary:
            "Fractions don't stop at 1! When the numerator is bigger than the denominator, you fill whole bars plus a leftover fraction. Ratios compare part A to part B out of 100%.",
          formula: "n / d = q + r/d   ·   A/(A + B) × 100%",
          note: "Switch between Number Line and Ratio & % modes.",
        },
        mount: (ctx) => mountNumberLineAndRatios(wrapCtx(ctx)),
      },
      {
        id: "fraction-operations-grid",
        tier: "7-12",
        icon: "🧮",
        title: "Fraction Grid (+ − × ÷)",
        prompt: "Align common-denominator bars for + and −, or overlap colored strips for × and ÷!",
        speech: {
          en: "Line up equal grid pieces to add or subtract, and overlap strips to multiply fractions!",
          fr: "Aligne les grilles pour additionner, puis superpose les bandes pour multiplier !",
          zh: "先把格子对齐再做加减，或者让横竖彩条重叠来直观做分数乘除法！",
          yue: "先將格仔對齊先做加減，或者令橫直彩條重疊嚟睇分數乘除法！",
        },
        biggerIdea: {
          summary:
            "You can only add or subtract slices that are the same size — that's why we align to lcm(b, d). Multiplying a/b × c/d overlaps an a/b strip with a c/d strip inside a 1×1 square!",
          formula: "a/b + c/d = (ad + bc)/bd   ·   (a/b)(c/d) = (ac)/(bd)",
          note: "In × Mul mode, tap any cell inside the 1×1 square!",
        },
        mount: (ctx) => mountFractionOperationsGrid(wrapCtx(ctx)),
      },
      {
        id: "percent-discount-bar",
        tier: "7-12",
        icon: "🏷️",
        title: "Percent, Discount & Tax Bar",
        prompt: "Drag 🏷️ along the 100-unit bar! Watch how +20% followed by −20% sneaks down to 96%!",
        speech: {
          en: "Drag the tag along the hundred-unit bar to explore discounts, wholes, and the percent hike-and-cut trap!",
          fr: "Déplace l'étiquette sur la barre de cent pour explorer rabais, tout et le piège des pourcentages !",
          zh: "沿着百格条拖动标签，试试单次折扣、由部分求整体，以及先涨后跌百分之二十为什么变成百分之九十六！",
          yue: "沿住百格條拖動標籤，試下單次折扣、由部分搵整體，同埋先加後減百分之二十點解會變咗百分之九十六！",
        },
        biggerIdea: {
          summary:
            "Percents always multiply the CURRENT amount, not yesterday's price! When a $100 coat rises by 20% to $120 and then goes 20% off, you take 20% off the bigger $120 bar — losing $24 and landing at $96 (96%).",
          formula: "(1 + r)(1 − r) = 1 − r²   ·   Whole = Part / (p / 100)",
          note: "Switch to Find Whole from Part and drag 🏷️ to see how scaling reverses a percentage!",
        },
        mount: (ctx) => mountPercentDiscountBar(wrapCtx(ctx)),
      },
      {
        id: "rational-asymptotes-holes",
        tier: "hs",
        icon: "🕳️",
        title: "Rational Asymptotes & Holes",
        prompt: "Drag zero z and pole p along the x-axis — watch the asymptote vanish into a hole when z = p!",
        speech: {
          en: "Slide the zero onto the pole and watch the vertical wall pop into a tiny removable hole!",
          fr: "Fais glisser le zéro sur le pôle et vois l'asymptote devenir un trou amovible !",
          zh: "把零点拖到极点上，垂直渐近线立刻约分消去，变成一个空心断点！",
          yue: "將零點拖到極點上面，垂直漸近線即刻約簡消失，變成一個空心洞！",
        },
        biggerIdea: {
          summary:
            "A factor (x − p) in the denominator normally creates a vertical asymptote where values shoot to ±∞. If the numerator shares the same factor (x − z) with z = p, they cancel everywhere except x = p, leaving a removable hole!",
          formula: "(x − p) / ((x − p)(x − 2)) = 1 / (x − 2)   for x ≠ p",
          note: "Drag z right on top of p or tap Make Hole!",
        },
        mount: (ctx) => mountRationalAsymptotes(wrapCtx(ctx)),
      },
      {
        id: "partial-fractions-lab",
        tier: "hs",
        icon: "🧩",
        title: "Partial Fraction Decomposition",
        prompt: "Slide weights A and B until your green curve locks onto the dashed target rational curve!",
        speech: {
          en: "Tune weights A and B until your two simple fractions add up to the dashed target curve!",
          fr: "Ajuste A et B pour que la somme des deux fractions épouse la courbe cible !",
          zh: "调节系数 A 和 B，让两个简单分式之和与虚线目标曲线完全重合！",
          yue: "調校係數 A 同 B，令兩個簡單分式加埋同虛線目標曲線完全重合！",
        },
        biggerIdea: {
          summary:
            "Partial fraction decomposition splits a complicated rational function into simple 1/(x − r) pieces — essential for integrating rational functions and solving Laplace transforms!",
          formula: "(c₁x + c₀) / ((x − r₁)(x − r₂)) = A/(x − r₁) + B/(x − r₂)",
          note: "Drag the A and B handles on the right meters.",
        },
        mount: (ctx) => mountPartialFractions(wrapCtx(ctx)),
      },
      {
        id: "farey-mediant-explorer",
        tier: "ug",
        icon: "🌿",
        title: "Farey Sequence & Mediants",
        prompt: "Tap any amber mediant pill (a+c)/(b+d) to grow the Farey sequence between neighbors!",
        speech: {
          en: "Click between any two neighboring fractions to sprout their mediant in between!",
          fr: "Clique entre deux fractions voisines pour faire pousser leur médiante au milieu !",
          zh: "点击任意两个相邻分数之间的按钮，把分子加分子、分母加分母的中间分数插进来！",
          yue: "撳任意兩個相鄰分數之間嘅掣，將分子加分子、分母加分母嘅中間分數插落去！",
        },
        biggerIdea: {
          summary:
            "Kids often wish 1/2 + 1/3 were (1+1)/(2+3) = 2/5. That's not the sum — it's the MEDIANT, which always lands strictly between a/b and c/d and generates every Farey neighbor pair with bc − ad = 1!",
          formula: "a/b < (a + c)/(b + d) < c/d   and   bc − ad = 1",
          note: "Try F₂, F₃, F₄, F₅ to see every reduced fraction up to denominator n.",
        },
        mount: (ctx) => mountFareyMediant(wrapCtx(ctx)),
      },
      {
        id: "ford-circles-tangency",
        tier: "ug",
        icon: "⭕",
        title: "Ford Circles Tangency",
        prompt: "Tap any Ford circle or zoom along [0, 1] to watch Farey neighbors kiss orthogonally!",
        speech: {
          en: "Every reduced fraction carries a tangent Ford circle whose neighbors kiss whenever they are Farey pairs!",
          fr: "Chaque fraction irréductible porte un cercle de Ford tangent à ses voisins de Farey !",
          zh: "每个最简分数上方都有一个福特圆，只有法里相邻分数的两个圆才会正好外切！",
          yue: "每個最簡分數上面都有一個福特圓，只有法里相鄰分數嘅兩個圓先會啱啱好外切！",
        },
        biggerIdea: {
          summary:
            "Place a circle of radius 1/(2q²) tangent to the x-axis at x = p/q. Two Ford circles NEVER overlap: they are tangent if and only if |p₁q₂ − p₂q₁| = 1!",
          formula: "r(p/q) = 1/(2q²)   ·   Tangent ⇔ |p₁q₂ − p₂q₁| = 1",
          note: "Tap any circle to zoom onto it and light up its mint kissing neighbors!",
        },
        mount: (ctx) => mountFordCircles(wrapCtx(ctx)),
      },
      {
        id: "stern-brocot-tree",
        tier: "ms",
        icon: "🌳",
        title: "Stern-Brocot Binary Tree",
        prompt: "Tap Left (L) and Right (R) turns to navigate to any positive rational number in the tree!",
        speech: {
          en: "Take Left and Right mediant turns from 1/1 to locate every positive fraction exactly once!",
          fr: "Prends à gauche ou à droite depuis 1/1 pour atteindre chaque rationnel positif !",
          zh: "从一分之一出发选择左转或右转，在施特恩-布罗科二叉树里精确定位任何正有理数！",
          yue: "由一分之一出發揀左轉或者右轉，喺施特恩-布羅科二叉樹入面精準搵到任何正有理數！",
        },
        biggerIdea: {
          summary:
            "Starting with 0/1 and 1/0, repeatedly taking mediants builds an infinite binary tree containing every positive rational number in lowest terms, with L/R run lengths giving its continued fraction!",
          formula: "Node = (L_p + R_p) / (L_q + R_q)",
          note: "Compare the L/R path string with the continued fraction of the target.",
        },
        mount: (ctx) => mountSternBrocotTree(wrapCtx(ctx)),
      },
      {
        id: "diophantine-hurwitz",
        tier: "ms",
        icon: "📐",
        title: "Diophantine & Hurwitz Bound",
        prompt: "Drag denominator limit Q to watch how tightly rationals hug φ, √2, and π!",
        speech: {
          en: "Slide Q to see why the golden ratio is the hardest irrational number to approximate with fractions!",
          fr: "Fais glisser Q pour découvrir pourquoi le nombre d'or résiste aux fractions !",
          zh: "拖动分母上限 Q，看看为什么黄金分割数是最难用分数逼近的无理数！",
          yue: "拖動分母上限 Q，睇下點解黃金分割數係最難用分數逼近嘅無理數！",
        },
        biggerIdea: {
          summary:
            "Hurwitz's Theorem proves that every irrational α has infinitely many rational approximations satisfying |α − p/q| < 1/(√5 q²). The constant √5 is sharp because of the Golden Ratio φ = [1; 1, 1, …]!",
          formula: "|α − p/q| < 1 / (√5 · q²)",
          note: "Switch between φ − 1, √2 − 1, and π − 3 to compare green dots above the dashed bound.",
        },
        mount: (ctx) => mountDiophantineHurwitz(wrapCtx(ctx)),
      },
      {
        id: "golden-ratio-staircase",
        tier: "ms",
        icon: "🐚",
        title: "Continued Fractions & Golden Ratio φ",
        prompt: "Peel square after square! Watch 1, 2, 3/2, 5/3, 8/5… zigzag closer to the golden ratio φ!",
        speech: {
          en: "Peel off squares step by step and watch Fibonacci ratios zigzag toward the golden ratio!",
          fr: "Détache carré après carré et observe les rapports de Fibonacci converger en zigzag vers φ !",
          zh: "一步步切出正方形，看看斐波那契比值怎样在黄金比例 φ 上下摆动并越来越逼近！",
          yue: "一步步切出正方形，睇下費波那契比值點樣喺黃金比例 φ 上下擺動越嚟越逼近！",
        },
        biggerIdea: {
          summary:
            "Every time you peel a square from a golden rectangle, the leftover strip has the exact same proportions! Its continued fraction [1; 1, 1, …] produces Fibonacci ratios Fₙ₊₁/Fₙ that alternate above and below φ ≈ 1.618034.",
          formula: "φ = [1; 1, 1, …] = (1 + √5)/2 ≈ 1.618034   ·   √2 = [1; 2, 2, …]",
          note: "Switch to Compare φ vs √2 to see why √2 = [1; 2, 2, …] converges faster than φ!",
        },
        mount: (ctx) => mountGoldenRatioStaircase(wrapCtx(ctx)),
      },
      {
        id: "p-adic-ultrametric",
        tier: "phd",
        icon: "🎯",
        title: "p-adic Ultrametric Balls",
        prompt: "Test primes p = 2, 3, 5 to see how divisibility by p^k defines distance in ℚ_p!",
        speech: {
          en: "Two numbers are p-adically close when their difference is divisible by a high power of p!",
          fr: "Deux nombres sont p-adiquement proches quand leur différence est divisible par p à une grande puissance !",
          zh: "两个数之差能被越高的 p 次幂整除，它们在 p 进距离下就越靠近！",
          yue: "兩個數嘅差可以畀越高嘅 p 次方整除，佢哋喺 p 進距離下面就會越近！",
        },
        biggerIdea: {
          summary:
            "Ostrowski's Theorem says every nontrivial norm on ℚ is either the usual absolute value or a p-adic norm |x|_p = p^(−v_p(x)). In this ultrametric world, every point inside a ball is its center and all triangles are isosceles!",
          formula: "|a − b|_p = p^(−v_p(a − b))   ·   |x + y|_p ≤ max(|x|_p, |y|_p)",
          note: "Tap b = a + p³ to drop b straight into the innermost green disk!",
        },
        mount: (ctx) => mountPAdicUltrametric(wrapCtx(ctx)),
      },
      {
        id: "hensel-lifting-qp",
        tier: "phd",
        icon: "🏗️",
        title: "Hensel's Lemma in ℚ_p",
        prompt: "Tap the unique base-p digit at each level to lift a root modulo p, p², p³, and p⁴!",
        speech: {
          en: "Lift a modular root one p-adic digit at a time using Hensel's Lemma, just like Newton's method!",
          fr: "Relève une racine chiffre par chiffre modulo p, p², p³ grâce au lemme de Hensel !",
          zh: "利用亨泽尔引理逐位抬升模 p 幂的根，就像在 p 进数里做牛顿迭代一样！",
          yue: "利用亨澤爾引理逐位抬升模 p 次方嘅根，就好似喺 p 進數入面做牛頓迭代一樣！",
        },
        biggerIdea: {
          summary:
            "Hensel's Lemma is Newton's method inside the complete field ℚ_p: if f(x₀) ≡ 0 (mod p) and f'(x₀) ≢ 0 (mod p), there is a UNIQUE p-adic root lifting x₀ to arbitrary precision mod p^k!",
          formula: "x_{k+1} = x_k − f(x_k)/f'(x_k)  in  ℤ_p",
          note: "In ℚ₅, −1 has a genuine square root i = …43212₅!",
        },
        mount: (ctx) => mountHenselLifting(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "Fractions · Pizza Picnic · Baby Apps";
})();
