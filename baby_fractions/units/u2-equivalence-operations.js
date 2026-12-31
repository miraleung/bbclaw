/* Unit 2 · Arithmetic of Rationals (7–12): 9 chapters including 3 existing anchors. */
(() => {
  const S = window.StemStudio;
  const F = window.FractionsShared;
  const { C, clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, lcm, reduceFrac, panel, makeClickable } = F;

  // 1. 7-12: Number-Line Zoom, Improper/Mixed & Ratios (Existing)
  function mountNumberLineAndRatios(ctx) {
    let mode = "line";
    let den = 4;
    let num = 7;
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
      hitR: 24,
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
            makeClickable(r, () => {
              num = idx + 1;
              ctx.sfx.pop();
              render();
            }, `Set numerator to ${idx + 1}`);
          }
          ctx.shape(
            drawLayer,
            "text",
            { x: bx + barW / 2, y: 78, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" },
            `Whole ${w + 1}`,
          );
        }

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
          ["Improper", impStr, "var(--fr-c-amber)"],
          ["Mixed", mixedStr, "var(--fr-c-green)"],
          ["Decimal", (num / den).toFixed(3)],
        ]);
      } else {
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
          ["Ratio A : B", `${ratioA} : ${ratioB}`, "var(--fr-c-blue)"],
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
        else ratioA = clamp(ratioA - 1, 1, 9);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+ Step", () => {
        if (mode === "line") num = clamp(num + 1, 0, 3 * den);
        else ratioA = clamp(ratioA + 1, 1, 9);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("− Den / B", () => {
        if (mode === "line") { den = clamp(den - 1, 2, 8); num = Math.min(num, 3 * den); }
        else ratioB = clamp(ratioB - 1, 1, 9);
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

  // 2. 7-12: Fraction Grid (+ − × ÷) (Existing)
  function mountFractionOperationsGrid(ctx) {
    let op = "add";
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
          makeClickable(alignCard, () => {
            aligned = true;
            ctx.sfx.win();
            render();
          }, `Align common grid to ${L}ths`);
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
          ["Common Grid", `${L} equal parts`, "var(--fr-c-blue)"],
          ["Result", aligned ? `${resNum}/${L} (${simp})` : "Align first…", "var(--fr-c-green)"],
        ]);
      } else if (op === "mul") {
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
            makeClickable(cell, () => {
              a = col + 1;
              c = row + 1;
              ctx.sfx.chime();
              render();
            }, `Set ${col + 1}/${b} × ${row + 1}/${d}`);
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
          ["Overlap Tiles", `${a * c} / ${b * d}`, "var(--fr-c-green)"],
          ["Simplified", `${(a * c) / gOut}/${(b * d) / gOut}`],
        ]);
      } else {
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
          ["Keep-Change-Flip", `${a}/${b} × ${d}/${c} = ${quoNum}/${quoDen}`, "var(--fr-c-green)"],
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

  // 3. 7-12: Percent, Discount & Tax Bar (Existing)
  function mountPercentDiscountBar(ctx) {
    let mode = "trap";
    let pct = 20;
    let price = 100;

    const svg = ctx.svg("Percent discount and tax 100-unit bar model", "0 0 640 400");
    ctx.stage.append(svg);
    const barLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 70, trackX1 = 570, trackY = 338;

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
        ctx.shape(barLayer, "line", { x1: tx, y1: y, x2: tx, y2: y + h, stroke: "var(--ink)", "stroke-opacity": 0.28, "stroke-width": 1.2 });
      }
      if (units === 100 && w >= 240) {
        for (let u = 1; u < 100; u++) {
          if (u % 10 === 0) continue;
          const ux = x0 + (u / 100) * w;
          ctx.shape(barLayer, "line", { x1: ux, y1: y + h - 5, x2: ux, y2: y + h, stroke: "var(--ink)", "stroke-opacity": 0.18, "stroke-width": 0.8 });
        }
      }
    }

    function render() {
      barLayer.replaceChildren();
      panel(ctx, barLayer);

      const minPct = mode === "whole" ? 10 : 0;
      pct = clamp(pct, minPct, 90);

      if (mode === "trap") {
        const x0 = 54, w100 = 280, h = 42;
        const afterUpPct = 100 + pct;
        const finalPct = ((100 + pct) * (100 - pct)) / 100;
        const upPrice = price * (1 + pct / 100);
        const finalPrice = (price * finalPct) / 100;
        const trapLossPct = (pct * pct) / 100;

        ctx.shape(barLayer, "text", { x: 54, y: 58, "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Sale + Tax Trap on $${price}:  +${pct}% then −${pct}% = ${finalPct.toFixed(1)}% ($${finalPrice.toFixed(2)})`);
        ctx.shape(barLayer, "text", { x: x0, y: 83, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `1) Start: 100% ($${price.toFixed(2)})`);
        ctx.shape(barLayer, "rect", { x: x0, y: 90, width: w100, height: h, rx: 8, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 1.8 });
        drawUnitTicks(x0, 90, w100, h, 100);
        ctx.shape(barLayer, "text", { x: x0 + w100 / 2, y: 116, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--fr-svg-whole-ink)" }, `100% ($${price})`);

        const addW = (pct / 100) * w100;
        ctx.shape(barLayer, "text", { x: x0, y: 153, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `2) Add +${pct}% of $${price} → ${afterUpPct}% ($${upPrice.toFixed(2)})`);
        ctx.shape(barLayer, "rect", { x: x0, y: 160, width: w100, height: h, rx: 8, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 1.5 });
        if (addW > 0) {
          ctx.shape(barLayer, "rect", { x: x0 + w100, y: 160, width: addW, height: h, rx: 8, fill: "var(--fr-svg-tax)", stroke: "var(--fr-svg-tax-stroke)", "stroke-width": 1.8 });
          if (addW >= 44) ctx.shape(barLayer, "text", { x: x0 + w100 + addW / 2, y: 186, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--fr-svg-tax-ink)" }, `+${pct}%`);
          else ctx.shape(barLayer, "text", { x: x0 + w100 + addW + 8, y: 186, "text-anchor": "start", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `+${pct}%`);
        }
        drawUnitTicks(x0, 160, w100, h, 100);

        const finalW = (finalPct / 100) * w100;
        const removedW = ((afterUpPct - finalPct) / 100) * w100;
        ctx.shape(barLayer, "text", { x: x0, y: 223, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `3) Cut −${pct}% of $${upPrice.toFixed(2)} (removes ${((afterUpPct * pct) / 100).toFixed(1)} pts)`);
        ctx.shape(barLayer, "rect", { x: x0, y: 230, width: finalW, height: h, rx: 8, fill: "var(--fr-svg-pay)", stroke: "var(--fr-svg-pay-stroke)", "stroke-width": 1.8 });
        if (removedW > 0) {
          ctx.shape(barLayer, "rect", { x: x0 + finalW, y: 230, width: removedW, height: h, rx: 8, fill: "var(--fr-svg-discount)", stroke: "var(--fr-svg-discount-stroke)", "stroke-width": 1.5, "stroke-dasharray": "4 3" });
        }
        const row3Label = `${finalPct.toFixed(1)}% ($${finalPrice.toFixed(2)})`;
        ctx.shape(barLayer, "text", { x: finalW < 105 ? x0 + finalW + 10 : x0 + finalW / 2, y: 256, "text-anchor": finalW < 105 ? "start" : "middle", "font-size": 13, "font-weight": 800, fill: finalW < 105 ? "var(--fr-svg-discount-ink)" : "var(--fr-svg-pay-ink)" }, row3Label);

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

        ctx.status(pct === 0 ? "Drag 🏷️ right! Watch +x% then −x% shrink below 100%!" : `+${pct}% then −${pct}% leaves ${finalPct.toFixed(1)}% ($${finalPrice.toFixed(2)}) — ${trapLossPct.toFixed(1)}% less!`, pct === 20 ? "good" : "");
        addReadout(ctx, [
          ["Percent x", `${pct}%`, "var(--accent)"],
          [`After +${pct}%`, `$${upPrice.toFixed(2)} (${afterUpPct}%)`],
          [`Then −${pct}%`, `$${finalPrice.toFixed(2)} (${finalPct.toFixed(1)}%)`, "var(--fr-c-amber)"],
          ["Net Change", `${trapLossPct > 0 ? "−" : ""}${trapLossPct.toFixed(1)}%`],
        ]);
      } else if (mode === "discount") {
        const x0 = 60, w100 = 520, h = 68;
        const payPct = 100 - pct;
        const saveAmt = (price * pct) / 100;
        const payAmt = price - saveAmt;
        const payW = (payPct / 100) * w100;
        const discW = w100 - payW;

        ctx.shape(barLayer, "text", { x: 60, y: 66, "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `100-Unit Discount Bar: $${price} with ${pct}% Off`);
        ctx.shape(barLayer, "text", { x: x0, y: 100, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Original Tag = 100 units ($${price.toFixed(2)})`);
        ctx.shape(barLayer, "rect", { x: x0, y: 108, width: w100, height: 48, rx: 10, fill: "var(--fr-svg-bar-empty)", stroke: "var(--line-strong)", "stroke-width": 1.6 });
        drawUnitTicks(x0, 108, w100, 48, 100);
        ctx.shape(barLayer, "text", { x: x0 + w100 / 2, y: 137, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `100% = $${price.toFixed(2)}`);

        ctx.shape(barLayer, "text", { x: x0, y: 186, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Pay ${payPct}% ($${payAmt.toFixed(2)})  +  Discount ${pct}% ($${saveAmt.toFixed(2)})`);
        if (payW > 0) {
          ctx.shape(barLayer, "rect", { x: x0, y: 196, width: payW, height: h, rx: 10, fill: "var(--fr-svg-pay)", stroke: "var(--fr-svg-pay-stroke)", "stroke-width": 2 });
          const payText = `Pay ${payPct}% ($${payAmt.toFixed(2)})`;
          ctx.shape(barLayer, "text", { x: payW < 105 ? x0 + payW + 10 : x0 + payW / 2, y: 235, "text-anchor": payW < 105 ? "start" : "middle", "font-size": payW < 105 ? 13.5 : 15, "font-weight": 800, fill: payW < 105 ? "var(--fr-svg-discount-ink)" : "var(--fr-svg-pay-ink)" }, payText);
        }
        if (discW > 0) {
          ctx.shape(barLayer, "rect", { x: x0 + payW, y: 196, width: discW, height: h, rx: 10, fill: "var(--fr-svg-discount)", stroke: "var(--fr-svg-discount-stroke)", "stroke-width": 2 });
          const discText = `−${pct}% ($${saveAmt.toFixed(2)})`;
          if (discW >= 105) ctx.shape(barLayer, "text", { x: x0 + payW + discW / 2, y: 235, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--fr-svg-discount-ink)" }, discText);
        }
        drawUnitTicks(x0, 196, w100, h, 100);

        ctx.status(`${pct}% off $${price} saves $${saveAmt.toFixed(2)} — you pay ${payPct}% = $${payAmt.toFixed(2)}!`, "good");
        addReadout(ctx, [
          ["Original (100%)", `$${price.toFixed(2)}`],
          [`Save (${pct}%)`, `−$${saveAmt.toFixed(2)}`, "var(--fr-c-amber)"],
          [`Pay (${payPct}%)`, `$${payAmt.toFixed(2)}`, "var(--fr-c-green)"],
        ]);
      } else {
        const x0 = 60, w100 = 520, h = 64;
        const whole = price / (pct / 100);
        const scale = 100 / pct;
        const partW = (pct / 100) * w100;

        ctx.shape(barLayer, "text", { x: 60, y: 66, "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Find the Whole: If ${pct}% is $${price}, then 100% is $${whole.toFixed(2)}!`);
        ctx.shape(barLayer, "text", { x: x0, y: 102, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Known Part (${pct} of 100 units) = $${price.toFixed(2)}`);
        ctx.shape(barLayer, "rect", { x: x0, y: 112, width: partW, height: 52, rx: 10, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 2 });
        ctx.shape(barLayer, "text", { x: partW < 105 ? x0 + partW + 10 : x0 + partW / 2, y: 143, "text-anchor": partW < 105 ? "start" : "middle", "font-size": 14, "font-weight": 800, fill: partW < 105 ? "var(--ink)" : "var(--fr-svg-whole-ink)" }, `${pct}% = $${price}`);

        ctx.shape(barLayer, "text", { x: x0, y: 194, "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Scale up ×(100 ÷ ${pct}) = ${scale.toFixed(2)}× to fill 100%:`);
        ctx.shape(barLayer, "rect", { x: x0, y: 204, width: w100, height: h, rx: 10, fill: "var(--fr-svg-pay)", stroke: "var(--fr-svg-pay-stroke)", "stroke-width": 2 });
        ctx.shape(barLayer, "rect", { x: x0, y: 204, width: partW, height: h, rx: 10, fill: "var(--fr-svg-whole)", stroke: "var(--fr-svg-whole-stroke)", "stroke-width": 2 });
        drawUnitTicks(x0, 204, w100, h, 100);
        const wholeX = w100 - partW >= 180 ? x0 + partW + (w100 - partW) / 2 : x0 + w100 / 2;
        ctx.shape(barLayer, "text", { x: wholeX, y: 242, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Whole 100% = $${whole.toFixed(2)}`);

        ctx.status(`$${price} ÷ (${pct}/100) = $${whole.toFixed(2)}!`, "good");
        addReadout(ctx, [
          [`Part (${pct}%)`, `$${price.toFixed(2)}`, "var(--fr-c-blue)"],
          ["Multiplier", `${scale.toFixed(2)}×`],
          ["Whole (100%)", `$${whole.toFixed(2)}`, "var(--fr-c-green)"],
        ]);
      }

      ctx.shape(barLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      const hx = trackX0 + (pct / 90) * (trackX1 - trackX0);
      ctx.shape(barLayer, "line", { x1: trackX0, y1: trackY, x2: hx, y2: trackY, stroke: "var(--accent)", "stroke-width": 6, "stroke-linecap": "round" });

      for (let t = minPct; t <= 90; t += 10) {
        const tx = trackX0 + (t / 90) * (trackX1 - trackX0);
        const tickG = ctx.shape(barLayer, "g", { class: "fr-clickable" });
        ctx.shape(tickG, "circle", { cx: tx, cy: trackY, r: 14, fill: "transparent" });
        ctx.shape(tickG, "circle", { cx: tx, cy: trackY, r: 4.5, fill: t === pct ? "var(--accent)" : "var(--muted)" });
        ctx.shape(tickG, "text", { x: tx, y: trackY + 24, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--muted)" }, `${t}%`);
        makeClickable(tickG, () => { pct = t; ctx.sfx.pop(); render(); }, `Set ${t}%`);
      }
      moveHandle(pctHandle, hx, trackY);
    }

    ctx.controls.append(
      ctx.chipGroup(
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
      ),
    );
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

  // 4. 7-12: GCD Strip Simplifier (Euclidean strip cutting)
  function mountGcdSimplify(ctx) {
    let num = 12;
    let den = 18;
    let cutSteps = 1;

    const svg = ctx.svg("GCD fraction strip simplifier", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const hNum = ctx.handle(handleLayer, 320, 126, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag numerator length a" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 70) / 500) * 24), 1, 24);
          if (next !== num) {
            num = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });
    const hDen = ctx.handle(handleLayer, 440, 204, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "b",
      attrs: { "aria-label": "Drag denominator length b" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 70) / 500) * 24), 2, 24);
          if (next !== den) {
            den = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      panel(ctx, drawLayer);

      const g = gcd(num, den);
      const simpN = num / g;
      const simpD = den / g;
      const unitW = 500 / 24;

      ctx.shape(drawLayer, "text", { x: 320, y: 64, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Euclid's Greatest Common Tile: gcd(${num}, ${den}) = ${g}`);

      // Top bar a
      for (let i = 0; i < num; i++) {
        const blockIdx = Math.floor(i / g);
        ctx.shape(drawLayer, "rect", {
          x: 70 + i * unitW,
          y: 96,
          width: unitW,
          height: 40,
          fill: blockIdx % 2 === 0 ? "#fde68a" : "#fbbf24",
          stroke: "var(--ink)",
          "stroke-width": 1.2,
        });
      }
      if (g > 1) {
        for (let k = 0; k < simpN; k++) {
          ctx.shape(drawLayer, "rect", {
            x: 70 + k * g * unitW,
            y: 93,
            width: g * unitW,
            height: 46,
            fill: "none",
            stroke: "#0f6e56",
            "stroke-width": 2.6,
            rx: 4,
          });
        }
      }
      ctx.shape(drawLayer, "text", { x: 70, y: 86, "font-size": 13, "font-weight": 800, fill: "var(--fr-c-amber)" }, `Numerator a = ${num} (${simpN} blocks of size ${g})`);

      // Bottom bar b
      for (let i = 0; i < den; i++) {
        const blockIdx = Math.floor(i / g);
        ctx.shape(drawLayer, "rect", {
          x: 70 + i * unitW,
          y: 174,
          width: unitW,
          height: 40,
          fill: blockIdx % 2 === 0 ? "#bae6fd" : "#7dd3fc",
          stroke: "var(--ink)",
          "stroke-width": 1.2,
        });
      }
      if (g > 1) {
        for (let k = 0; k < simpD; k++) {
          ctx.shape(drawLayer, "rect", {
            x: 70 + k * g * unitW,
            y: 171,
            width: g * unitW,
            height: 46,
            fill: "none",
            stroke: "#0f6e56",
            "stroke-width": 2.6,
            rx: 4,
          });
        }
      }
      ctx.shape(drawLayer, "text", { x: 70, y: 164, "font-size": 13, "font-weight": 800, fill: "var(--fr-c-blue)" }, `Denominator b = ${den} (${simpD} blocks of size ${g})`);

      moveHandle(hNum, 70 + num * unitW, 116);
      moveHandle(hDen, 70 + den * unitW, 194);

      // Simplified preview box
      ctx.shape(drawLayer, "rect", { x: 90, y: 248, width: 460, height: 96, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "text", { x: 320, y: 288, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: "var(--accent)" }, `${num}/${den}  =  (${simpN}×${g}) / (${simpD}×${g})  =  ${simpN}/${simpD}`);
      ctx.shape(drawLayer, "text", { x: 320, y: 322, "text-anchor": "middle", "font-size": 13.5, "font-weight": 700, fill: "var(--muted)" }, g === 1 ? "Already in lowest terms (coprime!)" : `Green frames group ${g} unit tiles into 1 super-tile!`);

      ctx.status(g > 1 ? `🌟 Super-tile size gcd(${num},${den}) = ${g} reduces ${num}/${den} to ${simpN}/${simpD}!` : `${num} and ${den} share no factor > 1 — already reduced!`, g > 1 ? "good" : "");
      addReadout(ctx, [
        ["Original", `${num}/${den}`, "var(--fr-c-amber)"],
        ["gcd(a, b)", String(g), "var(--fr-c-green)"],
        ["Lowest Terms", `${simpN}/${simpD}`, "var(--fr-c-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("12 / 18", () => { num = 12; den = 18; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("16 / 24", () => { num = 16; den = 24; ctx.sfx.chime(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("15 / 20", () => { num = 15; den = 20; ctx.sfx.chime(); render(); }, { className: "fr-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− a", () => { num = clamp(num - 1, 1, 24); ctx.sfx.pop(); render(); }),
      ctx.btn("+ a", () => { num = clamp(num + 1, 1, 24); ctx.sfx.pop(); render(); }),
      ctx.btn("− b", () => { den = clamp(den - 1, 2, 24); ctx.sfx.pop(); render(); }),
      ctx.btn("+ b", () => { den = clamp(den + 1, 2, 24); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5. 7-12: Common-Denominator Clock Dials (LCM)
  function mountCommonDenomGears(ctx) {
    let b = 4;
    let d = 6;
    let a = 1;
    let c = 1;
    let unified = true;

    const svg = ctx.svg("Common denominator clock dials", "0 0 640 400");
    ctx.stage.append(svg);
    const dialLayer = ctx.shape(svg, "g", {});

    function drawClock(cx, cy, r, parts, shaded, subParts, color, title) {
      ctx.shape(dialLayer, "circle", { cx, cy, r, fill: "var(--fr-svg-card)", stroke: "var(--ink)", "stroke-width": 2.2 });
      const total = parts * subParts;
      const fillTotal = shaded * subParts;
      for (let i = 0; i < total; i++) {
        const a0 = (i * 2 * Math.PI) / total - Math.PI / 2;
        const a1 = ((i + 1) * 2 * Math.PI) / total - Math.PI / 2;
        const active = i < fillTotal;
        const sec = ctx.shape(dialLayer, "path", {
          d: `M${cx} ${cy} L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z`,
          fill: active ? color : "transparent",
          "fill-opacity": active ? 0.72 : 1,
          stroke: "var(--line-strong)",
          "stroke-width": 1,
          class: "fr-clickable",
        });
        makeClickable(sec, () => {
          const pickedOrig = clamp(Math.floor(i / subParts) + 1, 1, parts);
          if (title === "Left") a = pickedOrig;
          else c = pickedOrig;
          ctx.sfx.pop();
          render();
        }, `${title} sector ${i + 1}`);
      }
      for (let i = 0; i < parts; i++) {
        const ang = (i * 2 * Math.PI) / parts - Math.PI / 2;
        ctx.shape(dialLayer, "line", { x1: cx, y1: cy, x2: cx + r * Math.cos(ang), y2: cy + r * Math.sin(ang), stroke: "var(--ink)", "stroke-width": 2.4 });
      }
      ctx.shape(dialLayer, "text", { x: cx, y: cy + r + 26, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `${shaded}/${parts} = ${fillTotal}/${total}`);
    }

    function render() {
      dialLayer.replaceChildren();
      panel(ctx, dialLayer);

      const L = lcm(b, d);
      const mA = unified ? L / b : 1;
      const mB = unified ? L / d : 1;
      const na = a * (L / b);
      const nc = c * (L / d);

      ctx.shape(dialLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Sync Both Dials to lcm(${b}, ${d}) = ${L} Ticks!`);

      drawClock(184, 184, 92, b, a, mA, "#fbbf24", "Left");
      drawClock(456, 184, 92, d, c, mB, "#38bdf8", "Right");

      ctx.shape(dialLayer, "text", { x: 320, y: 192, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: "var(--accent)" }, "+");
      ctx.shape(
        dialLayer,
        "text",
        { x: 320, y: 344, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--accent)" },
        `${na}/${L} + ${nc}/${L} = ${na + nc}/${L}`,
      );

      ctx.status(`Both dials divide cleanly into ${L} ticks: ${na}/${L} + ${nc}/${L} = ${na + nc}/${L}!`, "good");
      addReadout(ctx, [
        ["Denominators", `${b} and ${d}`],
        ["lcm(b, d)", String(L), "var(--fr-c-green)"],
        ["Sum", `${na + nc}/${L}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle Sync Ticks", () => { unified = !unified; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("− Left Den", () => { b = clamp(b - 1, 2, 8); a = Math.min(a, b); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Left Den", () => { b = clamp(b + 1, 2, 8); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Right Den", () => { d = clamp(d - 1, 2, 8); c = Math.min(c, d); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Right Den", () => { d = clamp(d + 1, 2, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("3rds & 4ths", () => { b = 3; d = 4; a = 1; c = 1; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
    ]);

    render();
  }

  // 6. 7-12: 10x10 Decimal-Percent-Fraction Grid
  function mountDecimalPercentGrid(ctx) {
    let hundredths = 35;

    const svg = ctx.svg("10 by 10 decimal percent fraction grid", "0 0 640 400");
    ctx.stage.append(svg);
    const gridLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 60, gy0 = 60, size = 260, cell = size / 10;
    const dragHandle = ctx.handle(handleLayer, gx0 + size, gy0 + 130, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "％",
      pulse: true,
      attrs: { "aria-label": "Drag hundredths count on grid" },
      onDrag: {
        onMove: (px, py) => {
          const col = clamp(Math.floor((px - gx0) / cell), 0, 9);
          const row = clamp(Math.floor((py - gy0) / cell), 0, 9);
          const next = clamp(row * 10 + col + 1, 1, 100);
          if (next !== hundredths) {
            hundredths = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      panel(ctx, gridLayer);

      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const idx = r * 10 + c + 1;
          const active = idx <= hundredths;
          const cellRect = ctx.shape(gridLayer, "rect", {
            x: gx0 + c * cell,
            y: gy0 + r * cell,
            width: cell,
            height: cell,
            fill: active ? "#34d399" : "var(--surface)",
            stroke: "var(--line-strong)",
            "stroke-width": 1,
            class: "fr-clickable",
          });
          makeClickable(cellRect, () => {
            hundredths = idx;
            ctx.sfx.pop();
            render();
          }, `Set ${idx} hundredths`);
        }
      }
      ctx.shape(gridLayer, "rect", { x: gx0, y: gy0, width: size, height: size, fill: "none", stroke: "var(--ink)", "stroke-width": 2.4 });

      const lastIdx = hundredths - 1;
      const lr = Math.floor(lastIdx / 10);
      const lc = lastIdx % 10;
      moveHandle(dragHandle, gx0 + (lc + 0.5) * cell, gy0 + (lr + 0.5) * cell);

      const simp = reduceFrac(hundredths, 100);
      ctx.shape(gridLayer, "rect", { x: 356, y: 60, width: 230, height: 260, rx: 18, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(gridLayer, "text", { x: 471, y: 102, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--muted)" }, "Three Languages, One Share");
      ctx.shape(gridLayer, "text", { x: 471, y: 152, "text-anchor": "middle", "font-size": 28, "font-weight": 800, fill: "var(--fr-c-green)" }, `${simp.p}/${simp.q}`);
      ctx.shape(gridLayer, "text", { x: 471, y: 176, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `(= ${hundredths}/100)`);
      ctx.shape(gridLayer, "text", { x: 471, y: 226, "text-anchor": "middle", "font-size": 28, "font-weight": 800, fill: "var(--fr-c-blue)" }, (hundredths / 100).toFixed(2));
      ctx.shape(gridLayer, "text", { x: 471, y: 282, "text-anchor": "middle", "font-size": 28, "font-weight": 800, fill: "var(--fr-c-amber)" }, `${hundredths}%`);

      ctx.shape(gridLayer, "text", { x: 320, y: 354, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Tap any tile or drag ％ across the 100-square grid!`);

      ctx.status(`${hundredths} of 100 squares = ${simp.p}/${simp.q} = ${(hundredths / 100).toFixed(2)} = ${hundredths}%`, "good");
      addReadout(ctx, [
        ["Fraction", `${simp.p}/${simp.q}`, "var(--fr-c-green)"],
        ["Decimal", (hundredths / 100).toFixed(2), "var(--fr-c-blue)"],
        ["Percent", `${hundredths}%`, "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("¼ (25%)", () => { hundredths = 25; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("½ (50%)", () => { hundredths = 50; ctx.sfx.chime(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("¾ (75%)", () => { hundredths = 75; ctx.sfx.chime(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("⅗ (60%)", () => { hundredths = 60; ctx.sfx.chime(); render(); }, { className: "fr-btn-violet" }),
    ]);

    render();
  }

  // 7. 7-12: Repeating Decimal Loops (1/d remainder cycle)
  function mountRepeatingDecimals(ctx) {
    let d = 7;
    let steps = 6;

    const svg = ctx.svg("Repeating decimal remainder cycle", "0 0 640 400");
    ctx.stage.append(svg);
    const cycleLayer = ctx.shape(svg, "g", {});

    function computeSteps(den, count) {
      let rem = 1;
      const digits = [];
      const rems = [rem];
      const seen = new Map([[rem, 0]]);
      let cycleStart = -1;
      for (let i = 0; i < count; i++) {
        rem *= 10;
        const q = Math.floor(rem / den);
        rem = rem % den;
        digits.push(q);
        if (rem === 0) {
          rems.push(0);
          break;
        }
        if (seen.has(rem) && cycleStart < 0) {
          cycleStart = seen.get(rem);
        }
        seen.set(rem, i + 1);
        rems.push(rem);
      }
      return { digits, rems, cycleStart };
    }

    function render() {
      cycleLayer.replaceChildren();
      panel(ctx, cycleLayer);

      const { digits, rems, cycleStart } = computeSteps(d, steps);
      const decStr = "0." + digits.join("");

      ctx.shape(cycleLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--ink)" }, `1 ÷ ${d}  =  ${decStr}${rems[rems.length - 1] === 0 ? " (terminates!)" : "…"}`);

      // Draw remainder ring
      const cx = 204, cy = 206, R = 98;
      for (let r = 0; r < d; r++) {
        const ang = (r * 2 * Math.PI) / d - Math.PI / 2;
        const nx = cx + R * Math.cos(ang);
        const ny = cy + R * Math.sin(ang);
        const visited = rems.includes(r);
        ctx.shape(cycleLayer, "circle", {
          cx: nx,
          cy: ny,
          r: 17,
          fill: r === 0 ? "#a7f3d0" : visited ? "#fde68a" : "var(--surface)",
          stroke: visited ? "#d97706" : "var(--line-strong)",
          "stroke-width": visited ? 2.4 : 1.4,
        });
        ctx.shape(cycleLayer, "text", { x: nx, y: ny + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a" }, String(r));
      }

      // Draw arrows between consecutive remainders
      for (let i = 0; i < rems.length - 1; i++) {
        const rA = rems[i], rB = rems[i + 1];
        const a0 = (rA * 2 * Math.PI) / d - Math.PI / 2;
        const a1 = (rB * 2 * Math.PI) / d - Math.PI / 2;
        ctx.shape(cycleLayer, "line", {
          x1: cx + (R - 20) * Math.cos(a0),
          y1: cy + (R - 20) * Math.sin(a0),
          x2: cx + (R - 20) * Math.cos(a1),
          y2: cy + (R - 20) * Math.sin(a1),
          stroke: "#0284c7",
          "stroke-width": 2.4,
        });
      }

      // Right step table
      ctx.shape(cycleLayer, "rect", { x: 344, y: 82, width: 242, height: 246, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(cycleLayer, "text", { x: 465, y: 108, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, "Long-Division Steps");
      const showN = Math.min(digits.length, 7);
      for (let i = 0; i < showN; i++) {
        ctx.shape(
          cycleLayer,
          "text",
          { x: 364, y: 136 + i * 26, "font-size": 13, "font-weight": 700, fill: "var(--ink)" },
          `${rems[i] * 10} ÷ ${d} = ${digits[i]}  (rem ${rems[i + 1]})`,
        );
      }

      const period = cycleStart >= 0 ? rems.length - 1 - cycleStart : 0;
      ctx.status(
        rems[rems.length - 1] === 0
          ? `1/${d} = ${decStr} terminates because ${d} divides a power of 10!`
          : period > 0
            ? `🌟 Remainder repeated! Cycle length of 1/${d} is ${period}.`
            : `Step further to watch remainders loop (only ${d - 1} non-zero remainders exist!).`,
        period > 0 || rems[rems.length - 1] === 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Fraction", `1/${d}`],
        ["Decimal", decStr + (rems[rems.length - 1] === 0 ? "" : "…"), "var(--fr-c-blue)"],
        ["Cycle Length", rems[rems.length - 1] === 0 ? "0 (Exact)" : period ? String(period) : "Stepping…", "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1/3", () => { d = 3; steps = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("1/4", () => { d = 4; steps = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("1/6", () => { d = 6; steps = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("1/7", () => { d = 7; steps = 7; ctx.sfx.pop(); render(); }, { className: "fr-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Step", () => { steps = clamp(steps - 1, 1, 10); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Next Digit", () => { steps = clamp(steps + 1, 1, 10); ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8. 7-12: Unit Rate & Double Number Line
  function mountUnitRateBars(ctx) {
    let miles = 12;
    let hours = 3;

    const svg = ctx.svg("Unit rate double number line", "0 0 640 400");
    ctx.stage.append(svg);
    const lineLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 76, x1 = 564;
    const hMiles = ctx.handle(handleLayer, 320, 142, {
      color: "#c2410c",
      r: 13,
      hitR: 24,
      label: "🚲",
      pulse: true,
      attrs: { "aria-label": "Drag distance in miles" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - x0) / (x1 - x0)) * 24), 1, 24);
          if (next !== miles) {
            miles = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });
    const hHours = ctx.handle(handleLayer, 320, 236, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "⏱️",
      attrs: { "aria-label": "Drag time in hours" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - x0) / (x1 - x0)) * 8), 1, 8);
          if (next !== hours) {
            hours = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      lineLayer.replaceChildren();
      panel(ctx, lineLayer);

      const unitRate = miles / hours;
      const simp = reduceFrac(miles, hours);

      ctx.shape(lineLayer, "text", { x: 320, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Bike Trip: ${miles} miles in ${hours} hour${hours > 1 ? "s" : ""} → ${unitRate.toFixed(2)} mph`);

      // Top Miles line
      ctx.shape(lineLayer, "text", { x: x0, y: 112, "font-size": 13, "font-weight": 800, fill: "var(--fr-c-amber)" }, "Miles (0 to 24)");
      ctx.shape(lineLayer, "line", { x1: x0, y1: 142, x2: x1, y2: 142, stroke: "var(--ink)", "stroke-width": 2.6 });
      const mx = x0 + (miles / 24) * (x1 - x0);
      ctx.shape(lineLayer, "line", { x1: x0, y1: 142, x2: mx, y2: 142, stroke: "#c2410c", "stroke-width": 6 });
      moveHandle(hMiles, mx, 142);

      // Bottom Hours line
      ctx.shape(lineLayer, "text", { x: x0, y: 208, "font-size": 13, "font-weight": 800, fill: "var(--fr-c-blue)" }, "Hours (0 to 8)");
      ctx.shape(lineLayer, "line", { x1: x0, y1: 236, x2: x1, y2: 236, stroke: "var(--ink)", "stroke-width": 2.6 });
      const hx = x0 + (hours / 8) * (x1 - x0);
      ctx.shape(lineLayer, "line", { x1: x0, y1: 236, x2: hx, y2: 236, stroke: "#0284c7", "stroke-width": 6 });
      moveHandle(hHours, hx, 236);

      // Unit-rate 1-hour slice bar at bottom
      ctx.shape(lineLayer, "rect", { x: 54, y: 280, width: 532, height: 66, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(lineLayer, "text", { x: 320, y: 310, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--fr-c-green)" }, `Unit Rate (1 hr) = ${miles}/${hours} = ${simp.p}/${simp.q} = ${unitRate.toFixed(2)} mph`);
      ctx.shape(lineLayer, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `In 2 hours: ${(unitRate * 2).toFixed(1)} mi  ·  In ½ hour: ${(unitRate * 0.5).toFixed(1)} mi`);

      ctx.status(`Unit rate = ${miles} ÷ ${hours} = ${unitRate.toFixed(2)} miles per 1 hour!`, Number.isInteger(unitRate) ? "good" : "");
      addReadout(ctx, [
        ["Distance", `${miles} mi`, "var(--fr-c-amber)"],
        ["Time", `${hours} hr`, "var(--fr-c-blue)"],
        ["Unit Rate", `${unitRate.toFixed(2)} mph (${simp.p}/${simp.q})`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Miles", () => { miles = clamp(miles - 1, 1, 24); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Miles", () => { miles = clamp(miles + 1, 1, 24); ctx.sfx.pop(); render(); }),
      ctx.btn("− Hr", () => { hours = clamp(hours - 1, 1, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Hr", () => { hours = clamp(hours + 1, 1, 8); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 9. 7-12: Cross-Multiply Seesaw Comparison
  function mountCrossMultiplyBalance(ctx) {
    let a = 3, b = 5;
    let c = 4, d = 7;

    const svg = ctx.svg("Cross multiply fraction seesaw balance", "0 0 640 400");
    ctx.stage.append(svg);
    const balLayer = ctx.shape(svg, "g", {});

    function render() {
      balLayer.replaceChildren();
      panel(ctx, balLayer);

      const ad = a * d;
      const bc = b * c;
      const cmp = ad > bc ? ">" : ad < bc ? "<" : "=";
      const tilt = clamp((bc - ad) * 1.4, -18, 18); // positive = right heavier

      ctx.shape(balLayer, "text", { x: 320, y: 64, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--ink)" }, `${a}/${b}  ${cmp}  ${c}/${d}   because   ${a}×${d} = ${ad}  ${cmp}  ${b}×${c} = ${bc}`);

      // Fulcrum triangle
      ctx.shape(balLayer, "polygon", { points: "320,236 286,310 354,310", fill: "#d97706", stroke: "#78350f", "stroke-width": 2 });

      // Tilted beam
      const rad = (tilt * Math.PI) / 180;
      const dx = 185 * Math.cos(rad);
      const dy = 185 * Math.sin(rad);
      const lx = 320 - dx, ly = 236 - dy;
      const rx = 320 + dx, ry = 236 + dy;

      ctx.shape(balLayer, "line", { x1: lx, y1: ly, x2: rx, y2: ry, stroke: "var(--ink)", "stroke-width": 7, "stroke-linecap": "round" });

      // Left pan
      ctx.shape(balLayer, "rect", { x: lx - 56, y: ly - 74, width: 112, height: 64, rx: 14, fill: "#fde68a", stroke: "#b45309", "stroke-width": 2 });
      ctx.shape(balLayer, "text", { x: lx, y: ly - 44, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#78350f" }, `${a}/${b}`);
      ctx.shape(balLayer, "text", { x: lx, y: ly - 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#92400e" }, `${ad}/${b * d}`);

      // Right pan
      ctx.shape(balLayer, "rect", { x: rx - 56, y: ry - 74, width: 112, height: 64, rx: 14, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2 });
      ctx.shape(balLayer, "text", { x: rx, y: ry - 44, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#0c4a6e" }, `${c}/${d}`);
      ctx.shape(balLayer, "text", { x: rx, y: ry - 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0c4a6e" }, `${bc}/${b * d}`);

      ctx.shape(balLayer, "text", { x: 320, y: 348, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: ad === bc ? "var(--accent)" : "var(--muted)" }, ad === bc ? "🌟 Balanced! Both fractions are equivalent!" : `Heavier side sinks: ${Math.max(ad, bc)}/${b * d} > ${Math.min(ad, bc)}/${b * d}`);

      ctx.status(`Cross-products: ${a}×${d} = ${ad} vs ${b}×${c} = ${bc} → ${a}/${b} ${cmp} ${c}/${d}`, ad === bc ? "good" : "");
      addReadout(ctx, [
        ["Left (a/b)", `${a}/${b} = ${ad}/${b * d}`, "var(--fr-c-amber)"],
        ["Right (c/d)", `${c}/${d} = ${bc}/${b * d}`, "var(--fr-c-blue)"],
        ["Compare", `${a}/${b} ${cmp} ${c}/${d}`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− a", () => { a = clamp(a - 1, 1, b); ctx.sfx.pop(); render(); }),
      ctx.btn("+ a", () => { a = clamp(a + 1, 1, b); ctx.sfx.pop(); render(); }),
      ctx.btn("− b", () => { b = clamp(b - 1, 2, 10); a = Math.min(a, b); ctx.sfx.pop(); render(); }),
      ctx.btn("+ b", () => { b = clamp(b + 1, 2, 10); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− c", () => { c = clamp(c - 1, 1, d); ctx.sfx.pop(); render(); }),
      ctx.btn("+ c", () => { c = clamp(c + 1, 1, d); ctx.sfx.pop(); render(); }),
      ctx.btn("− d", () => { d = clamp(d - 1, 2, 10); c = Math.min(c, d); ctx.sfx.pop(); render(); }),
      ctx.btn("+ d", () => { d = clamp(d + 1, 2, 10); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  S.registerUnit("fractions", "u2-equivalence-operations", [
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
        summary: "Fractions don't stop at 1! When the numerator is bigger than the denominator, you fill whole bars plus a leftover fraction. Ratios compare part A to part B out of 100%.",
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
        summary: "You can only add or subtract slices that are the same size — that's why we align to lcm(b, d). Multiplying a/b × c/d overlaps an a/b strip with a c/d strip inside a 1×1 square!",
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
        summary: "Percents always multiply the CURRENT amount, not yesterday's price! When a $100 coat rises by 20% to $120 and then goes 20% off, you take 20% off the bigger $120 bar — losing $24 and landing at $96 (96%).",
        formula: "(1 + r)(1 − r) = 1 − r²   ·   Whole = Part / (p / 100)",
        note: "Switch to Find Whole from Part and drag 🏷️ to see how scaling reverses a percentage!",
      },
      mount: (ctx) => mountPercentDiscountBar(wrapCtx(ctx)),
    },
    {
      id: "gcd-simplify-machine",
      tier: "7-12",
      icon: "✂️",
      title: "GCD Strip Simplifier",
      prompt: "Drag a and b to watch Euclid's super-tile of size gcd(a, b) reduce a/b to lowest terms!",
      speech: {
        en: "Drag numerator and denominator bars to group tiles by their greatest common divisor!",
        fr: "Glisse les barres pour grouper les carreaux selon leur plus grand diviseur commun !",
        zh: "拖动分子与分母长条，用最大公约数方块把分数约成最简分数！",
        yue: "拖動分子同分母長條，用最大公約數方格將分數約簡成最簡分數！",
      },
      biggerIdea: {
        summary: "Simplifying a fraction means gluing tiny 1-unit tiles into the largest possible matching super-tile of width g = gcd(a, b).",
        formula: "a / b = (a ÷ g) / (b ÷ g)   where   g = gcd(a, b)",
        note: "When gcd(a, b) = 1, the fraction is already in lowest terms.",
      },
      mount: (ctx) => mountGcdSimplify(wrapCtx(ctx)),
    },
    {
      id: "common-denom-gears",
      tier: "7-12",
      icon: "🕰️",
      title: "Common-Denominator Dials",
      prompt: "Spin both fraction clocks and align their ticks to lcm(b, d) so slices match!",
      speech: {
        en: "Align both fraction clocks to the least common multiple so their slices have the exact same size!",
        fr: "Aligne les deux cadrans sur le plus petit commun multiple pour obtenir des parts identiques !",
        zh: "把两个分数表盘的刻度同步到最小公倍数，让每一格的角度完全一样！",
        yue: "將兩個分數錶盤嘅刻度同步去最小公倍數，等每一格嘅角度完全一樣！",
      },
      biggerIdea: {
        summary: "Clock dials make common denominators crystal clear: a 4-hour dial and a 6-hour dial both align cleanly on a 12-tick face because lcm(4, 6) = 12.",
        formula: "lcm(b, d) = (b × d) / gcd(b, d)",
        note: "Tap slices directly on either dial to change the numerators.",
      },
      mount: (ctx) => mountCommonDenomGears(wrapCtx(ctx)),
    },
    {
      id: "decimal-percent-bridge",
      tier: "7-12",
      icon: "🟩",
      title: "10×10 Decimal-Percent Grid",
      prompt: "Drag ％ across the 100-square grid to see fraction, decimal, and percent change together!",
      speech: {
        en: "Drag across the hundred-square grid to convert fractions, decimals, and percents at once!",
        fr: "Glisse sur la grille de cent carreaux pour relier fractions, décimaux et pourcentages !",
        zh: "在十乘十的百格图上拖动，同时看懂分数、小数和百分数的转换！",
        yue: "喺十乘十嘅百格圖上面拖動，同時睇明分數、小數同百分數點樣互換！",
      },
      biggerIdea: {
        summary: "Percent literally means 'per hundred'. Any fraction p/100 is both the decimal 0.01p and p%.",
        formula: "p / 100 = 0.01·p = p%",
        note: "Notice 25/100 simplifies to 1/4 = 0.25 = 25%.",
      },
      mount: (ctx) => mountDecimalPercentGrid(wrapCtx(ctx)),
    },
    {
      id: "repeating-decimals-cycle",
      tier: "7-12",
      icon: "🔁",
      title: "Repeating Decimal Loops",
      prompt: "Step through long division of 1/d and watch remainders loop around the remainder ring!",
      speech: {
        en: "Watch remainders dance around a clock ring to see why every fraction either terminates or repeats!",
        fr: "Observe les restes tourner en rond pour comprendre pourquoi toute fraction finit par se répéter !",
        zh: "观察余数在圆环上的跳动轨迹，明白为什么任何分数的小数不是有限就是循环！",
        yue: "睇下餘數點樣喺圓環上面跳動，明白點解任何分數嘅小數唔係有限就係循環！",
      },
      biggerIdea: {
        summary: "When dividing 1 by d, only d−1 non-zero remainders can appear. By the Pigeonhole Principle, within d steps a remainder must either hit 0 or repeat!",
        formula: "Period(1/d) ≤ d − 1",
        note: "1/7 achieves the maximum possible period of 6 digits: 0.142857…",
      },
      mount: (ctx) => mountRepeatingDecimals(wrapCtx(ctx)),
    },
    {
      id: "unit-rate-speed-bars",
      tier: "7-12",
      icon: "🚲",
      title: "Unit Rate & Speed Bars",
      prompt: "Drag 🚲 miles and ⏱️ hours on the double number line to compute speed per 1 hour!",
      speech: {
        en: "Slide miles and hours along the double number line to find the exact unit rate per hour!",
        fr: "Fais glisser kilomètres et heures sur la double droite pour trouver le taux unitaire !",
        zh: "拖动双数轴上的路程和时间滑块，算出每一小时的单位速率！",
        yue: "拖動雙數線上面嘅路程同時間滑塊，計出每一個鐘頭嘅單位速率！",
      },
      biggerIdea: {
        summary: "A unit rate shrinks a ratio d : t down to a single unit of time (1 hour) by dividing both quantities by t.",
        formula: "d miles / t hours = (d / t) miles per 1 hour",
        note: "Proportional pairs keep the exact same unit rate ratio.",
      },
      mount: (ctx) => mountUnitRateBars(wrapCtx(ctx)),
    },
    {
      id: "cross-multiply-balance",
      tier: "7-12",
      icon: "⚖️",
      title: "Cross-Multiply Seesaw",
      prompt: "Compare a/b and c/d on the seesaw — watch cross-products ad and bc tip the beam!",
      speech: {
        en: "Put two fractions on the seesaw and watch cross-multiplication show which side is heavier!",
        fr: "Pose deux fractions sur la balançoire et compare leurs produits en croix !",
        zh: "把两个分数放上跷跷板，看看交叉相乘怎么一下子比出谁大谁小！",
        yue: "將兩個分數放上搖搖板，睇下交叉相乘點樣即刻比出邊個大啲！",
      },
      biggerIdea: {
        summary: "Multiplying both fractions by the positive common denominator bd turns a/b < c/d into the integer check ad < bc!",
        formula: "a/b < c/d   ⇔   a·d < b·c   (for b, d > 0)",
        note: "Try finding pairs that balance the seesaw perfectly (=).",
      },
      mount: (ctx) => mountCrossMultiplyBalance(wrapCtx(ctx)),
    },
  ]);
})();
