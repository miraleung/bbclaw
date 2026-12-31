/* Unit 8 (Extra Material): Cryptography, Rubik's Commutator, PageRank, Codes & Challenge Labs — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  function modPow(base, exp, mod) {
    let res = 1 % mod;
    let b = ((base % mod) + mod) % mod;
    let e = Math.max(0, Math.round(exp));
    while (e > 0) {
      if (e & 1) res = (res * b) % mod;
      b = (b * b) % mod;
      e >>= 1;
    }
    return res;
  }

  // 1. Extra (UG): Diffie-Hellman & Elliptic-Curve Key Exchange
  function mountDiffieHellmanEcc(ctx) {
    const H = helpers();
    const svg = ctx.svg("Diffie-Hellman and elliptic curve public key exchange", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "dh"; // dh (Z_23*, g=5) | ecc (E(F_17): y^2=x^3+2x+2, G=(5,1))
    let aliceSec = 6;
    let bobSec = 15;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Elliptic curve over F_17: y^2 = x^3 + 2x + 2 (mod 17), generator G = (5, 1), order 19
    function invMod(x, p) {
      let a = ((x % p) + p) % p;
      for (let i = 1; i < p; i++) if ((a * i) % p === 1) return i;
      return 0;
    }
    function eccAdd(P, Q, a = 2, p = 17) {
      if (!P) return Q;
      if (!Q) return P;
      if (P[0] === Q[0] && (P[1] + Q[1]) % p === 0) return null;
      let lam;
      if (P[0] === Q[0] && P[1] === Q[1]) {
        const num = (3 * P[0] * P[0] + a) % p;
        const den = invMod(2 * P[1], p);
        lam = (num * den) % p;
      } else {
        const num = ((Q[1] - P[1]) % p + p) % p;
        const den = invMod(Q[0] - P[0], p);
        lam = (num * den) % p;
      }
      const x3 = ((lam * lam - P[0] - Q[0]) % p + p) % p;
      const y3 = ((lam * (P[0] - x3) - P[1]) % p + p) % p;
      return [x3, y3];
    }
    function eccMul(k, P = [5, 1]) {
      let res = null;
      let cur = P;
      let n = Math.max(0, Math.round(k));
      while (n > 0) {
        if (n & 1) res = eccAdd(res, cur);
        cur = eccAdd(cur, cur);
        n >>= 1;
      }
      return res || [0, 0];
    }

    const toAx = (v) => 66 + ((v - 2) / 15) * 180;
    const toBx = (v) => 394 + ((v - 2) / 15) * 180;

    const aHandle = ctx.handle(handleLayer, toAx(aliceSec), 328, {
      color: "#0f6e56",
      r: 13,
      hitR: 25,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag Alice secret key a" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 66) / 180) * 15) + 2, 2, 17);
          if (next !== aliceSec) { aliceSec = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, toBx(bobSec), 328, {
      color: "#0284c7",
      r: 13,
      hitR: 25,
      label: "b",
      attrs: { "aria-label": "Drag Bob secret key b" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 394) / 180) * 15) + 2, 2, 17);
          if (next !== bobSec) { bobSec = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      let pubA, pubB, sharedA, sharedB, genDesc;
      if (mode === "dh") {
        const p = 23, g = 5;
        pubA = modPow(g, aliceSec, p);
        pubB = modPow(g, bobSec, p);
        sharedA = modPow(pubB, aliceSec, p);
        sharedB = modPow(pubA, bobSec, p);
        genDesc = "Group ℤ₂₃*, g = 5";
      } else {
        const pA = eccMul(aliceSec);
        const pB = eccMul(bobSec);
        const sA = eccMul(aliceSec, pB);
        const sB = eccMul(bobSec, pA);
        pubA = `(${pA[0]},${pA[1]})`;
        pubB = `(${pB[0]},${pB[1]})`;
        sharedA = `(${sA[0]},${sA[1]})`;
        sharedB = `(${sB[0]},${sB[1]})`;
        genDesc = "E(𝔽₁₇): y²=x³+2x+2, G=(5,1)";
      }

      C.callout(ctx, sceneLayer, 320, 54, `Public Channel: ${genDesc}`, { bg: "var(--alg-panel-alt)", stroke: "var(--alg-line-strong)", fontSize: 13 });

      // Alice box, Eve wire, Bob box
      ctx.shape(sceneLayer, "rect", { x: 46, y: 92, width: 176, height: 184, rx: 16, fill: "var(--alg-mint-bg)", stroke: "#0f6e56", "stroke-width": 2.2 });
      ctx.shape(sceneLayer, "text", { x: 134, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-mint-fg)" }, "Alice (Secret a)");
      ctx.shape(sceneLayer, "text", { x: 134, y: 152, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `a = ${aliceSec}`);
      ctx.shape(sceneLayer, "text", { x: 134, y: 186, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-mint-fg)" }, mode === "dh" ? `Sends A = ${pubA}` : `Sends aG = ${pubA}`);
      ctx.shape(sceneLayer, "text", { x: 134, y: 234, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-green)" }, `Key = ${sharedA}`);

      ctx.shape(sceneLayer, "rect", { x: 418, y: 92, width: 176, height: 184, rx: 16, fill: "var(--alg-sky-bg)", stroke: "#0284c7", "stroke-width": 2.2 });
      ctx.shape(sceneLayer, "text", { x: 506, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-sky-fg)" }, "Bob (Secret b)");
      ctx.shape(sceneLayer, "text", { x: 506, y: 152, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-sky-fg)" }, `b = ${bobSec}`);
      ctx.shape(sceneLayer, "text", { x: 506, y: 186, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-sky-fg)" }, mode === "dh" ? `Sends B = ${pubB}` : `Sends bG = ${pubB}`);
      ctx.shape(sceneLayer, "text", { x: 506, y: 234, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-green)" }, `Key = ${sharedB}`);

      // Public wire middle (Eve)
      ctx.shape(sceneLayer, "rect", { x: 242, y: 126, width: 156, height: 116, rx: 16, fill: "var(--alg-amber-bg)", stroke: "#d97706", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: 320, y: 154, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-amber-fg)" }, "Eve Sees Only:");
      ctx.shape(sceneLayer, "text", { x: 320, y: 184, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-amber-fg)" }, `A = ${pubA}`);
      ctx.shape(sceneLayer, "text", { x: 320, y: 210, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-amber-fg)" }, `B = ${pubB}`);

      ctx.shape(sceneLayer, "line", { x1: 66, y1: 328, x2: 246, y2: 328, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      ctx.shape(sceneLayer, "line", { x1: 394, y1: 328, x2: 574, y2: 328, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      H.moveHandle(aHandle, toAx(aliceSec), 328);
      H.moveHandle(bHandle, toBx(bobSec), 328);

      ctx.status(`Shared secret ${sharedA} matches on both sides without ever sending a or b!`);
      H.addReadout(ctx, [
        ["Protocol", mode === "dh" ? "Diffie-Hellman (ℤ₂₃*)" : "ECDH on E(𝔽₁₇)"],
        ["Public Wire", `A=${pubA}, B=${pubB}`, "var(--alg-ink-amber)"],
        ["Shared Secret", `${sharedA} = ${sharedB}`, "var(--alg-ink-green)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "dh", label: "Modular DH (ℤ₂₃*)" }, { value: "ecc", label: "Elliptic Curve ECDH" }], mode, (v) => {
        mode = v;
        render();
      }),
    ]);

    render();
  }

  // 2. Extra (UG): Rubik's Cube Commutator [R, U] = R U R^-1 U^-1
  function mountRubiksCommutator(ctx) {
    const H = helpers();
    const svg = ctx.svg("2x2 Rubiks cube net commutator move visualizer", "0 0 640 400");
    ctx.stage.append(svg);

    // 2x2x2 cube: 6 faces (U=0, L=1, F=2, R=3, B=4, D=5), 4 stickers each [TL, TR, BL, BR]
    const colors = ["#f8fafc", "#f97316", "#16a34a", "#dc2626", "#2563eb", "#eab308"];
    const faceNames = ["U", "L", "F", "R", "B", "D"];
    let state = Array.from({ length: 6 }, (_, f) => [f, f, f, f]);
    let moves = [];

    function rotCW(arr) {
      return [arr[2], arr[0], arr[3], arr[1]];
    }
    function cloneState(s) {
      return s.map((f) => f.slice());
    }
    function applyU(s) {
      const n = cloneState(s);
      n[0] = rotCW(s[0]);
      // F[0,1] <- R[0,1] <- B[0,1] <- L[0,1] <- F[0,1]
      [n[2][0], n[2][1]] = [s[3][0], s[3][1]];
      [n[1][0], n[1][1]] = [s[2][0], s[2][1]];
      [n[4][0], n[4][1]] = [s[1][0], s[1][1]];
      [n[3][0], n[3][1]] = [s[4][0], s[4][1]];
      return n;
    }
    function applyR(s) {
      const n = cloneState(s);
      n[3] = rotCW(s[3]);
      // U[1,3] <- F[1,3] <- D[1,3] <- B[2,0] <- U[1,3]
      [n[0][1], n[0][3]] = [s[2][1], s[2][3]];
      [n[2][1], n[2][3]] = [s[5][1], s[5][3]];
      [n[5][1], n[5][3]] = [s[4][2], s[4][0]];
      [n[4][2], n[4][0]] = [s[0][1], s[0][3]];
      return n;
    }
    function doMove(m) {
      if (m === "U") state = applyU(state);
      else if (m === "U'") state = applyU(applyU(applyU(state)));
      else if (m === "R") state = applyR(state);
      else if (m === "R'") state = applyR(applyR(applyR(state)));
      moves.push(m);
      if (moves.length > 8) moves.shift();
      ctx.sfx.whoosh();
      render();
    }

    const netLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      netLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(netLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Cross net coordinates (col, row) for U(1,0), L(0,1), F(1,1), R(2,1), B(3,1), D(1,2)
      const facePos = [
        [1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2],
      ];
      const fSize = 86;
      const offX = 148;
      const offY = 66;
      const gap = 8;

      facePos.forEach(([fc, fr], fIdx) => {
        const fx = offX + fc * (fSize + gap);
        const fy = offY + fr * (fSize + gap);
        const stSize = (fSize - 6) / 2;

        const g = ctx.shape(clickLayer, "g", { class: fIdx === 0 || fIdx === 3 ? "alg-svg-btn" : "", role: fIdx === 0 || fIdx === 3 ? "button" : null, tabindex: fIdx === 0 || fIdx === 3 ? 0 : null, "aria-label": `Turn face ${faceNames[fIdx]}` });
        for (let i = 0; i < 4; i++) {
          const r = Math.floor(i / 2);
          const c = i % 2;
          ctx.shape(g, "rect", {
            x: fx + c * (stSize + 4),
            y: fy + r * (stSize + 4),
            width: stSize,
            height: stSize,
            rx: 7,
            fill: colors[state[fIdx][i]],
            stroke: "#1e293b",
            "stroke-width": 2,
          });
        }
        ctx.shape(g, "rect", { x: fx + fSize / 2 - 12, y: fy + fSize / 2 - 12, width: 24, height: 24, rx: 6, fill: "var(--alg-panel)", stroke: "var(--alg-line-strong)", "stroke-width": 1.5, "pointer-events": "none" });
        ctx.shape(g, "text", { x: fx + fSize / 2, y: fy + fSize / 2 + 5, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--alg-ink)", "pointer-events": "none" }, faceNames[fIdx]);
        if (fIdx === 0) g.addEventListener("click", () => doMove("U"));
        if (fIdx === 3) g.addEventListener("click", () => doMove("R"));
      });

      const solved = state.every((face, fIdx) => face.every((c) => c === fIdx));
      const changed = state.reduce((acc, face, fIdx) => acc + face.filter((c) => c !== fIdx).length, 0);

      C.callout(ctx, netLayer, 466, 98, solved ? "🌟 Solved Cube (Identity e)!" : `${changed} / 24 stickers displaced`, {
        bg: solved ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)",
        color: solved ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)",
        stroke: solved ? "#15803d" : "#d97706",
        fontSize: 13,
      });

      ctx.status(solved ? "🌟 Returned to solved identity! Note [R, U]⁶ = e!" : "Apply [R, U] = R U R⁻¹ U⁻¹ six times to watch the local cycle return home!");
      H.addReadout(ctx, [
        ["Displaced Stickers", `${changed} / 24`, solved ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
        ["Recent Moves", moves.length ? moves.join(" ") : "e"],
        ["Commutator Order", "([R, U])⁶ = e"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("R", () => doMove("R"), { className: "alg-btn-rose" }),
      ctx.btn("U", () => doMove("U"), { className: "alg-btn-sky" }),
      ctx.btn("R⁻¹", () => doMove("R'"), { className: "alg-btn-amber" }),
      ctx.btn("U⁻¹", () => doMove("U'"), { className: "alg-btn-violet" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("⚡ Commutator [R, U]", () => {
        state = applyR(state);
        state = applyU(state);
        state = applyR(applyR(applyR(state)));
        state = applyU(applyU(applyU(state)));
        moves.push("[R,U]");
        if (moves.length > 6) moves.shift();
        const solved = state.every((face, fIdx) => face.every((c) => c === fIdx));
        if (solved) ctx.sfx.win();
        else ctx.sfx.chime();
        render();
      }, { className: "alg-btn-mint" }),
      ctx.btn("Reset Solved", () => {
        state = Array.from({ length: 6 }, (_, f) => [f, f, f, f]);
        moves = [];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 3. Extra (MS): PageRank & Perron-Frobenius Algebra
  function mountPageRankPerron(ctx) {
    const H = helpers();
    const svg = ctx.svg("PageRank Markov transition graph and Perron eigenvector", "0 0 640 400");
    ctx.stage.append(svg);

    // 4 pages: A, B, C, D. Click edges or iterate Markov step.
    const nodes = [
      { id: "A", x: 180, y: 120 },
      { id: "B", x: 460, y: 120 },
      { id: "C", x: 460, y: 280 },
      { id: "D", x: 180, y: 280 },
    ];
    let adj = [
      [0, 1, 1, 0], // A -> B, C
      [0, 0, 1, 0], // B -> C
      [1, 0, 0, 1], // C -> A, D
      [1, 1, 0, 0], // D -> A, B
    ];
    let d = 0.85;
    let ranks = [0.25, 0.25, 0.25, 0.25];
    let iter = 0;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function stepPower() {
      const next = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        const outDeg = adj[i].reduce((s, v) => s + v, 0);
        for (let j = 0; j < 4; j++) {
          if (outDeg === 0) next[j] += ranks[i] / 4;
          else if (adj[i][j]) next[j] += ranks[i] / outDeg;
        }
      }
      ranks = next.map((v) => d * v + (1 - d) / 4);
      iter++;
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const defs = ctx.shape(sceneLayer, "defs", {});
      const mk = ctx.shape(defs, "marker", { id: "pr-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" });
      ctx.shape(mk, "path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "#0284c7" });

      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          if (i === j || !adj[i][j]) continue;
          const u = nodes[i], v = nodes[j];
          const dx = v.x - u.x, dy = v.y - u.y;
          const len = Math.hypot(dx, dy) || 1;
          const offX = (-dy / len) * 10;
          const offY = (dx / len) * 10;
          const trim = 36;
          ctx.shape(sceneLayer, "line", {
            x1: u.x + offX + (dx / len) * trim,
            y1: u.y + offY + (dy / len) * trim,
            x2: v.x + offX - (dx / len) * trim,
            y2: v.y + offY - (dy / len) * trim,
            stroke: "#0284c7",
            "stroke-width": 2.6,
            "marker-end": "url(#pr-arrow)",
          });
        }
      }

      nodes.forEach((nd, i) => {
        const r = clamp(24 + ranks[i] * 60, 24, 52);
        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Toggle extra link from ${nd.id}` });
        ctx.shape(g, "circle", { cx: nd.x, cy: nd.y, r, fill: "var(--alg-mint-bg)", stroke: "#0f6e56", "stroke-width": 2.8 });
        ctx.shape(g, "text", { x: nd.x, y: nd.y - 2, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--alg-mint-fg)", "pointer-events": "none" }, nd.id);
        ctx.shape(g, "text", { x: nd.x, y: nd.y + 15, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-mint-fg)", "pointer-events": "none" }, `${fmt(ranks[i] * 100, 1)}%`);
        g.addEventListener("click", () => {
          const nextNode = (i + 1) % 4;
          adj[i][nextNode] = adj[i][nextNode] ? 0 : 1;
          ctx.sfx.pop();
          render();
        });
      });

      ctx.status(`Iteration ${iter}: Dominant Perron eigenvector λ=1 satisfies π = ${fmt(d, 2)}·Pᵀπ + ${fmt((1 - d) / 4, 3)}·1!`);
      H.addReadout(ctx, [
        ["Damping d", fmt(d, 2)],
        ["Ranks A, B", `${fmt(ranks[0] * 100, 1)}%, ${fmt(ranks[1] * 100, 1)}%`, "var(--alg-ink-teal)"],
        ["Ranks C, D", `${fmt(ranks[2] * 100, 1)}%, ${fmt(ranks[3] * 100, 1)}%`, "var(--alg-ink-blue)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("▶ Power Step (π ← Gπ)", () => { stepPower(); ctx.sfx.chime(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Converge (×10)", () => { for (let k = 0; k < 10; k++) stepPower(); ctx.sfx.win(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Reset π₀", () => { ranks = [0.25, 0.25, 0.25, 0.25]; iter = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4. Extra (UG): Hamming (7,4) Parity-Check Matrix
  function mountParityCheckHamming(ctx) {
    const H = helpers();
    const svg = ctx.svg("Hamming 7-4 error correcting parity check matrix", "0 0 640 400");
    ctx.stage.append(svg);

    // Valid codeword for data [1, 0, 1, 1]: bits (1..7) -> [p1, p2, d1, p3, d2, d3, d4]
    // Standard syndrome indexing where column j (1..7) IS binary of j!
    // p1(pos1): bits 1,3,5,7; p2(pos2): bits 2,3,6,7; p3(pos4): bits 4,5,6,7
    let codeword = [0, 1, 1, 0, 0, 1, 1]; // check: 1+5+7=0+0+1=1? Let's compute valid for d=[1,0,1,1]
    function encodeHamming(d) {
      const [d1, d2, d3, d4] = d;
      const p1 = (d1 ^ d2 ^ d4) & 1;
      const p2 = (d1 ^ d3 ^ d4) & 1;
      const p3 = (d2 ^ d3 ^ d4) & 1;
      return [p1, p2, d1, p3, d2, d3, d4];
    }
    codeword = encodeHamming([1, 0, 1, 1]);
    let received = codeword.slice();

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function computeSyndrome(r) {
      const s1 = r[0] ^ r[2] ^ r[4] ^ r[6];
      const s2 = r[1] ^ r[2] ^ r[5] ^ r[6];
      const s3 = r[3] ^ r[4] ^ r[5] ^ r[6];
      return { s: [s1, s2, s3], pos: s1 + s2 * 2 + s3 * 4 };
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--alg-ink)" }, "Hamming (7,4) Channel — Tap any bit 1..7 to flip it!");

      const labels = ["p₁", "p₂", "d₁", "p₃", "d₂", "d₃", "d₄"];
      const { s, pos } = computeSyndrome(received);

      for (let i = 0; i < 7; i++) {
        const bx = 62 + i * 76;
        const by = 92;
        const flipped = received[i] !== codeword[i];
        const isParity = i === 0 || i === 1 || i === 3;

        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Toggle bit ${i + 1}` });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: 62,
          height: 82,
          rx: 12,
          fill: flipped ? "var(--alg-rose-bg)" : isParity ? "var(--alg-amber-bg)" : "var(--alg-mint-bg)",
          stroke: flipped ? "#dc5434" : isParity ? "#d97706" : "#0f6e56",
          "stroke-width": flipped ? 3 : 2,
        });
        ctx.shape(g, "text", { x: bx + 31, y: by + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--alg-muted)", "pointer-events": "none" }, `#${i + 1} (${labels[i]})`);
        ctx.shape(g, "text", { x: bx + 31, y: by + 58, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: flipped ? "var(--alg-rose-fg)" : "var(--alg-ink)", "pointer-events": "none" }, String(received[i]));
        g.addEventListener("click", () => {
          received[i] ^= 1;
          ctx.sfx.pop();
          render();
        });
      }

      // Syndrome matrix readout on SVG
      ctx.shape(sceneLayer, "rect", { x: 34, y: 204, width: 572, height: 142, rx: 16, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 234, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, `Syndrome s = H · rᵀ (mod 2) = [ s₃=${s[2]}, s₂=${s[1]}, s₁=${s[0]} ]₂`);
      ctx.shape(sceneLayer, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: pos === 0 ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)" }, pos === 0 ? "Syndrome = 000₂ (Zero Errors!)" : `Syndrome = ${s[2]}${s[1]}${s[0]}₂ = Bit #${pos} Corrupted!`);
      ctx.shape(sceneLayer, "text", { x: 320, y: 316, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-muted)" }, "The 3 parity checks spell out the binary index (1..7) of a single error!");

      ctx.status(pos === 0 ? "🌟 H·rᵀ = 0: clean codeword in the kernel ker(H)!" : `Parity matrix H pinpoints single-bit flip at position #${pos}! Tap Auto-Correct!`);
      H.addReadout(ctx, [
        ["Received r", received.join("")],
        ["Syndrome H·rᵀ", `${s[2]}${s[1]}${s[0]}₂ → #${pos}`, pos === 0 ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("🔧 Auto-Correct via Syndrome", () => {
        const { pos } = computeSyndrome(received);
        if (pos > 0 && pos <= 7) {
          received[pos - 1] ^= 1;
          ctx.sfx.win();
          render();
        }
      }, { className: "alg-btn-mint" }),
      ctx.btn("Reset Clean Codeword", () => { received = codeword.slice(); ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 5. Extra (HS): Challenge Lab — Cardano's Depressed Cubic Split x^3 + px + q = 0
  function mountCardanoDepressedCubic(ctx) {
    function cbrtReal(x) {
      return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3);
    }
    function solveCardano(p, q) {
      const disc = (q * q) / 4 + (p * p * p) / 27;
      if (disc >= 0) {
        const sq = Math.sqrt(disc);
        const u = cbrtReal(-q / 2 + sq);
        const v = cbrtReal(-q / 2 - sq);
        return { roots: [u + v], disc, casus: false, u, v };
      }
      // Casus irreducibilis: 3 real roots via trigonometric complex cube roots!
      const r = Math.sqrt(Math.max(1e-9, -(p * p * p) / 27));
      const cosPhi = clamp(-q / (2 * r), -1, 1);
      const phi = Math.acos(cosPhi);
      const mag = 2 * Math.sqrt(Math.max(0, -p / 3));
      const roots = [0, 1, 2].map((k) => mag * Math.cos((phi + 2 * Math.PI * k) / 3));
      return { roots, disc, casus: true };
    }

    G.create(ctx, {
      ariaLabel: "Cardano depressed cubic explorer",
      domain: [-4, 4],
      range: [-8, 8],
      axesOpts: { xLabel: "x", yLabel: "x³ + px + q" },
      handles: [
        { id: "pq", x: -3, y: 1, label: "p,q", color: "#6d28d9", pulse: true, step: 0.25, stepY: 0.25 },
      ],
      fns: [
        {
          color: "#0f6e56",
          strokeWidth: 3.4,
          fn: (x, st) => {
            const p = st.handles.pq.x;
            const q = st.handles.pq.y;
            return x * x * x + p * x + q;
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const res = solveCardano(state.handles.pq.x, state.handles.pq.y);
        for (const r of res.roots) {
          if (Math.abs(r) <= 4) {
            C.svgEl(ctx, overlayLayer, "circle", { cx: map.toSvgX(r), cy: map.toSvgY(0), r: 6.5, fill: res.casus ? "#d97706" : "#15803d", stroke: "#fff", "stroke-width": 2 });
          }
        }
      },
      onEval: (st) => {
        const p = st.handles.pq.x;
        const q = st.handles.pq.y;
        const res = solveCardano(p, q);
        return {
          status: res.casus
            ? `Casus Irreducibilis (Δ_C < 0): 3 real roots (${res.roots.map((r) => fmt(r, 2)).join(", ")}) require complex cube roots!`
            : `Single real root x = u + v = ${fmt(res.roots[0], 3)} from Cardano's split!`,
          tone: res.casus ? "good" : "",
          readout: [
            ["Depressed Cubic", `x³ + (${fmt(p, 2)})x + (${fmt(q, 2)})`],
            ["Cardano Δ_C", `${fmt(res.disc, 2)} (${res.casus ? "3 Real · Casus Irred." : "1 Real + 2 Complex"})`],
            ["Real Root(s)", res.roots.map((r) => fmt(r, 2)).join(", "), "var(--alg-ink-teal)"],
          ],
        };
      },
      controls: [
        {
          type: "button",
          label: "Casus Irreducibilis (p=−3, q=1)",
          opts: { className: "alg-btn-amber" },
          onClick: (st) => { st.handles.pq = { x: -3, y: 1 }; },
        },
        {
          type: "button",
          label: "Bombelli (p=−3, q=−2)",
          opts: { className: "alg-btn-violet" },
          onClick: (st) => { st.handles.pq = { x: -3, y: -2 }; },
        },
      ],
    });
  }

  // 6. Extra (HS): Shamir's Secret Sharing Polynomials
  function mountShamirSecretSharing(ctx) {
    function evalQuad(x, y1, y2, y3) {
      // Points (1, y1), (2, y2), (3, y3)
      const L1 = ((x - 2) * (x - 3)) / 2;
      const L2 = -((x - 1) * (x - 3));
      const L3 = ((x - 1) * (x - 2)) / 2;
      return y1 * L1 + y2 * L2 + y3 * L3;
    }

    G.create(ctx, {
      ariaLabel: "Shamir threshold 3 secret sharing quadratic",
      domain: [-0.5, 4],
      range: [-6, 10],
      axesOpts: { xLabel: "Share ID x", yLabel: "Share y = P(x)" },
      handles: [
        { id: "s1", x: 1, y: 4, label: "S₁", color: "#0f6e56", pulse: true, lockX: true, stepY: 0.5 },
        { id: "s2", x: 2, y: 5, label: "S₂", color: "#0284c7", lockX: true, stepY: 0.5 },
        { id: "s3", x: 3, y: 8, label: "S₃", color: "#6d28d9", lockX: true, stepY: 0.5 },
      ],
      fns: [
        {
          color: "#0f6e56",
          strokeWidth: 3.4,
          fn: (x, st) => evalQuad(x, st.handles.s1.y, st.handles.s2.y, st.handles.s3.y),
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const secret = evalQuad(0, state.handles.s1.y, state.handles.s2.y, state.handles.s3.y);
        const sx = map.toSvgX(0);
        const sy = map.toSvgY(clamp(secret, -5.8, 9.8));
        C.svgEl(ctx, overlayLayer, "circle", { cx: sx, cy: sy, r: 7.5, fill: "#d97706", stroke: "#fff", "stroke-width": 2 });
        C.callout(ctx, overlayLayer, sx + 56, sy - 16, `Secret P(0)=${fmt(secret, 1)}`, { fontSize: 11, stroke: "#d97706" });
      },
      onEval: (st) => {
        const secret = evalQuad(0, st.handles.s1.y, st.handles.s2.y, st.handles.s3.y);
        return {
          status: `3 shares lock in the parabola and reveal Secret = P(0) = ${fmt(secret, 2)}! (Any 2 shares leave P(0) unknown!)`,
          tone: "good",
          readout: [
            ["Secret P(0)", fmt(secret, 2), "var(--alg-ink-amber)"],
            ["Shares (1,2,3)", `${fmt(st.handles.s1.y, 1)}, ${fmt(st.handles.s2.y, 1)}, ${fmt(st.handles.s3.y, 1)}`],
          ],
        };
      },
      controls: [
        {
          type: "button",
          label: "Preset Secret = 5",
          opts: { className: "alg-btn-amber" },
          onClick: (st) => { st.handles.s1.y = 4; st.handles.s2.y = 5; st.handles.s3.y = 8; },
        },
      ],
    });
  }

  // 7. Extra (3-6): Challenge Lab — Three-Scale Animal Circus
  function mountThreeScaleAnimalCircus(ctx) {
    const H = helpers();
    const svg = ctx.svg("Three linked animal scales puzzle", "0 0 640 400");
    ctx.stage.append(svg);

    let gCat = 2, gDog = 2, gBunny = 2;
    const tCat = 4, tDog = 3, tBunny = 5;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toX = (x0, v) => x0 + ((v - 1) / 5) * 140;
    const cHandle = ctx.handle(handleLayer, toX(54, gCat), 332, {
      color: "#d97706", r: 12, hitR: 25, label: "🐱", pulse: true, attrs: { "aria-label": "Drag cat weight" },
      onDrag: { onMove: (px) => { gCat = clamp(Math.round(((px - 54) / 140) * 5) + 1, 1, 6); ctx.sfx.pop(); render(); } },
    });
    const dHandle = ctx.handle(handleLayer, toX(250, gDog), 332, {
      color: "#0284c7", r: 12, hitR: 25, label: "🐶", attrs: { "aria-label": "Drag dog weight" },
      onDrag: { onMove: (px) => { gDog = clamp(Math.round(((px - 250) / 140) * 5) + 1, 1, 6); ctx.sfx.pop(); render(); } },
    });
    const bHandle = ctx.handle(handleLayer, toX(446, gBunny), 332, {
      color: "#0f6e56", r: 12, hitR: 25, label: "🐰", attrs: { "aria-label": "Drag bunny weight" },
      onDrag: { onMove: (px) => { gBunny = clamp(Math.round(((px - 446) / 140) * 5) + 1, 1, 6); ctx.sfx.pop(); render(); } },
    });

    function drawScale(cx, label, val, target) {
      const ok = val === target;
      const diff = clamp(target - val, -4, 4);
      ctx.shape(sceneLayer, "rect", { x: cx - 88, y: 40, width: 176, height: 214, rx: 16, fill: "var(--alg-panel)", stroke: ok ? "#15803d" : "var(--alg-line)", "stroke-width": ok ? 2.5 : 1.6 });
      ctx.shape(sceneLayer, "polygon", { points: `${cx},186 ${cx - 18},220 ${cx + 18},220`, fill: "#e5a018" });
      const bg = ctx.shape(sceneLayer, "g", { transform: `rotate(${diff * 3} ${cx} 174)` });
      ctx.shape(bg, "line", { x1: cx - 68, y1: 174, x2: cx + 68, y2: 174, stroke: ok ? "#0f6e56" : "#dc5434", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(bg, "text", { x: cx - 44, y: 158, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--alg-ink)" }, label);
      ctx.shape(bg, "text", { x: cx + 44, y: 158, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--alg-ink-blue)" }, String(target));
      ctx.shape(sceneLayer, "text", { x: cx, y: 242, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: ok ? "var(--alg-ink-green)" : "var(--alg-muted)" }, ok ? "Balanced!" : `Left = ${val}`);
    }

    function render() {
      sceneLayer.replaceChildren();
      drawScale(124, "🐱+🐱", gCat * 2, tCat * 2);
      drawScale(320, "🐱+🐶", gCat + gDog, tCat + tDog);
      drawScale(516, "🐶+🐰", gDog + gBunny, tDog + tBunny);

      for (const [x0, lbl, v] of [[54, `🐱=${gCat}`, gCat], [250, `🐶=${gDog}`, gDog], [446, `🐰=${gBunny}`, gBunny]]) {
        ctx.shape(sceneLayer, "line", { x1: x0, y1: 332, x2: x0 + 140, y2: 332, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
        ctx.shape(sceneLayer, "text", { x: x0 + 70, y: 304, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink)" }, lbl);
      }
      H.moveHandle(cHandle, toX(54, gCat), 332);
      H.moveHandle(dHandle, toX(250, gDog), 332);
      H.moveHandle(bHandle, toX(446, gBunny), 332);

      const allOk = gCat === tCat && gDog === tDog && gBunny === tBunny;
      if (allOk) ctx.sfx.win();
      ctx.status(allOk ? "🌟 All 3 circus scales leveled! 🐱=4, 🐶=3, 🐰=5!" : "Unlock 🐱 on Scale 1, then 🐶 on Scale 2, then 🐰 on Scale 3!");
      H.addReadout(ctx, [
        ["🐱, 🐶, 🐰", `${gCat}, ${gDog}, ${gBunny}`, allOk ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
        ["Scales Level", `${(gCat === tCat ? 1 : 0) + (gCat + gDog === tCat + tDog ? 1 : 0) + (gDog + gBunny === tDog + tBunny ? 1 : 0)} / 3`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Reset Animals", () => { gCat = 1; gDog = 1; gBunny = 1; ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 8. Extra (7-12): Chicken McNugget Frobenius Coin Problem ax + by = N
  function mountDiophantineFrobenius(ctx) {
    const H = helpers();
    const svg = ctx.svg("Frobenius coin problem grid ax + by = N", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 4;
    let b = 7;
    let picked = 17;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function findCombo(n) {
      for (let y = 0; y * b <= n; y++) {
        if ((n - y * b) % a === 0) return [(n - y * b) / a, y];
      }
      return null;
    }

    function render() {
      gridLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(gridLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      const frob = a * b - a - b;
      ctx.shape(gridLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--alg-ink)" }, `Make numbers using ${a}-packs & ${b}-packs (Tap any number 1..30)`);

      for (let n = 1; n <= 30; n++) {
        const col = (n - 1) % 10;
        const row = Math.floor((n - 1) / 10);
        const bx = 54 + col * 54;
        const by = 78 + row * 66;
        const combo = findCombo(n);
        const isFrob = n === frob;
        const isSel = n === picked;

        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Check number ${n}` });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: 46,
          height: 54,
          rx: 10,
          fill: isFrob ? "#b91c1c" : combo ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)",
          stroke: isSel ? "var(--alg-ink)" : combo ? "#0f6e56" : "#dc5434",
          "stroke-width": isSel ? 3 : 1.5,
        });
        ctx.shape(g, "text", { x: bx + 23, y: by + 26, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: isFrob ? "#fff" : combo ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", "pointer-events": "none" }, String(n));
        ctx.shape(g, "text", { x: bx + 23, y: by + 44, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: isFrob ? "#fff" : combo ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", "pointer-events": "none" }, combo ? `${combo[0]},${combo[1]}` : isFrob ? "MAX!" : "✗");
        g.addEventListener("click", () => { picked = n; ctx.sfx.pop(); render(); });
      }

      const selCombo = findCombo(picked);
      C.callout(ctx, gridLayer, 320, 320, selCombo ? `${picked} = ${selCombo[0]}×(${a}) + ${selCombo[1]}×(${b})   ·   Largest Impossible = ${a}·${b}−${a}−${b} = ${frob}` : `${picked} is IMPOSSIBLE with (${a}, ${b})! Largest Impossible = ${frob}`, {
        bg: selCombo ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)",
        color: selCombo ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)",
        stroke: selCombo ? "#0f6e56" : "#d97706",
        fontSize: 12.5,
      });

      ctx.status(`Every number above ${frob} is reachable with (${a}, ${b}) — Sylvester's Frobenius number is ${frob}!`);
      H.addReadout(ctx, [
        ["Pack Sizes", `(${a}, ${b})`],
        ["Frobenius Max", String(frob), "var(--alg-ink-crimson)"],
        [`Number ${picked}`, selCombo ? `${selCombo[0]}·${a} + ${selCombo[1]}·${b}` : "Impossible!", selCombo ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "3,5", label: "(3, 5)" }, { value: "4,7", label: "(4, 7)" }, { value: "5,7", label: "(5, 7)" }, { value: "6,11", label: "(6, 11)" }], `${a},${b}`, (v) => {
        [a, b] = v.split(",").map(Number);
        render();
      }),
    ]);

    render();
  }

  // 9. Extra (PhD): Prime Spectrum Spec(Z[x]) & Zariski Topology
  function mountGrothendieckSpecSpectrum(ctx) {
    const H = helpers();
    const svg = ctx.svg("Mumford picture of Spec Z[x] Zariski prime ideals", "0 0 640 400");
    ctx.stage.append(svg);

    const primes = [2, 3, 5, 7];
    let activePrime = 3;
    let activeRoot = 1; // residue mod p

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--alg-ink)" }, "Mumford's Spec(ℤ[x]) — Fibers Spec(𝔽_p[x]) over Spec(ℤ)");

      // Draw generic point (0) bar at bottom & vertical prime fibers p = 2, 3, 5, 7
      ctx.shape(sceneLayer, "line", { x1: 66, y1: 318, x2: 574, y2: 318, stroke: "#6d28d9", "stroke-width": 4 });
      ctx.shape(sceneLayer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink-violet)" }, "Generic Point η = (0)  (dense in all of Spec ℤ[x]!)");

      primes.forEach((p, cIdx) => {
        const x = 136 + cIdx * 122;
        const isP = p === activePrime;
        ctx.shape(sceneLayer, "line", { x1: x, y1: 86, x2: x, y2: 318, stroke: isP ? "#0f6e56" : "var(--alg-line-strong)", "stroke-width": isP ? 4 : 2 });
        ctx.shape(sceneLayer, "text", { x, y: 78, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: isP ? "var(--alg-ink-teal)" : "var(--alg-ink)" }, `(${p})`);

        for (let a = 0; a < p; a++) {
          const y = 104 + a * (186 / p);
          const isSel = isP && a === (activeRoot % p);
          const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Closed point (${p}, x - ${a})` });
          ctx.shape(g, "circle", { cx: x, cy: y, r: isSel ? 13 : 9, fill: isSel ? "#d97706" : isP ? "var(--alg-mint-bg)" : "var(--surface-lowest)", stroke: isSel ? "#662d04" : "#0f6e56", "stroke-width": isSel ? 3 : 1.8 });
          ctx.shape(g, "text", { x: x + 22, y: y + 4, "font-size": 10.5, "font-weight": 800, fill: isSel ? "var(--alg-ink-amber)" : "var(--alg-muted)", "pointer-events": "none" }, `x≡${a}`);
          g.addEventListener("click", () => { activePrime = p; activeRoot = a; ctx.sfx.pop(); render(); });
        }
      });

      const res = activeRoot % activePrime;
      ctx.status(`Closed maximal ideal 𝔪 = (${activePrime}, x − ${res}) has residue field ℤ[x]/𝔪 ≅ 𝔽_${activePrime}!`);
      H.addReadout(ctx, [
        ["Maximal Ideal 𝔪", `(${activePrime}, x − ${res})`, "var(--alg-ink-amber)"],
        ["Residue Field", `ℤ[x]/𝔪 ≅ 𝔽_${activePrime}`, "var(--alg-ink-teal)"],
        ["Closure", `V(${activePrime}) ∩ V(x − ${res})`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(primes.map((p) => ({ value: String(p), label: `Fiber (${p})` })), String(activePrime), (v) => {
        activePrime = Number(v);
        activeRoot = activeRoot % activePrime;
        render();
      }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "extra-diffie-hellman-ecc",
      tier: "ug",
      isExtra: true,
      icon: "🔐",
      title: "Diffie-Hellman & ECC Keys",
      prompt: "Drag Alice's secret a and Bob's secret b to compute matching shared secrets over public wires!",
      speech: {
        en: "Alice and Bob mix public generators with private exponents to share the exact same secret key in plain sight!",
        fr: "Alice et Bob combinent un générateur public avec leurs secrets privés pour partager la même clé !",
        zh: "爱丽丝与鲍勃在公开信道交换幂次或椭圆曲线点，竟能算出完全相同的秘密共享密钥！",
        yue: "Alice 同 Bob 喺公開頻道交換冪次或橢圓曲線點，竟然計得出完全一樣嘅秘密鎖匙！",
      },
      biggerIdea: {
        summary: "Because g^{ab} = (g^a)^b = (g^b)^a in any group, Alice and Bob arrive at the exact same group element while eavesdropper Eve faces the hard discrete logarithm problem.",
        formula: "(gᵃ)ᵇ ≡ (gᵇ)ᵃ (mod p)   or   a(bG) = b(aG) on E(𝔽_p)",
        note: "Switch between modular arithmetic ℤ₂₃* and Elliptic Curve E(𝔽₁₇).",
      },
      mount: (ctx) => mountDiffieHellmanEcc(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-rubiks-commutator",
      tier: "ug",
      isExtra: true,
      icon: "🧊",
      title: "Rubik's Commutator [R, U]",
      prompt: "Click cube faces or ⚡ Commutator [R, U] = R U R⁻¹ U⁻¹ to see how group theory isolates small cycles!",
      speech: {
        en: "Apply R, U, R inverse, U inverse — almost the whole cube snaps back except a tiny cycle of corners!",
        fr: "Applique le commutateur R U R⁻¹ U⁻¹ pour voir presque tout le cube rester intact !",
        zh: "执行魔方换位子公式 R U R⁻¹ U⁻¹，大部分色块自动还原，只局部置换少数角块！",
        yue: "做一次魔方換位子 R U R⁻¹ U⁻¹，大部份色塊會自動返位，淨係郁到幾個角！",
      },
      biggerIdea: {
        summary: "In non-abelian puzzle groups, commutators [A, B] = A B A⁻¹ B⁻¹ cancel out wherever A and B act disjointly, leaving surgical 3-cycles and twists.",
        formula: "[R, U] = R · U · R⁻¹ · U⁻¹,   ([R, U])⁶ = e",
        note: "Tap ⚡ Commutator [R, U] 6 times in a row to watch the 2×2 cube return home!",
      },
      mount: (ctx) => mountRubiksCommutator(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-pagerank-perron",
      tier: "ms",
      isExtra: true,
      icon: "🕸️",
      title: "PageRank & Perron-Frobenius",
      prompt: "Tap web nodes to toggle links and iterate π ← Gπ to find the dominant Perron eigenvector!",
      speech: {
        en: "Watch random-surfer probabilities flow through links until every page settles on its Perron-Frobenius rank!",
        fr: "Regarde les probabilités circuler sur le graphe du web jusqu'au vecteur propre dominant de Perron !",
        zh: "点击网页节点切换超链接，迭代马尔可夫矩阵找到佩龙-弗罗贝尼乌斯主特征向量排名！",
        yue: "撳網頁節點切換連結，迭代馬爾可夫矩陣搵出 Perron-Frobenius 主特徵向量排名！",
      },
      biggerIdea: {
        summary: "Adding random teleportation (1 − d)/n turns any web link matrix into a strictly positive stochastic Google matrix G, guaranteeing a unique λ = 1 dominant eigenvector.",
        formula: "G = d·P + (1 − d)/n · 11ᵀ,   Gᵀπ = π",
        note: "Tap Converge (×10) to watch the node circles stabilize.",
      },
      mount: (ctx) => mountPageRankPerron(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-parity-check-hamming",
      tier: "ug",
      isExtra: true,
      icon: "📡",
      title: "Hamming Parity-Check Codes",
      prompt: "Tap any of the 7 bits to flip it, read the binary syndrome H·rᵀ, and auto-correct the exact bit!",
      speech: {
        en: "Flip any bit in the message and watch the three parity checks spell out its exact binary address!",
        fr: "Inverse n'importe quel bit et lis directement sa position binaire dans le syndrome de Hamming !",
        zh: "点击翻转任意一个传输比特，看奇偶校验矩阵 H·rᵀ 的二进制伴随式直接指出出错位置！",
        yue: "撳任何一位翻轉佢，睇下奇偶校驗矩陣嘅二進制伴隨式點樣直接指中出錯位！",
      },
      biggerIdea: {
        summary: "In Hamming's (7, 4) linear code over 𝔽₂, the columns of parity-check matrix H are the binary numbers 1..7. Thus flipping bit j produces syndrome s = H·eⱼ = binary(j)!",
        formula: "H · rᵀ = s ∈ 𝔽₂³   ⇒   error index = s₁ + 2s₂ + 4s₃",
        note: "Try flipping one bit and clicking Auto-Correct via Syndrome.",
      },
      mount: (ctx) => mountParityCheckHamming(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-cardano-depressed-cubic",
      tier: "hs",
      isExtra: true,
      icon: "📜",
      title: "Challenge: Cardano's Cubic Split",
      prompt: "Drag (p, q) in x³ + px + q = 0 to see Cardano's split and Bombelli's casus irreducibilis!",
      speech: {
        en: "Drag p and q to see how solving a cubic with three real roots forced mathematicians to invent imaginary numbers!",
        fr: "Déplace p et q pour découvrir comment le cas irréductible cubique a imposé les nombres complexes !",
        zh: "拖动三次方程参数 p 和 q，体验卡尔达诺公式如何在三个实根处必须绕道复数！",
        yue: "拉動三次方程參數 p 同 q，睇下 Cardano 公式點解喺三個實根時一定要行經複數！",
      },
      biggerIdea: {
        summary: "Setting x = u + v with 3uv = −p turns x³ + px + q = 0 into a quadratic in u³ with discriminant Δ_C = q²/4 + p³/27. When Δ_C < 0, all 3 roots are real yet Cardano's formula passes through ℂ!",
        formula: "x = ∛(−q/2 + √Δ_C) + ∛(−q/2 − √Δ_C)",
        note: "Tap Casus Irreducibilis to inspect three real roots where Δ_C < 0.",
      },
      mount: (ctx) => mountCardanoDepressedCubic(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-shamir-secret-sharing",
      tier: "hs",
      isExtra: true,
      icon: "🗝️",
      title: "Shamir's Secret Sharing",
      prompt: "Drag the 3 share values S₁, S₂, S₃ to reconstruct the hidden y-intercept secret P(0)!",
      speech: {
        en: "Three share points pin down one exact parabola and unlock the secret at x equals zero!",
        fr: "Trois parts suffisent pour reconstruire l'unique parabole et révéler le secret en zéro !",
        zh: "三个秘密分片唯一确定一条抛物线，从而恢复 x = 0 处的密钥，而两个分片完全无法泄露秘密！",
        yue: "三個秘密分片唯一決定一條拋物線，搵返 x = 0 嘅密鑰，少過三個就完全推唔出！",
      },
      biggerIdea: {
        summary: "A degree-(k−1) polynomial hides secret S = P(0) among n shares. Any k shares reconstruct P(x) via Lagrange interpolation, while k−1 shares give zero information!",
        formula: "P(x) = S + a₁x + a₂x²   ⇒   3 points determine S = P(0)",
        note: "Notice how changing even one share immediately alters P(0).",
      },
      mount: (ctx) => mountShamirSecretSharing(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-balance-puzzles-multi",
      tier: "3-6",
      isExtra: true,
      icon: "🐾",
      title: "Challenge: 3-Scale Animal Circus",
      prompt: "Solve three linked animal scales together by dragging 🐱, 🐶, and 🐰 until all 3 beams sit flat!",
      speech: {
        en: "Unlock the cat weight first, use it to find the dog, and unlock the bunny on the third scale!",
        fr: "Trouve d'abord le poids du chat, puis celui du chien, et enfin celui du lapin !",
        zh: "先解出第一架天平里的小猫重量，再顺藤摸瓜算出小狗和小兔的重量！",
        yue: "先搵出第一部天平入面嘅貓仔重量，再跟住計出狗仔同兔仔！",
      },
      biggerIdea: {
        summary: "Back-substitution solves triangular systems step by step: solve the simplest equation first, then plug it into the next clue.",
        formula: "2C = 8,  C + D = 7,  D + B = 8  ⇒  (C, D, B) = (4, 3, 5)",
        note: "Watch all three balance beams turn green together!",
      },
      mount: (ctx) => mountThreeScaleAnimalCircus(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-diophantine-frobenius",
      tier: "7-12",
      isExtra: true,
      icon: "🥨",
      title: "Frobenius Coin Problem",
      prompt: "Choose two pack sizes (a, b) and tap numbers 1..30 to hunt for the largest impossible total!",
      speech: {
        en: "Pick two pack sizes and find the biggest number you still cannot build out of those packs!",
        fr: "Choisis deux tailles de paquets et trouve le plus grand nombre impossible à former !",
        zh: "选定两种包装数量 a 和 b，找出用它们绝对拼不出来的最大正整数 ab − a − b！",
        yue: "揀兩種包裝數量 a 同 b，搵出點都砌唔出嚟嘅最大正整數 ab − a − b！",
      },
      biggerIdea: {
        summary: "For two coprime positive integers a and b, every integer larger than ab − a − b can be written as a·x + b·y with x, y ≥ 0, while ab − a − b itself is impossible!",
        formula: "g(a, b) = a·b − a − b   (gcd(a, b) = 1)",
        note: "Try (4, 7) to see 4·7 − 4 − 7 = 17 marked MAX!",
      },
      mount: (ctx) => mountDiophantineFrobenius(helpers().wrapCtx(ctx)),
    },
    {
      id: "extra-grothendieck-spec-spectrum",
      tier: "phd",
      isExtra: true,
      icon: "🌌",
      title: "Prime Spectrum Spec(ℤ[x])",
      prompt: "Tap maximal ideals (p, x − a) on Mumford's arithmetic surface Spec(ℤ[x]) to inspect residue fibers!",
      speech: {
        en: "Explore Grothendieck's prime spectrum of integer polynomials, where every prime fiber stacks modular roots over the generic point!",
        fr: "Explore le spectre premier de Grothendieck pour ℤ[x] et ses fibres modulo chaque nombre premier !",
        zh: "在芒福德的 Spec(ℤ[x]) 算术曲面图景中，点击不同素数纤维上的极大理想与剩余域！",
        yue: "喺 Mumford 嘅 Spec(ℤ[x]) 算術圖景入面，撳唔同質數纖維上嘅極大理想同剩餘域！",
      },
      biggerIdea: {
        summary: "In algebraic geometry, prime ideals replace points. Spec(ℤ[x]) fibers over Spec(ℤ): each prime p sits under the affine line Spec(𝔽_p[x]), glued together by the generic point (0).",
        formula: "Spec(ℤ[x]) = { (0), (p), (f(x)), (p, f(x)) }",
        note: "Tap closed points on the p = 2, 3, 5, 7 fibers to see their residue fields 𝔽_p.",
      },
      mount: (ctx) => mountGrothendieckSpecSpectrum(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u8-extra-frontier-labs", chapters);
})();
