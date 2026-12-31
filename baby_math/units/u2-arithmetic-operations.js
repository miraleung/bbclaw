/* Unit 2 (Ages 7–12): Whole-Number Arithmetic, Place Value, Negatives & Arrays (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMathKit;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, isPrime } = K;

  // 2.1 (Preserved): Number Line & Negative Jumps
  function mountNumberLineJumps(ctx) {
    let startA = 3;
    let jumpB = -5;
    let skipCount = 1;
    let skipGroup = null;

    const svg = ctx.svg("Number line and negative jumps", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const xMin = 44;
    const xMax = 596;
    const lineY = 248;
    const valToX = (v) => xMin + ((v + 10) / 30) * (xMax - xMin);
    const xToVal = (px) => clamp(Math.round(((px - xMin) / (xMax - xMin)) * 30 - 10), -10, 20);

    const handleA = ctx.handle(handleLayer, valToX(startA), lineY, {
      color: "#0284c7",
      r: 14,
      hitR: 24,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag start frog A" },
      onDrag: {
        onMove: (px) => {
          const nextA = xToVal(px);
          if (nextA !== startA) {
            startA = nextA;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const handleB = ctx.handle(handleLayer, valToX(clamp(startA + jumpB, -10, 20)), 142, {
      color: "#ea580c",
      r: 14,
      hitR: 24,
      label: "B",
      attrs: { "aria-label": "Drag jump target B" },
      onDrag: {
        onMove: (px) => {
          const targetEnd = xToVal(px);
          const nextB = clamp(targetEnd - startA, -15, 15);
          if (nextB !== jumpB || skipCount !== 1) {
            jumpB = nextB;
            skipCount = 1;
            skipGroup?.setValue("1");
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const totalJump = jumpB * skipCount;
      const land = startA + totalJump;
      const clampedLand = clamp(land, -10, 20);

      ctx.shape(layer, "rect", {
        x: 34,
        y: 18,
        width: 572,
        height: 64,
        rx: 16,
        fill: "var(--m-svg-panel)",
        stroke: "var(--m-svg-line)",
        "stroke-width": 1.6,
      });
      const opStr =
        skipCount === 1
          ? `${startA} + (${jumpB}) = ${land}`
          : `${startA} + ${skipCount}×(${jumpB}) = ${land}`;
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 58, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-svg-ink)" },
        opStr,
      );

      ctx.shape(layer, "rect", {
        x: xMin - 20,
        y: 196,
        width: valToX(0) - (xMin - 20),
        height: 98,
        rx: 12,
        fill: "var(--m-red-soft)",
        opacity: 0.42,
      });
      ctx.shape(layer, "text", { x: xMin + 10, y: 215, "font-size": 11.5, "font-weight": 800, fill: "var(--m-red-ink)" }, "Negative (< 0)");

      ctx.shape(layer, "line", {
        x1: valToX(0),
        y1: 190,
        x2: valToX(0),
        y2: 292,
        stroke: "var(--m-red)",
        "stroke-width": 2,
        "stroke-dasharray": "4 4",
      });

      ctx.shape(layer, "line", { x1: xMin, y1: lineY, x2: xMax, y2: lineY, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
      for (let v = -10; v <= 20; v++) {
        const tx = valToX(v);
        const major = v % 5 === 0;
        ctx.shape(layer, "line", {
          x1: tx,
          y1: lineY - (major ? 10 : 5),
          x2: tx,
          y2: lineY + (major ? 10 : 5),
          stroke: v === 0 ? "var(--m-red)" : "var(--m-svg-axis)",
          "stroke-width": major ? 2.2 : 1.2,
        });
        if (major || v === startA || v === clampedLand) {
          ctx.shape(
            layer,
            "text",
            {
              x: tx,
              y: lineY + 26,
              "text-anchor": "middle",
              "font-size": major ? 12.5 : 11,
              "font-weight": major ? 800 : 700,
              fill: v < 0 ? "var(--m-red-ink)" : "var(--m-svg-ink)",
            },
            String(v),
          );
        }
      }

      let cur = startA;
      for (let s = 0; s < skipCount; s++) {
        const nxt = clamp(cur + jumpB, -10, 20);
        if (cur !== nxt) {
          const x1 = valToX(cur);
          const x2 = valToX(nxt);
          const arcTop = Math.max(98, lineY - Math.min(115, 28 + Math.abs(x2 - x1) * 0.45));
          const stroke = jumpB >= 0 ? "var(--m-green)" : "var(--m-orange)";
          const ink = jumpB >= 0 ? "var(--m-green-ink)" : "var(--m-orange-ink)";
          ctx.shape(layer, "path", {
            d: `M${x1} ${lineY} Q${(x1 + x2) / 2} ${arcTop} ${x2} ${lineY}`,
            fill: "none",
            stroke,
            "stroke-width": 3.5,
          });
          ctx.shape(
            layer,
            "text",
            {
              x: (x1 + x2) / 2,
              y: (lineY + arcTop) / 2 - 4,
              "text-anchor": "middle",
              "font-size": 12.5,
              "font-weight": 900,
              fill: ink,
            },
            (jumpB >= 0 ? "+" : "") + jumpB,
          );
        }
        cur = nxt;
      }

      const landX = valToX(clampedLand);
      ctx.shape(layer, "circle", {
        cx: landX,
        cy: lineY,
        r: 7,
        fill: land >= 0 ? "var(--m-green)" : "var(--m-orange)",
        stroke: "var(--m-svg-card)",
        "stroke-width": 2,
      });
      ctx.shape(
        layer,
        "text",
        {
          x: clamp(landX, 72, 568),
          y: lineY + 66,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: land >= 0 ? "var(--m-green-ink)" : "var(--m-orange-ink)",
        },
        land !== clampedLand ? `Off chart (${land})` : `Land: ${land}`,
      );

      moveHandle(handleA, valToX(startA), lineY);
      moveHandle(handleB, valToX(clamp(startA + jumpB, -10, 20)), 142);

      ctx.status(
        jumpB < 0
          ? `Hopping left by ${Math.abs(totalJump)} lands on ${land}.`
          : `Hopping right by ${totalJump} lands on ${land}.`,
        land === 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Start A", startA, "var(--m-blue-ink)"],
        ["Jump B", (jumpB >= 0 ? "+" : "") + jumpB, "var(--m-orange-ink)"],
        ["Repeat", `${skipCount}×`],
        ["Landing", land, land < 0 ? "var(--m-red-ink)" : "var(--m-green-ink)"],
      ]);
    }

    skipGroup = ctx.chipGroup(
      [
        ["1", "1× Jump"],
        ["2", "2× Skip"],
        ["3", "3× Skip"],
        ["4", "4× Skip"],
      ],
      "1",
      (v) => {
        skipCount = Number(v);
        render();
      },
    );
    ctx.controls.append(skipGroup);
    ctrlRow(ctx, [
      ctx.btn("Flip Jump ±", () => {
        jumpB = -jumpB;
        ctx.sfx.whoosh();
        render();
      }),
      ctx.btn("3 + (−5)", () => {
        startA = 3;
        jumpB = -5;
        skipCount = 1;
        skipGroup.setValue("1");
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("−4 + 9", () => {
        startA = -4;
        jumpB = 9;
        skipCount = 1;
        skipGroup.setValue("1");
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.2 (Preserved): Place Value & Regrouping
  function mountPlaceValueBlocks(ctx) {
    let hundreds = 1;
    let tens = 1;
    let ones = 14;
    let statusOverride = "";

    const svg = ctx.svg("Place value base-10 blocks", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function totalVal() {
      return hundreds * 100 + tens * 10 + ones;
    }

    function addBlock(kind) {
      statusOverride = "";
      if (kind === "hundreds") {
        if (hundreds >= 9) statusOverride = "Max 9 hundreds (900) reached!";
        else hundreds++;
      } else if (kind === "tens") {
        if (tens >= 19) statusOverride = "Tap Carry 10 → 1 to bundle tens!";
        else tens++;
      } else {
        if (ones >= 19) statusOverride = "Tap Carry 10 → 1 to bundle ones!";
        else ones++;
      }
      ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const cols = [
        { key: "hundreds", x: 24, w: 184, title: "Hundreds (100) +", count: hundreds, ink: "var(--m-purple-ink)", soft: "var(--m-purple-soft)" },
        { key: "tens", x: 228, w: 184, title: "Tens (10) +", count: tens, ink: "var(--m-blue-ink)", soft: "var(--m-blue-soft)" },
        { key: "ones", x: 432, w: 184, title: "Ones (1) +", count: ones, ink: "var(--m-orange-ink)", soft: "var(--m-orange-soft)" },
      ];

      for (const col of cols) {
        const colGroup = ctx.shape(layer, "g", { class: "m-clickable", role: "button", tabindex: 0, "aria-label": `Add one to ${col.key}` });
        ctx.shape(colGroup, "rect", { x: col.x, y: 20, width: col.w, height: 300, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.6 });
        ctx.shape(colGroup, "rect", { x: col.x + 8, y: 28, width: col.w - 16, height: 34, rx: 10, fill: col.soft });
        ctx.shape(colGroup, "text", { x: col.x + col.w / 2, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: col.ink }, col.title);
        ctx.shape(colGroup, "text", { x: col.x + col.w / 2, y: 306, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: col.ink }, `${col.count}`);
        colGroup.onclick = () => addBlock(col.key);
      }

      for (let i = 0; i < Math.min(hundreds, 9); i++) {
        const fx = 38 + (i % 3) * 54;
        const fy = 78 + Math.floor(i / 3) * 62;
        ctx.shape(layer, "rect", { x: fx, y: fy, width: 48, height: 48, rx: 6, fill: "var(--m-purple)", stroke: "var(--m-svg-card)", "stroke-width": 1.6, "pointer-events": "none" });
        for (let g = 1; g < 4; g++) {
          ctx.shape(layer, "line", { x1: fx + g * 12, y1: fy, x2: fx + g * 12, y2: fy + 48, stroke: "var(--m-svg-card)", opacity: 0.35, "pointer-events": "none" });
          ctx.shape(layer, "line", { x1: fx, y1: fy + g * 12, x2: fx + 48, y2: fy + g * 12, stroke: "var(--m-svg-card)", opacity: 0.35, "pointer-events": "none" });
        }
      }

      for (let i = 0; i < tens; i++) {
        const rx = 240 + (i % 10) * 16;
        const ry = 76 + Math.floor(i / 10) * 100;
        ctx.shape(layer, "rect", { x: rx, y: ry, width: 12, height: 92, rx: 3, fill: i < 10 ? "var(--m-blue)" : "var(--m-gold)", stroke: "var(--m-svg-card)", "stroke-width": 1.2, "pointer-events": "none" });
      }

      for (let i = 0; i < ones; i++) {
        const ox = 446 + (i % 5) * 32;
        const oy = 78 + Math.floor(i / 5) * 44;
        ctx.shape(layer, "rect", { x: ox, y: oy, width: 24, height: 24, rx: 5, fill: i < 10 ? "var(--m-orange)" : "var(--m-green)", stroke: "var(--m-svg-card)", "stroke-width": 1.4, "pointer-events": "none" });
      }

      const total = totalVal();
      ctx.shape(layer, "rect", { x: 24, y: 334, width: 592, height: 48, rx: 14, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${hundreds * 100} + ${tens * 10} + ${ones} = ${total}`);

      const needsCarry = ones >= 10 || tens >= 10;
      if (statusOverride) ctx.status(statusOverride, "warn");
      else ctx.status(needsCarry ? "10+ in a column! Tap Carry 10 → 1 to bundle." : `Value: ${hundreds}H + ${tens}T + ${ones}O = ${total}.`, needsCarry ? "warn" : "good");
      addReadout(ctx, [
        ["Hundreds", hundreds, "var(--m-purple-ink)"],
        ["Tens", tens, "var(--m-blue-ink)"],
        ["Ones", ones, "var(--m-orange-ink)"],
        ["Total Value", total, "var(--m-green-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("+1", () => addBlock("ones")),
      ctx.btn("+10", () => addBlock("tens")),
      ctx.btn("+100", () => addBlock("hundreds")),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Carry 10 → 1", () => {
        statusOverride = "";
        if (ones >= 10 && tens < 19) { ones -= 10; tens += 1; ctx.sfx.win(); }
        else if (tens >= 10) {
          if (hundreds >= 9) { statusOverride = "Max 9 hundreds! Remove a hundred first."; ctx.sfx.pop(); }
          else { tens -= 10; hundreds += 1; ctx.sfx.win(); }
        } else ctx.sfx.pop();
        render();
      }, { className: "m-btn-mint" }),
      ctx.btn("Borrow 1 → 10", () => {
        statusOverride = "";
        if (tens >= 1 && ones <= 9) { tens -= 1; ones += 10; ctx.sfx.whoosh(); }
        else if (hundreds >= 1 && tens <= 9) { hundreds -= 1; tens += 10; ctx.sfx.whoosh(); }
        else ctx.sfx.pop();
        render();
      }, { className: "m-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("−1", () => {
        statusOverride = "";
        if (ones > 0) ones--;
        else if (tens > 0) { tens--; ones = 9; }
        else if (hundreds > 0) { hundreds--; tens = 9; ones = 9; }
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("124 Demo", () => { statusOverride = ""; hundreds = 1; tens = 1; ones = 14; ctx.sfx.pop(); render(); }),
      ctx.btn("Clear", () => { statusOverride = ""; hundreds = 0; tens = 0; ones = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2.3 (Preserved): Multiplication Arrays & Area Split
  function mountMultiplicationArrays(ctx) {
    let rows = 6;
    let cols = 14;
    let split = true;

    const svg = ctx.svg("Multiplication array and area model", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 112;
    const gy0 = 42;
    const cell = 22;

    const cornerHandle = ctx.handle(handleLayer, gx0 + cols * cell, gy0 + rows * cell, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "⤢",
      pulse: true,
      attrs: { "aria-label": "Drag corner to resize rows and columns" },
      onDrag: {
        onMove: (px, py) => {
          const nc = clamp(Math.round((px - gx0) / cell), 1, 14);
          const nr = clamp(Math.round((py - gy0) / cell), 1, 12);
          if (nc !== cols || nr !== rows) {
            cols = nc;
            rows = nr;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const hasSplitC = split && cols > 10;
      const hasSplitR = split && rows > 10;

      if (hasSplitR) {
        ctx.shape(layer, "text", { x: gx0 - 14, y: gy0 + (10 * cell) / 2 + 5, "text-anchor": "end", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, "10");
        ctx.shape(layer, "text", { x: gx0 - 14, y: gy0 + (10 + (rows - 10) / 2) * cell + 14, "text-anchor": "end", "font-size": 14, "font-weight": 800, fill: "var(--m-purple-ink)" }, String(rows - 10));
      } else {
        ctx.shape(layer, "text", { x: gx0 - 14, y: gy0 + (rows * cell) / 2 + 5, "text-anchor": "end", "font-size": 16, "font-weight": 900, fill: "var(--m-purple-ink)" }, `${rows}`);
      }

      if (hasSplitC) {
        ctx.shape(layer, "text", { x: gx0 + (10 * cell) / 2, y: gy0 - 12, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, "10");
        ctx.shape(layer, "text", { x: gx0 + (10 + (cols - 10) / 2) * cell + 8, y: gy0 - 12, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-orange-ink)" }, String(cols - 10));
      } else {
        ctx.shape(layer, "text", { x: gx0 + (cols * cell) / 2, y: gy0 - 12, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-blue-ink)" }, `${cols}`);
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const rightPart = hasSplitC && c >= 10;
          const bottomPart = hasSplitR && r >= 10;
          const dx = rightPart ? 10 : 0;
          const dy = bottomPart ? 10 : 0;
          let fill = "var(--m-blue)";
          if (rightPart && bottomPart) fill = "var(--m-green)";
          else if (rightPart) fill = "var(--m-orange)";
          else if (bottomPart) fill = "var(--m-purple)";

          ctx.shape(layer, "rect", { x: gx0 + c * cell + dx + 1.5, y: gy0 + r * cell + dy + 1.5, width: cell - 3, height: cell - 3, rx: 5, fill, opacity: 0.88 });
        }
      }

      const endX = gx0 + cols * cell + (hasSplitC ? 10 : 0);
      const endY = gy0 + rows * cell + (hasSplitR ? 10 : 0);
      moveHandle(cornerHandle, endX, endY);

      const prod = rows * cols;
      let formulaTxt = `${rows} × ${cols} = ${prod}`;
      if (hasSplitC && !hasSplitR) formulaTxt = `${rows} × (10 + ${cols - 10}) = ${rows * 10} + ${rows * (cols - 10)} = ${prod}`;
      else if (hasSplitC && hasSplitR) formulaTxt = `(10 + ${rows - 10}) × (10 + ${cols - 10}) = 100 + ${(cols - 10) * 10} + ${(rows - 10) * 10} + ${(rows - 10) * (cols - 10)} = ${prod}`;
      else if (!hasSplitC && hasSplitR) formulaTxt = `(10 + ${rows - 10}) × ${cols} = ${10 * cols} + ${(rows - 10) * cols} = ${prod}`;

      ctx.shape(layer, "rect", { x: 34, y: 346, width: 572, height: 40, rx: 12, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.4 });
      ctx.shape(layer, "text", { x: 320, y: 372, "text-anchor": "middle", "font-size": 15.5, "font-weight": 900, fill: "var(--m-svg-ink)" }, formulaTxt);

      ctx.status(`Array of ${rows} rows × ${cols} columns = ${prod} tiles.`, "good");
      addReadout(ctx, [
        ["Rows × Cols", `${rows} × ${cols}`, "var(--m-blue-ink)"],
        ["Total Area", prod, "var(--m-green-ink)"],
        ["Split Mode", split ? "Tens + Ones ON" : "Solid Grid"],
      ]);
    }

    const splitBtn = ctx.btn("Split: ON", () => {
      split = !split;
      syncSplitBtn();
      ctx.sfx.whoosh();
      render();
    }, { pressed: split, className: "m-btn-mint" });

    function syncSplitBtn() {
      splitBtn.textContent = split ? "Split: ON" : "Split: OFF";
      splitBtn.setAttribute("aria-pressed", String(split));
    }

    ctrlRow(ctx, [
      splitBtn,
      ctx.btn("6 × 14", () => { rows = 6; cols = 14; split = true; syncSplitBtn(); ctx.sfx.pop(); render(); }),
      ctx.btn("12 × 13", () => { rows = 12; cols = 13; split = true; syncSplitBtn(); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2.4 (Preserved): Factor Rectangles & Primes
  function mountFactorRectangles(ctx) {
    let N = 12;
    let w = 4;

    const svg = ctx.svg("Factor rectangles and primes", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 90;
    const barX1 = 550;
    const barY = 330;

    const widthHandle = ctx.handle(handleLayer, barX0, barY, {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "w",
      pulse: true,
      attrs: { "aria-label": "Drag width w to test rectangle tiling" },
      onDrag: {
        onMove: (px) => {
          const nw = clamp(Math.round(1 + ((px - barX0) / (barX1 - barX0)) * (N - 1)), 1, N);
          if (nw !== w) {
            w = nw;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function allFactors(n) {
      const pairs = [];
      for (let d = 1; d <= n; d++) if (n % d === 0) pairs.push(`${d}×${n / d}`);
      return pairs;
    }

    function render() {
      layer.replaceChildren();
      w = clamp(w, 1, N);
      const q = Math.floor(N / w);
      const rem = N % w;
      const exact = rem === 0;
      const primeN = isPrime(N);

      const maxGridW = 500;
      const maxGridH = 266;
      const totalRows = q + (rem > 0 ? 1 : 0);
      const cell = clamp(Math.floor(Math.min(maxGridW / w, maxGridH / totalRows)), 9, 32);
      const gx0 = (640 - w * cell) / 2;
      const gy0 = 30;

      for (let i = 0; i < N; i++) {
        const r = Math.floor(i / w);
        const c = i % w;
        const isRem = r === q;
        ctx.shape(layer, "rect", {
          x: gx0 + c * cell + 1.5,
          y: gy0 + r * cell + 1.5,
          width: cell - 3,
          height: cell - 3,
          rx: Math.max(2, Math.floor(cell * 0.18)),
          fill: isRem ? "var(--m-red)" : exact ? "var(--m-green)" : "var(--m-blue)",
          opacity: 0.9,
        });
      }

      if (exact) {
        ctx.shape(layer, "rect", { x: gx0 - 4, y: gy0 - 4, width: w * cell + 8, height: q * cell + 8, rx: 10, fill: "none", stroke: "var(--m-green)", "stroke-width": 2.6 });
      }

      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: barX1, y2: barY, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      const hx = N === 1 ? barX0 : barX0 + ((w - 1) / (N - 1)) * (barX1 - barX0);
      moveHandle(widthHandle, hx, barY);

      const pairs = allFactors(N);
      ctx.shape(layer, "text", { x: 320, y: 374, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-svg-ink)" }, `All exact rectangles for ${N}: ${pairs.join(" , ")}`);

      ctx.status(
        exact
          ? `Exact fit! ${w} × ${q} = ${N}${primeN ? " (Prime: only 1×N fits!)" : "."}`
          : `${w} × ${q} leaves ${rem} extra tile${rem > 1 ? "s" : ""}—not a clean factor!`,
        exact ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Number N", `${N} (${primeN ? "Prime" : "Composite"})`, primeN ? "var(--m-purple-ink)" : "var(--m-blue-ink)"],
        ["Width w", w],
        ["Tiling", exact ? `${w} × ${q}` : `${w}×${q} + ${rem} left`, exact ? "var(--m-green-ink)" : "var(--m-red-ink)"],
        ["Factor Count", `${pairs.length} rectangles`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("−1 N", () => { N = clamp(N - 1, 2, 24); w = clamp(w, 1, N); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 N", () => { N = clamp(N + 1, 2, 24); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ...[6, 7, 11, 12, 16, 24].map((val) =>
        ctx.btn(String(val), () => { N = val; w = Math.min(w, N); ctx.sfx.pop(); render(); }),
      ),
    ]);

    render();
  }

  // 2.5: Zero-Crossing Elevator
  function mountNegativeElevator(ctx) {
    let startFloor = 3;
    let endFloor = -4;

    const svg = ctx.svg("Zero-crossing negative number elevator", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const yTop = 36;
    const yBot = 364;
    const floorToY = (f) => yTop + ((10 - f) / 20) * (yBot - yTop);
    const yToFloor = (py) => clamp(Math.round(10 - ((py - yTop) / (yBot - yTop)) * 20), -10, 10);

    const hStart = ctx.handle(handleLayer, 196, floorToY(startFloor), {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "S",
      attrs: { "aria-label": "Drag start floor S" },
      onDrag: {
        onMove: (_px, py) => {
          const nf = yToFloor(py);
          if (nf !== startFloor) { startFloor = nf; ctx.sfx.pop(); render(); }
        },
      },
    });

    const hEnd = ctx.handle(handleLayer, 326, floorToY(endFloor), {
      color: "#ea580c",
      r: 14,
      hitR: 24,
      label: "E",
      pulse: true,
      attrs: { "aria-label": "Drag elevator car E" },
      onDrag: {
        onMove: (_px, py) => {
          const nf = yToFloor(py);
          if (nf !== endFloor) { endFloor = nf; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const zeroY = floorToY(0);
      // Sky and basement bands (right of floor labels so "0 Lobby" never straddles their border)
      ctx.shape(layer, "rect", { x: 108, y: yTop - 14, width: 272, height: zeroY - (yTop - 14), rx: 14, fill: "var(--m-sky)", opacity: 0.45 });
      ctx.shape(layer, "rect", { x: 108, y: zeroY, width: 272, height: yBot + 14 - zeroY, rx: 14, fill: "var(--m-red-soft)", opacity: 0.45 });

      // Shaft
      ctx.shape(layer, "rect", { x: 244, y: yTop - 6, width: 100, height: yBot - yTop + 12, rx: 10, fill: "var(--m-svg-card)", stroke: "var(--m-svg-axis)", "stroke-width": 2 });

      for (let f = -10; f <= 10; f++) {
        const y = floorToY(f);
        const major = f % 2 === 0;
        if (major || f === startFloor || f === endFloor) {
          ctx.shape(layer, "line", { x1: 112, y1: y, x2: 244, y2: y, stroke: f === 0 ? "var(--m-red)" : "var(--m-svg-line)", "stroke-width": f === 0 ? 2.5 : 1 });
          ctx.shape(layer, "text", { x: 100, y: y + 4, "text-anchor": "end", "font-size": f === 0 ? 13 : 11, "font-weight": f === 0 ? 900 : 700, fill: f < 0 ? "var(--m-red-ink)" : "var(--m-svg-ink)" }, f === 0 ? "0 Lobby" : String(f));
        }
      }

      const sy = floorToY(startFloor);
      const ey = floorToY(endFloor);
      const delta = endFloor - startFloor;
      const absDist = Math.abs(delta);

      // Travel arrow
      ctx.shape(layer, "line", { x1: 294, y1: sy, x2: 294, y2: ey, stroke: delta >= 0 ? "var(--m-green)" : "var(--m-orange)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "rect", { x: 256, y: ey - 14, width: 76, height: 28, rx: 8, fill: "var(--m-orange-soft)", stroke: "var(--m-orange)", "stroke-width": 2 });

      // Right info panel
      ctx.shape(layer, "rect", { x: 404, y: 42, width: 212, height: 316, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 510, y: 84, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Signed Trip");
      ctx.shape(layer, "text", { x: 510, y: 126, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: "var(--m-blue-ink)" }, `${startFloor} + (${delta >= 0 ? "+" : ""}${delta}) = ${endFloor}`);
      ctx.shape(layer, "text", { x: 510, y: 174, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-green-ink)" }, `|${endFloor} − (${startFloor})| = ${absDist}`);
      ctx.shape(layer, "text", { x: 510, y: 204, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "floors traveled");
      ctx.shape(layer, "text", { x: 510, y: 266, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: delta >= 0 ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, delta > 0 ? `Going UP ${absDist}` : delta < 0 ? `Going DOWN ${absDist}` : "Staying still!");

      moveHandle(hStart, 196, sy);
      moveHandle(hEnd, 326, ey);

      ctx.status(`From floor ${startFloor} to ${endFloor} is a shift of ${delta >= 0 ? "+" : ""}${delta} (${absDist} floors).`, "good");
      addReadout(ctx, [
        ["Start Floor S", startFloor, "var(--m-blue-ink)"],
        ["End Floor E", endFloor, "var(--m-orange-ink)"],
        ["Signed Change", (delta >= 0 ? "+" : "") + delta],
        ["Distance |E − S|", absDist, "var(--m-green-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("3 → −4", () => { startFloor = 3; endFloor = -4; ctx.sfx.pop(); render(); }),
      ctx.btn("−5 → +2", () => { startFloor = -5; endFloor = 2; ctx.sfx.pop(); render(); }),
      ctx.btn("Zero Crossing", () => { endFloor = -startFloor; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 2.6: Ratio Paint Mixer
  function mountRatioPaintMixer(ctx) {
    let blue = 2;
    let yellow = 3;
    let scale = 1;

    const svg = ctx.svg("Ratio paint mixer and equivalent table", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 60;
    const barX1 = 300;
    const hBlue = ctx.handle(handleLayer, barX0, 324, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "B",
      pulse: true,
      attrs: { "aria-label": "Drag blue drops 1 to 6" },
      onDrag: {
        onMove: (px) => {
          const nb = clamp(Math.round(1 + ((px - barX0) / (barX1 - barX0)) * 5), 1, 6);
          if (nb !== blue) { blue = nb; ctx.sfx.pop(); render(); }
        },
      },
    });
    const hYellow = ctx.handle(handleLayer, barX0, 368, {
      color: "#eab308",
      r: 12,
      hitR: 24,
      label: "Y",
      attrs: { "aria-label": "Drag yellow drops 1 to 6" },
      onDrag: {
        onMove: (px) => {
          const ny = clamp(Math.round(1 + ((px - barX0) / (barX1 - barX0)) * 5), 1, 6);
          if (ny !== yellow) { yellow = ny; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const g = gcd(blue, yellow);
      const simpB = blue / g;
      const simpY = yellow / g;
      const fracBlue = blue / (blue + yellow);
      const rCol = Math.round(255 * (1 - fracBlue * 0.85));
      const gCol = Math.round(215 - fracBlue * 65);
      const bCol = Math.round(35 + fracBlue * 185);
      const mixedColor = `rgb(${rCol}, ${gCol}, ${bCol})`;
      const lin = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      const lum = 0.2126 * lin(rCol) + 0.7152 * lin(gCol) + 0.0722 * lin(bCol);
      const mixInk = lum > 0.179 ? "#0f172a" : "#ffffff";

      // Paint bucket & droplets
      ctx.shape(layer, "rect", { x: 40, y: 24, width: 290, height: 262, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "circle", { cx: 185, cy: 132, r: 74, fill: mixedColor, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 185, y: 128, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: mixInk }, `${blue * scale} : ${yellow * scale}`);
      ctx.shape(layer, "text", { x: 185, y: 152, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: mixInk }, `Simplest ${simpB} : ${simpY}`);

      // Drop dots
      for (let i = 0; i < blue; i++) {
        ctx.shape(layer, "circle", { cx: 70 + i * 24, cy: 246, r: 9, fill: "#0284c7" });
      }
      for (let i = 0; i < yellow; i++) {
        ctx.shape(layer, "circle", { cx: 70 + i * 24, cy: 270, r: 9, fill: "#eab308" });
      }

      // Equivalent ratio table on right
      ctx.shape(layer, "rect", { x: 354, y: 24, width: 256, height: 348, rx: 18, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 482, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Equivalent Batch Table");
      ctx.shape(layer, "text", { x: 404, y: 86, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-blue-ink)" }, "Blue");
      ctx.shape(layer, "text", { x: 482, y: 86, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-gold-ink)" }, "Yellow");
      ctx.shape(layer, "text", { x: 560, y: 86, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-green-ink)" }, "Total");

      for (let k = 1; k <= 5; k++) {
        const ry = 104 + (k - 1) * 48;
        const active = k === scale;
        const rowG = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Scale batch by ${k}` });
        ctx.shape(rowG, "rect", { x: 368, y: ry, width: 228, height: 38, rx: 10, fill: active ? "var(--m-green-soft)" : "var(--m-svg-panel)", stroke: active ? "var(--m-green)" : "var(--m-svg-line)", "stroke-width": active ? 2 : 1 });
        ctx.shape(rowG, "text", { x: 404, y: ry + 24, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, String(blue * k));
        ctx.shape(rowG, "text", { x: 482, y: ry + 24, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-gold-ink)" }, String(yellow * k));
        ctx.shape(rowG, "text", { x: 560, y: ry + 24, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-green-ink)" }, String((blue + yellow) * k));
        rowG.onclick = () => { scale = k; ctx.sfx.pop(); render(); };
      }

      ctx.shape(layer, "line", { x1: barX0, y1: 324, x2: barX1, y2: 324, stroke: "var(--m-svg-line)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: barX0, y1: 368, x2: barX1, y2: 368, stroke: "var(--m-svg-line)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hBlue, barX0 + ((blue - 1) / 5) * (barX1 - barX0), 324);
      moveHandle(hYellow, barX0 + ((yellow - 1) / 5) * (barX1 - barX0), 368);

      ctx.status(`Batch ×${scale}: ${blue * scale} blue to ${yellow * scale} yellow keeps the same shade!`, "good");
      addReadout(ctx, [
        ["Base Ratio", `${blue} : ${yellow}`],
        ["Simplest Form", `${simpB} : ${simpY}`, "var(--m-green-ink)"],
        ["Scaled Batch (×" + scale + ")", `${blue * scale} : ${yellow * scale}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [["1", "×1"], ["2", "×2"], ["3", "×3"], ["4", "×4"]],
        "1",
        (v) => { scale = Number(v); render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("2:3 Teal", () => { blue = 2; yellow = 3; ctx.sfx.pop(); render(); }),
      ctx.btn("1:4 Lime", () => { blue = 1; yellow = 4; ctx.sfx.pop(); render(); }),
      ctx.btn("4:2 Forest", () => { blue = 4; yellow = 2; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2.7: Operation Tree & Brackets
  function mountOrderOpsBrackets(ctx) {
    let a = 2;
    let b = 3;
    let c = 4;
    let grouped = "mulFirst"; // mulFirst: a + (b * c), addFirst: (a + b) * c

    const svg = ctx.svg("Order of operations tree", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function drawNode(x, y, label, sub, fill, stroke) {
      ctx.shape(layer, "circle", { cx: x, cy: y, r: 30, fill, stroke, "stroke-width": 2.6 });
      ctx.shape(layer, "text", { x, y: y + 6, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" }, label);
      if (sub) ctx.shape(layer, "text", { x, y: y + 46, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--m-svg-muted)" }, sub);
    }

    function render() {
      layer.replaceChildren();
      const isAddFirst = grouped === "addFirst";
      const valMulFirst = a + b * c;
      const valAddFirst = (a + b) * c;
      const activeVal = isAddFirst ? valAddFirst : valMulFirst;

      ctx.shape(layer, "rect", { x: 40, y: 20, width: 560, height: 58, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 57, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-svg-ink)" },
        isAddFirst ? `(${a} + ${b}) × ${c} = ${activeVal}` : `${a} + (${b} × ${c}) = ${activeVal}`,
      );

      if (isAddFirst) {
        // Root ×, left child +, right child c
        ctx.shape(layer, "line", { x1: 320, y1: 128, x2: 200, y2: 214, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: 320, y1: 128, x2: 460, y2: 214, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: 200, y1: 214, x2: 120, y2: 312, stroke: "var(--m-blue)", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: 200, y1: 214, x2: 280, y2: 312, stroke: "var(--m-blue)", "stroke-width": 3 });

        drawNode(320, 128, "×", `Result ${valAddFirst}`, "var(--m-green-soft)", "var(--m-green)");
        drawNode(200, 214, "+", `Step 1: ${a + b}`, "var(--m-blue-soft)", "var(--m-blue)");
        drawNode(460, 214, String(c), "c", "var(--m-svg-card)", "var(--m-svg-line)");
        drawNode(120, 312, String(a), "a", "var(--m-svg-card)", "var(--m-svg-line)");
        drawNode(280, 312, String(b), "b", "var(--m-svg-card)", "var(--m-svg-line)");
      } else {
        // Root +, left child a, right child ×
        ctx.shape(layer, "line", { x1: 320, y1: 128, x2: 180, y2: 214, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: 320, y1: 128, x2: 440, y2: 214, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: 440, y1: 214, x2: 360, y2: 312, stroke: "var(--m-orange)", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: 440, y1: 214, x2: 520, y2: 312, stroke: "var(--m-orange)", "stroke-width": 3 });

        drawNode(320, 128, "+", `Result ${valMulFirst}`, "var(--m-green-soft)", "var(--m-green)");
        drawNode(180, 214, String(a), "a", "var(--m-svg-card)", "var(--m-svg-line)");
        drawNode(440, 214, "×", `Step 1: ${b * c}`, "var(--m-orange-soft)", "var(--m-orange)");
        drawNode(360, 312, String(b), "b", "var(--m-svg-card)", "var(--m-svg-line)");
        drawNode(520, 312, String(c), "c", "var(--m-svg-card)", "var(--m-svg-line)");
      }

      ctx.status(
        isAddFirst
          ? `Brackets force (${a}+${b}) first = ${a + b}, then × ${c} = ${valAddFirst}.`
          : `Without brackets, × binds tighter: ${b}×${c}=${b * c}, then + ${a} = ${valMulFirst}.`,
        "good",
      );
      addReadout(ctx, [
        ["a + (b × c)", valMulFirst, "var(--m-orange-ink)"],
        ["(a + b) × c", valAddFirst, "var(--m-blue-ink)"],
        ["Difference", Math.abs(valAddFirst - valMulFirst)],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["mulFirst", "a + (b × c)"],
          ["addFirst", "(a + b) × c"],
        ],
        "mulFirst",
        (v) => { grouped = v; render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("a +1", () => { a = (a % 9) + 1; ctx.sfx.pop(); render(); }),
      ctx.btn("b +1", () => { b = (b % 9) + 1; ctx.sfx.pop(); render(); }),
      ctx.btn("c +1", () => { c = (c % 9) + 1; ctx.sfx.pop(); render(); }),
      ctx.btn("2, 3, 4", () => { a = 2; b = 3; c = 4; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2.8: Gear & Remainder Box
  function mountDivisionRemainderWheels(ctx) {
    let total = 23;
    let divisor = 5;

    const svg = ctx.svg("Division quotient and remainder boxes", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 76;
    const bx1 = 564;
    const hTotal = ctx.handle(handleLayer, bx0, 354, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag total items N from 1 to 40" },
      onDrag: {
        onMove: (px) => {
          const nv = clamp(Math.round(1 + ((px - bx0) / (bx1 - bx0)) * 39), 1, 40);
          if (nv !== total) { total = nv; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const q = Math.floor(total / divisor);
      const r = total % divisor;

      ctx.shape(layer, "rect", { x: 26, y: 20, width: 588, height: 52, rx: 14, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${total} = ${q} × ${divisor} + ${r}`);

      // Draw full groups + remainder box
      const cols = 4;
      const boxW = 132;
      const boxH = 82;
      for (let g = 0; g < q + (r > 0 ? 1 : 0); g++) {
        const col = g % cols;
        const row = Math.floor(g / cols);
        const bx = 38 + col * 144;
        const by = 88 + row * 94;
        const isRem = g === q;
        const count = isRem ? r : divisor;

        ctx.shape(layer, "rect", {
          x: bx,
          y: by,
          width: boxW,
          height: boxH,
          rx: 12,
          fill: isRem ? "var(--m-orange-soft)" : "var(--m-green-soft)",
          stroke: isRem ? "var(--m-orange)" : "var(--m-green)",
          "stroke-width": 2,
          "stroke-dasharray": isRem ? "5 4" : "none",
        });

        for (let k = 0; k < count; k++) {
          const dx = bx + 18 + (k % 5) * 24;
          const dy = by + 26 + Math.floor(k / 5) * 26;
          ctx.shape(layer, "circle", { cx: dx, cy: dy, r: 8.5, fill: isRem ? "var(--m-orange)" : "var(--m-green)" });
        }
      }

      ctx.shape(layer, "line", { x1: bx0, y1: 354, x2: bx1, y2: 354, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hTotal, bx0 + ((total - 1) / 39) * (bx1 - bx0), 354);

      ctx.status(`${total} divided by ${divisor} gives ${q} full boxes and remainder ${r}.`, r === 0 ? "good" : "");
      addReadout(ctx, [
        ["Total N", total],
        ["Box Size d", divisor],
        ["Quotient q", q, "var(--m-green-ink)"],
        ["Remainder r", r, r === 0 ? "var(--m-green-ink)" : "var(--m-orange-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [["3", "÷ 3"], ["4", "÷ 4"], ["5", "÷ 5"], ["6", "÷ 6"], ["8", "÷ 8"]],
        "5",
        (v) => { divisor = Number(v); render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 N", () => { total = clamp(total - 1, 1, 40); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 N", () => { total = clamp(total + 1, 1, 40); ctx.sfx.pop(); render(); }),
      ctx.btn("23 ÷ 5", () => { total = 23; divisor = 5; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2.9: Bunny & Kangaroo Step Race (LCM & GCD)
  function mountLcmGcdRace(ctx) {
    let stepA = 4;
    let stepB = 6;

    const svg = ctx.svg("Bunny and kangaroo LCM step race", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 44;
    const x1 = 604;
    const maxTrack = 36;
    const xOf = (n) => x0 + (n / maxTrack) * (x1 - x0);

    const hA = ctx.handle(handleLayer, xOf(stepA), 120, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "🐇",
      pulse: true,
      attrs: { "aria-label": "Drag bunny step size a" },
      onDrag: {
        onMove: (px) => {
          const na = clamp(Math.round(((px - x0) / (x1 - x0)) * maxTrack), 1, 12);
          if (na !== stepA) { stepA = na; ctx.sfx.pop(); render(); }
        },
      },
    });

    const hB = ctx.handle(handleLayer, xOf(stepB), 266, {
      color: "#ea580c",
      r: 13,
      hitR: 24,
      label: "🦘",
      attrs: { "aria-label": "Drag kangaroo step size b" },
      onDrag: {
        onMove: (px) => {
          const nb = clamp(Math.round(((px - x0) / (x1 - x0)) * maxTrack), 1, 12);
          if (nb !== stepB) { stepB = nb; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const g = gcd(stepA, stepB);
      const lcm = (stepA * stepB) / g;

      // Track line
      ctx.shape(layer, "line", { x1: x0, y1: 194, x2: x1, y2: 194, stroke: "var(--m-svg-axis)", "stroke-width": 3 });
      for (let i = 0; i <= maxTrack; i++) {
        const tx = xOf(i);
        const common = i > 0 && i % lcm === 0;
        if (i % 4 === 0 || common) {
          ctx.shape(layer, "line", { x1: tx, y1: 184, x2: tx, y2: 204, stroke: common ? "var(--m-green)" : "var(--m-svg-axis)", "stroke-width": common ? 3 : 1.4 });
          ctx.shape(layer, "text", { x: tx, y: 222, "text-anchor": "middle", "font-size": common ? 13 : 10.5, "font-weight": common ? 900 : 700, fill: common ? "var(--m-green-ink)" : "var(--m-svg-muted)" }, String(i));
        }
        if (common) {
          ctx.shape(layer, "circle", { cx: tx, cy: 194, r: 9, fill: "var(--m-green)", stroke: "var(--m-svg-card)", "stroke-width": 2 });
        }
      }

      // Bunny arcs above
      for (let k = 0; k + stepA <= maxTrack; k += stepA) {
        const ax = xOf(k);
        const bx = xOf(k + stepA);
        ctx.shape(layer, "path", { d: `M${ax} 190 Q${(ax + bx) / 2} 142 ${bx} 190`, fill: "none", stroke: "var(--m-blue)", "stroke-width": 2.6 });
      }
      // Kangaroo arcs below
      for (let k = 0; k + stepB <= maxTrack; k += stepB) {
        const ax = xOf(k);
        const bx = xOf(k + stepB);
        ctx.shape(layer, "path", { d: `M${ax} 198 Q${(ax + bx) / 2} 248 ${bx} 198`, fill: "none", stroke: "var(--m-orange)", "stroke-width": 2.6 });
      }

      ctx.shape(layer, "rect", { x: 80, y: 28, width: 480, height: 48, rx: 14, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 59, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" }, `LCM(${stepA}, ${stepB}) = ${lcm}   |   GCD(${stepA}, ${stepB}) = ${g}`);

      ctx.shape(layer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-green-ink)" }, `LCM × GCD = ${lcm} × ${g} = ${stepA * stepB} = ${stepA} × ${stepB}`);

      moveHandle(hA, xOf(stepA), 120);
      moveHandle(hB, xOf(stepB), 266);

      ctx.status(`First shared landing spot of ${stepA} and ${stepB} is ${lcm}!`, "good");
      addReadout(ctx, [
        ["Bunny Step a", stepA, "var(--m-blue-ink)"],
        ["Kangaroo Step b", stepB, "var(--m-orange-ink)"],
        ["LCM(a, b)", lcm, "var(--m-green-ink)"],
        ["GCD(a, b)", g, "var(--m-purple-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("4 & 6", () => { stepA = 4; stepB = 6; ctx.sfx.pop(); render(); }),
      ctx.btn("3 & 5", () => { stepA = 3; stepB = 5; ctx.sfx.pop(); render(); }),
      ctx.btn("6 & 9", () => { stepA = 6; stepB = 9; ctx.sfx.pop(); render(); }),
      ctx.btn("8 & 12", () => { stepA = 8; stepB = 12; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  S.registerUnit("math", "u2-arithmetic-operations", [
    {
      id: "number-line-jumps",
      tier: "7-12",
      icon: "🐸",
      title: "Number Line & Negative Jumps",
      prompt: "Drag frog A and jump target B across zero to explore negative hops and skip-counting!",
      speech: {
        en: "Drag frog A and jump B past zero to explore negative numbers!",
        fr: "Fais glisser la grenouille A et le saut B sous zéro pour explorer les négatifs!",
        zh: "拖动青蛙A和跳跃目标B，跨过零点，探索负数和跳数！",
        yue: "拖動青蛙A同跳躍目標B，跨過零點，探索負數同跳數！",
      },
      biggerIdea: {
        summary: "Positive jumps hop right toward bigger numbers, while negative jumps hop left—right past zero into negative territory!",
        formula: "a + (−b) = a − b   |   a + k·b = repeated skip-jumps",
        note: "Every opposite pair (+b and −b) brings you right back where you started.",
      },
      mount: (ctx) => mountNumberLineJumps(wrapCtx(ctx)),
    },
    {
      id: "place-value-blocks",
      tier: "7-12",
      icon: "🏗️",
      title: "Place Value & Regrouping",
      prompt: "Add ones, tens, and hundreds—then Carry 10 small blocks into 1 big block or Borrow back!",
      speech: {
        en: "Bundle ten ones into one ten, or borrow one ten back into ten ones!",
        fr: "Regroupe dix unités en une dizaine, ou emprunte une dizaine en dix unités!",
        zh: "满十进一！把十个一捆成一个十，或者借一个十拆成十个一！",
        yue: "滿十進一！將十個一紮成一個十，或者借一個十拆返做十個一！",
      },
      biggerIdea: {
        summary: "Our base-10 system packs ten ones into a tidy ten-rod and ten ten-rods into a hundred-flat so big numbers stay easy to read.",
        formula: "10 × 1 = 10   |   10 × 10 = 100   |   Value = 100H + 10T + O",
        note: "Carrying and borrowing never change the total number of blocks—only how they are bundled!",
      },
      mount: (ctx) => mountPlaceValueBlocks(wrapCtx(ctx)),
    },
    {
      id: "multiplication-arrays",
      tier: "7-12",
      icon: "🟦",
      title: "Multiplication Arrays & Area Split",
      prompt: "Drag the corner handle to stretch the tile rectangle, and split Tens & Ones to multiply fast!",
      speech: {
        en: "Drag the corner to resize the grid and split tens and ones!",
        fr: "Fais glisser le coin pour agrandir le rectangle et séparer dizaines et unités!",
        zh: "拖动角落手柄改变阵列大小，把十位和个位拆开相乘！",
        yue: "拖動角落手掣改變陣列大細，將十位同個位拆開嚟乘！",
      },
      biggerIdea: {
        summary: "Chopping a big rectangle along a clean 10-line breaks one hard multiplication into two or four friendly bite-sized rectangles.",
        formula: "r × (10 + c) = 10r + rc   |   (a + b)(c + d) = ac + ad + bc + bd",
        note: "This area picture is the distributive law—the same rule behind algebra FOIL!",
      },
      mount: (ctx) => mountMultiplicationArrays(wrapCtx(ctx)),
    },
    {
      id: "factor-rectangles",
      tier: "7-12",
      icon: "🧩",
      title: "Factor Rectangles & Primes",
      prompt: "Drag width w to pack all N squares into a clean rectangle. Which numbers only work as 1 × N?",
      speech: {
        en: "Drag the width to tile every square cleanly—spot primes with only one rectangle!",
        fr: "Fais glisser la largeur pour former des rectangles parfaits et repérer les nombres premiers!",
        zh: "拖动宽度w来拼出整整齐齐的长方形，找出只能排成一行的质数！",
        yue: "拖動闊度w嚟砌出整齊嘅長方形，搵出只可以排成一行嘅質數！",
      },
      biggerIdea: {
        summary: "Composite numbers like 12 build many shapes (1×12, 2×6, 3×4). Prime numbers like 7 and 11 refuse every rectangle except a skinny 1×N strip!",
        formula: "N = w × q + r   (w divides N ⟺ r = 0)",
        note: "Primes are the indivisible building bricks of every whole number.",
      },
      mount: (ctx) => mountFactorRectangles(wrapCtx(ctx)),
    },
    {
      id: "negative-elevator",
      tier: "7-12",
      icon: "🛗",
      title: "Zero-Crossing Elevator",
      prompt: "Drag the elevator car past basement zero to feel signed floors and absolute distance!",
      speech: {
        en: "Ride the elevator above and below ground level to feel signed floor differences!",
        fr: "Fais monter et descendre l'ascenseur sous le rez-de-chaussée pour voir les écarts!",
        zh: "拖动电梯穿过地面零层，感受正负楼层与绝对距离！",
        yue: "拖動升降機穿過地面零層，感受正負樓層同埋絕對距離！",
      },
      biggerIdea: {
        summary: "Basement floors below zero are negative numbers. The number of floors you travel is the absolute difference |E − S|!",
        formula: "E − S = signed shift   |   |E − S| = distance",
        note: "Crossing from +3 down to −4 crosses 3 floors to lobby 0, then 4 more down: 7 floors total!",
      },
      mount: (ctx) => mountNegativeElevator(wrapCtx(ctx)),
    },
    {
      id: "ratio-paint-mixer",
      tier: "7-12",
      icon: "🎨",
      title: "Ratio Paint Mixer",
      prompt: "Drag blue and yellow drop handles to mix identical green shades across equivalent ratios!",
      speech: {
        en: "Mix blue and yellow paint drops to discover equivalent ratios!",
        fr: "Mélange des gouttes bleues et jaunes pour découvrir les rapports équivalents!",
        zh: "拖动蓝黄颜料滴数，看看扩大倍数后为什么颜色完全一样！",
        yue: "拖動藍黃顏料滴數，睇下放大倍數之後點解顏色一樣！",
      },
      biggerIdea: {
        summary: "Doubling or tripling both paint colors makes a bigger bucket of the exact same shade because the ratio blue : yellow stays unchanged!",
        formula: "a : b = (ka) : (kb)   (k > 0)",
        note: "Dividing both parts by gcd(a, b) gives the simplest whole-number ratio.",
      },
      mount: (ctx) => mountRatioPaintMixer(wrapCtx(ctx)),
    },
    {
      id: "order-ops-brackets",
      tier: "7-12",
      icon: "🌳",
      title: "Operation Tree & Brackets",
      prompt: "Switch parentheses between (a + b) × c and a + (b × c) to watch the evaluation tree shift!",
      speech: {
        en: "Compare expression trees with and without parentheses to see order of operations!",
        fr: "Compare les arbres d'opérations avec ou sans parenthèses!",
        zh: "切换括号位置，观察运算树先算乘法还是先算括号里面的加法！",
        yue: "切換括號位置，睇下運算樹先計乘法定係先計括號入面嘅加法！",
      },
      biggerIdea: {
        summary: "Parentheses tell you which branch of the math tree finishes first! Moving brackets changes the shape of the tree—and the answer.",
        formula: "a + (b × c)  vs  (a + b) × c",
        note: "Multiplication binds tighter than addition unless parentheses explicitly group the addition first.",
      },
      mount: (ctx) => mountOrderOpsBrackets(wrapCtx(ctx)),
    },
    {
      id: "division-remainder-wheels",
      tier: "7-12",
      icon: "⚙️",
      title: "Gear & Remainder Box",
      prompt: "Drag ball count N and box width d to pack equal groups and see the remainder gear!",
      speech: {
        en: "Pack items into equal boxes and watch what stays behind in the remainder box!",
        fr: "Range les billes dans des boîtes égales et observe le reste!",
        zh: "把小球装进同样大小的盒子里，看看商和余数是怎么来的！",
        yue: "將波仔裝入一樣大細嘅盒入面，睇下商數同餘數點樣出嚟！",
      },
      biggerIdea: {
        summary: "Division splits N into q equal groups of size d, leaving a remainder r strictly smaller than d.",
        formula: "N = q · d + r   (0 ≤ r < d)",
        note: "When r = 0, d divides N evenly; otherwise r tells you how far N sits past a multiple of d.",
      },
      mount: (ctx) => mountDivisionRemainderWheels(wrapCtx(ctx)),
    },
    {
      id: "lcm-gcd-step-races",
      tier: "7-12",
      icon: "🐇",
      title: "Bunny & Kangaroo Step Race",
      prompt: "Set bunny step a and kangaroo step b to spot their first shared landing flag (LCM)!",
      speech: {
        en: "Race the bunny and kangaroo to discover their least common multiple!",
        fr: "Fais courir le lapin et le kangourou pour trouver le plus petit commun multiple!",
        zh: "让小兔和袋鼠按不同步长起跳，找出它们第一次踩到同一格的最小公倍数！",
        yue: "俾兔仔同袋鼠按唔同步長起跳，搵出佢哋第一次踩到同一格嘅最小公倍數！",
      },
      biggerIdea: {
        summary: "The bunny lands on multiples of a and the kangaroo on multiples of b. The very first flag they share is the Least Common Multiple!",
        formula: "lcm(a, b) × gcd(a, b) = a × b",
        note: "Whenever gcd(a, b) = 1 (coprime steps), they wait all the way until a × b to meet!",
      },
      mount: (ctx) => mountLcmGcdRace(wrapCtx(ctx)),
    },
  ]);
})();
