/* Statistics · Data Garden — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines?.common;
  const clamp = C ? C.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const safeDiv = C ? C.safeDiv : (n, d, fb = 0) => (d === 0 || !Number.isFinite(n / d) ? fb : n / d);
  const fmt = (v, d = 2) => {
    if (!Number.isFinite(v)) return "0";
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--stat-svg-ink)", ...(attrs || {}) } : attrs,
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
    if (C && typeof C.readout === "function") {
      C.readout(ctx, rows);
      return;
    }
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
      .map((p, i) => (i === 0 ? "M " : "L ") + Number(p[0]).toFixed(1) + " " + Number(p[1]).toFixed(1))
      .join(" ");
  }

  function svgBtn(ctx, parent, ariaLabel, onClick, attrs = {}) {
    const g = ctx.shape(parent, "g", {
      class: "stat-svg-btn",
      role: "button",
      tabindex: "0",
      "aria-label": ariaLabel,
      ...attrs,
    });
    g.addEventListener("click", onClick);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick(e);
      }
    });
    return g;
  }

  function createCanvasStage(ctx, ariaLabel, w = 640, h = 400) {
    const wrap = ctx.E("div", { class: "stat-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: w, height: h });
    const svg = ctx.svg(ariaLabel, `0 0 ${w} ${h}`);
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, g2d: canvas.getContext("2d"), svg, w, h };
  }

  // Standard Normal PDF, CDF (Abramowitz & Stegun), Inverse CDF, and Box-Muller Gaussian
  function normPdf(x, mu = 0, sig = 1) {
    const s = Math.max(1e-6, Math.abs(sig));
    const z = (x - mu) / s;
    return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
  }

  function normCdf(x, mu = 0, sig = 1) {
    const z = (x - mu) / Math.max(1e-6, Math.abs(sig));
    const s = z < 0 ? -1 : 1;
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const poly =
      t *
      (0.31938153 +
        t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    const cdf = 1 - normPdf(Math.abs(z), 0, 1) * poly;
    return s > 0 ? cdf : 1 - cdf;
  }

  function invNormCdf(p) {
    if (window.StemEngines?.prob?.invNormalCdf) {
      return window.StemEngines.prob.invNormalCdf(p);
    }
    const q = clamp(p, 1e-6, 1 - 1e-6);
    const t = Math.sqrt(-2 * Math.log(q < 0.5 ? q : 1 - q));
    const num = 2.515517 + t * (0.802853 + t * 0.010328);
    const den = 1 + t * (1.432788 + t * (0.189269 + t * 0.001308));
    const z = t - num / den;
    return q < 0.5 ? -z : z;
  }

  function randNorm() {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function lgamma(z) {
    if (!Number.isFinite(z) || z <= 0) return 0;
    const g = 7;
    const p = [
      0.99999999999980993, 676.5203681218851, -1259.1392167224028,
      771.32342877765313, -176.61502916214059, 12.507343278686905,
      -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) return Math.log(Math.PI / Math.max(1e-12, Math.abs(Math.sin(Math.PI * z)))) - lgamma(1 - z);
    z -= 1;
    let x = p[0];
    for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(Math.max(1e-12, x));
  }

  function betaPdf(x, a, b) {
    if (x <= 0.002 || x >= 0.998) return 0;
    const aa = Math.max(0.05, a);
    const bb = Math.max(0.05, b);
    const logB = lgamma(aa) + lgamma(bb) - lgamma(aa + bb);
    const v = Math.exp((aa - 1) * Math.log(x) + (bb - 1) * Math.log(1 - x) - logB);
    return Number.isFinite(v) ? v : 0;
  }

  function gammaPdf(x, k, rate) {
    if (!Number.isFinite(x) || x <= 1e-4) return 0;
    const kk = Math.max(0.2, k);
    const r = Math.max(0.05, rate);
    const logVal = kk * Math.log(r) + (kk - 1) * Math.log(x) - r * x - lgamma(kk);
    const v = Math.exp(logVal);
    return Number.isFinite(v) ? v : 0;
  }

  function studentTPdf(t, df) {
    const nu = Math.max(1, df);
    const logC = lgamma((nu + 1) / 2) - lgamma(nu / 2) - 0.5 * Math.log(nu * Math.PI);
    const v = Math.exp(logC - ((nu + 1) / 2) * Math.log(1 + (t * t) / nu));
    return Number.isFinite(v) ? v : 0;
  }

  function studentTCdf(t, df) {
    // Accurate numerical integration via Simpson's rule from 0 to |t|
    if (!Number.isFinite(t)) return 0.5;
    if (Math.abs(t) < 1e-7) return 0.5;
    const ax = Math.min(20, Math.abs(t));
    const n = 40;
    const h = ax / n;
    let sum = studentTPdf(0, df) + studentTPdf(ax, df);
    for (let i = 1; i < n; i++) {
      sum += (i % 2 === 1 ? 4 : 2) * studentTPdf(i * h, df);
    }
    const area = clamp((h / 3) * sum, 0, 0.5);
    return t >= 0 ? 0.5 + area : 0.5 - area;
  }

  function medianOf(arr) {
    if (!arr.length) return 0;
    const s = [...arr].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function meanOf(arr) {
    if (!arr.length) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }

  function varianceOf(arr, ddof = 1) {
    if (arr.length <= ddof) return 0;
    const m = meanOf(arr);
    const sse = arr.reduce((s, v) => s + (v - m) ** 2, 0);
    return sse / (arr.length - ddof);
  }

  function pearsonCorr(pts) {
    if (pts.length < 2) return 0;
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (const [x, y] of pts) {
      sxx += (x - mx) ** 2;
      syy += (y - my) ** 2;
      sxy += (x - mx) * (y - my);
    }
    return sxx > 1e-9 && syy > 1e-9 ? sxy / Math.sqrt(sxx * syy) : 0;
  }

  function olsFit(pts) {
    if (pts.length < 2) return { slope: 0, intercept: pts[0]?.[1] ?? 0, r: 0, r2: 0, sse: 0 };
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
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
    let sse = 0;
    for (const [x, y] of pts) sse += (y - (slope * x + intercept)) ** 2;
    return { slope, intercept, r, r2: r * r, sse };
  }

  function cssVar(node, name, fallback) {
    try {
      const val = getComputedStyle(node || document.documentElement).getPropertyValue(name).trim();
      return val || fallback;
    } catch {
      return fallback;
    }
  }

  window.StatisticsLab = {
    clamp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    svgBtn,
    createCanvasStage,
    normPdf,
    normCdf,
    invNormCdf,
    randNorm,
    lgamma,
    betaPdf,
    gammaPdf,
    studentTPdf,
    studentTCdf,
    medianOf,
    meanOf,
    varianceOf,
    pearsonCorr,
    olsFit,
    cssVar,
  };

  // =========================================================================
  // UNIT 1 (3-6 · Ages 3–6): Data Garden, Tallies & Spinners (Synchronous)
  // =========================================================================

  // 1.1 (Ch.0): Data Garden Tally & Die Bars (Preserves discoveries.cjs contract)
  function mountDataGardenTally(ctx) {
    const svg = ctx.svg("Flower bar chart of die rolls 1 to 6 with balance point", "0 0 640 400");
    ctx.stage.append(svg);

    let data = [1, 2, 2, 4, 6];
    const palette = ["#ea580c", "#ca8a04", "#65a30d", "#059669", "#0284c7", "#7c3aed"];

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
      const baseY = 300;
      const topY = 66;
      const maxH = baseY - topY;
      const startX = 96;
      const colStep = 82;

      ctx.shape(chartLayer, "line", {
        x1: 66,
        y1: baseY,
        x2: 574,
        y2: baseY,
        stroke: "var(--stat-svg-ink)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      counts.forEach((cnt, i) => {
        const cx = startX + i * colStep;
        const h = (cnt / maxCount) * maxH;
        const barTop = baseY - h;

        const g = svgBtn(ctx, btnLayer, `Plant flower of height ${i + 1}`, () => plant(i + 1));
        ctx.shape(g, "rect", {
          x: cx - 32,
          y: topY - 10,
          width: 64,
          height: maxH + 52,
          rx: 12,
          fill: "transparent",
        });

        if (cnt > 0) {
          ctx.shape(chartLayer, "rect", {
            x: cx - 26,
            y: barTop,
            width: 52,
            height: h,
            rx: 11,
            fill: palette[i],
            stroke: "var(--stat-svg-ink)",
            "stroke-width": 1.5,
          });
          const badgeY = Math.max(42, barTop - 11);
          ctx.shape(chartLayer, "circle", {
            cx,
            cy: badgeY,
            r: 11,
            fill: "var(--stat-svg-panel)",
            stroke: palette[i],
            "stroke-width": 2.5,
          });
          ctx.shape(
            chartLayer,
            "text",
            { x: cx, y: badgeY + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--stat-svg-ink)" },
            cnt,
          );
        }

        ctx.shape(chartLayer, "rect", {
          x: cx - 19,
          y: baseY + 14,
          width: 38,
          height: 30,
          rx: 9,
          fill: "var(--stat-svg-panel)",
          stroke: palette[i],
          "stroke-width": 2,
        });
        ctx.shape(
          chartLayer,
          "text",
          { x: cx, y: baseY + 34, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--stat-svg-ink)" },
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

      ctx.shape(chartLayer, "polygon", {
        points: `${meanX},${baseY + 2} ${meanX - 13},${baseY + 22} ${meanX + 13},${baseY + 22}`,
        fill: "var(--stat-svg-coral)",
      });
      ctx.shape(
        chartLayer,
        "text",
        { x: clamp(meanX, 90, 550), y: baseY + 62, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-coral)" },
        `▲ Mean ${fmt(mean)}`,
      );

      ctx.shape(
        chartLayer,
        "text",
        { x: clamp(medX, 90, 550), y: 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-mint)" },
        `★ Median ${med}`,
      );

      ctx.status(`Planted ${n} flowers! Notice how the triangle balances every column's weight.`);
      addReadout(ctx, [
        ["Flowers (n)", String(n)],
        ["Fair Share (Mean)", fmt(mean), "var(--stat-svg-coral)"],
        ["Middle (Median)", String(med), "var(--stat-svg-mint)"],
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

  // 1.2: Fair & Unfair Spinners
  function mountSpinners(ctx) {
    const svg = ctx.svg("Fair and unfair sector spinner wheel with tally bars", "0 0 640 400");
    ctx.stage.append(svg);

    const wheels = {
      fair: { label: "Fair (1/3 each)", probs: [1 / 3, 1 / 3, 1 / 3] },
      gold: { label: "Lucky Gold (1/2)", probs: [0.25, 0.5, 0.25] },
      rare: { label: "Rare Mint (1/6)", probs: [0.5, 1 / 3, 1 / 6] },
    };
    const colors = ["#be185d", "#a16207", "#0f766e"];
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
        counts[sectorForAngle(pointerAngle, spec.probs)]++;
        render();
        return;
      }
      spinning = true;
      const t0 = performance.now();
      const dur = 500;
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

      const clickWheel = svgBtn(ctx, wheelLayer, "Tap spinner wheel to spin once", () => spinOnce(true));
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

      const total = counts[0] + counts[1] + counts[2];
      ctx.shape(barLayer, "rect", {
        x: 334,
        y: 54,
        width: 266,
        height: 290,
        rx: 20,
        fill: "var(--stat-svg-panel)",
        stroke: "var(--stat-svg-panel-stroke)",
        "stroke-width": 2,
      });
      ctx.shape(
        barLayer,
        "text",
        { x: 467, y: 82, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--stat-svg-ink)" },
        `Spins: ${total} (Dashed = Wheel Share)`,
      );

      const baseY = 304;
      const chartH = 186;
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
          stroke: "var(--stat-svg-ink)",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 3",
        });
        ctx.shape(
          barLayer,
          "text",
          { x: bx + 22, y: baseY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-ink)" },
          names[i].split(" ")[0],
        );
        ctx.shape(
          barLayer,
          "text",
          { x: bx + 22, y: Math.max(102, baseY - barH - 7), "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" },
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

  // 1.3: Tallest Bar Sorting (3-6)
  function mountTallestBarSorting(ctx) {
    const svg = ctx.svg("Animal tower bars that kids tap or sort from shortest to tallest", "0 0 640 400");
    ctx.stage.append(svg);

    let items = [
      { id: "fox", icon: "🦊", name: "Fox", val: 5, color: "#ea580c" },
      { id: "frog", icon: "🐸", name: "Frog", val: 2, color: "#059669" },
      { id: "bear", icon: "🐻", name: "Bear", val: 7, color: "#0284c7" },
      { id: "chick", icon: "🐥", name: "Chick", val: 3, color: "#b45309" },
      { id: "owl", icon: "🦉", name: "Owl", val: 6, color: "#6d28d9" },
    ];
    let selectedIdx = null;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    function isSortedAsc() {
      for (let i = 1; i < items.length; i++) {
        if (items[i].val < items[i - 1].val) return false;
      }
      return true;
    }

    function render() {
      layer.replaceChildren();
      hitLayer.replaceChildren();

      const baseY = 308;
      const maxH = 210;
      const maxVal = 8;
      const startX = 112;
      const stepX = 104;

      ctx.shape(layer, "line", { x1: 58, y1: baseY, x2: 582, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 4, "stroke-linecap": "round" });

      let minItem = items[0];
      let maxItem = items[0];
      for (const it of items) {
        if (it.val < minItem.val) minItem = it;
        if (it.val > maxItem.val) maxItem = it;
      }

      items.forEach((it, idx) => {
        const cx = startX + idx * stepX;
        const h = (it.val / maxVal) * maxH;
        const topY = baseY - h;
        const isSel = selectedIdx === idx;

        const g = svgBtn(ctx, hitLayer, `Select or swap ${it.name} height ${it.val}`, () => {
          if (selectedIdx === null) {
            selectedIdx = idx;
            ctx.sfx.tone(280 + it.val * 35, 0.08);
          } else if (selectedIdx === idx) {
            selectedIdx = null;
            ctx.sfx.pop();
          } else {
            const tmp = items[selectedIdx];
            items[selectedIdx] = items[idx];
            items[idx] = tmp;
            selectedIdx = null;
            ctx.sfx.chime();
          }
          render();
        });
        ctx.shape(g, "rect", { x: cx - 38, y: 52, width: 76, height: 298, rx: 14, fill: "transparent" });

        ctx.shape(layer, "rect", {
          x: cx - 30,
          y: topY,
          width: 60,
          height: h,
          rx: 12,
          fill: it.color,
          stroke: isSel ? "var(--stat-svg-amber)" : "var(--stat-svg-ink)",
          "stroke-width": isSel ? 4 : 1.8,
        });

        // Stacked unit blocks inside bar for non-reader visual counting
        for (let b = 1; b < it.val; b++) {
          const by = baseY - (b / maxVal) * maxH;
          ctx.shape(layer, "line", { x1: cx - 26, y1: by, x2: cx + 26, y2: by, stroke: "rgba(255,255,255,0.4)", "stroke-width": 1.5 });
        }

        ctx.shape(layer, "text", { x: cx, y: topY - 12, "text-anchor": "middle", "font-size": 22 }, it.icon);
        ctx.shape(layer, "circle", { cx, cy: Math.max(82, topY + 20), r: 12, fill: "var(--stat-svg-panel)", stroke: it.color, "stroke-width": 2 });
        ctx.shape(layer, "text", { x: cx, y: Math.max(86, topY + 24), "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, it.val);
        ctx.shape(layer, "text", { x: cx, y: baseY + 28, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-ink)" }, it.name);
      });

      const sorted = isSortedAsc();
      ctx.status(
        sorted
          ? `Sorted shortest to tallest! ${maxItem.icon} ${maxItem.name} (${maxItem.val}) is tallest!`
          : selectedIdx !== null
            ? `Tap another animal bar to swap places with ${items[selectedIdx].name}!`
            : "Tap two animal bars to swap them shortest-to-tallest!",
        sorted ? "good" : "",
      );

      addReadout(ctx, [
        ["Tallest Bar", `${maxItem.icon} ${maxItem.name} (${maxItem.val})`, "var(--stat-svg-mint)"],
        ["Shortest Bar", `${minItem.icon} ${minItem.name} (${minItem.val})`, "var(--stat-svg-blue)"],
        ["Difference", `${maxItem.val - minItem.val} blocks`],
        ["Order", sorted ? "Sorted ✓" : "Mixed"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📶 Sort Short → Tall", () => {
        items = [...items].sort((a, b) => a.val - b.val);
        selectedIdx = null;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("🔀 Shuffle Heights", () => {
        const vals = [2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5).slice(0, 5);
        items = items.map((it, idx) => ({ ...it, val: vals[idx] }));
        selectedIdx = null;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 1.4: Fair Balance Mean Seesaw (3-6)
  function mountFairBalanceSeesaw(ctx) {
    const svg = ctx.svg("Draggable seesaw fulcrum balancing wooden block stacks", "0 0 640 400");
    ctx.stage.append(svg);

    let stacks = [1, 3, 5, 3]; // mean = 3.0 -> fulcrum at slot 2.5 (1-indexed 1..4)
    let fulcrumPos = 2.0; // in [1, 5]
    let levelMode = false;

    const minX = 110;
    const maxX = 530;
    const stepX = (maxX - minX) / 4; // slots 1..5
    const slotToX = (s) => minX + (s - 1) * stepX;
    const xToSlot = (px) => clamp(Math.round((1 + (px - minX) / stepX) * 10) / 10, 1, 5);

    const beamLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const fulcrumHandle = ctx.handle(handleLayer, slotToX(fulcrumPos), 322, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "▲",
      pulse: true,
      attrs: { "aria-label": "Slide balance triangle left or right until the seesaw sits flat" },
      onDrag: {
        onMove: (px) => {
          fulcrumPos = xToSlot(px);
          levelMode = false;
          ctx.sfx.tone(240 + fulcrumPos * 36, 0.04);
          render();
        },
      },
    });

    function addBlock(slotIdx, delta) {
      stacks[slotIdx] = clamp(stacks[slotIdx] + delta, 0, 6);
      levelMode = false;
      ctx.sfx.pop();
      render();
    }

    function render() {
      beamLayer.replaceChildren();
      btnLayer.replaceChildren();

      const totalBlocks = stacks.reduce((a, b) => a + b, 0);
      let weightedSum = 0;
      stacks.forEach((cnt, i) => {
        weightedSum += cnt * (i + 1.5); // 4 bins centered at 1.5, 2.5, 3.5, 4.5
      });
      const balanceSlot = totalBlocks > 0 ? weightedSum / totalBlocks : 3.0;
      const torque = totalBlocks > 0 ? (balanceSlot - fulcrumPos) * totalBlocks : 0;
      const tiltDeg = clamp(torque * 2.8, -14, 14);
      const isFlat = Math.abs(balanceSlot - fulcrumPos) <= 0.15;

      const fx = slotToX(fulcrumPos);
      const pivotY = 276;

      // Ground line & fulcrum triangle
      ctx.shape(beamLayer, "line", { x1: 60, y1: 348, x2: 580, y2: 348, stroke: "var(--stat-svg-grid)", "stroke-width": 3 });
      ctx.shape(beamLayer, "polygon", {
        points: `${fx},${pivotY + 6} ${fx - 20},344 ${fx + 20},344`,
        fill: isFlat ? "#059669" : "#d97706",
      });

      // Rotated beam group
      const beamG = ctx.shape(beamLayer, "g", {
        transform: `rotate(${tiltDeg.toFixed(1)} ${fx} ${pivotY})`,
      });
      ctx.shape(beamG, "line", {
        x1: 92,
        y1: pivotY,
        x2: 548,
        y2: pivotY,
        stroke: isFlat ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)",
        "stroke-width": 10,
        "stroke-linecap": "round",
      });

      const colors = ["#0284c7", "#059669", "#d97706", "#7c3aed"];
      stacks.forEach((cnt, idx) => {
        const bx = slotToX(idx + 1.5);
        for (let b = 0; b < cnt; b++) {
          ctx.shape(beamG, "rect", {
            x: bx - 22,
            y: pivotY - 28 - b * 28,
            width: 44,
            height: 24,
            rx: 6,
            fill: colors[idx],
            stroke: "#ffffff",
            "stroke-width": 2,
          });
        }
        ctx.shape(beamG, "text", { x: bx, y: pivotY + 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `${cnt} blk`);

        // Clickable stack pad in btnLayer
        const hitG = svgBtn(ctx, btnLayer, `Add block to stack ${idx + 1}`, () => addBlock(idx, stacks[idx] >= 6 ? -stacks[idx] + 1 : 1));
        ctx.shape(hitG, "rect", { x: bx - 32, y: 76, width: 64, height: 196, rx: 12, fill: "transparent" });
      });

      // Ideal fair-share dashed level line when leveled
      if (levelMode && totalBlocks > 0) {
        const avgH = totalBlocks / stacks.length;
        const avgY = pivotY - avgH * 28;
        ctx.shape(beamLayer, "line", {
          x1: 110,
          y1: avgY,
          x2: 530,
          y2: avgY,
          stroke: "var(--stat-svg-mint)",
          "stroke-width": 2.5,
          "stroke-dasharray": "6 4",
        });
        ctx.shape(beamLayer, "text", { x: 320, y: avgY - 10, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `Fair share = ${fmt(avgH, 1)} blocks each!`);
      }

      moveHandle(fulcrumHandle, fx, 322, isFlat ? "#059669" : "#b45309");

      ctx.status(
        isFlat
          ? "⚖️ Balanced flat! Every block's pull on the left equals the pull on the right!"
          : `Slide ▲ ${balanceSlot > fulcrumPos ? "right" : "left"} to balance the seesaw!`,
        isFlat ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Total Blocks", String(totalBlocks)],
        ["Fair Share / Stack", fmt(totalBlocks / stacks.length, 2), "var(--stat-svg-mint)"],
        ["Balance Spot", fmt(balanceSlot, 2)],
        ["Seesaw Tilt", isFlat ? "Level ✓" : `${fmt(tiltDeg, 1)}°`, isFlat ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚖️ Snap to Balance", () => {
        const total = stacks.reduce((a, b) => a + b, 0);
        let ws = 0;
        stacks.forEach((c, i) => (ws += c * (i + 1.5)));
        fulcrumPos = total > 0 ? clamp(ws / total, 1, 5) : 3.0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("🧱 Share Evenly", () => {
        const total = stacks.reduce((a, b) => a + b, 0);
        const base = Math.floor(total / 4);
        let rem = total % 4;
        stacks = stacks.map(() => base + (rem-- > 0 ? 1 : 0));
        fulcrumPos = 3.0;
        levelMode = true;
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("🎲 New Stacks", () => {
        stacks = [1 + Math.floor(Math.random() * 5), 1 + Math.floor(Math.random() * 5), 1 + Math.floor(Math.random() * 5), 1 + Math.floor(Math.random() * 5)];
        levelMode = false;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 1.5: Gumball Jar Tally (3-6)
  function mountGumballJarTally(ctx) {
    const svg = ctx.svg("Interactive gumball jar that kids tap to scoop gumballs and grow tally marks", "0 0 640 400");
    ctx.stage.append(svg);

    const flavors = [
      { name: "Cherry", color: "#dc2626", prob: 0.5 },
      { name: "Lemon", color: "#ca8a04", prob: 0.3 },
      { name: "Berry", color: "#0284c7", prob: 0.2 },
    ];
    let counts = [0, 0, 0];
    let recent = []; // last 12 scooped gumballs

    const btnLayer = ctx.shape(svg, "g", {});
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function scoop(times = 1) {
      for (let t = 0; t < times; t++) {
        const r = Math.random();
        const idx = r < 0.5 ? 0 : r < 0.8 ? 1 : 2;
        counts[idx]++;
        recent.push(idx);
        if (recent.length > 10) recent.shift();
      }
      ctx.sfx.tone(360 + (recent[recent.length - 1] ?? 0) * 90, 0.08);
      render();
    }

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();

      // Left jar (clickable)
      const jarG = svgBtn(ctx, btnLayer, "Tap gumball jar to scoop one gumball", () => scoop(1));
      ctx.shape(jarG, "rect", { x: 54, y: 76, width: 176, height: 244, rx: 46, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 3 });
      ctx.shape(jarG, "rect", { x: 88, y: 52, width: 108, height: 28, rx: 10, fill: "#dc2626" });
      ctx.shape(jarG, "text", { x: 142, y: 71, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "#ffffff" }, "TAP TO SCOOP!");

      // Decorative gumballs inside jar (representing hidden 50% Cherry, 30% Lemon, 20% Berry)
      const jarBalls = [
        [98, 286, 0], [130, 290, 0], [162, 288, 1], [190, 282, 2],
        [92, 252, 1], [124, 256, 0], [156, 254, 0], [188, 250, 1],
        [104, 220, 0], [138, 222, 2], [172, 218, 0], [120, 188, 1],
        [156, 188, 0], [140, 156, 2],
      ];
      jarBalls.forEach(([bx, by, cIdx]) => {
        ctx.shape(layer, "circle", { cx: bx, cy: by, r: 16, fill: flavors[cIdx].color, stroke: "#ffffff", "stroke-width": 2 });
      });

      // Recent tray
      ctx.shape(layer, "text", { x: 142, y: 344, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Latest Scoops:");
      recent.forEach((cIdx, i) => {
        ctx.shape(layer, "circle", { cx: 66 + i * 17, cy: 364, r: 7, fill: flavors[cIdx].color });
      });

      // Right tally board
      ctx.shape(layer, "rect", { x: 256, y: 52, width: 346, height: 314, rx: 20, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 429, y: 82, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Gumball Tally Marks");

      const total = counts[0] + counts[1] + counts[2];
      flavors.forEach((fl, rowIdx) => {
        const ry = 132 + rowIdx * 78;
        ctx.shape(layer, "circle", { cx: 294, cy: ry, r: 16, fill: fl.color });
        ctx.shape(layer, "text", { x: 320, y: ry + 5, "font-size": 14, "font-weight": 800, fill: "var(--stat-svg-ink)" }, fl.name);

        // Draw crisp tally groups of 5 (capped at 20 marks + "+N" for zero overflow)
        const c = counts[rowIdx];
        const shown = Math.min(20, c);
        const startTx = 392;
        for (let m = 0; m < shown; m++) {
          const grp = Math.floor(m / 5);
          const pos = m % 5;
          const gx = startTx + grp * 42;
          if (pos < 4) {
            ctx.shape(layer, "line", { x1: gx + pos * 7, y1: ry - 13, x2: gx + pos * 7, y2: ry + 13, stroke: fl.color, "stroke-width": 3, "stroke-linecap": "round" });
          } else {
            ctx.shape(layer, "line", { x1: gx - 3, y1: ry + 10, x2: gx + 25, y2: ry - 10, stroke: "var(--stat-svg-ink)", "stroke-width": 3, "stroke-linecap": "round" });
          }
        }
        ctx.shape(layer, "text", { x: 582, y: ry + 6, "text-anchor": "end", "font-size": 15, "font-weight": 900, fill: "var(--stat-svg-ink)" }, c);
      });

      const winnerIdx = counts.indexOf(Math.max(...counts));
      ctx.status(
        total === 0
          ? "Tap the jar to scoop gumballs and make tally bundles of 5!"
          : `Scooped ${total} gumballs! ${flavors[winnerIdx].name} leads with ${counts[winnerIdx]}!`,
      );
      addReadout(ctx, [
        ["Total Scoops", String(total)],
        ["Cherry / Lemon / Berry", `${counts[0]} / ${counts[1]} / ${counts[2]}`],
        ["Most Frequent", total ? flavors[winnerIdx].name : "—", "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🍬 Scoop 1", () => scoop(1), { primary: true }),
      ctx.btn("🍬 Scoop 5", () => scoop(5), { className: "stat-btn-amber" }),
      ctx.btn("↺ Empty", () => {
        counts = [0, 0, 0];
        recent = [];
        ctx.sfx.pop();
        render();
      }),
    ]);

    scoop(5);
  }

  // 1.6: Animal Height Dotplot (3-6)
  function mountAnimalHeightDotplot(ctx) {
    const svg = ctx.svg("Meadow dotplot showing stacked animal height dots from 1 to 6", "0 0 640 400");
    ctx.stage.append(svg);

    let dots = [2, 3, 3, 4, 4, 4, 5];
    const stickers = ["🐭", "🐰", "🦊", "🐼", "🦒", "🐘"];
    const btnLayer = ctx.shape(svg, "g", {});
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function addAnimal(h) {
      const colCnt = dots.filter((v) => v === h).length;
      if (colCnt >= 7) {
        dots = dots.filter((v) => v !== h);
      } else {
        dots = [...dots, h];
      }
      ctx.sfx.tone(240 + h * 45, 0.08);
      render();
    }

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();

      const baseY = 308;
      const startX = 104;
      const stepX = 86;

      ctx.shape(layer, "line", { x1: 62, y1: baseY, x2: 578, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 4, "stroke-linecap": "round" });

      const counts = [0, 0, 0, 0, 0, 0];
      for (const d of dots) counts[d - 1]++;
      const maxC = Math.max(...counts);
      const modeVal = maxC > 0 ? counts.indexOf(maxC) + 1 : null;

      for (let h = 1; h <= 6; h++) {
        const cx = startX + (h - 1) * stepX;
        const g = svgBtn(ctx, btnLayer, `Add animal of height ${h}`, () => addAnimal(h));
        ctx.shape(g, "rect", { x: cx - 34, y: 54, width: 68, height: 298, rx: 14, fill: "transparent" });

        const cnt = counts[h - 1];
        for (let k = 0; k < cnt; k++) {
          const cy = baseY - 24 - k * 34;
          ctx.shape(layer, "circle", {
            cx,
            cy,
            r: 14,
            fill: h === modeVal ? "var(--stat-svg-mint-fill)" : "var(--stat-svg-blue-fill)",
            stroke: h === modeVal ? "var(--stat-svg-mint)" : "var(--stat-svg-blue)",
            "stroke-width": 2.2,
          });
          ctx.shape(layer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 15 }, stickers[h - 1]);
        }

        ctx.shape(layer, "rect", { x: cx - 22, y: baseY + 14, width: 44, height: 30, rx: 10, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: cx, y: baseY + 34, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `${h}`);
      }

      if (modeVal !== null) {
        const mx = startX + (modeVal - 1) * stepX;
        ctx.shape(layer, "text", { x: mx, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `Crowd Mode = ${modeVal}`);
      }

      ctx.status(
        dots.length
          ? `${dots.length} animals lined up! Height ${modeVal} has the tallest dot stack (${maxC}).`
          : "Tap any column 1–6 to place animal dots!",
      );
      addReadout(ctx, [
        ["Animals Placed", String(dots.length)],
        ["Tallest Stack (Mode)", modeVal ? `${stickers[modeVal - 1]} Height ${modeVal}` : "—", "var(--stat-svg-mint)"],
        ["Middle (Median)", dots.length ? String(medianOf(dots)) : "—"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🐰 Add Random", () => {
        const h = clamp(Math.round(3.5 + randNorm() * 1.1), 1, 6);
        addAnimal(h);
      }, { primary: true }),
      ctx.btn("↺ Clear Dots", () => {
        dots = [];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 1.7: Mystery Bag Guesses (3-6)
  function mountMysteryBagGuesses(ctx) {
    const svg = ctx.svg("Mystery marble bag that reveals marbles one draw at a time", "0 0 640 400");
    ctx.stage.append(svg);

    const bags = [
      { name: "Mostly Blue", blue: 7, red: 3 },
      { name: "Half & Half", blue: 5, red: 5 },
      { name: "Mostly Red", blue: 2, red: 8 },
    ];
    let bagIdx = 0;
    let blueDraws = 0;
    let redDraws = 0;
    let peekOpen = false;
    let history = [];

    const btnLayer = ctx.shape(svg, "g", {});
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function drawMarbles(n) {
      const bag = bags[bagIdx];
      const pBlue = bag.blue / 10;
      for (let i = 0; i < n; i++) {
        const isBlue = Math.random() < pBlue;
        if (isBlue) blueDraws++;
        else redDraws++;
        history.push(isBlue);
        if (history.length > 16) history.shift();
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();

      const bag = bags[bagIdx];
      // Clickable mystery bag on left
      const bagG = svgBtn(ctx, btnLayer, "Tap mystery bag to pull a marble", () => drawMarbles(1));
      ctx.shape(bagG, "path", {
        d: "M 92 126 Q 112 92 162 92 Q 212 92 232 126 L 246 286 Q 248 328 162 328 Q 76 328 78 286 Z",
        fill: peekOpen ? "var(--stat-svg-panel)" : "#6d28d9",
        stroke: "#4c1d95",
        "stroke-width": 3.5,
      });

      if (!peekOpen) {
        ctx.shape(layer, "text", { x: 162, y: 218, "text-anchor": "middle", "font-size": 52, "font-weight": 900, fill: "#ffffff" }, "?");
        ctx.shape(layer, "text", { x: 162, y: 266, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ede9fe" }, "Tap to draw!");
      } else {
        for (let i = 0; i < 10; i++) {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const isBlue = i < bag.blue;
          ctx.shape(layer, "circle", {
            cx: 118 + col * 42,
            cy: 156 + row * 40,
            r: 14,
            fill: isBlue ? "#0284c7" : "#dc2626",
            stroke: "#ffffff",
            "stroke-width": 2,
          });
        }
      }

      // Right evidence panel
      ctx.shape(layer, "rect", { x: 288, y: 58, width: 312, height: 282, rx: 20, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 444, y: 88, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Clues Drawn So Far");

      const total = blueDraws + redDraws;
      const maxBar = 200;
      const bW = total ? (blueDraws / total) * maxBar : 0;
      const rW = total ? (redDraws / total) * maxBar : 0;

      ctx.shape(layer, "text", { x: 316, y: 132, "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `Blue (${blueDraws})`);
      ctx.shape(layer, "rect", { x: 316, y: 142, width: maxBar, height: 24, rx: 8, fill: "var(--stat-svg-track)" });
      if (bW > 0) ctx.shape(layer, "rect", { x: 316, y: 142, width: Math.max(8, bW), height: 24, rx: 8, fill: "#0284c7" });

      ctx.shape(layer, "text", { x: 316, y: 202, "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-coral)" }, `Red (${redDraws})`);
      ctx.shape(layer, "rect", { x: 316, y: 212, width: maxBar, height: 24, rx: 8, fill: "var(--stat-svg-track)" });
      if (rW > 0) ctx.shape(layer, "rect", { x: 316, y: 212, width: Math.max(8, rW), height: 24, rx: 8, fill: "#dc2626" });

      ctx.shape(layer, "text", { x: 316, y: 268, "font-size": 12, "font-weight": 700, fill: "var(--stat-svg-muted)" }, "Recent Draws:");
      history.forEach((isBlue, i) => {
        ctx.shape(layer, "circle", { cx: 324 + i * 16, cy: 294, r: 6.5, fill: isBlue ? "#0284c7" : "#dc2626" });
      });

      const estBlue10 = total ? Math.round((blueDraws / total) * 10) : 5;
      ctx.status(
        peekOpen
          ? `Bag revealed! Inside were ${bag.blue} Blue and ${bag.red} Red marbles.`
          : `Drawn ${total} clues — best guess so far: ~${estBlue10} Blue out of 10!`,
      );
      addReadout(ctx, [
        ["Draws", String(total)],
        ["Blue / Red", `${blueDraws} / ${redDraws}`],
        ["Guessed Ratio", total ? `~${estBlue10} Blue : ${10 - estBlue10} Red` : "Draw clues!", "var(--stat-svg-violet)"],
        ["True Bag", peekOpen ? `${bag.blue} Blue : ${bag.red} Red` : "Hidden (?)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔮 Draw 1", () => drawMarbles(1), { primary: true }),
      ctx.btn("🔮 Draw 10", () => drawMarbles(10), { className: "stat-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("👀 Peek Inside", () => {
        peekOpen = !peekOpen;
        ctx.sfx.whoosh();
        render();
      }, { className: "stat-btn-amber" }),
      ctx.btn("🎲 New Bag", () => {
        bagIdx = (bagIdx + 1) % bags.length;
        blueDraws = 0;
        redDraws = 0;
        peekOpen = false;
        history = [];
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-mint" }),
    ]);

    drawMarbles(4);
  }

  // 1.8: Rain–Sun Weather Bar & Seesaw Weight (3-6)
  function mountRainSunWeatherBar(ctx) {
    const svg = ctx.svg("Weekly weather bar chart with heavy storm cloud outlier seesaw", "0 0 640 400");
    ctx.stage.append(svg);

    let week = [1, 2, 1, 2, 3, 2, 1]; // raindrops / wind score 1..4; heavy storm pushes Sun/Sat up to 9!
    let stormActive = false;
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const btnLayer = ctx.shape(svg, "g", {});
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();

      const vals = stormActive ? [...week.slice(0, 6), 9] : week;
      const mean = meanOf(vals);
      const med = medianOf(vals);

      const minX = 96;
      const stepX = 74;
      const baseY = 276;
      const scaleH = 22;

      // Seesaw beam tilting slightly toward mean
      const tilt = clamp((mean - 4) * 1.4, -7, 7);
      const beamG = ctx.shape(layer, "g", { transform: `rotate(${tilt.toFixed(1)} 318 ${baseY})` });
      ctx.shape(beamG, "line", { x1: 62, y1: baseY, x2: 574, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 4.5, "stroke-linecap": "round" });

      vals.forEach((v, idx) => {
        const cx = minX + idx * stepX;
        const h = v * scaleH;
        const isStorm = stormActive && idx === 6;
        const color = isStorm ? "#6d28d9" : v <= 2 ? "#ca8a04" : "#0284c7";
        const icon = isStorm ? "⛈️" : v <= 2 ? "☀️" : v === 3 ? "⛅" : "🌧️";

        const g = svgBtn(ctx, btnLayer, `Cycle weather on ${days[idx]}`, () => {
          if (idx === 6 && stormActive) {
            stormActive = false;
          } else {
            week[idx] = (week[idx] % 4) + 1;
          }
          ctx.sfx.tone(240 + week[idx] * 40, 0.07);
          render();
        });
        ctx.shape(g, "rect", { x: cx - 30, y: 54, width: 60, height: 266, rx: 12, fill: "transparent" });

        ctx.shape(beamG, "rect", { x: bx = cx - 22, y: baseY - h, width: 44, height: h, rx: 9, fill: color, stroke: "#ffffff", "stroke-width": 1.8 });
        ctx.shape(beamG, "text", { x: cx, y: baseY - h - 10, "text-anchor": "middle", "font-size": 18 }, icon);
        ctx.shape(beamG, "text", { x: cx, y: baseY + 42, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, days[idx]);
      });

      // Fulcrum & Mean/Median readout banner (day labels sit cleanly below fulcrum at y = baseY + 42)
      ctx.shape(layer, "polygon", { points: `318,${baseY + 3} 304,${baseY + 22} 332,${baseY + 22}`, fill: "var(--stat-svg-coral)" });
      ctx.shape(layer, "text", { x: 180, y: 364, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-coral)" }, `Mean Weight = ${fmt(mean)}`);
      ctx.shape(layer, "text", { x: 460, y: 364, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `Middle Day = ${fmt(med, 0)}`);

      ctx.status(
        stormActive
          ? "⛈️ Heavy storm outlier tilted the seesaw! Notice Mean jumped while Middle stayed calm!"
          : "Tap any day bar to change weather, or drop a Heavy Storm on Sunday!",
        stormActive ? "warn" : "",
      );
      addReadout(ctx, [
        ["Mean Weight", fmt(mean), "var(--stat-svg-coral)"],
        ["Middle (Median)", fmt(med, 0), "var(--stat-svg-mint)"],
        ["Sunday Weight", stormActive ? "9 (Storm!)" : String(week[6])],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⛈️ Toggle Heavy Storm", () => {
        stormActive = !stormActive;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("☀️ Calm Sunny Week", () => {
        week = [1, 1, 2, 1, 2, 1, 1];
        stormActive = false;
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-amber" }),
    ]);

    render();
  }

  const initialChapters = [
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
      id: "tallest-bar-sorting",
      tier: "3-6",
      icon: "🦊",
      title: "Tallest Bar Sorting",
      prompt: "Tap two animal bars to swap them from shortest to tallest and spot the winner!",
      speech: {
        en: "Tap two animal bars to swap their places until they line up from shortest to tallest!",
        fr: "Touche deux barres d’animaux pour les échanger du plus petit au plus grand !",
        zh: "点一点两个小动物柱子交换位置，把它们从最矮排到最高！",
        yue: "撳一撳兩條動物柱交換位置，由最矮排到最高！",
      },
      biggerIdea: {
        summary: "Sorting bars from shortest to tallest reveals the minimum, the maximum, the range between them, and the middle bar all at once.",
        formula: "Range = Max − Min · Sorted Order: x_(1) ≤ x_(2) ≤ … ≤ x_(n)",
        note: "Counting the unit blocks inside each bar connects picture bars to numbers.",
      },
      mount: (ctx) => mountTallestBarSorting(wrapCtx(ctx)),
    },
    {
      id: "fair-balance-seesaw",
      tier: "3-6",
      icon: "⚖️",
      title: "Fair Balance Mean Seesaw",
      prompt: "Slide the ▲ fulcrum under the wooden blocks until the seesaw sits flat — or share evenly!",
      speech: {
        en: "Slide the balance triangle left or right until the wooden blocks sit completely flat!",
        fr: "Fais glisser le triangle d’équilibre jusqu’à ce que la planche reste bien droite !",
        zh: "左右拖动平衡三角形，让木块跷跷板稳稳平放，也可以把木块平均分！",
        yue: "左右拉動平衡三角形，令積木搖搖板平放，仲可以平均分開積木！",
      },
      biggerIdea: {
        summary: "The mean has two friendly faces: leveling every stack to the exact same height (fair share), or finding the fulcrum spot where left and right weights balance flat.",
        formula: "∑ (xᵢ − x̄) = 0  ⇔  x̄ = (∑ xᵢ) / n",
        note: "Adding one block to the far right pushes the balance point to the right.",
      },
      mount: (ctx) => mountFairBalanceSeesaw(wrapCtx(ctx)),
    },
    {
      id: "gumball-jar-tally",
      tier: "3-6",
      icon: "🍬",
      title: "Gumball Jar Tally",
      prompt: "Tap the gumball jar to scoop treats and count bundles of five tally marks!",
      speech: {
        en: "Tap the jar to scoop gumballs and watch tally bundles of five grow on the board!",
        fr: "Touche le bocal pour piocher des bonbons et compter par paquets de cinq !",
        zh: "点一点糖果罐抓出糖果，看看每五个一捆的计数符号怎么长出来！",
        yue: "撳一撳糖果樽攞糖果，睇下五個一束嘅計數符號點樣加上去！",
      },
      biggerIdea: {
        summary: "Tally marks group counts into neat bundles of five so our eyes can read totals at a glance without recounting every single gumball.",
        formula: "Total = 5 × (bundles) + remainder",
        note: "Compare Cherry, Lemon, and Berry counts to guess which color fills most of the jar!",
      },
      mount: (ctx) => mountGumballJarTally(wrapCtx(ctx)),
    },
    {
      id: "animal-height-dotplot",
      tier: "3-6",
      icon: "🐼",
      title: "Animal Height Dotplot",
      prompt: "Tap columns 1–6 to stack animal stickers and spot the tallest crowd (Mode)!",
      speech: {
        en: "Tap any number column to stack animal stickers and spot which height has the biggest crowd!",
        fr: "Touche une colonne pour empiler les animaux et trouver la hauteur la plus fréquente !",
        zh: "点一点数字列把小动物贴纸叠高，找出哪一列的小动物最多！",
        yue: "撳一撳數字列疊起動物貼紙，搵出邊一列最多動物！",
      },
      biggerIdea: {
        summary: "A dotplot turns each animal into one dot above its number. The tallest stack is the Mode—the most popular value in the group.",
        formula: "Mode = argmax_x count(x)",
        note: "Dotplots keep every single observation visible while showing the shape of the crowd.",
      },
      mount: (ctx) => mountAnimalHeightDotplot(wrapCtx(ctx)),
    },
    {
      id: "mystery-bag-guesses",
      tier: "3-6",
      icon: "🔮",
      title: "Mystery Bag Guesses",
      prompt: "Pull clues from the hidden bag before peeking — how many draws until your guess is sharp?",
      speech: {
        en: "Pull marbles from the mystery bag and use the clues to guess what is hiding inside!",
        fr: "Pioche des billes du sac mystère et devine la proportion cachée à l’intérieur !",
        zh: "从神秘袋子里摸出弹珠收集线索，猜猜里面藏着多少蓝色和红色弹珠！",
        yue: "由神秘袋抽出波子收集線索，估下入面收埋咗幾多粒藍色同紅色！",
      },
      biggerIdea: {
        summary: "Inferential statistics is detective work: we never see the whole mystery bag at first, so we draw random clues and update our estimate as evidence grows.",
        formula: "p̂ = (Blue Draws) / (Total Draws) → True Bag Share",
        note: "One or two draws can fool us, whereas 20 draws usually point close to the truth!",
      },
      mount: (ctx) => mountMysteryBagGuesses(wrapCtx(ctx)),
    },
    {
      id: "rain-sun-weather-bar",
      tier: "3-6",
      icon: "⛈️",
      title: "Rain–Sun Weather Bar & Seesaw Weight",
      prompt: "Tap days to change weather — then drop a heavy storm outlier and watch the seesaw tilt!",
      speech: {
        en: "Tap the weather bars for each day, then add a heavy Sunday storm to see how one outlier tilts the balance!",
        fr: "Touche les barres météo puis ajoute un gros orage dimanche pour voir la balance pencher !",
        zh: "点一点每天的天气柱子，再放进一场大暴雨，看看一个异常大数怎么压歪跷跷板！",
        yue: "撳一撳每日天氣柱，再加一場大暴雨落星期日，睇下點樣壓斜個搖搖板！",
      },
      biggerIdea: {
        summary: "Even on a sunny week, one giant storm on Sunday acts like a heavy weight sitting on the edge of a seesaw—pulling the average way up while the middle day stays calm.",
        formula: "1 heavy outlier shifts Mean strongly, Median barely moves",
        note: "This playground seesaw intuition is the seed behind robust statistics!",
      },
      mount: (ctx) => mountRainSunWeatherBar(wrapCtx(ctx)),
    },
  ];

  window.BabyStatsUnit1Chapters = initialChapters;

  S.create({
    id: "statistics",
    title: "Statistics · Data Garden",
    icon: "📊",
    subtitle: "From little flower tallies & spinners to Bayesian inference, causal DAGs & PhD frontiers.",
    help: "Grow flower tallies, spin chance wheels, pull outliers, explore Bayes' theorem, simulate Monte Carlo & MCMC chains, and master 68 chapters from Ages 3–6 to PhD.",
    initialChapters,
    units: [
      {
        id: "u1-early-data-garden",
        level: "3-6",
        course: "Early Data Sense",
        title: "Unit 1 · Tallies, Spinners & Seesaw Balance",
        shortTitle: "Unit 1 · Data Garden",
        icon: "🌷",
        script: "units/u1-early-data-garden.js",
        chapters: initialChapters.map((c) => ({
          id: c.id,
          tier: c.tier,
          title: c.title,
          icon: c.icon,
          prompt: c.prompt,
          formula: c.biggerIdea.formula,
        })),
      },
      {
        id: "u2-data-detective",
        level: "7-12",
        course: "Exploratory Data & Chance",
        title: "Unit 2 · Spread, Boxplots, Dice & Sampling",
        shortTitle: "Unit 2 · Spread",
        icon: "📦",
        script: "units/u2-data-detective.js",
        chapters: [
          { id: "outlier-mean-median", tier: "7-12", title: "Mean vs Median Outlier Drag", icon: "⚖️", prompt: "Drag the orange ★ outlier dot far right — watch Mean chase it while Median stays put!", formula: "Mean = ∑xᵢ/n · Median = middle rank" },
          { id: "boxplot-iqr", tier: "7-12", title: "Boxplot, IQR & Spread", icon: "📦", prompt: "Drag the purple ↑ dot past the red 1.5×IQR fence to create a statistical outlier!", formula: "IQR = Q₃ − Q₁ · Fence = Q₃ + 1.5·IQR" },
          { id: "variance-spread-whiskers", tier: "7-12", title: "Variance & Standard Deviation Squares", icon: "🟧", prompt: "Drag points away from the mean to watch squared deviation tiles inflate variance s²!", formula: "s² = ∑(xᵢ − x̄)² / (n − 1)" },
          { id: "stem-leaf-histograms", tier: "7-12", title: "Stem-and-Leaf & Histograms", icon: "📊", prompt: "Step histogram bin widths and tap stem rows to see how grouping changes visual peaks!", formula: "Bin Count = ⌈Range / Width⌉" },
          { id: "two-way-frequency-tables", tier: "7-12", title: "Two-Way Frequency Tables", icon: "🔲", prompt: "Tap cells in the 2×2 contingency grid and toggle Row % vs Column % conditionals!", formula: "P(A | B) = Count(A ∩ B) / Count(B)" },
          { id: "scatter-correlation-intuition", tier: "7-12", title: "Scatter Correlation Intuition", icon: "✨", prompt: "Drag scatter handles or flip slope sign to feel strong, weak, and zero linear correlation!", formula: "r = ∑(xᵢ−x̄)(yᵢ−ȳ) / √(Sxx·Syy)" },
          { id: "fair-dice-monte-carlo", tier: "7-12", title: "Fair Dice Monte Carlo", icon: "🎲", prompt: "Blast hundreds of 2-dice rolls on the canvas to watch the 7-peak triangle emerge!", formula: "P(Sum = 7) = 6 / 36 = 1/6" },
          { id: "sampling-frame-bias", tier: "7-12", title: "Bias in Sampling Frames", icon: "🎯", prompt: "Compare Shallow-Pond convenience nets against true Simple Random Samples!", formula: "Selection Bias = E[x̄_biased] − μ" },
        ],
      },
      {
        id: "u3-hs-inference",
        level: "hs",
        course: "High School Statistics & Probability",
        title: "Unit 3 · Bell Curves, Regression & Paradoxes",
        shortTitle: "Unit 3 · HS Stats",
        icon: "🔔",
        script: "units/u3-hs-inference.js",
        chapters: [
          { id: "normal-binomial-poisson", tier: "hs", title: "Normal, Binomial & Poisson Explorer", icon: "🔔", prompt: "Drag the bell peak (μ, σ) or switch to Binomial & Poisson distributions!", formula: "68–95–99.7% within ±1σ, ±2σ, ±3σ" },
          { id: "ols-regression-dragger", tier: "hs", title: "Correlation & OLS Regression Dragger", icon: "📈", prompt: "Drag the orange P dot to tilt the best-fit line and watch squared residuals shrink or grow!", formula: "slope = Sxy / Sxx · R² = 1 − SSE/SST" },
          { id: "bayes-medical-tree", tier: "hs", title: "Bayes' Theorem 1000-Person Grid", icon: "🧪", prompt: "Drag Prevalence and False-Positive handles — see why a 95% test on a rare 1% trait only means 16%!", formula: "P(Trait|+) = TP / (TP + FP)" },
          { id: "z-scores-standardizer", tier: "hs", title: "Z-Scores & Standardized Curves", icon: "📐", prompt: "Drag score x across two exams with different μ and σ to compare standardized z-scores!", formula: "z = (x − μ) / σ" },
          { id: "anscombes-quartet-trap", tier: "hs", title: "Anscombe's Quartet Trap", icon: "🎭", prompt: "Flip between Datasets I–IV — identical mean, variance, r, and OLS line hide four wild shapes!", formula: "x̄=9, ȳ=7.5, r=0.816, ŷ=3+0.5x" },
          { id: "binomial-poisson-bridge", tier: "hs", title: "Binomial vs Poisson Counts", icon: "💧", prompt: "Keep expected rate λ = n·p fixed while raising n to watch Binomial bars lock onto Poisson!", formula: "Bin(n, λ/n) → Poisson(λ)" },
          { id: "chi-square-goodness-fit", tier: "hs", title: "Chi-Square Goodness of Fit", icon: "🍬", prompt: "Drag candy bag counts away from expected shares and watch χ² = ∑(O − E)²/E climb!", formula: "χ² = ∑ (Oᵢ − Eᵢ)² / Eᵢ" },
          { id: "simpsons-paradox-reversal", tier: "hs", title: "Simpson's Paradox Reversal", icon: "🔀", prompt: "Toggle Pooled vs Department view to watch a winning treatment reverse when split by severity!", formula: "P(Y|A,Z) > P(Y|B,Z) ∀Z yet P(Y|A) < P(Y|B)" },
        ],
      },
      {
        id: "u4-ug-estimation",
        level: "ug",
        course: "Undergraduate Inference & Regression",
        title: "Unit 4 · CLT, MLE, Bootstrap & Shrinkage",
        shortTitle: "Unit 4 · Inference",
        icon: "🧪",
        script: "units/u4-ug-estimation.js",
        chapters: [
          { id: "clt-sampler", tier: "ug", title: "Central Limit Theorem Live Sampler", icon: "🧪", prompt: "Draw sample means (n=1, 5, 30) from skewed or bimodal urns — watch them turn Gaussian!", formula: "x̄ ~ approx N(μ, σ²/n)" },
          { id: "confidence-intervals", tier: "ug", title: "Confidence Intervals Coverage Rain", icon: "🌧️", prompt: "Drop 20 confidence intervals around true μ — see roughly 19 out of 20 catch the blue line!", formula: "x̄ ± z*·(σ/√n)" },
          { id: "birthday-paradox-lln", tier: "ug", title: "Birthday Paradox & Law of Large Numbers", icon: "🎂", prompt: "Drag party size n along the curve and run +100 or +1000 rooms — watch 23 guests cross 50% matches!", formula: "P(match) = 1 − ∏(365−k)/365" },
          { id: "mle-log-likelihood", tier: "ug", title: "MLE & Log-Likelihood Curves", icon: "⛰️", prompt: "Drag candidate θ along the log-likelihood hill until score ℓ'(θ) = 0 hits the peak!", formula: "θ̂_MLE = argmax_θ ℓ(θ; x)" },
          { id: "t-test-p-value-tails", tier: "ug", title: "Student's t-Tests & p-Value Curves", icon: "🏔️", prompt: "Drag t-statistic and step df ν to compare heavy-tailed t_ν against Normal Z!", formula: "t = (x̄ − μ₀) / (s / √n)" },
          { id: "roc-auc-tradeoff", tier: "ug", title: "ROC/AUC & Type I/II Trade-Offs", icon: "📡", prompt: "Slide classifier cutoff τ to trace sensitivity vs false-alarm rate along the ROC curve!", formula: "AUC = P(Score₁ > Score₀)" },
          { id: "anova-f-ratio", tier: "ug", title: "ANOVA F-Ratio Variance Split", icon: "🎼", prompt: "Drag group means apart or stretch within-group spread to watch F = MS_Between / MS_Within!", formula: "F = MS_Between / MS_Within" },
          { id: "bootstrap-resampling", tier: "ug", title: "Bootstrap Resampling Canvas", icon: "🥾", prompt: "Resample with replacement on the canvas to build percentile confidence intervals without normality!", formula: "SE_boot = SD(θ̂*₁, …, θ̂*_B)" },
          { id: "fisher-info-cramer-rao", tier: "ug", title: "Fisher Information & Cramér-Rao Bound", icon: "💎", prompt: "Sharpen sample size n and curvature −ℓ''(θ) to tighten the Cramér-Rao variance floor!", formula: "Var(θ̂) ≥ 1 / I_n(θ)" },
          { id: "ridge-lasso-shrinkage", tier: "ug", title: "Ridge vs Lasso Shrinkage Geometry", icon: "💠", prompt: "Shrink constraint radius t and toggle L₂ circle vs L₁ diamond to see why Lasso hits exact zeros!", formula: "min ||y − Xβ||² + λ||β||_q" },
        ],
      },
      {
        id: "u5-ms-modeling",
        level: "ms",
        course: "Graduate Statistical Modeling",
        title: "Unit 5 · Bayes, EM, GLM, PCA, KDE & Survival",
        shortTitle: "Unit 5 · Modeling",
        icon: "🎯",
        script: "units/u5-ms-modeling.js",
        chapters: [
          { id: "hypothesis-power", tier: "ms", title: "Hypothesis Testing, p-Value & Power", icon: "⚡", prompt: "Drag H₁ right or adjust α to balance Type I error (α), Type II error (β), and Power!", formula: "Power = 1 − Φ(z_α − δ)" },
          { id: "bayesian-beta-binomial", tier: "ms", title: "Conjugate Beta-Binomial & Gamma-Poisson", icon: "🎯", prompt: "Flip events and switch Beta-Binomial vs Gamma-Poisson conjugate families!", formula: "Beta(α+H, β+T) · Gamma(α+∑k, β+n)" },
          { id: "mcmc-walker", tier: "phd", title: "MCMC Metropolis-Hastings Walker", icon: "🥾", prompt: "Tune proposal step σ and watch the canvas sampler + walker explore a bimodal landscape!", formula: "α(x→x') = min(1, p(x')/p(x))" },
          { id: "em-gaussian-mixtures", tier: "ms", title: "EM Algorithm: Gaussian Mixtures", icon: "🧬", prompt: "Step E (soft responsibilities) and M (refit centers) or drag μ₁, μ₂ to untangle two clouds!", formula: "γᵢₖ = πₖN(xᵢ|μₖ,σₖ²) / ∑ⱼ πⱼN(xᵢ|μⱼ,σⱼ²)" },
          { id: "glm-logistic-link", tier: "ms", title: "GLM Logistic Link & Odds", icon: "📈", prompt: "Drag slope β₁ and midpoint x₀ to fit the sigmoid probability curve σ(β₀ + β₁x)!", formula: "logit(p) = log(p/(1−p)) = β₀ + β₁x" },
          { id: "pca-covariance-ellipse", tier: "ms", title: "PCA & Covariance Ellipse", icon: "🧭", prompt: "Rotate the projection line θ until projected variance hits the major eigenvalue λ₁!", formula: "Σ v₁ = λ₁ v₁ · max Var(vᵀx)" },
          { id: "kde-bandwidth-explorer", tier: "ms", title: "KDE Bandwidth Bias–Variance", icon: "〰️", prompt: "Drag bandwidth h from spiky bumps to smooth waves to balance KDE bias vs variance!", formula: "f̂_h(x) = (1/nh) ∑ K((x − xᵢ)/h)" },
          { id: "multiple-testing-fdr", tier: "ms", title: "Multiple Testing & FDR (BH)", icon: "🚦", prompt: "Drag false-discovery target q to step up the Benjamini-Hochberg threshold line!", formula: "p_(k) ≤ (k / m) · q" },
          { id: "kaplan-meier-censoring", tier: "ms", title: "Survival Analysis: Kaplan-Meier", icon: "⏱️", prompt: "Toggle right-censored patients to see how Kaplan-Meier adjusts risk sets without bias!", formula: "Ŝ(t) = ∏_{tᵢ≤t} (1 − dᵢ / nᵢ)" },
        ],
      },
      {
        id: "u6-causal-bayes-theory",
        level: "ms",
        course: "Causal Inference & Mathematical Statistics",
        title: "Unit 6 · Causality, Shrinkage, VI, GP & Martingales",
        shortTitle: "Unit 6 · Theory",
        icon: "🕸️",
        script: "units/u6-causal-bayes-theory.js",
        chapters: [
          { id: "causal-dags", tier: "phd", title: "Causal DAGs & Pearl's do(X)", icon: "🕸️", prompt: "Toggle conditioning on Z or do(X) interventions to block forks and keep colliders shut!", formula: "P(Y|do(x)) = ∑_z P(Y|x,z)P(z)" },
          { id: "instrumental-variables", tier: "ms", title: "Instrumental Variables & 2SLS", icon: "🎻", prompt: "Drag instrument strength Cov(Z,X) to recover true causal slope β = Cov(Z,Y)/Cov(Z,X)!", formula: "β̂_IV = Cov(Z, Y) / Cov(Z, X)" },
          { id: "james-stein-shrinkage", tier: "phd", title: "Stein's James-Stein Shrinkage Paradox", icon: "🌀", prompt: "Drag shrinkage toward 0 in p ≥ 3 dimensions and watch total MSE beat the sample mean!", formula: "θ̂_JS = (1 − (p−2)/||y||²) y" },
          { id: "empirical-bayes-pooling", tier: "ms", title: "Empirical Bayes Partial Pooling", icon: "🏀", prompt: "Adjust prior variance τ² to pull noisy small-sample players toward the league average!", formula: "θ̂ᵢ = Bᵢ μ + (1 − Bᵢ) yᵢ" },
          { id: "concentration-inequalities", tier: "phd", title: "Concentration: Chebyshev to Chernoff", icon: "🛡️", prompt: "Drag tail threshold ε and n to see Hoeffding's e⁻²ⁿε² crush Chebyshev's 1/(nε²)!", formula: "P(|X̄−μ|≥ε) ≤ 2 exp(−2nε²)" },
          { id: "variational-inference-elbo", tier: "phd", title: "Variational Inference: ELBO & KL", icon: "🏔️", prompt: "Drag Gaussian q(z) mean and spread to maximize ELBO and shrink KL(q || p)!", formula: "log p(x) = ELBO(q) + KL(q || p)" },
          { id: "gaussian-process-kernels", tier: "ms", title: "Gaussian Process Kernel Regression", icon: "🌊", prompt: "Drag RBF length-scale ℓ and watch the posterior mean + 95% uncertainty tube bend!", formula: "k(x,x') = exp(−||x−x'||² / (2ℓ²))" },
          { id: "martingale-sequential-tests", tier: "phd", title: "Martingale Stopping & Anytime Tests", icon: "📈", prompt: "Stream bets on the canvas and watch Ville's inequality keep anytime Type I error ≤ α!", formula: "P(∃t: M_t ≥ 1/α) ≤ α" },
        ],
      },
      {
        id: "u7-phd-frontiers",
        level: "phd",
        course: "Doctoral Statistical Theory",
        title: "Unit 7 · Optimal Transport, Geometry & High-Dim",
        shortTitle: "Unit 7 · PhD",
        icon: "🔬",
        script: "units/u7-phd-frontiers.js",
        chapters: [
          { id: "wasserstein-optimal-transport", tier: "phd", title: "Wasserstein Optimal Transport", icon: "🚚", prompt: "Slide distribution Q across empty space — KL explodes to ∞ while Wasserstein W₁ grows linearly!", formula: "W₁(P,Q) = ∫ |F_P⁻¹(u) − F_Q⁻¹(u)| du" },
          { id: "fisher-rao-info-geometry", tier: "phd", title: "Information Geometry & Fisher-Rao", icon: "🌐", prompt: "Drag Gaussian endpoints in (μ, σ) space to bend the hyperbolic Fisher-Rao geodesic!", formula: "ds² = (dμ² + 2 dσ²) / σ²" },
          { id: "conformal-prediction", tier: "phd", title: "Conformal Prediction Intervals", icon: "🎁", prompt: "Step quantile level 1−α on calibration residuals to guarantee finite-sample coverage!", formula: "P(Y_{n+1} ∈ C(X_{n+1})) ≥ 1 − α" },
          { id: "minimax-le-cam", tier: "phd", title: "Minimax Lower Bounds (Le Cam)", icon: "⚔️", prompt: "Slide two hypotheses P₀, P₁ closer until TV(P₀,P₁) blurs them and forces minimax error!", formula: "inf_θ̂ sup_P R ≥ (Δ/2)(1 − TV(P₀ⁿ, P₁ⁿ))" },
          { id: "u-statistics-jackknife", tier: "phd", title: "U-Statistics & Jackknife Asymptotics", icon: "🔪", prompt: "Toggle leave-one-out jackknife pseudovalues to debias estimators and track variance!", formula: "θ̂_jack = nθ̂ − (n−1)θ̄_{(·)}" },
          { id: "differential-privacy-laplace", tier: "phd", title: "Differential Privacy (ε-Laplace)", icon: "🔒", prompt: "Drag privacy budget ε to trade query accuracy against indistinguishable Laplace noise!", formula: "M(D) = f(D) + Lap(Δf / ε)" },
          { id: "marchenko-pastur-spectra", tier: "phd", title: "High-Dim Marchenko-Pastur Spectra", icon: "🌈", prompt: "Raise aspect ratio γ = p/n toward 1 and watch sample eigenvalues smear across [λ₋, λ₊]!", formula: "λ_± = σ²(1 ± √γ)²" },
          { id: "double-machine-learning", tier: "phd", title: "Double Machine Learning Orthogonality", icon: "⚖️", prompt: "Compare naive ML residual bias against Neyman-orthogonal cross-fitted residuals!", formula: "θ̂_DML = (∑ W̃ᵢ Ỹᵢ) / (∑ W̃ᵢ²)" },
        ],
      },
      {
        id: "u8-extra-case-studies",
        level: "ug",
        isExtra: true,
        course: "Extra Material · Real-World Case Studies & Labs",
        title: "Unit 8 · Trials, Elections, Fairness & Tails",
        shortTitle: "Unit 8 · Extra",
        icon: "🌟",
        script: "units/u8-extra-case-studies.js",
        chapters: [
          { id: "extra-ab-peeking-alpha", tier: "ug", isExtra: true, title: "Clinical Trial A/B Peeking Trap", icon: "🏥", prompt: "Peek repeatedly at a null A/B trial vs O'Brien-Fleming alpha-spending boundaries!", formula: "P(any peek p < 0.05) ≫ 0.05" },
          { id: "extra-baseball-james-stein", tier: "hs", isExtra: true, title: "Baseball Batting & Shrinkage", icon: "⚾", prompt: "Adjust early-season at-bats to shrink noisy 0.400 April streaks toward the true mean!", formula: "θ̂_i = w·yᵢ + (1−w)·μ_league" },
          { id: "extra-election-house-effects", tier: "ms", isExtra: true, title: "Election Polling & House Effects", icon: "🗳️", prompt: "Adjust pollster house bias and sample size to aggregate a hierarchical election forecast!", formula: "yᵢⱼ ~ N(θ + δⱼ, σᵢⱼ²)" },
          { id: "extra-challenger-oring", tier: "ug", isExtra: true, title: "Challenger O-Ring Failure Analysis", icon: "🚀", prompt: "Compare fatal zero-omission plots vs full logistic regression down to 31°F launch!", formula: "logit P(fail) = β₀ + β₁·Temp" },
          { id: "extra-benfords-law-fraud", tier: "7-12", isExtra: true, title: "Fraud Detection: Benford's Law", icon: "🔍", prompt: "Tap digit bars or mix forged random numbers to spot departure from log₁₀(1 + 1/d)!", formula: "P(d) = log₁₀(1 + 1/d)" },
          { id: "extra-p-hacking-challenge", tier: "hs", isExtra: true, title: "Challenge: Break p-Hacking", icon: "🧪", prompt: "Test 20 noisy jellybean flavors under pure chance and watch Bonferroni restore truth!", formula: "α_Bonf = α / m" },
          { id: "extra-fairness-impossibility", tier: "ms", isExtra: true, title: "Fairness Impossibility Theorem", icon: "⚖️", prompt: "Shift group base rates to see Calibration and Equalized Odds clash mathematically!", formula: "Calibration ∩ Equalized Odds ⇒ Equal Base Rates" },
          { id: "extra-elo-bradley-terry", tier: "ug", isExtra: true, title: "Sports Elo vs Bradley-Terry Ratings", icon: "🏆", prompt: "Simulate match upsets and drag rating gap ΔR to update Elo & Bradley-Terry win odds!", formula: "P(i > j) = 1 / (1 + 10^{−ΔR/400})" },
          { id: "extra-gumbel-extreme-tails", tier: "phd", isExtra: true, title: "Climate Extreme-Value Gumbel Tails", icon: "🌊", prompt: "Drag climate shift μ and scale β to see how tiny mean shifts multiply 100-year floods!", formula: "F(x) = exp(−exp(−(x − μ)/β))" },
        ],
      },
    ],
  });

  document.title = "Statistics · Data Garden · Baby Apps";
})();
