/* Unit 8 (Extra Material, Ages 3–6 to PhD): Optical Caustics, Thermo, Backprop, GPS, Robotics & Greeks (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyDiffKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout } = K;

  // 8.1 (3-6 Extra): Optical Caustic Sunbeam Curves
  function mountOpticalCausticEnvelopes(ctx) {
    const svg = ctx.svg("Light rays reflecting inside a teacup forming a bright caustic envelope", "0 0 640 400");
    ctx.stage.append(svg);

    let rayCount = 18;
    let sunAngle = 0.0; // radians tilt
    let probeY = 0.55;

    const cx = 320;
    const cy = 200;
    const R = 148;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hSun = ctx.handle(handleLayer, cx + Math.cos(sunAngle) * (R + 28), cy - Math.sin(sunAngle) * (R + 28), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "☀️",
      pulse: true,
      attrs: { "aria-label": "Drag sun angle around the teacup" },
      onDrag: {
        onMove: (px, py) => {
          sunAngle = Math.atan2(cy - py, px - cx);
          ctx.sfx.tone(280 + Math.abs(sunAngle) * 50, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--d-card)", stroke: "var(--d-mint)", "stroke-width": 4 });

      const cosA = Math.cos(sunAngle);
      const sinA = Math.sin(sunAngle);
      // Incoming parallel rays from direction (-cosA, -sinA), parameterized by offset u in [-0.94, 0.94]
      for (let i = 0; i < rayCount; i++) {
        const u = -0.92 + (i / Math.max(1, rayCount - 1)) * 1.84;
        const th = Math.asin(clamp(u, -0.99, 0.99)); // hit angle on cup relative to sunAngle
        const hitAng = sunAngle + th;
        const hx = Math.cos(hitAng);
        const hy = Math.sin(hitAng);

        // Start point far back along sunAngle
        const sx = hx + 0.55 * cosA;
        const sy = hy + 0.55 * sinA;
        // Reflected direction makes angle pi + sunAngle + 2*th
        const refAng = Math.PI + sunAngle + 2 * th;
        const rx = hx + 1.85 * Math.cos(refAng);
        const ry = hy + 1.85 * Math.sin(refAng);

        // Clip reflected ray end roughly at circle boundary (chord length = 2 cos th)
        const chord = 2 * Math.cos(th);
        const ex = hx + chord * Math.cos(refAng);
        const ey = hy + chord * Math.sin(refAng);

        const isHighlight = Math.abs(u - probeY) < 0.11;
        ctx.shape(layer, "line", {
          x1: cx + sx * R,
          y1: cy - sy * R,
          x2: cx + hx * R,
          y2: cy - hy * R,
          stroke: "var(--d-amber)",
          "stroke-width": isHighlight ? 3.2 : 1.4,
          opacity: isHighlight ? 0.95 : 0.45,
        });
        ctx.shape(layer, "line", {
          x1: cx + hx * R,
          y1: cy - hy * R,
          x2: cx + ex * R,
          y2: cy - ey * R,
          stroke: isHighlight ? "var(--d-red)" : "var(--d-amber)",
          "stroke-width": isHighlight ? 3.5 : 1.6,
          opacity: isHighlight ? 0.95 : 0.55,
        });
      }

      // Draw exact nephroid caustic envelope: r_caustic(th) rotated by sunAngle
      const envPts = [];
      for (let i = 0; i <= 60; i++) {
        const th = -Math.PI / 2 + (i / 60) * Math.PI;
        // Envelope of reflected rays: x_e = cos(th) - 0.5 cos(3th)? Wait:
        // Standard nephroid caustic for parallel rays from +x:
        // x(th) = (R/4)(3 cos th - cos 3th)? Actually for rays from +x hitting (cos th, sin th):
        // Ray equation: (x - cos th) sin(2th) - (y - sin th) cos(2th) = 0 -> envelope:
        // X = 0.75 cos th - 0.25 cos 3th? Let's derive:
        // F(th) = (x - cos th)sin 2th - (y - sin th)cos 2th = 0
        // => x sin 2th - y cos 2th = sin th
        // F'(th) = 2x cos 2th + 2y sin 2th = cos th
        // Solving: x = sin th sin 2th + 0.5 cos th cos 2th = 0.5(cos th + cos th cos 2th) = 0.75 cos th - 0.25 cos 3th? Wait:
        // sin th sin 2th = 0.5(cos th - cos 3th); 0.5 cos th cos 2th = 0.25(cos 3th + cos th)
        // Sum = 0.75 cos th - 0.25 cos 3th!
        // y = -sin th cos 2th + 0.5 cos th sin 2th = -0.5(sin 3th - sin th) + 0.25(sin 3th + sin th) = 0.75 sin th - 0.25 sin 3th!
        const ex0 = 0.75 * Math.cos(th) - 0.25 * Math.cos(3 * th);
        const ey0 = 0.75 * Math.sin(th) - 0.25 * Math.sin(3 * th);
        const rx = ex0 * cosA - ey0 * sinA;
        const ry = ex0 * sinA + ey0 * cosA;
        envPts.push([cx + rx * R, cy - ry * R]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(envPts), fill: "none", stroke: "var(--d-red)", "stroke-width": 3, "stroke-dasharray": "5 3" });

      moveHandle(hSun, cx + cosA * (R + 28), cy - sinA * (R + 28));
      callout(ctx, layer, 134, 52, `Teacup Caustic (${rayCount} rays)`, { fontSize: 13, color: "var(--d-amber-ink)" });

      ctx.status("☀️ Every straight sunbeam touches the glowing red curve — a caustic envelope formed by ∂F/∂t = 0!");
      addReadout(ctx, [
        ["Sunbeams", String(rayCount), "var(--d-amber-ink)"],
        ["Sun Tilt", `${fmt((sunAngle * 180) / Math.PI, 0)}°`, "var(--d-sky-ink)"],
        ["Caustic Shape", "Nephroid Heart!", "var(--d-red-ink)"],
        ["Envelope Rule", "F = 0 & ∂F/∂θ = 0"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "9", label: "9 Rays" },
          { value: "18", label: "18 Rays" },
          { value: "30", label: "30 Bright!" },
        ],
        String(rayCount),
        (v) => { rayCount = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 8.2 (7-12 Extra): Thermodynamics Inexact Heat δQ vs Exact dS
  function mountThermoInexactHeatDs(ctx) {
    const svg = ctx.svg("Thermodynamic cycle comparing inexact heat and exact entropy", "0 0 640 400");
    ctx.stage.append(svg);

    let T2 = 3.2; // high temperature [1.8..4.0]
    let V2 = 3.8; // high volume [2.2..4.6]
    const T1 = 1.4;
    const V1 = 1.4;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (v) => 86 + ((v - 1) / 4.2) * 430;
    const toPy = (t) => 334 - ((t - 1) / 3.4) * 260;

    const hCorner = ctx.handle(handleLayer, toPx(V2), toPy(T2), {
      color: "#dc2626",
      r: 13,
      hitR: 24,
      label: "🔥",
      pulse: true,
      attrs: { "aria-label": "Drag high volume and temperature corner (V2, T2)" },
      onDrag: {
        onMove: (px, py) => {
          V2 = clamp(Math.round((1 + ((px - 86) / 430) * 4.2) * 10) / 10, 2.0, 4.6);
          T2 = clamp(Math.round((1 + ((334 - py) / 260) * 3.4) * 10) / 10, 2.0, 4.0);
          ctx.sfx.tone(240 + T2 * 45, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 64, y: 40, width: 512, height: 312, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 86, y1: 334, x2: 540, y2: 334, stroke: "var(--d-axis)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: 86, y1: 58, x2: 86, y2: 334, stroke: "var(--d-axis)", "stroke-width": 2 });

      // Ideal gas cycle on (V, T): (V1,T1) -> (V1,T2) -> (V2,T2) -> (V2,T1) -> (V1,T1)
      // For monatomic gas (Cv = 1.5, R = 1):
      // Heat dQ = Cv dT + (T/V) dV
      const xA = toPx(V1), yA = toPy(T1);
      const xB = toPx(V2), yB = toPy(T2);

      ctx.shape(layer, "rect", {
        x: xA,
        y: yB,
        width: xB - xA,
        height: yA - yB,
        rx: 6,
        fill: "var(--d-amber-soft)",
        "fill-opacity": 0.45,
        stroke: "var(--d-red)",
        "stroke-width": 3.5,
      });

      const lnV = Math.log(V2 / V1);
      const netQ = (T2 - T1) * lnV; // Net heat absorbed around cycle = Net work!
      const netS = 0; // Exact state function: ∮ dQ/T = 0!

      callout(ctx, layer, 200, 64, "δQ = C_v dT + (T/V) dV", { fontSize: 12.5, color: "var(--d-red-ink)" });
      callout(ctx, layer, 458, 64, "dS = δQ / T (Exact!)", { fontSize: 12.5, color: "var(--d-mint-ink)" });
      ctx.shape(layer, "text", { x: (xA + xB) / 2, y: (yA + yB) / 2 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--d-amber-ink)" }, `∮ δQ = +${fmt(netQ, 2)}`);

      moveHandle(hCorner, xB, yB);

      ctx.status(`Heat δQ around the cycle leaves +${fmt(netQ, 2)} J of work, while dividing by integrating factor 1/T gives ∮ dS = 0!`);
      addReadout(ctx, [
        ["Volume V₁→V₂", `${fmt(V1, 1)} → ${fmt(V2, 1)}`, "var(--d-sky-ink)"],
        ["Temp T₁→T₂", `${fmt(T1, 1)} → ${fmt(T2, 1)}`, "var(--d-red-ink)"],
        ["Cycle Heat ∮ δQ", `+${fmt(netQ, 3)}`, "var(--d-amber-ink)"],
        ["Cycle Entropy ∮ dS", `${fmt(netS, 3)} (Exact!)`, "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Big Engine Box", () => { V2 = 4.4; T2 = 3.8; ctx.sfx.whoosh(); render(); }, { className: "diff-btn-amber" }),
      ctx.btn("Tight Loop", () => { V2 = 2.2; T2 = 2.2; ctx.sfx.pop(); render(); }, { className: "diff-btn-mint" }),
    ]);

    render();
  }

  // 8.3 (HS Extra): Neural Net Backprop Chain
  function mountBackpropNeuralChain(ctx) {
    const svg = ctx.svg("Two-layer neural network forward and backpropagation chain", "0 0 640 400");
    ctx.stage.append(svg);

    let w1 = 0.9;
    let w2 = 1.1;
    const xIn = 1.0;
    const yTarget = 0.85;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hW1 = ctx.handle(handleLayer, 320 + w1 * 90, 318, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "w₁",
      attrs: { "aria-label": "Drag weight w1" },
      onDrag: { onMove: (px) => { w1 = clamp(Math.round(((px - 320) / 90) * 10) / 10, -1.8, 1.8); ctx.sfx.tone(240 + Math.abs(w1) * 70, 0.05); render(); } },
    });

    const hW2 = ctx.handle(handleLayer, 320 + w2 * 90, 360, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "w₂",
      pulse: true,
      attrs: { "aria-label": "Drag weight w2" },
      onDrag: { onMove: (px) => { w2 = clamp(Math.round(((px - 320) / 90) * 10) / 10, -1.8, 1.8); ctx.sfx.tone(300 + Math.abs(w2) * 70, 0.05); render(); } },
    });

    function forward() {
      const z1 = w1 * xIn;
      const h = Math.tanh(z1);
      const yHat = w2 * h;
      const err = yHat - yTarget;
      const loss = 0.5 * err * err;
      const dLdw2 = err * h;
      const dLdw1 = err * w2 * (1 - h * h) * xIn;
      return { z1, h, yHat, loss, dLdw1, dLdw2 };
    }

    function render() {
      layer.replaceChildren();
      const s = forward();

      ctx.shape(layer, "rect", { x: 48, y: 36, width: 544, height: 246, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const nodes = [
        [106, 158, "Input x", fmt(xIn, 1), "var(--d-mint)", "var(--d-mint-ink)"],
        [248, 158, "h = tanh(w₁x)", fmt(s.h, 2), "var(--d-sky)", "var(--d-sky-ink)"],
        [394, 158, "ŷ = w₂h", fmt(s.yHat, 2), "var(--d-amber)", "var(--d-amber-ink)"],
        [528, 158, `Loss (y*=${yTarget})`, fmt(s.loss, 3), s.loss < 0.02 ? "var(--d-mint)" : "var(--d-red)", s.loss < 0.02 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
      ];
      for (let i = 0; i < nodes.length - 1; i++) {
        ctx.shape(layer, "line", { x1: nodes[i][0], y1: 158, x2: nodes[i + 1][0], y2: 158, stroke: "var(--d-line)", "stroke-width": 4 });
      }
      for (const [cx, cy, lbl, val, col, inkCol] of nodes) {
        ctx.shape(layer, "rect", { x: cx - 54, y: cy - 36, width: 108, height: 72, rx: 12, fill: "var(--d-panel)", stroke: col, "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: cx, y: cy - 10, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--d-muted)" }, lbl);
        ctx.shape(layer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: inkCol }, val);
      }

      callout(ctx, layer, 178, 92, `∂L/∂w₁ = ${fmt(s.dLdw1, 3)}`, { fontSize: 12, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 322, 92, `∂L/∂w₂ = ${fmt(s.dLdw2, 3)}`, { fontSize: 12, color: "var(--d-sky-ink)" });

      ctx.shape(layer, "line", { x1: 156, y1: 318, x2: 484, y2: 318, stroke: "var(--d-line)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 156, y1: 360, x2: 484, y2: 360, stroke: "var(--d-line)", "stroke-width": 4, "stroke-linecap": "round" });
      moveHandle(hW1, 320 + w1 * 90, 318);
      moveHandle(hW2, 320 + w2 * 90, 360);

      ctx.status(s.loss < 0.01 ? "🎯 Loss minimized! Both backprop gradients vanish near zero!" : `Tap "Step Gradient Descent" to nudge w₁, w₂ opposite (∂L/∂w₁, ∂L/∂w₂)!`, s.loss < 0.01 ? "good" : "");
      addReadout(ctx, [
        ["Weights (w₁, w₂)", `(${fmt(w1, 2)}, ${fmt(w2, 2)})`, "var(--d-mint-ink)"],
        ["Prediction ŷ", fmt(s.yHat, 3), "var(--d-amber-ink)"],
        ["Loss ½(ŷ−y*)²", fmt(s.loss, 4), s.loss < 0.01 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
        ["Grad (∂L/∂w₁, ∂L/∂w₂)", `(${fmt(s.dLdw1, 2)}, ${fmt(s.dLdw2, 2)})`, "var(--d-sky-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Step Gradient Descent", () => {
        const s = forward();
        w1 = clamp(w1 - 0.35 * s.dLdw1, -1.8, 1.8);
        w2 = clamp(w2 - 0.35 * s.dLdw2, -1.8, 1.8);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("↺ Scramble Weights", () => { w1 = -0.6; w2 = 0.4; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 8.4 (UG Extra): GPS Satellite Jacobian & DOP Error Ellipse
  function mountGpsJacobianDop(ctx) {
    const svg = ctx.svg("GPS satellite geometry Jacobian and error ellipse", "0 0 640 400");
    ctx.stage.append(svg);

    let angles = [0.2, 2.1, 4.2];
    const ox = 280;
    const oy = 200;
    const R = 140;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const satHandles = angles.map((a, idx) =>
      ctx.handle(handleLayer, ox + Math.cos(a) * R, oy - Math.sin(a) * R, {
        color: idx === 0 ? "#0f6e56" : idx === 1 ? "#0284c7" : "#d97706",
        r: 13,
        hitR: 24,
        label: `S${idx + 1}`,
        pulse: idx === 2,
        attrs: { "aria-label": `Drag GPS satellite ${idx + 1} around sky ring` },
        onDrag: {
          onMove: (px, py) => {
            angles[idx] = Math.atan2(oy - py, px - ox);
            ctx.sfx.tone(240 + idx * 50, 0.05);
            render();
          },
        },
      }),
    );

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "circle", { cx: ox, cy: oy, r: R, fill: "var(--d-card)", stroke: "var(--d-line)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      // Geometry matrix H = [[-cos a_i, -sin a_i]] => H^T H = [[sum cos^2, sum cos sin], [sum cos sin, sum sin^2]]
      let sxx = 0, sxy = 0, syy = 0;
      angles.forEach((a, idx) => {
        const c = Math.cos(a);
        const s = Math.sin(a);
        sxx += c * c;
        sxy += c * s;
        syy += s * s;
        ctx.shape(layer, "line", { x1: ox, y1: oy, x2: ox + c * R, y2: oy - s * R, stroke: "var(--d-line)", "stroke-width": 2 });
        moveHandle(satHandles[idx], ox + c * R, oy - s * R);
      });

      const det = sxx * syy - sxy * sxy;
      const trace = sxx + syy;
      const safeDet = Math.max(0.03, det);
      const gdop = Math.sqrt(trace / safeDet);

      // Inverse covariance (H^T H)^{-1} = (1/det) [[syy, -sxy], [-sxy, sxx]]
      const cxx = syy / safeDet;
      const cyy = sxx / safeDet;
      const cxy = -sxy / safeDet;
      const avg = 0.5 * (cxx + cyy);
      const diff = 0.5 * (cxx - cyy);
      const rad = Math.hypot(diff, cxy);
      const lam1 = Math.max(0.2, avg + rad);
      const lam2 = Math.max(0.2, avg - rad);
      const ellAngDeg = (0.5 * Math.atan2(2 * cxy, cxx - cyy) * 180) / Math.PI;

      const ellRx = clamp(Math.sqrt(lam1) * 26, 12, 126);
      const ellRy = clamp(Math.sqrt(lam2) * 26, 12, 126);

      ctx.shape(layer, "ellipse", {
        cx: ox,
        cy: oy,
        rx: ellRx,
        ry: ellRy,
        fill: gdop > 3.5 ? "var(--d-red-soft)" : "var(--d-mint-soft)",
        "fill-opacity": 0.65,
        stroke: gdop > 3.5 ? "var(--d-red)" : "var(--d-mint)",
        "stroke-width": 3,
        transform: `rotate(${(-ellAngDeg).toFixed(1)} ${ox} ${oy})`,
      });
      ctx.shape(layer, "circle", { cx: ox, cy: oy, r: 5.5, fill: "var(--d-ink)" });

      callout(ctx, layer, 520, 92, `GDOP = ${fmt(gdop, 2)}`, { fontSize: 14, color: gdop > 3.5 ? "var(--d-red-ink)" : "var(--d-mint-ink)" });
      callout(ctx, layer, 520, 134, gdop > 3.5 ? "Clustered = Huge Error!" : "Wide Sky = Pinpoint!", { fontSize: 12, color: "var(--d-muted)" });

      ctx.status(gdop > 3.5 ? "⚠️ Clustered satellites! Almost parallel ranges blow up (HᵀH)⁻¹!" : `✨ Well-spaced sky! Tiny GPS uncertainty ellipse (GDOP = ${fmt(gdop, 2)}).`, gdop > 3.5 ? "warn" : "good");
      addReadout(ctx, [
        ["det(HᵀH)", fmt(det, 3), "var(--d-sky-ink)"],
        ["GDOP √tr(HᵀH)⁻¹", fmt(gdop, 2), gdop > 3.5 ? "var(--d-red-ink)" : "var(--d-mint-ink)"],
        ["Major Axis σ", fmt(Math.sqrt(lam1), 2), "var(--d-amber-ink)"],
        ["Geometry", gdop > 3.5 ? "Poor (Clustered)" : "Strong (Spread)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Optimal 120° Spread", () => { angles = [0.3, 0.3 + (2 * Math.PI) / 3, 0.3 + (4 * Math.PI) / 3]; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Cluster Satellites!", () => { angles = [0.7, 0.95, 1.18]; ctx.sfx.boing(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 8.5 (UG Extra): Robot Arm Differential Kinematics q̇ = J⁺ ẋ
  function mountRoboticsDiffKinematics(ctx) {
    const svg = ctx.svg("Two-link robot arm differential kinematics and Jacobian singularity", "0 0 640 400");
    ctx.stage.append(svg);

    const L1 = 1.4;
    const L2 = 1.2;
    let th1 = 0.55;
    let th2 = 0.95;
    let vx = 0.0;
    let vy = 1.0;

    const ox = 230;
    const oy = 200;
    const sc = 50;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hArm = ctx.handle(handleLayer, ox, oy, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "EE",
      pulse: true,
      attrs: { "aria-label": "Drag robot end effector" },
      onDrag: {
        onMove: (px, py) => {
          const tx = (px - ox) / sc;
          const ty = (oy - py) / sc;
          const d = clamp(Math.hypot(tx, ty), 0.35, L1 + L2 - 0.02);
          const cos2 = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
          th2 = Math.acos(cos2);
          const k1 = L1 + L2 * Math.cos(th2);
          const k2 = L2 * Math.sin(th2);
          th1 = Math.atan2(ty, tx) - Math.atan2(k2, k1);
          ctx.sfx.tone(240 + Math.abs(Math.sin(th2)) * 120, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 42, y: 36, width: 556, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const j1x = L1 * Math.cos(th1);
      const j1y = L1 * Math.sin(th1);
      const ex = j1x + L2 * Math.cos(th1 + th2);
      const ey = j1y + L2 * Math.sin(th1 + th2);

      // Jacobian J = [[-L1 s1 - L2 s12, -L2 s12], [L1 c1 + L2 c12, L2 c12]]
      const s1 = Math.sin(th1), c1 = Math.cos(th1);
      const s12 = Math.sin(th1 + th2), c12 = Math.cos(th1 + th2);
      const j11 = -L1 * s1 - L2 * s12;
      const j12 = -L2 * s12;
      const j21 = L1 * c1 + L2 * c12;
      const j22 = L2 * c12;
      const det = j11 * j22 - j12 * j21; // = L1 * L2 * sin(th2)

      // Damped pseudoinverse (J^T (J J^T + lambda^2 I)^{-1} v) for safe numeric blow-up near det=0
      const signDet = det >= 0 ? 1 : -1;
      const regDet = Math.abs(det) < 0.06 ? signDet * 0.06 : det;
      const qdot1 = (j22 * vx - j12 * vy) / regDet;
      const qdot2 = (-j21 * vx + j11 * vy) / regDet;

      const p0 = [ox, oy];
      const p1 = [ox + j1x * sc, oy - j1y * sc];
      const p2 = [ox + ex * sc, oy - ey * sc];

      ctx.shape(layer, "circle", { cx: ox, cy: oy, r: (L1 + L2) * sc, fill: "none", stroke: "var(--d-line)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: "var(--d-mint)", "stroke-width": 10, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: "var(--d-sky)", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: p0[0], cy: p0[1], r: 8, fill: "var(--d-ink)" });
      ctx.shape(layer, "circle", { cx: p1[0], cy: p1[1], r: 7, fill: "var(--d-amber)" });

      // Desired Cartesian velocity arrow xdot
      ctx.shape(layer, "line", { x1: p2[0], y1: p2[1], x2: p2[0] + vx * 38, y2: p2[1] - vy * 38, stroke: "var(--d-red)", "stroke-width": 4, "stroke-linecap": "round" });

      const nearSing = Math.abs(det) < 0.25;
      callout(ctx, layer, 506, 74, `det J = ${fmt(det, 2)}`, { fontSize: 13.5, color: nearSing ? "var(--d-red-ink)" : "var(--d-mint-ink)" });
      callout(ctx, layer, 506, 114, `q̇₁=${fmt(qdot1, 2)}, q̇₂=${fmt(qdot2, 2)}`, { fontSize: 12.5, color: "var(--d-sky-ink)" });

      moveHandle(hArm, p2[0], p2[1]);

      ctx.status(nearSing ? "🤖 Singularity! Straightening the elbow sends det J → 0 and joint speeds q̇ soaring!" : "Drag the arm tip near the outer dashed boundary circle to see det J vanish!", nearSing ? "warn" : "");
      addReadout(ctx, [
        ["Elbow θ₂", `${fmt((th2 * 180) / Math.PI, 1)}°`, "var(--d-amber-ink)"],
        ["Jacobian det J", fmt(det, 3), nearSing ? "var(--d-red-ink)" : "var(--d-mint-ink)"],
        ["Joint Speed q̇₁", fmt(qdot1, 2), "var(--d-sky-ink)"],
        ["Joint Speed q̇₂", fmt(qdot2, 2), "var(--d-sky-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Stretch Near Singularity", () => { th1 = 0.5; th2 = 0.08; ctx.sfx.boing(); render(); }, { className: "diff-btn-amber" }),
      ctx.btn("Bent Elbow (Safe)", () => { th1 = 0.45; th2 = 1.3; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Flip Target ẋ", () => { const tmp = vx; vx = -vy; vy = tmp; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // Shared Black-Scholes math helper
  function bsGreeks(S, K = 100, T = 0.5, r = 0.05, sigma = 0.25) {
    const tSafe = Math.max(0.02, T);
    const sigSafe = Math.max(0.05, sigma);
    const srt = sigSafe * Math.sqrt(tSafe);
    const d1 = (Math.log(Math.max(1e-4, S) / K) + (r + 0.5 * sigSafe * sigSafe) * tSafe) / srt;
    const d2 = d1 - srt;
    const normPdf = (u) => Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI);
    const normCdf = (u) => {
      const t = 1 / (1 + 0.2316419 * Math.abs(u));
      const d = 0.3989423 * Math.exp((-u * u) / 2);
      const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
      return u > 0 ? 1 - p : p;
    };
    const Nd1 = normCdf(d1);
    const Nd2 = normCdf(d2);
    const nd1 = normPdf(d1);
    const V = S * Nd1 - K * Math.exp(-r * tSafe) * Nd2;
    const delta = Nd1;
    const gamma = nd1 / (S * srt);
    const theta = -(S * nd1 * sigSafe) / (2 * Math.sqrt(tSafe)) - r * K * Math.exp(-r * tSafe) * Nd2;
    return { V, delta, gamma, theta };
  }

  // 8.6 (MS Extra): Black-Scholes Itô Gamma Convexity
  function mountBlackScholesItoGamma(ctx) {
    const svg = ctx.svg("Black-Scholes PDE balancing Theta decay against Gamma convexity", "0 0 640 400");
    ctx.stage.append(svg);

    let spot = 100;
    let sigma = 0.28;
    const Kstrike = 100;
    const r = 0.05;
    const T = 0.4;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (s) => 76 + ((s - 60) / 80) * 488;
    const toPy = (v) => 332 - clamp(v, 0, 45) * 6;

    const hS = ctx.handle(handleLayer, toPx(spot), toPy(bsGreeks(spot, Kstrike, T, r, sigma).V), {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "S",
      pulse: true,
      attrs: { "aria-label": "Drag stock spot price S" },
      onDrag: {
        onMove: (px) => {
          spot = clamp(Math.round(60 + ((px - 76) / 488) * 80), 65, 135);
          ctx.sfx.tone(240 + (spot - 60) * 3, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 312, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Payoff max(S-K, 0) & curved Call price V(S)
      const payPts = [[toPx(60), toPy(0)], [toPx(Kstrike), toPy(0)], [toPx(140), toPy(40)]];
      ctx.shape(layer, "path", { d: pathFromPoints(payPts), fill: "none", stroke: "var(--d-line)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      const vPts = [];
      for (let i = 0; i <= 70; i++) {
        const s = 60 + (i / 70) * 80;
        vPts.push([toPx(s), clamp(toPy(bsGreeks(s, Kstrike, T, r, sigma).V), 44, 344)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(vPts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const g = bsGreeks(spot, Kstrike, T, r, sigma);
      const convexTerm = 0.5 * sigma * sigma * spot * spot * g.gamma;
      const carryTerm = r * spot * g.delta - r * g.V;
      const pdeSum = g.theta + convexTerm + carryTerm;

      // Tangent Delta line at spot
      ctx.shape(layer, "line", {
        x1: toPx(spot - 16),
        y1: clamp(toPy(g.V - g.delta * 16), 44, 344),
        x2: toPx(spot + 16),
        y2: clamp(toPy(g.V + g.delta * 16), 44, 344),
        stroke: "var(--d-amber)",
        "stroke-width": 3.5,
      });

      callout(ctx, layer, 178, 64, `½σ²S²Γ = +${fmt(convexTerm, 2)}`, { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 466, 64, `Θ = ${fmt(g.theta, 2)} · PDE = ${fmt(pdeSum, 2)}`, { fontSize: 12.5, color: "var(--d-sky-ink)" });

      moveHandle(hS, toPx(spot), clamp(toPy(g.V), 48, 340));

      ctx.status(`Itô convexity ½σ²S²Γ (+${fmt(convexTerm, 2)}) pays for option time decay Θ (${fmt(g.theta, 2)})!`);
      addReadout(ctx, [
        ["Spot S (K=100)", `$${spot}`, "var(--d-mint-ink)"],
        ["Itô ½σ²S²Γ", `+${fmt(convexTerm, 2)}`, "var(--d-mint-ink)"],
        ["Time Decay Θ", fmt(g.theta, 2), "var(--d-red-ink)"],
        ["BS PDE Balance", fmt(pdeSum, 3), "var(--d-sky-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.18", label: "Calm σ=18%" },
          { value: "0.28", label: "Normal σ=28%" },
          { value: "0.45", label: "Wild σ=45%" },
        ],
        String(sigma),
        (v) => { sigma = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 8.7 (MS Extra): Options Greeks (Δ, Γ, Θ) Dashboard
  function mountFinancialGreeksDashboard(ctx) {
    const svg = ctx.svg("Option Greeks Delta Gamma Theta sensitivity dashboard", "0 0 640 400");
    ctx.stage.append(svg);

    let spot = 100;
    let T = 0.35;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (s) => 76 + ((s - 65) / 70) * 488;
    const hS = ctx.handle(handleLayer, toPx(spot), 344, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "S",
      pulse: true,
      attrs: { "aria-label": "Drag spot price S" },
      onDrag: {
        onMove: (px) => {
          spot = clamp(Math.round(65 + ((px - 76) / 488) * 70), 68, 132);
          ctx.sfx.tone(240 + (spot - 65) * 3, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Plot Delta(S) in [0,1] and scaled Gamma(S) peaking at strike K=100
      const dPts = [];
      const gPts = [];
      for (let i = 0; i <= 70; i++) {
        const s = 65 + (i / 70) * 70;
        const gr = bsGreeks(s, 100, T, 0.05, 0.25);
        dPts.push([toPx(s), 292 - gr.delta * 200]);
        gPts.push([toPx(s), 292 - clamp(gr.gamma * 2400, 0, 210)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(dPts), fill: "none", stroke: "var(--d-sky)", "stroke-width": 4 });
      ctx.shape(layer, "path", { d: pathFromPoints(gPts), fill: "none", stroke: "var(--d-amber)", "stroke-width": 3.5, "stroke-dasharray": "6 3" });

      const cur = bsGreeks(spot, 100, T, 0.05, 0.25);
      const sx = toPx(spot);
      ctx.shape(layer, "line", { x1: sx, y1: 52, x2: sx, y2: 300, stroke: "var(--d-mint)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "circle", { cx: sx, cy: 292 - cur.delta * 200, r: 6, fill: "var(--d-sky)" });
      ctx.shape(layer, "circle", { cx: sx, cy: 292 - clamp(cur.gamma * 2400, 0, 210), r: 6, fill: "var(--d-amber)" });

      callout(ctx, layer, 174, 64, `Blue: Δ = ∂V/∂S = ${fmt(cur.delta, 2)}`, { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 470, 64, `Gold: Γ = ∂²V/∂S² = ${fmt(cur.gamma, 3)}`, { fontSize: 12.5, color: "var(--d-amber-ink)" });

      ctx.shape(layer, "line", { x1: 76, y1: 344, x2: 564, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hS, sx, 344);

      ctx.status(`Near strike $100 with short expiry T=${fmt(T, 2)}, Gamma Γ spikes sharply while Delta Δ flips from 0 to 1!`);
      addReadout(ctx, [
        ["Spot S / Expiry T", `$${spot} / ${fmt(T, 2)}y`, "var(--d-mint-ink)"],
        ["Delta Δ (Slope)", fmt(cur.delta, 3), "var(--d-sky-ink)"],
        ["Gamma Γ (Curvature)", fmt(cur.gamma, 4), "var(--d-amber-ink)"],
        ["Theta Θ (Decay/yr)", fmt(cur.theta, 2), "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.08", label: "Near Expiry (0.08y)" },
          { value: "0.35", label: "Mid (0.35y)" },
          { value: "1.0", label: "Long (1.0y)" },
        ],
        String(T),
        (v) => { T = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 8.8 (PhD Extra): Challenge Lab — Differentiable Everywhere with Discontinuous Derivative vs Non-Exact 1-Form
  function mountChallengeNonexactDifferentiable(ctx) {
    const svg = ctx.svg("Challenge lab: everywhere differentiable with wild derivative vs closed non-exact 1-form", "0 0 640 400");
    ctx.stage.append(svg);

    let challenge = "wildDeriv"; // wildDeriv: x^2 sin(1/x) | nonExact: (-y dx + x dy)/(x^2+y^2)
    let zoom = 1;
    let probe = 0.25;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hProbe = ctx.handle(handleLayer, 320 + probe * 200, 344, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag probe x or loop radius" },
      onDrag: {
        onMove: (px) => {
          probe = clamp(Math.round(((px - 320) / 200) * 50) / 50, -0.7, 0.7);
          if (Math.abs(probe) < 0.02) probe = 0;
          ctx.sfx.tone(240 + Math.abs(probe) * 180, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 52, y: 38, width: 536, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      if (challenge === "wildDeriv") {
        // Plot f(x) = x^2 sin(1/x) inside [-span, span] AND derivative f'(x) = 2x sin(1/x) - cos(1/x)
        const span = 0.7 / zoom;
        const toPx = (x) => 320 + (x / span) * 240;
        const toPy = (y) => 182 - clamp(y, -1.25, 1.25) * 90;

        ctx.shape(layer, "line", { x1: 68, y1: 182, x2: 572, y2: 182, stroke: "var(--d-line)", "stroke-width": 1.4 });

        const fPts = [];
        const dPts = [];
        for (let i = 0; i <= 260; i++) {
          const xv = -span + (i / 260) * 2 * span;
          if (Math.abs(xv) < 1e-4) {
            fPts.push([toPx(0), toPy(0)]);
            continue;
          }
          const fx = xv * xv * Math.sin(1 / xv);
          const dfx = 2 * xv * Math.sin(1 / xv) - Math.cos(1 / xv);
          fPts.push([toPx(xv), toPy(fx * 2.2)]);
          dPts.push([toPx(xv), toPy(dfx)]);
        }
        ctx.shape(layer, "path", { d: pathFromPoints(dPts), fill: "none", stroke: "var(--d-red)", "stroke-width": 1.8, opacity: 0.75 });
        ctx.shape(layer, "path", { d: pathFromPoints(fPts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 3.5 });

        const valF = probe === 0 ? 0 : probe * probe * Math.sin(1 / probe);
        const valDf = probe === 0 ? 0 : 2 * probe * Math.sin(1 / probe) - Math.cos(1 / probe);

        callout(ctx, layer, 182, 64, "Green: f(x) = x² sin(1/x)  (f'(0)=0)", { fontSize: 12, color: "var(--d-mint-ink)" });
        callout(ctx, layer, 466, 64, "Red: f'(x) oscillates ±1 near 0!", { fontSize: 12, color: "var(--d-red-ink)" });

        ctx.status(`Differentiable EVERYWHERE (even at 0: |f(h)/h| ≤ |h| → 0), yet f'(x) has NO limit as x → 0!`);
        addReadout(ctx, [
          ["Zoom Window", `±${fmt(span, 3)}`, "var(--d-sky-ink)"],
          ["Probe x", fmt(probe, 3)],
          ["Value f(x)", fmt(valF, 4), "var(--d-mint-ink)"],
          ["Deriv f'(x)", probe === 0 ? "0 (Exact!)" : fmt(valDf, 3), "var(--d-red-ink)"],
        ]);
      } else {
        // Non-exact closed 1-form challenge: dtheta around hole (0,0) vs shifted center (probe, 0)
        const ox = 320, oy = 182, sc = 110;
        const R = 0.48;
        const encloses = Math.abs(probe) < R;
        ctx.shape(layer, "circle", { cx: ox, cy: oy, r: 9, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 3 });
        ctx.shape(layer, "circle", {
          cx: ox + probe * sc,
          cy: oy,
          r: R * sc,
          fill: encloses ? "var(--d-amber-soft)" : "var(--d-mint-soft)",
          "fill-opacity": 0.4,
          stroke: encloses ? "var(--d-amber)" : "var(--d-mint)",
          "stroke-width": 3.5,
        });
        callout(ctx, layer, 182, 64, "d(dθ) = 0 everywhere off (0,0)", { fontSize: 12.5, color: "var(--d-mint-ink)" });
        callout(ctx, layer, 466, 64, encloses ? "∮ dθ = 2π (Non-Exact!)" : "∮ dθ = 0 (Local Exact)", { fontSize: 12.5, color: encloses ? "var(--d-amber-ink)" : "var(--d-mint-ink)" });

        ctx.status(encloses ? "🕵️ Found it! dθ is curl-free (d(dθ)=0), yet looping the puncture yields ∮ dθ = 2π ≠ 0!" : "Slide x closer to 0 so your loop wraps the puncture and catches the non-exact period!");
        addReadout(ctx, [
          ["Loop Center", `(${fmt(probe, 2)}, 0)`],
          ["Exterior dω", "0 (Closed 1-form)", "var(--d-mint-ink)"],
          ["Loop Integral ∮ ω", encloses ? "2π ≈ 6.283" : "0.000", encloses ? "var(--d-amber-ink)" : "var(--d-mint-ink)"],
          ["Globally Exact?", "No! (H¹ ≠ 0)", "var(--d-red-ink)"],
        ]);
      }

      ctx.shape(layer, "line", { x1: 180, y1: 344, x2: 460, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hProbe, 320 + probe * 200, 344);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "wildDeriv", label: "x² sin(1/x) Broken f'" },
          { value: "nonExact", label: "Closed Non-Exact dθ" },
        ],
        challenge,
        (v) => { challenge = v; ctx.sfx.whoosh(); render(); },
      ),
      ctx.chipGroup(
        [
          { value: "1", label: "1×" },
          { value: "4", label: "4×" },
          { value: "10", label: "10× Zoom" },
        ],
        String(zoom),
        (v) => { zoom = Number(v); challenge = "wildDeriv"; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  S.registerUnit("differentials", "u8-differentials-extra-labs", [
    {
      id: "optical-caustic-envelopes",
      tier: "3-6",
      isExtra: true,
      icon: "☀️",
      title: "Optical Caustic Sunbeam Curves",
      prompt: "Drag the sun ☀️ around the teacup and add rays — watch straight reflections paint a glowing curved heart!",
      speech: {
        en: "Shine parallel sunbeams inside a curved cup and watch straight lines weave a glowing caustic curve!",
        fr: "Fais briller des rayons dans une tasse courbe et regarde les droites tisser une caustique lumineuse !",
        zh: "把阳光照进圆形茶杯，看一道道直线反射光怎样织出闪亮的焦散心形包络线！",
        yue: "將陽光射入圓形茶杯，睇下啲直線反光點樣織出一條發光嘅心形包絡線！",
      },
      biggerIdea: {
        summary: "When a family of straight light rays F(x, y, θ) = 0 crowds together, consecutive rays cross along the caustic envelope where both F = 0 and ∂F/∂θ = 0!",
        formula: "Caustic Envelope:  F(x, y, θ) = 0   &   ∂F/∂θ = 0",
        note: "You can spot this exact nephroid curve inside a coffee mug on a sunny morning!",
      },
      mount: (ctx) => mountOpticalCausticEnvelopes(wrapCtx(ctx)),
    },
    {
      id: "thermo-inexact-heat-ds",
      tier: "7-12",
      isExtra: true,
      icon: "🔥",
      title: "Thermodynamics: δQ vs Exact dS",
      prompt: "Drag the hot engine corner (V₂, T₂) — see heat δQ gain net work around a loop while entropy dS sums to zero!",
      speech: {
        en: "Stretch the heat engine cycle and watch inexact heat accumulate work while exact entropy returns to zero!",
        fr: "Étire le cycle thermique et observe la chaleur inexacte produire du travail tandis que l'entropie s'annule !",
        zh: "拖动热机循环的高温顶点，看路径相关的热量 δQ 做出净功，而除以温度后的熵 dS 环路积分为零！",
        yue: "拖動熱機循環嘅高溫角，睇下熱量 δQ 點樣做功，而除以溫度嘅熵 dS 繞一圈就會歸零！",
      },
      biggerIdea: {
        summary: "Heat transfer δQ is an inexact 1-form whose closed-cycle integral powers engines (∮ δQ = Net Work). Multiplying by the integrating factor 1/T turns it into exact entropy dS = δQ/T!",
        formula: "∮ δQ = W_net ≠ 0   |   ∮ δQ / T = ∮ dS = 0",
        note: "Integrating factors connect 19th-century steam engines directly to differential 1-forms!",
      },
      mount: (ctx) => mountThermoInexactHeatDs(wrapCtx(ctx)),
    },
    {
      id: "backprop-neural-chain",
      tier: "hs",
      isExtra: true,
      icon: "🧠",
      title: "Neural Net Backprop Chain",
      prompt: "Drag weights w₁, w₂ or tap Step Gradient Descent — watch chain-rule errors guide the neural net to y*!",
      speech: {
        en: "Tweak the neural network weights and watch backpropagation send chain-rule gradients backward to shrink the error!",
        fr: "Ajuste les poids du réseau et regarde la rétropropagation renvoyer les gradients pour réduire l'erreur !",
        zh: "调节神经网络权重或点击梯度下降，看链式法则把损失梯度逐层传回！",
        yue: "調較神經網絡權重或者撳梯度下降，睇下鏈式法則點樣將誤差梯度逐層傳返去！",
      },
      biggerIdea: {
        summary: "Training a neural network applies the differential chain rule backward from output loss L through each activation and linear weight: ∂L/∂w₁ = (∂L/∂ŷ)(∂ŷ/∂h)(∂h/∂w₁).",
        formula: "w ← w − η · ∂L/∂w",
        note: "Modern AI runs this exact reverse-mode differential pass over billions of weights!",
      },
      mount: (ctx) => mountBackpropNeuralChain(wrapCtx(ctx)),
    },
    {
      id: "gps-jacobian-dop",
      tier: "ug",
      isExtra: true,
      icon: "🛰️",
      title: "GPS Satellite Jacobian & DOP",
      prompt: "Drag the 3 satellites around the sky — watch clustering shrink det(HᵀH) and explode the GPS error ellipse!",
      speech: {
        en: "Spread three GPS satellites wide across the sky to shrink your location error, or cluster them to watch uncertainty explode!",
        fr: "Répartis trois satellites GPS dans le ciel pour réduire l'ellipse d'erreur, ou regroupe-les pour la voir exploser !",
        zh: "在天空拖动三颗 GPS 卫星：分散分布时定位误差椭圆极小，聚在一起时几何精度因子急剧恶化！",
        yue: "喺天空拖動三粒 GPS 衛星：分開時誤差橢圓好細，聚埋一齊時定位誤差即刻放大！",
      },
      biggerIdea: {
        summary: "Linearizing satellite range equations produces geometry Jacobian H. Timing noise σ maps to position covariance (HᵀH)⁻¹σ² — so nearly parallel satellites make HᵀH nearly singular!",
        formula: "Cov(Δx) = (HᵀH)⁻¹ σ²,   GDOP = √tr(HᵀH)⁻¹",
        note: "Tap Cluster Satellites to watch a bad Jacobian turn tiny clock error into huge spatial uncertainty!",
      },
      mount: (ctx) => mountGpsJacobianDop(wrapCtx(ctx)),
    },
    {
      id: "robotics-diff-kinematics",
      tier: "ug",
      isExtra: true,
      icon: "🤖",
      title: "Robot Arm Differential q̇ = J⁺ẋ",
      prompt: "Drag the robot hand near full reach — watch det J → 0 send joint speeds q̇ spiking near singularity!",
      speech: {
        en: "Move the two-link robot hand out toward full reach and watch joint speeds surge as the Jacobian nears singularity!",
        fr: "Étends le bras robotique vers sa portée maximale et vois les vitesses articulaires grimper près de la singularité !",
        zh: "把两连杆机械臂末端拖到伸直边缘，体验雅可比行列式趋近零时的关节速度奇异爆发！",
        yue: "將機械臂末端拖到伸直邊緣，睇下 Jacobian 接近零點樣令關節轉速急升！",
      },
      biggerIdea: {
        summary: "End-effector velocity ẋ relates to joint velocities q̇ via ẋ = J(q) q̇. Inverting gives q̇ = J⁻¹ ẋ, whose determinant L₁L₂ sin θ₂ vanishes whenever the elbow locks straight!",
        formula: "ẋ = J(q) q̇,   det J = L₁ L₂ sin θ₂",
        note: "Real robot controllers use damped pseudoinverses Jᵀ(JJᵀ + λ²I)⁻¹ to glide safely past singularities.",
      },
      mount: (ctx) => mountRoboticsDiffKinematics(wrapCtx(ctx)),
    },
    {
      id: "black-scholes-ito-gamma",
      tier: "ms",
      isExtra: true,
      icon: "💹",
      title: "Black-Scholes Itô Gamma Convexity",
      prompt: "Drag stock spot S and switch volatility σ — watch Itô convexity ½σ²S²Γ balance option time decay Θ!",
      speech: {
        en: "Slide along the option price curve and balance time decay Theta against Itô volatility curvature Gamma!",
        fr: "Glisse sur la courbe d'option et équilibre la perte temporelle Thêta avec la convexité Gamma d'Itô !",
        zh: "沿着期权定价曲线滑动标的价格，体会波动率凸性 ½σ²S²Γ 如何恰好平衡时间流逝 Θ！",
        yue: "沿住期權價格曲線滑動股價，睇下伊藤凸性 ½σ²S²Γ 點樣平衡時間損耗 Θ！",
      },
      biggerIdea: {
        summary: "Applying Itô's Lemma to an option V(S, t) under dS = rS dt + σS dW produces the famous Black–Scholes differential equation balancing time decay Θ against curvature convexity ½σ²S²Γ.",
        formula: "Θ + ½ σ² S² Γ + r S Δ = r V",
        note: "Because a call payoff is convex (Γ > 0), volatility raises option value and demands negative time decay Θ < 0!",
      },
      mount: (ctx) => mountBlackScholesItoGamma(wrapCtx(ctx)),
    },
    {
      id: "financial-greeks-dashboard",
      tier: "ms",
      isExtra: true,
      icon: "📉",
      title: "Options Greeks (Δ, Γ, Θ) Lab",
      prompt: "Drag spot S and switch expiry T — watch Delta's S-curve steepen and Gamma peak sharply at strike $100!",
      speech: {
        en: "Inspect the live Delta and Gamma curves across stock prices and watch Gamma spike sharply right before expiration!",
        fr: "Observe les courbes Delta et Gamma et vois le pic de Gamma se resserrer à l'approche de l'échéance !",
        zh: "观察股价变化时 Delta 斜率与 Gamma 曲率的实时联动，到期越近，平值期权的 Gamma 峰值越尖锐！",
        yue: "觀察股價變動時 Delta 同 Gamma 曲線，越近到期日，平價期權嘅 Gamma 尖峰就越銳利！",
      },
      biggerIdea: {
        summary: "Option Greeks are partial differentials of the price surface V(S, t): Delta = ∂V/∂S measures linear hedge ratio, Gamma = ∂²V/∂S² measures hedge curvature, and Theta = ∂V/∂t tracks time decay.",
        formula: "Δ = ∂V/∂S,   Γ = ∂²V/∂S²,   Θ = ∂V/∂t",
        note: "Notice how Gamma peaks cleanly right where Delta's slope is steepest (at the strike K = 100).",
      },
      mount: (ctx) => mountFinancialGreeksDashboard(wrapCtx(ctx)),
    },
    {
      id: "challenge-nonexact-differentiable",
      tier: "phd",
      isExtra: true,
      icon: "🕵️",
      title: "Challenge: Broken Derivative vs Non-Exact 1-Form",
      prompt: "Zoom into x² sin(1/x) where f'(0)=0 yet f' has no limit, or catch non-exact closed 1-form dθ!",
      speech: {
        en: "Investigate two classic calculus traps: a function differentiable everywhere with a wild discontinuous derivative, and a curl-free form that still fails exactness!",
        fr: "Explore deux pièges célèbres : une dérivée partout définie mais discontinue, et une forme fermée non exacte !",
        zh: "挑战两大微积分经典反例：处处可导但导数不连续的振荡函数，以及旋度为零却非恰当的闭 1-形式！",
        yue: "挑戰微積分兩大經典陷阱：處處可導但導數震盪唔連續，同埋旋度為零但唔係恰當嘅 1-形式！",
      },
      biggerIdea: {
        summary: "Part A: f(x) = x² sin(1/x) (f(0)=0) is differentiable at every real number with f'(0)=0, yet f'(x) = 2x sin(1/x) − cos(1/x) oscillates across [−1, 1] arbitrarily close to 0. Part B: dθ is closed yet non-exact on ℝ²\\{0}.",
        formula: "f'(0)=0,  lim_{x→0} f'(x) DNE   |   d(dθ)=0, ∮ dθ = 2π",
        note: "Darboux's theorem still guarantees f' has the intermediate-value property even when discontinuous!",
      },
      mount: (ctx) => mountChallengeNonexactDifferentiable(wrapCtx(ctx)),
    },
  ]);
})();
