/* Unit 4 (Undergraduate): Euclid, Euler Totient, Diophantine Lattices, CRT, Continued Fractions & Cantor (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMathKit;
  const ECommon = window.StemEngines?.common;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, extGcd, modPow, eulerPhi } = K;

  // 4.1 (Preserved): Modular Clock Arithmetic
  function mountModularClock(ctx) {
    let mod = 12;
    let a = 5;
    let b = 4;
    let op = "add";

    const svg = ctx.svg("Modular clock arithmetic", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 204, cy = 200, R = 132;
    const posOuter = (k) => {
      const ang = (k / mod) * 2 * Math.PI - Math.PI / 2;
      return { x: cx + (R + 28) * Math.cos(ang), y: cy + (R + 28) * Math.sin(ang) };
    };

    const aHandle = ctx.handle(handleLayer, cx, cy - (R + 28), {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag clock hand for value a" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(py - cy, px - cx) + Math.PI / 2;
          if (ang < 0) ang += 2 * Math.PI;
          const next = Math.round((ang / (2 * Math.PI)) * mod) % mod;
          if (next !== a) { a = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      a = ((a % mod) + mod) % mod;

      ctx.shape(layer, "circle", { cx, cy, r: R + 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx, cy, r: R - 26, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)", "stroke-width": 1.2 });

      const posOf = (k) => {
        const ang = (k / mod) * 2 * Math.PI - Math.PI / 2;
        return { x: cx + (R - 4) * Math.cos(ang), y: cy + (R - 4) * Math.sin(ang) };
      };

      const pts = [];
      let res = 0;
      if (op === "add") {
        let cur = a; pts.push(cur);
        for (let i = 0; i < b; i++) { cur = (cur + 1) % mod; pts.push(cur); }
        res = (a + b) % mod;
      } else if (op === "mul") {
        let cur = 0; pts.push(cur);
        for (let i = 0; i < b; i++) { cur = (cur + a) % mod; pts.push(cur); }
        res = (a * b) % mod;
      } else {
        let cur = 1 % mod; pts.push(cur);
        for (let i = 0; i < b; i++) { cur = (cur * a) % mod; pts.push(cur); }
        res = modPow(a, b, mod);
      }

      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = posOf(pts[i]), p2 = posOf(pts[i + 1]);
        ctx.shape(layer, "line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: op === "add" ? "var(--m-blue)" : op === "mul" ? "var(--m-orange)" : "var(--m-purple)", "stroke-width": 2.8, opacity: 0.72 });
      }

      for (let k = 0; k < mod; k++) {
        const p = posOf(k);
        const isRes = k === res, isA = k === a;
        const node = ctx.shape(layer, "g", { class: "m-clickable" });
        ctx.shape(node, "circle", { cx: p.x, cy: p.y, r: isRes ? 17 : 14, fill: isRes ? "var(--m-green-fill)" : isA ? "var(--m-blue-fill)" : "var(--m-svg-card)", stroke: isRes ? "var(--m-green)" : isA ? "var(--m-blue)" : "var(--m-svg-axis)", "stroke-width": 2 });
        ctx.shape(node, "text", { x: p.x, y: p.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: isRes || isA ? "var(--m-tile-ink)" : "var(--m-svg-ink)" }, String(k));
        node.onclick = () => { a = k; ctx.sfx.pop(); render(); };
      }

      const ha = posOuter(a), pa = posOf(a);
      ctx.shape(layer, "line", { x1: pa.x, y1: pa.y, x2: ha.x, y2: ha.y, stroke: "var(--m-blue)", "stroke-width": 2.5 });
      moveHandle(aHandle, ha.x, ha.y);

      ctx.shape(layer, "rect", { x: 400, y: 46, width: 216, height: 308, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.6 });
      const expr = op === "add" ? `${a} + ${b}` : op === "mul" ? `${a} × ${b}` : `${a}^${b}`;
      ctx.shape(layer, "text", { x: 508, y: 92, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${expr} ≡ ${res}`);
      ctx.shape(layer, "text", { x: 508, y: 120, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, `(mod ${mod})`);

      const coprime = gcd(a, mod) === 1;
      let invTxt = "No inverse";
      if (coprime) {
        for (let x = 1; x < mod; x++) if ((a * x) % mod === 1) invTxt = `${a}⁻¹ ≡ ${x} (mod ${mod})`;
      }
      ctx.shape(layer, "text", { x: 508, y: 174, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: coprime ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, `gcd(${a}, ${mod}) = ${gcd(a, mod)}`);
      ctx.shape(layer, "text", { x: 508, y: 202, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-svg-ink)" }, invTxt);
      ctx.shape(layer, "text", { x: 508, y: 256, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Orbit steps:");
      ctx.shape(layer, "text", { x: 508, y: 278, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-ink)" }, pts.slice(0, 7).join(" → "));

      ctx.status(`${expr} ≡ ${res} (mod ${mod}).`, "good");
      addReadout(ctx, [["Modulus m", mod], ["Expression", `${expr} (mod ${mod})`], ["Residue", res, "var(--m-green-ink)"], ["Inverse", invTxt]]);
    }

    ctx.controls.append(ctx.chipGroup([["add", "+ Add"], ["mul", "× Multiply"], ["pow", "a^b Power"]], "add", (v) => { op = v; render(); }));
    ctx.controls.append(ctx.chipGroup([["5", "mod 5"], ["7", "mod 7"], ["8", "mod 8"], ["12", "mod 12"]], "12", (v) => { mod = Number(v); render(); }));
    ctrlRow(ctx, [
      ctx.btn("−1 b", () => { b = Math.max(0, b - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 b", () => { b = Math.min(12, b + 1); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.2 (Preserved): Multi-Base Abacus
  function mountBaseConverter(ctx) {
    let val = 42;
    let base = 2;

    const svg = ctx.svg("Multi-base binary and hexadecimal abacus", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 70, barX1 = 570, barY = 342;
    const valHandle = ctx.handle(handleLayer, barX0, barY, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag decimal value 0 to 255" },
      onDrag: {
        onMove: (px) => {
          const nv = clamp(Math.round(((px - barX0) / (barX1 - barX0)) * 255), 0, 255);
          if (nv !== val) { val = nv; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "text", { x: 320, y: 34, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-svg-muted)" }, "Tap any Binary Bit (Base 2)");
      for (let i = 0; i < 8; i++) {
        const bitWeight = 1 << (7 - i);
        const on = (val & bitWeight) !== 0;
        const bx = 46 + i * 70, by = 48;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Toggle bit ${bitWeight}` });
        ctx.shape(g, "rect", { x: bx, y: by, width: 58, height: 76, rx: 12, fill: on ? "var(--m-blue-fill)" : "var(--m-svg-panel)", stroke: on ? "var(--m-blue)" : "var(--m-svg-line)", "stroke-width": 2 });
        ctx.shape(g, "text", { x: bx + 29, y: by + 34, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: on ? "var(--m-tile-ink)" : "var(--m-svg-ink)" }, on ? "1" : "0");
        ctx.shape(g, "text", { x: bx + 29, y: by + 60, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: on ? "var(--m-tile-sub-ink)" : "var(--m-svg-muted)" }, String(bitWeight));
        g.onclick = () => { val = val ^ bitWeight; ctx.sfx.pop(); render(); };
      }

      ctx.shape(layer, "rect", { x: 36, y: 148, width: 568, height: 156, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.6 });
      const str = val.toString(base).toUpperCase().padStart(base === 2 ? 8 : 2, "0");
      const digits = str.split("");
      const cardW = Math.min(110, 536 / digits.length - 6);
      const startX = 320 - (digits.length * (cardW + 6) - 6) / 2;

      ctx.shape(layer, "text", { x: 320, y: 174, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--m-svg-ink)" }, `Base ${base} Positional Breakdown`);
      digits.forEach((d, idx) => {
        const power = digits.length - 1 - idx;
        const dx = startX + idx * (cardW + 6);
        ctx.shape(layer, "rect", { x: dx, y: 188, width: cardW, height: 96, rx: 12, fill: "var(--m-svg-card)", stroke: "var(--m-purple)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: dx + cardW / 2, y: 234, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-purple-ink)" }, d);
        ctx.shape(layer, "text", { x: dx + cardW / 2, y: 266, "text-anchor": "middle", "font-size": digits.length >= 6 ? 10.5 : 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, `${base}^${power}=${Math.pow(base, power)}`);
      });

      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: barX1, y2: barY, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(valHandle, barX0 + (val / 255) * (barX1 - barX0), barY);

      ctx.status(`Decimal ${val} = 0b${val.toString(2)} = 0x${val.toString(16).toUpperCase()}.`, "good");
      addReadout(ctx, [
        ["Base 2 (Bin)", "0b" + val.toString(2).padStart(8, "0"), "var(--m-blue-ink)"],
        ["Base 8 (Oct)", "0o" + val.toString(8)],
        ["Base 10 (Dec)", val, "var(--m-green-ink)"],
        ["Base 16 (Hex)", "0x" + val.toString(16).toUpperCase().padStart(2, "0"), "var(--m-purple-ink)"],
      ]);
    }

    ctx.controls.append(ctx.chipGroup([["2", "Base 2"], ["8", "Base 8"], ["10", "Base 10"], ["16", "Base 16"]], "2", (v) => { base = Number(v); render(); }));
    ctrlRow(ctx, [
      ctx.btn("−1", () => { val = clamp(val - 1, 0, 255); ctx.sfx.pop(); render(); }),
      ctx.btn("+1", () => { val = clamp(val + 1, 0, 255); ctx.sfx.pop(); render(); }),
      ctx.btn("42", () => { val = 42; ctx.sfx.pop(); render(); }),
      ctx.btn("255", () => { val = 255; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.3: Euclidean Rectangle Slicer
  function mountEuclidRectangles(ctx) {
    let a = 21;
    let b = 13;

    const svg = ctx.svg("Euclidean algorithm rectangle square tiling", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 36, gy0 = 36, unit = 12;
    const cornerH = ctx.handle(handleLayer, gx0 + a * unit, gy0 + b * unit, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "⤢",
      pulse: true,
      attrs: { "aria-label": "Drag corner to change rectangle sides a and b" },
      onDrag: {
        onMove: (px, py) => {
          const na = clamp(Math.round((px - gx0) / unit), 2, 30);
          const nb = clamp(Math.round((py - gy0) / unit), 2, 22);
          if (na !== a || nb !== b) { a = na; b = nb; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const colors = ["var(--m-blue)", "var(--m-orange)", "var(--m-green)", "var(--m-purple)", "var(--m-gold)"];
      let x = gx0, y = gy0, w = a, h = b, step = 0;
      const trace = [];
      while (w > 0 && h > 0 && step < 30) {
        const col = colors[step % colors.length];
        if (w >= h) {
          const q = Math.floor(w / h);
          trace.push(`${w} = ${q}·${h} + ${w % h}`);
          for (let i = 0; i < q; i++) {
            ctx.shape(layer, "rect", { x: x + i * h * unit, y, width: h * unit, height: h * unit, fill: col, opacity: 0.82, stroke: "var(--m-svg-card)", "stroke-width": 1.6 });
          }
          x += q * h * unit;
          w = w % h;
        } else {
          const q = Math.floor(h / w);
          trace.push(`${h} = ${q}·${w} + ${h % w}`);
          for (let i = 0; i < q; i++) {
            ctx.shape(layer, "rect", { x, y: y + i * w * unit, width: w * unit, height: w * unit, fill: col, opacity: 0.82, stroke: "var(--m-svg-card)", "stroke-width": 1.6 });
          }
          y += q * w * unit;
          h = h % w;
        }
        step++;
      }

      const eg = extGcd(a, b);
      ctx.shape(layer, "rect", { x: 420, y: 36, width: 196, height: 326, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 518, y: 68, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${a} × ${b} Tiling`);
      ctx.shape(layer, "text", { x: 518, y: 98, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-green-ink)" }, `gcd = ${eg.g}`);
      trace.slice(0, 6).forEach((line, idx) => {
        ctx.shape(layer, "text", { x: 518, y: 132 + idx * 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-ink)" }, line);
      });
      ctx.shape(layer, "text", { x: 518, y: 310, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--m-blue-ink)" }, "Bézout identity:");
      ctx.shape(layer, "text", { x: 518, y: 332, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--m-purple-ink)" }, `${a}(${eg.x}) + ${b}(${eg.y}) = ${eg.g}`);

      moveHandle(cornerH, gx0 + a * unit, gy0 + b * unit);

      ctx.status(`Smallest square side ${eg.g} tiles the whole ${a}×${b} rectangle cleanly!`, "good");
      addReadout(ctx, [
        ["Dimensions", `${a} × ${b}`],
        ["GCD", eg.g, "var(--m-green-ink)"],
        ["Bézout", `${a}·(${eg.x}) + ${b}·(${eg.y}) = ${eg.g}`, "var(--m-purple-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("21 × 13 (Fib)", () => { a = 21; b = 13; ctx.sfx.pop(); render(); }),
      ctx.btn("24 × 18", () => { a = 24; b = 18; ctx.sfx.pop(); render(); }),
      ctx.btn("28 × 12", () => { a = 28; b = 12; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.4: Euler's Totient φ(n) Wheel
  function mountEulerTotientWheel(ctx) {
    let n = 12;
    let baseA = 5;

    const svg = ctx.svg("Euler totient coprime wheel", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 408, bx1 = 594;
    const hN = ctx.handle(handleLayer, bx0, 344, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag wheel modulus n from 3 to 20" },
      onDrag: {
        onMove: (px) => {
          const nn = clamp(Math.round(3 + ((px - bx0) / (bx1 - bx0)) * 17), 3, 20);
          if (nn !== n) { n = nn; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const cx = 200, cy = 200, R = 148;
      ctx.shape(layer, "circle", { cx, cy, r: R + 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });

      const coprimes = [];
      for (let k = 1; k <= n; k++) if (gcd(k, n) === 1) coprimes.push(k);
      const phi = eulerPhi(n);
      if (gcd(baseA, n) !== 1) baseA = coprimes[0] || 1;

      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2 - Math.PI / 2;
        const px = cx + R * Math.cos(ang);
        const py = cy + R * Math.sin(ang);
        const cop = gcd(k, n) === 1;
        const isSel = k === baseA;
        if (cop) {
          ctx.shape(layer, "line", { x1: cx, y1: cy, x2: px, y2: py, stroke: isSel ? "var(--m-orange)" : "var(--m-green)", "stroke-width": isSel ? 3.5 : 1.8, opacity: 0.75 });
        }
        const g = ctx.shape(layer, "g", { class: cop ? "m-clickable" : "" });
        ctx.shape(g, "circle", { cx: px, cy: py, r: isSel ? 15 : 12, fill: isSel ? "var(--m-orange-fill)" : cop ? "var(--m-green-fill)" : "var(--m-svg-card)", stroke: cop ? "var(--m-green)" : "var(--m-svg-line)", "stroke-width": 1.6, opacity: cop ? 1 : 0.45 });
        ctx.shape(g, "text", { x: px, y: py + 4, "text-anchor": "middle", "font-size": n > 14 ? 10 : 12, "font-weight": 800, fill: cop ? "var(--m-tile-ink)" : "var(--m-svg-muted)" }, String(k));
        if (cop) g.onclick = () => { baseA = k; ctx.sfx.pop(); render(); };
      }

      const powVal = modPow(baseA, phi, n);
      ctx.shape(layer, "rect", { x: 390, y: 36, width: 226, height: 274, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 503, y: 74, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-svg-ink)" }, `φ(${n}) = ${phi}`);
      ctx.shape(layer, "text", { x: 503, y: 112, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-green-ink)" }, `Coprime units (${coprimes.length}):`);
      ctx.shape(layer, "text", { x: 503, y: 136, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-ink)" }, coprimes.slice(0, 8).join(", ") + (coprimes.length > 8 ? "…" : ""));
      ctx.shape(layer, "text", { x: 503, y: 194, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-orange-ink)" }, `${baseA}^${phi} ≡ ${powVal} (mod ${n})`);
      ctx.shape(layer, "text", { x: 503, y: 232, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Euler's Theorem: always ≡ 1!");

      ctx.shape(layer, "line", { x1: bx0, y1: 344, x2: bx1, y2: 344, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hN, bx0 + ((n - 3) / 17) * (bx1 - bx0), 344);

      ctx.status(`φ(${n}) = ${phi} spokes are coprime to ${n}; ${baseA}^${phi} ≡ ${powVal} (mod ${n}).`, "good");
      addReadout(ctx, [
        ["Modulus n", n],
        ["Totient φ(n)", phi, "var(--m-green-ink)"],
        ["Euler Power", `${baseA}^${phi} ≡ ${powVal} (mod ${n})`, "var(--m-orange-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("n = 9", () => { n = 9; ctx.sfx.pop(); render(); }),
      ctx.btn("n = 10", () => { n = 10; ctx.sfx.pop(); render(); }),
      ctx.btn("n = 12", () => { n = 12; ctx.sfx.pop(); render(); }),
      ctx.btn("n = 15", () => { n = 15; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.5: Linear Diophantine Lattice ax + by = c
  function mountDiophantineLattice(ctx) {
    let a = 3, b = 5, c = 15;

    const svg = ctx.svg("Linear Diophantine lattice ax + by = c", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 80, bx1 = 560;
    const hC = ctx.handle(handleLayer, bx0, 366, {
      color: "#6d28d9",
      r: 12,
      hitR: 24,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag constant c from -12 to 18" },
      onDrag: {
        onMove: (px) => {
          const nc = clamp(Math.round(-12 + ((px - bx0) / (bx1 - bx0)) * 30), -12, 18);
          if (nc !== c) { c = nc; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const map = ECommon.axes(ctx, layer, { x: 64, y: 20, w: 520, h: 310 }, { x: [-5, 5], y: [-4.5, 4.5] }, { xLabel: "x", yLabel: "", yStep: 2 });
      ctx.shape(layer, "text", { x: map.toSvgX(0) + 12, y: 36, "font-size": 12, "font-weight": 800, fill: "var(--m-svg-ink)" }, "y");
      const g = gcd(a, b);
      const solvable = c % g === 0;

      // Line ax + by = c => y = (c - ax)/b
      const xL = -5, xR = 5;
      const yL = (c - a * xL) / b;
      const yR = (c - a * xR) / b;
      ctx.shape(layer, "line", {
        x1: map.toSvgX(xL),
        y1: map.toSvgY(clamp(yL, -5, 5)),
        x2: map.toSvgX(xR),
        y2: map.toSvgY(clamp(yR, -5, 5)),
        stroke: solvable ? "var(--m-green)" : "var(--m-red)",
        "stroke-width": 3,
      });

      const hits = [];
      for (let ix = -5; ix <= 5; ix++) {
        for (let iy = -4; iy <= 4; iy++) {
          const hit = a * ix + b * iy === c;
          if (hit) hits.push(`(${ix},${iy})`);
          ctx.shape(layer, "circle", {
            cx: map.toSvgX(ix),
            cy: map.toSvgY(iy),
            r: hit ? 7.5 : 3,
            fill: hit ? "var(--m-green)" : "var(--m-svg-muted)",
            opacity: hit ? 1 : 0.45,
          });
        }
      }

      if (ECommon?.callout) {
        ECommon.callout(ctx, layer, 468, 42, `${a}x + ${b}y = ${c}  (gcd = ${g})`, { fontSize: 12, padX: 18, stroke: solvable ? "var(--m-green)" : "var(--m-red)" });
      }

      ctx.shape(layer, "line", { x1: bx0, y1: 366, x2: bx1, y2: 366, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hC, bx0 + ((c + 12) / 30) * (bx1 - bx0), 366);

      ctx.status(solvable ? `Hits integer points! ${hits.slice(0, 3).join(", ")}` : `Misses every grid dot because gcd(${a}, ${b})=${g} does not divide ${c}!`, solvable ? "good" : "warn");
      addReadout(ctx, [
        ["Equation", `${a}x + ${b}y = ${c}`],
        ["gcd(a, b)", g],
        ["Solvable?", solvable ? "YES (gcd | c)" : "NO (misses grid)", solvable ? "var(--m-green-ink)" : "var(--m-red-ink)"],
        ["Lattice Hits", hits.length ? hits.slice(0, 3).join(", ") : "None in window"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [["3,5", "3x + 5y"], ["4,6", "4x + 6y"], ["2,4", "2x + 4y"]],
        "3,5",
        (v) => { const [na, nb] = v.split(",").map(Number); a = na; b = nb; render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 c", () => { c = clamp(c - 1, -12, 18); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 c", () => { c = clamp(c + 1, -12, 18); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.6: Chinese Remainder Torus
  function mountChineseRemainderGrid(ctx) {
    let m = 3, n = 5;
    let targetX = 8;

    const svg = ctx.svg("Chinese Remainder Theorem torus grid", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const modProd = m * n;
      targetX = ((targetX % modProd) + modProd) % modProd;
      const cellW = Math.min(54, 340 / n);
      const cellH = Math.min(54, 260 / m);
      const gx0 = 56, gy0 = 72;

      ctx.shape(layer, "text", { x: gx0 + (n * cellW) / 2, y: 42, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, `mod ${m} × mod ${n} Torus (Tap any cell!)`);

      for (let r = 0; r < m; r++) {
        for (let c = 0; c < n; c++) {
          // Find x in 0..mn-1 with x%m===r && x%n===c
          let val = -1;
          for (let k = 0; k < modProd; k++) if (k % m === r && k % n === c) { val = k; break; }
          const active = val === targetX;
          const x = gx0 + c * cellW, y = gy0 + r * cellH;
          const cellG = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Cell (${r}, ${c}) = ${val}` });
          ctx.shape(cellG, "rect", { x: x + 2, y: y + 2, width: cellW - 4, height: cellH - 4, rx: 8, fill: active ? "var(--m-green-fill)" : "var(--m-svg-panel)", stroke: active ? "var(--m-green)" : "var(--m-svg-line)", "stroke-width": active ? 2.5 : 1.2 });
          ctx.shape(cellG, "text", { x: x + cellW / 2, y: y + cellH / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: active ? "var(--m-tile-ink)" : "var(--m-svg-ink)" }, String(val));
          cellG.onclick = () => { targetX = val; ctx.sfx.pop(); render(); };
        }
      }

      const r1 = targetX % m, r2 = targetX % n;
      ctx.shape(layer, "rect", { x: 420, y: 66, width: 196, height: 270, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 518, y: 108, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "var(--m-green-ink)" }, `x = ${targetX}`);
      ctx.shape(layer, "text", { x: 518, y: 152, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, `${targetX} ≡ ${r1} (mod ${m})`);
      ctx.shape(layer, "text", { x: 518, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-orange-ink)" }, `${targetX} ≡ ${r2} (mod ${n})`);
      ctx.shape(layer, "text", { x: 518, y: 238, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, `Every pair (r₁, r₂) maps`);
      ctx.shape(layer, "text", { x: 518, y: 258, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, `1-to-1 to 0..${modProd - 1}!`);

      ctx.status(`Unique CRT solution x ≡ ${targetX} (mod ${modProd}) gives (${r1} mod ${m}, ${r2} mod ${n}).`, "good");
      addReadout(ctx, [["x mod mn", targetX, "var(--m-green-ink)"], [`x mod ${m}`, r1, "var(--m-blue-ink)"], [`x mod ${n}`, r2, "var(--m-orange-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["3,5", "3 × 5"], ["4,5", "4 × 5"], ["3,7", "3 × 7"]], "3,5", (v) => { [m, n] = v.split(",").map(Number); render(); }));
    ctrlRow(ctx, [
      ctx.btn("Step x +1", () => { targetX = (targetX + 1) % (m * n); ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Reset 0", () => { targetX = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.7: Continued Fraction Tiler
  function mountContinuedFraction(ctx) {
    let alpha = 1.6180339887;
    let label = "φ (Golden)";

    const svg = ctx.svg("Continued fraction convergents", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 80, bx1 = 560;
    const hVal = ctx.handle(handleLayer, bx0, 356, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag real number alpha between 1.05 and 3.5" },
      onDrag: {
        onMove: (px) => {
          alpha = Number(clamp(1.05 + ((px - bx0) / (bx1 - bx0)) * 2.45, 1.05, 3.5).toFixed(4));
          label = `α = ${alpha.toFixed(4)}`;
          ctx.sfx.pop();
          render();
        },
      },
    });

    function cfTerms(x, count = 6) {
      const terms = [];
      let cur = x;
      for (let i = 0; i < count; i++) {
        const a = Math.floor(cur + 1e-9);
        terms.push(a);
        const rem = cur - a;
        if (rem < 1e-6) break;
        cur = 1 / rem;
        if (cur > 200) break;
      }
      return terms;
    }

    function convergents(terms) {
      const res = [];
      let p0 = 0, p1 = 1, q0 = 1, q1 = 0;
      for (const a of terms) {
        const p = a * p1 + p0;
        const q = a * q1 + q0;
        res.push({ p, q, val: p / q });
        p0 = p1; p1 = p; q0 = q1; q1 = q;
      }
      return res;
    }

    function render() {
      layer.replaceChildren();
      const terms = cfTerms(alpha, 6);
      const convs = convergents(terms);

      // Draw nested square dissection for α × 1 rectangle
      const unit = 126;
      const gx0 = 36, gy0 = 42;
      const cols = ["var(--m-blue)", "var(--m-orange)", "var(--m-green)", "var(--m-purple)", "var(--m-gold)"];
      let x = gx0, y = gy0, w = Math.min(340, alpha * unit), h = unit;
      terms.slice(0, 5).forEach((q, idx) => {
        const col = cols[idx % cols.length];
        if (idx % 2 === 0) {
          const sq = Math.min(h, w / Math.max(1, q));
          for (let i = 0; i < Math.min(q, 5); i++) {
            ctx.shape(layer, "rect", { x: x + i * sq, y, width: sq, height: sq, fill: col, opacity: 0.78, stroke: "var(--m-svg-card)", "stroke-width": 1.4 });
          }
          const used = Math.min(q, 5) * sq;
          x += used; w = Math.max(0, w - used);
        } else {
          const sq = Math.min(w, h / Math.max(1, q));
          for (let i = 0; i < Math.min(q, 5); i++) {
            ctx.shape(layer, "rect", { x, y: y + i * sq, width: sq, height: sq, fill: col, opacity: 0.78, stroke: "var(--m-svg-card)", "stroke-width": 1.4 });
          }
          const used = Math.min(q, 5) * sq;
          y += used; h = Math.max(0, h - used);
        }
      });

      ctx.shape(layer, "rect", { x: 392, y: 36, width: 222, height: 286, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 503, y: 68, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, label);
      ctx.shape(layer, "text", { x: 503, y: 98, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--m-purple-ink)" }, `[${terms[0]}; ${terms.slice(1).join(", ")}]`);
      convs.slice(0, 5).forEach((cv, i) => {
        ctx.shape(layer, "text", { x: 503, y: 138 + i * 32, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-blue-ink)" }, `${cv.p}/${cv.q} ≈ ${cv.val.toFixed(5)}`);
      });

      ctx.shape(layer, "line", { x1: bx0, y1: 356, x2: bx1, y2: 356, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hVal, bx0 + ((alpha - 1.05) / 2.45) * (bx1 - bx0), 356);

      const best = convs[convs.length - 1];
      ctx.status(`Continued fraction [${terms.join(", ")}] gives best rational ${best.p}/${best.q}.`, "good");
      addReadout(ctx, [
        ["Value", label],
        ["CF Terms", `[${terms.join(", ")}]`, "var(--m-purple-ink)"],
        ["Best Convergent", `${best.p}/${best.q} = ${best.val.toFixed(5)}`, "var(--m-green-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("φ = 1.618", () => { alpha = 1.618034; label = "φ (Golden)"; ctx.sfx.win(); render(); }),
      ctx.btn("√2 = 1.414", () => { alpha = Math.SQRT2; label = "√2"; ctx.sfx.pop(); render(); }),
      ctx.btn("π = 3.1416", () => { alpha = Math.PI; label = "π"; ctx.sfx.pop(); render(); }),
      ctx.btn("e = 2.718", () => { alpha = Math.E; label = "e"; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.8: Cantor's Uncountable Diagonal
  function mountCantorDiagonal(ctx) {
    const N = 6;
    const grid = Array.from({ length: N }, (_, r) =>
      Array.from({ length: N }, (_, c) => ((r * 3 + c * 5 + 1) % 2)),
    );

    const svg = ctx.svg("Cantor diagonalization table", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const cell = 42;
      const gx0 = 134, gy0 = 42;

      for (let r = 0; r < N; r++) {
        ctx.shape(layer, "text", { x: gx0 - 16, y: gy0 + r * cell + 27, "text-anchor": "end", "font-size": 14, "font-weight": 800, fill: "var(--m-svg-muted)" }, `x_${r + 1} = 0.`);
        for (let c = 0; c < N; c++) {
          const isDiag = r === c;
          const bit = grid[r][c];
          const x = gx0 + c * cell, y = gy0 + r * cell;
          const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Row ${r + 1} digit ${c + 1} is ${bit}` });
          ctx.shape(g, "rect", { x: x + 2, y: y + 2, width: cell - 4, height: cell - 4, rx: 8, fill: isDiag ? "var(--m-orange-soft)" : "var(--m-svg-panel)", stroke: isDiag ? "var(--m-orange)" : "var(--m-svg-line)", "stroke-width": isDiag ? 2.5 : 1.2 });
          ctx.shape(g, "text", { x: x + cell / 2, y: y + cell / 2 + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: isDiag ? "var(--m-orange-ink)" : "var(--m-svg-ink)" }, String(bit));
          g.onclick = () => { grid[r][c] = 1 - grid[r][c]; ctx.sfx.pop(); render(); };
        }
      }

      const flipped = grid.map((row, i) => 1 - row[i]);
      ctx.shape(layer, "rect", { x: 408, y: 42, width: 208, height: 252, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 512, y: 80, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Anti-Diagonal d");
      ctx.shape(layer, "text", { x: 512, y: 122, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: "var(--m-green-ink)" }, `0.${flipped.join("")}…`);
      ctx.shape(layer, "text", { x: 512, y: 168, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Differs from EVERY row");
      ctx.shape(layer, "text", { x: 512, y: 190, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "at its diagonal digit!");

      ctx.shape(layer, "rect", { x: 96, y: 318, width: 448, height: 50, rx: 14, fill: "var(--m-green-soft)", stroke: "var(--m-green)" });
      ctx.shape(layer, "text", { x: 320, y: 349, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-green-ink)" }, `d = 0.${flipped.join("")}… ≠ x_k for every row k!`);

      ctx.status(`Tap any bit! The flipped diagonal 0.${flipped.join("")}… can never match any row.`, "good");
      addReadout(ctx, [
        ["Diagonal Bits", grid.map((r, i) => r[i]).join("")],
        ["Flipped Number d", `0.${flipped.join("")}…`, "var(--m-green-ink)"],
        ["Cardinality", "|ℝ| > |ℕ|"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Randomize List", () => {
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) grid[r][c] = Math.random() < 0.5 ? 0 : 1;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("Flip Diagonal", () => {
        for (let i = 0; i < N; i++) grid[i][i] = 1 - grid[i][i];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  S.registerUnit("math", "u4-number-theory-foundations", [
    {
      id: "modular-clock-arithmetic",
      tier: "ug",
      icon: "🕰️",
      title: "Modular Clock Arithmetic",
      prompt: "Drag clock hand a and switch between +, ×, and a^b to watch star orbits wrap around mod m!",
      speech: {
        en: "Wrap sums, products, and powers around a modular clock!",
        fr: "Enroule sommes, produits et puissances sur une horloge modulaire!",
        zh: "把加法、乘法和幂运算绕在同余时钟上，观察美丽的星形轨道！",
        yue: "將加法、乘法同次方繞喺同餘時鐘上面，睇下靚靚嘅星形軌道！",
      },
      biggerIdea: {
        summary: "Clock arithmetic wraps integers onto a circle of m hours. When a shares no factor with m, stepping by a visits every hour and has a unique multiplicative inverse!",
        formula: "a ≡ r (mod m)   |   ∃ a⁻¹ (mod m) ⟺ gcd(a, m) = 1",
        note: "Modular arithmetic powers cryptography, calendar math, and hash tables.",
      },
      mount: (ctx) => mountModularClock(wrapCtx(ctx)),
    },
    {
      id: "base-converter-abacus",
      tier: "ug",
      icon: "🧮",
      title: "Multi-Base Abacus (2, 8, 10, 16)",
      prompt: "Flip binary bits or drag the slider to watch one number wear Base 2, 8, 10, and 16 outfits!",
      speech: {
        en: "Flip bits and switch between binary, octal, decimal, and hexadecimal!",
        fr: "Bascule les bits pour voir le même nombre en base 2, 8, 10 et 16!",
        zh: "拨动二进制开关，实时比较二进制、八进制、十进制和十六进制！",
        yue: "撥動二進制開關，即時比較二進制、八進制、十進制同十六進制！",
      },
      biggerIdea: {
        summary: "The number itself stays identical—only the grouping size changes! Computers speak Base 2 (bits) and group 4 bits neatly into one Hex digit (Base 16).",
        formula: "N = Σ d_k · b^k   |   1 Hex digit = 4 Binary bits (2⁴ = 16)",
        note: "Notice how toggling the left 4 bits only changes the left Hex digit!",
      },
      mount: (ctx) => mountBaseConverter(wrapCtx(ctx)),
    },
    {
      id: "euclid-gcd-rectangles",
      tier: "ug",
      icon: "✂️",
      title: "Euclidean Rectangle Slicer",
      prompt: "Drag rectangle sides a and b to slice off largest squares until the last square reveals gcd(a, b)!",
      speech: {
        en: "Slice the largest squares off a rectangle to see Euclid's GCD algorithm visually!",
        fr: "Découpe les plus grands carrés d'un rectangle pour voir l'algorithme d'Euclide!",
        zh: "不断从长方形切掉最大的正方形，直观看到欧几里得最大公约数算法！",
        yue: "不斷從長方形切走最大嘅正方形，睇到歐幾里得最大公約數算法！",
      },
      biggerIdea: {
        summary: "Any square that tiles both sides of a rectangle also tiles the leftover strip! Repeatedly slicing squares shrinks the problem down to gcd(a, b).",
        formula: "gcd(a, b) = gcd(b, a mod b)   |   ax + by = gcd(a, b)",
        note: "Fibonacci pairs like 21 × 13 force the maximum number of square slices!",
      },
      mount: (ctx) => mountEuclidRectangles(wrapCtx(ctx)),
    },
    {
      id: "euler-totient-coprime-wheel",
      tier: "ug",
      icon: "🎡",
      title: "Euler's Totient φ(n) Wheel",
      prompt: "Drag n to light up every coprime spoke around the wheel and test Euler's theorem a^{φ(n)} ≡ 1!",
      speech: {
        en: "Count coprime spokes around the wheel to unlock Euler's totient theorem!",
        fr: "Compte les rayons premiers avec n pour découvrir le théorème d'Euler!",
        zh: "数一数与n互质的轮辐有多少根，验证欧拉定理！",
        yue: "數下同n互質嘅輪輻有幾多支，驗證歐拉定理！",
      },
      biggerIdea: {
        summary: "Euler's totient φ(n) counts how many numbers in 1..n share no factor with n. Multiplying any coprime unit by itself φ(n) times always returns to 1!",
        formula: "φ(n) = n · Π_{p|n} (1 − 1/p)   |   a^{φ(n)} ≡ 1 (mod n)",
        note: "Euler's theorem is the mathematical lock behind RSA encryption.",
      },
      mount: (ctx) => mountEulerTotientWheel(wrapCtx(ctx)),
    },
    {
      id: "linear-diophantine-lattice",
      tier: "ug",
      icon: "🕸️",
      title: "Diophantine Lattice ax + by = c",
      prompt: "Slide c to sweep the line across the integer grid—spot when ax + by = c strikes exact lattice dots!",
      speech: {
        en: "Sweep the line across the integer lattice to discover when ax + by = c has integer solutions!",
        fr: "Déplace la droite sur la grille entière pour voir quand ax + by = c a des solutions!",
        zh: "滑动常数c，观察直线什么时候穿过整数格点！",
        yue: "滑動常數c，睇下直線幾時會穿過整數格點！",
      },
      biggerIdea: {
        summary: "Integer combinations of a and b can only ever produce multiples of gcd(a, b)—so the line hits lattice points if and only if gcd(a, b) divides c!",
        formula: "ax + by = c has integer solutions ⟺ gcd(a, b) | c",
        note: "Once you find one solution (x₀, y₀), shifting by (−b/g, a/g) steps along all solutions.",
      },
      mount: (ctx) => mountDiophantineLattice(wrapCtx(ctx)),
    },
    {
      id: "chinese-remainder-grid",
      tier: "ug",
      icon: "🗺️",
      title: "Chinese Remainder Torus",
      prompt: "Tap any cell (r₁, r₂) in the m × n grid to trace the unique number matching both clock remainders!",
      speech: {
        en: "Tap any remainder pair in the grid to find its unique Chinese Remainder solution!",
        fr: "Touche une paire de restes pour trouver l'unique solution du théorème des restes chinois!",
        zh: "点击网格里的任意一对余数，找到中国剩余定理对应的唯一整数！",
        yue: "撳下網格入面任何一對餘數，搵出中國剩餘定理對應嘅唯一整數！",
      },
      biggerIdea: {
        summary: "When m and n share no common factor, wrapping a number line diagonally onto an m × n torus visits every single cell exactly once!",
        formula: "ℤ / mnℤ ≅ (ℤ / mℤ) × (ℤ / nℤ)   whenever gcd(m, n) = 1",
        note: "Sunzi stated this puzzle in the 3rd century CE for counting soldiers by threes, fives, and sevens.",
      },
      mount: (ctx) => mountChineseRemainderGrid(wrapCtx(ctx)),
    },
    {
      id: "continued-fraction-spiral",
      tier: "ug",
      icon: "🌀",
      title: "Continued Fraction Tiler",
      prompt: "Pick √2, φ, π, or drag p/q to slice rectangles into continued fraction convergents [a₀; a₁, …]!",
      speech: {
        en: "Unfold any real number into continued fraction tiles and super-accurate rational convergents!",
        fr: "Développe un nombre réel en fraction continue et réduites rationnelles!",
        zh: "把任何实数展开成连分数，得到逼近精度惊人的有理渐近分数！",
        yue: "將任何實數展開成連分數，搵出超精準嘅有理漸近分數！",
      },
      biggerIdea: {
        summary: "Truncating a continued fraction [a₀; a₁, a₂, …] produces the closest possible fractions p/q for denominators of that size!",
        formula: "φ = [1; 1, 1, 1, …]   |   √2 = [1; 2, 2, 2, …]   |   π ≈ 355/113",
        note: "Because φ has all 1s, it is the hardest number to approximate by fractions.",
      },
      mount: (ctx) => mountContinuedFraction(wrapCtx(ctx)),
    },
    {
      id: "cantor-diagonal-matrix",
      tier: "ug",
      icon: "🧬",
      title: "Cantor's Diagonal Matrix",
      prompt: "Tap binary digits in the grid and watch the flipped diagonal build a number missing from every row!",
      speech: {
        en: "Flip every diagonal digit to prove there are more real numbers than counting numbers!",
        fr: "Inverse chaque chiffre de la diagonale pour prouver l'argument diagonal de Cantor!",
        zh: "把对角线上的每个数字取反，用康托尔对角线法构造出不在列表里的新实数！",
        yue: "將對角線上嘅每個數字反轉，用康托爾對角線法構造出唔喺表入面嘅新實數！",
      },
      biggerIdea: {
        summary: "No matter how you try to list all real numbers row by row, flipping the k-th digit of the k-th row builds a valid number that differs from every row!",
        formula: "d_k = 1 − a_{k,k}   ⇒   d ≠ x_k ∀ k ∈ ℕ",
        note: "Georg Cantor used this 1891 proof to show that infinities come in strictly larger sizes!",
      },
      mount: (ctx) => mountCantorDiagonal(wrapCtx(ctx)),
    },
  ]);
})();
