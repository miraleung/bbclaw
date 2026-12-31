/* Unit 2 (Ages 7–12): Exploratory Data, Spread, Dice & Sampling — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const L = () => window.StatisticsLab;

  // 2.1: Mean vs Median Outlier Drag (Preserves stem_and_survival_apps.cjs dragChapter)
  function mountOutlierDrag(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, medianOf } = L();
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
      color: "#b45309",
      r: 14,
      hitR: 26,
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

      ctx.shape(staticLayer, "line", { x1: minX, y1: lineY, x2: maxX, y2: lineY, stroke: "var(--stat-svg-ink)", "stroke-width": 3.5 });
      for (let v = 0; v <= 20; v += 2) {
        const xx = toPx(v);
        ctx.shape(staticLayer, "line", { x1: xx, y1: lineY - 8, x2: xx, y2: lineY + 8, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });
        ctx.shape(staticLayer, "text", { x: xx, y: lineY + 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--stat-svg-ink)" }, v);
      }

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

      const ox = toPx(outlier);
      ctx.shape(staticLayer, "line", { x1: ox, y1: lineY, x2: ox, y2: lineY - 34, stroke: "var(--stat-svg-amber)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      ctx.shape(
        staticLayer,
        "text",
        { x: clamp(ox, 86, 554), y: lineY - 60, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-amber)" },
        `Outlier = ${fmt(outlier, 1)}`,
      );

      const mx = toPx(mean);
      const mdx = toPx(med);
      ctx.shape(staticLayer, "polygon", {
        points: `${mx},${lineY + 2} ${mx - 12},${lineY + 22} ${mx + 12},${lineY + 22}`,
        fill: "var(--stat-svg-coral)",
      });
      ctx.shape(
        staticLayer,
        "text",
        { x: clamp(mx, 80, 560), y: lineY + 54, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-coral)" },
        `Mean = ${fmt(mean)}`,
      );

      ctx.shape(staticLayer, "rect", {
        x: clamp(mdx - 60, 44, 476),
        y: 52,
        width: 120,
        height: 28,
        rx: 14,
        fill: "#0f6e56",
      });
      ctx.shape(
        staticLayer,
        "text",
        { x: clamp(mdx, 104, 536), y: 70, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "#ffffff" },
        `Median = ${fmt(med)}`,
      );
      ctx.shape(staticLayer, "line", { x1: mdx, y1: 80, x2: mdx, y2: lineY, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      moveHandle(outHandle, ox, lineY - 34);

      const gap = Math.abs(mean - med);
      ctx.status(
        gap >= 1.5
          ? `Outlier pulled Mean to ${fmt(mean)}; Median stayed at ${fmt(med)}!`
          : "Drag orange ★ toward 20 and watch Mean chase it!",
        gap >= 1.5 ? "good" : "",
      );
      addReadout(ctx, [
        ["Outlier Value", fmt(outlier, 1), "var(--stat-svg-amber)"],
        ["Mean (Chases!)", fmt(mean), "var(--stat-svg-coral)"],
        ["Median (Steady!)", fmt(med), "var(--stat-svg-mint)"],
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

  // 2.2: Boxplot, IQR & Spread
  function mountBoxplotIqr(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, medianOf } = L();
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
      color: "#6d28d9",
      r: 13,
      hitR: 26,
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

      const axisY = 326;
      ctx.shape(plotLayer, "line", { x1: minX, y1: axisY, x2: maxX, y2: axisY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      for (let v = 0; v <= 22; v += 2) {
        const xx = toPx(v);
        ctx.shape(plotLayer, "line", { x1: xx, y1: axisY - 6, x2: xx, y2: axisY + 6, stroke: "var(--stat-svg-ink)", "stroke-width": 1.5 });
        ctx.shape(plotLayer, "text", { x: xx, y: axisY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, v);
      }

      if (hiFence <= 22) {
        const fx = toPx(hiFence);
        ctx.shape(plotLayer, "line", { x1: fx, y1: 68, x2: fx, y2: 262, stroke: "var(--stat-svg-coral)", "stroke-width": 2, "stroke-dasharray": "6 4" });
        ctx.shape(
          plotLayer,
          "text",
          { x: clamp(fx, 96, 540), y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-coral)" },
          `Fence ${fmt(hiFence, 1)}`,
        );
      }

      const by = 160;
      const x1 = toPx(q1);
      const xm = toPx(med);
      const x3 = toPx(q3);
      const xLo = toPx(wLo);
      const xHi = toPx(wHi);

      ctx.shape(plotLayer, "line", { x1: xLo, y1: by, x2: x1, y2: by, stroke: "var(--stat-svg-mint)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: x3, y1: by, x2: xHi, y2: by, stroke: "var(--stat-svg-mint)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: xLo, y1: by - 20, x2: xLo, y2: by + 20, stroke: "var(--stat-svg-mint)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: xHi, y1: by - 20, x2: xHi, y2: by + 20, stroke: "var(--stat-svg-mint)", "stroke-width": 3.5 });

      ctx.shape(plotLayer, "rect", {
        x: x1,
        y: by - 42,
        width: Math.max(8, x3 - x1),
        height: 84,
        rx: 10,
        fill: "var(--stat-svg-mint-fill)",
        stroke: "var(--stat-svg-mint)",
        "stroke-width": 3,
      });
      ctx.shape(plotLayer, "line", { x1: xm, y1: by - 42, x2: xm, y2: by + 42, stroke: "var(--stat-svg-amber)", "stroke-width": 4.5 });

      ctx.shape(plotLayer, "text", { x: x1 - 6, y: by - 52, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Q1 ${fmt(q1, 1)}`);
      ctx.shape(plotLayer, "text", { x: xm, y: by + 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-amber)" }, `Med ${fmt(med, 1)}`);
      ctx.shape(plotLayer, "text", { x: x3 + 6, y: by - 52, "text-anchor": "start", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Q3 ${fmt(q3, 1)}`);

      outliers.forEach((ov) => {
        const ox = toPx(ov);
        ctx.shape(plotLayer, "circle", { cx: ox, cy: by, r: 9, fill: "var(--stat-svg-coral-fill)", stroke: "var(--stat-svg-coral)", "stroke-width": 3 });
        ctx.shape(plotLayer, "text", { x: clamp(ox, 80, 560), y: by - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-coral)" }, "Outlier!");
      });

      base.forEach((v) => {
        ctx.shape(plotLayer, "circle", { cx: toPx(v), cy: 282, r: 7, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 1.5 });
      });

      moveHandle(topHandle, toPx(topVal), 282, outliers.length ? "#dc2626" : "#6d28d9");

      ctx.status(
        outliers.length
          ? `Outlier detected past 1.5×IQR fence (${fmt(hiFence, 1)}) — notice the middle box IQR stays sturdy!`
          : "Drag the purple ↑ dot right past the red dashed 1.5×IQR fence!",
        outliers.length ? "warn" : "",
      );
      addReadout(ctx, [
        ["5-Number Summary", `${wLo} · ${fmt(q1, 1)} · ${fmt(med, 1)} · ${fmt(q3, 1)} · ${sorted[8]}`],
        ["IQR (Q3 − Q1)", fmt(iqr, 1), "var(--stat-svg-mint)"],
        ["Upper Fence", fmt(hiFence, 1), "var(--stat-svg-coral)"],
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

  // 2.3: Variance & Standard Deviation Squares (7-12)
  function mountVarianceSquares(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, meanOf, varianceOf } = L();
    const svg = ctx.svg("Squared deviation boxes from the mean showing sample variance and standard deviation", "0 0 640 400");
    ctx.stage.append(svg);

    let pts = [3.5, 4.5, 5.5, 6.5];
    const minX = 64;
    const maxX = 576;
    const baseY = 264;
    const toPx = (v) => minX + (v / 10) * (maxX - minX);
    const toVal = (px) => clamp(Math.round(((px - minX) / (maxX - minX)) * 10 * 4) / 4, 0.5, 9.5);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const handles = pts.map((v, i) =>
      ctx.handle(handleLayer, toPx(v), baseY, {
        color: i === 3 ? "#b45309" : "#0369a1",
        r: 11,
        hitR: 24,
        label: `x${i + 1}`,
        pulse: i === 3,
        attrs: { "aria-label": `Drag point x${i + 1} along the number line` },
        onDrag: {
          onMove: (px) => {
            pts[i] = toVal(px);
            ctx.sfx.tone(240 + pts[i] * 28, 0.04);
            render();
          },
        },
      }),
    );

    function render() {
      layer.replaceChildren();
      const mu = meanOf(pts);
      const s2 = varianceOf(pts, 1);
      const sd = Math.sqrt(s2);

      // Axis [0..10]
      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 3 });
      for (let v = 0; v <= 10; v++) {
        const xx = toPx(v);
        ctx.shape(layer, "line", { x1: xx, y1: baseY - 6, x2: xx, y2: baseY + 6, stroke: "var(--stat-svg-ink)", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: xx, y: baseY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, v);
      }

      // Draw ±1 SD bracket bar below axis
      const loSd = toPx(clamp(mu - sd, 0, 10));
      const hiSd = toPx(clamp(mu + sd, 0, 10));
      ctx.shape(layer, "rect", { x: loSd, y: baseY + 34, width: Math.max(4, hiSd - loSd), height: 12, rx: 6, fill: "var(--stat-svg-mint-fill)", stroke: "var(--stat-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: clamp(toPx(mu), 110, 530), y: baseY + 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `Mean ± 1 SD = ${fmt(mu)} ± ${fmt(sd)}`);

      // Mean vertical line
      const mx = toPx(mu);
      ctx.shape(layer, "line", { x1: mx, y1: 42, x2: mx, y2: baseY, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: clamp(mx, 90, 550), y: 32, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `x̄ = ${fmt(mu)}`);

      // Squared deviation squares (stacked subtly above axis, capped to viewBox height)
      const colors = ["var(--stat-svg-blue-fill)", "var(--stat-svg-violet-fill)", "var(--stat-svg-mint-fill)", "var(--stat-svg-amber-fill)"];
      const strokes = ["var(--stat-svg-blue)", "var(--stat-svg-violet)", "var(--stat-svg-mint)", "var(--stat-svg-amber)"];
      pts.forEach((val, idx) => {
        const px = toPx(val);
        const side = Math.min(180, Math.abs(px - mx));
        if (side > 3) {
          const sx = Math.min(px, mx);
          const sy = Math.max(44, baseY - side);
          ctx.shape(layer, "rect", {
            x: sx,
            y: sy,
            width: side,
            height: side,
            fill: colors[idx],
            stroke: strokes[idx],
            "stroke-width": 1.8,
            opacity: 0.72,
          });
        }
        moveHandle(handles[idx], px, baseY);
      });

      ctx.status(`Pull any dot away from x̄ = ${fmt(mu)} to watch squared boxes grow into Variance s² = ${fmt(s2)}!`);
      addReadout(ctx, [
        ["Mean (x̄)", fmt(mu), "var(--stat-svg-mint)"],
        ["Sum of Squares", fmt(s2 * (pts.length - 1)), "var(--stat-svg-amber)"],
        ["Variance (s²)", fmt(s2), "var(--stat-svg-coral)"],
        ["Std Dev (s = √s²)", fmt(sd), "var(--stat-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tight Cluster", () => {
        pts = [4.5, 4.75, 5.25, 5.5];
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("Wide Spread", () => {
        pts = [1.5, 3.0, 7.0, 8.5];
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("One Outlier", () => {
        pts = [3.0, 3.5, 4.0, 9.5];
        ctx.sfx.boing();
        render();
      }, { className: "stat-btn-amber" }),
    ]);

    render();
  }

  // 2.4: Stem-and-Leaf & Histograms (7-12)
  function mountStemLeafHistograms(ctx) {
    const { clamp, fmt, addReadout, ctrlRow, svgBtn, medianOf } = L();
    const svg = ctx.svg("Side-by-side interactive histogram with adjustable bin widths and stem-and-leaf plot", "0 0 640 400");
    ctx.stage.append(svg);

    let scores = [52, 56, 61, 63, 64, 68, 71, 72, 74, 77, 79, 82, 85, 88, 93];
    let binWidth = 10; // 5 | 10 | 20
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();

      // Left panel: Histogram on [40..100]
      ctx.shape(layer, "rect", { x: 24, y: 26, width: 368, height: 344, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 208, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Histogram (Bin Width = ${binWidth})`);

      const hMinX = 56;
      const hMaxX = 368;
      const baseY = 316;
      const maxH = 224;
      ctx.shape(layer, "line", { x1: hMinX, y1: baseY, x2: hMaxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });

      const numBins = Math.round(60 / binWidth);
      const counts = Array(numBins).fill(0);
      for (const s of scores) {
        const idx = clamp(Math.floor((s - 40) / binWidth), 0, numBins - 1);
        counts[idx]++;
      }
      const maxC = Math.max(4, ...counts);
      const bw = (hMaxX - hMinX) / numBins;

      counts.forEach((cnt, i) => {
        const lo = 40 + i * binWidth;
        const bx = hMinX + i * bw;
        const bh = (cnt / maxC) * maxH;

        const g = svgBtn(ctx, btnLayer, `Add score inside bin ${lo} to ${lo + binWidth}`, () => {
          const val = clamp(lo + Math.floor(Math.random() * binWidth), 40, 99);
          scores = [...scores, val].slice(-28);
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "rect", { x: bx, y: 66, width: bw, height: 268, fill: "transparent" });

        if (cnt > 0) {
          ctx.shape(layer, "rect", {
            x: bx + 2,
            y: baseY - bh,
            width: Math.max(6, bw - 4),
            height: bh,
            rx: 5,
            fill: "#0284c7",
            stroke: "var(--stat-svg-ink)",
            "stroke-width": 1.2,
          });
          ctx.shape(layer, "text", { x: bx + bw * 0.5, y: Math.max(76, baseY - bh - 6), "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-ink)" }, cnt);
        }
        ctx.shape(layer, "text", { x: bx, y: baseY + 18, "text-anchor": "middle", "font-size": 10.5, fill: "var(--stat-svg-muted)" }, lo);
      });
      ctx.shape(layer, "text", { x: hMaxX, y: baseY + 18, "text-anchor": "middle", "font-size": 10.5, fill: "var(--stat-svg-muted)" }, "100");
      ctx.shape(layer, "text", { x: 208, y: 356, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--stat-svg-muted)" }, "Tap any bar to add a score!");

      // Right panel: Stem-and-Leaf (Stems 4..9)
      ctx.shape(layer, "rect", { x: 406, y: 26, width: 210, height: 344, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 511, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Stem-and-Leaf Plot");
      ctx.shape(layer, "line", { x1: 454, y1: 68, x2: 454, y2: 332, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5 });

      const sorted = [...scores].sort((a, b) => a - b);
      for (let stem = 4; stem <= 9; stem++) {
        const y = 96 + (stem - 4) * 42;
        const leaves = sorted.filter((v) => Math.floor(v / 10) === stem).map((v) => v % 10);
        ctx.shape(layer, "text", { x: 440, y: y, "text-anchor": "end", "font-size": 14, "font-weight": 900, fill: "var(--stat-svg-mint)" }, stem);
        const leafStr = leaves.length ? leaves.slice(0, 11).join(" ") + (leaves.length > 11 ? "…" : "") : "—";
        ctx.shape(layer, "text", { x: 468, y: y, "font-size": 13.5, "font-weight": 700, fill: "var(--stat-svg-ink)" }, leafStr);
      }
      ctx.shape(layer, "text", { x: 511, y: 356, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--stat-svg-muted)" }, "Key: 7 | 4 = 74");

      const med = medianOf(scores);
      ctx.status(`Bin width = ${binWidth}: Histograms show shape, while Stem-and-Leaf keeps every digit!`);
      addReadout(ctx, [
        ["Bin Width", `${binWidth} pts (${numBins} bins)`],
        ["Data Count (n)", String(scores.length)],
        ["Median Score", fmt(med, 0), "var(--stat-svg-mint)"],
        ["Range", `${sorted[0]} – ${sorted[sorted.length - 1]}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "5", label: "Width 5" },
          { value: "10", label: "Width 10" },
          { value: "20", label: "Width 20" },
        ],
        String(binWidth),
        (v) => {
          binWidth = Number(v);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎲 Bimodal Exam", () => {
        scores = [46, 48, 51, 53, 55, 57, 81, 83, 84, 87, 88, 91, 92, 95, 97];
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-sky" }),
      ctx.btn("↺ Reset Scores", () => {
        scores = [52, 56, 61, 63, 64, 68, 71, 72, 74, 77, 79, 82, 85, 88, 93];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.5: Two-Way Frequency Tables (7-12)
  function mountTwoWayFrequency(ctx) {
    const { fmt, addReadout, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("Interactive 2 by 2 frequency table and proportional mosaic bars", "0 0 640 400");
    ctx.stage.append(svg);

    let cells = [
      [18, 6], // Studied: [Pass, Retry]
      [6, 10], // Skipped: [Pass, Retry]
    ];
    let view = "count"; // count | row | col

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();

      const r0 = cells[0][0] + cells[0][1];
      const r1 = cells[1][0] + cells[1][1];
      const c0 = cells[0][0] + cells[1][0];
      const c1 = cells[0][1] + cells[1][1];
      const total = Math.max(1, r0 + r1);

      // Left 2x2 table
      ctx.shape(layer, "rect", { x: 24, y: 34, width: 326, height: 326, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 187, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Two-Way Table (Tap cell +2)");

      ctx.shape(layer, "text", { x: 182, y: 92, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-mint)" }, "Pass");
      ctx.shape(layer, "text", { x: 280, y: 92, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-coral)" }, "Retry");

      const rowLabels = ["Studied", "Skipped"];
      const rowTotals = [r0, r1];
      const colTotals = [c0, c1];

      for (let r = 0; r < 2; r++) {
        const y = 110 + r * 92;
        ctx.shape(layer, "text", { x: 82, y: y + 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-ink)" }, rowLabels[r]);
        for (let c = 0; c < 2; c++) {
          const x = 136 + c * 98;
          const val = cells[r][c];
          const g = svgBtn(ctx, btnLayer, `Add 2 to ${rowLabels[r]} ${c === 0 ? "Pass" : "Retry"}`, () => {
            cells[r][c] = cells[r][c] >= 36 ? 2 : cells[r][c] + 2;
            ctx.sfx.pop();
            render();
          });
          ctx.shape(g, "rect", {
            x,
            y,
            width: 86,
            height: 76,
            rx: 12,
            fill: c === 0 ? "var(--stat-svg-mint-fill)" : "var(--stat-svg-coral-fill)",
            stroke: c === 0 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)",
            "stroke-width": 2,
          });
          const labelTxt =
            view === "count"
              ? String(val)
              : view === "row"
                ? `${Math.round((val / Math.max(1, rowTotals[r])) * 100)}%`
                : `${Math.round((val / Math.max(1, colTotals[c])) * 100)}%`;
          ctx.shape(layer, "text", { x: x + 43, y: y + 44, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--stat-svg-ink)" }, labelTxt);
        }
      }
      ctx.shape(layer, "text", { x: 187, y: 330, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `Total N = ${total} · Studied ${r0}, Skipped ${r1}`);

      // Right Mosaic / Conditional bars
      ctx.shape(layer, "rect", { x: 366, y: 34, width: 250, height: 326, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 491, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Pass Rate Comparison");

      const pStudied = cells[0][0] / Math.max(1, r0);
      const pSkipped = cells[1][0] / Math.max(1, r1);
      [
        ["Studied", pStudied, 420],
        ["Skipped", pSkipped, 522],
      ].forEach(([lbl, prob, bx]) => {
        const barH = 200;
        const passH = prob * barH;
        const topY = 98;
        ctx.shape(layer, "rect", { x: bx, y: topY, width: 58, height: barH, rx: 10, fill: "#b91c1c" });
        ctx.shape(layer, "rect", { x: bx, y: topY + (barH - passH), width: 58, height: passH, rx: 10, fill: "#0f6e56" });
        ctx.shape(layer, "text", { x: bx + 29, y: topY + barH + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, lbl);
        ctx.shape(layer, "text", { x: bx + 29, y: topY - 10, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `${Math.round(prob * 100)}%`);
      });

      const diffPct = Math.round((pStudied - pSkipped) * 100);
      ctx.status(`P(Pass | Studied) = ${Math.round(pStudied * 100)}% vs P(Pass | Skipped) = ${Math.round(pSkipped * 100)}%`);
      addReadout(ctx, [
        ["P(Pass | Studied)", `${Math.round(pStudied * 100)}%`, "var(--stat-svg-mint)"],
        ["P(Pass | Skipped)", `${Math.round(pSkipped * 100)}%`, "var(--stat-svg-coral)"],
        ["Lift (Difference)", `${diffPct >= 0 ? "+" : ""}${diffPct} pts`],
        ["Total N", String(total)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "count", label: "Counts" },
          { value: "row", label: "Row %" },
          { value: "col", label: "Col %" },
        ],
        view,
        (v) => {
          view = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚖️ Independent (0 lift)", () => {
        cells = [[12, 8], [12, 8]];
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-sky" }),
      ctx.btn("↺ Reset Grid", () => {
        cells = [[18, 6], [6, 10]];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.6: Scatter Correlation Intuition (7-12)
  function mountScatterCorrelation(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pearsonCorr } = L();
    const svg = ctx.svg("Scatter plot with draggable correlation points showing r from -1 to +1", "0 0 640 400");
    ctx.stage.append(svg);

    let basePts = [
      [1.5, 2.0],
      [2.5, 3.0],
      [3.5, 3.8],
      [4.5, 4.8],
      [5.5, 5.8],
      [6.5, 6.7],
      [7.5, 7.6],
    ];
    let handlePt = [8.5, 8.6];

    const minX = 96;
    const maxX = 544;
    const minY = 52;
    const maxY = 336;
    const toPx = (x, y) => [minX + (x / 10) * (maxX - minX), maxY - (y / 10) * (maxY - minY)];
    const toData = (px, py) => [
      clamp(Math.round(((px - minX) / (maxX - minX)) * 10 * 5) / 5, 0.5, 9.5),
      clamp(Math.round(((maxY - py) / (maxY - minY)) * 10 * 5) / 5, 0.5, 9.5),
    ];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const [hx0, hy0] = toPx(handlePt[0], handlePt[1]);
    const hNode = ctx.handle(handleLayer, hx0, hy0, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag scatter dot P to change correlation r" },
      onDrag: {
        onMove: (px, py) => {
          handlePt = toData(px, py);
          ctx.sfx.tone(260 + handlePt[1] * 24, 0.04);
          render();
        },
      },
    });

    function setPreset(kind) {
      if (kind === "pos") {
        basePts = [[1.5, 2.0], [2.5, 3.0], [3.5, 3.8], [4.5, 4.8], [5.5, 5.8], [6.5, 6.7], [7.5, 7.6]];
        handlePt = [8.5, 8.6];
      } else if (kind === "zero") {
        basePts = [[1.8, 7.4], [2.6, 2.4], [3.8, 6.8], [4.8, 3.2], [6.0, 7.8], [6.8, 2.6], [7.8, 5.4]];
        handlePt = [8.4, 5.0];
      } else {
        basePts = [[1.5, 8.2], [2.5, 7.3], [3.5, 6.5], [4.5, 5.4], [5.5, 4.3], [6.5, 3.2], [7.5, 2.3]];
        handlePt = [8.5, 1.5];
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const all = [...basePts, handlePt];
      const r = pearsonCorr(all);

      ctx.shape(layer, "line", { x1: minX, y1: maxY, x2: maxX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: minY, x2: minX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let t = 0; t <= 10; t += 2) {
        const [tx] = toPx(t, 0);
        const [, ty] = toPx(0, t);
        ctx.shape(layer, "text", { x: tx, y: maxY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, t);
        ctx.shape(layer, "text", { x: minX - 16, y: ty + 4, "text-anchor": "end", "font-size": 12, fill: "var(--stat-svg-ink)" }, t);
      }

      basePts.forEach(([x, y]) => {
        const [px, py] = toPx(x, y);
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 8, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
      });

      const [hx, hy] = toPx(handlePt[0], handlePt[1]);
      moveHandle(hNode, hx, hy);

      const mood = r > 0.65 ? "Strong Positive (+)" : r < -0.65 ? "Strong Negative (−)" : Math.abs(r) < 0.25 ? "Near Zero (Cloud)" : "Moderate";
      ctx.shape(
        layer,
        "text",
        { x: 320, y: 34, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: r >= 0.3 ? "var(--stat-svg-mint)" : r <= -0.3 ? "var(--stat-svg-coral)" : "var(--stat-svg-amber)" },
        `Correlation r = ${fmt(r, 2)} · ${mood}`,
      );

      ctx.status(`Correlation r = ${fmt(r, 2)} — drag orange P across the plot to see how one point shifts r!`);
      addReadout(ctx, [
        ["Correlation (r)", fmt(r, 2), r >= 0 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
        ["Direction", mood],
        ["Point P", `(${fmt(handlePt[0], 1)}, ${fmt(handlePt[1], 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↗ Positive r", () => setPreset("pos"), { className: "stat-btn-mint" }),
      ctx.btn("☁️ Zero Cloud", () => setPreset("zero"), { className: "stat-btn-sky" }),
      ctx.btn("↘ Negative r", () => setPreset("neg"), { className: "stat-btn-coral" }),
    ]);

    render();
  }

  // 2.7: Fair Dice Monte Carlo (<canvas> + SVG overlay) (7-12)
  function mountFairDiceMonteCarlo(ctx) {
    const { fmt, addReadout, ctrlRow, createCanvasStage, cssVar } = L();
    const { canvas, g2d, svg, w, h } = createCanvasStage(ctx, "Canvas Monte Carlo simulator rolling two dice to build the 2 to 12 sum distribution");

    let mode = "fair"; // fair | loaded
    let counts = Array(11).fill(0); // sums 2..12
    let totalRolls = 0;
    let lastPair = [3, 4];

    const overlayLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function rollDie(loaded) {
      if (!loaded) return 1 + Math.floor(Math.random() * 6);
      // Loaded: P(6)=0.40, others=0.12 each
      const r = Math.random();
      if (r < 0.4) return 6;
      return 1 + Math.floor((r - 0.4) / 0.12);
    }

    function rollBatch(n) {
      for (let i = 0; i < n; i++) {
        const d1 = rollDie(mode === "loaded");
        const d2 = rollDie(mode === "loaded");
        counts[d1 + d2 - 2]++;
        totalRolls++;
        if (i === n - 1) lastPair = [d1, d2];
      }
      ctx.sfx.chime();
      render();
    }

    function theoProbs() {
      const p1 = mode === "loaded" ? [0.12, 0.12, 0.12, 0.12, 0.12, 0.40] : Array(6).fill(1 / 6);
      const out = Array(11).fill(0);
      for (let a = 0; a < 6; a++) {
        for (let b = 0; b < 6; b++) {
          out[a + b] += p1[a] * p1[b];
        }
      }
      return out;
    }

    function render() {
      overlayLayer.replaceChildren();
      const theo = theoProbs();
      const minX = 56;
      const maxX = 584;
      const baseY = 336;
      const chartH = 228;
      const bw = (maxX - minX) / 11;
      const maxProb = Math.max(0.22, ...theo, ...counts.map((c) => (totalRolls ? c / totalRolls : 0)));

      if (g2d) {
        g2d.clearRect(0, 0, w, h);
        const barCol = cssVar(canvas, "--stat-svg-blue", "#0369a1");
        counts.forEach((cnt, idx) => {
          const p = totalRolls ? cnt / totalRolls : 0;
          const bh = (p / maxProb) * chartH;
          const bx = minX + idx * bw + 6;
          g2d.fillStyle = barCol;
          g2d.globalAlpha = 0.82;
          g2d.fillRect(bx, baseY - bh, bw - 12, bh);
        });
        g2d.globalAlpha = 1;
      }

      ctx.shape(overlayLayer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      theo.forEach((tp, idx) => {
        const cx = minX + (idx + 0.5) * bw;
        const ty = baseY - (tp / maxProb) * chartH;
        ctx.shape(overlayLayer, "line", {
          x1: cx - bw * 0.36,
          y1: ty,
          x2: cx + bw * 0.36,
          y2: ty,
          stroke: "var(--stat-svg-amber)",
          "stroke-width": 3,
        });
        ctx.shape(overlayLayer, "text", { x: cx, y: baseY + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-ink)" }, idx + 2);
      });

      ctx.shape(overlayLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Latest Roll: [${lastPair[0]}] + [${lastPair[1]}] = ${lastPair[0] + lastPair[1]} · Amber Dashes = Theory`);

      const p7 = totalRolls ? (counts[5] / totalRolls) * 100 : 0;
      ctx.status(`Rolled ${totalRolls} pairs (${mode} dice)! Sum 7 occurred ${fmt(p7, 1)}% (theory ${fmt(theo[5] * 100, 1)}%).`);
      addReadout(ctx, [
        ["Dice Mode", mode === "fair" ? "Fair (1/6 each)" : "Loaded (6 = 40%)"],
        ["Total Rolls", String(totalRolls)],
        ["Sum = 7 Share", `${fmt(p7, 1)}% (Theory ${fmt(theo[5] * 100, 1)}%)`, "var(--stat-svg-blue)"],
        ["Sum = 12 Share", `${totalRolls ? fmt((counts[10] / totalRolls) * 100, 1) : "0.0"}%`, "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "fair", label: "Fair Dice" },
          { value: "loaded", label: "Loaded (6-Heavy)" },
        ],
        mode,
        (v) => {
          mode = v;
          counts = Array(11).fill(0);
          totalRolls = 0;
          rollBatch(60);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎲 +50 Rolls", () => rollBatch(50), { className: "stat-btn-sky" }),
      ctx.btn("⚡ +500 Rolls", () => rollBatch(500), { primary: true }),
      ctx.btn("↺ Clear", () => {
        counts = Array(11).fill(0);
        totalRolls = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    rollBatch(60);
  }

  // 2.8: Bias in Sampling Frames (7-12)
  function mountSamplingFrameBias(ctx) {
    const { fmt, addReadout, ctrlRow, meanOf } = L();
    const svg = ctx.svg("Pond of 48 fish of varying sizes comparing biased convenience net against simple random sample", "0 0 640 400");
    ctx.stage.append(svg);

    // Deterministic lake of 48 fish: shallow left edge (x < 0.35) holds small fry; deep right holds big fish
    const fish = Array.from({ length: 48 }, (_, i) => {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const xNorm = (col + 0.5) / 8;
      const yNorm = (row + 0.5) / 6;
      const size = Math.round(12 + xNorm * 28 + ((i * 13) % 7) - 3); // ~10..42 cm
      return { id: i, x: 56 + xNorm * 356, y: 74 + yNorm * 246, size, shallow: col <= 2 };
    });
    const trueMean = meanOf(fish.map((f) => f.size));

    let method = "shallow"; // shallow | big | srs
    let pickedIds = new Set();
    let sampleMean = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function castNet() {
      pickedIds = new Set();
      let pool = fish;
      if (method === "shallow") {
        pool = fish.filter((f) => f.shallow);
      } else if (method === "big") {
        pool = [...fish].sort((a, b) => b.size - a.size).slice(0, 18);
      }
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 8);
      shuffled.forEach((f) => pickedIds.add(f.id));
      sampleMean = meanOf(shuffled.map((f) => f.size));
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();

      // Pond frame
      ctx.shape(layer, "rect", { x: 28, y: 38, width: 410, height: 320, rx: 24, fill: "var(--stat-svg-blue-fill)", stroke: "var(--stat-svg-blue)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 233, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Lake Population (48 Fish · Shallow Left → Deep Right)");

      if (method === "shallow") {
        ctx.shape(layer, "rect", { x: 36, y: 66, width: 138, height: 284, rx: 14, fill: "none", stroke: "var(--stat-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      }

      fish.forEach((f) => {
        const caught = pickedIds.has(f.id);
        const r = 4 + (f.size / 42) * 8;
        ctx.shape(layer, "circle", {
          cx: f.x,
          cy: f.y,
          r,
          fill: caught ? "#b45309" : "#0284c7",
          stroke: caught ? "#ffffff" : "none",
          "stroke-width": caught ? 2.2 : 0,
          opacity: caught ? 1 : 0.65,
        });
      });

      // Right gauge comparing Sample Mean vs True Mean
      ctx.shape(layer, "rect", { x: 454, y: 38, width: 162, height: 320, rx: 20, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 535, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Mean Fish Size");

      const barBase = 318;
      const barH = 210;
      const toH = (sz) => (sz / 45) * barH;

      // True Mean bar
      const th = toH(trueMean);
      ctx.shape(layer, "rect", { x: 476, y: barBase - th, width: 42, height: th, rx: 8, fill: "#0f6e56" });
      ctx.shape(layer, "text", { x: 497, y: barBase + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-mint)" }, "True");
      ctx.shape(layer, "text", { x: 497, y: barBase - th - 8, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `${fmt(trueMean, 1)}`);

      // Sample Mean bar
      if (sampleMean !== null) {
        const sh = toH(sampleMean);
        const biased = Math.abs(sampleMean - trueMean) > 4;
        ctx.shape(layer, "rect", { x: 546, y: barBase - sh, width: 42, height: sh, rx: 8, fill: biased ? "#b91c1c" : "#0284c7" });
        ctx.shape(layer, "text", { x: 567, y: barBase + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: biased ? "var(--stat-svg-coral)" : "var(--stat-svg-blue)" }, "Net");
        ctx.shape(layer, "text", { x: 567, y: barBase - sh - 8, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: biased ? "var(--stat-svg-coral)" : "var(--stat-svg-blue)" }, `${fmt(sampleMean, 1)}`);
      }

      const bias = sampleMean !== null ? sampleMean - trueMean : 0;
      ctx.status(
        method === "srs"
          ? `Simple Random Sample unbiased! Net mean ${fmt(sampleMean, 1)} cm hovers near True ${fmt(trueMean, 1)} cm.`
          : `Sampling frame bias (${bias >= 0 ? "+" : ""}${fmt(bias, 1)} cm)! Netting only ${method === "shallow" ? "shallow shore" : "big fish"} skews every estimate!`,
        method === "srs" ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Sampling Frame", method === "shallow" ? "Shallow Convenience" : method === "big" ? "Trophy Voluntary" : "Simple Random (SRS)"],
        ["True Lake Mean", `${fmt(trueMean, 1)} cm`, "var(--stat-svg-mint)"],
        ["Net Sample Mean", sampleMean !== null ? `${fmt(sampleMean, 1)} cm` : "—", method === "srs" ? "var(--stat-svg-blue)" : "var(--stat-svg-coral)"],
        ["Bias Error", `${bias >= 0 ? "+" : ""}${fmt(bias, 1)} cm`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "shallow", label: "Shallow Net" },
          { value: "big", label: "Trophy Bias" },
          { value: "srs", label: "Random (SRS)" },
        ],
        method,
        (v) => {
          method = v;
          castNet();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🕸️ Cast Net (n=8)", () => castNet(), { primary: true }),
    ]);

    castNet();
  }

  const chapters = [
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
      mount: (ctx) => mountOutlierDrag(L().wrapCtx(ctx)),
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
      mount: (ctx) => mountBoxplotIqr(L().wrapCtx(ctx)),
    },
    {
      id: "variance-spread-whiskers",
      tier: "7-12",
      icon: "🟧",
      title: "Variance & Standard Deviation Squares",
      prompt: "Drag points away from the mean to watch squared deviation tiles inflate variance s²!",
      speech: {
        en: "Drag the dots away from the mean line and watch the squared deviation boxes grow!",
        fr: "Éloigne les points de la moyenne pour voir grandir les carrés des écarts !",
        zh: "把数据点拖离平均线，看看每个误差正方形怎么把方差 s² 变大！",
        yue: "將數據點拉離平均線，睇下誤差正方形點樣令方差 s² 變大！",
      },
      biggerIdea: {
        summary: "Why square deviations before averaging? Because positive and negative distances from the mean always cancel to zero! Squaring makes every spread positive, and taking √s² brings units back to standard deviation s.",
        formula: "s² = ∑(xᵢ − x̄)² / (n − 1) · s = √s²",
        note: "Because distances are squared, a dot twice as far from x̄ adds 4× as much to variance!",
      },
      mount: (ctx) => mountVarianceSquares(L().wrapCtx(ctx)),
    },
    {
      id: "stem-leaf-histograms",
      tier: "7-12",
      icon: "📊",
      title: "Stem-and-Leaf & Histograms",
      prompt: "Switch bin widths and tap bars to compare grouped histograms with exact stem-and-leaf digits!",
      speech: {
        en: "Switch histogram bin widths and tap bars to add scores while keeping every exact digit in the stem-and-leaf plot!",
        fr: "Change la largeur des classes de l’histogramme tout en gardant chaque chiffre exact dans le diagramme tige-et-feuille !",
        zh: "切换直方图组距并点击柱子添加分数，同时在茎叶图里保留每一个原始数字！",
        yue: "切換直方圖組距再撳柱仔加分，同時喺莖葉圖保留每一個精確數字！",
      },
      biggerIdea: {
        summary: "Histograms group numbers into bins to reveal peaks, gaps, and skew—but wide bins hide details while tiny bins look spiky. Stem-and-leaf plots preserve every original number while showing the same sideways shape.",
        formula: "Bin Width w · Frequency Density = Count / (n · w)",
        note: "Try the Bimodal Exam preset with Width 20 vs Width 5 to see how wide bins can erase a double peak!",
      },
      mount: (ctx) => mountStemLeafHistograms(L().wrapCtx(ctx)),
    },
    {
      id: "two-way-frequency-tables",
      tier: "7-12",
      icon: "🔲",
      title: "Two-Way Frequency Tables",
      prompt: "Tap cells in the 2×2 table and flip Counts, Row %, and Column % to spot conditional lift!",
      speech: {
        en: "Tap cells in the two-way table and switch between counts and row percentages to compare pass rates!",
        fr: "Touche les cases du tableau croisé et passe des effectifs aux pourcentages par ligne !",
        zh: "点一点二维列联表里的格子，切换频数和行百分比，看看条件概率有什么区别！",
        yue: "撳一撳交叉表入面嘅格仔，切換次數同橫行百分比，比較一下條件概率！",
      },
      biggerIdea: {
        summary: "Raw counts can trick us when groups have different sizes! Dividing across a row turns counts into conditional probabilities P(Pass | Studied) vs P(Pass | Skipped).",
        formula: "P(A | B) = Count(A ∩ B) / Count(B)",
        note: "When Row % bars match across rows, the two variables are statistically independent.",
      },
      mount: (ctx) => mountTwoWayFrequency(L().wrapCtx(ctx)),
    },
    {
      id: "scatter-correlation-intuition",
      tier: "7-12",
      icon: "✨",
      title: "Scatter Correlation Intuition",
      prompt: "Drag orange P around the scatter plot or switch presets to feel r from −1 to +1!",
      speech: {
        en: "Drag the orange point across the scatter plot to feel positive, zero, and negative correlation!",
        fr: "Déplace le point orange sur le nuage pour ressentir les corrélations positive, nulle et négative !",
        zh: "在散点图上拖动橙色数据点，感受正相关、零相关和负相关！",
        yue: "喺散點圖拖動橙色點，感受正相關、零相關同負相關！",
      },
      biggerIdea: {
        summary: "Pearson's correlation r measures how tightly points hug a straight tilted line: +1 climbs neatly up-right, −1 slides down-right, and 0 looks like an aimless cloud.",
        formula: "r = ∑(xᵢ−x̄)(yᵢ−ȳ) / √[∑(xᵢ−x̄)² ∑(yᵢ−ȳ)²] ∈ [−1, +1]",
        note: "Notice how dragging just one point far away from the pattern can swing r dramatically!",
      },
      mount: (ctx) => mountScatterCorrelation(L().wrapCtx(ctx)),
    },
    {
      id: "fair-dice-monte-carlo",
      tier: "7-12",
      icon: "🎲",
      title: "Fair Dice Monte Carlo",
      prompt: "Blast +500 two-dice rolls on the canvas to watch the sum-7 triangle emerge — or load the dice!",
      speech: {
        en: "Roll hundreds of pairs of dice on the canvas and watch sum seven climb tallest — then test loaded dice!",
        fr: "Lance des centaines de paires de dés pour voir la somme sept dominer, puis essaie les dés pipés !",
        zh: "在画布上快速投掷几百对骰子，看看点数和 7 怎么成为最高峰，再试试灌铅骰子！",
        yue: "喺畫布上快擲幾百對骰仔，睇下點數和 7 點樣成為最高峰，再試下做手腳嘅骰仔！",
      },
      biggerIdea: {
        summary: "There are 6×6 = 36 equally likely pairs for two fair dice, and 6 of them sum to 7 (1+6, 2+5, 3+4, 4+3, 5+2, 6+1), whereas only 1+1 makes 2.",
        formula: "P(Sum = 7) = 6/36 = 16.7% · P(Sum = 12) = 1/36 = 2.8%",
        note: "Monte Carlo simulation estimates probabilities by running thousands of fast random experiments.",
      },
      mount: (ctx) => mountFairDiceMonteCarlo(L().wrapCtx(ctx)),
    },
    {
      id: "sampling-frame-bias",
      tier: "7-12",
      icon: "🎯",
      title: "Bias in Sampling Frames",
      prompt: "Cast nets into the shallow shore vs the whole pond — see why biased sampling misses the true mean!",
      speech: {
        en: "Compare netting only near the shallow shore against a simple random sample across the entire lake!",
        fr: "Compare une pêche limitée au bord peu profond avec un véritable échantillon aléatoire sur tout le lac !",
        zh: "对比只在浅水区捞鱼和全湖随机抽样，看看抽样框偏差为什么会让估计系统性偏离真相！",
        yue: "比較淨係喺淺水邊撈魚同全湖隨機抽樣，睇下點解抽樣偏差會令結果偏離真相！",
      },
      biggerIdea: {
        summary: "Even a huge sample size cannot cure a biased sampling frame! If small fish live near shore and you only net near shore, your sample mean stays systematically below the lake's true average.",
        formula: "Bias(θ̂) = E[θ̂] − θ · SRS gives Bias = 0",
        note: "Simple Random Sampling (SRS) gives every individual in the population an equal chance of selection.",
      },
      mount: (ctx) => mountSamplingFrameBias(L().wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u2-data-detective", chapters);
  }
})();
