/* Unit 4 (Undergraduate): Generating Functions, Stirling, Bell, Prüfer, Chromatic, Ramsey, Turán, Pólya & Sperner. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp } = C;

  function helpers() {
    return window.ComboLab;
  }

  // 1. ug: Generating Function Coins [PRESERVED]
  function mountGeneratingFunctionCoins(ctx) {
    const H = helpers();
    let bag1 = true;
    let bag2 = true;
    let bag5 = true;
    let targetS = 4;

    const svg = ctx.svg("Generating function coin polynomials", "0 0 640 400");
    ctx.stage.append(svg);
    const baseLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 56;
    const barX1 = 584;
    const handleY = 272;

    function activeFactors() {
      const factors = [];
      if (bag1) factors.push({ label: "(1+x+x²)", terms: [0, 1, 2], coin: "1¢" });
      if (bag2) factors.push({ label: "(1+x²+x⁴)", terms: [0, 2, 4], coin: "2¢" });
      if (bag5) factors.push({ label: "(1+x⁵)", terms: [0, 5], coin: "5¢" });
      return factors;
    }

    function expandProduct() {
      const factors = activeFactors();
      let dist = new Map([[0, [""]]]);
      for (const f of factors) {
        const next = new Map();
        for (const [sum, combos] of dist.entries()) {
          for (const t of f.terms) {
            const ns = sum + t;
            const addStr = t === 0 ? "" : f.coin === "1¢" ? (t === 2 ? "1¢+1¢" : "1¢") : f.coin === "2¢" ? (t === 4 ? "2¢+2¢" : "2¢") : "5¢";
            const list = next.get(ns) || [];
            for (const c of combos) {
              list.push(c && addStr ? `${c}+${addStr}` : c || addStr);
            }
            next.set(ns, list);
          }
        }
        dist = next;
      }
      const maxDeg = Math.max(0, ...dist.keys());
      return { factors, dist, maxDeg };
    }

    const sHandle = ctx.handle(handleLayer, barX0, handleY, {
      color: "var(--cb-svg-amber)",
      r: 14,
      hitR: 24,
      label: "S",
      pulse: true,
      attrs: { "aria-label": "Drag target sum S along x powers" },
      onDrag: {
        onMove: (px) => {
          const { maxDeg } = expandProduct();
          const t = clamp((px - barX0) / (barX1 - barX0), 0, 1);
          const nextS = clamp(Math.round(t * maxDeg), 0, maxDeg);
          if (nextS !== targetS) {
            targetS = nextS;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      baseLayer.replaceChildren();
      const { factors, dist, maxDeg } = expandProduct();
      targetS = clamp(targetS, 0, maxDeg);

      ctx.shape(baseLayer, "rect", { x: 16, y: 14, width: 608, height: 54, rx: 16, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(baseLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `P(x) = ${factors.map((f) => f.label).join(" · ")}`);

      ctx.shape(baseLayer, "rect", { x: 16, y: 78, width: 608, height: 214, rx: 18, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      let maxCoeff = 1;
      for (let d = 0; d <= maxDeg; d++) maxCoeff = Math.max(maxCoeff, (dist.get(d) || []).length);

      const countCols = maxDeg + 1;
      const slotW = (barX1 - barX0) / Math.max(1, countCols - 1);
      const rectW = clamp(slotW * 0.72, 18, 46);
      const baseY = 236;
      const maxH = 128;

      for (let d = 0; d <= maxDeg; d++) {
        const cx = countCols === 1 ? 320 : barX0 + d * slotW;
        const coeff = (dist.get(d) || []).length;
        const bh = coeff > 0 ? Math.max(12, (coeff / maxCoeff) * maxH) : 4;
        const isSel = d === targetS;

        const bg = ctx.shape(baseLayer, "g", { class: "cb-clickable" });
        ctx.shape(bg, "rect", {
          x: cx - rectW / 2,
          y: baseY - bh,
          width: rectW,
          height: bh,
          rx: 7,
          fill: isSel ? "var(--cb-svg-amber-fill)" : coeff > 0 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isSel ? "var(--cb-svg-amber)" : coeff > 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": isSel ? 2.6 : 1.4,
        });
        if (coeff > 0) ctx.shape(bg, "text", { x: cx, y: baseY - bh - 6, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, String(coeff));
        ctx.shape(bg, "text", { x: cx, y: baseY + 16, "text-anchor": "middle", "font-size": 11, "font-weight": isSel ? 800 : 700, fill: isSel ? "var(--cb-svg-amber)" : "var(--cb-svg-muted)" }, `x^${d}`);
        H.makeClickable(
          bg,
          () => {
            targetS = d;
            ctx.sfx.pop();
            render();
          },
          `Select sum S equals ${d}`,
          isSel,
        );
      }

      const hx = countCols === 1 ? 320 : barX0 + targetS * slotW;
      H.moveHandle(sHandle, hx, handleY);

      const ways = dist.get(targetS) || [];
      ctx.shape(baseLayer, "rect", { x: 16, y: 304, width: 608, height: 82, rx: 18, fill: ways.length ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)", stroke: ways.length ? "var(--cb-svg-amber)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(baseLayer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `[x^${targetS}] P(x) = ${ways.length} way${ways.length === 1 ? "" : "s"} to make ${targetS}¢`);
      const comboText =
        ways.length === 0
          ? "Impossible with current coin bags (coefficient = 0)"
          : ways.slice(0, 4).map((w) => (w ? w : "0¢ (no coins)")).join("   |   ") + (ways.length > 4 ? `  (+${ways.length - 4} more)` : "");
      ctx.shape(baseLayer, "text", { x: 320, y: 362, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" }, comboText);

      H.addReadout(ctx, [
        ["Target Sum S", `${targetS}¢`],
        [`Coefficient [x^${targetS}]`, `${ways.length} ways`, ways.length ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Max Sum", `${maxDeg}¢`],
      ]);
      ctx.status(`[x^${targetS}] P(x) = ${ways.length} coin ways for ${targetS}¢`, ways.length ? "good" : "warn");
    }

    function toggleBag(which, button) {
      const nextCount = (which === 1 ? !bag1 : bag1 ? 1 : 0) + (which === 2 ? !bag2 : bag2 ? 1 : 0) + (which === 5 ? !bag5 : bag5 ? 1 : 0);
      if (nextCount === 0) {
        ctx.sfx.whoosh();
        return;
      }
      if (which === 1) bag1 = !bag1;
      if (which === 2) bag2 = !bag2;
      if (which === 5) bag5 = !bag5;
      const on = which === 1 ? bag1 : which === 2 ? bag2 : bag5;
      button.setAttribute("aria-pressed", String(on));
      button.classList.toggle("is-active", on);
      ctx.sfx.pop();
      render();
    }

    const b1 = ctx.btn("1¢ (0..2)", () => toggleBag(1, b1), { pressed: true, active: true, className: "cb-btn-mint" });
    const b2 = ctx.btn("2¢ (0..2)", () => toggleBag(2, b2), { pressed: true, active: true, className: "cb-btn-sky" });
    const b5 = ctx.btn("5¢ (0..1)", () => toggleBag(5, b5), { pressed: true, active: true, className: "cb-btn-amber" });
    H.ctrlRow(ctx, [b1, b2, b5]);
    H.ctrlRow(ctx, [
      ctx.btn("S − 1", () => {
        if (targetS > 0) {
          targetS--;
          ctx.sfx.pop();
          render();
        }
      }),
      ctx.btn("S + 1", () => {
        const { maxDeg } = expandProduct();
        if (targetS < maxDeg) {
          targetS++;
          ctx.sfx.pop();
          render();
        }
      }),
    ]);

    render();
  }

  // 2. ug: Exponential Generating Functions (EGFs)
  function mountExponentialGenFns(ctx) {
    const H = helpers();
    let family = "perm"; // "perm" (1/(1-x) -> n!) | "derange" (e^{-x}/(1-x) -> !n) | "even" (cosh x -> 1 if even)
    let selN = 3;

    const svg = ctx.svg("Exponential generating function coefficients", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 92;
    const x1 = 548;
    const nHandle = ctx.handle(handleLayer, x0 + (selN / 6) * (x1 - x0), 278, {
      color: "var(--cb-svg-violet)",
      r: 13,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag index n from 0 to 6" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - x0) / (x1 - x0)) * 6), 0, 6);
          if (next !== selN) {
            selN = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function egfInfo(fam, n) {
      if (fam === "perm") return { a: H.fact(n), label: "1 / (1 − x)", desc: `All labeled permutations: ${n}!` };
      if (fam === "derange") return { a: H.derangement(n), label: "e^{−x} / (1 − x)", desc: `Labeled derangements: !${n}` };
      return { a: n % 2 === 0 ? 1 : 0, label: "cosh(x) = (eˣ + e⁻ˣ)/2", desc: `Even-sized subsets: ${n % 2 === 0 ? "1" : "0"}` };
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const cur = egfInfo(family, selN);
      ctx.shape(layer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `E(x) = ${cur.label} = ∑ aₙ · xⁿ / n!`);

      // Bars for n=0..6 showing a_n vs a_n / n!
      const vals = Array.from({ length: 7 }, (_, i) => egfInfo(family, i).a);
      const maxA = Math.max(1, ...vals);
      const baseY = 234;

      for (let i = 0; i <= 6; i++) {
        const cx = x0 + (i / 6) * (x1 - x0);
        const aVal = vals[i];
        const bh = aVal > 0 ? Math.max(14, (Math.log(aVal + 1) / Math.log(maxA + 1)) * 126) : 4;
        const isSel = i === selN;
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: cx - 26,
          y: baseY - bh,
          width: 52,
          height: bh,
          rx: 8,
          fill: isSel ? "var(--cb-svg-violet-fill)" : "var(--cb-svg-mint-fill)",
          stroke: isSel ? "var(--cb-svg-violet)" : "var(--cb-svg-mint)",
          "stroke-width": isSel ? 2.6 : 1.5,
        });
        ctx.shape(g, "text", { x: cx, y: baseY - bh - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, String(aVal));
        ctx.shape(g, "text", { x: cx, y: baseY + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cb-svg-muted)" }, `x^${i}/${i}!`);
        H.makeClickable(
          g,
          () => {
            selN = i;
            ctx.sfx.pop();
            render();
          },
          `Inspect n equals ${i}`,
          isSel,
        );
      }

      H.moveHandle(nHandle, x0 + (selN / 6) * (x1 - x0), 278);

      const nFact = H.fact(selN);
      const gDiv = H.gcd(cur.a, nFact) || 1;
      ctx.shape(layer, "rect", { x: 34, y: 306, width: 572, height: 66, rx: 16, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `n = ${selN}:  a_${selN} = ${selN}! · [x^${selN}]E(x) = ${nFact} × (${cur.a / gDiv}/${nFact / gDiv}) = ${cur.a}`);
      ctx.shape(layer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, cur.desc);

      H.addReadout(ctx, [
        ["a_n = n![xⁿ]E(x)", `${cur.a}`],
        ["Taylor Coeff", `${cur.a / gDiv}/${nFact / gDiv}`],
        ["EGF Series", cur.label],
      ]);
      ctx.status(`EGF [x^${selN}/ ${selN}!] = ${cur.a}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "perm", label: "n! (1/(1−x))" },
          { value: "derange", label: "!n (e⁻ˣ/(1−x))" },
          { value: "even", label: "Even (cosh x)" },
        ],
        "perm",
        (v) => {
          family = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 3. ug: Stirling Numbers 1st & 2nd Kind
  function mountStirlingNumbersKinds(ctx) {
    const H = helpers();
    let kind = "second"; // "second" S(n,k) set partitions | "first" c(n,k) unsigned cycle permutations
    let n = 4;
    let k = 2;

    const svg = ctx.svg("Stirling numbers of first and second kind", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function listSetPartitions(nn, kk) {
      const res = [];
      function bt(idx, blocks) {
        if (idx > nn) {
          if (blocks.length === kk) res.push(blocks.map((b) => [...b]));
          return;
        }
        for (let i = 0; i < blocks.length; i++) {
          blocks[i].push(idx);
          bt(idx + 1, blocks);
          blocks[i].pop();
        }
        if (blocks.length < kk) {
          blocks.push([idx]);
          bt(idx + 1, blocks);
          blocks.pop();
        }
      }
      bt(1, []);
      return res;
    }

    function listCyclePerms(nn, kk) {
      // Enumerate all nn! perms and count cycles
      const arr = Array.from({ length: nn }, (_, i) => i + 1);
      const res = [];
      function permute(l) {
        if (l === arr.length) {
          const vis = Array(nn).fill(false);
          const cycles = [];
          for (let i = 0; i < nn; i++) {
            if (!vis[i]) {
              const cyc = [];
              let cur = i;
              while (!vis[cur]) {
                vis[cur] = true;
                cyc.push(cur + 1);
                cur = arr[cur] - 1;
              }
              cycles.push(cyc);
            }
          }
          if (cycles.length === kk) res.push(cycles);
        } else {
          for (let i = l; i < arr.length; i++) {
            [arr[l], arr[i]] = [arr[i], arr[l]];
            permute(l + 1);
            [arr[l], arr[i]] = [arr[i], arr[l]];
          }
        }
      }
      permute(0);
      return res;
    }

    function render() {
      layer.replaceChildren();
      const val = kind === "second" ? H.stirling2(n, k) : H.stirling1(n, k);

      // Left Stirling Triangle
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 288, height: 372, rx: 20, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 158, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, kind === "second" ? "Stirling 2nd Kind S(n,k)" : "Stirling 1st Kind c(n,k)");

      for (let r = 1; r <= 5; r++) {
        for (let c = 1; c <= r; c++) {
          const bx = 158 + (c - (r + 1) / 2) * 52;
          const by = 68 + (r - 1) * 58;
          const v = kind === "second" ? H.stirling2(r, c) : H.stirling1(r, c);
          const isSel = r === n && c === k;
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "circle", {
            cx: bx,
            cy: by,
            r: 20,
            fill: isSel ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
            stroke: isSel ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
            "stroke-width": isSel ? 2.8 : 1.4,
          });
          ctx.shape(g, "text", { x: bx, y: by + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, String(v));
          H.makeClickable(
            g,
            () => {
              n = r;
              k = c;
              ctx.sfx.pop();
              render();
            },
            `Select (${r},${c})`,
            isSel,
          );
        }
      }
      ctx.shape(
        layer,
        "text",
        { x: 158, y: 362, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" },
        kind === "second" ? "S(n,k) = k·S(n−1,k) + S(n−1,k−1)" : "c(n,k) = (n−1)·c(n−1,k) + c(n−1,k−1)",
      );

      // Right concrete enumerator (up to 12 items shown)
      ctx.shape(layer, "rect", { x: 314, y: 14, width: 312, height: 372, rx: 20, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(
        layer,
        "text",
        { x: 470, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 },
        kind === "second" ? `${n} elements → ${k} non-empty sets (${val})` : `${n} elements → ${k} cycles (${val})`,
      );

      const items = n <= 5 ? (kind === "second" ? listSetPartitions(n, k) : listCyclePerms(n, k)) : [];
      const shown = items.slice(0, 10);
      shown.forEach((it, idx) => {
        const y = 62 + idx * 29;
        const txt = kind === "second" ? it.map((b) => `{${b.join("")}}`).join(" ") : it.map((c) => `(${c.join(" ")})`).join("");
        ctx.shape(layer, "rect", { x: 332, y: y, width: 276, height: 24, rx: 8, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 1.2 });
        ctx.shape(layer, "text", { x: 470, y: y + 16, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, txt);
      });
      if (items.length > 10) {
        ctx.shape(layer, "text", { x: 470, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cb-svg-muted)" }, `Showing 10 of ${items.length} structures`);
      }

      H.addReadout(ctx, [
        [kind === "second" ? `S(${n},${k})` : `c(${n},${k})`, `${val}`, "var(--cb-svg-mint)"],
        ["Meaning", kind === "second" ? `${k} unlabeled boxes` : `${k} permutation cycles`],
      ]);
      ctx.status(`${kind === "second" ? "S" : "c"}(${n},${k}) = ${val}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "second", label: "S(n,k) Set Blocks" },
          { value: "first", label: "c(n,k) Cycles" },
        ],
        "second",
        (v) => {
          kind = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 4. ug: Bell Numbers & Set Partitions
  function mountBellSetPartitions(ctx) {
    const H = helpers();
    let n = 4;
    let assign = [0, 0, 1, 2]; // element i -> group id
    const seen = new Set();

    const svg = ctx.svg("Bell numbers and set partitions", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function canonicalKey() {
      const map = new Map();
      let nextId = 0;
      const blocks = new Map();
      for (let i = 0; i < n; i++) {
        const g = assign[i];
        if (!map.has(g)) map.set(g, nextId++);
        const cid = map.get(g);
        if (!blocks.has(cid)) blocks.set(cid, []);
        blocks.get(cid).push(i + 1);
      }
      return [...blocks.values()].map((b) => `{${b.join(",")}}`).join(" ");
    }

    seen.add(canonicalKey());

    function render() {
      layer.replaceChildren();
      const target = H.bell(n);
      const curKey = canonicalKey();

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Tap Elements 1..${n} to Move Between Group Bins · B_${n} = ${target}`);

      const binThemes = [
        { fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
        { fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
        { fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
        { fill: "var(--cb-svg-violet-fill)", stroke: "var(--cb-svg-violet)" },
      ];

      // Interactive elements
      for (let i = 0; i < n; i++) {
        const ex = 152 + i * 112;
        const th = binThemes[assign[i]];
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", { cx: ex, cy: 112, r: 34, fill: th.fill, stroke: th.stroke, "stroke-width": 2.8 });
        ctx.shape(g, "text", { x: ex, y: 114, "text-anchor": "middle", "font-size": 22, "font-weight": 800 }, String(i + 1));
        ctx.shape(g, "text", { x: ex, y: 134, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--cb-svg-muted)" }, `Bin ${assign[i] + 1}`);
        H.makeClickable(
          g,
          () => {
            assign[i] = (assign[i] + 1) % n;
            const k = canonicalKey();
            if (!seen.has(k)) {
              seen.add(k);
              if (seen.size === target) ctx.sfx.win();
              else ctx.sfx.chime();
            } else {
              ctx.sfx.pop();
            }
            render();
          },
          `Cycle bin of element ${i + 1}`,
        );
      }

      ctx.shape(layer, "text", { x: 320, y: 176, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-mint)" }, `Current Partition: ${curKey}`);

      // Discovered partitions grid
      const list = [...seen];
      const maxSlots = target;
      const cols = 3;
      for (let idx = 0; idx < maxSlots; idx++) {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const bx = 36 + c * 194;
        const by = 196 + r * 35;
        const item = list[idx];
        ctx.shape(layer, "rect", {
          x: bx,
          y: by,
          width: 184,
          height: 29,
          rx: 9,
          fill: item === curKey ? "var(--cb-svg-amber-fill)" : item ? "var(--cb-svg-panel-soft)" : "none",
          stroke: item === curKey ? "var(--cb-svg-amber)" : item ? "var(--cb-svg-panel-stroke)" : "var(--cb-svg-grid)",
          "stroke-width": 1.4,
        });
        ctx.shape(layer, "text", { x: bx + 92, y: by + 19, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, item || "?");
      }

      H.addReadout(ctx, [
        [`Bell Number B_${n}`, `${target}`],
        ["Found", `${seen.size} / ${target}`, seen.size === target ? "var(--cb-svg-mint)" : null],
        ["Current", curKey],
      ]);
      ctx.status(`Set partitions found: ${seen.size}/${target} (B_${n}=${target})`, seen.size === target ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3", label: "n=3 (B₃=5)" },
          { value: "4", label: "n=4 (B₄=15)" },
        ],
        "4",
        (v) => {
          n = Number(v);
          assign = Array.from({ length: n }, () => 0);
          seen.clear();
          seen.add(canonicalKey());
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🎲 Random Partition",
        () => {
          assign = Array.from({ length: n }, () => Math.floor(Math.random() * n));
          seen.add(canonicalKey());
          ctx.sfx.pop();
          render();
        },
        { className: "cb-btn-mint" },
      ),
    ]);

    render();
  }

  // 5. ug: Prüfer Codes & Cayley's n^{n-2}
  function mountPruferCayleyTrees(ctx) {
    const H = helpers();
    let n = 5;
    let prufer = [1, 1, 3]; // n-2 numbers in 1..n

    const svg = ctx.svg("Prufer codes and Cayley labeled trees", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function decodePrufer(code, totalN) {
      const deg = Array(totalN + 1).fill(1);
      for (const x of code) deg[x]++;
      const edges = [];
      for (const x of code) {
        let leaf = 1;
        while (leaf <= totalN && deg[leaf] !== 1) leaf++;
        edges.push([leaf, x]);
        deg[leaf]--;
        deg[x]--;
      }
      const rem = [];
      for (let i = 1; i <= totalN; i++) if (deg[i] === 1) rem.push(i);
      if (rem.length === 2) edges.push([rem[0], rem[1]]);
      return edges;
    }

    function render() {
      layer.replaceChildren();
      const edges = decodePrufer(prufer, n);
      const totalTrees = Math.pow(n, n - 2);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Top Prüfer code clickable digits
      ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Tap Prüfer Code Digits (length n − 2 = ${n - 2}) to Morph the Tree:`);
      const dw = 68;
      const gap = 14;
      const x0 = 320 - (prufer.length * dw + (prufer.length - 1) * gap) / 2;
      prufer.forEach((val, idx) => {
        const dx = x0 + idx * (dw + gap);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", { x: dx, y: 54, width: dw, height: 48, rx: 14, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 2.4 });
        ctx.shape(g, "text", { x: dx + dw / 2, y: 85, "text-anchor": "middle", "font-size": 20, "font-weight": 800 }, String(val));
        H.makeClickable(
          g,
          () => {
            prufer[idx] = (prufer[idx] % n) + 1;
            ctx.sfx.pop();
            render();
          },
          `Increment Prüfer digit ${idx + 1}`,
        );
      });

      // Draw labeled tree on circle
      const cx = 320;
      const cy = 228;
      const R = 104;
      const pts = {};
      for (let i = 1; i <= n; i++) {
        const ang = ((i - 1) * 2 * Math.PI) / n - Math.PI / 2;
        pts[i] = [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      }

      const deg = Array(n + 1).fill(0);
      for (const [u, v] of edges) {
        deg[u]++;
        deg[v]++;
        ctx.shape(layer, "line", { x1: pts[u][0], y1: pts[u][1], x2: pts[v][0], y2: pts[v][1], stroke: "var(--cb-svg-mint)", "stroke-width": 4, "stroke-linecap": "round" });
      }

      for (let i = 1; i <= n; i++) {
        const isLeaf = deg[i] === 1;
        ctx.shape(layer, "circle", {
          cx: pts[i][0],
          cy: pts[i][1],
          r: 22,
          fill: isLeaf ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-mint-fill)",
          stroke: isLeaf ? "var(--cb-svg-blue)" : "var(--cb-svg-mint)",
          "stroke-width": 2.6,
        });
        ctx.shape(layer, "text", { x: pts[i][0], y: pts[i][1] + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, String(i));
      }

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 366, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cb-svg-ink)" },
        `Prüfer [${prufer.join(", ")}] ↔ ${edges.map(([u, v]) => `${u}–${v}`).join("  ")}  (Total = ${n}^${n - 2} = ${totalTrees})`,
      );

      H.addReadout(ctx, [
        ["Prüfer Code", `[${prufer.join(", ")}]`],
        ["Cayley Count", `${n}^${n - 2} = ${totalTrees} trees`, "var(--cb-svg-mint)"],
        ["Leaves (deg 1)", `${deg.slice(1).filter((d) => d === 1).length}`],
      ]);
      ctx.status(`Tree from Prüfer [${prufer.join(",")}] · Cayley = ${totalTrees}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "4", label: "n=4 (4²=16)" },
          { value: "5", label: "n=5 (5³=125)" },
          { value: "6", label: "n=6 (6⁴=1296)" },
        ],
        "5",
        (v) => {
          n = Number(v);
          prufer = Array.from({ length: n - 2 }, (_, i) => (i % n) + 1);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🎲 Random Tree",
        () => {
          prufer = Array.from({ length: n - 2 }, () => 1 + Math.floor(Math.random() * n));
          ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-mint" },
      ),
    ]);

    render();
  }

  // 6. ug: Chromatic Polynomials P(G, k)
  function mountChromaticPolynomials(ctx) {
    const H = helpers();
    let graphId = "c4"; // "p4" | "c4" | "k4"
    let k = 3;
    let nodeColors = [0, 1, 0, 1];
    const pal = [
      { fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)" },
      { fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)" },
      { fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)" },
      { fill: "var(--cb-svg-coral-fill)", stroke: "var(--cb-svg-coral)" },
    ];

    const svg = ctx.svg("Chromatic polynomial explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function edgesOf(id) {
      if (id === "p4") return [[0, 1], [1, 2], [2, 3]];
      if (id === "c4") return [[0, 1], [1, 2], [2, 3], [3, 0]];
      return [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
    }

    function polyVal(id, kk) {
      if (id === "p4") return kk * Math.pow(kk - 1, 3);
      if (id === "c4") return Math.pow(kk - 1, 4) + (kk - 1);
      return kk * (kk - 1) * (kk - 2) * (kk - 3);
    }

    function polyFormula(id) {
      if (id === "p4") return "k(k − 1)³";
      if (id === "c4") return "(k − 1)⁴ + (k − 1)";
      return "k(k − 1)(k − 2)(k − 3)";
    }

    function render() {
      layer.replaceChildren();
      const edges = edgesOf(graphId);
      const val = polyVal(graphId, k);
      const clashes = edges.filter(([u, v]) => nodeColors[u] === nodeColors[v]);
      const proper = clashes.length === 0 && nodeColors.every((c) => c < k);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const pts = [
        [150, 108],
        [330, 108],
        [330, 272],
        [150, 272],
      ];

      for (const [u, v] of edges) {
        const bad = nodeColors[u] === nodeColors[v];
        ctx.shape(layer, "line", {
          x1: pts[u][0],
          y1: pts[u][1],
          x2: pts[v][0],
          y2: pts[v][1],
          stroke: bad ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": bad ? 5 : 3,
          "stroke-dasharray": bad ? "6 4" : null,
        });
      }

      for (let i = 0; i < 4; i++) {
        const c = nodeColors[i] % k;
        const p = pal[c];
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", { cx: pts[i][0], cy: pts[i][1], r: 28, fill: p.fill, stroke: p.stroke, "stroke-width": 3 });
        ctx.shape(g, "text", { x: pts[i][0], y: pts[i][1] + 6, "text-anchor": "middle", "font-size": 16, "font-weight": 800 }, `v${i + 1}`);
        H.makeClickable(
          g,
          () => {
            nodeColors[i] = (nodeColors[i] + 1) % k;
            ctx.sfx.pop();
            render();
          },
          `Cycle color of vertex ${i + 1}`,
        );
      }

      // Right polynomial card
      ctx.shape(layer, "rect", { x: 394, y: 44, width: 206, height: 294, rx: 18, fill: proper ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: proper ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 497, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Chromatic P(G, k)");
      ctx.shape(layer, "text", { x: 497, y: 118, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-violet)" }, polyFormula(graphId));
      ctx.shape(layer, "text", { x: 497, y: 162, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: val > 0 ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, `P(G, ${k}) = ${val}`);
      ctx.shape(layer, "text", { x: 497, y: 208, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, proper ? "✓ Current coloring valid!" : `✗ ${clashes.length} edge clash(es)`);
      ctx.shape(layer, "text", { x: 497, y: 256, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Deletion-Contraction:");
      ctx.shape(layer, "text", { x: 497, y: 278, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "P(G) = P(G−e) − P(G/e)");

      H.addReadout(ctx, [
        ["Polynomial", polyFormula(graphId)],
        [`P(G, ${k})`, `${val} proper colorings`, val > 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Clashes", `${clashes.length}`],
      ]);
      ctx.status(`P(G, ${k}) = ${val} (${clashes.length} clashes)`, proper ? "good" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "p4", label: "Path P₄" },
          { value: "c4", label: "Cycle C₄" },
          { value: "k4", label: "Clique K₄" },
        ],
        "c4",
        (v) => {
          graphId = v;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "k = 2" },
          { value: "3", label: "k = 3" },
          { value: "4", label: "k = 4" },
        ],
        "3",
        (v) => {
          k = Number(v);
          nodeColors = nodeColors.map((c) => c % k);
          render();
        },
      ),
    ]);

    render();
  }

  // 7. ug: Ramsey Party R(3,3) = 6 [PRESERVED]
  function mountRamseyPartyK6(ctx) {
    const H = helpers();
    let n = 6;
    let brush = "cycle";
    let edges = new Map();

    const svg = ctx.svg("Ramsey theory complete graph K5 and K6", "0 0 640 400");
    ctx.stage.append(svg);
    const stageLayer = ctx.shape(svg, "g", {});

    function edgeKey(i, j) {
      return i < j ? `${i}-${j}` : `${j}-${i}`;
    }

    function initGraph(newN, preset = "empty") {
      n = newN;
      edges = new Map();
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          let val = 0;
          if (preset === "k5-safe" && n === 5) {
            const diff = (j - i + 5) % 5;
            val = diff === 1 || diff === 4 ? 1 : 2;
          } else if (preset === "random") {
            val = Math.random() < 0.5 ? 1 : 2;
          }
          edges.set(edgeKey(i, j), val);
        }
      }
    }

    function findMonoTriangles() {
      const redTris = [];
      const blueTris = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const c1 = edges.get(edgeKey(i, j));
          if (!c1) continue;
          for (let k = j + 1; k < n; k++) {
            const c2 = edges.get(edgeKey(i, k));
            const c3 = edges.get(edgeKey(j, k));
            if (c1 === c2 && c2 === c3) {
              if (c1 === 1) redTris.push([i, j, k]);
              else blueTris.push([i, j, k]);
            }
          }
        }
      }
      return { redTris, blueTris };
    }

    function render() {
      stageLayer.replaceChildren();
      const cx = 198;
      const cy = 200;
      const R = 144;
      const pts = Array.from({ length: n }, (_, i) => {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      const { redTris, blueTris } = findMonoTriangles();
      const totalEdges = (n * (n - 1)) / 2;
      const coloredCount = [...edges.values()].filter((v) => v > 0).length;
      const allColored = coloredCount === totalEdges;
      const totalMono = redTris.length + blueTris.length;

      ctx.shape(stageLayer, "rect", { x: 16, y: 16, width: 364, height: 368, rx: 20, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      for (const tri of redTris) ctx.shape(stageLayer, "polygon", { points: tri.map((v) => pts[v].join(",")).join(" "), fill: "var(--cb-svg-coral-fill)", opacity: 0.7 });
      for (const tri of blueTris) ctx.shape(stageLayer, "polygon", { points: tri.map((v) => pts[v].join(",")).join(" "), fill: "var(--cb-svg-blue-fill)", opacity: 0.7 });

      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const key = edgeKey(i, j);
          const col = edges.get(key) || 0;
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[j];
          const eg = ctx.shape(stageLayer, "g", { class: "cb-clickable" });
          ctx.shape(eg, "line", {
            x1,
            y1,
            x2,
            y2,
            stroke: col === 1 ? "var(--cb-svg-coral)" : col === 2 ? "var(--cb-svg-blue)" : "var(--cb-svg-grid)",
            "stroke-width": col === 0 ? 2.5 : 4.2,
            "stroke-dasharray": col === 0 ? "5 4" : null,
            "stroke-linecap": "round",
          });
          ctx.shape(eg, "line", { x1, y1, x2, y2, stroke: "transparent", "stroke-width": 20 });
          H.makeClickable(
            eg,
            () => {
              const cur = edges.get(key) || 0;
              const next = brush === "red" ? 1 : brush === "blue" ? 2 : (cur + 1) % 3;
              edges.set(key, next);
              const after = findMonoTriangles();
              const afterAll = [...edges.values()].filter((v) => v > 0).length === totalEdges;
              if (n === 5 && afterAll && after.redTris.length + after.blueTris.length === 0) ctx.sfx.win();
              else if (after.redTris.length + after.blueTris.length > totalMono) ctx.sfx.whoosh();
              else ctx.sfx.pop();
              render();
            },
            `Color edge between guest ${i + 1} and ${j + 1}`,
          );
        }
      }

      for (let i = 0; i < n; i++) {
        const [vx, vy] = pts[i];
        ctx.shape(stageLayer, "circle", { cx: vx, cy: vy, r: 17, fill: i === 0 ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel-soft)", stroke: i === 0 ? "var(--cb-svg-amber)" : "var(--cb-svg-ink)", "stroke-width": 2.4 });
        ctx.shape(stageLayer, "text", { x: vx, y: vy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, String(i + 1));
      }

      ctx.shape(stageLayer, "rect", { x: 392, y: 16, width: 232, height: 368, rx: 20, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(stageLayer, "text", { x: 508, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `Party Graph K_${n}`);
      ctx.shape(stageLayer, "text", { x: 508, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `Colored: ${coloredCount} / ${totalEdges} edges`);

      let g1Red = 0;
      let g1Blue = 0;
      for (let j = 1; j < n; j++) {
        const c = edges.get(edgeKey(0, j));
        if (c === 1) g1Red++;
        if (c === 2) g1Blue++;
      }

      ctx.shape(stageLayer, "rect", { x: 408, y: 84, width: 200, height: 92, rx: 14, fill: "var(--cb-svg-amber-fill)", stroke: "var(--cb-svg-amber)", "stroke-width": 1.6 });
      ctx.shape(stageLayer, "text", { x: 508, y: 106, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Guest #1 meets ${n - 1} others:`);
      ctx.shape(stageLayer, "text", { x: 508, y: 130, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-coral-ink)" }, `🔴 Red: ${g1Red}   ·   🔵 Blue: ${g1Blue}`);
      ctx.shape(stageLayer, "text", { x: 508, y: 158, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, n === 6 ? "5 edges ⇒ ≥3 share a color!" : "4 edges ⇒ can stay 2 Red + 2 Blue");

      const safeWin = n === 5 && allColored && totalMono === 0;
      ctx.shape(stageLayer, "rect", {
        x: 408,
        y: 192,
        width: 200,
        height: 174,
        rx: 16,
        fill: safeWin ? "var(--cb-svg-mint-fill)" : totalMono > 0 ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-panel-soft)",
        stroke: safeWin ? "var(--cb-svg-mint)" : totalMono > 0 ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)",
        "stroke-width": 2,
      });
      ctx.shape(stageLayer, "text", { x: 508, y: 220, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Mono Triangles: ${totalMono}`);
      ctx.shape(stageLayer, "text", { x: 508, y: 246, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-coral-ink)" }, `All-Red ▲: ${redTris.length}`);
      ctx.shape(stageLayer, "text", { x: 508, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-blue-ink)" }, `All-Blue ▲: ${blueTris.length}`);
      ctx.shape(
        stageLayer,
        "text",
        { x: 508, y: 306, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: safeWin ? "var(--cb-svg-mint-ink)" : totalMono > 0 ? "var(--cb-svg-coral-ink)" : "var(--cb-svg-muted)" },
        safeWin ? "🌟 K₅ Safe! Zero ▲!" : totalMono > 0 ? (n === 6 ? "Proof: K₆ ALWAYS has ≥1 ▲!" : "Oops — mono ▲ formed!") : "Tap edges to paint!",
      );
      ctx.shape(stageLayer, "text", { x: 508, y: 344, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Ramsey R(3,3) = 6");

      H.addReadout(ctx, [
        ["Graph", `K_${n} (${totalEdges} edges)`],
        ["Colored", `${coloredCount} / ${totalEdges}`],
        ["Mono Triangles", `${totalMono}`, safeWin ? "var(--cb-svg-mint)" : totalMono > 0 ? "var(--cb-svg-coral)" : null],
      ]);
      ctx.status(safeWin ? "🌟 K₅ solved with 0 monochromatic triangles!" : totalMono > 0 ? `Found ${totalMono} monochromatic triangle(s) in K_${n}` : `Tap edges of K_${n} (${coloredCount}/${totalEdges} colored)`, safeWin ? "good" : totalMono > 0 ? "warn" : "");
    }

    const graphChip = ctx.chipGroup(
      [
        { value: "5", label: "K₅ (Possible!)" },
        { value: "6", label: "K₆ (Impossible!)" },
      ],
      "6",
      (v) => {
        initGraph(Number(v), "empty");
        render();
      },
    );
    H.ctrlRow(ctx, [graphChip]);
    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "cycle", label: "Cycle" },
          { value: "red", label: "🔴 Red" },
          { value: "blue", label: "🔵 Blue" },
        ],
        "cycle",
        (v) => {
          brush = v;
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🌟 K₅ Safe",
        () => {
          graphChip.setValue("5");
          initGraph(5, "k5-safe");
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn(
        "🎲 Random",
        () => {
          initGraph(n, "random");
          ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-sky" },
      ),
      ctx.btn("↺ Clear", () => {
        initGraph(n, "empty");
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    initGraph(6, "empty");
    render();
  }

  // 8. ug: Turán Triangle-Free Extremal Graphs
  function mountTuranExtremalGraphs(ctx) {
    const H = helpers();
    let n = 6;
    const edges = new Set();

    const svg = ctx.svg("Turan extremal triangle-free graphs", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function eKey(i, j) {
      return i < j ? `${i}-${j}` : `${j}-${i}`;
    }

    function loadTuran() {
      edges.clear();
      const half = Math.floor(n / 2);
      for (let i = 0; i < half; i++) {
        for (let j = half; j < n; j++) edges.add(eKey(i, j));
      }
    }

    function findTriangles() {
      const tris = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (!edges.has(eKey(i, j))) continue;
          for (let k = j + 1; k < n; k++) {
            if (edges.has(eKey(i, k)) && edges.has(eKey(j, k))) tris.push([i, j, k]);
          }
        }
      }
      return tris;
    }

    function render() {
      layer.replaceChildren();
      const bound = Math.floor((n * n) / 4);
      const tris = findTriangles();
      const free = tris.length === 0;
      const optimal = free && edges.size === bound;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const cx = 220;
      const cy = 200;
      const R = 132;
      const pts = Array.from({ length: n }, (_, i) => {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      for (const tri of tris) {
        ctx.shape(layer, "polygon", { points: tri.map((v) => pts[v].join(",")).join(" "), fill: "var(--cb-svg-coral-fill)", opacity: 0.75 });
      }

      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const k = eKey(i, j);
          const on = edges.has(k);
          const g = ctx.shape(layer, "g", { class: "cb-clickable" });
          ctx.shape(g, "line", {
            x1: pts[i][0],
            y1: pts[i][1],
            x2: pts[j][0],
            y2: pts[j][1],
            stroke: on ? (free ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)") : "var(--cb-svg-grid)",
            "stroke-width": on ? 4.2 : 1.6,
            "stroke-dasharray": on ? null : "4 4",
          });
          ctx.shape(g, "line", { x1: pts[i][0], y1: pts[i][1], x2: pts[j][0], y2: pts[j][1], stroke: "transparent", "stroke-width": 18 });
          H.makeClickable(
            g,
            () => {
              if (edges.has(k)) edges.delete(k);
              else edges.add(k);
              if (findTriangles().length === 0 && edges.size === bound) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            },
            `Toggle edge ${i + 1}-${j + 1}`,
            on,
          );
        }
      }

      for (let i = 0; i < n; i++) {
        const partA = i < Math.floor(n / 2);
        ctx.shape(layer, "circle", { cx: pts[i][0], cy: pts[i][1], r: 19, fill: partA ? "var(--cb-svg-blue-fill)" : "var(--cb-svg-amber-fill)", stroke: partA ? "var(--cb-svg-blue)" : "var(--cb-svg-amber)", "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: pts[i][0], y: pts[i][1] + 5, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, String(i + 1));
      }

      ctx.shape(layer, "rect", { x: 400, y: 44, width: 204, height: 306, rx: 18, fill: optimal ? "var(--cb-svg-mint-fill)" : !free ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-panel-soft)", stroke: optimal ? "var(--cb-svg-mint)" : !free ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 502, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Mantel's Bound (n=${n})`);
      ctx.shape(layer, "text", { x: 502, y: 122, "text-anchor": "middle", "font-size": 22, "font-weight": 800 }, `${edges.size} / ${bound}`);
      ctx.shape(layer, "text", { x: 502, y: 152, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `ex(${n}, K₃) = ⌊${n}²/4⌋ = ${bound}`);
      ctx.shape(layer, "text", { x: 502, y: 206, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: free ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, `Triangles: ${tris.length}`);
      ctx.shape(layer, "text", { x: 502, y: 254, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, optimal ? "🌟 Optimal Turán Graph!" : free ? "Triangle-free! Add more." : "Adding past bound forces K₃!");

      H.addReadout(ctx, [
        ["Edges", `${edges.size} / ${bound}`],
        ["Triangles K₃", `${tris.length}`, free ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Mantel Max", `⌊n²/4⌋ = ${bound}`],
      ]);
      ctx.status(optimal ? `🌟 Optimal Turán K_${Math.floor(n / 2)},${Math.ceil(n / 2)} (${bound} edges)!` : `Edges ${edges.size}/${bound}, triangles: ${tris.length}`, optimal ? "good" : free ? "" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "5", label: "n=5 (max 6)" },
          { value: "6", label: "n=6 (max 9)" },
        ],
        "6",
        (v) => {
          n = Number(v);
          loadTuran();
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "🌟 Load Turán K_{a,b}",
        () => {
          loadTuran();
          ctx.sfx.win();
          render();
        },
        { className: "cb-btn-mint" },
      ),
      ctx.btn("↺ Clear Edges", () => {
        edges.clear();
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    loadTuran();
    render();
  }

  // 9. ug: Pólya Necklace Enumeration
  function mountPolyaNecklaceEnumeration(ctx) {
    const H = helpers();
    let n = 4; // 4 or 6 beads
    let k = 2; // 2 or 3 colors
    let dihedral = false; // false = C_n rotations only, true = D_n rotations + flips
    let gStep = 0; // active group symmetry index 0..n-1

    const svg = ctx.svg("Polya cycle index necklace enumeration", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function cycleCountRotation(nn, shift) {
      return H.gcd(nn, shift);
    }

    function burnsideTotal(nn, kk, withFlips) {
      let sum = 0;
      for (let r = 0; r < nn; r++) sum += Math.pow(kk, cycleCountRotation(nn, r));
      if (!withFlips) return sum / nn;
      let flipSum = 0;
      if (nn % 2 === 1) flipSum = nn * Math.pow(kk, (nn + 1) / 2);
      else flipSum = (nn / 2) * Math.pow(kk, nn / 2 + 1) + (nn / 2) * Math.pow(kk, nn / 2);
      return (sum + flipSum) / (2 * nn);
    }

    function render() {
      layer.replaceChildren();
      const distinct = burnsideTotal(n, k, dihedral);
      const cyc = cycleCountRotation(n, gStep);
      const fixed = Math.pow(k, cyc);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Left cycle diagram of rotation r^gStep
      const cx = 196;
      const cy = 194;
      const R = 112;
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--cb-svg-grid)", "stroke-width": 3 });
      const orbColors = ["var(--cb-svg-mint)", "var(--cb-svg-blue)", "var(--cb-svg-amber)", "var(--cb-svg-violet)", "var(--cb-svg-coral)", "var(--cb-svg-ink)"];

      // Assign cycle IDs
      const vis = Array(n).fill(false);
      const cycOf = Array(n).fill(0);
      let cId = 0;
      for (let i = 0; i < n; i++) {
        if (!vis[i]) {
          let cur = i;
          while (!vis[cur]) {
            vis[cur] = true;
            cycOf[cur] = cId;
            const nxt = (cur + gStep) % n;
            if (gStep > 0) {
              const a1 = (cur * 2 * Math.PI) / n - Math.PI / 2;
              const a2 = (nxt * 2 * Math.PI) / n - Math.PI / 2;
              ctx.shape(layer, "line", {
                x1: cx + R * Math.cos(a1),
                y1: cy + R * Math.sin(a1),
                x2: cx + R * Math.cos(a2),
                y2: cy + R * Math.sin(a2),
                stroke: orbColors[cId % orbColors.length],
                "stroke-width": 3.2,
              });
            }
            cur = nxt;
          }
          cId++;
        }
      }

      for (let i = 0; i < n; i++) {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        const bx = cx + R * Math.cos(ang);
        const by = cy + R * Math.sin(ang);
        ctx.shape(layer, "circle", { cx: bx, cy: by, r: 21, fill: "var(--cb-svg-panel-soft)", stroke: orbColors[cycOf[i] % orbColors.length], "stroke-width": 3 });
        ctx.shape(layer, "text", { x: bx, y: by + 5, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, String(i + 1));
      }

      // Right Cycle Index Breakdown
      ctx.shape(layer, "rect", { x: 344, y: 38, width: 262, height: 320, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 475, y: 68, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `${dihedral ? `Dihedral D_${n}` : `Cyclic C_${n}`} · k = ${k} colors`);
      ctx.shape(layer, "text", { x: 475, y: 94, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `Rot r^${gStep}: ${cyc} cyc ⇒ ${k}^${cyc} = ${fixed} fixed`);

      for (let r = 0; r < n; r++) {
        const cr = cycleCountRotation(n, r);
        const isCur = r === gStep;
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: 358,
          y: 112 + r * 30,
          width: 234,
          height: 24,
          rx: 8,
          fill: isCur ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-panel)",
          stroke: isCur ? "var(--cb-svg-amber)" : "var(--cb-svg-grid)",
          "stroke-width": isCur ? 2 : 1.2,
        });
        ctx.shape(g, "text", { x: 475, y: 128 + r * 30, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, `r^${r}: gcd(${n},${r})=${cr} → ${k}^${cr}=${Math.pow(k, cr)}`);
        H.makeClickable(
          g,
          () => {
            gStep = r;
            ctx.sfx.pop();
            render();
          },
          `Inspect rotation ${r}`,
          isCur,
        );
      }

      ctx.shape(layer, "text", { x: 475, y: 334, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cb-svg-mint)" }, `Total Distinct = ${distinct}`);

      H.addReadout(ctx, [
        ["Group", dihedral ? `D_${n} (|G|=${2 * n})` : `C_${n} (|G|=${n})`],
        ["Rotation Cycles", `${cyc} cycles ⇒ ${fixed} fixed`],
        ["Distinct Necklaces", `${distinct}`, "var(--cb-svg-mint)"],
      ]);
      ctx.status(`Pólya count (${n} beads, ${k} colors, ${dihedral ? "flips" : "rotations"}) = ${distinct}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "4", label: "4 Beads" },
          { value: "6", label: "6 Beads" },
        ],
        "4",
        (v) => {
          n = Number(v);
          gStep = gStep % n;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "k = 2" },
          { value: "3", label: "k = 3" },
        ],
        "2",
        (v) => {
          k = Number(v);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn(
        "Toggle Flip Symmetry (Dₙ)",
        () => {
          dihedral = !dihedral;
          ctx.sfx.chime();
          render();
        },
        { className: "cb-btn-amber" },
      ),
    ]);

    render();
  }

  // 10. ug: Sperner Antichains & Posets (Boolean Lattice B_3)
  function mountSpernerChainsPosets(ctx) {
    const H = helpers();
    // All 8 subsets of {1,2,3}
    const subsets = [
      { mask: 0, label: "∅", level: 0, x: 240, y: 334 },
      { mask: 1, label: "{1}", level: 1, x: 110, y: 248 },
      { mask: 2, label: "{2}", level: 1, x: 240, y: 248 },
      { mask: 4, label: "{3}", level: 1, x: 370, y: 248 },
      { mask: 3, label: "{1,2}", level: 2, x: 110, y: 152 },
      { mask: 5, label: "{1,3}", level: 2, x: 240, y: 152 },
      { mask: 6, label: "{2,3}", level: 2, x: 370, y: 152 },
      { mask: 7, label: "{1,2,3}", level: 3, x: 240, y: 66 },
    ];
    let picked = new Set([1, 2, 4]); // start with size-1 layer (size 3 = Sperner max C(3,1)=3!)

    const svg = ctx.svg("Boolean lattice B3 and Sperner antichains", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function findComparablePairs() {
      const arr = [...picked];
      const bad = [];
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i];
          const b = arr[j];
          if ((a & b) === a || (a & b) === b) bad.push([a, b]);
        }
      }
      return bad;
    }

    function lymSum() {
      let s = 0;
      for (const m of picked) {
        const sub = subsets.find((x) => x.mask === m);
        s += 1 / H.comb(3, sub.level);
      }
      return s;
    }

    function render() {
      layer.replaceChildren();
      const badPairs = findComparablePairs();
      const isAntichain = badPairs.length === 0;
      const maxWin = isAntichain && picked.size === 3;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Hasse edges (differ by 1 bit)
      for (let i = 0; i < subsets.length; i++) {
        for (let j = i + 1; j < subsets.length; j++) {
          const a = subsets[i];
          const b = subsets[j];
          const diff = a.mask ^ b.mask;
          if (diff && (diff & (diff - 1)) === 0) {
            ctx.shape(layer, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "var(--cb-svg-grid)", "stroke-width": 2.2 });
          }
        }
      }

      // Highlight comparable bad pairs
      for (const [m1, m2] of badPairs) {
        const a = subsets.find((x) => x.mask === m1);
        const b = subsets.find((x) => x.mask === m2);
        ctx.shape(layer, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "var(--cb-svg-coral)", "stroke-width": 4.2, "stroke-dasharray": "6 4" });
      }

      for (const sub of subsets) {
        const on = picked.has(sub.mask);
        const hasClash = badPairs.some(([a, b]) => a === sub.mask || b === sub.mask);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: sub.x - 42,
          y: sub.y - 20,
          width: 84,
          height: 40,
          rx: 12,
          fill: hasClash ? "var(--cb-svg-coral-fill)" : on ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: hasClash ? "var(--cb-svg-coral)" : on ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)",
          "stroke-width": on ? 2.6 : 1.5,
        });
        ctx.shape(g, "text", { x: sub.x, y: sub.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, sub.label);
        H.makeClickable(
          g,
          () => {
            if (picked.has(sub.mask)) picked.delete(sub.mask);
            else picked.add(sub.mask);
            if (findComparablePairs().length === 0 && picked.size === 3) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          },
          `Toggle subset ${sub.label}`,
          on,
        );
      }

      // Right LYM & Sperner panel
      const lym = lymSum();
      ctx.shape(layer, "rect", { x: 434, y: 44, width: 170, height: 306, rx: 18, fill: maxWin ? "var(--cb-svg-mint-fill)" : !isAntichain ? "var(--cb-svg-coral-fill)" : "var(--cb-svg-panel-soft)", stroke: maxWin ? "var(--cb-svg-mint)" : !isAntichain ? "var(--cb-svg-coral)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 519, y: 76, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Sperner's Theorem");
      ctx.shape(layer, "text", { x: 519, y: 112, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Size |𝒜| = ${picked.size} / 3`);
      ctx.shape(layer, "text", { x: 519, y: 148, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: isAntichain ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, isAntichain ? "✓ Valid Antichain" : `✗ ${badPairs.length} chain clash!`);
      ctx.shape(layer, "text", { x: 519, y: 198, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `LYM Sum = ${H.fmt(lym, 2)}`);
      ctx.shape(layer, "text", { x: 519, y: 224, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "∑ 1/C(3,|A|) ≤ 1");
      ctx.shape(layer, "text", { x: 519, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Max = C(3, 1) = 3");

      H.addReadout(ctx, [
        ["Selected |𝒜|", `${picked.size}`],
        ["Antichain?", isAntichain ? "Yes ✓" : `No (${badPairs.length} A⊂B)`, isAntichain ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["LYM Sum", `${H.fmt(lym, 2)} ≤ 1`],
      ]);
      ctx.status(maxWin ? "🌟 Maximal Sperner antichain (size 3)!" : isAntichain ? `Valid antichain of size ${picked.size}` : "Incomparable rule broken: A ⊂ B!", maxWin ? "good" : isAntichain ? "" : "warn");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Layer 1 (Size 3)", () => {
        picked = new Set([1, 2, 4]);
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("Layer 2 (Size 3)", () => {
        picked = new Set([3, 5, 6]);
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-sky" }),
      ctx.btn("↺ Clear", () => {
        picked.clear();
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "generating-functions-coins",
      tier: "ug",
      icon: "💰",
      title: "Generating Function Coins",
      prompt: "Toggle coin bags and drag the S handle to read [xˢ] combinations off a polynomial!",
      speech: {
        en: "Multiply coin polynomials together and drag S to read how many ways make that exact sum!",
        fr: "Multiplie les polynômes de pièces et lis le coefficient de x puissance S !",
        zh: "把硬币多项式相乘，拖动目标总和 S，就能直接读出凑出 S 的方案数！",
        yue: "將銀仔多項式乘埋一齊，拉動目標總和 S 就可以讀出有幾多種方法！",
      },
      biggerIdea: {
        summary: "Exponents add when polynomials multiply—so each coin bag becomes a neat bracket, and the coefficient in front of xˢ counts every exact way to pay S cents!",
        formula: "[xˢ] (1+x+x²)(1+x²+x⁴)(1+x⁵) = # of coin selections summing to S",
        note: "Ordinary generating functions convert constrained integer partition problems into polynomial multiplication and Cauchy residues.",
      },
      mount: (ctx) => mountGeneratingFunctionCoins(helpers().wrapCtx(ctx)),
    },
    {
      id: "exponential-generating-functions",
      tier: "ug",
      icon: "📈",
      title: "Exponential Generating Functions",
      prompt: "Compare OGF vs EGF coefficients n![xⁿ]E(x) for labeled sequences, sets, and derangements!",
      speech: {
        en: "Exponential generating functions divide by n factorial so multiplying them automatically handles labeled relabeling!",
        fr: "Les séries génératrices exponentielles divisent par n factorielle pour compter les structures étiquetées !",
        zh: "指数型母函数在每项除以 n 的阶乘，乘积自然完成标号组合结构的重新分配！",
        yue: "指數型生成函數每項除以 n 階乘，相乘就會自動處理有標號結構嘅重新分配！",
      },
      biggerIdea: {
        summary: "When objects wear distinct name tags 1..n, dividing by n! turns binomial convolution C(n,k) into clean power-series multiplication!",
        formula: "E(x) = ∑ aₙ xⁿ/n!   |   e^{−x}/(1−x) = ∑ !n xⁿ/n!",
        note: "Notice how multiplying eˣ by itself gives e^{2x}, counting 2ⁿ ways to split labeled items.",
      },
      mount: (ctx) => mountExponentialGenFns(helpers().wrapCtx(ctx)),
    },
    {
      id: "stirling-numbers-kinds",
      tier: "ug",
      icon: "🌀",
      title: "Stirling Numbers 1st & 2nd Kind",
      prompt: "Split n elements into k cycles c(n,k) or k non-empty blocks S(n,k)!",
      speech: {
        en: "Stirling numbers of the second kind count non-empty set blocks, while the first kind counts permutation cycles!",
        fr: "Les nombres de Stirling comptent les partitions en k blocs ou les permutations à k cycles !",
        zh: "第二类斯特林数计算把集合分成 k 个非空子集的方法，第一类则计算恰好有 k 个轮换的排列数！",
        yue: "第二類斯特林數計將集合分成 k 個非空子集，第一類就計有 k 個循環嘅排列數！",
      },
      biggerIdea: {
        summary: "Element n either opens its own new block/cycle (1 way) or joins one of the existing structures—in S(n,k) it picks any of k blocks, while in c(n,k) it inserts after any of n−1 elements!",
        formula: "S(n,k) = k·S(n−1,k) + S(n−1,k−1)   |   c(n,k) = (n−1)·c(n−1,k) + c(n−1,k−1)",
        note: "Tap any entry in the Stirling triangle to inspect all concrete blocks or cycles.",
      },
      mount: (ctx) => mountStirlingNumbersKinds(helpers().wrapCtx(ctx)),
    },
    {
      id: "bell-set-partitions",
      tier: "ug",
      icon: "🔔",
      title: "Bell Numbers & Set Partitions",
      prompt: "Assign elements into groups to explore all Bₙ set partitions and Bell's recurrence!",
      speech: {
        en: "Sum Stirling numbers across all block counts to get Bell numbers—all ways to group a set!",
        fr: "En additionnant les nombres de Stirling, on obtient les nombres de Bell Bₙ !",
        zh: "把所有非空块数的斯特林数相加就得到贝尔数，表示把集合分组的全部方法！",
        yue: "將所有塊數嘅斯特林數加埋就係貝爾數，代表將集合分組嘅全部方法！",
      },
      biggerIdea: {
        summary: "To partition n+1 items, pick k friends to share element n+1's group (C(n,k) ways), then freely partition the remaining n−k items in B_{n−k} ways!",
        formula: "Bₙ = ∑_{k=1}^n S(n,k)   and   Bₙ₊₁ = ∑_{k=0}^n C(n,k) Bₖ",
        note: "Bell numbers grow fast: B₃=5, B₄=15, B₅=52, B₆=203.",
      },
      mount: (ctx) => mountBellSetPartitions(helpers().wrapCtx(ctx)),
    },
    {
      id: "prufer-cayley-trees",
      tier: "ug",
      icon: "🌲",
      title: "Prüfer Codes & Cayley's nⁿ⁻²",
      prompt: "Tap Prüfer digits or generate a code to walk the tree ↔ sequence bijection!",
      speech: {
        en: "Every labeled tree on n vertices translates one-to-one into a Prüfer list of length n minus two!",
        fr: "Chaque arbre étiqueté à n sommets correspond bijectivement à un code de Prüfer de longueur n moins deux !",
        zh: "每棵 n 个顶点的标号树都与一条长度为 n 减 2 的普吕弗序列一一对应，所以共有 n 的 n−2 次方棵树！",
        yue: "每棵 n 個頂點嘅標號樹都同一條長度 n 減 2 嘅 Prüfer 序列一一對應！",
      },
      biggerIdea: {
        summary: "Repeatedly snipping the smallest labeled leaf and writing down its neighbor produces an (n−2)-tuple of digits 1..n—proving Cayley's formula in one clean stroke!",
        formula: "|Labeled trees on n vertices| = nⁿ⁻²",
        note: "Any vertex v appears in the Prüfer code exactly deg(v) − 1 times!",
      },
      mount: (ctx) => mountPruferCayleyTrees(helpers().wrapCtx(ctx)),
    },
    {
      id: "chromatic-polynomials",
      tier: "ug",
      icon: "🎨",
      title: "Chromatic Polynomials P(G, k)",
      prompt: "Test k-colorings on graphs and step deletion-contraction P(G) = P(G−e) − P(G/e)!",
      speech: {
        en: "The number of valid k-colorings of any graph is always a polynomial in k!",
        fr: "Le nombre de k-colorations propres d'un graphe est toujours un polynôme en k !",
        zh: "任意图的合法 k 着色方案数总是一个关于颜色数 k 的多项式！",
        yue: "任意圖嘅合法 k 著色方案數永遠係一個關於顏色數 k 嘅多項式！",
      },
      biggerIdea: {
        summary: "In G−e, the endpoints of edge e can either differ (valid in G) or match (valid in contracted G/e)—so deleting minus contracting computes P(G, k) recursively!",
        formula: "P(G, k) = P(G − e, k) − P(G / e, k)",
        note: "Notice P(K₄, 3) = 0 because 3 colors cannot color 4 mutually adjacent vertices.",
      },
      mount: (ctx) => mountChromaticPolynomials(helpers().wrapCtx(ctx)),
    },
    {
      id: "ramsey-party-k6",
      tier: "ug",
      icon: "🕸️",
      title: "Ramsey Party R(3,3) = 6",
      prompt: "Paint every edge Red or Blue and try to dodge a single-color triangle!",
      speech: {
        en: "Try coloring every line red or blue without making a same-color triangle. Five guests succeed, six is impossible!",
        fr: "Essaie d'éviter un triangle unicolore : possible à cinq sommets, impossible à six !",
        zh: "用红蓝两色连线，试着避开同色三角形：五个人可以做到，六个人绝对不可能！",
        yue: "用紅藍兩色畫線，試下避開同色三角形：五個人做到，六個人絕對冇可能！",
      },
      biggerIdea: {
        summary: "With 5 party guests, a tidy red pentagon and blue star keeps every triangle mixed. Invite a 6th guest, and pure chaos vanishes—a monochromatic triangle MUST appear!",
        formula: "R(3,3) = 6: every 2-coloring of K₆ contains a monochromatic K₃",
        note: "Proof: Guest 1 has 5 edges ⇒ ≥3 share one color (say Red to {u,v,w}). Any Red edge in {u,v,w} closes a Red K₃; otherwise {u,v,w} is a Blue K₃.",
      },
      mount: (ctx) => mountRamseyPartyK6(helpers().wrapCtx(ctx)),
    },
    {
      id: "turan-extremal-graphs",
      tier: "ug",
      icon: "📐",
      title: "Turán Triangle-Free Graphs",
      prompt: "Add edges on n vertices without making a triangle and test Mantel's ⌊n²/4⌋ ceiling!",
      speech: {
        en: "Split vertices into two equal halves and connect only across halves to pack the maximum edges without any triangle!",
        fr: "Sépare les sommets en deux moitiés égales pour obtenir le graphe sans triangle le plus dense !",
        zh: "把顶点均分两组只连跨组边，就能在不出现三角形的前提下连出最多的边！",
        yue: "將頂點平分兩組只連跨組邊，就可以喺唔出現三角形之下連到最多嘅邊！",
      },
      biggerIdea: {
        summary: "Mantel's Theorem (1907) proves that no triangle-free graph on n vertices can beat the balanced complete bipartite graph K_{⌊n/2⌋, ⌈n/2⌉}.",
        formula: "ex(n, K₃) = ⌊n² / 4⌋   (n=5 ⇒ 6, n=6 ⇒ 9)",
        note: "Turán's Theorem generalizes this to K_{r+1}-free graphs using r balanced parts.",
      },
      mount: (ctx) => mountTuranExtremalGraphs(helpers().wrapCtx(ctx)),
    },
    {
      id: "polya-necklace-enumeration",
      tier: "ug",
      icon: "📿",
      title: "Pólya Necklace Enumeration",
      prompt: "Rotate and flip k-colored rings to verify Pólya's cycle-index average!",
      speech: {
        en: "Burnside and Pólya count symmetry orbits by averaging k raised to the number of cycles of each symmetry move!",
        fr: "Le théorème de Pólya compte les colliers distincts en moyennant k puissance le nombre de cycles !",
        zh: "波利亚计数定理通过对每种对称变换的轮换数求平均，精确算出本质不同的项链数量！",
        yue: "波利亞計數定理通過對每種對稱變換嘅循環數求平均，精準計出唔同嘅頸鏈數！",
      },
      biggerIdea: {
        summary: "A coloring is fixed by symmetry g if and only if every bead in the same cycle of g wears the same color—giving k^{c(g)} fixed colorings!",
        formula: "|X / G| = (1 / |G|) ∑_{g ∈ G} k^{c(g)}",
        note: "Notice how allowing 3D flips switches the symmetry group from Cyclic Cₙ to Dihedral Dₙ.",
      },
      mount: (ctx) => mountPolyaNecklaceEnumeration(helpers().wrapCtx(ctx)),
    },
    {
      id: "sperner-chains-posets",
      tier: "ug",
      icon: "💎",
      title: "Sperner Antichains & Posets",
      prompt: "Pick subsets in the Boolean lattice B₃ to build the largest incomparable antichain!",
      speech: {
        en: "An antichain lets no subset contain another—and Sperner's theorem proves the middle layer is always largest!",
        fr: "Une antichaîne interdit qu'un sous-ensemble en contienne un autre : la couche centrale est maximale !",
        zh: "反链要求任意两个子集互不包含，斯珀纳定理证明最宽的一层永远是中间层！",
        yue: "反鏈要求任意兩個子集互不包含，Sperner 定理證明最闊嘅永遠係中間層！",
      },
      biggerIdea: {
        summary: "Every maximal chain in Bₙ crosses an antichain at most once. By averaging over all n! chains, Lubell-Yamamoto-Meshalkin (LYM) proves ∑ 1/C(n,|A|) ≤ 1!",
        formula: "max |𝒜| = C(n, ⌊n/2⌋)   and   ∑_{A∈𝒜} 1/C(n, |A|) ≤ 1",
        note: "Tap subsets in B₃ to test LYM sums and trigger containment clashes.",
      },
      mount: (ctx) => mountSpernerChainsPosets(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("combinatorics", "u4-ug-enumerative", chapters);
})();
