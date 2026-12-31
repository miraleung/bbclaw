/* Unit 4 (Undergraduate): Complex Analysis — Holomorphic Maps, Contours & Residues (9 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const L = window.ComplexLab;
  const { clamp, fmt, fmtComplex, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, drawArrow, clipSegment, buildClippedPath, drawPlane } = L;

  // 4.1: Complex Logarithm Branch Cuts
  function mountLogBranchCuts(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Complex logarithm Log(z) = ln|z| + i Arg(z) across a branch cut slit", "0 0 640 400");
    ctx.stage.append(svg);

    let re = -1.2;
    let im = 0.6;
    let sheet = 0; // -1, 0, +1
    let cutMode = "negReal"; // negReal (-pi, pi] | posReal [0, 2pi)

    const lx = 164, ly = 200, lsc = 50;
    const rx = 476, ry = 200, rsc = 28;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, lx + re * lsc, ly - im * lsc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag z around the origin branch point" },
      onDrag: {
        onMove: (px, py) => {
          let x = clamp((px - lx) / lsc, -2.5, 2.5);
          let y = clamp((py < ly ? ly - py : -(py - ly)) / lsc, -2.8, 2.8);
          if (Math.hypot(x, y) < 0.3) {
            const ang = Math.atan2(y, x) || 0.4;
            x = 0.3 * Math.cos(ang);
            y = 0.3 * Math.sin(ang);
          }
          const prevY = im;
          re = Number(x.toFixed(2));
          im = Number(y.toFixed(2));
          if (cutMode === "negReal" && re < 0) {
            if (prevY >= 0 && im < 0) sheet = clamp(sheet + 1, -1, 1);
            else if (prevY < 0 && im >= 0) sheet = clamp(sheet - 1, -1, 1);
          } else if (cutMode === "posReal" && re > 0) {
            if (prevY < 0 && im >= 0) sheet = clamp(sheet + 1, -1, 1);
            else if (prevY >= 0 && im < 0) sheet = clamp(sheet - 1, -1, 1);
          }
          ctx.sfx.tone(240 + Math.abs(sheet) * 80, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "z-plane (Branch Cut)");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "w = log(z) Horizontal Strips");

      drawPlane(ctx, drawLayer, lx, ly, lsc, 2.6, 3.0, { unitCircle: true });
      drawPlane(ctx, drawLayer, rx, ry, rsc, 4.4, 5.2, { xLabel: "ln|z|", yLabel: "arg(z)" });

      // Branch cut slit
      if (cutMode === "negReal") {
        ctx.shape(drawLayer, "line", { x1: lx, y1: ly, x2: 28, y2: ly, stroke: "var(--cx-coral)", "stroke-width": 4, "stroke-dasharray": "6 4" });
      } else {
        ctx.shape(drawLayer, "line", { x1: lx, y1: ly, x2: 300, y2: ly, stroke: "var(--cx-coral)", "stroke-width": 4, "stroke-dasharray": "6 4" });
      }
      ctx.shape(drawLayer, "circle", { cx: lx, cy: ly, r: 5, fill: "var(--cx-coral)" });

      const r = Math.max(0.2, Math.hypot(re, im));
      const u = Math.log(r);
      let baseArg = Math.atan2(im, re);
      if (cutMode === "posReal" && baseArg < 0) baseArg += 2 * Math.PI;
      const vPrincipal = baseArg;
      const vSheet = baseArg + sheet * 2 * Math.PI;

      // Show Riemann sheets k=-1, 0, +1 in w-plane
      for (const s of [-1, 0, 1]) {
        const wy = clamp(ry - (baseArg + s * 2 * Math.PI) * rsc * 0.55, 44, 356);
        const wx = clamp(rx + u * rsc, 344, 608);
        ctx.shape(drawLayer, "circle", {
          cx: wx, cy: wy, r: s === sheet ? 8 : 5,
          fill: s === sheet ? "var(--cx-amber)" : "var(--cx-muted)",
          opacity: s === sheet ? 1 : 0.45,
        });
      }

      drawArrow(ctx, drawLayer, lx, ly, lx + re * lsc, ly - im * lsc, "var(--cx-amber)", 4);
      moveHandle(zH, lx + re * lsc, ly - im * lsc, "var(--cx-amber)");

      setStatus(ctx, `Sheet k=${sheet}: crossing the red cut jumps arg by 2π!`, sheet !== 0 ? "good" : "");
      addReadout(ctx, [
        ["Input z", fmtComplex(re, im), "var(--cx-amber)"],
        ["Principal Log", fmtComplex(u, vPrincipal), "var(--cx-mint)"],
        ["Riemann Sheet k", `${sheet} (Im = ${fmt(vSheet)})`, "var(--cx-violet)"],
        ["Branch Cut", cutMode === "negReal" ? "(−∞, 0]" : "[0, +∞)"],
      ]);
    }

    const cutChips = ctx.chipGroup(
      [
        ["negReal", "Cut (−∞, 0]"],
        ["posReal", "Cut [0, +∞)"],
      ],
      cutMode,
      (v) => { cutMode = v; sheet = 0; render(); },
    );
    ctrlRow(ctx, [cutChips]);
    ctrlRow(ctx, [
      ctx.btn("Loop +1 Sheet", () => { sheet = clamp(sheet + 1, -1, 1); ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Reset Principal k=0", () => { sheet = 0; re = -1.2; im = 0.6; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  // 4.2: Cauchy-Riemann Conformality
  function mountCauchyRiemann(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Cauchy-Riemann check comparing holomorphic z^2 against non-holomorphic conjugate or shear", "0 0 640 400");
    ctx.stage.append(svg);

    let z0 = [0.8, 0.7];
    let fnMode = "holo"; // holo: z^2 | conj: z̄ | shear: x + 2iy
    const lx = 164, ly = 200, rx = 476, ry = 200, sc = 56;

    const defs = ctx.shape(svg, "defs", {});
    const crClip = ctx.shape(defs, "clipPath", { id: "cx-cr-clip" });
    ctx.shape(crClip, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const outClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-cr-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function mapPt(x, y) {
      if (fnMode === "holo") return [x * x - y * y, 2 * x * y];
      if (fnMode === "conj") return [x, -y];
      return [x, 2 * y];
    }

    const zH = ctx.handle(handleLayer, lx + z0[0] * sc, ly - z0[1] * sc, {
      color: "var(--cx-amber)", r: 11, hitR: 24, label: "z", pulse: true,
      attrs: { "aria-label": "Drag local infinitesimal square probe in z-plane" },
      onDrag: {
        onMove: (px, py) => {
          z0 = [clamp(Math.round(((px - lx) / sc) * 20) / 20, -1.6, 1.6), clamp(Math.round(((ly - py) / sc) * 20) / 20, -1.8, 1.8)];
          ctx.sfx.tone(250 + Math.hypot(z0[0], z0[1]) * 50, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      outClipped.replaceChildren();

      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Tiny Square at z₀");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, fnMode === "holo" ? "w = z² (Holomorphic)" : fnMode === "conj" ? "w = z̄ (Flips Orientation)" : "w = x + 2iy (Squashed!)");

      drawPlane(ctx, drawLayer, lx, ly, sc, 2.4, 2.7);
      drawPlane(ctx, outClipped, rx, ry, sc, 2.4, 2.7, { xLabel: "u", yLabel: "v" });

      const d = 0.28;
      const sq = [[z0[0], z0[1]], [z0[0] + d, z0[1]], [z0[0] + d, z0[1] + d], [z0[0], z0[1] + d]];
      const wSq = sq.map(([x, y]) => mapPt(x, y));

      ctx.shape(drawLayer, "polygon", {
        points: sq.map(([x, y]) => `${(lx + x * sc).toFixed(1)},${(ly - y * sc).toFixed(1)}`).join(" "),
        fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.5,
      });
      drawArrow(ctx, drawLayer, lx + sq[0][0] * sc, ly - sq[0][1] * sc, lx + sq[1][0] * sc, ly - sq[1][1] * sc, "var(--cx-blue)", 3.5);
      drawArrow(ctx, drawLayer, lx + sq[0][0] * sc, ly - sq[0][1] * sc, lx + sq[3][0] * sc, ly - sq[3][1] * sc, "var(--cx-coral)", 3.5);

      ctx.shape(outClipped, "polygon", {
        points: wSq.map(([u, v]) => `${(rx + u * sc).toFixed(1)},${(ry - v * sc).toFixed(1)}`).join(" "),
        fill: fnMode === "holo" ? "var(--cx-mint-fill)" : "var(--cx-coral-fill)",
        stroke: fnMode === "holo" ? "var(--cx-mint)" : "var(--cx-coral)",
        "stroke-width": 2.5,
      });
      drawArrow(ctx, outClipped, rx + wSq[0][0] * sc, ry - wSq[0][1] * sc, rx + wSq[1][0] * sc, ry - wSq[1][1] * sc, "var(--cx-blue)", 3.5);
      drawArrow(ctx, outClipped, rx + wSq[0][0] * sc, ry - wSq[0][1] * sc, rx + wSq[3][0] * sc, ry - wSq[3][1] * sc, "var(--cx-coral)", 3.5);

      moveHandle(zH, lx + z0[0] * sc, ly - z0[1] * sc, "var(--cx-amber)");

      const [x, y] = z0;
      const ux = fnMode === "holo" ? 2 * x : 1;
      const uy = fnMode === "holo" ? -2 * y : 0;
      const vx = fnMode === "holo" ? 2 * y : 0;
      const vy = fnMode === "holo" ? 2 * x : fnMode === "conj" ? -1 : 2;
      const crPass = Math.abs(ux - vy) < 1e-6 && Math.abs(uy + vx) < 1e-6;

      setStatus(ctx, crPass ? "Cauchy-Riemann holds: tiny square stays a true rotated square!" : "Cauchy-Riemann fails: angles shear or flip!", crPass ? "good" : "warn");
      addReadout(ctx, [
        ["u_x vs v_y", `${fmt(ux, 1)} vs ${fmt(vy, 1)}`, crPass ? "var(--cx-mint)" : "var(--cx-coral)"],
        ["u_y vs −v_x", `${fmt(uy, 1)} vs ${fmt(-vx, 1)}`, crPass ? "var(--cx-mint)" : "var(--cx-coral)"],
        ["CR Equations", crPass ? "Satisfied ✓" : "Broken ✗"],
        ["Angle Between", fnMode === "holo" ? "90° (CCW)" : fnMode === "conj" ? "90° (Flipped CW)" : "Anisotropic Shear"],
      ]);
    }

    const modeChips = ctx.chipGroup(
      [
        ["holo", "z² (Holomorphic)"],
        ["conj", "z̄ (Anti-holo)"],
        ["shear", "x + 2iy (Non-CR)"],
      ],
      fnMode,
      (v) => { fnMode = v; render(); },
    );
    ctrlRow(ctx, [modeChips]);

    render();
  }

  // 4.3 (preserved existing): Conformal Maps: z^2, 1/z, Mobius
  function mountMobiusConformal(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Conformal complex maps z squared, 1/z, and Mobius preserving 90 degree corners", "0 0 640 400");
    ctx.stage.append(svg);

    let z0Re = 0.9, z0Im = 0.6, mapKind = "sq", probeShape = "grid";
    const lx = 164, ly = 200, rx = 476, ry = 200, sc = 52;

    const defs = ctx.shape(svg, "defs", {});
    const wClip = ctx.shape(defs, "clipPath", { id: "cx-w-clip" });
    ctx.shape(wClip, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const wClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-w-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const half = 0.45, minPoleDist = half + 0.27;
    function guardCenter(re, im) {
      let a = clamp(re, -1.9, 1.9), b = clamp(im, -2.1, 2.1);
      if (mapKind === "inv") {
        const d = Math.hypot(a, b);
        if (d < minPoleDist) {
          const ang = d > 1e-4 ? Math.atan2(b, a) : 0.6;
          a = minPoleDist * Math.cos(ang);
          b = minPoleDist * Math.sin(ang);
        }
      } else if (mapKind === "mobius") {
        const dx = a + 1, dy = b, d = Math.hypot(dx, dy);
        if (d < minPoleDist) {
          const ang = d > 1e-4 ? Math.atan2(dy, dx) : 0.6;
          a = -1 + minPoleDist * Math.cos(ang);
          b = minPoleDist * Math.sin(ang);
        }
      }
      return [Number(a.toFixed(2)), Number(b.toFixed(2))];
    }

    function evalMap(x, y) {
      if (mapKind === "sq") return [x * x - y * y, 2 * x * y];
      if (mapKind === "inv") {
        const d2 = x * x + y * y;
        return d2 < 0.04 ? null : [x / d2, -y / d2];
      }
      const numRe = x - 1, numIm = y, denRe = x + 1, denIm = y, d2 = denRe * denRe + denIm * denIm;
      return d2 < 0.04 ? null : [(numRe * denRe + numIm * denIm) / d2, (numIm * denRe - numRe * denIm) / d2];
    }

    const zHandle = ctx.handle(handleLayer, lx + z0Re * sc, ly - z0Im * sc, {
      color: "var(--cx-amber)", r: 11, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag conformal probe grid in the z-plane" },
      onDrag: {
        onMove: (px, py) => {
          [z0Re, z0Im] = guardCenter((px - lx) / sc, (py < ly ? ly - py : -(py - ly)) / sc);
          ctx.sfx.tone(250 + Math.hypot(z0Re, z0Im) * 60, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      wClipped.replaceChildren();
      [z0Re, z0Im] = guardCenter(z0Re, z0Im);

      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Input z-plane (drag probe)");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, `Output w = ${mapKind === "sq" ? "z²" : mapKind === "inv" ? "1/z" : "(z−1)/(z+1)"}`);

      drawPlane(ctx, drawLayer, lx, ly, sc, 2.5, 2.8);
      drawPlane(ctx, wClipped, rx, ry, sc, 2.5, 2.8, { xLabel: "u", yLabel: "v" });

      if (mapKind === "inv") ctx.shape(drawLayer, "text", { x: lx, y: ly + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cx-coral)" }, "×");
      else if (mapKind === "mobius") ctx.shape(drawLayer, "text", { x: lx - sc, y: ly + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cx-coral)" }, "×");

      const curves = [];
      if (probeShape === "grid") {
        [-half, 0, half].forEach((off, idx) => {
          const ptsH = [], ptsV = [];
          for (let s = 0; s <= 18; s++) {
            const u = -half + (2 * half * s) / 18;
            ptsH.push([z0Re + u, z0Im + off]);
            ptsV.push([z0Re + off, z0Im + u]);
          }
          curves.push({ pts: ptsH, color: idx === 1 ? "var(--cx-mint)" : "var(--cx-blue)", w: idx === 1 ? 3 : 2 });
          curves.push({ pts: ptsV, color: idx === 1 ? "var(--cx-coral)" : "var(--cx-violet)", w: idx === 1 ? 3 : 2 });
        });
      } else {
        const ptsC = [], ptsH = [], ptsV = [];
        for (let s = 0; s <= 40; s++) {
          const ang = (2 * Math.PI * s) / 40;
          ptsC.push([z0Re + half * Math.cos(ang), z0Im + half * Math.sin(ang)]);
        }
        for (let s = 0; s <= 16; s++) {
          const u = -half + (2 * half * s) / 16;
          ptsH.push([z0Re + u, z0Im]);
          ptsV.push([z0Re, z0Im + u]);
        }
        curves.push({ pts: ptsC, color: "var(--cx-blue)", w: 2.5 });
        curves.push({ pts: ptsH, color: "var(--cx-mint)", w: 2.8 });
        curves.push({ pts: ptsV, color: "var(--cx-coral)", w: 2.8 });
      }

      for (const c of curves) {
        const inPts = c.pts.map(([x, y]) => `${(lx + x * sc).toFixed(1)},${(ly - y * sc).toFixed(1)}`).join(" ");
        const mappedPts = c.pts.map(([x, y]) => {
          const res = evalMap(x, y);
          return res ? [rx + res[0] * sc, ry - res[1] * sc] : null;
        });
        const outD = buildClippedPath(mappedPts, 340, 40, 612, 360, 140);
        ctx.shape(drawLayer, "polyline", { points: inPts, fill: "none", stroke: c.color, "stroke-width": c.w });
        if (outD) ctx.shape(wClipped, "path", { d: outD, fill: "none", stroke: c.color, "stroke-width": c.w, "stroke-linecap": "round" });
      }

      const [wu, wv] = evalMap(z0Re, z0Im) || [0, 0];
      const wx = rx + wu * sc, wy = ry - wv * sc;
      if (wx >= 342 && wx <= 610 && wy >= 42 && wy <= 358) {
        ctx.shape(wClipped, "circle", { cx: wx, cy: wy, r: 6.5, fill: "var(--cx-amber)" });
      }

      moveHandle(zHandle, lx + z0Re * sc, ly - z0Im * sc, "var(--cx-amber)");
      setStatus(ctx, "Lines curve, yet 90° grid intersections stay 90°!", "good");
      addReadout(ctx, [
        ["Center z₀", fmtComplex(z0Re, z0Im), "var(--cx-amber)"],
        ["Mapped w = f(z₀)", fmtComplex(wu, wv), "var(--cx-blue)"],
        ["Map f(z)", mapKind === "sq" ? "z²" : mapKind === "inv" ? "1/z (|z|≥0.25)" : "(z−1)/(z+1)"],
        ["Angle Match", mapKind === "sq" && Math.hypot(z0Re, z0Im) < 0.05 ? "Doubled at z=0" : "90° → 90° Conformal"],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([["sq", "z²"], ["inv", "1/z"], ["mobius", "(z−1)/(z+1)"]], mapKind, (v) => { mapKind = v; render(); })]);
    ctrlRow(ctx, [ctx.chipGroup([["grid", "Probe: Grid"], ["circle", "Probe: Circle"]], probeShape, (v) => { probeShape = v; render(); })]);
    render();
  }

  // 4.4: Joukowsky Airfoil Map
  function mountJoukowskyAirfoil(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Joukowsky transformation w = z + 1/z sculpting a circle into an aerodynamic airfoil", "0 0 640 400");
    ctx.stage.append(svg);

    let muRe = -0.14;
    let muIm = 0.16;
    const lx = 164, ly = 200, rx = 476, ry = 200, sc = 52;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const muH = ctx.handle(handleLayer, lx + muRe * sc, ly - muIm * sc, {
      color: "var(--cx-amber)", r: 11, hitR: 25, label: "μ", pulse: true,
      attrs: { "aria-label": "Drag circle center mu to morph airfoil thickness and camber" },
      onDrag: {
        onMove: (px, py) => {
          muRe = clamp(Math.round(((px - lx) / sc) * 50) / 50, -0.45, -0.02);
          muIm = clamp(Math.round(((ly - py) / sc) * 50) / 50, -0.45, 0.45);
          ctx.sfx.tone(240 + Math.hypot(muRe, muIm) * 180, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "z-plane Circle through z = 1");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "w = z + 1/z Airfoil");

      drawPlane(ctx, drawLayer, lx, ly, sc, 2.3, 2.6);
      drawPlane(ctx, drawLayer, rx, ry, sc * 0.9, 2.5, 2.8, { xLabel: "u", yLabel: "v" });

      const rad = Math.hypot(1 - muRe, -muIm);
      const zPts = [], wPts = [];
      for (let i = 0; i <= 96; i++) {
        const th = (2 * Math.PI * i) / 96;
        const zx = muRe + rad * Math.cos(th);
        const zy = muIm + rad * Math.sin(th);
        zPts.push(`${(lx + zx * sc).toFixed(1)},${(ly - zy * sc).toFixed(1)}`);
        const r2 = Math.max(0.05, zx * zx + zy * zy);
        const wx = zx + zx / r2;
        const wy = zy - zy / r2;
        wPts.push(`${clamp(rx + wx * sc * 0.9, 344, 608).toFixed(1)},${clamp(ry - wy * sc * 0.9, 44, 356).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polygon", { points: zPts.join(" "), fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "circle", { cx: lx + sc, cy: ly, r: 5, fill: "var(--cx-coral)" });
      ctx.shape(drawLayer, "polygon", { points: wPts.join(" "), fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", "stroke-width": 2.8 });

      moveHandle(muH, lx + muRe * sc, ly - muIm * sc, "var(--cx-amber)");

      setStatus(ctx, `Camber μ_y=${fmt(muIm)}, Thickness |μ_x|=${fmt(Math.abs(muRe))}`, "good");
      addReadout(ctx, [
        ["Center μ", fmtComplex(muRe, muIm), "var(--cx-amber)"],
        ["Circle Radius R", fmt(rad, 3), "var(--cx-mint)"],
        ["Tail Cusp", "w(1) = 2 + 0i (f′(1)=0)", "var(--cx-coral)"],
        ["Wing Shape", Math.abs(muIm) < 0.03 ? "Symmetric" : muIm > 0 ? "Positive Camber" : "Inverted Camber"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Classic Wing", () => { muRe = -0.14; muIm = 0.16; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Symmetric", () => { muRe = -0.18; muIm = 0.0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Flat Plate", () => { muRe = -0.02; muIm = 0.0; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 4.5 (preserved existing): Cauchy Contour & Poles
  function mountCauchyContour(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Cauchy contour loop winding around poles at -1 and +1", "0 0 640 400");
    ctx.stage.append(svg);

    let cxLoop = -1.0, cyLoop = 0.22, radius = 0.72, orient = 1, fnKind = "sym";
    const ox = 320, oy = 200, sc = 76;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function guardLoop() {
      cxLoop = clamp(cxLoop, -2.1, 2.1);
      cyLoop = clamp(cyLoop, -1.25, 1.25);
      radius = clamp(radius, 0.35, 1.65);
      for (const px of [-1, 1]) {
        const d = Math.hypot(cxLoop - px, cyLoop);
        if (Math.abs(d - radius) < 0.14) {
          if (radius < 1.5) radius = Number((d + 0.16).toFixed(2));
          else radius = Number(Math.max(0.35, d - 0.16).toFixed(2));
        }
      }
      radius = clamp(radius, 0.35, 1.65);
    }

    const centerHandle = ctx.handle(handleLayer, ox + cxLoop * sc, oy - cyLoop * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "γ", pulse: true,
      attrs: { "aria-label": "Drag circular contour center" },
      onDrag: {
        onMove: (px, py) => {
          cxLoop = Math.round(((px - ox) / sc) * 20) / 20;
          cyLoop = Math.round(((oy - py) / sc) * 20) / 20;
          guardLoop();
          ctx.sfx.tone(240 + Math.hypot(cxLoop, cyLoop) * 60, 0.04);
          render();
        },
      },
    });

    const radHandle = ctx.handle(handleLayer, ox + (cxLoop + radius) * sc, oy - cyLoop * sc, {
      color: "var(--cx-blue)", r: 11, hitR: 24, label: "R",
      attrs: { "aria-label": "Drag contour radius R" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc - cxLoop;
          const dy = (oy - py) / sc - cyLoop;
          radius = Math.round(Math.hypot(dx, dy) * 20) / 20;
          guardLoop();
          ctx.sfx.tone(300 + radius * 120, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      guardLoop();
      drawPlane(ctx, drawLayer, ox, oy, sc, 3.6, 2.2);

      const resMinus = fnKind === "sym" ? -0.5 : 2.0;
      const resPlus = fnKind === "sym" ? 0.5 : 1.0;
      const dMinus = Math.hypot(cxLoop + 1, cyLoop);
      const dPlus = Math.hypot(cxLoop - 1, cyLoop);
      const wMinus = dMinus < radius ? orient : 0;
      const wPlus = dPlus < radius ? orient : 0;
      const resSum = wMinus * resMinus + wPlus * resPlus;

      const lcx = ox + cxLoop * sc, lcy = oy - cyLoop * sc, lr = radius * sc;
      ctx.shape(drawLayer, "circle", { cx: lcx, cy: lcy, r: lr, fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", "stroke-width": 3 });
      const dir = orient > 0 ? -1 : 1;
      drawArrow(ctx, drawLayer, lcx - dir * 16, lcy - lr, lcx + dir * 18, lcy - lr, "var(--cx-blue)", 3.5);
      drawArrow(ctx, drawLayer, lcx + dir * 16, lcy + lr, lcx - dir * 18, lcy + lr, "var(--cx-blue)", 3.5);

      for (const [poleX, label, inside, resVal] of [
        [-1, "−1", wMinus !== 0, resMinus],
        [1, "+1", wPlus !== 0, resPlus],
      ]) {
        const px = ox + poleX * sc;
        ctx.shape(drawLayer, "circle", { cx: px, cy: oy, r: 12, fill: inside ? "var(--cx-coral-fill)" : "var(--cx-panel)", stroke: "var(--cx-coral)", "stroke-width": 2.4 });
        ctx.shape(drawLayer, "line", { x1: px - 5, y1: oy - 5, x2: px + 5, y2: oy + 5, stroke: "var(--cx-coral)", "stroke-width": 2.4, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "line", { x1: px + 5, y1: oy - 5, x2: px - 5, y2: oy + 5, stroke: "var(--cx-coral)", "stroke-width": 2.4, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "text", { x: px, y: oy + 29, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cx-ink)" }, `z=${label} (Res ${fmt(resVal, 1)})`);
      }

      moveHandle(centerHandle, lcx, lcy, "var(--cx-amber)");
      moveHandle(radHandle, clamp(lcx + lr, 28, 612), lcy, "var(--cx-blue)");

      if (wMinus === 0 && wPlus === 0) setStatus(ctx, "Holomorphic inside γ: ∮ f(z)dz = 0!", "good");
      else if (Math.abs(resSum) < 1e-6) setStatus(ctx, "Opposite residues cancel: ∮ f(z)dz = 0!", "good");
      else setStatus(ctx, `∮ f(z)dz = ${fmt(2 * Math.PI * resSum)}i (${fmt(resSum, 1)}·2πi)`, "");

      addReadout(ctx, [
        ["Contour γ", `${fmtComplex(cxLoop, cyLoop)} (R=${fmt(radius)})`, "var(--cx-blue)"],
        ["Winding n(−1, +1)", `${wMinus}, ${wPlus}`, "var(--cx-coral)"],
        ["Σ n·Res", fmt(resSum, 2), "var(--cx-amber)"],
        ["∮ f(z) dz", `${fmt(2 * Math.PI * resSum, 3)} i`],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([["sym", "1/(z²−1)"], ["asym", "2/(z+1)+1/(z−1)"]], fnKind, (v) => { fnKind = v; render(); })]);
    ctrlRow(ctx, [
      ctx.btn("Wrap −1", () => { cxLoop = -1; cyLoop = 0.22; radius = 0.72; ctx.sfx.chime(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Wrap +1", () => { cxLoop = 1; cyLoop = 0.22; radius = 0.72; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Wrap Both", () => { cxLoop = 0; cyLoop = 0.22; radius = 1.45; ctx.sfx.win(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn(orient > 0 ? "↺ CCW (+1)" : "↻ CW (−1)", (ev) => {
        orient = -orient;
        ev.currentTarget.textContent = orient > 0 ? "↺ CCW (+1)" : "↻ CW (−1)";
        ctx.sfx.whoosh();
        render();
      }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 4.6: Winding Numbers & Argument Principle
  function mountArgumentPrinciple(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Argument principle showing f(z)=(z-z0)/(z-p0) image loop winding around w=0", "0 0 640 400");
    ctx.stage.append(svg);

    let z0 = [0.4, 0.3];
    let p0 = [-1.4, -0.2];
    const lx = 164, ly = 200, rx = 476, ry = 200, sc = 62;

    const defs = ctx.shape(svg, "defs", {});
    const apClip = ctx.shape(defs, "clipPath", { id: "cx-ap-clip" });
    ctx.shape(apClip, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const outClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-ap-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function guardUnit(pt) {
      const r = Math.hypot(pt[0], pt[1]);
      if (Math.abs(r - 1) < 0.14) {
        const s = r >= 1 ? 1.16 : 0.84;
        const a = Math.atan2(pt[1], pt[0]);
        return [Number((s * Math.cos(a)).toFixed(2)), Number((s * Math.sin(a)).toFixed(2))];
      }
      return [Number(clamp(pt[0], -1.8, 1.8).toFixed(2)), Number(clamp(pt[1], -1.8, 1.8).toFixed(2))];
    }

    const zH = ctx.handle(handleLayer, lx + z0[0] * sc, ly - z0[1] * sc, {
      color: "var(--cx-mint)", r: 11, hitR: 24, label: "z₀", pulse: true,
      attrs: { "aria-label": "Drag zero z0 inside or outside unit circle" },
      onDrag: { onMove: (px, py) => { z0 = guardUnit([(px - lx) / sc, (ly - py) / sc]); ctx.sfx.tone(260, 0.04); render(); } },
    });
    const pH = ctx.handle(handleLayer, lx + p0[0] * sc, ly - p0[1] * sc, {
      color: "var(--cx-coral)", r: 11, hitR: 24, label: "p₀",
      attrs: { "aria-label": "Drag pole p0 inside or outside unit circle" },
      onDrag: { onMove: (px, py) => { p0 = guardUnit([(px - lx) / sc, (ly - py) / sc]); ctx.sfx.tone(320, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      outClipped.replaceChildren();

      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Unit Loop |z| = 1");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Image Curve f(γ) around 0");

      drawPlane(ctx, drawLayer, lx, ly, sc, 2.0, 2.3, { unitCircle: true });
      drawPlane(ctx, outClipped, rx, ry, sc * 0.7, 2.9, 3.3, { xLabel: "u", yLabel: "v" });

      const wPts = [];
      for (let i = 0; i <= 96; i++) {
        const th = (2 * Math.PI * i) / 96;
        const z = [Math.cos(th), Math.sin(th)];
        const w = L.cDiv(L.cSub(z, z0), L.cSub(z, p0), [1, 0]);
        wPts.push([rx + w[0] * sc * 0.7, ry - w[1] * sc * 0.7]);
      }
      const d = buildClippedPath(wPts, 340, 40, 612, 360, 140);
      if (d) ctx.shape(outClipped, "path", { d, fill: "none", stroke: "var(--cx-amber)", "stroke-width": 3 });
      ctx.shape(outClipped, "circle", { cx: rx, cy: ry, r: 6, fill: "var(--cx-violet)" });

      moveHandle(zH, lx + z0[0] * sc, ly - z0[1] * sc, "var(--cx-mint)");
      moveHandle(pH, lx + p0[0] * sc, ly - p0[1] * sc, "var(--cx-coral)");

      const N = L.cAbs(z0) < 1 ? 1 : 0;
      const P = L.cAbs(p0) < 1 ? 1 : 0;
      const wind = N - P;

      setStatus(ctx, `N=${N} zero, P=${P} pole inside ⇒ f(γ) winds ${wind}× around 0!`, wind !== 0 ? "good" : "");
      addReadout(ctx, [
        ["Zeros Inside (N)", String(N), "var(--cx-mint)"],
        ["Poles Inside (P)", String(P), "var(--cx-coral)"],
        ["Winding N − P", `${wind} (${wind >= 0 ? "CCW" : "CW"})`, "var(--cx-amber)"],
        ["Integral / 2πi", String(wind)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1 Zero (N−P = +1)", () => { z0 = [0.3, 0.2]; p0 = [-1.4, 0]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("1 Pole (N−P = −1)", () => { z0 = [1.5, 0.2]; p0 = [0.2, -0.3]; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Cancel (N−P = 0)", () => { z0 = [0.4, 0.3]; p0 = [-0.4, -0.3]; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 4.7: Taylor vs Laurent Series Annuli
  function mountTaylorVsLaurent(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Taylor disk |z| < |a| vs Laurent outer annulus |z| > |a| for 1/(z - a)", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [1.4, 0.5];
    let z = [0.7, 0.4];
    let deg = 5;

    const ox = 320, oy = 200, sc = 56;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const aH = ctx.handle(handleLayer, ox + a[0] * sc, oy - a[1] * sc, {
      color: "var(--cx-coral)", r: 11, hitR: 24, label: "a",
      attrs: { "aria-label": "Drag pole a of f(z) = 1/(z - a)" },
      onDrag: {
        onMove: (px, py) => {
          a = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.2, 2.2)];
          if (L.cAbs(a) < 0.6) a = [0.6, 0.3];
          ctx.sfx.tone(240 + L.cAbs(a) * 55, 0.04);
          render();
        },
      },
    });
    const zH = ctx.handle(handleLayer, ox + z[0] * sc, oy - z[1] * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag evaluation point z inside Taylor disk or Laurent annulus" },
      onDrag: {
        onMove: (px, py) => {
          z = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.9, 2.9), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.6, 2.6)];
          if (L.cAbs(L.cSub(z, a)) < 0.25) z = [z[0] + 0.3, z[1]];
          ctx.sfx.tone(300 + L.cAbs(z) * 55, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4.8, 3.2);

      const rA = L.cAbs(a);
      const rZ = L.cAbs(z);
      const inTaylor = rZ < rA;

      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: rA * sc, fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "circle", { cx: ox + a[0] * sc, cy: oy - a[1] * sc, r: 9, fill: "var(--cx-coral-fill)", stroke: "var(--cx-coral)", "stroke-width": 2 });

      const exact = L.cDiv([1, 0], L.cSub(z, a), [0, 0]);
      let approx = [0, 0];
      if (inTaylor) {
        // -1/a * sum_{k=0}^deg (z/a)^k
        const ratio = L.cDiv(z, a, [0, 0]);
        let term = [1, 0];
        let sum = [0, 0];
        for (let k = 0; k <= deg; k++) {
          sum = L.cAdd(sum, term);
          term = L.cMul(term, ratio);
        }
        approx = L.cDiv(L.cMul([-1, 0], sum), a, [0, 0]);
      } else {
        // sum_{k=0}^deg a^k / z^{k+1}
        let sum = [0, 0];
        let num = [1, 0];
        let den = [...z];
        for (let k = 0; k <= deg; k++) {
          sum = L.cAdd(sum, L.cDiv(num, den, [0, 0]));
          num = L.cMul(num, a);
          den = L.cMul(den, z);
        }
        approx = sum;
      }

      const err = L.cAbs(L.cSub(exact, approx));
      moveHandle(aH, ox + a[0] * sc, oy - a[1] * sc, "var(--cx-coral)");
      moveHandle(zH, ox + z[0] * sc, oy - z[1] * sc, "var(--cx-amber)");

      setStatus(ctx, inTaylor ? `|z|<|a|: Taylor series converges (err ${fmt(err, 3)})!` : `|z|>|a|: Laurent 1/zⁿ series converges (err ${fmt(err, 3)})!`, err < 0.08 ? "good" : "");
      addReadout(ctx, [
        ["Region", inTaylor ? "Taylor Disk |z| < |a|" : "Laurent Annulus |z| > |a|", inTaylor ? "var(--cx-mint)" : "var(--cx-blue)"],
        ["Exact 1/(z−a)", fmtComplex(exact[0], exact[1]), "var(--cx-coral)"],
        [`Partial Sum (N=${deg})`, fmtComplex(approx[0], approx[1]), "var(--cx-amber)"],
        ["Truncation Error", fmt(err, 4)],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([2, 4, 7, 12].map((d) => [String(d), `N=${d}`]), String(deg), (v) => { deg = Number(v); render(); })]);
    ctrlRow(ctx, [
      ctx.btn("Inside Disk (Taylor)", () => { z = [0.5, 0.2]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Outside Ring (Laurent)", () => { z = [2.2, 0.8]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 4.8: Residue Theorem & Real Integrals
  function mountResidueTheorem(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Upper half-plane semicircle contour evaluating real integral via one residue", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 0.6;
    let b = 1.0;
    const ox = 320, oy = 250, sc = 64;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pH = ctx.handle(handleLayer, ox + a * sc, oy - b * sc, {
      color: "var(--cx-coral)", r: 12, hitR: 25, label: "p", pulse: true,
      attrs: { "aria-label": "Drag pole p = a + ib inside upper half-plane semicircle" },
      onDrag: {
        onMove: (px, py) => {
          a = clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.6, 1.6);
          b = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.4, 2.0);
          ctx.sfx.tone(240 + b * 110, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4.2, 3.2);

      const R = 2.8 * sc;
      // Upper semicircle contour
      ctx.shape(drawLayer, "path", {
        d: `M ${ox - R} ${oy} L ${ox + R} ${oy} A ${R} ${R} 0 0 0 ${ox - R} ${oy} Z`,
        fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", "stroke-width": 2.8,
      });

      const px = ox + a * sc, py = oy - b * sc, qy = oy + b * sc;
      ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 9, fill: "var(--cx-coral-fill)", stroke: "var(--cx-coral)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "circle", { cx: px, cy: qy, r: 6, fill: "var(--cx-muted)", opacity: 0.65 });
      ctx.shape(drawLayer, "text", { x: px + 14, y: qy + 4, "font-size": 11.5, "font-weight": 800, fill: "var(--cx-muted)" }, "p̄ (outside)");

      moveHandle(pH, px, py, "var(--cx-coral)");

      const integralVal = Math.PI / b;
      const resImag = -1 / (2 * b);
      setStatus(ctx, `Only upper pole counts: ∫ dx/((x−a)²+b²) = π/b = ${fmt(integralVal, 3)}!`, "good");
      addReadout(ctx, [
        ["Upper Pole p", fmtComplex(a, b), "var(--cx-coral)"],
        ["Res(f, a+ib)", `0 ${resImag < 0 ? "−" : "+"} ${fmt(Math.abs(resImag), 3)}i`, "var(--cx-violet)"],
        ["2πi · Res", fmt(integralVal, 4), "var(--cx-amber)"],
        ["Real Integral", `π / ${fmt(b, 1)} = ${fmt(integralVal, 4)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("p = i (∫ = π)", () => { a = 0; b = 1.0; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("p = 1 + 0.5i (2π)", () => { a = 1.0; b = 0.5; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("p = −1 + 2i (π/2)", () => { a = -1.0; b = 2.0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 4.9: Maximum Modulus Principle
  function mountMaxModulus(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Maximum modulus principle showing |f(z)| attains its peak on the boundary circle", "0 0 640 400");
    ctx.stage.append(svg);

    let z = [0.3, 0.2];
    let c = [0.6, 0.4];
    const ox = 320, oy = 200, sc = 110;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, ox + z[0] * sc, oy - z[1] * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag probe z inside the unit disk" },
      onDrag: {
        onMove: (px, py) => {
          let x = (px - ox) / sc, y = (oy - py) / sc;
          const r = Math.hypot(x, y);
          if (r > 1) { x /= r; y /= r; }
          z = [Number(x.toFixed(2)), Number(y.toFixed(2))];
          ctx.sfx.tone(240 + Math.hypot(...L.cAdd(L.cMul(z, z), c)) * 90, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.2, 1.4, { unitCircle: true });

      // Highlight boundary maximum point on |z|=1
      let bestAng = 0, bestVal = -1;
      for (let i = 0; i <= 180; i++) {
        const th = (2 * Math.PI * i) / 180;
        const w = L.cAdd(L.cPowInt([Math.cos(th), Math.sin(th)], 2), c);
        const m = L.cAbs(w);
        if (m > bestVal) { bestVal = m; bestAng = th; }
      }

      const maxBx = ox + Math.cos(bestAng) * sc, maxBy = oy - Math.sin(bestAng) * sc;
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "var(--cx-blue-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "circle", { cx: maxBx, cy: maxBy, r: 9, fill: "var(--cx-coral)" });
      ctx.shape(drawLayer, "text", { x: maxBx + (Math.cos(bestAng) >= 0 ? 12 : -12), y: maxBy - 8, "text-anchor": Math.cos(bestAng) >= 0 ? "start" : "end", "font-size": 12, "font-weight": 800, fill: "var(--cx-coral)" }, `Max = ${fmt(bestVal, 2)}`);

      const fz = L.cAdd(L.cMul(z, z), c);
      const curMod = L.cAbs(fz);
      const onRim = Math.hypot(z[0], z[1]) >= 0.96;
      moveHandle(zH, ox + z[0] * sc, oy - z[1] * sc, "var(--cx-amber)");

      setStatus(ctx, onRim && curMod > bestVal - 0.08 ? "You found the boundary peak on |z| = 1!" : `|f(z)| = ${fmt(curMod)} ≤ Boundary Max ${fmt(bestVal)}`, onRim ? "good" : "");
      addReadout(ctx, [
        ["Polynomial", `z² + (${fmtComplex(c[0], c[1], 1)})`],
        ["Probe |z|", `${fmt(L.cAbs(z), 2)} ${onRim ? "(On Rim)" : "(Interior)"}`, "var(--cx-amber)"],
        ["Current |f(z)|", fmt(curMod, 3), "var(--cx-blue)"],
        ["Rim Max |f|", fmt(bestVal, 3), "var(--cx-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Center z = 0", () => { z = [0, 0]; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Jump to Rim Peak", () => {
        const th = Math.atan2(c[1], c[0]) * 0.5;
        z = [Number(Math.cos(th).toFixed(2)), Number(Math.sin(th).toFixed(2))];
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Shift c", () => { c = c[0] > 0 ? [-0.5, 0.5] : [0.6, 0.4]; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  S.registerUnit("complex_numbers", "u4-complex-analysis", [
    {
      id: "complex-log-branch-cuts",
      tier: "ug",
      icon: "✂️",
      title: "Logarithm Branch Cuts",
      prompt: "Drag z around 0 and watch Log(z) jump by 2πi when crossing the branch cut!",
      speech: {
        en: "Drag z in a full loop around zero! Every lap climbs up or down to a new Riemann sheet by two pi i!",
        fr: "Fais tourner z autour de zéro ! Chaque tour monte ou descend d’un étage de deux pi i sur la surface de Riemann !",
        zh: "绕着原点拖动 z 转一圈！每穿过割线一次，复对数就会跳跃 2πi 进入下一层黎曼叶！",
        yue: "圍住原點拖動 z 轉一圈！每穿過支割線一次，複對數就會跳 2πi 上落一層！",
      },
      biggerIdea: {
        summary: "Because spinning by 360° lands back on the same complex number, the inverse of e^w has infinitely many answers spaced 2πi apart vertically. Slicing a branch cut keeps one single-valued sheet!",
        formula: "log(z) = ln|z| + i(Arg(z) + 2πk),   k ∈ ℤ",
        note: "Moving the branch cut slit changes where the jump happens without changing the derivative 1/z.",
      },
      mount: mountLogBranchCuts,
    },
    {
      id: "cauchy-riemann-conformality",
      tier: "ug",
      icon: "🧭",
      title: "Cauchy-Riemann Conformality",
      prompt: "Compare holomorphic z² against non-holomorphic z̄ on a tiny probe square!",
      speech: {
        en: "Compare holomorphic z squared against conjugate z bar! Only Cauchy-Riemann maps turn tiny squares into true squares!",
        fr: "Compare z au carré holomorphe à z barre ! Seules les fonctions vérifiant Cauchy-Riemann préservent l’orientation et les carrés !",
        zh: "比较全纯函数 z 平方与非全纯映射！只有满足柯西-黎曼方程时，小正方形才会保角又保形！",
        yue: "比較全純函數 z 平方同非全純映射！只有滿足柯西-黎曼方程，細正方形先會保角保形！",
      },
      biggerIdea: {
        summary: "A map (x, y) → (u, v) is complex-differentiable precisely when its Jacobian acts like a complex multiplication: equal stretch in both axes and a clean 90° rotation between them.",
        formula: "∂u/∂x = ∂v/∂y   and   ∂u/∂y = −∂v/∂x",
        note: "If u_x = v_y and u_y = −v_x both hold with f′(z) ≠ 0, the map is conformal.",
      },
      mount: mountCauchyRiemann,
    },
    {
      id: "mobius-conformal-map",
      tier: "ug",
      icon: "🗺️",
      title: "Conformal Maps: z², 1/z, Möbius",
      prompt: "Slide the probe grid across complex maps—lines bend while right angles stay 90°!",
      speech: {
        en: "Slide the probe grid under complex maps. Lines bend into curves while ninety-degree corners stay ninety degrees!",
        fr: "Fais glisser la grille-sonde sous des applications complexes : les droites se courbent mais les angles droits restent droits !",
        zh: "拖动探测网格穿过复映射，直线会变弯，但九十度的直角交点依然保持九十度！",
        yue: "拖動探測網格穿過複映射，直線會變彎，但九十度嘅直角交叉位依然保持九十度！",
      },
      biggerIdea: {
        summary: "Holomorphic functions act like tiny local stretch-and-spin lenses at every point where their derivative isn't zero. That's why straight grid lines curve gently while every tiny 90-degree corner stays a crisp 90-degree corner!",
        formula: "w = f(z):  dw ≈ f′(z₀) dz\nMöbius:  f(z) = (az + b)/(cz + d),  ad − bc ≠ 0",
        note: "Möbius transformations map circles and lines to circles and lines, powering hyperbolic geometry and RF Smith charts.",
      },
      mount: mountMobiusConformal,
    },
    {
      id: "joukowsky-airfoil-map",
      tier: "ug",
      icon: "✈️",
      title: "Joukowsky Airfoil Map",
      prompt: "Offset the circle center in z and watch w = z + 1/z sculpt a sleek airplane wing!",
      speech: {
        en: "Drag the circle center slightly off origin! The Joukowsky map folds a plain circle into a smooth airplane wing!",
        fr: "Décale légèrement le centre du cercle ! La transformation de Joukowsky sculpte un cercle en aile d’avion !",
        zh: "把圆心稍微移离原点！儒科夫斯基变换把普通圆折成光滑的飞机机翼剖面！",
        yue: "將圓心拉離少少原點！茹科夫斯基變換將普通圓形變做流線型飛機翼！",
      },
      biggerIdea: {
        summary: "By placing a circle through z = 1 (where the derivative of z + 1/z vanishes), the smooth circle pinches into a razor-sharp trailing wing edge while curving smoothly at the nose!",
        formula: "w = z + 1/z   (f′(1) = 0 creates the trailing cusp)",
        note: "Aerodynamicists compute airflow around the easy circle, then push streamlines through w = z + 1/z.",
      },
      mount: mountJoukowskyAirfoil,
    },
    {
      id: "cauchy-contour-winding",
      tier: "ug",
      icon: "🌀",
      title: "Cauchy Contour & Poles",
      prompt: "Lasso poles with your contour loop to count winding numbers and residues!",
      speech: {
        en: "Drag the contour loop around poles at minus one and one to measure winding numbers and residues!",
        fr: "Déplace le lacet autour des pôles en moins un et plus un pour compter l’indice et les résidus !",
        zh: "拖动围道圈住正负一处的奇点，数一数绕数和留数总和！",
        yue: "拖動圍道圈住正負一嘅奇點，數下繞數同留數總和！",
      },
      biggerIdea: {
        summary: "In complex calculus, an integral around a closed lasso doesn't care how wiggly the rope is—it only cares which singular poles get caught inside the loop, and how many times the rope winds around each one!",
        formula: "∮_γ f(z) dz = 2πi · Σ_k n(γ, p_k) · Res(f, p_k)",
        note: "Notice that wrapping both poles of 1/(z² − 1) gives −1/2 + 1/2 = 0 cancellation!",
      },
      mount: mountCauchyContour,
    },
    {
      id: "winding-numbers-argument-principle",
      tier: "ug",
      icon: "🎯",
      title: "Winding & Argument Principle",
      prompt: "Drag zero z₀ and pole p₀ across the unit loop to count N − P wraps around 0!",
      speech: {
        en: "Drag the zero and pole in and out of the unit circle! Watch the image loop wind forward for zeros and backward for poles!",
        fr: "Déplace le zéro et le pôle ! L’image s’enroule dans le sens positif pour un zéro et négatif pour un pôle !",
        zh: "把零点和极点拖进或拖出单位圆！圈内每个零点让像曲线正绕一圈，每个极点反绕一圈！",
        yue: "將零點同極點拖入或拖出單位圓！圓入面每個零點令像曲線順轉一圈，極點逆轉一圈！",
      },
      biggerIdea: {
        summary: "As z marches once counterclockwise around a loop, f(z) sweeps out a closed ribbon in the w-plane. Counting how many times that ribbon wraps around zero reveals N − P, zeros minus poles inside!",
        formula: "(1 / 2πi) ∮_γ (f′(z) / f(z)) dz = N − P",
        note: "This Principle of the Argument directly gives Rouché's theorem and Nyquist stability.",
      },
      mount: mountArgumentPrinciple,
    },
    {
      id: "taylor-vs-laurent-annuli",
      tier: "ug",
      icon: "🍩",
      title: "Taylor vs Laurent Annuli",
      prompt: "Step degree N and drag z inside or outside the pole ring to watch Taylor vs Laurent converge!",
      speech: {
        en: "Drag z inside the dashed circle for a Taylor series, or outside into the Laurent ring with negative powers!",
        fr: "Place z dans le disque pour la série de Taylor, ou à l’extérieur dans la couronne pour la série de Laurent !",
        zh: "把 z 拖到圆内看泰勒级数收敛，拖到圆外环域看含负幂次的洛朗级数收敛！",
        yue: "將 z 拖入圓內睇泰勒級數收斂，拖出圓外環帶睇負次方洛朗級數！",
      },
      biggerIdea: {
        summary: "A Taylor series uses only positive powers z^k and works up to the nearest singularity |a|. Beyond |a|, a Laurent series adds negative powers 1/z^k so it converges cleanly in the outer annulus!",
        formula: "1/(z−a) = −Σ a^{−k−1} z^k  (|z|<|a|)\n1/(z−a) = Σ a^k z^{−k−1}  (|z|>|a|)",
        note: "The coefficient of z⁻¹ in a Laurent series around a pole is its residue.",
      },
      mount: mountTaylorVsLaurent,
    },
    {
      id: "residue-theorem-poles",
      tier: "ug",
      icon: "⚡",
      title: "Residue Theorem & Real Integrals",
      prompt: "Drag upper-plane pole p = a + ib to evaluate ∫ dx/((x−a)² + b²) via one residue!",
      speech: {
        en: "Drag the upper half-plane pole! One simple residue instantly computes an infinite real-line integral!",
        fr: "Déplace le pôle du demi-plan supérieur ! Un seul résidu calcule instantanément toute l’intégrale réelle !",
        zh: "拖动上半平面的极点！只需要算这一个留数，就能直接求出无穷区间上的实积分！",
        yue: "拖動上半平面嘅極點！只需計呢一個留數，就即刻計到無窮區間嘅實積分！",
      },
      biggerIdea: {
        summary: "Real integrals from −∞ to +∞ can be stubborn on the real line alone. Closing a giant semicircle dome into the upper half-plane traps just the poles above the axis—turning calculus into algebra!",
        formula: "∫_{−∞}^{∞} dx / ((x − a)² + b²) = 2πi · Res(f, a + ib) = π / b",
        note: "Notice the horizontal shift a vanishes from the integral; only pole height b sets the area.",
      },
      mount: mountResidueTheorem,
    },
    {
      id: "maximum-modulus-liouville",
      tier: "ug",
      icon: "🏔️",
      title: "Maximum Modulus Principle",
      prompt: "Explore inside the closed disk |z| ≤ R—the peak of |f(z)| always sits on the rim!",
      speech: {
        en: "Hunt inside the unit disk! A non-constant holomorphic function never hides a peak in the middle—the highest point always sits on the rim!",
        fr: "Explore l’intérieur du disque ! Une fonction holomorphe non constante atteint toujours son maximum sur le bord !",
        zh: "在单位圆盘里到处找一找！非常数全纯函数的模长最大值永远不会藏在内部，而必定落在边界圆周上！",
        yue: "喺單位圓盤入面搵下！非常數全純函數嘅模長最大值永遠唔會收喺中間，一定喺邊界上面！",
      },
      biggerIdea: {
        summary: "Think of |f(z)| as the height of a taut circus tent: because holomorphic functions obey the mean-value property, there can be no isolated mountain peaks inside—every maximum must stand on the outer boundary fence.",
        formula: "max_{|z|≤R} |f(z)| = max_{|z|=R} |f(z)|",
        note: "Liouville's theorem follows closely: any bounded entire function on all of ℂ must be constant.",
      },
      mount: mountMaxModulus,
    },
  ]);
})();
