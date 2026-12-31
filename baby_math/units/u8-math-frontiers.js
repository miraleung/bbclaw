/* Unit 8 (Extra Material): Frontiers, Cross-Disciplinary Case Studies & Challenge Labs (9 chapters across 3-6..PhD). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMathKit;
  const ECommon = window.StemEngines?.common;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, isPrime, playTone } = K;

  // 8.1 (3-6 Extra): Magic 3x3 Lo Shu Square Swap Lab
  function mountMagicSquare(ctx) {
    let grid = [8, 1, 6, 3, 5, 7, 4, 2, 9]; // swap 2 and 9 to solve!
    let picked = -1;

    const svg = ctx.svg("Magic 3 by 3 Lo Shu square", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function lineSums() {
      const r0 = grid[0] + grid[1] + grid[2];
      const r1 = grid[3] + grid[4] + grid[5];
      const r2 = grid[6] + grid[7] + grid[8];
      const c0 = grid[0] + grid[3] + grid[6];
      const c1 = grid[1] + grid[4] + grid[7];
      const c2 = grid[2] + grid[5] + grid[8];
      const d1 = grid[0] + grid[4] + grid[8];
      const d2 = grid[2] + grid[4] + grid[6];
      return { rows: [r0, r1, r2], cols: [c0, c1, c2], diags: [d1, d2] };
    }

    function render() {
      layer.replaceChildren();
      const sums = lineSums();
      const solved = [...sums.rows, ...sums.cols, ...sums.diags].every((s) => s === 15);
      const cell = 92, gx0 = 148, gy0 = 42;

      for (let i = 0; i < 9; i++) {
        const r = Math.floor(i / 3), c = i % 3;
        const x = gx0 + c * cell, y = gy0 + r * cell;
        const isPick = i === picked;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Tile ${grid[i]}` });
        ctx.shape(g, "rect", {
          x: x + 4,
          y: y + 4,
          width: cell - 8,
          height: cell - 8,
          rx: 16,
          fill: solved ? "var(--m-green-soft)" : isPick ? "var(--m-orange-soft)" : "var(--m-blue-soft)",
          stroke: solved ? "var(--m-green)" : isPick ? "var(--m-orange)" : "var(--m-blue)",
          "stroke-width": isPick ? 4 : 2.2,
        });
        ctx.shape(g, "text", { x: x + cell / 2, y: y + cell / 2 + 11, "text-anchor": "middle", "font-size": 32, "font-weight": 900, fill: "var(--m-svg-ink)" }, String(grid[i]));
        g.onclick = () => {
          if (picked === -1) { picked = i; ctx.sfx.pop(); }
          else if (picked === i) { picked = -1; ctx.sfx.pop(); }
          else {
            [grid[picked], grid[i]] = [grid[i], grid[picked]];
            picked = -1;
            const nowSums = lineSums();
            const ok = [...nowSums.rows, ...nowSums.cols, ...nowSums.diags].every((s) => s === 15);
            if (ok) ctx.sfx.win(); else ctx.sfx.whoosh();
          }
          render();
        };
      }

      // Row sums on right, Col sums on bottom
      sums.rows.forEach((s, r) => {
        ctx.shape(layer, "circle", { cx: gx0 + 3 * cell + 34, cy: gy0 + r * cell + cell / 2, r: 19, fill: s === 15 ? "var(--m-green-fill)" : "var(--m-orange-fill)" });
        ctx.shape(layer, "text", { x: gx0 + 3 * cell + 34, y: gy0 + r * cell + cell / 2 + 6, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-tile-ink)" }, String(s));
      });
      sums.cols.forEach((s, c) => {
        ctx.shape(layer, "circle", { cx: gx0 + c * cell + cell / 2, cy: gy0 + 3 * cell + 34, r: 19, fill: s === 15 ? "var(--m-green-fill)" : "var(--m-orange-fill)" });
        ctx.shape(layer, "text", { x: gx0 + c * cell + cell / 2, y: gy0 + 3 * cell + 34 + 6, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-tile-ink)" }, String(s));
      });

      ctx.status(solved ? "Magic! Every row, column, and diagonal equals 15!" : "Tap two tiles to swap them until all sums turn green 15!", solved ? "good" : "");
      addReadout(ctx, [["Rows", sums.rows.join(", ")], ["Columns", sums.cols.join(", ")], ["Diagonals", sums.diags.join(", "), solved ? "var(--m-green-ink)" : "var(--m-orange-ink)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("Solve Lo Shu", () => { grid = [8, 1, 6, 3, 5, 7, 4, 9, 2]; picked = -1; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Shuffle Puzzle", () => { grid = [8, 1, 6, 3, 5, 7, 4, 2, 9]; picked = -1; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 8.2 (7-12 Extra): Collatz 3n + 1 Hailstones
  function mountCollatzTree(ctx) {
    let seed = 27;

    const svg = ctx.svg("Collatz 3n plus 1 hailstone flight", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 70, bx1 = 570;
    const hSeed = ctx.handle(handleLayer, bx0, 358, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag Collatz starting seed n from 2 to 50" },
      onDrag: {
        onMove: (px) => {
          const ns = clamp(Math.round(2 + ((px - bx0) / (bx1 - bx0)) * 48), 2, 50);
          if (ns !== seed) { seed = ns; ctx.sfx.pop(); render(); }
        },
      },
    });

    function collatzSeq(n) {
      const seq = [n];
      let cur = n, guard = 0;
      while (cur !== 1 && guard < 160) {
        cur = cur % 2 === 0 ? cur / 2 : 3 * cur + 1;
        seq.push(cur);
        guard++;
      }
      return seq;
    }

    function render() {
      layer.replaceChildren();
      const seq = collatzSeq(seed);
      const peak = Math.max(...seq);
      const map = ECommon.axes(ctx, layer, { x: 64, y: 24, w: 530, h: 290 }, { x: [0, Math.max(5, seq.length - 1)], y: [0, Math.max(20, peak)] }, { xLabel: "Step", yLabel: "Value" });

      const d = seq.map((v, i) => `${i === 0 ? "M" : "L"}${map.toSvgX(i).toFixed(1)},${map.toSvgY(v).toFixed(1)}`).join(" ");
      ctx.shape(layer, "path", { d, fill: "none", stroke: "var(--m-blue)", "stroke-width": 2.4 });
      seq.forEach((v, i) => {
        if (seq.length <= 35 || v === peak || i === 0 || i === seq.length - 1) {
          ctx.shape(layer, "circle", { cx: map.toSvgX(i), cy: map.toSvgY(v), r: v === peak ? 6 : 3.5, fill: v === peak ? "var(--m-orange)" : "var(--m-green)" });
        }
      });

      ECommon.callout(ctx, layer, 456, 52, `Seed ${seed}: ${seq.length - 1} steps (Peak ${peak})`, { fontSize: 11.5, padX: 16 });

      ctx.shape(layer, "line", { x1: bx0, y1: 358, x2: bx1, y2: 358, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hSeed, bx0 + ((seed - 2) / 48) * (bx1 - bx0), 358);

      ctx.status(`Seed ${seed} reaches 1 in ${seq.length - 1} hailstone steps (max ${peak})!`, "good");
      addReadout(ctx, [["Start Seed", seed], ["Stopping Steps", seq.length - 1, "var(--m-blue-ink)"], ["Peak Altitude", peak, "var(--m-orange-ink)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("Seed 7", () => { seed = 7; ctx.sfx.pop(); render(); }),
      ctx.btn("Seed 27 (Wild!)", () => { seed = 27; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Seed 31", () => { seed = 31; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 8.3 (hs Extra): Musical Just-Intonation & Farey Mediants
  function mountMusicalFarey(ctx) {
    const intervals = [
      { n: 1, d: 1, name: "Unison" },
      { n: 5, d: 4, name: "Major 3rd" },
      { n: 4, d: 3, name: "Perfect 4th" },
      { n: 3, d: 2, name: "Perfect 5th" },
      { n: 5, d: 3, name: "Major 6th" },
      { n: 2, d: 1, name: "Octave" },
    ];
    let leftIdx = 0; // 1/1
    let rightIdx = 3; // 3/2

    const svg = ctx.svg("Musical harmonies and Farey mediants", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const A = intervals[leftIdx];
      const B = intervals[rightIdx];
      const medN = A.n + B.n;
      const medD = A.d + B.d;
      const medVal = medN / medD;

      ctx.shape(layer, "rect", { x: 32, y: 26, width: 576, height: 158, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Tap any Just-Intonation Ratio to Hear & Compare");

      intervals.forEach((iv, i) => {
        const bx = 46 + i * 92;
        const isL = i === leftIdx, isR = i === rightIdx;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `${iv.name} ${iv.n}:${iv.d}` });
        ctx.shape(g, "rect", { x: bx, y: 78, width: 82, height: 86, rx: 12, fill: isL ? "var(--m-blue-soft)" : isR ? "var(--m-orange-soft)" : "var(--m-svg-card)", stroke: isL ? "var(--m-blue)" : isR ? "var(--m-orange)" : "var(--m-svg-line)", "stroke-width": isL || isR ? 2.5 : 1.3 });
        ctx.shape(g, "text", { x: bx + 41, y: 118, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${iv.n}/${iv.d}`);
        ctx.shape(g, "text", { x: bx + 41, y: 146, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--m-svg-muted)" }, iv.name);
        g.onclick = () => {
          rightIdx = i;
          playTone(261.63, 0.35, 0);
          playTone(261.63 * (iv.n / iv.d), 0.35, 0.04);
          render();
        };
      });

      // Farey Mediant card
      ctx.shape(layer, "rect", { x: 48, y: 210, width: 544, height: 156, rx: 18, fill: "var(--m-green-soft)", stroke: "var(--m-green)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 250, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-green-ink)" }, `Farey Mediant: (${A.n}/${A.d}) ⊕ (${B.n}/${B.d}) = ${medN}/${medD} ≈ ${medVal.toFixed(4)}`);
      ctx.shape(layer, "text", { x: 320, y: 290, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-svg-ink)" }, `${(A.n / A.d).toFixed(3)}  <  ${medVal.toFixed(3)}  <  ${(B.n / B.d).toFixed(3)}`);
      ctx.shape(layer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "String lengths in small integer ratios ring cleanest together!");

      ctx.status(`Interval ${B.n}:${B.d} (${B.name}) — Farey mediant with ${A.n}:${A.d} gives ${medN}/${medD}!`, "good");
      addReadout(ctx, [["Left Ratio", `${A.n}:${A.d}`], ["Right Ratio", `${B.n}:${B.d} (${B.name})`], ["Farey Mediant", `${medN}/${medD}`, "var(--m-green-ink)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔊 Play Interval", () => {
        const iv = intervals[rightIdx];
        playTone(261.63, 0.4, 0);
        playTone(261.63 * (iv.n / iv.d), 0.4, 0.05);
      }, { primary: true }),
      ctx.btn("🔊 Play Mediant", () => {
        const A = intervals[leftIdx], B = intervals[rightIdx];
        playTone(261.63, 0.4, 0);
        playTone(261.63 * ((A.n + B.n) / (A.d + B.d)), 0.4, 0.05);
      }),
    ]);

    render();
  }

  // 8.4 (ug Extra): Gregorian Leap-Year Continued Fractions
  function mountLeapYearCF(ctx) {
    const tropicalFrac = 0.24219; // 365.24219 days
    const rules = [
      { id: "julian", name: "Julian (1/4)", num: 1, den: 4, desc: "Every 4th year = 365.25000 d" },
      { id: "cf2", name: "CF 7/29", num: 7, den: 29, desc: "2nd convergent = 365.24138 d" },
      { id: "persian", name: "Omar Khayyam (8/33)", num: 8, den: 33, desc: "3rd convergent = 365.24242 d" },
      { id: "gregorian", name: "Gregorian (97/400)", num: 97, den: 400, desc: "Modern rule = 365.24250 d" },
    ];
    let sel = 3;

    const svg = ctx.svg("Gregorian leap year continued fraction", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const map = ECommon.axes(ctx, layer, { x: 64, y: 24, w: 540, h: 250 }, { x: [-35, 400], y: [-4.5, 4.5] }, { xLabel: "Years", yLabel: "Drift (days)", yStep: 2 });

      rules.forEach((r, idx) => {
        const rate = r.num / r.den - tropicalFrac;
        const x2 = 400;
        const y2 = clamp(rate * x2, -4, 4);
        const isSel = idx === sel;
        const cols = ["var(--m-red)", "var(--m-orange)", "var(--m-green)", "var(--m-blue)"];
        ctx.shape(layer, "line", { x1: map.toSvgX(0), y1: map.toSvgY(0), x2: map.toSvgX(x2), y2: map.toSvgY(y2), stroke: cols[idx], "stroke-width": isSel ? 4 : 1.8, opacity: isSel ? 1 : 0.45 });
      });

      const active = rules[sel];
      const drift400 = (active.num / active.den - tropicalFrac) * 400;
      const yearsPerDay = Math.abs(1 / (active.num / active.den - tropicalFrac));

      ctx.shape(layer, "rect", { x: 48, y: 294, width: 544, height: 84, rx: 14, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 326, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${active.name}: ${active.desc}`);
      ctx.shape(layer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-green-ink)" }, `400-yr drift = ${drift400 >= 0 ? "+" : ""}${drift400.toFixed(2)} days  (1 day every ${Math.round(yearsPerDay)} yrs)`);

      ctx.status(`${active.name} drifts only 1 day every ${Math.round(yearsPerDay)} years!`, "good");
      addReadout(ctx, [["Rule", active.name], ["Exact Tropical", "365.24219 d"], ["Rule Average", (365 + active.num / active.den).toFixed(5) + " d"], ["1-Day Drift", `${Math.round(yearsPerDay)} yrs`]]);
    }

    ctx.controls.append(ctx.chipGroup(rules.map((r, i) => [String(i), r.name]), "3", (v) => { sel = Number(v); render(); }));
    render();
  }

  // 8.5 (ms Extra): Reed-Solomon Erasure Recovery mod 11
  function mountReedSolomon(ctx) {
    const p = 11;
    // Message polynomial P(x) = a0 + a1*x + a2*x^2 mod 11
    let coeffs = [2, 3, 1];
    const erased = new Set([1, 3]); // up to 2 packets erased out of 5!

    const svg = ctx.svg("Reed-Solomon erasure error correction", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function evalPoly(x) {
      return (coeffs[0] + coeffs[1] * x + coeffs[2] * x * x) % p;
    }

    function modInv(v) {
      const a = ((v % p) + p) % p;
      for (let k = 1; k < p; k++) if ((a * k) % p === 1) return k;
      return 1;
    }

    function lagrangeRecover(pts) {
      // Recover P(0), P'(0), etc. by evaluating at x=0,1,2 from 3 surviving points
      const evalAt = (x) => {
        let sum = 0;
        for (let i = 0; i < 3; i++) {
          let num = 1, den = 1;
          for (let j = 0; j < 3; j++) {
            if (i === j) continue;
            num = (num * ((x - pts[j].x + p) % p)) % p;
            den = (den * ((pts[i].x - pts[j].x + p) % p)) % p;
          }
          sum = (sum + pts[i].y * num * modInv(den)) % p;
        }
        return (sum + p) % p;
      };
      return [evalAt(0), evalAt(1), evalAt(2)];
    }

    function render() {
      layer.replaceChildren();
      const packets = [0, 1, 2, 3, 4].map((x) => ({ x, y: evalPoly(x) }));
      const surviving = packets.filter((pk) => !erased.has(pk.x));
      const recoverable = surviving.length >= 3;

      ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `Tap any packet to erase/restore (Need ≥ 3 of 5 packets!)`);

      packets.forEach((pk, idx) => {
        const bx = 44 + idx * 114;
        const isLost = erased.has(pk.x);
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Packet x=${pk.x}` });
        ctx.shape(g, "rect", { x: bx, y: 74, width: 98, height: 122, rx: 14, fill: isLost ? "var(--m-red-soft)" : "var(--m-blue-soft)", stroke: isLost ? "var(--m-red)" : "var(--m-blue)", "stroke-width": 2.4, "stroke-dasharray": isLost ? "5 4" : "none" });
        ctx.shape(g, "text", { x: bx + 49, y: 106, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-svg-muted)" }, `Packet x=${pk.x}`);
        ctx.shape(g, "text", { x: bx + 49, y: 158, "text-anchor": "middle", "font-size": 30, "font-weight": 900, fill: isLost ? "var(--m-red-ink)" : "var(--m-blue-ink)" }, isLost ? "??" : String(pk.y));
        g.onclick = () => {
          if (erased.has(pk.x)) erased.delete(pk.x);
          else erased.add(pk.x);
          ctx.sfx.pop();
          render();
        };
      });

      ctx.shape(layer, "rect", { x: 44, y: 230, width: 552, height: 132, rx: 18, fill: recoverable ? "var(--m-green-soft)" : "var(--m-red-soft)", stroke: recoverable ? "var(--m-green)" : "var(--m-red)", "stroke-width": 2 });
      if (recoverable) {
        const rec = lagrangeRecover(surviving.slice(0, 3));
        const a0 = rec[0];
        const a2 = ((rec[2] - 2 * rec[1] + rec[0]) * modInv(2) % p + p) % p;
        const a1 = ((rec[1] - a0 - a2) % p + p) % p;
        const recCoeffs = [a0, a1, a2];
        ctx.shape(layer, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-green-ink)" }, `Recovered! P(0,1,2) = (${rec.join(", ")}) mod 11`);
        ctx.shape(layer, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-svg-ink)" }, `3 points uniquely pin down P(x) = ${recCoeffs[0]} + ${recCoeffs[1]}x + ${recCoeffs[2]}x²!`);
        ctx.status(`Decoded cleanly from ${surviving.length}/5 packets despite ${erased.size} erasures!`, "good");
        addReadout(ctx, [["Field", "𝔽₁₁ (mod 11)"], ["Surviving", `${surviving.length} / 5`], ["Coeffs [a₀, a₁, a₂]", `[${recCoeffs.join(", ")}]`, "var(--m-green-ink)"], ["Recovery", "100% Exact", "var(--m-green-ink)"]]);
      } else {
        ctx.shape(layer, "text", { x: 320, y: 294, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-red-ink)" }, `Only ${surviving.length} packets left — restore at least 3!`);
        ctx.status(`Too many erasures (${erased.size}); need 3 surviving points.`, "warn");
        addReadout(ctx, [["Field", "𝔽₁₁ (mod 11)"], ["Surviving", `${surviving.length} / 5`], ["Coeffs [a₀, a₁, a₂]", "Need ≥ 3 pts", "var(--m-red-ink)"], ["Recovery", "Blocked", "var(--m-red-ink)"]]);
      }
    }

    ctrlRow(ctx, [
      ctx.btn("Erase 2", () => { erased.clear(); erased.add(1); erased.add(3); ctx.sfx.pop(); render(); }),
      ctx.btn("Restore All", () => { erased.clear(); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("New Message", () => { coeffs = [1 + Math.floor(Math.random() * 9), 1 + Math.floor(Math.random() * 9), 1 + Math.floor(Math.random() * 4)]; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 8.6 (ms Extra): Twin Prime Gaps Hunter
  function mountTwinPrimeHunter(ctx) {
    let startN = 3;

    const svg = ctx.svg("Twin prime gaps hunter", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 70, bx1 = 570;
    const hStart = ctx.handle(handleLayer, bx0, 358, {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag window start N from 2 to 180" },
      onDrag: {
        onMove: (px) => {
          const nn = clamp(Math.round(2 + ((px - bx0) / (bx1 - bx0)) * 178), 2, 180);
          if (nn !== startN) { startN = nn; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const endN = startN + 39;
      const cell = 52, gx0 = 60, gy0 = 40;
      const twins = [];

      for (let i = 0; i < 40; i++) {
        const val = startN + i;
        const r = Math.floor(i / 10), c = i % 10;
        const x = gx0 + c * cell, y = gy0 + r * cell;
        const p = isPrime(val);
        const isTwin = p && (isPrime(val - 2) || isPrime(val + 2));
        if (p && isPrime(val + 2) && i + 2 < 40) twins.push(`(${val},${val + 2})`);

        ctx.shape(layer, "rect", {
          x: x + 2,
          y: y + 2,
          width: cell - 4,
          height: cell - 4,
          rx: 8,
          fill: isTwin ? "var(--m-green-fill)" : p ? "var(--m-blue-fill)" : "var(--m-svg-panel)",
          stroke: isTwin ? "var(--m-gold)" : "var(--m-svg-line)",
          "stroke-width": isTwin ? 2.4 : 1.1,
        });
        ctx.shape(layer, "text", { x: x + cell / 2, y: y + cell / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": p ? 900 : 600, fill: p ? "var(--m-tile-ink)" : "var(--m-svg-muted)" }, String(val));
      }

      ctx.shape(layer, "rect", { x: 56, y: 266, width: 528, height: 54, rx: 14, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 299, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--m-green-ink)" }, twins.length ? `Twins in [${startN}, ${endN}]: ${twins.join(" , ")}` : `No twin prime pair inside [${startN}, ${endN}]`);

      ctx.shape(layer, "line", { x1: bx0, y1: 358, x2: bx1, y2: 358, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hStart, bx0 + ((startN - 2) / 178) * (bx1 - bx0), 358);

      ctx.status(`Window [${startN}, ${endN}]: ${twins.length} twin prime pair(s) (gap = 2)!`, twins.length ? "good" : "");
      addReadout(ctx, [["Window", `${startN}..${endN}`], ["Twin Pairs", twins.length, "var(--m-green-ink)"], ["Pairs", twins.join(", ") || "None"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("3..42", () => { startN = 3; ctx.sfx.pop(); render(); }),
      ctx.btn("100..139", () => { startN = 100; ctx.sfx.pop(); render(); }),
      ctx.btn("137..176", () => { startN = 137; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 8.7 (phd Extra): Zero-Knowledge 3-Coloring Proof
  function mountZK3ColorProof(ctx) {
    const verts = [
      { id: 0, x: 200, y: 74 },
      { id: 1, x: 96, y: 200 },
      { id: 2, x: 304, y: 200 },
      { id: 3, x: 136, y: 324 },
      { id: 4, x: 264, y: 324 },
    ];
    const edges = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4]];
    const palette = ["#035c8d", "#9a3412", "#115e30"];
    let perm = [0, 1, 2];
    const baseColors = [0, 1, 2, 2, 0];
    let revealedEdge = -1;
    let rounds = 0;

    const svg = ctx.svg("Zero knowledge 3-coloring proof", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function shuffleColors() {
      const p = [0, 1, 2];
      for (let i = 2; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]];
      }
      perm = p;
    }

    function render() {
      layer.replaceChildren();
      const revVerts = revealedEdge >= 0 ? new Set(edges[revealedEdge]) : new Set();
      let edgeValid = true;
      if (revealedEdge >= 0) {
        const [ru, rv] = edges[revealedEdge];
        edgeValid = perm[baseColors[ru]] !== perm[baseColors[rv]];
      }

      edges.forEach(([u, v], idx) => {
        const a = verts[u], b = verts[v];
        const isRev = idx === revealedEdge;
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 12, ny = (dx / len) * 12;
        const gEdge = ctx.shape(layer, "g", {
          class: "m-clickable",
          role: "button",
          "aria-label": `Challenge edge ${u + 1}-${v + 1}`,
        });
        ctx.shape(gEdge, "polygon", {
          points: `${(a.x + nx).toFixed(1)},${(a.y + ny).toFixed(1)} ${(b.x + nx).toFixed(1)},${(b.y + ny).toFixed(1)} ${(b.x - nx).toFixed(1)},${(b.y - ny).toFixed(1)} ${(a.x - nx).toFixed(1)},${(a.y - ny).toFixed(1)}`,
          fill: "transparent",
        });
        ctx.shape(gEdge, "line", {
          x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          stroke: isRev ? "var(--m-green)" : "var(--m-svg-axis)",
          "stroke-width": isRev ? 6 : 3,
        });
        gEdge.onclick = () => {
          shuffleColors();
          revealedEdge = idx;
          rounds++;
          ctx.sfx.pop();
          render();
        };
      });

      verts.forEach((v, i) => {
        const shown = revVerts.has(i);
        const col = palette[perm[baseColors[i]]];
        ctx.shape(layer, "circle", { cx: v.x, cy: v.y, r: 22, fill: shown ? col : "var(--m-svg-panel)", stroke: "var(--m-svg-axis)", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: v.x, y: v.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: shown ? "#ffffff" : "var(--m-svg-ink)" }, shown ? "✓" : "?");
      });

      const cheatChance = Math.pow(1 - 1 / edges.length, rounds);
      const confidence = (1 - cheatChance) * 100;

      ctx.shape(layer, "rect", { x: 386, y: 46, width: 230, height: 308, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 501, y: 84, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Zero-Knowledge Proof");
      ctx.shape(layer, "text", { x: 501, y: 124, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, `Rounds checked: ${rounds}`);
      ctx.shape(layer, "text", { x: 501, y: 160, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-green-ink)" }, `Confidence: ${confidence.toFixed(1)}%`);
      ctx.shape(layer, "text", { x: 501, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Every round re-scrambles");
      ctx.shape(layer, "text", { x: 501, y: 228, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "colors, so you learn ZERO");
      ctx.shape(layer, "text", { x: 501, y: 248, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "about the secret map!");

      ctx.status(revealedEdge >= 0 ? (edgeValid ? `Edge endpoints differ! Soundness = ${confidence.toFixed(1)}% with zero secret leaked.` : "Conflict detected on challenged edge!") : "Tap any edge to challenge one pair of endpoints!", revealedEdge >= 0 && !edgeValid ? "warn" : "good");
      addReadout(ctx, [["Rounds k", rounds], ["Cheating Odds", `${(cheatChance * 100).toFixed(2)}%`], ["Confidence", `${confidence.toFixed(1)}%`, "var(--m-green-ink)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("Challenge Edge", () => {
        shuffleColors();
        revealedEdge = Math.floor(Math.random() * edges.length);
        rounds++;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset Proof", () => { rounds = 0; revealedEdge = -1; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 8.8 (phd Extra): Gauss Circle Lattice Problem
  function mountGaussCircle(ctx) {
    let R = 4.5;

    const svg = ctx.svg("Gauss circle lattice points N(R)", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 200, cy = 200, scale = 19;
    const hR = ctx.handle(handleLayer, cx + R * scale, cy, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag circle radius R from 1 to 8" },
      onDrag: {
        onMove: (px, py) => {
          const nr = Number(clamp(Math.hypot(px - cx, py - cy) / scale, 1, 8).toFixed(2));
          if (nr !== R) { R = nr; render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const lim = 8;
      for (let gx = -lim; gx <= lim; gx++) {
        ctx.shape(layer, "line", { x1: cx + gx * scale, y1: cy - lim * scale, x2: cx + gx * scale, y2: cy + lim * scale, stroke: "var(--m-svg-line)", "stroke-width": gx === 0 ? 1.8 : 0.8 });
        ctx.shape(layer, "line", { x1: cx - lim * scale, y1: cy - gx * scale, x2: cx + lim * scale, y2: cy - gx * scale, stroke: "var(--m-svg-line)", "stroke-width": gx === 0 ? 1.8 : 0.8 });
      }

      ctx.shape(layer, "circle", { cx, cy, r: R * scale, fill: "var(--m-blue-soft)", opacity: 0.32, stroke: "var(--m-blue)", "stroke-width": 2.6 });

      let count = 0;
      for (let gx = -lim; gx <= lim; gx++) {
        for (let gy = -lim; gy <= lim; gy++) {
          const inside = gx * gx + gy * gy <= R * R + 1e-9;
          if (inside) count++;
          ctx.shape(layer, "circle", { cx: cx + gx * scale, cy: cy - gy * scale, r: inside ? 4.2 : 2.3, fill: inside ? "var(--m-green)" : "var(--m-svg-muted)", opacity: inside ? 0.95 : 0.35 });
        }
      }

      const area = Math.PI * R * R;
      const err = count - area;
      moveHandle(hR, cx + R * scale, cy);

      ctx.shape(layer, "rect", { x: 394, y: 36, width: 222, height: 326, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 505, y: 78, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `Radius R = ${R.toFixed(2)}`);
      ctx.shape(layer, "text", { x: 505, y: 122, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-green-ink)" }, `Lattice N(R) = ${count}`);
      ctx.shape(layer, "text", { x: 505, y: 158, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-blue-ink)" }, `Area πR² = ${area.toFixed(2)}`);
      ctx.shape(layer, "text", { x: 505, y: 202, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-orange-ink)" }, `Error E(R) = ${err >= 0 ? "+" : ""}${err.toFixed(2)}`);
      ctx.shape(layer, "text", { x: 505, y: 256, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "|E(R)| = O(R^{1/2 + ε})");

      ctx.status(`N(${R.toFixed(2)}) = ${count} lattice points vs πR² = ${area.toFixed(2)} (error ${err.toFixed(2)}).`, "good");
      addReadout(ctx, [["Radius R", R.toFixed(2)], ["Lattice N(R)", count, "var(--m-green-ink)"], ["Area πR²", area.toFixed(2), "var(--m-blue-ink)"], ["Error E(R)", err.toFixed(2)]]);
    }

    ctrlRow(ctx, [
      ctx.btn("R = 3.0", () => { R = 3.0; ctx.sfx.pop(); render(); }),
      ctx.btn("R = 5.0", () => { R = 5.0; ctx.sfx.pop(); render(); }),
      ctx.btn("R = 7.2", () => { R = 7.2; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 8.9 (phd Extra): Langlands a_p <-> Frobenius Trace Bridge (y² = x³ - x)
  function mountLanglandsBridge(ctx) {
    const primes = [3, 5, 7, 11, 13];
    let p = 5;

    const svg = ctx.svg("Langlands elliptic curve ap modular bridge", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function countCurvePts(prime) {
      let c = 1; // point at infinity
      const pts = [];
      for (let x = 0; x < prime; x++) {
        const rhs = ((x * x * x - x) % prime + prime) % prime;
        for (let y = 0; y < prime; y++) {
          if ((y * y) % prime === rhs) { c++; pts.push({ x, y }); }
        }
      }
      return { count: c, pts };
    }

    function render() {
      layer.replaceChildren();
      const { count, pts } = countCurvePts(p);
      const ap = p + 1 - count;
      const hasseBound = 2 * Math.sqrt(p);

      ctx.shape(layer, "rect", { x: 32, y: 34, width: 276, height: 328, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 170, y: 66, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-blue-ink)" }, `Galois Side: y² ≡ x³ − x (mod ${p})`);

      const g0 = 66, span = 208;
      pts.forEach((pt) => {
        ctx.shape(layer, "circle", { cx: g0 + (pt.x / (p - 1)) * span, cy: 326 - (pt.y / (p - 1)) * span, r: 6.5, fill: "var(--m-blue)" });
      });

      ctx.shape(layer, "rect", { x: 332, y: 34, width: 276, height: 328, rx: 16, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 470, y: 66, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-purple-ink)" }, "Modular Form Side (q-series)");
      ctx.shape(layer, "text", { x: 470, y: 122, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-svg-ink)" }, `#E(𝔽_${p}) = ${count}`);
      ctx.shape(layer, "text", { x: 470, y: 168, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--m-green-ink)" }, `a_${p} = ${p}+1−${count} = ${ap}`);
      ctx.shape(layer, "text", { x: 470, y: 222, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-orange-ink)" }, `Hasse bound: |${ap}| ≤ ${hasseBound.toFixed(2)}`);
      ctx.shape(layer, "text", { x: 470, y: 274, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Notice p ≡ 3 (mod 4) ⇒ a_p = 0!");

      ctx.status(`At p = ${p}, elliptic count #E(𝔽_${p}) = ${count} matches modular coefficient a_${p} = ${ap}!`, "good");
      addReadout(ctx, [["Prime p", p], [`#E(𝔽_${p})`, count, "var(--m-blue-ink)"], [`Modular a_${p}`, ap, "var(--m-green-ink)"], ["2√p Bound", `±${hasseBound.toFixed(2)}`]]);
    }

    ctx.controls.append(ctx.chipGroup(primes.map((pr) => [String(pr), `p = ${pr}`]), "5", (v) => { p = Number(v); render(); }));
    render();
  }

  S.registerUnit("math", "u8-math-frontiers", [
    {
      id: "magic-square-lo-shu",
      tier: "3-6",
      isExtra: true,
      icon: "✨",
      title: "Magic 3×3 Square Swap Lab",
      prompt: "Tap any two tiles to swap them until every row, column, and diagonal adds up to 15!",
      speech: {
        en: "Tap two number tiles to swap them and make every row, column, and diagonal add to 15!",
        fr: "Touche deux tuiles pour les échanger et obtenir 15 dans chaque ligne et colonne!",
        zh: "点两块数字砖交换位置，让每行每列和对角线加起来都等于15！",
        yue: "撳兩塊數字磚交換位置，令每行每列同對角線加埋都等於15！",
      },
      biggerIdea: {
        summary: "The ancient Lo Shu magic square puts 5 right in the middle so opposite pairs (1+9, 2+8, 3+7, 4+6) balance every row, column, and diagonal to 15!",
        formula: "Magic constant M = 3 × (1 + 9)/2 = 15",
        note: "Rotating or flipping the Lo Shu square makes 8 symmetric versions of the exact same magic pattern!",
      },
      mount: (ctx) => mountMagicSquare(wrapCtx(ctx)),
    },
    {
      id: "collatz-hailstone-tree",
      tier: "7-12",
      isExtra: true,
      icon: "⛈️",
      title: "Frontier: Collatz 3n + 1 Hailstones",
      prompt: "Drag starting seed n to watch hailstone numbers soar up and tumble down to 4 → 2 → 1!",
      speech: {
        en: "Watch hailstone numbers bounce up by 3n + 1 and fall by half down to 1!",
        fr: "Regarde les nombres de Collatz rebondir jusqu'au cycle 4, 2, 1!",
        zh: "拖动起点数字，看看冰雹数怎样忽高忽低最终落回4-2-1！",
        yue: "拖動起點數字，睇下冰雹數點樣升升降降最後跌返4-2-1！",
      },
      biggerIdea: {
        summary: "Halve even numbers and triple-plus-one odd numbers: nobody has yet proved whether EVERY starting number reaches 1, even though billions do!",
        formula: "f(n) = n/2 (n even),   3n + 1 (n odd)",
        note: "Seed 27 climbs all the way to 9,232 and takes 111 steps to land at 1!",
      },
      mount: (ctx) => mountCollatzTree(wrapCtx(ctx)),
    },
    {
      id: "musical-farey-mediants",
      tier: "hs",
      isExtra: true,
      icon: "🎵",
      title: "Case Study: Music & Farey Mediants",
      prompt: "Click Farey interval fractions or drag the slider to hear harmonies and build mediants!",
      speech: {
        en: "Listen to musical ratios and combine fractions using the Farey mediant!",
        fr: "Écoute les intervalles musicaux et construis leur médiante de Farey!",
        zh: "听一听不同整数比的和谐音程，并用法里中项合成新分数！",
        yue: "聽下唔同整數比嘅和諧音程，再用法里中項砌出新分數！",
      },
      biggerIdea: {
        summary: "Musical harmony comes from simple integer frequency ratios like 3/2 (fifth) and 4/3 (fourth). Adding numerators and denominators separately creates the Farey mediant right between them!",
        formula: "(a/b) ⊕ (c/d) = (a + c)/(b + d)",
        note: "Pythagoras noticed plucked strings in small whole-number ratios sound deeply consonant.",
      },
      mount: (ctx) => mountMusicalFarey(wrapCtx(ctx)),
    },
    {
      id: "gregorian-leap-year-cf",
      tier: "ug",
      isExtra: true,
      icon: "📅",
      title: "Case Study: Leap-Year Fractions",
      prompt: "Compare Julian (1/4), Gregorian (97/400), and continued-fraction calendars against Earth's orbit!",
      speech: {
        en: "Compare historical leap-year calendars using continued fraction approximations!",
        fr: "Compare les calendriers bissextiles grâce aux fractions continues!",
        zh: "用连分数比较儒略历、格里高利历和波斯历如何校准地球公转周期！",
        yue: "用連分數比較儒略曆、格里曆同波斯曆點樣校準地球公轉週期！",
      },
      biggerIdea: {
        summary: "Earth orbits the Sun in 365.24219 days. Continued fractions of 0.24219 give 1/4 (Julian), 7/29, 8/33 (Persian), and our 97/400 Gregorian leap-year rule!",
        formula: "97/400 = (100 − 4 + 1)/400 = 0.24250",
        note: "Skipping century years unless divisible by 400 cuts calendar drift to 1 day in ~3,200 years!",
      },
      mount: (ctx) => mountLeapYearCF(wrapCtx(ctx)),
    },
    {
      id: "reed-solomon-erasure",
      tier: "ms",
      isExtra: true,
      icon: "📡",
      title: "Case Study: Reed-Solomon Codes",
      prompt: "Click up to 2 packets to erase them—then watch Lagrange interpolation recover the exact message!",
      speech: {
        en: "Erase packets and watch Reed-Solomon polynomial interpolation recover your message!",
        fr: "Efface des paquets et laisse l'interpolation de Reed-Solomon reconstruire le message!",
        zh: "擦除一两个数据包，看里德-所罗门编码如何用插值法完美恢复原信息！",
        yue: "擦走一兩個數據包，睇下里德-所羅門編碼點樣用插值法完美還原原信息！",
      },
      biggerIdea: {
        summary: "Any degree-2 polynomial over 𝔽₁₁ is uniquely determined by ANY 3 of its 5 values—letting QR codes and spacecraft survive missing packets!",
        formula: "P(x) = Σ y_i Π_{j≠i} (x − x_j)/(x_i − x_j)  (mod 11)",
        note: "This polynomial redundancy protects QR codes, SSDs, and deep-space NASA probes.",
      },
      mount: (ctx) => mountReedSolomon(wrapCtx(ctx)),
    },
    {
      id: "twin-prime-gaps-hunter",
      tier: "ms",
      isExtra: true,
      icon: "👯",
      title: "Frontier: Twin Prime Gap Hunter",
      prompt: "Drag window N across the integers to spotlight twin primes (p, p + 2) and prime gap waves!",
      speech: {
        en: "Scan across the number line to hunt twin prime pairs separated by only 2!",
        fr: "Parcours la droite numérique pour repérer les paires de nombres premiers jumeaux!",
        zh: "在整数窗口上滑动搜索，寻找相差只有2的孪生素数对！",
        yue: "喺整數窗口上面滑動搜尋，搵出相差得2嘅孿生質數對！",
      },
      biggerIdea: {
        summary: "Twin primes (p, p+2) like (11, 13) and (17, 19) keep appearing as far as we search—yet proving there are infinitely many remains a famous open problem!",
        formula: "p and p + 2 both prime   |   Zhang/Maynard: infinitely many gaps ≤ 246",
        note: "In 2013–2014, Yitang Zhang and James Maynard proved bounded prime gaps exist infinitely often.",
      },
      mount: (ctx) => mountTwinPrimeHunter(wrapCtx(ctx)),
    },
    {
      id: "zk-parity-graph-proof",
      tier: "phd",
      isExtra: true,
      icon: "🕵️",
      title: "Challenge: Zero-Knowledge 3-Color",
      prompt: "Shuffle hidden colors, then tap one edge at a time to convince the verifier without leaking the map!",
      speech: {
        en: "Prove a graph is 3-colored by revealing only one randomized edge at a time!",
        fr: "Prouve qu'un graphe est 3-coloriable sans révéler la coloration secrète!",
        zh: "每次只翻开一条重新洗牌的边，用零知识证明说服验证者！",
        yue: "每次只翻開一條重新洗牌嘅邊，用零知識證明說服驗證者！",
      },
      biggerIdea: {
        summary: "By randomly permuting the 3 colors before every challenge, revealing one edge gives the verifier 0 bits of information about the full coloring while catching cheaters exponentially fast!",
        formula: "P(cheat k rounds) ≤ (1 − 1/E)^k → 0",
        note: "Goldreich–Micali–Wigderson proved every NP statement has a zero-knowledge proof!",
      },
      mount: (ctx) => mountZK3ColorProof(wrapCtx(ctx)),
    },
    {
      id: "gauss-circle-lattice-problem",
      tier: "phd",
      isExtra: true,
      icon: "⭕",
      title: "Challenge: Gauss Circle Lattice",
      prompt: "Drag radius R on the integer grid to count lattice dots inside x² + y² ≤ R² and track N(R) − πR²!",
      speech: {
        en: "Count integer grid dots inside a circle and compare against its smooth area πR²!",
        fr: "Compte les points entiers dans un disque et mesure l'écart avec πR²!",
        zh: "数一数圆盘里面的整数格点个数，比较它与圆面积πR²之间的误差！",
        yue: "數下圓盤入面嘅整數格點有幾多粒，比較佢同圓面積πR²之間嘅誤差！",
      },
      biggerIdea: {
        summary: "Counting lattice points inside x² + y² ≤ R² approximates πR², yet the boundary error E(R) = N(R) − πR² oscillates delicately—pinning down its exact exponent is still open!",
        formula: "N(R) = #{(x, y) ∈ ℤ² : x² + y² ≤ R²} = πR² + O(R^{θ})",
        note: "Gauss proved θ ≤ 1; Hardy and Landau showed θ ≥ 1/2, and the conjecture θ = 1/2 + ε remains open!",
      },
      mount: (ctx) => mountGaussCircle(wrapCtx(ctx)),
    },
    {
      id: "langlands-galois-modular-bridge",
      tier: "phd",
      isExtra: true,
      icon: "🌉",
      title: "Frontier: Langlands a_p Bridge",
      prompt: "Pick prime p to compare elliptic curve point counts #E(𝔽_p) with modular coefficients a_p!",
      speech: {
        en: "Cross the Langlands bridge linking elliptic curve point counts with modular form coefficients!",
        fr: "Traverse le pont de Langlands reliant courbes elliptiques et formes modulaires!",
        zh: "走过朗兰兹桥梁，把有限域椭圆曲线点数与模形式系数a_p一一对应！",
        yue: "行過朗蘭茲橋樑，將有限域橢圓曲線點數同模形式係數a_p一一對應！",
      },
      biggerIdea: {
        summary: "The Modularity Theorem (Wiles–Taylor) proves every rational elliptic curve matches a modular form whose p-th Fourier coefficient is literally a_p = p + 1 − #E(𝔽_p)!",
        formula: "a_p = p + 1 − #E(𝔽_p),   |a_p| ≤ 2√p  (Hasse–Weil)",
        note: "This bridge between Galois representations and automorphic forms lies at the heart of modern number theory.",
      },
      mount: (ctx) => mountLanglandsBridge(wrapCtx(ctx)),
    },
  ]);
})();
