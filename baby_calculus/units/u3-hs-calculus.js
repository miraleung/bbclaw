/* Unit 3 (High School): Limits, Rules, L'Hôpital, Taylor, Tails & Logistic (9 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const { clamp, fmt, safeDiv } = C;

  function K() {
    return window.CalcLab;
  }

  // 3.1: ε–δ Limit Squeeze
  function mountEpsilonDeltaSqueeze(ctx) {
    const lab = K();
    const svg = ctx.svg("Epsilon delta limit squeeze microscope on smooth, hole, and jump curves", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "smooth"; // smooth | hole | jump
    let eps = 0.7;
    let delta = 0.55;
    const x0 = 2.0;

    const ox = 82;
    const oy = 330;
    const sx = 120;
    const sy = 56;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    function f(x) {
      const base = 0.5 * x * x + 0.5;
      if (mode === "hole" && Math.abs(x - x0) < 0.015) return base + 1.1;
      if (mode === "jump") return x < x0 ? base - 0.5 : base + 0.6;
      return base;
    }
    const L = mode === "jump" ? 2.5 : 2.5;

    const bandLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const deltaHandle = ctx.handle(handleLayer, toPx(x0 + delta, 0)[0], oy - 16, {
      color: "var(--calc-ink-blue)",
      r: 13,
      hitR: 25,
      label: "δ",
      pulse: true,
      attrs: { "aria-label": "Drag delta half-width window" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / sx - x0) * 20) / 20, 0.05, 1.15);
          if (next !== delta) {
            delta = next;
            ctx.sfx.tone(240 + (1.2 - delta) * 200, 0.05);
            render();
          }
        },
      },
    });

    const epsHandle = ctx.handle(handleLayer, ox + 18, toPx(0, L + eps)[1], {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "ε",
      attrs: { "aria-label": "Drag epsilon target band height" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(((oy - py) / sy - L) * 20) / 20, 0.2, 1.35);
          if (next !== eps) {
            eps = next;
            ctx.sfx.tone(280 + eps * 140, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      bandLayer.replaceChildren();
      ctx.shape(bandLayer, "rect", { x: 48, y: 36, width: 544, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(bandLayer, "line", { x1: ox, y1: 48, x2: ox, y2: oy, stroke: "var(--calc-ink)", "stroke-width": 2 });
      ctx.shape(bandLayer, "line", { x1: ox, y1: oy, x2: 576, y2: oy, stroke: "var(--calc-ink)", "stroke-width": 2 });

      let inside = true;
      for (let i = -30; i <= 30; i++) {
        if (i === 0) continue; // deleted neighborhood 0 < |x - x0| < delta!
        const xx = x0 + (i / 30) * delta;
        if (Math.abs(f(xx) - L) >= eps) { inside = false; break; }
      }

      const [, yTop] = toPx(0, L + eps);
      const [, yBot] = toPx(0, Math.max(0.1, L - eps));
      ctx.shape(bandLayer, "rect", { x: ox, y: yTop, width: 492, height: Math.max(6, yBot - yTop), fill: "var(--calc-amber-bg)", "fill-opacity": 0.55 });

      const [xLeft] = toPx(x0 - delta, 0);
      const [xRight] = toPx(x0 + delta, 0);
      ctx.shape(bandLayer, "rect", { x: xLeft, y: 48, width: Math.max(6, xRight - xLeft), height: oy - 48, fill: inside ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)", "fill-opacity": 0.55 });
      ctx.shape(bandLayer, "rect", { x: xLeft, y: yTop, width: Math.max(6, xRight - xLeft), height: Math.max(6, yBot - yTop), fill: "none", stroke: inside ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)", "stroke-width": 2.4 });

      if (mode !== "jump") {
        const pts = [];
        for (let xx = 0.2; xx <= 3.8; xx += 0.06) {
          const yy = 0.5 * xx * xx + 0.5;
          if (yy <= 5.0) pts.push(toPx(xx, yy));
        }
        ctx.shape(bandLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
        if (mode === "hole") {
          const [hx, hy] = toPx(x0, 2.5);
          const [, hyDot] = toPx(x0, 3.6);
          ctx.shape(bandLayer, "circle", { cx: hx, cy: hy, r: 6, fill: "var(--calc-panel)", stroke: "var(--calc-ink-teal)", "stroke-width": 2.8 });
          ctx.shape(bandLayer, "circle", { cx: hx, cy: hyDot, r: 5.5, fill: "var(--calc-ink-crimson)" });
        }
      } else {
        const leftPts = [];
        const rightPts = [];
        for (let xx = 0.2; xx < x0; xx += 0.05) leftPts.push(toPx(xx, f(xx)));
        for (let xx = x0 + 0.02; xx <= 3.8; xx += 0.05) {
          const yy = f(xx);
          if (yy <= 5.0) rightPts.push(toPx(xx, yy));
        }
        ctx.shape(bandLayer, "path", { d: lab.pathFromPoints(leftPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
        ctx.shape(bandLayer, "path", { d: lab.pathFromPoints(rightPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      }

      lab.moveHandle(deltaHandle, xRight, oy - 16);
      lab.moveHandle(epsHandle, ox + 18, yTop);

      ctx.status(
        inside
          ? (mode === "hole" ? `✅ Limit L = 2.5 STILL holds even with a pinhole at x₀!` : `✅ Trapped! Every 0 < |x−2| < ${fmt(delta, 2)} stays within ε = ${fmt(eps, 2)}!`)
          : mode === "jump"
            ? `⚠️ Jump discontinuity: no δ > 0 can trap both sides inside ε = ${fmt(eps, 2)}!`
            : `❌ Escapes ε-box! Shrink δ below ${fmt(delta, 2)} to squeeze inside!`,
        inside ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["Target Band ε", fmt(eps, 2), "var(--calc-ink-amber)"],
        ["Input Window δ", fmt(delta, 2), "var(--calc-ink-blue)"],
        ["Limit Check", inside ? "Inside ε-box ✓" : "Escapes ✗", inside ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "smooth", label: "Smooth" },
          { value: "hole", label: "Pinhole" },
          { value: "jump", label: "Jump Gap" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Shrink δ ÷ 2", () => { delta = clamp(Number((delta / 2).toFixed(2)), 0.05, 1.15); ctx.sfx.chime(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 3.2: Power, Product & Chain Rules (Preserved ID chain-rule-gears)
  function mountChainRuleGears(ctx) {
    const lab = K();
    const svg = ctx.svg("Chain rule nested gears, product rule expanding rectangle, and power rule slices", "0 0 640 400");
    ctx.stage.append(svg);

    let rule = "chain"; // chain | product | power
    let x = 1.0;
    let gPrime = 2.0;
    let fPrime = 1.5;

    let uVal = 3.2;
    let vVal = 2.4;
    let sideX = 3.0;
    let powN = 2; // 2 (square) or 3 (cube slice)

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function drawGear(cx, cy, r, angleRad, color, label) {
      const teeth = 10;
      const pts = [];
      for (let i = 0; i < teeth * 2; i++) {
        const a = angleRad + (i / (teeth * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r + 9 : r - 5;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
      ctx.shape(layer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: color, "fill-opacity": 0.24, stroke: color, "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx, cy, r: r * 0.42, fill: "var(--calc-panel)", stroke: color, "stroke-width": 2.5 });
      ctx.shape(layer, "line", { x1: cx, y1: cy, x2: cx + Math.cos(angleRad) * (r - 6), y2: cy + Math.sin(angleRad) * (r - 6), stroke: color, "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: cx, y: cy + r + 32, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: color }, label);
    }

    const mainHandle = ctx.handle(handleLayer, 140 + Math.cos(x) * 58, 178 + Math.sin(x) * 58, {
      color: "var(--calc-ink-blue)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input gear or dimension handle" },
      onDrag: {
        onMove: (px, py) => {
          if (rule === "chain") {
            x = Math.atan2(py - 178, px - 140);
            ctx.sfx.tone(260 + ((x + Math.PI) / (2 * Math.PI)) * 180, 0.05);
          } else if (rule === "product") {
            uVal = clamp(Math.round(((px - 110) / 72) * 10) / 10, 1.2, 5.0);
            vVal = clamp(Math.round(((328 - py) / 62) * 10) / 10, 1.0, 3.6);
            ctx.sfx.tone(220 + (uVal + vVal) * 28, 0.05);
          } else {
            sideX = clamp(Math.round(((px - 110) / 72) * 10) / 10, 1.2, 4.2);
            ctx.sfx.tone(240 + sideX * 50, 0.05);
          }
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      if (rule === "chain") {
        const u = gPrime * x;
        const y = fPrime * u;
        const chainRate = fPrime * gPrime;

        drawGear(140, 178, 56, x, "var(--calc-ink-blue)", "Input x");
        drawGear(320, 178, 52, u, "var(--calc-ink-amber)", `u = g(x) (×${fmt(gPrime, 1)})`);
        drawGear(500, 178, 58, y, "var(--calc-ink-teal)", `f(u) (×${fmt(fPrime, 1)})`);

        ctx.shape(layer, "text", { x: 230, y: 118, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink-amber)" }, `g' = ${fmt(gPrime, 1)}`);
        ctx.shape(layer, "text", { x: 410, y: 118, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `f' = ${fmt(fPrime, 1)}`);
        lab.callout(ctx, layer, 320, 336, `Chain Ratio df/dx = ${fmt(fPrime, 1)} × ${fmt(gPrime, 1)} = ${fmt(chainRate, 2)}`, {
          bg: "var(--calc-violet-bg)",
          color: "var(--calc-violet-fg)",
          stroke: "var(--calc-ink-violet)",
          fontSize: 14,
        });
        lab.moveHandle(mainHandle, 140 + Math.cos(x) * 58, 178 + Math.sin(x) * 58, "var(--calc-ink-blue)");

        ctx.status(`Spin gear x: middle turns ${fmt(gPrime, 1)}× faster, output turns ${fmt(chainRate, 2)}× faster!`);
        lab.addReadout(ctx, [
          ["Inner Rate g'(x)", `${fmt(gPrime, 1)}×`, "var(--calc-ink-amber)"],
          ["Outer Rate f'(u)", `${fmt(fPrime, 1)}×`, "var(--calc-ink-teal)"],
          ["Chain Product f'·g'", `${fmt(chainRate, 2)}×`, "var(--calc-ink-violet)"],
        ]);
      } else if (rule === "product") {
        const ox = 110;
        const oy = 328;
        const sx = 72;
        const sy = 62;
        const du = 0.45;
        const dv = 0.45;
        const w = uVal * sx;
        const h = vVal * sy;
        const dw = du * sx;
        const dh = dv * sy;

        ctx.shape(layer, "rect", { x: 48, y: 36, width: 544, height: 326, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
        // Main u*v
        ctx.shape(layer, "rect", { x: ox, y: oy - h, width: w, height: h, fill: "var(--calc-sky-bg)", stroke: "var(--calc-ink-blue)", "stroke-width": 2 });
        // v du strip on right
        ctx.shape(layer, "rect", { x: ox + w, y: oy - h, width: dw, height: h, fill: "var(--calc-mint-bg)", stroke: "var(--calc-ink-teal)", "stroke-width": 2 });
        // u dv strip on top
        ctx.shape(layer, "rect", { x: ox, y: oy - h - dh, width: w, height: dh, fill: "var(--calc-amber-bg)", stroke: "var(--calc-ink-amber)", "stroke-width": 2 });
        // du*dv tiny corner
        ctx.shape(layer, "rect", { x: ox + w, y: oy - h - dh, width: dw, height: dh, fill: "var(--calc-rose-bg)", stroke: "var(--calc-ink-crimson)", "stroke-width": 1.8 });

        ctx.shape(layer, "text", { x: ox + w * 0.5, y: oy - h * 0.5 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--calc-sky-fg)" }, `u·v = ${fmt(uVal * vVal, 2)}`);
        ctx.shape(layer, "text", { x: ox + w + dw * 0.5, y: oy - h * 0.5 + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--calc-mint-fg)" }, "v·du");
        ctx.shape(layer, "text", { x: ox + w * 0.5, y: oy - h - dh * 0.5 + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--calc-amber-fg)" }, "u·dv");

        lab.callout(ctx, layer, 420, 66, "d(u·v) = u·dv + v·du (+ tiny du·dv → 0)", {
          bg: "var(--calc-violet-bg)",
          color: "var(--calc-violet-fg)",
          stroke: "var(--calc-ink-violet)",
          fontSize: 12.5,
        });
        lab.moveHandle(mainHandle, ox + w, oy - h, "var(--calc-ink-amber)");

        ctx.status(`Product Rule: growing rectangle adds TWO edge strips (u·dv + v·du)!`);
        lab.addReadout(ctx, [
          ["u × v", `${fmt(uVal, 1)} × ${fmt(vVal, 1)} = ${fmt(uVal * vVal, 2)}`],
          ["Strip u·dv + v·du", `${fmt(uVal * dv + vVal * du, 2)}`, "var(--calc-ink-teal)"],
          ["Corner du·dv (O(dx²))", fmt(du * dv, 3), "var(--calc-ink-crimson)"],
        ]);
      } else {
        // Power rule x^2 or x^3
        const ox = 110;
        const oy = 328;
        const sc = 58;
        const sidePx = sideX * sc;
        const dPx = 0.4 * sc;

        ctx.shape(layer, "rect", { x: 48, y: 36, width: 544, height: 326, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
        ctx.shape(layer, "rect", { x: ox, y: oy - sidePx, width: sidePx, height: sidePx, fill: "var(--calc-sky-bg)", stroke: "var(--calc-ink-blue)", "stroke-width": 2 });
        if (powN === 2) {
          ctx.shape(layer, "rect", { x: ox + sidePx, y: oy - sidePx, width: dPx, height: sidePx, fill: "var(--calc-mint-bg)", stroke: "var(--calc-ink-teal)", "stroke-width": 2 });
          ctx.shape(layer, "rect", { x: ox, y: oy - sidePx - dPx, width: sidePx, height: dPx, fill: "var(--calc-mint-bg)", stroke: "var(--calc-ink-teal)", "stroke-width": 2 });
          ctx.shape(layer, "rect", { x: ox + sidePx, y: oy - sidePx - dPx, width: dPx, height: dPx, fill: "var(--calc-amber-bg)", stroke: "var(--calc-ink-amber)", "stroke-width": 1.5 });
          ctx.shape(layer, "text", { x: ox + sidePx * 0.5, y: oy - sidePx * 0.5 + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--calc-sky-fg)" }, `x² = ${fmt(sideX * sideX, 2)}`);
        } else {
          // Isometric cube faces for x^3 showing 3 outer slabs of area x^2
          const depth = sidePx * 0.36;
          ctx.shape(layer, "polygon", {
            points: `${ox},${oy - sidePx} ${ox + depth},${oy - sidePx - depth} ${ox + sidePx + depth},${oy - sidePx - depth} ${ox + sidePx},${oy - sidePx}`,
            fill: "var(--calc-mint-bg)", stroke: "var(--calc-ink-teal)", "stroke-width": 2,
          });
          ctx.shape(layer, "polygon", {
            points: `${ox + sidePx},${oy} ${ox + sidePx + depth},${oy - depth} ${ox + sidePx + depth},${oy - sidePx - depth} ${ox + sidePx},${oy - sidePx}`,
            fill: "var(--calc-amber-bg)", stroke: "var(--calc-ink-amber)", "stroke-width": 2,
          });
          ctx.shape(layer, "text", { x: ox + sidePx * 0.5, y: oy - sidePx * 0.5 + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--calc-sky-fg)" }, `x³ = ${fmt(sideX ** 3, 2)}`);
        }

        const deriv = powN === 2 ? 2 * sideX : 3 * sideX * sideX;
        lab.callout(ctx, layer, 456, 86, powN === 2 ? `2 strips of x ⇒ d/dx(x²) = 2x = ${fmt(deriv, 2)}` : `3 faces of x² ⇒ d/dx(x³) = 3x² = ${fmt(deriv, 2)}`, {
          bg: "var(--calc-mint-bg)",
          color: "var(--calc-mint-fg)",
          stroke: "var(--calc-ink-teal)",
          fontSize: 12.5,
        });
        lab.moveHandle(mainHandle, ox + sidePx, oy - sidePx, "var(--calc-ink-teal)");

        ctx.status(`Power Rule: growing xⁿ peels off n outer ${powN === 2 ? "edges (2x)" : "faces (3x²)"}!`);
        lab.addReadout(ctx, [
          ["Function f(x)", powN === 2 ? `x² (${fmt(sideX ** 2, 2)})` : `x³ (${fmt(sideX ** 3, 2)})`],
          ["Side x", fmt(sideX, 2)],
          ["Derivative f'(x)", fmt(deriv, 2), "var(--calc-ink-teal)"],
        ]);
      }
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "chain", label: "Chain Gears" },
          { value: "product", label: "Product Box" },
          { value: "power", label: "Power Slices" },
        ],
        rule,
        (r) => { rule = r; ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn(rule === "chain" ? "Ratios 3×2" : rule === "power" ? "Toggle x² / x³" : "Square u=v", () => {
        if (rule === "chain") { gPrime = gPrime === 2 ? 3 : 2; fPrime = fPrime === 1.5 ? 2 : 1.5; }
        else if (rule === "power") { powN = powN === 2 ? 3 : 2; }
        else { uVal = 3.0; vVal = 3.0; }
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("↺ Action Step", () => {
        if (rule === "chain") x += Math.PI / 6;
        else if (rule === "product") { uVal = clamp(uVal + 0.3, 1.2, 5.0); }
        else sideX = clamp(sideX + 0.3, 1.2, 4.2);
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 3.3: L'Hôpital Race to 0/0
  function mountLhopitalRace(ctx) {
    const lab = K();
    const svg = ctx.svg("L'Hopital rule comparing ratio f(x)/g(x) to tangent ratio f'(a)/g'(a) near 0/0", "0 0 640 400");
    ctx.stage.append(svg);

    let caseKey = "sinx"; // sinx | exp1 | quad
    let x = 0.65;

    const specs = {
      sinx: {
        name: "sin(x) / x",
        f: (t) => Math.sin(t),
        g: (t) => t,
        df: (t) => Math.cos(t),
        dg: () => 1,
        limit: 1.0,
        fLabel: "f(x)=sin x",
        gLabel: "g(x)=x",
      },
      exp1: {
        name: "(eˣ − 1) / 2x",
        f: (t) => Math.exp(t) - 1,
        g: (t) => 2 * t,
        df: (t) => Math.exp(t),
        dg: () => 2,
        limit: 0.5,
        fLabel: "f(x)=eˣ−1",
        gLabel: "g(x)=2x",
      },
      quad: {
        name: "(x² + 3x) / (x² + x)",
        f: (t) => t * t + 3 * t,
        g: (t) => t * t + t,
        df: (t) => 2 * t + 3,
        dg: (t) => 2 * t + 1,
        limit: 3.0,
        fLabel: "f(x)=x²+3x",
        gLabel: "g(x)=x²+x",
      },
    };

    const toPx = (xv) => 320 + xv * 170; // [-1.4, 1.4] -> [82, 558]
    const toPy = (yv) => 216 - yv * 58;  // [-2.2, 3.2]

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xHandle = ctx.handle(handleLayer, toPx(x), 344, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Slide x toward 0" },
      onDrag: {
        onMove: (px) => {
          let next = Math.round(((px - 320) / 170) * 50) / 50;
          if (Math.abs(next) < 0.02) next = next >= 0 ? 0.02 : -0.02;
          x = clamp(next, -1.2, 1.2);
          ctx.sfx.tone(440 - Math.abs(x) * 140, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const sp = specs[caseKey];
      ctx.shape(plotLayer, "rect", { x: 48, y: 38, width: 544, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 68, y1: toPy(0), x2: 572, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 52, x2: toPx(0), y2: 344, stroke: "var(--calc-line-strong)", "stroke-width": 1.6 });

      const fPts = [];
      const gPts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = -1.3 + (i / 100) * 2.6;
        fPts.push([toPx(xv), clamp(toPy(sp.f(xv)), 46, 336)]);
        gPts.push([toPx(xv), clamp(toPy(sp.g(xv)), 46, 336)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(gPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });

      // Tangents at 0
      const df0 = sp.df(0);
      const dg0 = sp.dg(0);
      ctx.shape(plotLayer, "line", { x1: toPx(-0.8), y1: clamp(toPy(-0.8 * df0), 48, 336), x2: toPx(0.8), y2: clamp(toPy(0.8 * df0), 48, 336), stroke: "var(--calc-ink-teal)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "line", { x1: toPx(-0.8), y1: clamp(toPy(-0.8 * dg0), 48, 336), x2: toPx(0.8), y2: clamp(toPy(0.8 * dg0), 48, 336), stroke: "var(--calc-ink-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const fx = sp.f(x);
      const gx = sp.g(x);
      const ratio = safeDiv(fx, gx, sp.limit);
      const near = Math.abs(x) <= 0.1;

      ctx.shape(plotLayer, "line", { x1: toPx(x), y1: 54, x2: toPx(x), y2: 344, stroke: "var(--calc-ink-amber)", "stroke-width": 2.2, "stroke-dasharray": "4 4" });
      ctx.shape(plotLayer, "circle", { cx: toPx(x), cy: clamp(toPy(fx), 48, 336), r: 5.5, fill: "var(--calc-ink-teal)" });
      ctx.shape(plotLayer, "circle", { cx: toPx(x), cy: clamp(toPy(gx), 48, 336), r: 5.5, fill: "var(--calc-ink-blue)" });
      ctx.shape(plotLayer, "circle", { cx: toPx(0), cy: toPy(0), r: 6, fill: "var(--calc-panel)", stroke: "var(--calc-ink-crimson)", "stroke-width": 2.5 });

      lab.callout(ctx, plotLayer, 185, 68, `${sp.fLabel} vs ${sp.gLabel}`, {
        bg: "var(--calc-sky-bg)",
        color: "var(--calc-sky-fg)",
        stroke: "var(--calc-ink-blue)",
        fontSize: 12.5,
      });
      lab.callout(ctx, plotLayer, 466, 68, `f(x)/g(x) = ${fmt(ratio, 4)} → ${fmt(sp.limit, 2)}`, {
        bg: near ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: near ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: near ? "var(--calc-ink-green)" : "var(--calc-ink-amber)",
        fontSize: 12.5,
      });

      lab.moveHandle(xHandle, toPx(x), 344);

      ctx.status(
        near
          ? `🏁 Near 0/0, ratio ${fmt(ratio, 4)} matches tangent slope ratio f'(0)/g'(0) = ${fmt(sp.limit, 2)}!`
          : `Slide x toward 0 to watch both curves race through (0, 0)!`,
        near ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["Probe x", fmt(x, 2)],
        ["Ratio f(x)/g(x)", fmt(ratio, 4), "var(--calc-ink-amber)"],
        ["Slope Ratio f'(0)/g'(0)", `${fmt(df0, 2)} / ${fmt(dg0, 2)} = ${fmt(sp.limit, 2)}`, "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sinx", label: "sin(x)/x" },
          { value: "exp1", label: "(eˣ−1)/2x" },
          { value: "quad", label: "(x²+3x)/(x²+x)" },
        ],
        caseKey,
        (v) => { caseKey = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Zoom x = 0.02", () => { x = 0.02; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 3.4: u-Substitution Area Warp
  function mountUSubstitutionWarp(ctx) {
    const lab = K();
    const svg = ctx.svg("u-substitution area warp showing equal shaded area under f(g(x))g'(x) and f(u)", "0 0 640 400");
    ctx.stage.append(svg);

    let b = 2.0; // integral from 0 to b of f(u)*g'(x) where g(x) = x^2 / 2 + 0.5, f(u) = 2 / (u + 0.5)
    let gPower = 2; // 2 (quadratic warp) | 1.5

    const g = (x) => (gPower === 2 ? 0.45 * x * x + 0.5 : 0.7 * x + 0.5);
    const dg = (x) => (gPower === 2 ? 0.9 * x : 0.7);
    const f = (u) => 2.2 / (0.6 + 0.35 * u);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toLx = (x) => 56 + (x / 2.6) * 234;
    const toRx = (u) => 348 + ((u - 0.5) / 3.2) * 234;
    const toY = (y) => 324 - (y / 3.2) * 214;

    const bHandle = ctx.handle(handleLayer, toLx(b), 324, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag upper integration limit b" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 56) / 234) * 2.6 * 20) / 20, 0.4, 2.5);
          if (next !== b) {
            b = next;
            ctx.sfx.tone(240 + b * 80, 0.05);
            render();
          }
        },
      },
    });

    function simpsonArea(fn, lo, hi) {
      const m = 80;
      const h = (hi - lo) / m;
      let s = 0;
      for (let i = 0; i <= m; i++) {
        const w = i === 0 || i === m ? 1 : i % 2 === 1 ? 4 : 2;
        s += w * fn(lo + i * h);
      }
      return (h / 3) * s;
    }

    function render() {
      drawLayer.replaceChildren();
      // Left panel: x-world ∫_0^b f(g(x)) g'(x) dx
      ctx.shape(drawLayer, "rect", { x: 34, y: 40, width: 274, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "text", { x: 171, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-teal)" }, "x-World: ∫₀ᵇ f(g(x)) g'(x) dx");

      // Right panel: u-world ∫_g(0)^g(b) f(u) du
      ctx.shape(drawLayer, "rect", { x: 332, y: 40, width: 274, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "text", { x: 469, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-blue)" }, "u-World: ∫_{g(0)}^{g(b)} f(u) du");

      const integrandX = (x) => f(g(x)) * dg(x);
      const areaX = simpsonArea(integrandX, 0, b);
      const u0 = g(0);
      const ub = g(b);
      const areaU = simpsonArea(f, u0, ub);

      // Shaded regions
      const polyX = [[toLx(0), toY(0)]];
      for (let i = 0; i <= 50; i++) {
        const xv = (i / 50) * b;
        polyX.push([toLx(xv), clamp(toY(integrandX(xv)), 80, 324)]);
      }
      polyX.push([toLx(b), toY(0)]);
      ctx.shape(drawLayer, "polygon", { points: polyX.map((p) => p.join(",")).join(" "), fill: "var(--calc-mint-bg)", "fill-opacity": 0.8 });

      const polyU = [[toRx(u0), toY(0)]];
      for (let i = 0; i <= 50; i++) {
        const uv = u0 + (i / 50) * (ub - u0);
        polyU.push([toRx(uv), clamp(toY(f(uv)), 80, 324)]);
      }
      polyU.push([toRx(ub), toY(0)]);
      ctx.shape(drawLayer, "polygon", { points: polyU.map((p) => p.join(",")).join(" "), fill: "var(--calc-sky-bg)", "fill-opacity": 0.8 });

      // Full curves
      const ptsX = [];
      for (let i = 0; i <= 70; i++) {
        const xv = (i / 70) * 2.55;
        ptsX.push([toLx(xv), clamp(toY(integrandX(xv)), 80, 324)]);
      }
      ctx.shape(drawLayer, "path", { d: lab.pathFromPoints(ptsX), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });

      const ptsU = [];
      for (let i = 0; i <= 70; i++) {
        const uv = 0.5 + (i / 70) * 3.1;
        ptsU.push([toRx(uv), clamp(toY(f(uv)), 80, 324)]);
      }
      ctx.shape(drawLayer, "path", { d: lab.pathFromPoints(ptsU), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });

      ctx.shape(drawLayer, "line", { x1: 52, y1: toY(0), x2: 292, y2: toY(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "line", { x1: 348, y1: toY(0), x2: 590, y2: toY(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });

      lab.callout(ctx, drawLayer, 171, 342, `Area = ${fmt(areaX, 3)}`, { bg: "var(--calc-mint-bg)", color: "var(--calc-mint-fg)", stroke: "var(--calc-ink-teal)", fontSize: 12.5 });
      lab.callout(ctx, drawLayer, 469, 342, `Area = ${fmt(areaU, 3)}`, { bg: "var(--calc-sky-bg)", color: "var(--calc-sky-fg)", stroke: "var(--calc-ink-blue)", fontSize: 12.5 });

      lab.moveHandle(bHandle, toLx(b), 324);

      ctx.status(`Warp u = g(x) stretches base width while 1/g'(x) scales height — areas match (${fmt(areaX, 3)})!`, "good");
      lab.addReadout(ctx, [
        ["x-Bounds [0, b]", `[0, ${fmt(b, 2)}]`],
        ["u-Bounds [g(0), g(b)]", `[${fmt(u0, 2)}, ${fmt(ub, 2)}]`],
        ["x-Area = u-Area", `${fmt(areaX, 4)} = ${fmt(areaU, 4)}`, "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "Curved u = 0.45x²+½" },
          { value: "1.5", label: "Linear u = 0.7x+½" },
        ],
        String(gPower),
        (v) => { gPower = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 3.5: Integration by Parts Rectangle Swap (Preserved)
  function mountIntegrationByParts(ctx) {
    const lab = K();
    const svg = ctx.svg("Integration by parts rectangle area swap u dv and v du", "0 0 640 400");
    ctx.stage.append(svg);

    let b = 3.2;
    const uFn = (t) => t;
    const vFn = (t) => 0.35 * t * t;

    const ox = 112;
    const oy = 326;
    const ux = 96;
    const vy = 42;

    const boxLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ptHandle = ctx.handle(handleLayer, ox + uFn(b) * ux, oy - vFn(b) * vy, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "●",
      pulse: true,
      attrs: { "aria-label": "Drag corner (u, v) along the curve" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / ux) * 10) / 10, 1.2, 4.0);
          if (next !== b) {
            b = next;
            ctx.sfx.tone(240 + b * 60, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      boxLayer.replaceChildren();
      const uEnd = uFn(b);
      const vEnd = vFn(b);

      const belowPts = [[ox, oy]];
      for (let i = 0; i <= 50; i++) {
        const t = (i / 50) * b;
        belowPts.push([ox + uFn(t) * ux, oy - vFn(t) * vy]);
      }
      belowPts.push([ox + uEnd * ux, oy]);
      ctx.shape(boxLayer, "polygon", { points: belowPts.map((p) => p.join(",")).join(" "), fill: "var(--calc-mint-bg)", "fill-opacity": 0.85, stroke: "var(--calc-ink-teal)", "stroke-width": 2 });

      const abovePts = [[ox, oy], [ox, oy - vEnd * vy], [ox + uEnd * ux, oy - vEnd * vy]];
      for (let i = 50; i >= 0; i--) {
        const t = (i / 50) * b;
        abovePts.push([ox + uFn(t) * ux, oy - vFn(t) * vy]);
      }
      ctx.shape(boxLayer, "polygon", { points: abovePts.map((p) => p.join(",")).join(" "), fill: "var(--calc-sky-bg)", "fill-opacity": 0.85, stroke: "var(--calc-ink-blue)", "stroke-width": 2 });

      ctx.shape(boxLayer, "rect", {
        x: ox,
        y: oy - vEnd * vy,
        width: uEnd * ux,
        height: vEnd * vy,
        fill: "none",
        stroke: "var(--calc-ink)",
        "stroke-width": 2.5,
      });

      ctx.shape(boxLayer, "text", { x: ox + uEnd * ux * 0.65, y: oy - vEnd * vy * 0.2, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--calc-mint-fg)" }, "∫ v du");
      ctx.shape(boxLayer, "text", { x: ox + uEnd * ux * 0.35, y: oy - vEnd * vy * 0.68, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--calc-sky-fg)" }, "∫ u dv");

      lab.moveHandle(ptHandle, ox + uEnd * ux, oy - vEnd * vy);

      const uvArea = uEnd * vEnd;
      const intVdu = (0.35 / 3) * uEnd ** 3;
      const intUdv = uvArea - intVdu;

      ctx.status(`Rectangle u·v (${fmt(uvArea, 2)}) splits cleanly into ∫ u dv + ∫ v du!`);
      lab.addReadout(ctx, [
        ["Box Area u·v", fmt(uvArea, 3)],
        ["Blue ∫ u dv", fmt(intUdv, 3), "var(--calc-ink-blue)"],
        ["Green ∫ v du", fmt(intVdu, 3), "var(--calc-ink-teal)"],
        ["Sum Check", fmt(intUdv + intVdu, 3)],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Small Box (u=2)", () => { b = 2.0; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
      ctx.btn("Wide Box (u=3.8)", () => { b = 3.8; ctx.sfx.chime(); render(); }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 3.6: Taylor Polynomial Hug (powered by StemEngines.graph.taylorApprox)
  function mountTaylorPolynomialHug(ctx) {
    const lab = K();
    const svg = ctx.svg("Taylor polynomial hugging curves across increasing degrees", "0 0 640 400");
    ctx.stage.append(svg);

    let fnKey = "sin"; // sin | exp | cos
    let deg = 3;
    let x0 = 0.0;
    let probeX = 1.6;

    const specs = {
      sin: { label: "sin(x)", f: (x) => Math.sin(x) },
      exp: { label: "eˣ", f: (x) => Math.exp(x) },
      cos: { label: "cos(x)", f: (x) => Math.cos(x) },
    };

    const toPx = (x) => 320 + x * 68; // [-3.6, 3.6]
    const toPy = (y) => 220 - y * 48; // [-2.4, 3.6]

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const centerHandle = ctx.handle(handleLayer, toPx(x0), toPy(specs[fnKey].f(x0)), {
      color: "var(--calc-ink-teal)",
      r: 12,
      hitR: 24,
      label: "x₀",
      attrs: { "aria-label": "Drag Taylor expansion center x0" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 68) * 10) / 10, -2.0, 2.0);
          if (next !== x0) {
            x0 = next;
            ctx.sfx.tone(240 + (x0 + 2) * 55, 0.05);
            render();
          }
        },
      },
    });

    const probeHandle = ctx.handle(handleLayer, toPx(probeX), toPy(specs[fnKey].f(probeX)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag evaluation point x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 68) * 10) / 10, -3.2, 3.2);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(300 + probeX * 45, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const sp = specs[fnKey];
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 324, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 68, y1: toPy(0), x2: 572, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 48, x2: toPx(0), y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });

      const fPts = [];
      const pPts = [];
      for (let i = 0; i <= 120; i++) {
        const xv = -3.4 + (i / 120) * 6.8;
        fPts.push([toPx(xv), clamp(toPy(sp.f(xv)), 44, 352)]);
        pPts.push([toPx(xv), clamp(toPy(G.taylorApprox(sp.f, x0, xv, deg)), 44, 352)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pPts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 3.5, "stroke-dasharray": "7 5" });

      const fx = sp.f(probeX);
      const pxVal = G.taylorApprox(sp.f, x0, probeX, deg);
      const err = Math.abs(fx - pxVal);

      ctx.shape(plotLayer, "line", { x1: toPx(probeX), y1: clamp(toPy(fx), 44, 352), x2: toPx(probeX), y2: clamp(toPy(pxVal), 44, 352), stroke: "var(--calc-ink-crimson)", "stroke-width": 3 });

      lab.callout(ctx, plotLayer, 178, 66, `True ${sp.label} vs Degree-${deg} Taylor`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 13,
      });

      lab.moveHandle(centerHandle, toPx(x0), clamp(toPy(sp.f(x0)), 48, 348));
      lab.moveHandle(probeHandle, toPx(probeX), clamp(toPy(pxVal), 48, 348));

      ctx.status(
        err < 0.05
          ? `✨ Tight hug! Degree ${deg} matches ${sp.label} at x=${fmt(probeX, 1)} (err ${fmt(err, 4)})!`
          : `Step degree n upward to wrap the dashed Taylor curve closer around ${sp.label}!`,
        err < 0.05 ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["Degree / Center", `n = ${deg}, x₀ = ${fmt(x0, 1)}`],
        [`True ${sp.label}`, fmt(fx, 4), "var(--calc-ink-teal)"],
        [`Taylor P_${deg}(x)`, fmt(pxVal, 4), "var(--calc-ink-amber)"],
        ["Gap |f − Pₙ|", fmt(err, 4), err < 0.05 ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sin", label: "sin(x)" },
          { value: "exp", label: "eˣ" },
          { value: "cos", label: "cos(x)" },
        ],
        fnKey,
        (v) => { fnKey = v; ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n=1" },
          { value: "3", label: "n=3" },
          { value: "5", label: "n=5" },
          { value: "7", label: "n=7" },
        ],
        String(deg),
        (v) => { deg = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 3.7: Improper Integral Tails ∫_1^∞ x^{-p} dx
  function mountImproperIntegralTails(ctx) {
    const lab = K();
    const svg = ctx.svg("Improper integral tail area under x to the minus p as cutoff R increases", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 1.5;
    let R = 8.0;

    const toPx = (x) => 76 + ((x - 1) / 11.0) * 488; // x in [1, 12]
    const toPy = (y) => 324 - (y / 1.15) * 238;     // y in [0, 1.15]

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rHandle = ctx.handle(handleLayer, toPx(R), 324, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag upper tail cutoff R" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 76) / 488) * 11.0 * 2) / 2 + 1, 2.0, 12.0);
          if (next !== R) {
            R = next;
            ctx.sfx.tone(240 + R * 20, 0.05);
            render();
          }
        },
      },
    });

    function tailArea(pVal, upR) {
      if (Math.abs(pVal - 1) < 1e-4) return Math.log(upR);
      return (1 - Math.pow(upR, 1 - pVal)) / (pVal - 1);
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 38, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const conv = p > 1.001;
      const areaPts = [[toPx(1), toPy(0)]];
      for (let i = 0; i <= 70; i++) {
        const xv = 1 + (i / 70) * (R - 1);
        areaPts.push([toPx(xv), toPy(Math.pow(xv, -p))]);
      }
      areaPts.push([toPx(R), toPy(0)]);
      ctx.shape(plotLayer, "polygon", {
        points: areaPts.map((pt) => pt.join(",")).join(" "),
        fill: conv ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        "fill-opacity": 0.82,
      });

      // Reference 1/x boundary curve
      const refPts = [];
      const curPts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = 1 + (i / 80) * 11.0;
        refPts.push([toPx(xv), toPy(1 / xv)]);
        curPts.push([toPx(xv), toPy(Math.pow(xv, -p))]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(refPts), fill: "none", stroke: "var(--calc-line-strong)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(curPts), fill: "none", stroke: conv ? "var(--calc-ink-teal)" : "var(--calc-ink-crimson)", "stroke-width": 4 });
      ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 564, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 2 });

      const curArea = tailArea(p, R);
      const infLimit = conv ? 1 / (p - 1) : Infinity;
      lab.callout(ctx, plotLayer, 360, 74, conv ? `p = ${fmt(p, 1)} > 1: Tail Converges → ${fmt(infLimit, 2)}` : `p = ${fmt(p, 1)} ≤ 1: Infinite Area (Diverges!)`, {
        bg: conv ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        color: conv ? "var(--calc-mint-fg)" : "var(--calc-rose-fg)",
        stroke: conv ? "var(--calc-ink-teal)" : "var(--calc-ink-crimson)",
        fontSize: 13.5,
      });

      lab.moveHandle(rHandle, toPx(R), 324);

      ctx.status(
        conv
          ? `p = ${fmt(p, 1)} > 1 shrinks fast enough! Finite tail limit = ${fmt(infLimit, 3)}.`
          : `At p = ${fmt(p, 1)} ≤ 1, dragging R right keeps adding unbounded area!`,
        conv ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["Exponent p", fmt(p, 2), conv ? "var(--calc-ink-teal)" : "var(--calc-ink-crimson)"],
        [`Partial ∫₁^${fmt(R, 1)} x⁻ᵖdx`, fmt(curArea, 3)],
        ["Limit as R → ∞", conv ? fmt(infLimit, 3) : "+∞ (Diverges)", conv ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.6", label: "p = 0.6" },
          { value: "1.0", label: "p = 1.0 (1/x)" },
          { value: "1.5", label: "p = 1.5" },
          { value: "2.5", label: "p = 2.5" },
        ],
        String(p),
        (v) => { p = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 3.8: Arc Length & Disk/Washer Solids of Revolution (Preserved ID disk-washer-revolution)
  function mountDiskWasherRevolution(ctx) {
    const lab = K();
    const svg = ctx.svg("3D isometric disk and washer solids of revolution plus arc length", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "disk"; // disk | washer | arclen
    let N = 8;
    let probeX = 1.65;

    const Rfn = (x) => 0.72 + 0.42 * x;
    const rfn = (x) => (mode === "washer" ? 0.34 + 0.18 * x : 0);
    const arcFn = (x) => 1.2 + 0.75 * Math.sin(1.4 * x);
    const dArcFn = (x) => 0.75 * 1.4 * Math.cos(1.4 * x);

    const solidLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 112;
    const oy = 232;
    const xPx = 136;
    const yTilt = -12;
    const rScale = 52;
    const ellipX = 0.34;
    const axisPt = (x) => [ox + x * xPx, oy + x * yTilt];

    const xHandle = ctx.handle(handleLayer, ...axisPt(probeX), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag slice position x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / xPx) * 20) / 20, 0.1, 2.9);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(220 + probeX * 70, 0.05);
            render();
          }
        },
      },
    });

    function exactVolume() {
      const steps = 120;
      const h = 3.0 / steps;
      let sum = 0;
      for (let i = 0; i <= steps; i++) {
        const xv = i * h;
        const w = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
        sum += w * Math.PI * (Math.pow(Rfn(xv), 2) - Math.pow(rfn(xv), 2));
      }
      return (h / 3) * sum;
    }

    function exactArcLenAndSurf() {
      const steps = 120;
      const h = 3.0 / steps;
      let len = 0;
      let surf = 0;
      for (let i = 0; i <= steps; i++) {
        const xv = i * h;
        const w = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
        const ds = Math.sqrt(1 + Math.pow(dArcFn(xv), 2));
        len += w * ds;
        surf += w * 2 * Math.PI * arcFn(xv) * ds;
      }
      return { len: (h / 3) * len, surf: (h / 3) * surf };
    }

    function render() {
      solidLayer.replaceChildren();
      ctx.shape(solidLayer, "rect", { x: 32, y: 34, width: 576, height: 330, rx: 18, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.8 });

      if (mode === "arclen") {
        // Arc length polyline & frustum surface band preview
        const baseY = 308;
        const toAx = (x) => 92 + (x / 3.0) * 456;
        const toAy = (y) => baseY - y * 68;

        ctx.shape(solidLayer, "line", { x1: 82, y1: baseY, x2: 560, y2: baseY, stroke: "var(--calc-line-strong)", "stroke-width": 2 });
        const dx = 3.0 / N;
        let approxLen = 0;
        let approxSurf = 0;
        const polyPts = [];
        for (let i = 0; i <= N; i++) {
          const xv = i * dx;
          polyPts.push([toAx(xv), toAy(arcFn(xv))]);
          if (i < N) {
            const x1 = (i + 1) * dx;
            const y0 = arcFn(xv);
            const y1 = arcFn(x1);
            const seg = Math.hypot(dx, y1 - y0);
            approxLen += seg;
            approxSurf += Math.PI * (y0 + y1) * seg;
            ctx.shape(solidLayer, "polygon", {
              points: `${toAx(xv)},${baseY} ${toAx(xv)},${toAy(y0)} ${toAx(x1)},${toAy(y1)} ${toAx(x1)},${baseY}`,
              fill: i % 2 === 0 ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
              "fill-opacity": 0.45,
              stroke: "var(--calc-line)",
              "stroke-width": 1.2,
            });
          }
        }
        const smoothPts = [];
        for (let i = 0; i <= 90; i++) {
          const xv = (i / 90) * 3.0;
          smoothPts.push([toAx(xv), toAy(arcFn(xv))]);
        }
        ctx.shape(solidLayer, "path", { d: lab.pathFromPoints(smoothPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3, "stroke-dasharray": "6 4" });
        ctx.shape(solidLayer, "path", { d: lab.pathFromPoints(polyPts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 4 });

        const ex = exactArcLenAndSurf();
        lab.callout(ctx, solidLayer, 320, 62, `Arc Length (${N} chords): ${fmt(approxLen, 3)} vs Exact ${fmt(ex.len, 3)}`, {
          bg: "var(--calc-mint-bg)",
          color: "var(--calc-mint-fg)",
          stroke: "var(--calc-ink-teal)",
          fontSize: 13,
        });
        lab.moveHandle(xHandle, toAx(probeX), toAy(arcFn(probeX)));

        ctx.status(`Chords of √(Δx²+Δy²) sum to arc length ${fmt(approxLen, 3)} (surface area ≈ ${fmt(approxSurf, 2)})!`);
        lab.addReadout(ctx, [
          [`Chord Sum (${N})`, fmt(approxLen, 4), "var(--calc-ink-amber)"],
          ["Exact Arc Length L", fmt(ex.len, 4), "var(--calc-ink-teal)"],
          ["Surface Rev Area", fmt(approxSurf, 2), "var(--calc-ink-blue)"],
        ]);
        return;
      }

      const [ax0, ay0] = axisPt(-0.2);
      const [ax1, ay1] = axisPt(3.2);
      ctx.shape(solidLayer, "line", { x1: ax0, y1: ay0, x2: ax1, y2: ay1, stroke: "var(--calc-line-strong)", "stroke-width": 2, "stroke-dasharray": "6 4" });

      const dx = 3.0 / N;
      const activeIdx = clamp(Math.floor(probeX / dx), 0, N - 1);
      let riemannVol = 0;

      for (let i = 0; i < N; i++) {
        const xLeft = i * dx;
        const xMid = (i + 0.5) * dx;
        const xRight = (i + 1) * dx;
        const R = Rfn(xMid);
        const r = rfn(xMid);
        riemannVol += Math.PI * Math.max(0, R * R - r * r) * dx;

        const isSel = i === activeIdx;
        const [cxL, cyL] = axisPt(xLeft);
        const [cxR, cyR] = axisPt(xRight);
        const ry = Math.max(4, R * rScale);
        const rx = Math.max(2, ry * ellipX);

        const bodyFill = isSel ? "var(--calc-amber-bg)" : i % 2 === 0 ? "var(--calc-sky-bg)" : "var(--calc-mint-bg)";
        const rimStroke = isSel ? "var(--calc-ink-amber)" : "var(--calc-ink-blue)";

        ctx.shape(solidLayer, "polygon", {
          points: `${cxL},${cyL - ry} ${cxR},${cyR - ry} ${cxR},${cyR + ry} ${cxL},${cyL + ry}`,
          fill: bodyFill,
          "fill-opacity": isSel ? 0.92 : 0.65,
          stroke: rimStroke,
          "stroke-width": isSel ? 2 : 1.1,
        });

        ctx.shape(solidLayer, "ellipse", {
          cx: cxR, cy: cyR, rx, ry,
          fill: isSel ? "var(--calc-amber-bg)" : "var(--calc-sky-bg)",
          "fill-opacity": isSel ? 0.95 : 0.72,
          stroke: rimStroke,
          "stroke-width": isSel ? 2.4 : 1.3,
        });

        if (mode === "washer" && r > 0.02) {
          const iry = Math.max(2, r * rScale);
          const irx = Math.max(1.5, iry * ellipX);
          ctx.shape(solidLayer, "ellipse", {
            cx: cxR, cy: cyR, rx: irx, ry: iry,
            fill: "var(--calc-panel)",
            stroke: isSel ? "var(--calc-ink-crimson)" : "var(--calc-ink-violet)",
            "stroke-width": isSel ? 2 : 1.2,
          });
        }
      }

      const midSel = (activeIdx + 0.5) * dx;
      const Rsel = Rfn(midSel);
      const rsel = rfn(midSel);
      const [sx, sy] = axisPt((activeIdx + 1) * dx);
      ctx.shape(solidLayer, "line", { x1: sx, y1: sy, x2: sx, y2: sy - Rsel * rScale, stroke: "var(--calc-ink-teal)", "stroke-width": 3 });
      ctx.shape(solidLayer, "text", { x: sx + 8, y: sy - Rsel * rScale * 0.65, "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `R=${fmt(Rsel, 2)}`);
      if (mode === "washer") {
        ctx.shape(solidLayer, "line", { x1: sx - 5, y1: sy, x2: sx - 5, y2: sy - rsel * rScale, stroke: "var(--calc-ink-crimson)", "stroke-width": 2.8 });
        ctx.shape(solidLayer, "text", { x: sx - 44, y: sy - rsel * rScale * 0.55, "font-size": 12, "font-weight": 900, fill: "var(--calc-ink-crimson)" }, `r=${fmt(rsel, 2)}`);
      }

      const sliceVol = Math.PI * Math.max(0, Rsel * Rsel - rsel * rsel) * dx;
      const exactVol = exactVolume();
      ctx.shape(solidLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--calc-ink)" }, mode === "disk" ? `Disk Method: Σ π·R(x)² Δx (${N} slices)` : `Washer Method: Σ π·(R(x)² − r(x)²) Δx (${N} slices)`);

      lab.moveHandle(xHandle, ...axisPt(probeX));

      ctx.status(
        mode === "disk"
          ? `${N} solid disks sum to ${fmt(riemannVol, 2)} (exact ${fmt(exactVol, 2)})!`
          : `${N} hollow washers subtract πr² → sum ${fmt(riemannVol, 2)} (exact ${fmt(exactVol, 2)})!`,
      );
      lab.addReadout(ctx, [
        ["Active Slice ΔV", fmt(sliceVol, 3), "var(--calc-ink-amber)"],
        [`Sum (${N} slices)`, fmt(riemannVol, 3), "var(--calc-ink-blue)"],
        ["Exact ∫ π(R²−r²)dx", fmt(exactVol, 3), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "disk", label: "Disk" },
          { value: "washer", label: "Washer" },
          { value: "arclen", label: "Arc Length" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.whoosh(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "4", label: "4 Slices" },
          { value: "8", label: "8" },
          { value: "16", label: "16" },
          { value: "32", label: "32" },
        ],
        String(N),
        (v) => { N = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 3.9: Logistic Carrying Capacity
  function mountLogisticCarryingCapacity(ctx) {
    const lab = K();
    const svg = ctx.svg("Logistic growth S-curve with carrying capacity K and inflection at K/2", "0 0 640 400");
    ctx.stage.append(svg);

    let P0 = 12;
    let Kcap = 100;
    let r = 0.65;

    const toPx = (t) => 78 + (t / 12.0) * 484;
    const toPy = (p) => 332 - (p / 130) * 256;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const p0Handle = ctx.handle(handleLayer, toPx(0), toPy(P0), {
      color: "var(--calc-ink-blue)",
      r: 12,
      hitR: 24,
      label: "P₀",
      attrs: { "aria-label": "Drag initial population P0" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(((332 - py) / 256) * 130), 4, 125);
          if (next !== P0) {
            P0 = next;
            ctx.sfx.tone(240 + P0 * 2, 0.05);
            render();
          }
        },
      },
    });

    const kHandle = ctx.handle(handleLayer, toPx(12), toPy(Kcap), {
      color: "var(--calc-ink-teal)",
      r: 13,
      hitR: 25,
      label: "K",
      pulse: true,
      attrs: { "aria-label": "Drag carrying capacity K" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(((332 - py) / 256) * 130 / 5) * 5, 35, 120);
          if (next !== Kcap) {
            Kcap = next;
            ctx.sfx.tone(240 + Kcap * 2, 0.05);
            render();
          }
        },
      },
    });

    function logisticP(t) {
      const denom = P0 + (Kcap - P0) * Math.exp(-r * t);
      return safeDiv(Kcap * P0, denom, Kcap);
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 38, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 78, y1: toPy(0), x2: 562, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 2 });

      // Carrying capacity K line & K/2 inflection line
      ctx.shape(plotLayer, "line", { x1: 78, y1: toPy(Kcap), x2: 562, y2: toPy(Kcap), stroke: "var(--calc-ink-teal)", "stroke-width": 2.4, "stroke-dasharray": "7 5" });
      ctx.shape(plotLayer, "line", { x1: 78, y1: toPy(Kcap * 0.5), x2: 562, y2: toPy(Kcap * 0.5), stroke: "var(--calc-ink-amber)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });

      const pts = [];
      let inflectT = null;
      for (let i = 0; i <= 100; i++) {
        const tv = (i / 100) * 12.0;
        const pv = logisticP(tv);
        pts.push([toPx(tv), toPy(pv)]);
        if (inflectT === null && P0 < Kcap * 0.5 && pv >= Kcap * 0.5) inflectT = tv;
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 4.2 });

      if (inflectT !== null) {
        ctx.shape(plotLayer, "circle", { cx: toPx(inflectT), cy: toPy(Kcap * 0.5), r: 6.5, fill: "var(--calc-ink-amber)", stroke: "var(--calc-panel)", "stroke-width": 2 });
        lab.callout(ctx, plotLayer, clamp(toPx(inflectT), 160, 480), clamp(toPy(Kcap * 0.5) - 24, 68, 300), `Max growth at K/2 = ${fmt(Kcap * 0.5, 0)}`, {
          bg: "var(--calc-amber-bg)",
          color: "var(--calc-amber-fg)",
          stroke: "var(--calc-ink-amber)",
          fontSize: 12,
        });
      }

      lab.moveHandle(p0Handle, toPx(0), toPy(P0));
      lab.moveHandle(kHandle, toPx(12), toPy(Kcap));

      const maxRate = 0.25 * r * Kcap;
      ctx.status(`Carrying cap K = ${Kcap}: fastest growth hits at P = K/2 = ${fmt(Kcap / 2, 1)}!`);
      lab.addReadout(ctx, [
        ["Start P₀ / Cap K", `${P0} / ${Kcap}`, "var(--calc-ink-teal)"],
        ["Growth Rate r", fmt(r, 2), "var(--calc-ink-blue)"],
        ["Peak Slope rK/4", `${fmt(maxRate, 1)} /yr`, "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.35", label: "Slow r=0.35" },
          { value: "0.65", label: "Medium r=0.65" },
          { value: "1.1", label: "Fast r=1.1" },
        ],
        String(r),
        (v) => { r = Number(v); ctx.sfx.chime(); render(); },
      ),
      ctx.btn("Above Cap (P₀>K)", () => { P0 = Math.min(125, Kcap + 25); ctx.sfx.whoosh(); render(); }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  S.registerUnit("calculus", "u3-hs-calculus", [
    {
      id: "epsilon-delta-squeeze",
      tier: "hs",
      icon: "🔬",
      title: "ε–δ Limit Squeeze",
      prompt: "Drag ε height and δ width to trap every curve point inside the target box!",
      speech: {
        en: "Tighten the delta window inside the epsilon target band to prove the limit exists!",
        fr: "Resserre la fenêtre delta à l'intérieur de la bande epsilon pour prouver l'existence de la limite !",
        zh: "把 δ 区间缩窄，让曲线上所有的点都稳稳落在 ε 目标盒子里！",
        yue: "收窄 δ 區間，等曲線上每一點都穩穩落喺 ε 目標盒入面！",
      },
      biggerIdea: {
        summary: "A limit L exists at a if for every ε height you challenge me with, I can choose a δ width around a (excluding a itself) whose outputs stay inside L ± ε.",
        formula: "∀ε > 0, ∃δ > 0 : 0 < |x − a| < δ ⇒ |f(x) − L| < ε",
        note: "Notice Pinhole still passes because limits ignore the single point x = a!",
      },
      mount: (ctx) => mountEpsilonDeltaSqueeze(K().wrapCtx(ctx)),
    },
    {
      id: "chain-rule-gears",
      tier: "hs",
      icon: "⚙️",
      title: "Power, Product & Chain Rules",
      prompt: "Spin nested chain gears, expand product-rule rectangles u·v, or slice power squares!",
      speech: {
        en: "Spin the nested gears for the chain rule, or switch to product boxes and power slices!",
        fr: "Fais tourner les engrenages de la règle en chaîne, ou explore le produit et les puissances !",
        zh: "转动嵌套齿轮体验链式法则，或切换到乘积法则矩形和幂函数切片！",
        yue: "轉動嵌套齒輪體驗鏈式法則，或者切換去乘積法則長方形同冪函數切片！",
      },
      biggerIdea: {
        summary: "Nested changes multiply (chain rule), growing rectangles add two edge strips (product rule), and expanding xⁿ peels off n outer faces (power rule).",
        formula: "(f∘g)' = f'(g)·g',   (uv)' = u'v + uv',   (xⁿ)' = nxⁿ⁻¹",
        note: "Switch between Chain Gears, Product Box, and Power Slices above!",
      },
      mount: (ctx) => mountChainRuleGears(K().wrapCtx(ctx)),
    },
    {
      id: "lhopital-zero-over-zero",
      tier: "hs",
      icon: "🏁",
      title: "L'Hôpital Race to 0/0",
      prompt: "Slide x → 0 near a 0/0 hole to watch f(x)/g(x) converge to tangent ratio f'(0)/g'(0)!",
      speech: {
        en: "Zoom close to 0/0 and see how the ratio of two shrinking curves matches their tangent slope ratio!",
        fr: "Approche de 0/0 et découvre comment le quotient des courbes suit le quotient de leurs tangentes !",
        zh: "把 x 推近 0/0 未定型，看两个趋零函数的比值怎样等于它们切线斜率之比！",
        yue: "將 x 推近 0/0 不定型，睇下兩個趨零函數嘅比值點樣等於切線斜率比！",
      },
      biggerIdea: {
        summary: "Near a shared root f(a) = g(a) = 0, both curves look like straight tangent lines f'(a)(x−a) and g'(a)(x−a)—so (x−a) cancels and leaves f'(a)/g'(a)!",
        formula: "lim_{x→a} f(x)/g(x) = lim_{x→a} f'(x)/g'(x)",
        note: "Try all three 0/0 races and tap Zoom x = 0.02!",
      },
      mount: (ctx) => mountLhopitalRace(K().wrapCtx(ctx)),
    },
    {
      id: "u-substitution-warp",
      tier: "hs",
      icon: "🌀",
      title: "u-Substitution Area Warp",
      prompt: "Drag bounds [0, b] and watch curved warp u = g(x) preserve the exact shaded area!",
      speech: {
        en: "Pull the integration bound and watch how changing variables u = g(x) reshapes the region without changing its area!",
        fr: "Déplace la borne b et regarde le changement de variable u = g(x) conserver exactement l'aire !",
        zh: "拖动积分上限 b，看换元法 u = g(x) 在拉伸坐标的同时怎样严格保持总面积不变！",
        yue: "拖動積分上限 b，睇下換元法 u = g(x) 拉伸座標嘅同時點樣嚴格保持總面積不變！",
      },
      biggerIdea: {
        summary: "Replacing x with u = g(x) stretches small intervals by du = g'(x)dx. Multiplying f(g(x)) by g'(x) compensates for that stretch so the two shaded areas stay identical!",
        formula: "∫_a^b f(g(x)) g'(x) dx = ∫_{g(a)}^{g(b)} f(u) du",
        note: "Notice how the new u-bounds transform from [0, b] to [g(0), g(b)] automatically!",
      },
      mount: (ctx) => mountUSubstitutionWarp(K().wrapCtx(ctx)),
    },
    {
      id: "integration-by-parts",
      tier: "hs",
      icon: "🧩",
      title: "Integration by Parts Split",
      prompt: "Drag (u, v) along the curve — split rectangle u·v into ∫ u dv and ∫ v du!",
      speech: {
        en: "Split a rectangle cleanly along a curve to see why integration by parts trades one integral for an easier one!",
        fr: "Partage le rectangle le long d'une courbe pour voir l'intégration par parties échanger deux aires !",
        zh: "沿曲线把矩形分成蓝绿两块，一眼看懂分部积分公式其实就是面积拼图！",
        yue: "沿住曲線將長方形分成藍綠兩塊，一眼睇明分部積分其實係面積拼圖！",
      },
      biggerIdea: {
        summary: "Tracing a smooth path (u(t), v(t)) from (0,0) divides the bounding rectangle of area u·v into two complementary regions: ∫ u dv and ∫ v du.",
        formula: "∫ u dv = u·v − ∫ v du",
        note: "This geometric area identity needs zero memorization once you see the rectangle!",
      },
      mount: (ctx) => mountIntegrationByParts(K().wrapCtx(ctx)),
    },
    {
      id: "taylor-polynomial-hug",
      tier: "hs",
      icon: "〰️",
      title: "Taylor Polynomial Hug",
      prompt: "Step degree n = 1..7 and drag center x₀ to watch polynomials hug sin, cos, and eˣ!",
      speech: {
        en: "Add higher polynomial terms and watch the dashed Taylor curve hug waves and exponentials tightly!",
        fr: "Ajoute des degrés au polynôme de Taylor pour qu'il épouse la courbe de plus en plus loin !",
        zh: "提高泰勒多项式的阶数并拖动展开中心 x₀，看多项式怎样紧紧贴合正弦和指数曲线！",
        yue: "提高泰勒多項式嘅階數並拖動展開中心 x₀，睇下多項式點樣緊緊貼合曲線！",
      },
      biggerIdea: {
        summary: "Matching the value, slope, curvature, and higher derivatives at a single center x₀ builds a polynomial that hugs smooth curves across wider and wider neighborhoods.",
        formula: "Pₙ(x) = Σ_{k=0}^n f⁽ᵏ⁾(x₀)(x − x₀)ᵏ / k!",
        note: "Try moving x₀ away from 0 to see the hug shift its sweet spot!",
      },
      mount: (ctx) => mountTaylorPolynomialHug(K().wrapCtx(ctx)),
    },
    {
      id: "improper-integral-tails",
      tier: "hs",
      icon: "🌊",
      title: "Improper Tails ∫₁^∞ x⁻ᵖ dx",
      prompt: "Drag exponent p across p = 1 and push cutoff R → ∞ to separate finite vs infinite tails!",
      speech: {
        en: "Test exponents above and below 1 to see which infinite curve tails hold finite paint!",
        fr: "Teste l'exposant p autour de 1 pour voir quelles queues infinies gardent une aire finie !",
        zh: "在临界值 p = 1 两侧切换指数，看看哪条无穷长的曲线尾巴能围出有限面积！",
        yue: "喺臨界值 p = 1 兩邊切換指數，睇下邊條無窮長嘅曲線尾巴可以圍出有限面積！",
      },
      biggerIdea: {
        summary: "Even though x⁻ᵖ stretches forever, p > 1 shrinks fast enough that ∫₁^∞ x⁻ᵖ dx = 1/(p − 1) is finite. Right at p = 1, ∫ 1/x dx = ln R climbs to infinity!",
        formula: "∫₁^∞ x⁻ᵖ dx = 1/(p − 1) for p > 1,  ∞ for p ≤ 1",
        note: "Drag R to 12 for p = 0.6 vs p = 2.5 and compare the tail growth!",
      },
      mount: (ctx) => mountImproperIntegralTails(K().wrapCtx(ctx)),
    },
    {
      id: "disk-washer-revolution",
      tier: "hs",
      icon: "🥣",
      title: "Arc Length & Solids of Rev",
      prompt: "Spin 3D disks and washers or switch to Arc Length & Surface of Revolution strips!",
      speech: {
        en: "Spin curves into 3D disks and hollow washers, or switch to chord sums for arc length and surface area!",
        fr: "Fais tourner des disques et rondelles 3D, ou mesure la longueur d'arc par cordes successives !",
        zh: "把曲线旋转成三维圆盘与垫圈，或切换到弦长逼近测量弧长和旋转曲面面积！",
        yue: "將曲線轉出立體圓盤同墊圈，或者切換去弦長逼近量度弧長同旋轉曲面面積！",
      },
      biggerIdea: {
        summary: "Disks/washers slice volume into π(R² − r²)Δx coins, while arc length sums tiny Pythagorean chords √(1 + y'²)Δx along the curve.",
        formula: "V = ∫ π(R²−r²)dx,   L = ∫ √(1+y'²)dx",
        note: "Increase slices from 4 to 32 to watch both volume and arc length converge!",
      },
      mount: (ctx) => mountDiskWasherRevolution(K().wrapCtx(ctx)),
    },
    {
      id: "logistic-carrying-capacity",
      tier: "hs",
      icon: "🌿",
      title: "Logistic Carrying Capacity",
      prompt: "Drag starting population P₀ and cap K to watch growth peak right at inflection K/2!",
      speech: {
        en: "Adjust the environment's carrying capacity K and watch population growth slow gracefully near the ceiling!",
        fr: "Ajuste la capacité limite K et observe la courbe logistique ralentir en douceur près du plafond !",
        zh: "拖动初始数量 P₀ 和环境承载上限 K，看逻辑斯蒂曲线在 K/2 处达到最快增速后趋稳！",
        yue: "拖動初始數量 P₀ 同環境承載上限 K，睇下邏輯斯蒂曲線喺 K/2 達到最快增速後回穩！",
      },
      biggerIdea: {
        summary: "When growth slows down as space runs out, dP/dt = rP(1 − P/K) forms an S-curve whose steepest inflection sits right halfway at P = K/2.",
        formula: "dP/dt = rP(1 − P/K),   max slope at P = K/2",
        note: "Tap Above Cap to see overshot populations glide back down toward K!",
      },
      mount: (ctx) => mountLogisticCarryingCapacity(K().wrapCtx(ctx)),
    },
  ]);
})();
