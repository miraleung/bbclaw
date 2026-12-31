/* Parameterized ODE Phase Portraits, 1D/2D PDE Finite-Difference Canvas Steppers & Engineering Physics. */
(() => {
  const root = (window.StemEngines = window.StemEngines || {});
  const C = root.common;

  function eulerStep(f, x, y, dt, params) {
    const d = f(x, y, params) || { dx: 0, dy: 0 };
    const dx = Number.isFinite(d.dx) ? d.dx : 0;
    const dy = Number.isFinite(d.dy) ? d.dy : 0;
    return { x: x + dt * dx, y: y + dt * dy };
  }

  function rk4Step(f, x, y, dt, params) {
    const k1 = f(x, y, params) || { dx: 0, dy: 0 };
    const k2 = f(x + 0.5 * dt * k1.dx, y + 0.5 * dt * k1.dy, params) || { dx: 0, dy: 0 };
    const k3 = f(x + 0.5 * dt * k2.dx, y + 0.5 * dt * k2.dy, params) || { dx: 0, dy: 0 };
    const k4 = f(x + dt * k3.dx, y + dt * k3.dy, params) || { dx: 0, dy: 0 };
    const nx = x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
    const ny = y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
    return {
      x: Number.isFinite(nx) ? nx : x,
      y: Number.isFinite(ny) ? ny : y,
    };
  }

  function symplecticEulerStep(accelFn, q, p, dt, params) {
    const a = accelFn(q, p, params);
    const np = p + dt * (Number.isFinite(a) ? a : 0);
    const nq = q + dt * np;
    return { q: Number.isFinite(nq) ? nq : q, p: Number.isFinite(np) ? np : p };
  }

  function verletStep(accelFn, x, v, dt, params) {
    const a0 = accelFn(x, v, params) || 0;
    const nx = x + v * dt + 0.5 * a0 * dt * dt;
    const a1 = accelFn(nx, v, params) || 0;
    const nv = v + 0.5 * (a0 + a1) * dt;
    return { x: Number.isFinite(nx) ? nx : x, v: Number.isFinite(nv) ? nv : v };
  }

  function integrateTrajectory(f, x0, y0, dt = 0.04, steps = 160, method = "rk4", params = {}, maxBound = 20) {
    const pts = [{ x: x0, y: y0 }];
    let cx = x0;
    let cy = y0;
    const stepFn = method === "euler" ? eulerStep : rk4Step;
    for (let i = 0; i < steps; i++) {
      const next = stepFn(f, cx, cy, dt, params);
      if (!Number.isFinite(next.x) || !Number.isFinite(next.y)) break;
      if (Math.abs(next.x) > maxBound || Math.abs(next.y) > maxBound) break;
      cx = next.x;
      cy = next.y;
      pts.push({ x: cx, y: cy });
    }
    return pts;
  }

  function classifyJacobian(f, x0 = 0, y0 = 0, params = {}) {
    const h = 1e-3;
    const fx1 = f(x0 + h, y0, params) || { dx: 0, dy: 0 };
    const fx0 = f(x0 - h, y0, params) || { dx: 0, dy: 0 };
    const fy1 = f(x0, y0 + h, params) || { dx: 0, dy: 0 };
    const fy0 = f(x0, y0 - h, params) || { dx: 0, dy: 0 };
    const a = C.safeDiv(fx1.dx - fx0.dx, 2 * h, 0);
    const b = C.safeDiv(fy1.dx - fy0.dx, 2 * h, 0);
    const c = C.safeDiv(fx1.dy - fx0.dy, 2 * h, 0);
    const d = C.safeDiv(fy1.dy - fy0.dy, 2 * h, 0);
    const tr = a + d;
    const det = a * d - b * c;
    const disc = tr * tr - 4 * det;
    let kind = "Degenerate";
    if (det < -1e-4) kind = "Saddle";
    else if (Math.abs(tr) < 1e-3 && det > 1e-4) kind = "Center";
    else if (disc < -1e-4) kind = tr < 0 ? "Stable Spiral" : "Unstable Spiral";
    else if (det > 1e-4) kind = tr < 0 ? "Stable Node" : "Unstable Node";
    return { tr, det, disc, kind };
  }

  // 1D & 2D PDE Finite-Difference Steppers (CFL-guarded)
  function heat1dStep(u, alpha = 0.35, dt = 0.1, dx = 1) {
    const r = C.clamp((alpha * dt) / Math.max(1e-6, dx * dx), 0, 0.45);
    const n = u.length;
    const next = new Float64Array(n);
    next[0] = u[0];
    next[n - 1] = u[n - 1];
    for (let i = 1; i < n - 1; i++) {
      next[i] = u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]);
    }
    return next;
  }

  function wave1dStep(u, uPrev, c = 0.7, dt = 0.1, dx = 1) {
    const r2 = Math.pow(C.clamp((c * dt) / Math.max(1e-6, dx), 0, 0.9), 2);
    const n = u.length;
    const next = new Float64Array(n);
    next[0] = 0;
    next[n - 1] = 0;
    for (let i = 1; i < n - 1; i++) {
      next[i] = 2 * u[i] - uPrev[i] + r2 * (u[i + 1] - 2 * u[i] + u[i - 1]);
    }
    return next;
  }

  function burgers1dStep(u, nu = 0.05, dt = 0.05, dx = 0.2) {
    const n = u.length;
    const next = new Float64Array(n);
    const cfl = dt / Math.max(1e-6, dx);
    const diff = C.clamp((nu * dt) / Math.max(1e-6, dx * dx), 0, 0.4);
    for (let i = 1; i < n - 1; i++) {
      const adv = u[i] >= 0 ? u[i] * (u[i] - u[i - 1]) : u[i] * (u[i + 1] - u[i]);
      next[i] = C.clamp(u[i] - cfl * adv + diff * (u[i + 1] - 2 * u[i] + u[i - 1]), -10, 10);
    }
    next[0] = u[0];
    next[n - 1] = u[n - 1];
    return next;
  }

  function schrodinger1dStep(re, im, V, dt = 0.02, dx = 0.25) {
    // Explicit symplectic stagger (Visscher-like stable step with small dt + norm preservation)
    const n = re.length;
    const c = C.clamp(dt / Math.max(1e-4, 2 * dx * dx), 0, 0.22);
    const nextRe = new Float64Array(n);
    const nextIm = new Float64Array(n);
    for (let i = 1; i < n - 1; i++) {
      const lapIm = im[i + 1] - 2 * im[i] + im[i - 1];
      nextRe[i] = re[i] - c * lapIm + dt * (V[i] || 0) * im[i];
    }
    for (let i = 1; i < n - 1; i++) {
      const lapRe = nextRe[i + 1] - 2 * nextRe[i] + nextRe[i - 1];
      nextIm[i] = im[i] + c * lapRe - dt * (V[i] || 0) * nextRe[i];
    }
    // Renormalize total probability mass so L2 norm stays strictly 1
    let norm = 0;
    for (let i = 0; i < n; i++) norm += nextRe[i] * nextRe[i] + nextIm[i] * nextIm[i];
    const scale = norm > 1e-12 ? 1 / Math.sqrt(norm) : 1;
    for (let i = 0; i < n; i++) {
      nextRe[i] *= scale;
      nextIm[i] *= scale;
    }
    return { re: nextRe, im: nextIm };
  }

  function heat2dStep(grid, rows, cols, alpha = 0.2) {
    const r = C.clamp(alpha, 0, 0.22);
    const next = new Float64Array(rows * cols);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        if (x === 0 || x === cols - 1 || y === 0 || y === rows - 1) {
          next[idx] = grid[idx];
          continue;
        }
        const lap =
          grid[idx - 1] + grid[idx + 1] + grid[idx - cols] + grid[idx + cols] - 4 * grid[idx];
        next[idx] = grid[idx] + r * lap;
      }
    }
    return next;
  }

  // Engineering & Physics Steppers
  function beamBending(xNorm, loadPosNorm = 0.6, loadN = 1000, spanM = 4, ei = 1e5, mode = "simply-supported") {
    const x = C.clamp(xNorm, 0, 1) * spanM;
    const a = C.clamp(loadPosNorm, 0.05, 0.95) * spanM;
    const b = spanM - a;
    const P = Number.isFinite(loadN) ? loadN : 0;
    const EI = Math.max(1, ei);
    if (mode === "cantilever") {
      const M = x <= a ? -P * (a - x) : 0;
      const V = x <= a ? -P : 0;
      const w = x <= a ? (P * x * x * (3 * a - x)) / (6 * EI) : (P * a * a * (3 * x - a)) / (6 * EI);
      return { deflection: w, moment: M, shear: V };
    }
    // Simply supported beam at x=0 and x=L
    const rA = (P * b) / spanM;
    const rB = (P * a) / spanM;
    const V = x <= a ? rA : -rB;
    const M = x <= a ? rA * x : rB * (spanM - x);
    let w = 0;
    if (x <= a) {
      w = (P * b * x * (spanM * spanM - b * b - x * x)) / (6 * spanM * EI);
    } else {
      const xr = spanM - x;
      w = (P * a * xr * (spanM * spanM - a * a - xr * xr)) / (6 * spanM * EI);
    }
    return { deflection: w, moment: M, shear: V };
  }

  function gearTrain(stages, inputRpm = 1200, inputTorqueNm = 20) {
    let ratio = 1;
    for (const st of stages || []) {
      const drive = Math.max(4, st.drive || 12);
      const driven = Math.max(4, st.driven || 24);
      ratio *= driven / drive;
    }
    return {
      ratio,
      outputRpm: C.safeDiv(inputRpm, ratio, 0),
      outputTorqueNm: inputTorqueNm * ratio,
    };
  }

  function evDrivetrainStep(state, throttle = 0.5, gradeRad = 0, dt = 0.1) {
    const m = Math.max(400, state.massKg ?? 1600);
    const v = Math.max(0, state.v ?? 0);
    const maxTorque = state.maxTorqueNm ?? 320;
    const wheelR = Math.max(0.15, state.wheelR ?? 0.32);
    const gear = Math.max(1, state.gearRatio ?? 9.0);
    const fDrive = C.clamp(throttle, -1, 1) * ((maxTorque * gear) / wheelR);
    const fAero = 0.5 * 1.225 * 0.26 * 2.2 * v * v;
    const fRoll = 0.011 * m * 9.81 * Math.cos(gradeRad);
    const fGrade = m * 9.81 * Math.sin(gradeRad);
    const fNet = fDrive - fAero - fRoll - fGrade;
    const nextV = Math.max(0, v + (fNet / m) * dt);
    const powerW = fDrive * v;
    const capJ = Math.max(1e6, (state.batteryKwh ?? 60) * 3.6e6);
    const dSoc = -(powerW * dt) / capJ;
    return {
      ...state,
      v: nextV,
      x: (state.x ?? 0) + nextV * dt,
      powerKw: powerW / 1000,
      soc: C.clamp((state.soc ?? 0.8) + dSoc, 0, 1),
    };
  }

  function createPhasePortrait(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || config.title || "Phase portrait", "0 0 640 400");
    ctx.stage.append(svg);

    const rect = config.rect || { x: 56, y: 22, w: 560, h: 338 };
    const state = {
      x0: config.x0 ?? 1.8,
      y0: config.y0 ?? 1.2,
      method: config.method || "rk4",
      params: { ...(config.params || {}) },
    };

    const axesLayer = C.svgEl(ctx, svg, "g");
    const fieldLayer = C.svgEl(ctx, svg, "g");
    const trajLayer = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const handleCache = new Map();

    function render() {
      axesLayer.replaceChildren();
      fieldLayer.replaceChildren();
      trajLayer.replaceChildren();

      const map = C.axes(
        ctx,
        axesLayer,
        rect,
        { x: config.domain || [-3, 3], y: config.range || [-2.5, 2.5] },
        config.axesOpts || { xLabel: "x", yLabel: "y" },
      );
      const vf =
        config.field ||
        ((x, y, p) => ({ dx: y, dy: -(p.omega2 ?? 1) * x - (p.damping ?? 0.25) * y }));

      // Vector field arrows
      const nx = 15;
      const ny = 11;
      for (let ix = 0; ix < nx; ix++) {
        for (let iy = 0; iy < ny; iy++) {
          const vx = C.lerp(map.xDomain[0], map.xDomain[1], (ix + 0.5) / nx);
          const vy = C.lerp(map.yDomain[0], map.yDomain[1], (iy + 0.5) / ny);
          const vec = vf(vx, vy, state.params) || { dx: 0, dy: 0 };
          const mag = Math.hypot(vec.dx, vec.dy);
          if (mag < 1e-6 || !Number.isFinite(mag)) continue;
          const ux = vec.dx / mag;
          const uy = vec.dy / mag;
          const sx = map.toSvgX(vx);
          const sy = map.toSvgY(vy);
          const len = C.clamp(6 + Math.log1p(mag) * 5.5, 6, 16);
          const ex = map.clampSvgX(sx + ux * len);
          const ey = map.clampSvgY(sy - uy * len);
          C.svgEl(ctx, fieldLayer, "line", {
            x1: C.fmt(sx, 1),
            y1: C.fmt(sy, 1),
            x2: C.fmt(ex, 1),
            y2: C.fmt(ey, 1),
            stroke: "var(--muted)",
            "stroke-width": 1.4,
            opacity: 0.6,
          });
          C.svgEl(ctx, fieldLayer, "circle", {
            cx: C.fmt(ex, 1),
            cy: C.fmt(ey, 1),
            r: 1.7,
            fill: "var(--muted)",
            opacity: 0.75,
          });
        }
      }

      // Forward trajectory
      const traj = integrateTrajectory(vf, state.x0, state.y0, 0.04, 220, state.method, state.params, 25);
      const d = traj
        .map((p, idx) => {
          const sx = map.clampSvgX(map.toSvgX(p.x));
          const sy = map.clampSvgY(map.toSvgY(p.y));
          return `${idx === 0 ? "M" : "L"}${C.fmt(sx, 1)},${C.fmt(sy, 1)}`;
        })
        .join(" ");
      if (d) {
        C.svgEl(ctx, trajLayer, "path", {
          d,
          fill: "none",
          stroke: "var(--accent)",
          "stroke-width": 3,
          "stroke-linecap": "round",
        });
      }

      const eq = classifyJacobian(vf, 0, 0, state.params);
      const sx0 = map.toSvgX(C.clamp(state.x0, map.xDomain[0], map.xDomain[1]));
      const sy0 = map.toSvgY(C.clamp(state.y0, map.yDomain[0], map.yDomain[1]));
      C.syncHandle(ctx, handleLayer, handleCache, "x0", sx0, sy0, {
        color: "var(--coral, #DC5434)",
        r: 11,
        hitR: 24,
        label: "x₀",
        onDrag: (px, py) => {
          state.x0 = map.clampDataX(map.toDataX(px));
          state.y0 = map.clampDataY(map.toDataY(py));
          render();
        },
      });

      if (typeof config.onEval === "function") {
        const res = config.onEval(state, eq, traj);
        if (res) {
          ctx.status?.(C.sanitizeText(res.status, ""), res.tone || "");
          if (Array.isArray(res.readout)) C.readout(ctx, res.readout);
        }
      } else {
        ctx.status?.(`Equilibrium: ${eq.kind} · Start (${C.fmt(state.x0, 2)}, ${C.fmt(state.y0, 2)})`);
        C.readout(ctx, [
          ["Initial State", `(${C.fmt(state.x0, 2)}, ${C.fmt(state.y0, 2)})`],
          ["Jacobian Type", eq.kind],
          ["Integrator", state.method.toUpperCase()],
        ]);
      }
    }

    if (config.allowMethodSwitch && ctx.chipGroup) {
      ctx.controls.append(
        ctx.chipGroup(
          [
            { value: "rk4", label: "RK4" },
            { value: "euler", label: "Euler" },
          ],
          state.method,
          (m) => {
            state.method = m;
            render();
          },
        ),
      );
    }

    render();
    return { svg, render, getState: () => state, destroy: () => svg.remove() };
  }

  function createPDESolver(ctx, config = {}) {
    const W = 640;
    const H = 400;
    const wrap = C.makeEl(ctx, "div", {
      style: "position:relative;width:100%;height:100%;display:grid;place-items:center;",
    });
    const canvas = C.makeEl(ctx, "canvas", {
      width: W,
      height: H,
      style: "width:100%;height:100%;display:block;border-radius:12px;",
    });
    const svg = ctx.svg(config.ariaLabel || config.title || "PDE field", "0 0 640 400");
    svg.style.position = "absolute";
    svg.style.inset = "0";
    svg.style.width = "100%";
    svg.style.height = "100%";
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const rows = 40;
    const cols = 64;
    const state = {
      kind: config.kind || "heat2d", // "heat2d" | "heat1d" | "wave1d" | "burgers1d" | "schrodinger1d"
      running: true,
      sourceX: 0.5,
      sourceY: 0.5,
      grid2d: new Float64Array(rows * cols),
      u1d: new Float64Array(cols),
      uPrev1d: new Float64Array(cols),
      re1d: new Float64Array(cols),
      im1d: new Float64Array(cols),
      stepCount: 0,
    };

    function seedField() {
      state.stepCount = 0;
      const sx = C.clamp(Math.round(state.sourceX * (cols - 1)), 2, cols - 3);
      const sy = C.clamp(Math.round(state.sourceY * (rows - 1)), 2, rows - 3);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const d2 = (x - sx) * (x - sx) + (y - sy) * (y - sy);
          state.grid2d[y * cols + x] = Math.exp(-d2 / 28);
        }
      }
      for (let x = 0; x < cols; x++) {
        const d = x - sx;
        const env = Math.exp(-(d * d) / 24);
        state.u1d[x] = env;
        state.uPrev1d[x] = env;
        state.re1d[x] = env * Math.cos(0.45 * d);
        state.im1d[x] = env * Math.sin(0.45 * d);
      }
      // Normalize initial quantum wavefunction so sum(|psi|^2) === 1 from step 0
      let norm = 0;
      for (let x = 0; x < cols; x++) norm += state.re1d[x] * state.re1d[x] + state.im1d[x] * state.im1d[x];
      const invNorm = norm > 1e-12 ? 1 / Math.sqrt(norm) : 1;
      for (let x = 0; x < cols; x++) {
        state.re1d[x] *= invNorm;
        state.im1d[x] *= invNorm;
      }
    }
    seedField();

    const overlay = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const g2d = canvas.getContext("2d");

    function updateHandlePos(handleGroup, hx, hy) {
      if (!handleGroup) return;
      handleGroup.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", C.fmt(hx, 1));
        c.setAttribute("cy", C.fmt(hy, 1));
      });
      handleGroup.querySelectorAll("text").forEach((t) => {
        t.setAttribute("x", C.fmt(hx, 1));
        t.setAttribute("y", C.fmt(hy + 5, 1));
      });
    }

    const initHx = C.clamp(state.sourceX * W, 30, W - 30);
    const initHy = C.clamp(state.sourceY * H, 30, H - 30);
    const srcHandle = ctx.handle(handleLayer, initHx, initHy, {
      color: "var(--yellow, #E5A018)",
      r: 11,
      hitR: 24,
      label: "Src",
      onDrag: (nx, ny) => {
        state.sourceX = C.clamp(nx / W, 0.08, 0.92);
        state.sourceY = C.clamp(ny / H, 0.1, 0.9);
        seedField();
        updateHandlePos(srcHandle, C.clamp(state.sourceX * W, 30, W - 30), C.clamp(state.sourceY * H, 30, H - 30));
      },
    });

    function drawFrame() {
      if (state.running) {
        state.stepCount++;
        if (state.kind === "heat2d") {
          state.grid2d = heat2dStep(state.grid2d, rows, cols, 0.2);
        } else if (state.kind === "heat1d") {
          state.u1d = heat1dStep(state.u1d, 0.35, 0.1, 1);
        } else if (state.kind === "wave1d") {
          const next = wave1dStep(state.u1d, state.uPrev1d, 0.7, 0.1, 1);
          state.uPrev1d = state.u1d;
          state.u1d = next;
        } else if (state.kind === "burgers1d") {
          state.u1d = burgers1dStep(state.u1d, 0.04, 0.05, 0.2);
        } else if (state.kind === "schrodinger1d") {
          const V = new Float64Array(cols);
          const out = schrodinger1dStep(state.re1d, state.im1d, V, 0.02, 0.25);
          state.re1d = out.re;
          state.im1d = out.im;
        }
      }

      if (g2d) {
        const cs = getComputedStyle(canvas);
        const accentColor = cs.getPropertyValue("--accent").trim() || "#0F6E56";
        const surfaceLow = cs.getPropertyValue("--surface-low").trim() || "rgba(15, 23, 42, 0.06)";
        g2d.clearRect(0, 0, W, H);
        if (state.kind === "heat2d") {
          const cw = W / cols;
          const ch = H / rows;
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const v = C.clamp(state.grid2d[y * cols + x], 0, 1);
              const r = Math.round(C.lerp(18, 239, v));
              const g = Math.round(C.lerp(35, 110, v));
              const b = Math.round(C.lerp(66, 44, v));
              g2d.fillStyle = `rgb(${r},${g},${b})`;
              g2d.fillRect(x * cw, y * ch, Math.ceil(cw), Math.ceil(ch));
            }
          }
        } else {
          g2d.fillStyle = surfaceLow;
          g2d.fillRect(0, 0, W, H);
          g2d.beginPath();
          for (let x = 0; x < cols; x++) {
            const px = (x / (cols - 1)) * (W - 80) + 40;
            const val =
              state.kind === "schrodinger1d"
                ? (state.re1d[x] * state.re1d[x] + state.im1d[x] * state.im1d[x]) * 6
                : state.u1d[x];
            const py = H * 0.65 - C.clamp(val, -1.2, 1.4) * 140;
            if (x === 0) g2d.moveTo(px, py);
            else g2d.lineTo(px, py);
          }
          g2d.strokeStyle = accentColor;
          g2d.lineWidth = 3.2;
          g2d.stroke();
        }
      }

      updateHandlePos(srcHandle, C.clamp(state.sourceX * W, 30, W - 30), C.clamp(state.sourceY * H, 30, H - 30));
      ctx.status?.(`PDE (${state.kind}) · Step ${state.stepCount}`);
      C.readout(ctx, [
        ["Equation", state.kind],
        ["Time Steps", String(state.stepCount)],
      ]);
    }

    C.rafLoop(ctx, drawFrame);

    if (ctx.btn) {
      ctx.controls.append(
        ctx.btn("▶ Play / Pause", () => {
          ctx.sfx?.pop?.();
          state.running = !state.running;
        }, { primary: true }),
        ctx.btn("↺ Reset Pulse", () => {
          ctx.sfx?.pop?.();
          seedField();
        }),
      );
    }

    return { wrap, canvas, svg, getState: () => state, destroy: () => wrap.remove() };
  }

  root.fields = {
    eulerStep,
    rk4Step,
    symplecticEulerStep,
    verletStep,
    integrateTrajectory,
    classifyJacobian,
    heat1dStep,
    wave1dStep,
    burgers1dStep,
    schrodinger1dStep,
    heat2dStep,
    beamBending,
    gearTrain,
    evDrivetrainStep,
    createPhasePortrait,
    createPDESolver,
  };
})();
