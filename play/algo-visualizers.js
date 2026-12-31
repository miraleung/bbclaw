// Direct-manipulation CS & Algorithms visualizers.
// Every lab renders a live interactive model using CSS-variable dark-mode-safe
// SVG/DOM widgets, compact vertical sizing, and dynamic worked solutions.
(() => {
  const { svg, shape } = LessonKit;

  function add(subject, name, tier, play) {
    (window.Experiments[subject] ||= []).push({ name, tier, play });
  }

  function algoSvg(label, viewBox, h = "min(30dvh, 195px)") {
    const g = svg(label);
    g.setAttribute("viewBox", viewBox);
    g.setAttribute("class", "algo-svg");
    g.style.cssText = `width:100%;height:${h};max-height:min(36dvh,225px);display:block;touch-action:manipulation`;
    return g;
  }

  function tapTarget(node, label, handler) {
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-label", label);
    node.style.cursor = "pointer";
    node.onclick = (e) => {
      e.stopPropagation();
      handler(e);
    };
    node.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handler(e);
      }
    };
    return node;
  }

  function btn(E, label, onclick, opts = {}) {
    const props = {
      type: "button",
      class: "algo-btn" + (opts.primary && opts.pressed == null ? " primary" : "") + (opts.cls ? " " + opts.cls : ""),
      style: "min-height:44px;padding:4px 9px;font-size:13px;" + (opts.style || ""),
      text: label,
      onclick,
    };
    if (opts.pressed != null) props["aria-pressed"] = String(!!opts.pressed);
    if (opts.disabled) props.disabled = true;
    return E("button", props);
  }

  const C = {
    ink: "var(--algo-ink, var(--ink, #17211E))",
    muted: "var(--algo-muted, var(--muted, #45544F))",
    surfaceLow: "var(--surface-low, #F4EFE4)",
    surfaceLowest: "var(--surface-lowest, #FFFFFF)",
    line: "var(--line-strong, var(--line, #BFB39D))",
    accent: "var(--algo-green, #0F6B3A)",
    accentOn: "var(--accent-on, #FFFFFF)",
    sky: "var(--algo-blue, #094E82)",
    skySoft: "var(--algo-blue-fill, #D9EFFD)",
    violet: "var(--algo-violet, #5B21B6)",
    violetSoft: "var(--algo-violet-fill, #EDE6FE)",
    amber: "var(--algo-amber, #7C3B00)",
    amberSoft: "var(--algo-amber-fill, #FDE9C6)",
    amberInk: "var(--algo-amber, #7C3B00)",
    coral: "var(--algo-coral, #9C2E14)",
    warnSoft: "var(--algo-coral-fill, #FFE2D2)",
    warnInk: "var(--algo-coral, #9C2E14)",
    success: "var(--algo-green, #0F6B3A)",
    successSoft: "var(--algo-green-fill, #D4F3E0)",
    successInk: "var(--algo-green, #0F6B3A)",
  };

  // =========================================================================
  // 1. Sorting studio: Bubble, Insertion, Merge & Quick (algorithms, 3-6)
  // =========================================================================
  add("algorithms", "Sorting studio: Bubble, Insertion, Merge & Quick", "3-6", ({ B, E, stage, solution, feedback, onCleanup }, round) => {
    const presets = [
      [5, 2, 7, 1, 6, 3, 4],
      [6, 3, 8, 2, 5, 1, 7],
      [4, 7, 2, 6, 1, 5, 3],
    ];
    let arr = presets[round % presets.length].slice();
    let algo = "Bubble";
    let selected = null;
    let comparisons = 0;
    let swaps = 0;
    let comparePair = [];
    let highlightSet = [];
    let pivotIdx = -1;
    let timer = null;
    let steps = [];
    let stepCursor = 0;

    onCleanup(() => {
      if (timer) { clearInterval(timer); timer = null; }
    });

    const isSorted = (a) => a.every((v, i) => i === 0 || a[i - 1] <= v);

    function buildSteps(source, kind) {
      const a = source.slice();
      const out = [];
      if (kind === "Bubble") {
        for (let end = a.length - 1; end > 0; end--) {
          let swapped = false;
          for (let i = 0; i < end; i++) {
            out.push({ type: "cmp", pair: [i, i + 1], arr: a.slice() });
            if (a[i] > a[i + 1]) {
              [a[i], a[i + 1]] = [a[i + 1], a[i]];
              swapped = true;
              out.push({ type: "swap", pair: [i, i + 1], arr: a.slice() });
            }
          }
          if (!swapped) break;
        }
      } else if (kind === "Insertion") {
        for (let i = 1; i < a.length; i++) {
          let j = i;
          while (j > 0) {
            out.push({ type: "cmp", pair: [j - 1, j], arr: a.slice() });
            if (a[j - 1] > a[j]) {
              [a[j - 1], a[j]] = [a[j], a[j - 1]];
              out.push({ type: "swap", pair: [j - 1, j], arr: a.slice() });
              j--;
            } else break;
          }
        }
      } else if (kind === "Merge") {
        const live = source.slice();
        function msort(l, r) {
          if (r - l <= 1) return;
          const mid = (l + r) >> 1;
          msort(l, mid);
          msort(mid, r);
          const left = live.slice(l, mid);
          const right = live.slice(mid, r);
          let i = 0, j = 0, k = l;
          while (i < left.length && j < right.length) {
            const lIdx = k;
            const rIdx = k + (left.length - i);
            out.push({ type: "cmp", pair: [lIdx, rIdx], arr: live.slice() });
            if (left[i] <= right[j]) {
              i++;
            } else {
              const picked = right[j++];
              live.splice(rIdx, 1);
              live.splice(k, 0, picked);
              out.push({ type: "write", pair: [k], arr: live.slice() });
            }
            k++;
          }
          a.splice(l, r - l, ...live.slice(l, r));
        }
        msort(0, live.length);
      } else if (kind === "Quick") {
        function qsort(lo, hi) {
          if (lo >= hi) return;
          const piv = a[hi];
          let p = lo;
          for (let j = lo; j < hi; j++) {
            out.push({ type: "cmp", pair: [j, hi], pivot: hi, arr: a.slice() });
            if (a[j] < piv) {
              if (p !== j) {
                [a[p], a[j]] = [a[j], a[p]];
                out.push({ type: "swap", pair: [p, j], pivot: hi, arr: a.slice() });
              }
              p++;
            }
          }
          if (p !== hi) {
            [a[p], a[hi]] = [a[hi], a[p]];
            out.push({ type: "swap", pair: [p, hi], pivot: p, arr: a.slice() });
          }
          qsort(lo, p - 1);
          qsort(p + 1, hi);
        }
        qsort(0, a.length - 1);
      }
      return out;
    }

    const svgEl = algoSvg("Sorting bar array studio", "0 0 540 165", "min(27dvh, 170px)");
    const algoRow = E("div", { class: "algo-controls algo-toolbar" });
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function resetTrace() {
      steps = buildSteps(arr, algo);
      stepCursor = 0;
    }

    function stepOnce(silent = false) {
      if (isSorted(arr)) {
        stopAuto();
        paint(true);
        return;
      }
      if (stepCursor >= steps.length) resetTrace();
      const s = steps[stepCursor++];
      if (!s) {
        stopAuto();
        paint(true);
        return;
      }
      arr = s.arr.slice();
      pivotIdx = s.pivot ?? -1;
      if (s.type === "cmp") {
        comparisons++;
        comparePair = s.pair;
        highlightSet = [];
        if (!silent) B.sfx?.pop();
      } else {
        swaps++;
        comparePair = [];
        highlightSet = s.pair;
        if (!silent) B.sfx?.whoosh();
      }
      if (isSorted(arr)) {
        stopAuto();
        comparePair = [];
        highlightSet = [];
        pivotIdx = -1;
        if (!silent) B.sfx?.win();
      }
      paint(true);
    }

    function shuffleBars() {
      stopAuto();
      const base = [1, 2, 3, 4, 5, 6, 7];
      do {
        for (let i = base.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [base[i], base[j]] = [base[j], base[i]];
        }
      } while (isSorted(base));
      arr = base;
      selected = null;
      comparisons = 0;
      swaps = 0;
      comparePair = [];
      highlightSet = [];
      pivotIdx = -1;
      resetTrace();
      B.sfx?.whoosh();
      paint(true);
    }

    function paint(silent) {
      const done = isSorted(arr);
      svgEl.replaceChildren();
      const maxV = Math.max(...arr, 1);
      const n = arr.length;
      const barW = 54;
      const gap = 14;
      const startX = (540 - (n * barW + (n - 1) * gap)) / 2;
      const baseY = 136;

      arr.forEach((v, i) => {
        const x = startX + i * (barW + gap);
        const h = Math.round((v / maxV) * 102) + 16;
        const y = baseY - h;
        const isSel = selected === i;
        const isCmp = comparePair.includes(i);
        const isSwap = highlightSet.includes(i);
        const isPiv = pivotIdx === i;

        let fill = C.skySoft;
        let stroke = C.sky;
        let textFill = C.ink;
        if (done) {
          fill = C.successSoft;
          stroke = C.success;
        } else if (isSel) {
          fill = C.violetSoft;
          stroke = C.violet;
        } else if (isSwap) {
          fill = C.successSoft;
          stroke = C.accent;
        } else if (isCmp) {
          fill = C.amberSoft;
          stroke = C.amber;
        } else if (isPiv) {
          fill = C.warnSoft;
          stroke = C.coral;
        }

        const g = shape(svgEl, "g", { class: "algo-bar" });
        shape(g, "rect", {
          x: x - gap / 2, y: 0, width: barW + gap, height: 165, fill: "transparent",
        });
        shape(g, "rect", {
          x, y, width: barW, height: h, rx: 10,
          fill, stroke, "stroke-width": isSel || isCmp || isSwap ? 3 : 2,
        });
        shape(g, "text", {
          x: x + barW / 2, y: y + h / 2 + 5,
          "text-anchor": "middle", "font-size": 16, "font-weight": "bold", fill: textFill,
        }, String(v));
        const tag = isSel ? "pick" : isPiv ? "pivot" : isCmp ? "compare" : isSwap ? "move" : "";
        if (tag) {
          shape(g, "text", {
            x: x + barW / 2, y: 155,
            "text-anchor": "middle", "font-size": 11, "font-weight": "bold",
            fill: isSel ? C.violet : isCmp ? C.amber : isSwap ? C.accent : C.coral,
          }, tag);
        }

        tapTarget(g, `Bar height ${v}`, () => {
          stopAuto();
          if (selected === null) {
            selected = i;
            B.sfx?.pop();
            paint(true);
          } else if (selected === i) {
            selected = null;
            B.sfx?.pop();
            paint(true);
          } else {
            comparisons++;
            swaps++;
            [arr[selected], arr[i]] = [arr[i], arr[selected]];
            highlightSet = [selected, i];
            comparePair = [];
            selected = null;
            resetTrace();
            if (isSorted(arr)) B.sfx?.win();
            else B.sfx?.whoosh();
            paint(true);
          }
        });
      });

      algoRow.replaceChildren(
        ...["Bubble", "Insertion", "Merge", "Quick"].map((name) =>
          btn(E, name, () => {
            stopAuto();
            algo = name;
            selected = null;
            comparePair = [];
            highlightSet = [];
            pivotIdx = -1;
            resetTrace();
            B.sfx?.pop();
            paint(true);
          }, { pressed: algo === name }),
        ),
      );

      actRow.replaceChildren(
        btn(E, "Step", () => stepOnce(false), { primary: true, disabled: done }),
        btn(E, timer ? "Pause" : "Auto Sort", () => {
          if (timer) {
            stopAuto();
            paint(true);
          } else {
            if (done) return;
            timer = setInterval(() => stepOnce(false), 320);
            paint(true);
          }
        }, { pressed: !!timer, disabled: done }),
        btn(E, "Shuffle", shuffleBars),
      );

      readout.textContent = `${algo} Sort · Comparisons: ${comparisons} · Swaps/Writes: ${swaps}`;
      readout.classList.toggle("matched", done);
      if (!silent && done) B.sfx?.win();

      feedback.textContent = done
        ? `★ Sorted! Every bar lines up from shortest to tallest in ${comparisons} comparisons and ${swaps} moves.`
        : selected !== null
          ? `Bar ${arr[selected]} picked—tap another bar to swap places!`
          : `Tap two bars to swap manually, or pick ${algo} and press Step / Auto Sort!`;
    }

    resetTrace();
    stage.append(
      E("h2", { text: "Line up the bars from shortest to tallest!" }),
      algoRow,
      svgEl,
      actRow,
      readout,
    );
    solution("Compare & swap neighbors (Bubble/Insertion) or split & conquer (Merge/Quick).\n• Bubble & Insertion: O(n²) worst-case comparisons.\n• Merge Sort: guaranteed O(n log n) splitting & merging.\n• Quick Sort: O(n log n) average by partitioning around a pivot.");
    paint(true);
  });

  // =========================================================================
  // 2. Binary search: bisect sorted cards (algorithms, 7-12)
  // =========================================================================
  add("algorithms", "Binary search: bisect sorted cards", "7-12", ({ B, E, stage, solution, feedback }, round) => {
    const base = [2, 5, 9, 13, 18, 22, 27, 31, 36, 42, 47, 53, 58, 64, 71].map((v) => v + (round % 3) * 2);
    const targetIndices = [10, 3, 12, 5, 1, 14, 0];
    let targetPtr = round % targetIndices.length;
    let targetIdx = targetIndices[targetPtr];
    let target = base[targetIdx];
    let linearCount = targetIdx + 1;

    let low = 0;
    let high = base.length - 1;
    let probes = 0;
    let found = false;
    const revealed = new Set();

    const heading = E("h2", { text: `Hunt for secret card ${target} by tapping the middle!` });
    const pointerSvg = algoSvg("Binary search low, mid, high markers", "0 0 570 48", "min(8dvh, 48px)");
    const cardsBox = E("div", {
      class: "algo-cards",
      style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(46px,1fr));gap:5px;width:100%",
    });
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function nextTarget() {
      targetPtr = (targetPtr + 1) % targetIndices.length;
      targetIdx = targetIndices[targetPtr];
      target = base[targetIdx];
      linearCount = targetIdx + 1;
      low = 0;
      high = base.length - 1;
      probes = 0;
      found = false;
      revealed.clear();
      heading.textContent = `Hunt for secret card ${target} by tapping the middle!`;
      solution(`Binary search always checks mid = ⌊(low + high) / 2⌋.\n15 → 7 → 3 → 1 cards: at most ⌈log₂(15+1)⌉ = 4 guesses to find ${target}, whereas Linear Scan needs ${linearCount} checks!\nComplexity: O(log n) time, O(1) space.`);
      B.sfx?.whoosh();
      paint();
    }

    function paint(msg = "") {
      const mid = (low + high) >> 1;
      pointerSvg.replaceChildren();
      const toX = (idx) => 30 + (idx / 14) * 510;
      shape(pointerSvg, "line", { x1: 30, y1: 24, x2: 540, y2: 24, stroke: C.line, "stroke-width": 4, "stroke-linecap": "round" });
      const activeX1 = toX(low);
      const activeX2 = toX(high);
      shape(pointerSvg, "line", { x1: activeX1, y1: 24, x2: activeX2, y2: 24, stroke: found ? C.success : C.accent, "stroke-width": 6, "stroke-linecap": "round" });
      let lx = toX(low), hx = toX(high);
      if (Math.abs(hx - lx) < 46) {
        lx = Math.max(28, lx - 14);
        hx = Math.min(542, hx + 14);
      }
      const mx = toX(mid);
      const markers = [
        [toX(low), lx, `low:${low}`, C.sky, 14],
        [mx, mx, `mid:${mid}`, found ? C.success : C.amber, 41],
        [toX(high), hx, `high:${high}`, C.violet, 14],
      ];
      markers.forEach(([cx, tx, txt, col, ty]) => {
        shape(pointerSvg, "circle", { cx, cy: 24, r: 5, fill: col });
        shape(pointerSvg, "text", { x: tx, y: ty, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: col }, txt);
      });

      cardsBox.replaceChildren(
        ...base.map((val, idx) => {
          const inRange = idx >= low && idx <= high;
          const isMid = idx === mid && !found;
          const isHit = found && idx === targetIdx;
          const isShown = revealed.has(idx);
          let bg = C.surfaceLow;
          let border = C.line;
          let opacity = inRange || isHit ? "1" : "0.42";
          if (isHit) { bg = C.successSoft; border = C.success; }
          else if (isMid) { bg = C.amberSoft; border = C.amber; }
          else if (isShown) { bg = C.skySoft; border = C.sky; }

          const tag = isHit ? "★" : isMid ? "MID" : idx === low ? "L" : idx === high ? "H" : `#${idx}`;
          const b = E("button", {
            type: "button",
            class: "algo-card",
            style: `min-height:46px;min-width:0;padding:4px 2px;display:grid;place-items:center;gap:1px;background:${bg};border:2px solid ${border};opacity:${opacity};border-radius:10px`,
            "aria-label": `Card ${idx} value ${val}${isMid ? " middle" : ""}`,
            onclick: () => {
              if (found) return;
              if (idx < low || idx > high) {
                B.sfx?.boing();
                paint(`Card #${idx} (${val}) is already outside [${low}..${high}]!`);
                return;
              }
              if (idx !== mid) {
                B.sfx?.boing();
                paint(`Try the middle card! Card #${mid} (${base[mid]}) splits the remaining ${high - low + 1} cards cleanly in half.`);
                return;
              }
              probes++;
              revealed.add(idx);
              if (val === target) {
                found = true;
                B.sfx?.win();
                paint(`★ Found! Binary search spotted ${target} in ${probes} guess${probes === 1 ? "" : "es"} vs ${linearCount} steps by Linear Scan!`);
              } else if (val < target) {
                low = mid + 1;
                B.sfx?.whoosh();
                paint(`${val} < ${target}, so discard the left half! New interval [${low}..${high}].`);
              } else {
                high = mid - 1;
                B.sfx?.whoosh();
                paint(`${val} > ${target}, so discard the right half! New interval [${low}..${high}].`);
              }
            },
          }, [
            E("small", { style: `font-size:10px;font-weight:800;color:${C.muted}`, text: tag }),
            E("strong", { style: `font-size:14px;color:${C.ink}`, text: String(val) }),
          ]);
          return b;
        }),
      );

      actRow.replaceChildren(
        readout,
        btn(E, "🔄 Next Target", nextTarget, { primary: found }),
      );
      readout.style.flex = "1 1 240px";
      readout.textContent = `Find ${target} · Guesses: ${probes} (≤ 4 max) · Linear scan: ${linearCount} checks`;
      readout.classList.toggle("matched", found);
      feedback.textContent = msg || `Tap the middle card (MID = #${mid}) to cut the 15-card row in half!`;
    }

    stage.append(
      heading,
      pointerSvg,
      cardsBox,
      actRow,
    );
    solution(`Binary search always checks mid = ⌊(low + high) / 2⌋.\n15 → 7 → 3 → 1 cards: at most ⌈log₂(15+1)⌉ = 4 guesses to find ${target}, whereas Linear Scan needs ${linearCount} checks!\nComplexity: O(log n) time, O(1) space.`);
    paint();
  });

  // =========================================================================
  // 3. BFS ripples vs DFS maze explorer (algorithms, 7-12)
  // =========================================================================
  add("algorithms", "BFS ripples vs DFS maze explorer", "7-12", ({ B, E, stage, solution, feedback, onCleanup }) => {
    const ROWS = 4, COLS = 6;
    const S = [1, 0], G = [1, 5];
    const starterWalls = new Set(["1,2", "2,1", "2,2", "0,4", "2,4", "2,5"]);
    let walls = new Set(starterWalls);
    let mode = "BFS (Queue)";
    let timer = null;

    const key = (r, c) => `${r},${c}`;
    let bfsDist = new Map([[key(S[0], S[1]), 0]]);
    let bfsParent = new Map();
    let bfsQueue = [S];
    let bfsDone = false;
    let bfsPath = [];

    let dfsVisited = new Set();
    let dfsParent = new Map();
    let dfsStack = [{ pos: S, from: null }];
    let dfsDone = false;
    let dfsPath = [];

    onCleanup(() => {
      if (timer) { clearInterval(timer); timer = null; }
    });

    const bfsDirs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    const dfsDirs = [[-1, 0], [0, -1], [0, 1], [1, 0]];

    function buildPath(parentMap) {
      const p = [];
      let cur = key(G[0], G[1]);
      if (!parentMap.has(cur) && cur !== key(S[0], S[1])) return [];
      while (cur) {
        p.push(cur);
        cur = parentMap.get(cur);
      }
      return p.reverse();
    }

    function resetSearch() {
      if (timer) { clearInterval(timer); timer = null; }
      bfsDist = new Map([[key(S[0], S[1]), 0]]);
      bfsParent = new Map();
      bfsQueue = [S];
      bfsDone = false;
      bfsPath = [];

      dfsVisited = new Set();
      dfsParent = new Map();
      dfsStack = [{ pos: S, from: null }];
      dfsDone = false;
      dfsPath = [];
    }

    function stepBFS() {
      if (bfsDone) return false;
      if (!bfsQueue.length) {
        bfsDone = true;
        return false;
      }
      const [r, c] = bfsQueue.shift();
      const k = key(r, c);
      if (r === G[0] && c === G[1]) {
        bfsDone = true;
        bfsPath = buildPath(bfsParent);
        return true;
      }
      const d = bfsDist.get(k);
      for (const [dr, dc] of bfsDirs) {
        const nr = r + dr, nc = c + dc, nk = key(nr, nc);
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        if (walls.has(nk) || bfsDist.has(nk)) continue;
        bfsDist.set(nk, d + 1);
        bfsParent.set(nk, k);
        bfsQueue.push([nr, nc]);
        if (nr === G[0] && nc === G[1]) {
          bfsDone = true;
          bfsPath = buildPath(bfsParent);
          return true;
        }
      }
      if (!bfsQueue.length) bfsDone = true;
      return true;
    }

    function stepDFS() {
      if (dfsDone) return false;
      while (dfsStack.length) {
        const { pos: [r, c], from } = dfsStack.pop();
        const k = key(r, c);
        if (dfsVisited.has(k)) continue;
        dfsVisited.add(k);
        if (from) dfsParent.set(k, from);
        if (r === G[0] && c === G[1]) {
          dfsDone = true;
          dfsPath = buildPath(dfsParent);
          return true;
        }
        for (const [dr, dc] of dfsDirs) {
          const nr = r + dr, nc = c + dc, nk = key(nr, nc);
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
          if (walls.has(nk) || dfsVisited.has(nk)) continue;
          dfsStack.push({ pos: [nr, nc], from: k });
        }
        if (!dfsStack.length) dfsDone = true;
        return true;
      }
      dfsDone = true;
      return false;
    }

    const gridSvg = algoSvg("4 by 6 BFS and DFS maze grid", "0 0 360 190", "min(33dvh, 205px)");
    const modeRow = E("div", { class: "algo-controls algo-toolbar" });
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function paint(silent) {
      const showBFS = mode === "BFS (Queue)";
      const activeDone = showBFS ? bfsDone : dfsDone;
      const activePath = showBFS ? bfsPath : dfsPath;
      const unreachable = (showBFS && bfsDone && !bfsPath.length) || (!showBFS && dfsDone && !dfsPath.length);

      gridSvg.replaceChildren();
      const cw = 54, ch = 45, gap = 3;
      const ox = (360 - (COLS * cw + (COLS - 1) * gap)) / 2;
      const oy = 2;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const k = key(r, c);
          const isS = r === S[0] && c === S[1];
          const isG = r === G[0] && c === G[1];
          const isWall = walls.has(k);
          const inPath = activePath.includes(k);
          const bfsD = bfsDist.get(k);
          const inDFS = dfsVisited.has(k);
          const x = ox + c * (cw + gap), y = oy + r * (ch + gap);

          let fill = C.surfaceLowest;
          let stroke = C.line;
          let txt = "";
          let txtFill = C.ink;

          if (isWall) {
            fill = C.ink;
            stroke = C.muted;
            txt = "▪";
            txtFill = C.surfaceLowest;
          } else if (isS) {
            fill = C.accent;
            stroke = C.accent;
            txt = "S";
            txtFill = C.accentOn;
          } else if (isG) {
            fill = inPath ? C.success : C.amberSoft;
            stroke = inPath ? C.success : C.amber;
            txt = "G";
            txtFill = inPath ? C.accentOn : C.amberInk;
          } else if (inPath) {
            fill = showBFS ? C.successSoft : C.violetSoft;
            stroke = showBFS ? C.success : C.violet;
            txt = showBFS ? String(bfsD) : "•";
          } else if (showBFS && bfsD !== undefined) {
            fill = C.skySoft;
            stroke = C.sky;
            txt = String(bfsD);
          } else if (!showBFS && inDFS) {
            fill = C.violetSoft;
            stroke = C.violet;
            txt = "·";
          }

          const g = shape(gridSvg, "g", { class: "algo-cell" });
          shape(g, "rect", { x, y, width: cw, height: ch, rx: 7, fill, stroke, "stroke-width": inPath || isS || isG ? 2.5 : 1.5 });
          if (txt) {
            shape(g, "text", {
              x: x + cw / 2, y: y + ch / 2 + 5,
              "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: txtFill,
            }, txt);
          }
          if (!isS && !isG) {
            tapTarget(g, `Row ${r + 1} col ${c + 1} ${isWall ? "wall" : "open"}`, () => {
              if (walls.has(k)) walls.delete(k);
              else walls.add(k);
              resetSearch();
              B.sfx?.pop();
              paint(true);
            });
          }
        }
      }

      modeRow.replaceChildren(
        ...["BFS (Queue)", "DFS (Stack)"].map((m) =>
          btn(E, m, () => {
            mode = m;
            B.sfx?.pop();
            paint(true);
          }, { pressed: mode === m }),
        ),
      );

      actRow.replaceChildren(
        btn(E, "Step", () => {
          const moved = showBFS ? stepBFS() : stepDFS();
          const wonNow = showBFS ? bfsPath.length > 0 : dfsPath.length > 0;
          if (wonNow) B.sfx?.win();
          else if (moved) B.sfx?.pop();
          else B.sfx?.boing();
          paint(true);
        }, { primary: true, disabled: activeDone }),
        btn(E, "Run Both", () => {
          resetSearch();
          timer = setInterval(() => {
            const m1 = stepBFS();
            const m2 = stepDFS();
            if ((!m1 && !m2) || (bfsDone && dfsDone)) {
              clearInterval(timer);
              timer = null;
              if (bfsPath.length || dfsPath.length) B.sfx?.win();
              else B.sfx?.boing();
            } else {
              B.sfx?.pop();
            }
            paint(true);
          }, 120);
        }),
        btn(E, "Clear Walls", () => {
          walls = new Set();
          resetSearch();
          B.sfx?.whoosh();
          paint(true);
        }),
        btn(E, "Reset Maze", () => {
          walls = new Set(starterWalls);
          resetSearch();
          B.sfx?.whoosh();
          paint(true);
        }),
      );

      const bfsSteps = bfsPath.length ? bfsPath.length - 1 : "—";
      const dfsSteps = dfsPath.length ? dfsPath.length - 1 : "—";
      readout.textContent = `BFS visited: ${bfsDist.size} (path ${bfsSteps}) · DFS visited: ${dfsVisited.size} (path ${dfsSteps})`;
      readout.classList.toggle("matched", bfsPath.length > 0 || dfsPath.length > 0);

      if (timer) {
        feedback.textContent = `Racing BFS (visited ${bfsDist.size}) vs DFS (visited ${dfsVisited.size})…`;
      } else if (unreachable) {
        feedback.textContent = "No open path reaches G! Tap a dark wall tile to open a doorway.";
        if (!silent) B.sfx?.boing();
      } else if (bfsPath.length && dfsPath.length) {
        feedback.textContent = `★ Reached G! BFS ripples found the guaranteed shortest path (${bfsSteps} steps) vs DFS stack trail (${dfsSteps} steps, ${dfsVisited.size} visited).`;
      } else if (activePath.length) {
        feedback.textContent = `★ Reached G in ${activePath.length - 1} steps using ${mode}! Switch modes or Run Both to compare.`;
      } else {
        feedback.textContent = "Tap tiles to build or remove maze walls, then Step or Run Both to compare BFS vs DFS!";
      }
    }

    stage.append(
      E("h2", { text: "Tap cells to sculpt walls, then race BFS ripples vs DFS!" }),
      modeRow,
      gridSvg,
      actRow,
      readout,
    );
    solution("• BFS (Queue): explores level-by-level ripples, guaranteeing the shortest unweighted path in O(V + E).\n• DFS (Stack): dives deep down one branch first and backtracks—may find a longer path first.");
    paint(true);
  });

  // =========================================================================
  // 4. Recursion call tree & memoization cache (algorithms, hs)
  // =========================================================================
  add("algorithms", "Recursion call tree & memoization cache", "hs", ({ B, E, stage, solution, feedback }) => {
    let memoOn = false;

    function buildTree(n, id = "r", depth = 0) {
      const node = { id, n, depth, children: [] };
      if (n > 1) {
        node.children.push(buildTree(n - 1, id + "L", depth + 1));
        node.children.push(buildTree(n - 2, id + "R", depth + 1));
      }
      return node;
    }
    const root = buildTree(5);
    const expanded = new Set(["r"]);

    // Assign tidy x coordinates to the full 15-node tree via inorder/leaf slots
    let leafSlot = 0;
    function layout(node) {
      if (!node.children.length) {
        node.x = 38 + leafSlot * 68;
        leafSlot++;
      } else {
        node.children.forEach(layout);
        node.x = (node.children[0].x + node.children[1].x) / 2;
      }
      node.y = 22 + node.depth * 36;
    }
    layout(root);

    const treeSvg = algoSvg("Fibonacci call tree", "0 0 560 185", "min(30dvh, 190px)");
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function fibVal(n) { return n <= 1 ? n : fibVal(n - 1) + fibVal(n - 2); }

    function paint(silent) {
      treeSvg.replaceChildren();
      const seenValues = new Set();
      let visibleCalls = 0;
      let cacheHits = 0;
      let allExpanded = true;

      // Preorder traversal records first-completed values when memoOn is true
      function collectVisible(node, active = true) {
        if (!active) return [];
        visibleCalls++;
        const isBase = node.n <= 1;
        const isCachedHit = memoOn && !isBase && seenValues.has(node.n);
        if (isCachedHit) {
          cacheHits++;
          return [{ node, cached: true, childrenOpen: false }];
        }
        const open = !isBase && expanded.has(node.id);
        if (!isBase && !open) allExpanded = false;
        const list = [];
        if (open) {
          list.push(...collectVisible(node.children[0], true));
          list.push(...collectVisible(node.children[1], true));
        }
        // In memoization, once children are expanded (or visited), mark n cached
        if (memoOn && (isBase || open)) seenValues.add(node.n);
        list.push({ node, cached: false, childrenOpen: open });
        return list;
      }

      const items = collectVisible(root, true);
      const itemMap = new Map(items.map((it) => [it.node.id, it]));

      // Draw edges first
      items.forEach(({ node, childrenOpen }) => {
        if (!childrenOpen) return;
        node.children.forEach((ch) => {
          if (!itemMap.has(ch.id)) return;
          const chCached = itemMap.get(ch.id).cached;
          shape(treeSvg, "line", {
            x1: node.x, y1: node.y, x2: ch.x, y2: ch.y,
            stroke: chCached ? C.success : C.line,
            "stroke-width": chCached ? 2.5 : 2,
            "stroke-dasharray": chCached ? "4 3" : "none",
          });
        });
      });

      // Draw nodes
      items.forEach(({ node, cached, childrenOpen }) => {
        const isBase = node.n <= 1;
        let fill = C.amberSoft;
        let stroke = C.amber;
        let txtFill = C.amberInk;
        if (cached) {
          fill = C.successSoft;
          stroke = C.success;
          txtFill = C.successInk;
        } else if (isBase) {
          fill = C.skySoft;
          stroke = C.sky;
          txtFill = C.ink;
        } else if (childrenOpen) {
          fill = C.surfaceLow;
          stroke = C.accent;
          txtFill = C.ink;
        }
        const g = shape(treeSvg, "g", { class: "algo-node" });
        if (!isBase && !cached) {
          shape(g, "rect", {
            x: node.x - 29, y: node.y - 26, width: 58, height: 52, fill: "transparent",
          });
        }
        shape(g, "rect", {
          x: node.x - 25, y: node.y - 13, width: 50, height: 26, rx: 10,
          fill, stroke, "stroke-width": !isBase && !childrenOpen && !cached ? 2.5 : 2,
        });
        const label = cached ? `f(${node.n})⚡` : `f(${node.n})`;
        shape(g, "text", {
          x: node.x, y: node.y + 4,
          "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: txtFill,
        }, label);

        if (!isBase && !cached) {
          tapTarget(g, `Expand fib(${node.n})`, () => {
            if (expanded.has(node.id)) expanded.delete(node.id);
            else expanded.add(node.id);
            B.sfx?.pop();
            paint(false);
          });
        }
      });

      actRow.replaceChildren(
        btn(E, memoOn ? "Memo Cache ON" : "Memo Cache OFF", () => {
          memoOn = !memoOn;
          B.sfx?.[memoOn ? "win" : "pop"]();
          paint(false);
        }, { pressed: memoOn }),
        btn(E, "Expand All", () => {
          (function openAll(node) {
            if (node.children.length) {
              expanded.add(node.id);
              node.children.forEach(openAll);
            }
          })(root);
          B.sfx?.whoosh();
          paint(false);
        }),
        btn(E, "Reset Tree", () => {
          expanded.clear();
          expanded.add("r");
          B.sfx?.pop();
          paint(true);
        }),
      );

      const solvedMemo = allExpanded && memoOn && cacheHits > 0;
      readout.textContent = `fib(5) = ${fibVal(5)} · Calls: ${visibleCalls} (${memoOn ? `${cacheHits} cache hits · O(n)` : "exponential O(2ⁿ) repeats"})`;
      readout.classList.toggle("matched", solvedMemo);
      if (!silent && solvedMemo) B.sfx?.win();

      feedback.textContent = solvedMemo
        ? `★ Memo Cache ON trimmed fib(5) from 15 redundant calls down to ${visibleCalls} (${cacheHits} green cache hits) — an O(2ⁿ) → O(n) speedup!`
        : allExpanded
          ? "Look at all those repeated f(3), f(2), f(1) branches! Toggle Memo Cache ON to turn repeats green!"
          : "Tap amber f(n) nodes to expand recursive calls, then toggle Memo Cache ON to prune duplicates!";
    }

    stage.append(
      E("h2", { text: "Tap nodes to grow the fib(5) call tree & toggle Memo Cache!" }),
      treeSvg,
      actRow,
      readout,
    );
    solution("Without memoization, fib(n) recalculates fib(3), fib(2)... over and over: 15 calls for fib(5), O(φⁿ) exponential growth.\nWith Memo Cache ON: every subproblem computes once and hits green cache in O(1), slashing total calls to 9 (O(n) linear time)!");
    paint(true);
  });

  // =========================================================================
  // 5. Min-Heap priority queue: sift up & pop (algorithms, ug)
  // =========================================================================
  add("algorithms", "Min-Heap priority queue: sift up & pop", "ug", ({ B, E, stage, solution, feedback }) => {
    let heap = [3, 7, 5, 12, 9, 8];
    let pendingIdx = -1;
    let siftMode = null; // "up" | "down" | null
    let poppedMin = null;
    let operations = 0;

    const treeSvg = algoSvg("Min-Heap binary tree", "0 0 460 164", "min(23dvh, 155px)");
    const arrRow = E("div", { class: "algo-array", style: "display:flex;justify-content:center;flex-wrap:wrap;gap:4px" });
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function parent(i) { return (i - 1) >> 1; }
    function left(i) { return 2 * i + 1; }
    function right(i) { return 2 * i + 2; }

    function checkInvariant() {
      for (let i = 1; i < heap.length; i++) {
        if (heap[parent(i)] > heap[i]) return false;
      }
      return true;
    }

    function neededSwapTarget() {
      if (pendingIdx < 0 || pendingIdx >= heap.length) return -1;
      if (siftMode === "up" && pendingIdx > 0) {
        const p = parent(pendingIdx);
        return heap[pendingIdx] < heap[p] ? p : -1;
      }
      if (siftMode === "down") {
        const l = left(pendingIdx), r = right(pendingIdx);
        let small = pendingIdx;
        if (l < heap.length && heap[l] < heap[small]) small = l;
        if (r < heap.length && heap[r] < heap[small]) small = r;
        return small !== pendingIdx ? small : -1;
      }
      return -1;
    }

    function performSiftStep() {
      const target = neededSwapTarget();
      if (target < 0) {
        pendingIdx = -1;
        siftMode = null;
        return false;
      }
      [heap[pendingIdx], heap[target]] = [heap[target], heap[pendingIdx]];
      pendingIdx = target;
      if (neededSwapTarget() < 0) {
        pendingIdx = -1;
        siftMode = null;
        operations++;
        B.sfx?.win();
      } else {
        B.sfx?.whoosh();
      }
      return true;
    }

    function insertVal(v) {
      if (siftMode) {
        B.sfx?.boing();
        paint("Finish sifting the highlighted pair first (tap the swapping node or Step Sift)!");
        return;
      }
      if (heap.length >= 11) {
        B.sfx?.boing();
        paint("Heap is full (11 nodes) — try Extract Min first!");
        return;
      }
      heap.push(v);
      pendingIdx = heap.length - 1;
      siftMode = "up";
      if (neededSwapTarget() < 0) {
        pendingIdx = -1;
        siftMode = null;
        operations++;
        B.sfx?.win();
        paint(`★ Inserted ${v}! Already ≥ parent, so Min-Heap invariant holds.`);
      } else {
        B.sfx?.pop();
        paint(`Inserted ${v} at index ${heap.length - 1}. Tap it or its parent (or Step Sift) to sift up!`);
      }
    }

    function extractMin() {
      if (siftMode) {
        B.sfx?.boing();
        paint("Finish the active sift first!");
        return;
      }
      if (!heap.length) return;
      poppedMin = heap[0];
      if (heap.length === 1) {
        heap = [];
        operations++;
        B.sfx?.win();
        paint(`★ Extracted min ${poppedMin}! Heap is now empty.`);
        return;
      }
      heap[0] = heap.pop();
      pendingIdx = 0;
      siftMode = "down";
      if (neededSwapTarget() < 0) {
        pendingIdx = -1;
        siftMode = null;
        operations++;
        B.sfx?.win();
        paint(`★ Extracted ${poppedMin}! New root ${heap[0]} already satisfies parent ≤ children.`);
      } else {
        B.sfx?.pop();
        paint(`Popped min ${poppedMin} & moved ${heap[0]} to root. Tap the smaller child (or Step Sift) to sift down!`);
      }
    }

    function nodePos(i) {
      const depth = Math.floor(Math.log2(i + 1));
      const levelStart = (1 << depth) - 1;
      const posInLevel = i - levelStart;
      const countInLevel = 1 << depth;
      const x = ((posInLevel + 0.5) / countInLevel) * 420 + 20;
      const y = 26 + depth * 38;
      return [x, y];
    }

    function paint(msg = "") {
      treeSvg.replaceChildren();
      const target = neededSwapTarget();
      const valid = checkInvariant() && !siftMode;

      // Edges
      for (let i = 1; i < heap.length; i++) {
        const p = parent(i);
        const [x1, y1] = nodePos(p);
        const [x2, y2] = nodePos(i);
        const isConflict = (i === pendingIdx && target === p) || (p === pendingIdx && target === i);
        shape(treeSvg, "line", {
          x1, y1, x2, y2,
          stroke: isConflict ? C.coral : C.line,
          "stroke-width": isConflict ? 3.5 : 2,
          "stroke-dasharray": isConflict ? "5 3" : "none",
        });
      }

      // Nodes
      heap.forEach((v, i) => {
        const [x, y] = nodePos(i);
        const isPending = i === pendingIdx;
        const isTarget = i === target;
        let fill = valid && i === 0 ? C.successSoft : C.skySoft;
        let stroke = valid && i === 0 ? C.success : C.sky;
        if (isPending) { fill = C.warnSoft; stroke = C.coral; }
        else if (isTarget) { fill = C.amberSoft; stroke = C.amber; }

        const g = shape(treeSvg, "g", { class: "algo-node" });
        shape(g, "circle", { cx: x, cy: y, r: 28, fill: "transparent" });
        shape(g, "circle", { cx: x, cy: y, r: 17, fill, stroke, "stroke-width": isPending || isTarget ? 3 : 2 });
        shape(g, "text", {
          x, y: y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": "bold", fill: C.ink,
        }, String(v));

        tapTarget(g, `Heap node index ${i} value ${v}`, () => {
          if (!siftMode || target < 0) {
            B.sfx?.pop();
            paint(`Node [${i}]=${v}. Insert a small key or Extract Min to trigger a sift!`);
            return;
          }
          if (i === pendingIdx || i === target) {
            performSiftStep();
            paint();
          } else {
            B.sfx?.boing();
            paint(siftMode === "up"
              ? `Tap node [${pendingIdx}]=${heap[pendingIdx]} or its parent [${target}]=${heap[target]} to sift up!`
              : `Tap root/parent [${pendingIdx}]=${heap[pendingIdx]} or its smaller child [${target}]=${heap[target]} to sift down!`);
          }
        });
      });

      // Synced backing array
      arrRow.replaceChildren(
        ...heap.map((v, i) => {
          const isHot = i === pendingIdx || i === target;
          return E("span", {
            class: "algo-cell",
            style: `padding:4px 8px;border-radius:8px;border:1.5px solid ${isHot ? C.coral : C.line};background:${isHot ? C.amberSoft : C.surfaceLow};font-weight:700;font-size:13px;color:${C.ink}`,
            text: `[${i}]:${v}`,
          });
        }),
      );

      actRow.replaceChildren(
        btn(E, "Insert 2", () => insertVal(2), { disabled: !!siftMode }),
        btn(E, "Insert 4", () => insertVal(4), { disabled: !!siftMode }),
        btn(E, "Insert 1", () => insertVal(1), { disabled: !!siftMode }),
        btn(E, "Extract Min", extractMin, { disabled: !!siftMode || !heap.length }),
        btn(E, "Step Sift", () => { performSiftStep(); paint(); }, { primary: !!siftMode, disabled: !siftMode }),
        btn(E, "↺ Reset Heap", () => {
          heap = [3, 7, 5, 12, 9, 8];
          pendingIdx = -1;
          siftMode = null;
          poppedMin = null;
          operations = 0;
          B.sfx?.whoosh();
          paint();
        }),
      );

      readout.textContent = `Min peek: ${heap[0] ?? "—"} · Size: ${heap.length}${poppedMin != null ? ` · Last popped: ${poppedMin}` : ""}`;
      readout.classList.toggle("matched", valid && operations > 0);
      feedback.textContent = msg || (siftMode
        ? `Tap the highlighted ${siftMode === "up" ? "child/parent" : "smaller child"} on the tree (or Step Sift) to restore parent ≤ child!`
        : valid && operations > 0
          ? "★ Min-Heap invariant satisfied! Parent ≤ child everywhere; push and pop run in O(log n) height."
          : "Click Insert (2, 4, or 1) or Extract Min, then tap nodes on the tree to sift them into place!");
    }

    stage.append(
      E("h2", { text: "Keep the smallest number on top of the Min-Heap!" }),
      treeSvg,
      arrRow,
      actRow,
      readout,
    );
    solution("In a binary Min-Heap stored in an array:\n• Parent(i) = ⌊(i−1)/2⌋, Left(i) = 2i+1, Right(i) = 2i+2.\n• Insert appends at the end and sifts up while child < parent: O(log n).\n• Extract Min replaces root with last leaf and sifts down with the smaller child: O(log n).");
    paint();
  });

  // =========================================================================
  // 6. Balanced BST & AVL tree rotations (algorithms, ug)
  // =========================================================================
  add("algorithms", "Balanced BST & AVL tree rotations", "ug", ({ B, E, stage, solution, feedback }, round) => {
    const cases = [
      { label: "RR [10,20,30]", keys: [10, 20, 30], fix: "Rotate Left" },
      { label: "LR [30,10,20]", keys: [30, 10, 20], fix: "LR Double" },
      { label: "LL [30,20,10]", keys: [30, 20, 10], fix: "Rotate Right" },
      { label: "RL [10,30,20]", keys: [10, 30, 20], fix: "RL Double" },
    ];
    let caseIdx = round % cases.length;
    let tree = null;
    let balanced = false;

    const mkNode = (v, left = null, right = null) => ({ v, left, right });
    const height = (n) => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0);
    const bf = (n) => (n ? height(n.left) - height(n.right) : 0);

    function insertBST(node, v) {
      if (!node) return mkNode(v);
      if (v < node.v) return mkNode(node.v, insertBST(node.left, v), node.right);
      return mkNode(node.v, node.left, insertBST(node.right, v));
    }

    function rotLeft(x) {
      if (!x || !x.right) return x;
      const y = x.right;
      return mkNode(y.v, mkNode(x.v, x.left, y.left), y.right);
    }
    function rotRight(y) {
      if (!y || !y.left) return y;
      const x = y.left;
      return mkNode(x.v, x.left, mkNode(y.v, x.right, y.right));
    }

    function loadCase(idx) {
      caseIdx = idx;
      tree = null;
      for (const k of cases[caseIdx].keys) tree = insertBST(tree, k);
      balanced = false;
    }
    loadCase(caseIdx);

    const treeSvg = algoSvg("AVL tree rotation visualizer", "0 0 540 165", "min(23dvh, 155px)");
    const caseRow = E("div", { class: "algo-controls algo-toolbar" });
    const rotRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function drawNode(node, x, y, dx) {
      if (!node) return;
      if (node.left) {
        shape(treeSvg, "line", { x1: x, y1: y, x2: x - dx, y2: y + 48, stroke: C.line, "stroke-width": 2.5 });
        drawNode(node.left, x - dx, y + 48, dx * 0.55);
      }
      if (node.right) {
        shape(treeSvg, "line", { x1: x, y1: y, x2: x + dx, y2: y + 48, stroke: C.line, "stroke-width": 2.5 });
        drawNode(node.right, x + dx, y + 48, dx * 0.55);
      }
      const b = bf(node);
      const bad = Math.abs(b) >= 2;
      shape(treeSvg, "circle", {
        cx: x, cy: y, r: 19,
        fill: bad ? C.warnSoft : C.successSoft,
        stroke: bad ? C.coral : C.success,
        "stroke-width": bad ? 3 : 2,
      });
      shape(treeSvg, "text", {
        x, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": "bold", fill: C.ink,
      }, String(node.v));
      // BF badge
      shape(treeSvg, "rect", {
        x: x + 16, y: y - 16, width: 42, height: 18, rx: 9,
        fill: bad ? C.coral : C.surfaceLow, stroke: bad ? C.coral : C.line, "stroke-width": 1.2,
      });
      shape(treeSvg, "text", {
        x: x + 37, y: y - 3, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold",
        fill: bad ? C.surfaceLowest : C.muted,
      }, `BF:${b > 0 ? "+" + b : b}`);
    }

    function applyRotation(kind) {
      let next = tree;
      if (kind === "Rotate Left") next = rotLeft(tree);
      else if (kind === "Rotate Right") next = rotRight(tree);
      else if (kind === "LR Double" && tree?.left) next = rotRight(mkNode(tree.v, rotLeft(tree.left), tree.right));
      else if (kind === "RL Double" && tree?.right) next = rotLeft(mkNode(tree.v, tree.left, rotRight(tree.right)));

      if (next === tree || Math.abs(bf(next)) >= 2) {
        B.sfx?.boing();
        paint(`That rotation leaves the tree unbalanced! Check BF = ${bf(tree)} at root ${tree.v}.`);
        return;
      }
      tree = next;
      balanced = Math.abs(bf(tree)) <= 1 && (!tree.left || Math.abs(bf(tree.left)) <= 1) && (!tree.right || Math.abs(bf(tree.right)) <= 1);
      if (balanced) B.sfx?.win();
      else B.sfx?.pop();
      paint();
    }

    function paint(msg = "") {
      treeSvg.replaceChildren();
      drawNode(tree, 270, 28, 105);

      caseRow.replaceChildren(
        ...cases.map((c, idx) =>
          btn(E, c.label, () => {
            loadCase(idx);
            B.sfx?.pop();
            paint();
          }, { pressed: idx === caseIdx }),
        ),
      );

      rotRow.replaceChildren(
        ...["Rotate Left", "Rotate Right", "LR Double", "RL Double"].map((r) =>
          btn(E, `[${r}]`, () => applyRotation(r), { primary: balanced && r === cases[caseIdx].fix }),
        ),
      );

      const h = height(tree);
      readout.textContent = `Root BF = ${bf(tree)} · Tree height = ${h} (${balanced ? "AVL Balanced!" : "Unbalanced |BF| = 2"})`;
      readout.classList.toggle("matched", balanced);

      feedback.textContent = msg || (balanced
        ? `★ Balanced! ${cases[caseIdx].fix} restored |BF| ≤ 1 and shrunk height to ${h} (O(log n)).`
        : `Notice the red |BF| = 2 badge! Choose the matching rotation to rebalance ${cases[caseIdx].label}.`);
    }

    stage.append(
      E("h2", { text: "Fix the tilted BST with an AVL rotation!" }),
      caseRow,
      treeSvg,
      rotRow,
      readout,
    );
    solution("AVL balance factor BF = height(left) − height(right) must stay in {−1, 0, +1}.\n• RR (BF=−2, right child BF=−1) → Rotate Left.\n• LL (BF=+2, left child BF=+1) → Rotate Right.\n• LR (BF=+2, left child BF=−1) → LR Double (Left on child, Right on root).\n• RL (BF=−2, right child BF=+1) → RL Double.");
    paint();
  });

  // =========================================================================
  // 7. Prefix Trie autocomplete engine (algorithms, 7-12)
  // =========================================================================
  add("algorithms", "Prefix Trie autocomplete engine", "7-12", ({ B, E, stage, solution, feedback }) => {
    const words = ["cat", "car", "cart", "dog", "door"];
    let activePrefix = "ca";
    const visitedPrefixes = new Set(["ca"]);
    let celebrated = false;

    function buildTrie(list) {
      const root = { ch: "root", prefix: "", end: false, children: {}, words: [] };
      for (const w of list) {
        let cur = root;
        cur.words.push(w);
        for (let i = 0; i < w.length; i++) {
          const ch = w[i];
          if (!cur.children[ch]) {
            cur.children[ch] = { ch, prefix: w.slice(0, i + 1), end: false, children: {}, words: [] };
          }
          cur = cur.children[ch];
          cur.words.push(w);
        }
        cur.end = true;
      }
      return root;
    }

    const trieSvg = algoSvg("Prefix Trie letter tree", "0 0 540 180", "min(24dvh, 158px)");
    const inputRow = E("div", { class: "algo-controls algo-toolbar", style: "align-items:center" });
    const chipRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    const wordInput = E("input", {
      type: "text",
      maxlength: 10,
      placeholder: "Word or prefix",
      "aria-label": "Word or prefix for trie",
      style: "min-height:44px;width:130px;padding:6px 10px",
    });

    function addCustomWord() {
      const clean = wordInput.value.trim().toLowerCase().replace(/[^a-z]/g, "");
      if (!clean) {
        B.sfx?.boing();
        return;
      }
      if (!words.includes(clean)) words.push(clean);
      activePrefix = clean.slice(0, Math.min(2, clean.length));
      visitedPrefixes.add(activePrefix);
      wordInput.value = "";
      B.sfx?.pop();
      paint();
    }

    function checkCustomPrefix() {
      const clean = wordInput.value.trim().toLowerCase().replace(/[^a-z]/g, "");
      if (!clean) {
        B.sfx?.boing();
        paint("Type letters like \"ca\" or \"ba\" first, then tap Check Prefix!");
        return;
      }
      activePrefix = clean;
      visitedPrefixes.add(activePrefix);
      const hit = findNode(buildTrie(words), clean);
      B.sfx?.[hit ? "pop" : "boing"]();
      paint(hit ? "" : `No stored word starts with "${clean}" yet — tap + Add Word to add one!`);
    }

    function layoutTrie(root) {
      let slot = 0;
      let maxDepth = 0;
      function place(node, depth) {
        if (depth > maxDepth) maxDepth = depth;
        const kids = Object.values(node.children).sort((a, b) => a.ch.localeCompare(b.ch));
        if (!kids.length) {
          node.x = 55 + slot * 72;
          slot++;
        } else {
          kids.forEach((k) => place(k, depth + 1));
          node.x = (kids[0].x + kids[kids.length - 1].x) / 2;
        }
        node.y = 22 + depth * 35;
      }
      place(root, 0);
      const maxX = Math.max(500, slot * 72 + 40);
      const viewH = Math.max(180, 32 + maxDepth * 35 + 28);
      trieSvg.setAttribute("viewBox", `0 0 ${maxX} ${viewH}`);
    }

    function findNode(root, pref) {
      let cur = root;
      for (const ch of pref) {
        if (!cur.children[ch]) return null;
        cur = cur.children[ch];
      }
      return cur;
    }

    function paint(msg = "") {
      const root = buildTrie(words);
      layoutTrie(root);
      const matchNode = findNode(root, activePrefix);
      const matches = matchNode ? [...new Set(matchNode.words)] : [];

      trieSvg.replaceChildren();
      function draw(node) {
        const kids = Object.values(node.children).sort((a, b) => a.ch.localeCompare(b.ch));
        for (const kid of kids) {
          const onPath = activePrefix.startsWith(kid.prefix);
          const inSubtree = kid.prefix.startsWith(activePrefix) && matchNode;
          shape(trieSvg, "line", {
            x1: node.x, y1: node.y, x2: kid.x, y2: kid.y,
            stroke: onPath ? C.accent : inSubtree ? C.success : C.line,
            "stroke-width": onPath || inSubtree ? 3 : 1.8,
          });
          draw(kid);
        }

        const isPrefixEnd = node.prefix === activePrefix;
        const onPath = activePrefix.startsWith(node.prefix) && node.prefix !== "";
        const inSubtree = node.prefix.startsWith(activePrefix) && activePrefix !== "" && matchNode;
        const isLitLeaf = node.end && inSubtree;

        let fill = C.surfaceLow;
        let stroke = C.line;
        if (isLitLeaf) { fill = C.successSoft; stroke = C.success; }
        else if (isPrefixEnd) { fill = C.amberSoft; stroke = C.amber; }
        else if (onPath) { fill = C.skySoft; stroke = C.sky; }
        else if (inSubtree) { fill = C.successSoft; stroke = C.accent; }

        const g = shape(trieSvg, "g", { class: "algo-node" });
        shape(g, "circle", { cx: node.x, cy: node.y, r: 32, fill: "transparent" });
        shape(g, "circle", {
          cx: node.x, cy: node.y, r: node.prefix === "" ? 16 : 14,
          fill, stroke, "stroke-width": isPrefixEnd || isLitLeaf ? 3 : 2,
        });
        shape(g, "text", {
          x: node.x, y: node.y + 4,
          "text-anchor": "middle", "font-size": node.prefix === "" ? 10.5 : 13, "font-weight": "bold", fill: C.ink,
        }, node.prefix === "" ? "•" : node.end ? `${node.ch}★` : node.ch);

        tapTarget(g, `Prefix ${node.prefix || "root"}`, () => {
          activePrefix = node.prefix;
          if (activePrefix) visitedPrefixes.add(activePrefix);
          B.sfx?.[matches.length ? "pop" : "boing"]();
          paint();
        });
      }
      draw(root);

      inputRow.replaceChildren(
        wordInput,
        btn(E, "🔍 Check Prefix", checkCustomPrefix),
        btn(E, "+ Add Word", addCustomWord),
        btn(E, "Reset", () => {
          words.splice(0, words.length, "cat", "car", "cart", "dog", "door");
          activePrefix = "ca";
          visitedPrefixes.clear();
          visitedPrefixes.add("ca");
          celebrated = false;
          B.sfx?.whoosh();
          paint();
        }),
      );

      chipRow.replaceChildren(
        ...["ca", "car", "do", "c", "d"].map((p) =>
          btn(E, `Prefix "${p}"`, () => {
            activePrefix = p;
            visitedPrefixes.add(p);
            const hit = findNode(root, p);
            B.sfx?.[hit ? "pop" : "boing"]();
            paint();
          }, { pressed: activePrefix === p }),
        ),
      );

      const pathStr = activePrefix ? ["root", ...activePrefix.split("")].join(" → ") : "root";
      const solvedNow = matches.length > 0 && visitedPrefixes.size >= 2;
      readout.textContent = `Path: ${pathStr} · ${matches.length} completion${matches.length === 1 ? "" : "s"}: ${matches.join(", ") || "none"}`;
      readout.classList.toggle("matched", solvedNow);
      if (solvedNow && !celebrated) {
        celebrated = true;
        B.sfx?.win();
      }

      feedback.textContent = msg || (solvedNow
        ? `★ Autocomplete traced! Prefix "${activePrefix}" shares edges along ${pathStr} and lights ${matches.length} match(es).`
        : "Tap another prefix chip, click any node in the Trie, or type a prefix and press 🔍 Check Prefix!");
    }

    stage.append(
      E("h2", { text: "Trace shared letters in a Prefix Trie!" }),
      inputRow,
      trieSvg,
      chipRow,
      readout,
    );
    solution("A Trie (prefix tree) merges common prefixes into shared edges.\nLookup for prefix P of length m takes O(m) steps regardless of how many words live in the dictionary, and enumerates all k completions in O(m + output).");
    paint();
  });

  // =========================================================================
  // 8. Topological sort: Kahn's DAG scheduler (algorithms, hs)
  // =========================================================================
  add("algorithms", "Topological sort: Kahn's DAG scheduler", "hs", ({ B, E, stage, solution, feedback }) => {
    const baseNodes = [
      { id: 0, label: "Wake", x: 75, y: 90 },
      { id: 1, label: "Socks", x: 190, y: 42 },
      { id: 2, label: "Shirt", x: 190, y: 138 },
      { id: 3, label: "Shoes", x: 325, y: 42 },
      { id: 4, label: "Jacket", x: 325, y: 138 },
      { id: 5, label: "Go Out", x: 455, y: 90 },
    ];
    const baseEdges = [[0, 1], [0, 2], [1, 3], [0, 3], [2, 4], [3, 5], [4, 5]];
    let withCycle = false;
    let peeled = [];

    const dagSvg = algoSvg("Prerequisite DAG for Kahn's topological sort", "0 0 540 175", "min(26dvh, 170px)");
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function activeEdges() {
      return withCycle ? [...baseEdges, [5, 0]] : baseEdges;
    }

    function computeIndegrees() {
      const indeg = Array(baseNodes.length).fill(0);
      for (const [u, v] of activeEdges()) {
        if (!peeled.includes(u) && !peeled.includes(v)) indeg[v]++;
      }
      return indeg;
    }

    function paint(msg = "") {
      const edges = activeEdges();
      const indeg = computeIndegrees();
      const remaining = baseNodes.filter((n) => !peeled.includes(n.id));
      const readyCount = remaining.filter((n) => indeg[n.id] === 0).length;
      const deadlock = remaining.length > 0 && readyCount === 0;
      const done = remaining.length === 0;

      dagSvg.replaceChildren();
      const defs = shape(dagSvg, "defs");
      const marker = shape(defs, "marker", { id: "algo-dag-arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" });
      shape(marker, "path", { d: "M 0 1 L 10 5 L 0 9 z", fill: C.muted });

      edges.forEach(([u, v]) => {
        const a = baseNodes[u], b = baseNodes[v];
        const inactive = peeled.includes(u) || peeled.includes(v);
        const isCycleEdge = u === 5 && v === 0;
        if (isCycleEdge) {
          shape(dagSvg, "path", {
            d: `M ${a.x} ${a.y - 18} Q 265 -8 ${b.x} ${b.y - 18}`,
            fill: "none", stroke: deadlock ? C.coral : C.amber, "stroke-width": 2.5,
            "stroke-dasharray": "5 3", "marker-end": "url(#algo-dag-arr)",
          });
        } else {
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          const pad = 28;
          shape(dagSvg, "line", {
            x1: a.x + (dx / dist) * pad, y1: a.y + (dy / dist) * pad,
            x2: b.x - (dx / dist) * pad, y2: b.y - (dy / dist) * pad,
            stroke: inactive ? C.line : C.muted,
            "stroke-width": inactive ? 1.5 : 2.2,
            opacity: inactive ? "0.35" : "1",
            "marker-end": "url(#algo-dag-arr)",
          });
        }
      });

      baseNodes.forEach((n) => {
        const isPeeled = peeled.includes(n.id);
        const d = indeg[n.id];
        const ready = !isPeeled && d === 0;
        let fill = C.surfaceLow, stroke = C.line;
        if (isPeeled) { fill = C.successSoft; stroke = C.success; }
        else if (ready) { fill = C.amberSoft; stroke = C.accent; }
        else if (deadlock) { fill = C.warnSoft; stroke = C.coral; }

        const g = shape(dagSvg, "g", { class: "algo-node", opacity: isPeeled ? "0.55" : "1" });
        shape(g, "rect", {
          x: n.x - 42, y: n.y - 26, width: 84, height: 52, fill: "transparent",
        });
        shape(g, "rect", {
          x: n.x - 36, y: n.y - 20, width: 72, height: 40, rx: 12,
          fill, stroke, "stroke-width": ready || deadlock ? 3 : 2,
        });
        shape(g, "text", {
          x: n.x, y: n.y - 1, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: C.ink,
        }, n.label);
        shape(g, "text", {
          x: n.x, y: n.y + 14, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold",
          fill: isPeeled ? C.success : ready ? C.accent : C.coral,
        }, isPeeled ? "✓ done" : `in=${d}`);

        if (!isPeeled) {
          tapTarget(g, `Task ${n.label} indegree ${d}`, () => {
            if (d === 0) {
              peeled.push(n.id);
              const nextRem = baseNodes.filter((x) => !peeled.includes(x.id));
              if (!nextRem.length) B.sfx?.win();
              else B.sfx?.pop();
              paint();
            } else {
              B.sfx?.boing();
              paint(`Locked! "${n.label}" still has indegree ${d}—finish its prerequisites first.`);
            }
          });
        }
      });

      actRow.replaceChildren(
        btn(E, withCycle ? "Cycle ON (Go Out → Wake)" : "Add Cycle", () => {
          withCycle = !withCycle;
          peeled = [];
          const hasDeadlock = withCycle && baseNodes.every((_, i) => computeIndegrees()[i] > 0);
          B.sfx?.[hasDeadlock ? "win" : "pop"]();
          paint();
        }, { pressed: withCycle }),
        btn(E, "Reset Schedule", () => {
          peeled = [];
          B.sfx?.whoosh();
          paint();
        }),
      );

      const orderStr = peeled.map((id) => baseNodes[id].label).join(" → ") || "(none yet)";
      readout.textContent = deadlock
        ? `DEADLOCK! 0 nodes have indegree = 0 · Cycle detected`
        : `Order (${peeled.length}/6): ${orderStr}`;
      readout.classList.toggle("matched", done || deadlock);

      feedback.textContent = msg || (deadlock
        ? "★ Cycle deadlock detected! No remaining node has indegree = 0, proving this graph is not a DAG."
        : done
          ? `★ Valid topological schedule! Every prerequisite runs before its dependent in O(V + E).`
          : "Tap glowing in=0 tasks on the DAG to peel them off in valid morning order!");
    }

    stage.append(
      E("h2", { text: "Peel off in=0 tasks one by one (or trigger a cycle)!" }),
      dagSvg,
      actRow,
      readout,
    );
    solution("Kahn's Algorithm repeatedly picks any node with indegree = 0, adds it to the schedule, and decrements neighbors' indegrees in O(V + E).\nIf nodes remain yet none have indegree = 0, the graph contains a cycle!");
    paint();
  });

  // =========================================================================
  // 9. String matching: KMP prefix vs naive slide (algorithms, ug)
  // =========================================================================
  add("algorithms", "String matching: KMP prefix vs naive slide", "ug", ({ B, E, stage, solution, feedback, onCleanup }) => {
    const T = "ABABABAC";
    const P = "ABABAC";
    const lps = [0, 0, 1, 2, 3, 0];

    let mode = "KMP lps[]";
    let i = 0, j = 0;
    let shift = 0;
    let comparisons = 0;
    let lastMatch = null; // true | false | null
    let foundAt = -1;
    let timer = null;

    onCleanup(() => {
      if (timer) { clearInterval(timer); timer = null; }
    });

    const boardSvg = algoSvg("KMP vs Naive string matching tape", "0 0 540 165", "min(25dvh, 165px)");
    const modeRow = E("div", { class: "algo-controls algo-toolbar" });
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function reset() {
      if (timer) { clearInterval(timer); timer = null; }
      i = 0; j = 0; shift = 0; comparisons = 0; lastMatch = null; foundAt = -1;
    }

    function nextCheck() {
      if (foundAt >= 0 || i >= T.length) {
        if (timer) { clearInterval(timer); timer = null; }
        return;
      }
      comparisons++;
      if (T[i] === P[j]) {
        lastMatch = true;
        i++;
        j++;
        if (j === P.length) {
          foundAt = i - j;
          if (timer) { clearInterval(timer); timer = null; }
          B.sfx?.win();
        } else {
          B.sfx?.pop();
        }
      } else {
        lastMatch = false;
        B.sfx?.boing();
        if (mode === "Naive Slide") {
          shift++;
          i = shift;
          j = 0;
        } else {
          if (j !== 0) {
            j = lps[j - 1];
            shift = i - j;
          } else {
            i++;
            shift = i;
          }
        }
      }
      paint();
    }

    function paint(msg = "") {
      boardSvg.replaceChildren();
      const cw = 48, gap = 6, ox = 56;

      // Text row
      shape(boardSvg, "text", { x: 26, y: 34, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: C.muted }, "T:");
      for (let k = 0; k < T.length; k++) {
        const x = ox + k * (cw + gap);
        const active = k === i && foundAt < 0;
        const matchedRange = foundAt >= 0 && k >= foundAt && k < foundAt + P.length;
        shape(boardSvg, "rect", {
          x, y: 12, width: cw, height: 34, rx: 8,
          fill: matchedRange ? C.successSoft : active ? C.amberSoft : C.surfaceLow,
          stroke: matchedRange ? C.success : active ? C.amber : C.line,
          "stroke-width": active || matchedRange ? 2.5 : 1.5,
        });
        shape(boardSvg, "text", {
          x: x + cw / 2, y: 34, "text-anchor": "middle", "font-size": 15, "font-weight": "bold", fill: C.ink,
        }, T[k]);
        shape(boardSvg, "text", {
          x: x + cw / 2, y: 8, "text-anchor": "middle", "font-size": 9.5, fill: C.muted,
        }, k === i && foundAt < 0 ? `i=${i}` : String(k));
      }

      // Pattern row shifted by shift
      shape(boardSvg, "text", { x: 26, y: 84, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: C.muted }, "P:");
      for (let k = 0; k < P.length; k++) {
        const x = ox + (shift + k) * (cw + gap);
        const active = k === j && foundAt < 0;
        const preMatched = k < j;
        shape(boardSvg, "rect", {
          x, y: 60, width: cw, height: 34, rx: 8,
          fill: foundAt >= 0 ? C.successSoft : active ? (lastMatch === false ? C.warnSoft : C.amberSoft) : preMatched ? C.skySoft : C.surfaceLowest,
          stroke: foundAt >= 0 ? C.success : active ? C.amber : preMatched ? C.sky : C.line,
          "stroke-width": active ? 2.5 : 1.5,
        });
        shape(boardSvg, "text", {
          x: x + cw / 2, y: 82, "text-anchor": "middle", "font-size": 15, "font-weight": "bold", fill: C.ink,
        }, P[k]);
        if (active) {
          shape(boardSvg, "text", {
            x: x + cw / 2, y: 106, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: C.violet,
          }, `j=${j}`);
        }
      }

      // lps[] table strip at bottom
      shape(boardSvg, "text", { x: 42, y: 142, "text-anchor": "middle", "font-size": 11.5, "font-weight": "bold", fill: C.muted }, "lps[]:");
      lps.forEach((v, k) => {
        const x = 90 + k * 66;
        const hot = mode === "KMP lps[]" && j > 0 && k === j - 1;
        shape(boardSvg, "rect", {
          x, y: 120, width: 58, height: 34, rx: 8,
          fill: hot ? C.violetSoft : C.surfaceLow, stroke: hot ? C.violet : C.line, "stroke-width": hot ? 2.5 : 1.5,
        });
        shape(boardSvg, "text", {
          x: x + 29, y: 135, "text-anchor": "middle", "font-size": 10, fill: C.muted,
        }, `${P[k]}[${k}]`);
        shape(boardSvg, "text", {
          x: x + 29, y: 149, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: C.ink,
        }, String(v));
      });

      modeRow.replaceChildren(
        ...["KMP lps[]", "Naive Slide"].map((m) =>
          btn(E, m, () => {
            mode = m;
            reset();
            B.sfx?.pop();
            paint();
          }, { pressed: mode === m }),
        ),
      );

      actRow.replaceChildren(
        btn(E, "Next Check", nextCheck, { primary: true, disabled: foundAt >= 0 }),
        btn(E, timer ? "Pause" : "Auto Run", () => {
          if (timer) { clearInterval(timer); timer = null; paint(); }
          else if (foundAt < 0) {
            timer = setInterval(nextCheck, 340);
            paint();
          }
        }, { pressed: !!timer, disabled: foundAt >= 0 }),
        btn(E, "Reset", () => { reset(); B.sfx?.whoosh(); paint(); }),
      );

      readout.textContent = foundAt >= 0
        ? `★ Found "${P}" at index ${foundAt} in ${comparisons} comparisons (${mode})`
        : `${mode} · i=${i}, j=${j} · Comparisons: ${comparisons}`;
      readout.classList.toggle("matched", foundAt >= 0);

      feedback.textContent = foundAt >= 0
        ? `★ Match at index ${foundAt}! ${mode === "KMP lps[]" ? `KMP reused prefix "ABA" (lps[4]=3) in only ${comparisons} checks vs 13 naive!` : `Naive took ${comparisons} checks by resetting i backwards—now try KMP lps[]!`}`
        : `Step Next Check to compare T[${i}]='${T[i]}' with P[${j}]='${P[j]}' in ${mode} mode.`;
    }

    stage.append(
      E("h2", { text: `Match "${P}" in "${T}" without backtracking i!` }),
      modeRow,
      boardSvg,
      actRow,
      readout,
    );
    solution("Naive Slide resets j=0 and backtracks i on mismatch: O(n·m).\nKMP precomputes lps[] (Longest Proper Prefix which is also Suffix) = [0,0,1,2,3,0]. On mismatch at j=5, j jumps to lps[4]=3 while i never moves backward: O(n + m) = 9 checks!");
    paint();
  });

  // =========================================================================
  // 10. Edit distance (Levenshtein) DP matrix (algorithms, ms)
  // =========================================================================
  add("algorithms", "Edit distance (Levenshtein) DP matrix", "ms", ({ B, E, stage, solution, feedback }) => {
    const pairs = [
      { a: "CAT", b: "CUT" },
      { a: "KITTEN", b: "SITTING" },
    ];
    let pairIdx = 0;
    let dp = [];
    let dir = [];
    let curR = 1, curC = 1;

    function initMatrix(idx) {
      pairIdx = idx;
      const { a, b } = pairs[pairIdx];
      const R = a.length + 1, Ccols = b.length + 1;
      dp = Array.from({ length: R }, () => Array(Ccols).fill(null));
      dir = Array.from({ length: R }, () => Array(Ccols).fill(""));
      for (let r = 0; r < R; r++) { dp[r][0] = r; if (r > 0) dir[r][0] = "↑"; }
      for (let c = 0; c < Ccols; c++) { dp[0][c] = c; if (c > 0) dir[0][c] = "←"; }
      curR = 1; curC = 1;
    }
    initMatrix(0);

    const dpSvg = algoSvg("Levenshtein Edit Distance DP matrix", "0 0 520 185", "min(25dvh, 165px)");
    const pairRow = E("div", { class: "algo-controls algo-toolbar" });
    const opRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function nextEmpty() {
      const { a, b } = pairs[pairIdx];
      for (let r = 1; r <= a.length; r++) {
        for (let c = 1; c <= b.length; c++) {
          if (dp[r][c] === null) return [r, c];
        }
      }
      return null;
    }

    function backtracePath() {
      const { a, b } = pairs[pairIdx];
      if (dp[a.length][b.length] === null) return new Set();
      const set = new Set();
      let r = a.length, c = b.length;
      while (r >= 0 && c >= 0) {
        set.add(`${r},${c}`);
        if (r === 0 && c === 0) break;
        const d = dir[r][c];
        if (d === "↖") { r--; c--; }
        else if (d === "↑") r--;
        else if (d === "←") c--;
        else break;
      }
      return set;
    }

    function tryOp(kind) {
      const { a, b } = pairs[pairIdx];
      if (dp[a.length][b.length] !== null) return;
      const ins = dp[curR][curC - 1] + 1;
      const del = dp[curR - 1][curC] + 1;
      const same = a[curR - 1] === b[curC - 1];
      const rep = dp[curR - 1][curC - 1] + (same ? 0 : 1);
      const best = Math.min(ins, del, rep);

      const chosen = kind === "ins" ? ins : kind === "del" ? del : rep;
      if (chosen !== best) {
        B.sfx?.boing();
        paint(`That gives ${chosen}, but a neighbor gives minimum ${best}! Check Insert=${ins}, Delete=${del}, ${same ? "Match" : "Replace"}=${rep}.`);
        return;
      }
      dp[curR][curC] = best;
      dir[curR][curC] = kind === "ins" ? "←" : kind === "del" ? "↑" : "↖";
      const nxt = nextEmpty();
      if (nxt) {
        [curR, curC] = nxt;
        B.sfx?.pop();
      } else {
        B.sfx?.win();
      }
      paint();
    }

    function autoFill() {
      const { a, b } = pairs[pairIdx];
      for (let r = 1; r <= a.length; r++) {
        for (let c = 1; c <= b.length; c++) {
          if (dp[r][c] !== null) continue;
          const ins = dp[r][c - 1] + 1;
          const del = dp[r - 1][c] + 1;
          const rep = dp[r - 1][c - 1] + (a[r - 1] === b[c - 1] ? 0 : 1);
          const best = Math.min(ins, del, rep);
          dp[r][c] = best;
          dir[r][c] = best === rep ? "↖" : best === ins ? "←" : "↑";
        }
      }
      B.sfx?.win();
      paint();
    }

    function paint(msg = "") {
      const { a, b } = pairs[pairIdx];
      const R = a.length + 1, Ccols = b.length + 1;
      const done = dp[a.length][b.length] !== null;
      const pathSet = backtracePath();

      dpSvg.replaceChildren();
      const cw = Math.min(60, Math.floor(400 / (Ccols + 1)));
      const ch = Math.min(31, Math.floor(164 / (R + 1)));
      const ox = (520 - (Ccols + 1) * cw) / 2;
      const oy = 6;

      // Column headers
      for (let c = 0; c < Ccols; c++) {
        shape(dpSvg, "text", {
          x: ox + (c + 1.5) * cw, y: oy + ch * 0.7,
          "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: C.muted,
        }, c === 0 ? "ε" : b[c - 1]);
      }

      for (let r = 0; r < R; r++) {
        shape(dpSvg, "text", {
          x: ox + cw * 0.5, y: oy + (r + 1.65) * ch,
          "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: C.muted,
        }, r === 0 ? "ε" : a[r - 1]);

        for (let c = 0; c < Ccols; c++) {
          const x = ox + (c + 1) * cw, y = oy + (r + 1) * ch;
          const isCur = !done && r === curR && c === curC;
          const isPath = done && pathSet.has(`${r},${c}`);
          const readyFrontier = !done && r > 0 && c > 0 && dp[r][c] === null && dp[r - 1][c] !== null && dp[r][c - 1] !== null && dp[r - 1][c - 1] !== null;

          let fill = C.surfaceLow, stroke = C.line;
          if (isPath) { fill = C.successSoft; stroke = C.success; }
          else if (isCur) { fill = C.amberSoft; stroke = C.amber; }
          else if (readyFrontier) { fill = C.skySoft; stroke = C.sky; }

          const g = shape(dpSvg, "g", { class: "algo-cell" });
          shape(g, "rect", {
            x: x + 2, y: y + 2, width: cw - 4, height: ch - 4, rx: 6,
            fill, stroke, "stroke-width": isCur || isPath ? 2.5 : 1.3,
          });
          const val = dp[r][c];
          shape(g, "text", {
            x: x + cw / 2, y: y + ch * 0.68,
            "text-anchor": "middle", "font-size": R > 5 ? 10.5 : 12.5, "font-weight": "bold", fill: C.ink,
          }, val === null ? "?" : `${dir[r][c]}${val}`);

          if (readyFrontier) {
            shape(g, "rect", {
              x: x - 4, y: y - 6, width: Math.max(48, cw), height: Math.max(48, ch), fill: "transparent",
            });
            tapTarget(g, `Select frontier cell ${r},${c}`, () => {
              curR = r; curC = c;
              B.sfx?.pop();
              paint();
            });
          }
        }
      }

      pairRow.replaceChildren(
        ...pairs.map((p, idx) =>
          btn(E, `"${p.a}" → "${p.b}"`, () => {
            initMatrix(idx);
            B.sfx?.pop();
            paint();
          }, { pressed: idx === pairIdx }),
        ),
      );

      const sameChar = !done && a[curR - 1] === b[curC - 1];
      opRow.replaceChildren(
        btn(E, "Insert (+1)", () => tryOp("ins"), { disabled: done }),
        btn(E, "Delete (+1)", () => tryOp("del"), { disabled: done }),
        btn(E, sameChar ? "Match (+0)" : "Replace (+1)", () => tryOp("rep"), { primary: !done, disabled: done }),
        btn(E, "Auto Fill", autoFill, { disabled: done }),
      );

      readout.textContent = done
        ? `Minimum Edit Distance("${a}", "${b}") = ${dp[a.length][b.length]}`
        : `Cell (${curR},${curC}): '${a[curR - 1]}' → '${b[curC - 1]}'`;
      readout.classList.toggle("matched", done);

      feedback.textContent = msg || (done
        ? `★ Edit distance = ${dp[a.length][b.length]}! Green cells trace the minimum alignment path from (0,0) to (${a.length},${b.length}).`
        : `Pick Insert (+1), Delete (+1), or ${sameChar ? "Match (+0)" : "Replace (+1)"} for cell (${curR},${curC})!`);
    }

    stage.append(
      E("h2", { text: "Fill the Levenshtein DP grid to transform the word!" }),
      pairRow,
      dpSvg,
      opRow,
      readout,
    );
    solution("Levenshtein DP recurrence:\nD[i][j] = min(D[i][j−1] + 1 [Insert], D[i−1][j] + 1 [Delete], D[i−1][j−1] + cost [Match=0 / Replace=1]).\nRuns in O(m·n) time & reveals the optimal edit script by backtracking.");
    paint();
  });

  // =========================================================================
  // 11. Union-Find: path compression & Kruskal (algorithms, ug)
  // =========================================================================
  add("algorithms", "Union-Find: path compression & Kruskal", "ug", ({ B, E, stage, solution, feedback }) => {
    const N = 6;
    const edges = [
      { u: 0, v: 1, w: 1 },
      { u: 1, v: 2, w: 2 },
      { u: 2, v: 3, w: 3 },
      { u: 3, v: 4, w: 4 },
      { u: 4, v: 5, w: 5 },
      { u: 0, v: 5, w: 8 },
    ];
    let parent = [0, 1, 2, 3, 4, 5];
    let compress = false;
    let mstWeight = 0;
    let compressedOnce = false;
    const usedEdges = new Set();

    function findNaive(x) {
      while (parent[x] !== x) x = parent[x];
      return x;
    }

    function findNode(x) {
      if (!compress) return findNaive(x);
      if (parent[x] !== x) {
        parent[x] = findNode(parent[x]);
        compressedOnce = true;
      }
      return parent[x];
    }

    function nodeDepth(x) {
      let d = 0, cur = x;
      while (parent[cur] !== cur && d < 10) {
        cur = parent[cur];
        d++;
      }
      return d;
    }

    function maxTreeDepth() {
      return Math.max(...parent.map((_, i) => nodeDepth(i)));
    }

    function unionEdge(idx) {
      const { u, v, w } = edges[idx];
      const ru = findNode(u);
      const rv = findNode(v);
      if (ru === rv) {
        B.sfx?.boing();
        paint(`Cycle skipped! (${u}–${v}) is already in set root ${ru}.`);
        return;
      }
      // Attach existing root ru under rv so ascending edges form a depth-5 chain 0→1→2→3→4→5
      parent[ru] = rv;
      usedEdges.add(idx);
      mstWeight += w;
      B.sfx?.[usedEdges.size === N - 1 ? "win" : "pop"]();
      paint();
    }

    const forestSvg = algoSvg("Union-Find disjoint set forest", "0 0 460 164", "min(22dvh, 150px)");
    const modeRow = E("div", { class: "algo-controls algo-toolbar" });
    const edgeRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function computePositions() {
      const pos = Array(N);
      const levels = Array.from({ length: N }, () => []);
      for (let i = 0; i < N; i++) levels[nodeDepth(i)].push(i);
      const maxD = Math.max(1, maxTreeDepth());
      levels.forEach((lvl, d) => {
        if (!lvl.length) return;
        const y = 26 + (d / Math.max(1, maxD)) * 112;
        lvl.forEach((nodeId, idx) => {
          const x = ((idx + 0.5) / lvl.length) * 400 + 30;
          pos[nodeId] = [x, y];
        });
      });
      return pos;
    }

    function paint(msg = "") {
      const pos = computePositions();
      const depth = maxTreeDepth();

      forestSvg.replaceChildren();
      const defs = shape(forestSvg, "defs");
      const marker = shape(defs, "marker", { id: "algo-uf-arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" });
      shape(marker, "path", { d: "M 0 1 L 10 5 L 0 9 z", fill: C.accent });

      // Parent pointers
      for (let i = 0; i < N; i++) {
        if (parent[i] === i) continue;
        const [x1, y1] = pos[i];
        const [x2, y2] = pos[parent[i]];
        const dx = x2 - x1, dy = y2 - y1;
        const dist = Math.hypot(dx, dy) || 1;
        shape(forestSvg, "line", {
          x1: x1 + (dx / dist) * 18, y1: y1 + (dy / dist) * 18,
          x2: x2 - (dx / dist) * 20, y2: y2 - (dy / dist) * 20,
          stroke: compress ? C.success : C.accent, "stroke-width": 2.5, "marker-end": "url(#algo-uf-arr)",
        });
      }

      // Nodes
      for (let i = 0; i < N; i++) {
        const [x, y] = pos[i];
        const isRoot = parent[i] === i;
        const g = shape(forestSvg, "g", { class: "algo-node" });
        shape(g, "circle", { cx: x, cy: y, r: 30, fill: "transparent" });
        shape(g, "circle", {
          cx: x, cy: y, r: 18,
          fill: isRoot ? C.successSoft : C.skySoft,
          stroke: isRoot ? C.success : C.sky,
          "stroke-width": isRoot ? 3 : 2,
        });
        shape(g, "text", {
          x, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": "bold", fill: C.ink,
        }, String(i));
        tapTarget(g, `Run Find(${i})`, () => {
          const r = findNode(i);
          B.sfx?.[compress ? "win" : "pop"]();
          paint(compress
            ? `★ Find(${i}) → root ${r}! Path compression flattened pointers straight to ${r} (depth: ${maxTreeDepth()}).`
            : `Find(${i}) climbed ${nodeDepth(i)} hops to root ${r}. Switch to Path Compression and tap again!`);
        });
      }

      let deepest = 0;
      for (let i = 1; i < N; i++) {
        if (nodeDepth(i) > nodeDepth(deepest)) deepest = i;
      }

      modeRow.replaceChildren(
        btn(E, "Naive Union", () => {
          compress = false;
          B.sfx?.pop();
          paint();
        }, { pressed: !compress }),
        btn(E, "Path Compression", () => {
          compress = true;
          B.sfx?.pop();
          paint(`Path Compression ON! Tap node ${deepest} (or Find(${deepest})) to flatten the whole chain straight to root!`);
        }, { pressed: compress }),
        btn(E, `Find(${deepest})`, () => {
          const before = nodeDepth(deepest);
          const r = findNode(deepest);
          B.sfx?.[compress ? "win" : "pop"]();
          paint(compress
            ? `★ Find(${deepest}) → root ${r}! Path compression collapsed depth ${before} → ${maxTreeDepth()}.`
            : `Find(${deepest}) → root ${r} (depth ${before}). Turn on Path Compression to flatten!`);
        }),
        btn(E, "Reset", () => {
          parent = [0, 1, 2, 3, 4, 5];
          usedEdges.clear();
          mstWeight = 0;
          compressedOnce = false;
          B.sfx?.whoosh();
          paint();
        }),
      );

      edgeRow.replaceChildren(
        ...edges.map((e, idx) =>
          btn(E, `(${e.u}–${e.v}) w=${e.w}`, () => unionEdge(idx), {
            pressed: usedEdges.has(idx),
            disabled: usedEdges.has(idx),
          }),
        ),
      );

      const components = parent.filter((p, i) => p === i).length;
      const solved = usedEdges.size === N - 1 && (compressedOnce || depth <= 1);
      readout.textContent = `Components: ${components} · Max depth: ${depth} · MST cost: ${mstWeight}`;
      readout.classList.toggle("matched", solved);

      feedback.textContent = msg || (solved
        ? `★ Kruskal MST complete (cost ${mstWeight}) with flat depth ${depth}! Union-Find runs in amortized O(α(n)) ≈ O(1).`
        : `Tap edges (0–1), (1–2)... to build a depth-5 chain, then enable Path Compression & tap Find(0) / Find(5) to watch the tree flatten!`);
    }

    stage.append(
      E("h2", { text: "Merge sets & flatten the forest with Path Compression!" }),
      modeRow,
      forestSvg,
      edgeRow,
      readout,
    );
    solution("Naive Union can form tall O(n) chains.\nAdding Path Compression (setting parent[x] = find(parent[x]) during Find) + Union by Rank achieves O(α(n)) inverse-Ackermann amortized time — powering Kruskal's MST in O(E log E).");
    paint();
  });

  // =========================================================================
  // 12. Big-O complexity race (algorithms, hs)
  // =========================================================================
  add("algorithms", "Big-O complexity race", "hs", ({ B, E, stage, solution, feedback }) => {
    const sizes = [4, 8, 16, 32, 64];
    const curves = [
      { id: "O(1)", color: C.success, fn: () => 1 },
      { id: "O(log n)", color: C.sky, fn: (n) => Math.log2(n) },
      { id: "O(n)", color: C.accent, fn: (n) => n },
      { id: "O(n log n)", color: C.violet, fn: (n) => n * Math.log2(n) },
      { id: "O(n²)", color: C.amber, fn: (n) => n * n },
      { id: "O(2ⁿ)", color: C.coral, fn: (n) => Math.pow(2, n) },
    ];
    let n = 8;
    const enabled = new Set(curves.map((c) => c.id));
    const seenSizes = new Set([8]);

    const raceSvg = algoSvg("Big-O operation growth bars", "0 0 600 182", "min(23dvh, 155px)");
    const sizeRow = E("div", { class: "algo-controls algo-toolbar" });
    const curveRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function fmtOps(val) {
      if (val > 1e9) return `2^${n} ≈ ${val.toExponential(2)}`;
      return Math.round(val).toLocaleString("en-US");
    }

    function paint(msg = "") {
      raceSvg.replaceChildren();
      const activeCurves = curves.filter((c) => enabled.has(c.id));
      const logMax = Math.log10(Math.pow(2, 64) + 1); // ~19.27
      const rowH = Math.min(24, Math.floor(156 / Math.max(1, activeCurves.length)));

      activeCurves.forEach((c, idx) => {
        const ops = c.fn(n);
        const y = 8 + idx * (rowH + 4);
        const w = Math.max(12, (Math.log10(ops + 1) / logMax) * 300);

        shape(raceSvg, "text", {
          x: 84, y: y + rowH * 0.72, "text-anchor": "end", "font-size": 12, "font-weight": "bold", fill: C.ink,
        }, c.id);
        shape(raceSvg, "rect", {
          x: 94, y: y + 2, width: w, height: Math.max(14, rowH - 4), rx: 6,
          fill: c.color, opacity: "0.88",
        });
        shape(raceSvg, "text", {
          x: 102 + w, y: y + rowH * 0.72, "text-anchor": "start", "font-size": 11.5, "font-weight": "bold", fill: C.ink,
        }, `${fmtOps(ops)} ops`);
      });

      sizeRow.replaceChildren(
        ...sizes.map((s) =>
          btn(E, `n = ${s}`, () => {
            n = s;
            seenSizes.add(s);
            B.sfx?.[s >= 32 ? "win" : "pop"]();
            paint();
          }, { pressed: n === s }),
        ),
      );

      curveRow.replaceChildren(
        ...curves.map((c) =>
          btn(E, c.id, () => {
            if (enabled.has(c.id) && enabled.size > 1) enabled.delete(c.id);
            else enabled.add(c.id);
            B.sfx?.pop();
            paint();
          }, { pressed: enabled.has(c.id) }),
        ),
      );

      const solved = seenSizes.size >= 2 && n >= 32;
      readout.textContent = `At n=${n}: O(log n)=${Math.log2(n)} · O(n log n)=${n * Math.log2(n)} · O(n²)=${n * n} · O(2ⁿ)=${fmtOps(Math.pow(2, n))}`;
      readout.classList.toggle("matched", solved);

      feedback.textContent = solved
        ? `★ Complexity race clear! At n=${n}, O(n log n) stays at ${n * Math.log2(n)} ops while O(2ⁿ) explodes past ${fmtOps(Math.pow(2, n))}!`
        : "Double input size n up to 32 or 64 (and toggle curves) to watch exponential O(2ⁿ) blast off the chart!";
    }

    stage.append(
      E("h2", { text: "Double input size n and compare how fast operations grow!" }),
      sizeRow,
      raceSvg,
      curveRow,
      readout,
    );
    solution("As n doubles from 4 → 64:\n• O(1) stays 1; O(log₂ n) climbs 2 → 6.\n• O(n) & O(n log n) scale practically (64 & 384).\n• O(n²) hits 4,096; O(2ⁿ) explodes to 1.84 × 10¹⁹ (longer than the age of the universe at 10⁹ ops/sec)!");
    paint();
  });

  // =========================================================================
  // 13. Hash table collisions: chaining vs probing (backend, ug)
  // =========================================================================
  add("backend", "Hash table collisions: chaining vs probing", "ug", ({ B, E, stage, solution, feedback }) => {
    const M = 7;
    const keysToOffer = [10, 17, 24, 3, 14, 21];
    let mode = "Separate Chaining";
    let inserted = [];
    let lastProbes = 0;
    let maxProbes = 0;
    let totalCollisions = 0;

    const hashSvg = algoSvg("Mod-7 hash table buckets", "0 0 540 165", "min(25dvh, 160px)");
    const modeRow = E("div", { class: "algo-controls algo-toolbar" });
    const keyRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function buildTable() {
      totalCollisions = 0;
      maxProbes = 0;
      if (mode === "Separate Chaining") {
        const buckets = Array.from({ length: M }, () => []);
        for (const k of inserted) {
          const b = k % M;
          if (buckets[b].length > 0) totalCollisions++;
          buckets[b].push(k);
          lastProbes = buckets[b].length;
          maxProbes = Math.max(maxProbes, lastProbes);
        }
        return { buckets, slots: null };
      } else {
        const slots = Array(M).fill(null);
        const probeCounts = Array(M).fill(0);
        for (const k of inserted) {
          let b = k % M;
          let p = 1;
          while (slots[b] !== null && p <= M) {
            totalCollisions++;
            b = (b + 1) % M;
            p++;
          }
          if (p <= M) {
            slots[b] = k;
            probeCounts[b] = p;
            lastProbes = p;
            maxProbes = Math.max(maxProbes, p);
          }
        }
        return { buckets: null, slots, probeCounts };
      }
    }

    function insertKey(k) {
      if (inserted.includes(k)) {
        B.sfx?.boing();
        paint(`Key ${k} is already in the table!`);
        return;
      }
      inserted.push(k);
      const prevColl = totalCollisions;
      buildTable();
      if (inserted.length >= 4 && totalCollisions > 0) B.sfx?.win();
      else if (totalCollisions > prevColl) B.sfx?.boing();
      else B.sfx?.pop();
      paint();
    }

    function paint(msg = "") {
      const { buckets, slots, probeCounts } = buildTable();
      hashSvg.replaceChildren();
      const bw = 68, gap = 7, ox = (540 - (M * bw + (M - 1) * gap)) / 2;

      for (let i = 0; i < M; i++) {
        const x = ox + i * (bw + gap);
        shape(hashSvg, "rect", {
          x, y: 10, width: bw, height: 28, rx: 8,
          fill: C.surfaceLow, stroke: C.line, "stroke-width": 1.5,
        });
        shape(hashSvg, "text", {
          x: x + bw / 2, y: 29, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: C.muted,
        }, `[${i}]`);

        if (buckets) {
          const list = buckets[i];
          list.forEach((k, depth) => {
            const y = 46 + depth * 28;
            shape(hashSvg, "line", { x1: x + bw / 2, y1: y - 8, x2: x + bw / 2, y2: y, stroke: C.accent, "stroke-width": 2 });
            shape(hashSvg, "rect", {
              x: x + 4, y, width: bw - 8, height: 23, rx: 6,
              fill: depth === 0 ? C.skySoft : C.amberSoft,
              stroke: depth === 0 ? C.sky : C.amber, "stroke-width": 1.8,
            });
            shape(hashSvg, "text", {
              x: x + bw / 2, y: y + 16, "text-anchor": "middle", "font-size": 12.5, "font-weight": "bold", fill: C.ink,
            }, String(k));
          });
        } else {
          const val = slots[i];
          const p = probeCounts[i];
          const clustered = val !== null && p > 1;
          shape(hashSvg, "rect", {
            x: x + 2, y: 48, width: bw - 4, height: 54, rx: 10,
            fill: val === null ? C.surfaceLowest : clustered ? C.warnSoft : C.skySoft,
            stroke: val === null ? C.line : clustered ? C.coral : C.sky,
            "stroke-width": val === null ? 1.5 : 2.5,
          });
          if (val !== null) {
            shape(hashSvg, "text", {
              x: x + bw / 2, y: 74, "text-anchor": "middle", "font-size": 15, "font-weight": "bold", fill: C.ink,
            }, String(val));
            shape(hashSvg, "text", {
              x: x + bw / 2, y: 92, "text-anchor": "middle", "font-size": 10, "font-weight": "bold",
              fill: clustered ? C.coral : C.muted,
            }, `h=${val % M}${p > 1 ? ` (+${p - 1})` : ""}`);
          } else {
            shape(hashSvg, "text", {
              x: x + bw / 2, y: 79, "text-anchor": "middle", "font-size": 12, fill: C.muted,
            }, "empty");
          }
        }
      }

      modeRow.replaceChildren(
        ...["Separate Chaining", "Linear Probing"].map((m) =>
          btn(E, m, () => {
            mode = m;
            B.sfx?.pop();
            paint();
          }, { pressed: mode === m }),
        ),
        btn(E, "Clear", () => {
          inserted = [];
          lastProbes = 0;
          maxProbes = 0;
          totalCollisions = 0;
          B.sfx?.whoosh();
          paint();
        }),
      );

      keyRow.replaceChildren(
        ...keysToOffer.map((k) =>
          btn(E, `+ ${k}`, () => insertKey(k), { pressed: inserted.includes(k), disabled: inserted.includes(k) }),
        ),
      );

      const alpha = (inserted.length / M).toFixed(2);
      const solved = inserted.length >= 4 && totalCollisions > 0;
      readout.textContent = `h(k) = k mod 7 · α = ${inserted.length}/7 (${alpha}) · Collisions: ${totalCollisions} · Max probes: ${maxProbes}`;
      readout.classList.toggle("matched", solved);

      feedback.textContent = msg || (solved
        ? `★ Collisions & clustering observed! ${mode === "Linear Probing" ? "Notice how 10, 17, 24, 3 spill into a primary cluster [3..6]!" : "Notice how bucket [3] chains 10 → 17 → 24 → 3 cleanly!"}`
        : "Insert keys (10, 17, 24, 3 all hash to 3 mod 7!) and switch Chaining vs Linear Probing!");
    }

    stage.append(
      E("h2", { text: "Pack keys into h(k) = k mod 7 and watch collisions!" }),
      modeRow,
      hashSvg,
      keyRow,
      readout,
    );
    solution("Load factor α = n / M.\n• Separate Chaining stores colliding keys in per-bucket lists: expected O(1 + α) even past α = 1.\n• Linear Probing checks (h(k)+t) mod M: cache-friendly, but α → 1 causes long primary clusters.");
    paint();
  });

  // =========================================================================
  // 14. LZ77 sliding-window compression (algorithms, ms)
  // =========================================================================
  add("algorithms", "LZ77 sliding-window compression", "ms", ({ B, E, stage, solution, feedback, onCleanup }) => {
    const text = "ABABABCABAB";
    const W = 8;
    let pos = 0;
    let tokens = [];
    let decoded = "";
    let verified = false;
    let timer = null;

    onCleanup(() => {
      if (timer) { clearInterval(timer); timer = null; }
    });

    const tapeSvg = algoSvg("LZ77 sliding window tape", "0 0 510 120", "min(22dvh, 130px)");
    const tokBox = E("div", {
      class: "algo-tokens",
      style: "display:flex;justify-content:center;flex-wrap:wrap;gap:6px",
    });
    const actRow = E("div", { class: "algo-controls algo-actions" });
    const readout = E("output", { class: "algo-meter algo-readout" });

    function nextTokenAt(p) {
      const winStart = Math.max(0, p - W);
      let bestLen = 0, bestDist = 0;
      for (let d = 1; d <= p - winStart; d++) {
        let len = 0;
        // Leave at least 1 character for the explicit 'next' symbol when possible
        while (p + len < text.length - 1 && text[p - d + len] === text[p + len]) {
          len++;
        }
        if (len > bestLen) {
          bestLen = len;
          bestDist = d;
        }
      }
      if (bestLen < 2) {
        return { dist: 0, len: 0, next: text[p], advance: 1 };
      }
      const nextCh = text[p + bestLen] || "";
      return { dist: bestDist, len: bestLen, next: nextCh, advance: bestLen + (nextCh ? 1 : 0) };
    }

    function stepEncode() {
      if (pos >= text.length) {
        if (timer) { clearInterval(timer); timer = null; }
        return;
      }
      const tok = nextTokenAt(pos);
      tokens.push({ ...tok, pos });
      pos += tok.advance;
      verified = false;
      decoded = "";
      if (pos >= text.length) {
        if (timer) { clearInterval(timer); timer = null; }
        B.sfx?.win();
      } else {
        B.sfx?.[tok.len > 0 ? "whoosh" : "pop"]();
      }
      paint();
    }

    function decodeVerify() {
      let out = "";
      for (const t of tokens) {
        for (let k = 0; k < t.len; k++) {
          out += out[out.length - t.dist];
        }
        if (t.next) out += t.next;
      }
      decoded = out;
      verified = pos >= text.length && decoded === text;
      B.sfx?.[verified ? "win" : "pop"]();
      paint(pos < text.length
        ? `Decoded partial "${decoded}" (${decoded.length}/${text.length} chars) — finish encoding to verify the full string!`
        : "");
    }

    function reset() {
      if (timer) { clearInterval(timer); timer = null; }
      pos = 0;
      tokens = [];
      decoded = "";
      verified = false;
    }

    function paint(msg = "") {
      tapeSvg.replaceChildren();
      const cw = 40, gap = 5, ox = (510 - (text.length * cw + (text.length - 1) * gap)) / 2;
      const winStart = Math.max(0, pos - W);
      const preview = pos < text.length ? nextTokenAt(pos) : null;

      // Search window bracket
      if (pos > 0) {
        const wx1 = ox + winStart * (cw + gap) - 3;
        const wx2 = ox + (pos - 1) * (cw + gap) + cw + 3;
        shape(tapeSvg, "rect", {
          x: wx1, y: 26, width: wx2 - wx1, height: 50, rx: 10,
          fill: C.successSoft, stroke: C.success, "stroke-width": 1.8, "stroke-dasharray": "5 3", opacity: "0.45",
        });
        shape(tapeSvg, "text", {
          x: (wx1 + wx2) / 2, y: 18, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: C.success,
        }, "Search Window");
      }

      // Back-reference arc for previewed match
      if (preview && preview.len > 0) {
        const sx = ox + (pos - preview.dist) * (cw + gap) + cw / 2;
        const tx = ox + pos * (cw + gap) + cw / 2;
        shape(tapeSvg, "path", {
          d: `M ${sx} 78 Q ${(sx + tx) / 2} 114 ${tx} 78`,
          fill: "none", stroke: C.violet, "stroke-width": 2.5,
        });
        shape(tapeSvg, "text", {
          x: (sx + tx) / 2, y: 111, "text-anchor": "middle", "font-size": 10.5, "font-weight": "bold", fill: C.violet,
        }, `copy d=${preview.dist}, len=${preview.len}`);
      }

      for (let k = 0; k < text.length; k++) {
        const x = ox + k * (cw + gap);
        const isDone = k < pos;
        const isCur = k === pos;
        const isLook = preview && k >= pos && k < pos + preview.advance;
        let fill = C.surfaceLow, stroke = C.line;
        if (isCur) { fill = C.amberSoft; stroke = C.amber; }
        else if (isLook) { fill = C.violetSoft; stroke = C.violet; }
        else if (isDone) { fill = C.skySoft; stroke = C.sky; }

        const g = shape(tapeSvg, "g", { class: "algo-cell" });
        shape(g, "rect", {
          x: x - 2.5, y: 24, width: cw + 5, height: 54, fill: "transparent",
        });
        shape(g, "rect", {
          x, y: 32, width: cw, height: 38, rx: 8, fill, stroke, "stroke-width": isCur || isLook ? 2.5 : 1.5,
        });
        shape(g, "text", {
          x: x + cw / 2, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": "bold", fill: C.ink,
        }, text[k]);
        shape(g, "text", {
          x: x + cw / 2, y: 84, "text-anchor": "middle", "font-size": 9.5, fill: C.muted,
        }, String(k));
        tapTarget(g, `Index ${k} char ${text[k]}`, () => {
          B.sfx?.pop();
          const role = k < pos ? (k >= winStart ? "in search window" : "already encoded") : k === pos ? "active cursor" : "in lookahead";
          feedback.textContent = `Index ${k} ('${text[k]}'): ${role}. ${preview && k === pos ? `Next token: (${preview.dist}, ${preview.len}, '${preview.next}').` : ""}`;
        });
      }

      tokBox.replaceChildren(
        ...(tokens.length
          ? tokens.map((t) =>
            E("span", {
              class: "algo-token",
              style: `padding:4px 9px;border-radius:10px;border:1.5px solid ${t.len > 0 ? C.violet : C.sky};background:${t.len > 0 ? C.violetSoft : C.skySoft};font-weight:700;font-size:13px;color:${C.ink}`,
              text: `(${t.dist}, ${t.len}, '${t.next}')`,
            }),
          )
          : [E("span", { style: `font-size:13px;color:${C.muted}`, text: "Tokens will appear here as you encode…" })]),
      );

      actRow.replaceChildren(
        btn(E, "Step Encode", stepEncode, { primary: pos < text.length, disabled: pos >= text.length }),
        btn(E, timer ? "Pause" : "Auto Encode", () => {
          if (timer) { clearInterval(timer); timer = null; paint(); }
          else if (pos < text.length) { timer = setInterval(stepEncode, 420); paint(); }
        }, { pressed: !!timer, disabled: pos >= text.length }),
        btn(E, "Decode Verify", decodeVerify, { primary: pos >= text.length && !verified, disabled: !tokens.length }),
        btn(E, "Reset", () => { reset(); B.sfx?.whoosh(); paint(); }),
      );

      readout.textContent = verified
        ? `★ Verified "${decoded}"! Raw: ${text.length} chars → ${tokens.length} LZ77 tokens`
        : `Cursor: ${pos}/${text.length} · Tokens: ${tokens.length} (${text.length} raw bytes)`;
      readout.classList.toggle("matched", verified);

      feedback.textContent = msg || (verified
        ? `★ Verified! LZ77 compressed "${text}" (11 bytes) into ${tokens.length} back-reference tokens and decoded it losslessly.`
        : pos >= text.length
          ? `Encoding complete (${tokens.length} tokens)! Tap Decode Verify to confirm lossless reconstruction.`
          : "Step Encode to slide the search window and emit (distance, length, next) tokens!");
    }

    stage.append(
      E("h2", { text: `Compress "${text}" by pointing back into the sliding window!` }),
      tapeSvg,
      tokBox,
      actRow,
      readout,
    );
    solution("LZ77 replaces repeated substrings with (distance, length, next) back-references into the recent search window.\nFor \"ABABABCABAB\": (0,0,'A'), (0,0,'B'), (2,4,'C'), (5,3,'B') — just 4 tokens reconstruct all 11 characters losslessly (used in gzip/PNG/ZIP)!");
    paint();
  });
})();
