/* Unit 3 (High School): Primes, Sequences, Series, Pascal & Complex Roots (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMathKit;
  const ECommon = window.StemEngines?.common;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow } = K;

  // 3.1 (Preserved): Prime Sieve of Eratosthenes
  function mountPrimeSieve(ctx) {
    const sievedBy = new Array(101).fill(0);
    const chosenPrimes = new Set();
    const primeFills = { 2: "var(--m-blue-fill)", 3: "var(--m-orange-fill)", 5: "var(--m-green-fill)", 7: "var(--m-purple-fill)" };
    const primeStrokes = { 2: "var(--m-blue)", 3: "var(--m-orange)", 5: "var(--m-green)", 7: "var(--m-purple)" };

    const svg = ctx.svg("Sieve of Eratosthenes 1 to 100", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function sievePrime(p) {
      if (p < 2 || p > 100 || sievedBy[p] !== 0) return;
      chosenPrimes.add(p);
      for (let m = p * 2; m <= 100; m += p) {
        if (sievedBy[m] === 0) sievedBy[m] = p;
      }
      ctx.sfx.whoosh();
      render();
    }

    function nextUnmarkedPrime() {
      for (let k = 2; k <= 10; k++) {
        if (sievedBy[k] === 0 && !chosenPrimes.has(k)) return k;
      }
      return null;
    }

    function render() {
      layer.replaceChildren();
      const gx0 = 26;
      const gy0 = 20;
      const cell = 36;

      for (let n = 1; n <= 100; n++) {
        const r = Math.floor((n - 1) / 10);
        const c = (n - 1) % 10;
        const x = gx0 + c * cell;
        const y = gy0 + r * cell;
        const crossed = sievedBy[n] > 0;
        const circled = chosenPrimes.has(n);

        let fill = "var(--m-svg-card)";
        let stroke = "var(--m-svg-line)";
        let textFill = "var(--m-svg-ink)";

        if (n === 1) { fill = "var(--m-svg-panel)"; textFill = "var(--m-svg-muted)"; }
        else if (circled) { fill = primeFills[n] || "var(--m-green-fill)"; stroke = primeStrokes[n] || "var(--m-green)"; textFill = "var(--m-tile-ink)"; }
        else if (crossed) { fill = "var(--m-svg-panel)"; textFill = "var(--m-svg-muted)"; }

        const tile = ctx.shape(layer, "g", { class: n >= 2 && !crossed ? "m-clickable" : "", role: n >= 2 ? "button" : undefined, "aria-label": `Number ${n}` });
        ctx.shape(tile, "rect", { x: x + 1.5, y: y + 1.5, width: cell - 3, height: cell - 3, rx: 6, fill, stroke, "stroke-width": circled ? 2 : 1.1, opacity: crossed ? 0.55 : 1 });
        ctx.shape(tile, "text", { x: x + cell / 2, y: y + cell / 2 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": circled ? 900 : 700, fill: textFill }, String(n));
        if (crossed) {
          ctx.shape(tile, "line", { x1: x + 6, y1: y + cell - 6, x2: x + cell - 6, y2: y + 6, stroke: primeStrokes[sievedBy[n]] || "var(--m-red)", "stroke-width": 2, opacity: 0.78 });
        }
        if (n >= 2 && !crossed && !chosenPrimes.has(n)) tile.onclick = () => sievePrime(n);
      }

      ctx.shape(layer, "rect", { x: 406, y: 22, width: 210, height: 356, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 511, y: 52, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Sieve Progress");

      const remaining = [];
      for (let n = 2; n <= 100; n++) if (sievedBy[n] === 0) remaining.push(n);
      const compositesCleared = 99 - remaining.length;

      ctx.shape(layer, "text", { x: 420, y: 84, "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Primes sieved:");
      const sievedArr = [...chosenPrimes].sort((a, b) => a - b);
      const line1 = sievedArr.length ? sievedArr.slice(0, 6).join(", ") : "None yet";
      const line2 = sievedArr.length > 6 ? sievedArr.slice(6, 12).join(", ") : "";
      ctx.shape(layer, "text", { x: 420, y: 106, "font-size": 14, "font-weight": 900, fill: "var(--m-blue-ink)" }, line1);
      if (line2) ctx.shape(layer, "text", { x: 420, y: 125, "font-size": 13, "font-weight": 900, fill: "var(--m-blue-ink)" }, line2);

      ctx.shape(layer, "text", { x: 420, y: 156, "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, `Cleared: ${compositesCleared} / 74`);
      ctx.shape(layer, "text", { x: 420, y: 182, "font-size": 13, "font-weight": 800, fill: "var(--m-green-ink)" }, `Standing: ${remaining.length}`);

      const done = remaining.length === 25;
      ctx.shape(layer, "text", { x: 420, y: 222, "font-size": 12.5, "font-weight": 800, fill: done ? "var(--m-green-ink)" : "var(--m-gold-ink)" }, done ? "All 25 primes found!" : "Tap 2, 3, 5, 7 to sweep!");
      ctx.shape(layer, "text", { x: 420, y: 254, "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Why stop at 7?");
      ctx.shape(layer, "text", { x: 420, y: 274, "font-size": 12, "font-weight": 600, fill: "var(--m-svg-muted)" }, "Next prime 11 has");
      ctx.shape(layer, "text", { x: 420, y: 292, "font-size": 12, "font-weight": 600, fill: "var(--m-svg-muted)" }, "11² = 121 > 100!");

      ctx.status(done ? "Sieve complete! Only the 25 primes ≤ 100 remain." : "Tap a prime tile (start with 2) to cross out multiples.", done ? "good" : "");
      addReadout(ctx, [
        ["Sieving Primes", chosenPrimes.size ? sievedArr.join(", ") : "—"],
        ["Composites Crossed", `${compositesCleared} / 74`],
        ["Numbers Standing", remaining.length, done ? "var(--m-green-ink)" : "var(--m-blue-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Sweep 2", () => sievePrime(2), { className: "m-btn-sky" }),
      ctx.btn("Sweep 3", () => sievePrime(3), { className: "m-btn-amber" }),
      ctx.btn("Sweep 5", () => sievePrime(5), { className: "m-btn-mint" }),
      ctx.btn("Sweep 7", () => sievePrime(7), { className: "m-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Next Prime", () => { const p = nextUnmarkedPrime(); if (p) sievePrime(p); }, { primary: true }),
      ctx.btn("↺ Reset Grid", () => { sievedBy.fill(0); chosenPrimes.clear(); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3.2 (Preserved): Figurate Sums & Fibonacci Spiral
  function mountSequencesFigurate(ctx) {
    let mode = "triangular";
    let n = 5;

    const svg = ctx.svg("Figurate numbers and Fibonacci spiral", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 90;
    const barX1 = 550;
    const barY = 356;

    const nHandle = ctx.handle(handleLayer, barX0, barY, {
      color: "#0f7657",
      r: 13,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag term index n" },
      onDrag: {
        onMove: (px) => {
          const maxN = mode === "fibonacci" ? 8 : 10;
          const next = clamp(Math.round(1 + ((px - barX0) / (barX1 - barX0)) * (maxN - 1)), 1, maxN);
          if (next !== n) { n = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function fibList(count) {
      const arr = [];
      let a = 1, b = 1;
      for (let i = 0; i < count; i++) { arr.push(a); [a, b] = [b, a + b]; }
      return arr;
    }

    function render() {
      layer.replaceChildren();
      const maxN = mode === "fibonacci" ? 8 : 10;
      n = clamp(n, 1, maxN);

      if (mode === "triangular") {
        const tn = (n * (n + 1)) / 2;
        const step = 25;
        const cx = 210, cy = 62;
        for (let r = 1; r <= n; r++) {
          for (let c = 0; c < r; c++) {
            ctx.shape(layer, "circle", { cx: cx + (c - (r - 1) / 2) * step, cy: cy + (r - 1) * step, r: 9, fill: r === n ? "var(--m-orange)" : "var(--m-blue)" });
          }
        }
        ctx.shape(layer, "rect", { x: 374, y: 48, width: 226, height: 240, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
        ctx.shape(layer, "text", { x: 487, y: 92, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `T_${n} = 1 + 2 + … + ${n}`);
        ctx.shape(layer, "text", { x: 487, y: 138, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "var(--m-blue-ink)" }, `${tn}`);
        ctx.shape(layer, "text", { x: 487, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-green-ink)" }, `= ${n} × ${n + 1} / 2`);
        ctx.shape(layer, "text", { x: 487, y: 226, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Two triangles pack a");
        ctx.shape(layer, "text", { x: 487, y: 246, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, `${n} × (${n} + 1) rectangle!`);

        ctx.status(`Triangular number T_${n} = ${tn}.`, "good");
        addReadout(ctx, [["Term n", n], [`T_${n}`, tn, "var(--m-blue-ink)"], ["Formula", `${n}(${n + 1})/2 = ${tn}`]]);
      } else if (mode === "square") {
        const sn = n * n;
        const step = 24;
        const gx0 = 78, gy0 = 56;
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const shell = Math.max(r, c);
            ctx.shape(layer, "rect", { x: gx0 + c * step, y: gy0 + r * step, width: step - 3, height: step - 3, rx: 5, fill: shell === n - 1 ? "var(--m-orange)" : shell % 2 === 0 ? "var(--m-blue)" : "var(--m-green)" });
          }
        }
        ctx.shape(layer, "rect", { x: 374, y: 48, width: 226, height: 240, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
        ctx.shape(layer, "text", { x: 487, y: 92, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `S_${n} = ${n}² = ${sn}`);
        ctx.shape(layer, "text", { x: 487, y: 138, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--m-orange-ink)" }, `New L-layer = ${2 * n - 1}`);
        ctx.shape(layer, "text", { x: 487, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, `T_${n - 1} + T_${n} = ${(n * (n - 1)) / 2} + ${(n * (n + 1)) / 2}`);
        ctx.shape(layer, "text", { x: 487, y: 228, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-green-ink)" }, `= ${sn}`);

        ctx.status(`Square S_${n} = ${sn} = sum of first ${n} odd numbers.`, "good");
        addReadout(ctx, [["Side n", n], [`S_${n} = n²`, sn, "var(--m-green-ink)"], ["Latest Odd Layer", 2 * n - 1, "var(--m-orange-ink)"]]);
      } else {
        const fibs = fibList(n);
        const fills = ["var(--m-blue-soft)", "var(--m-gold-soft)", "var(--m-green-soft)", "var(--m-purple-soft)", "var(--m-orange-soft)", "var(--m-red-soft)"];
        const boxes = [{ x: 0, y: 0, s: fibs[0] }];
        let minX = 0, minY = 0, maxX = fibs[0], maxY = fibs[0];
        for (let i = 1; i < fibs.length; i++) {
          const s = fibs[i];
          const dir = i % 4;
          let bx = 0, by = 0;
          if (dir === 1) { bx = maxX; by = minY; maxX += s; }
          else if (dir === 2) { bx = minX; by = maxY; maxY += s; }
          else if (dir === 3) { bx = minX - s; by = minY; minX -= s; }
          else { bx = minX; by = minY - s; minY -= s; }
          boxes.push({ x: bx, y: by, s });
        }
        const totalW = maxX - minX;
        const totalH = maxY - minY;
        const scale = Math.min(340 / totalW, 256 / totalH);
        const ox = 46 + (340 - totalW * scale) / 2 - minX * scale;
        const oy = 38 + (256 - totalH * scale) / 2 - minY * scale;

        let spiralD = "";
        boxes.forEach((b, i) => {
          const sx = ox + b.x * scale;
          const sy = oy + b.y * scale;
          const ss = b.s * scale;
          ctx.shape(layer, "rect", { x: sx, y: sy, width: ss, height: ss, fill: fills[i % fills.length], stroke: "var(--m-svg-axis)", "stroke-width": 1.6 });
          if (ss >= 20) ctx.shape(layer, "text", { x: sx + ss / 2, y: sy + ss / 2 + 5, "text-anchor": "middle", "font-size": clamp(ss * 0.34, 11, 18), "font-weight": 900, fill: "var(--m-svg-ink)" }, String(b.s));
          const dir = i % 4;
          let x1 = sx, y1 = sy, x2 = sx, y2 = sy;
          if (dir === 0) { x1 = sx; y1 = sy + ss; x2 = sx + ss; y2 = sy; }
          else if (dir === 1) { x1 = sx; y1 = sy; x2 = sx + ss; y2 = sy + ss; }
          else if (dir === 2) { x1 = sx + ss; y1 = sy; x2 = sx; y2 = sy + ss; }
          else { x1 = sx + ss; y1 = sy + ss; x2 = sx; y2 = sy; }
          spiralD += (i === 0 ? `M${x1} ${y1}` : "") + ` A${ss} ${ss} 0 0 1 ${x2} ${y2}`;
        });
        if (spiralD) ctx.shape(layer, "path", { d: spiralD, fill: "none", stroke: "var(--m-gold-ink)", "stroke-width": 3, "stroke-linecap": "round" });

        ctx.shape(layer, "rect", { x: 406, y: 38, width: 206, height: 262, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
        ctx.shape(layer, "text", { x: 509, y: 74, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Fibonacci Tiles");
        ctx.shape(layer, "text", { x: 509, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, fibs.join(", "));
        const ratio = n >= 2 ? (fibs[n - 1] / fibs[n - 2]).toFixed(4) : "—";
        ctx.shape(layer, "text", { x: 509, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-gold-ink)" }, `Ratio: ${ratio}`);
        ctx.shape(layer, "text", { x: 509, y: 186, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Golden φ ≈ 1.6180");

        ctx.status(`F_${n} = ${fibs[n - 1]}, consecutive ratio → ${ratio}.`, "good");
        addReadout(ctx, [["Terms", n], [`F_${n}`, fibs[n - 1], "var(--m-blue-ink)"], ["F_n / F_{n-1}", ratio, "var(--m-gold-ink)"]]);
      }

      ctx.shape(layer, "line", { x1: barX0, y1: barY, x2: barX1, y2: barY, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(nHandle, barX0 + ((n - 1) / (maxN - 1)) * (barX1 - barX0), barY);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [["triangular", "Triangular T_n"], ["square", "Square S_n"], ["fibonacci", "Fibonacci F_n"]],
        "triangular",
        (v) => { mode = v; render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 Term", () => { n = Math.max(1, n - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Term", () => { n = Math.min(mode === "fibonacci" ? 8 : 10, n + 1); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3.3: Infinite Square Cut (Geometric Series)
  function mountGeometricSeriesTiles(ctx) {
    let ratioDen = 2; // 2 => 1/2, 3 => 1/3, 4 => 1/4
    let terms = 4;

    const svg = ctx.svg("Geometric series unit square tiling", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 96;
    const bx1 = 544;
    const hTerms = ctx.handle(handleLayer, bx0, 356, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag number of series terms 1 to 10" },
      onDrag: {
        onMove: (px) => {
          const nt = clamp(Math.round(1 + ((px - bx0) / (bx1 - bx0)) * 9), 1, 10);
          if (nt !== terms) { terms = nt; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const r = 1 / ratioDen;
      const limit = 1 / (1 - r);
      const colors = ["var(--m-blue-fill)", "var(--m-orange-fill)", "var(--m-green-fill)", "var(--m-purple-fill)", "var(--m-gold-fill)"];

      // Square dissection (for r = 1/2, 1/3, 1/4: bar/corner packing inside 280x280)
      const S0 = 276;
      const sx0 = 42;
      const sy0 = 36;
      ctx.shape(layer, "rect", { x: sx0, y: sy0, width: S0, height: S0, rx: 10, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-axis)", "stroke-width": 2 });

      if (ratioDen === 2) {
        let rx = sx0, ry = sy0, rw = S0, rh = S0;
        for (let k = 0; k < terms; k++) {
          const col = colors[k % colors.length];
          if (k % 2 === 0) {
            const w = rw / 2;
            ctx.shape(layer, "rect", { x: rx, y: ry, width: w, height: rh, fill: col, opacity: 0.94, stroke: "var(--m-svg-card)", "stroke-width": 1.6 });
            if (w > 26 && rh > 24) ctx.shape(layer, "text", { x: rx + w / 2, y: ry + rh / 2 + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--m-tile-ink)" }, `1/${1 << (k + 1)}`);
            rx += w;
            rw -= w;
          } else {
            const h = rh / 2;
            ctx.shape(layer, "rect", { x: rx, y: ry, width: rw, height: h, fill: col, opacity: 0.94, stroke: "var(--m-svg-card)", "stroke-width": 1.6 });
            if (rw > 26 && h > 22) ctx.shape(layer, "text", { x: rx + rw / 2, y: ry + h / 2 + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--m-tile-ink)" }, `1/${1 << (k + 1)}`);
            ry += h;
            rh -= h;
          }
        }
      } else {
        // General r = 1/d strip inside the square scaled to limit = 1/(1-r)
        let cursor = 0;
        for (let k = 0; k < terms; k++) {
          const termFrac = Math.pow(r, k + 1) * (ratioDen - 1); // normalized to 1
          const w = termFrac * S0;
          ctx.shape(layer, "rect", { x: sx0 + cursor, y: sy0, width: Math.max(1.5, w), height: S0, fill: colors[k % colors.length], opacity: 0.94, stroke: "var(--m-svg-card)", "stroke-width": 1.4 });
          cursor += w;
        }
      }

      // Partial sum calculation
      let sum = 0;
      for (let k = 1; k <= terms; k++) sum += Math.pow(r, k);
      const fullLimit = r / (1 - r); // sum_{k=1}^\infty r^k

      // Right info panel
      ctx.shape(layer, "rect", { x: 344, y: 36, width: 266, height: 276, rx: 16, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 477, y: 74, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `r = 1/${ratioDen},  n = ${terms} terms`);
      ctx.shape(layer, "text", { x: 477, y: 120, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-blue-ink)" }, `S_${terms} = ${sum.toFixed(5)}`);
      ctx.shape(layer, "text", { x: 477, y: 160, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--m-green-ink)" }, `Limit S_∞ = ${fullLimit.toFixed(5)}`);
      ctx.shape(layer, "text", { x: 477, y: 202, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--m-orange-ink)" }, `Gap left = ${(fullLimit - sum).toFixed(5)}`);
      ctx.shape(layer, "text", { x: 477, y: 248, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, `1 + r + r² + … = 1/(1−r) = ${limit.toFixed(3)}`);

      ctx.shape(layer, "line", { x1: bx0, y1: 356, x2: bx1, y2: 356, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hTerms, bx0 + ((terms - 1) / 9) * (bx1 - bx0), 356);

      ctx.status(`Adding ${terms} terms of (1/${ratioDen})^k reaches ${sum.toFixed(4)} → limit ${fullLimit.toFixed(4)}.`, "good");
      addReadout(ctx, [
        ["Ratio r", `1/${ratioDen}`],
        ["Terms n", terms],
        ["Partial Sum", sum.toFixed(5), "var(--m-blue-ink)"],
        ["Infinite Limit", fullLimit.toFixed(5), "var(--m-green-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [["2", "r = 1/2"], ["3", "r = 1/3"], ["4", "r = 1/4"]],
        "2",
        (v) => { ratioDen = Number(v); render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 Term", () => { terms = Math.max(1, terms - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Term", () => { terms = Math.min(10, terms + 1); ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  // 3.4: Pascal's Triangle & Binomial Quilt (uses StemEngines.prob)
  function mountPascalQuilt(ctx) {
    let modK = 2;
    let selectedRow = 5;
    const prob = window.StemEngines?.prob;
    const rows = prob?.pascalRows ? prob.pascalRows(9) : [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]];

    const svg = ctx.svg("Pascal triangle modular quilt", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const rowH = 38;
      const cellW = 46;
      rows.forEach((row, r) => {
        const y = 32 + r * rowH;
        const startX = 320 - (row.length * cellW) / 2 + cellW / 2;
        const isSel = r === selectedRow;
        if (isSel) {
          ctx.shape(layer, "rect", { x: startX - cellW / 2 - 8, y: y - 16, width: row.length * cellW + 16, height: 32, rx: 12, fill: "var(--m-gold-soft)", opacity: 0.55 });
        }
        row.forEach((val, c) => {
          const x = startX + c * cellW;
          const rem = val % modK;
          const div = rem === 0;
          const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Row ${r} choose ${c} equals ${val}` });
          ctx.shape(g, "circle", {
            cx: x,
            cy: y,
            r: 15.5,
            fill: div ? "var(--m-svg-panel)" : rem === 1 ? "var(--m-blue-fill)" : "var(--m-purple-fill)",
            stroke: isSel ? "var(--m-gold)" : "var(--m-svg-line)",
            "stroke-width": isSel ? 2.2 : 1.2,
          });
          ctx.shape(g, "text", { x, y: y + 4.5, "text-anchor": "middle", "font-size": val >= 100 ? 10 : 12, "font-weight": 800, fill: div ? "var(--m-svg-muted)" : "var(--m-tile-ink)" }, String(val));
          g.onclick = () => { selectedRow = r; ctx.sfx.pop(); render(); };
        });
      });

      const rowSum = Math.pow(2, selectedRow);
      if (ECommon?.callout) {
        ECommon.callout(ctx, layer, 320, 380, `Row ${selectedRow}: 2^${selectedRow} = ${rowSum} (mod ${modK})`, { fontSize: 11.5, padX: 20 });
      }
      ctx.status(`Row ${selectedRow} sums to 2^${selectedRow} = ${rowSum}. Mod ${modK} reveals fractal self-similarity!`, "good");
      addReadout(ctx, [
        ["Selected Row n", selectedRow],
        ["Row Sum 2^n", rowSum, "var(--m-blue-ink)"],
        ["Coloring", `nCr mod ${modK}`, "var(--m-purple-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [["2", "mod 2 (Sierpinski)"], ["3", "mod 3"], ["5", "mod 5"]],
        "2",
        (v) => { modK = Number(v); render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Row −1", () => { selectedRow = Math.max(0, selectedRow - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("Row +1", () => { selectedRow = Math.min(rows.length - 1, selectedRow + 1); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3.5: Gauss Rainbow Pairing (Arithmetic Series)
  function mountGaussBridge(ctx) {
    let n = 8;
    let step = 1;

    const svg = ctx.svg("Gauss arithmetic series rainbow pairing", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 96;
    const bx1 = 544;
    const hN = ctx.handle(handleLayer, bx0, 356, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag series length n from 2 to 12" },
      onDrag: {
        onMove: (px) => {
          const nn = clamp(Math.round(2 + ((px - bx0) / (bx1 - bx0)) * 10), 2, 12);
          if (nn !== n) { n = nn; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const terms = Array.from({ length: n }, (_, i) => 1 + i * step);
      const pairSum = terms[0] + terms[n - 1];
      const total = (n * pairSum) / 2;

      const x0 = 48;
      const w = 544;
      const dx = w / n;
      const baseY = 278;
      const maxTerm = terms[n - 1];

      // Stacked bars + mirror copy bars above to form rectangle
      terms.forEach((val, i) => {
        const bx = x0 + i * dx + 3;
        const bw = dx - 6;
        const bh = (val / pairSum) * 144;
        const revH = (terms[n - 1 - i] / pairSum) * 144;
        // Original blue bar from bottom
        ctx.shape(layer, "rect", { x: bx, y: baseY - bh, width: bw, height: bh, rx: 5, fill: "var(--m-blue)", opacity: 0.88 });
        // Paired inverted orange bar from top
        ctx.shape(layer, "rect", { x: bx, y: baseY - 148, width: bw, height: revH - 2, rx: 5, fill: "var(--m-orange)", opacity: 0.35, stroke: "var(--m-orange)", "stroke-width": 1.2 });
        ctx.shape(layer, "text", { x: bx + bw / 2, y: baseY + 20, "text-anchor": "middle", "font-size": n > 9 ? 11 : 13, "font-weight": 800, fill: "var(--m-svg-ink)" }, String(val));
      });

      // Rainbow arcs pairing opposite ends
      const pairs = Math.floor(n / 2);
      const arcCols = ["var(--m-green)", "var(--m-purple)", "var(--m-blue)", "var(--m-orange)"];
      for (let i = 0; i < pairs; i++) {
        const ax = x0 + (i + 0.5) * dx;
        const bx = x0 + (n - 1 - i + 0.5) * dx;
        const peak = 52 + i * 11;
        ctx.shape(layer, "path", { d: `M${ax} 126 Q320 ${peak} ${bx} 126`, fill: "none", stroke: arcCols[i % arcCols.length], "stroke-width": 2.4 });
      }

      ctx.shape(layer, "rect", { x: 140, y: 20, width: 360, height: 42, rx: 12, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 47, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `Pair Sum = ${pairSum}  |  S_${n} = ${n} × ${pairSum} / 2 = ${total}`);

      ctx.shape(layer, "line", { x1: bx0, y1: 356, x2: bx1, y2: 356, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hN, bx0 + ((n - 2) / 10) * (bx1 - bx0), 356);

      ctx.status(`Every outer-to-inner pair sums to ${pairSum}, so total = ${n} × ${pairSum} ÷ 2 = ${total}!`, "good");
      addReadout(ctx, [
        ["Terms n", n],
        ["First + Last", `${terms[0]} + ${terms[n - 1]} = ${pairSum}`, "var(--m-orange-ink)"],
        ["Series Sum", total, "var(--m-green-ink)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup([["1", "Step +1"], ["2", "Step +2 (Odds)"], ["3", "Step +3"]], "1", (v) => { step = Number(v); render(); }),
    );
    ctrlRow(ctx, [
      ctx.btn("−1 Term", () => { n = Math.max(2, n - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Term", () => { n = Math.min(12, n + 1); ctx.sfx.pop(); render(); }),
      ctx.btn("Gauss 10-pair", () => { n = 10; step = 1; ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  // 3.6: Roots of Unity Carousel
  function mountRootsOfUnity(ctx) {
    let n = 5;
    let kIdx = 1;

    const svg = ctx.svg("Complex roots of unity unit circle", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 220;
    const cy = 200;
    const R = 140;

    const hRoot = ctx.handle(handleLayer, cx + R, cy, {
      color: "#6d28d9",
      r: 12,
      hitR: 24,
      label: "ω",
      pulse: true,
      attrs: { "aria-label": "Drag around unit circle to pick root k" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(cy - py, px - cx);
          if (ang < 0) ang += Math.PI * 2;
          const nk = Math.round((ang / (Math.PI * 2)) * n) % n;
          if (nk !== kIdx) { kIdx = nk; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      kIdx = ((kIdx % n) + n) % n;

      // Axes & circle
      ctx.shape(layer, "line", { x1: cx - R - 24, y1: cy, x2: cx + R + 24, y2: cy, stroke: "var(--m-svg-line)", "stroke-width": 1.5 });
      ctx.shape(layer, "line", { x1: cx, y1: cy - R - 24, x2: cx, y2: cy + R + 24, stroke: "var(--m-svg-line)", "stroke-width": 1.5 });
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--m-svg-axis)", "stroke-width": 2 });

      const verts = [];
      for (let j = 0; j < n; j++) {
        const ang = (j / n) * Math.PI * 2;
        verts.push({ x: cx + R * Math.cos(ang), y: cy - R * Math.sin(ang), re: Math.cos(ang), im: Math.sin(ang) });
      }
      ctx.shape(layer, "polygon", { points: verts.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(" "), fill: "var(--m-purple-soft)", opacity: 0.35, stroke: "var(--m-purple)", "stroke-width": 2.2 });

      verts.forEach((v, j) => {
        ctx.shape(layer, "line", { x1: cx, y1: cy, x2: v.x, y2: v.y, stroke: j === kIdx ? "var(--m-orange)" : "var(--m-blue)", "stroke-width": j === kIdx ? 3 : 1.5, opacity: 0.85 });
        const dot = ctx.shape(layer, "circle", { cx: v.x, cy: v.y, r: j === kIdx ? 10 : 7, fill: j === kIdx ? "var(--m-orange)" : "var(--m-blue)", class: "m-clickable" });
        dot.onclick = () => { kIdx = j; ctx.sfx.pop(); render(); };
      });

      const active = verts[kIdx];
      moveHandle(hRoot, active.x, active.y);

      const deg = Math.round((kIdx / n) * 360);
      ctx.shape(layer, "rect", { x: 400, y: 42, width: 216, height: 316, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 508, y: 82, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `z^${n} = 1`);
      ctx.shape(layer, "text", { x: 508, y: 120, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-orange-ink)" }, `ω^${kIdx}  (${deg}°)`);
      ctx.shape(layer, "text", { x: 508, y: 160, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, `${active.re.toFixed(2)} ${active.im >= 0 ? "+" : "−"} ${Math.abs(active.im).toFixed(2)}i`);
      ctx.shape(layer, "text", { x: 508, y: 206, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-green-ink)" }, `(ω^${kIdx})^${n} = 1.00`);
      ctx.shape(layer, "text", { x: 508, y: 254, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Vector balance:");
      ctx.shape(layer, "text", { x: 508, y: 276, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--m-purple-ink)" }, "Σ ω^j = 0.00");

      ctx.status(`${n}th roots of unity form a regular ${n}-gon! Rotating by ${Math.round(360 / n)}° n times returns to 1.`, "good");
      addReadout(ctx, [
        ["Degree n", n],
        ["Active Root", `ω^${kIdx} (${deg}°)`],
        ["Value", `${active.re.toFixed(3)} + ${active.im.toFixed(3)}i`],
      ]);
    }

    ctx.controls.append(ctx.chipGroup([["3", "n=3"], ["4", "n=4"], ["5", "n=5"], ["6", "n=6"], ["8", "n=8"]], "5", (v) => { n = Number(v); render(); }));
    ctrlRow(ctx, [
      ctx.btn("Spin ×ω", () => { kIdx = (kIdx + 1) % n; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Power ^n", () => { kIdx = 0; ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  // 3.7: Modular Squares & Quadratic Residues
  function mountQuadraticResidues(ctx) {
    let p = 7;
    let x = 2;

    const svg = ctx.svg("Quadratic residues mod p", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const sqs = new Set();
      for (let k = 1; k < p; k++) sqs.add((k * k) % p);
      const y = (x * x) % p;

      const cx = 200, cy = 200, R = 140;
      ctx.shape(layer, "circle", { cx, cy, r: R + 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });

      const pos = (k) => {
        const ang = (k / p) * Math.PI * 2 - Math.PI / 2;
        return { x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang) };
      };

      // Chord from every k to k^2 mod p
      for (let k = 0; k < p; k++) {
        const p1 = pos(k);
        const p2 = pos((k * k) % p);
        const isAct = k === x;
        ctx.shape(layer, "line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: isAct ? "var(--m-orange)" : "var(--m-blue)", "stroke-width": isAct ? 3.5 : 1.4, opacity: isAct ? 1 : 0.45 });
      }

      for (let k = 0; k < p; k++) {
        const pt = pos(k);
        const isQR = sqs.has(k);
        const isX = k === x;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Choose x = ${k}` });
        ctx.shape(g, "circle", { cx: pt.x, cy: pt.y, r: isX ? 17 : 14, fill: isQR ? "var(--m-green-fill)" : "var(--m-svg-card)", stroke: isX ? "var(--m-orange)" : "var(--m-svg-axis)", "stroke-width": isX ? 3.5 : 1.8 });
        ctx.shape(g, "text", { x: pt.x, y: pt.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: isQR ? "var(--m-tile-ink)" : "var(--m-svg-ink)" }, String(k));
        g.onclick = () => { x = k; ctx.sfx.pop(); render(); };
      }

      const qrList = [...sqs].sort((a, b) => a - b);
      ctx.shape(layer, "rect", { x: 394, y: 42, width: 222, height: 316, rx: 18, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 505, y: 82, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${x}² ≡ ${y} (mod ${p})`);
      ctx.shape(layer, "text", { x: 505, y: 126, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-green-ink)" }, `Quadratic Residues (${qrList.length}):`);
      ctx.shape(layer, "text", { x: 505, y: 152, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--m-green-ink)" }, qrList.join(", "));
      ctx.shape(layer, "text", { x: 505, y: 204, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, `Notice (p−1)/2 = ${(p - 1) / 2}`);
      ctx.shape(layer, "text", { x: 505, y: 226, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "nonzero squares exist!");
      ctx.shape(layer, "text", { x: 505, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--m-blue-ink)" }, `(${p}−${x})² ≡ ${y} also!`);

      ctx.status(`In mod ${p}, exactly ${(p - 1) / 2} nonzero remainders are squares!`, "good");
      addReadout(ctx, [
        ["Prime p", p],
        ["x² mod p", `${x}² ≡ ${y}`, "var(--m-orange-ink)"],
        ["Nonzero Squares", qrList.join(", "), "var(--m-green-ink)"],
      ]);
    }

    ctx.controls.append(ctx.chipGroup([["5", "mod 5"], ["7", "mod 7"], ["11", "mod 11"], ["13", "mod 13"]], "7", (v) => { p = Number(v); x = Math.min(x, p - 1); render(); }));
    ctrlRow(ctx, [
      ctx.btn("Next x", () => { x = (x + 1) % p; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Opposite −x", () => { x = (p - x) % p; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 3.8: Telescoping Sum Canceler
  function mountTelescopingLadder(ctx) {
    let N = 5;
    let collapse = false;

    const svg = ctx.svg("Telescoping sum canceler", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 96, bx1 = 544;
    const hN = ctx.handle(handleLayer, bx0, 358, {
      color: "#0f7657",
      r: 13,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag telescoping upper bound N from 2 to 10" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(2 + ((px - bx0) / (bx1 - bx0)) * 8), 2, 10);
          if (next !== N) { N = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const rowH = Math.min(28, 240 / N);
      const midX = 320;
      const scale = 200;

      ctx.shape(layer, "line", { x1: midX, y1: 30, x2: midX, y2: 300, stroke: "var(--m-svg-axis)", "stroke-width": 2 });
      for (let k = 1; k <= N; k++) {
        const y = 36 + (k - 1) * (rowH + 4);
        const wPos = (1 / k) * scale;
        const wNeg = (1 / (k + 1)) * scale;
        const cancelledTop = collapse && k > 1;
        const cancelledBot = collapse && k < N;

        ctx.shape(layer, "rect", { x: midX, y, width: wPos, height: rowH - 4, rx: 5, fill: cancelledTop ? "var(--m-svg-line)" : "var(--m-blue)", opacity: cancelledTop ? 0.35 : 0.88 });
        ctx.shape(layer, "text", { x: midX + wPos + 8, y: y + rowH * 0.52, "font-size": 11.5, "font-weight": 800, fill: cancelledTop ? "var(--m-svg-muted)" : "var(--m-blue-ink)" }, `+1/${k}`);

        ctx.shape(layer, "rect", { x: midX - wNeg, y, width: wNeg, height: rowH - 4, rx: 5, fill: cancelledBot ? "var(--m-svg-line)" : "var(--m-orange)", opacity: cancelledBot ? 0.35 : 0.88 });
        ctx.shape(layer, "text", { x: midX - wNeg - 8, y: y + rowH * 0.52, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: cancelledBot ? "var(--m-svg-muted)" : "var(--m-orange-ink)" }, `−1/${k + 1}`);
      }

      const exactFrac = `${N}/${N + 1}`;
      const exactVal = (N / (N + 1)).toFixed(4);
      ctx.shape(layer, "rect", { x: 110, y: 294, width: 420, height: 38, rx: 12, fill: "var(--m-green-soft)", stroke: "var(--m-green)" });
      ctx.shape(layer, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 15.5, "font-weight": 900, fill: "var(--m-green-ink)" }, `Surviving sum = 1 − 1/${N + 1} = ${exactFrac} ≈ ${exactVal}`);

      ctx.shape(layer, "line", { x1: bx0, y1: 358, x2: bx1, y2: 358, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hN, bx0 + ((N - 2) / 8) * (bx1 - bx0), 358);

      ctx.status(collapse ? `All middle pairs vanished! Only 1 − 1/${N + 1} = ${exactFrac} survives.` : `Tap Collapse Pairs to cancel matching inner fractions!`, "good");
      addReadout(ctx, [
        ["Terms N", N],
        ["Leftover", `1 − 1/${N + 1} = ${exactFrac}`, "var(--m-green-ink)"],
        ["Decimal", exactVal],
      ]);
    }

    const colBtn = ctx.btn("Collapse Pairs", () => {
      collapse = !collapse;
      colBtn.textContent = collapse ? "Show All" : "Collapse Pairs";
      colBtn.setAttribute("aria-pressed", String(collapse));
      ctx.sfx.whoosh();
      render();
    }, { primary: true, pressed: collapse });
    ctrlRow(ctx, [
      colBtn,
      ctx.btn("−1 N", () => { N = Math.max(2, N - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 N", () => { N = Math.min(10, N + 1); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  S.registerUnit("math", "u3-primes-sequences", [
    {
      id: "prime-sieve-eratosthenes",
      tier: "hs",
      icon: "🕸️",
      title: "Prime Sieve of Eratosthenes",
      prompt: "Tap 2, 3, 5, and 7 to sweep all their multiples off the 100-chart and uncover every prime!",
      speech: {
        en: "Sweep out multiples of 2, 3, 5, and 7 to uncover every prime up to 100!",
        fr: "Élimine les multiples de 2, 3, 5 et 7 pour révéler tous les nombres premiers!",
        zh: "划掉2、3、5、7的倍数，用埃拉托色尼筛法找出100以内的全部质数！",
        yue: "劃走2、3、5、7嘅倍數，用埃拉托斯特尼篩法搵出100以內所有質數！",
      },
      biggerIdea: {
        summary: "Instead of testing every number one by one, Eratosthenes sifted multiples like flour through a sieve—leaving pure primes shining behind.",
        formula: "Every composite n ≤ N has a prime factor p ≤ √N  (√100 = 10)",
        note: "Because the next prime 11 satisfies 11² = 121 > 100, sweeping up to 7 guarantees all remaining numbers are prime.",
      },
      mount: (ctx) => mountPrimeSieve(wrapCtx(ctx)),
    },
    {
      id: "sequences-figurate",
      tier: "hs",
      icon: "🐚",
      title: "Figurate Sums & Fibonacci Spiral",
      prompt: "Switch between Triangular dots, Square shells, and Fibonacci tiles—drag n to see shapes sum!",
      speech: {
        en: "Explore triangular numbers, square shells, and the Fibonacci golden ratio!",
        fr: "Explore les nombres triangulaires, carrés et la spirale de Fibonacci!",
        zh: "探索三角形数、正方形数和斐波那契黄金螺线！",
        yue: "探索三角形數、正方形數同斐波那契黃金螺線！",
      },
      biggerIdea: {
        summary: "Numbers have secret geometry! Stacking rows makes triangles, wrapping L-layers builds squares, and tiling previous squares spirals toward the golden ratio.",
        formula: "T_n = n(n+1)/2   |   S_n = n² = T_{n-1} + T_n   |   F_{n+1}/F_n → φ ≈ 1.618",
        note: "Visual proofs turn algebra summations into patterns you can see at once.",
      },
      mount: (ctx) => mountSequencesFigurate(wrapCtx(ctx)),
    },
    {
      id: "geometric-series-tiles",
      tier: "hs",
      icon: "📐",
      title: "Infinite Square Cut (Geometric Series)",
      prompt: "Pick ratio r and step n to watch nested colored tiles fill up to a / (1 − r)!",
      speech: {
        en: "Pack infinitely many shrinking tiles into one finite square!",
        fr: "Empile une infinité de tuiles qui rétrécissent dans un seul carré fini!",
        zh: "把无穷多个不断变小的色块装进一个有限的正方形里！",
        yue: "將無窮多個越縮越細嘅色塊裝入一個有限嘅正方形入面！",
      },
      biggerIdea: {
        summary: "Even though you keep adding new pieces forever, each piece shrinks fast enough that the total area never overflows its neat geometric limit!",
        formula: "Σ_{k=1}^{∞} r^k = r / (1 − r)   (|r| < 1)",
        note: "At r = 1/2, the infinite sum 1/2 + 1/4 + 1/8 + … fills the entire 1×1 square!",
      },
      mount: (ctx) => mountGeometricSeriesTiles(wrapCtx(ctx)),
    },
    {
      id: "pascal-binomial-quilt",
      tier: "hs",
      icon: "🔺",
      title: "Pascal's Triangle & Binomial Quilt",
      prompt: "Switch mod k coloring on Pascal's triangle to uncover Sierpinski fractals and 2^n row sums!",
      speech: {
        en: "Color Pascal's triangle by remainders to reveal Sierpinski fractal patterns!",
        fr: "Colorie le triangle de Pascal modulo k pour révéler la fractale de Sierpinski!",
        zh: "按余数给杨辉三角染色，发现隐藏的谢尔宾斯基分形图案！",
        yue: "按餘數幫帕斯卡三角形上色，搵出隱藏嘅謝爾賓斯基分形圖案！",
      },
      biggerIdea: {
        summary: "Each entry in Pascal's triangle adds the two numbers directly above it, counting binomial combinations C(n, k). Coloring odd entries paints a glowing fractal!",
        formula: "C(n, k) = C(n−1, k−1) + C(n−1, k)   |   Σ_{k=0}^n C(n, k) = 2^n",
        note: "Rows 0 through 4 mirror the digits of 11^n = 1, 11, 121, 1331, 14641.",
      },
      mount: (ctx) => mountPascalQuilt(wrapCtx(ctx)),
    },
    {
      id: "arithmetic-gauss-bridge",
      tier: "hs",
      icon: "🌈",
      title: "Gauss Rainbow Pairing",
      prompt: "Drag length n and step d to pair opposite ends of an arithmetic series into equal sums!",
      speech: {
        en: "Pair the first and last numbers like young Gauss to sum arithmetic series in one glance!",
        fr: "Associe le premier et le dernier terme comme Gauss pour sommer en un clin d'œil!",
        zh: "像高斯一样首尾配对，一眼算出等差数列的全部总和！",
        yue: "好似高斯咁首尾配對，一眼計出等差數列嘅總和！",
      },
      biggerIdea: {
        summary: "Flipping a staircase upside down and stacking it onto itself creates a flat rectangle where every column has the exact same height!",
        formula: "S_n = n · (a_1 + a_n) / 2",
        note: "That is why 1 + 2 + … + 100 = 100 × 101 / 2 = 5050 in seconds.",
      },
      mount: (ctx) => mountGaussBridge(wrapCtx(ctx)),
    },
    {
      id: "complex-roots-unity",
      tier: "hs",
      icon: "🎡",
      title: "Roots of Unity Carousel",
      prompt: "Step degree n and spin the wheel handle to watch z^n = 1 form regular polygons on the unit circle!",
      speech: {
        en: "Spin around the unit circle to see complex roots of unity form symmetric polygons!",
        fr: "Tourne sur le cercle unité pour voir les racines de l'unité former des polygones!",
        zh: "在单位圆上旋转，看n次单位根怎样排出完美的正多边形！",
        yue: "喺單位圓上旋轉，睇下n次單位根點樣排出完美正多邊形！",
      },
      biggerIdea: {
        summary: "Solutions to z^n = 1 sit evenly spaced around the unit circle at angles 2πk/n—their vectors balance perfectly to zero at the center!",
        formula: "ω_k = cos(2πk/n) + i·sin(2πk/n),   Σ_{k=0}^{n-1} ω_k = 0",
        note: "These roots are the building blocks of the Fast Fourier Transform (FFT).",
      },
      mount: (ctx) => mountRootsOfUnity(wrapCtx(ctx)),
    },
    {
      id: "quadratic-residues-parabola",
      tier: "hs",
      icon: "🎯",
      title: "Modular Squares & Residues",
      prompt: "Pick prime p and drag x to fold x² around the modular circle and spot quadratic residues!",
      speech: {
        en: "Square numbers around a prime clock to see which remainders are quadratic residues!",
        fr: "Élève au carré sur une horloge première pour découvrir les résidus quadratiques!",
        zh: "在素数时钟上计算平方数，看看哪些余数会成为二次剩余！",
        yue: "喺質數時鐘上面計平方數，睇下邊啲餘數會成為二次剩餘！",
      },
      biggerIdea: {
        summary: "Because x² ≡ (p − x)² (mod p), pairs fold onto the same green target—so exactly half of the nonzero clock hours are modular squares!",
        formula: "x² ≡ (p − x)² (mod p)  ⇒  (p−1)/2 nonzero quadratic residues",
        note: "Testing whether a number is a square mod p unlocks quadratic reciprocity and cryptography.",
      },
      mount: (ctx) => mountQuadraticResidues(wrapCtx(ctx)),
    },
    {
      id: "telescoping-difference-ladder",
      tier: "hs",
      icon: "🔭",
      title: "Telescoping Sum Canceler",
      prompt: "Drag N to watch inner +1/k and −1/k bars cancel cleanly, leaving only the two ends!",
      speech: {
        en: "Collapse matching positive and negative fractions in a telescoping sum!",
        fr: "Fais s'annuler les termes intermédiaires d'une somme télescopique!",
        zh: "让中间一正一负的分数互相抵消，体验神奇的裂项相消！",
        yue: "俾中間一正一負嘅分數互相抵消，體驗神奇嘅裂項相消！",
      },
      biggerIdea: {
        summary: "Like a spyglass folding shut, every −1/k term meets the next +1/k term and cancels out—leaving only the first and very last pieces!",
        formula: "Σ_{k=1}^N (1/k − 1/(k+1)) = 1 − 1/(N+1) = N/(N+1)",
        note: "Telescoping is the discrete cousin of the Fundamental Theorem of Calculus!",
      },
      mount: (ctx) => mountTelescopingLadder(wrapCtx(ctx)),
    },
  ]);
})();
