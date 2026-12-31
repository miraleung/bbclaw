/* Unit 7 · Riemannian, Hyperbolic & Convex Geometry (PhD) */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  const GE = window.StemEngines?.geometry;
  const F = window.StemEngines?.fields;
  const C = window.StemEngines?.common;
  if (!S || !G) return;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, polyStr, fmt, safeDiv } = G;

  // 7.1 Persistent Homology (preserved)
  function mountVietorisRips(ctx) {
    const svg = ctx.svg("Vietoris-Rips persistent homology filtration and barcode", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    let eps = 38;
    const makeRing = () => [[150, 115], [225, 86], [295, 118], [310, 195], [262, 268], [175, 275], [120, 210], [148, 155]];
    let pts = makeRing();

    function f2Rank(rows, cols) {
      const m = rows.map((r) => r.slice());
      let rank = 0;
      for (let c = 0; c < cols && rank < m.length; c++) {
        let piv = -1;
        for (let r = rank; r < m.length; r++) { if (m[r][c]) { piv = r; break; } }
        if (piv === -1) continue;
        [m[rank], m[piv]] = [m[piv], m[rank]];
        for (let r = 0; r < m.length; r++) {
          if (r !== rank && m[r][c]) { for (let k = c; k < cols; k++) m[r][k] ^= m[rank][k]; }
        }
        rank++;
      }
      return rank;
    }

    function betti(radius) {
      const n = pts.length, edges = [], adj = Array.from({ length: n }, () => new Set());
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) <= 2 * radius) {
            edges.push([i, j]); adj[i].add(j); adj[j].add(i);
          }
        }
      }
      const seen = new Array(n).fill(false);
      let b0 = 0;
      for (let i = 0; i < n; i++) {
        if (seen[i]) continue;
        b0++;
        const q = [i]; seen[i] = true;
        while (q.length) {
          const u = q.pop();
          for (const v of adj[u]) { if (!seen[v]) { seen[v] = true; q.push(v); } }
        }
      }
      const tris = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (!adj[i].has(j)) continue;
        for (let k = j + 1; k < n; k++) if (adj[i].has(k) && adj[j].has(k)) tris.push([i, j, k]);
      }
      const edgeIdx = new Map(edges.map(([a, b], idx) => [`${a},${b}`, idx]));
      const d2Rows = tris.map(([a, b, c]) => {
        const row = new Uint8Array(edges.length);
        row[edgeIdx.get(`${a},${b}`)] = 1; row[edgeIdx.get(`${a},${c}`)] = 1; row[edgeIdx.get(`${b},${c}`)] = 1;
        return Array.from(row);
      });
      const rankD2 = edges.length ? f2Rank(d2Rows, edges.length) : 0;
      const b1 = Math.max(0, edges.length - (n - b0) - rankD2);
      return { edges, tris, b0, b1 };
    }

    const hPts = pts.map(([x, y], i) =>
      ctx.handle(handlesLayer, x, y, { color: "#0f172a", r: 7, hitR: 24, onDrag: (px, py) => { pts[i] = [clamp(px, 52, 360), clamp(py, 48, 326)]; render(); } }),
    );
    const hEps = ctx.handle(handlesLayer, 80 + (eps / 115) * 480, 368, {
      color: "#0284c7",
      r: 12,
      label: "ε",
      pulse: true,
      onDrag: (px) => { eps = clamp(((px - 80) / 480) * 115, 0, 115); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 392, y: 36, width: 214, height: 296, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "text", { x: 499, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Persistence Barcode");

      const { edges, tris, b0, b1 } = betti(eps);
      for (const [x, y] of pts) ctx.shape(drawLayer, "circle", { cx: x, cy: y, r: eps, fill: "#38bdf8", "fill-opacity": 0.17, stroke: "#0284c7", "stroke-width": 1, "stroke-opacity": 0.35 });
      for (const [i, j, k] of tris) ctx.shape(drawLayer, "polygon", { points: `${pts[i][0]},${pts[i][1]} ${pts[j][0]},${pts[j][1]} ${pts[k][0]},${pts[k][1]}`, fill: "#a7f3d0", "fill-opacity": 0.55 });
      for (const [i, j] of edges) ctx.shape(drawLayer, "line", { x1: pts[i][0], y1: pts[i][1], x2: pts[j][0], y2: pts[j][1], stroke: "#0f6e56", "stroke-width": 2.4 });
      pts.forEach(([x, y], i) => moveHandle(hPts[i], x, y));

      const xBar0 = 412, xBarW = 174;
      ctx.shape(drawLayer, "text", { x: xBar0, y: 86, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, `H₀ Components (${b0})`);
      ctx.shape(drawLayer, "text", { x: xBar0, y: 196, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-violet)" }, `H₁ Loops (${b1})`);

      const samples = Array.from({ length: 24 }, (_, k) => { const r = k * 5; const st = betti(r); return { r, b0: st.b0, b1: st.b1 }; });
      for (let i = 0; i < Math.min(6, pts.length); i++) {
        const deathIdx = samples.findIndex((s) => s.b0 <= i);
        const deathX = deathIdx === -1 ? xBar0 + xBarW : xBar0 + (samples[deathIdx].r / 115) * xBarW;
        ctx.shape(drawLayer, "line", { x1: xBar0, y1: 102 + i * 13, x2: deathX, y2: 102 + i * 13, stroke: "#0284c7", "stroke-width": 5, "stroke-linecap": "round" });
      }
      const loopSpans = [];
      let prevB1 = 0, openBirth = null;
      for (const s of samples) {
        if (s.b1 > prevB1) openBirth = s.r;
        else if (s.b1 < prevB1 && openBirth !== null) { loopSpans.push([openBirth, s.r]); openBirth = null; }
        prevB1 = s.b1;
      }
      if (openBirth !== null) loopSpans.push([openBirth, 115]);
      loopSpans.slice(0, 4).forEach(([b, d], i) => {
        ctx.shape(drawLayer, "line", { x1: xBar0 + (b / 115) * xBarW, y1: 214 + i * 16, x2: xBar0 + (d / 115) * xBarW, y2: 214 + i * 16, stroke: "#6d28d9", "stroke-width": 6, "stroke-linecap": "round" });
      });

      const curX = xBar0 + (eps / 115) * xBarW;
      ctx.shape(drawLayer, "line", { x1: curX, y1: 72, x2: curX, y2: 318, stroke: "#dc5434", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "line", { x1: 80, y1: 368, x2: 560, y2: 368, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hEps, 80 + (eps / 115) * 480, 368);

      ctx.status(b1 > 0 ? `🌟 Topological loop detected! β₁ = ${b1} persistent hole(s) at ε = ${eps.toFixed(0)}.` : `Sweeping radius ε = ${eps.toFixed(0)}: ${b0} connected island(s).`, b1 > 0 ? "good" : "");
      addReadout(ctx, [
        ["Filtration Radius ε", `${eps.toFixed(0)} px`],
        ["β₀ (Components)", String(b0)],
        ["β₁ (1D Holes)", String(b1), b1 > 0 ? "var(--violet)" : undefined],
        ["1-Simplices / 2-Simplices", `${edges.length} / ${tris.length}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Ring Cloud", () => { pts = makeRing(); eps = 38; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Two Clusters", () => { pts = [[115, 130], [160, 105], [170, 165], [120, 175], [265, 225], [315, 200], [320, 260], [270, 270]]; eps = 32; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.2 Euler Characteristic & Genus (preserved)
  function mountEulerGenus(ctx) {
    const svg = ctx.svg("3D polyhedron and torus Euler characteristic visualizer", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    let shapeId = "torus", subdivisions = 0, yaw = 0.55, pitch = 0.42;

    function subdivideFaces(V, F) {
      const nextV = V.slice(), nextF = [];
      for (const f of F) {
        const c = [0, 0, 0];
        for (const idx of f) { c[0] += V[idx][0]; c[1] += V[idx][1]; c[2] += V[idx][2]; }
        c[0] /= f.length; c[1] /= f.length; c[2] /= f.length;
        const cIdx = nextV.length; nextV.push(c);
        for (let i = 0; i < f.length; i++) nextF.push([f[i], f[(i + 1) % f.length], cIdx]);
      }
      return { V: nextV, F: nextF };
    }

    function buildMesh() {
      let mesh;
      if (shapeId === "tetra") {
        mesh = { V: [[0, 1.1, 0], [-1, -0.7, 0.8], [1, -0.7, 0.8], [0, -0.7, -1.0]], F: [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]], g: 0, label: "Tetrahedron" };
      } else if (shapeId === "cube") {
        mesh = {
          V: [[-0.85,-0.85,-0.85],[0.85,-0.85,-0.85],[0.85,0.85,-0.85],[-0.85,0.85,-0.85],[-0.85,-0.85,0.85],[0.85,-0.85,0.85],[0.85,0.85,0.85],[-0.85,0.85,0.85]],
          F: [[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[0,3,7,4]],
          g: 0,
          label: "Cube",
        };
      } else if (shapeId === "torus") {
        const nu = 10, nv = 8, V = [], F = [];
        for (let i = 0; i < nu; i++) {
          const u = (i / nu) * Math.PI * 2;
          for (let j = 0; j < nv; j++) {
            const v = (j / nv) * Math.PI * 2;
            const r = 1.05 + 0.42 * Math.cos(v);
            V.push([r * Math.cos(u), 0.42 * Math.sin(v), r * Math.sin(u)]);
            F.push([i * nv + j, ((i + 1) % nu) * nv + j, ((i + 1) % nu) * nv + ((j + 1) % nv), i * nv + ((j + 1) % nv)]);
          }
        }
        mesh = { V, F, g: 1, label: "Torus (g=1)" };
      } else {
        const nu = 12, nv = 6, R = 0.62, rTube = 0.25, V = [], F = [];
        const addTorus = (offsetX, skipI, skipJ) => {
          const base = V.length;
          for (let i = 0; i < nu; i++) {
            const u = ((i + 0.5) / nu) * Math.PI * 2;
            for (let j = 0; j < nv; j++) {
              const v = ((j + 0.5) / nv) * Math.PI * 2;
              const rad = R + rTube * Math.cos(v);
              V.push([offsetX + rad * Math.cos(u), rTube * Math.sin(v), rad * Math.sin(u)]);
              if (i === skipI && j === skipJ) continue;
              F.push([base + i * nv + j, base + ((i + 1) % nu) * nv + j, base + ((i + 1) % nu) * nv + ((j + 1) % nv), base + i * nv + ((j + 1) % nv)]);
            }
          }
          return base;
        };
        const leftBase = addTorus(-0.98, nu - 1, nv - 1);
        const rightBase = addTorus(0.98, nu / 2 - 1, nv - 1);
        const idxL = (i, j) => leftBase + ((i + nu) % nu) * nv + ((j + nv) % nv);
        const idxR = (i, j) => rightBase + ((i + nu) % nu) * nv + ((j + nv) % nv);
        const A = [idxL(nu - 1, nv - 1), idxL(0, nv - 1), idxL(0, 0), idxL(nu - 1, 0)];
        const B = [idxR(nu / 2, nv - 1), idxR(nu / 2 - 1, nv - 1), idxR(nu / 2 - 1, 0), idxR(nu / 2, 0)];
        for (let k = 0; k < 4; k++) { const nk = (k + 1) % 4; F.push([A[k], A[nk], B[nk], B[k]]); }
        mesh = { V, F, g: 2, label: "Double Torus (g=2)" };
      }
      for (let s = 0; s < subdivisions; s++) { const sub = subdivideFaces(mesh.V, mesh.F); mesh.V = sub.V; mesh.F = sub.F; }
      return mesh;
    }

    function countEdges(faces) {
      const set = new Set();
      for (const f of faces) {
        for (let i = 0; i < f.length; i++) {
          const a = f[i], b = f[(i + 1) % f.length];
          set.add(a < b ? `${a},${b}` : `${b},${a}`);
        }
      }
      return set;
    }

    const hOrbit = ctx.handle(handlesLayer, 400, 150, { color: "#6d28d9", r: 13, label: "↻", pulse: true, onDrag: (px, py) => { yaw = ((px - 320) / 165) * 1.4; pitch = clamp((200 - py) / 130, -1.1, 1.1); render(); } });

    function render() {
      drawLayer.replaceChildren();
      const mesh = buildMesh();
      const displayV = mesh.V.length, displayE = countEdges(mesh.F).size, displayF = mesh.F.length;
      const chi = displayV - displayE + displayF;

      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const proj = mesh.V.map(([x, y, z]) => {
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
        const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const scale = 118 / (1 - z2 * 0.14);
        return [320 + x1 * scale, 198 - y2 * scale, z2];
      });

      const sortedFaces = mesh.F.map((f) => ({ f, depth: f.reduce((s, idx) => s + proj[idx][2], 0) / f.length })).sort((a, b) => a.depth - b.depth);
      for (const { f, depth } of sortedFaces) {
        const shade = clamp(Math.round(210 + depth * 28), 160, 245);
        ctx.shape(drawLayer, "polygon", { points: f.map((idx) => `${proj[idx][0].toFixed(1)},${proj[idx][1].toFixed(1)}`).join(" "), fill: `rgb(${shade - 25}, ${shade}, ${Math.min(255, shade + 10)})`, "fill-opacity": 0.78, stroke: "#0f6e56", "stroke-width": 1.6 });
      }

      moveHandle(hOrbit, clamp(320 + Math.sin(yaw) * 165, 50, 590), clamp(200 - Math.sin(pitch) * 130, 44, 356));
      ctx.status(`χ = V − E + F = ${displayV} − ${displayE} + ${displayF} = ${chi} (genus g = ${mesh.g})`, "good");
      addReadout(ctx, [["Surface", mesh.label], ["V − E + F", `${displayV} − ${displayE} + ${displayF}`], ["Euler χ = 2 − 2g", String(chi), "var(--violet)"]]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "tetra", label: "Tetra (g=0)" }, { value: "cube", label: "Cube (g=0)" }, { value: "torus", label: "Torus (g=1)" }, { value: "double", label: "2-Torus (g=2)" }], shapeId, (v) => { shapeId = v; subdivisions = 0; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("✂ Subdivide Faces", () => { subdivisions = (subdivisions + 1) % 3; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Reset View", () => { yaw = 0.55; pitch = 0.42; subdivisions = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 7.3 Jacobi Geodesic Deviation (NEW PhD)
  function mountGeodesicDeviationJacobi(ctx) {
    const svg = ctx.svg("Jacobi equation J'' + K*J = 0 comparing positive, zero, and negative curvature", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let K = 1.0; // [-1, 1]
    let j0Dot = 0.35;

    const hK = ctx.handle(handlesLayer, 320 + K * 160, 354, {
      color: "#6d28d9",
      r: 12,
      label: "K",
      pulse: true,
      onDrag: (px) => { K = clamp(Math.round(((px - 320) / 160) * 10) / 10, -1.2, 1.2); render(); },
    });

    function integrateJacobi() {
      // Solve J'' + K*J = 0 with J(0)=0, J'(0)=j0Dot using RK4 from t=0..5
      const dt = 0.05, steps = 100;
      let J = 0, dJ = j0Dot;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        pts.push([t, J]);
        const f = (j, v) => ({ dx: v, dy: -K * j });
        const k1 = f(J, dJ);
        const k2 = f(J + 0.5 * dt * k1.dx, dJ + 0.5 * dt * k1.dy);
        const k3 = f(J + 0.5 * dt * k2.dx, dJ + 0.5 * dt * k2.dy);
        const k4 = f(J + dt * k3.dx, dJ + dt * k3.dy);
        J += (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
        dJ += (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
        if (Math.abs(J) > 8) break;
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      const map = C.axes(ctx, drawLayer, { x: 64, y: 28, w: 516, h: 278 }, { x: [0, 5], y: [-2.6, 2.6] }, { xLabel: "arc length s", yLabel: "±J(s)", yStep: 1 });

      const pts = integrateJacobi();
      const upper = pts.map(([s, j]) => `${map.toSvgX(s).toFixed(1)},${map.toSvgY(clamp(j, -2.2, 2.2)).toFixed(1)}`).join(" ");
      const lower = pts.map(([s, j]) => `${map.toSvgX(s).toFixed(1)},${map.toSvgY(clamp(-j, -2.2, 2.2)).toFixed(1)}`).join(" ");

      ctx.shape(drawLayer, "polyline", { points: upper, fill: "none", stroke: "#0f6e56", "stroke-width": 3.2 });
      ctx.shape(drawLayer, "polyline", { points: lower, fill: "none", stroke: "#0284c7", "stroke-width": 3.2 });

      // Mark conjugate points where J crosses 0 for s > 0.3
      const conj = pts.find(([s, j], i) => i > 4 && j * pts[i - 1][1] <= 0);
      if (conj) {
        const cx = map.toSvgX(conj[0]), cy = map.toSvgY(0);
        ctx.shape(drawLayer, "circle", { cx, cy, r: 6.5, fill: "#dc5434", stroke: "#ffffff", "stroke-width": 1.6 });
        C.callout(ctx, drawLayer, cx, cy - 22, "Conjugate Point!", { fontSize: 10.5, stroke: "#dc5434" });
      }

      ctx.shape(drawLayer, "line", { x1: 128, y1: 354, x2: 512, y2: 354, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hK, 320 + K * 160, 354);

      const regime = K > 0.05 ? "Positive K > 0 (Converges to conjugate points!)" : K < -0.05 ? "Negative K < 0 (Exponential divergence!)" : "Flat K = 0 (Linear separation)";
      ctx.status(regime, K > 0.05 || K < -0.05 ? "good" : "");
      addReadout(ctx, [
        ["Sectional Curvature K", K.toFixed(1)],
        ["Behavior", K > 0.05 ? "sin(√K s) refocusing" : K < -0.05 ? "sinh(√|K| s) diverging" : "Linear J(s) = v₀·s"],
        ["Conjugate Point", conj ? `s ≈ ${conj[0].toFixed(2)}` : "None (no refocusing)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Sphere K = +1", () => { K = 1.0; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Plane K = 0", () => { K = 0.0; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Hyperbolic K = −1", () => { K = -1.0; ctx.sfx.whoosh(); render(); }, { className: "geo-btn-violet" }),
    ]);

    render();
  }

  // 7.4 Hyperbolic {p,q} Tilings (NEW PhD)
  function mountFuchsianHyperbolicTilings(ctx) {
    const svg = ctx.svg("Hyperbolic Fuchsian {p,q} tessellations in the Poincaré disk", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "fuchs-clip" });
    ctx.shape(clip, "circle", { cx: 320, cy: 200, r: 160 });

    const drawLayer = ctx.shape(svg, "g", { "clip-path": "url(#fuchs-clip)" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 160;

    let pqKey = "5,4";
    let rotOffset = 0;

    const presets = {
      "5,4": { p: 5, q: 4, label: "{5,4}" },
      "7,3": { p: 7, q: 3, label: "{7,3}" },
      "4,5": { p: 4, q: 5, label: "{4,5}" },
      "3,7": { p: 3, q: 7, label: "{3,7}" },
    };

    const hRot = ctx.handle(handlesLayer, cx + R, cy, {
      color: "#0f6e56",
      r: 12,
      label: "↻",
      pulse: true,
      onDrag: (px, py) => { rotOffset = Math.atan2(py - cy, px - cx); render(); },
    });

    // Complex hyperbolic reflection across geodesic (a,b) in unit disk
    const cAdd = (u, v) => [u[0] + v[0], u[1] + v[1]];
    const cSub = (u, v) => [u[0] - v[0], u[1] - v[1]];
    const cMul = (u, v) => [u[0] * v[0] - u[1] * v[1], u[0] * v[1] + u[1] * v[0]];
    const cConj = (u) => [u[0], -u[1]];
    const cDiv = (u, v) => { const d = v[0] * v[0] + v[1] * v[1] || 1e-9; return [(u[0] * v[0] + u[1] * v[1]) / d, (u[1] * v[0] - u[0] * v[1]) / d]; };

    function mobiusShift(z, center) {
      return cDiv(cAdd(z, center), cAdd([1, 0], cMul(cConj(center), z)));
    }

    function drawPoly(verts, fillCol) {
      const pts = [];
      for (let i = 0; i < verts.length; i++) {
        const a = verts[i], b = verts[(i + 1) % verts.length];
        const geo = GE.poincareGeodesicPoints({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, 10);
        for (const g of geo) pts.push([cx + g.x * R, cy + g.y * R]);
      }
      ctx.shape(drawLayer, "polygon", { points: polyStr(pts), fill: fillCol, "fill-opacity": 0.65, stroke: "var(--ink)", "stroke-width": 1.3 });
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)" });

      const { p, q } = presets[pqKey];
      // Hyperbolic radius of regular {p,q} central polygon in Poincaré disk:
      const cosPiP = Math.cos(Math.PI / p), sinPiQ = Math.sin(Math.PI / q);
      const coshR = (cosPiP * Math.cos(Math.PI / q)) / (Math.sin(Math.PI / p) * sinPiQ);
      const rDisk = Math.sqrt(Math.max(0.01, (coshR - 1) / (coshR + 1)));

      const central = Array.from({ length: p }, (_, i) => {
        const a = rotOffset + (i * 2 * Math.PI) / p;
        return [rDisk * Math.cos(a), rDisk * Math.sin(a)];
      });
      drawPoly(central, "var(--geo-svg-green-fill)");

      // First & second ring of hyperbolic neighbors via reflection across midpoint geodesics
      const reflectEdge = (poly, p1, p2) => {
        // Compute hyperbolic midpoint m of (p1, p2) and rotate by pi around m via disk automorphism
        const num = cAdd(p1, p2);
        const den = [1 + p1[0] * p2[0] + p1[1] * p2[1], p1[0] * p2[1] - p1[1] * p2[0]];
        // Better: reflect in Euclidean circle orthogonal to unit circle through p1, p2
        const cross = p1[0] * p2[1] - p1[1] * p2[0];
        if (Math.abs(cross) < 1e-4) {
          const ang = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
          const c2 = Math.cos(2 * ang), s2 = Math.sin(2 * ang);
          return poly.map(([x, y]) => [x * c2 + y * s2, x * s2 - y * c2]);
        }
        const n1 = p1[0] * p1[0] + p1[1] * p1[1], n2 = p2[0] * p2[0] + p2[1] * p2[1];
        const ox = ((1 + n1) * p2[1] - (1 + n2) * p1[1]) / (2 * cross);
        const oy = (p1[0] * (1 + n2) - p2[0] * (1 + n1)) / (2 * cross);
        const r2 = Math.max(1e-4, ox * ox + oy * oy - 1);
        return poly.map(([x, y]) => {
          const dx = x - ox, dy = y - oy;
          const d2 = Math.max(1e-5, dx * dx + dy * dy);
          return [ox + (r2 / d2) * dx, oy + (r2 / d2) * dy];
        });
      };

      const ring1 = [];
      for (let i = 0; i < p; i++) {
        const nb = reflectEdge(central, central[i], central[(i + 1) % p]);
        drawPoly(nb, i % 2 === 0 ? "var(--geo-svg-blue-fill)" : "var(--geo-svg-amber-fill)");
        ring1.push(nb);
      }
      for (let i = 0; i < p; i++) {
        const nb = ring1[i];
        for (let e = 0; e < p; e++) {
          const nb2 = reflectEdge(nb, nb[e], nb[(e + 1) % p]);
          const cent = nb2.reduce((acc, v) => [acc[0] + v[0] / p, acc[1] + v[1] / p], [0, 0]);
          if (Math.hypot(cent[0], cent[1]) > 0.35 && Math.hypot(cent[0], cent[1]) < 0.96) {
            drawPoly(nb2, (i + e) % 2 === 0 ? "var(--geo-svg-green-fill)" : "var(--geo-svg-cream-fill)");
          }
        }
      }

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--ink)", "stroke-width": 2.6 });
      moveHandle(hRot, cx + R * Math.cos(rotOffset), cy + R * Math.sin(rotOffset));

      const hypArea = (p - 2) * Math.PI - (2 * Math.PI * p) / q;
      ctx.status(`Hyperbolic {${p},${q}} tiling: (${p}−2)(${q}−2) = ${(p - 2) * (q - 2)} > 4!`, "good");
      addReadout(ctx, [
        ["Schläfli {p, q}", `{${p}, ${q}}`],
        ["Vertex Angle", `${(360 / q).toFixed(1)}° (${q} per vertex)`],
        ["Gauss-Bonnet Area", `${hypArea.toFixed(3)} sr`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(Object.entries(presets).map(([k, v]) => ({ value: k, label: v.label })), pqKey, (v) => { pqKey = v; render(); }),
    ]);

    render();
  }

  // 7.5 Soap-Film Minimal Catenoid & Plateau Collapse (NEW PhD)
  function mountMinimalSurfacesCatenoid(ctx) {
    const svg = ctx.svg("Minimal surface soap film catenoid between two coaxial rings and Goldschmidt collapse", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 110;

    let halfSep = 54; // half-distance h between rings in px (critical h/R ≈ 0.6627)

    const hSep = ctx.handle(handlesLayer, cx + R, cy - halfSep, {
      color: "#0f6e56",
      r: 12,
      label: "↕",
      pulse: true,
      onDrag: (_, py) => { halfSep = clamp(cy - py, 16, 108); render(); },
    });

    function solveCatenoidC(ratio) {
      // Find smallest c/R solving R/c = cosh(h/c) => u = h/c, ratio = u / cosh(u)
      let bestU = 0.5, bestDiff = 99;
      for (let u = 0.05; u <= 1.2; u += 0.005) {
        const diff = Math.abs(u / Math.cosh(u) - ratio);
        if (diff < bestDiff) { bestDiff = diff; bestU = u; }
      }
      return halfSep / bestU;
    }

    function render() {
      drawLayer.replaceChildren();
      const ratio = halfSep / R;
      const collapsed = ratio > 0.6627;

      if (!collapsed) {
        const c = solveCatenoidC(ratio);
        const leftPts = [], rightPts = [];
        for (let i = 0; i <= 30; i++) {
          const z = -halfSep + (i / 30) * 2 * halfSep;
          const r = c * Math.cosh(z / c);
          leftPts.push([cx - r, cy + z]);
          rightPts.push([cx + r, cy + z]);
        }
        const polyPts = [...leftPts, ...rightPts.slice().reverse()];
        ctx.shape(drawLayer, "polygon", { points: polyStr(polyPts), fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.6, stroke: "#0284c7", "stroke-width": 2.8 });
        // Waist circle
        ctx.shape(drawLayer, "ellipse", { cx, cy, rx: c, ry: c * 0.22, fill: "none", stroke: "#6d28d9", "stroke-width": 2, "stroke-dasharray": "4 3" });
      } else {
        // Two flat soap disks (Goldschmidt discontinuous solution)
        ctx.shape(drawLayer, "ellipse", { cx, cy: cy - halfSep, rx: R, ry: 20, fill: "var(--geo-svg-amber-fill)", "fill-opacity": 0.75 });
        ctx.shape(drawLayer, "ellipse", { cx, cy: cy + halfSep, rx: R, ry: 20, fill: "var(--geo-svg-amber-fill)", "fill-opacity": 0.75 });
      }

      // Top and bottom brass rings
      for (const yRing of [cy - halfSep, cy + halfSep]) {
        ctx.shape(drawLayer, "ellipse", { cx, cy: yRing, rx: R, ry: 20, fill: "none", stroke: "#b45309", "stroke-width": 4 });
      }

      moveHandle(hSep, cx + R, cy - halfSep);

      ctx.status(
        collapsed
          ? `⚠️ h/R = ${ratio.toFixed(3)} > 0.6627 — Catenoid pops into two flat Goldschmidt disks!`
          : `🌟 Minimal Catenoid (H = 0 everywhere)! Pull rings past h/R = 0.6627 to snap it!`,
        collapsed ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Half-Gap / Radius (h/R)", ratio.toFixed(3)],
        ["Critical Limit", "0.6627"],
        ["Soap Film State", collapsed ? "2 Flat Disks" : "Minimal Catenoid (H=0)", collapsed ? "var(--geo-svg-red)" : "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Close Rings (Catenoid)", () => { halfSep = 45; ctx.sfx.win(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Past 0.663 (Snap!)", () => { halfSep = 86; ctx.sfx.boing(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 7.6 Minkowski Sum & Brunn-Minkowski (NEW PhD)
  function mountConvexHullMinkowski(ctx) {
    const svg = ctx.svg("Minkowski sum A + B of two convex polygons and Brunn-Minkowski inequality", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let bScale = 0.7;
    let bRot = 0.4;

    const polyA = [[-1, -0.7], [1, -0.7], [0.2, 1.0], [-0.9, 0.5]];
    const hB = ctx.handle(handlesLayer, 260, 120, {
      color: "#d97706",
      r: 12,
      label: "B",
      pulse: true,
      onDrag: (px, py) => {
        bRot = Math.atan2(py - 120, px - 220);
        bScale = clamp(Math.hypot(px - 220, py - 120) / 55, 0.3, 1.25);
        render();
      },
    });

    function convexHull(pts) {
      const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], hi = [];
      for (const p of s) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = s.length - 1; i >= 0; i--) { const p = s[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
      lo.pop(); hi.pop();
      return lo.concat(hi);
    }

    function polyArea(pts) {
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        a += p[0] * q[1] - q[0] * p[1];
      }
      return Math.abs(a) * 0.5;
    }

    function render() {
      drawLayer.replaceChildren();
      const polyB = [[0.8, 0], [0, 0.8], [-0.8, 0], [0, -0.8]].map(([x, y]) => [
        bScale * (x * Math.cos(bRot) - y * Math.sin(bRot)),
        bScale * (x * Math.sin(bRot) + y * Math.cos(bRot)),
      ]);
      const sumPts = [];
      for (const pa of polyA) for (const pb of polyB) sumPts.push([pa[0] + pb[0], pa[1] + pb[1]]);
      const mink = convexHull(sumPts);

      const drawAt = (pts, ox, oy, sc, fill, stroke) => {
        ctx.shape(drawLayer, "polygon", {
          points: polyStr(pts.map(([x, y]) => [ox + x * sc, oy - y * sc])),
          fill,
          "fill-opacity": 0.65,
          stroke,
          "stroke-width": 2.6,
        });
      };

      drawAt(polyA, 115, 220, 42, "var(--geo-svg-green-fill)", "#0f6e56");
      drawAt(polyB, 220, 120, 42, "var(--geo-svg-amber-fill)", "#d97706");
      drawAt(mink, 445, 200, 56, "var(--geo-svg-blue-fill)", "#0284c7");

      ctx.shape(drawLayer, "text", { x: 115, y: 310, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-green)" }, "Convex A");
      ctx.shape(drawLayer, "text", { x: 220, y: 210, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-amber)" }, "Convex B");
      ctx.shape(drawLayer, "text", { x: 445, y: 345, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--geo-svg-blue)" }, "Minkowski Sum A ⊕ B");

      moveHandle(hB, 220 + Math.cos(bRot) * bScale * 55, 120 + Math.sin(bRot) * bScale * 55);

      const aA = polyArea(polyA), aB = polyArea(polyB), aM = polyArea(mink);
      const lhs = Math.sqrt(aM), rhs = Math.sqrt(aA) + Math.sqrt(aB);
      ctx.status(`Brunn-Minkowski: √Area(A⊕B) = ${lhs.toFixed(2)} ≥ √Area(A) + √Area(B) = ${rhs.toFixed(2)}!`, "good");
      addReadout(ctx, [
        ["Area(A) / Area(B)", `${aA.toFixed(2)} / ${aB.toFixed(2)}`],
        ["Area(A ⊕ B)", aM.toFixed(2)],
        ["√A_sum vs √A+√B", `${lhs.toFixed(2)} ≥ ${rhs.toFixed(2)}`, "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Align B with A", () => { bRot = 0; bScale = 0.8; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Twist 45°", () => { bRot = Math.PI / 4; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 7.7 Tropical Geometry & Newton Duals (NEW PhD)
  function mountTropicalGeometry(ctx) {
    const svg = ctx.svg("Tropical geometry max-plus curve and dual Newton subdivision", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    // Tropical polynomial: max(a + x, b + y, c + x + y, 0) -> bends along piecewise-linear tropical curve!
    let a = 1.0, b = 1.0, c = -0.8;

    const hP = ctx.handle(handlesLayer, 200, 200, {
      color: "#0f6e56",
      r: 12,
      label: "a,b",
      pulse: true,
      onDrag: (px, py) => {
        a = clamp(((px - 220) / 55), -1.8, 1.8);
        b = clamp(((200 - py) / 55), -1.8, 1.8);
        render();
      },
    });
    const hC = ctx.handle(handlesLayer, 320, 354, {
      color: "#d97706",
      r: 12,
      label: "c",
      onDrag: (px) => { c = clamp(((px - 320) / 90), -1.8, 1.5); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      const map = C.axes(ctx, drawLayer, { x: 46, y: 28, w: 340, h: 282 }, { x: [-3.2, 3.2], y: [-3.2, 3.2] }, { xLabel: "x", yLabel: "y" });

      // Tropical locus: where two of {0, a+x, b+y, c+x+y} tie for maximum -> sample on fine grid to draw zero-locus segments!
      const terms = [
        (x, y) => 0,
        (x, y) => a + x,
        (x, y) => b + y,
        (x, y) => c + x + y,
      ];
      // Evaluate pairwise boundary segments cleanly
      const segs = [];
      const N = 48;
      const dx = 6.4 / N, dy = 6.4 / N;
      const winner = (x, y) => {
        let best = 0, bestV = terms[0](x, y);
        for (let k = 1; k < 4; k++) { const v = terms[k](x, y); if (v > bestV) { bestV = v; best = k; } }
        return best;
      };
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const x = -3.2 + (i + 0.5) * dx, y = -3.2 + (j + 0.5) * dy;
          const w0 = winner(x, y);
          const wx = winner(x + dx, y);
          const wy = winner(x, y + dy);
          if (wx !== w0) segs.push([[x + dx * 0.5, y - dy * 0.5], [x + dx * 0.5, y + dy * 0.5]]);
          if (wy !== w0) segs.push([[x - dx * 0.5, y + dy * 0.5], [x + dx * 0.5, y + dy * 0.5]]);
        }
      }
      for (const [p1, p2] of segs) {
        ctx.shape(drawLayer, "line", { x1: map.toSvgX(p1[0]), y1: map.toSvgY(p1[1]), x2: map.toSvgX(p2[0]), y2: map.toSvgY(p2[1]), stroke: "#0f6e56", "stroke-width": 3, "stroke-linecap": "round" });
      }

      // Dual Newton Square on right: (0,0), (1,0), (0,1), (1,1)
      const nx = 445, ny = 240, nSize = 116;
      ctx.shape(drawLayer, "rect", { x: nx, y: ny - nSize, width: nSize, height: nSize, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 2.4 });
      // Diagonal depends on sign of (c + 0) vs (a + b)
      const diagMain = c + 0 > a + b;
      if (diagMain) {
        ctx.shape(drawLayer, "line", { x1: nx, y1: ny, x2: nx + nSize, y2: ny - nSize, stroke: "#d97706", "stroke-width": 2.8 });
      } else {
        ctx.shape(drawLayer, "line", { x1: nx + nSize, y1: ny, x2: nx, y2: ny - nSize, stroke: "#0284c7", "stroke-width": 2.8 });
      }
      ctx.shape(drawLayer, "text", { x: nx + nSize / 2, y: ny - nSize - 14, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Dual Newton Subdivision");

      ctx.shape(drawLayer, "line", { x1: 158, y1: 354, x2: 455, y2: 354, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hP, map.toSvgX(a), map.toSvgY(b));
      moveHandle(hC, 320 + c * 90, 354);

      ctx.status(`Tropical flip at c = a + b (${(a + b).toFixed(2)}) swaps the dual Newton diagonal!`, "good");
      addReadout(ctx, [
        ["Weights (a, b, c)", `${a.toFixed(1)}, ${b.toFixed(1)}, ${c.toFixed(1)}`],
        ["Newton Flip", c > a + b ? "Diagonal (0,0)–(1,1)" : "Diagonal (1,0)–(0,1)"],
        ["Curve Type", "Piecewise-linear Tropical"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flip Diagonal (c > a+b)", () => { a = 0.2; b = 0.2; c = 1.2; ctx.sfx.win(); render(); }, { className: "geo-btn-amber" }),
      ctx.btn("Classic Tripod (c = −1)", () => { a = 0.6; b = 0.6; c = -1.0; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
    ]);

    render();
  }

  // 7.8 Symplectic Non-Squeezing (NEW PhD)
  function mountSymplecticAreaGromov(ctx) {
    const svg = ctx.svg("Symplectic area preservation dp ∧ dq and Gromov non-squeezing", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let shear = 0.8;
    let rotDeg = 25;

    const hShear = ctx.handle(handlesLayer, 320 + shear * 100, 354, {
      color: "#0f6e56",
      r: 12,
      label: "S",
      pulse: true,
      onDrag: (px) => { shear = clamp((px - 320) / 100, -1.6, 1.6); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      const map = C.axes(ctx, drawLayer, { x: 80, y: 24, w: 480, h: 290 }, { x: [-3.2, 3.2], y: [-2.2, 2.2] }, { xLabel: "q", yLabel: "p" });

      // Symplectic matrix M = R(theta) * [[1, shear], [0, 1]] (det = 1!)
      const th = (rotDeg * Math.PI) / 180;
      const c = Math.cos(th), s = Math.sin(th);
      const M = [c, c * shear - s, s, s * shear + c];

      const origPts = [], sympPts = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const q = Math.cos(a), p = Math.sin(a);
        origPts.push([map.toSvgX(q), map.toSvgY(p)]);
        const t = GE.applyMat2(M, { x: q, y: p });
        sympPts.push([map.toSvgX(t.x), map.toSvgY(t.y)]);
      }

      // Gromov cylinder bounds |q| <= 1
      ctx.shape(drawLayer, "line", { x1: map.toSvgX(-1), y1: map.rect.y, x2: map.toSvgX(-1), y2: map.rect.y + map.rect.h, stroke: "#dc5434", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: map.toSvgX(1), y1: map.rect.y, x2: map.toSvgX(1), y2: map.rect.y + map.rect.h, stroke: "#dc5434", "stroke-width": 1.8, "stroke-dasharray": "5 4" });

      ctx.shape(drawLayer, "polygon", { points: polyStr(origPts), fill: "none", stroke: "var(--muted)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "polygon", { points: polyStr(sympPts), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.55, stroke: "#0f6e56", "stroke-width": 3 });

      ctx.shape(drawLayer, "line", { x1: 160, y1: 354, x2: 480, y2: 354, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hShear, 320 + shear * 100, 354);

      const svd = GE.svd2x2(M);
      ctx.status(`det(M) = ${fmt(svd.det, 3)} = 1.000 — symplectic area πr² stays strictly conserved!`, "good");
      addReadout(ctx, [
        ["Phase Area", "π · 1² = 3.1416 (Locked)"],
        ["det(Symplectic M)", fmt(svd.det, 3), "var(--success)"],
        ["Stretch σ₁ / σ₂", `${fmt(svd.s1, 2)} / ${fmt(svd.s2, 2)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↻ Rotate +30°", () => { rotDeg = (rotDeg + 30) % 360; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("↺ Identity", () => { shear = 0; rotDeg = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  S.registerUnit("geometry", "u7-riemannian-topology-phd", [
    {
      id: "vietoris-rips",
      tier: "phd",
      icon: "🕸️",
      title: "Persistent Homology",
      prompt: "Grow ε-balls around data points to uncover persistent loops in the barcode.",
      speech: {
        en: "Inflate balls around each point to watch topological holes be born and filled!",
        fr: "Fais grandir les boules autour des points pour voir naître et disparaître les trous !",
        zh: "放大每个数据点周围的圆球，在条形码里观察拓扑孔洞何时诞生与消失！",
        yue: "放大每個數據點周圍嘅圓球，喺條形碼入面睇到拓撲窿幾時出現同消失！",
      },
      biggerIdea: {
        summary: "Topological Data Analysis sweeps a scale radius ε to build Vietoris-Rips simplices. Short-lived bars are noise, while long H₁ bars reveal genuine loops in high-dimensional data.",
        formula: "β_k = dim(ker ∂_k) − dim(im ∂_{k+1})  over  𝔽₂",
        note: "Drag the ε slider or pull points closer together to close the loop early.",
      },
      mount: (ctx) => mountVietorisRips(wrapCtx(ctx)),
    },
    {
      id: "euler-genus",
      tier: "phd",
      icon: "🍩",
      title: "Euler Characteristic & Genus",
      prompt: "Subdivide faces and add donut handles to watch V − E + F track the genus!",
      speech: {
        en: "Count vertices, edges, and faces — no matter how you slice a torus, V minus E plus F stays zero!",
        fr: "Compte sommets, arêtes et faces : pour un tore, V moins E plus F vaut toujours zéro !",
        zh: "无论怎样细分表面，顶点数减棱数加面数永远只取决于洞的数量！",
        yue: "無論點樣細分表面，頂點數減邊數加面數永遠只取決於有幾多個窿！",
      },
      biggerIdea: {
        summary: "Subdividing a mesh adds vertices, edges, and faces in lockstep so χ = V − E + F never budges. Only punching a new tunnel (increasing genus g by 1) drops χ by 2.",
        formula: "χ(Σ_g) = V − E + F = 2 − 2g",
        note: "Drag the ↻ handle to spin the 3D surface and inspect its tunnels.",
      },
      mount: (ctx) => mountEulerGenus(wrapCtx(ctx)),
    },
    {
      id: "geodesic-deviation-jacobi",
      tier: "phd",
      icon: "🌊",
      title: "Jacobi Geodesic Deviation",
      prompt: "Launch twin geodesics on K>0, K=0, and K<0 spaces — see curvature pull them together or apart!",
      speech: {
        en: "Tune sectional curvature K from positive to negative and watch nearby geodesics focus or fly apart!",
        fr: "Fais varier la courbure sectionnelle K et observe les géodésiques voisines converger ou diverger !",
        zh: "调节截面曲率 K 从正到负，观察相邻测地线是重新汇聚还是指数发散！",
        yue: "調節截面曲率 K 由正變負，觀察相鄰測地線點樣匯聚或者發散！",
      },
      biggerIdea: {
        summary: "The Jacobi equation J″ + K J = 0 governs tidal acceleration between neighboring geodesics. Positive curvature K > 0 bends geodesics back toward conjugate points (like meridians meeting at the poles), while K < 0 causes exponential divergence!",
        formula: "D²J/dt² + R(J, γ̇)γ̇ = 0   ⇒   J″ + K J = 0",
        note: "Watch the coral Conjugate Point marker appear whenever K > 0.",
      },
      mount: (ctx) => mountGeodesicDeviationJacobi(wrapCtx(ctx)),
    },
    {
      id: "fuchsian-hyperbolic-tilings",
      tier: "phd",
      icon: "🐡",
      title: "Hyperbolic {p,q} Tilings",
      prompt: "Pick {p,q} with (p−2)(q−2)>4 and explore Escher-style hyperbolic tessellations!",
      speech: {
        en: "Choose hyperbolic Schläfli symbols like {5,4} or {7,3} to tile the Poincaré disk with curved polygons!",
        fr: "Choisis des pavages {5,4} ou {7,3} pour tesseller le disque de Poincaré à l'infini !",
        zh: "选择满足 (p−2)(q−2)>4 的双曲铺砌 {5,4} 或 {7,3}，在庞加莱圆盘中无限镶嵌！",
        yue: "揀選雙曲密鋪 {5,4} 或者 {7,3}，喺龐加萊圓盤入面無限鑲嵌！",
      },
      biggerIdea: {
        summary: "In flat space only {3,6}, {4,4}, and {6,3} tile regularly because (p−2)(q−2) = 4. Whenever (p−2)(q−2) > 4, polygons become too tight in Euclidean space—so they only fit in negative-curvature hyperbolic space!",
        formula: "(p − 2)(q − 2) > 4   ·   Area = (p − 2)π − 2πp/q",
        note: "Drag ↻ around the rim to spin the Fuchsian symmetry group.",
      },
      mount: (ctx) => mountFuchsianHyperbolicTilings(wrapCtx(ctx)),
    },
    {
      id: "minimal-surfaces-catenoid",
      tier: "phd",
      icon: "🧼",
      title: "Soap-Film Catenoid & Plateau",
      prompt: "Pull the two rings apart — watch the minimal catenoid snap into two flat disks at h/R ≈ 0.663!",
      speech: {
        en: "Stretch the soap film between two rings until it reaches the Plateau limit and snaps into two disks!",
        fr: "Écarte les deux anneaux jusqu'au seuil critique où la caténoïde claque en deux disques plats !",
        zh: "拉开两个金属圆环，当间距超过极限比例时，极小曲面悬链面突然断裂成两个圆盘！",
        yue: "拉開兩個圓環，當距離超過臨界比例時，懸鏈極小曲面會突然斷成兩個圓盤！",
      },
      biggerIdea: {
        summary: "Surface tension forces soap films to minimize area, giving zero mean curvature H = ½(κ₁ + κ₂) = 0 everywhere. Between two coaxial rings, the smooth catenoid minimizes area only while h/R ≤ 0.6627 — beyond that, two flat disks win!",
        formula: "r(z) = c cosh(z/c),   H = 0,   (h/R)_crit ≈ 0.6627",
        note: "Drag ↕ smoothly across h/R = 0.663 to witness the bifurcation!",
      },
      mount: (ctx) => mountMinimalSurfacesCatenoid(wrapCtx(ctx)),
    },
    {
      id: "convex-hull-minkowski",
      tier: "phd",
      icon: "📦",
      title: "Minkowski Sum & Mixed Area",
      prompt: "Drag the convex polygons and compute A ⊕ B and Brunn-Minkowski's square-root concavity!",
      speech: {
        en: "Sweep polygon B around polygon A to build the Minkowski sum and test the Brunn-Minkowski inequality!",
        fr: "Fais glisser le polygone B autour de A pour construire la somme de Minkowski A ⊕ B !",
        zh: "把凸多边形 B 绕着 A 扫描一圈，生成闵可夫斯基和并检验布伦-闵可夫斯基不等式！",
        yue: "將凸多邊形 B 圍住 A 掃一圈，生成閔可夫斯基和並驗證不等式！",
      },
      biggerIdea: {
        summary: "The Minkowski sum A ⊕ B = {a + b : a ∈ A, b ∈ B} swells A by sliding B across its boundary. The Brunn-Minkowski theorem proves Area(A ⊕ B)^(1/2) ≥ Area(A)^(1/2) + Area(B)^(1/2) — with equality only when A and B are homothetic!",
        formula: "√Area(A ⊕ B) ≥ √Area(A) + √Area(B)",
        note: "Drag B's handle to rotate and scale B and watch √Area(A ⊕ B) respond.",
      },
      mount: (ctx) => mountConvexHullMinkowski(wrapCtx(ctx)),
    },
    {
      id: "tropical-geometry",
      tier: "phd",
      icon: "🌴",
      title: "Tropical Curves & Newton Duals",
      prompt: "Drag tropical weights (a,b,c) to watch piecewise-linear tropical curves and dual triangulations morph!",
      speech: {
        en: "Move tropical coefficients to watch the piecewise-linear curve and its dual Newton square flip!",
        fr: "Modifie les poids tropicaux pour voir basculer la courbe linéaire par morceaux et sa subdivision de Newton !",
        zh: "拖动热带多项式权重，观察分段线性热带曲线与对偶牛顿多边形三角剖分同步翻转！",
        yue: "拉動熱帶多項式權重，觀察分段線性熱帶曲線同對偶牛頓剖分同步翻轉！",
      },
      biggerIdea: {
        summary: "Tropical algebra replaces addition with max(x,y) and multiplication with x+y. A tropical curve is the skeleton where two polynomial terms tie for maximum — dual to a regular triangulation of the Newton polygon!",
        formula: "x ⊕ y = max(x, y),   x ⊙ y = x + y",
        note: "Push c past a + b to see the tropical vertex split and swap directions.",
      },
      mount: (ctx) => mountTropicalGeometry(wrapCtx(ctx)),
    },
    {
      id: "symplectic-area-gromov",
      tier: "phd",
      icon: "🎻",
      title: "Symplectic Non-Squeezing",
      prompt: "Apply canonical shears & rotations in phase space — area stays locked inside Gromov's cylinder!",
      speech: {
        en: "Shear and rotate phase space — symplectic geometry preserves exact area and forbids squeezing a fat ball into a thin cylinder!",
        fr: "Cisaille l'espace des phases : la géométrie symplectique conserve l'aire et empêche d'écraser une boule dans un cylindre fin !",
        zh: "在相空间里剪切和旋转，辛几何永远保持面积守恒，禁止把大球挤进细圆柱！",
        yue: "喺相空間入面剪切同旋轉，辛幾何永遠保持面積守恆！",
      },
      biggerIdea: {
        summary: "In Hamiltonian mechanics, canonical transformations preserve the symplectic form ω = dp ∧ dq (so 2D phase-space area stays exact). Mikhail Gromov shocked geometry by proving you cannot symplectically squeeze a ball B²ⁿ(R) into a cylinder Z²ⁿ(r) if R > r!",
        formula: "ω = dp ∧ dq   ⇒   det(M) = 1   ·   c_G(B²ⁿ(R)) = πR²",
        note: "Drag shear S wildly — notice det(M) never leaves 1.000!",
      },
      mount: (ctx) => mountSymplecticAreaGromov(wrapCtx(ctx)),
    },
  ]);
})();
