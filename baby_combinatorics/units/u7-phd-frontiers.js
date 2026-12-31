/* Unit 7 (PhD): Szemerédi-Trotter, VC Dimension, Cauchy-Davenport, Bruhat, Permanent, Sandpile, Tropical & Graphons. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp } = C;

  function helpers() {
    return window.ComboLab;
  }

  // 1. phd: Szemerédi-Trotter Incidences
  function mountSzemerediTrotter(ctx) {
    const H = helpers();
    // 4x4 lattice points (x,y in 0..3)
    const pts = [];
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) pts.push({ x, y });

    // Predefined candidate lines (ax + by = c)
    const lines = [
      { id: 0, label: "y = x", a: 1, b: -1, c: 0, on: true },
      { id: 1, label: "y = 3−x", a: 1, b: 1, c: 3, on: true },
      { id: 2, label: "y = 1", a: 0, b: 1, c: 1, on: true },
      { id: 3, label: "x = 1", a: 1, b: 0, c: 1, on: true },
      { id: 4, label: "y = 2x", a: 2, b: -1, c: 0, on: false },
      { id: 5, label: "x + 2y = 4", a: 1, b: 2, c: 4, on: false },
    ];

    const svg = ctx.svg("Szemeredi Trotter point line incidences", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const activeLines = lines.filter((l) => l.on);
      let incidences = 0;
      const pointHitCount = Array(pts.length).fill(0);
      for (const l of activeLines) {
        pts.forEach((p, idx) => {
          if (l.a * p.x + l.b * p.y === l.c) {
            incidences++;
            pointHitCount[idx]++;
          }
        });
      }
      const m = pts.length;
      const n = activeLines.length;
      const stScale = Math.pow(m * n, 2 / 3) + m + n;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const ox = 86;
      const oy = 312;
      const step = 78;

      // Draw active lines clipped to grid area
      for (const l of activeLines) {
        const segPts = [];
        for (const t of [-0.3, 3.3]) {
          if (l.b !== 0) {
            const yy = (l.c - l.a * t) / l.b;
            if (yy >= -0.4 && yy <= 3.4) segPts.push([t, yy]);
          }
          if (l.a !== 0) {
            const xx = (l.c - l.b * t) / l.a;
            if (xx >= -0.4 && xx <= 3.4) segPts.push([xx, t]);
          }
        }
        if (segPts.length >= 2) {
          const p0 = segPts[0];
          const p1 = segPts[segPts.length - 1];
          ctx.shape(layer, "line", {
            x1: ox + p0[0] * step,
            y1: oy - p0[1] * step,
            x2: ox + p1[0] * step,
            y2: oy - p1[1] * step,
            stroke: "var(--cb-svg-mint)",
            "stroke-width": 3.5,
            "stroke-linecap": "round",
          });
        }
      }

      // Draw 4x4 grid points
      pts.forEach((p, idx) => {
        const sx = ox + p.x * step;
        const sy = oy - p.y * step;
        const hits = pointHitCount[idx];
        ctx.shape(layer, "circle", {
          cx: sx,
          cy: sy,
          r: hits >= 2 ? 12 : hits === 1 ? 9 : 6,
          fill: hits >= 2 ? "var(--cb-svg-amber-fill)" : hits === 1 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: hits >= 2 ? "var(--cb-svg-amber)" : hits === 1 ? "var(--cb-svg-mint)" : "var(--cb-svg-muted)",
          "stroke-width": 2.2,
        });
      });

      // Right line toggle checklist
      ctx.shape(layer, "rect", { x: 376, y: 38, width: 228, height: 322, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 490, y: 68, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Toggle Lines (${n} active)`);
      lines.forEach((l, idx) => {
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: 394,
          y: 84 + idx * 36,
          width: 192,
          height: 29,
          rx: 9,
          fill: l.on ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel)",
          stroke: l.on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": l.on ? 2 : 1.3,
        });
        ctx.shape(g, "text", { x: 490, y: 103 + idx * 36, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `${l.on ? "✓ " : ""}${l.label}`);
        H.makeClickable(
          g,
          () => {
            l.on = !l.on;
            ctx.sfx.pop();
            render();
          },
          `Toggle line ${l.label}`,
          l.on,
        );
      });

      ctx.shape(layer, "text", { x: 490, y: 318, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `Incidences I(P,L) = ${incidences}`);
      ctx.shape(layer, "text", { x: 490, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `(mn)^{2/3}+m+n ≈ ${H.fmt(stScale, 1)}`);

      H.addReadout(ctx, [
        ["Points m", "16 (4×4 grid)"],
        ["Active Lines n", `${n}`],
        ["Incidences I(P,L)", `${incidences}`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`I(16, ${n}) = ${incidences} incidences (ST scale ≈ ${H.fmt(stScale, 1)})`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Enable All 6 Lines", () => {
        for (const l of lines) l.on = true;
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("Clear Lines", () => {
        for (const l of lines) l.on = false;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 2. phd: VC Dimension & Sauer-Shelah Lemma
  function mountVcDimensionSauerShelah(ctx) {
    const H = helpers();
    let cls = "interval"; // "interval" (1D [a,b], VC=2) | "halfplane" (2D ax+by>=c, VC=3)
    let a = 1.2;
    let b = 3.2;
    let angle = 0.4;
    let offset = 0;

    const svg = ctx.svg("VC dimension and Sauer-Shelah shattering", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const pts1D = [1, 2, 3, 4];
    const pts2D = [
      { x: -1, y: 1, label: "1" },
      { x: 1, y: 1, label: "2" },
      { x: 1, y: -1, label: "3" },
      { x: -1, y: -1, label: "4" },
    ];

    const x0 = 64;
    const x1 = 340;
    const leftH = ctx.handle(handleLayer, x0 + ((a - 0.5) / 4) * (x1 - x0), 210, {
      color: "var(--cb-svg-mint)",
      r: 12,
      hitR: 24,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag left interval or angle handle" },
      onDrag: {
        onMove: (px) => {
          if (cls === "interval") {
            a = clamp(0.5 + ((px - x0) / (x1 - x0)) * 4, 0.5, b - 0.2);
          } else {
            angle = clamp(((px - x0) / (x1 - x0)) * Math.PI * 2, 0, Math.PI * 2);
          }
          render();
        },
      },
    });
    const rightH = ctx.handle(handleLayer, x0 + ((b - 0.5) / 4) * (x1 - x0), 210, {
      color: "var(--cb-svg-amber)",
      r: 12,
      hitR: 24,
      label: "R",
      attrs: { "aria-label": "Drag right interval or offset handle" },
      onDrag: {
        onMove: (px) => {
          if (cls === "interval") {
            b = clamp(0.5 + ((px - x0) / (x1 - x0)) * 4, a + 0.2, 4.5);
          } else {
            offset = clamp(((px - 202) / 100) * 1.6, -1.6, 1.6);
          }
          render();
        },
      },
    });

    function sauerBound(n, d) {
      let s = 0;
      for (let i = 0; i <= d; i++) s += H.comb(n, i);
      return s;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      let activeSubset = [];
      if (cls === "interval") {
        ctx.shape(layer, "text", { x: 202, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1D Intervals [L, R] (VC dim = 2)");
        ctx.shape(layer, "text", { x: 202, y: 68, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Shatters 2 pts, never {1, 3} without 2");
        ctx.shape(layer, "line", { x1: x0, y1: 164, x2: x1, y2: 164, stroke: "var(--cb-svg-grid)", "stroke-width": 5, "stroke-linecap": "round" });
        const sxA = x0 + ((a - 0.5) / 4) * (x1 - x0);
        const sxB = x0 + ((b - 0.5) / 4) * (x1 - x0);
        ctx.shape(layer, "rect", { x: sxA, y: 136, width: Math.max(4, sxB - sxA), height: 56, rx: 12, fill: "var(--cb-svg-mint-fill)", opacity: 0.7, stroke: "var(--cb-svg-mint)", "stroke-width": 2.4 });
        pts1D.forEach((v) => {
          const px = x0 + ((v - 0.5) / 4) * (x1 - x0);
          const inSet = v >= a && v <= b;
          if (inSet) activeSubset.push(v);
          ctx.shape(layer, "circle", { cx: px, cy: 164, r: 16, fill: inSet ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: inSet ? "var(--cb-svg-mint)" : "var(--cb-svg-muted)", "stroke-width": 2.4 });
          ctx.shape(layer, "text", { x: px, y: 169, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, String(v));
        });
        H.moveHandle(leftH, sxA, 224);
        H.moveHandle(rightH, sxB, 224);
      } else {
        ctx.shape(layer, "text", { x: 202, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2D Half-Planes (VC dim = 3, CANNOT shatter XOR {1,3})");
        const cx = 202;
        const cy = 186;
        const scale = 68;
        const nx = Math.cos(angle);
        const ny = Math.sin(angle);
        // Line nx*x + ny*y = offset -> tangent (-ny, nx)
        const px0 = cx + offset * nx * scale;
        const py0 = cy - offset * ny * scale;
        ctx.shape(layer, "line", {
          x1: px0 - ny * 120,
          y1: py0 - nx * 120,
          x2: px0 + ny * 120,
          y2: py0 + nx * 120,
          stroke: "var(--cb-svg-violet)",
          "stroke-width": 3.5,
        });
        pts2D.forEach((p) => {
          const sx = cx + p.x * scale;
          const sy = cy - p.y * scale;
          const inSet = nx * p.x + ny * p.y >= offset;
          if (inSet) activeSubset.push(p.label);
          ctx.shape(layer, "circle", { cx: sx, cy: sy, r: 17, fill: inSet ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-coral-fill)", stroke: inSet ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)", "stroke-width": 2.4 });
          ctx.shape(layer, "text", { x: sx, y: sy + 5, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, p.label);
        });
        H.moveHandle(leftH, x0 + (angle / (Math.PI * 2)) * (x1 - x0), 332);
        H.moveHandle(rightH, 202 + (offset / 1.6) * 100, 366);
      }

      const d = cls === "interval" ? 2 : 3;
      const cap = sauerBound(4, d);
      const realized = cls === "interval" ? 11 : 14; // C(4,0)+C(4,1)+C(4,2)=11; halfplanes on square = 14 (missing two diagonals)

      ctx.shape(layer, "rect", { x: 374, y: 42, width: 230, height: 312, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 489, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Sauer-Shelah Lemma");
      ctx.shape(layer, "text", { x: 489, y: 122, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `VC Dimension d = ${d}`);
      ctx.shape(layer, "text", { x: 489, y: 162, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Captured: {${activeSubset.join(",") || "∅"}}`);
      ctx.shape(layer, "text", { x: 489, y: 208, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Realized Dichotomies: ${realized} / 16`);
      ctx.shape(layer, "text", { x: 489, y: 244, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `Sauer Cap ∑_{i≤${d}} C(4,i) = ${cap}`);
      ctx.shape(layer, "text", { x: 489, y: 292, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, cls === "interval" ? "Forbidden: {1,3}, {2,4}, {1,4}…" : "Forbidden XOR: {1,3} and {2,4}");

      H.addReadout(ctx, [
        ["VC Dim d", `${d}`],
        ["Captured Subset", `{${activeSubset.join(",") || "∅"}}`],
        ["Dichotomies", `${realized} ≤ ${cap}`],
      ]);
      ctx.status(`VC=${d} · Captured {${activeSubset.join(",") || "∅"}} · ${realized} ≤ ${cap}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "interval", label: "1D Interval (VC=2)" },
          { value: "halfplane", label: "2D Half-Plane (VC=3)" },
        ],
        "interval",
        (v) => {
          cls = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 3. phd: Additive Combinatorics (Cauchy-Davenport & |A+A|)
  function mountAdditiveCauchyDavenport(ctx) {
    const H = helpers();
    let p = 7;
    let setA = new Set([0, 1, 2]);

    const svg = ctx.svg("Cauchy Davenport sumsets in Zp", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const arrA = [...setA].sort((a, b) => a - b);
      const sumset = new Set();
      for (const a of arrA) for (const b of arrA) sumset.add((a + b) % p);
      const cdBound = arrA.length === 0 ? 0 : Math.min(p, 2 * arrA.length - 1);
      const doubling = arrA.length ? sumset.size / arrA.length : 0;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Tap Residues in ℤ_${p} to Pick A · Cauchy-Davenport: |A+A| ≥ min(${p}, 2|A|−1)`);

      // Row 1: Set A
      ctx.shape(layer, "text", { x: 36, y: 108, "font-size": 14, "font-weight": 800 }, "A:");
      const bw = Math.min(54, 520 / p);
      const gap = 8;
      const x0 = 320 - (p * bw + (p - 1) * gap) / 2;
      for (let i = 0; i < p; i++) {
        const bx = x0 + i * (bw + gap);
        const on = setA.has(i);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", { x: bx, y: 76, width: bw, height: 52, rx: 12, fill: on ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)", "stroke-width": on ? 2.6 : 1.4 });
        ctx.shape(g, "text", { x: bx + bw / 2, y: 108, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, String(i));
        H.makeClickable(
          g,
          () => {
            if (setA.has(i) && setA.size > 1) setA.delete(i);
            else setA.add(i);
            ctx.sfx.pop();
            render();
          },
          `Toggle ${i} in A`,
          on,
        );
      }

      // Row 2: Sumset A + A (mod p)
      ctx.shape(layer, "text", { x: 36, y: 196, "font-size": 14, "font-weight": 800 }, "A+A:");
      for (let i = 0; i < p; i++) {
        const bx = x0 + i * (bw + gap);
        const on = sumset.has(i);
        ctx.shape(layer, "rect", { x: bx, y: 164, width: bw, height: 52, rx: 12, fill: on ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)", stroke: on ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)", "stroke-width": on ? 2.4 : 1.3 });
        ctx.shape(layer, "text", { x: bx + bw / 2, y: 196, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, String(i));
      }

      ctx.shape(layer, "rect", { x: 42, y: 244, width: 556, height: 118, rx: 18, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 278, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `|A| = ${arrA.length},   |A + A| = ${sumset.size}   ≥   min(${p}, 2·${arrA.length}−1) = ${cdBound}`);
      ctx.shape(layer, "text", { x: 320, y: 310, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Doubling K = |A+A|/|A| = ${H.fmt(doubling, 2)} (Equality ⇔ arithmetic prog.)`);
      ctx.shape(layer, "text", { x: 320, y: 338, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Plünnecke-Ruzsa bounds iterated sumsets |kA − lA| ≤ K^{k+l} |A|!");

      H.addReadout(ctx, [
        ["Set Size |A|", `${arrA.length} in ℤ_${p}`],
        ["|A + A|", `${sumset.size} (min ${cdBound})`, "var(--cb-svg-mint)"],
        ["Doubling K", H.fmt(doubling, 2)],
      ]);
      ctx.status(`|A|=${arrA.length}, |A+A|=${sumset.size} ≥ ${cdBound} (K=${H.fmt(doubling, 2)})`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "7", label: "ℤ₇ (prime 7)" },
          { value: "11", label: "ℤ₁₁ (prime 11)" },
        ],
        "7",
        (v) => {
          p = Number(v);
          setA = new Set([0, 1, 2]);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("AP {0,1,2} (Min Doubling)", () => {
        setA = new Set([0, 1, 2]);
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("Sparse {0,1,4} (High Doubling)", () => {
        setA = new Set([0, 1, 4]);
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-amber" }),
    ]);

    render();
  }

  // 4. phd: Coxeter Groups & Bruhat Intervals (S_3)
  function mountCoxeterBruhatIntervals(ctx) {
    const H = helpers();
    // All 6 elements of S3 in Bruhat poset
    const nodes = [
      { id: "123", len: 0, word: "e", x: 230, y: 334 },
      { id: "213", len: 1, word: "s₁", x: 130, y: 244 },
      { id: "132", len: 1, word: "s₂", x: 330, y: 244 },
      { id: "231", len: 2, word: "s₁s₂", x: 130, y: 146 },
      { id: "312", len: 2, word: "s₂s₁", x: 330, y: 146 },
      { id: "321", len: 3, word: "s₁s₂s₁", x: 230, y: 58 },
    ];
    const bruhatEdges = [
      ["123", "213"],
      ["123", "132"],
      ["213", "231"],
      ["213", "312"],
      ["132", "231"],
      ["132", "312"],
      ["231", "321"],
      ["312", "321"],
    ];
    let cur = "123";

    const svg = ctx.svg("Coxeter group S3 Bruhat order", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function applyGen(idx) {
      const arr = cur.split("");
      [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
      cur = arr.join("");
      ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const nd = nodes.find((n) => n.id === cur);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      for (const [u, v] of bruhatEdges) {
        const nu = nodes.find((n) => n.id === u);
        const nv = nodes.find((n) => n.id === v);
        const inInterval = nu.len <= nd.len && nv.len <= nd.len && (nd.id === "321" || nv.id === nd.id || nu.id === "123");
        ctx.shape(layer, "line", { x1: nu.x, y1: nu.y, x2: nv.x, y2: nv.y, stroke: inInterval ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)", "stroke-width": inInterval ? 3.5 : 2 });
      }

      for (const n of nodes) {
        const isCur = n.id === cur;
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: n.x - 42,
          y: n.y - 20,
          width: 84,
          height: 40,
          rx: 12,
          fill: isCur ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isCur ? "var(--cb-svg-mint)" : "var(--cb-svg-blue)",
          "stroke-width": isCur ? 3 : 1.6,
        });
        ctx.shape(g, "text", { x: n.x, y: n.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, n.id);
        H.makeClickable(
          g,
          () => {
            cur = n.id;
            ctx.sfx.pop();
            render();
          },
          `Select permutation ${n.id}`,
          isCur,
        );
      }

      ctx.shape(layer, "rect", { x: 404, y: 42, width: 198, height: 312, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 503, y: 76, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Bruhat Interval [e, w]");
      ctx.shape(layer, "text", { x: 503, y: 120, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, cur);
      ctx.shape(layer, "text", { x: 503, y: 158, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Coxeter Length ℓ(w) = ${nd.len}`);
      ctx.shape(layer, "text", { x: 503, y: 190, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `Reduced Word: ${nd.word}`);
      ctx.shape(layer, "text", { x: 503, y: 244, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "KL Poly P_{e,w}(q) = 1");
      ctx.shape(layer, "text", { x: 503, y: 268, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "for all smooth S₃ intervals!");

      H.addReadout(ctx, [
        ["Element w", cur],
        ["Length ℓ(w)", `${nd.len} inversions`],
        ["Reduced Word", nd.word],
      ]);
      ctx.status(`w=${cur} (${nd.word}), Coxeter length ℓ=${nd.len}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Swap s₁ (pos 1↔2)", () => applyGen(0), { className: "cb-btn-mint" }),
      ctx.btn("Swap s₂ (pos 2↔3)", () => applyGen(1), { className: "cb-btn-sky" }),
      ctx.btn("↺ Identity e", () => {
        cur = "123";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 5. phd: Permanent vs Determinant (Valiant #P)
  function mountPermanentVsDeterminant(ctx) {
    const H = helpers();
    const M = [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ];

    const svg = ctx.svg("Permanent versus determinant matrix", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function calcDetPerm() {
      const perms = [
        { p: [0, 1, 2], sgn: 1 },
        { p: [0, 2, 1], sgn: -1 },
        { p: [1, 0, 2], sgn: -1 },
        { p: [1, 2, 0], sgn: 1 },
        { p: [2, 0, 1], sgn: 1 },
        { p: [2, 1, 0], sgn: -1 },
      ];
      let det = 0;
      let perm = 0;
      for (const { p, sgn } of perms) {
        const prod = M[0][p[0]] * M[1][p[1]] * M[2][p[2]];
        det += sgn * prod;
        perm += prod;
      }
      return { det, perm };
    }

    function render() {
      layer.replaceChildren();
      const { det, perm } = calcDetPerm();

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 196, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Tap Matrix Entries A_{i,j} (0 / 1 / −1)");

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const x = 66 + c * 88;
          const y = 78 + r * 88;
          const v = M[r][c];
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x,
            y,
            width: 76,
            height: 76,
            rx: 14,
            fill: v === 1 ? "var(--cb-svg-mint-fill)" : v === -1 ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-panel-soft)",
            stroke: v === 1 ? "var(--cb-svg-mint)" : v === -1 ? "var(--cb-svg-coral)" : "var(--cb-svg-grid)",
            "stroke-width": 2.4,
          });
          ctx.shape(g, "text", { x: x + 38, y: y + 48, "text-anchor": "middle", "font-size": 26, "font-weight": 800 }, v === -1 ? "−1" : String(v));
          H.makeClickable(
            g,
            () => {
              M[r][c] = v === 1 ? 0 : v === 0 ? -1 : 1;
              ctx.sfx.pop();
              render();
            },
            `Cycle entry (${r + 1},${c + 1})`,
          );
        }
      }

      ctx.shape(layer, "rect", { x: 364, y: 44, width: 240, height: 308, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 484, y: 80, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Complexity Contrast");
      ctx.shape(layer, "text", { x: 484, y: 130, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "var(--cb-svg-blue-ink)" }, `det(A) = ${det}`);
      ctx.shape(layer, "text", { x: 484, y: 156, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "In P: O(n³) via Gaussian elim");
      ctx.shape(layer, "text", { x: 484, y: 214, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `perm(A) = ${perm}`);
      ctx.shape(layer, "text", { x: 484, y: 240, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Valiant: #P-complete!");
      ctx.shape(layer, "text", { x: 484, y: 294, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "All-1s matrix J₃:");
      ctx.shape(layer, "text", { x: 484, y: 316, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "det(J₃)=0 cancels; perm(J₃)=3!=6");

      H.addReadout(ctx, [
        ["det(A) (Signed)", `${det}`],
        ["perm(A) (Unsigned)", `${perm}`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`det(A) = ${det} vs perm(A) = ${perm}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("All-1s J₃ (det=0, perm=6)", () => {
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) M[r][c] = 1;
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("Identity I₃", () => {
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) M[r][c] = r === c ? 1 : 0;
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-sky" }),
    ]);

    render();
  }

  // 6. phd: Chip-Firing & Abelian Sandpile Group
  function mountChipFiringSandpile(ctx) {
    const H = helpers();
    let grid = [
      [2, 3, 2],
      [3, 4, 3],
      [2, 3, 2],
    ];
    let topples = 0;

    const svg = ctx.svg("Abelian sandpile chip firing grid", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function stepTopple() {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (grid[r][c] >= 4) {
            grid[r][c] -= 4;
            if (r > 0) grid[r - 1][c]++;
            if (r < 2) grid[r + 1][c]++;
            if (c > 0) grid[r][c - 1]++;
            if (c < 2) grid[r][c + 1]++;
            topples++;
            return true;
          }
        }
      }
      return false;
    }

    function stabilize() {
      let guard = 0;
      while (stepTopple() && guard < 200) guard++;
    }

    function render() {
      layer.replaceChildren();
      const unstable = grid.flat().filter((v) => v >= 4).length;
      const totalSand = grid.flat().reduce((a, b) => a + b, 0);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const x = 76 + c * 92;
          const y = 62 + r * 92;
          const v = grid[r][c];
          const hot = v >= 4;
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x,
            y,
            width: 82,
            height: 82,
            rx: 16,
            fill: hot ? "var(--cb-svg-coral-fill)" : v === 3 ? "var(--cb-svg-amber-fill)" : v === 2 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-blue-fill)",
            stroke: hot ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)",
            "stroke-width": hot ? 3 : 1.8,
          });
          ctx.shape(g, "text", { x: x + 41, y: y + 50, "text-anchor": "middle", "font-size": 28, "font-weight": 800 }, String(v));
          H.makeClickable(
            g,
            () => {
              grid[r][c]++;
              ctx.sfx.pop();
              render();
            },
            `Drop sand grain on cell (${r + 1},${c + 1})`,
          );
        }
      }

      ctx.shape(layer, "rect", { x: 376, y: 44, width: 224, height: 308, rx: 18, fill: unstable === 0 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-coral-fill)", stroke: unstable === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 488, y: 80, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Abelian Sandpile K(G)");
      ctx.shape(layer, "text", { x: 488, y: 124, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Total Grains: ${totalSand}`);
      ctx.shape(layer, "text", { x: 488, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Unstable (≥4): ${unstable}`);
      ctx.shape(layer, "text", { x: 488, y: 194, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Topples Fired: ${topples}`);
      ctx.shape(layer, "text", { x: 488, y: 244, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, unstable === 0 ? "✓ Stable Configuration!" : "Tap Fire Topple or Stabilize!");
      ctx.shape(layer, "text", { x: 488, y: 288, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Abelian: firing order NEVER");
      ctx.shape(layer, "text", { x: 488, y: 310, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "changes the final state!");

      H.addReadout(ctx, [
        ["Unstable Cells", `${unstable}`, unstable === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Topples", `${topples}`],
        ["Total Sand", `${totalSand}`],
      ]);
      ctx.status(unstable === 0 ? `Stable sandpile after ${topples} topples!` : `${unstable} cell(s) ≥ 4 ready to topple!`, unstable === 0 ? "good" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.btn("💥 Topple 1 Step", () => {
        if (stepTopple()) ctx.sfx.pop();
        else ctx.sfx.whoosh();
        render();
      }, { className: "cb-btn-amber" }),
      ctx.btn("⚡ Stabilize All", () => {
        stabilize();
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("↺ Identity State", () => {
        grid = [[2, 1, 2], [1, 0, 1], [2, 1, 2]];
        topples = 0;
        ctx.sfx.chime();
        render();
      }),
    ]);

    render();
  }

  // 7. phd: Tropical Grassmannian & Metric Trees
  function mountTropicalGrassmannianTrees(ctx) {
    const H = helpers();
    let topo = 0; // 0: (12|34), 1: (13|24), 2: (14|23)
    let len = 3.0; // internal branch length >= 0

    const svg = ctx.svg("Tropical Grassmannian and metric phylogenetic trees", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 64;
    const x1 = 334;
    const lHandle = ctx.handle(handleLayer, x0 + (len / 5) * (x1 - x0), 336, {
      color: "var(--cb-svg-mint)",
      r: 13,
      hitR: 24,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag internal edge length L" },
      onDrag: {
        onMove: (px) => {
          len = clamp(((px - x0) / (x1 - x0)) * 5, 0, 5);
          render();
        },
      },
    });

    function treeMetrics() {
      // Leaf edges length 1 each; internal edge length L
      // In (ab|cd): w_ab = 2, w_cd = 2, cross pairs = 2 + L
      const dCross = 2 + len;
      if (topo === 0) return { w12: 2, w34: 2, w13: dCross, w24: dCross, w14: dCross, w23: dCross, pairs: [[1, 2], [3, 4]] };
      if (topo === 1) return { w12: dCross, w34: dCross, w13: 2, w24: 2, w14: dCross, w23: dCross, pairs: [[1, 3], [2, 4]] };
      return { w12: dCross, w34: dCross, w13: dCross, w24: dCross, w14: 2, w23: 2, pairs: [[1, 4], [2, 3]] };
    }

    function render() {
      layer.replaceChildren();
      const m = treeMetrics();
      const sA = m.w12 + m.w34;
      const sB = m.w13 + m.w24;
      const sC = m.w14 + m.w23;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 199, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `4-Leaf Metric Tree (${m.pairs[0].join("")} | ${m.pairs[1].join("")})`);

      // Draw tree
      const span = 24 + len * 20;
      const lx = 199 - span / 2;
      const rx = 199 + span / 2;
      const cy = 186;
      ctx.shape(layer, "line", { x1: lx, y1: cy, x2: rx, y2: cy, stroke: "var(--cb-svg-amber)", "stroke-width": 5, "stroke-linecap": "round" });
      const leafPos = [
        [lx - 54, cy - 66, m.pairs[0][0]],
        [lx - 54, cy + 66, m.pairs[0][1]],
        [rx + 54, cy - 66, m.pairs[1][0]],
        [rx + 54, cy + 66, m.pairs[1][1]],
      ];
      leafPos.forEach(([px, py, lbl], idx) => {
        const jx = idx < 2 ? lx : rx;
        ctx.shape(layer, "line", { x1: jx, y1: cy, x2: px, y2: py, stroke: "var(--cb-svg-mint)", "stroke-width": 3.5 });
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 18, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: px, y: py + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, String(lbl));
      });

      ctx.shape(layer, "text", { x: 199, y: 306, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Internal Branch Length L = ${H.fmt(len, 2)}`);
      ctx.shape(layer, "line", { x1: x0, y1: 336, x2: x1, y2: 336, stroke: "var(--cb-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      H.moveHandle(lHandle, x0 + (len / 5) * (x1 - x0), 336);

      ctx.shape(layer, "rect", { x: 374, y: 42, width: 228, height: 312, rx: 18, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 488, y: 76, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, "Tropical Plücker 3-Term");
      ctx.shape(layer, "text", { x: 488, y: 120, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `w₁₂ + w₃₄ = ${H.fmt(sA, 2)}`);
      ctx.shape(layer, "text", { x: 488, y: 152, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `w₁₃ + w₂₄ = ${H.fmt(sB, 2)}`);
      ctx.shape(layer, "text", { x: 488, y: 184, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `w₁₄ + w₂₃ = ${H.fmt(sC, 2)}`);
      ctx.shape(layer, "text", { x: 488, y: 234, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, "✓ Max attained TWICE!");
      ctx.shape(layer, "text", { x: 488, y: 274, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "L=0 joins the 3 tropical rays");
      ctx.shape(layer, "text", { x: 488, y: 296, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "of Trop(Gr(2,4))!");

      H.addReadout(ctx, [
        ["Split", `(${m.pairs[0].join("")}|${m.pairs[1].join("")})`],
        ["Internal L", H.fmt(len, 2)],
        ["Max Pair-Sum", `${H.fmt(Math.max(sA, sB, sC), 2)} (tied 2×)`],
      ]);
      ctx.status(`Tree (${m.pairs[0].join("")}|${m.pairs[1].join("")}) · L=${H.fmt(len, 2)}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "(12|34)" },
          { value: "1", label: "(13|24)" },
          { value: "2", label: "(14|23)" },
        ],
        "0",
        (v) => {
          topo = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 8. phd: Graphons & Homomorphism Densities
  function mountGraphonsHomomorphismDensity(ctx) {
    const H = helpers();
    let W = [
      [0, 1, 1, 0],
      [1, 0, 0, 1],
      [1, 0, 0, 1],
      [0, 1, 1, 0],
    ];

    const svg = ctx.svg("Graphon symmetric kernel and homomorphism densities", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function computeDensities() {
      const n = 4;
      let sumE = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) sumE += W[i][j];
      const tK2 = sumE / (n * n);

      let sumTri = 0;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          for (let k = 0; k < n; k++) sumTri += W[i][j] * W[j][k] * W[i][k];
        }
      }
      const tK3 = sumTri / (n * n * n);
      return { tK2, tK3 };
    }

    function render() {
      layer.replaceChildren();
      const { tK2, tK3 } = computeDensities();

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 204, y: 44, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Tap Symmetric Kernel W(x,y) ∈ {0, 0.5, 1}");

      const cell = 68;
      const gx = 68;
      const gy = 66;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = W[r][c];
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "rect", {
            x: gx + c * cell,
            y: gy + r * cell,
            width: cell - 3,
            height: cell - 3,
            rx: 8,
            fill: val === 1 ? "var(--cb-svg-mint-fill)" : val === 0.5 ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)",
            stroke: val === 1 ? "var(--cb-svg-mint)" : val === 0.5 ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)",
            "stroke-width": 1.8,
          });
          ctx.shape(g, "text", { x: gx + c * cell + cell / 2 - 1, y: gy + r * cell + cell / 2 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, String(val));
          H.makeClickable(
            g,
            () => {
              const nxt = val === 0 ? 0.5 : val === 0.5 ? 1 : 0;
              W[r][c] = nxt;
              W[c][r] = nxt;
              ctx.sfx.pop();
              render();
            },
            `Cycle graphon block (${r + 1},${c + 1})`,
          );
        }
      }

      ctx.shape(layer, "rect", { x: 374, y: 44, width: 228, height: 308, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 488, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Homomorphism Densities");
      ctx.shape(layer, "text", { x: 488, y: 128, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--cb-svg-blue-ink)" }, `t(K₂, W) = ${H.fmt(tK2, 3)}`);
      ctx.shape(layer, "text", { x: 488, y: 174, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `t(K₃, W) = ${H.fmt(tK3, 3)}`);
      ctx.shape(layer, "text", { x: 488, y: 224, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Sidorenko K₂³ = ${H.fmt(Math.pow(tK2, 3), 3)}`);
      ctx.shape(layer, "text", { x: 488, y: 274, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Lovász-Szegedy Graph Limits:");
      ctx.shape(layer, "text", { x: 488, y: 296, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "W:[0,1]²→[0,1] symmetric");

      H.addReadout(ctx, [
        ["Edge t(K₂,W)", H.fmt(tK2, 3)],
        ["Triangle t(K₃,W)", H.fmt(tK3, 3), "var(--cb-svg-mint)"],
      ]);
      ctx.status(`t(K₂,W)=${H.fmt(tK2, 3)}, t(K₃,W)=${H.fmt(tK3, 3)}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Bipartite Split", () => {
        W = [[0, 0, 1, 1], [0, 0, 1, 1], [1, 1, 0, 0], [1, 1, 0, 0]];
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("Constant W ≡ 0.5", () => {
        W = Array.from({ length: 4 }, () => Array(4).fill(0.5));
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-amber" }),
      ctx.btn("Half-Graph", () => {
        W = [[0, 0, 0, 1], [0, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]];
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "szemeredi-trotter-incidences",
      tier: "phd",
      icon: "✨",
      title: "Szemerédi-Trotter Incidences",
      prompt: "Toggle lines across a 4×4 point grid to maximize incidences and test the (mn)^{2/3} + m + n bound!",
      speech: {
        en: "Szemerédi and Trotter proved that points and lines in the plane can meet at most on the order of m n to the two-thirds plus m plus n times!",
        fr: "Le théorème de Szemerédi-Trotter borne les incidences points-droites par m n puissance deux tiers plus m plus n !",
        zh: "塞迈雷迪-特罗特定理证明平面上 m 个点与 n 条直线的关联次数不超过 (mn)^{2/3} + m + n 的常数倍！",
        yue: "Szemerédi-Trotter 定理證明平面上 m 點同 n 條直線嘅關聯次數唔超過 (mn)^{2/3} + m + n 嘅常數倍！",
      },
      biggerIdea: {
        summary: "Crossing number inequalities force any dense point-line graph drawn in ℝ² to spread out—yielding the sharp 2/3 exponent.",
        formula: "I(P, L) ≤ 4(mn)^{2/3} + 4m + n",
        note: "Toggle lines on the 4×4 integer grid to light up high-multiplicity intersections.",
      },
      mount: (ctx) => mountSzemerediTrotter(helpers().wrapCtx(ctx)),
    },
    {
      id: "vc-dimension-sauer-shelah",
      tier: "phd",
      icon: "🎯",
      title: "VC Dimension & Sauer-Shelah",
      prompt: "Drag classifier cutoffs or switch concept classes to test shattering and the Sauer-Shelah cap!",
      speech: {
        en: "Once a concept class has bounded VC dimension d, the number of labelings it can realize grows polynomially as n choose at most d!",
        fr: "Dès que la dimension VC est finie, le lemme de Sauer-Shelah borne le nombre de dichotomies par un polynôme de degré d !",
        zh: "只要概念类的 VC 维有限，萨尔-谢拉引理就保证了它能实现的二分法总数受多项式界限制！",
        yue: "只要概念類嘅 VC 維有限，Sauer-Shelah 引理保證實現到嘅二分法總數只會多項式級增長！",
      },
      biggerIdea: {
        summary: "If no set of d+1 points can be shattered, shifting down forces every subset family to fit inside ∑_{i=0}^d C(n, i) = O(nᵈ) patterns—powering PAC learning!",
        formula: "VCdim(ℋ) = d  ⇒  |ℋ|_n| ≤ ∑_{i=0}^d C(n, i)",
        note: "Switch to 2D Half-Planes to see why XOR {1,3} prevents shattering all 4 corners.",
      },
      mount: (ctx) => mountVcDimensionSauerShelah(helpers().wrapCtx(ctx)),
    },
    {
      id: "additive-cauchy-davenport",
      tier: "phd",
      icon: "➕",
      title: "Cauchy-Davenport & Sumsets A+A",
      prompt: "Pick elements A ⊆ ℤₚ to squeeze |A+A| down to min(p, 2|A| − 1) in arithmetic progressions!",
      speech: {
        en: "In prime cyclic groups, adding two sets always expands at least to the size sum minus one—unless the sets are arithmetic progressions!",
        fr: "Dans un groupe cyclique premier, le théorème de Cauchy-Davenport garantit une croissance minimale du sumset !",
        zh: "在素数模加群中，柯西-达文波特不等式表明和集大小至少达到两集合大小之和减一！",
        yue: "喺質數模加群入面，Cauchy-Davenport 不等式保證和集大小至少去到兩集合大小之和減一！",
      },
      biggerIdea: {
        summary: "Cauchy-Davenport is the additive twin of Brunn-Minkowski. When |A+A| stays small (bounded doubling K), Freiman's Theorem forces A inside a generalized arithmetic progression.",
        formula: "|A + B| ≥ min(p, |A| + |B| − 1)   in ℤₚ",
        note: "Compare AP {0,1,2} (K=1.67) vs sparse {0,1,4} (K=2.00) in ℤ₇.",
      },
      mount: (ctx) => mountAdditiveCauchyDavenport(helpers().wrapCtx(ctx)),
    },
    {
      id: "coxeter-bruhat-intervals",
      tier: "phd",
      icon: "🪢",
      title: "Coxeter Groups & Bruhat Poset",
      prompt: "Apply adjacent swaps sᵢ in S₃ to climb the Bruhat interval and track inversion length ℓ(w)!",
      speech: {
        en: "Walk the Bruhat order of a Coxeter group by swapping adjacent positions and tracking reduced word length!",
        fr: "Explore l'ordre de Bruhat d'un groupe de Coxeter en appliquant des transpositions adjacentes !",
        zh: "在考克斯特群的布鲁哈偏序格中，通过相邻对换逐步攀升并观察简约字长度！",
        yue: "喺 Coxeter 群嘅 Bruhat 偏序格度，透過相鄰對換攀升並觀察簡約詞長度！",
      },
      biggerIdea: {
        summary: "Bruhat order compares subwords of reduced Coxeter expressions, stratifying permutations by inversion count ℓ(w) and encoding Schubert variety singularities via Kazhdan-Lusztig polynomials.",
        formula: "u ≤ v in Bruhat ⇔ u is a subword of a reduced word for v",
        note: "Apply s₁ and s₂ or tap any node in the S₃ Hasse diagram.",
      },
      mount: (ctx) => mountCoxeterBruhatIntervals(helpers().wrapCtx(ctx)),
    },
    {
      id: "permanent-vs-determinant",
      tier: "phd",
      icon: "🧮",
      title: "Permanent vs Determinant (#P)",
      prompt: "Toggle matrix entries to watch det(A) cancel with ±signs while perm(A) counts every matching!",
      speech: {
        en: "Determinants and permanents share almost the exact same formula, yet dropping the minus signs turns easy polynomial time into #P-complete!",
        fr: "En retirant simplement les signes alternés du déterminant, on passe d'un calcul en temps polynomial au permanent #P-complet !",
        zh: "行列式与积和式只差一个正负号，去掉负号后，多项式可解瞬间变成 #P 完全难题！",
        yue: "行列式同積和式只係差正負號，搣走負號之後，多項式時間即刻變成 #P 完全難題！",
      },
      biggerIdea: {
        summary: "Gaussian elimination exploits alternating signs in det(A). Valiant (1979) proved computing perm(A) even for 0-1 matrices is #P-complete—counting bipartite perfect matchings.",
        formula: "perm(A) = ∑_{σ∈Sₙ} ∏ A_{i,σ(i)}   vs   det(A) = ∑ sgn(σ) ∏ A_{i,σ(i)}",
        note: "Compare All-1s J₃ (det=0, perm=6) against Identity I₃ (det=1, perm=1).",
      },
      mount: (ctx) => mountPermanentVsDeterminant(helpers().wrapCtx(ctx)),
    },
    {
      id: "chip-firing-sandpile",
      tier: "phd",
      icon: "⏳",
      title: "Chip-Firing & Abelian Sandpile",
      prompt: "Tap grid cells to drop sand grains and watch toppling cascades reach recurrent states!",
      speech: {
        en: "Whenever a cell holds four or more grains it topples one to each neighbor—and no matter the order, the final pile is unique!",
        fr: "Dès qu'une case atteint quatre grains, elle s'effondre vers ses voisines, et l'état final ne dépend jamais de l'ordre !",
        zh: "当格子里积攒到四粒沙子就会向四周崩塌分流，而且无论按什么顺序崩塌，最终稳态完全唯一！",
        yue: "當格仔累積到四粒沙就會向四邊倒塌分流，而且無論點樣倒塌，最終穩態都係唯一！",
      },
      biggerIdea: {
        summary: "The Abelian Sandpile (Dhar 1990) is a diamond-confluent rewriting system whose recurrent configurations form a finite abelian group of order det(L̃), the number of spanning trees!",
        formula: "|Sandpile Group K(G)| = # Spanning Trees of G",
        note: "Drop grains onto any cell and step topplings one by one or stabilize all at once.",
      },
      mount: (ctx) => mountChipFiringSandpile(helpers().wrapCtx(ctx)),
    },
    {
      id: "tropical-grassmannian-trees",
      tier: "phd",
      icon: "🌴",
      title: "Tropical Grassmannian Trees",
      prompt: "Drag internal branch length L to satisfy the tropical 3-term Plücker relation and morph 4-leaf trees!",
      speech: {
        en: "In tropical geometry, the four-point tree metric condition means the largest of three distance sums always ties at least twice!",
        fr: "En géométrie tropicale, la relation de Plücker à trois termes caractérise exactement les métriques d'arbres !",
        zh: "在热带几何中，四点树度量的特征正是三组配对距离之和的最大值至少两次取到相等！",
        yue: "喺熱帶幾何入面，四點樹度量嘅特徵正正係三組距離和入面最大值至少出現兩次！",
      },
      biggerIdea: {
        summary: "Tropicalizing the Grassmannian Plücker relation p₁₂p₃₄ − p₁₃p₂₄ + p₁₄p₂₃ = 0 replaces + with max and × with +, producing the space of phylogenetic trees Trop(Gr(2, n))!",
        formula: "max(w₁₂ + w₃₄,  w₁₃ + w₂₄,  w₁₄ + w₂₃) achieved ≥ 2 times",
        note: "Switch topologies at L = 0 where all three tropical rays meet.",
      },
      mount: (ctx) => mountTropicalGrassmannianTrees(helpers().wrapCtx(ctx)),
    },
    {
      id: "graphons-homomorphism-density",
      tier: "phd",
      icon: "🟦",
      title: "Graphons & Homomorphism Density",
      prompt: "Paint symmetric kernel W(x,y) to integrate edge density t(K₂,W) and triangle density t(K₃,W)!",
      speech: {
        en: "A graphon is the continuous limit of huge dense graphs, letting us compute subgraph densities by integrating symmetric kernels!",
        fr: "Un graphon est la limite continue des grands graphes denses, donnant les densités de sous-graphes par intégration !",
        zh: "图极限（Graphon）是稠密大图的连续极限对象，通过对称核积分直接给出各种子图密度！",
        yue: "圖極限（Graphon）係稠密大圖嘅連續極限，透過對稱核積分直接計出各類子圖密度！",
      },
      biggerIdea: {
        summary: "Lovász-Szegedy proved convergent dense graph sequences converge in cut distance to symmetric measurable functions W: [0,1]² → [0,1].",
        formula: "t(F, W) = ∫_{[0,1]^V} ∏_{(i,j)∈E} W(xᵢ, xⱼ) dx",
        note: "Tap any block in the 4×4 symmetric matrix to change W(x,y) and watch t(K₃, W) update.",
      },
      mount: (ctx) => mountGraphonsHomomorphismDensity(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("combinatorics", "u7-phd-frontiers", chapters);
})();
