/* Unit 3 · Decimals, Factors & Primes (7–12, 8 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.LongDivShared;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panelBox, makeClickable, gcd, primeFactors } = H;

  // 3.1 Original Ch.3: Decimal & Repeating Lab — preserved
  function mountDecimalRepeatingLab(ctx) {
    let num = 1;
    let den = 7;
    let digits = [];
    let remainders = [];
    let repeatStart = -1;
    let terminated = false;

    const svg = ctx.svg("Decimal division and repeating remainder loop", "0 0 640 400");
    ctx.stage.append(svg);
    const leftLayer = ctx.shape(svg, "g", {});
    const loopLayer = ctx.shape(svg, "g", {});

    function init() {
      const whole = Math.floor(num / den);
      const r0 = num % den;
      digits = [whole];
      remainders = [r0];
      repeatStart = -1;
      terminated = r0 === 0;
      render();
    }

    function stepDecimal() {
      if (terminated || repeatStart >= 0 || digits.length >= 14) return;
      const prevR = remainders[remainders.length - 1];
      const nextVal = prevR * 10;
      const q = Math.floor(nextVal / den);
      const r = nextVal % den;
      digits.push(q);
      if (r === 0) {
        remainders.push(0);
        terminated = true;
        ctx.sfx.win();
      } else {
        const seen = remainders.indexOf(r);
        remainders.push(r);
        if (seen >= 0) {
          repeatStart = seen;
          ctx.sfx.win();
        } else {
          ctx.sfx.pop();
        }
      }
      render();
    }

    function solveAll() {
      while (!terminated && repeatStart < 0 && digits.length < 14) {
        const prevR = remainders[remainders.length - 1];
        const nextVal = prevR * 10;
        const q = Math.floor(nextVal / den);
        const r = nextVal % den;
        digits.push(q);
        if (r === 0) {
          remainders.push(0);
          terminated = true;
        } else {
          const seen = remainders.indexOf(r);
          remainders.push(r);
          if (seen >= 0) repeatStart = seen;
        }
      }
      ctx.sfx.win();
      render();
    }

    function formatDecimal() {
      const whole = digits[0];
      const frac = digits.slice(1);
      if (!frac.length) return String(whole);
      if (repeatStart >= 0) {
        const nonRep = frac.slice(0, repeatStart).join("");
        const rep = frac.slice(repeatStart).join("");
        return `${whole}.${nonRep}(${rep})̅`;
      }
      return `${whole}.${frac.join("")}${terminated ? "" : "…"}`;
    }

    function render() {
      leftLayer.replaceChildren();
      loopLayer.replaceChildren();

      ctx.shape(leftLayer, "rect", { x: 36, y: 34, width: 280, height: 328, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(leftLayer, "text", { x: 54, y: 64, "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `${num} ÷ ${den} = ${formatDecimal()}`);
      ctx.shape(leftLayer, "text", { x: 54, y: 86, "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "Pull down .0 at every step:");

      const maxRows = Math.min(remainders.length - 1, 8);
      for (let i = 0; i < maxRows; i++) {
        const prevR = remainders[i];
        const qDig = digits[i + 1];
        const nextR = remainders[i + 1];
        const ry = 114 + i * 29;
        const isCycleHit = repeatStart >= 0 && i === remainders.length - 2;
        ctx.shape(leftLayer, "rect", { x: 50, y: ry - 17, width: 252, height: 24, rx: 8, fill: isCycleHit ? "#fef3c7" : "var(--surface)", stroke: isCycleHit ? "#d97706" : "var(--line)", "stroke-width": 1.2 });
        ctx.shape(leftLayer, "text", { x: 60, y: ry, "font-size": 13, "font-weight": 700, fill: isCycleHit ? "#92400e" : "var(--ink)" }, `${prevR}×10 = ${prevR * 10}  →  q=${qDig},  r=${nextR}`);
      }

      ctx.shape(loopLayer, "rect", { x: 332, y: 34, width: 270, height: 328, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(loopLayer, "text", { x: 467, y: 60, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Remainder Ring (mod ${den})`);

      const cx = 467;
      const cy = 204;
      const rad = 104;
      const coords = Array.from({ length: den }, (_, r) => {
        const ang = (r / den) * 2 * Math.PI - Math.PI / 2;
        return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
      });

      for (let i = 0; i < remainders.length - 1; i++) {
        const a = coords[remainders[i]];
        const b = coords[remainders[i + 1]];
        const inCycle = repeatStart >= 0 && i >= repeatStart;
        ctx.shape(loopLayer, "line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: inCycle ? "#d97706" : "#0284c7", "stroke-width": inCycle ? 3.5 : 2.2, opacity: inCycle ? 0.95 : 0.7 });
      }

      coords.forEach(([nx, ny], r) => {
        const visited = remainders.includes(r);
        const inCycle = repeatStart >= 0 && remainders.slice(repeatStart).includes(r);
        const isCurrent = remainders[remainders.length - 1] === r;
        ctx.shape(loopLayer, "circle", { cx: nx, cy: ny, r: isCurrent ? 18 : 15, fill: r === 0 && terminated ? "#10b981" : inCycle ? "#fbbf24" : visited ? "#38bdf8" : "var(--surface)", stroke: isCurrent ? "#92400e" : "var(--ink)", "stroke-width": isCurrent ? 3 : 1.5 });
        ctx.shape(loopLayer, "text", { x: nx, y: ny + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: visited || (r === 0 && terminated) ? "#0f172a" : "var(--ink)" }, String(r));
      });

      const cycleLen = repeatStart >= 0 ? remainders.length - 1 - repeatStart : 0;
      ctx.status(
        terminated
          ? `🌟 Terminates! ${num}/${den} = ${formatDecimal()}`
          : repeatStart >= 0
            ? `🔁 Rem ${remainders[remainders.length - 1]} repeated! Period = ${cycleLen}.`
            : `Tap "Next Digit →" to pull .0 & watch the ring!`,
        terminated || repeatStart >= 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Decimal", formatDecimal(), "var(--ld-mint-ink)"],
        ["Last Rem", `${remainders[remainders.length - 1]} (0..${den - 1})`],
        ["Type", terminated ? "Terminating" : repeatStart >= 0 ? `Repeating (${cycleLen})` : "Exploring…"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1 ÷ 7", () => { num = 1; den = 7; ctx.sfx.pop(); init(); }, { className: "ld-btn-amber" }),
      ctx.btn("1 ÷ 3", () => { num = 1; den = 3; ctx.sfx.pop(); init(); }, { className: "ld-btn-amber" }),
      ctx.btn("5 ÷ 6", () => { num = 5; den = 6; ctx.sfx.pop(); init(); }, { className: "ld-btn-sky" }),
      ctx.btn("3 ÷ 8", () => { num = 3; den = 8; ctx.sfx.pop(); init(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Num", () => { num = clamp(num - 1, 1, 19); ctx.sfx.pop(); init(); }),
      ctx.btn("+ Num", () => { num = clamp(num + 1, 1, 19); ctx.sfx.pop(); init(); }),
      ctx.btn("− Den", () => { den = clamp(den - 1, 2, 12); ctx.sfx.pop(); init(); }),
      ctx.btn("+ Den", () => { den = clamp(den + 1, 2, 12); ctx.sfx.pop(); init(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Next Digit →", stepDecimal, { primary: true }),
      ctx.btn("Find Cycle", solveAll, { className: "ld-btn-violet" }),
      ctx.btn("↺", () => { ctx.sfx.whoosh(); init(); }, { ariaLabel: "Reset decimal" }),
    ]);

    init();
  }

  // 3.2 Original Ch.4: Prime Factor Tree, GCD & LCM — preserved
  function mountPrimeFactorTree(ctx) {
    const pairs = [
      { a: 12, b: 18 },
      { a: 24, b: 36 },
      { a: 30, b: 42 },
      { a: 48, b: 60 },
    ];
    let pIdx = 0;
    let view = "tree";
    let overlap = 1;
    let treeA = null;
    let treeB = null;
    let idSeq = 1;

    const svg = ctx.svg("Prime factor tree and Venn GCD LCM explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const vennTrackX0 = 368;
    const vennTrackX1 = 468;
    const vennHandle = ctx.handle(handleLayer, vennTrackX0, 326, {
      color: "#0369a1",
      r: 13,
      hitR: 24,
      label: "⭕",
      pulse: true,
      attrs: { "aria-label": "Drag Venn circle B to overlap or separate" },
      onDrag: {
        onMove: (px) => {
          if (view !== "venn") return;
          const next = clamp((vennTrackX1 - px) / (vennTrackX1 - vennTrackX0), 0, 1);
          const snapped = next > 0.72 ? 1 : next < 0.2 ? 0 : Math.round(next * 20) / 20;
          if (snapped !== overlap) {
            const wasMerged = overlap >= 0.65;
            overlap = snapped;
            if (!wasMerged && overlap >= 0.65) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function bestFactorPair(n) {
      if (n < 4) return null;
      const root = Math.floor(Math.sqrt(n));
      for (let d = root; d >= 2; d--) {
        if (n % d === 0) return [d, n / d];
      }
      return null;
    }

    function makeNode(val) {
      return { id: idSeq++, val, left: null, right: null };
    }

    function resetTrees() {
      const pair = pairs[pIdx];
      treeA = makeNode(pair.a);
      treeB = makeNode(pair.b);
      render();
    }

    function splitNode(node) {
      if (!node || node.left) return false;
      const fp = bestFactorPair(node.val);
      if (!fp) return false;
      node.left = makeNode(fp[0]);
      node.right = makeNode(fp[1]);
      return true;
    }

    function findFirstComposite(node) {
      if (!node) return null;
      if (!node.left) return bestFactorPair(node.val) ? node : null;
      return findFirstComposite(node.left) || findFirstComposite(node.right);
    }

    function splitAll(node) {
      if (!node) return;
      if (!node.left && bestFactorPair(node.val)) splitNode(node);
      if (node.left) {
        splitAll(node.left);
        splitAll(node.right);
      }
    }

    function collectLeaves(node, out = []) {
      if (!node) return out;
      if (!node.left) out.push(node.val);
      else {
        collectLeaves(node.left, out);
        collectLeaves(node.right, out);
      }
      return out;
    }

    function leafCount(node) {
      if (!node) return 0;
      if (!node.left) return 1;
      return leafCount(node.left) + leafCount(node.right);
    }

    function computeTreeLayout(node, x0, x1, depth, outNodes, outEdges) {
      const cx = (x0 + x1) / 2;
      const cy = 84 + depth * 68;
      const isComposite = !node.left && bestFactorPair(node.val) !== null;
      const isPrimeLeaf = !node.left && bestFactorPair(node.val) === null;
      outNodes.push({ node, cx, cy, isComposite, isPrimeLeaf });
      if (node.left && node.right) {
        const lCount = leafCount(node.left);
        const rCount = leafCount(node.right);
        const splitX = x0 + ((x1 - x0) * lCount) / (lCount + rCount);
        const childY = 84 + (depth + 1) * 68;
        outEdges.push({ x1: cx, y1: cy, x2: (x0 + splitX) / 2, y2: childY });
        outEdges.push({ x1: cx, y1: cy, x2: (splitX + x1) / 2, y2: childY });
        computeTreeLayout(node.left, x0, splitX, depth + 1, outNodes, outEdges);
        computeTreeLayout(node.right, splitX, x1, depth + 1, outNodes, outEdges);
      }
    }

    function computeVennParts(a, b) {
      const fa = primeFactors(a);
      const fb = primeFactors(b);
      const shared = [];
      const onlyA = [];
      const usedB = new Set();
      for (const p of fa) {
        const idx = fb.findIndex((q, j) => q === p && !usedB.has(j));
        if (idx >= 0) {
          usedB.add(idx);
          shared.push(p);
        } else {
          onlyA.push(p);
        }
      }
      const onlyB = fb.filter((_, j) => !usedB.has(j));
      const g = shared.reduce((acc, v) => acc * v, 1);
      const l = (a * b) / g;
      return { fa, fb, shared, onlyA, onlyB, g, l };
    }

    function drawPrimeBadge(x, y, val, tone = "prime") {
      const bg = tone === "shared" ? "var(--ld-svg-prime-bg)" : tone === "a" ? "var(--ld-sky)" : "var(--ld-amber)";
      const stroke = tone === "shared" ? "var(--ld-svg-prime-stroke)" : tone === "a" ? "var(--ld-svg-venn-a-stroke)" : "var(--ld-svg-venn-b-stroke)";
      const ink = tone === "shared" ? "var(--ld-svg-prime-ink)" : tone === "a" ? "var(--ld-svg-venn-a-ink)" : "var(--ld-svg-venn-b-ink)";
      ctx.shape(drawLayer, "circle", { cx: x, cy: y, r: 16, fill: bg, stroke, "stroke-width": 2.2 });
      ctx.shape(drawLayer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: ink }, String(val));
    }

    function render() {
      drawLayer.replaceChildren();
      const pair = pairs[pIdx];
      const { fa, fb, shared, onlyA, onlyB, g, l } = computeVennParts(pair.a, pair.b);

      if (view === "tree") {
        handleLayer.style.display = "none";

        ctx.shape(drawLayer, "rect", { x: 26, y: 26, width: 286, height: 300, rx: 20, fill: "var(--ld-svg-panel)", stroke: "var(--line)", "stroke-width": 1.6 });
        ctx.shape(drawLayer, "rect", { x: 328, y: 26, width: 286, height: 300, rx: 20, fill: "var(--ld-svg-panel)", stroke: "var(--line)", "stroke-width": 1.6 });

        ctx.shape(drawLayer, "text", { x: 169, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-svg-sky-ink)" }, `Tree A = ${pair.a}`);
        ctx.shape(drawLayer, "text", { x: 471, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-svg-warn-ink)" }, `Tree B = ${pair.b}`);

        const renderTree = (root, x0, x1) => {
          const nodes = [];
          const edges = [];
          computeTreeLayout(root, x0, x1, 0, nodes, edges);

          for (const e of edges) {
            ctx.shape(drawLayer, "line", { x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, stroke: "var(--muted)", "stroke-width": 2.4 });
          }

          for (const item of nodes) {
            const { node, cx, cy, isComposite, isPrimeLeaf } = item;
            if (isPrimeLeaf) {
              ctx.shape(drawLayer, "circle", { cx, cy, r: 23, fill: "var(--ld-svg-prime-stroke)", opacity: 0.2 });
            }
            const gNode = ctx.shape(drawLayer, "g", {
              class: isComposite ? "ld-clickable" : "",
              ...(isComposite ? { role: "button", tabindex: "0", "aria-label": `Split factor ${node.val}` } : {}),
            });
            if (isComposite) ctx.shape(gNode, "circle", { cx, cy, r: 24, fill: "transparent" });
            ctx.shape(gNode, "circle", {
              cx,
              cy,
              r: 18,
              fill: isPrimeLeaf ? "var(--ld-svg-prime-bg)" : isComposite ? "var(--ld-svg-comp-bg)" : "var(--ld-svg-card)",
              stroke: isPrimeLeaf ? "var(--ld-svg-prime-stroke)" : isComposite ? "var(--ld-svg-comp-stroke)" : "var(--line-strong)",
              "stroke-width": isComposite ? 2.6 : 2,
              "stroke-dasharray": isComposite ? "4 2" : null,
            });
            ctx.shape(
              gNode,
              "text",
              {
                x: cx,
                y: cy + 5,
                "text-anchor": "middle",
                "font-size": 14,
                "font-weight": 800,
                fill: isPrimeLeaf ? "var(--ld-svg-prime-ink)" : isComposite ? "var(--ld-svg-comp-ink)" : "var(--ink)",
                "pointer-events": "none",
              },
              String(node.val),
            );
            if (isComposite) {
              const doSplit = () => {
                splitNode(node);
                const doneNow = !findFirstComposite(treeA) && !findFirstComposite(treeB);
                if (doneNow) ctx.sfx.win();
                else ctx.sfx.pop();
                render();
              };
              gNode.onclick = doSplit;
              gNode.onkeydown = (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  doSplit();
                }
              };
            }
          }
        };

        renderTree(treeA, 40, 298);
        renderTree(treeB, 342, 600);

        const leavesA = collectLeaves(treeA).sort((x, y) => x - y);
        const leavesB = collectLeaves(treeB).sort((x, y) => x - y);
        const allSplit = !findFirstComposite(treeA) && !findFirstComposite(treeB);

        ctx.shape(drawLayer, "rect", {
          x: 26,
          y: 334,
          width: 588,
          height: 44,
          rx: 14,
          fill: allSplit ? "var(--ld-svg-prime-bg)" : "var(--ld-svg-panel)",
          stroke: allSplit ? "var(--ld-svg-prime-stroke)" : "var(--line)",
          "stroke-width": 1.6,
        });
        ctx.shape(
          drawLayer,
          "text",
          { x: 320, y: 361, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: allSplit ? "var(--ld-svg-prime-ink)" : "var(--ink)" },
          allSplit
            ? `${pair.a} = ${leavesA.join("×")}   ·   ${pair.b} = ${leavesB.join("×")}   ·   GCD = ${g},  LCM = ${l}`
            : `Tap dashed amber nodes on the trees to crack them into prime leaves!`,
        );

        ctx.status(allSplit ? `🌟 Prime leaves ready! Switch to Venn GCD & LCM.` : `Tap amber composite nodes to split into primes!`, allSplit ? "good" : "");
        addReadout(ctx, [
          [`${pair.a} factors`, leavesA.join(" × ")],
          [`${pair.b} factors`, leavesB.join(" × ")],
          ["GCD", allSplit ? `${shared.join(" × ") || "1"} = ${g}` : "Split trees…", "var(--accent)"],
          ["LCM", allSplit ? String(l) : "…"],
        ]);
      } else {
        handleLayer.style.display = "";

        ctx.shape(drawLayer, "rect", { x: 26, y: 26, width: 588, height: 352, rx: 22, fill: "var(--ld-svg-panel)", stroke: "var(--line)", "stroke-width": 1.6 });

        const cxA = 228;
        const cxB = vennTrackX1 - overlap * (vennTrackX1 - vennTrackX0);
        const cy = 180;
        const r = 114;
        const merged = overlap >= 0.65;

        ctx.shape(drawLayer, "text", { x: 320, y: 52, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
          merged ? `Venn Overlap: Intersection = GCD (${g})  ·  Union = LCM (${l})` : `Drag ⭕ left to merge Circle B (${pair.b}) with Circle A (${pair.a})!`);

        ctx.shape(drawLayer, "circle", { cx: cxA, cy, r, fill: "var(--ld-svg-venn-a)", stroke: "var(--ld-svg-venn-a-stroke)", "stroke-width": 2.4 });
        ctx.shape(drawLayer, "circle", { cx: cxB, cy, r, fill: "var(--ld-svg-venn-b)", stroke: "var(--ld-svg-venn-b-stroke)", "stroke-width": 2.4 });

        ctx.shape(drawLayer, "text", { x: cxA - 52, y: 90, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-svg-venn-a-ink)" }, `A = ${pair.a}`);
        ctx.shape(drawLayer, "text", { x: cxB + 52, y: 90, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-svg-venn-b-ink)" }, `B = ${pair.b}`);

        if (merged) {
          const midX = (cxA + cxB) / 2;
          ctx.shape(drawLayer, "text", { x: midX, y: 112, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ld-svg-prime-ink)" }, "GCD");
          shared.forEach((p, idx) => drawPrimeBadge(midX, 144 + idx * 38, p, "shared"));
          onlyA.forEach((p, idx) => drawPrimeBadge(cxA - 52, 134 + idx * 40, p, "a"));
          onlyB.forEach((p, idx) => drawPrimeBadge(cxB + 52, 134 + idx * 40, p, "b"));
        } else {
          fa.forEach((p, idx) => drawPrimeBadge(cxA - 24 + (idx % 2) * 44, 132 + Math.floor(idx / 2) * 42, p, "a"));
          fb.forEach((p, idx) => drawPrimeBadge(cxB - 24 + (idx % 2) * 44, 132 + Math.floor(idx / 2) * 42, p, "b"));
        }

        ctx.shape(drawLayer, "line", { x1: vennTrackX0, y1: 326, x2: vennTrackX1, y2: 326, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
        moveHandle(vennHandle, cxB, 326);

        ctx.shape(drawLayer, "text", { x: 196, y: 332, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ld-svg-accent-ink)" }, `GCD = ${shared.join("×") || 1} = ${g}   ·   LCM = ${l}`);
        ctx.shape(drawLayer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `Check: A × B = ${pair.a} × ${pair.b} = ${pair.a * pair.b}  =  GCD × LCM = ${g} × ${l}`);

        ctx.status(merged ? `🌟 GCD = ${g} (overlap); LCM = ${l} (all primes).` : `Drag ⭕ left to overlap circles for GCD & LCM!`, merged ? "good" : "");
        addReadout(ctx, [
          ["Shared (GCD)", `${shared.join(" × ") || "1"} = ${g}`, "var(--accent)"],
          ["Union (LCM)", `${[...onlyA, ...shared, ...onlyB].join(" × ")} = ${l}`],
          ["A×B = G×L", `${pair.a * pair.b} = ${g * l}`],
        ]);
      }
    }

    const modeChips = ctx.chipGroup(
      [
        { value: "tree", label: "🌲 Factor Trees" },
        { value: "venn", label: "⭕ Venn GCD & LCM" },
      ],
      view,
      (val) => {
        view = val;
        if (view === "venn") {
          splitAll(treeA);
          splitAll(treeB);
          overlap = 1;
        }
        render();
      },
    );
    ctx.controls.append(modeChips);

    ctrlRow(
      ctx,
      pairs.map((p, idx) =>
        ctx.btn(`${p.a} & ${p.b}`, () => { pIdx = idx; ctx.sfx.pop(); resetTrees(); }, { className: idx % 2 === 0 ? "ld-btn-sky" : "ld-btn-amber" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Split Next", () => {
        view = "tree";
        modeChips.setValue("tree");
        const target = findFirstComposite(treeA) || findFirstComposite(treeB);
        if (target) {
          splitNode(target);
          const doneNow = !findFirstComposite(treeA) && !findFirstComposite(treeB);
          if (doneNow) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        }
      }, { primary: true }),
      ctx.btn("Split All", () => { splitAll(treeA); splitAll(treeB); ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Reset", () => { ctx.sfx.whoosh(); resetTrees(); }),
    ]);

    resetTrees();
  }

  // 3.3 Dividing Decimals by Decimals (×10^k Shifter)
  function mountDecimalDividendShift(ctx) {
    const cases = [
      { a: 1.44, b: 0.12, maxK: 2 },
      { a: 3.6, b: 0.4, maxK: 1 },
      { a: 0.84, b: 0.07, maxK: 2 },
      { a: 6.25, b: 2.5, maxK: 1 },
    ];
    let cIdx = 0;
    let shiftK = 0;

    const svg = ctx.svg("Decimal divisor power of 10 shifter", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 140;
    const trackX1 = 500;
    const trackY = 326;

    const kHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#0284c7",
      r: 14,
      hitR: 24,
      label: "10ᵏ",
      pulse: true,
      attrs: { "aria-label": "Drag decimal shift exponent k" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - trackX0) / (trackX1 - trackX0)) * 2), 0, 2);
          if (next !== shiftK) {
            shiftK = next;
            if (shiftK >= cases[cIdx].maxK) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const { a, b, maxK } = cases[cIdx];
      const mult = Math.pow(10, shiftK);
      const aScaled = Number((a * mult).toFixed(4));
      const bScaled = Number((b * mult).toFixed(4));
      const quotient = Number((a / b).toFixed(4));
      const cleanDivisor = Number.isInteger(bScaled);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Multiply BOTH top and bottom by 10^${shiftK} = ${mult}`);

      ctx.shape(layer, "rect", { x: 86, y: 86, width: 468, height: 84, rx: 16, fill: "var(--surface)", stroke: "#0284c7", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 136, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "var(--ink)" }, `${aScaled}  ÷  ${bScaled}  =  ${quotient}`);

      ctx.shape(layer, "rect", { x: 140, y: 194, width: 360, height: 74, rx: 14, fill: cleanDivisor ? "var(--ld-mint)" : "var(--ld-amber)", stroke: cleanDivisor ? "#0f6e56" : "#d97706", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 224, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: cleanDivisor ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" }, cleanDivisor ? `✓ Whole-number divisor ${bScaled}!` : `Divisor ${bScaled} still has decimals — slide right!`);
      ctx.shape(layer, "text", { x: 320, y: 250, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Ratio stays ${quotient} for every k!`);

      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      [0, 1, 2].forEach((kv) => {
        const tx = trackX0 + (kv / 2) * (trackX1 - trackX0);
        ctx.shape(layer, "text", { x: tx, y: trackY + 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, `×${Math.pow(10, kv)}`);
      });
      moveHandle(kHandle, trackX0 + (shiftK / 2) * (trackX1 - trackX0), trackY, cleanDivisor ? "#0f6e56" : "#0284c7");

      ctx.status(cleanDivisor ? `🌟 Cleared! ${aScaled} ÷ ${bScaled} = ${quotient}` : `Slide 10ᵏ right to make divisor ${b} a whole number!`, cleanDivisor ? "good" : "");
      addReadout(ctx, [
        ["Original", `${a} ÷ ${b}`],
        ["Scaled", `${aScaled} ÷ ${bScaled}`, cleanDivisor ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
        ["Quotient", `${quotient}`, "var(--accent)"],
      ]);
    }

    ctrlRow(
      ctx,
      cases.map((c, i) =>
        ctx.btn(`${c.a}÷${c.b}`, () => { cIdx = i; shiftK = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("×1 (k=0)", () => { shiftK = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("×10 (k=1)", () => { shiftK = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("×100 (k=2)", () => { shiftK = 2; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 3.4 Powers of 10 Shifter
  function mountPowersOfTenShifter(ctx) {
    let baseNum = 472;
    let powerK = 0; // 0..3 -> ÷ 1, 10, 100, 1000

    const svg = ctx.svg("Place value decimal wall shifter", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 130;
    const trackX1 = 510;
    const trackY = 326;

    const kHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#7c3aed",
      r: 14,
      hitR: 24,
      label: "÷10ᵏ",
      pulse: true,
      attrs: { "aria-label": "Drag power of 10 exponent" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - trackX0) / (trackX1 - trackX0)) * 3), 0, 3);
          if (next !== powerK) { powerK = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const denom = Math.pow(10, powerK);
      const valStr = (baseNum / denom).toFixed(powerK);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `${baseNum} ÷ ${denom} = ${valStr}`);

      const cols = ["100", "10", "1", ".1", ".01", ".001"];
      const colW = 78;
      const startX = 320 - (cols.length * colW) / 2;
      const wallX = startX + 3 * colW;

      cols.forEach((lbl, i) => {
        const x = startX + i * colW;
        ctx.shape(layer, "rect", { x: x + 3, y: 86, width: colW - 6, height: 174, rx: 12, fill: i < 3 ? "var(--surface)" : "var(--ld-sky)", stroke: "var(--line)", "stroke-width": 1.4 });
        ctx.shape(layer, "text", { x: x + colW / 2, y: 110, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, lbl);
      });

      // Fixed Decimal Wall
      ctx.shape(layer, "line", { x1: wallX, y1: 78, x2: wallX, y2: 274, stroke: "#d97706", "stroke-width": 4 });
      ctx.shape(layer, "circle", { cx: wallX, cy: 268, r: 9, fill: "#d97706" });

      // Place each digit shifted right by powerK
      const digits = String(baseNum).split("");
      digits.forEach((ch, idx) => {
        const slot = idx + powerK;
        if (slot < cols.length) {
          const cx = startX + slot * colW + colW / 2;
          ctx.shape(layer, "rect", { x: cx - 22, y: 142, width: 44, height: 54, rx: 10, fill: "var(--ld-mint)", stroke: "#0f6e56", "stroke-width": 2.2 });
          ctx.shape(layer, "text", { x: cx, y: 178, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "var(--ld-mint-ink)" }, ch);
        }
      });

      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      [0, 1, 2, 3].forEach((k) => {
        const tx = trackX0 + (k / 3) * (trackX1 - trackX0);
        ctx.shape(layer, "text", { x: tx, y: trackY + 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, `÷${Math.pow(10, k)}`);
      });
      moveHandle(kHandle, trackX0 + (powerK / 3) * (trackX1 - trackX0), trackY);

      ctx.status(`Digits shift ${powerK} place${powerK === 1 ? "" : "s"} right across the decimal point!`, "good");
      addReadout(ctx, [
        ["Start", `${baseNum}`],
        ["Divisor", `10^${powerK} = ${denom}`],
        ["Result", valStr, "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("472", () => { baseNum = 472; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("805", () => { baseNum = 805; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("39", () => { baseNum = 39; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("÷ 1", () => { powerK = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("÷ 10", () => { powerK = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("÷ 100", () => { powerK = 2; ctx.sfx.pop(); render(); }),
      ctx.btn("÷ 1000", () => { powerK = 3; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 3.5 Terminating vs Repeating Denominator Detective
  function mountTerminatingVsRepeating(ctx) {
    let pow2 = 2;
    let pow5 = 1;
    let pow3 = 0;

    const svg = ctx.svg("Terminating vs repeating denominator factors", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function decPreview(den) {
      let rem = 1;
      let out = "0.";
      const seen = new Map();
      for (let i = 0; i < 12; i++) {
        if (rem === 0) return { text: out, term: true };
        if (seen.has(rem)) {
          const st = seen.get(rem);
          return { text: out.slice(0, 2 + st) + "(" + out.slice(2 + st) + ")̅", term: false };
        }
        seen.set(rem, i);
        rem *= 10;
        out += Math.floor(rem / den);
        rem %= den;
      }
      return { text: out + "…", term: false };
    }

    function render() {
      layer.replaceChildren();
      const den = Math.pow(2, pow2) * Math.pow(5, pow5) * Math.pow(3, pow3);
      const info = decPreview(den);
      const terminates = pow3 === 0;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `1 / ${den}  =  1 / (2^${pow2} · 5^${pow5} · 3^${pow3})`);

      // Factor buckets
      const buckets = [
        { label: `2^${pow2} = ${Math.pow(2, pow2)}`, count: pow2, col: "#38bdf8", x: 64 },
        { label: `5^${pow5} = ${Math.pow(5, pow5)}`, count: pow5, col: "#34d399", x: 244 },
        { label: `3^${pow3} = ${Math.pow(3, pow3)}`, count: pow3, col: "#f59e0b", x: 424 },
      ];
      buckets.forEach((b) => {
        ctx.shape(layer, "rect", { x: b.x, y: 84, width: 152, height: 150, rx: 16, fill: "var(--surface)", stroke: b.col, "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: b.x + 76, y: 112, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ink)" }, b.label);
        for (let i = 0; i < b.count; i++) {
          ctx.shape(layer, "circle", { cx: b.x + 36 + i * 38, cy: 170, r: 15, fill: b.col });
        }
      });

      ctx.shape(layer, "rect", {
        x: 64,
        y: 254,
        width: 512,
        height: 92,
        rx: 16,
        fill: terminates ? "var(--ld-mint)" : "var(--ld-amber)",
        stroke: terminates ? "#0f6e56" : "#d97706",
        "stroke-width": 2.2,
      });
      ctx.shape(layer, "text", { x: 320, y: 290, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: terminates ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" }, `1 / ${den} = ${info.text}`);
      ctx.shape(layer, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: terminates ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)" },
        terminates ? "✓ Only 2s & 5s → multiplies cleanly to a power of 10!" : "🔁 Factor of 3 blocks powers of 10 → repeats forever!");

      ctx.status(terminates ? `🌟 Terminates! 1/${den} = ${info.text}` : `🔁 Repeats! Extra factor 3 prevents base-10 termination.`, terminates ? "good" : "warn");
      addReadout(ctx, [
        ["Denominator", `${den}`],
        ["Primes", `2^${pow2} · 5^${pow5} · 3^${pow3}`],
        ["Decimal", info.text, terminates ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2s −", () => { pow2 = clamp(pow2 - 1, 0, 3); ctx.sfx.pop(); render(); }),
      ctx.btn("2s +", () => { pow2 = clamp(pow2 + 1, 0, 3); ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("5s −", () => { pow5 = clamp(pow5 - 1, 0, 2); ctx.sfx.pop(); render(); }),
      ctx.btn("5s +", () => { pow5 = clamp(pow5 + 1, 0, 2); ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("3s = 0 (Clean)", () => { pow3 = 0; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("3s +", () => { pow3 = clamp(pow3 + 1, 0, 2); ctx.sfx.boing(); render(); }, { className: "ld-btn-amber" }),
    ]);

    render();
  }

  // 3.6 Fraction Bar to Decimal Bridge
  function mountFractionToDecimalBridge(ctx) {
    let num = 3;
    let den = 8;

    const svg = ctx.svg("Fraction bar to decimal number line", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 64;
    const x1 = 576;
    const barY = 128;

    const nHandle = ctx.handle(handleLayer, x0, 272, {
      color: "#0f6e56",
      r: 14,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag fraction numerator a" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - x0) / (x1 - x0)) * den), 0, den);
          if (next !== num) { num = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      num = clamp(num, 0, den);
      const val = num / den;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--ink)" }, `${num} / ${den}  =  ${num} ÷ ${den}  =  ${val.toFixed(4).replace(/\.?0+$/, "") || "0"}`);

      // Segmented bar
      const segW = (x1 - x0) / den;
      for (let i = 0; i < den; i++) {
        const g = ctx.shape(layer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", {
          x: x0 + i * segW + 1,
          y: barY,
          width: segW - 2,
          height: 58,
          rx: 6,
          fill: i < num ? "var(--ld-mint)" : "var(--surface)",
          stroke: "#0f6e56",
          "stroke-width": 1.8,
        });
        makeClickable(g, `Set numerator to ${i + 1}`, () => { num = i + 1; ctx.sfx.pop(); render(); });
      }

      // Decimal ruler 0.0 .. 1.0
      const lineY = 272;
      ctx.shape(layer, "line", { x1: x0, y1: lineY, x2: x1, y2: lineY, stroke: "var(--ink)", "stroke-width": 3 });
      for (let t = 0; t <= 10; t++) {
        const tx = x0 + (t / 10) * (x1 - x0);
        ctx.shape(layer, "line", { x1: tx, y1: lineY - 8, x2: tx, y2: lineY + 8, stroke: "var(--muted)", "stroke-width": t % 5 === 0 ? 2.4 : 1.4 });
        ctx.shape(layer, "text", { x: tx, y: lineY + 28, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)" }, (t / 10).toFixed(1));
      }

      const px = x0 + val * (x1 - x0);
      moveHandle(nHandle, px, lineY);

      ctx.status(`Fraction ${num}/${den} sits at ${val.toFixed(3)} on the decimal ruler!`, "good");
      addReadout(ctx, [
        ["Fraction", `${num} / ${den}`],
        ["Decimal", val.toFixed(4)],
        ["Percent", `${(val * 100).toFixed(1)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("÷ 4", () => { den = 4; num = clamp(num, 0, 4); ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("÷ 5", () => { den = 5; num = clamp(num, 0, 5); ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("÷ 8", () => { den = 8; num = clamp(num, 0, 8); ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("÷ 10", () => { den = 10; num = clamp(num, 0, 10); ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);

    render();
  }

  // 3.7 Meshing Gears & LCM
  function mountMultiplesClockSkip(ctx) {
    let teethA = 6;
    let teethB = 8;
    let step = 0;

    const svg = ctx.svg("Meshing gears LCM tooth alignment", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function drawGear(cx, cy, r, teeth, stepVal, color, stroke) {
      const rot = (stepVal / teeth) * Math.PI * 2;
      const g = ctx.shape(layer, "g", {});
      ctx.shape(g, "circle", { cx, cy, r, fill: color, stroke, "stroke-width": 2.6 });
      for (let i = 0; i < teeth; i++) {
        const ang = (i / teeth) * Math.PI * 2 + rot - Math.PI / 2;
        const tx = cx + (r - 14) * Math.cos(ang);
        const ty = cy + (r - 14) * Math.sin(ang);
        const isGold = i === 0;
        ctx.shape(g, "circle", { cx: tx, cy: ty, r: isGold ? 9 : 5, fill: isGold ? "#fbbf24" : "#ffffff", stroke: "#0f172a", "stroke-width": 1.4 });
      }
      ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--ink)" }, `${teeth}T`);
      makeClickable(g, `Step ${teeth}-tooth gear`, () => {
        step++;
        const lcm = (teethA * teethB) / gcd(teethA, teethB);
        if (step % lcm === 0) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      });
    }

    function render() {
      layer.replaceChildren();
      const g = gcd(teethA, teethB);
      const lcm = (teethA * teethB) / g;
      const aligned = step > 0 && step % lcm === 0;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Meshing Gears (${teethA} & ${teethB} teeth) — Step ${step} / LCM ${lcm}`);

      drawGear(214, 198, 92, teethA, step, "var(--ld-sky)", "#0284c7");
      drawGear(426, 198, 92, teethB, -step, "var(--ld-amber)", "#d97706");

      ctx.shape(layer, "rect", { x: 120, y: 316, width: 400, height: 40, rx: 12, fill: aligned ? "var(--ld-mint)" : "var(--surface)", stroke: aligned ? "#0f6e56" : "var(--line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 341, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: aligned ? "var(--ld-mint-ink)" : "var(--ink)" },
        aligned ? `🌟 Both gold teeth realigned at step ${step} = LCM(${teethA}, ${teethB})!` : `A mod ${teethA} = ${step % teethA}  ·  B mod ${teethB} = ${step % teethB}`);

      ctx.status(aligned ? `🌟 Aligned at LCM = ${lcm}!` : `Spin forward to align gold teeth at LCM(${teethA},${teethB}) = ${lcm}`, aligned ? "good" : "");
      addReadout(ctx, [
        ["Gear A", `${teethA} teeth`],
        ["Gear B", `${teethB} teeth`],
        ["LCM", `${lcm}`, "var(--ld-mint-ink)"],
        ["Turns", `${step}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("4 & 6", () => { teethA = 4; teethB = 6; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("6 & 8", () => { teethA = 6; teethB = 8; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("5 & 7", () => { teethA = 5; teethB = 7; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("+1 Tooth", () => {
        step++;
        const lcm = (teethA * teethB) / gcd(teethA, teethB);
        if (step % lcm === 0) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Jump to LCM", () => {
        step = (teethA * teethB) / gcd(teethA, teethB);
        ctx.sfx.win();
        render();
      }, { className: "ld-btn-mint" }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset gears" }),
    ]);

    render();
  }

  // 3.8 Sieve of Eratosthenes (1–60 crisp interactive board)
  function mountSieveEratosthenes(ctx) {
    const N = 60;
    let sievedPrimes = new Set();

    const svg = ctx.svg("Sieve of Eratosthenes prime grid", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function isCrossed(val) {
      if (val === 1) return true;
      for (const p of sievedPrimes) {
        if (val > p && val % p === 0) return true;
      }
      return false;
    }

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Tap primes 2, 3, 5, 7 to sweep out composite multiples!");

      const cols = 10;
      const cw = 52;
      const ch = 46;
      const ox = 60;
      const oy = 64;

      let survivors = 0;
      for (let v = 1; v <= N; v++) {
        const c = (v - 1) % cols;
        const r = Math.floor((v - 1) / cols);
        const x = ox + c * cw;
        const y = oy + r * ch;
        const crossed = isCrossed(v);
        if (!crossed) survivors++;
        const isPicked = sievedPrimes.has(v);

        const g = ctx.shape(layer, "g", { class: !crossed && v > 1 && v <= 7 ? "ld-clickable" : "" });
        ctx.shape(g, "rect", {
          x: x + 2,
          y: y + 2,
          width: cw - 4,
          height: ch - 4,
          rx: 8,
          fill: v === 1 ? "var(--surface-low)" : isPicked ? "var(--ld-mint)" : crossed ? "var(--surface-low)" : "var(--surface)",
          stroke: isPicked ? "#0f6e56" : "var(--line)",
          "stroke-width": isPicked ? 2.2 : 1.2,
          opacity: crossed ? 0.36 : 1,
        });
        ctx.shape(
          g,
          "text",
          { x: x + cw / 2, y: y + ch / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: isPicked ? "var(--ld-mint-ink)" : "var(--ink)", opacity: crossed ? 0.4 : 1 },
          String(v),
        );
        if (v >= 2 && v <= 7 && !crossed) {
          makeClickable(g, `Toggle sieve for prime ${v}`, () => {
            if (sievedPrimes.has(v)) sievedPrimes.delete(v);
            else sievedPrimes.add(v);
            if (sievedPrimes.size === 4) ctx.sfx.win();
            else ctx.sfx.pop();
            render();
          });
        }
      }

      const done = [2, 3, 5, 7].every((p) => sievedPrimes.has(p));
      ctx.status(done ? `🌟 All 17 primes ≤ 60 revealed!` : `Survivors: ${survivors} · Tap 2, 3, 5, 7 to sieve!`, done ? "good" : "");
      addReadout(ctx, [
        ["Sieving", [...sievedPrimes].sort((a, b) => a - b).join(", ") || "None"],
        ["Remaining", `${survivors} numbers`, done ? "var(--ld-mint-ink)" : "var(--ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Sweep 2", () => { sievedPrimes.add(2); ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("Sweep 3", () => { sievedPrimes.add(3); ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("Sweep 5", () => { sievedPrimes.add(5); ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("Sweep 7", () => { sievedPrimes.add(7); ctx.sfx.win(); render(); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Sweep All ≤ √60", () => { sievedPrimes = new Set([2, 3, 5, 7]); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("↺ Clear", () => { sievedPrimes = new Set(); ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  S.registerUnit("long_division", "u3-decimals-factors", [
    {
      id: "decimal-repeating-lab",
      tier: "7-12",
      icon: "🔁",
      title: "Decimal & Repeating Lab",
      prompt: "Keep pulling down zeros past the decimal point and catch the repeating remainder loop!",
      speech: {
        en: "Watch what happens when a remainder shows up twice — the decimals repeat forever!",
        fr: "Regarde ce qui se passe quand un reste revient : les décimales se répètent pour toujours !",
        zh: "过了小数点继续补零除法，看看余数一旦重复就会进入循环！",
        yue: "過咗小數點繼續補零除落去，睇下餘數一重複就會無限循環！",
      },
      biggerIdea: {
        summary: "Dividing by d only has d − 1 possible nonzero remainders (1 through d − 1). By the Pigeonhole Principle, if you never hit 0, a remainder MUST repeat — locking the decimal digits into an endless loop!",
        formula: "1/7 = 0.(142857)̅   ·   period ≤ d − 1",
        note: "Compare 1 ÷ 7 (period 6) with 3 ÷ 8 (terminates at 0.375)!",
      },
      mount: (ctx) => mountDecimalRepeatingLab(wrapCtx(ctx)),
    },
    {
      id: "prime-factor-tree",
      tier: "7-12",
      icon: "🌲",
      title: "Prime Factor Tree, GCD & LCM",
      prompt: "Tap dashed composite branches to crack them into prime leaves, then overlap Venn rings for GCD & LCM!",
      speech: {
        en: "Tap composite branches until glowing prime leaves remain, then slide the Venn rings to see GCD and LCM!",
        fr: "Touche les branches composées jusqu'aux feuilles premières, puis superpose les cercles de Venn !",
        zh: "点击合数树枝把它们拆成发光的质数叶子，再拉动维恩图圆环找出最大公约数和最小公倍数！",
        yue: "撳合數樹枝將佢哋拆做發光嘅質數葉仔，再拉動溫氏圖圓環搵出最大公因數同最小公倍數！",
      },
      biggerIdea: {
        summary: "Every whole number breaks down into one unique multiset of prime building blocks! Overlapping those primes in a Venn diagram puts shared twins in the middle for GCD and everything inside the two rings for LCM.",
        formula: "A = ∏ pᵢ^{aᵢ}, B = ∏ pᵢ^{bᵢ} · GCD = ∏ pᵢ^{min} · LCM = ∏ pᵢ^{max}",
        note: "Check that A × B always equals GCD × LCM!",
      },
      mount: (ctx) => mountPrimeFactorTree(wrapCtx(ctx)),
    },
    {
      id: "decimal-dividend-shift",
      tier: "7-12",
      icon: "💠",
      title: "Dividing by Decimals (×10^k)",
      prompt: "Drag the decimal shifter to clear decimal points from the divisor without changing the ratio!",
      speech: {
        en: "Multiply both dividend and divisor by the same power of ten to clear the decimal point cleanly!",
        fr: "Multiplie le dividende et le diviseur par la même puissance de dix pour supprimer la virgule !",
        zh: "把被除数和除数同时乘以相同的 10 的幂，商完全不变，却能把除数变成整数！",
        yue: "將被除數同除數一齊乘相同嘅十進倍數，商唔會變，除數仲會變做整數！",
      },
      biggerIdea: {
        summary: "Scaling both numerator and denominator by 10^k leaves the quotient untouched while turning a decimal divisor like 0.12 into a friendly whole number 12.",
        formula: "a ÷ b = (a × 10^k) ÷ (b × 10^k)",
        note: "Watch 1.44 ÷ 0.12 become 144 ÷ 12 = 12!",
      },
      mount: (ctx) => mountDecimalDividendShift(wrapCtx(ctx)),
    },
    {
      id: "powers-of-ten-shifter",
      tier: "7-12",
      icon: "⚡",
      title: "Divide by 10, 100 & 1000",
      prompt: "Slide place-value digits rightward past the decimal wall when dividing by powers of 10!",
      speech: {
        en: "Every division by ten slides all digits one column to the right past the fixed decimal point!",
        fr: "Chaque division par dix fait glisser tous les chiffres d'un rang vers la droite !",
        zh: "每除以一个 10，所有数位就整体向右跨越小数点移动一格！",
        yue: "每除一次 10，所有數位就會跨過小數點向右邊郁一格！",
      },
      biggerIdea: {
        summary: "The decimal point never moves — the digits slide! Dividing by 10^k shrinks every digit's place value by a factor of 10^k, moving it k columns right.",
        formula: "472 ÷ 10^k = 4.72 (k=2), 0.472 (k=3)",
        note: "Slide the 10ᵏ handle between ÷1, ÷10, ÷100, and ÷1000!",
      },
      mount: (ctx) => mountPowersOfTenShifter(wrapCtx(ctx)),
    },
    {
      id: "terminating-vs-repeating",
      tier: "7-12",
      icon: "🔬",
      title: "Terminating Denominators",
      prompt: "Build denominators from 2s, 5s, and 3s to discover which fractions terminate!",
      speech: {
        en: "Test powers of two, five, and three in the denominator to see why only twos and fives terminate!",
        fr: "Teste les puissances de 2, 5 et 3 au dénominateur pour voir pourquoi seuls 2 et 5 s'arrêtent !",
        zh: "试试分母里的质因数 2、5 和 3，看看为什么只有 2 和 5 组成的小数能除尽！",
        yue: "試下分母入面嘅質因數 2、5 同 3，睇下點解得 2 同 5 組成嘅小數先可以除盡！",
      },
      biggerIdea: {
        summary: "A simplified fraction 1/d terminates in base 10 if and only if d divides some power 10^k = 2^k·5^k. That means d can have ONLY prime factors 2 and 5!",
        formula: "p/q terminates in base 10  ⇔  q = 2^a · 5^b",
        note: "Add a single factor of 3 and watch the decimal loop forever!",
      },
      mount: (ctx) => mountTerminatingVsRepeating(wrapCtx(ctx)),
    },
    {
      id: "fraction-to-decimal-bridge",
      tier: "7-12",
      icon: "🍰",
      title: "Fraction Bar to Decimal",
      prompt: "Drag the numerator and split the bar to watch a/b turn into a decimal on the number line!",
      speech: {
        en: "Every fraction bar is just a division problem waiting to land on the decimal ruler!",
        fr: "Chaque fraction est simplement une division qui se pose sur la règle décimale !",
        zh: "每一个分数其实就是一道除法算式，可以在小数尺上找到精确位置！",
        yue: "每一個分數其實就係一條除法算式，可以喺小數尺上面搵到準確位置！",
      },
      biggerIdea: {
        summary: "The fraction bar in a/b literally means a ÷ b. Splitting a unit bar into 8 equal parts puts 1/8 at 0.125 and 3/8 at 0.375.",
        formula: "a / b = a ÷ b",
        note: "Tap any bar segment directly or drag the a handle on the ruler!",
      },
      mount: (ctx) => mountFractionToDecimalBridge(wrapCtx(ctx)),
    },
    {
      id: "multiples-clock-skip",
      tier: "7-12",
      icon: "🎡",
      title: "Meshing Gears & LCM",
      prompt: "Spin two meshing gears of sizes a and b until their gold teeth meet at LCM(a, b)!",
      speech: {
        en: "Turn the two meshing gears together and watch when both gold teeth meet again at the least common multiple!",
        fr: "Fais tourner les deux engrenages jusqu'à ce que leurs dents dorées se retrouvent au PPCM !",
        zh: "转动两个咬合的齿轮，看看金色的牙齿什么时候在最小公倍数处重新对齐！",
        yue: "轉動兩個咬合嘅齒輪，睇下金色嘅牙幾時喺最小公倍數嗰度重新對齊！",
      },
      biggerIdea: {
        summary: "Gear A resets every a teeth and Gear B resets every b teeth. Both gold teeth align together whenever the tooth count is divisible by BOTH a and b — first at LCM(a, b)!",
        formula: "LCM(a, b) = (a × b) / gcd(a, b)",
        note: "Compare 6 & 8 (LCM 24, shared factor 2) against 5 & 7 (LCM 35)!",
      },
      mount: (ctx) => mountMultiplesClockSkip(wrapCtx(ctx)),
    },
    {
      id: "sieve-of-eratosthenes",
      tier: "7-12",
      icon: "🧮",
      title: "Sieve of Eratosthenes",
      prompt: "Tap primes 2, 3, 5, 7 to sweep away composite multiples on the 1–60 board!",
      speech: {
        en: "Tap each prime number to sweep away all of its multiples and reveal the primes that survive!",
        fr: "Touche chaque nombre premier pour barrer tous ses multiples et révéler les nombres premiers !",
        zh: "点击质数 2、3、5、7 筛掉它们的倍数，剩下的数全都是质数！",
        yue: "撳質數 2、3、5、7 篩走佢哋嘅倍數，剩低嘅數就全部係質數！",
      },
      biggerIdea: {
        summary: "Every composite number ≤ 60 must have a prime factor ≤ √60 < 8! So sweeping out multiples of just 2, 3, 5, and 7 catches EVERY composite up to 60.",
        formula: "Composite n ≤ N ⇒ ∃ prime p ≤ √N with p | n",
        note: "Try tapping 2, then 3, then 5, then 7 right on the grid!",
      },
      mount: (ctx) => mountSieveEratosthenes(wrapCtx(ctx)),
    },
  ]);
})();
