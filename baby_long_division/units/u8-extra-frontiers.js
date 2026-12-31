/* Unit 8 · Frontier Case Studies & Challenge Labs (Extra Material, 8 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.LongDivShared;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panelBox, makeClickable, fmtComplex } = H;

  // 8.1 Case Study: CPU SRT Radix-4 Division PD-Plot & 1994 Pentium FDIV Bug
  function mountSrtRadix4(ctx) {
    let dFrac = 0.65; // normalized divisor D in [0.5, 1.0]
    let pVal = 0.85;  // partial remainder P in [-2.0, 2.0]
    let buggyMode = false;

    const svg = ctx.svg("CPU SRT Radix-4 PD plot and Pentium FDIV bug explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 90, x1 = 566, y0 = 60, y1 = 336;
    const toX = (d) => x0 + ((d - 0.5) / 0.5) * (x1 - x0);
    const toY = (p) => (y0 + y1) / 2 - (p / 2.2) * ((y1 - y0) / 2);

    const pdHandle = ctx.handle(handleLayer, toX(dFrac), toY(pVal), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "PD",
      pulse: true,
      attrs: { "aria-label": "Drag (D, P) in SRT PD plot" },
      onDrag: {
        onMove: (px, py) => {
          dFrac = clamp(0.5 + ((px - x0) / (x1 - x0)) * 0.5, 0.5, 1.0);
          pVal = clamp((((y0 + y1) / 2 - py) / ((y1 - y0) / 2)) * 2.0, -2.0, 2.0);
          ctx.sfx.pop();
          render();
        },
      },
    });

    function selectQ(d, p, buggy) {
      const ratio = p / d;
      // Redundant digit set {-2,-1,0,1,2}: valid whenever |P_{k+1}| = |4P - qD| <= (8/3)D -> |p/d - q/4| <= 2/3 ... scaled P_4x:
      // Standard P = 4 * P_k: |4P_k - qD| <= (2/3)D * 4 => |P/D - q| <= 2/3
      // Here pVal represents 4*P_k in [-2.0, 2.0] * D
      if (buggy && d >= 0.68 && d <= 0.78 && Math.abs(p - 1.35) < 0.28) {
        return { q: 0, bugHit: true }; // Classic missing lookup cell returned 0 instead of +2!
      }
      if (ratio >= 1.45) return { q: 2, bugHit: false };
      if (ratio >= 0.45) return { q: 1, bugHit: false };
      if (ratio > -0.45) return { q: 0, bugHit: false };
      if (ratio > -1.45) return { q: -1, bugHit: false };
      return { q: -2, bugHit: false };
    }

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 48, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `SRT Radix-4 PD-Plot:  q ∈ {−2, −1, 0, +1, +2}  (Drag PD point!)`);

      // Shaded bands P = m*D
      const bands = [
        { q: 2, lo: 1.45, hi: 2.66, col: "#bbf7d0" },
        { q: 1, lo: 0.45, hi: 1.55, col: "#bae6fd" },
        { q: 0, lo: -0.55, hi: 0.55, col: "#fef3c7" },
        { q: -1, lo: -1.55, hi: -0.45, col: "#ddd6fe" },
        { q: -2, lo: -2.66, hi: -1.45, col: "#fecdd3" },
      ];
      bands.forEach((b) => {
        const yA = clamp(toY(b.hi * 0.5), y0, y1);
        const yB = clamp(toY(b.hi * 1.0), y0, y1);
        const yC = clamp(toY(b.lo * 1.0), y0, y1);
        const yD = clamp(toY(b.lo * 0.5), y0, y1);
        ctx.shape(layer, "polygon", { points: `${x0},${yA} ${x1},${yB} ${x1},${yC} ${x0},${yD}`, fill: b.col, opacity: 0.68, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(layer, "text", { x: x1 - 24, y: (yB + yC) / 2 + 4, "text-anchor": "end", "font-size": 12, "font-weight": 900, fill: "#0f172a" }, `q=${b.q >= 0 ? "+" : ""}${b.q}`);
      });

      if (buggyMode) {
        const bx0 = toX(0.68), bx1 = toX(0.78), by0 = toY(1.63), by1 = toY(1.07);
        ctx.shape(layer, "rect", { x: bx0, y: by0, width: bx1 - bx0, height: by1 - by0, fill: "#ef4444", opacity: 0.55, stroke: "#991b1b", "stroke-width": 2, "stroke-dasharray": "4 2" });
        ctx.shape(layer, "text", { x: (bx0 + bx1) / 2, y: (by0 + by1) / 2 + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 900, fill: "#ffffff" }, "BUG");
      }

      const sel = selectQ(dFrac, pVal, buggyMode);
      const nextP = pVal - sel.q * dFrac;
      const valid = Math.abs(nextP) <= (2 / 3) * dFrac + 0.02;

      moveHandle(pdHandle, toX(dFrac), toY(pVal), sel.bugHit ? "#dc2626" : "#0f6e56");

      ctx.shape(layer, "text", { x: 320, y: 360, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: sel.bugHit ? "var(--ld-red-ink)" : "var(--ld-mint-ink)" },
        sel.bugHit ? `💥 PENTIUM FDIV BUG! Missing table cell gave q=0 instead of +2!` : `Selected q = ${sel.q >= 0 ? "+" : ""}${sel.q}  ⇒  Next P = ${nextP.toFixed(3)} ${valid ? "✓ in bound" : ""}`);

      ctx.status(sel.bugHit ? "💥 Buggy PD cell! Wrong q=0 corrupts floating-point mantissa." : `SRT selects redundant digit q=${sel.q}, keeping |P_next| ≤ ⅔D`, sel.bugHit ? "warn" : "good");
      addReadout(ctx, [
        ["Divisor D", dFrac.toFixed(3)],
        ["Remainder 4P", pVal.toFixed(3)],
        ["Digit q", `${sel.q}`, sel.bugHit ? "var(--ld-red-ink)" : "var(--ld-mint-ink)"],
        ["Next Rem", nextP.toFixed(3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle FDIV Bug", () => {
        buggyMode = !buggyMode;
        if (buggyMode) { dFrac = 0.73; pVal = 1.35; ctx.sfx.boing(); }
        else ctx.sfx.win();
        render();
      }, { className: "ld-btn-amber" }),
      ctx.btn("Center (0.7, 0.9)", () => { dFrac = 0.7; pVal = 0.9; ctx.sfx.pop(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.2 Case Study: CRC-8 Polynomial LFSR Remainder Hardware
  function mountCrcHardware(ctx) {
    // G(x) = x^4 + x + 1 (CRC-4, clean visual 4-bit shift register: 10011)
    let msgBits = [1, 0, 1, 1, 0, 1, 0, 0];
    let flipIdx = -1; // optional channel noise bit

    const svg = ctx.svg("CRC polynomial LFSR remainder checker", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function computeCrc4(bits) {
      // Polynomial division mod 2 by x^4 + x + 1 (poly = 0b10011)
      let reg = 0;
      const padded = [...bits, 0, 0, 0, 0];
      for (const b of padded) {
        const msb = (reg >> 3) & 1;
        reg = ((reg << 1) | b) & 0xf;
        if (msb) reg ^= 0x3; // x + 1
      }
      return reg;
    }

    function checkCodeword(bitsWithCrc) {
      let reg = 0;
      for (const b of bitsWithCrc) {
        const msb = (reg >> 3) & 1;
        reg = ((reg << 1) | b) & 0xf;
        if (msb) reg ^= 0x3;
      }
      return reg;
    }

    function render() {
      layer.replaceChildren();
      const crc = computeCrc4(msgBits);
      const crcBits = [(crc >> 3) & 1, (crc >> 2) & 1, (crc >> 1) & 1, crc & 1];
      const transmitted = [...msgBits, ...crcBits];
      const received = transmitted.slice();
      if (flipIdx >= 0 && flipIdx < received.length) received[flipIdx] ^= 1;
      const rxRem = checkCodeword(received);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, "CRC Polynomial Remainder in 𝔽₂[x]:  G(x) = x⁴ + x + 1");

      // Sender bits (tap to toggle)
      ctx.shape(layer, "text", { x: 48, y: 88, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, "1. Tap message bits M(x) + 4-bit CRC remainder:");
      transmitted.forEach((b, i) => {
        const isCrc = i >= 8;
        const bx = 48 + i * 44;
        const g = ctx.shape(layer, "g", { class: !isCrc ? "ld-clickable" : "" });
        ctx.shape(g, "rect", { x: bx, y: 102, width: 38, height: 48, rx: 9, fill: isCrc ? "var(--ld-amber)" : "var(--ld-sky)", stroke: isCrc ? "#d97706" : "#0284c7", "stroke-width": 1.8 });
        ctx.shape(g, "text", { x: bx + 19, y: 133, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--ink)" }, String(b));
        if (!isCrc) {
          makeClickable(g, `Toggle message bit ${i + 1}`, () => { msgBits[i] ^= 1; ctx.sfx.pop(); render(); });
        }
      });

      // Receiver channel (tap any bit to flip noise)
      ctx.shape(layer, "text", { x: 48, y: 186, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, "2. Tap any received bit to flip channel noise:");
      received.forEach((b, i) => {
        const isFlipped = i === flipIdx;
        const bx = 48 + i * 44;
        const g = ctx.shape(layer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", { x: bx, y: 200, width: 38, height: 48, rx: 9, fill: isFlipped ? "var(--ld-coral)" : "var(--surface)", stroke: isFlipped ? "#dc2626" : "var(--line)", "stroke-width": isFlipped ? 2.4 : 1.5 });
        ctx.shape(g, "text", { x: bx + 19, y: 231, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: isFlipped ? "var(--ld-red-ink)" : "var(--ink)" }, String(b));
        makeClickable(g, `Flip received bit ${i + 1}`, () => { flipIdx = flipIdx === i ? -1 : i; if (flipIdx >= 0) ctx.sfx.boing(); else ctx.sfx.win(); render(); });
      });

      ctx.shape(layer, "rect", { x: 48, y: 274, width: 544, height: 74, rx: 14, fill: rxRem === 0 ? "var(--ld-mint)" : "var(--ld-coral)", stroke: rxRem === 0 ? "#0f6e56" : "#dc2626", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 320, y: 306, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: rxRem === 0 ? "var(--ld-mint-ink)" : "var(--ld-red-ink)" },
        rxRem === 0 ? `✓ Receiver Remainder = 0000  (Packet Clean!)` : `⚠ Receiver Remainder = ${rxRem.toString(2).padStart(4, "0")} ≠ 0  (CORRUPTION CAUGHT!)`);
      ctx.shape(layer, "text", { x: 320, y: 330, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" },
        `Sender appended CRC = ${crcBits.join("")} so T(x) ≡ 0 (mod x⁴+x+1)`);

      ctx.status(rxRem === 0 ? "🌟 T(x) mod G(x) = 0 — no transmission errors!" : `⚠ Nonzero remainder ${rxRem.toString(2).padStart(4, "0")} caught bit flip at pos ${flipIdx}!`, rxRem === 0 ? "good" : "warn");
      addReadout(ctx, [
        ["CRC-4 Tag", crcBits.join("")],
        ["Noise Bit", flipIdx >= 0 ? `bit ${flipIdx}` : "None"],
        ["Rx Rem", rxRem.toString(2).padStart(4, "0"), rxRem === 0 ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flip Bit 4", () => { flipIdx = flipIdx === 4 ? -1 : 4; ctx.sfx.boing(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Clear Noise", () => { flipIdx = -1; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.3 Frontier: Midy's Theorem Repeating-Decimal Symmetry
  function mountMidyTheorem(ctx) {
    const cases = [
      { p: 7, left: "142", right: "857" },
      { p: 13, left: "076", right: "923" },
      { p: 17, left: "05882352", right: "94117647" },
      { p: 19, left: "052631578", right: "947368421" },
      { p: 11, left: "0", right: "9" },
    ];
    let cIdx = 0;
    let folded = false;

    const svg = ctx.svg("Midy's theorem repeating decimal half symmetry", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const cs = cases[cIdx];
      const k = cs.left.length;
      const nines = "9".repeat(k);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `1 / ${cs.p} = 0.(${cs.left}${cs.right})̅   (Even period 2k = ${2 * k})`);

      // Left half & Right half digit boxes
      const dw = Math.min(48, Math.floor(480 / k));
      const startX = 320 - (k * dw) / 2;
      for (let i = 0; i < k; i++) {
        const bx = startX + i * dw;
        ctx.shape(layer, "rect", { x: bx + 2, y: 88, width: dw - 4, height: 50, rx: 9, fill: "var(--ld-sky)", stroke: "#0284c7", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: bx + dw / 2, y: 120, "text-anchor": "middle", "font-size": dw >= 38 ? 22 : 16, "font-weight": 900, fill: "var(--ld-sky-ink)" }, cs.left[i]);

        ctx.shape(layer, "rect", { x: bx + 2, y: 154, width: dw - 4, height: 50, rx: 9, fill: "var(--ld-amber)", stroke: "#d97706", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: bx + dw / 2, y: 186, "text-anchor": "middle", "font-size": dw >= 38 ? 22 : 16, "font-weight": 900, fill: "var(--ld-amber-ink)" }, cs.right[i]);

        if (folded) {
          ctx.shape(layer, "rect", { x: bx + 2, y: 226, width: dw - 4, height: 50, rx: 9, fill: "var(--ld-mint)", stroke: "#0f6e56", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: bx + dw / 2, y: 258, "text-anchor": "middle", "font-size": dw >= 38 ? 22 : 16, "font-weight": 900, fill: "var(--ld-mint-ink)" }, "9");
        }
      }

      ctx.shape(layer, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: folded ? "var(--ld-mint-ink)" : "var(--ink)" },
        folded ? `🌟 ${cs.left} + ${cs.right} = ${nines}  (Every column sums to 9!)` : `Tap "Fold & Add Halves" to sum ${cs.left} + ${cs.right}!`);
      ctx.shape(layer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" },
        `Because 10^${k} ≡ −1 (mod ${cs.p}), the remainder at the halfway mark is always ${cs.p - 1}!`);

      ctx.status(folded ? `🌟 Midy's Theorem: ${cs.left} + ${cs.right} = ${nines}!` : `1/${cs.p} has period ${2 * k} — fold it in half!`, folded ? "good" : "");
      addReadout(ctx, [
        ["Fraction", `1 / ${cs.p} (period ${2 * k})`],
        ["Half A", cs.left, "var(--ld-sky-ink)"],
        ["Half B", cs.right, "var(--ld-amber-ink)"],
        ["A + B", folded ? nines : "Tap Fold", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, cases.map((c, i) => ctx.btn(`1/${c.p}`, () => { cIdx = i; folded = false; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Fold & Add Halves", () => { folded = true; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.4 Frontier: Eisenstein Integer Hexagonal Lattice Division Z[ω]
  function mountEisensteinHex(ctx) {
    // omega = -1/2 + i*sqrt(3)/2; N(a + b*omega) = a^2 - ab + b^2
    let beta = { a: 2, b: 1 }; // N(beta) = 4 - 2 + 1 = 3
    let a = 3;
    let b = 2;

    const svg = ctx.svg("Eisenstein integer hexagonal lattice Z[omega]", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 220, cy = 200, unit = 32;
    const sq3_2 = Math.sqrt(3) / 2;
    const toSvg = (u, v) => [cx + (u - 0.5 * v) * unit, cy - (v * sq3_2) * unit];

    const aHandle = ctx.handle(handleLayer, cx, cy, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag Eisenstein integer alpha" },
      onDrag: {
        onMove: (px, py) => {
          const vEst = clamp(Math.round((cy - py) / (unit * sq3_2)), -4, 4);
          const uEst = clamp(Math.round((px - cx) / unit + 0.5 * vEst), -4, 4);
          if (uEst !== a || vEst !== b) { a = uEst; b = vEst; ctx.sfx.pop(); render(); }
        },
      },
    });

    function normE(u, v) { return u * u - u * v + v * v; }

    function render() {
      layer.replaceChildren();
      const nb = normE(beta.a, beta.b);

      // Find nearest lattice multiple q*beta in Z[omega]
      let bestQ = { u: 0, v: 0 };
      let bestR = { u: a, v: b };
      let bestNR = Infinity;
      for (let qu = -4; qu <= 4; qu++) {
        for (let qv = -4; qv <= 4; qv++) {
          // (qu + qv*w)(ba + bb*w) with w^2 = -1 - w:
          // = (qu*ba - qv*bb) + (qu*bb + qv*ba - qv*bb)*w
          const mu = qu * beta.a - qv * beta.b;
          const mv = qu * beta.b + qv * beta.a - qv * beta.b;
          const ru = a - mu;
          const rv = b - mv;
          const nr = normE(ru, rv);
          if (nr < bestNR) {
            bestNR = nr;
            bestQ = { u: qu, v: qv };
            bestR = { u: ru, v: rv };
          }
        }
      }

      panelBox(ctx, layer, 26, 26, 384, 348, { fill: "var(--ld-svg-panel)" });
      panelBox(ctx, layer, 422, 26, 192, 348, { fill: "var(--ld-svg-panel)" });

      // Hex grid dots
      for (let u = -4; u <= 4; u++) {
        for (let v = -4; v <= 4; v++) {
          const [px, py] = toSvg(u, v);
          if (px > 42 && px < 394 && py > 42 && py < 358) {
            ctx.shape(layer, "circle", { cx: px, cy: py, r: 2.2, fill: "var(--muted)", opacity: 0.45 });
          }
        }
      }

      // Multiples of beta
      for (let qu = -3; qu <= 3; qu++) {
        for (let qv = -3; qv <= 3; qv++) {
          const mu = qu * beta.a - qv * beta.b;
          const mv = qu * beta.b + qv * beta.a - qv * beta.b;
          const [px, py] = toSvg(mu, mv);
          if (px > 46 && px < 390 && py > 46 && py < 354) {
            ctx.shape(layer, "circle", { cx: px, cy: py, r: 6.5, fill: qu === bestQ.u && qv === bestQ.v ? "#10b981" : "#38bdf8", stroke: "#0f172a", "stroke-width": 1.3 });
          }
        }
      }

      const qmu = bestQ.u * beta.a - bestQ.v * beta.b;
      const qmv = bestQ.u * beta.b + bestQ.v * beta.a - bestQ.v * beta.b;
      const [qx, qy] = toSvg(qmu, qmv);
      const [ax, ay] = toSvg(a, b);
      ctx.shape(layer, "circle", { cx: qx, cy: qy, r: Math.sqrt(nb / 3) * unit, fill: "#10b981", "fill-opacity": 0.16, stroke: "#0f6e56", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "line", { x1: qx, y1: qy, x2: ax, y2: ay, stroke: "#ef4444", "stroke-width": 2.8 });
      moveHandle(aHandle, ax, ay);

      ctx.shape(layer, "text", { x: 518, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Eisenstein ℤ[ω]");
      ctx.shape(layer, "text", { x: 518, y: 82, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, "N(a+bω) = a²−ab+b²");
      ctx.shape(layer, "text", { x: 518, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ld-blue-ink)" }, `N(β) = ${nb}`);
      ctx.shape(layer, "text", { x: 518, y: 180, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: bestNR === 0 ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" }, `N(r) = ${bestNR}`);
      ctx.shape(layer, "text", { x: 518, y: 230, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--accent)" }, `✓ N(r) ≤ ⅓ N(β)`);
      ctx.shape(layer, "text", { x: 518, y: 270, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, "Hex packing beats ℤ[i] ½!");

      ctx.status(`α=${a}+${b}ω → N(r)=${bestNR} ≤ ⅓·${nb} (6-fold hex Voronoi!)`, bestNR === 0 ? "good" : "");
      addReadout(ctx, [
        ["α in ℤ[ω]", `${a} + ${b}ω`],
        ["β in ℤ[ω]", `${beta.a} + ${beta.b}ω (N=${nb})`],
        ["Remainder r", `${bestR.u} + ${bestR.v}ω (N=${bestNR})`, "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("β = 2+ω (N=3)", () => { beta = { a: 2, b: 1 }; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("β = 3+ω (N=7)", () => { beta = { a: 3, b: 1 }; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("β = 2+2ω (N=4)", () => { beta = { a: 2, b: 2 }; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);

    render();
  }

  // 8.5 Challenge Lab: Break a Non-Euclidean Ring! (Z[sqrt(-5)])
  function mountBreakNonEuclidean(ctx) {
    // Lattice Z[sqrt(-5)]: a + b*sqrt(-5), N(a + b*sqrt(-5)) = a^2 + 5b^2
    // Set beta = 2 (N(beta) = 4). Any multiple 2*q = 2u + 2v*sqrt(-5).
    // At alpha = 1 + sqrt(-5), nearest 2*q has distance: min |1 - 2u|^2 + 5|1 - 2v|^2 = 1 + 5 = 6 > 4 = N(2)!
    let a = 1;
    let b = 1; // 1 + sqrt(-5) is right inside the hole!
    const beta = 2; // N(beta) = 4

    const svg = ctx.svg("Challenge lab break non-Euclidean ring Z[sqrt(-5)]", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 212, cy = 200, ux = 44, uy = 92; // scale sqrt(5) ~ 2.236 vertically

    const aHandle = ctx.handle(handleLayer, cx + a * ux, cy - b * uy, {
      color: "#dc2626",
      r: 13,
      hitR: 24,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag alpha inside Z[sqrt(-5)]" },
      onDrag: {
        onMove: (px, py) => {
          const na = clamp(Math.round((px - cx) / ux), -3, 3);
          const nb = clamp(Math.round((cy - py) / uy), -1, 1);
          if (na !== a || nb !== b) { a = na; b = nb; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const normB = beta * beta; // 4
      let bestMinN = Infinity;
      let bestQ = { u: 0, v: 0 };
      let bestR = { u: a, v: b };
      for (let u = -2; u <= 2; u++) {
        for (let v = -1; v <= 1; v++) {
          const ru = a - 2 * u;
          const rv = b - 2 * v;
          const nr = ru * ru + 5 * rv * rv;
          if (nr < bestMinN) { bestMinN = nr; bestQ = { u, v }; bestR = { u: ru, v: rv }; }
        }
      }
      const broken = bestMinN >= normB;

      panelBox(ctx, layer, 26, 26, 366, 348, { fill: "var(--ld-svg-panel)" });
      panelBox(ctx, layer, 404, 26, 210, 348, { fill: "var(--ld-svg-panel)" });

      // Multiples of beta = 2 with disk of radius sqrt(N(beta)) = 2
      for (let u = -1; u <= 1; u++) {
        for (let v = -1; v <= 1; v++) {
          const lx = cx + 2 * u * ux;
          const ly = cy - 2 * v * uy;
          if (ly > 50 && ly < 350) {
            ctx.shape(layer, "circle", { cx: lx, cy: ly, r: 2 * ux, fill: "#10b981", "fill-opacity": 0.14, stroke: "#0f6e56", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
            ctx.shape(layer, "circle", { cx: lx, cy: ly, r: 6, fill: "#0284c7" });
          }
        }
      }

      const [qx, qy] = [cx + 2 * bestQ.u * ux, cy - 2 * bestQ.v * uy];
      const [ax, ay] = [cx + a * ux, cy - b * uy];
      ctx.shape(layer, "line", { x1: qx, y1: qy, x2: ax, y2: ay, stroke: broken ? "#dc2626" : "#0f6e56", "stroke-width": 3 });
      moveHandle(aHandle, ax, ay, broken ? "#dc2626" : "#0f6e56");

      ctx.shape(layer, "text", { x: 509, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Ring: ℤ[√−5]");
      ctx.shape(layer, "text", { x: 509, y: 84, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "N(a+b√−5) = a² + 5b²");
      ctx.shape(layer, "text", { x: 509, y: 136, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ld-blue-ink)" }, `N(β = 2) = ${normB}`);
      ctx.shape(layer, "text", { x: 509, y: 178, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: broken ? "var(--ld-red-ink)" : "var(--ld-mint-ink)" }, `min N(r) = ${bestMinN}`);
      ctx.shape(layer, "text", { x: 509, y: 232, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: broken ? "var(--ld-red-ink)" : "var(--ld-mint-ink)" },
        broken ? "💥 HOLE FOUND!" : "Inside green disk ✓");
      ctx.shape(layer, "text", { x: 509, y: 266, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)" },
        broken ? `NO q gives N(α−2q) < 4!` : "Drag α to (1, ±1)!");

      ctx.status(broken ? `💥 Ring broken! At α=${a}${b >= 0 ? "+" : ""}${b}√−5, min N(r)=${bestMinN} ≥ N(2)=4!` : `α is covered here — drag α into the empty white hole at (1, ±1)!`, broken ? "good" : "");
      addReadout(ctx, [
        ["α", `${a} + ${b}√−5`],
        ["min N(α−2q)", `${bestMinN}`, broken ? "var(--ld-red-ink)" : "var(--ld-mint-ink)"],
        ["N(β = 2)", `${normB}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Jump to Hole (1+√−5)", () => { a = 1; b = 1; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Covered (2+0√−5)", () => { a = 2; b = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
    ]);

    render();
  }

  // 8.6 Case Study: IBAN Mod-97 Check Digits
  function mountIbanMod97(ctx) {
    let digits = [3, 4, 2, 1, 9, 8];
    let swapBug = false;

    const svg = ctx.svg("IBAN mod-97 check digit remainder calculator", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const active = digits.slice();
      if (swapBug) [active[2], active[3]] = [active[3], active[2]];

      const baseNum = Number(digits.join("")) * 100;
      const checkDigits = 98 - (baseNum % 97);
      const checkStr = String(checkDigits).padStart(2, "0");

      const txNum = Number(active.join("") + checkStr);
      const modRes = txNum % 97;
      const valid = modRes === 1;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, "IBAN Mod-97 Division Check (ISO 7064) · Tap digits to edit!");

      active.forEach((d, i) => {
        const bx = 54 + i * 64;
        const g = ctx.shape(layer, "g", { class: "ld-clickable" });
        const swapped = swapBug && (i === 2 || i === 3);
        ctx.shape(g, "rect", { x: bx, y: 84, width: 54, height: 68, rx: 12, fill: swapped ? "var(--ld-coral)" : "var(--surface)", stroke: swapped ? "#dc2626" : "#0284c7", "stroke-width": 2 });
        ctx.shape(g, "text", { x: bx + 27, y: 128, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "var(--ink)" }, String(d));
        makeClickable(g, `Increment IBAN digit ${i + 1}`, () => { digits[i] = (digits[i] + 1) % 10; ctx.sfx.pop(); render(); });
      });

      // Check digits box
      ctx.shape(layer, "rect", { x: 454, y: 84, width: 128, height: 68, rx: 12, fill: "var(--ld-amber)", stroke: "#d97706", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 518, y: 106, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ld-amber-ink)" }, "Check (98−r)");
      ctx.shape(layer, "text", { x: 518, y: 136, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ld-amber-ink)" }, checkStr);

      ctx.shape(layer, "rect", { x: 54, y: 184, width: 528, height: 156, rx: 16, fill: valid ? "var(--ld-mint)" : "var(--ld-coral)", stroke: valid ? "#0f6e56" : "#dc2626", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: 318, y: 226, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--ink)" }, `${active.join("")}${checkStr}  mod 97  =  ${modRes}`);
      ctx.shape(layer, "text", { x: 318, y: 266, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: valid ? "var(--ld-mint-ink)" : "var(--ld-red-ink)" },
        valid ? "✓ Remainder = 1 → Account Valid!" : `⚠ Remainder ${modRes} ≠ 1 → Swap Typo Caught!`);
      ctx.shape(layer, "text", { x: 318, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" },
        "97 is prime & 10 ≢ 1 (mod 97) ⇒ swapping adjacent digits changes mod 97!");

      ctx.status(valid ? `🌟 Valid IBAN: remainder ≡ 1 (mod 97)!` : `⚠ Typo caught! Mod 97 gave ${modRes} instead of 1.`, valid ? "good" : "warn");
      addReadout(ctx, [
        ["Check Tag", checkStr],
        ["Full Number", `${active.join("")}${checkStr}`],
        ["Mod 97", `${modRes} (${valid ? "Valid" : "Error!"})`, valid ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Inject Swap Typo", () => { swapBug = !swapBug; if (swapBug) ctx.sfx.boing(); else ctx.sfx.win(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Clear Typo", () => { swapBug = false; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.7 Historical Lab: Renaissance Galley Division
  function mountGalleyDivision(ctx) {
    // 652 ÷ 4 via 15th-century scratch/galley method:
    // Step 0: 652 / 4
    // Step 1: 6÷4=1, scratch 6, write 2 above 6 -> 252
    // Step 2: 25÷4=6, scratch 2,5, write 1 above 5 -> 12
    // Step 3: 12÷4=3, scratch 1,2, write 0 above 2 -> Q=163, R=0
    let step = 0;

    const svg = ctx.svg("Renaissance galley scratch division", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, "15th-Century Galley Method:  652 ÷ 4  (Scratch Remainders Upward!)");

      const cols = [220, 290, 360];
      const orig = ["6", "5", "2"];

      // Top scratch remainders
      if (step >= 1) ctx.shape(layer, "text", { x: cols[0], y: 140, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: step >= 2 ? "var(--muted)" : "var(--ld-amber-ink)" }, "2");
      if (step >= 2) ctx.shape(layer, "text", { x: cols[1], y: 140, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: step >= 3 ? "var(--muted)" : "var(--ld-amber-ink)" }, "1");
      if (step >= 3) ctx.shape(layer, "text", { x: cols[2], y: 140, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ld-mint-ink)" }, "0");

      // Dividend digits
      orig.forEach((d, i) => {
        const scratched = step > i;
        ctx.shape(layer, "text", { x: cols[i], y: 200, "text-anchor": "middle", "font-size": 30, "font-weight": 900, fill: scratched ? "var(--muted)" : "var(--ink)" }, d);
        if (scratched) {
          ctx.shape(layer, "line", { x1: cols[i] - 14, y1: 206, x2: cols[i] + 14, y2: 174, stroke: "#dc2626", "stroke-width": 2.6 });
        }
      });

      // Divisor below & Quotient on right of galley prow
      ctx.shape(layer, "text", { x: cols[Math.min(2, step)], y: 254, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "var(--ld-blue-ink)" }, "4");
      ctx.shape(layer, "line", { x1: 420, y1: 118, x2: 420, y2: 264, stroke: "var(--ink)", "stroke-width": 2.4 });
      const qShown = ["1", "6", "3"].slice(0, step).join("");
      ctx.shape(layer, "text", { x: 446, y: 202, "font-size": 30, "font-weight": 900, fill: "var(--ld-mint-ink)" }, qShown || "?");

      const notes = [
        "Scribes wrote remainders ABOVE and scratched used digits out!",
        "6 ÷ 4 = 1 (scratch 6, write 2 above).",
        "25 ÷ 4 = 6 (scratch 2 and 5, write 1 above).",
        "🌟 12 ÷ 4 = 3 (scratch 1, 2, write 0 above) → Quotient 163!",
      ];
      ctx.shape(layer, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: step >= 3 ? "var(--ld-mint-ink)" : "var(--ink)" }, notes[step]);

      ctx.status(step >= 3 ? "🌟 Galley complete: 652 ÷ 4 = 163 R 0!" : `Step ${step}/3 of historical scratch division`, step >= 3 ? "good" : "");
      addReadout(ctx, [
        ["Problem", "652 ÷ 4"],
        ["Quotient", qShown || "…", "var(--ld-mint-ink)"],
        ["Step", `${step} / 3`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Next Galley Step →", () => { step = Math.min(3, step + 1); if (step === 3) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 8.8 Challenge Lab: Euclid Division vs Binary Stein GCD
  function mountEuclidVsStein(ctx) {
    const pairs = [
      { a: 89, b: 55 },
      { a: 144, b: 89 },
      { a: 96, b: 64 },
      { a: 108, b: 42 },
    ];
    let pIdx = 0;

    const svg = ctx.svg("Euclid division vs Binary Stein shift GCD", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function runEuclid(a, b) {
      const steps = [];
      let x = a, y = b;
      while (y > 0) {
        steps.push(`${x} mod ${y} = ${x % y}`);
        [x, y] = [y, x % y];
      }
      return { g: x, steps };
    }

    function runStein(a, b) {
      const steps = [];
      let u = a, v = b, k = 0;
      while ((u & 1) === 0 && (v & 1) === 0) { u >>= 1; v >>= 1; k++; steps.push(`Both even → >>1 (${u},${v})`); }
      while (u !== v && steps.length < 18) {
        if ((u & 1) === 0) { u >>= 1; steps.push(`u even → u>>1 = ${u}`); }
        else if ((v & 1) === 0) { v >>= 1; steps.push(`v even → v>>1 = ${v}`); }
        else if (u > v) { u = (u - v) >> 1; steps.push(`(u−v)/2 → ${u}`); }
        else { v = (v - u) >> 1; steps.push(`(v−u)/2 → ${v}`); }
      }
      return { g: u << k, steps };
    }

    function render() {
      layer.replaceChildren();
      const { a, b } = pairs[pIdx];
      const eRes = runEuclid(a, b);
      const sRes = runStein(a, b);

      panelBox(ctx, layer, 26, 26, 286, 348, { fill: "var(--ld-svg-panel)" });
      panelBox(ctx, layer, 328, 26, 286, 348, { fill: "var(--ld-svg-panel)" });

      ctx.shape(layer, "text", { x: 169, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ld-blue-ink)" }, `Euclid (mod div): ${eRes.steps.length} steps`);
      eRes.steps.slice(0, 10).forEach((s, i) => {
        ctx.shape(layer, "text", { x: 46, y: 84 + i * 26, "font-size": 12.5, "font-weight": 700, fill: "var(--ink)" }, `${i + 1}. ${s}`);
      });

      ctx.shape(layer, "text", { x: 471, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ld-mint-ink)" }, `Binary Stein (shifts): ${sRes.steps.length} steps`);
      sRes.steps.slice(0, 10).forEach((s, i) => {
        ctx.shape(layer, "text", { x: 348, y: 84 + i * 26, "font-size": 12, "font-weight": 700, fill: "var(--ink)" }, `${i + 1}. ${s}`);
      });

      ctx.status(`gcd(${a},${b})=${eRes.g}: Euclid ${eRes.steps.length} div steps vs Stein ${sRes.steps.length} shift steps`, "good");
      addReadout(ctx, [
        ["Pair", `(${a}, ${b})`],
        ["Euclid", `${eRes.steps.length} div steps`],
        ["Stein", `${sRes.steps.length} shift ops (0 div!)`, "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, pairs.map((p, i) => ctx.btn(`(${p.a},${p.b})`, () => { pIdx = i; ctx.sfx.pop(); render(); }, { className: i < 2 ? "ld-btn-amber" : "ld-btn-mint" })));

    render();
  }

  S.registerUnit("long_division", "u8-extra-frontiers", [
    {
      id: "srt-radix4-divider",
      tier: "ms",
      isExtra: true,
      icon: "🖥️",
      title: "CPU SRT Radix-4 PD-Plot",
      prompt: "Drag (D, P) in the SRT quotient-digit bands and toggle the 1994 Pentium FDIV bug cell!",
      speech: {
        en: "High-speed CPUs pick redundant quotient digits from a PD lookup table — unless a missing table entry breaks division!",
        fr: "Les processeurs choisissent des chiffres redondants dans une table PD, sauf si une cellule manquante provoque un bogue !",
        zh: "现代处理器使用 SRT 基 4 查表法同时输出两位商，表里哪怕漏填几个格子都会酿成奔腾浮点除法漏洞！",
        yue: "現代處理器用 SRT 基 4 查表法加速除法，表入面少咗幾格都會變成著名嘅 Pentium FDIV 漏洞！",
      },
      biggerIdea: {
        summary: "SRT division uses a redundant digit set {−2, −1, 0, +1, +2} so the quotient digit can be guessed from just a few top bits of P and D. In 1994, 5 missing entries in Intel's PLA table caused the Pentium FDIV recall!",
        formula: "Pₖ₊₁ = 4·Pₖ − qₖ₊₁·D,   |Pₖ₊₁| ≤ ⅔·D",
        note: "Click Toggle FDIV Bug to jump straight into the infamous missing PLA cell!",
      },
      mount: (ctx) => mountSrtRadix4(wrapCtx(ctx)),
    },
    {
      id: "crc-polynomial-hardware",
      tier: "hs",
      isExtra: true,
      icon: "📶",
      title: "CRC Polynomial LFSR Check",
      prompt: "Shift bits through an XOR remainder circuit and flip a channel bit to trigger an alert!",
      speech: {
        en: "Every Wi-Fi and Ethernet packet carries a polynomial remainder mod G of x so any flipped bit shows up instantly!",
        fr: "Chaque paquet réseau transporte un reste polynomial modulo G de x pour détecter instantanément toute erreur !",
        zh: "每一帧 Wi-Fi 和以太网数据包末尾都附带多项式除法余数，只要线路翻转了一位就会立刻触发校验报警！",
        yue: "每個 Wi-Fi 同以太網封包尾都帶有循環冗餘除數餘數，只要線路錯咗一個位就會即刻被發現！",
      },
      biggerIdea: {
        summary: "A Cyclic Redundancy Check treats a bitstring as a polynomial in 𝔽₂[x], appends its remainder modulo G(x), and checks at the receiver whether the remainder is zero!",
        formula: "T(x) = M(x)·x^r + (M(x)·x^r mod G(x)) ≡ 0 (mod G(x))",
        note: "Toggle message bits on top, then flip any received bit below!",
      },
      mount: (ctx) => mountCrcHardware(wrapCtx(ctx)),
    },
    {
      id: "midy-theorem-symmetry",
      tier: "hs",
      isExtra: true,
      icon: "🦋",
      title: "Midy's Theorem Symmetry",
      prompt: "Split period-2k decimals in half and watch left + right halves snap to all 9s!",
      speech: {
        en: "Split an even-period repeating decimal like one-seventh right down the middle and watch both halves add up to all nines!",
        fr: "Coupe en deux une décimale périodique de période paire comme un septième : les deux moitiés donnent toujours des neuf !",
        zh: "把七分之一这样偶数周期的循环节从正中间剪成两半，左右两半相加竟然全都是 9！",
        yue: "將七分之一呢類偶數週期嘅循環節從中間剪開兩半，左右兩半加埋竟然全部係 9！",
      },
      biggerIdea: {
        summary: "Midy's Theorem (1836): When prime p divides 10^k + 1 (meaning 1/p has even period 2k), splitting the repeating block into A and B always gives A + B = 10^k − 1 = 99…9!",
        formula: "1/7 = 0.(142|857)̅  ⇒  142 + 857 = 999",
        note: "Try 1/7, 1/13, 1/17, and 1/19!",
      },
      mount: (ctx) => mountMidyTheorem(wrapCtx(ctx)),
    },
    {
      id: "eisenstein-hex-division",
      tier: "ug",
      isExtra: true,
      icon: "🐝",
      title: "Eisenstein Hex Lattice ℤ[ω]",
      prompt: "Drag α on the hexagonal honeycomb ℤ[ω] and see N(r) ≤ ⅓ N(β) beat square grids!",
      speech: {
        en: "In the hexagonal Eisenstein lattice, remainders shrink to at most one-third of the divisor's norm!",
        fr: "Dans le réseau hexagonal d'Eisenstein, la norme du reste ne dépasse jamais un tiers de celle du diviseur !",
        zh: "在六边形蜂窝状的艾森斯坦整数格点里，余数范数永远不超过除数范数的三分之一！",
        yue: "喺六角形蜂巢狀嘅 Eisenstein 整數格點入面，餘數範數永遠唔會超過除數範數嘅三分之一！",
      },
      biggerIdea: {
        summary: "Just as ℤ[i] tiles the plane with squares (giving N(r) ≤ ½N(β)), the Eisenstein integers ℤ[ω] (ω = e^{2πi/3}) tile the plane with equilateral triangles/hexagons, tightening the bound to N(r) ≤ ⅓N(β)!",
        formula: "N(a + bω) = a² − ab + b²,   N(r) ≤ ⅓ N(β)",
        note: "Euler used ℤ[ω] to prove the n = 3 case of Fermat's Last Theorem!",
      },
      mount: (ctx) => mountEisensteinHex(wrapCtx(ctx)),
    },
    {
      id: "challenge-break-non-ed",
      tier: "phd",
      isExtra: true,
      icon: "💥",
      title: "Challenge: Break ℤ[√−5]!",
      prompt: "Drag α inside the Voronoi hole of ℤ[√−5] to prove NO quotient q gives N(r) < N(β)!",
      speech: {
        en: "Drag alpha into the open gap between multiples of two to prove Euclidean division fails in Z root minus five!",
        fr: "Déplace alpha dans le trou du réseau pour prouver que la division euclidienne échoue dans Z racine de moins cinq !",
        zh: "把 α 拖到格点磁盘之间的空白漏洞里，亲手证伪 Z 根号负五的欧几里得除法！",
        yue: "將 α 拖去格點圓盤之間嘅空窿入面，親手證明 Z 根號負五無歐幾里得除法！",
      },
      biggerIdea: {
        summary: "In ℤ[√−5], the lattice spacing along the imaginary axis is √5 ≈ 2.236 — too stretched vertically! Disks of norm < 4 around 2·ℤ[√−5] leave open holes at 1 ± √−5 where EVERY remainder has norm ≥ 6 > 4.",
        formula: "N(1 + √−5 − 2q) ≥ 6 > N(2) = 4  ∀ q ∈ ℤ[√−5]",
        note: "Drag α to (1, ±1) or click Jump to Hole!",
      },
      mount: (ctx) => mountBreakNonEuclidean(wrapCtx(ctx)),
    },
    {
      id: "luhn-iban-mod97-check",
      tier: "7-12",
      isExtra: true,
      icon: "💳",
      title: "IBAN Mod-97 Check Digits",
      prompt: "Tap account digits and inject a swap typo to watch mod-97 division catch it instantly!",
      speech: {
        en: "International bank accounts append two check digits so dividing the whole account by ninety-seven always leaves one!",
        fr: "Les comptes bancaires IBAN ajoutent deux chiffres pour que le reste modulo 97 vaille toujours un !",
        zh: "国际银行账号在末尾加上两位校验码，让整串号码除以 97 的余数恰好等于 1！",
        yue: "國際銀行戶口號碼最尾加上兩位校驗碼，令成串號碼除以 97 嘅餘數永遠等於 1！",
      },
      biggerIdea: {
        summary: "Appending check digits c = 98 − (N·100 mod 97) makes (N·100 + c) mod 97 = 1. Because 97 is prime and gcd(9, 97) = 1, single-digit errors AND adjacent swaps are 100% caught!",
        formula: "IBAN mod 97 = 1   ·   swap(a,b) shifts by ±9·(a−b)·10^k ≢ 0 (mod 97)",
        note: "Tap Inject Swap Typo and see the remainder jump away from 1!",
      },
      mount: (ctx) => mountIbanMod97(wrapCtx(ctx)),
    },
    {
      id: "galley-method-ancient-div",
      tier: "7-12",
      isExtra: true,
      icon: "📜",
      title: "Renaissance Galley Division",
      prompt: "Step through the 15th-century scratch-out galley method that preceded modern brackets!",
      speech: {
        en: "Before cheap paper existed, Renaissance merchants scratched out digits and stacked remainders upward like a sailing galley!",
        fr: "Avant le papier bon marché, la méthode de la galère barrait les chiffres et empilait les restes vers le haut !",
        zh: "在纸张昂贵的文艺复兴时期，商人用划掉旧数字、把余数往上堆叠的划船除法来省纸！",
        yue: "喺紙張好貴嘅文藝復興時期，商人用劃走舊數字、將餘數向上疊起嘅劃船除法嚟慳紙！",
      },
      biggerIdea: {
        summary: "Named for the boat-shaped triangle of scratched numerals it left behind, the Galley (Batello) method was Europe's dominant division algorithm for 300 years before modern long division replaced it.",
        formula: "652 ÷ 4: scratch 6→2, 25→1, 12→0 ⇒ 163",
        note: "Step through all 3 columns to watch the galley sails form!",
      },
      mount: (ctx) => mountGalleyDivision(wrapCtx(ctx)),
    },
    {
      id: "challenge-fast-gcd-lehmer",
      tier: "phd",
      isExtra: true,
      icon: "⚡",
      title: "Euclid vs Binary Stein GCD",
      prompt: "Race Euclid's division steps against Binary Stein shift-halving on Fibonacci pairs!",
      speech: {
        en: "Stein's binary GCD replaces every modulo division with bit shifts and subtractions — ideal for big integers in silicon!",
        fr: "L'algorithme binaire de Stein remplace toute division euclidienne par de simples décalages de bits et soustractions !",
        zh: "斯坦因二进制最大公约数算法把全部取模除法替换成位右移和减法，非常适合芯片和大整数计算！",
        yue: "Stein 二進制最大公因數算法將所有取模除法換成位元右移同減法，極之適合晶片同大整數！",
      },
      biggerIdea: {
        summary: "Euclid takes worst-case steps on consecutive Fibonacci numbers (89, 55), where every quotient is 1. Stein's Binary GCD exploits gcd(2u, v) = gcd(u, v) for odd v, eliminating division instructions completely!",
        formula: "gcd(2u, 2v) = 2·gcd(u, v)   ·   gcd(u, v) = gcd(|u−v|/2, min(u,v))",
        note: "Notice Stein uses ZERO division/modulo instructions!",
      },
      mount: (ctx) => mountEuclidVsStein(wrapCtx(ctx)),
    },
  ]);
})();
