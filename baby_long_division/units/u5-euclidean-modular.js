/* Unit 5 · Euclid, Modular Arithmetic & Rings (UG, 9 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.LongDivShared;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panelBox, makeClickable, gcd, extGcd, modInv, fmtComplex } = H;

  // 5.1 Original Ch.7: Euclidean GCD Tiler — preserved
  function mountEuclideanTiler(ctx) {
    let a = 42;
    let b = 18;
    let tiles = [];
    let remX = 0, remY = 0, remW = 42, remH = 18;

    const palette = ["#93c5fd", "#fde68a", "#a7f3d0", "#ddd6fe", "#fbcfe8", "#fed7aa"];
    const svg = ctx.svg("Euclidean algorithm rectangle tiler", "0 0 640 400");
    ctx.stage.append(svg);
    const rectLayer = ctx.shape(svg, "g", {});

    function init(na = a, nb = b) {
      a = clamp(na, 6, 72);
      b = clamp(nb, 4, 72);
      if (a < b) [a, b] = [b, a];
      tiles = [];
      remX = 0;
      remY = 0;
      remW = a;
      remH = b;
      render();
    }

    function chopSquare() {
      if (remW <= 0 || remH <= 0) return;
      const side = Math.min(remW, remH);
      const color = palette[tiles.length % palette.length];
      tiles.push({ x: remX, y: remY, size: side, color });
      if (remW >= remH) { remX += side; remW -= side; }
      else { remY += side; remH -= side; }
      if (remW === 0 || remH === 0) { remW = 0; remH = 0; ctx.sfx.win(); }
      else ctx.sfx.pop();
      render();
    }

    function autoTile() {
      while (remW > 0 && remH > 0) {
        const side = Math.min(remW, remH);
        const color = palette[tiles.length % palette.length];
        tiles.push({ x: remX, y: remY, size: side, color });
        if (remW >= remH) { remX += side; remW -= side; }
        else { remY += side; remH -= side; }
        if (remW === 0 || remH === 0) { remW = 0; remH = 0; }
      }
      ctx.sfx.win();
      render();
    }

    function render() {
      rectLayer.replaceChildren();
      const maxBoxW = 544;
      const maxBoxH = 304;
      const scale = Math.min(maxBoxW / a, maxBoxH / b);
      const drawW = a * scale;
      const drawH = b * scale;
      const ox = (640 - drawW) / 2;
      const oy = (400 - drawH) / 2;

      ctx.shape(rectLayer, "rect", { x: ox, y: oy, width: drawW, height: drawH, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 2.4 });

      tiles.forEach((t) => {
        ctx.shape(rectLayer, "rect", { x: ox + t.x * scale, y: oy + t.y * scale, width: t.size * scale, height: t.size * scale, fill: t.color, stroke: "#0f172a", "stroke-width": 1.6 });
        if (t.size * scale >= 28) {
          ctx.shape(rectLayer, "text", { x: ox + (t.x + t.size / 2) * scale, y: oy + (t.y + t.size / 2) * scale + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a" }, `${t.size}×${t.size}`);
        }
      });

      const done = remW === 0 || remH === 0;
      if (!done) {
        const remRect = ctx.shape(rectLayer, "rect", {
          x: ox + remX * scale,
          y: oy + remY * scale,
          width: remW * scale,
          height: remH * scale,
          fill: "var(--ld-amber)",
          "fill-opacity": 0.92,
          stroke: "#d97706",
          "stroke-width": 2.4,
          "stroke-dasharray": "6 4",
          class: "ld-clickable",
        });
        makeClickable(remRect, `Chop ${Math.min(remW, remH)} by ${Math.min(remW, remH)} square`, chopSquare);
        ctx.shape(rectLayer, "text", { x: ox + (remX + remW / 2) * scale, y: oy + (remY + remH / 2) * scale + 5, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-amber-ink)", "pointer-events": "none" }, `${remW}×${remH} (tap!)`);
      }

      const { g, s, t } = extGcd(a, b);
      ctx.status(done ? `🌟 Tiled! Smallest square = ${g}×${g}, gcd(${a}, ${b}) = ${g}.` : `Tap the ${remW}×${remH} strip to chop a ${Math.min(remW, remH)}×${Math.min(remW, remH)} square!`, done ? "good" : "");
      addReadout(ctx, [
        ["Rectangle", `${a} × ${b}`],
        ["Remaining", done ? "Tiled!" : `${remW} × ${remH}`, done ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
        ["gcd(a, b)", `${g}`, "var(--ld-mint-ink)"],
        ["Bézout", `${s}·${a} + (${t})·${b} = ${g}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("42 × 18", () => { ctx.sfx.pop(); init(42, 18); }, { className: "ld-btn-amber" }),
      ctx.btn("34 × 21", () => { ctx.sfx.pop(); init(34, 21); }, { className: "ld-btn-sky" }),
      ctx.btn("56 × 24", () => { ctx.sfx.pop(); init(56, 24); }, { className: "ld-btn-mint" }),
      ctx.btn("48 × 30", () => { ctx.sfx.pop(); init(48, 30); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− a", () => { ctx.sfx.pop(); init(a - 3, b); }),
      ctx.btn("+ a", () => { ctx.sfx.pop(); init(a + 3, b); }),
      ctx.btn("− b", () => { ctx.sfx.pop(); init(a, b - 2); }),
      ctx.btn("+ b", () => { ctx.sfx.pop(); init(a, b + 2); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Chop Square", chopSquare, { primary: true }),
      ctx.btn("Auto-Tile", autoTile, { className: "ld-btn-mint" }),
      ctx.btn("↺", () => { ctx.sfx.whoosh(); init(a, b); }, { ariaLabel: "Reset tiler" }),
    ]);

    init(42, 18);
  }

  // 5.2 Extended Euclid & Bézout Back-Substitution Ladder
  function mountExtendedEuclidBezout(ctx) {
    const pairs = [
      { a: 99, b: 28 },
      { a: 65, b: 40 },
      { a: 89, b: 55 },
      { a: 120, b: 37 },
    ];
    let pIdx = 0;
    let shown = 1;

    const svg = ctx.svg("Extended Euclidean algorithm Bezout table", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function traceExt(a, b) {
      let oldR = a, r = b;
      let oldS = 1, s = 0;
      let oldT = 0, t = 1;
      const rows = [
        { q: "—", r: oldR, s: oldS, t: oldT },
        { q: "—", r, s, t },
      ];
      while (r !== 0) {
        const q = Math.floor(oldR / r);
        [oldR, r] = [r, oldR - q * r];
        [oldS, s] = [s, oldS - q * s];
        [oldT, t] = [t, oldT - q * t];
        rows.push({ q: String(q), r: oldR === r ? oldR : r, s, t, isDone: r === 0, prevR: oldR, prevS: oldS, prevT: oldT });
      }
      return rows;
    }

    function render() {
      layer.replaceChildren();
      const { a, b } = pairs[pIdx];
      const rows = traceExt(a, b);
      shown = clamp(shown, 2, rows.length);
      const { g, s, t } = extGcd(a, b);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Extended Euclid Table for (${a}, ${b})  ·  Row invariant: s·${a} + t·${b} = r`);

      const cols = [92, 190, 290, 390, 514];
      ["q", "r", "s", "t", "s·a + t·b"].forEach((h, i) => {
        ctx.shape(layer, "text", { x: cols[i], y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" }, h);
      });

      const maxShow = Math.min(shown, 7);
      for (let i = 0; i < maxShow; i++) {
        const row = rows[i];
        const ry = 114 + i * 32;
        const isGcdRow = i === rows.length - 2 && shown >= rows.length - 1;
        ctx.shape(layer, "rect", { x: 48, y: ry - 18, width: 544, height: 26, rx: 8, fill: isGcdRow ? "var(--ld-mint)" : "var(--surface)", stroke: isGcdRow ? "#0f6e56" : "var(--line)", "stroke-width": isGcdRow ? 2 : 1 });
        [row.q, String(row.r), String(row.s), String(row.t), `${row.s * a + row.t * b}`].forEach((cell, j) => {
          ctx.shape(layer, "text", { x: cols[j], y: ry, "text-anchor": "middle", "font-size": 13, "font-weight": isGcdRow ? 900 : 700, fill: isGcdRow ? "var(--ld-mint-ink)" : "var(--ink)" }, cell);
        });
      }

      const done = shown >= rows.length;
      ctx.shape(layer, "text", { x: 320, y: 352, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: done ? "var(--ld-mint-ink)" : "var(--ink)" },
        done ? `🌟 Bézout: (${s})·${a} + (${t})·${b} = ${g}` : `Step forward to watch (s, t) track r down to gcd = ${g}!`);

      ctx.status(done ? `🌟 ${s}·${a} + ${t}·${b} = ${g}!` : `Row ${shown}/${rows.length}: updating (r, s, t) by −q × previous row`, done ? "good" : "");
      addReadout(ctx, [
        ["Pair (a, b)", `(${a}, ${b})`],
        ["gcd", `${g}`, "var(--ld-mint-ink)"],
        ["Bézout (s,t)", `(${s}, ${t})`],
      ]);
    }

    ctrlRow(ctx, pairs.map((p, i) => ctx.btn(`(${p.a},${p.b})`, () => { pIdx = i; shown = 2; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Next Row →", () => {
        const len = traceExt(pairs[pIdx].a, pairs[pIdx].b).length;
        shown = Math.min(len, shown + 1);
        if (shown === len) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Solve All", () => { shown = 99; ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("↺", () => { shown = 2; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset table" }),
    ]);

    render();
  }

  // 5.3 Linear Diophantine Lattice ax + by = c
  function mountLinearDiophantine(ctx) {
    const cases = [
      { a: 3, b: 2, c: 7 },
      { a: 4, b: 6, c: 10 },
      { a: 5, b: -3, c: 4 },
      { a: 4, b: 6, c: 7 },
    ];
    let cIdx = 0;
    let kStep = 0;

    const svg = ctx.svg("Linear Diophantine integer lattice solutions", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const oy = 200;
    const unit = 32;

    const kHandle = ctx.handle(handleLayer, ox, oy, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag along Diophantine line" },
      onDrag: {
        onMove: (px) => {
          const cs = cases[cIdx];
          const { g, s, t } = extGcd(cs.a, cs.b);
          if (cs.c % g !== 0) return;
          const x0 = s * (cs.c / g);
          const stepX = cs.b / g;
          const dataX = (px - ox) / unit;
          const nextK = stepX !== 0 ? clamp(Math.round((dataX - x0) / stepX), -4, 4) : 0;
          if (nextK !== kStep) { kStep = nextK; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const { a, b, c } = cases[cIdx];
      const { g, s, t } = extGcd(a, b);
      const solvable = c % g === 0;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });

      // Grid dots
      for (let gx = -8; gx <= 8; gx++) {
        for (let gy = -4; gy <= 4; gy++) {
          ctx.shape(layer, "circle", { cx: ox + gx * unit, cy: oy - gy * unit, r: 2.2, fill: "var(--muted)", opacity: 0.45 });
        }
      }
      ctx.shape(layer, "line", { x1: 48, y1: oy, x2: 592, y2: oy, stroke: "var(--muted)", "stroke-width": 1.3 });
      ctx.shape(layer, "line", { x1: ox, y1: 48, x2: ox, y2: 352, stroke: "var(--muted)", "stroke-width": 1.3 });

      // Line ax + by = c
      const yAt = (x) => (c - a * x) / b;
      ctx.shape(layer, "line", {
        x1: ox - 8 * unit,
        y1: clamp(oy - yAt(-8) * unit, 44, 356),
        x2: ox + 8 * unit,
        y2: clamp(oy - yAt(8) * unit, 44, 356),
        stroke: solvable ? "#0284c7" : "#ef4444",
        "stroke-width": 2.8,
      });

      if (solvable) {
        handleLayer.style.display = "";
        const mult = c / g;
        const x0 = s * mult;
        const y0 = t * mult;
        const dx = b / g;
        const dy = -a / g;

        for (let k = -4; k <= 4; k++) {
          const xk = x0 + k * dx;
          const yk = y0 + k * dy;
          if (Math.abs(xk) <= 8 && Math.abs(yk) <= 4) {
            ctx.shape(layer, "circle", {
              cx: ox + xk * unit,
              cy: oy - yk * unit,
              r: k === kStep ? 10 : 7,
              fill: k === kStep ? "#10b981" : "#fbbf24",
              stroke: "#0f172a",
              "stroke-width": 1.8,
            });
          }
        }
        const curX = clamp(x0 + kStep * dx, -7, 7);
        const curY = clamp(y0 + kStep * dy, -4, 4);
        moveHandle(kHandle, ox + curX * unit, oy - curY * unit);

        ctx.shape(layer, "text", { x: 320, y: 52, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--ink)" }, `${a}(${curX}) + ${b}(${curY}) = ${a * curX + b * curY}  (k = ${kStep})`);
        ctx.status(`🌟 Integer solutions step by (${dx}, ${dy}) along the line!`, "good");
        addReadout(ctx, [
          ["Equation", `${a}x + ${b}y = ${c}`],
          ["gcd(a,b)", `${g} (divides ${c})`],
          ["Point (x,y)", `(${curX}, ${curY})`, "var(--ld-mint-ink)"],
        ]);
      } else {
        handleLayer.style.display = "none";
        ctx.shape(layer, "text", { x: 320, y: 52, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--ld-red-ink)" }, `No integer points! gcd(${a}, ${b}) = ${g} does NOT divide ${c}.`);
        ctx.status(`⚠ ${g} ∤ ${c} — the line slips between every lattice dot!`, "warn");
        addReadout(ctx, [
          ["Equation", `${a}x + ${b}y = ${c}`],
          ["gcd(a,b)", `${g} (∤ ${c})`, "var(--ld-red-ink)"],
          ["Solutions", "None (∅)"],
        ]);
      }
    }

    ctrlRow(ctx, cases.map((cs) => ctx.btn(`${cs.a}x${cs.b >= 0 ? "+" : ""}${cs.b}y=${cs.c}`, () => { cIdx = cases.indexOf(cs); kStep = 0; ctx.sfx.pop(); render(); }, { className: cs.c % gcd(cs.a, cs.b) === 0 ? "ld-btn-sky" : "ld-btn-amber" })));
    ctrlRow(ctx, [
      ctx.btn("Step k − 1", () => { kStep = clamp(kStep - 1, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("Step k + 1", () => { kStep = clamp(kStep + 1, -4, 4); ctx.sfx.pop(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5.4 Original Ch.8: Modular Inverse Wheel — preserved
  function mountModularInverseWheel(ctx) {
    let modN = 7;
    let a = 3;
    let steps = 1;

    const svg = ctx.svg("Modular inverse clock wheel", "0 0 640 400");
    ctx.stage.append(svg);
    const wheelLayer = ctx.shape(svg, "g", {});
    const tableLayer = ctx.shape(svg, "g", {});

    function render() {
      wheelLayer.replaceChildren();
      tableLayer.replaceChildren();

      const cx = 204, cy = 200, R = 132;
      ctx.shape(wheelLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });

      const pos = Array.from({ length: modN }, (_, i) => {
        const ang = (i / modN) * 2 * Math.PI - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      let prev = 0;
      for (let k = 1; k <= steps; k++) {
        const cur = (k * a) % modN;
        const p1 = pos[prev];
        const p2 = pos[cur];
        ctx.shape(wheelLayer, "line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: cur === 1 ? "#10b981" : "#0284c7", "stroke-width": cur === 1 ? 3.5 : 2.2, opacity: 0.85 });
        prev = cur;
      }

      const inv = modInv(a, modN);
      const curPos = (steps * a) % modN;

      pos.forEach(([bx, by], i) => {
        const isA = i === a;
        const isOne = i === 1;
        const isCur = i === curPos;
        const g = ctx.shape(wheelLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "circle", { cx: bx, cy: by, r: isCur ? 19 : 16, fill: isOne && curPos === 1 ? "#10b981" : isA ? "#fbbf24" : isCur ? "#38bdf8" : "var(--surface)", stroke: isOne ? "#0f6e56" : "var(--ink)", "stroke-width": isOne || isCur ? 2.8 : 1.6 });
        ctx.shape(g, "text", { x: bx, y: by + 5, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: isA || isCur || (isOne && curPos === 1) ? "#0f172a" : "var(--ink)" }, String(i));
        if (i > 0) makeClickable(g, `Select element ${i} mod ${modN}`, () => { a = i; steps = 1; ctx.sfx.pop(); render(); });
      });

      ctx.shape(wheelLayer, "text", { x: cx, y: cy - 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `${steps} × ${a} ≡ ${curPos}`);
      ctx.shape(wheelLayer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `(mod ${modN})`);

      ctx.shape(tableLayer, "rect", { x: 382, y: 34, width: 220, height: 330, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(tableLayer, "text", { x: 492, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Multiples of ${a} mod ${modN}`);

      const showRows = Math.min(modN, 9);
      for (let k = 1; k <= showRows; k++) {
        const val = (k * a) % modN;
        const ry = 82 + (k - 1) * 30;
        const isInvRow = val === 1;
        ctx.shape(tableLayer, "rect", { x: 398, y: ry - 16, width: 188, height: 24, rx: 8, fill: isInvRow ? "var(--ld-mint)" : k === steps ? "var(--ld-amber)" : "var(--surface)", stroke: isInvRow ? "#0f6e56" : "var(--line)", "stroke-width": isInvRow ? 1.8 : 1 });
        ctx.shape(tableLayer, "text", { x: 492, y: ry, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: isInvRow ? "var(--ld-mint-ink)" : k === steps ? "var(--ld-amber-ink)" : "var(--ink)" }, `${k} · ${a} ≡ ${val}${isInvRow ? " ★ inv" : ""}`);
      }

      ctx.status(inv === null ? `⚠ gcd(${a}, ${modN}) = ${gcd(a, modN)} > 1 — no inverse!` : curPos === 1 ? `🌟 Found! ${a}⁻¹ ≡ ${steps} (mod ${modN})` : `Step or tap any bead on mod-${modN} clock to hit 1!`, curPos === 1 ? "good" : inv === null ? "warn" : "");
      addReadout(ctx, [
        ["Modulus", `mod ${modN}`],
        ["Element a", String(a), "var(--ld-amber-ink)"],
        ["Inverse a⁻¹", inv === null ? "None" : String(inv), inv !== null ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [5, 7, 8, 11, 12].map((m) => ctx.btn(`mod ${m}`, () => { modN = m; a = clamp(a, 1, m - 1); steps = 1; ctx.sfx.pop(); render(); }, { className: m === 8 || m === 12 ? "ld-btn-amber" : "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("− a", () => { a = a > 1 ? a - 1 : modN - 1; steps = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("+ a", () => { a = a < modN - 1 ? a + 1 : 1; steps = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Step", () => { steps = steps < modN ? steps + 1 : 1; if ((steps * a) % modN === 1) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Jump a⁻¹", () => { const inv = modInv(a, modN); if (inv !== null) { steps = inv; ctx.sfx.win(); } else { steps = modN; ctx.sfx.boing(); } render(); }, { className: "ld-btn-mint" }),
    ]);

    render();
  }

  // 5.5 Original Ch.10: Chinese Remainder Grid — preserved
  function mountChineseRemainderGrid(ctx) {
    let m1 = 3, m2 = 5, r1 = 2, r2 = 3;

    const svg = ctx.svg("Chinese remainder theorem residue grid", "0 0 640 400");
    ctx.stage.append(svg);
    const gridLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 132, gy0 = 46, gw = 432, gh = 278;

    const hR1 = ctx.handle(handleLayer, gx0 + 40, gy0 + gh + 26, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "r₁",
      attrs: { "aria-label": "Drag residue r1" },
      onDrag: {
        onMove: (px) => {
          const cw = gw / m1;
          const next = clamp(Math.floor((px - gx0) / cw), 0, m1 - 1);
          if (next !== r1) { r1 = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    const hR2 = ctx.handle(handleLayer, gx0 - 34, gy0 + 40, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "r₂",
      attrs: { "aria-label": "Drag residue r2" },
      onDrag: {
        onMove: (_, py) => {
          const ch = gh / m2;
          const next = clamp(Math.floor((py - gy0) / ch), 0, m2 - 1);
          if (next !== r2) { r2 = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function solveCRT() {
      const N = m1 * m2;
      const matches = [];
      for (let x = 0; x < N; x++) if (x % m1 === r1 && x % m2 === r2) matches.push(x);
      return { N, matches };
    }

    function render() {
      gridLayer.replaceChildren();
      const cw = gw / m1;
      const ch = gh / m2;
      const g = gcd(m1, m2);
      const { N, matches } = solveCRT();

      ctx.shape(gridLayer, "line", { x1: gx0 + cw / 2, y1: gy0 + gh + 26, x2: gx0 + gw - cw / 2, y2: gy0 + gh + 26, stroke: "#0284c7", "stroke-width": 4, opacity: 0.35 });
      ctx.shape(gridLayer, "line", { x1: gx0 - 34, y1: gy0 + ch / 2, x2: gx0 - 34, y2: gy0 + gh - ch / 2, stroke: "#d97706", "stroke-width": 4, opacity: 0.35 });
      moveHandle(hR1, gx0 + (r1 + 0.5) * cw, gy0 + gh + 26);
      moveHandle(hR2, gx0 - 34, gy0 + (r2 + 0.5) * ch);

      for (let row = 0; row < m2; row++) {
        for (let col = 0; col < m1; col++) {
          const cx = gx0 + col * cw;
          const cy = gy0 + row * ch;
          const isCol = col === r1;
          const isRow = row === r2;
          const both = isCol && isRow;

          const nums = [];
          for (let x = 0; x < N; x++) if (x % m1 === col && x % m2 === row) nums.push(x);

          const cell = ctx.shape(gridLayer, "g", { class: "ld-clickable" });
          ctx.shape(cell, "rect", {
            x: cx + 2,
            y: cy + 2,
            width: cw - 4,
            height: ch - 4,
            rx: 10,
            fill: both ? (nums.length ? "var(--accent)" : "var(--ld-coral)") : isCol ? "var(--ld-sky)" : isRow ? "var(--ld-amber)" : "var(--surface-low)",
            stroke: both ? "#0f6e56" : "var(--line)",
            "stroke-width": both ? 2.6 : 1.2,
          });
          ctx.shape(cell, "text", {
            x: cx + cw / 2,
            y: cy + ch / 2 + 5,
            "text-anchor": "middle",
            "font-size": nums.length > 1 ? 12 : 14.5,
            "font-weight": 800,
            fill: both ? (nums.length ? "var(--accent-on)" : "var(--ld-red-ink)") : isCol ? "var(--ld-sky-ink)" : isRow ? "var(--ld-amber-ink)" : "var(--ink)",
          }, nums.length ? nums.join(", ") : "∅");
          makeClickable(cell, `Select residue (${col}, ${row})`, () => {
            r1 = col; r2 = row;
            if (nums.length === 1) ctx.sfx.win();
            else if (nums.length === 0) ctx.sfx.boing();
            else ctx.sfx.pop();
            render();
          });
        }
      }

      ctx.status(
        g === 1 ? `🌟 Coprime ${m1}×${m2}! Unique x ≡ ${matches[0]} (mod ${N}).` : matches.length ? `gcd(${m1},${m2})=${g}: ${matches.length} solutions (${matches.join(", ")}).` : `∅ Empty! ${r1} ≢ ${r2} (mod ${g}).`,
        matches.length === 1 ? "good" : matches.length === 0 ? "warn" : "",
      );
      addReadout(ctx, [
        ["System", `x ≡ ${r1} (m${m1}); ${r2} (m${m2})`],
        ["gcd(m₁,m₂)", `${g}`],
        ["Solution", matches.length ? `${matches.join(", ")} (mod ${N})` : "None (∅)", matches.length === 1 ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("3 × 5", () => { m1 = 3; m2 = 5; r1 = 2; r2 = 3; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("4 × 5", () => { m1 = 4; m2 = 5; r1 = 1; r2 = 4; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("3 × 7", () => { m1 = 3; m2 = 7; r1 = 2; r2 = 5; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("4 × 6 (gcd=2)", () => { m1 = 4; m2 = 6; r1 = 1; r2 = 2; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− r₁", () => { r1 = (r1 - 1 + m1) % m1; ctx.sfx.pop(); render(); }),
      ctx.btn("+ r₁", () => { r1 = (r1 + 1) % m1; ctx.sfx.pop(); render(); }),
      ctx.btn("− r₂", () => { r2 = (r2 - 1 + m2) % m2; ctx.sfx.pop(); render(); }),
      ctx.btn("+ r₂", () => { r2 = (r2 + 1) % m2; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5.6 Original Ch.9: Finite Field Polynomial Division F_p[x] — preserved
  function mountFiniteFieldPoly(ctx) {
    let p = 3;
    let A = [2, 1, 0, 2];
    let B = [2, 1];
    let step = 0;

    const svg = ctx.svg("Polynomial division in Fp[x]", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function polyMod(arr, mod) {
      const out = arr.map((v) => ((v % mod) + mod) % mod);
      while (out.length > 1 && out[0] === 0) out.shift();
      return out;
    }

    function polyDivModP(numArr, denArr, mod) {
      const den = polyMod(denArr, mod);
      let rem = polyMod(numArr, mod);
      if (den.length === 1 && den[0] === 0) return { q: [0], rem, steps: [] };
      const lcInv = modInv(den[0], mod);
      const qLen = Math.max(0, rem.length - den.length + 1);
      const q = Array(qLen).fill(0);
      const steps = [];
      let work = rem.slice();
      for (let i = 0; i < qLen; i++) {
        const lead = work[0];
        const factor = (lead * lcInv) % mod;
        const pow = qLen - 1 - i;
        q[i] = factor;
        const sub = Array(work.length).fill(0);
        for (let j = 0; j < den.length; j++) {
          sub[j] = (factor * den[j]) % mod;
          work[j] = ((work[j] - sub[j]) % mod + mod) % mod;
        }
        steps.push({ pow, factor, sub, after: work.slice() });
        work.shift();
      }
      return { q: polyMod(q, mod), rem: polyMod(work, mod), steps };
    }

    function fmtFp(coefs) {
      const deg = coefs.length - 1;
      const parts = [];
      coefs.forEach((c, i) => {
        if (c === 0) return;
        const pw = deg - i;
        parts.push(pw === 0 ? String(c) : pw === 1 ? `${c === 1 ? "" : c}x` : `${c === 1 ? "" : c}x^${pw}`);
      });
      return parts.join(" + ") || "0";
    }

    function render() {
      stageLayer.replaceChildren();
      const res = polyDivModP(A, B, p);
      const maxSteps = res.steps.length;
      step = clamp(step, 0, maxSteps);

      ctx.shape(stageLayer, "rect", { x: 36, y: 34, width: 568, height: 88, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(stageLayer, "text", { x: 54, y: 66, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `A(x) mod ${p} (tap coeff):`);
      A.forEach((c, i) => {
        const bx = 248 + i * 54;
        const g = ctx.shape(stageLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", { x: bx, y: 44, width: 46, height: 32, rx: 9, fill: "var(--yellow-soft)", stroke: "#d97706", "stroke-width": 1.6 });
        ctx.shape(g, "text", { x: bx + 23, y: 65, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--yellow-ink)" }, `${c}x^${3 - i}`.replace("x^0", "").replace("x^1", "x"));
        makeClickable(g, `Increment A(x) x^${3 - i} coefficient`, () => { A[i] = (A[i] + 1) % p; if (i === 0 && A[0] === 0) A[0] = 1; step = 0; ctx.sfx.pop(); render(); });
      });

      ctx.shape(stageLayer, "text", { x: 54, y: 104, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `B(x) mod ${p} (tap coeff):`);
      B.forEach((c, i) => {
        const bx = 248 + i * 54;
        const g = ctx.shape(stageLayer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", { x: bx, y: 82, width: 46, height: 32, rx: 9, fill: "var(--sky-soft)", stroke: "#0284c7", "stroke-width": 1.6 });
        ctx.shape(g, "text", { x: bx + 23, y: 103, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cat-numbers-ink)" }, `${c}${i === 0 ? "x" : ""}`);
        makeClickable(g, `Increment B(x) ${i === 0 ? "x" : "constant"} coefficient`, () => { B[i] = (B[i] + 1) % p; if (i === 0 && B[0] === 0) B[0] = 1; step = 0; ctx.sfx.pop(); render(); });
      });

      ctx.shape(stageLayer, "rect", { x: 36, y: 134, width: 568, height: 228, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      const lcInv = modInv(B[0], p);
      ctx.shape(stageLayer, "text", { x: 56, y: 162, "font-size": 14, "font-weight": 800, fill: "var(--accent)" }, `In 𝔽_${p}[x]: lc(B) = ${B[0]}, so lc(B)⁻¹ ≡ ${lcInv} (mod ${p})`);

      for (let i = 0; i < step; i++) {
        const st = res.steps[i];
        const sy = 194 + i * 48;
        ctx.shape(stageLayer, "rect", { x: 52, y: sy - 20, width: 536, height: 38, rx: 12, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.4 });
        ctx.shape(stageLayer, "text", { x: 66, y: sy + 4, "font-size": 13, "font-weight": 800, fill: "var(--violet)" }, `Step ${i + 1}: q_term = ${st.factor}${st.pow === 0 ? "" : st.pow === 1 ? "x" : `x^${st.pow}`}  →  rem: [${st.after.join(", ")}]`);
      }

      const done = step >= maxSteps;
      ctx.status(done ? `🌟 𝔽_${p}[x]: Q=${fmtFp(res.q)}, R=${fmtFp(res.rem)}` : `Tap coeff tiles to edit mod ${p}, or step division!`, done ? "good" : "");
      addReadout(ctx, [
        ["Field", `𝔽_${p}[x]`],
        ["A(x)", fmtFp(A)],
        ["Q(x)", done ? fmtFp(res.q) : "Stepping…", "var(--ld-mint-ink)"],
        ["R(x)", done ? fmtFp(res.rem) : "…", "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("𝔽₂[x]", () => { p = 2; A = [1, 1, 0, 1]; B = [1, 1]; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("𝔽₃[x]", () => { p = 3; A = [2, 1, 0, 2]; B = [2, 1]; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("𝔽₅[x]", () => { p = 5; A = [3, 4, 2, 1]; B = [2, 3]; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Step Division →", () => { const res = polyDivModP(A, B, p); step = Math.min(res.steps.length, step + 1); if (step === res.steps.length) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Auto-Reduce", () => { const res = polyDivModP(A, B, p); step = res.steps.length; ctx.sfx.win(); render(); }, { className: "ld-btn-violet" }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset steps" }),
    ]);

    render();
  }

  // 5.7 Polynomial GCD in R[x]
  function mountPolynomialGcdFx(ctx) {
    const pairs = [
      { A: "x³ − 1", B: "x² − 1", chain: ["x³ − 1 = x·(x² − 1) + (x − 1)", "x² − 1 = (x + 1)·(x − 1) + 0"], gcd: "x − 1" },
      { A: "x³ − 4x", B: "x² − x − 2", chain: ["x³ − 4x = (x + 1)·(x² − x − 2) + (−x + 2)", "x² − x − 2 = (−x − 1)·(−x + 2) + 0"], gcd: "x − 2" },
      { A: "x³ + 2x² − x − 2", B: "x² − 1", chain: ["x³ + 2x² − x − 2 = (x + 2)·(x² − 1) + 0"], gcd: "x² − 1" },
    ];
    let pIdx = 0;
    let step = 0;

    const svg = ctx.svg("Polynomial Euclidean GCD chain", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const cs = pairs[pIdx];
      step = clamp(step, 0, cs.chain.length);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `A(x) = ${cs.A}   ·   B(x) = ${cs.B}`);

      cs.chain.forEach((line, i) => {
        const active = i < step;
        const ry = 94 + i * 74;
        ctx.shape(layer, "rect", { x: 52, y: ry, width: 536, height: 56, rx: 14, fill: active ? "var(--ld-sky)" : "var(--surface)", stroke: active ? "#0284c7" : "var(--line)", "stroke-width": active ? 2.2 : 1.4 });
        ctx.shape(layer, "text", { x: 320, y: ry + 34, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: active ? "var(--ld-sky-ink)" : "var(--muted)" }, active ? line : `Step ${i + 1}: Click "Next Euclid Step →"`);
      });

      const done = step >= cs.chain.length;
      ctx.shape(layer, "rect", { x: 100, y: 268, width: 440, height: 68, rx: 16, fill: done ? "var(--ld-mint)" : "var(--surface)", stroke: done ? "#0f6e56" : "var(--line)", "stroke-width": done ? 2.4 : 1.4 });
      ctx.shape(layer, "text", { x: 320, y: 309, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: done ? "var(--ld-mint-ink)" : "var(--muted)" }, done ? `🌟 Monic GCD(A, B) = ${cs.gcd}` : "Degree shrinks at every step…");

      ctx.status(done ? `🌟 gcd(${cs.A}, ${cs.B}) = ${cs.gcd}` : `Step ${step}/${cs.chain.length}: Polynomial Euclid shrinks deg(rₖ)!`, done ? "good" : "");
      addReadout(ctx, [
        ["A(x)", cs.A],
        ["B(x)", cs.B],
        ["GCD", done ? cs.gcd : "Stepping…", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, pairs.map((_, i) => ctx.btn(`Pair ${i + 1}`, () => { pIdx = i; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Next Euclid Step →", () => { step = Math.min(pairs[pIdx].chain.length, step + 1); if (step >= pairs[pIdx].chain.length) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset chain" }),
    ]);

    render();
  }

  // 5.8 Original Ch.12: Gaussian Norm Domain Z[i] — preserved
  function mountGaussianNorm(ctx) {
    const betas = [
      { label: "2 + i", re: 2, im: 1 },
      { label: "1 + 2i", re: 1, im: 2 },
      { label: "2 + 2i", re: 2, im: 2 },
      { label: "3 + i", re: 3, im: 1 },
    ];
    let bIdx = 0;
    let aRe = 3;
    let aIm = 2;

    const svg = ctx.svg("Gaussian integer Euclidean domain norm", "0 0 640 400");
    ctx.stage.append(svg);
    const planeLayer = ctx.shape(svg, "g", {});
    const normLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 212, cy = 200, unit = 32;

    const aHandle = ctx.handle(handleLayer, cx + aRe * unit, cy - aIm * unit, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag Gaussian integer alpha" },
      onDrag: {
        onMove: (px, py) => {
          const nRe = clamp(Math.round((px - cx) / unit), -5, 5);
          const nIm = clamp(Math.round((cy - py) / unit), -4, 4);
          if (nRe !== aRe || nIm !== aIm) { aRe = nRe; aIm = nIm; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      planeLayer.replaceChildren();
      normLayer.replaceChildren();

      const beta = betas[bIdx];
      const normB = beta.re * beta.re + beta.im * beta.im;

      const qReal = (aRe * beta.re + aIm * beta.im) / normB;
      const qImag = (aIm * beta.re - aRe * beta.im) / normB;
      const qRe = Math.round(qReal);
      const qIm = Math.round(qImag);

      const qbRe = qRe * beta.re - qIm * beta.im;
      const qbIm = qRe * beta.im + qIm * beta.re;
      const rRe = aRe - qbRe;
      const rIm = aIm - qbIm;
      const normR = rRe * rRe + rIm * rIm;

      ctx.shape(planeLayer, "rect", { x: 34, y: 34, width: 356, height: 332, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      for (let gx = -5; gx <= 5; gx++) {
        for (let gy = -4; gy <= 4; gy++) {
          ctx.shape(planeLayer, "circle", { cx: cx + gx * unit, cy: cy - gy * unit, r: 2, fill: "var(--muted)", opacity: 0.4 });
        }
      }
      ctx.shape(planeLayer, "line", { x1: cx - 166, y1: cy, x2: cx + 166, y2: cy, stroke: "var(--muted)", "stroke-width": 1.2 });
      ctx.shape(planeLayer, "line", { x1: cx, y1: cy - 140, x2: cx, y2: cy + 140, stroke: "var(--muted)", "stroke-width": 1.2 });

      for (let u = -3; u <= 3; u++) {
        for (let v = -3; v <= 3; v++) {
          const lx = u * beta.re - v * beta.im;
          const ly = u * beta.im + v * beta.re;
          if (Math.abs(lx) <= 5 && Math.abs(ly) <= 4) {
            ctx.shape(planeLayer, "circle", { cx: cx + lx * unit, cy: cy - ly * unit, r: 6.5, fill: u === qRe && v === qIm ? "#10b981" : "#38bdf8", stroke: "#0f172a", "stroke-width": 1.4, opacity: 0.85 });
          }
        }
      }

      const qx = cx + qbRe * unit;
      const qy = cy - qbIm * unit;
      const vorR = Math.sqrt(normB / 2) * unit;
      ctx.shape(planeLayer, "circle", { cx: qx, cy: qy, r: vorR, fill: "#10b981", "fill-opacity": 0.14, stroke: "#0f6e56", "stroke-width": 1.8, "stroke-dasharray": "5 4" });

      const ax = cx + aRe * unit;
      const ay = cy - aIm * unit;
      ctx.shape(planeLayer, "line", { x1: qx, y1: qy, x2: ax, y2: ay, stroke: "#ef4444", "stroke-width": 3 });
      moveHandle(aHandle, ax, ay);

      ctx.shape(normLayer, "rect", { x: 404, y: 34, width: 202, height: 332, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(normLayer, "text", { x: 505, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Norm Descent in ℤ[i]");
      ctx.shape(normLayer, "text", { x: 505, y: 84, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `N(z) = a² + b²`);

      const maxBar = 160;
      const bH = maxBar;
      const rH = Math.max(4, (normR / normB) * maxBar);

      ctx.shape(normLayer, "rect", { x: 444, y: 120, width: 46, height: bH, rx: 10, fill: "#38bdf8" });
      ctx.shape(normLayer, "text", { x: 467, y: 298, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `N(β)=${normB}`);

      ctx.shape(normLayer, "rect", { x: 520, y: 120 + (maxBar - rH), width: 46, height: rH, rx: 10, fill: normR === 0 ? "#10b981" : "#f59e0b" });
      ctx.shape(normLayer, "text", { x: 543, y: 298, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `N(r)=${normR}`);
      ctx.shape(normLayer, "text", { x: 505, y: 342, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--accent)" }, `✓ N(r) ≤ ½ N(β) < N(β)`);

      ctx.status(`α = (${fmtComplex(qRe, qIm)})·(${beta.label}) + (${fmtComplex(rRe, rIm)}) · N(r)=${normR}`, normR === 0 ? "good" : "");
      addReadout(ctx, [
        ["Dividend α", fmtComplex(aRe, aIm), "var(--ld-amber-ink)"],
        ["Divisor β", beta.label, "var(--ld-blue-ink)"],
        ["Nearest q", fmtComplex(qRe, qIm), "var(--ld-mint-ink)"],
        ["Remainder r", `${fmtComplex(rRe, rIm)} (N=${normR})`],
      ]);
    }

    ctrlRow(ctx, betas.map((b, idx) => ctx.btn(`β=${b.label}`, () => { bIdx = idx; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Snap Lattice", () => {
        const b = betas[bIdx];
        aRe = clamp(b.re + b.im, -5, 5);
        aIm = clamp(b.im - b.re, -4, 4);
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Reset α", () => { aRe = 3; aIm = 2; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 5.9 Gaussian Euclidean GCD
  function mountGaussianGcdEuclid(ctx) {
    const pairs = [
      { a: [5, 1], b: [3, 2] },
      { a: [7, 4], b: [4, -1] },
      { a: [6, 2], b: [2, 4] },
    ];
    let pIdx = 0;
    let step = 0;

    const svg = ctx.svg("Gaussian integer Euclidean GCD chain", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function normC(z) { return z[0] * z[0] + z[1] * z[1]; }
    function mulC(x, y) { return [x[0] * y[0] - x[1] * y[1], x[0] * y[1] + x[1] * y[0]]; }
    function subC(x, y) { return [x[0] - y[0], x[1] - y[1]]; }

    function runGaussianEuclid(a, b) {
      let curA = a.slice();
      let curB = b.slice();
      const chain = [];
      let guard = 0;
      while ((curB[0] !== 0 || curB[1] !== 0) && guard < 8) {
        const nb = normC(curB);
        const qRe = Math.round((curA[0] * curB[0] + curA[1] * curB[1]) / nb);
        const qIm = Math.round((curA[1] * curB[0] - curA[0] * curB[1]) / nb);
        const q = [qRe, qIm];
        const r = subC(curA, mulC(q, curB));
        chain.push({ a: curA, b: curB, q, r, na: normC(curA), nb, nr: normC(r) });
        curA = curB;
        curB = r;
        guard++;
      }
      return { chain, g: curA };
    }

    function render() {
      layer.replaceChildren();
      const pr = pairs[pIdx];
      const { chain, g } = runGaussianEuclid(pr.a, pr.b);
      step = clamp(step, 0, chain.length);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Gaussian Euclid: α = ${fmtComplex(pr.a[0], pr.a[1])},  β = ${fmtComplex(pr.b[0], pr.b[1])}`);

      for (let i = 0; i < Math.min(step, 4); i++) {
        const st = chain[i];
        const ry = 82 + i * 54;
        ctx.shape(layer, "rect", { x: 46, y: ry, width: 548, height: 44, rx: 12, fill: st.nr === 0 ? "var(--ld-mint)" : "var(--surface)", stroke: st.nr === 0 ? "#0f6e56" : "var(--line)", "stroke-width": st.nr === 0 ? 2.2 : 1.4 });
        ctx.shape(layer, "text", { x: 320, y: ry + 27, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: st.nr === 0 ? "var(--ld-mint-ink)" : "var(--ink)" },
          `(${fmtComplex(st.a[0], st.a[1])}) = (${fmtComplex(st.q[0], st.q[1])})·(${fmtComplex(st.b[0], st.b[1])}) + (${fmtComplex(st.r[0], st.r[1])})   [N(r)=${st.nr} < ${st.nb}]`);
      }

      const done = step >= chain.length;
      ctx.shape(layer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: done ? "var(--ld-mint-ink)" : "var(--ink)" },
        done ? `🌟 gcd = ${fmtComplex(g[0], g[1])}  (up to units ±1, ±i; N(g) = ${normC(g)})` : `Step to watch norm N(rₖ) strictly decrease toward gcd!`);

      ctx.status(done ? `🌟 Gaussian GCD = ${fmtComplex(g[0], g[1])}!` : `Step ${step}/${chain.length}: Norm strictly drops each round!`, done ? "good" : "");
      addReadout(ctx, [
        ["Pair", `${fmtComplex(pr.a[0], pr.a[1])}, ${fmtComplex(pr.b[0], pr.b[1])}`],
        ["GCD (ℤ[i])", done ? fmtComplex(g[0], g[1]) : "Stepping…", "var(--ld-mint-ink)"],
        ["N(gcd)", done ? String(normC(g)) : "…"],
      ]);
    }

    ctrlRow(ctx, pairs.map((_, i) => ctx.btn(`Pair ${i + 1}`, () => { pIdx = i; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Step Division →", () => {
        const len = runGaussianEuclid(pairs[pIdx].a, pairs[pIdx].b).chain.length;
        step = Math.min(len, step + 1);
        if (step >= len) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset steps" }),
    ]);

    render();
  }

  S.registerUnit("long_division", "u5-euclidean-modular", [
    {
      id: "euclidean-gcd-tiler",
      tier: "ug",
      icon: "🧱",
      title: "Euclidean GCD Tiler",
      prompt: "Tap the leftover strip to chop off big squares until the final square tiles the whole rectangle!",
      speech: {
        en: "Chop off the biggest square you can — the last square size is the greatest common divisor!",
        fr: "Découpe le plus grand carré possible : le dernier carré donne le PGCD !",
        zh: "不断切下最大的正方形，最后恰好铺满的小正方形边长就是最大公约数！",
        yue: "不斷切走最大嘅正方形，最後啱啱好鋪滿嘅細正方形邊長就係最大公因數！",
      },
      biggerIdea: {
        summary: "Since gcd(a, b) = gcd(b, a mod b), every square you chop off leaves behind a smaller rectangle with the exact same greatest common divisor. The final square tiles both a and b cleanly!",
        formula: "gcd(a, b) = gcd(b, r) = s·a + t·b",
        note: "Try 34 × 21 (consecutive Fibonacci numbers) to see the slowest possible Euclid tiling!",
      },
      mount: (ctx) => mountEuclideanTiler(wrapCtx(ctx)),
    },
    {
      id: "extended-euclid-bezout",
      tier: "ug",
      icon: "🪢",
      title: "Extended Euclid & Bézout",
      prompt: "Unwind Euclidean quotients backward to build integers s·a + t·b = gcd(a, b)!",
      speech: {
        en: "Track the Bézout coefficients along with each remainder until you write the GCD as a linear combination!",
        fr: "Suis les coefficients de Bézout à chaque reste pour écrire le PGCD comme combinaison linéaire !",
        zh: "在每一步带余除法中同步追踪裴蜀系数，把最大公约数写成两个数的整数线性组合！",
        yue: "每一步帶餘除法同步追蹤裴蜀係數，將最大公因數寫成兩個數嘅整數線性組合！",
      },
      biggerIdea: {
        summary: "Because every remainder rₖ = rₖ₋₂ − qₖ·rₖ₋₁, carrying the pair (sₖ, tₖ) alongside rₖ maintains the invariant sₖ·a + tₖ·b = rₖ at every row — handing us Bézout's identity at the bottom!",
        formula: "s·a + t·b = gcd(a, b)",
        note: "Watch the final column verify s·a + t·b = r on every single row!",
      },
      mount: (ctx) => mountExtendedEuclidBezout(wrapCtx(ctx)),
    },
    {
      id: "linear-diophantine-lattice",
      tier: "ug",
      icon: "🗺️",
      title: "Linear Diophantine Lattice",
      prompt: "Drag the integer point along ax + by = c to step through all lattice solutions!",
      speech: {
        en: "An integer equation ax plus by equals c hits lattice dots if and only if the GCD of a and b divides c!",
        fr: "Une équation diophantienne ax plus by égal c a des points entiers si et seulement si le PGCD divise c !",
        zh: "丢番图方程 ax 加 by 等于 c 有整数格点解，当且仅当 a 和 b 的最大公约数整除 c！",
        yue: "丟番圖方程 ax 加 by 等於 c 有整數格點解，當且僅當 a 同 b 嘅最大公因數整除 c！",
      },
      biggerIdea: {
        summary: "Once Extended Euclid gives one solution (x₀, y₀), shifting by (b/g, −a/g) cancels out a·(b/g) + b·(−a/g) = 0, generating EVERY integer lattice point on the line!",
        formula: "ax + by = c solvable in ℤ  ⇔  gcd(a, b) | c",
        note: "Compare 4x + 6y = 10 against 4x + 6y = 7 (which misses every lattice dot)!",
      },
      mount: (ctx) => mountLinearDiophantine(wrapCtx(ctx)),
    },
    {
      id: "modular-inverse-wheel",
      tier: "ug",
      icon: "🕒",
      title: "Modular Inverse Wheel",
      prompt: "Step around the clock by a until you land on 1 — that step count is 1/a mod n!",
      speech: {
        en: "Spin around the modular clock to find which multiplier brings you right back to one!",
        fr: "Tourne sur l'horloge modulaire pour trouver l'inverse qui te ramène à un !",
        zh: "在模运算时钟上绕圈，找到能乘出一的模逆元！",
        yue: "喺模運算時鐘上面兜圈，搵出可以乘出一個一嘅模逆元！",
      },
      biggerIdea: {
        summary: "You can divide by a modulo n whenever a has a multiplicative inverse a⁻¹ with a·a⁻¹ ≡ 1 (mod n). That happens if and only if gcd(a, n) = 1.",
        formula: "a · a⁻¹ ≡ 1 (mod n)  ⇔  gcd(a, n) = 1",
        note: "Switch to mod 8 or mod 12 and pick an even number to see why it can never hit 1!",
      },
      mount: (ctx) => mountModularInverseWheel(wrapCtx(ctx)),
    },
    {
      id: "chinese-remainder-grid",
      tier: "ug",
      icon: "🔲",
      title: "Chinese Remainder Grid",
      prompt: "Drag r₁ and r₂ handles to see how two modular clocks pinpoint a single number!",
      speech: {
        en: "Slide the two clock remainders to watch their row and column lock onto one unique number!",
        fr: "Déplace les deux restes pour voir la ligne et la colonne désigner un nombre unique !",
        zh: "拖动两个余数游标，看行列交点怎样唯一锁定大周期里的数字！",
        yue: "拖動兩個餘數游標，睇下行同列嘅交點點樣唯一鎖定大週期入面嘅數字！",
      },
      biggerIdea: {
        summary: "When gcd(m₁, m₂) = 1, the map x ↦ (x mod m₁, x mod m₂) is a bijection from ℤ/(m₁m₂)ℤ onto ℤ/m₁ℤ × ℤ/m₂ℤ. When they share a common factor, some cells hold multiple numbers and others hold none!",
        formula: "ℤ/(m₁m₂)ℤ  ≅  ℤ/m₁ℤ × ℤ/m₂ℤ   iff   gcd(m₁, m₂) = 1",
        note: "Try the 4 × 6 preset to spot the empty ∅ cells!",
      },
      mount: (ctx) => mountChineseRemainderGrid(wrapCtx(ctx)),
    },
    {
      id: "finite-field-poly",
      tier: "ug",
      icon: "𝔽",
      title: "Ring Division in 𝔽_p[x]",
      prompt: "Tap coefficients to edit polynomials over a finite field, then divide modulo prime p!",
      speech: {
        en: "In a finite field, every nonzero leading coefficient has a modular inverse so division works!",
        fr: "Dans un corps fini, tout coefficient dominant non nul possède un inverse !",
        zh: "在有限域里，每个非零首项系数都有逆元，因此多项式带余除法照样成立！",
        yue: "喺有限域入面，每個非零首項係數都有逆元，所以多項式帶餘除法一樣成立！",
      },
      biggerIdea: {
        summary: "Because 𝔽_p is a field when p is prime, 𝔽_p[x] is a Euclidean domain! We invert the leading coefficient of B(x) modulo p and reduce every subtraction into {0, …, p − 1}.",
        formula: "A(x) = Q(x)B(x) + R(x) in 𝔽_p[x],   deg R < deg B",
        note: "Try toggling between 𝔽₂[x], 𝔽₃[x], and 𝔽₅[x].",
      },
      mount: (ctx) => mountFiniteFieldPoly(wrapCtx(ctx)),
    },
    {
      id: "polynomial-gcd-fx",
      tier: "ug",
      icon: "🧬",
      title: "Polynomial GCD in ℝ[x]",
      prompt: "Run Euclid's remainder chain on two polynomials to extract their common factor!",
      speech: {
        en: "Just like whole numbers, dividing two polynomials over and over reveals their greatest common factor!",
        fr: "Comme pour les entiers, diviser deux polynômes en chaîne révèle leur plus grand facteur commun !",
        zh: "就像整数辗转相除一样，多项式不断取余直到余式为零，就得到最大公因式！",
        yue: "就好似整數輾轉相除一樣，多項式不斷取餘直到餘數為零，就會搵到最大公因式！",
      },
      biggerIdea: {
        summary: "Because F[x] has a Euclidean division algorithm measured by polynomial degree, the last nonzero remainder (normalized to be monic) generates the exact ideal ⟨A, B⟩ = ⟨gcd(A, B)⟩!",
        formula: "gcd(A(x), B(x)) = gcd(B(x), A(x) mod B(x))",
        note: "Watch how roots shared by A(x) and B(x) survive every step!",
      },
      mount: (ctx) => mountPolynomialGcdFx(wrapCtx(ctx)),
    },
    {
      id: "gaussian-norm-domain",
      tier: "ug",
      icon: "💠",
      title: "Gaussian Norm ℤ[i]",
      prompt: "Drag α across the complex lattice to watch nearest-lattice rounding force N(r) < N(β)!",
      speech: {
        en: "Drag alpha across the Gaussian lattice and watch the remainder always shrink inside the norm disk!",
        fr: "Déplace alpha sur le réseau de Gauss et observe que la norme du reste reste toujours plus petite !",
        zh: "在高斯整数格点上拖动 α，余数的范数永远严格小于除数的范数！",
        yue: "喺高斯整數格點上面拖動 α，餘數嘅範數永遠嚴格細過除數嘅範數！",
      },
      biggerIdea: {
        summary: "The Gaussian integers ℤ[i] = {a + bi} form a Euclidean domain under the norm N(a + bi) = a² + b². Rounding α/β to the nearest integer lattice point q guarantees N(r) ≤ ½ N(β) < N(β)!",
        formula: "α = q·β + r   with   N(r) ≤ ½ N(β) < N(β)",
        note: "Every Euclidean domain is automatically a Principal Ideal Domain and a Unique Factorization Domain.",
      },
      mount: (ctx) => mountGaussianNorm(wrapCtx(ctx)),
    },
    {
      id: "gaussian-gcd-euclid",
      tier: "ug",
      icon: "✨",
      title: "Gaussian Euclidean GCD",
      prompt: "Step through complex division in ℤ[i] and watch N(rₖ) shrink to gcd(α, β)!",
      speech: {
        en: "Because remainder norms strictly shrink in the Gaussian integers, Euclid's algorithm always terminates!",
        fr: "Puisque la norme du reste diminue strictement dans Z[i], l'algorithme d'Euclide termine toujours !",
        zh: "因为每次高斯整数除法的余数范数严格减小，欧几里得算法一定会在有限步内停止！",
        yue: "因為每次高斯整數除法嘅餘數範數都嚴格細咗，歐幾里得算法一定會停！",
      },
      biggerIdea: {
        summary: "In ℤ[i], gcd is unique up to the 4 units {1, −1, i, −i}. Dividing α by β repeatedly using nearest-lattice rounding strictly decreases N(rₖ) ∈ ℤ≥₀ until r = 0!",
        formula: "N(β) > N(r₁) > N(r₂) > … ≥ 0",
        note: "Notice how 5 + i and 3 + 2i share gcd = 1 + i (norm 2)!",
      },
      mount: (ctx) => mountGaussianGcdEuclid(wrapCtx(ctx)),
    },
  ]);
})();
