/* Unit 2 · Area Models & Long Division (7–12, 9 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.LongDivShared;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panelBox, makeClickable } = H;

  // 2.1 Area-Model Box Division
  function mountAreaModelBox(ctx) {
    const problems = [
      { n: 756, d: 6 },
      { n: 468, d: 4 },
      { n: 845, d: 5 },
      { n: 936, d: 8 },
    ];
    let pIdx = 0;
    let split1 = 600; // draggable first chunk (multiple of d*10 or d*100)

    const svg = ctx.svg("Area model box division", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const boxX = 56;
    const boxW = 528;
    const boxY = 104;
    const boxH = 192;

    const splitHandle = ctx.handle(handleLayer, boxX + 260, boxY + boxH + 22, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "✂",
      pulse: true,
      attrs: { "aria-label": "Drag first area chunk boundary" },
      onDrag: {
        onMove: (px) => {
          const { n, d } = problems[pIdx];
          const maxChunk = Math.floor(n / (d * 10)) * (d * 10);
          const frac = clamp((px - boxX) / boxW, 0.1, 0.92);
          const raw = Math.round((frac * n) / (d * 10)) * (d * 10);
          const next = clamp(raw, d * 10, Math.max(d * 10, maxChunk));
          if (next !== split1) {
            split1 = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const { n, d } = problems[pIdx];
      const maxFriendly = Math.max(d * 10, Math.floor(n / (d * 10)) * (d * 10));
      split1 = clamp(split1, d * 10, maxFriendly);

      const remAfter1 = n - split1;
      const chunk2 = Math.floor(remAfter1 / d) * d;
      const rem = n - split1 - chunk2;

      const q1 = Math.floor(split1 / d);
      const q2 = Math.floor(chunk2 / d);
      const qTot = q1 + q2;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `${n} ÷ ${d} = (${split1} + ${chunk2}${rem ? ` + ${rem}` : ""}) ÷ ${d}`);

      // Height label d
      ctx.shape(layer, "text", { x: 40, y: boxY + boxH / 2 + 5, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--ld-blue-ink)" }, String(d));

      const w1 = Math.max(88, (split1 / n) * (boxW - (rem > 0 ? 46 : 0)));
      const w2 = Math.max(88, boxW - w1 - (rem > 0 ? 46 : 0));

      // Box 1
      ctx.shape(layer, "rect", { x: boxX, y: boxY, width: w1, height: boxH, rx: 12, fill: "var(--ld-mint)", stroke: "#0f6e56", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: boxX + w1 / 2, y: boxY - 12, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ld-mint-ink)" }, String(q1));
      ctx.shape(layer, "text", { x: boxX + w1 / 2, y: boxY + boxH / 2 + 5, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--ld-mint-ink)" }, String(split1));

      // Box 2
      ctx.shape(layer, "rect", { x: boxX + w1 + 4, y: boxY, width: w2, height: boxH, rx: 12, fill: "var(--ld-sky)", stroke: "#0284c7", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: boxX + w1 + 4 + w2 / 2, y: boxY - 12, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ld-sky-ink)" }, String(q2));
      ctx.shape(layer, "text", { x: boxX + w1 + 4 + w2 / 2, y: boxY + boxH / 2 + 5, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--ld-sky-ink)" }, String(chunk2));

      if (rem > 0) {
        const rx = boxX + w1 + w2 + 8;
        ctx.shape(layer, "rect", { x: rx, y: boxY, width: 38, height: boxH, rx: 10, fill: "var(--ld-amber)", stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "5 3" });
        ctx.shape(layer, "text", { x: rx + 19, y: boxY + boxH / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ld-amber-ink)" }, `R${rem}`);
      }

      moveHandle(splitHandle, boxX + w1 + 2, boxY + boxH + 22);
      ctx.shape(layer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--accent)" }, `Quotient = ${q1} + ${q2} = ${qTot}${rem ? `  R ${rem}` : ""}`);

      ctx.status(`Area sum: ${split1} + ${chunk2}${rem ? ` + ${rem}` : ""} = ${n} → ${qTot}${rem ? ` R ${rem}` : ""}`, "good");
      addReadout(ctx, [
        ["Problem", `${n} ÷ ${d}`],
        ["Chunk 1", `${split1} ÷ ${d} = ${q1}`, "var(--ld-mint-ink)"],
        ["Chunk 2", `${chunk2} ÷ ${d} = ${q2}`, "var(--ld-sky-ink)"],
        ["Answer", `${qTot}${rem ? ` R ${rem}` : ""}`, "var(--accent)"],
      ]);
    }

    ctrlRow(
      ctx,
      problems.map((p, i) =>
        ctx.btn(`${p.n} ÷ ${p.d}`, () => {
          pIdx = i;
          split1 = Math.floor(p.n / (p.d * 100)) * (p.d * 100) || p.d * 10;
          ctx.sfx.pop();
          render();
        }, { className: i % 2 === 0 ? "ld-btn-mint" : "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Max Hundreds", () => {
        const { n, d } = problems[pIdx];
        split1 = Math.max(d * 10, Math.floor(n / (d * 100)) * (d * 100));
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Split Smaller", () => {
        const { d } = problems[pIdx];
        split1 = Math.max(d * 10, split1 - d * 10);
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.2 Partial Quotients (Hangman) Tower
  function mountPartialQuotients(ctx) {
    const presets = [
      { n: 874, d: 6 },
      { n: 645, d: 5 },
      { n: 912, d: 8 },
      { n: 537, d: 4 },
    ];
    let n = 874;
    let d = 6;
    let chunks = []; // array of qChunk

    const svg = ctx.svg("Partial quotients division tower", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function sumQ() {
      return chunks.reduce((s, v) => s + v, 0);
    }

    function takeChunk(qChunk) {
      const used = sumQ() * d;
      const left = n - used;
      const prod = qChunk * d;
      if (prod > left) {
        ctx.sfx.boing();
        ctx.status(`Too big! ${qChunk} × ${d} = ${prod} > ${left}`, "warn");
        return;
      }
      chunks.push(qChunk);
      if (left - prod < d) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const used = sumQ() * d;
      const rem = n - used;
      const done = rem < d;

      panelBox(ctx, layer, 26, 26, 396, 348, { fill: "var(--ld-svg-panel)" });
      panelBox(ctx, layer, 434, 26, 180, 348, { fill: "var(--ld-svg-panel)" });

      ctx.shape(layer, "text", { x: 112, y: 66, "text-anchor": "end", "font-size": 24, "font-weight": 900, fill: "var(--ld-blue-ink)" }, String(d));
      ctx.shape(layer, "path", { d: "M122 72 V42 H310 V356", fill: "none", stroke: "var(--ink)", "stroke-width": 2.8 });
      ctx.shape(layer, "text", { x: 288, y: 66, "text-anchor": "end", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, String(n));

      let cur = n;
      let y = 96;
      const shown = chunks.slice(-7);
      const skipped = chunks.length - shown.length;
      if (skipped > 0) {
        const pre = chunks.slice(0, skipped).reduce((a, b) => a + b, 0) * d;
        cur -= pre;
      }
      shown.forEach((qk) => {
        const prod = qk * d;
        cur -= prod;
        ctx.shape(layer, "text", { x: 288, y, "text-anchor": "end", "font-size": 17, "font-weight": 700, fill: "var(--ld-violet-ink)" }, `− ${prod}`);
        ctx.shape(layer, "text", { x: 326, y, "font-size": 16, "font-weight": 900, fill: "var(--ld-mint-ink)" }, `${qk}`);
        ctx.shape(layer, "line", { x1: 158, y1: y + 6, x2: 294, y2: y + 6, stroke: "var(--ink)", "stroke-width": 1.6 });
        y += 26;
        ctx.shape(layer, "text", { x: 288, y, "text-anchor": "end", "font-size": 17, "font-weight": 800, fill: cur < d ? "var(--ld-amber-ink)" : "var(--ink)" }, String(cur));
        y += 24;
      });

      // Right bar: Quotient Sum Stack
      ctx.shape(layer, "text", { x: 524, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Partial Quotients");
      let py = 74;
      chunks.slice(0, 8).forEach((qk) => {
        ctx.shape(layer, "rect", { x: 454, y: py, width: 140, height: 26, rx: 8, fill: "var(--ld-mint)", stroke: "#0f6e56", "stroke-width": 1.4 });
        ctx.shape(layer, "text", { x: 524, y: py + 18, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ld-mint-ink)" }, `+${qk}  (${qk * d})`);
        py += 30;
      });
      ctx.shape(layer, "text", { x: 524, y: 348, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: done ? "var(--ld-mint-ink)" : "var(--ink)" }, `Total Q = ${sumQ()}`);

      ctx.status(done ? `🌟 Solved! ${n} ÷ ${d} = ${sumQ()}${rem ? ` R ${rem}` : ""}` : `Remaining ${rem} — chip off a chunk below!`, done ? "good" : "");
      addReadout(ctx, [
        ["Problem", `${n} ÷ ${d}`],
        ["Sum Q", `${sumQ()}`, "var(--ld-mint-ink)"],
        ["Remaining", `${rem}`, done ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      presets.map((p) =>
        ctx.btn(`${p.n}÷${p.d}`, () => { n = p.n; d = p.d; chunks = []; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−100×d", () => takeChunk(100), { className: "ld-btn-amber" }),
      ctx.btn("−50×d", () => takeChunk(50), { className: "ld-btn-amber" }),
      ctx.btn("−10×d", () => takeChunk(10), { className: "ld-btn-mint" }),
      ctx.btn("−5×d", () => takeChunk(5), { className: "ld-btn-mint" }),
      ctx.btn("−1×d", () => takeChunk(1), { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Auto-Finish", () => {
        while (n - sumQ() * d >= d) {
          const left = n - sumQ() * d;
          if (left >= 100 * d) chunks.push(100);
          else if (left >= 10 * d) chunks.push(10);
          else chunks.push(1);
        }
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => { chunks = []; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 2.3 Original Ch.2: Long-Division Tableau (DMSB) — preserved
  function mountLongDivisionTableau(ctx) {
    const presets = [
      { n: 756, d: 6 },
      { n: 438, d: 4 },
      { n: 925, d: 7 },
      { n: 845, d: 5 },
      { n: 612, d: 9 },
    ];
    let n = 756;
    let d = 6;
    let steps = [];
    let cursor = 0;
    let subPhase = 0;
    let hintText = "";

    function computeSteps(dividend, divisor) {
      const digits = String(dividend).split("").map(Number);
      const out = [];
      let cur = 0;
      let started = false;
      for (let i = 0; i < digits.length; i++) {
        cur = cur * 10 + digits[i];
        const q = Math.floor(cur / divisor);
        if (q > 0 || started || i === digits.length - 1) {
          started = true;
          const prod = q * divisor;
          const rem = cur - prod;
          out.push({
            col: i,
            working: cur,
            q,
            prod,
            rem,
            nextDigit: i + 1 < digits.length ? digits[i + 1] : null,
          });
          cur = rem;
        }
      }
      return out;
    }

    function resetProblem(newN, newD) {
      n = clamp(newN, 12, 999);
      d = clamp(newD, 2, 12);
      steps = computeSteps(n, d);
      cursor = 0;
      subPhase = 0;
      hintText = "";
      render();
    }

    const svg = ctx.svg("Long division bracket tableau", "0 0 640 400");
    ctx.stage.append(svg);
    const tableauLayer = ctx.shape(svg, "g", {});
    const cycleLayer = ctx.shape(svg, "g", {});

    function tryDigit(guess) {
      if (cursor >= steps.length) return;
      if (subPhase !== 0) {
        advanceStep();
        return;
      }
      const st = steps[cursor];
      if (guess === st.q) {
        ctx.sfx.chime();
        hintText = `Spot on! ${st.working} ÷ ${d} gives ${guess}.`;
        subPhase = 1;
        render();
      } else {
        ctx.sfx.boing();
        if (guess * d > st.working) {
          hintText = `Too big: ${d} × ${guess} = ${d * guess} > ${st.working}.`;
        } else {
          hintText = `Too small: ${st.working - guess * d} left is ≥ ${d}.`;
        }
        render();
      }
    }

    function advanceStep() {
      if (cursor >= steps.length) return;
      const st = steps[cursor];
      if (subPhase < 2) {
        subPhase += 1;
        ctx.sfx.pop();
      } else if (subPhase === 2) {
        if (st.nextDigit !== null) {
          subPhase = 3;
          ctx.sfx.pop();
        } else {
          cursor += 1;
          subPhase = 0;
          ctx.sfx.win();
        }
      } else {
        cursor += 1;
        subPhase = 0;
        ctx.sfx.pop();
      }
      hintText = "";
      render();
    }

    function render() {
      tableauLayer.replaceChildren();
      cycleLayer.replaceChildren();

      const digits = String(n).split("");
      const done = cursor >= steps.length;
      const colW = 46;
      const baseX = 166;
      const topY = 82;

      ctx.shape(tableauLayer, "rect", {
        x: 38,
        y: 34,
        width: 346,
        height: 326,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.6,
      });
      ctx.shape(
        tableauLayer,
        "text",
        { x: baseX - 24, y: topY + 28, "text-anchor": "end", "font-size": 28, "font-weight": 800, fill: "var(--ld-blue-ink)" },
        String(d),
      );
      ctx.shape(tableauLayer, "path", {
        d: `M${baseX - 10} ${topY + 34} Q${baseX} ${topY + 18} ${baseX - 8} ${topY + 2} H${baseX + digits.length * colW + 10}`,
        fill: "none",
        stroke: "var(--ink)",
        "stroke-width": 3,
        "stroke-linecap": "round",
      });

      digits.forEach((ch, idx) => {
        ctx.shape(
          tableauLayer,
          "text",
          { x: baseX + idx * colW + 20, y: topY + 28, "text-anchor": "middle", "font-size": 28, "font-weight": 800, fill: "var(--ink)" },
          ch,
        );
      });

      steps.forEach((st, idx) => {
        const showQ = idx < cursor || (idx === cursor && subPhase >= 1);
        const isCurrentQ = idx === cursor && subPhase === 0;
        if (isCurrentQ) {
          ctx.shape(tableauLayer, "rect", {
            x: baseX + st.col * colW + 4,
            y: topY - 36,
            width: 32,
            height: 32,
            rx: 8,
            fill: "var(--ld-amber)",
            stroke: "#d97706",
            "stroke-width": 2,
          });
        }
        ctx.shape(
          tableauLayer,
          "text",
          { x: baseX + st.col * colW + 20, y: topY - 11, "text-anchor": "middle", "font-size": 26, "font-weight": 800, fill: showQ ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" },
          showQ ? String(st.q) : isCurrentQ ? "?" : "",
        );
      });

      let rowY = topY + 62;
      steps.forEach((st, idx) => {
        if (idx > cursor) return;
        const active = idx === cursor;
        const rightEdge = baseX + st.col * colW + 30;

        if (!active || subPhase >= 1) {
          ctx.shape(
            tableauLayer,
            "text",
            { x: rightEdge, y: rowY, "text-anchor": "end", "font-size": 22, "font-weight": 700, fill: "var(--ld-violet-ink)" },
            `− ${st.prod}`,
          );
          ctx.shape(tableauLayer, "line", { x1: rightEdge - 72, y1: rowY + 8, x2: rightEdge + 6, y2: rowY + 8, stroke: "var(--ink)", "stroke-width": 2 });
        }
        rowY += 32;
        if (!active || subPhase >= 2) {
          const brought = !active || subPhase >= 3;
          const label = st.nextDigit !== null && brought ? `${st.rem}${st.nextDigit}` : String(st.rem);
          const xPos = st.nextDigit !== null && brought ? rightEdge + colW : rightEdge;
          ctx.shape(
            tableauLayer,
            "text",
            { x: xPos, y: rowY, "text-anchor": "end", "font-size": 22, "font-weight": 800, fill: active ? "var(--ld-amber-ink)" : "var(--ink)" },
            label,
          );
          if (st.nextDigit !== null && brought) {
            ctx.shape(tableauLayer, "line", {
              x1: baseX + (st.col + 1) * colW + 20,
              y1: topY + 36,
              x2: baseX + (st.col + 1) * colW + 20,
              y2: rowY - 22,
              stroke: "#0284c7",
              "stroke-width": 2,
              "stroke-dasharray": "4 3",
            });
          }
        }
        rowY += 32;
      });

      const dmsb = [
        { k: 0, title: "1. Divide", sub: "How many times?" },
        { k: 1, title: "2. Multiply", sub: "Quotient × divisor" },
        { k: 2, title: "3. Subtract", sub: "Find remainder" },
        { k: 3, title: "4. Bring Down", sub: "Pull next digit" },
      ];
      ctx.shape(cycleLayer, "rect", { x: 400, y: 34, width: 202, height: 326, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(cycleLayer, "text", { x: 501, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "DMSB Cycle");
      dmsb.forEach((item, idx) => {
        const isOn = !done && subPhase === item.k;
        const py = 78 + idx * 64;
        ctx.shape(cycleLayer, "rect", {
          x: 414,
          y: py,
          width: 174,
          height: 52,
          rx: 14,
          fill: isOn ? "#0f6e56" : "var(--surface)",
          stroke: isOn ? "#0f6e56" : "var(--line)",
          "stroke-width": 1.8,
        });
        ctx.shape(cycleLayer, "text", { x: 428, y: py + 22, "font-size": 13.5, "font-weight": 800, fill: isOn ? "#ffffff" : "var(--ink)" }, item.title);
        ctx.shape(cycleLayer, "text", { x: 428, y: py + 40, "font-size": 11.5, "font-weight": 600, fill: isOn ? "#d1fae5" : "var(--muted)" }, item.sub);
      });

      const qWhole = Math.floor(n / d);
      const rFinal = n % d;
      const curSt = steps[cursor];
      ctx.status(
        done
          ? `🌟 Solved! ${n} ÷ ${d} = ${qWhole}${rFinal ? ` R ${rFinal}` : ""}`
          : hintText ||
            (subPhase === 0
              ? `Divide ${curSt.working} ÷ ${d} — tap a digit (0–9)!`
              : `Tap "Next DMSB Step →" to ${dmsb[subPhase].title.slice(3).toLowerCase()}.`),
        done ? "good" : hintText.startsWith("Too") ? "warn" : "",
      );
      addReadout(ctx, [
        ["Problem", `${n} ÷ ${d}`],
        ["Working", done ? "Complete" : `${curSt.working} ÷ ${d}`, "var(--ld-blue-ink)"],
        ["Answer", done ? `${qWhole}${rFinal ? ` R ${rFinal}` : ""}` : "In progress…", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      presets.map((p) =>
        ctx.btn(`${p.n} ÷ ${p.d}`, () => { ctx.sfx.pop(); resetProblem(p.n, p.d); }, { className: "ld-btn-sky" }),
      ),
    );
    const pad = ctx.E("div", { class: "ld-keypad" });
    for (let dig = 0; dig <= 9; dig++) {
      pad.append(ctx.btn(String(dig), () => tryDigit(dig), { className: "ld-btn-amber" }));
    }
    ctx.controls.append(pad);
    ctrlRow(ctx, [
      ctx.btn("Next DMSB Step →", () => {
        if (cursor < steps.length && subPhase === 0) tryDigit(steps[cursor].q);
        else advanceStep();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => { ctx.sfx.whoosh(); resetProblem(n, d); }),
    ]);

    resetProblem(756, 6);
  }

  // 2.4 Zero-in-the-Quotient Guard
  function mountZeroInQuotient(ctx) {
    const cases = [
      { n: 816, d: 4 },
      { n: 3015, d: 5 },
      { n: 624, d: 6 },
      { n: 918, d: 9 },
    ];
    let cIdx = 0;
    let colIdx = 0; // 0..digits.length-1
    let dropZero = false;

    const svg = ctx.svg("Zero placeholder in quotient columns", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const { n, d } = cases[cIdx];
      const digits = String(n).split("").map(Number);
      const colW = 86;
      const startX = 320 - (digits.length * colW) / 2;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `${n} ÷ ${d}: Never skip a 0 column!`);

      let rem = 0;
      const qDigits = [];
      for (let i = 0; i < digits.length; i++) {
        rem = rem * 10 + digits[i];
        const q = Math.floor(rem / d);
        qDigits.push({ digit: digits[i], working: rem, q, nextRem: rem - q * d });
        rem = rem - q * d;
      }

      const placeNames = digits.length === 4 ? ["Th", "H", "T", "O"] : ["H", "T", "O"];
      digits.forEach((dig, i) => {
        const cx = startX + i * colW;
        const info = qDigits[i];
        const revealed = i <= colIdx;
        const isZeroCol = info.q === 0;
        ctx.shape(layer, "rect", {
          x: cx + 4,
          y: 78,
          width: colW - 8,
          height: 222,
          rx: 14,
          fill: revealed && isZeroCol ? (dropZero ? "var(--ld-coral)" : "var(--ld-amber)") : "var(--surface)",
          stroke: i === colIdx ? "#0f6e56" : "var(--line)",
          "stroke-width": i === colIdx ? 2.6 : 1.4,
        });
        ctx.shape(layer, "text", { x: cx + colW / 2, y: 100, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, placeNames[i]);
        ctx.shape(layer, "text", { x: cx + colW / 2, y: 138, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: revealed ? (isZeroCol ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)") : "var(--muted)" }, revealed ? (dropZero && isZeroCol ? "×" : String(info.q)) : "?");
        ctx.shape(layer, "line", { x1: cx + 14, y1: 150, x2: cx + colW - 14, y2: 150, stroke: "var(--ink)", "stroke-width": 2.2 });
        ctx.shape(layer, "text", { x: cx + colW / 2, y: 184, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, String(dig));
        if (revealed) {
          ctx.shape(layer, "text", { x: cx + colW / 2, y: 222, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ld-blue-ink)" }, `work: ${info.working}`);
          ctx.shape(layer, "text", { x: cx + colW / 2, y: 248, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--ld-violet-ink)" }, `−${info.q * d} = ${info.nextRem}`);
        }
      });

      const shownQ = qDigits.slice(0, colIdx + 1).map((x) => (dropZero && x.q === 0 ? "" : String(x.q))).join("");
      const trueQ = Math.floor(n / d);
      const valQ = Number(shownQ || "0");
      ctx.shape(layer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: dropZero ? "var(--ld-red-ink)" : "var(--ld-mint-ink)" },
        dropZero ? `Oops! Dropping 0 gives ${shownQ} (${valQ} × ${d} = ${valQ * d} ≠ ${n})` : `Quotient so far: ${shownQ} (Check: ${trueQ} × ${d} = ${trueQ * d})`);

      ctx.status(dropZero ? `⚠ Dropping 0 shrinks the place value!` : colIdx === digits.length - 1 ? `🌟 Exact! ${n} ÷ ${d} = ${trueQ}` : `Step column by column: 0 holds the tens place!`, dropZero ? "warn" : colIdx === digits.length - 1 ? "good" : "");
      addReadout(ctx, [
        ["Problem", `${n} ÷ ${d}`],
        ["True Q", `${trueQ}`, "var(--ld-mint-ink)"],
        ["Shown", shownQ || "0", dropZero ? "var(--ld-red-ink)" : "var(--ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      cases.map((c, i) =>
        ctx.btn(`${c.n}÷${c.d}`, () => { cIdx = i; colIdx = 0; dropZero = false; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Next Column →", () => {
        const len = String(cases[cIdx].n).length;
        colIdx = Math.min(len - 1, colIdx + 1);
        if (colIdx === len - 1 && !dropZero) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Toggle Skip-0 Bug", () => {
        dropZero = !dropZero;
        colIdx = String(cases[cIdx].n).length - 1;
        if (dropZero) ctx.sfx.boing();
        else ctx.sfx.win();
        render();
      }, { className: "ld-btn-amber" }),
    ]);

    render();
  }

  // 2.5 Two-Digit Divisor Rounding Estimator
  function mountTwoDigitEstimator(ctx) {
    const cases = [
      { n: 348, d: 42 },
      { n: 264, d: 28 },
      { n: 518, d: 74 },
      { n: 415, d: 59 },
    ];
    let cIdx = 0;
    let qTrial = 7;

    const svg = ctx.svg("Two-digit divisor estimation", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 90;
    const trackX1 = 550;
    const trackY = 332;

    const qHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: "q",
      pulse: true,
      attrs: { "aria-label": "Drag trial quotient q" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(1 + ((px - trackX0) / (trackX1 - trackX0)) * 11), 1, 12);
          if (next !== qTrial) {
            qTrial = next;
            const { n, d } = cases[cIdx];
            if (qTrial === Math.floor(n / d)) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const { n, d } = cases[cIdx];
      const roundedD = Math.round(d / 10) * 10;
      const qExact = Math.floor(n / d);
      const rExact = n % d;
      const prod = qTrial * d;
      const diff = n - prod;
      const stateStr = prod > n ? "Too big!" : diff >= d ? "Too small!" : "Just right!";
      const isRight = qTrial === qExact;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `${n} ÷ ${d}   (Round ${d} → ${roundedD} to estimate!)`);

      // Bar comparison: Target N vs qTrial * d
      const maxBar = Math.max(n, prod, 1) * 1.1;
      const barW = 460;
      const nW = (n / maxBar) * barW;
      const pW = (prod / maxBar) * barW;

      ctx.shape(layer, "text", { x: 88, y: 112, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Target Dividend: ${n}`);
      ctx.shape(layer, "rect", { x: 88, y: 122, width: nW, height: 34, rx: 10, fill: "var(--ld-sky)", stroke: "#0284c7", "stroke-width": 2 });

      ctx.shape(layer, "text", { x: 88, y: 194, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Your Try: ${qTrial} × ${d} = ${prod}  (${stateStr})`);
      ctx.shape(layer, "rect", {
        x: 88,
        y: 204,
        width: pW,
        height: 34,
        rx: 10,
        fill: isRight ? "var(--ld-mint)" : prod > n ? "var(--ld-coral)" : "var(--ld-amber)",
        stroke: isRight ? "#0f6e56" : prod > n ? "#dc2626" : "#d97706",
        "stroke-width": 2.2,
      });

      ctx.shape(layer, "text", { x: 320, y: 280, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: isRight ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" },
        isRight ? `🌟 ${n} = ${qExact} × ${d} + ${rExact} (0 ≤ ${rExact} < ${d})` : prod > n ? `Overshot by ${prod - n} — step q down!` : `Leftover ${diff} ≥ ${d} — step q up!`);

      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(qHandle, trackX0 + ((qTrial - 1) / 11) * (trackX1 - trackX0), trackY, isRight ? "#0f6e56" : "#d97706");

      ctx.status(isRight ? `🌟 Spot on! ${n} ÷ ${d} = ${qExact} R ${rExact}` : `${stateStr} Try q near ${Math.floor(n / roundedD)}.`, isRight ? "good" : prod > n ? "warn" : "");
      addReadout(ctx, [
        ["Problem", `${n} ÷ ${d}`],
        ["Rounded", `≈ ${Math.floor(n / roundedD)} (via ${roundedD})`],
        ["Trial q", `${qTrial} × ${d} = ${prod}`, isRight ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
        ["Leftover", `${diff}`],
      ]);
    }

    ctrlRow(
      ctx,
      cases.map((c, i) =>
        ctx.btn(`${c.n}÷${c.d}`, () => { cIdx = i; qTrial = Math.floor(c.n / (Math.round(c.d / 10) * 10)); ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 q", () => { qTrial = clamp(qTrial - 1, 1, 12); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 q", () => { qTrial = clamp(qTrial + 1, 1, 12); ctx.sfx.pop(); render(); }),
      ctx.btn("Best q", () => { qTrial = Math.floor(cases[cIdx].n / cases[cIdx].d); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 2.6 Divisibility Rules Lab (2, 3, 4, 5, 6, 8, 9, 10, 11)
  function mountDivisibilityRules(ctx) {
    let digits = [2, 3, 7, 6];

    const svg = ctx.svg("Divisibility rules interactive digit board", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const val = digits[0] * 1000 + digits[1] * 100 + digits[2] * 10 + digits[3];
      const dSum = digits.reduce((a, b) => a + b, 0);
      const last2 = digits[2] * 10 + digits[3];
      const last3 = digits[1] * 100 + last2;
      const altSum = digits[0] - digits[1] + digits[2] - digits[3];

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 52, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, "Tap any digit card (0–9) to test divisibility!");

      digits.forEach((d, i) => {
        const bx = 132 + i * 96;
        const g = ctx.shape(layer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", { x: bx, y: 68, width: 76, height: 74, rx: 16, fill: "var(--surface)", stroke: "#0284c7", "stroke-width": 2.4 });
        ctx.shape(g, "text", { x: bx + 38, y: 116, "text-anchor": "middle", "font-size": 34, "font-weight": 900, fill: "var(--ink)" }, String(d));
        makeClickable(g, `Increment digit ${i + 1}`, () => {
          digits[i] = (digits[i] + 1) % 10;
          if (i === 0 && digits[0] === 0) digits[0] = 1;
          ctx.sfx.pop();
          render();
        });
      });

      const rules = [
        { k: 2, ok: val % 2 === 0, clue: `Last: ${digits[3]}` },
        { k: 3, ok: dSum % 3 === 0, clue: `Sum: ${dSum}` },
        { k: 4, ok: last2 % 4 === 0, clue: `Last 2: ${last2}` },
        { k: 5, ok: val % 5 === 0, clue: `Ends ${digits[3]}` },
        { k: 6, ok: val % 6 === 0, clue: `2 & 3` },
        { k: 8, ok: last3 % 8 === 0, clue: `Last 3: ${last3}` },
        { k: 9, ok: dSum % 9 === 0, clue: `Sum: ${dSum}` },
        { k: 10, ok: digits[3] === 0, clue: `Ends 0` },
        { k: 11, ok: val % 11 === 0, clue: `Alt: ${altSum}` },
      ];

      rules.forEach((r, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const rx = 50 + col * 184;
        const ry = 160 + row * 66;
        ctx.shape(layer, "rect", {
          x: rx,
          y: ry,
          width: 172,
          height: 54,
          rx: 12,
          fill: r.ok ? "var(--ld-mint)" : "var(--surface)",
          stroke: r.ok ? "#0f6e56" : "var(--line)",
          "stroke-width": r.ok ? 2.2 : 1.4,
        });
        ctx.shape(layer, "text", { x: rx + 14, y: ry + 24, "font-size": 14, "font-weight": 900, fill: r.ok ? "var(--ld-mint-ink)" : "var(--muted)" }, `÷ ${r.k}  ${r.ok ? "✓ YES" : "✗ NO"}`);
        ctx.shape(layer, "text", { x: rx + 14, y: ry + 42, "font-size": 11.5, "font-weight": 700, fill: r.ok ? "var(--ld-mint-ink)" : "var(--muted)" }, r.clue);
      });

      const hits = rules.filter((r) => r.ok).map((r) => r.k);
      ctx.status(`${val} divides cleanly by: ${hits.length ? hits.join(", ") : "none of 2..11"}`, hits.length >= 4 ? "good" : "");
      addReadout(ctx, [
        ["Number", String(val)],
        ["Digit Sum", `${dSum} (÷9: ${dSum % 9 === 0 ? "Yes" : "No"})`],
        ["Alt Sum", `${altSum} (÷11: ${val % 11 === 0 ? "Yes" : "No"})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2376", () => { digits = [2, 3, 7, 6]; ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("2520", () => { digits = [2, 5, 2, 0]; ctx.sfx.win(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("1331", () => { digits = [1, 3, 3, 1]; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("1001", () => { digits = [1, 0, 0, 1]; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);

    render();
  }

  // 2.7 Interpreting Remainders (Round Up / Drop / Share Fraction)
  function mountRemainderInterpretations(ctx) {
    let items = 14;
    let groupSize = 4;
    let context = "bus"; // "bus" | "ribbon" | "brownie"

    const svg = ctx.svg("Real-world remainder interpretation", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 156;
    const trackX1 = 568;
    const trackY = 52;

    const itemHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#0284c7",
      r: 14,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag total items N" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(5 + ((px - trackX0) / (trackX1 - trackX0)) * 20), 5, 25);
          if (next !== items) { items = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const q = Math.floor(items / groupSize);
      const r = items % groupSize;

      panelBox(ctx, layer, 32, 32, 576, 40, { rx: 14 });
      ctx.shape(layer, "text", { x: 48, y: 57, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `Items: ${items}`);
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(itemHandle, trackX0 + ((items - 5) / 20) * (trackX1 - trackX0), trackY);

      panelBox(ctx, layer, 32, 86, 576, 282, { fill: "var(--ld-svg-panel)" });

      let answerStr = "";
      let ruleStr = "";
      if (context === "bus") {
        const vans = Math.ceil(items / groupSize);
        answerStr = `${vans} vans needed (⌈${items}/${groupSize}⌉)`;
        ruleStr = r ? `Round UP! ${r} kid${r > 1 ? "s" : ""} can't be left behind.` : "Every van is full!";
        for (let v = 0; v < vans; v++) {
          const vx = 52 + (v % 4) * 136;
          const vy = 136 + Math.floor(v / 4) * 108;
          const kidsInVan = v < q ? groupSize : r;
          ctx.shape(layer, "rect", { x: vx, y: vy, width: 122, height: 86, rx: 14, fill: v < q ? "var(--ld-sky)" : "var(--ld-amber)", stroke: v < q ? "#0284c7" : "#d97706", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: vx + 61, y: vy + 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `🚌 Van ${v + 1}`);
          ctx.shape(layer, "text", { x: vx + 61, y: vy + 58, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ink)" }, `${kidsInVan} / ${groupSize}`);
        }
      } else if (context === "ribbon") {
        answerStr = `${q} full bows (⌊${items}/${groupSize}⌋)`;
        ruleStr = r ? `Drop remainder! ${r} ft scrap is too short for a bow.` : "Zero scrap ribbon!";
        for (let b = 0; b < q; b++) {
          const bx = 56 + (b % 4) * 132;
          const by = 142 + Math.floor(b / 4) * 90;
          ctx.shape(layer, "rect", { x: bx, y: by, width: 118, height: 64, rx: 14, fill: "var(--ld-mint)", stroke: "#0f6e56", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: bx + 59, y: by + 38, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ld-mint-ink)" }, `🎀 Bow ${b + 1}`);
        }
        if (r > 0) {
          ctx.shape(layer, "rect", { x: 56, y: 318, width: r * 42 + 64, height: 34, rx: 10, fill: "var(--ld-amber)", stroke: "#d97706", "stroke-width": 1.8 });
          ctx.shape(layer, "text", { x: 68, y: 340, "font-size": 13, "font-weight": 800, fill: "var(--ld-amber-ink)" }, `Scrap: ${r} ft`);
        }
      } else {
        answerStr = `${q}${r ? ` + ${r}/${groupSize}` : ""} brownies each`;
        ruleStr = r ? `Split the ${r} extra brownie${r > 1 ? "s" : ""} into ${r}/${groupSize} slices!` : "Whole brownies only!";
        const pw = Math.floor(520 / groupSize);
        for (let f = 0; f < groupSize; f++) {
          const fx = 58 + f * pw;
          ctx.shape(layer, "rect", { x: fx, y: 144, width: pw - 10, height: 184, rx: 14, fill: "var(--surface)", stroke: "#78350f", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: fx + (pw - 10) / 2, y: 168, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Kid ${f + 1}`);
          for (let w = 0; w < q; w++) {
            ctx.shape(layer, "rect", { x: fx + 12, y: 184 + w * 24, width: pw - 34, height: 18, rx: 4, fill: "#92400e" });
          }
          if (r > 0) {
            ctx.shape(layer, "rect", { x: fx + 12, y: 184 + q * 24, width: ((pw - 34) * r) / groupSize, height: 18, rx: 4, fill: "#f59e0b" });
          }
        }
      }

      ctx.shape(layer, "text", { x: 320, y: 112, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--accent)" }, `${answerStr}  —  ${ruleStr}`);
      ctx.status(`${items} ÷ ${groupSize} = ${q} R ${r} → ${answerStr}`, "good");
      addReadout(ctx, [
        ["Division", `${items} ÷ ${groupSize} = ${q} R ${r}`],
        ["Context", context.toUpperCase()],
        ["Decision", answerStr, "var(--ld-mint-ink)"],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "bus", label: "🚌 Round Up" },
        { value: "ribbon", label: "🎀 Drop Rem" },
        { value: "brownie", label: "🍫 Fraction" },
      ],
      context,
      (v) => { context = v; render(); },
    );
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("Group 3", () => { groupSize = 3; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("Group 4", () => { groupSize = 4; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Group 5", () => { groupSize = 5; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);

    render();
  }

  // 2.8 Compatible Numbers Compass
  function mountCompatibleChunks(ctx) {
    let dividend = 342;
    let divisor = 7;

    const svg = ctx.svg("Compatible numbers quotient bracketing", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 56;
    const x1 = 584;
    const axisY = 232;
    const maxVal = 700;

    const divHandle = ctx.handle(handleLayer, x0 + (dividend / maxVal) * (x1 - x0), axisY, {
      color: "#0f6e56",
      r: 14,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag dividend N along benchmark rail" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - x0) / (x1 - x0)) * maxVal), 40, 680);
          if (next !== dividend) { dividend = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const stepTen = divisor * 10;
      const k = Math.floor(dividend / stepTen);
      const loMult = k * stepTen;
      const hiMult = (k + 1) * stepTen;
      const qExact = dividend / divisor;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Bracket ${dividend} ÷ ${divisor} between friendly multiples of 10 × ${divisor} = ${stepTen}`);

      // Highlight bracket zone
      const lx = x0 + (loMult / maxVal) * (x1 - x0);
      const hx = x0 + (Math.min(maxVal, hiMult) / maxVal) * (x1 - x0);
      ctx.shape(layer, "rect", { x: lx, y: axisY - 10, width: Math.max(12, hx - lx), height: 20, rx: 8, fill: "var(--ld-mint)", opacity: 0.85 });

      ctx.shape(layer, "line", { x1: x0, y1: axisY, x2: x1, y2: axisY, stroke: "var(--ink)", "stroke-width": 3 });
      for (let m = 0; m * stepTen <= maxVal; m++) {
        const val = m * stepTen;
        const tx = x0 + (val / maxVal) * (x1 - x0);
        const inBracket = m === k || m === k + 1;
        ctx.shape(layer, "line", { x1: tx, y1: axisY - 12, x2: tx, y2: axisY + 12, stroke: inBracket ? "#0f6e56" : "var(--muted)", "stroke-width": inBracket ? 3 : 1.5 });
        ctx.shape(layer, "text", { x: tx, y: axisY + 34, "text-anchor": "middle", "font-size": 11.5, "font-weight": inBracket ? 900 : 700, fill: inBracket ? "var(--ld-mint-ink)" : "var(--muted)" }, String(val));
        ctx.shape(layer, "text", { x: tx, y: axisY - 20, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: inBracket ? "var(--ld-blue-ink)" : "var(--muted)" }, `${m * 10}×${divisor}`);
      }

      const nx = x0 + (dividend / maxVal) * (x1 - x0);
      moveHandle(divHandle, nx, axisY);
      ctx.shape(layer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--accent)" }, `${k * 10}  ≤  ${dividend} ÷ ${divisor} (= ${qExact.toFixed(2)})  <  ${(k + 1) * 10}`);

      ctx.status(`Compatible bracket: ${loMult} ≤ ${dividend} < ${hiMult} → Q in [${k * 10}, ${(k + 1) * 10})`, "good");
      addReadout(ctx, [
        ["Dividend N", `${dividend}`],
        ["Low Bench", `${loMult} (${k * 10}×${divisor})`],
        ["High Bench", `${hiMult} (${(k + 1) * 10}×${divisor})`],
        ["Quotient", `${Math.floor(qExact)} R ${dividend % divisor}`, "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("÷ 6", () => { divisor = 6; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("÷ 7", () => { divisor = 7; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("÷ 8", () => { divisor = 8; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("÷ 9", () => { divisor = 9; ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);

    render();
  }

  // 2.9 Inverse Multiplication Check (q × d + r = N)
  function mountInverseMultiplicationCheck(ctx) {
    const targets = [
      { n: 53, d: 6 },
      { n: 47, d: 5 },
      { n: 68, d: 7 },
      { n: 85, d: 9 },
    ];
    let tIdx = 0;
    let q = 6;

    const svg = ctx.svg("Inverse multiplication check rectangle plus remainder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 76;
    const oy = 96;
    const cell = 30;

    const qHandle = ctx.handle(handleLayer, ox + q * cell, oy + 100, {
      color: "#0f6e56",
      r: 14,
      hitR: 24,
      label: "q",
      pulse: true,
      attrs: { "aria-label": "Drag quotient q width" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((px - ox) / cell), 1, 14);
          if (next !== q) {
            q = next;
            const { n, d } = targets[tIdx];
            if (q === Math.floor(n / d)) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const { n, d } = targets[tIdx];
      const qGoal = Math.floor(n / d);
      const prod = q * d;
      const diff = n - prod;
      const valid = diff >= 0 && diff < d;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Target N = ${n} · Divisor d = ${d} · Drag q until 0 ≤ remainder < ${d}`);

      const rw = q * cell;
      const rh = d * (cell * 0.72);
      ctx.shape(layer, "rect", {
        x: ox,
        y: oy,
        width: rw,
        height: rh,
        rx: 10,
        fill: valid ? "var(--ld-mint)" : prod > n ? "var(--ld-coral)" : "var(--ld-sky)",
        stroke: valid ? "#0f6e56" : prod > n ? "#dc2626" : "#0284c7",
        "stroke-width": 2.4,
      });
      ctx.shape(layer, "text", { x: ox - 18, y: oy + rh / 2 + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--ld-blue-ink)" }, String(d));
      ctx.shape(layer, "text", { x: ox + rw / 2, y: oy - 10, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ink)" }, `q = ${q}`);
      ctx.shape(layer, "text", { x: ox + rw / 2, y: oy + rh / 2 + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--ink)" }, `${q}×${d} = ${prod}`);

      if (diff > 0 && diff < d * 2) {
        const tailH = Math.min(rh, (diff / d) * rh);
        ctx.shape(layer, "rect", { x: ox + rw + 6, y: oy, width: cell, height: tailH, rx: 8, fill: valid ? "var(--ld-amber)" : "var(--surface)", stroke: "#d97706", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: ox + rw + 6 + cell / 2, y: oy + tailH / 2 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--ld-amber-ink)" }, String(diff));
      }

      ctx.shape(layer, "line", { x1: ox + cell, y1: 312, x2: ox + 14 * cell, y2: 312, stroke: "#0f6e56", "stroke-width": 4, "stroke-linecap": "round", opacity: 0.4 });
      moveHandle(qHandle, ox + rw, 312, valid ? "#0f6e56" : "#d97706");
      ctx.shape(layer, "text", { x: 320, y: 354, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: valid ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" },
        `${q} × ${d} + (${diff}) = ${n}  ${valid ? "✓ Valid!" : diff < 0 ? "(Overshot!)" : `(Leftover ${diff} ≥ ${d})`}`);

      ctx.status(valid ? `🌟 Verified! ${n} = ${q} × ${d} + ${diff}` : `Adjust q toward ${qGoal} so 0 ≤ r < ${d}`, valid ? "good" : diff < 0 ? "warn" : "");
      addReadout(ctx, [
        ["Target N", `${n}`],
        ["q × d", `${q} × ${d} = ${prod}`],
        ["Leftover r", `${diff}`, valid ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(
      ctx,
      targets.map((t, i) =>
        ctx.btn(`${t.n}÷${t.d}`, () => { tIdx = i; q = 5; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 q", () => { q = clamp(q - 1, 1, 14); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 q", () => { q = clamp(q + 1, 1, 14); ctx.sfx.pop(); render(); }),
      ctx.btn("Exact q", () => { q = Math.floor(targets[tIdx].n / targets[tIdx].d); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("long_division", "u2-place-value-division", [
    {
      id: "area-model-box",
      tier: "7-12",
      icon: "🟦",
      title: "Area-Model Box Division",
      prompt: "Split a big dividend into friendly tens and ones rectangles!",
      speech: {
        en: "Drag the divider line to split the big rectangle into easy pieces you can divide in your head!",
        fr: "Déplace la séparation pour découper le grand rectangle en morceaux faciles à diviser !",
        zh: "拖动分割线，把大长方形拆成好算的整百整十块再分别做除法！",
        yue: "拖動分割線，將大長方形拆成好計嘅整百整十塊再逐塊除！",
      },
      biggerIdea: {
        summary: "Division distributes over addition! Splitting 756 into 600 + 156 lets you divide each friendly rectangle by 6 and simply add the widths.",
        formula: "(A + B) ÷ d = (A ÷ d) + (B ÷ d)",
        note: "Drag ✂ left and right to discover different ways to slice the same answer!",
      },
      mount: (ctx) => mountAreaModelBox(wrapCtx(ctx)),
    },
    {
      id: "partial-quotients-tower",
      tier: "7-12",
      icon: "🏗️",
      title: "Partial Quotients Tower",
      prompt: "Chip away easy ×100, ×10, and ×5 chunks until only the remainder stays!",
      speech: {
        en: "Keep chipping off easy multiples of the divisor until what is left is smaller than the divisor!",
        fr: "Retire des paquets faciles du diviseur jusqu'à ce qu'il reste moins que le diviseur !",
        zh: "每次减去好算的几十倍或几倍除数，把部分商叠在一起得到答案！",
        yue: "每次減走好計嘅幾十倍或者幾倍除數，將部分商加埋就係答案！",
      },
      biggerIdea: {
        summary: "With partial quotients, you never have to guess the exact digit on the first try! Chip off 100s, 10s, or 5s in any order and add your chunks up at the end.",
        formula: "N = (q₁ + q₂ + … + qₖ)·d + r",
        note: "Try reaching the same answer using different chunk combinations!",
      },
      mount: (ctx) => mountPartialQuotients(wrapCtx(ctx)),
    },
    {
      id: "long-division-tableau",
      tier: "7-12",
      icon: "✏️",
      title: "Long-Division Tableau",
      prompt: "Step digit-by-digit through Divide, Multiply, Subtract, and Bring Down!",
      speech: {
        en: "Divide, multiply, subtract, and bring down one digit at a time!",
        fr: "Divise, multiplie, soustrais et abaisse un chiffre à la fois !",
        zh: "按照除、乘、减、落下一位的顺序，一步步完成长除法！",
        yue: "跟住除、乘、減、拉落嚟嘅步驟，一步步計好長除法！",
      },
      biggerIdea: {
        summary: "The standard long-division bracket is simply Bundle Packing written down neatly by place value: hundreds first, then tens, then ones.",
        formula: "Divide → Multiply → Subtract → Bring Down",
        note: "Tap any digit 0–9 on the keypad when Divide lights up!",
      },
      mount: (ctx) => mountLongDivisionTableau(wrapCtx(ctx)),
    },
    {
      id: "zero-in-quotient-guard",
      tier: "7-12",
      icon: "0️⃣",
      title: "Zero-in-the-Quotient Guard",
      prompt: "Keep place-value columns aligned when a divisor doesn't fit into a middle digit!",
      speech: {
        en: "When the divisor doesn't fit into a place-value column, write zero so the bigger digits keep their place!",
        fr: "Quand le diviseur ne rentre pas dans une colonne, écris zéro pour garder la bonne valeur de position !",
        zh: "当某一位不够除时，一定要在商的那一位写 0 占位，不能直接跳过！",
        yue: "當某一位唔夠除嗰陣，一定要喺商嗰一位寫 0 佔位，唔可以跳過！",
      },
      biggerIdea: {
        summary: "Writing 0 in the tens column of 816 ÷ 4 = 204 keeps the 2 in the hundreds place (200). Toggle the bug button to see how skipping 0 breaks multiplication!",
        formula: "816 ÷ 4 = 2·100 + 0·10 + 4·1 = 204",
        note: "Test 3015 ÷ 5 and toggle the Skip-0 Bug!",
      },
      mount: (ctx) => mountZeroInQuotient(wrapCtx(ctx)),
    },
    {
      id: "two-digit-divisor-estimator",
      tier: "7-12",
      icon: "🎯",
      title: "Two-Digit Divisor Estimator",
      prompt: "Round a two-digit divisor to estimate the quotient, then adjust up or down!",
      speech: {
        en: "Round the two-digit divisor to the nearest ten to make a smart first guess, then slide q until it fits!",
        fr: "Arrondis le diviseur à la dizaine la plus proche pour estimer le quotient, puis ajuste !",
        zh: "先把两位数除数四舍五入到整十估算试商，再根据余数微调大或调小！",
        yue: "先將兩位數除數四捨五入做整十嚟估計試商，再睇餘數微調！",
      },
      biggerIdea: {
        summary: "Estimating with a rounded divisor like 40 for 42 gets you within 1 of the true quotient right away — then one check tells you whether to nudge q up or down.",
        formula: "q·d ≤ N < (q + 1)·d",
        note: "Watch the bar turn green only when 0 ≤ N − q·d < d!",
      },
      mount: (ctx) => mountTwoDigitEstimator(wrapCtx(ctx)),
    },
    {
      id: "divisibility-rules-sieve",
      tier: "7-12",
      icon: "🔍",
      title: "Divisibility Rules Lab",
      prompt: "Tap digits to test divisibility by 2, 3, 4, 5, 6, 8, 9, and 11 on the fly!",
      speech: {
        en: "Tap any digit tile to watch the digit sum and last-digit tests tell you which numbers divide cleanly!",
        fr: "Touche un chiffre pour voir la somme des chiffres et les derniers chiffres révéler les diviseurs !",
        zh: "点击数字卡片改变数值，即时观察末尾几位数和各位数字和如何判断整除！",
        yue: "撳數字卡改變個數，即刻睇下最尾幾位同各位數字和點樣判斷整除！",
      },
      biggerIdea: {
        summary: "Because 10 ≡ 1 (mod 9) and 10 ≡ −1 (mod 11), powers of 10 vanish or alternate sign! Meanwhile 100 is divisible by 4, so only the last two digits matter for ÷4.",
        formula: "10^k ≡ 1 (mod 9)   ·   10^k ≡ (−1)^k (mod 11)",
        note: "Try 2520 — the smallest number divisible by 1 through 10!",
      },
      mount: (ctx) => mountDivisibilityRules(wrapCtx(ctx)),
    },
    {
      id: "remainder-interpretations",
      tier: "7-12",
      icon: "🚌",
      title: "Interpreting Remainders",
      prompt: "Decide when to round up, drop the remainder, or split leftovers into fractions!",
      speech: {
        en: "The same remainder can round up for vans, drop off for ribbon scraps, or split into brownie fractions!",
        fr: "Le même reste s'arrondit au-dessus pour des bus, s'ignore pour des rubans ou se partage en fractions !",
        zh: "同一个余数在不同生活场景里，有时要进一，有时要舍去，有时要变成分数！",
        yue: "同一個餘數喺唔同生活情境入面，有時要進一，有時要捨去，有時要變成分數！",
      },
      biggerIdea: {
        summary: "Math gives N ÷ d = q R r, and real life tells you how to use r: ceiling ⌈N/d⌉ when nobody can be left behind, floor ⌊N/d⌋ for whole items, or q + r/d when items can be sliced.",
        formula: "Round up: ⌈N/d⌉  ·  Drop: ⌊N/d⌋  ·  Share: q + r/d",
        note: "Drag N and flip between Vans, Ribbons, and Brownies!",
      },
      mount: (ctx) => mountRemainderInterpretations(wrapCtx(ctx)),
    },
    {
      id: "estimating-compatible-chunks",
      tier: "7-12",
      icon: "🧭",
      title: "Compatible Numbers Compass",
      prompt: "Drag N to bracket your quotient between clean multiples of ten!",
      speech: {
        en: "Slide the dividend along the benchmark rail to trap the quotient between two friendly tens!",
        fr: "Fais glisser le dividende sur la règle pour encadrer le quotient entre deux dizaines !",
        zh: "拖动被除数滑块，把商夹在两个最接近的整十倍基准数之间！",
        yue: "拖動被除數滑塊，將商夾喺兩個最接近嘅整十倍基準數之間！",
      },
      biggerIdea: {
        summary: "Before computing an exact quotient, spotting 10k·d ≤ N < 10(k+1)·d tells you the exact tens digit of the answer and protects against wild mistakes.",
        formula: "10k ≤ N/d < 10(k + 1)",
        note: "Switch divisors ÷6, ÷7, ÷8, ÷9 to watch the rail rescale!",
      },
      mount: (ctx) => mountCompatibleChunks(wrapCtx(ctx)),
    },
    {
      id: "inverse-multiplication-check",
      tier: "7-12",
      icon: "🔄",
      title: "Quotient × Divisor Check",
      prompt: "Drag q to rebuild N = q × d + r as a rectangle plus remainder tail!",
      speech: {
        en: "Check any division by multiplying quotient times divisor and adding the small remainder tail!",
        fr: "Vérifie toute division en multipliant le quotient par le diviseur puis en ajoutant le reste !",
        zh: "把商乘以除数拼成矩形，再加上剩下的余数尾巴，就能验算除法对不对！",
        yue: "將商乘以除數砌成長方形，再加埋剩低嘅餘數尾巴，就可以驗算除法！",
      },
      biggerIdea: {
        summary: "Euclidean division guarantees there is one and only one pair (q, r) with N = q·d + r and 0 ≤ r < d. If your rectangle leaves r ≥ d or overshoots N, q must move!",
        formula: "N = q × d + r   with   0 ≤ r < d",
        note: "Slide q until the amber tail shrinks below d!",
      },
      mount: (ctx) => mountInverseMultiplicationCheck(wrapCtx(ctx)),
    },
  ]);
})();
