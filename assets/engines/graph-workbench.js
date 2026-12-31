/* Parameterized 2D Graph, Calculus, Complex & Distribution Workbench. */
(() => {
  const root = (window.StemEngines = window.StemEngines || {});
  const C = root.common;
  const PALETTE = [
    "var(--accent)",
    "var(--sky, #0284C7)",
    "var(--coral, #DC5434)",
    "var(--violet, #6D28D9)",
    "var(--yellow, #E5A018)",
  ];

  function finiteDiff(fn, x, h = 1e-4) {
    if (typeof fn !== "function" || !Number.isFinite(x)) return 0;
    const f1 = fn(x + h);
    const f0 = fn(x - h);
    if (Number.isFinite(f1) && Number.isFinite(f0)) {
      return C.safeDiv(f1 - f0, 2 * h, 0);
    }
    const fc = fn(x);
    if (Number.isFinite(f1) && Number.isFinite(fc)) return C.safeDiv(f1 - fc, h, 0);
    if (Number.isFinite(fc) && Number.isFinite(f0)) return C.safeDiv(fc - f0, h, 0);
    return 0;
  }

  function secondDiff(fn, x, h = 1e-3) {
    if (typeof fn !== "function" || !Number.isFinite(x)) return 0;
    const fp = fn(x + h);
    const fc = fn(x);
    const fm = fn(x - h);
    if (!Number.isFinite(fp) || !Number.isFinite(fc) || !Number.isFinite(fm)) return 0;
    return C.safeDiv(fp - 2 * fc + fm, h * h, 0);
  }

  function riemannSum(fn, a, b, n = 8, rule = "mid") {
    if (typeof fn !== "function" || !Number.isFinite(a) || !Number.isFinite(b) || a === b) {
      return { total: 0, rects: [] };
    }
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const sign = b >= a ? 1 : -1;
    const count = C.clamp(Math.round(n), 1, 80);
    const dx = (hi - lo) / count;
    const rects = [];
    let total = 0;

    for (let i = 0; i < count; i++) {
      const x0 = lo + i * dx;
      const x1 = x0 + dx;
      let sampleX = (x0 + x1) * 0.5;
      let h = 0;
      if (rule === "left") {
        sampleX = x0;
        const y = fn(sampleX);
        h = Number.isFinite(y) ? y : 0;
      } else if (rule === "right") {
        sampleX = x1;
        const y = fn(sampleX);
        h = Number.isFinite(y) ? y : 0;
      } else if (rule === "trap") {
        const y0 = fn(x0);
        const y1 = fn(x1);
        const a0 = Number.isFinite(y0) ? y0 : 0;
        const a1 = Number.isFinite(y1) ? y1 : 0;
        h = 0.5 * (a0 + a1);
        rects.push({ x0, x1, y0: a0, y1: a1, h, area: h * dx * sign, isTrap: true });
        total += h * dx * sign;
        continue;
      } else {
        const y = fn(sampleX);
        h = Number.isFinite(y) ? y : 0;
      }
      const area = h * dx * sign;
      total += area;
      rects.push({ x0, x1, sampleX, h, area, isTrap: false });
    }
    return { total, rects };
  }

  function simpsonIntegral(fn, a, b, n = 12) {
    if (typeof fn !== "function" || !Number.isFinite(a) || !Number.isFinite(b) || a === b) return 0;
    const count = Math.max(2, Math.round(n) + (Math.round(n) % 2));
    const h = (b - a) / count;
    let sum = 0;
    for (let i = 0; i <= count; i++) {
      const x = a + i * h;
      const y = fn(x);
      if (!Number.isFinite(y)) continue;
      const w = i === 0 || i === count ? 1 : i % 2 === 1 ? 4 : 2;
      sum += w * y;
    }
    return (h / 3) * sum;
  }

  function lebesgueIntegral(fn, a, b, levels = 8, samples = 120) {
    if (typeof fn !== "function" || !Number.isFinite(a) || !Number.isFinite(b) || a === b) {
      return { total: 0, slices: [] };
    }
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const N = C.clamp(Math.round(samples), 24, 300);
    const dx = (hi - lo) / N;
    const vals = [];
    let yMin = Infinity;
    let yMax = -Infinity;
    for (let i = 0; i < N; i++) {
      const x = lo + (i + 0.5) * dx;
      const y = fn(x);
      if (Number.isFinite(y)) {
        vals.push({ x, y });
        if (y < yMin) yMin = y;
        if (y > yMax) yMax = y;
      }
    }
    if (!vals.length || !Number.isFinite(yMin) || !Number.isFinite(yMax)) {
      return { total: 0, slices: [] };
    }
    if (Math.abs(yMax - yMin) < 1e-9) {
      const measure = vals.length * dx;
      const signed = (b >= a ? 1 : -1) * yMin * measure;
      return {
        total: signed,
        slices: [{ y0: yMin, y1: yMax, yMid: yMin, measure }],
      };
    }
    const M = C.clamp(Math.round(levels), 2, 24);
    const dy = (yMax - yMin) / M;
    const slices = [];
    let total = 0;
    for (let j = 0; j < M; j++) {
      const y0 = yMin + j * dy;
      const y1 = y0 + dy;
      const yMid = 0.5 * (y0 + y1);
      let measure = 0;
      for (const p of vals) {
        if (p.y >= y0 && (j === M - 1 ? p.y <= y1 : p.y < y1)) measure += dx;
      }
      if (measure > 0) {
        total += yMid * measure;
        slices.push({ y0, y1, yMid, measure });
      }
    }
    return { total: b >= a ? total : -total, slices };
  }

  function taylorApprox(coeffsOrFn, x0, x, degree = 3) {
    if (!Number.isFinite(x) || !Number.isFinite(x0)) return 0;
    const deg = C.clamp(Math.trunc(degree), 0, 12);
    if (Array.isArray(coeffsOrFn)) {
      let sum = 0;
      let pow = 1;
      for (let k = 0; k <= deg && k < coeffsOrFn.length; k++) {
        const c = Number.isFinite(coeffsOrFn[k]) ? coeffsOrFn[k] : 0;
        sum += c * pow;
        pow *= x - x0;
      }
      return sum;
    }
    if (typeof coeffsOrFn === "function") {
      // Numerical central Taylor polynomial up to degree 5 safely, or user-provided (x, deg)
      if (coeffsOrFn.length >= 2) {
        const v = coeffsOrFn(x, deg);
        return Number.isFinite(v) ? v : 0;
      }
      // Central finite-difference Taylor polynomial (supports any degree up to 7)
      const fn = coeffsOrFn;
      const f0 = fn(x0);
      if (!Number.isFinite(f0)) return 0;
      const dx = x - x0;
      const capDeg = Math.min(deg, 7);
      let out = f0;
      let fact = 1;
      let pow = 1;
      for (let k = 1; k <= capDeg; k++) {
        fact *= k;
        pow *= dx;
        const h = k <= 2 ? 1e-3 : k <= 4 ? 2.5e-2 : 8e-2;
        let diffSum = 0;
        let binom = 1;
        let valid = true;
        for (let j = 0; j <= k; j++) {
          if (j > 0) binom = (binom * (k - j + 1)) / j;
          const sign = (k - j) % 2 === 0 ? 1 : -1;
          const fv = fn(x0 + (j - k * 0.5) * h);
          if (!Number.isFinite(fv)) {
            valid = false;
            break;
          }
          diffSum += sign * binom * fv;
        }
        if (!valid) break;
        const derivK = C.safeDiv(diffSum, Math.pow(h, k), 0);
        out += (derivK / fact) * pow;
      }
      return out;
    }
    return 0;
  }

  function findRoots(fn, xMin, xMax, steps = 120) {
    if (typeof fn !== "function" || xMax <= xMin) return [];
    const roots = [];
    const n = C.clamp(steps, 20, 400);
    const dx = (xMax - xMin) / n;
    let prevX = xMin;
    let prevY = fn(prevX);
    for (let i = 1; i <= n; i++) {
      const x = xMin + i * dx;
      const y = fn(x);
      if (Number.isFinite(prevY) && Number.isFinite(y)) {
        if (Math.abs(y) < 1e-6) {
          if (!roots.length || Math.abs(x - roots[roots.length - 1]) > dx * 1.5) roots.push(x);
        } else if (prevY * y < 0 && Math.abs(y - prevY) < 50) {
          let lo = prevX;
          let hi = x;
          let flo = prevY;
          for (let it = 0; it < 18; it++) {
            const mid = 0.5 * (lo + hi);
            const fmid = fn(mid);
            if (!Number.isFinite(fmid)) break;
            if (flo * fmid <= 0) {
              hi = mid;
            } else {
              lo = mid;
              flo = fmid;
            }
          }
          const rx = 0.5 * (lo + hi);
          const ry = fn(rx);
          if (Number.isFinite(ry) && Math.abs(ry) < 0.5) roots.push(rx);
        }
      }
      prevX = x;
      prevY = y;
    }
    return roots.slice(0, 12);
  }

  function findCriticalPoints(fn, xMin, xMax, steps = 120) {
    return findRoots((x) => finiteDiff(fn, x, 1e-3), xMin, xMax, steps).map((x) => ({
      x,
      y: fn(x),
      kind: secondDiff(fn, x, 1e-3) > 0 ? "min" : secondDiff(fn, x, 1e-3) < 0 ? "max" : "inflect",
    })).filter((p) => Number.isFinite(p.y));
  }

  function normalPdf(x, mu = 0, sigma = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(mu)) return 0;
    const s = Math.max(1e-6, Number.isFinite(sigma) ? Math.abs(sigma) : 1);
    const z = (x - mu) / s;
    const out = Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
    return Number.isFinite(out) ? out : 0;
  }

  function erfApprox(x) {
    if (!Number.isFinite(x)) return x === Infinity ? 1 : x === -Infinity ? -1 : 0;
    const sign = x >= 0 ? 1 : -1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y =
      1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
        t *
        Math.exp(-ax * ax);
    return sign * y;
  }

  function normalCdf(x, mu = 0, sigma = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(mu)) return 0;
    const s = Math.max(1e-6, Number.isFinite(sigma) ? Math.abs(sigma) : 1);
    const out = 0.5 * (1 + erfApprox((x - mu) / (s * Math.SQRT2)));
    return Number.isFinite(out) ? out : 0;
  }

  function buildSegmentedPath(points, map, asymptotesOut = null) {
    const r = map.rect;
    const ySpan = map.yDomain[1] - map.yDomain[0];
    const xSpan = map.xDomain[1] - map.xDomain[0];
    const maxJumpY = ySpan * 1.45;
    const maxJumpX = xSpan * 1.45;
    const yClipLo = map.yDomain[0] - ySpan * 0.6;
    const yClipHi = map.yDomain[1] + ySpan * 0.6;

    const cmds = [];
    let open = false;
    let prev = null;

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
        open = false;
        prev = null;
        continue;
      }
      if (pt.y < yClipLo || pt.y > yClipHi) {
        if (prev && Number.isFinite(prev.y) && Math.abs(pt.y - prev.y) > maxJumpY && asymptotesOut) {
          asymptotesOut.push(0.5 * (prev.x + pt.x));
        }
        open = false;
        prev = pt;
        continue;
      }
      if (
        prev &&
        Number.isFinite(prev.y) &&
        ((Math.abs(pt.y - prev.y) > maxJumpY && prev.y * pt.y <= 0) ||
          Math.abs(pt.x - prev.x) > maxJumpX)
      ) {
        if (asymptotesOut && Math.abs(pt.y - prev.y) > maxJumpY) {
          asymptotesOut.push(0.5 * (prev.x + pt.x));
        }
        open = false;
      }
      const sx = map.toSvgX(pt.x);
      const sy = map.toSvgY(pt.y);
      cmds.push((open ? "L" : "M") + C.fmt(sx, 2) + "," + C.fmt(sy, 2));
      open = true;
      prev = pt;
    }
    return cmds.join(" ");
  }

  function sampleCurve(fn, xMin, xMax, samples = 200) {
    const n = C.clamp(Math.round(samples), 24, 600);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = C.lerp(xMin, xMax, i / n);
      let y = NaN;
      try {
        y = fn(x);
      } catch {
        y = NaN;
      }
      pts.push({ x, y: Number.isFinite(y) ? y : NaN });
    }
    return pts;
  }

  function create(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || config.title || "Graph workbench", "0 0 640 400");
    ctx.stage.append(svg);

    const rect = config.rect || { x: 54, y: 22, w: 562, h: 338 };
    const state = {
      presetId: config.presets?.[0]?.id || null,
      taylorDeg: config.taylor?.degree ?? 3,
      riemannRule: config.riemann?.rule || "mid",
      riemannN: config.riemann?.n || 8,
      params: { ...(config.params || {}) },
      handles: {},
    };

    // Initialize handle positions
    const initHandles = Array.isArray(config.handles) ? config.handles : [];
    for (const h of initHandles) {
      state.handles[h.id] = {
        x: Number.isFinite(h.x) ? h.x : 0,
        y: Number.isFinite(h.y) ? h.y : 0,
      };
    }

    if (config.presets?.length && config.presets[0].apply) {
      config.presets[0].apply(state);
    }

    const defs = C.svgEl(ctx, svg, "defs");
    const clipId = "gw-clip-" + Math.random().toString(36).slice(2, 8);
    const clip = C.svgEl(ctx, defs, "clipPath", { id: clipId });
    C.svgEl(ctx, clip, "rect", {
      x: rect.x,
      y: rect.y,
      width: rect.w,
      height: rect.h,
      rx: 6,
    });

    const axesLayer = C.svgEl(ctx, svg, "g");
    const plotLayer = C.svgEl(ctx, svg, "g", { "clip-path": `url(#${clipId})` });
    const overlayLayer = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const handleCache = new Map();

    let activeMap = null;

    function getDomains() {
      const xDom =
        typeof config.domain === "function" ? config.domain(state) : config.domain || [-5, 5];
      const yDom =
        typeof config.range === "function" ? config.range(state) : config.range || [-4, 4];
      return { x: xDom, y: yDom };
    }

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();
      overlayLayer.replaceChildren();

      const dom = getDomains();
      activeMap = C.axes(ctx, axesLayer, rect, dom, config.axesOpts || {});
      const map = activeMap;
      const zeroY = map.toSvgY(C.clamp(0, map.yDomain[0], map.yDomain[1]));
      const fns = typeof config.fns === "function" ? config.fns(state) : config.fns || [];
      const primaryFn = fns[0]?.fn || (typeof fns[0] === "function" ? fns[0] : null);

      // Optional PDF/CDF shaded region
      if (config.pdfCdf && primaryFn) {
        const cfg = typeof config.pdfCdf === "function" ? config.pdfCdf(state) : config.pdfCdf;
        const a = C.clamp(cfg.a ?? -1, map.xDomain[0], map.xDomain[1]);
        const b = C.clamp(cfg.b ?? 1, map.xDomain[0], map.xDomain[1]);
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const nPts = 64;
        const pts = [];
        for (let i = 0; i <= nPts; i++) {
          const x = C.lerp(lo, hi, i / nPts);
          const y = primaryFn(x, state);
          if (Number.isFinite(y)) {
            pts.push(`${C.fmt(map.toSvgX(x), 1)},${C.fmt(map.toSvgY(y), 1)}`);
          }
        }
        if (pts.length >= 2) {
          pts.push(`${C.fmt(map.toSvgX(hi), 1)},${C.fmt(zeroY, 1)}`);
          pts.push(`${C.fmt(map.toSvgX(lo), 1)},${C.fmt(zeroY, 1)}`);
          C.svgEl(ctx, plotLayer, "polygon", {
            points: pts.join(" "),
            fill: cfg.fill || "var(--accent)",
            opacity: cfg.opacity ?? 0.24,
          });
        }
        if (cfg.showCdf && typeof cfg.cdfFn === "function") {
          const cdfPts = sampleCurve((x) => cfg.cdfFn(x, state), map.xDomain[0], map.xDomain[1], 140);
          const cdfD = buildSegmentedPath(cdfPts, map);
          if (cdfD) {
            C.svgEl(ctx, plotLayer, "path", {
              d: cdfD,
              fill: "none",
              stroke: cfg.cdfColor || "var(--violet, #6D28D9)",
              "stroke-width": 2.4,
              "stroke-dasharray": "5 4",
            });
          }
        }
      }

      // Optional Riemann / Simpson / Lebesgue partitions
      if (config.riemann && primaryFn) {
        const rCfg = typeof config.riemann === "function" ? config.riemann(state) : config.riemann;
        const a = rCfg.a ?? state.handles.a?.x ?? map.xDomain[0] * 0.6;
        const b = rCfg.b ?? state.handles.b?.x ?? map.xDomain[1] * 0.6;
        const rule = rCfg.rule || state.riemannRule;
        const n = rCfg.n || state.riemannN;
        if (rule === "lebesgue") {
          const leb = lebesgueIntegral((x) => primaryFn(x, state), a, b, n);
          const x0 = map.toSvgX(Math.min(a, b));
          const x1 = map.toSvgX(Math.max(a, b));
          for (const sl of leb.slices) {
            const syTop = map.toSvgY(sl.y1);
            const syBot = map.toSvgY(sl.y0);
            const w = C.safeDiv(sl.measure, Math.abs(b - a), 0) * Math.abs(x1 - x0);
            C.svgEl(ctx, plotLayer, "rect", {
              x: C.fmt(Math.min(x0, x1), 1),
              y: C.fmt(Math.min(syTop, syBot), 1),
              width: C.fmt(Math.max(1, w), 1),
              height: C.fmt(Math.max(1, Math.abs(syBot - syTop)), 1),
              fill: "var(--sky, #0284C7)",
              opacity: 0.25,
              stroke: "var(--sky, #0284C7)",
              "stroke-width": 1,
            });
          }
        } else {
          const riem = riemannSum((x) => primaryFn(x, state), a, b, n, rule);
          for (const box of riem.rects) {
            const sx0 = map.toSvgX(box.x0);
            const sx1 = map.toSvgX(box.x1);
            if (box.isTrap) {
              const sy0 = map.toSvgY(box.y0);
              const sy1 = map.toSvgY(box.y1);
              C.svgEl(ctx, plotLayer, "polygon", {
                points: `${C.fmt(sx0, 1)},${C.fmt(zeroY, 1)} ${C.fmt(sx0, 1)},${C.fmt(sy0, 1)} ${C.fmt(sx1, 1)},${C.fmt(sy1, 1)} ${C.fmt(sx1, 1)},${C.fmt(zeroY, 1)}`,
                fill: box.h >= 0 ? "var(--accent)" : "var(--coral, #DC5434)",
                opacity: 0.24,
                stroke: box.h >= 0 ? "var(--accent)" : "var(--coral, #DC5434)",
                "stroke-width": 1.2,
              });
            } else {
              const sy = map.toSvgY(box.h);
              C.svgEl(ctx, plotLayer, "rect", {
                x: C.fmt(Math.min(sx0, sx1), 1),
                y: C.fmt(Math.min(sy, zeroY), 1),
                width: C.fmt(Math.max(1, Math.abs(sx1 - sx0)), 1),
                height: C.fmt(Math.max(1, Math.abs(zeroY - sy)), 1),
                fill: box.h >= 0 ? "var(--accent)" : "var(--coral, #DC5434)",
                opacity: 0.24,
                stroke: box.h >= 0 ? "var(--accent)" : "var(--coral, #DC5434)",
                "stroke-width": 1.2,
              });
            }
          }
        }
      }

      // Explicit functions y = f(x)
      const asymptotes = [];
      fns.forEach((entry, idx) => {
        const fn = typeof entry === "function" ? entry : entry.fn;
        if (typeof fn !== "function") return;
        const pts = sampleCurve((x) => fn(x, state), map.xDomain[0], map.xDomain[1], entry.samples || 220);
        const asympList = entry.detectAsymptotes ? asymptotes : null;
        const d = buildSegmentedPath(pts, map, asympList);
        if (d) {
          C.svgEl(ctx, plotLayer, "path", {
            d,
            fill: "none",
            stroke: entry.color || PALETTE[idx % PALETTE.length],
            "stroke-width": entry.strokeWidth || 3,
            "stroke-dasharray": entry.dash || null,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          });
        }
      });

      // Detected asymptotes
      for (const ax of asymptotes) {
        const sx = map.toSvgX(ax);
        if (sx >= rect.x && sx <= rect.x + rect.w) {
          C.svgEl(ctx, plotLayer, "line", {
            x1: C.fmt(sx, 1),
            y1: rect.y,
            x2: C.fmt(sx, 1),
            y2: rect.y + rect.h,
            stroke: "var(--coral, #DC5434)",
            "stroke-width": 1.6,
            "stroke-dasharray": "5 4",
          });
        }
      }

      // Parametric curves
      const paramList = typeof config.parametric === "function" ? config.parametric(state) : config.parametric || [];
      paramList.forEach((p, idx) => {
        if (typeof p.fn !== "function") return;
        const t0 = p.tRange?.[0] ?? 0;
        const t1 = p.tRange?.[1] ?? Math.PI * 2;
        const n = C.clamp(p.samples || 200, 32, 480);
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const t = C.lerp(t0, t1, i / n);
          const out = p.fn(t, state);
          if (Array.isArray(out)) pts.push({ x: out[0], y: out[1] });
          else if (out && Number.isFinite(out.x) && Number.isFinite(out.y)) pts.push(out);
          else pts.push(null);
        }
        const d = buildSegmentedPath(pts, map);
        if (d) {
          C.svgEl(ctx, plotLayer, "path", {
            d,
            fill: "none",
            stroke: p.color || PALETTE[idx % PALETTE.length],
            "stroke-width": p.strokeWidth || 3,
            "stroke-dasharray": p.dash || null,
          });
        }
      });

      // Polar / Argand curves
      const polarList = typeof config.polar === "function" ? config.polar(state) : config.polar || [];
      polarList.forEach((p, idx) => {
        if (typeof p.r !== "function") return;
        const t0 = p.thetaRange?.[0] ?? 0;
        const t1 = p.thetaRange?.[1] ?? Math.PI * 2;
        const n = C.clamp(p.samples || 220, 32, 480);
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const th = C.lerp(t0, t1, i / n);
          const rad = p.r(th, state);
          pts.push(
            Number.isFinite(rad) ? { x: rad * Math.cos(th), y: rad * Math.sin(th) } : null,
          );
        }
        const d = buildSegmentedPath(pts, map);
        if (d) {
          C.svgEl(ctx, plotLayer, "path", {
            d,
            fill: "none",
            stroke: p.color || PALETTE[idx % PALETTE.length],
            "stroke-width": p.strokeWidth || 2.8,
          });
        }
      });

      const argandList = typeof config.argand === "function" ? config.argand(state) : config.argand || [];
      argandList.forEach((p, idx) => {
        if (typeof p.z === "function") {
          const t0 = p.tRange?.[0] ?? 0;
          const t1 = p.tRange?.[1] ?? Math.PI * 2;
          const n = C.clamp(p.samples || 180, 24, 400);
          const pts = [];
          for (let i = 0; i <= n; i++) {
            const t = C.lerp(t0, t1, i / n);
            const z = p.z(t, state);
            pts.push(z && Number.isFinite(z.re) && Number.isFinite(z.im) ? { x: z.re, y: z.im } : null);
          }
          const d = buildSegmentedPath(pts, map);
          if (d) {
            C.svgEl(ctx, plotLayer, "path", {
              d,
              fill: "none",
              stroke: p.color || PALETTE[idx % PALETTE.length],
              "stroke-width": p.strokeWidth || 2.8,
            });
          }
        } else if (Number.isFinite(p.re) && Number.isFinite(p.im)) {
          const ox = map.toSvgX(0);
          const oy = map.toSvgY(0);
          const px = map.toSvgX(p.re);
          const py = map.toSvgY(p.im);
          const col = p.color || PALETTE[idx % PALETTE.length];
          C.svgEl(ctx, plotLayer, "line", {
            x1: C.fmt(ox, 1),
            y1: C.fmt(oy, 1),
            x2: C.fmt(px, 1),
            y2: C.fmt(py, 1),
            stroke: col,
            "stroke-width": 2.6,
          });
          C.svgEl(ctx, plotLayer, "circle", {
            cx: C.fmt(px, 1),
            cy: C.fmt(py, 1),
            r: 5.5,
            fill: col,
          });
          if (p.label) {
            C.callout(ctx, overlayLayer, px, py - 18, p.label, { fontSize: 11 });
          }
        }
      });

      // Taylor approximation overlay
      if (config.taylor) {
        const tCfg = typeof config.taylor === "function" ? config.taylor(state) : config.taylor;
        const x0 = tCfg.x0 ?? 0;
        const deg = tCfg.degree ?? state.taylorDeg;
        const src = tCfg.coeffs || tCfg.fn || primaryFn;
        if (src) {
          const pts = sampleCurve((x) => taylorApprox(src, x0, x, deg), map.xDomain[0], map.xDomain[1], 180);
          const d = buildSegmentedPath(pts, map);
          if (d) {
            C.svgEl(ctx, plotLayer, "path", {
              d,
              fill: "none",
              stroke: tCfg.color || "var(--coral, #DC5434)",
              "stroke-width": 2.6,
              "stroke-dasharray": "6 4",
            });
          }
        }
      }

      // Error bars
      if (config.errorBars) {
        const bars = typeof config.errorBars === "function" ? config.errorBars(state) : config.errorBars;
        for (const bar of bars || []) {
          if (!Number.isFinite(bar.x) || !Number.isFinite(bar.y)) continue;
          const err = Math.max(0, Number.isFinite(bar.err) ? bar.err : 0);
          const sx = map.toSvgX(bar.x);
          const sy = map.toSvgY(bar.y);
          const syTop = map.toSvgY(bar.y + err);
          const syBot = map.toSvgY(bar.y - err);
          const col = bar.color || "var(--sky, #0284C7)";
          C.svgEl(ctx, plotLayer, "line", {
            x1: C.fmt(sx, 1),
            y1: C.fmt(syTop, 1),
            x2: C.fmt(sx, 1),
            y2: C.fmt(syBot, 1),
            stroke: col,
            "stroke-width": 2,
          });
          C.svgEl(ctx, plotLayer, "line", {
            x1: C.fmt(sx - 5, 1),
            y1: C.fmt(syTop, 1),
            x2: C.fmt(sx + 5, 1),
            y2: C.fmt(syTop, 1),
            stroke: col,
            "stroke-width": 2,
          });
          C.svgEl(ctx, plotLayer, "line", {
            x1: C.fmt(sx - 5, 1),
            y1: C.fmt(syBot, 1),
            x2: C.fmt(sx + 5, 1),
            y2: C.fmt(syBot, 1),
            stroke: col,
            "stroke-width": 2,
          });
          C.svgEl(ctx, plotLayer, "circle", {
            cx: C.fmt(sx, 1),
            cy: C.fmt(sy, 1),
            r: 4.5,
            fill: col,
          });
        }
      }

      // Tangent / secant probe
      if (config.tangent && primaryFn) {
        const tCfg = typeof config.tangent === "function" ? config.tangent(state) : config.tangent;
        const xProbe = tCfg.x ?? state.handles.probe?.x ?? 0;
        const yProbe = primaryFn(xProbe, state);
        if (Number.isFinite(yProbe)) {
          const slope =
            tCfg.secantDx && Math.abs(tCfg.secantDx) > 1e-4
              ? C.safeDiv(primaryFn(xProbe + tCfg.secantDx, state) - yProbe, tCfg.secantDx, 0)
              : finiteDiff((x) => primaryFn(x, state), xProbe);
          const xL = map.xDomain[0];
          const xR = map.xDomain[1];
          const yL = yProbe + slope * (xL - xProbe);
          const yR = yProbe + slope * (xR - xProbe);
          C.svgEl(ctx, plotLayer, "line", {
            x1: C.fmt(map.toSvgX(xL), 1),
            y1: C.fmt(map.toSvgY(yL), 1),
            x2: C.fmt(map.toSvgX(xR), 1),
            y2: C.fmt(map.toSvgY(yR), 1),
            stroke: tCfg.color || "var(--yellow, #E5A018)",
            "stroke-width": 2.4,
          });
          if (tCfg.secantDx && Math.abs(tCfg.secantDx) > 1e-4) {
            const x2 = xProbe + tCfg.secantDx;
            const y2 = primaryFn(x2, state);
            if (Number.isFinite(y2)) {
              C.svgEl(ctx, plotLayer, "circle", {
                cx: C.fmt(map.toSvgX(x2), 1),
                cy: C.fmt(map.toSvgY(y2), 1),
                r: 5,
                fill: "var(--coral, #DC5434)",
              });
            }
          }
          const px = map.toSvgX(xProbe);
          const py = map.toSvgY(yProbe);
          C.svgEl(ctx, overlayLayer, "circle", {
            cx: C.fmt(px, 1),
            cy: C.fmt(py, 1),
            r: 5,
            fill: "var(--yellow, #E5A018)",
          });
          C.callout(
            ctx,
            overlayLayer,
            px + 12,
            py - 24,
            `x=${C.fmt(xProbe, 2)} · slope=${C.fmt(slope, 2)}`,
            { fontSize: 11, stroke: "var(--yellow, #E5A018)" },
          );
        }
      }

      // Root / critical / custom markers
      const markers = typeof config.markers === "function" ? config.markers(state) : config.markers || [];
      for (const m of markers) {
        if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) continue;
        const sx = map.clampSvgX(map.toSvgX(m.x));
        const sy = map.clampSvgY(map.toSvgY(m.y));
        C.svgEl(ctx, overlayLayer, "circle", {
          cx: C.fmt(sx, 1),
          cy: C.fmt(sy, 1),
          r: m.r || 5,
          fill: m.color || "var(--violet, #6D28D9)",
          stroke: "var(--surface)",
          "stroke-width": 1.5,
        });
        if (m.label) {
          C.callout(ctx, overlayLayer, sx, sy - 20, m.label, { fontSize: 10.5 });
        }
      }

      // Custom overlay callback
      if (typeof config.onDraw === "function") {
        config.onDraw({ ctx, svg, plotLayer, overlayLayer, map, state });
      }

      // Interactive draggable handles (hitR >= 24, reused across renders so pointer capture never drops)
      const hDefs = typeof config.handles === "function" ? config.handles(state) : initHandles;
      const activeHandleKeys = new Set();
      for (const hDef of hDefs) {
        const key = String(hDef.id);
        activeHandleKeys.add(key);
        const cur = state.handles[hDef.id] || { x: hDef.x || 0, y: hDef.y || 0 };
        const hx = C.clamp(cur.x, map.xDomain[0], map.xDomain[1]);
        const hyVal = hDef.snapY ? hDef.snapY(hx, state) : cur.y;
        const hy = C.clamp(Number.isFinite(hyVal) ? hyVal : 0, map.yDomain[0], map.yDomain[1]);
        cur.x = hx;
        cur.y = hy;
        state.handles[hDef.id] = cur;

        const sx = map.toSvgX(hx);
        const sy = map.toSvgY(hy);
        C.syncHandle(ctx, handleLayer, handleCache, key, sx, sy, {
          color: hDef.color || "var(--accent)",
          r: hDef.r || 11,
          hitR: Math.max(24, hDef.hitR || 24),
          label: hDef.label || "",
          pulse: Boolean(hDef.pulse),
          attrs: { "aria-label": hDef.ariaLabel || hDef.label || hDef.id },
          onDrag: (px, py) => {
            const nx = hDef.lockX ? cur.x : map.clampDataX(map.toDataX(px));
            const nyRaw = hDef.snapY ? hDef.snapY(nx, state) : map.clampDataY(map.toDataY(py));
            const ny = hDef.lockY ? cur.y : map.clampDataY(Number.isFinite(nyRaw) ? nyRaw : cur.y);
            state.handles[hDef.id] = {
              x: hDef.step ? Math.round(nx / hDef.step) * hDef.step : nx,
              y: hDef.stepY ? Math.round(ny / hDef.stepY) * hDef.stepY : ny,
            };
            render();
          },
        });
      }
      C.pruneHandles(handleCache, activeHandleKeys);

      // Telemetry evaluation
      if (typeof config.onEval === "function") {
        const res = config.onEval(state, map);
        if (res) {
          if (res.status !== undefined && ctx.status) ctx.status(C.sanitizeText(res.status, ""), res.tone || "");
          if (Array.isArray(res.readout)) C.readout(ctx, res.readout);
        }
      }
    }

    // Build optional presets & control chips
    if (Array.isArray(config.presets) && config.presets.length && ctx.chipGroup) {
      const chips = ctx.chipGroup(
        config.presets.map((p) => ({ value: p.id, label: p.label, icon: p.icon })),
        state.presetId,
        (val) => {
          state.presetId = val;
          const preset = config.presets.find((p) => p.id === val);
          preset?.apply?.(state);
          render();
        },
      );
      ctx.controls.append(chips);
    }

    if (Array.isArray(config.controls)) {
      for (const ctrl of config.controls) {
        if (ctrl.type === "chips") {
          const cg = ctx.chipGroup(ctrl.options, ctrl.get ? ctrl.get(state) : ctrl.value, (val) => {
            ctrl.onChange?.(val, state);
            render();
          });
          ctx.controls.append(cg);
        } else if (ctrl.type === "button" || !ctrl.type) {
          const b = ctx.btn(
            ctrl.label,
            () => {
              ctx.sfx?.pop?.();
              ctrl.onClick?.(state);
              render();
            },
            ctrl.opts || {},
          );
          ctx.controls.append(b);
        }
      }
    }

    if (config.taylor?.stepButtons && ctx.btn) {
      const maxDeg = config.taylor.maxDegree ?? 7;
      ctx.controls.append(
        ctx.btn("− Degree", () => {
          ctx.sfx?.pop?.();
          state.taylorDeg = C.clamp(state.taylorDeg - 1, 0, maxDeg);
          render();
        }),
        ctx.btn("+ Degree", () => {
          ctx.sfx?.pop?.();
          state.taylorDeg = C.clamp(state.taylorDeg + 1, 0, maxDeg);
          render();
        }),
      );
    }

    render();

    return {
      svg,
      render,
      getState: () => state,
      setState: (patch) => {
        Object.assign(state, patch || {});
        render();
      },
      setPreset: (id) => {
        const preset = config.presets?.find((p) => p.id === id);
        if (preset) {
          state.presetId = id;
          preset.apply?.(state);
          render();
        }
      },
      destroy: () => {
        svg.remove();
      },
    };
  }

  root.graph = {
    create,
    finiteDiff,
    secondDiff,
    riemannSum,
    simpsonIntegral,
    lebesgueIntegral,
    taylorApprox,
    findRoots,
    findCriticalPoints,
    normalPdf,
    normalCdf,
    sampleCurve,
    buildSegmentedPath,
  };
})();
