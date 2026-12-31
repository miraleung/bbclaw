/* Unit 2 (Ages 7–12): Slopes, Parabolas & Pythagoras — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const Geo = window.StemEngines.geometry;
  const { clamp, fmt, safeDiv } = C;

  function H() {
    return window.HsmLab;
  }

  // 1. 7-12: Linear Rules y = mx + b (existing)
  function mountLinearRules(ctx) {
    const lab = H();
    const svg = ctx.svg("4-quadrant linear graph y = mx + b", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 320;
    const oy = 200;
    const sx = 44;
    const sy = 26;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    let m = 1;
    let b = 1;
    let xPt = 2;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const lineLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handlesLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handlesLayer, ...toPx(0, b), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      hitR: 24,
      label: "b",
      attrs: { "aria-label": "Drag y-intercept b" },
      onDrag: {
        onMove: (_px, py) => {
          const nextB = clamp(Math.round(((oy - py) / sy) * 2) / 2, -4, 4);
          if (nextB !== b) {
            b = nextB;
            ctx.sfx.tone(240 + (b + 5) * 28, 0.08);
            render();
          }
        },
      },
    });

    const mHandle = ctx.handle(handlesLayer, ...toPx(3, m * 3 + b), {
      color: "var(--hsm-svg-violet)",
      r: 12,
      hitR: 24,
      label: "m",
      attrs: { "aria-label": "Drag slope handle m" },
      onDrag: {
        onMove: (px, py) => {
          const gx = clamp((px - ox) / sx, 1, 5);
          const gy = (oy - py) / sy;
          const nextM = clamp(Math.round(((gy - b) / gx) * 4) / 4, -2.5, 2.5);
          if (nextM !== m) {
            m = nextM;
            ctx.sfx.tone(300 + (m + 3) * 35, 0.08);
            render();
          }
        },
      },
    });

    const xHandle = ctx.handle(handlesLayer, ...toPx(xPt, m * xPt + b), {
      color: "var(--hsm-svg-amber)",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input point x" },
      onDrag: {
        onMove: (px) => {
          const nextX = clamp(Math.round(((px - ox) / sx) * 2) / 2, -5, 5);
          if (nextX !== xPt) {
            xPt = nextX;
            const yVal = m * xPt + b;
            ctx.sfx.tone(clamp(220 + (yVal + 6) * 25, 160, 720), 0.09);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      lineLayer.replaceChildren();

      for (let gx = -6; gx <= 6; gx++) {
        const [px] = toPx(gx, 0);
        ctx.shape(gridLayer, "line", { x1: px, y1: 38, x2: px, y2: 362, stroke: gx === 0 ? "var(--ink)" : "var(--line)", "stroke-width": gx === 0 ? 2 : 1, opacity: gx === 0 ? 0.55 : 0.7 });
        if (gx !== 0 && gx % 2 === 0) {
          ctx.shape(gridLayer, "text", { x: px, y: oy + 16, "text-anchor": "middle", "font-size": 11, fill: "var(--ink)" }, gx);
        }
      }
      for (let gy = -6; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        ctx.shape(gridLayer, "line", { x1: 48, y1: py, x2: 592, y2: py, stroke: gy === 0 ? "var(--ink)" : "var(--line)", "stroke-width": gy === 0 ? 2 : 1, opacity: gy === 0 ? 0.55 : 0.7 });
        if (gy !== 0 && gy % 2 === 0) {
          ctx.shape(gridLayer, "text", { x: ox - 12, y: py + 4, "text-anchor": "end", "font-size": 11, fill: "var(--ink)" }, gy);
        }
      }

      const segPts = [];
      for (let xx = -6; xx <= 6; xx += 0.25) {
        const yy = m * xx + b;
        if (yy >= -6.2 && yy <= 6.2) segPts.push(toPx(xx, clamp(yy, -6, 6)));
      }
      if (segPts.length >= 2) {
        ctx.shape(lineLayer, "path", { d: lab.pathFromPoints(segPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.5, "stroke-linecap": "round" });
      }

      const [p0x, p0y] = toPx(0, clamp(b, -5.5, 5.5));
      const [p1x, p1y] = toPx(2, clamp(b, -5.5, 5.5));
      const [p2x, p2y] = toPx(2, clamp(m * 2 + b, -5.5, 5.5));
      ctx.shape(lineLayer, "polyline", { points: `${p0x},${p0y} ${p1x},${p1y} ${p2x},${p2y}`, fill: "none", stroke: "var(--hsm-svg-violet)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      const yAtX = m * xPt + b;
      const [hx, hy] = toPx(xPt, clamp(yAtX, -5.8, 5.8));
      const [bx, by] = toPx(0, b);
      const [mx, my] = toPx(3, clamp(m * 3 + b, -5.5, 5.5));

      ctx.shape(lineLayer, "line", { x1: hx, y1: oy, x2: hx, y2: hy, stroke: "var(--hsm-svg-amber)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      lab.moveHandle(bHandle, bx, by);
      lab.moveHandle(mHandle, mx, my);
      lab.moveHandle(xHandle, hx, hy);

      const signB = b >= 0 ? `+ ${fmt(b, 1)}` : `− ${fmt(Math.abs(b), 1)}`;
      ctx.status(`y = ${fmt(m, 2)}x ${signB}  →  at x = ${fmt(xPt, 1)}, y = ${fmt(yAtX, 2)}`);
      lab.addReadout(ctx, [
        ["Equation", `y = ${fmt(m, 2)}x ${signB}`],
        ["Slope (m)", fmt(m, 2), "var(--hsm-svg-violet)"],
        ["y-Intercept (b)", fmt(b, 1), "var(--hsm-svg-sky)"],
        ["Point (x, y)", `(${fmt(xPt, 1)}, ${fmt(yAtX, 2)})`, "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("↗ Uphill (m=1)", () => { m = 1; b = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("↘ Downhill (m=−1)", () => { m = -1; b = 2; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("— Flat (m=0)", () => { m = 0; b = 2; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
    ]);

    render();
  }

  // 2. 7-12: Function Transformations (existing)
  function mountFunctionTransforms(ctx) {
    const lab = H();
    const svg = ctx.svg("Function transformations a f(x - h) + k", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 320;
    const oy = 212;
    const sx = 42;
    const sy = 26;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    let family = "quad";
    let a = 1;
    let h = 1;
    let k = -1;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handlesLayer = ctx.shape(svg, "g", {});

    function evalBase(u) {
      if (family === "abs") return Math.abs(u);
      if (family === "cubic") return 0.25 * u * u * u;
      return 0.45 * u * u;
    }

    const vertexHandle = ctx.handle(handlesLayer, ...toPx(h, k), {
      color: "var(--hsm-svg-green)",
      r: 13,
      hitR: 24,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag vertex shift (h, k)" },
      onDrag: {
        onMove: (px, py) => {
          const nextH = clamp(Math.round(((px - ox) / sx) * 2) / 2, -4, 4);
          const nextK = clamp(Math.round(((oy - py) / sy) * 2) / 2, -4, 4);
          if (nextH !== h || nextK !== k) {
            h = nextH;
            k = nextK;
            ctx.sfx.tone(280 + (k + 4) * 30, 0.07);
            render();
          }
        },
      },
    });

    const stretchHandle = ctx.handle(handlesLayer, ...toPx(h + 2, k + a * evalBase(2)), {
      color: "var(--hsm-svg-coral)",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag vertical scale a" },
      onDrag: {
        onMove: (_px, py) => {
          const gy = (oy - py) / sy;
          const base = evalBase(2) || 1;
          const nextA = clamp(Math.round(((gy - k) / base) * 4) / 4, -2, 2);
          if (nextA !== a) {
            a = nextA;
            ctx.sfx.tone(320 + Math.abs(a) * 90, 0.07);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      curveLayer.replaceChildren();

      for (let gx = -6; gx <= 6; gx++) {
        const [px] = toPx(gx, 0);
        ctx.shape(gridLayer, "line", { x1: px, y1: 34, x2: px, y2: 366, stroke: gx === 0 ? "var(--ink)" : "var(--line)", "stroke-width": gx === 0 ? 2 : 1, opacity: gx === 0 ? 0.5 : 0.65 });
      }
      for (let gy = -5; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        ctx.shape(gridLayer, "line", { x1: 44, y1: py, x2: 596, y2: py, stroke: gy === 0 ? "var(--ink)" : "var(--line)", "stroke-width": gy === 0 ? 2 : 1, opacity: gy === 0 ? 0.5 : 0.65 });
      }

      const parentPts = [];
      for (let xx = -6; xx <= 6; xx += 0.15) {
        const yy = evalBase(xx);
        if (yy >= -5.5 && yy <= 6.2) parentPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(parentPts), fill: "none", stroke: "var(--muted)", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: 0.7 });

      const transPts = [];
      for (let xx = -6; xx <= 6; xx += 0.12) {
        const yy = a * evalBase(xx - h) + k;
        if (yy >= -5.5 && yy <= 6.2) transPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(transPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.5, "stroke-linecap": "round" });

      const [vx, vy] = toPx(h, k);
      const axPos = clamp(h + 2, -5.5, 5.5);
      const ayPos = clamp(a * evalBase(axPos - h) + k, -5.2, 5.8);
      const [sxPt, syPt] = toPx(axPos, ayPos);

      ctx.shape(curveLayer, "line", { x1: vx, y1: oy, x2: vx, y2: vy, stroke: "var(--hsm-svg-green)", "stroke-dasharray": "4 4", opacity: 0.5 });
      lab.moveHandle(vertexHandle, vx, vy);
      lab.moveHandle(stretchHandle, sxPt, syPt);

      const fnSym = family === "abs" ? "|x" : "(x";
      const fnEnd = family === "abs" ? "|" : family === "cubic" ? ")³" : ")²";
      const hTxt = h === 0 ? "" : h > 0 ? ` − ${fmt(h, 1)}` : ` + ${fmt(-h, 1)}`;
      const kTxt = k === 0 ? "" : k > 0 ? ` + ${fmt(k, 1)}` : ` − ${fmt(-k, 1)}`;
      const formulaStr = `y = ${fmt(a, 2)}·${fnSym}${hTxt}${fnEnd}${kTxt}`;

      ctx.status(`Drag V to shift (${fmt(h, 1)}, ${fmt(k, 1)}) or drag a to flip/stretch!`);
      lab.addReadout(ctx, [
        ["Formula", formulaStr],
        ["Scale / Flip (a)", fmt(a, 2), "var(--hsm-svg-coral)"],
        ["Shift (h, k)", `(${fmt(h, 1)}, ${fmt(k, 1)})`, "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "quad", label: "x² Parabola" },
          { value: "abs", label: "|x| V-Shape" },
          { value: "cubic", label: "x³ S-Curve" },
        ],
        family,
        (v) => { family = v; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("↕ Flip (a = −a)", () => { a = a === 0 ? -1 : -a; ctx.sfx.whoosh(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("↺ Reset", () => { a = 1; h = 0; k = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3. 7-12: Ellipse String, Whisper Gallery & Kepler Orbits (existing)
  function mountEllipseTwoPins(ctx) {
    const lab = H();
    const svg = ctx.svg("Ellipse two-pin string, whisper gallery, and Kepler orbit", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 320;
    const oy = 200;
    const sc = 36;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let c = 2.6;
    let a = 4.4;
    let phi = 0.85;
    let mode = "string";
    let whisperT = -1;
    let orbitPlaying = true;
    let orbitMeanAnomaly = 0.5;
    let rafId = 0;
    let lastTs = 0;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const shapeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const dynLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const animLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function getB() {
      return Math.sqrt(Math.max(0.25, a * a - c * c));
    }

    function solveKepler(M, ecc) {
      let E = M;
      for (let i = 0; i < 6; i++) {
        const f = E + ecc * Math.sin(E) - M;
        const fp = 1 + ecc * Math.cos(E);
        E -= f / Math.max(0.1, fp);
      }
      return E;
    }

    const fHandle = ctx.handle(handleLayer, ...toPx(c, 0), {
      color: "var(--hsm-svg-coral)",
      r: 12,
      hitR: 24,
      label: "F₂",
      attrs: { "aria-label": "Drag focal pin F2" },
      onDrag: {
        onMove: (px) => {
          const nextC = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.4, 3.6);
          if (nextC !== c) {
            c = nextC;
            if (a < c + 0.7) a = Math.min(4.5, Number((c + 0.7).toFixed(2)));
            ctx.sfx.tone(240 + c * 40, 0.05);
            render();
          }
        },
      },
    });

    const aHandle = ctx.handle(handleLayer, ...toPx(a, 0), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag semi-major string length a" },
      onDrag: {
        onMove: (px) => {
          const nextA = clamp(Math.round(((px - ox) / sc) * 10) / 10, Number((c + 0.7).toFixed(2)), 4.5);
          if (nextA !== a) {
            a = nextA;
            ctx.sfx.tone(280 + a * 35, 0.05);
            render();
          }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(a * Math.cos(phi), getB() * Math.sin(phi)), {
      color: "var(--hsm-svg-green)",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P around the ellipse" },
      onDrag: {
        onMove: (px, py) => {
          const b = getB();
          phi = Math.atan2((oy - py) / (b * sc), (px - ox) / (a * sc));
          if (mode === "orbit") {
            const ecc = c / a;
            orbitMeanAnomaly = phi + ecc * Math.sin(phi);
          }
          ctx.sfx.tone(300 + (Math.sin(phi) + 1) * 90, 0.04);
          render();
        },
      },
    });

    function buildSectorPath(mStart, mEnd, ecc, b) {
      const steps = 20;
      const [fx, fy] = toPx(-c, 0);
      const pts = [[fx, fy]];
      for (let i = 0; i <= steps; i++) {
        const m = mStart + ((mEnd - mStart) * i) / steps;
        const E = solveKepler(m, ecc);
        pts.push(toPx(a * Math.cos(E), b * Math.sin(E)));
      }
      return pts.map((pt, i) => (i === 0 ? "M " : "L ") + pt[0].toFixed(1) + " " + pt[1].toFixed(1)).join(" ") + " Z";
    }

    function renderWhisperPulse(px, py, f1x, f1y, f2x, f2y, d1, d2) {
      animLayer.replaceChildren();
      if (mode !== "whisper" || whisperT < 0 || whisperT > 1) return;
      const split = d1 / (d1 + d2);
      let wx, wy;
      if (whisperT <= split) {
        const u = whisperT / Math.max(0.01, split);
        wx = f1x + (px - f1x) * u;
        wy = f1y + (py - f1y) * u;
      } else {
        const u = (whisperT - split) / Math.max(0.01, 1 - split);
        wx = px + (f2x - px) * u;
        wy = py + (f2y - py) * u;
      }
      ctx.shape(animLayer, "circle", { cx: wx, cy: wy, r: 9, fill: "#f59e0b", stroke: "#ffffff", "stroke-width": 2.5 });
      ctx.shape(animLayer, "circle", { cx: wx, cy: wy, r: 16, fill: "none", stroke: "var(--hsm-svg-amber)", "stroke-width": 2, opacity: 0.65 });
    }

    function renderDynamicState() {
      dynLayer.replaceChildren();
      const b = getB();
      const ecc = c / a;
      const [f1x, f1y] = toPx(-c, 0);
      const [f2x, f2y] = toPx(c, 0);
      const activeE = mode === "orbit" ? solveKepler(orbitMeanAnomaly, ecc) : phi;
      const pxMath = a * Math.cos(activeE);
      const pyMath = b * Math.sin(activeE);
      const [px, py] = toPx(pxMath, pyMath);
      const d1 = Math.hypot(pxMath + c, pyMath);
      const d2 = Math.hypot(pxMath - c, pyMath);

      ctx.shape(dynLayer, "line", { x1: f1x, y1: f1y, x2: px, y2: py, stroke: "var(--hsm-svg-amber)", "stroke-width": mode === "orbit" ? 2.5 : 3.2, "stroke-dasharray": mode === "whisper" ? "6 4" : "" });
      ctx.shape(dynLayer, "line", { x1: px, y1: py, x2: f2x, y2: f2y, stroke: "var(--hsm-svg-violet)", "stroke-width": mode === "orbit" ? 1.8 : 3.2, "stroke-dasharray": mode === "orbit" ? "4 4" : mode === "whisper" ? "6 4" : "", opacity: mode === "orbit" ? 0.55 : 1 });

      ctx.shape(dynLayer, "text", { x: (f1x + px) / 2 - 8, y: (f1y + py) / 2 - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-amber)" }, `d₁=${fmt(d1, 2)}`);
      if (mode !== "orbit") {
        ctx.shape(dynLayer, "text", { x: (f2x + px) / 2 + 8, y: (f2y + py) / 2 - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-violet)" }, `d₂=${fmt(d2, 2)}`);
      }

      if (mode === "whisper") {
        const nx = pxMath / (a * a);
        const ny = pyMath / (b * b);
        const nLen = Math.hypot(nx, ny) || 1;
        const tx = -ny / nLen;
        const ty = nx / nLen;
        ctx.shape(dynLayer, "line", { x1: px - tx * 46, y1: py + ty * 46, x2: px + tx * 46, y2: py - ty * 46, stroke: "var(--hsm-svg-green)", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
        ctx.shape(dynLayer, "line", { x1: px, y1: py, x2: px - (nx / nLen) * 32, y2: py + (ny / nLen) * 32, stroke: "var(--hsm-svg-green)", "stroke-width": 2, opacity: 0.75 });
      }

      renderWhisperPulse(px, py, f1x, f1y, f2x, f2y, d1, d2);
      lab.moveHandle(pHandle, px, py);
      return { d1, d2 };
    }

    function render() {
      bgLayer.replaceChildren();
      shapeLayer.replaceChildren();
      animLayer.replaceChildren();

      const b = getB();
      const ecc = c / a;

      ctx.shape(bgLayer, "line", { x1: 60, y1: oy, x2: 580, y2: oy, stroke: "var(--line)" });
      ctx.shape(bgLayer, "line", { x1: ox, y1: 28, x2: ox, y2: 372, stroke: "var(--line)" });

      ctx.shape(shapeLayer, "ellipse", { cx: ox, cy: oy, rx: a * sc, ry: b * sc, fill: mode === "orbit" ? "var(--hsm-svg-orbit-fill)" : "var(--hsm-svg-green)", "fill-opacity": 0.06, stroke: mode === "orbit" ? "var(--hsm-svg-sky)" : "var(--hsm-svg-green)", "stroke-width": 4 });

      const [f1x, f1y] = toPx(-c, 0);
      const [f2x, f2y] = toPx(c, 0);

      if (mode === "orbit") {
        ctx.shape(shapeLayer, "path", { d: buildSectorPath(-0.32, 0.32, ecc, b), fill: "var(--hsm-svg-sector-far)", "fill-opacity": 0.28, stroke: "var(--hsm-svg-amber)", "stroke-width": 1.6 });
        ctx.shape(shapeLayer, "path", { d: buildSectorPath(Math.PI - 0.32, Math.PI + 0.32, ecc, b), fill: "var(--hsm-svg-sector-near)", "fill-opacity": 0.24, stroke: "var(--hsm-svg-violet)", "stroke-width": 1.6 });
        ctx.shape(shapeLayer, "text", { x: ox + a * sc * 0.45, y: oy - 14, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-amber)" }, "Slow (far)");
        ctx.shape(shapeLayer, "text", { x: ox - a * sc * 0.72, y: oy - 22, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-violet)" }, "Fast (near)");
      }

      ctx.shape(shapeLayer, "circle", { cx: f1x, cy: f1y, r: mode === "orbit" ? 13 : 7, fill: mode === "orbit" ? "#f59e0b" : "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2.2 });
      ctx.shape(shapeLayer, "text", { x: f1x, y: f1y + (mode === "orbit" ? 26 : 22), "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, mode === "orbit" ? "☀️ Sun (F₁)" : mode === "whisper" ? "📣 F₁" : "F₁");
      if (mode === "whisper") {
        ctx.shape(shapeLayer, "text", { x: f2x, y: f2y + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-sky)" }, "👂 F₂");
      }

      lab.moveHandle(fHandle, f2x, f2y);
      lab.moveHandle(aHandle, ...toPx(a, 0));
      const { d1, d2 } = renderDynamicState();

      const sectorArea = 0.32 * a * b;
      if (mode === "string") ctx.status(`Taut string: d₁ + d₂ = ${fmt(d1, 2)} + ${fmt(d2, 2)} = ${fmt(d1 + d2, 2)} = 2a`);
      else if (mode === "whisper") ctx.status("Whisper from F₁ bounces off the curved wall straight into F₂!");
      else ctx.status(`Kepler's 2nd Law: Both swept wedges cover equal area ${fmt(sectorArea, 2)}!`);

      lab.addReadout(ctx, [
        ["String d₁ + d₂", `${fmt(d1 + d2, 2)} (= 2a)`, "var(--hsm-svg-green)"],
        ["Semi-axes (a, b)", `a = ${fmt(a, 2)}, b = ${fmt(b, 2)}`, "var(--hsm-svg-sky)"],
        ["Focus c & Ecc.", `c = ${fmt(c, 2)}, e = ${fmt(ecc, 2)}`, "var(--hsm-svg-coral)"],
        ...(mode === "orbit"
          ? [["Equal Sectors", `Area₁ = Area₂ = ${fmt(sectorArea, 2)}`, "var(--hsm-svg-violet)"]]
          : [["Pin Sum 2a", fmt(2 * a, 2)]]),
      ]);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (mode === "orbit" && orbitPlaying) {
        orbitMeanAnomaly = (orbitMeanAnomaly + dt * 1.15) % (Math.PI * 2);
        renderDynamicState();
      } else if (mode === "whisper" && whisperT >= 0) {
        whisperT += dt * 0.85;
        if (whisperT >= 1) {
          whisperT = -1;
          ctx.sfx.chime();
        }
        const b = getB();
        const [f1x, f1y] = toPx(-c, 0);
        const [f2x, f2y] = toPx(c, 0);
        const pxMath = a * Math.cos(phi);
        const pyMath = b * Math.sin(phi);
        const [px, py] = toPx(pxMath, pyMath);
        renderWhisperPulse(px, py, f1x, f1y, f2x, f2y, Math.hypot(pxMath + c, pyMath), Math.hypot(pxMath - c, pyMath));
      }
      if ((mode === "orbit" && orbitPlaying) || (mode === "whisper" && whisperT >= 0)) rafId = requestAnimationFrame(tick);
      else { rafId = 0; lastTs = 0; }
    }

    function ensureLoop() {
      if (!rafId && ((mode === "orbit" && orbitPlaying) || (mode === "whisper" && whisperT >= 0))) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    ctx.onCleanup(() => { if (rafId) cancelAnimationFrame(rafId); rafId = 0; });

    const whisperBtn = ctx.btn("📣 Send Whisper", () => {
      mode = "whisper";
      modeChips.setValue("whisper");
      whisperT = 0;
      ctx.sfx.pop();
      ensureLoop();
      render();
    }, { className: "hsm-btn-amber" });

    const orbitBtn = ctx.btn("⏸ Pause Orbit", () => {
      orbitPlaying = !orbitPlaying;
      orbitBtn.textContent = orbitPlaying ? "⏸ Pause Orbit" : "▶ Play Orbit";
      ctx.sfx.pop();
      ensureLoop();
    }, { className: "hsm-btn-sky" });

    const modeChips = ctx.chipGroup(
      [
        { value: "string", label: "🧵 Two-Pin String" },
        { value: "whisper", label: "🗣️ Whisper Gallery" },
        { value: "orbit", label: "🪐 Kepler Orbit" },
      ],
      mode,
      (v) => {
        mode = v;
        whisperT = v === "whisper" ? 0 : -1;
        orbitBtn.hidden = v !== "orbit";
        whisperBtn.hidden = v === "orbit";
        ensureLoop();
        render();
      },
    );

    orbitBtn.hidden = true;
    lab.ctrlRow(ctx, [modeChips]);
    lab.ctrlRow(ctx, [
      whisperBtn,
      orbitBtn,
      ctx.btn("⭕ Circle (c≈0)", () => { c = 0.4; a = 3.5; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 4. 7-12: Log Scales: Decibels, Richter Quakes & pH Chemistry (existing)
  function mountLogScalesWorld(ctx) {
    const lab = H();
    const svg = ctx.svg("Logarithmic scales bench for decibels, Richter earthquakes, and pH chemistry", "0 0 640 400");
    ctx.stage.append(svg);

    let bench = "db";
    let exp10 = 2;
    let animPhase = 0;
    let rafId = 0;
    let lastTs = 0;

    const instLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const animLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const compLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const trackLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 78;
    const trackX1 = 562;
    const trackY = 318;
    const expToX = (k) => trackX0 + (k / 6) * (trackX1 - trackX0);

    const intensityHandle = ctx.handle(handleLayer, expToX(exp10), trackY, {
      color: "var(--hsm-svg-amber)",
      r: 14,
      hitR: 24,
      label: "10ˣ",
      pulse: true,
      attrs: { "aria-label": "Drag intensity across powers of 10" },
      onDrag: {
        onMove: (px) => {
          const nextK = clamp(Math.round((((px - trackX0) / (trackX1 - trackX0)) * 6) * 5) / 5, 0, 6);
          if (nextK !== exp10) {
            exp10 = nextK;
            ctx.sfx.tone(200 + exp10 * 65, 0.05);
            render();
          }
        },
      },
    });

    function formatMult(k) {
      const val = Math.pow(10, k);
      if (val < 10) return `${Number(val.toFixed(1))}×`;
      return `${Math.round(val).toLocaleString("en-US")}×`;
    }

    function phLiquidColor(ph) {
      if (ph >= 6.5) return "#0f6e56";
      if (ph >= 5.2) return "#16a34a";
      if (ph >= 4.0) return "#84cc16";
      if (ph >= 2.8) return "#f59e0b";
      if (ph >= 1.8) return "#ea580c";
      return "#dc2626";
    }

    function phTextColor(ph) {
      if (ph >= 6.5) return "var(--hsm-svg-green)";
      if (ph >= 4.5) return "var(--hsm-svg-green-strong)";
      if (ph >= 2.8) return "var(--hsm-svg-amber)";
      return "var(--hsm-svg-crimson)";
    }

    function benchMeta() {
      const mult = Math.pow(10, exp10);
      if (bench === "db") {
        const db = 10 * exp10;
        const labels = ["Threshold", "Leaves", "Whisper", "Library", "Rain", "Office", "Speech"];
        return { title: "Sound Loudness (Decibels)", logName: "Loudness", logVal: `${fmt(db, 0)} dB`, stepTxt: "+10 dB per 10×", cue: labels[clamp(Math.round(exp10), 0, 6)], multStr: formatMult(exp10), formatStep: (i) => `${i * 10} dB`, mult };
      }
      if (bench === "richter") {
        const mag = 1 + exp10;
        const labels = ["Micro", "Tiny", "Light", "Moderate", "Strong", "Major", "Great"];
        return { title: "Seismic Wave (Richter)", logName: "Magnitude", logVal: `M ${fmt(mag, 1)}`, stepTxt: "+1.0 M per 10×", cue: labels[clamp(Math.round(exp10), 0, 6)], multStr: formatMult(exp10), formatStep: (i) => `M ${1 + i}`, mult };
      }
      const ph = 7 - exp10;
      const labels = ["Pure Water", "Milk", "Coffee", "Tomato", "Orange", "Lemon", "Stomach"];
      return { title: "Acidity [H⁺] (pH Scale)", logName: "pH Level", logVal: `pH ${fmt(ph, 1)}`, stepTxt: "−1.0 pH per 10×", cue: labels[clamp(Math.round(exp10), 0, 6)], multStr: formatMult(exp10), formatStep: (i) => `pH ${7 - i}`, mult, ph };
    }

    function renderAnim() {
      animLayer.replaceChildren();
      if (bench === "db") {
        const arcs = 1 + Math.round(exp10);
        for (let i = 0; i < arcs; i++) {
          const pulse = (animPhase * 1.6 + i * 0.25) % 1;
          const r = 24 + i * 20 + pulse * 14;
          const xArc = 110 + r * 0.85;
          if (xArc > 286) continue;
          ctx.shape(animLayer, "path", {
            d: `M ${112 + r * 0.45} ${141 - r * 0.58} Q ${128 + r * 0.72} 141 ${112 + r * 0.45} ${141 + r * 0.58}`,
            fill: "none",
            stroke: exp10 >= 4.5 ? "var(--hsm-svg-coral)" : "var(--hsm-svg-green)",
            "stroke-width": 2 + exp10 * 0.45,
            "stroke-linecap": "round",
            opacity: clamp(1 - pulse * 0.55, 0.25, 0.95),
          });
        }
      } else if (bench === "richter") {
        const amp = 4 + (exp10 / 6) * 50;
        const pts = [];
        for (let i = 0; i <= 64; i++) {
          const u = i / 64;
          const xx = 50 + u * 224;
          const env = Math.sin(u * Math.PI);
          const yy = 131 + Math.sin(u * 26 - animPhase * 8) * amp * env;
          pts.push([xx, clamp(yy, 76, 186)]);
        }
        ctx.shape(animLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: exp10 >= 4.5 ? "var(--hsm-svg-crimson)" : "var(--hsm-svg-amber)", "stroke-width": 3, "stroke-linecap": "round" });
      } else {
        const bubbleCount = 2 + Math.round(exp10);
        for (let i = 0; i < bubbleCount; i++) {
          const bx = 128 + ((i * 29) % 72);
          const by = 186 - ((animPhase * 45 + i * 19) % 74);
          ctx.shape(animLayer, "circle", { cx: bx, cy: by, r: 4, fill: "#ffffff", opacity: 0.72 });
        }
      }
    }

    function render() {
      instLayer.replaceChildren();
      compLayer.replaceChildren();
      trackLayer.replaceChildren();

      const info = benchMeta();

      ctx.shape(instLayer, "rect", { x: 24, y: 24, width: 280, height: 222, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(instLayer, "text", { x: 164, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, info.title);

      if (bench === "db") {
        ctx.shape(instLayer, "polygon", { points: "54,126 78,126 106,98 106,184 78,156 54,156", fill: "var(--hsm-svg-sky)", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(instLayer, "text", { x: 164, y: 226, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--hsm-svg-sky)" }, `${info.logVal} · ${info.cue}`);
      } else if (bench === "richter") {
        ctx.shape(instLayer, "rect", { x: 42, y: 68, width: 244, height: 126, rx: 12, fill: "var(--surface-low)", stroke: "var(--line-strong)" });
        ctx.shape(instLayer, "line", { x1: 48, y1: 131, x2: 280, y2: 131, stroke: "var(--line)", "stroke-dasharray": "4 4" });
        ctx.shape(instLayer, "text", { x: 164, y: 226, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--hsm-svg-amber)" }, `${info.logVal} · ${info.cue}`);
      } else {
        const liqColor = phLiquidColor(info.ph);
        const lblColor = phTextColor(info.ph);
        ctx.shape(instLayer, "rect", { x: 112, y: 102, width: 104, height: 92, rx: 10, fill: liqColor, "fill-opacity": 0.78 });
        ctx.shape(instLayer, "path", { d: "M 104 68 L 112 76 L 112 194 Q 112 202 120 202 L 208 202 Q 216 202 216 194 L 216 76 L 224 68", fill: "none", stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round" });
        ctx.shape(instLayer, "text", { x: 164, y: 228, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: lblColor }, `${info.logVal} · ${info.cue}`);
      }

      renderAnim();

      ctx.shape(compLayer, "rect", { x: 318, y: 24, width: 298, height: 222, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(compLayer, "text", { x: 467, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, "Log Steps vs. Multipliers (schematic)");

      for (let i = 0; i <= 6; i++) {
        const yRow = 216 - i * 24;
        const active = Math.abs(exp10 - i) < 0.35;
        ctx.shape(compLayer, "rect", { x: 334, y: yRow - 14, width: 266, height: 20, rx: 7, fill: active ? "var(--hsm-amber)" : "transparent", stroke: active ? "var(--hsm-svg-amber)" : "none" });
        ctx.shape(compLayer, "text", { x: 344, y: yRow, "font-size": 11.5, "font-weight": active ? 900 : 700, fill: active ? "var(--hsm-amber-ink)" : "var(--hsm-svg-green)" }, info.formatStep(i));
        const barW = 14 + Math.pow(i / 6, 2.2) * 86;
        ctx.shape(compLayer, "rect", { x: 418, y: yRow - 10, width: barW, height: 11, rx: 5, fill: active ? "var(--hsm-svg-amber)" : "var(--hsm-svg-sky)", opacity: active ? 1 : 0.45 });
        ctx.shape(compLayer, "text", { x: 594, y: yRow, "text-anchor": "end", "font-size": 11, "font-weight": active ? 900 : 600, fill: active ? "var(--hsm-amber-ink)" : "var(--ink)" }, `${Math.pow(10, i).toLocaleString("en-US")}×`);
      }

      ctx.shape(trackLayer, "rect", { x: 24, y: 264, width: 592, height: 112, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(trackLayer, "text", { x: 320, y: 288, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Drag across powers of 10 (${info.stepTxt})`);
      ctx.shape(trackLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(trackLayer, "line", { x1: trackX0, y1: trackY, x2: expToX(exp10), y2: trackY, stroke: "var(--hsm-svg-amber)", "stroke-width": 6, "stroke-linecap": "round" });

      const tickLabels = ["1×", "10×", "100×", "10³×", "10⁴×", "10⁵×", "10⁶×"];
      for (let i = 0; i <= 6; i++) {
        const tx = expToX(i);
        ctx.shape(trackLayer, "line", { x1: tx, y1: trackY - 10, x2: tx, y2: trackY + 10, stroke: "var(--ink)", "stroke-width": 2, opacity: 0.55 });
        ctx.shape(trackLayer, "text", { x: tx, y: trackY + 34, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: Math.abs(exp10 - i) < 0.25 ? "var(--hsm-svg-amber)" : "var(--ink)" }, tickLabels[i]);
      }

      lab.moveHandle(intensityHandle, expToX(exp10), trackY);

      ctx.status(`${info.multStr} linear intensity  →  ${info.logVal} (${info.stepTxt})`);
      lab.addReadout(ctx, [
        ["Linear Intensity", info.multStr, "var(--hsm-svg-amber)"],
        [info.logName, `${info.logVal} (${info.cue})`, "var(--hsm-svg-green)"],
        ["Log Step Rule", info.stepTxt, "var(--hsm-svg-sky)"],
        ["Exponent log₁₀", fmt(exp10, 1)],
      ]);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      animPhase = (animPhase + dt * 0.8) % 100;
      renderAnim();
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => { if (rafId) cancelAnimationFrame(rafId); rafId = 0; });

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "db", label: "🔊 Decibels" },
          { value: "richter", label: "🌋 Richter" },
          { value: "ph", label: "🧪 pH Acid" },
        ],
        bench,
        (v) => { bench = v; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("1×", () => { exp10 = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("10×", () => { exp10 = 1; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("100×", () => { exp10 = 2; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("1000×", () => { exp10 = 3; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("10⁵×", () => { exp10 = 5; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("10⁶×", () => { exp10 = 6; ctx.sfx.pop(); render(); }, { className: "hsm-btn-violet" }),
    ]);

    render();
  }

  // 5. 7-12: Pythagorean Square Shears (area-preserving shear proof a² + b² = c²)
  function mountPythagoreanShears(ctx) {
    const lab = H();
    const svg = ctx.svg("Pythagorean right triangle with area-preserving sheared squares", "0 0 640 400");
    ctx.stage.append(svg);

    let legA = 3.0;
    let legB = 4.0;
    let shear = 0.0; // 0..1 flows a^2 + b^2 into c^2

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 280;
    const oy = 252;
    const sc = 26;

    const aHandle = ctx.handle(handleLayer, ox - legA * sc, oy, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag leg a length" },
      onDrag: {
        onMove: (px) => {
          const na = clamp(Math.round(((ox - px) / sc) * 4) / 4, 1.5, 4.5);
          if (na !== legA) { legA = na; ctx.sfx.tone(240 + legA * 30, 0.05); render(); }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, ox, oy - legB * sc, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "b",
      attrs: { "aria-label": "Drag leg b length" },
      onDrag: {
        onMove: (_px, py) => {
          const nb = clamp(Math.round(((oy - py) / sc) * 4) / 4, 1.5, 4.5);
          if (nb !== legB) { legB = nb; ctx.sfx.tone(260 + legB * 30, 0.05); render(); }
        },
      },
    });

    const sHandle = ctx.handle(handleLayer, 140 + shear * 360, 356, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "S",
      pulse: true,
      attrs: { "aria-label": "Slide shear progress from legs to hypotenuse" },
      onDrag: {
        onMove: (px) => {
          shear = clamp((px - 140) / 360, 0, 1);
          ctx.sfx.tone(220 + shear * 180, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const A = { x: ox - legA * sc, y: oy };
      const B = { x: ox, y: oy };
      const Cpt = { x: ox, y: oy - legB * sc };

      // Right triangle
      ctx.shape(layer, "polygon", { points: `${A.x},${A.y} ${B.x},${B.y} ${Cpt.x},${Cpt.y}`, fill: "var(--surface-lowest)", stroke: "var(--ink)", "stroke-width": 2.5 });
      ctx.shape(layer, "rect", { x: B.x - 12, y: B.y - 12, width: 12, height: 12, fill: "none", stroke: "var(--ink)", "stroke-width": 1.6 });

      const sa = legA * sc;
      const sb = legB * sc;
      const hyp = Math.hypot(legA, legB);
      const ux = (Cpt.x - A.x) / (hyp * sc);
      const uy = (Cpt.y - A.y) / (hyp * sc);
      // Outward normal pointing down-right
      const nx = -uy;
      const ny = ux;
      const cSq = hyp * sc;
      const C1 = { x: A.x + nx * cSq, y: A.y + ny * cSq };
      const C2 = { x: Cpt.x + nx * cSq, y: Cpt.y + ny * cSq };

      // Hypotenuse square target outline
      ctx.shape(layer, "polygon", {
        points: `${A.x},${A.y} ${Cpt.x},${Cpt.y} ${C2.x},${C2.y} ${C1.x},${C1.y}`,
        fill: "var(--hsm-amber)",
        "fill-opacity": 0.25 + shear * 0.4,
        stroke: "var(--hsm-svg-amber)",
        "stroke-width": 2.2,
        "stroke-dasharray": shear < 0.99 ? "5 4" : null,
      });

      // Leg a square (shears horizontally by shear * legB * sc then maps cleanly onto area display)
      const shiftA = shear * sa * 0.35;
      ctx.shape(layer, "polygon", {
        points: `${A.x},${A.y} ${B.x},${B.y} ${B.x + shiftA},${B.y + sa} ${A.x + shiftA},${A.y + sa}`,
        fill: "var(--hsm-svg-sky)",
        "fill-opacity": 0.34,
        stroke: "var(--hsm-svg-sky)",
        "stroke-width": 2.2,
      });
      ctx.shape(layer, "text", { x: (A.x + B.x) * 0.5 + shiftA * 0.5, y: oy + sa * 0.5 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--ink)" }, `a²=${fmt(legA * legA, 1)}`);

      // Leg b square
      const shiftB = shear * sb * 0.35;
      ctx.shape(layer, "polygon", {
        points: `${B.x},${B.y} ${Cpt.x},${Cpt.y} ${Cpt.x + sb},${Cpt.y - shiftB} ${B.x + sb},${B.y - shiftB}`,
        fill: "var(--hsm-svg-green)",
        "fill-opacity": 0.34,
        stroke: "var(--hsm-svg-green)",
        "stroke-width": 2.2,
      });
      ctx.shape(layer, "text", { x: ox + sb * 0.5, y: (B.y + Cpt.y) * 0.5 - shiftB * 0.5 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--ink)" }, `b²=${fmt(legB * legB, 1)}`);

      C.callout(ctx, layer, (A.x + C2.x) * 0.5, (A.y + C2.y) * 0.5, `c² = ${fmt(hyp * hyp, 1)}`, { fontSize: 12.5, stroke: "var(--hsm-svg-amber)" });

      // Right-hand area balance bar
      ctx.shape(layer, "rect", { x: 468, y: 42, width: 148, height: 248, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(layer, "text", { x: 542, y: 68, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, "Area Balance");
      const maxA = 42;
      const hA = clamp((legA * legA / maxA) * 140, 8, 140);
      const hB = clamp((legB * legB / maxA) * 140, 8, 140);
      const hC = clamp(((hyp * hyp) / maxA) * 140, 8, 140);
      ctx.shape(layer, "rect", { x: 492, y: 248 - hA - hB, width: 38, height: hB, rx: 4, fill: "var(--hsm-svg-green)" });
      ctx.shape(layer, "rect", { x: 492, y: 248 - hA, width: 38, height: hA, rx: 4, fill: "var(--hsm-svg-sky)" });
      ctx.shape(layer, "rect", { x: 552, y: 248 - hC, width: 38, height: hC, rx: 4, fill: "var(--hsm-svg-amber)" });
      ctx.shape(layer, "text", { x: 511, y: 270, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, "a²+b²");
      ctx.shape(layer, "text", { x: 571, y: 270, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, "c²");

      // Bottom shear slider track
      ctx.shape(layer, "line", { x1: 140, y1: 356, x2: 500, y2: 356, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 140, y1: 356, x2: 140 + shear * 360, y2: 356, stroke: "var(--hsm-svg-amber)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 384, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, "Slide Shear S: Area stays identical even as rectangles tilt!");

      lab.moveHandle(aHandle, A.x, A.y);
      lab.moveHandle(bHandle, Cpt.x, Cpt.y);
      lab.moveHandle(sHandle, 140 + shear * 360, 356);

      ctx.status(`a² + b² = ${fmt(legA * legA, 1)} + ${fmt(legB * legB, 1)} = ${fmt(hyp * hyp, 1)} = c²`);
      lab.addReadout(ctx, [
        ["Legs (a, b)", `${fmt(legA, 2)}, ${fmt(legB, 2)}`],
        ["Hypotenuse c", fmt(hyp, 2), "var(--hsm-svg-amber)"],
        ["a² + b² = c²", `${fmt(legA * legA + legB * legB, 2)} = ${fmt(hyp * hyp, 2)}`, "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("3-4-5 Classic", () => { legA = 3; legB = 4; shear = 0; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("Isosceles 3-3", () => { legA = 3; legB = 3; shear = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("▶ Shear Demo", () => { shear = shear < 0.5 ? 1 : 0; ctx.sfx.whoosh(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 6. 7-12: Quadratic Parabola Bounce (StemEngines.graph)
  function mountQuadraticBounce(ctx) {
    G.create(ctx, {
      ariaLabel: "Quadratic parabola bounce explorer",
      domain: [-5, 5],
      range: [-2, 6],
      axesOpts: { xLabel: "x", yLabel: "y" },
      params: { a: -0.5 },
      handles: [
        { id: "v", x: 0, y: 4.5, label: "V", color: "var(--hsm-svg-green)", pulse: true, ariaLabel: "Drag parabola peak vertex V" },
        { id: "p", x: 2, y: 2.5, label: "P", color: "var(--hsm-svg-amber)", ariaLabel: "Drag point P to widen or tighten arc" },
      ],
      fns: (st) => {
        const vx = st.handles.v.x;
        const vy = st.handles.v.y;
        const dx = st.handles.p.x - vx;
        const a = Math.abs(dx) > 0.35 ? clamp((st.handles.p.y - vy) / (dx * dx), -2.5, 2.5) : st.params.a;
        st.params.a = Math.abs(a) < 0.12 ? (a >= 0 ? 0.12 : -0.12) : a;
        return [
          {
            fn: (x) => st.params.a * (x - vx) * (x - vx) + vy,
            color: "var(--hsm-svg-green)",
          },
        ];
      },
      markers: (st) => {
        const vx = st.handles.v.x;
        const vy = st.handles.v.y;
        const a = st.params.a;
        const out = [{ x: vx, y: vy, color: "var(--hsm-svg-green)", label: `V(${fmt(vx, 1)}, ${fmt(vy, 1)})` }];
        const disc = -vy / a;
        if (disc > 0.01) {
          const r = Math.sqrt(disc);
          out.push({ x: vx - r, y: 0, color: "var(--hsm-svg-coral)", label: `r₁=${fmt(vx - r, 2)}` });
          out.push({ x: vx + r, y: 0, color: "var(--hsm-svg-coral)", label: `r₂=${fmt(vx + r, 2)}` });
        }
        return out;
      },
      controls: [
        {
          type: "button",
          label: "🏀 High Bounce",
          opts: { className: "hsm-btn-mint" },
          onClick: (st) => { st.handles.v = { x: 0, y: 5 }; st.handles.p = { x: 2, y: 3 }; st.params.a = -0.5; },
        },
        {
          type: "button",
          label: "🥣 Valley Cup",
          opts: { className: "hsm-btn-sky" },
          onClick: (st) => { st.handles.v = { x: 0, y: -1 }; st.handles.p = { x: 2, y: 1 }; st.params.a = 0.5; },
        },
      ],
      onEval: (st) => {
        const vx = st.handles.v.x;
        const vy = st.handles.v.y;
        const a = st.params.a;
        const disc = -vy / a;
        const roots = disc > 0.01 ? 2 : Math.abs(disc) <= 0.01 ? 1 : 0;
        return {
          status: `Vertex V(${fmt(vx, 2)}, ${fmt(vy, 2)}) · Curvature a = ${fmt(a, 2)} · ${roots} x-intercept(s)`,
          readout: [
            ["Vertex Form", `y = ${fmt(a, 2)}(x − ${fmt(vx, 1)})² + ${fmt(vy, 1)}`],
            ["Curvature (a)", fmt(a, 2), "var(--hsm-svg-amber)"],
            ["Ground Hits", String(roots), "var(--hsm-svg-coral)"],
          ],
        };
      },
    });
  }

  // 7. 7-12: Exponential Lily-Pond Doubling (StemEngines.graph)
  function mountExponentialLilyPonds(ctx) {
    G.create(ctx, {
      ariaLabel: "Exponential lily-pond growth vs linear growth",
      domain: [0, 8],
      range: [0, 68],
      axesOpts: { xLabel: "Days t", yLabel: "Pads" },
      params: { rate: 2 },
      handles: [
        {
          id: "day",
          x: 4,
          y: 16,
          lockY: true,
          step: 0.5,
          label: "t",
          color: "var(--hsm-svg-green)",
          pulse: true,
          snapY: (x, st) => clamp(Math.pow(st.params.rate, x), 0, 64),
        },
      ],
      fns: (st) => [
        { fn: (x) => Math.pow(st.params.rate, x), color: "var(--hsm-svg-green)" },
        { fn: (x) => 1 + 4 * x, color: "var(--hsm-svg-sky)", dash: "6 4" },
      ],
      controls: [
        {
          type: "chips",
          value: "2",
          options: [
            { value: "1.5", label: "×1.5 / day" },
            { value: "2", label: "×2 Double" },
            { value: "2.5", label: "×2.5 Fast" },
          ],
          onChange: (val, st) => { st.params.rate = Number(val); },
        },
      ],
      onEval: (st) => {
        const t = st.handles.day.x;
        const expVal = Math.pow(st.params.rate, t);
        const linVal = 1 + 4 * t;
        return {
          status: `Day ${fmt(t, 1)}: Pond has ${fmt(expVal, 1)} lily pads vs ${fmt(linVal, 1)} linear!`,
          readout: [
            ["Growth Base r", `${fmt(st.params.rate, 1)}× per day`],
            ["Exponential rᵗ", fmt(expVal, 1), "var(--hsm-svg-green)"],
            ["Linear 1 + 4t", fmt(linVal, 1), "var(--hsm-svg-sky)"],
          ],
        };
      },
    });
  }

  // 8. 7-12: Proportion Triangles & Shadows
  function mountProportionTriangles(ctx) {
    const lab = H();
    const svg = ctx.svg("Similar right triangles for tall tree and walker shadows", "0 0 640 400");
    ctx.stage.append(svg);

    let treeH = 6.0;
    let personH = 2.0;
    let sunRatio = 1.4; // shadow / height

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const baseY = 310;
    const sc = 26;
    const treeX = 110;
    const personX = 410;

    const treeHandle = ctx.handle(handleLayer, treeX, baseY - treeH * sc, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "H",
      pulse: true,
      attrs: { "aria-label": "Drag tall tree height H" },
      onDrag: {
        onMove: (_px, py) => {
          const nh = clamp(Math.round(((baseY - py) / sc) * 4) / 4, 2.5, 8.5);
          if (nh !== treeH) { treeH = nh; ctx.sfx.tone(240 + treeH * 30, 0.05); render(); }
        },
      },
    });

    const sunHandle = ctx.handle(handleLayer, treeX + treeH * sunRatio * sc, baseY, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "S",
      attrs: { "aria-label": "Drag tree shadow tip S" },
      onDrag: {
        onMove: (px) => {
          const sLen = clamp((px - treeX) / sc, 2.5, 11.5);
          sunRatio = clamp(sLen / treeH, 0.6, 2.4);
          ctx.sfx.tone(280 + sunRatio * 80, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const treeS = treeH * sunRatio;
      const personS = personH * sunRatio;

      ctx.shape(layer, "rect", { x: 28, y: baseY, width: 584, height: 54, rx: 14, fill: "var(--hsm-mint)", opacity: 0.48 });

      // Big triangle
      const txTop = baseY - treeH * sc;
      const txTip = clamp(treeX + treeS * sc, treeX + 30, 390);
      ctx.shape(layer, "polygon", { points: `${treeX},${baseY} ${treeX},${txTop} ${txTip},${baseY}`, fill: "var(--hsm-svg-green)", "fill-opacity": 0.16, stroke: "var(--hsm-svg-green)", "stroke-width": 3 });
      ctx.shape(layer, "line", { x1: treeX, y1: baseY, x2: treeX, y2: txTop, stroke: "var(--hsm-svg-green)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: treeX - 18, y: (baseY + txTop) * 0.5, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-green)" }, `H=${fmt(treeH, 1)}`);
      ctx.shape(layer, "text", { x: (treeX + txTip) * 0.5, y: baseY + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-amber)" }, `S=${fmt(treeS, 1)}`);

      // Small triangle
      const pxTop = baseY - personH * sc;
      const pxTip = clamp(personX + personS * sc, personX + 20, 604);
      ctx.shape(layer, "polygon", { points: `${personX},${baseY} ${personX},${pxTop} ${pxTip},${baseY}`, fill: "var(--hsm-svg-sky)", "fill-opacity": 0.18, stroke: "var(--hsm-svg-sky)", "stroke-width": 3 });
      ctx.shape(layer, "line", { x1: personX, y1: baseY, x2: personX, y2: pxTop, stroke: "var(--hsm-svg-sky)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: personX - 14, y: (baseY + pxTop) * 0.5, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-sky)" }, `h=${fmt(personH, 1)}`);
      ctx.shape(layer, "text", { x: (personX + pxTip) * 0.5, y: baseY + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-amber)" }, `s=${fmt(personS, 1)}`);

      lab.moveHandle(treeHandle, treeX, txTop);
      lab.moveHandle(sunHandle, txTip, baseY);

      ctx.status(`Similar triangles keep H/S = ${fmt(safeDiv(treeH, treeS), 2)} = h/s!`);
      lab.addReadout(ctx, [
        ["Tree (H, S)", `${fmt(treeH, 1)} m, ${fmt(treeS, 1)} m`, "var(--hsm-svg-green)"],
        ["Walker (h, s)", `${fmt(personH, 1)} m, ${fmt(personS, 1)} m`, "var(--hsm-svg-sky)"],
        ["Ratio H/S = h/s", fmt(safeDiv(treeH, treeS), 3), "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("🌞 Noon (short)", () => { sunRatio = 0.8; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("🌇 Sunset (long)", () => { sunRatio = 1.8; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
    ]);

    render();
  }

  // 9. 7-12: Coordinate Distance & Midpoint
  function mountCoordinateDistance(ctx) {
    const lab = H();
    const svg = ctx.svg("Coordinate distance, midpoint, and right-triangle legs", "0 0 640 400");
    ctx.stage.append(svg);

    let A = { x: -3, y: -2 };
    let B = { x: 3, y: 2 };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const oy = 200;
    const sc = 36;
    const toPx = (p) => [ox + p.x * sc, oy - p.y * sc];

    const hA = ctx.handle(handleLayer, ...toPx(A), {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "A",
      attrs: { "aria-label": "Drag point A" },
      onDrag: {
        onMove: (px, py) => {
          A = { x: clamp(Math.round(((px - ox) / sc) * 2) / 2, -6, 6), y: clamp(Math.round(((oy - py) / sc) * 2) / 2, -4.5, 4.5) };
          ctx.sfx.tone(240 + (A.x + 6) * 20, 0.04);
          render();
        },
      },
    });

    const hB = ctx.handle(handleLayer, ...toPx(B), {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "B",
      pulse: true,
      attrs: { "aria-label": "Drag point B" },
      onDrag: {
        onMove: (px, py) => {
          B = { x: clamp(Math.round(((px - ox) / sc) * 2) / 2, -6, 6), y: clamp(Math.round(((oy - py) / sc) * 2) / 2, -4.5, 4.5) };
          ctx.sfx.tone(280 + (B.y + 5) * 22, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      for (let gx = -6; gx <= 6; gx++) {
        const [px] = toPx({ x: gx, y: 0 });
        ctx.shape(layer, "line", { x1: px, y1: 28, x2: px, y2: 372, stroke: gx === 0 ? "var(--ink)" : "var(--line)", opacity: gx === 0 ? 0.55 : 0.65 });
      }
      for (let gy = -4; gy <= 4; gy++) {
        const [, py] = toPx({ x: 0, y: gy });
        ctx.shape(layer, "line", { x1: 64, y1: py, x2: 576, y2: py, stroke: gy === 0 ? "var(--ink)" : "var(--line)", opacity: gy === 0 ? 0.55 : 0.65 });
      }

      const [ax, ay] = toPx(A);
      const [bx, by] = toPx(B);
      const [cx, cy] = toPx({ x: B.x, y: A.y });
      const mid = { x: (A.x + B.x) * 0.5, y: (A.y + B.y) * 0.5 };
      const [mx, my] = toPx(mid);

      ctx.shape(layer, "line", { x1: ax, y1: ay, x2: cx, y2: cy, stroke: "var(--hsm-svg-sky)", "stroke-width": 3, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "line", { x1: cx, y1: cy, x2: bx, y2: by, stroke: "var(--hsm-svg-violet)", "stroke-width": 3, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: "var(--hsm-svg-green)", "stroke-width": 4.2 });
      ctx.shape(layer, "circle", { cx: mx, cy: my, r: 6.5, fill: "var(--hsm-svg-amber)", stroke: "#ffffff", "stroke-width": 2 });

      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const dist = Math.hypot(dx, dy);

      C.callout(ctx, layer, mx, my - 22, `M(${fmt(mid.x, 1)}, ${fmt(mid.y, 1)}) · d=${fmt(dist, 2)}`, { fontSize: 11.5 });
      lab.moveHandle(hA, ax, ay);
      lab.moveHandle(hB, bx, by);

      ctx.status(`Distance d = √(${fmt(dx, 1)}² + ${fmt(dy, 1)}²) = ${fmt(dist, 2)}`);
      lab.addReadout(ctx, [
        ["Δx, Δy", `${fmt(dx, 1)}, ${fmt(dy, 1)}`, "var(--hsm-svg-sky)"],
        ["Midpoint M", `(${fmt(mid.x, 2)}, ${fmt(mid.y, 2)})`, "var(--hsm-svg-amber)"],
        ["Distance d", fmt(dist, 3), "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("3-4-5 Diagonal", () => { A = { x: -2, y: -1.5 }; B = { x: 1, y: 2.5 }; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("↔ Horizontal", () => { A = { x: -4, y: 1 }; B = { x: 3, y: 1 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "linear-graph",
      tier: "7-12",
      icon: "📈",
      title: "Linear Rules y = mx + b",
      prompt: "Drag b (start), m (slope), and x right on the 4-quadrant graph!",
      speech: {
        en: "Start at b and climb by slope m for every step across!",
        fr: "Pars de l'ordonnée b et monte selon la pente m à chaque pas !",
        zh: "从截距 b 出发，每向右走一步就按斜率 m 升高或下降！",
        yue: "由截距 b 出發，每向右行一步就跟住斜率 m 上落！",
      },
      biggerIdea: {
        summary: "A straight line obeys one steady rule: start at height b when x = 0, and add m to y each time x grows by 1.",
        formula: "y = m·x + b",
        note: "Negative m tilts the line downhill; m = 0 makes a flat horizontal line.",
      },
      mount: (ctx) => mountLinearRules(H().wrapCtx(ctx)),
    },
    {
      id: "function-transforms",
      tier: "7-12",
      icon: "✨",
      title: "Function Transformations",
      prompt: "Drag the vertex V and stretch knob a to morph the curve across the plane!",
      speech: {
        en: "Shift left, right, up, or down — then stretch or flip the whole curve upside down!",
        fr: "Décale la courbe dans le plan puis étire-la ou retourne-la !",
        zh: "拖动顶点平移整条曲线，再拉动缩放点把图像拉高或翻转！",
        yue: "拖動頂點移動成條曲線，再拉動縮放點拉高或者反轉佢！",
      },
      biggerIdea: {
        summary: "Every function family shares the same geometric skeleton: h slides horizontally, k slides vertically, and a scales or reflects across the axis.",
        formula: "y = a·f(x − h) + k",
        note: "Compare the solid transformed curve against the dashed parent f(x).",
      },
      mount: (ctx) => mountFunctionTransforms(H().wrapCtx(ctx)),
    },
    {
      id: "ellipse-two-pins",
      tier: "7-12",
      icon: "🛰️",
      title: "Ellipse String, Whisper & Orbits",
      prompt: "Pull the taut string around two pins, send a whisper across the dome, or watch a planet sweep equal areas!",
      speech: {
        en: "Keep the string tight between two pins to trace an ellipse, bounce a whisper from focus to focus, or launch a planet into orbit!",
        fr: "Garde la ficelle tendue entre deux punaises pour tracer une ellipse, fais rebondir un chuchotement ou lance une planète en orbite !",
        zh: "用一根拉紧的绳子绕着两个图钉画出椭圆，把悄悄话反弹到另一端，或观察行星等面积扫过轨道！",
        yue: "用一條拉緊嘅繩繞住兩粒圖釘畫出橢圓，將悄悄話彈去另一邊，或者睇下行星點樣掃過相等面積！",
      },
      biggerIdea: {
        summary: "Loop a string around two thumbtacks and run your pencil around the slack: the two pieces of string trade length back and forth, yet their sum never changes. That same gentle curve bounces whispers from one spot to the other and guides every planet around our Sun.",
        formula: "|PF₁| + |PF₂| = 2a,   x²/a² + y²/b² = 1,   b² = a² − c²",
        note: "In Kepler Orbit mode, equal time wedges sweep equal areas ΔA = ½ r² Δθ; near the Sun the planet races fast, and far away it glides slow.",
      },
      mount: (ctx) => mountEllipseTwoPins(H().wrapCtx(ctx)),
    },
    {
      id: "log-scales-world",
      tier: "7-12",
      icon: "🔊",
      title: "Log Scales: Sound, Quakes & pH",
      prompt: "Slide across powers of ten to tame giant sound waves, earthquakes, and sour chemistry!",
      speech: {
        en: "Slide from one to one million times stronger and see how ten-times jumps turn into tidy single steps!",
        fr: "Glisse de un à un million de fois plus fort et découvre comment les sauts par dix deviennent de simples marches !",
        zh: "从一倍滑到一百万倍，看看十倍暴涨怎么变成整齐的加法台阶！",
        yue: "由一倍拉到一百萬倍，睇下十倍增長點樣變成整齊嘅加法台階！",
      },
      biggerIdea: {
        summary: "When whispers roar into thunder or mild rainwater turns sour like lemon juice, plain numbers swell past millions. Logarithms count how many times you multiplied by 10, turning dizzying towers into neat, cozy steps.",
        formula: "ΔdB = 10·log₁₀(I/I₀),   M = log₁₀(A/A₀),   pH = −log₁₀[H⁺]",
        note: "Each ×10 step adds +10 dB, adds +1.0 on the Richter amplitude scale, and drops pH by −1.",
      },
      mount: (ctx) => mountLogScalesWorld(H().wrapCtx(ctx)),
    },
    {
      id: "pythagorean-square-shears",
      tier: "7-12",
      icon: "📐",
      title: "Pythagorean Square Shears",
      prompt: "Drag triangle legs a and b and slide the shear knob to watch a² and b² flow into c²!",
      speech: {
        en: "Stretch the sides of the right triangle and slide the shear bar to prove a squared plus b squared equals c squared!",
        fr: "Étire les côtés du triangle rectangle et fais glisser le cisaillement pour prouver le théorème de Pythagore !",
        zh: "拖动直角三角形的两条直角边，再滑动剪切滑块，直观感受勾股定理的面积守恒！",
        yue: "拖動直角三角形嘅兩條直角邊，再拉動剪切滑塊，直觀感受畢氏定理嘅面積守恆！",
      },
      biggerIdea: {
        summary: "Tilting a rectangle without changing its base or height keeps its exact area. Shearing the two leg squares slides them right into the big hypotenuse square.",
        formula: "a² + b² = c²",
        note: "Try the classic 3–4–5 right triangle or make a symmetric 3–3 isosceles triangle.",
      },
      mount: (ctx) => mountPythagoreanShears(H().wrapCtx(ctx)),
    },
    {
      id: "quadratic-parabola-bounce",
      tier: "7-12",
      icon: "🏀",
      title: "Quadratic Parabola Bounce",
      prompt: "Drag vertex V and point P to trace bounce arcs and watch the ground hits appear!",
      speech: {
        en: "Move the parabola peak up or down and stretch its curve to see when it touches the ground!",
        fr: "Déplace le sommet de la parabole et étire sa courbe pour observer ses points d'impact au sol !",
        zh: "上下移动抛物线顶点并拉伸弧度，观察球落地时的两个零点如何出现或消失！",
        yue: "上下移動拋物線頂點同埋拉闊弧度，睇下佢幾時會撞到地面出現零點！",
      },
      biggerIdea: {
        summary: "A bouncing ball traces a smooth U-shape called a parabola. Moving the peak V shifts the whole path, while curvature a decides how wide or steep it flies.",
        formula: "y = a(x − h)² + k",
        note: "Real roots exist whenever the vertex lies on the opposite side of the x-axis from the opening direction.",
      },
      mount: (ctx) => mountQuadraticBounce(H().wrapCtx(ctx)),
    },
    {
      id: "exponential-lily-ponds",
      tier: "7-12",
      icon: "🪷",
      title: "Exponential Lily-Pond Doubling",
      prompt: "Drag day t and pick a growth rate to watch doubling lily pads outrace steady stairs!",
      speech: {
        en: "Slide along the days to see doubling lily pads start tiny and suddenly leap past straight-line growth!",
        fr: "Fais glisser les jours pour voir les nénuphars qui doublent dépasser soudain la croissance linéaire !",
        zh: "拖动天数，看看每天翻倍的睡莲怎样在起初很慢，随后突然远远超过匀速增长！",
        yue: "拖動天數，睇下每日翻倍嘅睡蓮點樣由好細開始，突然遠遠拋離勻速增長！",
      },
      biggerIdea: {
        summary: "Adding 4 pads a day climbs steadily like stairs, but multiplying by 2 every day explodes! That is why an exponential pond looks quiet until the last few days.",
        formula: "N(t) = N₀ · rᵗ",
        note: "Compare r = 1.5, r = 2, and r = 2.5 against the dashed linear line.",
      },
      mount: (ctx) => mountExponentialLilyPonds(H().wrapCtx(ctx)),
    },
    {
      id: "shadow-proportion-triangles",
      tier: "7-12",
      icon: "📏",
      title: "Proportion Triangles & Shadows",
      prompt: "Stretch the tall tree and drag its shadow tip to see two different triangles lock in ratio!",
      speech: {
        en: "Stretch the tree and its shadow to discover how a tiny stick can measure a giant tree!",
        fr: "Étire l'arbre et son ombre pour voir comment un petit bâton permet de mesurer un arbre géant !",
        zh: "拉高大树并拖动影子长度，看看为什么只要量出小木棍的影子，就能算出大树有多高！",
        yue: "拉高棵樹同拖動影子長度，睇下點樣靠一支細木棍嘅影子就計到棵大樹幾高！",
      },
      biggerIdea: {
        summary: "Sunbeams hit the big tree and the small walker at the exact same angle, forming similar triangles whose height-to-shadow ratios always match.",
        formula: "H / S = h / s",
        note: "This ancient trick lets surveyors measure towers and mountains without climbing them.",
      },
      mount: (ctx) => mountProportionTriangles(H().wrapCtx(ctx)),
    },
    {
      id: "coordinate-distance-sequences",
      tier: "7-12",
      icon: "🧭",
      title: "Coordinate Distance & Midpoint",
      prompt: "Drag pins A and B anywhere on the map to measure Δx, Δy, midpoint M, and straight distance!",
      speech: {
        en: "Drag two pins across the grid to build a right triangle and find the exact halfway point!",
        fr: "Déplace deux repères sur la grille pour former un triangle rectangle et trouver le milieu exact !",
        zh: "在网格上拖动两个图钉，通过横向和纵向差值算出中点与直线距离！",
        yue: "喺網格上拖動兩粒圖釘，透過橫向同直向差值計出中點同直線距離！",
      },
      biggerIdea: {
        summary: "Every diagonal trip on a grid breaks into an across step Δx and an up step Δy. Pythagoras turns those two perpendicular steps into straight-line distance.",
        formula: "d = √((x₂−x₁)² + (y₂−y₁)²),   M = ((x₁+x₂)/2, (y₁+y₂)/2)",
        note: "Average the x's and y's separately to land on the exact midpoint M.",
      },
      mount: (ctx) => mountCoordinateDistance(H().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("high_school_math", "u2-algebra-geometry-bridge", chapters);
})();
