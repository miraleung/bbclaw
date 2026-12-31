/* Parameterized Euclidean, Spherical, Poincaré Disk & Linear-Transform Geometry Workbench. */
(() => {
  const root = (window.StemEngines = window.StemEngines || {});
  const C = root.common;

  function dist(a, b) {
    if (!a || !b) return 0;
    const dx = (b.x ?? 0) - (a.x ?? 0);
    const dy = (b.y ?? 0) - (a.y ?? 0);
    const d = Math.hypot(dx, dy);
    return Number.isFinite(d) ? d : 0;
  }

  function cross2(a, b, c) {
    if (!a || !b || !c) return 0;
    const v = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    return Number.isFinite(v) ? v : 0;
  }

  function area2(a, b, c) {
    return 0.5 * Math.abs(cross2(a, b, c));
  }

  function isCollinear(a, b, c, eps = 1e-4) {
    const scale = Math.max(1, dist(a, b) * dist(b, c));
    return Math.abs(cross2(a, b, c)) <= eps * scale;
  }

  function triangleAnglesDeg(A, B, Cpt) {
    const a = dist(B, Cpt);
    const b = dist(A, Cpt);
    const c = dist(A, B);
    if (a < 1e-6 || b < 1e-6 || c < 1e-6) {
      return { A: 60, B: 60, C: 60, degenerate: true };
    }
    const cosA = C.clamp(C.safeDiv(b * b + c * c - a * a, 2 * b * c, 1), -1, 1);
    const cosB = C.clamp(C.safeDiv(a * a + c * c - b * b, 2 * a * c, 1), -1, 1);
    const cosC = C.clamp(C.safeDiv(a * a + b * b - c * c, 2 * a * b, 1), -1, 1);
    const deg = 180 / Math.PI;
    return {
      A: Math.acos(cosA) * deg,
      B: Math.acos(cosB) * deg,
      C: Math.acos(cosC) * deg,
      degenerate: isCollinear(A, B, Cpt, 1e-5),
    };
  }

  function triangleCenters(A, B, Cpt) {
    const centroid = {
      x: (A.x + B.x + Cpt.x) / 3,
      y: (A.y + B.y + Cpt.y) / 3,
    };
    const a = dist(B, Cpt);
    const b = dist(A, Cpt);
    const c = dist(A, B);
    const perim = a + b + c;
    const area = area2(A, B, Cpt);

    if (perim < 1e-6 || isCollinear(A, B, Cpt, 1e-4)) {
      return {
        collinear: true,
        area: 0,
        perimeter: perim,
        centroid,
        incenter: centroid,
        inradius: 0,
        circumcenter: centroid,
        circumradius: 0,
        orthocenter: centroid,
        eulerLine: null,
      };
    }

    const incenter = {
      x: C.safeDiv(a * A.x + b * B.x + c * Cpt.x, perim, centroid.x),
      y: C.safeDiv(a * A.y + b * B.y + c * Cpt.y, perim, centroid.y),
    };
    const inradius = C.safeDiv(2 * area, perim, 0);

    const d = 2 * (A.x * (B.y - Cpt.y) + B.x * (Cpt.y - A.y) + Cpt.x * (A.y - B.y));
    const a2 = A.x * A.x + A.y * A.y;
    const b2 = B.x * B.x + B.y * B.y;
    const c2 = Cpt.x * Cpt.x + Cpt.y * Cpt.y;

    let circumcenter = centroid;
    let circumradius = 0;
    if (Math.abs(d) > 1e-7) {
      circumcenter = {
        x: C.safeDiv(a2 * (B.y - Cpt.y) + b2 * (Cpt.y - A.y) + c2 * (A.y - B.y), d, centroid.x),
        y: C.safeDiv(a2 * (Cpt.x - B.x) + b2 * (A.x - Cpt.x) + c2 * (B.x - A.x), d, centroid.y),
      };
      circumradius = dist(circumcenter, A);
    }

    // H = A + B + C - 2O (exact vector identity for orthocenter)
    const orthocenter = {
      x: A.x + B.x + Cpt.x - 2 * circumcenter.x,
      y: A.y + B.y + Cpt.y - 2 * circumcenter.y,
    };

    const eulerLine = dist(circumcenter, orthocenter) > 1e-4 ? [circumcenter, centroid, orthocenter] : null;

    return {
      collinear: false,
      area,
      perimeter: perim,
      centroid,
      incenter,
      inradius,
      circumcenter,
      circumradius,
      orthocenter,
      eulerLine,
    };
  }

  function barycentric(P, A, B, Cpt) {
    const denom = (B.y - Cpt.y) * (A.x - Cpt.x) + (Cpt.x - B.x) * (A.y - Cpt.y);
    if (Math.abs(denom) < 1e-8) {
      return { u: 1 / 3, v: 1 / 3, w: 1 / 3, degenerate: true };
    }
    const u = ((B.y - Cpt.y) * (P.x - Cpt.x) + (Cpt.x - B.x) * (P.y - Cpt.y)) / denom;
    const v = ((Cpt.y - A.y) * (P.x - Cpt.x) + (A.x - Cpt.x) * (P.y - Cpt.y)) / denom;
    const w = 1 - u - v;
    return { u, v, w, degenerate: false };
  }

  function reflectPointAcrossLine(P, L1, L2) {
    const dx = L2.x - L1.x;
    const dy = L2.y - L1.y;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-8) return { x: P.x, y: P.y };
    const t = ((P.x - L1.x) * dx + (P.y - L1.y) * dy) / len2;
    const projX = L1.x + t * dx;
    const projY = L1.y + t * dy;
    return { x: 2 * projX - P.x, y: 2 * projY - P.y };
  }

  function circleCircleIntersections(c1, r1, c2, r2) {
    const d = dist(c1, c2);
    if (d < 1e-6 || d > r1 + r2 + 1e-6 || d < Math.abs(r1 - r2) - 1e-6) return [];
    const a = C.safeDiv(r1 * r1 - r2 * r2 + d * d, 2 * d, 0);
    const h2 = Math.max(0, r1 * r1 - a * a);
    const h = Math.sqrt(h2);
    const px = c1.x + (a * (c2.x - c1.x)) / d;
    const py = c1.y + (a * (c2.y - c1.y)) / d;
    const rx = -(c2.y - c1.y) * (h / d);
    const ry = (c2.x - c1.x) * (h / d);
    if (h < 1e-5) return [{ x: px, y: py }];
    return [
      { x: px + rx, y: py + ry },
      { x: px - rx, y: py - ry },
    ];
  }

  function det2(M) {
    return M[0] * M[3] - M[1] * M[2];
  }

  function applyMat2(M, p) {
    return {
      x: M[0] * p.x + M[1] * p.y,
      y: M[2] * p.x + M[3] * p.y,
    };
  }

  function eigen2x2(M) {
    // M = [a, b, c, d]
    const [a, b, c, d] = M;
    const tr = a + d;
    const dt = a * d - b * c;
    const disc = tr * tr - 4 * dt;
    if (disc < -1e-9) {
      const re = tr * 0.5;
      const im = Math.sqrt(-disc) * 0.5;
      return {
        real: false,
        lambda1: { re, im },
        lambda2: { re, im: -im },
        vectors: [],
      };
    }
    const s = Math.sqrt(Math.max(0, disc));
    const l1 = 0.5 * (tr + s);
    const l2 = 0.5 * (tr - s);
    if (Math.abs(b) < 1e-8 && Math.abs(c) < 1e-8 && Math.abs(a - d) < 1e-8) {
      return {
        real: true,
        lambda1: l1,
        lambda2: l2,
        vectors: [{ x: 1, y: 0 }, { x: 0, y: 1 }],
      };
    }
    function vecFor(lam) {
      const v1 = { x: b, y: lam - a };
      const v2 = { x: lam - d, y: c };
      const chosen = Math.hypot(v1.x, v1.y) >= Math.hypot(v2.x, v2.y) ? v1 : v2;
      const n = Math.hypot(chosen.x, chosen.y);
      return n > 1e-8 ? { x: chosen.x / n, y: chosen.y / n } : { x: 1, y: 0 };
    }
    const evec1 = vecFor(l1);
    const evec2 = Math.abs(l1 - l2) < 1e-7 ? { x: -evec1.y, y: evec1.x } : vecFor(l2);
    return {
      real: true,
      lambda1: l1,
      lambda2: l2,
      vectors: [evec1, evec2],
    };
  }

  function svd2x2(M) {
    // M = [a, b, c, d] -> U * diag(s1, s2) * V^T
    const [a, b, c, d] = M;
    const mtm = [a * a + c * c, a * b + c * d, a * b + c * d, b * b + d * d];
    const eig = eigen2x2(mtm);
    const s1 = Math.sqrt(Math.max(0, eig.lambda1));
    const s2 = Math.sqrt(Math.max(0, eig.lambda2));
    const v1 = eig.vectors[0] || { x: 1, y: 0 };
    const v2 = { x: -v1.y, y: v1.x };
    const av1 = applyMat2(M, v1);
    const n1 = Math.hypot(av1.x, av1.y);
    const u1 = n1 > 1e-8 ? { x: av1.x / n1, y: av1.y / n1 } : { x: 1, y: 0 };
    const av2 = applyMat2(M, v2);
    const n2 = Math.hypot(av2.x, av2.y);
    const u2 = n2 > 1e-8 ? { x: av2.x / n2, y: av2.y / n2 } : { x: -u1.y, y: u1.x };
    return { s1, s2, u1, u2, v1, v2, det: det2(M) };
  }

  // Poincaré disk hyperbolic distance & geodesic arc sampling
  function poincareDist(z1, z2) {
    const r1 = Math.min(0.99, Math.hypot(z1.x, z1.y));
    const r2 = Math.min(0.99, Math.hypot(z2.x, z2.y));
    const dx = z1.x - z2.x;
    const dy = z1.y - z2.y;
    const num = 2 * (dx * dx + dy * dy);
    const den = Math.max(1e-6, (1 - r1 * r1) * (1 - r2 * r2));
    return Math.acosh(1 + num / den);
  }

  function poincareGeodesicPoints(p1, p2, steps = 36) {
    const cross = p1.x * p2.y - p1.y * p2.x;
    if (Math.abs(cross) < 1e-4) {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        pts.push({ x: C.lerp(p1.x, p2.x, t), y: C.lerp(p1.y, p2.y, t) });
      }
      return pts;
    }
    const r1sq = p1.x * p1.x + p1.y * p1.y;
    const r2sq = p2.x * p2.x + p2.y * p2.y;
    const k1 = 0.5 * (1 + r1sq);
    const k2 = 0.5 * (1 + r2sq);
    const cx = (k1 * p2.y - k2 * p1.y) / cross;
    const cy = (p1.x * k2 - p2.x * k1) / cross;
    const R = Math.sqrt(Math.max(1e-8, cx * cx + cy * cy - 1));
    let a1 = Math.atan2(p1.y - cy, p1.x - cx);
    let a2 = Math.atan2(p2.y - cy, p2.x - cx);
    let da = a2 - a1;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = a1 + da * (i / steps);
      pts.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
    }
    return pts;
  }

  // Spherical geometry helpers (lat/lon in radians -> 3D unit sphere -> orthographic 2D)
  function latLonTo3D(lat, lon) {
    const cl = Math.cos(lat);
    return { x: cl * Math.sin(lon), y: Math.sin(lat), z: cl * Math.cos(lon) };
  }

  function sphericalGreatCircle(p1, p2, steps = 36) {
    const dot = C.clamp(p1.x * p2.x + p1.y * p2.y + p1.z * p2.z, -1, 1);
    const omega = Math.acos(dot);
    const sinO = Math.sin(omega);
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let pt;
      if (sinO < 1e-4) {
        pt = {
          x: C.lerp(p1.x, p2.x, t),
          y: C.lerp(p1.y, p2.y, t),
          z: C.lerp(p1.z, p2.z, t),
        };
      } else {
        const w1 = Math.sin((1 - t) * omega) / sinO;
        const w2 = Math.sin(t * omega) / sinO;
        pt = {
          x: w1 * p1.x + w2 * p2.x,
          y: w1 * p1.y + w2 * p2.y,
          z: w1 * p1.z + w2 * p2.z,
        };
      }
      const n = Math.hypot(pt.x, pt.y, pt.z) || 1;
      pts.push({ x: pt.x / n, y: pt.y / n, z: pt.z / n });
    }
    return pts;
  }

  function create(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || config.title || "Geometry workbench", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      mode: config.mode || "euclidean", // "euclidean" | "poincare" | "spherical" | "transform"
      points: (config.points || [
        { id: "A", x: 180, y: 295, label: "A", color: "var(--accent)" },
        { id: "B", x: 465, y: 295, label: "B", color: "var(--sky, #0284C7)" },
        { id: "C", x: 310, y: 105, label: "C", color: "var(--coral, #DC5434)" },
      ]).map((p) => ({ ...p })),
      matrix: Array.isArray(config.matrix) ? [...config.matrix] : [1.3, 0.35, -0.2, 0.9],
      showCenters: config.showCenters || { centroid: true, circumcenter: false, orthocenter: false, incenter: false, euler: false },
      showCompass: Boolean(config.showCompass),
      showMirror: Boolean(config.showMirror),
      params: { ...(config.params || {}) },
    };

    const bgLayer = C.svgEl(ctx, svg, "g");
    const geomLayer = C.svgEl(ctx, svg, "g");
    const overlayLayer = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const handleCache = new Map();
    let activeHandleKeys = new Set();

    const diskCenter = { x: 320, y: 200 };
    const diskR = 166;

    function diskToSvg(p) {
      return { x: diskCenter.x + p.x * diskR, y: diskCenter.y - p.y * diskR };
    }

    function svgToDisk(sx, sy) {
      let x = (sx - diskCenter.x) / diskR;
      let y = (diskCenter.y - sy) / diskR;
      const r = Math.hypot(x, y);
      if (r > 0.93) {
        x = (x / r) * 0.93;
        y = (y / r) * 0.93;
      }
      return { x, y };
    }

    function drawEuclidean() {
      const pts = state.points;
      // Subtle construction grid
      for (let gx = 40; gx <= 600; gx += 40) {
        C.svgEl(ctx, bgLayer, "line", {
          x1: gx,
          y1: 20,
          x2: gx,
          y2: 380,
          stroke: "var(--line)",
          "stroke-width": 1,
          opacity: 0.45,
        });
      }
      for (let gy = 20; gy <= 380; gy += 40) {
        C.svgEl(ctx, bgLayer, "line", {
          x1: 40,
          y1: gy,
          x2: 600,
          y2: gy,
          stroke: "var(--line)",
          "stroke-width": 1,
          opacity: 0.45,
        });
      }

      if (pts.length >= 3) {
        const [A, B, Cpt] = pts;
        const centers = triangleCenters(A, B, Cpt);
        const angles = triangleAnglesDeg(A, B, Cpt);

        if (!centers.collinear) {
          C.svgEl(ctx, geomLayer, "polygon", {
            points: `${C.fmt(A.x, 1)},${C.fmt(A.y, 1)} ${C.fmt(B.x, 1)},${C.fmt(B.y, 1)} ${C.fmt(Cpt.x, 1)},${C.fmt(Cpt.y, 1)}`,
            fill: "var(--accent)",
            opacity: 0.14,
            stroke: "var(--accent)",
            "stroke-width": 2.6,
            "stroke-linejoin": "round",
          });
        } else {
          C.svgEl(ctx, geomLayer, "polyline", {
            points: `${C.fmt(A.x, 1)},${C.fmt(A.y, 1)} ${C.fmt(B.x, 1)},${C.fmt(B.y, 1)} ${C.fmt(Cpt.x, 1)},${C.fmt(Cpt.y, 1)}`,
            fill: "none",
            stroke: "var(--coral, #DC5434)",
            "stroke-width": 3,
            "stroke-dasharray": "6 4",
          });
          C.callout(ctx, overlayLayer, 320, 34, "Collinear points · Area = 0", {
            stroke: "var(--coral, #DC5434)",
            fontSize: 12,
          });
        }

        if (state.showCompass) {
          const rAB = dist(A, B);
          C.svgEl(ctx, geomLayer, "circle", {
            cx: C.fmt(A.x, 1),
            cy: C.fmt(A.y, 1),
            r: C.fmt(rAB, 1),
            fill: "none",
            stroke: "var(--sky, #0284C7)",
            "stroke-width": 1.3,
            "stroke-dasharray": "5 4",
            opacity: 0.65,
          });
          C.svgEl(ctx, geomLayer, "circle", {
            cx: C.fmt(B.x, 1),
            cy: C.fmt(B.y, 1),
            r: C.fmt(rAB, 1),
            fill: "none",
            stroke: "var(--violet, #6D28D9)",
            "stroke-width": 1.3,
            "stroke-dasharray": "5 4",
            opacity: 0.65,
          });
        }

        if (state.showMirror) {
          const mx = 320;
          C.svgEl(ctx, geomLayer, "line", {
            x1: mx,
            y1: 20,
            x2: mx,
            y2: 380,
            stroke: "var(--violet, #6D28D9)",
            "stroke-width": 2,
            "stroke-dasharray": "6 4",
          });
          const mA = reflectPointAcrossLine(A, { x: mx, y: 0 }, { x: mx, y: 400 });
          const mB = reflectPointAcrossLine(B, { x: mx, y: 0 }, { x: mx, y: 400 });
          const mC = reflectPointAcrossLine(Cpt, { x: mx, y: 0 }, { x: mx, y: 400 });
          C.svgEl(ctx, geomLayer, "polygon", {
            points: `${C.fmt(mA.x, 1)},${C.fmt(mA.y, 1)} ${C.fmt(mB.x, 1)},${C.fmt(mB.y, 1)} ${C.fmt(mC.x, 1)},${C.fmt(mC.y, 1)}`,
            fill: "var(--violet, #6D28D9)",
            opacity: 0.14,
            stroke: "var(--violet, #6D28D9)",
            "stroke-width": 2,
            "stroke-dasharray": "4 3",
          });
        }

        if (!centers.collinear) {
          if (state.showCenters.circumcenter && centers.circumradius > 1 && centers.circumradius < 460) {
            C.svgEl(ctx, geomLayer, "circle", {
              cx: C.fmt(centers.circumcenter.x, 1),
              cy: C.fmt(centers.circumcenter.y, 1),
              r: C.fmt(centers.circumradius, 1),
              fill: "none",
              stroke: "var(--sky, #0284C7)",
              "stroke-width": 1.6,
              "stroke-dasharray": "5 4",
            });
          }
          if (state.showCenters.incenter && centers.inradius > 1) {
            C.svgEl(ctx, geomLayer, "circle", {
              cx: C.fmt(centers.incenter.x, 1),
              cy: C.fmt(centers.incenter.y, 1),
              r: C.fmt(centers.inradius, 1),
              fill: "none",
              stroke: "var(--yellow, #E5A018)",
              "stroke-width": 1.6,
              "stroke-dasharray": "4 3",
            });
          }
          if (state.showCenters.euler && centers.eulerLine) {
            const [O, G, H] = centers.eulerLine;
            C.svgEl(ctx, overlayLayer, "polyline", {
              points: `${C.fmt(O.x, 1)},${C.fmt(O.y, 1)} ${C.fmt(G.x, 1)},${C.fmt(G.y, 1)} ${C.fmt(H.x, 1)},${C.fmt(H.y, 1)}`,
              fill: "none",
              stroke: "var(--violet, #6D28D9)",
              "stroke-width": 2.2,
              "stroke-dasharray": "6 3",
            });
          }
          const centerDots = [
            ["centroid", centers.centroid, "G", "var(--accent)"],
            ["circumcenter", centers.circumcenter, "O", "var(--sky, #0284C7)"],
            ["orthocenter", centers.orthocenter, "H", "var(--coral, #DC5434)"],
            ["incenter", centers.incenter, "I", "var(--yellow, #E5A018)"],
          ];
          for (const [key, pt, tag, col] of centerDots) {
            if (!state.showCenters[key]) continue;
            const cx = C.clamp(pt.x, 18, 622);
            const cy = C.clamp(pt.y, 18, 382);
            C.svgEl(ctx, overlayLayer, "circle", { cx: C.fmt(cx, 1), cy: C.fmt(cy, 1), r: 5, fill: col });
            C.callout(ctx, overlayLayer, cx + 16, cy - 14, tag, { fontSize: 10.5, padX: 6, padY: 3 });
          }
        }

        if (typeof config.onEval === "function") {
          const res = config.onEval({ state, centers, angles });
          if (res) {
            ctx.status?.(C.sanitizeText(res.status, ""), res.tone || "");
            if (Array.isArray(res.readout)) C.readout(ctx, res.readout);
          }
        } else {
          ctx.status?.(
            centers.collinear
              ? "Collinear triangle (zero area)"
              : `Area ${C.fmt(centers.area, 0)} · Angles ${C.fmt(angles.A, 0)}° + ${C.fmt(angles.B, 0)}° + ${C.fmt(angles.C, 0)}° = 180°`,
          );
          C.readout(ctx, [
            ["Area", C.fmt(centers.area, 1)],
            ["Perimeter", C.fmt(centers.perimeter, 1)],
            ["∠A / ∠B / ∠C", `${C.fmt(angles.A, 1)}° / ${C.fmt(angles.B, 1)}° / ${C.fmt(angles.C, 1)}°`],
          ]);
        }
      }

      pts.forEach((p, idx) => {
        p.x = C.clamp(p.x, 26, 614);
        p.y = C.clamp(p.y, 26, 374);
        const key = "euclid-" + (p.id || idx);
        activeHandleKeys.add(key);
        C.syncHandle(ctx, handleLayer, handleCache, key, p.x, p.y, {
          color: p.color || "var(--accent)",
          r: 12,
          hitR: 24,
          label: p.label || p.id,
          onDrag: (nx, ny) => {
            p.x = C.clamp(nx, 26, 614);
            p.y = C.clamp(ny, 26, 374);
            render();
          },
        });
      });
    }

    function drawPoincare() {
      C.svgEl(ctx, bgLayer, "circle", {
        cx: diskCenter.x,
        cy: diskCenter.y,
        r: diskR,
        fill: "var(--surface-lowest, var(--surface))",
        stroke: "var(--line-strong, var(--ink))",
        "stroke-width": 2.4,
      });
      C.svgEl(ctx, bgLayer, "line", {
        x1: diskCenter.x - diskR,
        y1: diskCenter.y,
        x2: diskCenter.x + diskR,
        y2: diskCenter.y,
        stroke: "var(--line)",
        "stroke-width": 1,
        "stroke-dasharray": "4 4",
      });
      C.svgEl(ctx, bgLayer, "line", {
        x1: diskCenter.x,
        y1: diskCenter.y - diskR,
        x2: diskCenter.x,
        y2: diskCenter.y + diskR,
        stroke: "var(--line)",
        "stroke-width": 1,
        "stroke-dasharray": "4 4",
      });

      const dPts = state.points.map((p) => {
        if (!p.poincare) {
          if (Math.hypot(p.x, p.y) <= 0.94 && config.mode === "poincare") {
            p.poincare = { x: p.x, y: p.y };
          } else {
            p.poincare = svgToDisk(p.x, p.y);
          }
        }
        const r = Math.hypot(p.poincare.x, p.poincare.y);
        if (r > 0.93) {
          p.poincare.x = (p.poincare.x / r) * 0.93;
          p.poincare.y = (p.poincare.y / r) * 0.93;
        }
        return { ...p, x: p.poincare.x, y: p.poincare.y, _ref: p };
      });

      if (dPts.length >= 3) {
        const pairs = [
          [dPts[0], dPts[1]],
          [dPts[1], dPts[2]],
          [dPts[2], dPts[0]],
        ];
        const polyPts = [];
        for (const [u, v] of pairs) {
          const geo = poincareGeodesicPoints(u, v, 28);
          for (const g of geo) {
            const sp = diskToSvg(g);
            polyPts.push(`${C.fmt(sp.x, 1)},${C.fmt(sp.y, 1)}`);
          }
        }
        C.svgEl(ctx, geomLayer, "polygon", {
          points: polyPts.join(" "),
          fill: "var(--violet, #6D28D9)",
          opacity: 0.16,
          stroke: "var(--violet, #6D28D9)",
          "stroke-width": 2.4,
        });

        const dAB = poincareDist(dPts[0], dPts[1]);
        const dBC = poincareDist(dPts[1], dPts[2]);
        const dCA = poincareDist(dPts[2], dPts[0]);
        ctx.status?.(`Poincaré Hyperbolic Triangle · d(A,B)=${C.fmt(dAB, 2)}`);
        C.readout(ctx, [
          ["d_H(A, B)", C.fmt(dAB, 2)],
          ["d_H(B, C)", C.fmt(dBC, 2)],
          ["d_H(C, A)", C.fmt(dCA, 2)],
        ]);
      }

      dPts.forEach((p, idx) => {
        const sp = diskToSvg(p);
        const key = "poincare-" + (p.id || idx);
        activeHandleKeys.add(key);
        C.syncHandle(ctx, handleLayer, handleCache, key, sp.x, sp.y, {
          color: p.color || "var(--accent)",
          r: 11,
          hitR: 24,
          label: p.label || p.id,
          onDrag: (sx, sy) => {
            const nd = svgToDisk(sx, sy);
            p._ref.poincare = { x: nd.x, y: nd.y };
            render();
          },
        });
      });
    }

    function drawSpherical() {
      const R = 162;
      const cx = 320;
      const cy = 200;
      C.svgEl(ctx, bgLayer, "circle", {
        cx,
        cy,
        r: R,
        fill: "var(--surface-lowest, var(--surface))",
        stroke: "var(--line-strong, var(--ink))",
        "stroke-width": 2.2,
      });
      // Equator & meridian
      C.svgEl(ctx, bgLayer, "ellipse", {
        cx,
        cy,
        rx: R,
        ry: 44,
        fill: "none",
        stroke: "var(--line)",
        "stroke-width": 1.2,
        "stroke-dasharray": "4 4",
      });
      C.svgEl(ctx, bgLayer, "ellipse", {
        cx,
        cy,
        rx: 44,
        ry: R,
        fill: "none",
        stroke: "var(--line)",
        "stroke-width": 1.2,
        "stroke-dasharray": "4 4",
      });

      const sPts = state.points.map((p) => {
        if (!p.spherical) {
          if (Number.isFinite(p.lat) && Number.isFinite(p.lon)) {
            p.spherical = { lat: p.lat, lon: p.lon };
          } else {
            const nx = C.clamp((p.x - cx) / R, -0.85, 0.85);
            const ny = C.clamp((cy - p.y) / R, -0.85, 0.85);
            const lat = Math.asin(ny);
            const lon = Math.asin(C.clamp(nx / Math.max(0.2, Math.cos(lat)), -0.95, 0.95));
            p.spherical = { lat, lon };
          }
        }
        return { ...p, lat: p.spherical.lat, lon: p.spherical.lon, _ref: p };
      });

      const vecs = sPts.map((p) => latLonTo3D(p.lat, p.lon));
      if (vecs.length >= 3) {
        const pairs = [
          [vecs[0], vecs[1]],
          [vecs[1], vecs[2]],
          [vecs[2], vecs[0]],
        ];
        for (const [u, v] of pairs) {
          const arc = sphericalGreatCircle(u, v, 28);
          const d = arc
            .map((q, i) => `${i === 0 ? "M" : "L"}${C.fmt(cx + q.x * R, 1)},${C.fmt(cy - q.y * R, 1)}`)
            .join(" ");
          C.svgEl(ctx, geomLayer, "path", {
            d,
            fill: "none",
            stroke: "var(--sky, #0284C7)",
            "stroke-width": 2.6,
          });
        }
        // Compute spherical triangle angles from dihedral normals
        const cross3 = (a, b) => ({
          x: a.y * b.z - a.z * b.y,
          y: a.z * b.x - a.x * b.z,
          z: a.x * b.y - a.y * b.x,
        });
        const norm3 = (v) => {
          const m = Math.hypot(v.x, v.y, v.z);
          return m > 1e-8 ? { x: v.x / m, y: v.y / m, z: v.z / m } : { x: 0, y: 0, z: 1 };
        };
        const dot3 = (a, b) => C.clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1);
        const nAB = norm3(cross3(vecs[0], vecs[1]));
        const nBC = norm3(cross3(vecs[1], vecs[2]));
        const nCA = norm3(cross3(vecs[2], vecs[0]));
        const deg = 180 / Math.PI;
        const angA = Math.acos(dot3(nAB, { x: -nCA.x, y: -nCA.y, z: -nCA.z })) * deg;
        const angB = Math.acos(dot3(nBC, { x: -nAB.x, y: -nAB.y, z: -nAB.z })) * deg;
        const angC = Math.acos(dot3(nCA, { x: -nBC.x, y: -nBC.y, z: -nBC.z })) * deg;
        const sum = angA + angB + angC;
        const excess = Math.max(0, sum - 180);
        ctx.status?.(`Spherical Excess = ${C.fmt(excess, 1)}° (Sum = ${C.fmt(sum, 1)}° > 180°)`);
        C.readout(ctx, [
          ["Angle Sum", C.fmt(sum, 1) + "°"],
          ["Spherical Excess", C.fmt(excess, 1) + "°"],
        ]);
      }

      sPts.forEach((p, idx) => {
        const v = latLonTo3D(p.lat, p.lon);
        const sx = cx + v.x * R;
        const sy = cy - v.y * R;
        const key = "spherical-" + (p.id || idx);
        activeHandleKeys.add(key);
        C.syncHandle(ctx, handleLayer, handleCache, key, sx, sy, {
          color: p.color || "var(--accent)",
          r: 11,
          hitR: 24,
          label: p.label || p.id,
          onDrag: (nx, ny) => {
            const rx = C.clamp((nx - cx) / R, -0.92, 0.92);
            const ry = C.clamp((cy - ny) / R, -0.92, 0.92);
            const rr = Math.hypot(rx, ry);
            const ux = rr > 0.92 ? (rx / rr) * 0.92 : rx;
            const uy = rr > 0.92 ? (ry / rr) * 0.92 : ry;
            const lat = Math.asin(C.clamp(uy, -0.95, 0.95));
            const lon = Math.asin(C.clamp(ux / Math.max(0.2, Math.cos(lat)), -0.95, 0.95));
            p._ref.spherical = { lat, lon };
            render();
          },
        });
      });
    }

    function drawTransform() {
      const map = C.axes(
        ctx,
        bgLayer,
        { x: 56, y: 24, w: 540, h: 336 },
        { x: [-3.5, 3.5], y: [-2.4, 2.4] },
        { xLabel: "x", yLabel: "y" },
      );
      const M = state.matrix;
      const svd = svd2x2(M);
      const eig = eigen2x2(M);

      // Unit circle & SVD transformed ellipse
      const uPts = [];
      const tPts = [];
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2;
        const ux = Math.cos(th);
        const uy = Math.sin(th);
        uPts.push(`${C.fmt(map.toSvgX(ux), 1)},${C.fmt(map.toSvgY(uy), 1)}`);
        const tp = applyMat2(M, { x: ux, y: uy });
        tPts.push(`${C.fmt(map.toSvgX(tp.x), 1)},${C.fmt(map.toSvgY(tp.y), 1)}`);
      }
      C.svgEl(ctx, geomLayer, "polygon", {
        points: uPts.join(" "),
        fill: "none",
        stroke: "var(--muted)",
        "stroke-width": 1.6,
        "stroke-dasharray": "4 4",
      });
      C.svgEl(ctx, geomLayer, "polygon", {
        points: tPts.join(" "),
        fill: "var(--accent)",
        opacity: 0.16,
        stroke: "var(--accent)",
        "stroke-width": 2.6,
      });

      // Basis columns e1, e2 as draggable handles
      const ox = map.toSvgX(0);
      const oy = map.toSvgY(0);
      const e1 = { x: M[0], y: M[2] };
      const e2 = { x: M[1], y: M[3] };
      const s1x = map.toSvgX(e1.x);
      const s1y = map.toSvgY(e1.y);
      const s2x = map.toSvgX(e2.x);
      const s2y = map.toSvgY(e2.y);

      C.svgEl(ctx, overlayLayer, "line", { x1: ox, y1: oy, x2: s1x, y2: s1y, stroke: "var(--sky, #0284C7)", "stroke-width": 3 });
      C.svgEl(ctx, overlayLayer, "line", { x1: ox, y1: oy, x2: s2x, y2: s2y, stroke: "var(--coral, #DC5434)", "stroke-width": 3 });

      if (eig.real) {
        for (const v of eig.vectors) {
          C.svgEl(ctx, overlayLayer, "line", {
            x1: map.toSvgX(-v.x * 2.5),
            y1: map.toSvgY(-v.y * 2.5),
            x2: map.toSvgX(v.x * 2.5),
            y2: map.toSvgY(v.y * 2.5),
            stroke: "var(--violet, #6D28D9)",
            "stroke-width": 1.4,
            "stroke-dasharray": "5 4",
            opacity: 0.7,
          });
        }
      }

      activeHandleKeys.add("mat-e1");
      C.syncHandle(ctx, handleLayer, handleCache, "mat-e1", s1x, s1y, {
        color: "var(--sky, #0284C7)",
        r: 11,
        hitR: 24,
        label: "e₁",
        onDrag: (nx, ny) => {
          M[0] = C.clamp(map.toDataX(nx), -3, 3);
          M[2] = C.clamp(map.toDataY(ny), -2.2, 2.2);
          render();
        },
      });
      activeHandleKeys.add("mat-e2");
      C.syncHandle(ctx, handleLayer, handleCache, "mat-e2", s2x, s2y, {
        color: "var(--coral, #DC5434)",
        r: 11,
        hitR: 24,
        label: "e₂",
        onDrag: (nx, ny) => {
          M[1] = C.clamp(map.toDataX(nx), -3, 3);
          M[3] = C.clamp(map.toDataY(ny), -2.2, 2.2);
          render();
        },
      });

      const det = det2(M);
      ctx.status?.(
        Math.abs(det) < 0.05
          ? "Singular matrix (det ≈ 0) — space collapses!"
          : `det(A) = ${C.fmt(det, 2)} · σ₁=${C.fmt(svd.s1, 2)}, σ₂=${C.fmt(svd.s2, 2)}`,
      );
      C.readout(ctx, [
        ["det(A)", C.fmt(det, 2)],
        ["SVD σ₁, σ₂", `${C.fmt(svd.s1, 2)}, ${C.fmt(svd.s2, 2)}`],
        [
          "Eigenvalues",
          eig.real
            ? `${C.fmt(eig.lambda1, 2)}, ${C.fmt(eig.lambda2, 2)}`
            : `${C.fmt(eig.lambda1.re, 2)} ± ${C.fmt(Math.abs(eig.lambda1.im), 2)}i`,
        ],
      ]);
    }

    function render() {
      bgLayer.replaceChildren();
      geomLayer.replaceChildren();
      overlayLayer.replaceChildren();
      activeHandleKeys = new Set();

      if (state.mode === "poincare") drawPoincare();
      else if (state.mode === "spherical") drawSpherical();
      else if (state.mode === "transform") drawTransform();
      else drawEuclidean();

      C.pruneHandles(handleCache, activeHandleKeys);

      if (typeof config.onDraw === "function") {
        config.onDraw({ ctx, svg, bgLayer, geomLayer, overlayLayer, state });
      }
    }

    if (config.allowModeSwitch && ctx.chipGroup) {
      const modeChips = ctx.chipGroup(
        [
          { value: "euclidean", label: "Euclidean" },
          { value: "spherical", label: "Spherical" },
          { value: "poincare", label: "Poincaré" },
          { value: "transform", label: "2×2 Matrix" },
        ],
        state.mode,
        (m) => {
          state.mode = m;
          render();
        },
      );
      ctx.controls.append(modeChips);
    }

    if (Array.isArray(config.controls)) {
      for (const ctrl of config.controls) {
        if (ctrl.type === "chips") {
          ctx.controls.append(
            ctx.chipGroup(ctrl.options, ctrl.value, (val) => {
              ctrl.onChange?.(val, state);
              render();
            }),
          );
        } else {
          ctx.controls.append(
            ctx.btn(ctrl.label, () => {
              ctx.sfx?.pop?.();
              ctrl.onClick?.(state);
              render();
            }),
          );
        }
      }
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
      setMode: (mode) => {
        state.mode = mode;
        render();
      },
      destroy: () => svg.remove(),
    };
  }

  root.geometry = {
    create,
    dist,
    cross2,
    area2,
    isCollinear,
    triangleAnglesDeg,
    triangleCenters,
    barycentric,
    reflectPointAcrossLine,
    circleCircleIntersections,
    det2,
    applyMat2,
    eigen2x2,
    svd2x2,
    poincareDist,
    poincareGeodesicPoints,
    latLonTo3D,
    sphericalGreatCircle,
  };
})();
