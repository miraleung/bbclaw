/* Statistics · Data Garden — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };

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
    const row = ctx.E("div", { class: "stat-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  // Standard Normal PDF, CDF (Abramowitz & Stegun), and Box-Muller Gaussian
  function normPdf(x, mu = 0, sig = 1) {
    const z = (x - mu) / sig;
    return Math.exp(-0.5 * z * z) / (sig * Math.sqrt(2 * Math.PI));
  }

  function normCdf(x) {
    const s = x < 0 ? -1 : 1;
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const poly =
      t *
      (0.31938153 +
        t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    const cdf = 1 - normPdf(Math.abs(x), 0, 1) * poly;
    return s > 0 ? cdf : 1 - cdf;
  }

  function randNorm() {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function lgamma(z) {
    const g = 7;
    const p = [
      0.99999999999980993, 676.5203681218851, -1259.1392167224028,
      771.32342877765313, -176.61502916214059, 12.507343278686905,
      -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
    z -= 1;
    let x = p[0];
    for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  function betaPdf(x, a, b) {
    if (x <= 0.002 || x >= 0.998) return 0;
    const logB = lgamma(a) + lgamma(b) - lgamma(a + b);
    return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logB);
  }

  function medianOf(arr) {
    if (!arr.length) return 0;
    const s = [...arr].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  // 1. 3-6: Data Garden Tally & Die Bars
  function mountDataGardenTally(ctx) {
    const svg = ctx.svg("Flower bar chart of die rolls 1 to 6 with balance point", "0 0 640 400");
    ctx.stage.append(svg);

    let data = [1, 2, 2, 4, 6];
    const palette = ["#f97316", "#eab308", "#84cc16", "#10b981", "#0284c7", "#8b5cf6"];

    const chartLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});

    function plant(n) {
      data = [...data, n].slice(-100);
      ctx.sfx.tone(240 + n * 48, 0.08);
      render();
    }

    function render() {
      chartLayer.replaceChildren();
      btnLayer.replaceChildren();

      const counts = Array.from({ length: 6 }, (_, i) => data.filter((v) => v === i + 1).length);
      const maxCount = Math.max(4, ...counts);
      const baseY = 306;
      const topY = 66;
      const maxH = baseY - topY; // 240
      const startX = 96;
      const colStep = 82;

      // Baseline plank (seesaw beam for mean balance!)
      ctx.shape(chartLayer, "line", {
        x1: 66,
        y1: baseY,
        x2: 574,
        y2: baseY,
        stroke: "var(--ink)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      counts.forEach((cnt, i) => {
        const cx = startX + i * colStep;
        const h = (cnt / maxCount) * maxH;
        const barTop = baseY - h;

        // Interactive column hit area
        const g = ctx.shape(btnLayer, "g", {
          class: "stat-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Plant flower of height ${i + 1}`,
        });
        ctx.shape(g, "rect", {
          x: cx - 32,
          y: topY - 10,
          width: 64,
          height: maxH + 52,
          rx: 12,
          fill: "transparent",
        });
        g.addEventListener("click", () => plant(i + 1));

        // Stem/bar
        if (cnt > 0) {
          ctx.shape(chartLayer, "rect", {
            x: cx - 26,
            y: barTop,
            width: 52,
            height: h,
            rx: 11,
            fill: palette[i],
            stroke: "var(--ink)",
            "stroke-width": 1.5,
          });
          // Flower petals at bar top
          ctx.shape(chartLayer, "circle", { cx, cy: Math.max(42, barTop - 10), r: 10.5, fill: "var(--surface-lowest)", stroke: palette[i], "stroke-width": 2.5 });
          ctx.shape(
            chartLayer,
            "text",
            { x: cx, y: Math.max(46, barTop - 6), "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--ink)" },
            cnt,
          );
        }

        // Die label beneath baseline
        ctx.shape(chartLayer, "rect", {
          x: cx - 19,
          y: baseY + 14,
          width: 38,
          height: 30,
          rx: 9,
          fill: "var(--surface-lowest)",
          stroke: palette[i],
          "stroke-width": 2,
        });
        ctx.shape(
          chartLayer,
          "text",
          { x: cx, y: baseY + 34, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--ink)" },
          i + 1,
        );
      });

      if (!data.length) {
        ctx.status("Garden is empty! Tap a flower column 1–6 or 🎲 Roll 20 to plant!");
        addReadout(ctx, [
          ["Flowers (n)", "0"],
          ["Fair Share (Mean)", "—"],
          ["Middle (Median)", "—"],
        ]);
        return;
      }

      const n = data.length;
      const mean = data.reduce((a, b) => a + b, 0) / n;
      const med = medianOf(data);
      const meanX = startX + (mean - 1) * colStep;
      const medX = startX + (med - 1) * colStep;

      // Mean fulcrum triangle
      ctx.shape(chartLayer, "polygon", {
        points: `${meanX},${baseY + 2} ${meanX - 13},${baseY + 22} ${meanX + 13},${baseY + 22}`,
        fill: "#dc5434",
      });
      ctx.shape(
        chartLayer,
        "text",
        { x: meanX, y: baseY + 58, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--warn-ink)" },
        `▲ Mean ${fmt(mean)}`,
      );

      // Median star badge above
      ctx.shape(
        chartLayer,
        "text",
        { x: medX, y: 42, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent)" },
        `★ Median ${med}`,
      );

      ctx.status(`Planted ${n} flowers! Notice how the orange triangle balances every column's weight.`);
      addReadout(ctx, [
        ["Flowers (n)", String(n)],
        ["Fair Share (Mean)", fmt(mean), "#dc5434"],
        ["Middle (Median)", String(med), "#0f6e56"],
        ["Range", `${Math.min(...data)} – ${Math.max(...data)}`],
      ]);
    }

    const dieGrid = ctx.E("div", { class: "stat-die-grid" });
    for (let n = 1; n <= 6; n++) {
      dieGrid.append(
        ctx.btn(`🌷 ${n}`, () => plant(n), {
          ariaLabel: `Add height ${n}`,
          className: "stat-btn-mint",
        }),
      );
    }
    ctx.controls.append(dieGrid);

    ctrlRow(ctx, [
      ctx.btn("🎲 Roll 20", () => {
        const rolls = Array.from({ length: 20 }, () => 1 + Math.floor(Math.random() * 6));
        data = [...data, ...rolls].slice(-100);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("↶ Undo", () => {
        data.pop();
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
      ctx.btn("↺ Clear", () => {
        data = [];
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-coral" }),
    ]);

    render();
  }

  // 2. 3-6: Fair & Unfair Spinners
  function mountSpinners(ctx) {
    const svg = ctx.svg("Fair and unfair sector spinner wheel with tally bars", "0 0 640 400");
    ctx.stage.append(svg);

    const wheels = {
      fair: {
        label: "Fair (1/3 each)",
        probs: [1 / 3, 1 / 3, 1 / 3],
      },
      gold: {
        label: "Lucky Gold (1/2)",
        probs: [0.25, 0.5, 0.25],
      },
      rare: {
        label: "Rare Mint (1/6)",
        probs: [0.5, 1 / 3, 1 / 6],
      },
    };
    const colors = ["#ec4899", "#eab308", "#10b981"];
    const names = ["🌸 Pink", "🌻 Gold", "🍀 Mint"];

    let wheelId = "fair";
    let counts = [0, 0, 0];
    let pointerAngle = -Math.PI / 2;
    let rafId = null;
    let spinning = false;

    const wheelLayer = ctx.shape(svg, "g", {});
    const barLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const needleLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function sectorForAngle(ang, probs) {
      const norm = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      let acc = 0;
      for (let i = 0; i < probs.length; i++) {
        acc += probs[i] * 2 * Math.PI;
        if (norm <= acc + 1e-6) return i;
      }
      return probs.length - 1;
    }

    function spinOnce(animated = true) {
      if (spinning) return;
      const spec = wheels[wheelId];
      const delta = 4 * Math.PI + Math.random() * 2 * Math.PI;
      const start = pointerAngle;
      const target = start + delta;
      if (!animated) {
        pointerAngle = target;
        const idx = sectorForAngle(pointerAngle, spec.probs);
        counts[idx]++;
        render();
        return;
      }
      spinning = true;
      const t0 = performance.now();
      const dur = 520;
      function step(now) {
        const u = clamp((now - t0) / dur, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        pointerAngle = start + delta * ease;
        drawNeedle();
        if (u < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          spinning = false;
          rafId = null;
          const idx = sectorForAngle(pointerAngle, spec.probs);
          counts[idx]++;
          ctx.sfx.chime();
          ctx.status(`Landed on ${names[idx]}! Compare the bar heights to the dashed wheel lines.`);
          render();
        }
      }
      ctx.sfx.whoosh();
      rafId = requestAnimationFrame(step);
    }

    function drawNeedle() {
      needleLayer.replaceChildren();
      const cx = 176;
      const cy = 200;
      const nx = cx + 96 * Math.cos(pointerAngle);
      const ny = cy + 96 * Math.sin(pointerAngle);
      ctx.shape(needleLayer, "line", {
        x1: cx,
        y1: cy,
        x2: nx,
        y2: ny,
        stroke: "#0f172a",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });
      ctx.shape(needleLayer, "circle", { cx: nx, cy: ny, r: 7, fill: "#ffffff", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(needleLayer, "circle", { cx, cy, r: 12, fill: "#0f172a" });
    }

    function render() {
      wheelLayer.replaceChildren();
      barLayer.replaceChildren();

      const spec = wheels[wheelId];
      const cx = 176;
      const cy = 200;
      const r = 114;

      // Draw 3 pie sectors (clickable to spin!)
      const clickWheel = ctx.shape(wheelLayer, "g", {
        class: "stat-svg-btn",
        role: "button",
        tabindex: 0,
        "aria-label": "Tap spinner wheel to spin once",
      });
      let ang = 0;
      spec.probs.forEach((p, i) => {
        const span = p * 2 * Math.PI;
        const a1 = ang;
        const a2 = ang + span;
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const x2 = cx + r * Math.cos(a2);
        const y2 = cy + r * Math.sin(a2);
        const large = span > Math.PI ? 1 : 0;
        ctx.shape(clickWheel, "path", {
          d: `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
          fill: colors[i],
          stroke: "#ffffff",
          "stroke-width": 3,
        });
        const mid = a1 + span / 2;
        ctx.shape(
          clickWheel,
          "text",
          {
            x: cx + r * 0.62 * Math.cos(mid),
            y: cy + r * 0.62 * Math.sin(mid) + 5,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 900,
            fill: "#ffffff",
          },
          `${Math.round(p * 100)}%`,
        );
        ang = a2;
      });
      clickWheel.addEventListener("click", () => spinOnce(true));

      // Right panel: empirical vs theoretical bars
      const total = counts[0] + counts[1] + counts[2];
      ctx.shape(barLayer, "rect", {
        x: 334,
        y: 54,
        width: 266,
        height: 290,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--line-strong)",
        "stroke-width": 2,
      });
      ctx.shape(
        barLayer,
        "text",
        { x: 467, y: 82, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `Spins: ${total} (Dashed = Wheel Share)`,
      );

      const baseY = 304;
      const chartH = 190;
      counts.forEach((cnt, i) => {
        const bx = 368 + i * 82;
        const empP = total ? cnt / total : 0;
        const barH = empP * chartH;
        const theoY = baseY - spec.probs[i] * chartH;

        ctx.shape(barLayer, "rect", {
          x: bx,
          y: baseY - barH,
          width: 44,
          height: barH,
          rx: 8,
          fill: colors[i],
        });
        ctx.shape(barLayer, "line", {
          x1: bx - 8,
          y1: theoY,
          x2: bx + 52,
          y2: theoY,
          stroke: "#0f172a",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 3",
        });
        ctx.shape(
          barLayer,
          "text",
          { x: bx + 22, y: baseY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" },
          names[i].split(" ")[0],
        );
        ctx.shape(
          barLayer,
          "text",
          { x: bx + 22, y: Math.max(98, baseY - barH - 7), "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" },
          total ? `${Math.round(empP * 100)}%` : "0%",
        );
      });

      drawNeedle();
      addReadout(ctx, [
        ["Spinner", spec.label],
        ["Total Spins", String(total)],
        ["Counts (P/G/M)", `${counts[0]} / ${counts[1]} / ${counts[2]}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "fair", label: "Fair 1/3" },
          { value: "gold", label: "Gold 1/2" },
          { value: "rare", label: "Mint 1/6" },
        ],
        wheelId,
        (v) => {
          wheelId = v;
          counts = [0, 0, 0];
          render();
        },
      ),
    ]);

    ctrlRow(ctx, [
      ctx.btn("🌀 Spin 1×", () => spinOnce(true), { primary: true }),
      ctx.btn("🌀 Spin 10×", () => {
        if (spinning) return;
        const spec = wheels[wheelId];
        for (let k = 0; k < 10; k++) {
          const r = Math.random();
          let acc = 0;
          let hit = 2;
          for (let i = 0; i < 3; i++) {
            acc += spec.probs[i];
            if (r <= acc) {
              hit = i;
              break;
            }
          }
          counts[hit]++;
        }
        pointerAngle += 3.2 * Math.PI;
        ctx.sfx.win();
        ctx.status("10 spins added! Big wheels win more often in the long run.");
        render();
      }, { className: "stat-btn-amber" }),
      ctx.btn("↺ Reset", () => {
        counts = [0, 0, 0];
        ctx.sfx.pop();
        render();
      }),
    ]);

    ctx.status("Tap the spinner wheel or Spin 10× to watch tallies match the slice sizes!");
    render();
  }

  // 3. 7-12: Mean vs Median Outlier Drag (dragChapter!)
  function mountOutlierDrag(ctx) {
    const svg = ctx.svg("Number line with draggable outlier showing mean chasing outlier while median stays put", "0 0 640 400");
    ctx.stage.append(svg);

    let baseDots = [2, 3, 4, 4, 5, 6, 7];
    let outlier = 8;

    const lineY = 232;
    const minX = 64;
    const maxX = 576;
    const toPx = (v) => minX + (v / 20) * (maxX - minX);
    const toVal = (px) => clamp(Math.round(((px - minX) / (maxX - minX)) * 20 * 2) / 2, 0, 20);

    const staticLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const outHandle = ctx.handle(handleLayer, toPx(outlier), lineY - 34, {
      color: "#d97706",
      r: 14,
      label: "★",
      pulse: true,
      attrs: { "aria-label": "Drag outlier dot right or left" },
      onDrag: {
        onMove: (px) => {
          const next = toVal(px);
          if (next !== outlier) {
            outlier = next;
            ctx.sfx.tone(240 + outlier * 18, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      staticLayer.replaceChildren();

      const all = [...baseDots, outlier];
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      const med = medianOf(all);

      // Number line [0..20]
      ctx.shape(staticLayer, "line", { x1: minX, y1: lineY, x2: maxX, y2: lineY, stroke: "var(--ink)", "stroke-width": 3.5 });
      for (let v = 0; v <= 20; v += 2) {
        const xx = toPx(v);
        ctx.shape(staticLayer, "line", { x1: xx, y1: lineY - 8, x2: xx, y2: lineY + 8, stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(
          staticLayer,
          "text",
          { x: xx, y: lineY + 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--ink)" },
          v,
        );
      }

      // Stack fixed base dots cleanly
      const freq = new Map();
      baseDots.forEach((v) => {
        const cnt = freq.get(v) || 0;
        freq.set(v, cnt + 1);
        ctx.shape(staticLayer, "circle", {
          cx: toPx(v),
          cy: lineY - 22 - cnt * 24,
          r: 10,
          fill: "#0284c7",
          stroke: "#ffffff",
          "stroke-width": 2,
        });
      });

      // Outlier tether line & label
      const ox = toPx(outlier);
      ctx.shape(staticLayer, "line", { x1: ox, y1: lineY, x2: ox, y2: lineY - 34, stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      ctx.shape(
        staticLayer,
        "text",
        { x: ox, y: lineY - 60, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cat-words-ink)" },
        `Outlier = ${fmt(outlier, 1)}`,
      );

      // Mean fulcrum below vs Median pin above
      const mx = toPx(mean);
      const mdx = toPx(med);
      ctx.shape(staticLayer, "polygon", {
        points: `${mx},${lineY + 2} ${mx - 12},${lineY + 22} ${mx + 12},${lineY + 22}`,
        fill: "#dc5434",
      });
      ctx.shape(
        staticLayer,
        "text",
        { x: mx, y: lineY + 52, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--warn-ink)" },
        `Mean = ${fmt(mean)}`,
      );

      ctx.shape(staticLayer, "rect", {
        x: mdx - 46,
        y: 62,
        width: 92,
        height: 28,
        rx: 14,
        fill: "#0f6e56",
      });
      ctx.shape(
        staticLayer,
        "text",
        { x: mdx, y: 80, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "#ffffff" },
        `Median = ${fmt(med)}`,
      );
      ctx.shape(staticLayer, "line", { x1: mdx, y1: 90, x2: mdx, y2: lineY, stroke: "#0f6e56", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      moveHandle(outHandle, ox, lineY - 34);

      const gap = Math.abs(mean - med);
      ctx.status(
        gap >= 1.5
          ? `Look! The outlier pulled Mean to ${fmt(mean)}, while Median stayed calm at ${fmt(med)}!`
          : "Drag the orange ★ dot far right toward 20 and watch Mean chase it!",
        gap >= 1.5 ? "good" : "",
      );
      addReadout(ctx, [
        ["Outlier Value", fmt(outlier, 1), "#d97706"],
        ["Mean (Chases!)", fmt(mean), "#dc5434"],
        ["Median (Steady!)", fmt(med), "#0f6e56"],
        ["Mean − Median", fmt(mean - med)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🚀 Toss Outlier to 20", () => {
        outlier = 20;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("⚖️ Bring Back to 5", () => {
        outlier = 5;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("🎲 New Cluster", () => {
        baseDots = Array.from({ length: 7 }, () => 2 + Math.floor(Math.random() * 6)).sort((a, b) => a - b);
        outlier = baseDots[6] + 1;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 4. 7-12: Boxplot, IQR & Spread
  function mountBoxplotIqr(ctx) {
    const svg = ctx.svg("Boxplot with Q1, Median, Q3, whiskers and 1.5 IQR outlier fence", "0 0 640 400");
    ctx.stage.append(svg);

    const presets = {
      tight: [6, 7, 7, 8, 8, 9, 9, 10, 11],
      spread: [2, 4, 5, 7, 8, 10, 12, 14, 15],
      skewed: [3, 4, 4, 5, 6, 7, 8, 9, 18],
    };
    let preset = "tight";
    let base = presets.tight.slice(0, 8);
    let topVal = presets.tight[8];

    const minX = 64;
    const maxX = 576;
    const toPx = (v) => minX + (v / 22) * (maxX - minX);
    const toVal = (px) => clamp(Math.round(((px - minX) / (maxX - minX)) * 22 * 2) / 2, 1, 22);

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const topHandle = ctx.handle(handleLayer, toPx(topVal), 282, {
      color: "#7c3aed",
      r: 13,
      label: "↑",
      pulse: true,
      attrs: { "aria-label": "Drag highest value along number line" },
      onDrag: {
        onMove: (px) => {
          const next = toVal(px);
          if (next !== topVal) {
            topVal = next;
            ctx.sfx.tone(260 + topVal * 14, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const sorted = [...base, topVal].sort((a, b) => a - b);
      const q1 = medianOf(sorted.slice(0, 4));
      const med = sorted[4];
      const q3 = medianOf(sorted.slice(5));
      const iqr = q3 - q1;
      const hiFence = q3 + 1.5 * iqr;
      const loFence = q1 - 1.5 * iqr;
      const inliers = sorted.filter((v) => v >= loFence && v <= hiFence);
      const outliers = sorted.filter((v) => v < loFence || v > hiFence);
      const wLo = inliers.length ? inliers[0] : sorted[0];
      const wHi = inliers.length ? inliers[inliers.length - 1] : sorted[sorted.length - 1];

      // Axis
      const axisY = 326;
      ctx.shape(plotLayer, "line", { x1: minX, y1: axisY, x2: maxX, y2: axisY, stroke: "var(--ink)", "stroke-width": 2.5 });
      for (let v = 0; v <= 22; v += 2) {
        const xx = toPx(v);
        ctx.shape(plotLayer, "line", { x1: xx, y1: axisY - 6, x2: xx, y2: axisY + 6, stroke: "var(--ink)", "stroke-width": 1.5 });
        ctx.shape(plotLayer, "text", { x: xx, y: axisY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, v);
      }

      // 1.5xIQR outlier fence
      if (hiFence <= 22) {
        const fx = toPx(hiFence);
        ctx.shape(plotLayer, "line", { x1: fx, y1: 68, x2: fx, y2: 262, stroke: "#dc2626", "stroke-width": 2, "stroke-dasharray": "6 4" });
        ctx.shape(
          plotLayer,
          "text",
          { x: clamp(fx, 96, 540), y: 58, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--warn-ink)" },
          `Fence ${fmt(hiFence, 1)}`,
        );
      }

      // Boxplot geometry at y = 160
      const by = 160;
      const x1 = toPx(q1);
      const xm = toPx(med);
      const x3 = toPx(q3);
      const xLo = toPx(wLo);
      const xHi = toPx(wHi);

      // Whiskers
      ctx.shape(plotLayer, "line", { x1: xLo, y1: by, x2: x1, y2: by, stroke: "#0f6e56", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: x3, y1: by, x2: xHi, y2: by, stroke: "#0f6e56", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: xLo, y1: by - 20, x2: xLo, y2: by + 20, stroke: "#0f6e56", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: xHi, y1: by - 20, x2: xHi, y2: by + 20, stroke: "#0f6e56", "stroke-width": 3.5 });

      // IQR Box
      ctx.shape(plotLayer, "rect", {
        x: x1,
        y: by - 42,
        width: Math.max(8, x3 - x1),
        height: 84,
        rx: 10,
        fill: "#d4f3e5",
        stroke: "#0f6e56",
        "stroke-width": 3,
      });
      ctx.shape(plotLayer, "line", { x1: xm, y1: by - 42, x2: xm, y2: by + 42, stroke: "#d97706", "stroke-width": 4.5 });

      // Labels for Q1, Med, Q3
      ctx.shape(plotLayer, "text", { x: x1, y: by - 52, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent)" }, `Q1 ${fmt(q1, 1)}`);
      ctx.shape(plotLayer, "text", { x: xm, y: by + 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--cat-words-ink)" }, `Med ${fmt(med, 1)}`);
      ctx.shape(plotLayer, "text", { x: x3, y: by - 52, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent)" }, `Q3 ${fmt(q3, 1)}`);

      // Outlier stars on boxplot line
      outliers.forEach((ov) => {
        const ox = toPx(ov);
        ctx.shape(plotLayer, "circle", { cx: ox, cy: by, r: 9, fill: "#fee2e2", stroke: "#dc2626", "stroke-width": 3 });
        ctx.shape(plotLayer, "text", { x: ox, y: by - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "var(--warn-ink)" }, "Outlier!");
      });

      // Data dots along y = 282
      base.forEach((v) => {
        ctx.shape(plotLayer, "circle", { cx: toPx(v), cy: 282, r: 7, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 1.5 });
      });

      moveHandle(topHandle, toPx(topVal), 282, outliers.length ? "#dc2626" : "#7c3aed");

      ctx.status(
        outliers.length
          ? `Outlier detected past 1.5×IQR fence (${fmt(hiFence, 1)}) — notice the middle box IQR stays sturdy!`
          : "Drag the purple ↑ dot right past the red dashed 1.5×IQR fence!",
        outliers.length ? "warn" : "",
      );
      addReadout(ctx, [
        ["5-Number Summary", `${wLo} · ${fmt(q1, 1)} · ${fmt(med, 1)} · ${fmt(q3, 1)} · ${sorted[8]}`],
        ["IQR (Q3 − Q1)", fmt(iqr, 1), "#0f6e56"],
        ["Upper Fence", fmt(hiFence, 1), "#dc2626"],
        ["Outliers", outliers.length ? outliers.map((v) => fmt(v, 1)).join(", ") : "None"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "tight", label: "Tight" },
          { value: "spread", label: "Spread" },
          { value: "skewed", label: "Outlier" },
        ],
        preset,
        (v) => {
          preset = v;
          base = presets[v].slice(0, 8);
          topVal = presets[v][8];
          render();
        },
      ),
    ]);

    render();
  }

  // 5. HS: Normal, Binomial & Poisson Explorer
  function mountDistributions(ctx) {
    const svg = ctx.svg("Normal bell curve with 68-95-99.7 bands, Binomial, and Poisson distributions", "0 0 640 400");
    ctx.stage.append(svg);

    let dist = "normal"; // normal | binomial | poisson
    let mu = 0;
    let sigma = 1.0;
    let binN = 12;
    let binP = 0.5;
    let lam = 4;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 66;
    const maxX = 574;
    const baseY = 322;
    const normToPx = (x) => 320 + x * 62; // x in [-4, 4] -> [72, 568]
    const pxToMu = (px) => clamp(Math.round(((px - 320) / 62) * 10) / 10, -2, 2);
    const sigToY = (s) => clamp(baseY - normPdf(0, 0, s) * 290, 56, 260);
    const yToSig = (py) => clamp(Math.round((1 / (Math.max(0.08, (baseY - py) / 290) * Math.sqrt(2 * Math.PI))) * 10) / 10, 0.5, 1.8);

    const peakHandle = ctx.handle(handleLayer, normToPx(mu), sigToY(sigma), {
      color: "#0284c7",
      r: 13,
      label: "μ",
      pulse: true,
      attrs: { "aria-label": "Drag bell peak to change mean and standard deviation" },
      onDrag: {
        onMove: (px, py) => {
          if (dist === "normal") {
            mu = pxToMu(px);
            sigma = yToSig(py);
          } else if (dist === "binomial") {
            binP = clamp(Math.round(((px - minX) / (maxX - minX)) * 10) / 10, 0.1, 0.9);
          } else {
            lam = clamp(Math.round(((px - minX) / (maxX - minX)) * 11 + 1), 1, 12);
          }
          ctx.sfx.tone(260 + (mu + 2) * 40, 0.05);
          render();
        },
      },
    });

    function choose(n, k) {
      let res = 1;
      for (let i = 1; i <= k; i++) res = (res * (n - i + 1)) / i;
      return res;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--ink)", "stroke-width": 2.5 });

      if (dist === "normal") {
        // 3 sigma shaded zones
        const bands = [
          [3, "rgba(2, 132, 199, 0.13)", "99.7% (±3σ)"],
          [2, "rgba(2, 132, 199, 0.22)", "95% (±2σ)"],
          [1, "rgba(2, 132, 199, 0.36)", "68% (±1σ)"],
        ];
        bands.forEach(([k, fill]) => {
          const pts = [];
          const xLo = clamp(mu - k * sigma, -4, 4);
          const xHi = clamp(mu + k * sigma, -4, 4);
          pts.push([normToPx(xLo), baseY]);
          for (let i = 0; i <= 40; i++) {
            const x = xLo + (i / 40) * (xHi - xLo);
            pts.push([normToPx(x), Math.max(44, baseY - normPdf(x, mu, sigma) * 290)]);
          }
          pts.push([normToPx(xHi), baseY]);
          ctx.shape(plotLayer, "path", { d: pathFromPoints(pts) + " Z", fill });
        });

        // Main bell curve
        const curve = [];
        for (let i = 0; i <= 100; i++) {
          const x = -4 + (i / 100) * 8;
          curve.push([normToPx(x), Math.max(44, baseY - normPdf(x, mu, sigma) * 290)]);
        }
        ctx.shape(plotLayer, "path", { d: pathFromPoints(curve), fill: "none", stroke: "#0369a1", "stroke-width": 3.5 });

        for (let x = -4; x <= 4; x++) {
          const px = normToPx(x);
          ctx.shape(plotLayer, "line", { x1: px, y1: baseY - 5, x2: px, y2: baseY + 5, stroke: "var(--ink)", "stroke-width": 1.5 });
          ctx.shape(plotLayer, "text", { x: px, y: baseY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, x);
        }

        ctx.shape(
          plotLayer,
          "text",
          { x: 320, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cat-numbers)" },
          "Empirical Rule: 68% (±1σ) · 95% (±2σ) · 99.7% (±3σ)",
        );

        moveHandle(peakHandle, normToPx(mu), sigToY(sigma), "#0284c7");
        const lbl = peakHandle.querySelector("text");
        if (lbl) lbl.textContent = "μ";

        ctx.status(`Drag the peak left/right for μ (${fmt(mu, 1)}) and up/down for σ (${fmt(sigma, 1)})!`);
        addReadout(ctx, [
          ["Distribution", `Normal N(${fmt(mu, 1)}, ${fmt(sigma, 1)}²)`],
          ["68% Band (±1σ)", `[${fmt(mu - sigma, 1)}, ${fmt(mu + sigma, 1)}]`, "#0369a1"],
          ["95% Band (±2σ)", `[${fmt(mu - 2 * sigma, 1)}, ${fmt(mu + 2 * sigma, 1)}]`],
        ]);
      } else if (dist === "binomial") {
        const probs = Array.from({ length: binN + 1 }, (_, k) => choose(binN, k) * Math.pow(binP, k) * Math.pow(1 - binP, binN - k));
        const maxP = Math.max(0.15, ...probs);
        const w = (maxX - minX) / (binN + 1);
        probs.forEach((p, k) => {
          const h = (p / maxP) * 230;
          const bx = minX + k * w + 3;
          ctx.shape(plotLayer, "rect", {
            x: bx,
            y: baseY - h,
            width: Math.max(8, w - 6),
            height: h,
            rx: 5,
            fill: "#10b981",
            stroke: "#065f46",
            "stroke-width": 1.2,
          });
          if (binN <= 12 || k % 2 === 0) {
            ctx.shape(plotLayer, "text", { x: bx + Math.max(4, (w - 6) / 2), y: baseY + 22, "text-anchor": "middle", "font-size": 11.5, fill: "var(--ink)" }, k);
          }
        });
        const mean = binN * binP;
        const sd = Math.sqrt(binN * binP * (1 - binP));
        const hx = minX + binP * (maxX - minX);
        moveHandle(peakHandle, hx, baseY, "#0f6e56");
        const lbl = peakHandle.querySelector("text");
        if (lbl) lbl.textContent = "p";
        ctx.status(`Binomial(${binN}, p=${fmt(binP, 1)}): drag p along the axis to tilt coin odds!`);
        addReadout(ctx, [
          ["Distribution", `Binomial(n=${binN}, p=${fmt(binP, 1)})`],
          ["Mean (np)", fmt(mean), "#0f6e56"],
          ["Std Dev √(npq)", fmt(sd)],
        ]);
      } else {
        const maxK = 18;
        const probs = [];
        let fact = 1;
        for (let k = 0; k <= maxK; k++) {
          if (k > 1) fact *= k;
          probs.push((Math.pow(lam, k) * Math.exp(-lam)) / fact);
        }
        const maxP = Math.max(0.15, ...probs);
        const w = (maxX - minX) / (maxK + 1);
        probs.forEach((p, k) => {
          const h = (p / maxP) * 230;
          const bx = minX + k * w + 2;
          ctx.shape(plotLayer, "rect", {
            x: bx,
            y: baseY - h,
            width: Math.max(8, w - 4),
            height: h,
            rx: 5,
            fill: "#8b5cf6",
            stroke: "#4c1d95",
            "stroke-width": 1.2,
          });
          if (k % 2 === 0) {
            ctx.shape(plotLayer, "text", { x: bx + Math.max(4, (w - 4) / 2), y: baseY + 22, "text-anchor": "middle", "font-size": 11, fill: "var(--ink)" }, k);
          }
        });
        const hx = minX + ((lam - 1) / 11) * (maxX - minX);
        moveHandle(peakHandle, hx, baseY, "#7c3aed");
        const lbl = peakHandle.querySelector("text");
        if (lbl) lbl.textContent = "λ";
        ctx.status(`Poisson(λ=${lam}): drag λ right — notice Mean = Variance = ${lam}!`);
        addReadout(ctx, [
          ["Distribution", `Poisson(λ = ${lam})`],
          ["Mean (λ)", String(lam), "#7c3aed"],
          ["Std Dev (√λ)", fmt(Math.sqrt(lam))],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "normal", label: "Bell (Normal)" },
          { value: "binomial", label: "Coins (Binom)" },
          { value: "poisson", label: "Drops (Pois)" },
        ],
        dist,
        (v) => {
          dist = v;
          render();
        },
      ),
    ]);

    ctrlRow(ctx, [
      ctx.btn("Reset Center", () => {
        mu = 0;
        sigma = 1.0;
        binN = 12;
        binP = 0.5;
        lam = 4;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
      ctx.btn("Toggle n (8 ↔ 16)", () => {
        dist = "binomial";
        binN = binN === 16 ? 8 : 16;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-mint" }),
    ]);

    render();
  }

  // 6. HS: Correlation & OLS Regression Dragger
  function mountOlsRegression(ctx) {
    const svg = ctx.svg("Scatter plot with ordinary least squares line, R squared, and residual squares", "0 0 640 400");
    ctx.stage.append(svg);

    const fixedPts = [
      [1.2, 1.8],
      [2.1, 2.7],
      [3.0, 3.2],
      [4.2, 4.4],
      [5.1, 5.0],
      [6.2, 6.4],
      [7.4, 7.1],
    ];
    let dragPt = [8.5, 8.2];
    let showSquares = true;

    const minX = 96;
    const maxX = 544;
    const maxY = 336;
    const minY = 56;
    const toPx = (x, y) => [minX + (x / 10) * (maxX - minX), maxY - (y / 10) * (maxY - minY)];
    const toData = (px, py) => [
      clamp(Math.round(((px - minX) / (maxX - minX)) * 10 * 5) / 5, 0.5, 9.5),
      clamp(Math.round(((maxY - py) / (maxY - minY)) * 10 * 5) / 5, 0.5, 9.5),
    ];

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const [hx0, hy0] = toPx(dragPt[0], dragPt[1]);
    const ptHandle = ctx.handle(handleLayer, hx0, hy0, {
      color: "#d97706",
      r: 13,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag scatter point to tilt regression line" },
      onDrag: {
        onMove: (px, py) => {
          dragPt = toData(px, py);
          ctx.sfx.tone(280 + dragPt[1] * 25, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const pts = [...fixedPts, dragPt];

      // Axes [0..10]
      ctx.shape(plotLayer, "line", { x1: minX, y1: maxY, x2: maxX, y2: maxY, stroke: "var(--ink)", "stroke-width": 2.5 });
      ctx.shape(plotLayer, "line", { x1: minX, y1: minY, x2: minX, y2: maxY, stroke: "var(--ink)", "stroke-width": 2.5 });
      for (let t = 0; t <= 10; t += 2) {
        const [tx] = toPx(t, 0);
        const [, ty] = toPx(0, t);
        ctx.shape(plotLayer, "text", { x: tx, y: maxY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, t);
        ctx.shape(plotLayer, "text", { x: minX - 18, y: ty + 4, "text-anchor": "end", "font-size": 12, fill: "var(--ink)" }, t);
      }

      // Compute OLS
      const n = pts.length;
      const mx = pts.reduce((s, p) => s + p[0], 0) / n;
      const my = pts.reduce((s, p) => s + p[1], 0) / n;
      let sxx = 0;
      let syy = 0;
      let sxy = 0;
      for (const [x, y] of pts) {
        sxx += (x - mx) ** 2;
        syy += (y - my) ** 2;
        sxy += (x - mx) * (y - my);
      }
      const slope = sxx > 1e-9 ? sxy / sxx : 0;
      const intercept = my - slope * mx;
      const r = sxx > 1e-9 && syy > 1e-9 ? sxy / Math.sqrt(sxx * syy) : 0;
      const r2 = r * r;
      let sse = 0;

      // Residual squares
      pts.forEach(([x, y]) => {
        const yhat = slope * x + intercept;
        const err = y - yhat;
        sse += err * err;
        const [px, py] = toPx(x, y);
        const [, pyhat] = toPx(x, yhat);
        const side = Math.abs(py - pyhat);
        if (showSquares && side > 2) {
          const sqX = clamp(px, minX, maxX - side);
          const sqY = Math.min(py, pyhat);
          ctx.shape(plotLayer, "rect", {
            x: sqX,
            y: sqY,
            width: side,
            height: side,
            fill: "rgba(220, 38, 38, 0.16)",
            stroke: "#dc2626",
            "stroke-width": 1.4,
          });
        }
        ctx.shape(plotLayer, "line", { x1: px, y1: py, x2: px, y2: pyhat, stroke: "#dc2626", "stroke-width": 2 });
      });

      // Regression line clipped to [0, 10] x [0, 10]
      const y0 = clamp(intercept, 0, 10);
      const y10 = clamp(slope * 10 + intercept, 0, 10);
      const xStart = slope !== 0 && intercept < 0 ? clamp(-intercept / slope, 0, 10) : slope !== 0 && intercept > 10 ? clamp((10 - intercept) / slope, 0, 10) : 0;
      const xEnd = slope !== 0 && slope * 10 + intercept < 0 ? clamp(-intercept / slope, 0, 10) : slope !== 0 && slope * 10 + intercept > 10 ? clamp((10 - intercept) / slope, 0, 10) : 10;
      const [lx1, ly1] = toPx(xStart, clamp(slope * xStart + intercept, 0, 10));
      const [lx2, ly2] = toPx(xEnd, clamp(slope * xEnd + intercept, 0, 10));
      ctx.shape(plotLayer, "line", { x1: lx1, y1: ly1, x2: lx2, y2: ly2, stroke: "#0f6e56", "stroke-width": 4 });
      void y0;
      void y10;

      // Fixed scatter dots
      fixedPts.forEach(([x, y]) => {
        const [px, py] = toPx(x, y);
        ctx.shape(plotLayer, "circle", { cx: px, cy: py, r: 7.5, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
      });

      const [hx, hy] = toPx(dragPt[0], dragPt[1]);
      moveHandle(ptHandle, hx, hy);

      ctx.status(
        r2 >= 0.9
          ? `Strong linear fit (R² = ${fmt(r2)}) — tiny red residual squares!`
          : `Watch the red squared errors grow as point (${fmt(dragPt[0], 1)}, ${fmt(dragPt[1], 1)}) pulls the line!`,
        r2 >= 0.9 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["OLS Line", `ŷ = ${fmt(slope)}x ${intercept >= 0 ? "+" : "−"} ${fmt(Math.abs(intercept))}`, "#0f6e56"],
        ["Correlation (r)", fmt(r), "#0284c7"],
        ["Fit (R²)", `${Math.round(r2 * 100)}% (${fmt(r2)})`],
        ["Sum Squared Errors", fmt(sse), "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🟥 Residual Squares", () => {
        showSquares = !showSquares;
        ctx.sfx.pop();
        render();
      }, { pressed: showSquares, className: "stat-btn-coral" }),
      ctx.btn("↺ Snap to Line", () => {
        dragPt = [8.5, 8.2];
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("📉 Pull Leverage Down", () => {
        dragPt = [9.0, 1.5];
        ctx.sfx.boing();
        render();
      }, { className: "stat-btn-amber" }),
    ]);

    render();
  }

  // 6b. HS: Bayes' Theorem 1000-Person Grid & Medical Tree
  function mountBayesMedicalTree(ctx) {
    const svg = ctx.svg("Bayes Theorem 1000-person block grid, probability tree, and positive predictive value", "0 0 640 400");
    ctx.stage.append(svg);

    let prevalence = 0.01; // 0.005 .. 0.20 (default 1%)
    let fpr = 0.05; // 0.01 .. 0.25 (default 5%)
    let sensitivity = 0.95; // 0.85 | 0.95 | 0.99

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pTrackX0 = 50;
    const pTrackX1 = 290;
    const pTrackY = 356;

    const fTrackX0 = 350;
    const fTrackX1 = 590;
    const fTrackY = 356;

    const prevToPx = (p) => pTrackX0 + ((p - 0.005) / (0.20 - 0.005)) * (pTrackX1 - pTrackX0);
    const pxToPrev = (px) => {
      const raw = 0.005 + ((px - pTrackX0) / (pTrackX1 - pTrackX0)) * (0.20 - 0.005);
      return clamp(Math.round(raw * 200) / 200, 0.005, 0.20);
    };

    const fprToPx = (f) => fTrackX0 + ((f - 0.01) / (0.25 - 0.01)) * (fTrackX1 - fTrackX0);
    const pxToFpr = (px) => {
      const raw = 0.01 + ((px - fTrackX0) / (fTrackX1 - fTrackX0)) * (0.25 - 0.01);
      return clamp(Math.round(raw * 100) / 100, 0.01, 0.25);
    };

    const prevHandle = ctx.handle(handleLayer, prevToPx(prevalence), pTrackY, {
      color: "var(--stat-svg-mint)",
      r: 12,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag base rate prevalence percentage" },
      onDrag: {
        onMove: (px) => {
          const next = pxToPrev(px);
          if (next !== prevalence) {
            prevalence = next;
            ctx.sfx.tone(240 + prevalence * 1200, 0.04);
            render();
          }
        },
      },
    });

    const fprHandle = ctx.handle(handleLayer, fprToPx(fpr), fTrackY, {
      color: "var(--stat-svg-amber)",
      r: 12,
      hitR: 26,
      label: "FP",
      pulse: true,
      attrs: { "aria-label": "Drag false-positive rate percentage" },
      onDrag: {
        onMove: (px) => {
          const next = pxToFpr(px);
          if (next !== fpr) {
            fpr = next;
            ctx.sfx.tone(220 + fpr * 900, 0.04);
            render();
          }
        },
      },
    });

    function allocateBlocks(counts) {
      // Allocate 100 blocks (each block = 10 people) cleanly using Hamilton rounding
      const exact = counts.map((c) => c / 10);
      const floors = exact.map((v) => Math.floor(v));
      let rem = 100 - floors.reduce((a, b) => a + b, 0);
      const order = exact
        .map((v, i) => ({ i, frac: v - floors[i] }))
        .sort((a, b) => b.frac - a.frac);
      for (let k = 0; k < rem; k++) floors[order[k].i]++;
      // Ensure at least 1 visible block for TP if TP >= 1 person
      if (counts[0] >= 1 && floors[0] === 0 && floors[3] > 0) {
        floors[0] = 1;
        floors[3] -= 1;
      }
      return floors;
    }

    function render() {
      drawLayer.replaceChildren();

      const nTrait = 1000 * prevalence;
      const nNoTrait = 1000 - nTrait;
      const tp = nTrait * sensitivity;
      const fn = nTrait * (1 - sensitivity);
      const fp = nNoTrait * fpr;
      const tn = nNoTrait * (1 - fpr);
      const posTotal = tp + fp;
      const ppv = posTotal > 1e-9 ? tp / posTotal : 0;

      // Left panel: 10x10 Grid (100 blocks = 1,000 people)
      ctx.shape(drawLayer, "rect", { x: 24, y: 20, width: 282, height: 292, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 165, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "100 Blocks = 1,000 People (10 each)");

      const blocks = allocateBlocks([tp, fn, fp, tn]);
      const cellColors = [
        "var(--stat-svg-tp-fill)",
        "var(--stat-svg-fn-fill)",
        "var(--stat-svg-fp-fill)",
        "var(--stat-svg-tn-fill)",
      ];

      let cursor = 0;
      const gX0 = 42;
      const gY0 = 54;
      const pitch = 25;
      for (let idx = 0; idx < 100; idx++) {
        while (cursor < 3 && idx >= blocks.slice(0, cursor + 1).reduce((a, b) => a + b, 0)) {
          cursor++;
        }
        const row = Math.floor(idx / 10);
        const col = idx % 10;
        ctx.shape(drawLayer, "rect", {
          x: gX0 + col * pitch,
          y: gY0 + row * pitch,
          width: 21,
          height: 21,
          rx: 5,
          fill: cellColors[cursor],
        });
      }

      // Right panel: Probability Tree + Positive Test Breakdown
      ctx.shape(drawLayer, "rect", { x: 318, y: 20, width: 298, height: 292, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 467, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "1,000-Person Probability Tree");

      // Tree nodes
      const rootX = 340;
      const rootY = 114;
      const midX = 436;
      const topY = 74;
      const botY = 154;
      const leafX = 532;

      // Tree branches (clear of mid text centered at midX = 436)
      ctx.shape(drawLayer, "line", { x1: rootX + 20, y1: rootY - 6, x2: 386, y2: topY, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: rootX + 20, y1: rootY + 6, x2: 386, y2: botY, stroke: "var(--stat-svg-muted)", "stroke-width": 2.5 });

      ctx.shape(drawLayer, "line", { x1: 486, y1: topY - 4, x2: leafX - 20, y2: 64, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: 486, y1: topY + 6, x2: leafX - 20, y2: 96, stroke: "var(--stat-svg-violet)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: 486, y1: botY - 6, x2: leafX - 20, y2: 134, stroke: "var(--stat-svg-amber)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: 486, y1: botY + 4, x2: leafX - 20, y2: 168, stroke: "var(--stat-svg-muted)", "stroke-width": 2 });

      // Root badge
      ctx.shape(drawLayer, "rect", { x: rootX - 18, y: rootY - 14, width: 42, height: 28, rx: 8, fill: "var(--stat-svg-blue-fill)", stroke: "var(--stat-svg-blue)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: rootX + 3, y: rootY + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--stat-svg-blue)" }, "1,000");

      // Branch mid badges
      ctx.shape(drawLayer, "text", { x: midX, y: topY - 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Trait (${fmt(nTrait, 0)})`);
      ctx.shape(drawLayer, "text", { x: midX, y: topY + 11, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `${fmt(prevalence * 100, 1)}%`);

      ctx.shape(drawLayer, "text", { x: midX, y: botY - 2, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `No Trait (${fmt(nNoTrait, 0)})`);
      ctx.shape(drawLayer, "text", { x: midX, y: botY + 13, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `${fmt((1 - prevalence) * 100, 1)}%`);

      // Leaf counts
      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 68, "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `+ TP: ${fmt(tp, 1)}`);
      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 100, "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-violet)" }, `− FN: ${fmt(fn, 1)}`);
      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 138, "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-amber)" }, `+ FP: ${fmt(fp, 1)}`);
      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 172, "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-muted)" }, `− TN: ${fmt(tn, 0)}`);

      // Positive test breakdown bar (bottom half of right card)
      ctx.shape(drawLayer, "line", { x1: 336, y1: 192, x2: 598, y2: 192, stroke: "var(--stat-svg-grid)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 467, y: 214, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `All Positive Tests (+): ${fmt(posTotal, 1)} people`);

      const barX = 338;
      const barW = 258;
      const tpW = barW * ppv;
      ctx.shape(drawLayer, "rect", { x: barX, y: 224, width: barW, height: 28, rx: 8, fill: "var(--stat-svg-fp-fill)" });
      if (tpW > 1) {
        ctx.shape(drawLayer, "rect", { x: barX, y: 224, width: Math.max(4, tpW), height: 28, rx: 8, fill: "var(--stat-svg-tp-fill)" });
      }

      ctx.shape(
        drawLayer,
        "text",
        { x: 467, y: 276, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: ppv >= 0.5 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)" },
        `P(Trait | +) = ${fmt(ppv * 100, 1)}%`,
      );
      ctx.shape(
        drawLayer,
        "text",
        { x: 467, y: 296, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--stat-svg-muted)" },
        `${fmt(tp, 1)} true ÷ (${fmt(tp, 1)} + ${fmt(fp, 1)}) positives`,
      );

      // Bottom slider-free SVG drag tracks
      ctx.shape(drawLayer, "rect", { x: 24, y: 320, width: 282, height: 64, rx: 14, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 165, y: 338, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Base Rate Prevalence: ${fmt(prevalence * 100, 1)}%`);
      ctx.shape(drawLayer, "rect", { x: pTrackX0, y: pTrackY - 5, width: pTrackX1 - pTrackX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(drawLayer, "rect", { x: pTrackX0, y: pTrackY - 5, width: Math.max(8, prevToPx(prevalence) - pTrackX0), height: 10, rx: 5, fill: "var(--stat-svg-tp-fill)" });

      ctx.shape(drawLayer, "rect", { x: 318, y: 320, width: 298, height: 64, rx: 14, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 467, y: 338, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-amber)" }, `False-Positive Rate: ${Math.round(fpr * 100)}%`);
      ctx.shape(drawLayer, "rect", { x: fTrackX0, y: fTrackY - 5, width: fTrackX1 - fTrackX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(drawLayer, "rect", { x: fTrackX0, y: fTrackY - 5, width: Math.max(8, fprToPx(fpr) - fTrackX0), height: 10, rx: 5, fill: "var(--stat-svg-fp-fill)" });

      moveHandle(prevHandle, prevToPx(prevalence), pTrackY);
      moveHandle(fprHandle, fprToPx(fpr), fTrackY);

      ctx.status(
        ppv < 0.25
          ? `PPV ${fmt(ppv * 100, 1)}%: ${fmt(tp, 1)} true vs ${fmt(fp, 1)} false alarms`
          : `PPV P(Trait|+) = ${fmt(ppv * 100, 1)}% (${fmt(tp, 1)} / ${fmt(posTotal, 1)} pos)`,
        ppv >= 0.5 ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Base Rate P(Trait)", `${fmt(prevalence * 100, 1)}% (${fmt(nTrait, 0)}/1000)`, "var(--stat-svg-mint)"],
        ["True / False Pos", `${fmt(tp, 1)} TP · ${fmt(fp, 1)} FP`, "var(--stat-svg-amber)"],
        ["Posterior P(Trait|+)", `${fmt(ppv * 100, 1)}%`, ppv >= 0.5 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
      ]);
    }

    const sensGroup = ctx.chipGroup(
      [
        { value: "0.85", label: "Sens 85%" },
        { value: "0.95", label: "Sens 95%" },
        { value: "0.99", label: "Sens 99%" },
      ],
      String(sensitivity),
      (v) => {
        sensitivity = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [sensGroup]);

    ctrlRow(ctx, [
      ctx.btn("Rare 1% / 5% FP", () => {
        prevalence = 0.01;
        fpr = 0.05;
        sensitivity = 0.95;
        sensGroup.setValue("0.95");
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-amber" }),
      ctx.btn("Common 15%", () => {
        prevalence = 0.15;
        fpr = 0.05;
        sensitivity = 0.95;
        sensGroup.setValue("0.95");
        ctx.sfx.win();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("Sharp 1% FP", () => {
        prevalence = 0.01;
        fpr = 0.01;
        sensitivity = 0.99;
        sensGroup.setValue("0.99");
        ctx.sfx.win();
        render();
      }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 7. UG: Central Limit Theorem Live Sampler
  function mountCltSampler(ctx) {
    const svg = ctx.svg("Central Limit Theorem live sampler with source urn inset and sample-mean histogram", "0 0 640 400");
    ctx.stage.append(svg);

    let popShape = "skewed"; // skewed | bimodal | uniform
    let sampleN = 5;
    let means = [];

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function drawOnePopValue() {
      if (popShape === "uniform") return Math.random();
      if (popShape === "bimodal") {
        return Math.random() < 0.5
          ? clamp(0.2 + randNorm() * 0.08, 0.02, 0.98)
          : clamp(0.8 + randNorm() * 0.08, 0.02, 0.98);
      }
      // Skewed right (power / beta(1, 3) like)
      return 1 - Math.pow(Math.random(), 1 / 3);
    }

    function popStats() {
      if (popShape === "uniform") return { mu: 0.5, sd: 1 / Math.sqrt(12) };
      if (popShape === "bimodal") return { mu: 0.5, sd: Math.sqrt(0.09 + 0.0064) };
      // X = 1 - U^(1/3) -> Beta(1, 3): mu = 0.25, var = 3 / (16 * 5) = 0.0375
      return { mu: 0.25, sd: Math.sqrt(0.0375) };
    }

    function addSamples(k) {
      for (let i = 0; i < k; i++) {
        let s = 0;
        for (let j = 0; j < sampleN; j++) s += drawOnePopValue();
        means.push(s / sampleN);
      }
      if (means.length > 600) means = means.slice(-600);
      ctx.sfx.chime();
      render();
    }

    function render() {
      plotLayer.replaceChildren();

      // Main histogram area [74, 574] x [112, 336]
      const minX = 74;
      const maxX = 574;
      const baseY = 336;
      const chartH = 216;
      const bins = 20;
      const counts = Array(bins).fill(0);
      means.forEach((m) => {
        const b = clamp(Math.floor(m * bins), 0, bins - 1);
        counts[b]++;
      });
      const maxC = Math.max(1, ...counts);
      const bw = (maxX - minX) / bins;

      ctx.shape(plotLayer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--ink)", "stroke-width": 2.5 });
      for (let t = 0; t <= 10; t += 2) {
        const tx = minX + (t / 10) * (maxX - minX);
        ctx.shape(plotLayer, "text", { x: tx, y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, fmt(t / 10, 1));
      }

      counts.forEach((c, i) => {
        if (!c) return;
        const h = (c / maxC) * chartH;
        ctx.shape(plotLayer, "rect", {
          x: minX + i * bw + 1.5,
          y: baseY - h,
          width: bw - 3,
          height: h,
          rx: 4,
          fill: "#0284c7",
          opacity: 0.78,
        });
      });

      // Theoretical CLT Gaussian overlay
      const { mu, sd } = popStats();
      const se = sd / Math.sqrt(sampleN);
      const peakPdf = normPdf(mu, mu, se);
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const x = i / 80;
        const yNorm = normPdf(x, mu, se) / peakPdf;
        pts.push([minX + x * (maxX - minX), baseY - yNorm * chartH * 0.92]);
      }
      ctx.shape(plotLayer, "path", {
        d: pathFromPoints(pts),
        fill: "none",
        stroke: "#d97706",
        "stroke-width": 3.5,
      });

      // Mini population urn inset at top-left (x: 42..212, y: 34..102)
      ctx.shape(plotLayer, "rect", { x: 42, y: 34, width: 168, height: 68, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "text", { x: 126, y: 51, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--muted)" }, `Population (${popShape})`);
      const urnPts = [];
      for (let i = 0; i <= 24; i++) {
        const x = i / 24;
        let dens = 0.5;
        if (popShape === "skewed") dens = 0.9 * Math.pow(1 - x, 2);
        else if (popShape === "bimodal") dens = 0.45 * Math.exp(-((x - 0.2) ** 2) / 0.012) + 0.45 * Math.exp(-((x - 0.8) ** 2) / 0.012);
        urnPts.push([58 + x * 136, 94 - dens * 36]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints([[58, 94], ...urnPts, [194, 94]]) + " Z", fill: "rgba(15, 110, 86, 0.24)", stroke: "#0f6e56", "stroke-width": 2 });

      // CLT legend top-right
      ctx.shape(
        plotLayer,
        "text",
        { x: 572, y: 58, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--cat-words-ink)" },
        `— CLT Bell N(${fmt(mu)}, ${fmt(se, 3)}²)`,
      );
      ctx.shape(
        plotLayer,
        "text",
        { x: 572, y: 78, "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: "var(--cat-numbers)" },
        `Bars: Sample Means (n = ${sampleN})`,
      );

      const empMean = means.length ? means.reduce((a, b) => a + b, 0) / means.length : 0;
      const empSd = means.length > 1 ? Math.sqrt(means.reduce((s, v) => s + (v - empMean) ** 2, 0) / means.length) : 0;

      ctx.status(
        sampleN === 30 && means.length >= 25
          ? "Notice! Even from a wild population, n=30 sample means hug the amber Gaussian bell!"
          : `Draw samples of size n=${sampleN} and compare to the amber N(μ, σ²/n) curve.`,
      );
      addReadout(ctx, [
        ["Population / n", `${popShape} · n = ${sampleN}`],
        ["Samples Drawn", String(means.length)],
        ["Mean of Means", means.length ? fmt(empMean, 3) : "—", "#0284c7"],
        ["SE (σ/√n vs Emp)", `${fmt(se, 3)} vs ${means.length > 1 ? fmt(empSd, 3) : "—"}`, "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "skewed", label: "Skewed" },
          { value: "bimodal", label: "Bimodal" },
          { value: "uniform", label: "Uniform" },
        ],
        popShape,
        (v) => {
          popShape = v;
          means = [];
          addSamples(40);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n = 1" },
          { value: "5", label: "n = 5" },
          { value: "30", label: "n = 30" },
        ],
        String(sampleN),
        (v) => {
          sampleN = Number(v);
          means = [];
          addSamples(40);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🧪 +1 Sample", () => addSamples(1), { className: "stat-btn-sky" }),
      ctx.btn("🧪 +50 Samples", () => addSamples(50), { primary: true }),
      ctx.btn("↺ Clear", () => {
        means = [];
        ctx.sfx.pop();
        render();
      }),
    ]);

    addSamples(40);
  }

  // 8. UG: Confidence Intervals Coverage Rain
  function mountConfidenceIntervals(ctx) {
    const svg = ctx.svg("20 confidence intervals raining around true population mean", "0 0 640 400");
    ctx.stage.append(svg);

    const trueMu = 50;
    const popSd = 12;
    let level = "95"; // 90 | 95 | 99
    let sampleN = 25;
    let intervals = [];

    const zMap = { "90": 1.645, "95": 1.96, "99": 2.576 };
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function dropIntervals(count) {
      const z = zMap[level];
      const se = popSd / Math.sqrt(sampleN);
      const margin = z * se;
      const batch = [];
      for (let i = 0; i < count; i++) {
        let sum = 0;
        for (let k = 0; k < sampleN; k++) sum += trueMu + popSd * randNorm();
        const xbar = sum / sampleN;
        const lo = xbar - margin;
        const hi = xbar + margin;
        batch.push({ xbar, lo, hi, hit: lo <= trueMu && trueMu <= hi });
      }
      intervals = count >= 20 ? batch.slice(-20) : [...intervals, ...batch].slice(-20);
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const minV = 30;
      const maxV = 70;
      const toPx = (v) => 64 + ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * 512;

      // Axis
      ctx.shape(layer, "line", { x1: 64, y1: 344, x2: 576, y2: 344, stroke: "var(--ink)", "stroke-width": 2.5 });
      for (let v = 30; v <= 70; v += 10) {
        const px = toPx(v);
        ctx.shape(layer, "text", { x: px, y: 364, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, v);
      }

      // True mu line
      const muX = toPx(trueMu);
      ctx.shape(layer, "line", { x1: muX, y1: 54, x2: muX, y2: 344, stroke: "#0284c7", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(
        layer,
        "text",
        { x: muX, y: 44, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cat-numbers)" },
        `True μ = ${trueMu}`,
      );

      // Intervals stacked top to bottom
      intervals.forEach((iv, idx) => {
        const yy = 68 + idx * 13.5;
        const x1 = toPx(iv.lo);
        const x2 = toPx(iv.hi);
        const xm = toPx(iv.xbar);
        const col = iv.hit ? "#15803d" : "#dc2626";
        ctx.shape(layer, "line", { x1, y1: yy, x2, y2: yy, stroke: col, "stroke-width": 3.5, "stroke-linecap": "round" });
        ctx.shape(layer, "circle", { cx: xm, cy: yy, r: 3.5, fill: col });
        if (!iv.hit) {
          ctx.shape(layer, "text", { x: x2 + 12, y: yy + 4, "font-size": 11, "font-weight": 900, fill: "var(--warn-ink)" }, "✗");
        }
      });

      const hits = intervals.filter((iv) => iv.hit).length;
      const pct = intervals.length ? Math.round((hits / intervals.length) * 100) : 0;

      ctx.status(
        `${hits} of ${intervals.length} (${pct}%) caught true μ = ${trueMu}! Notice some misses happen naturally.`,
        hits === intervals.length ? "good" : "",
      );
      addReadout(ctx, [
        ["Confidence Level", `${level}% (z* = ${zMap[level]})`],
        ["Sample Size (n)", String(sampleN)],
        ["Catch Rate", `${hits} / ${intervals.length} (${pct}%)`, "#15803d"],
        ["Half-Width (±ME)", `±${fmt((zMap[level] * popSd) / Math.sqrt(sampleN))}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "90", label: "90% CI" },
          { value: "95", label: "95% CI" },
          { value: "99", label: "99% CI" },
        ],
        level,
        (v) => {
          level = v;
          dropIntervals(20);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌧️ Drop 20 CIs", () => dropIntervals(20), { primary: true }),
      ctx.btn("n=10 vs n=40", () => {
        sampleN = sampleN === 40 ? 10 : 40;
        dropIntervals(20);
      }, { className: "stat-btn-sky" }),
    ]);

    dropIntervals(20);
  }

  // 8b. UG: Birthday Paradox & Law of Large Numbers
  function mountBirthdayParadoxLln(ctx) {
    const svg = ctx.svg("Birthday paradox theoretical probability curve and live room collision simulator", "0 0 640 400");
    ctx.stage.append(svg);

    function birthdayProb(k) {
      let pNo = 1;
      for (let i = 0; i < k; i++) pNo *= (365 - i) / 365;
      return 1 - pNo;
    }

    const theo = [];
    for (let k = 0; k <= 60; k++) theo.push(k < 2 ? 0 : birthdayProb(k));

    let n = 23;
    let trials = 0;
    let hits = 0;
    let lastRoom = []; // [{ day, dup }]
    let lastMatchCount = 0;
    let history = []; // bounded <= 60 points for LLN trace

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cX0 = 64;
    const cX1 = 398;
    const cY0 = 50;
    const cY1 = 324;
    const toPx = (k) => cX0 + ((k - 2) / 58) * (cX1 - cX0);
    const toPy = (p) => cY1 - clamp(p, 0, 1) * (cY1 - cY0);
    const pxToN = (px) => clamp(Math.round(2 + ((px - cX0) / (cX1 - cX0)) * 58), 2, 60);

    function runTrials(count) {
      const counts = new Int16Array(365);
      let latestDays = null;
      let latestMatched = null;
      for (let t = 0; t < count; t++) {
        counts.fill(0);
        let hasMatch = false;
        const days = t === count - 1 ? new Array(n) : null;
        for (let g = 0; g < n; g++) {
          const d = Math.floor(Math.random() * 365);
          counts[d]++;
          if (counts[d] >= 2) hasMatch = true;
          if (days) days[g] = d;
        }
        trials++;
        if (hasMatch) hits++;
        if (days) {
          latestDays = days;
          latestMatched = new Set();
          for (let g = 0; g < n; g++) {
            if (counts[days[g]] >= 2) latestMatched.add(days[g]);
          }
        }
        if (trials <= 25 || t === count - 1 || trials % Math.max(1, Math.floor(count / 12)) === 0) {
          history.push(hits / trials);
          if (history.length > 60) history = history.slice(-60);
        }
      }
      if (latestDays) {
        lastRoom = latestDays.map((d) => ({ day: d, dup: latestMatched.has(d) }));
        lastMatchCount = latestMatched.size;
      }
    }

    const nHandle = ctx.handle(handleLayer, toPx(n), toPy(theo[n]), {
      color: "var(--stat-svg-blue)",
      r: 12,
      hitR: 26,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag party size n from 2 to 60 along the probability curve" },
      onDrag: {
        onMove: (px) => {
          const next = pxToN(px);
          if (next !== n) {
            n = next;
            trials = 0;
            hits = 0;
            lastRoom = [];
            lastMatchCount = 0;
            history = [];
            ctx.sfx.tone(240 + theo[n] * 320, 0.04);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();

      // Left probability curve panel
      ctx.shape(plotLayer, "rect", { x: 24, y: 20, width: 390, height: 356, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 222, y: 39, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "P(≥ 1 Shared Birthday) = 1 − Π (365−k)/365");

      // Axes & 50% marker
      ctx.shape(plotLayer, "line", { x1: cX0, y1: cY1, x2: cX1, y2: cY1, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });
      ctx.shape(plotLayer, "line", { x1: cX0, y1: cY0, x2: cX0, y2: cY1, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });

      for (const pct of [0, 25, 50, 75, 100]) {
        const py = toPy(pct / 100);
        ctx.shape(plotLayer, "line", {
          x1: cX0,
          y1: py,
          x2: cX1,
          y2: py,
          stroke: pct === 50 ? "var(--stat-svg-amber)" : "var(--stat-svg-grid)",
          "stroke-width": pct === 50 ? 1.8 : 1,
          "stroke-dasharray": pct === 50 ? "5 4" : null,
        });
        ctx.shape(plotLayer, "text", { x: cX0 - 8, y: py + 4, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `${pct}%`);
      }

      for (const k of [2, 10, 23, 35, 50, 60]) {
        const px = toPx(k);
        ctx.shape(plotLayer, "text", {
          x: px,
          y: cY1 + 18,
          "text-anchor": "middle",
          "font-size": 11,
          "font-weight": k === 23 ? 900 : 700,
          fill: k === 23 ? "var(--stat-svg-amber)" : "var(--stat-svg-muted)",
        }, k);
      }
      ctx.shape(plotLayer, "text", { x: 230, y: 362, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Party Size n (drag handle n)");

      // Curve path
      const curvePts = [];
      for (let k = 2; k <= 60; k++) curvePts.push([toPx(k), toPy(theo[k])]);
      ctx.shape(plotLayer, "path", { d: pathFromPoints(curvePts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

      // Vertical marker at n
      const curX = toPx(n);
      const theoP = theo[n];
      ctx.shape(plotLayer, "line", { x1: curX, y1: cY0, x2: curX, y2: cY1, stroke: "var(--stat-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 3" });

      // Live empirical marker on curve
      const empP = trials > 0 ? hits / trials : null;
      if (empP !== null) {
        ctx.shape(plotLayer, "circle", { cx: curX, cy: toPy(empP), r: 6.5, fill: "var(--stat-svg-amber)", stroke: "var(--stat-svg-panel)", "stroke-width": 2 });
      }

      // Right top panel: Capped guest dot room (max 60 circles)
      ctx.shape(plotLayer, "rect", { x: 426, y: 20, width: 190, height: 196, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 521, y: 40, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Latest Room (${n} Guests)`);

      const rX0 = 444;
      const rY0 = 58;
      for (let i = 0; i < n; i++) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const guest = lastRoom[i];
        const isDup = guest?.dup;
        ctx.shape(plotLayer, "circle", {
          cx: rX0 + col * 17,
          cy: rY0 + row * 20,
          r: isDup ? 6.5 : 5,
          fill: guest ? (isDup ? "var(--stat-svg-coral)" : "var(--stat-svg-tp-fill)") : "var(--stat-svg-tn-fill)",
          stroke: isDup ? "var(--stat-svg-ink)" : "none",
          "stroke-width": isDup ? 1.5 : 0,
        });
      }

      const pairs = (n * (n - 1)) / 2;
      ctx.shape(
        plotLayer,
        "text",
        { x: 521, y: 188, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: lastRoom.length ? (lastMatchCount > 0 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)") : "var(--stat-svg-muted)" },
        lastRoom.length
          ? (lastMatchCount > 0 ? `🎂 Match! (${lastMatchCount} shared date${lastMatchCount > 1 ? "s" : ""})` : "All unique birthdays")
          : `Tap +1 or +100 Trials!`,
      );
      ctx.shape(plotLayer, "text", { x: 521, y: 205, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `Guest pairs: C(${n},2) = ${pairs}`);

      // Right bottom panel: LLN Convergence bars & trace
      ctx.shape(plotLayer, "rect", { x: 426, y: 226, width: 190, height: 150, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 521, y: 246, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Theory vs Live Frequency");

      // Theory bar & Empirical bar
      const bX = 442;
      const bW = 158;
      ctx.shape(plotLayer, "text", { x: bX, y: 266, "font-size": 10.5, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `Exact Theory: ${fmt(theoP * 100, 1)}%`);
      ctx.shape(plotLayer, "rect", { x: bX, y: 271, width: bW, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(plotLayer, "rect", { x: bX, y: 271, width: Math.max(4, bW * theoP), height: 10, rx: 5, fill: "var(--stat-svg-blue)" });

      ctx.shape(
        plotLayer,
        "text",
        { x: bX, y: 298, "font-size": 10.5, "font-weight": 800, fill: "var(--stat-svg-amber)" },
        trials > 0 ? `Empirical: ${fmt(empP * 100, 1)}% (${hits}/${trials})` : "Empirical: — (0 trials)",
      );
      ctx.shape(plotLayer, "rect", { x: bX, y: 303, width: bW, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      if (trials > 0) {
        ctx.shape(plotLayer, "rect", { x: bX, y: 303, width: Math.max(3, bW * empP), height: 10, rx: 5, fill: "var(--stat-svg-amber)" });
      }

      // LLN mini sparkline (y: 324..364)
      const sY0 = 324;
      const sY1 = 364;
      const theoSparkY = sY1 - theoP * (sY1 - sY0);
      ctx.shape(plotLayer, "line", { x1: bX, y1: theoSparkY, x2: bX + bW, y2: theoSparkY, stroke: "var(--stat-svg-blue)", "stroke-width": 1.4, "stroke-dasharray": "4 3" });
      if (history.length >= 2) {
        const sparkPts = history.map((val, i) => [
          bX + (i / (history.length - 1)) * bW,
          sY1 - clamp(val, 0, 1) * (sY1 - sY0),
        ]);
        ctx.shape(plotLayer, "path", { d: pathFromPoints(sparkPts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 2.2 });
      }

      moveHandle(nHandle, curX, toPy(theoP));

      ctx.status(
        trials === 0
          ? `n=${n} (${pairs} pairs): ${fmt(theoP * 100, 1)}% match. Run trials!`
          : `n=${n}, ${trials} rooms: ${fmt(empP * 100, 1)}% vs ${fmt(theoP * 100, 1)}% theory`,
        trials >= 100 && Math.abs((empP || 0) - theoP) < 0.05 ? "good" : "",
      );

      addReadout(ctx, [
        ["Party Size / Pairs", `n = ${n} · ${pairs} pairs`, "var(--stat-svg-blue)"],
        ["Theory 1−Π(365−k)/365", `${fmt(theoP * 100, 1)}%`, "var(--stat-svg-blue)"],
        ["Empirical Collisions", trials > 0 ? `${fmt(empP * 100, 1)}% (${hits}/${trials})` : "0 / 0 (—)", "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("+1 Trial", () => {
        runTrials(1);
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
      ctx.btn("+100 Trials", () => {
        runTrials(100);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("+1000 Trials", () => {
        runTrials(1000);
        ctx.sfx.win();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        trials = 0;
        hits = 0;
        lastRoom = [];
        lastMatchCount = 0;
        history = [];
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-coral" }),
    ]);

    render();
  }

  // 9. MS: Hypothesis Testing, p-Value & Power
  function mountHypothesisPower(ctx) {
    const svg = ctx.svg("Null H0 and Alternative H1 curves showing alpha, beta, and statistical power", "0 0 640 400");
    ctx.stage.append(svg);

    let delta = 2.2; // standardized separation (mu1 - mu0) / SE
    let alpha = 0.05; // 0.10 | 0.05 | 0.01

    const zCritTable = { "0.1": 1.282, "0.05": 1.645, "0.01": 2.326 };
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 64;
    const maxX = 576;
    const baseY = 324;
    const toPx = (z) => 220 + z * 54; // z in [-2.8, 6.5] -> [69, 571]
    const toDelta = (px) => clamp(Math.round(((px - 220) / 54) * 10) / 10, 0.4, 4.0);

    const h1Handle = ctx.handle(handleLayer, toPx(delta), 104, {
      color: "#0f6e56",
      r: 13,
      label: "H₁",
      pulse: true,
      attrs: { "aria-label": "Drag Alternative distribution H1 effect size" },
      onDrag: {
        onMove: (px) => {
          const next = toDelta(px);
          if (next !== delta) {
            delta = next;
            ctx.sfx.tone(240 + delta * 50, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const zc = zCritTable[String(alpha)];
      const beta = normCdf(zc - delta);
      const power = 1 - beta;

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--ink)", "stroke-width": 2.5 });

      // Type I error (alpha): under H0 to the right of zc
      const aPts = [[toPx(zc), baseY]];
      for (let i = 0; i <= 30; i++) {
        const z = zc + (i / 30) * (6.2 - zc);
        aPts.push([toPx(z), baseY - normPdf(z, 0, 1) * 480]);
      }
      aPts.push([toPx(6.2), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(aPts) + " Z", fill: "rgba(220, 38, 38, 0.35)" });

      // Type II error (beta): under H1 to the left of zc
      const bPts = [[toPx(-2.6), baseY]];
      for (let i = 0; i <= 30; i++) {
        const z = -2.6 + (i / 30) * (zc + 2.6);
        bPts.push([toPx(z), baseY - normPdf(z, delta, 1) * 480]);
      }
      bPts.push([toPx(zc), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(bPts) + " Z", fill: "rgba(217, 119, 6, 0.28)" });

      // Power (1 - beta): under H1 to the right of zc
      const pPts = [[toPx(zc), baseY]];
      for (let i = 0; i <= 40; i++) {
        const z = zc + (i / 40) * (6.2 - zc);
        pPts.push([toPx(z), baseY - normPdf(z, delta, 1) * 480]);
      }
      pPts.push([toPx(6.2), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(pPts) + " Z", fill: "rgba(16, 185, 129, 0.28)" });

      // H0 and H1 outlines
      const c0 = [];
      const c1 = [];
      for (let i = 0; i <= 90; i++) {
        const z = -2.6 + (i / 90) * 8.8;
        c0.push([toPx(z), baseY - normPdf(z, 0, 1) * 480]);
        c1.push([toPx(z), baseY - normPdf(z, delta, 1) * 480]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(c0), fill: "none", stroke: "#0284c7", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: pathFromPoints(c1), fill: "none", stroke: "#0f6e56", "stroke-width": 3 });

      // Critical threshold line
      const cx = toPx(zc);
      ctx.shape(layer, "line", { x1: cx, y1: 68, x2: cx, y2: baseY, stroke: "#dc2626", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: cx, y: 58, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--warn-ink)" }, `Cutoff z* = ${fmt(zc)}`);

      ctx.shape(layer, "text", { x: toPx(0), y: 108, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cat-numbers)" }, "H₀ (No Effect)");
      ctx.shape(layer, "text", { x: toPx(delta) + 46, y: 108, "text-anchor": "start", "font-size": 13, "font-weight": 900, fill: "var(--accent)" }, `Power ${Math.round(power * 100)}%`);

      moveHandle(h1Handle, toPx(delta), 132);

      ctx.status(
        power >= 0.8
          ? `Great design! ${Math.round(power * 100)}% power catches real effects cleanly at α = ${alpha}.`
          : `Low power (${Math.round(power * 100)}%)! Drag H₁ right (bigger effect / sample n) to boost power ≥ 80%.`,
        power >= 0.8 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Effect Separation (δ)", `${fmt(delta, 1)} SE`],
        ["Type I Error (α)", String(alpha), "#dc2626"],
        ["Type II Error (β)", fmt(beta, 2), "#d97706"],
        ["Power (1 − β)", `${Math.round(power * 100)}%`, "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.1", label: "α = 0.10" },
          { value: "0.05", label: "α = 0.05" },
          { value: "0.01", label: "α = 0.01" },
        ],
        String(alpha),
        (v) => {
          alpha = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 10. MS: Bayesian Beta-Binomial Updater
  function mountBayesianBeta(ctx) {
    const svg = ctx.svg("Bayesian Beta prior and posterior curves updating as coin flips arrive", "0 0 640 400");
    ctx.stage.append(svg);

    const priors = {
      flat: { label: "Flat (1,1)", a: 1, b: 1 },
      fair: { label: "Fair (6,6)", a: 6, b: 6 },
      skeptic: { label: "Low (2,8)", a: 2, b: 8 },
    };
    let priorId = "flat";
    let heads = 0;
    let tails = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      layer.replaceChildren();
      const pr = priors[priorId];
      const postA = pr.a + heads;
      const postB = pr.b + tails;

      const minX = 74;
      const maxX = 566;
      const baseY = 326;
      const chartH = 240;

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--ink)", "stroke-width": 2.5 });
      for (let t = 0; t <= 10; t += 2) {
        const px = minX + (t / 10) * (maxX - minX);
        ctx.shape(layer, "text", { x: px, y: baseY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, fmt(t / 10, 1));
      }

      const prPts = [];
      const poPts = [];
      let maxDens = 1.5;
      for (let i = 1; i <= 99; i++) {
        const x = i / 100;
        maxDens = Math.max(maxDens, betaPdf(x, pr.a, pr.b), betaPdf(x, postA, postB));
      }
      for (let i = 1; i <= 99; i++) {
        const x = i / 100;
        const px = minX + x * (maxX - minX);
        prPts.push([px, baseY - (betaPdf(x, pr.a, pr.b) / maxDens) * chartH]);
        poPts.push([px, baseY - (betaPdf(x, postA, postB) / maxDens) * chartH]);
      }

      ctx.shape(layer, "path", {
        d: pathFromPoints(prPts),
        fill: "none",
        stroke: "#94a3b8",
        "stroke-width": 2.5,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(layer, "path", {
        d: pathFromPoints([[minX, baseY], ...poPts, [maxX, baseY]]) + " Z",
        fill: "rgba(124, 58, 237, 0.22)",
      });
      ctx.shape(layer, "path", {
        d: pathFromPoints(poPts),
        fill: "none",
        stroke: "#7c3aed",
        "stroke-width": 3.5,
      });

      const postMean = postA / (postA + postB);
      const meanX = minX + postMean * (maxX - minX);
      ctx.shape(layer, "line", { x1: meanX, y1: 68, x2: meanX, y2: baseY, stroke: "#7c3aed", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: meanX, y: 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--violet)" }, `E[θ|data] = ${fmt(postMean)}`);

      ctx.status(`Observed ${heads} Heads, ${tails} Tails — watch the purple posterior sharpen around true θ!`);
      addReadout(ctx, [
        ["Prior", `Beta(${pr.a}, ${pr.b})`],
        ["Data", `${heads} H · ${tails} T`],
        ["Posterior", `Beta(${postA}, ${postB})`, "#7c3aed"],
        ["Posterior Mean", fmt(postMean), "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "flat", label: "Flat (1,1)" },
          { value: "fair", label: "Fair (6,6)" },
          { value: "skeptic", label: "Skeptic (2,8)" },
        ],
        priorId,
        (v) => {
          priorId = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⭐ +1 Heads", () => {
        heads++;
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-amber" }),
      ctx.btn("🔵 +1 Tails", () => {
        tails++;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
      ctx.btn("🎲 +10 (p=0.7)", () => {
        for (let i = 0; i < 10; i++) {
          if (Math.random() < 0.7) heads++;
          else tails++;
        }
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        heads = 0;
        tails = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 11. PhD: Causal DAGs & Collider/Confounder Bias
  function mountCausalDags(ctx) {
    const svg = ctx.svg("Causal DAG diagram and scatter plot showing confounding vs collider bias", "0 0 640 400");
    ctx.stage.append(svg);

    let dagType = "confounder"; // confounder | collider
    let conditionOnZ = false;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    // Deterministic clean synthetic cohorts so conditioning effects are unmistakable
    const nPts = 28;
    const confPoints = Array.from({ length: nPts }, (_, i) => {
      const z = (i % 2 === 0 ? 0.25 : 0.78) + ((i * 37) % 11) * 0.012 - 0.06;
      const x = clamp(z + (((i * 19) % 9) - 4) * 0.035, 0.06, 0.94);
      const y = clamp(z + (((i * 23) % 9) - 4) * 0.035, 0.06, 0.94);
      return { x, y, z, highZ: z > 0.5 };
    });
    const collPoints = Array.from({ length: nPts }, (_, i) => {
      const x = clamp(0.12 + ((i * 29) % 23) / 26, 0.08, 0.92);
      const y = clamp(0.12 + ((i * 17) % 19) / 21, 0.08, 0.92);
      const z = 0.5 * x + 0.5 * y;
      return { x, y, z, highZ: z > 0.52 };
    });

    function corr(arr) {
      if (arr.length < 2) return 0;
      const mx = arr.reduce((s, p) => s + p.x, 0) / arr.length;
      const my = arr.reduce((s, p) => s + p.y, 0) / arr.length;
      let sxx = 0;
      let syy = 0;
      let sxy = 0;
      for (const p of arr) {
        sxx += (p.x - mx) ** 2;
        syy += (p.y - my) ** 2;
        sxy += (p.x - mx) * (p.y - my);
      }
      return sxx > 1e-9 && syy > 1e-9 ? sxy / Math.sqrt(sxx * syy) : 0;
    }

    function render() {
      layer.replaceChildren();

      // Left panel: Causal DAG (x: 40..256)
      ctx.shape(layer, "rect", { x: 40, y: 58, width: 214, height: 280, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 147, y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, dagType === "confounder" ? "Confounder Fork" : "Collider (Berkson)");

      const zx = 147;
      const zy = 140;
      const xx = 84;
      const yx = 210;
      const xy = 266;

      // Arrows
      if (dagType === "confounder") {
        ctx.shape(layer, "line", { x1: zx - 14, y1: zy + 20, x2: xx + 12, y2: xy - 20, stroke: "#0284c7", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: zx + 14, y1: zy + 20, x2: yx - 12, y2: xy - 20, stroke: "#0284c7", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: 147, y: 312, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: conditionOnZ ? "var(--success-ink)" : "var(--warn-ink)" }, conditionOnZ ? "Backdoor BLOCKED ✓" : "Backdoor OPEN!");
      } else {
        ctx.shape(layer, "line", { x1: xx + 12, y1: xy - 20, x2: zx - 14, y2: zy + 20, stroke: "#7c3aed", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: yx - 12, y1: xy - 20, x2: zx + 14, y2: zy + 20, stroke: "#7c3aed", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: 147, y: 312, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: conditionOnZ ? "var(--warn-ink)" : "var(--success-ink)" }, conditionOnZ ? "Collider OPENED (Bias!)" : "Collider CLOSED ✓");
      }

      // Nodes X, Y, Z
      const zFill = conditionOnZ ? "#fde9c6" : "#f1f5f9";
      const zStroke = conditionOnZ ? "#d97706" : "#64748b";
      ctx.shape(layer, "rect", { x: zx - 26, y: zy - 22, width: 52, height: 44, rx: 14, fill: zFill, stroke: zStroke, "stroke-width": conditionOnZ ? 3.5 : 2 });
      ctx.shape(layer, "text", { x: zx, y: zy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#1e293b" }, conditionOnZ ? "[Z]" : "Z");

      for (const [cx, lbl] of [[xx, "X"], [yx, "Y"]]) {
        ctx.shape(layer, "circle", { cx, cy: xy, r: 22, fill: "#d4f3e5", stroke: "#0f6e56", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: cx, y: xy + 6, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#0a4634" }, lbl);
      }

      // Right panel: Scatter plot (x: 280..596, y: 58..338)
      const px0 = 294;
      const px1 = 584;
      const py1 = 326;
      const py0 = 72;
      ctx.shape(layer, "rect", { x: 276, y: 58, width: 324, height: 280, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: px0, y1: py1, x2: px1, y2: py1, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: px0, y1: py0, x2: px0, y2: py1, stroke: "var(--ink)", "stroke-width": 2 });

      const pts = dagType === "confounder" ? confPoints : collPoints;
      let measuredR = 0;
      if (dagType === "confounder") {
        if (!conditionOnZ) {
          measuredR = corr(pts);
        } else {
          const g1 = pts.filter((p) => !p.highZ);
          const g2 = pts.filter((p) => p.highZ);
          measuredR = (corr(g1) + corr(g2)) / 2;
        }
      } else {
        measuredR = conditionOnZ ? corr(pts.filter((p) => p.highZ)) : corr(pts);
      }

      pts.forEach((p) => {
        const cx = px0 + p.x * (px1 - px0);
        const cy = py1 - p.y * (py1 - py0);
        const dimmed = dagType === "collider" && conditionOnZ && !p.highZ;
        const fill =
          dagType === "confounder" && conditionOnZ
            ? p.highZ
              ? "#0284c7"
              : "#d97706"
            : dimmed
              ? "#cbd5e1"
              : "#0f6e56";
        ctx.shape(layer, "circle", { cx, cy, r: dimmed ? 4.5 : 6.5, fill, opacity: dimmed ? 0.45 : 0.9 });
      });

      ctx.shape(
        layer,
        "text",
        { x: 438, y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: Math.abs(measuredR) > 0.3 ? "var(--warn-ink)" : "var(--success-ink)" },
        `Observed r(X, Y) = ${fmt(measuredR)}`,
      );

      ctx.status(
        dagType === "confounder"
          ? conditionOnZ
            ? "Conditioned on Z! Within each Z group, spurious X–Y correlation vanishes!"
            : "Spurious link! Common cause Z makes X and Y move together even though X doesn't cause Y."
          : conditionOnZ
            ? "Berkson's collider bias! Conditioning on Z > 0.52 creates a fake negative link!"
            : "True independence! X and Y are unrelated (r ≈ 0) until you condition on Z.",
      );
      addReadout(ctx, [
        ["DAG Structure", dagType === "confounder" ? "Confounder (X ← Z → Y)" : "Collider (X → Z ← Y)"],
        ["Condition on Z?", conditionOnZ ? "YES (Adjusted)" : "NO (Unadjusted)"],
        ["Observed Corr (r)", fmt(measuredR), Math.abs(measuredR) > 0.3 ? "#dc2626" : "#15803d"],
        ["True Causal X → Y", "0.00 (None)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "confounder", label: "Confounder" },
          { value: "collider", label: "Collider" },
        ],
        dagType,
        (v) => {
          dagType = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎛️ Toggle Condition on Z", () => {
        conditionOnZ = !conditionOnZ;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 12. PhD: MCMC Metropolis-Hastings Walker
  function mountMcmcWalker(ctx) {
    const svg = ctx.svg("Metropolis-Hastings random walker sampling a bimodal target distribution", "0 0 640 400");
    ctx.stage.append(svg);

    let propSigma = 1.6;
    let x = -2.0;
    let samples = [x];
    let accepted = 0;
    let proposed = 0;
    let timer = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.onCleanup(() => {
      if (timer) clearInterval(timer);
    });

    function targetPdf(v) {
      return 0.45 * normPdf(v, -2.2, 0.7) + 0.55 * normPdf(v, 2.2, 0.9);
    }

    function stepOnce() {
      const cand = x + propSigma * randNorm();
      proposed++;
      const alpha = Math.min(1, targetPdf(cand) / Math.max(1e-12, targetPdf(x)));
      if (Math.random() < alpha && cand >= -5.5 && cand <= 5.5) {
        x = cand;
        accepted++;
      }
      samples.push(x);
      if (samples.length > 500) samples = samples.slice(-500);
    }

    function render() {
      layer.replaceChildren();
      const minX = 64;
      const maxX = 576;
      const baseY = 316;
      const chartH = 228;
      const toPx = (v) => 320 + (clamp(v, -5.5, 5.5) / 5.5) * 256;

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--ink)", "stroke-width": 2.5 });
      for (let t = -4; t <= 4; t += 2) {
        const px = toPx(t);
        ctx.shape(layer, "text", { x: px, y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--ink)" }, t);
      }

      // Histogram of samples
      const bins = 24;
      const counts = Array(bins).fill(0);
      samples.forEach((v) => {
        const b = clamp(Math.floor(((v + 5.5) / 11) * bins), 0, bins - 1);
        counts[b]++;
      });
      const maxC = Math.max(1, ...counts);
      const bw = (maxX - minX) / bins;
      counts.forEach((c, i) => {
        if (!c) return;
        const h = (c / maxC) * chartH * 0.9;
        ctx.shape(layer, "rect", {
          x: minX + i * bw + 1,
          y: baseY - h,
          width: bw - 2,
          height: h,
          rx: 3,
          fill: "rgba(2, 132, 199, 0.45)",
        });
      });

      // Bimodal target curve
      const maxTarget = 0.28;
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const v = -5.5 + (i / 100) * 11;
        pts.push([toPx(v), baseY - (targetPdf(v) / maxTarget) * chartH]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#d97706", "stroke-width": 3.5 });

      // Walker dot & proposal halo
      const wx = toPx(x);
      const wy = baseY - (targetPdf(x) / maxTarget) * chartH;
      const haloW = (propSigma / 5.5) * 256;
      ctx.shape(layer, "line", { x1: clamp(wx - haloW, minX, maxX), y1: wy, x2: clamp(wx + haloW, minX, maxX), y2: wy, stroke: "#7c3aed", "stroke-width": 3, "stroke-dasharray": "4 3" });
      ctx.shape(layer, "circle", { cx: wx, cy: wy, r: 8.5, fill: "#7c3aed", stroke: "#ffffff", "stroke-width": 2.5 });

      const accPct = proposed ? Math.round((accepted / proposed) * 100) : 0;
      ctx.status(`Walker at x = ${fmt(x)} · Acceptance ${accPct}% — balanced σ hops between both hills!`);
      addReadout(ctx, [
        ["Proposal Step (σ)", fmt(propSigma, 1)],
        ["Current x", fmt(x), "#7c3aed"],
        ["Samples", String(samples.length)],
        ["Accept Rate", `${accPct}%`, accPct >= 20 && accPct <= 60 ? "#15803d" : "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.3", label: "Tiny σ=0.3" },
          { value: "1.6", label: "Good σ=1.6" },
          { value: "5.5", label: "Huge σ=5.5" },
        ],
        String(propSigma),
        (v) => {
          propSigma = Number(v);
          render();
        },
      ),
    ]);

    const autoBtn = ctx.btn("▶ Auto Walk", () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
        autoBtn.textContent = "▶ Auto Walk";
      } else {
        autoBtn.textContent = "⏸ Pause";
        timer = setInterval(() => {
          for (let i = 0; i < 4; i++) stepOnce();
          render();
        }, 70);
      }
      ctx.sfx.pop();
    }, { className: "stat-btn-violet" });

    ctrlRow(ctx, [
      ctx.btn("👣 Step 1", () => {
        stepOnce();
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🏃 Run 50", () => {
        for (let i = 0; i < 50; i++) stepOnce();
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      autoBtn,
    ]);

    render();
  }

  const chapters = [
    {
      id: "data-garden-tally",
      tier: "3-6",
      icon: "🌷",
      title: "Data Garden Tally & Die Bars",
      prompt: "Tap a flower height 1–6 to plant bars and find the balance point!",
      speech: {
        en: "Tap a number from one to six to grow flower bars and watch the mean balance triangle move!",
        fr: "Touche un chiffre de un à six pour faire pousser des fleurs et voir le point d’équilibre !",
        zh: "点一点一到六的数字，种出小花柱状图，看看平均数平衡点怎么移动！",
        yue: "撳一撳一至六嘅數字，種出花花柱狀圖，睇下平均數平衡點點樣郁！",
      },
      biggerIdea: {
        summary: "Every flower bar pulls on the seesaw! The mean is where a triangle fulcrum keeps all the bars balanced, while the median is simply the middle flower when lined up shortest to tallest.",
        formula: "Mean = (x₁ + x₂ + … + xₙ) / n · Median = middle sorted value",
        note: "A fair 6-sided die averages 3.5 in the long run, though small gardens can wiggle.",
      },
      mount: (ctx) => mountDataGardenTally(wrapCtx(ctx)),
    },
    {
      id: "fair-unfair-spinners",
      tier: "3-6",
      icon: "🌀",
      title: "Fair & Unfair Spinners",
      prompt: "Spin the colored wheel and compare your tallies to the slice sizes!",
      speech: {
        en: "Spin the wheel! Bigger slices catch the pointer more often over many spins.",
        fr: "Fais tourner la roue ! Les plus grandes parts gagnent plus souvent après plusieurs tours.",
        zh: "转一转转盘！在很多次之后，越大的扇区被转到的次数越多。",
        yue: "轉一轉轉盤！轉多幾次之後，越大塊嘅扇區會中得越多。",
      },
      biggerIdea: {
        summary: "One spin is a surprise, but 10 or 50 spins reveal the hidden wheel proportions! This is the Law of Large Numbers: empirical counts approach theoretical slice probabilities.",
        formula: "Empirical proportion = count(color) / total spins → P(color)",
        note: "Try switching between Fair (1/3 each) and Rare Mint (1/6) to test biased spinners.",
      },
      mount: (ctx) => mountSpinners(wrapCtx(ctx)),
    },
    {
      id: "outlier-mean-median",
      tier: "7-12",
      icon: "⚖️",
      title: "Mean vs Median Outlier Drag",
      prompt: "Drag the orange ★ outlier dot far right — watch Mean chase it while Median stays put!",
      speech: {
        en: "Drag the star dot far to the right and watch the mean chase it while the median stands firm!",
        fr: "Fais glisser l’étoile loin vers la droite et regarde la moyenne la suivre tandis que la médiane reste stable !",
        zh: "把橙色星星拖到最右边，看看平均数被它拉走，而中位数依然稳稳不动！",
        yue: "將橙色星星拖去最右邊，睇下平均數點樣被拉走，但中位數依然企定定！",
      },
      biggerIdea: {
        summary: "Because the mean adds every value, one giant outlier acts like a heavy kid sitting at the tip of a seesaw. The median only cares about rank order, making it resistant to extreme outliers.",
        formula: "Mean = ∑xᵢ / n (sensitive) · Median = middle rank (robust)",
        note: "That is why home prices and incomes usually report median instead of mean!",
      },
      mount: (ctx) => mountOutlierDrag(wrapCtx(ctx)),
    },
    {
      id: "boxplot-iqr",
      tier: "7-12",
      icon: "📦",
      title: "Boxplot, IQR & Spread",
      prompt: "Drag the purple ↑ dot past the red 1.5×IQR fence to create a statistical outlier!",
      speech: {
        en: "Drag the top dot past the red dashed fence to see how boxplots spot outliers!",
        fr: "Fais glisser le point le plus haut au-delà de la ligne rouge pour repérer une valeur aberrante !",
        zh: "把最高的数据点拖过红色虚线边界，看看箱线图怎么标出异常值！",
        yue: "將最高嗰點拖過紅色虛線，睇下箱形圖點樣搵出離群值！",
      },
      biggerIdea: {
        summary: "The Interquartile Range (IQR = Q3 − Q1) captures the middle 50% of the data. John Tukey's classic rule flags points farther than 1.5 × IQR beyond the box as outliers.",
        formula: "IQR = Q₃ − Q₁ · Upper Fence = Q₃ + 1.5 × IQR",
        note: "Notice the box width stays calm even when a single outlier leaps far away.",
      },
      mount: (ctx) => mountBoxplotIqr(wrapCtx(ctx)),
    },
    {
      id: "normal-binomial-poisson",
      tier: "hs",
      icon: "🔔",
      title: "Normal, Binomial & Poisson Explorer",
      prompt: "Drag the bell peak (μ, σ) or switch to Binomial & Poisson distributions!",
      speech: {
        en: "Drag the bell curve peak to shift its center and stretch its spread!",
        fr: "Fais glisser le sommet de la cloche pour déplacer sa moyenne et changer son écart-type !",
        zh: "拖动钟形曲线的顶点来改变均值和标准差，也可以切换二项分布和泊松分布！",
        yue: "拖動鐘形曲線個頂點嚟改平均值同標準差，仲可以轉去二項同泊松分佈！",
      },
      biggerIdea: {
        summary: "Three workhorse probability families: Normal curves describe continuous measurements (68–95–99.7% within 1, 2, 3σ); Binomial counts successes in n coin flips; Poisson counts rare events arriving at rate λ.",
        formula: "Normal N(μ, σ²) · Binomial(n, p): μ=np · Poisson(λ): μ=σ²=λ",
        note: "For large n and moderate p, Binomial shapes smoothly approach the Normal bell curve.",
      },
      mount: (ctx) => mountDistributions(wrapCtx(ctx)),
    },
    {
      id: "ols-regression-dragger",
      tier: "hs",
      icon: "📈",
      title: "Correlation & OLS Regression Dragger",
      prompt: "Drag the orange P dot to tilt the best-fit line and watch squared residuals shrink or grow!",
      speech: {
        en: "Drag the orange point and watch how ordinary least squares minimizes the red error squares!",
        fr: "Déplace le point orange et observe comment la droite des moindres carrés minimise les carrés rouges !",
        zh: "拖动橙色数据点，看看最小二乘直线如何让红色误差正方形总面积最小！",
        yue: "拖動橙色點，睇下最小二乘直線點樣令紅色誤差正方形面積最細！",
      },
      biggerIdea: {
        summary: "Ordinary Least Squares (OLS) picks the unique slope and intercept that minimize the total area of the red vertical residual squares. High-leverage points at the edges tug the slope strongly!",
        formula: "slope = ∑(xᵢ−x̄)(yᵢ−ȳ) / ∑(xᵢ−x̄)² · R² = 1 − SSE / SST",
        note: "Correlation r measures linear tightness in [−1, +1]; R² gives the fraction of variance explained.",
      },
      mount: (ctx) => mountOlsRegression(wrapCtx(ctx)),
    },
    {
      id: "bayes-medical-tree",
      tier: "hs",
      icon: "🧪",
      title: "Bayes' Theorem 1000-Person Grid",
      prompt: "Drag Prevalence and False-Positive handles — see why a 95% test on a rare 1% trait only means 16%!",
      speech: {
        en: "Drag the prevalence and false positive handles across a thousand people to see why rare traits trigger so many false alarms!",
        fr: "Fais glisser la prévalence et les faux positifs sur mille personnes pour voir pourquoi un test à 95% ne donne que 16% sur un trait rare !",
        zh: "拖动患病率和假阳性率手柄，在一千人的方格图里看看为什么稀有特征的阳性结果多数是虚惊一场！",
        yue: "拖動發病率同假陽性率手柄，喺一千人方格入面睇下點解罕見情況嘅陽性多數係假警報！",
      },
      biggerIdea: {
        summary: "When a trait is rare (1%, just 10 in 1,000 people), even a tiny 5% false-positive rate among the 990 unaffected people creates ~50 false alarms that outnumber the ~10 true positives!",
        formula: "P(Trait | +) = [P(+ | Trait) · P(Trait)] / [P(+ | Trait)·P(Trait) + P(+ | No)·P(No)]",
        note: "At 1% prevalence, 95% sensitivity, and 5% false-positive rate: P(Trait | +) = 9.5 / (9.5 + 49.5) ≈ 16.1%.",
      },
      mount: (ctx) => mountBayesMedicalTree(wrapCtx(ctx)),
    },
    {
      id: "clt-sampler",
      tier: "ug",
      icon: "🧪",
      title: "Central Limit Theorem Live Sampler",
      prompt: "Draw sample means (n=1, 5, 30) from skewed or bimodal urns — watch them turn Gaussian!",
      speech: {
        en: "Draw samples of size thirty from a skewed or bimodal urn and watch their means form a bell curve!",
        fr: "Tire des échantillons de taille trente d’une urne asymétrique et regarde leurs moyennes former une courbe en cloche !",
        zh: "从偏态或双峰总体中抽取样本容量为三十的样本，看看样本均值怎么变成正态钟形！",
        yue: "由偏態或者雙峰總體抽樣，睇下三十個樣本嘅平均值點樣變成正態鐘形！",
      },
      biggerIdea: {
        summary: "The Central Limit Theorem (CLT) explains why bell curves appear everywhere: no matter how skewed or two-humped the population is, the distribution of sample means converges to Normal(μ, σ²/n).",
        formula: "x̄ ~ approx N(μ, σ²/n) · Standard Error SE = σ / √n",
        note: "Notice how increasing n from 1 to 30 narrows the bell by √30 ≈ 5.5×!",
      },
      mount: (ctx) => mountCltSampler(wrapCtx(ctx)),
    },
    {
      id: "confidence-intervals",
      tier: "ug",
      icon: "🌧️",
      title: "Confidence Intervals Coverage Rain",
      prompt: "Drop 20 confidence intervals around true μ — see roughly 19 out of 20 catch the blue line!",
      speech: {
        en: "Drop twenty ninety-five percent confidence intervals and count how many catch the true mean line!",
        fr: "Laisse tomber vingt intervalles de confiance à quatre-vingt-quinze pour cent et compte combien attrapent la vraie moyenne !",
        zh: "投下二十个百分之九十五置信区间，看看大概有多少个抓住了真实的总体均值线！",
        yue: "跌二十個百分之九十五置信區間落嚟，數下有幾多個捉得住真實平均值條線！",
      },
      biggerIdea: {
        summary: "A 95% confidence interval does NOT mean μ jumps around—the parameter μ is fixed while random intervals rain around it. About 95% of repeated intervals cover true μ.",
        formula: "x̄ ± z* · (σ / √n) · z* = 1.645 (90%), 1.96 (95%), 2.576 (99%)",
        note: "Quadrupling sample size n halves the interval half-width!",
      },
      mount: (ctx) => mountConfidenceIntervals(wrapCtx(ctx)),
    },
    {
      id: "birthday-paradox-lln",
      tier: "ug",
      icon: "🎂",
      title: "Birthday Paradox & Law of Large Numbers",
      prompt: "Drag party size n along the curve and run +100 or +1000 rooms — watch 23 guests cross 50% matches!",
      speech: {
        en: "Drag party size to twenty-three and run hundreds of simulated rooms to watch collision odds converge past fifty percent!",
        fr: "Fais glisser la taille du groupe à vingt-trois et lance cent ou mille essais pour voir la fréquence converger au-delà de cinquante pour cent !",
        zh: "把聚会人数拖到二十三人，运行上百或上千次房间模拟，看看大数定律下生日碰撞率怎样稳稳超过百分之五十！",
        yue: "將派對人數拉去二十三人，模擬幾百或一千個房間，睇下大數定律點樣令撞生日機會穩穩超過百分之五十！",
      },
      biggerIdea: {
        summary: "Why do only 23 people give a 50.7% chance of a shared birthday? Because 23 guests create 23×22/2 = 253 pairs to check! By the Law of Large Numbers, empirical room matches converge to the exact curve as trials grow.",
        formula: "P(match) = 1 − ∏_{k=0}^{n−1} (365 − k)/365,   Pairs = n(n−1)/2",
        note: "At n = 23, P(match) ≈ 50.73%; by n = 50, it climbs above 97%!",
      },
      mount: (ctx) => mountBirthdayParadoxLln(wrapCtx(ctx)),
    },
    {
      id: "hypothesis-power",
      tier: "ms",
      icon: "⚡",
      title: "Hypothesis Testing, p-Value & Power",
      prompt: "Drag H₁ right or adjust α to balance Type I error (α), Type II error (β), and Power!",
      speech: {
        en: "Drag the alternative curve to trade off false alarms, missed discoveries, and statistical power!",
        fr: "Fais glisser la courbe alternative pour équilibrer faux positifs, faux négatifs et puissance statistique !",
        zh: "拖动备择假设曲线，平衡第一类错误、第二类错误和检验功效！",
        yue: "拖動備擇假設曲線，平衡第一類錯誤、第二類錯誤同檢驗功效！",
      },
      biggerIdea: {
        summary: "Neyman-Pearson testing weighs two risks: α (false alarm when H₀ is true) and β (missing a real effect when H₁ is true). Statistical power 1 − β rises with larger effect size δ or bigger sample size n.",
        formula: "Power = 1 − β = P(Reject H₀ | H₁ true) = 1 − Φ(z_α − δ)",
        note: "Lowering α without increasing n shrinks false positives at the cost of higher β (lower power).",
      },
      mount: (ctx) => mountHypothesisPower(wrapCtx(ctx)),
    },
    {
      id: "bayesian-beta-binomial",
      tier: "ms",
      icon: "🎯",
      title: "Bayesian Beta-Binomial Updater",
      prompt: "Flip Heads and Tails to watch your prior belief morph smoothly into a sharper posterior!",
      speech: {
        en: "Toss heads and tails to watch Bayes rule update your dashed prior into a sharp purple posterior curve!",
        fr: "Lance pile ou face pour voir la règle de Bayes transformer la courbe a priori en courbe a posteriori !",
        zh: "抛几次硬币，看看贝叶斯定理怎么把虚线先验平滑更新成更尖锐的紫色后验分布！",
        yue: "擲幾次公字，睇下貝葉斯公式點樣將虛線先驗更新成更尖銳嘅紫色後驗分佈！",
      },
      biggerIdea: {
        summary: "Because Beta(α, β) is conjugate to Binomial coin flips, Bayes' theorem reduces to simple counting: add observed heads to α and observed tails to β!",
        formula: "Prior Beta(α, β) + (H, T) ⇒ Posterior Beta(α + H, β + T)",
        note: "Even different priors agree closely once plenty of flips accumulate.",
      },
      mount: (ctx) => mountBayesianBeta(wrapCtx(ctx)),
    },
    {
      id: "causal-dags",
      tier: "phd",
      icon: "🕸️",
      title: "Causal DAGs & Collider/Confounder Bias",
      prompt: "Toggle conditioning on Z under Confounder vs Collider to watch fake correlation vanish or appear!",
      speech: {
        en: "Toggle conditioning on Z! Controlling a confounder removes bias, while conditioning on a collider creates bias!",
        fr: "Active le conditionnement sur Z ! Contrôler un facteur de confusion enlève le biais, mais conditionner sur un collisionneur crée un faux biais !",
        zh: "切换对变量 Z 的条件控制！控制混杂因子能消除伪相关，但控制对撞因子反而会制造偏差！",
        yue: "切換對 Z 嘅條件控制！控制混雜因子會消除假關聯，但控制對撞因子反而會製造偏差！",
      },
      biggerIdea: {
        summary: "Judea Pearl's d-separation rules explain why 'control for everything' can backfire: forks (X ← Z → Y) open a backdoor path until you condition on Z, whereas colliders (X → Z ← Y) stay closed until you condition on Z (Berkson's paradox).",
        formula: "Backdoor Criterion: block forks, NEVER condition on colliders or their descendants",
        note: "Classic Berkson example: among hospitalized patients (Z=1), two independent diseases look negatively correlated!",
      },
      mount: (ctx) => mountCausalDags(wrapCtx(ctx)),
    },
    {
      id: "mcmc-walker",
      tier: "phd",
      icon: "🥾",
      title: "MCMC Metropolis-Hastings Walker",
      prompt: "Tune proposal step σ and step the random walker across a bimodal landscape!",
      speech: {
        en: "Step the Metropolis-Hastings walker! Too tiny gets stuck in one peak, while balanced steps explore both peaks!",
        fr: "Fais marcher l’algorithme de Metropolis-Hastings ! Un pas trop petit reste bloqué dans un seul pic !",
        zh: "让马尔可夫链蒙特卡洛游走器出发！步长太小会困在一个峰里，合适步长才能跨过两个峰！",
        yue: "開動 MCMC 隨機行者！步幅太細會困死喺一個山峰，啱啱好先至可以穿梭兩個山峰！",
      },
      biggerIdea: {
        summary: "When normalizing constants are intractable in Bayesian posteriors, Metropolis-Hastings proposes random steps and accepts with probability min(1, p(x')/p(x)), guaranteeing the stationary distribution equals target p(x).",
        formula: "α(x → x') = min(1, [p(x') q(x|x')] / [p(x) q(x'|x)])",
        note: "Goldilocks tuning: ~23–44% acceptance balances mode mixing and rejection waste.",
      },
      mount: (ctx) => mountMcmcWalker(wrapCtx(ctx)),
    },
  ];

  S.create({
    id: "statistics",
    title: "Statistics · Data Garden",
    icon: "📊",
    subtitle: "From little flower tallies to Bayesian inference & MCMC.",
    help: "Grow flower tallies, spin chance wheels, pull outliers, explore Bayes' theorem, simulate the birthday paradox, and steer MCMC chains across 14 hands-on chapters from Ages 3–6 to PhD.",
    chapters,
  });
})();
