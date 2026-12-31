/* Unit 2 (Ages 7–12): Data, Sorting & Wheel Motion (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.RoboticsKit;
  const A = window.StemEngines?.algo;
  const { clamp, fmt, normAngle, playWin, wrapCtx, moveHandle, setReadout, ctrlRow, callout } = K;

  // 2.1: Variables & State Boxes
  function mountVariablesStateBoxes(ctx) {
    const svg = ctx.svg("Variables and memory state boxes", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 4;
    let delta = 2;
    let score = 0;
    let pc = 0;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-sky-soft)",
      stroke: "var(--rob-sky)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 90;
    const barX1 = 310;
    const xFromDelta = (d) => barX0 + ((d + 5) / 10) * (barX1 - barX0);
    const deltaFromX = (px) => clamp(Math.round(((px - barX0) / (barX1 - barX0)) * 10) - 5, -5, 5);

    const hDelta = ctx.handle(handleLayer, xFromDelta(delta), 344, {
      color: "var(--rob-sky)",
      r: 13,
      hitR: 24,
      label: `${delta >= 0 ? "+" : ""}${delta}`,
      pulse: true,
      attrs: { "aria-label": "Drag delta value" },
      onDrag: (px) => {
        const next = deltaFromX(px);
        if (next !== delta) {
          delta = next;
          ctx.sfx.pop();
          render();
        }
      },
    });

    const lines = [
      "1:  x = x + Δ",
      "2:  score = score + x",
      "3:  if (score >= 20) win()",
    ];

    function stepCode() {
      if (pc === 0) x = clamp(x + delta, -20, 40);
      else if (pc === 1) score = clamp(score + x, -50, 99);
      else if (score >= 20) playWin(ctx);
      pc = (pc + 1) % 3;
      ctx.sfx.pop();
      render();
    }

    function render() {
      moveHandle(hDelta, xFromDelta(delta), 344, null, `${delta >= 0 ? "+" : ""}${delta}`);
      layer.replaceChildren();

      // Left: code lines
      ctx.shape(layer, "rect", { x: 34, y: 28, width: 312, height: 270, rx: 16, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 52, y: 56, "font-size": 13, "font-weight": 800, fill: "var(--rob-muted)", text: "PROGRAM TRACE (tap Step)" });

      lines.forEach((ln, idx) => {
        const active = pc === idx;
        ctx.shape(layer, "rect", {
          x: 48,
          y: 74 + idx * 66,
          width: 284,
          height: 52,
          rx: 12,
          fill: active ? "var(--rob-amber-soft)" : "var(--rob-panel)",
          stroke: active ? "var(--rob-amber)" : "var(--rob-line)",
          "stroke-width": active ? 2.8 : 1.4,
        });
        ctx.shape(layer, "text", {
          x: 64,
          y: 105 + idx * 66,
          "font-size": 14,
          "font-weight": 800,
          fill: active ? "var(--rob-amber-ink)" : "var(--rob-ink)",
          text: `${active ? "▶ " : "  "}${ln}`,
        });
      });

      // Right: 3 Memory Boxes
      const boxes = [
        { name: "x", val: x, bg: "var(--rob-accent-soft)", stroke: "var(--rob-accent)", ink: "var(--rob-accent-ink)" },
        { name: "Δ (drag below)", val: delta, bg: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", ink: "var(--rob-sky-ink)" },
        { name: "score", val: score, bg: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", ink: "var(--rob-violet-ink)" },
      ];
      boxes.forEach((bx, idx) => {
        const y = 28 + idx * 108;
        ctx.shape(layer, "rect", { x: 374, y, width: 232, height: 92, rx: 16, fill: bx.bg, stroke: bx.stroke, "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: 490, y: y + 28, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: bx.ink, text: `Variable: ${bx.name}` });
        ctx.shape(layer, "text", { x: 490, y: y + 68, "text-anchor": "middle", "font-size": 30, "font-weight": 900, fill: bx.ink, text: String(bx.val) });
      });

      // Slider rail for delta
      ctx.shape(layer, "line", { x1: barX0, y1: 344, x2: barX1, y2: 344, stroke: "var(--rob-line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 52, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rob-ink)", text: "Δ" });

      setReadout(ctx, [
        ["Next Line", lines[pc]],
        ["x / Δ / score", `${x} / ${delta} / ${score}`],
        ["Goal (≥20)", score >= 20 ? "Unlocked! 🏆" : `${20 - score} to go`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("⏭ Step Line", stepCode, { primary: true }),
      ctx.btn("↺ Reset Memory", () => {
        x = 4;
        delta = 2;
        score = 0;
        pc = 0;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 2.2: Binary & ASCII Bit Grid
  function mountBinaryAsciiBits(ctx) {
    const svg = ctx.svg("Binary 8-bit switches and ASCII decoder", "0 0 640 400");
    ctx.stage.append(svg);

    let bits = [0, 1, 0, 0, 0, 0, 0, 1]; // 'A' = 65

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-panel)",
      stroke: "var(--rob-amber)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});

    function value() {
      return bits.reduce((acc, b, idx) => acc + b * (1 << (7 - idx)), 0);
    }

    function asciiDisplay(v) {
      if (v >= 33 && v <= 126) return `'${String.fromCharCode(v)}'`;
      if (v === 32) return "' ' (Space)";
      return "Control";
    }

    function render() {
      layer.replaceChildren();
      const dec = value();
      const hex = "0x" + dec.toString(16).toUpperCase().padStart(2, "0");

      bits.forEach((b, i) => {
        const w = 1 << (7 - i);
        const x = 36 + i * 72;
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          bits[i] = bits[i] ? 0 : 1;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "rect", {
          x,
          y: 44,
          width: 64,
          height: 126,
          rx: 14,
          fill: b ? "var(--rob-amber-soft)" : "var(--rob-card)",
          stroke: b ? "var(--rob-amber)" : "var(--rob-line)",
          "stroke-width": b ? 3 : 2,
        });
        ctx.shape(g, "text", { x: x + 32, y: 74, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rob-muted)", text: String(w) });
        ctx.shape(g, "circle", { cx: x + 32, cy: 112, r: 17, fill: b ? "#f59e0b" : "var(--rob-line)" });
        ctx.shape(g, "text", { x: x + 32, y: 118, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: b ? "#0f172a" : "var(--rob-ink)", text: String(b) });
        ctx.shape(g, "text", { x: x + 32, y: 156, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--rob-ink)", text: b ? `+${w}` : "0" });
      });

      // Output cards
      const cards = [
        { label: "Decimal", val: String(dec), bg: "var(--rob-accent-soft)", stroke: "var(--rob-accent)", ink: "var(--rob-accent-ink)" },
        { label: "Hexadecimal", val: hex, bg: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", ink: "var(--rob-sky-ink)" },
        { label: "ASCII Char", val: asciiDisplay(dec), bg: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", ink: "var(--rob-violet-ink)" },
      ];
      cards.forEach((cd, idx) => {
        const cx = 36 + idx * 194;
        ctx.shape(layer, "rect", { x: cx, y: 205, width: 180, height: 118, rx: 16, fill: cd.bg, stroke: cd.stroke, "stroke-width": 2.2 });
        ctx.shape(layer, "text", { x: cx + 90, y: 242, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: cd.ink, text: cd.label });
        ctx.shape(layer, "text", { x: cx + 90, y: 294, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: cd.ink, text: cd.val });
      });

      callout(ctx, layer, 320, 356, `Tap any bit switch above · Binary = ${bits.join("")}`, { fontSize: 12.5 });

      setReadout(ctx, [
        ["8-Bit Pattern", bits.join("")],
        ["Decimal / Hex", `${dec} / ${hex}`],
        ["ASCII Decode", asciiDisplay(dec)],
      ]);
    }

    function setByte(n) {
      const v = clamp(Math.trunc(n), 0, 255);
      bits = Array.from({ length: 8 }, (_, i) => (v >> (7 - i)) & 1);
      ctx.sfx.pop();
      render();
    }

    ctx.controls.append(
      ctx.btn("'A' (65)", () => setByte(65)),
      ctx.btn("'Z' (90)", () => setByte(90)),
      ctx.btn("+1 Count", () => setByte((value() + 1) % 256), { primary: true }),
      ctx.btn("Zero (0)", () => setByte(0)),
    );
    render();
  }

  // 2.3: Recursion Fractal Tree
  function mountRecursionFractalTree(ctx) {
    const svg = ctx.svg("Recursive binary fractal tree", "0 0 640 400");
    ctx.stage.append(svg);

    let depth = 5;
    let spread = 0.48; // rad
    let ratio = 0.72;
    const rootPt = { x: 320, y: 360 };
    const trunkLen = 96;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-green-soft)",
      stroke: "var(--rob-green)",
      "stroke-width": 2,
    });
    const treeLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    function tipPoint() {
      const x1 = rootPt.x;
      const y1 = rootPt.y - trunkLen;
      return {
        x: x1 + Math.sin(spread) * trunkLen * ratio,
        y: y1 - Math.cos(spread) * trunkLen * ratio,
      };
    }

    const initTip = tipPoint();
    const angleHandle = ctx.handle(handleLayer, initTip.x, initTip.y, {
      color: "var(--rob-amber)",
      r: 13,
      hitR: 25,
      label: "🌿",
      pulse: true,
      attrs: { "aria-label": "Drag branch angle and scale" },
      onDrag: (px, py) => {
        const dx = px - rootPt.x;
        const dy = rootPt.y - trunkLen - py;
        spread = clamp(Math.atan2(Math.abs(dx), Math.max(12, dy)), 0.12, 1.15);
        ratio = clamp(Math.hypot(dx, dy) / trunkLen, 0.48, 0.82);
        render();
      },
    });

    function render() {
      const tip = tipPoint();
      moveHandle(angleHandle, tip.x, tip.y);
      treeLayer.replaceChildren();

      let calls = 0;
      function branch(x, y, len, ang, d) {
        calls++;
        const nx = clamp(x + Math.sin(ang) * len, 22, 618);
        const ny = clamp(y - Math.cos(ang) * len, 22, 378);
        const isLeaf = d <= 1;
        ctx.shape(treeLayer, "line", {
          x1: fmt(x, 1),
          y1: fmt(y, 1),
          x2: fmt(nx, 1),
          y2: fmt(ny, 1),
          stroke: isLeaf ? "var(--rob-green)" : "var(--rob-amber-ink)",
          "stroke-width": Math.max(1.6, d * 1.6),
          "stroke-linecap": "round",
        });
        if (d > 1) {
          branch(nx, ny, len * ratio, ang - spread, d - 1);
          branch(nx, ny, len * ratio, ang + spread, d - 1);
        }
      }

      branch(rootPt.x, rootPt.y, trunkLen, 0, depth);
      callout(ctx, treeLayer, 126, 38, `Depth=${depth} · Calls=${calls}`, { fontSize: 12 });

      setReadout(ctx, [
        ["Recursion Depth", String(depth)],
        ["Function Calls", `${calls} (= 2^${depth}−1)`],
        ["Branch Angle", `${Math.round((spread * 180) / Math.PI)}°`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["2", "Depth 2"],
          ["4", "Depth 4"],
          ["5", "Depth 5"],
          ["7", "Depth 7"],
        ],
        "5",
        (v) => {
          depth = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 2.4: Stack vs Queue Conveyor
  function mountStackQueueConveyor(ctx) {
    const svg = ctx.svg("Stack LIFO vs Queue FIFO crate conveyor", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "stack"; // "stack" | "queue"
    let items = ["🍎", "🚀", "🌟"];
    const pool = ["🎁", "🤖", "💎", "🏀", "🎵", "🍎", "🚀", "🌟"];
    let nextIdx = 0;
    let lastOut = "—";

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-violet-soft)",
      stroke: "var(--rob-violet)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});

    function pushItem() {
      if (items.length >= 6) {
        ctx.status("Full! Pop/Dequeue an item before pushing more.", "warn");
        return;
      }
      items.push(pool[nextIdx % pool.length]);
      nextIdx++;
      ctx.sfx.pop();
      render();
    }

    function popItem() {
      if (!items.length) {
        ctx.status("Empty! Push/Enqueue a crate first.", "warn");
        return;
      }
      lastOut = mode === "stack" ? items.pop() : items.shift();
      ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 40, mode === "stack" ? "STACK (LIFO: Last In, First Out)" : "QUEUE (FIFO: First In, First Out)", {
        bg: "var(--rob-card)",
        stroke: "var(--rob-violet)",
      });

      if (mode === "stack") {
        ctx.shape(layer, "path", {
          d: "M 230 96 L 230 342 L 410 342 L 410 96",
          fill: "none",
          stroke: "var(--rob-ink)",
          "stroke-width": 4,
          "stroke-linecap": "round",
        });
        items.forEach((it, idx) => {
          const y = 294 - idx * 38;
          const isTop = idx === items.length - 1;
          ctx.shape(layer, "rect", {
            x: 246,
            y,
            width: 148,
            height: 34,
            rx: 10,
            fill: isTop ? "var(--rob-amber-soft)" : "var(--rob-card)",
            stroke: isTop ? "var(--rob-amber)" : "var(--rob-line)",
            "stroke-width": isTop ? 2.6 : 1.8,
          });
          ctx.shape(layer, "text", { x: 320, y: y + 23, "text-anchor": "middle", "font-size": 19, text: `${it}  #${idx + 1}` });
        });
        callout(ctx, layer, 505, 130, `Last Out: ${lastOut}`, { fontSize: 12.5 });
      } else {
        ctx.shape(layer, "rect", { x: 64, y: 156, width: 512, height: 84, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line-strong)", "stroke-width": 2.5 });
        items.forEach((it, idx) => {
          const x = 84 + idx * 78;
          const isFront = idx === 0;
          ctx.shape(layer, "rect", {
            x,
            y: 168,
            width: 68,
            height: 60,
            rx: 12,
            fill: isFront ? "var(--rob-green-soft)" : "var(--rob-panel)",
            stroke: isFront ? "var(--rob-green)" : "var(--rob-line)",
            "stroke-width": isFront ? 2.8 : 1.8,
          });
          ctx.shape(layer, "text", { x: x + 34, y: 207, "text-anchor": "middle", "font-size": 24, text: it });
        });
        callout(ctx, layer, 120, 278, "◀ Dequeue Front", { fontSize: 11.5 });
        callout(ctx, layer, 515, 278, "Enqueue Back ◀", { fontSize: 11.5 });
        callout(ctx, layer, 320, 328, `Last Dequeued: ${lastOut}`, { fontSize: 12.5 });
      }

      setReadout(ctx, [
        ["Structure", mode === "stack" ? "Stack (LIFO)" : "Queue (FIFO)"],
        ["Size", `${items.length} / 6`],
        ["Next Out", items.length ? (mode === "stack" ? items.at(-1) : items[0]) : "Empty"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["stack", "📚 Stack (LIFO)"],
          ["queue", "🚂 Queue (FIFO)"],
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("+ Push / Enqueue", pushItem, { primary: true }),
      ctx.btn("− Pop / Dequeue", popItem),
    ]);
    render();
  }

  // 2.5: Bubble & Insertion Sort Stepper (StemEngines.algo)
  function mountSortBubbleInsertion(ctx) {
    if (A && typeof A.create === "function") {
      A.create(ctx, {
        algo: "sort:bubble",
        array: [7, 2, 8, 4, 1, 6, 3, 5],
        algorithms: [
          ["sort:bubble", "Bubble Sort"],
          ["sort:insertion", "Insertion Sort"],
        ],
        speedMs: 360,
      });
      return;
    }
    const svg = ctx.svg("Sorting visualizer", "0 0 640 400");
    ctx.stage.append(svg);
  }

  // 2.6: Binary Search Halving
  function mountBinarySearchSplit(ctx) {
    const svg = ctx.svg("Binary search halving sorted array", "0 0 640 400");
    ctx.stage.append(svg);

    const arr = [3, 7, 11, 14, 19, 23, 28, 34, 41, 47, 52, 60];
    let targetIdx = 7; // value 34
    let lo = 0;
    let hi = arr.length - 1;
    let steps = 0;
    let foundIdx = -1;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-card-alt)",
      stroke: "var(--rob-accent)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});

    function stepSearch() {
      if (foundIdx >= 0 || lo > hi) return;
      const mid = Math.floor((lo + hi) / 2);
      steps++;
      const target = arr[targetIdx];
      if (arr[mid] === target) {
        foundIdx = mid;
        playWin(ctx);
        ctx.status(`Found ${target} at index ${mid} in ${steps} steps!`, "good");
      } else if (arr[mid] < target) {
        lo = mid + 1;
        ctx.sfx.pop();
      } else {
        hi = mid - 1;
        ctx.sfx.pop();
      }
      render();
    }

    function resetRange() {
      lo = 0;
      hi = arr.length - 1;
      steps = 0;
      foundIdx = -1;
      render();
    }

    function render() {
      layer.replaceChildren();
      const mid = Math.floor((lo + hi) / 2);
      const target = arr[targetIdx];
      callout(ctx, layer, 320, 44, `Target = ${target} (Tap any box below to change target!)`, {
        bg: "var(--rob-amber-soft)",
        stroke: "var(--rob-amber)",
        color: "var(--rob-amber-ink)",
      });

      arr.forEach((v, i) => {
        const x = 32 + i * 48;
        const inRange = i >= lo && i <= hi;
        const isMid = i === mid && foundIdx < 0 && lo <= hi;
        const isFound = i === foundIdx;
        const isTarget = i === targetIdx;
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          targetIdx = i;
          resetRange();
          ctx.sfx.pop();
        });
        ctx.shape(g, "rect", {
          x,
          y: 145,
          width: 44,
          height: 68,
          rx: 10,
          fill: isFound ? "var(--rob-green-soft)" : isMid ? "var(--rob-amber-soft)" : inRange ? "var(--rob-card)" : "var(--rob-panel)",
          stroke: isFound ? "var(--rob-green)" : isMid ? "var(--rob-amber)" : isTarget ? "var(--rob-sky)" : "var(--rob-line)",
          "stroke-width": isFound || isMid || isTarget ? 3 : 1.5,
          opacity: inRange || isFound ? 1 : 0.42,
        });
        ctx.shape(g, "text", { x: x + 22, y: 185, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--rob-ink)", text: String(v) });
        ctx.shape(g, "text", { x: x + 22, y: 232, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--rob-muted)", text: String(i) });
      });

      if (lo <= hi) {
        callout(ctx, layer, 32 + lo * 48 + 22, 114, "LO", { fontSize: 11, padX: 6, padY: 2 });
        callout(ctx, layer, 32 + mid * 48 + 22, 266, `MID=${arr[mid]}`, { bg: "var(--rob-amber-soft)", stroke: "var(--rob-amber)", color: "var(--rob-amber-ink)", fontSize: 11 });
        callout(ctx, layer, 32 + hi * 48 + 22, 114, "HI", { fontSize: 11, padX: 6, padY: 2 });
      }

      setReadout(ctx, [
        ["Active Window", `[${lo} .. ${hi}] (${Math.max(0, hi - lo + 1)} left)`],
        ["Comparisons", `${steps} / max 4`],
        ["Target Value", String(target)],
      ]);
    }

    ctx.controls.append(
      ctx.btn("✂️ Halve (Step)", stepSearch, { primary: true }),
      ctx.btn("↺ Reset Window", resetRange),
    );
    render();
  }

  // 2.7 (Preserved): Line-Follower PID Wobble
  function mountLineFollower(ctx) {
    const svg = ctx.svg("Line following dual IR sensor robot mat", "0 0 640 400");
    ctx.stage.append(svg);

    function makeTrack(kind) {
      const pts = [];
      for (let i = 0; i < 64; i++) {
        const t = (i / 64) * Math.PI * 2;
        if (kind === "oval") pts.push({ x: 320 + Math.cos(t) * 215, y: 205 + Math.sin(t) * 125 });
        else if (kind === "clover") {
          const r = 135 + 45 * Math.cos(3 * t);
          pts.push({ x: 320 + Math.cos(t) * r * 1.35, y: 205 + Math.sin(t) * r * 0.95 });
        } else pts.push({ x: 320 + Math.sin(t) * 215, y: 205 + Math.sin(2 * t) * 110 });
      }
      return pts;
    }

    let trackKind = "oval";
    let trackPts = makeTrack("oval");
    let customStrokes = [];
    let bot = { x: 320, y: 80, theta: 0 };
    let vL = 1;
    let vR = 1;
    let sensorL = false;
    let sensorR = false;
    let paintMode = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#ffffff", stroke: "#0284c7", "stroke-width": 2.5 });
    const trackLayer = ctx.shape(svg, "g", {});
    const botLayer = ctx.shape(svg, "g", {});

    let painting = false;
    const paintTarget = ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, fill: "transparent" });
    ctx.drag(paintTarget, {
      onStart: (x, y) => {
        if (!paintMode) return;
        painting = true;
        customStrokes.push({ x, y });
        renderTrack();
      },
      onMove: (x, y) => {
        if (!paintMode || !painting) return;
        const last = customStrokes.at(-1);
        if (!last || Math.hypot(x - last.x, y - last.y) > 10) {
          customStrokes.push({ x: clamp(x, 30, 610), y: clamp(y, 30, 370) });
          renderTrack();
        }
      },
      onEnd: () => {
        painting = false;
      },
    });

    function onLine(px, py) {
      const pts = customStrokes.length > 8 ? customStrokes : trackPts;
      for (let i = 0; i < pts.length; i++) {
        if (Math.hypot(px - pts[i].x, py - pts[i].y) < 16) return true;
      }
      return false;
    }

    function renderTrack() {
      trackLayer.replaceChildren();
      if (customStrokes.length > 2) {
        const d = customStrokes.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" ");
        ctx.shape(trackLayer, "path", { d, fill: "none", stroke: "#0f172a", "stroke-width": 22, "stroke-linecap": "round", "stroke-linejoin": "round" });
      } else {
        const d = trackPts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" ") + " Z";
        ctx.shape(trackLayer, "path", { d, fill: "none", stroke: "#0f172a", "stroke-width": 22, "stroke-linejoin": "round" });
      }
    }

    function renderBot() {
      botLayer.replaceChildren();
      const cos = Math.cos(bot.theta);
      const sin = Math.sin(bot.theta);
      const sLx = bot.x + cos * 20 - sin * 14;
      const sLy = bot.y + sin * 20 + cos * 14;
      const sRx = bot.x + cos * 20 + sin * 14;
      const sRy = bot.y + sin * 20 - cos * 14;

      ctx.shape(botLayer, "circle", { cx: bot.x, cy: bot.y, r: 20, fill: "#38bdf8", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(botLayer, "circle", { cx: sLx, cy: sLy, r: 6, fill: sensorL ? "#ef4444" : "#22c55e", stroke: "#ffffff", "stroke-width": 1.5 });
      ctx.shape(botLayer, "circle", { cx: sRx, cy: sRy, r: 6, fill: sensorR ? "#ef4444" : "#22c55e", stroke: "#ffffff", "stroke-width": 1.5 });

      setReadout(ctx, [
        ["Left IR Sensor", sensorL ? "BLACK (Steer Left)" : "WHITE"],
        ["Right IR Sensor", sensorR ? "BLACK (Steer Right)" : "WHITE"],
        ["Wheel Speeds", `L ${vL.toFixed(1)} · R ${vR.toFixed(1)}`],
      ]);
    }

    const timer = setInterval(() => {
      const cos = Math.cos(bot.theta);
      const sin = Math.sin(bot.theta);
      const sLx = bot.x + cos * 20 - sin * 14;
      const sLy = bot.y + sin * 20 + cos * 14;
      const sRx = bot.x + cos * 20 + sin * 14;
      const sRy = bot.y + sin * 20 - cos * 14;
      sensorL = onLine(sLx, sLy);
      sensorR = onLine(sRx, sRy);

      if (sensorL && !sensorR) {
        vL = 0.25;
        vR = 1.25;
        bot.theta += 0.11;
      } else if (sensorR && !sensorL) {
        vL = 1.25;
        vR = 0.25;
        bot.theta -= 0.11;
      } else {
        vL = 1.0;
        vR = 1.0;
      }
      bot.x = clamp(bot.x + Math.cos(bot.theta) * 3.8, 28, 612);
      bot.y = clamp(bot.y + Math.sin(bot.theta) * 3.8, 28, 372);
      renderBot();
    }, 45);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["oval", "⭕ Oval Track"],
          ["clover", "🍀 Clover"],
          ["fig8", "∞ Figure-8"],
        ],
        trackKind,
        (v) => {
          trackKind = v;
          customStrokes = [];
          paintMode = false;
          trackPts = makeTrack(v);
          bot = { x: trackPts[0].x, y: trackPts[0].y, theta: Math.PI / 2 };
          renderTrack();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("✏️ Draw Custom Line", () => {
        paintMode = !paintMode;
        if (paintMode) {
          customStrokes = [];
          ctx.status("Drag on the white mat to paint a black track!");
        }
        ctx.sfx.pop();
        renderTrack();
      }),
      ctx.btn("↺ Bot on Track", () => {
        const pts = customStrokes.length > 2 ? customStrokes : trackPts;
        bot = { x: pts[0].x, y: pts[0].y, theta: 0 };
        ctx.sfx.pop();
      }),
    ]);
    renderTrack();
    renderBot();
  }

  // 2.8 (Preserved): Differential Drive & Wheel Arcs
  function mountDiffDrive(ctx) {
    const svg = ctx.svg("Differential drive ICC and odometry simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let vL = 40;
    let vR = 70;
    let slipOn = false;
    const L = 40;
    let truePose = { x: 320, y: 215, theta: -0.4 };
    let odomPose = { x: 320, y: 215, theta: -0.4 };
    let trailTrue = [];
    let trailOdom = [];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    const yFromSpeed = (v) => 200 - v * 1.3;
    const speedFromY = (y) => Math.round(clamp((200 - y) / 1.3, -100, 100));

    const handleL = ctx.handle(svg, 56, yFromSpeed(vL), {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag left wheel speed" },
      onDrag: (_x, y) => {
        vL = speedFromY(y);
        render();
      },
    });
    const handleR = ctx.handle(svg, 110, yFromSpeed(vR), {
      color: "#7c3aed",
      r: 13,
      hitR: 24,
      label: "R",
      attrs: { "aria-label": "Drag right wheel speed" },
      onDrag: (_x, y) => {
        vR = speedFromY(y);
        render();
      },
    });

    function render() {
      moveHandle(handleL, 56, yFromSpeed(vL));
      moveHandle(handleR, 110, yFromSpeed(vR));
      simLayer.replaceChildren();

      ctx.shape(simLayer, "line", { x1: 56, y1: 68, x2: 56, y2: 332, stroke: "var(--rob-line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(simLayer, "line", { x1: 110, y1: 68, x2: 110, y2: 332, stroke: "var(--rob-line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(simLayer, "text", { x: 56, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rob-ink)", text: `vL:${vL}` });
      ctx.shape(simLayer, "text", { x: 110, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rob-ink)", text: `vR:${vR}` });

      if (trailTrue.length > 1) {
        ctx.shape(simLayer, "path", {
          d: trailTrue.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
          fill: "none",
          stroke: "var(--rob-green)",
          "stroke-width": 3,
        });
      }
      if (slipOn && trailOdom.length > 1) {
        ctx.shape(simLayer, "path", {
          d: trailOdom.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
          fill: "none",
          stroke: "var(--rob-coral)",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 4",
        });
      }

      const diff = vR - vL;
      const sum = vR + vL;
      const R = Math.abs(diff) > 1 ? (L / 2) * (sum / diff) : Infinity;
      if (Number.isFinite(R) && Math.abs(R) < 420) {
        const iccX = truePose.x - Math.sin(truePose.theta) * R;
        const iccY = truePose.y + Math.cos(truePose.theta) * R;
        if (iccX > 140 && iccX < 620 && iccY > 20 && iccY < 380) {
          ctx.shape(simLayer, "line", { x1: truePose.x, y1: truePose.y, x2: iccX, y2: iccY, stroke: "var(--rob-amber)", "stroke-width": 2, "stroke-dasharray": "4 3" });
          ctx.shape(simLayer, "circle", { cx: iccX, cy: iccY, r: 6, fill: "var(--rob-amber)" });
          ctx.shape(simLayer, "text", { x: iccX + 10, y: iccY + 4, "font-size": 12, "font-weight": 800, fill: "var(--rob-amber-ink)", text: "ICC" });
        }
      }

      if (slipOn) {
        ctx.shape(simLayer, "circle", { cx: odomPose.x, cy: odomPose.y, r: 14, fill: "none", stroke: "var(--rob-coral)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      }
      ctx.shape(simLayer, "circle", { cx: truePose.x, cy: truePose.y, r: 16, fill: "#4f46e5", stroke: "#ffffff", "stroke-width": 3 });
      ctx.shape(simLayer, "line", {
        x1: truePose.x,
        y1: truePose.y,
        x2: truePose.x + Math.cos(truePose.theta) * 20,
        y2: truePose.y + Math.sin(truePose.theta) * 20,
        stroke: "#fde047",
        "stroke-width": 3.5,
      });

      const omega = (vR - vL) / L;
      setReadout(ctx, [
        ["Wheel Speeds", `vL=${vL}, vR=${vR}`],
        ["Turn Radius R", Number.isFinite(R) ? `${R.toFixed(1)} px` : "∞ (Straight)"],
        ["Angular Rate ω", `${omega.toFixed(2)} rad/s`],
        ["Wheel Slip", slipOn ? "Active (Drift!)" : "Ideal Grip"],
      ]);
    }

    const timer = setInterval(() => {
      const dt = 0.05;
      const vOdom = (vL + vR) * 0.5;
      const wOdom = (vR - vL) / L;
      odomPose.theta += wOdom * dt * 1.4;
      odomPose.x = clamp(odomPose.x + Math.cos(odomPose.theta) * vOdom * dt, 155, 610);
      odomPose.y = clamp(odomPose.y + Math.sin(odomPose.theta) * vOdom * dt, 30, 370);

      const slipFactorL = slipOn ? 0.84 : 1.0;
      const slipFactorR = slipOn ? 1.05 : 1.0;
      const vTrue = (vL * slipFactorL + vR * slipFactorR) * 0.5;
      const wTrue = (vR * slipFactorR - vL * slipFactorL) / L;
      truePose.theta += wTrue * dt * 1.4;
      truePose.x = clamp(truePose.x + Math.cos(truePose.theta) * vTrue * dt, 155, 610);
      truePose.y = clamp(truePose.y + Math.sin(truePose.theta) * vTrue * dt, 30, 370);

      trailTrue.push({ x: truePose.x, y: truePose.y });
      trailOdom.push({ x: odomPose.x, y: odomPose.y });
      if (trailTrue.length > 90) trailTrue.shift();
      if (trailOdom.length > 90) trailOdom.shift();
      render();
    }, 50);
    ctx.onCleanup(() => clearInterval(timer));

    ctrlRow(ctx, [
      ctx.btn("⚙️ Toggle Slip", () => {
        slipOn = !slipOn;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🔄 Spin Place", () => {
        vL = -50;
        vR = 50;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Reset Pose", () => {
        truePose = { x: 320, y: 215, theta: -0.4 };
        odomPose = { x: 320, y: 215, theta: -0.4 };
        trailTrue = [];
        trailOdom = [];
        vL = 40;
        vR = 70;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 2.9: 2-Link Arm Reach
  function mountArmReach2D(ctx) {
    const svg = ctx.svg("2-link arm reachable donut explorer", "0 0 640 400");
    ctx.stage.append(svg);

    const base = { x: 320, y: 205 };
    let L1 = 96;
    let L2 = 64;
    let th1 = -0.6;
    let th2 = 0.85;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    function joints() {
      const j1 = { x: base.x + L1 * Math.cos(th1), y: base.y + L1 * Math.sin(th1) };
      const ee = { x: j1.x + L2 * Math.cos(th1 + th2), y: j1.y + L2 * Math.sin(th1 + th2) };
      return { j1, ee };
    }

    const p0 = joints();
    const hElbow = ctx.handle(handleLayer, p0.j1.x, p0.j1.y, {
      color: "var(--rob-sky)",
      r: 13,
      hitR: 24,
      label: "L₁",
      pulse: true,
      attrs: { "aria-label": "Drag elbow length and angle" },
      onDrag: (x, y) => {
        L1 = clamp(Math.hypot(x - base.x, y - base.y), 45, 118);
        th1 = Math.atan2(y - base.y, x - base.x);
        render();
      },
    });
    const hTip = ctx.handle(handleLayer, p0.ee.x, p0.ee.y, {
      color: "var(--rob-violet)",
      r: 13,
      hitR: 24,
      label: "L₂",
      attrs: { "aria-label": "Drag gripper length and angle" },
      onDrag: (x, y) => {
        const { j1 } = joints();
        L2 = clamp(Math.hypot(x - j1.x, y - j1.y), 30, 100);
        th2 = normAngle(Math.atan2(y - j1.y, x - j1.x) - th1);
        render();
      },
    });

    function render() {
      const { j1, ee } = joints();
      moveHandle(hElbow, j1.x, j1.y);
      moveHandle(hTip, ee.x, ee.y);
      layer.replaceChildren();

      const rMax = Math.min(180, L1 + L2);
      const rMin = Math.abs(L1 - L2);
      ctx.shape(layer, "circle", { cx: base.x, cy: base.y, r: rMax, fill: "var(--rob-card)", opacity: 0.72, stroke: "var(--rob-violet)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "circle", { cx: base.x, cy: base.y, r: rMin, fill: "var(--rob-coral-soft)", stroke: "var(--rob-coral)", "stroke-width": 2, "stroke-dasharray": "4 4" });

      ctx.shape(layer, "line", { x1: base.x, y1: base.y, x2: j1.x, y2: j1.y, stroke: "var(--rob-sky)", "stroke-width": 13, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: j1.x, y1: j1.y, x2: ee.x, y2: ee.y, stroke: "var(--rob-violet)", "stroke-width": 10, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: base.x, cy: base.y, r: 10, fill: "var(--rob-ink)" });

      const reach = Math.hypot(ee.x - base.x, ee.y - base.y);
      setReadout(ctx, [
        ["Link Lengths", `L₁=${Math.round(L1)} · L₂=${Math.round(L2)}`],
        ["Donut Ring", `${Math.round(rMin)} .. ${Math.round(L1 + L2)} px`],
        ["Current Reach", `${Math.round(reach)} px`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("Equal Links (Full Center!)", () => {
        L1 = 88;
        L2 = 88;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset Arm", () => {
        L1 = 96;
        L2 = 64;
        th1 = -0.6;
        th2 = 0.85;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  const chapters = [
    {
      id: "variables-state-boxes",
      tier: "7-12",
      icon: "📦",
      title: "Variables & State Boxes",
      prompt: "Drag Δ and tap Step Line to watch memory boxes update one line at a time!",
      speech: {
        en: "A variable is a labeled memory box! Each step reads and updates its stored number.",
        fr: "Une variable est une boîte mémoire! Chaque instruction lit et met à jour son nombre.",
        zh: "变量就像贴了标签的记忆盒子，每执行一行就会读取并更新里面的数字！",
        yue: "變數就好似貼咗標籤嘅記憶盒，每行一步就會更新入面嘅數字！",
      },
      biggerIdea: {
        summary: "Unlike math equations where x = x + 2 makes no sense, in programming '=' means assignment: compute the right side first, then store the new value into the box on the left!",
        formula: "x_new ← x_old + Δ   |   score_new ← score_old + x_new",
        note: "Try setting Δ negative to watch x shrink and eventually subtract from score.",
      },
      mount: mountVariablesStateBoxes,
    },
    {
      id: "binary-ascii-bits",
      tier: "7-12",
      icon: "💡",
      title: "Binary & ASCII Bit Grid",
      prompt: "Tap any of the 8 glowing bits to build decimal numbers and secret ASCII letters!",
      speech: {
        en: "Computers store every number and letter as switches of ones and zeros!",
        fr: "Les ordinateurs codent chaque nombre et chaque lettre avec des zéros et des uns!",
        zh: "电脑用八个开关的零和一组合出数字与ASCII字母！",
        yue: "電腦用八粒零同壹嘅開關組合出數字同埋ASCII字母！",
      },
      biggerIdea: {
        summary: "Each light switch doubles the value of the one to its right: 1, 2, 4, 8, 16, 32, 64, 128. Turning on 64 + 1 = 65 spells capital 'A' in ASCII!",
        formula: "N = Σ_{k=0}^{7} b_k · 2^k   (b_k ∈ {0, 1})",
        note: "Notice lowercase 'a' (97) is just uppercase 'A' (65) plus bit 32!",
      },
      mount: mountBinaryAsciiBits,
    },
    {
      id: "recursion-fractal-tree",
      tier: "7-12",
      icon: "🌳",
      title: "Recursion Fractal Tree",
      prompt: "Drag the leaf tip to change angle and scale, and step recursion depth!",
      speech: {
        en: "A recursive function draws one branch and calls itself twice for smaller twins!",
        fr: "Une fonction récursive dessine une branche puis s'appelle deux fois en plus petit!",
        zh: "递归函数画完一根树枝，就调用自己两次画出两根更小的分枝！",
        yue: "遞歸函數畫完一條樹枝，就呼叫自己兩次畫出兩條細啲嘅分枝！",
      },
      biggerIdea: {
        summary: "Recursion solves a big shape by breaking it into smaller copies of itself until reaching a tiny base case (depth = 1) where it stops.",
        formula: "Calls(d) = 1 + 2·Calls(d−1) = 2^d − 1",
        note: "Each extra level doubles the twigs—by depth 7 the tree already makes 127 calls!",
      },
      mount: mountRecursionFractalTree,
    },
    {
      id: "stack-queue-conveyor",
      tier: "7-12",
      icon: "📚",
      title: "Stack vs Queue Conveyor",
      prompt: "Push and pop crates on a LIFO Stack vs a FIFO Queue conveyor belt!",
      speech: {
        en: "A stack pops the newest plate on top, while a queue serves the oldest item in front!",
        fr: "La pile sort le dernier arrivé, tandis que la file sert le premier arrivé!",
        zh: "栈总是先取出最后放上去的箱子，队列则让最先排队的箱子先出发！",
        yue: "堆疊會先拎走最後放入去嗰箱，隊列就俾最先排隊嗰箱行先！",
      },
      biggerIdea: {
        summary: "Stacks (Last-In, First-Out) power Undo buttons and function calls. Queues (First-In, First-Out) keep print jobs, packets, and breadth-first search fair.",
        formula: "Stack: O(1) push/pop   |   Queue: O(1) enqueue/dequeue",
        note: "Watch how the highlighted 'Next Out' crate changes when you switch Stack ↔ Queue.",
      },
      mount: mountStackQueueConveyor,
    },
    {
      id: "sort-bubble-insertion",
      tier: "7-12",
      icon: "📶",
      title: "Bubble & Insertion Sort",
      prompt: "Step, play, or shuffle bars to compare Bubble Sort vs Insertion Sort!",
      speech: {
        en: "Bubble sort swaps neighbors; insertion sort slides each card into its sorted spot!",
        fr: "Le tri à bulles échange les voisins; le tri par insertion glisse chaque carte à sa place!",
        zh: "冒泡排序交换相邻元素，插入排序把每个数插进前面排好的队伍！",
        yue: "冒泡排序交換相鄰元素，插入排序將每個數插返入前面排好嘅位置！",
      },
      biggerIdea: {
        summary: "Both algorithms take O(n²) comparisons in the worst case, yet Insertion Sort shines when data is already almost sorted because inner loops stop early.",
        formula: "Worst Case: ~n(n−1)/2 comparisons   |   Best (Insertion): O(n)",
        note: "Hit Shuffle to see how a new array order changes the number of steps.",
      },
      mount: mountSortBubbleInsertion,
    },
    {
      id: "binary-search-split",
      tier: "7-12",
      icon: "🔍",
      title: "Binary Search Halving",
      prompt: "Tap any sorted tile to pick a target and watch binary search cut the list in half!",
      speech: {
        en: "Check the middle number and throw away half the list every single step!",
        fr: "Regarde le milieu et élimine la moitié de la liste à chaque étape!",
        zh: "每次只看正中间的数字，就能一口气扔掉一半候选范围！",
        yue: "每次只係睇正中間嘅數字，就可以一刀切走一半唔使再搵嘅範圍！",
      },
      biggerIdea: {
        summary: "Because the array is sorted, comparing the middle value rules out half the remaining items immediately—searching 1,000,000 items takes at most 20 steps!",
        formula: "Max Steps = ⌈log₂(N + 1)⌉   (O(log N))",
        note: "Even for 12 numbers, binary search finishes in at most 4 comparisons.",
      },
      mount: mountBinarySearchSplit,
    },
    {
      id: "line-follower",
      tier: "7-12",
      icon: "➰",
      title: "Line-Follower PID Wobble",
      prompt: "Pick a track or paint your own black line for dual IR sensors to follow!",
      speech: {
        en: "Two floor sensors watch the black line and steer left and right wheels.",
        fr: "Deux capteurs suivent la ligne noire et dirigent les roues gauche et droite.",
        zh: "两个地面红外传感器沿着黑线左右转向。",
        yue: "兩個地面紅外感測器沿住黑線左右轉彎。",
      },
      biggerIdea: {
        summary: "Dual infrared reflectance sensors detect dark ink vs bright paper. When the left sensor sees black, slowing the left wheel steers the bot back onto the line.",
        formula: "e = IR_left − IR_right  ⇒  Δω = k · e",
        note: "Sharp corners require slower forward speed or wider sensor spacing.",
      },
      mount: mountLineFollower,
    },
    {
      id: "diff-drive",
      tier: "7-12",
      icon: "⚙️",
      title: "Differential Drive & Arcs",
      prompt: "Drag L and R wheel throttles to explore ICC turning radius and wheel slip!",
      speech: {
        en: "Different left and right wheel speeds steer the robot around a turning center.",
        fr: "Des vitesses différentes à gauche et à droite font tourner le robot.",
        zh: "左右轮速度差让机器人绕着瞬时中心转弯。",
        yue: "左右車轆唔同速度，令機械人圍住轉彎中心轉向。",
      },
      biggerIdea: {
        summary: "A differential-drive robot rotates around its Instantaneous Center of Curvature (ICC). Equal opposite speeds spin in place (R = 0).",
        formula: "R = (L/2) · (v_R + v_L) / (v_R − v_L)   |   ω = (v_R − v_L) / L",
        note: "Toggle Slip to see wheel-encoder odometry drift away from the true trajectory.",
      },
      mount: mountDiffDrive,
    },
    {
      id: "arm-reach-2d",
      tier: "7-12",
      icon: "🦾",
      title: "2-Link Arm Reach",
      prompt: "Drag the elbow and gripper handles to reshape the reachable donut workspace!",
      speech: {
        en: "Two hinged arm links reach a donut-shaped ring between their sum and difference!",
        fr: "Deux segments articulés atteignent un anneau compris entre leur somme et leur différence!",
        zh: "两节机械臂能到达的范围是一个由两臂长度之和与差决定的圆环！",
        yue: "兩節機械臂可以伸到嘅範圍係一個由長度相加同相減決定嘅冬甩圓環！",
      },
      biggerIdea: {
        summary: "Stretching both links straight out gives maximum reach L₁ + L₂. Folding the second link straight back leaves an unreachable inner hole of radius |L₁ − L₂|.",
        formula: "|L₁ − L₂| ≤ r ≤ L₁ + L₂",
        note: "Tap Equal Links so L₁ = L₂ and watch the unreachable center hole vanish completely!",
      },
      mount: mountArmReach2D,
    },
  ].map((c) => ({ ...c, mount: (ctx) => c.mount(wrapCtx(ctx)) }));

  S.registerUnit("robotics", "u2-cs-foundations-motion", chapters);
})();
