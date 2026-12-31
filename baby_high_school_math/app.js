/* High School Math · Graph Garden — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines?.common;
  const clamp = C ? C.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const safeDiv = C
    ? C.safeDiv
    : (n, d, fb = 0) => (!Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d);
  const fmt = C
    ? C.fmt
    : (v, d = 2) => {
        if (!Number.isFinite(v)) return "0";
        const n = Math.abs(v) < 1e-9 ? 0 : v;
        return n.toFixed(d);
      };

  function wrapCtx(ctx) {
    if (ctx.__hsmWrapped) return ctx;
    ctx.__hsmWrapped = true;
    const origShape = ctx.shape;
    const origHandle = ctx.handle;
    let activeDrag = null;

    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );

    if (typeof origHandle === "function") {
      ctx.handle = (svgParent, x, y, opts = {}) => {
        const idx = svgParent && svgParent.children ? svgParent.children.length : 0;
        const key = `${opts.label || ""}|${opts.attrs?.["aria-label"] || ""}|${idx}`;
        const g = origHandle(svgParent, x, y, opts);
        if (g) {
          g.__hsmKey = key;
          g.__hsmOnDrag = opts.onDrag || null;
          if (activeDrag && activeDrag.key === key && opts.onDrag) {
            activeDrag.onDrag = opts.onDrag;
            activeDrag.latestNode = g;
          }
        }
        return g;
      };

      const onCaptureDown = (e) => {
        const targetG = e.target && e.target.closest ? e.target.closest(".stem-handle") : null;
        if (!targetG || !targetG.__hsmKey || !targetG.__hsmOnDrag) return;
        activeDrag = {
          pointerId: e.pointerId,
          key: targetG.__hsmKey,
          onDrag: targetG.__hsmOnDrag,
          origNode: targetG,
          latestNode: targetG,
          svg: targetG.ownerSVGElement,
        };
      };

      const toSvgPt = (svgRoot, e) => {
        if (svgRoot && typeof svgRoot.getScreenCTM === "function") {
          const ctm = svgRoot.getScreenCTM();
          if (ctm) return new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
        }
        return { x: e.clientX, y: e.clientY };
      };

      const onWinMove = (e) => {
        if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
        if (activeDrag.origNode.isConnected) return;
        const pt = toSvgPt(activeDrag.svg, e);
        const h = activeDrag.onDrag;
        const fn = typeof h === "function" ? h : h?.onMove;
        fn?.(pt.x, pt.y, e);
      };

      const onWinUp = (e) => {
        if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
        if (!activeDrag.origNode.isConnected && activeDrag.onDrag && typeof activeDrag.onDrag !== "function") {
          const pt = toSvgPt(activeDrag.svg, e);
          activeDrag.onDrag.onEnd?.(pt.x, pt.y, e);
        }
        activeDrag = null;
      };

      ctx.stage.addEventListener("pointerdown", onCaptureDown, true);
      window.addEventListener("pointermove", onWinMove);
      window.addEventListener("pointerup", onWinUp);
      window.addEventListener("pointercancel", onWinUp);
      ctx.onCleanup(() => {
        activeDrag = null;
        ctx.stage.removeEventListener("pointerdown", onCaptureDown, true);
        window.removeEventListener("pointermove", onWinMove);
        window.removeEventListener("pointerup", onWinUp);
        window.removeEventListener("pointercancel", onWinUp);
      });
    }

    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x);
      c.setAttribute("cy", y);
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x);
      t.setAttribute("y", Number(y) + 5);
    }
  }

  function addReadout(ctx, rows) {
    if (C && typeof C.readout === "function") {
      C.readout(ctx, rows);
      return;
    }
    ctx.readout.replaceChildren(
      ...rows.map(([label, val, color]) => {
        const vNode = ctx.E("span", { class: "stem-readout-val", text: String(val) });
        if (color) vNode.style.color = color;
        return ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          vNode,
        ]);
      }),
    );
  }

  function ctrlRow(ctx, nodes) {
    for (const n of nodes) {
      if (n && n.tagName === "BUTTON") {
        n.style.flex = "1 1 auto";
        n.style.whiteSpace = "normal";
        n.style.lineHeight = "1.15";
      }
    }
    const row = ctx.E("div", { class: "hsm-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  window.HsmLab = {
    clamp,
    fmt,
    safeDiv,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
  };

  // --- Unit 1 (Synchronous Initial Chapters for 0-fetch instant boot) ---

  // 1. 3-6: Coordinate Garden (clickable 6x6 SVG coordinate map + directional hints)
  function mountCoordinateGarden(ctx) {
    const svg = ctx.svg("Coordinate garden 6 by 6 grid", "0 0 640 400");
    ctx.stage.append(svg);

    const gridOriginX = 114;
    const gridOriginY = 346;
    const cellSize = 54;

    let target = [2, 3];
    let found = false;
    let tries = 0;
    const stamped = new Map();

    const boardLayer = ctx.shape(svg, "g", {});
    const markerLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const legendLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function cellCenter(gx, gy) {
      return [gridOriginX + (gx + 0.5) * cellSize, gridOriginY - (gy + 0.5) * cellSize];
    }

    function dirHint(gx, gy) {
      const hints = [];
      if (gx < target[0]) hints.push("→ right");
      else if (gx > target[0]) hints.push("← left");
      if (gy < target[1]) hints.push("↑ up");
      else if (gy > target[1]) hints.push("↓ down");
      return hints.join(" & ");
    }

    function tapCell(gx, gy) {
      const key = `${gx},${gy}`;
      tries++;
      if (gx === target[0] && gy === target[1]) {
        found = true;
        stamped.set(key, "hit");
        ctx.sfx.win();
        ctx.status(`🌷 Bloom! You found (${gx}, ${gy}) in ${tries} ${tries === 1 ? "try" : "tries"}!`, "good");
      } else {
        stamped.set(key, "miss");
        ctx.sfx.boing();
        ctx.status(`Tapped (${gx}, ${gy}) — head ${dirHint(gx, gy)} toward (${target[0]}, ${target[1]})!`, "warn");
      }
      render();
    }

    function newPuzzle() {
      const prev = `${target[0]},${target[1]}`;
      let next = [Math.floor(Math.random() * 6), Math.floor(Math.random() * 6)];
      while (`${next[0]},${next[1]}` === prev) {
        next = [Math.floor(Math.random() * 6), Math.floor(Math.random() * 6)];
      }
      target = next;
      found = false;
      tries = 0;
      stamped.clear();
      ctx.sfx.pop();
      ctx.status(`Walk ${target[0]} across, then ${target[1]} up — tap that garden square!`);
      render();
    }

    function render() {
      boardLayer.replaceChildren();
      markerLayer.replaceChildren();
      legendLayer.replaceChildren();

      ctx.shape(boardLayer, "rect", {
        x: gridOriginX - 10,
        y: gridOriginY - 6 * cellSize - 10,
        width: 6 * cellSize + 20,
        height: 6 * cellSize + 20,
        rx: 18,
        fill: "var(--surface-lowest)",
        stroke: "var(--line-strong)",
        "stroke-width": 2,
      });

      for (let i = 0; i < 6; i++) {
        const [cx] = cellCenter(i, 0);
        const [, cy] = cellCenter(0, i);
        ctx.shape(
          legendLayer,
          "text",
          { x: cx, y: gridOriginY + 24, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--hsm-svg-sky)" },
          i,
        );
        ctx.shape(
          legendLayer,
          "text",
          { x: gridOriginX - 24, y: cy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--hsm-svg-green)" },
          i,
        );
      }
      ctx.shape(
        legendLayer,
        "text",
        { x: gridOriginX + 3 * cellSize, y: gridOriginY + 42, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--hsm-svg-sky)" },
        "Across (x) →",
      );
      ctx.shape(
        legendLayer,
        "text",
        {
          x: gridOriginX - 58,
          y: gridOriginY - 3 * cellSize,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--hsm-svg-green)",
          transform: `rotate(-90 ${gridOriginX - 58} ${gridOriginY - 3 * cellSize})`,
        },
        "Up (y) ↑",
      );

      for (let gy = 5; gy >= 0; gy--) {
        for (let gx = 0; gx < 6; gx++) {
          const x0 = gridOriginX + gx * cellSize;
          const y0 = gridOriginY - (gy + 1) * cellSize;
          const state = stamped.get(`${gx},${gy}`);
          const isHit = state === "hit";
          const isMiss = state === "miss";

          const cellG = ctx.shape(boardLayer, "g", {
            class: "hsm-svg-btn coord-cell",
            role: "button",
            tabindex: 0,
            "data-coord": `${gx},${gy}`,
            "aria-label": `${gx} across, ${gy} up`,
          });
          ctx.shape(cellG, "rect", { x: x0, y: y0, width: cellSize, height: cellSize, fill: "transparent" });
          ctx.shape(cellG, "rect", {
            x: x0 + 2,
            y: y0 + 2,
            width: cellSize - 4,
            height: cellSize - 4,
            rx: 10,
            fill: isHit ? "var(--hsm-svg-hit-bg)" : isMiss ? "var(--hsm-svg-miss-bg)" : "var(--surface-low)",
            stroke: isHit ? "var(--hsm-svg-green-strong)" : isMiss ? "var(--hsm-svg-amber)" : "var(--line)",
            "stroke-width": isHit || isMiss ? 2.5 : 1.5,
          });
          ctx.shape(
            cellG,
            "text",
            {
              x: x0 + cellSize / 2,
              y: y0 + cellSize / 2 + (isHit ? 8 : 5),
              "text-anchor": "middle",
              "font-size": isHit ? 24 : isMiss ? 12.5 : 16,
              "font-weight": 800,
              fill: isHit ? "var(--hsm-svg-hit-ink)" : isMiss ? "var(--hsm-svg-miss-ink)" : "var(--ink)",
              "pointer-events": "none",
            },
            isHit ? "🌷" : isMiss ? `(${gx},${gy})` : "·",
          );
          cellG.addEventListener("click", () => tapCell(gx, gy));
          cellG.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              tapCell(gx, gy);
            }
          });
        }
      }

      ctx.shape(markerLayer, "rect", {
        x: 468,
        y: 86,
        width: 144,
        height: 186,
        rx: 18,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(markerLayer, "text", { x: 540, y: 118, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, "Target Address");
      ctx.shape(markerLayer, "text", { x: 540, y: 162, "text-anchor": "middle", "font-size": 30, "font-weight": 900, fill: "var(--hsm-svg-green)" }, `(${target[0]}, ${target[1]})`);
      ctx.shape(markerLayer, "text", { x: 540, y: 196, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--hsm-svg-sky)" }, `${target[0]} across (x)`);
      ctx.shape(markerLayer, "text", { x: 540, y: 218, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--hsm-svg-green)" }, `${target[1]} up (y)`);
      ctx.shape(markerLayer, "text", { x: 540, y: 252, "text-anchor": "middle", "font-size": 22, fill: "var(--ink)" }, found ? "🌷✨" : "🌱");

      addReadout(ctx, [
        ["Target Address", `(${target[0]}, ${target[1]})`],
        ["Across (x)", `${target[0]} steps right`, "var(--hsm-svg-sky)"],
        ["Up (y)", `${target[1]} steps up`, "var(--hsm-svg-green)"],
        ["Taps Tried", String(tries)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌷 New address", newPuzzle, { className: "hsm-btn-mint" }),
      ctx.btn("↺ Clear stamps", () => {
        stamped.clear();
        found = false;
        tries = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    ctx.status(`Walk ${target[0]} across, then ${target[1]} up — tap that garden square!`);
    render();
  }

  // 2. 3-6: Chance Token Bag & Fair Spinner (clickable SVG bag/spinner + live probability bars)
  function mountChanceTokens(ctx) {
    const svg = ctx.svg("Chance token bag and spinner fairness with live red and blue bars", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "bag"; // bag | spinner
    let redCount = 6;
    const total = 10;
    let draws = 0;
    let redHits = 0;
    let lastDraw = null;
    let spinDeg = 0;

    const bagLayer = ctx.shape(svg, "g", {});
    const barsLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function drawToken() {
      const hit = Math.random() < redCount / total;
      draws++;
      if (hit) redHits++;
      lastDraw = hit ? "red" : "blue";
      spinDeg = (spinDeg + 180 + Math.round(Math.random() * 240)) % 3600;
      if (hit) ctx.sfx.chime();
      else ctx.sfx.pop();
      ctx.status(
        mode === "spinner"
          ? hit
            ? "🎡 Spinner landed on 🔴 Red!"
            : "🎡 Spinner landed on 🔵 Blue!"
          : hit
            ? "🔴 Drew a red token and put it back!"
            : "🔵 Drew a blue token and put it back!",
        hit ? "good" : "",
      );
      render();
    }

    function render() {
      bagLayer.replaceChildren();
      barsLayer.replaceChildren();

      if (mode === "bag") {
        const bagGroup = ctx.shape(bagLayer, "g", {
          class: "hsm-svg-btn chance-bag",
          role: "button",
          tabindex: 0,
          "aria-label": "Tap bag to draw a token",
        });
        ctx.shape(bagGroup, "path", {
          d: "M 92 78 L 248 78 L 222 114 L 118 114 Z",
          fill: "var(--hsm-amber)",
          stroke: "var(--hsm-svg-amber)",
          "stroke-width": 2.5,
        });
        ctx.shape(bagGroup, "rect", {
          x: 56,
          y: 110,
          width: 228,
          height: 220,
          rx: 38,
          fill: "var(--surface-lowest)",
          stroke: "var(--hsm-svg-amber)",
          "stroke-width": 3,
        });
        ctx.shape(
          bagGroup,
          "text",
          { x: 170, y: 140, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
          "Tap Bag or Token!",
        );

        for (let i = 0; i < total; i++) {
          const isRed = i < redCount;
          const col = i % 5;
          const row = Math.floor(i / 5);
          const tx = 96 + col * 37;
          const ty = 204 + row * 54;
          const tokG = ctx.shape(bagGroup, "g", {
            class: "hsm-svg-btn chance-token",
            role: "button",
            tabindex: 0,
            "aria-label": `Draw ${isRed ? "red" : "blue"} token ${i + 1}`,
          });
          ctx.shape(tokG, "circle", {
            cx: tx,
            cy: ty,
            r: 16,
            fill: isRed ? "#b91c1c" : "#1d4ed8",
            stroke: "#ffffff",
            "stroke-width": 2.5,
          });
          ctx.shape(
            tokG,
            "text",
            { x: tx, y: ty + 4.5, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff", "pointer-events": "none" },
            isRed ? "R" : "B",
          );
          tokG.addEventListener("click", (e) => {
            e.stopPropagation();
            drawToken();
          });
          tokG.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              drawToken();
            }
          });
        }

        bagGroup.addEventListener("click", drawToken);
        bagGroup.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            drawToken();
          }
        });
      } else {
        const cx = 170;
        const cy = 204;
        const R = 108;
        const spinG = ctx.shape(bagLayer, "g", {
          class: "hsm-svg-btn chance-bag",
          role: "button",
          tabindex: 0,
          "aria-label": "Tap spinner wheel to spin",
        });
        ctx.shape(spinG, "circle", { cx, cy, r: R + 8, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2.2 });
        for (let i = 0; i < total; i++) {
          const a0 = (i / total) * Math.PI * 2 - Math.PI * 0.5;
          const a1 = ((i + 1) / total) * Math.PI * 2 - Math.PI * 0.5;
          const x0 = cx + R * Math.cos(a0);
          const y0 = cy + R * Math.sin(a0);
          const x1 = cx + R * Math.cos(a1);
          const y1 = cy + R * Math.sin(a1);
          const isRed = i < redCount;
          ctx.shape(spinG, "path", {
            d: `M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`,
            fill: isRed ? "#b91c1c" : "#1d4ed8",
            stroke: "#ffffff",
            "stroke-width": 2,
          });
        }
        const ptrRad = lastDraw === "red"
          ? ((Math.min(redCount, 1) * 0.5) / total) * Math.PI * 2 - Math.PI * 0.5
          : lastDraw === "blue"
            ? (((Math.max(redCount, 0) + 0.5) % total) / total) * Math.PI * 2 - Math.PI * 0.5
            : -Math.PI * 0.5;
        ctx.shape(spinG, "line", {
          x1: cx,
          y1: cy,
          x2: cx + (R - 18) * Math.cos(ptrRad),
          y2: cy + (R - 18) * Math.sin(ptrRad),
          stroke: "#ffffff",
          "stroke-width": 6,
          "stroke-linecap": "round",
        });
        ctx.shape(spinG, "circle", { cx, cy, r: 14, fill: "var(--ink)", stroke: "#ffffff", "stroke-width": 3 });
        ctx.shape(spinG, "text", { x: cx, y: 74, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, redCount === 5 ? "Fair 50/50 Spinner!" : "Tap Wheel to Spin!");
        spinG.addEventListener("click", drawToken);
        spinG.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            drawToken();
          }
        });
      }

      ctx.shape(bagLayer, "rect", {
        x: 78,
        y: 340,
        width: 184,
        height: 32,
        rx: 16,
        fill: lastDraw === "red" ? "var(--hsm-svg-red-bg)" : lastDraw === "blue" ? "var(--hsm-svg-blue-bg)" : "var(--surface-low)",
        stroke: lastDraw === "red" ? "#ef4444" : lastDraw === "blue" ? "#3b82f6" : "var(--line)",
        "stroke-width": 2,
      });
      ctx.shape(
        bagLayer,
        "text",
        {
          x: 170,
          y: 361,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: lastDraw === "red" ? "var(--hsm-svg-red-ink)" : lastDraw === "blue" ? "var(--hsm-svg-blue-ink)" : "var(--ink)",
        },
        lastDraw === "red"
          ? "Last Draw: 🔴 Red"
          : lastDraw === "blue"
            ? "Last Draw: 🔵 Blue"
            : mode === "spinner"
              ? "Tap wheel to spin!"
              : "Tap bag to draw!",
      );

      ctx.shape(barsLayer, "rect", {
        x: 322,
        y: 54,
        width: 282,
        height: 298,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(barsLayer, "text", { x: 463, y: 84, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Expected vs. Observed P(Red)");

      const theoPct = (redCount / total) * 100;
      const obsPct = draws ? (redHits / draws) * 100 : 0;
      const baseY = 300;
      const maxH = 180;

      for (const pct of [0, 50, 100]) {
        const yy = baseY - (pct / 100) * maxH;
        ctx.shape(barsLayer, "line", { x1: 368, y1: yy, x2: 584, y2: yy, stroke: "var(--line)", "stroke-dasharray": "4 4" });
        ctx.shape(barsLayer, "text", { x: 362, y: yy + 4, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "var(--ink)" }, `${pct}%`);
      }

      const theoH = (theoPct / 100) * maxH;
      const obsH = (obsPct / 100) * maxH;

      ctx.shape(barsLayer, "rect", { x: 396, y: baseY - theoH, width: 56, height: Math.max(4, theoH), rx: 10, fill: "#b91c1c" });
      ctx.shape(barsLayer, "text", { x: 424, y: baseY - theoH - 8, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `${Math.round(theoPct)}%`);
      ctx.shape(barsLayer, "text", { x: 424, y: baseY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "Expected");

      ctx.shape(barsLayer, "rect", { x: 496, y: baseY - obsH, width: 56, height: Math.max(4, obsH), rx: 10, fill: "var(--hsm-svg-green)" });
      ctx.shape(barsLayer, "text", { x: 524, y: baseY - obsH - 8, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, draws ? `${Math.round(obsPct)}%` : "—");
      ctx.shape(barsLayer, "text", { x: 524, y: baseY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `Observed (${draws})`);

      addReadout(ctx, [
        ["Bag Mix", `${redCount} Red · ${total - redCount} Blue`],
        ["Theoretical P(Red)", `${redCount}/${total} (${Math.round(theoPct)}%)`],
        ["Observed Draws", draws ? `${redHits}/${draws} (${Math.round(obsPct)}%)` : "0 draws yet"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "bag", label: "🎒 Token Bag" },
          { value: "spinner", label: "🎡 Spinner" },
        ],
        mode,
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Red", () => {
        if (redCount > 0) {
          redCount--;
          draws = redHits = 0;
          lastDraw = null;
          ctx.sfx.pop();
          render();
        }
      }, { className: "hsm-btn-sky" }),
      ctx.btn("+ Red", () => {
        if (redCount < 10) {
          redCount++;
          draws = redHits = 0;
          lastDraw = null;
          ctx.sfx.pop();
          render();
        }
      }, { className: "hsm-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎲 Go 1×", drawToken, { className: "hsm-btn-mint" }),
      ctx.btn("🎲 ×10", () => {
        for (let i = 0; i < 10; i++) {
          const hit = Math.random() < redCount / total;
          draws++;
          if (hit) redHits++;
          lastDraw = hit ? "red" : "blue";
        }
        ctx.sfx.chime();
        ctx.status(`Ran 10 trials — ${redHits}/${draws} red so far!`);
        render();
      }, { className: "hsm-btn-violet" }),
    ]);

    ctx.status("Tap the bag or spinner to draw and watch the bars race!");
    render();
  }

  // 3. 3-6: Pattern Bead Sliders
  function mountPatternSliders(ctx) {
    const svg = ctx.svg("Pattern bead slider bracelet builder", "0 0 640 400");
    ctx.stage.append(svg);

    const PALETTE = [
      { id: "berry", emoji: "🍓", color: "#ef4444", pitch: 330 },
      { id: "sun", emoji: "🍋", color: "#f59e0b", pitch: 392 },
      { id: "sky", emoji: "🫐", color: "#3b82f6", pitch: 440 },
    ];
    const RULES = {
      AB: [0, 1],
      AAB: [0, 0, 1],
      ABC: [0, 1, 2],
      ABBA: [0, 1, 1, 0],
    };

    let ruleKey = "AB";
    let sliderCount = 8;
    let guessIdx = null;
    let solved = false;

    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 96;
    const trackX1 = 544;
    const trackY = 296;
    const countToX = (n) => trackX0 + ((n - 5) / 5) * (trackX1 - trackX0);

    const lenHandle = ctx.handle(handleLayer, countToX(sliderCount), trackY, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: String(sliderCount),
      pulse: true,
      attrs: { "aria-label": "Slide bead count along pattern string" },
      onDrag: {
        onMove: (px) => {
          const n = clamp(Math.round(5 + ((px - trackX0) / (trackX1 - trackX0)) * 5), 5, 10);
          if (n !== sliderCount) {
            sliderCount = n;
            guessIdx = null;
            solved = false;
            ctx.sfx.tone(260 + n * 32, 0.06);
            render();
          }
        },
      },
    });

    function expectedBead(i) {
      const pat = RULES[ruleKey];
      return pat[i % pat.length];
    }

    function pickBead(idx) {
      guessIdx = idx;
      const target = expectedBead(sliderCount - 1);
      if (idx === target) {
        solved = true;
        ctx.sfx.win();
        ctx.status(`✨ Yes! ${PALETTE[idx].emoji} completes the ${ruleKey} necklace!`, "good");
      } else {
        solved = false;
        ctx.sfx.boing();
        ctx.status(`Not ${PALETTE[idx].emoji} — chant the ${ruleKey} rhythm and try another bead!`, "warn");
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const target = expectedBead(sliderCount - 1);

      ctx.shape(layer, "rect", {
        x: 34,
        y: 36,
        width: 572,
        height: 174,
        rx: 24,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(layer, "line", { x1: 66, y1: 122, x2: 574, y2: 122, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const spacing = 468 / Math.max(4, sliderCount - 1);
      for (let i = 0; i < sliderCount; i++) {
        const bx = 86 + i * spacing;
        const isLast = i === sliderCount - 1;
        const bIdx = isLast ? (solved ? target : guessIdx) : expectedBead(i);
        const bead = bIdx !== null ? PALETTE[bIdx] : null;
        ctx.shape(layer, "circle", {
          cx: bx,
          cy: 122,
          r: isLast ? 24 : 20,
          fill: bead ? bead.color : "var(--surface-low)",
          stroke: isLast ? (solved ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-amber)") : "#ffffff",
          "stroke-width": isLast ? 3.5 : 2.5,
          "stroke-dasharray": isLast && !solved ? "5 4" : null,
        });
        ctx.shape(
          layer,
          "text",
          { x: bx, y: 129, "text-anchor": "middle", "font-size": 20, fill: "var(--ink)" },
          bead ? bead.emoji : "?",
        );
        ctx.shape(
          layer,
          "text",
          { x: bx, y: 164, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" },
          String(i + 1),
        );
      }

      // 3 clickable bead choices
      ctx.shape(layer, "text", { x: 320, y: 238, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, "Tap the next bead that fits the '?' spot:");
      PALETTE.forEach((b, idx) => {
        const cx = 210 + idx * 110;
        const cy = 248;
        const btnG = ctx.shape(layer, "g", {
          class: "hsm-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Choose ${b.id} bead`,
        });
        ctx.shape(btnG, "rect", {
          x: cx - 36,
          y: cy - 4,
          width: 72,
          height: 46,
          rx: 14,
          fill: guessIdx === idx ? (solved ? "var(--hsm-svg-hit-bg)" : "var(--hsm-svg-miss-bg)") : "var(--surface-lowest)",
          stroke: b.color,
          "stroke-width": 2.4,
        });
        ctx.shape(btnG, "text", { x: cx, y: cy + 27, "text-anchor": "middle", "font-size": 24, fill: "var(--ink)", "pointer-events": "none" }, b.emoji);
        btnG.addEventListener("click", () => pickBead(idx));
        btnG.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pickBead(idx);
          }
        });
      });

      // Bottom length slider bar
      ctx.shape(layer, "rect", { x: 46, y: 318 - 44, width: 548, height: 68, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: countToX(sliderCount), y2: trackY, stroke: "var(--hsm-svg-amber)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `Necklace Length: ${sliderCount} beads`);

      moveHandle(lenHandle, countToX(sliderCount), trackY);
      const t = lenHandle.querySelector("text");
      if (t) t.textContent = String(sliderCount);

      addReadout(ctx, [
        ["Pattern Rule", ruleKey],
        ["Necklace Beads", String(sliderCount)],
        ["Missing Bead", solved ? PALETTE[target].emoji : "Tap a bead!"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "AB", label: "ABAB" },
          { value: "AAB", label: "AABAAB" },
          { value: "ABC", label: "ABCABC" },
          { value: "ABBA", label: "ABBA" },
        ],
        ruleKey,
        (v) => {
          ruleKey = v;
          guessIdx = null;
          solved = false;
          render();
        },
      ),
    ]);

    ctx.status("Slide the necklace length or tap a bead to complete the pattern!");
    render();
  }

  // 4. 3-6: Shape Mirror Symmetry
  function mountShapeMirrorSymmetry(ctx) {
    const svg = ctx.svg("Butterfly mirror symmetry garden board", "0 0 640 400");
    ctx.stage.append(svg);

    const cols = 8; // 4 left, 4 right
    const rows = 5;
    const cell = 54;
    const x0 = 104;
    const y0 = 64;
    let axis = "vertical"; // vertical | horizontal
    const leftPainted = new Set(["1,1", "2,1", "2,2", "3,2", "1,3"]);

    const boardLayer = ctx.shape(svg, "g", {});
    const mirrorLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function toggleCell(c, r) {
      let mc = c;
      let mr = r;
      if (axis === "vertical" && c >= cols / 2) mc = cols - 1 - c;
      if (axis === "horizontal" && r >= Math.floor(rows / 2)) mr = rows - 1 - r;
      const key = `${mc},${mr}`;
      if (leftPainted.has(key)) leftPainted.delete(key);
      else leftPainted.add(key);
      ctx.sfx.tone(260 + (mc + mr) * 40, 0.08);
      render();
    }

    function isPainted(c, r) {
      if (axis === "vertical") {
        const mc = c < cols / 2 ? c : cols - 1 - c;
        return leftPainted.has(`${mc},${r}`);
      }
      const mr = r <= Math.floor(rows / 2) ? r : rows - 1 - r;
      return leftPainted.has(`${c},${mr}`);
    }

    function render() {
      boardLayer.replaceChildren();
      mirrorLayer.replaceChildren();

      ctx.shape(boardLayer, "rect", {
        x: x0 - 12,
        y: y0 - 12,
        width: cols * cell + 24,
        height: rows * cell + 24,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--line-strong)",
        "stroke-width": 2,
      });

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = x0 + c * cell;
          const y = y0 + r * cell;
          const on = isPainted(c, r);
          const isSourceHalf = axis === "vertical" ? c < cols / 2 : r <= Math.floor(rows / 2);
          const g = ctx.shape(boardLayer, "g", {
            class: "hsm-svg-btn",
            role: "button",
            tabindex: 0,
            "aria-label": `Tile row ${r + 1} col ${c + 1}`,
          });
          ctx.shape(g, "rect", {
            x: x + 2,
            y: y + 2,
            width: cell - 4,
            height: cell - 4,
            rx: 10,
            fill: on ? (isSourceHalf ? "var(--hsm-svg-green)" : "var(--hsm-svg-violet)") : "var(--surface-low)",
            opacity: on ? 0.88 : 1,
            stroke: on ? "#ffffff" : "var(--line)",
            "stroke-width": 1.8,
          });
          if (on) {
            ctx.shape(g, "text", { x: x + cell / 2, y: y + cell / 2 + 6, "text-anchor": "middle", "font-size": 20, fill: "#ffffff", "pointer-events": "none" }, "🦋");
          }
          g.addEventListener("click", () => toggleCell(c, r));
          g.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleCell(c, r);
            }
          });
        }
      }

      if (axis === "vertical") {
        const mx = x0 + (cols / 2) * cell;
        ctx.shape(mirrorLayer, "line", { x1: mx, y1: y0 - 22, x2: mx, y2: y0 + rows * cell + 22, stroke: "var(--hsm-svg-amber)", "stroke-width": 4, "stroke-dasharray": "8 5" });
        ctx.shape(mirrorLayer, "text", { x: mx, y: y0 - 30, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--hsm-svg-amber)" }, "Mirror Line");
      } else {
        const my = y0 + (rows / 2) * cell;
        ctx.shape(mirrorLayer, "line", { x1: x0 - 22, y1: my, x2: x0 + cols * cell + 22, y2: my, stroke: "var(--hsm-svg-amber)", "stroke-width": 4, "stroke-dasharray": "8 5" });
        ctx.shape(mirrorLayer, "text", { x: x0 + cols * cell + 16, y: my - 8, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--hsm-svg-amber)" }, "Mirror Line");
      }

      let paintedTotal = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (isPainted(c, r)) paintedTotal++;

      ctx.status("Tap any tile — its mirror twin flips across the golden line!");
      addReadout(ctx, [
        ["Mirror Fold", axis === "vertical" ? "Left ↔ Right" : "Top ↕ Bottom"],
        ["Symmetric Tiles", String(paintedTotal)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "vertical", label: "↔ Left–Right" },
          { value: "horizontal", label: "↕ Top–Bottom" },
        ],
        axis,
        (v) => {
          axis = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🦋 Heart Preset", () => {
        leftPainted.clear();
        ["1,1", "2,0", "3,1", "3,2", "2,3", "3,3"].forEach((k) => leftPainted.add(k));
        ctx.sfx.chime();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("↺ Clear Board", () => {
        leftPainted.clear();
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 5. 3-6: Clock Hand Angles
  function mountClockAngles(ctx) {
    const svg = ctx.svg("Analog clock face with draggable angle hands", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 256;
    const cy = 200;
    const R = 148;
    let minuteIdx = 7;
    let hourBase = 0;

    const faceLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handLayer = ctx.shape(svg, "g", {});

    function minPos(m) {
      const ang = (m / 60) * Math.PI * 2 - Math.PI * 0.5;
      return [cx + (R - 44) * Math.cos(ang), cy + (R - 44) * Math.sin(ang)];
    }

    const mHandle = ctx.handle(handLayer, ...minPos(minuteIdx), {
      color: "#0284c7",
      r: 14,
      hitR: 24,
      label: "M",
      pulse: true,
      attrs: { "aria-label": "Drag minute hand around the clock" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(py - cy, px - cx) + Math.PI * 0.5;
          if (ang < 0) ang += Math.PI * 2;
          const m = Math.round((ang / (Math.PI * 2)) * 60) % 60;
          if (m !== minuteIdx) {
            minuteIdx = m;
            ctx.sfx.tone(240 + m * 6, 0.04);
            render();
          }
        },
      },
    });

    function render() {
      faceLayer.replaceChildren();

      ctx.shape(faceLayer, "circle", { cx, cy, r: R + 12, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 3 });
      for (let h = 1; h <= 12; h++) {
        const a = (h / 12) * Math.PI * 2 - Math.PI * 0.5;
        const tx = cx + (R - 18) * Math.cos(a);
        const ty = cy + (R - 18) * Math.sin(a) + 5;
        ctx.shape(faceLayer, "text", { x: tx, y: ty, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--ink)" }, h);
      }

      const deg = (minuteIdx * 6) % 360;
      const rad = (deg * Math.PI) / 180;
      const arcR = 84;
      const ax = cx + arcR * Math.sin(rad);
      const ay = cy - arcR * Math.cos(rad);
      if (deg > 0) {
        ctx.shape(faceLayer, "path", {
          d: `M ${cx} ${cy} L ${cx} ${cy - arcR} A ${arcR} ${arcR} 0 ${deg > 180 ? 1 : 0} 1 ${ax.toFixed(1)} ${ay.toFixed(1)} Z`,
          fill: deg === 90 ? "var(--hsm-svg-green)" : deg === 180 ? "var(--hsm-svg-violet)" : "var(--hsm-svg-amber)",
          "fill-opacity": 0.24,
        });
      }

      // Hour reference hand at 12 (or hourBase)
      const hAng = (hourBase / 12) * Math.PI * 2 - Math.PI * 0.5;
      ctx.shape(faceLayer, "line", { x1: cx, y1: cy, x2: cx + 76 * Math.cos(hAng), y2: cy + 76 * Math.sin(hAng), stroke: "var(--hsm-svg-amber)", "stroke-width": 7, "stroke-linecap": "round" });

      const [mx, my] = minPos(minuteIdx);
      ctx.shape(faceLayer, "line", { x1: cx, y1: cy, x2: mx, y2: my, stroke: "var(--hsm-svg-sky)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(faceLayer, "circle", { cx, cy, r: 8, fill: "var(--ink)" });

      // Side angle card
      ctx.shape(faceLayer, "rect", { x: 438, y: 108, width: 174, height: 184, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(faceLayer, "text", { x: 525, y: 142, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, "Turn Size");
      ctx.shape(faceLayer, "text", { x: 525, y: 194, "text-anchor": "middle", "font-size": 36, "font-weight": 900, fill: "var(--hsm-svg-sky)" }, `${deg}°`);
      const kind = deg === 0 ? "Full / Start" : deg === 90 ? "Quarter Turn!" : deg === 180 ? "Half Turn!" : deg === 270 ? "3/4 Turn!" : deg < 90 ? "Sharp Corner" : "Wide Turn";
      ctx.shape(faceLayer, "text", { x: 525, y: 234, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--hsm-svg-green)" }, kind);
      ctx.shape(faceLayer, "text", { x: 525, y: 264, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--ink)" }, `12:${String(minuteIdx).padStart(2, "0")}`);

      moveHandle(mHandle, mx, my);
      ctx.status(`Clock angle = ${deg}° (${kind})`);
      addReadout(ctx, [
        ["Clock Time", `12:${String(minuteIdx).padStart(2, "0")}`],
        ["Angle Turn", `${deg}°`, "var(--hsm-svg-sky)"],
        ["Turn Name", kind, "var(--hsm-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🕒 Quarter (90°)", () => { minuteIdx = 15; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("🕕 Half (180°)", () => { minuteIdx = 30; ctx.sfx.chime(); render(); }, { className: "hsm-btn-violet" }),
      ctx.btn("🕘 3/4 (270°)", () => { minuteIdx = 45; ctx.sfx.chime(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 6. 3-6: Growing Towers & Shadow Stretch
  function mountGrowingTowers(ctx) {
    const svg = ctx.svg("Growing cube towers casting proportional shadows", "0 0 640 400");
    ctx.stage.append(svg);

    let towers = 4;
    let stepAdd = 1;
    let sunAngle = 45; // shadow ratio = cot(sunAngle)

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sunXFromAng = (deg) => 120 + ((deg - 25) / 45) * 400;
    const sunHandle = ctx.handle(handleLayer, sunXFromAng(sunAngle), 62, {
      color: "#f59e0b",
      r: 15,
      hitR: 24,
      label: "☀",
      pulse: true,
      attrs: { "aria-label": "Drag sun to stretch tower shadows" },
      onDrag: {
        onMove: (px) => {
          const deg = clamp(Math.round(25 + ((px - 120) / 400) * 45), 25, 70);
          if (deg !== sunAngle) {
            sunAngle = deg;
            ctx.sfx.tone(240 + sunAngle * 4, 0.04);
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      const baseY = 316;
      const ratio = 1 / Math.tan((sunAngle * Math.PI) / 180);

      // Ground strip
      ctx.shape(sceneLayer, "rect", { x: 24, y: baseY, width: 592, height: 60, rx: 14, fill: "var(--hsm-mint)", opacity: 0.5 });

      const cubeSize = 26;
      for (let t = 1; t <= 5; t++) {
        const heightBlocks = t <= towers ? 1 + (t - 1) * stepAdd : 0;
        const tx = 64 + (t - 1) * 108;
        if (heightBlocks > 0) {
          const hPx = heightBlocks * cubeSize;
          const shLen = clamp(hPx * ratio, 12, 98);
          ctx.shape(sceneLayer, "polygon", {
            points: `${tx},${baseY} ${tx + 34},${baseY} ${tx + 34 + shLen},${baseY + 18} ${tx + shLen},${baseY + 18}`,
            fill: "var(--ink)",
            opacity: 0.16,
          });
          for (let b = 0; b < heightBlocks; b++) {
            const by = baseY - (b + 1) * cubeSize;
            ctx.shape(sceneLayer, "rect", {
              x: tx,
              y: by,
              width: 34,
              height: cubeSize - 2,
              rx: 6,
              fill: t % 2 === 1 ? "var(--hsm-svg-green)" : "var(--hsm-svg-sky)",
              stroke: "#ffffff",
              "stroke-width": 1.8,
            });
          }
          ctx.shape(sceneLayer, "text", { x: tx + 17, y: baseY - hPx - 8, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--ink)" }, heightBlocks);
        }
        ctx.shape(sceneLayer, "text", { x: tx + 17, y: baseY + 38, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `#${t}`);
      }

      moveHandle(sunHandle, sunXFromAng(sunAngle), 62);
      const lastHeight = 1 + (towers - 1) * stepAdd;
      ctx.status(`Rule: +${stepAdd} block each step · Sun ${sunAngle}° stretches shadow ${fmt(ratio, 2)}× height`);
      addReadout(ctx, [
        ["Growth Rule", `+${stepAdd} block / step`],
        ["Tower #" + towers + " Height", `${lastHeight} blocks`],
        ["Shadow Ratio", `${fmt(ratio, 2)}× height`, "var(--hsm-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "+1 Step" },
          { value: "2", label: "+2 Step" },
        ],
        String(stepAdd),
        (v) => {
          stepAdd = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Tower", () => { if (towers > 2) { towers--; ctx.sfx.pop(); render(); } }, { className: "hsm-btn-sky" }),
      ctx.btn("+ Tower", () => { if (towers < 5) { towers++; ctx.sfx.pop(); render(); } }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 7. 3-6: Balance Scales (Number Bond Equality)
  function mountBalanceScales(ctx) {
    const svg = ctx.svg("Friendly balance scale comparing left and right blocks", "0 0 640 400");
    ctx.stage.append(svg);

    let leftA = 3;
    let leftB = 4;
    let rightTotal = 5;

    const scaleLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rToY = (n) => 330 - (n / 12) * 240;
    const rightHandle = ctx.handle(handleLayer, 560, rToY(rightTotal), {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: String(rightTotal),
      pulse: true,
      attrs: { "aria-label": "Drag right pan weight to balance scale" },
      onDrag: {
        onMove: (_px, py) => {
          const n = clamp(Math.round(((330 - py) / 240) * 12), 1, 12);
          if (n !== rightTotal) {
            rightTotal = n;
            const diff = leftA + leftB - rightTotal;
            if (diff === 0) ctx.sfx.win();
            else ctx.sfx.tone(240 + n * 24, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      scaleLayer.replaceChildren();
      const leftSum = leftA + leftB;
      const diff = leftSum - rightTotal;
      const deg = clamp(diff * -4.5, -18, 18);
      const balanced = diff === 0;

      // Fulcrum
      ctx.shape(scaleLayer, "polygon", { points: "290,262 246,356 334,356", fill: "var(--hsm-svg-amber)" });
      ctx.shape(scaleLayer, "line", {
        x1: 120,
        y1: 248,
        x2: 460,
        y2: 248,
        stroke: balanced ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-coral)",
        "stroke-width": 10,
        "stroke-linecap": "round",
        transform: `rotate(${deg} 290 248)`,
      });

      const rad = (deg * Math.PI) / 180;
      const lx = 290 - 160 * Math.cos(rad);
      const ly = 248 - 160 * Math.sin(rad);
      const rx = 290 + 160 * Math.cos(rad);
      const ry = 248 + 160 * Math.sin(rad);

      // Left pan + blocks
      ctx.shape(scaleLayer, "rect", { x: lx - 66, y: ly - 16, width: 132, height: 14, rx: 7, fill: "var(--hsm-svg-sky)" });
      for (let i = 0; i < leftSum; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        ctx.shape(scaleLayer, "rect", {
          x: lx - 56 + col * 23,
          y: ly - 40 - row * 22,
          width: 20,
          height: 20,
          rx: 5,
          fill: i < leftA ? "var(--hsm-svg-green)" : "var(--hsm-svg-sky)",
          stroke: "#ffffff",
          "stroke-width": 1.4,
        });
      }
      ctx.shape(scaleLayer, "text", { x: lx, y: ly + 22, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ink)" }, `${leftA} + ${leftB} = ${leftSum}`);

      // Right pan + blocks
      ctx.shape(scaleLayer, "rect", { x: rx - 66, y: ry - 16, width: 132, height: 14, rx: 7, fill: "var(--hsm-svg-amber)" });
      for (let i = 0; i < rightTotal; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        ctx.shape(scaleLayer, "rect", {
          x: rx - 56 + col * 23,
          y: ry - 40 - row * 22,
          width: 20,
          height: 20,
          rx: 5,
          fill: "var(--hsm-svg-amber)",
          stroke: "#ffffff",
          "stroke-width": 1.4,
        });
      }
      ctx.shape(scaleLayer, "text", { x: rx, y: ry + 22, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--ink)" }, String(rightTotal));

      // Right track guide
      ctx.shape(scaleLayer, "line", { x1: 560, y1: 86, x2: 560, y2: 334, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(scaleLayer, "text", { x: 560, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "Weight");

      moveHandle(rightHandle, 560, rToY(rightTotal), balanced ? "#16a34a" : "#d97706");
      const t = rightHandle.querySelector("text");
      if (t) t.textContent = String(rightTotal);

      ctx.status(
        balanced
          ? `⚖️ Level! ${leftA} + ${leftB} = ${rightTotal}!`
          : diff > 0
            ? `Left is heavier (${leftSum} > ${rightTotal}) — slide Weight up!`
            : `Right is heavier (${leftSum} < ${rightTotal}) — slide Weight down!`,
        balanced ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Left Pan", `${leftA} + ${leftB} = ${leftSum}`, "var(--hsm-svg-green)"],
        ["Right Pan", String(rightTotal), "var(--hsm-svg-amber)"],
        ["Balance", balanced ? "Level ✓" : "Tilted", balanced ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 New Puzzle", () => {
        leftA = 1 + Math.floor(Math.random() * 5);
        leftB = 1 + Math.floor(Math.random() * 5);
        rightTotal = Math.max(1, leftA + leftB - 2);
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("⚖️ Snap Level", () => {
        rightTotal = leftA + leftB;
        ctx.sfx.win();
        render();
      }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 8. 3-6: Skip-Hop Number Line
  function mountSkipHopNumberLine(ctx) {
    const svg = ctx.svg("Frog skip-counting number line 0 to 24", "0 0 640 400");
    ctx.stage.append(svg);

    let step = 3;
    let hops = 4;

    const lineLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 44;
    const x1 = 596;
    const baseY = 276;
    const toX = (n) => x0 + (n / 24) * (x1 - x0);

    const hopsHandle = ctx.handle(handleLayer, toX(step * hops), baseY, {
      color: "#16a34a",
      r: 14,
      hitR: 24,
      label: "🐸",
      pulse: true,
      attrs: { "aria-label": "Drag frog along skip-hop number line" },
      onDrag: {
        onMove: (px) => {
          const val = clamp(((px - x0) / (x1 - x0)) * 24, 0, 24);
          const nextHops = clamp(Math.round(val / step), 1, Math.floor(24 / step));
          if (nextHops !== hops) {
            hops = nextHops;
            ctx.sfx.tone(240 + hops * step * 14, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      lineLayer.replaceChildren();
      ctx.shape(lineLayer, "rect", { x: 24, y: 44, width: 592, height: 300, rx: 22, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(lineLayer, "line", { x1: x0, y1: baseY, x2: x1, y2: baseY, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });

      for (let n = 0; n <= 24; n++) {
        const tx = toX(n);
        const major = n % step === 0;
        ctx.shape(lineLayer, "line", { x1: tx, y1: baseY - (major ? 12 : 6), x2: tx, y2: baseY + (major ? 12 : 6), stroke: major ? "var(--hsm-svg-green)" : "var(--line-strong)", "stroke-width": major ? 2.5 : 1.5 });
        if (n % 2 === 0 || major) {
          ctx.shape(lineLayer, "text", { x: tx, y: baseY + 32, "text-anchor": "middle", "font-size": major ? 12 : 10, "font-weight": major ? 900 : 600, fill: "var(--ink)" }, n);
        }
      }

      for (let i = 0; i < hops; i++) {
        const sx = toX(i * step);
        const ex = toX((i + 1) * step);
        const mx = (sx + ex) * 0.5;
        const arcH = 44 + step * 12;
        ctx.shape(lineLayer, "path", {
          d: `M ${sx.toFixed(1)} ${baseY} Q ${mx.toFixed(1)} ${(baseY - arcH).toFixed(1)} ${ex.toFixed(1)} ${baseY}`,
          fill: "none",
          stroke: i % 2 === 0 ? "var(--hsm-svg-green)" : "var(--hsm-svg-sky)",
          "stroke-width": 4,
        });
        ctx.shape(lineLayer, "text", { x: mx, y: baseY - arcH * 0.58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--hsm-svg-amber)" }, `+${step}`);
      }

      const endVal = step * hops;
      moveHandle(hopsHandle, toX(endVal), baseY);

      ctx.status(`${hops} hops of +${step} land on ${endVal}!`);
      addReadout(ctx, [
        ["Hop Size", `+${step}`, "var(--hsm-svg-amber)"],
        ["Hops Count", String(hops)],
        ["Landing Spot", `${hops} × ${step} = ${endVal}`, "var(--hsm-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "+2 Hops" },
          { value: "3", label: "+3 Hops" },
          { value: "4", label: "+4 Hops" },
          { value: "5", label: "+5 Hops" },
        ],
        String(step),
        (v) => {
          step = Number(v);
          hops = clamp(hops, 1, Math.floor(24 / step));
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  const initialChapters = [
    {
      id: "coordinates",
      tier: "3-6",
      icon: "🌷",
      title: "Coordinate Garden",
      prompt: "Walk across first, then up — tap any square to grow a flower!",
      speech: {
        en: "Walk across first, then climb up to find the flower's secret address!",
        fr: "Avance d'abord à droite, puis monte pour trouver l'adresse de la fleur !",
        zh: "先向右走，再向上走，找到花朵的坐标地址吧！",
        yue: "先向右行，再向上行，搵出花朵嘅座標地址啦！",
      },
      biggerIdea: {
        summary: "Every square in the garden has a two-number address (x, y). The first number tells how many steps across; the second tells how many steps up.",
        formula: "(x, y) = (across, up)",
        note: "Tap any square to stamp its coordinates and follow the arrow hints.",
      },
      mount: (ctx) => mountCoordinateGarden(wrapCtx(ctx)),
    },
    {
      id: "chance",
      tier: "3-6",
      icon: "🎲",
      title: "Chance Bag & Spinner",
      prompt: "Tap the drawstring bag, tokens, or fair spinner to watch expected and observed bars race!",
      speech: {
        en: "Pull a token from the bag or spin the wheel and watch chance come alive!",
        fr: "Tire un jeton du sac ou fais tourner la roue et observe les chances !",
        zh: "从袋子里摸出彩球或转动幸运转盘，观察概率条形图怎么变化！",
        yue: "喺袋入面抽一粒波或者轉動幸運轉盤，睇下機會率點樣變化！",
      },
      biggerIdea: {
        summary: "Each token or wedge has an equal share of the wheel. With replacement, a few draws can surprise you, while many draws settle close to the expected fraction.",
        formula: "P(Red) = Red Outcomes / Total Outcomes",
        note: "Switch between Token Bag and Spinner, and tap ×10 to see the Law of Large Numbers.",
      },
      mount: (ctx) => mountChanceTokens(wrapCtx(ctx)),
    },
    {
      id: "pattern-sliders",
      tier: "3-6",
      icon: "📿",
      title: "Pattern Bead Sliders",
      prompt: "Slide the necklace length and tap the bead that completes the repeating rhythm!",
      speech: {
        en: "Slide the string longer or shorter, then pick the bead that keeps the pattern going!",
        fr: "Fais glisser la longueur du collier puis choisis la perle qui poursuit le rythme !",
        zh: "滑动串珠长度，点选能延续规律的下一颗水果珠子！",
        yue: "拉動頸鏈長度，揀選可以延續規律嘅下一粒珠仔！",
      },
      biggerIdea: {
        summary: "Patterns repeat like musical beats. Knowing the core loop lets you predict bead number 10 or bead number 100 without counting one by one!",
        formula: "Bead(n) = Pattern[n mod L]",
        note: "Try ABAB, AAB, ABC, and ABBA rhythms at different necklace lengths.",
      },
      mount: (ctx) => mountPatternSliders(wrapCtx(ctx)),
    },
    {
      id: "shape-mirror-symmetry",
      tier: "3-6",
      icon: "🦋",
      title: "Shape Mirror Symmetry",
      prompt: "Tap any square on the board to paint a butterfly whose mirror twin blooms across the line!",
      speech: {
        en: "Paint on one side of the golden mirror line and watch the twin side match automatically!",
        fr: "Peins d'un côté du miroir doré et regarde l'autre moitié apparaître à l'identique !",
        zh: "在对称轴一侧点亮方格，看看另一侧的蝴蝶翅膀如何自动镜像对称！",
        yue: "喺對稱線一邊點亮方格，睇下另一邊嘅蝴蝶翼點樣自動鏡像對稱！",
      },
      biggerIdea: {
        summary: "A mirror flips left into right while keeping every distance to the fold line equal. Fold the paper along the golden line and both wings kiss!",
        formula: "(x, y) ↦ (−x, y) across vertical mirror",
        note: "Switch between Left–Right and Top–Bottom mirror folds.",
      },
      mount: (ctx) => mountShapeMirrorSymmetry(wrapCtx(ctx)),
    },
    {
      id: "clock-angles",
      tier: "3-6",
      icon: "🕒",
      title: "Clock Hand Angles",
      prompt: "Spin the minute hand around the clock to build quarter turns, half turns, and full turns!",
      speech: {
        en: "Drag the blue clock hand around the face to see quarter turns and half turns light up!",
        fr: "Fais tourner l'aiguille bleue autour du cadran pour découvrir les quarts et demi-tours !",
        zh: "拖动蓝色分针绕表盘转动，看看直角、平角和整圈是怎么转出来的！",
        yue: "拖動藍色分針圍住鐘面轉動，睇下直角、平角同成個圈係點轉出嚟！",
      },
      biggerIdea: {
        summary: "Angles measure how much a hand turns from 12 o'clock. A quarter around the clock makes a crisp 90° square corner, and halfway makes a straight 180° line.",
        formula: "θ = 6° × minutes   (15 min = 90°, 30 min = 180°)",
        note: "Each minute tick turns 6 degrees around the 360° circle.",
      },
      mount: (ctx) => mountClockAngles(wrapCtx(ctx)),
    },
    {
      id: "growing-towers",
      tier: "3-6",
      icon: "🗼",
      title: "Growing Towers & Shadows",
      prompt: "Grow staircase cube towers and drag the sun to stretch every shadow together!",
      speech: {
        en: "Add step blocks to grow taller towers, then drag the sun to watch every shadow stretch in proportion!",
        fr: "Empile des tours qui grandissent et déplace le soleil pour étirer toutes les ombres !",
        zh: "搭出一步步长高的方块塔，再拖动太阳看看影子如何按比例一起变长！",
        yue: "砌出一步步長高嘅方塊塔，再拖動太陽睇下影子點樣按比例一齊變長！",
      },
      biggerIdea: {
        summary: "Every tower adds the same step of cubes, and sunlight hits every tower at the exact same angle—so a tower twice as tall always casts a shadow twice as long.",
        formula: "Hₙ = 1 + (n − 1)d,   Shadow = H · cot(θ_sun)",
        note: "This shadow trick is how Eratosthenes and Thales measured pyramids and Earth!",
      },
      mount: (ctx) => mountGrowingTowers(wrapCtx(ctx)),
    },
    {
      id: "balance-scales",
      tier: "3-6",
      icon: "⚖️",
      title: "Friendly Balance Scales",
      prompt: "Slide the right-hand weight up and down until both pans sit flat and equal!",
      speech: {
        en: "Slide the golden weight until both sides of the balance beam hold the exact same amount!",
        fr: "Fais glisser le poids doré jusqu'à ce que les deux plateaux soient parfaitement à niveau !",
        zh: "上下滑动右边的砝码，让天平两边的方块数量完全相等、保持水平！",
        yue: "上下拉動右邊嘅砝碼，令天平兩邊嘅方塊數量完全相等、保持水平！",
      },
      biggerIdea: {
        summary: "An equals sign (=) works just like a seesaw balance: both sides stay flat only when their total counts match.",
        formula: "a + b = c   (level ⇔ left = right)",
        note: "Tap New Puzzle to test different number bonds up to 12.",
      },
      mount: (ctx) => mountBalanceScales(wrapCtx(ctx)),
    },
    {
      id: "skip-hop-number-line",
      tier: "3-6",
      icon: "🐸",
      title: "Skip-Hop Number Line",
      prompt: "Pick a hop size and drag the frog along the pond to count by 2s, 3s, 4s, or 5s!",
      speech: {
        en: "Choose how big each hop is and drag the frog across the number line to multiply by jumping!",
        fr: "Choisis la taille du saut et fais bondir la grenouille par pas égaux sur la droite graduée !",
        zh: "选好每次跳几格，拖动青蛙沿数轴做等步长跳跃，感受乘法的节奏！",
        yue: "揀好每次跳幾格，拖動青蛙沿住數軸等距離跳躍，感受乘法嘅節奏！",
      },
      biggerIdea: {
        summary: "Skip-counting makes equal rainbow arches down the number line. Four hops of +3 land at 12, which is the visual heartbeat of 4 × 3 = 12.",
        formula: "Position = hops × step",
        note: "Switch between +2, +3, +4, and +5 hops.",
      },
      mount: (ctx) => mountSkipHopNumberLine(wrapCtx(ctx)),
    },
  ];

  window.HsmUnit1Chapters = initialChapters;

  const units = [
    {
      id: "u1-early-patterns",
      level: "3-6",
      course: "Early Math & Spatial Play",
      title: "Unit 1 · Coordinates, Patterns & Shapes",
      shortTitle: "Unit 1 · Patterns",
      icon: "🌱",
      script: "units/u1-early-patterns.js",
      chapters: initialChapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-algebra-geometry-bridge",
      level: "7-12",
      course: "Middle School Functions & Geometry",
      title: "Unit 2 · Slopes, Parabolas & Pythagoras",
      shortTitle: "Unit 2 · Algebra Bridge",
      icon: "📈",
      script: "units/u2-algebra-geometry-bridge.js",
      chapters: [
        { id: "linear-graph", tier: "7-12", title: "Linear Rules y = mx + b", icon: "📈", prompt: "Drag b (start), m (slope), and x right on the 4-quadrant graph!", formula: "y = m·x + b" },
        { id: "function-transforms", tier: "7-12", title: "Function Transformations", icon: "✨", prompt: "Drag the vertex V and stretch knob a to morph the curve across the plane!", formula: "y = a·f(x − h) + k" },
        { id: "ellipse-two-pins", tier: "7-12", title: "Ellipse String, Whisper & Orbits", icon: "🛰️", prompt: "Pull the taut string around two pins, send a whisper across the dome, or watch a planet sweep equal areas!", formula: "|PF₁| + |PF₂| = 2a" },
        { id: "log-scales-world", tier: "7-12", title: "Log Scales: Sound, Quakes & pH", icon: "🔊", prompt: "Slide across powers of ten to tame giant sound waves, earthquakes, and sour chemistry!", formula: "ΔdB = 10·log₁₀(I/I₀)" },
        { id: "pythagorean-square-shears", tier: "7-12", title: "Pythagorean Square Shears", icon: "📐", prompt: "Drag triangle corners and slide the shear knob to watch a² and b² flow into c²!", formula: "a² + b² = c²" },
        { id: "quadratic-parabola-bounce", tier: "7-12", title: "Quadratic Parabola Bounce", icon: "🏀", prompt: "Drag vertex V and launch height to trace roots, symmetry axis, and ball bounce arcs!", formula: "y = a(x − h)² + k" },
        { id: "exponential-lily-ponds", tier: "7-12", title: "Exponential Lily-Pond Doubling", icon: "🪷", prompt: "Drag day d and growth factor r to watch lily pads double past linear towers!", formula: "N(t) = N₀ · rᵗ" },
        { id: "shadow-proportion-triangles", tier: "7-12", title: "Proportion Triangles & Shadows", icon: "📏", prompt: "Stretch the tall tree and slide the walker to lock two similar triangles in proportion!", formula: "H / S = h / s" },
        { id: "coordinate-distance-sequences", tier: "7-12", title: "Coordinate Distance & Towers", icon: "🧭", prompt: "Drag pins A and B on the plane to measure Δx, Δy, midpoint M, and Euclidean distance!", formula: "d = √(Δx² + Δy²)" },
      ],
    },
    {
      id: "u3-trig-conics-precalc",
      level: "hs",
      course: "High School Precalculus & Trigonometry",
      title: "Unit 3 · Trig, Conics, Logs & Complex Plane",
      shortTitle: "Unit 3 · Precalc",
      icon: "🌊",
      script: "units/u3-trig-conics-precalc.js",
      chapters: [
        { id: "unit-circle-waves", tier: "hs", title: "Unit Circle & Trig Waves", icon: "🌊", prompt: "Drag θ around the unit circle to unroll live sine, cosine, and tangent waves!", formula: "sin²θ + cos²θ = 1" },
        { id: "conic-slicer", tier: "hs", title: "Double-Cone Conic Slicer", icon: "🔦", prompt: "Tilt the cutting plane across the double cone to morph all four conics!", formula: "e = sin(β) / sin(α)" },
        { id: "parabola-focus-dish", tier: "hs", title: "Parabola Focus, Directrix & Dish", icon: "📡", prompt: "Move the glowing focus F, slide the directrix floor, and watch sunbeams bounce straight home!", formula: "|PF| = d(P, directrix)" },
        { id: "law-of-sines-cosines", tier: "hs", title: "Law of Sines & Cosines", icon: "📐", prompt: "Drag corners A, B, and C inside the circle and watch obtuse angles grow an extra square!", formula: "c² = a² + b² − 2ab·cos(C)" },
        { id: "trig-identities-equations", tier: "hs", title: "Trig Identities & Equations", icon: "〰️", prompt: "Drag target level y = k across the wave and toggle sin(2θ) vs 2sin θ cos θ!", formula: "sin(2θ) = 2sinθ cosθ" },
        { id: "logarithm-slide-rule", tier: "hs", title: "Logarithms & Slide Rule", icon: "📏", prompt: "Slide rule C over D to multiply numbers by adding logarithmic lengths!", formula: "log(ab) = log a + log b" },
        { id: "polynomial-end-behavior", tier: "hs", title: "Polynomials & End Behavior", icon: "🎢", prompt: "Drag roots r₁, r₂, r₃ together to watch bounces, wiggles, and degree end arrows!", formula: "P(x) = a(x−r₁)(x−r₂)(x−r₃)" },
        { id: "complex-plane-rotations", tier: "hs", title: "Complex Plane Rotations", icon: "🌀", prompt: "Drag z₁ and z₂ on the Argand plane to multiply lengths and add angles!", formula: "r₁e^{iθ₁} · r₂e^{iθ₂} = r₁r₂e^{i(θ₁+θ₂)}" },
        { id: "sequences-series-convergence", tier: "hs", title: "Sequences & Series Sums", icon: "📶", prompt: "Drag ratio r inside (−1, 1) to watch partial sums converge to a/(1 − r)!", formula: "Σ a rᵏ = a/(1 − r)" },
      ],
    },
    {
      id: "u4-advanced-precalc-linalg",
      level: "ug",
      course: "Analytic Geometry & Linear Foundations",
      title: "Unit 4 · Limits, Matrices, Rational & 3D",
      shortTitle: "Unit 4 · Analytic",
      icon: "🦋",
      script: "units/u4-advanced-precalc-linalg.js",
      chapters: [
        { id: "exp-log-mirror", tier: "ug", title: "Exponentials & Log Mirror", icon: "🦋", prompt: "Drag P along bˣ and watch its inverse mirror across the y = x line!", formula: "y = bˣ ⇔ x = log_b(y)" },
        { id: "polar-lissajous", tier: "ug", title: "Polar Roses & Lissajous", icon: "🌸", prompt: "Drag φ and tune k to bloom polar roses and Lissajous frequency knots!", formula: "r = cos(kθ)" },
        { id: "hyperbola-asymptotes", tier: "ug", title: "Hyperbola Asymptotes & Eccentricity", icon: "⏳", prompt: "Stretch the box corners a and b to steer twin wings hugging the dashed asymptote X!", formula: "x²/a² − y²/b² = 1" },
        { id: "piecewise-inverse-mirror", tier: "ug", title: "Domain Lock & Inverse Mirror", icon: "🔁", prompt: "Slide fences L and R across the curve until the diagonal reflection becomes a true function!", formula: "f⁻¹(f(x)) = x on 1-to-1 domain" },
        { id: "precalc-limits-continuity", tier: "hs", title: "Precalc Limits & Continuity", icon: "🔬", prompt: "Drag x toward x₀ from left and right and switch between hole, jump, and pole!", formula: "lim_{x→x₀⁻} f = lim_{x→x₀⁺} f" },
        { id: "matrices-2d-shears", tier: "ug", title: "Matrices, Shears & SVD", icon: "🔷", prompt: "Drag basis columns e₁ and e₂ to watch the unit circle warp, shear, and flip orientation!", formula: "Area scale = |det(A)| = σ₁σ₂" },
        { id: "rational-asymptotes-holes", tier: "hs", title: "Rational Asymptotes & Holes", icon: "🕳️", prompt: "Drag zero z onto pole p to cancel a vertical wall into a tiny removable hole!", formula: "f(x) = (x − z) / ((x − p₁)(x − p₂))" },
        { id: "binomial-pascal-explorer", tier: "hs", title: "Binomial Theorem & Pascal", icon: "🔺", prompt: "Tap Pascal rows and test mod-k divisibility to uncover binomial coefficients!", formula: "(a + b)ⁿ = Σ C(n,k)aⁿ⁻ᵏbᵏ" },
        { id: "vectors-3d-projection", tier: "ug", title: "Vectors in 3D Projection", icon: "🧊", prompt: "Drag 3D vector tip v and rotate the camera azimuth to see shadows on all 3 planes!", formula: "v = (x, y, z),  ‖v‖ = √(x²+y²+z²)" },
      ],
    },
    {
      id: "u5-undergrad-analysis-ode",
      level: "ug",
      course: "Undergraduate Analysis, ODE & Probability",
      title: "Unit 5 · ε–δ, Fourier, Simplex & Fields",
      shortTitle: "Unit 5 · Core Math",
      icon: "🎹",
      script: "units/u5-undergrad-analysis-ode.js",
      chapters: [
        { id: "epsilon-delta", tier: "ms", title: "ε–δ Limit Microscope", icon: "🔬", prompt: "Shrink the δ window inside the ε target band to prove continuity!", formula: "∀ε>0, ∃δ>0: |x−x₀|<δ ⇒ |f(x)−L|<ε" },
        { id: "fourier-synthesizer", tier: "ms", title: "Fourier Wave Synthesizer", icon: "🎹", prompt: "Toggle harmonics n = 1..7 to sculpt smooth sines into sharp square & saw waves!", formula: "f(t) = Σ bₙ sin(n t)" },
        { id: "multivariable-tangent-planes", tier: "ug", title: "Multivariable Tangent Planes", icon: "⛰️", prompt: "Drag point (x₀, y₀) on the contour hill to inspect ∂f/∂x, ∂f/∂y, and the gradient arrow!", formula: "z ≈ f(x₀,y₀) + ∇f · Δr" },
        { id: "linear-programming-simplex", tier: "ug", title: "Linear Programming Simplex", icon: "🔶", prompt: "Drag objective arrow c to slide the level line across the feasible polygon corners!", formula: "max cᵀx  s.t.  Ax ≤ b" },
        { id: "diffeq-slope-fields", tier: "ug", title: "DiffEq Slope & Phase Fields", icon: "🌀", prompt: "Drag initial state x₀ across the phase portrait and compare RK4 against Euler!", formula: "dx/dt = f(x, y)" },
        { id: "probability-distributions", tier: "ug", title: "Probability PDF & CDF Curves", icon: "📊", prompt: "Drag bounds a and b across the bell curve to shade live probability P(a ≤ X ≤ b)!", formula: "P(a ≤ X ≤ b) = ∫_a^b f(x) dx" },
        { id: "projective-cross-ratios", tier: "ug", title: "Projective Cross-Ratios", icon: "👁️", prompt: "Drag 4 collinear dots and tilt the projection ray—watch (A,B;C,D) stay locked!", formula: "(A,B;C,D) = (AC·BD)/(BC·AD)" },
        { id: "chebyshev-equioscillation", tier: "ug", title: "Chebyshev Equioscillation", icon: "〰️", prompt: "Step degree n to compare Chebyshev nodes against Runge's wobbly uniform spikes!", formula: "x_k = cos((2k−1)π / 2n)" },
      ],
    },
    {
      id: "u6-grad-approximation-opt",
      level: "ms",
      course: "Graduate Approximation & Optimization",
      title: "Unit 6 · Splines, Sturm-Liouville & Duality",
      shortTitle: "Unit 6 · Graduate",
      icon: "🎛️",
      script: "units/u6-grad-approximation-opt.js",
      chapters: [
        { id: "weierstrass-bernstein", tier: "ms", title: "Weierstrass & Bernstein Polys", icon: "🎛️", prompt: "Step degree n upward to watch smooth Bernstein polynomials hug sharp corners!", formula: "Bₙ(f;x) = Σ f(k/n) C(n,k) xᵏ(1−x)ⁿ⁻ᵏ" },
        { id: "sturm-liouville-eigenmodes", tier: "ms", title: "Sturm-Liouville Eigenmodes", icon: "🎻", prompt: "Step mode n = 1..5 and vary boundary stiffness to count zero-crossings and frequencies!", formula: "−(p y')' + q y = λ w y" },
        { id: "convex-optimization-duality", tier: "ms", title: "Convex Optimization Duality", icon: "⚖️", prompt: "Drag dual multiplier λ ≥ 0 to raise the lower Lagrange bound up to primal p*!", formula: "d* = max_{λ≥0} g(λ) ≤ p*" },
        { id: "spectral-graph-eigenvalues", tier: "ms", title: "Spectral Graph & Fiedler Cut", icon: "🕸️", prompt: "Tap graph edges on and off to watch Laplacian λ₂ split the network into two clusters!", formula: "L = D − A,  0 = λ₁ ≤ λ₂ ≤ …" },
        { id: "bezier-spline-variational", tier: "ms", title: "Bézier & De Casteljau Splines", icon: "✒️", prompt: "Drag the 4 control handles P₀..P₃ and parameter t to sculpt smooth CAD splines!", formula: "B(t) = Σ C(3,i)(1−t)³⁻ⁱ tⁱ Pᵢ" },
        { id: "newton-secant-basins", tier: "ms", title: "Newton vs Secant Convergence", icon: "🎯", prompt: "Drag starting guess x₀ along the curve to race tangent Newton against Secant steps!", formula: "x_{k+1} = x_k − f(x_k)/f'(x_k)" },
        { id: "sobolev-smoothness-norms", tier: "ms", title: "Sobolev Smoothness Norms H¹", icon: "📏", prompt: "Compare L², H¹, and H² energy across smooth bumps, kinks, and steep cliffs!", formula: "‖u‖_{H¹}² = ‖u‖_{L²}² + ‖u'‖_{L²}²" },
        { id: "martingale-fair-games", tier: "ms", title: "Martingale Fair-Game Walks", icon: "🎲", prompt: "Launch unbiased coin walks and watch conditional expectation stay equal to today's stake!", formula: "E[X_{n+1} | ℱₙ] = Xₙ" },
      ],
    },
    {
      id: "u7-phd-analysis-geometry",
      level: "phd",
      course: "Doctoral Geometry, Functional & Dynamics",
      title: "Unit 7 · Banach, Hilbert, Variational & Chaos",
      shortTitle: "Unit 7 · PhD",
      icon: "🌐",
      script: "units/u7-phd-analysis-geometry.js",
      chapters: [
        { id: "spherical-hyperbolic", tier: "phd", title: "Spherical & Hyperbolic Trig", icon: "🌐", prompt: "Compare a hanging hyperbolic catenary cable with curved spherical triangles!", formula: "y = a cosh(x/a),  α+β+γ−π = Area/R²" },
        { id: "orthogonal-polynomials", tier: "phd", title: "Orthogonal Polynomials", icon: "〰️", prompt: "Compare Chebyshev T_n and Legendre P_n nodes and watch their L² inner product vanish!", formula: "∫₋₁¹ w(x) P_m(x) P_n(x) dx = 0" },
        { id: "banach-contraction-fixed-point", tier: "phd", title: "Banach Contraction Fixed Point", icon: "🌀", prompt: "Drag seed x₀ and tune contraction factor k < 1 to watch cobwebs spiral into x*!", formula: "d(Tx, Ty) ≤ k·d(x, y),  0 ≤ k < 1" },
        { id: "hilbert-orthogonal-projection", tier: "phd", title: "Hilbert Orthogonal Projection", icon: "📐", prompt: "Drag vector v to see its closest shadow v̂ drop at 90° onto subspace W!", formula: "⟨v − P_W v, w⟩ = 0  ∀ w ∈ W" },
        { id: "brachistochrone-variational", tier: "phd", title: "Brachistochrone Descent Race", icon: "🛷", prompt: "Race beads down a straight ramp, parabola, and cycloid to test Euler-Lagrange time!", formula: "T = ∫ √((1+y'²)/(2gy)) dx" },
        { id: "wavelet-multiresolution", tier: "phd", title: "Wavelet Time-Scale Microscope", icon: "🔬", prompt: "Drag scale a and shift b across a frequency chirp to see wavelets zoom in time & frequency!", formula: "W(a,b) = ∫ f(t) ψ*((t−b)/a) dt / √a" },
        { id: "ergodic-torus-rotations", tier: "phd", title: "Ergodic Irrational Torus Wrap", icon: "🍩", prompt: "Compare rational p/q loops against golden-ratio α rotations filling the entire square!", formula: "x_{n+1} = (xₙ + α) mod 1" },
        { id: "catastrophe-cusp-bifurcation", tier: "phd", title: "Catastrophe Cusp Bifurcation", icon: "⚡", prompt: "Drag control point (a, b) across the cusp diamond to watch equilibria snap suddenly!", formula: "V(x) = ¼ x⁴ + ½ a x² + b x" },
      ],
    },
    {
      id: "u8-extra-frontiers",
      level: "hs",
      isExtra: true,
      course: "Extra Material · Case Studies & Challenge Labs",
      title: "Unit 8 · Temperament, GPS, Fractals & Codes",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      script: "units/u8-extra-frontiers.js",
      chapters: [
        { id: "extra-origami-foldability", tier: "3-6", isExtra: true, title: "Origami Flat-Foldability", icon: "🦢", prompt: "Drag paper crease folds around the center dot until opposite angles add up to 180°!", formula: "θ₁ − θ₂ + θ₃ − θ₄ = 0,  |M−V| = 2" },
        { id: "extra-gps-trilateration", tier: "7-12", isExtra: true, title: "Case Study: GPS Trilateration", icon: "🛰️", prompt: "Drag your receiver across the map until all 3 satellite distance rings meet — then test clock drift!", formula: "‖x − sᵢ‖ = c(tᵢ − b)" },
        { id: "extra-musical-temperament", tier: "hs", isExtra: true, title: "Musical Temperament & Beats", icon: "🎵", prompt: "Slide between Just 3:2 fifths and 12-TET equal temperament to watch and hear Fourier beats!", formula: "f_beat = |f₁ − f₂|,  2^{7/12} vs 3/2" },
        { id: "extra-rsa-modular-clock", tier: "hs", isExtra: true, title: "RSA Modular Exponentiation", icon: "🔐", prompt: "Drag secret message m on the modular clock, lock with e, and unlock with private key d!", formula: "(mᵉ)ᵈ ≡ m (mod pq)" },
        { id: "extra-catenary-bridge", tier: "ug", isExtra: true, title: "Catenary vs Suspension Bridge", icon: "🌉", prompt: "Switch between unloaded hanging chain (cosh) and deck-loaded cable (x²) and drag cable sag!", formula: "y = a cosh(x/a)  vs  y = k x²" },
        { id: "extra-epidemic-sir", tier: "ug", isExtra: true, title: "Epidemic SIR Threshold R₀", icon: "🦠", prompt: "Drag infection rate β and recovery γ to push R₀ above and below the 1.0 epidemic threshold!", formula: "R₀ = β / γ" },
        { id: "extra-black-scholes-intuition", tier: "ms", isExtra: true, title: "Black-Scholes Option Curve", icon: "📈", prompt: "Drag stock spot S and volatility σ to see smooth option value lift off the payoff kink!", formula: "C = S Φ(d₁) − K e^{−rT} Φ(d₂)" },
        { id: "extra-penrose-quasicrystal", tier: "ms", isExtra: true, title: "Penrose Quasicrystal Ratios", icon: "💠", prompt: "Step golden inflation subdivisions and probe 5-fold φ symmetry without periodic repeats!", formula: "φ = (1 + √5)/2,  L/S → φ" },
        { id: "extra-newton-fractal-lab", tier: "phd", isExtra: true, title: "Challenge: Newton Fractal Basins", icon: "🌌", prompt: "Drag complex seed z₀ across the z³ − 1 fractal boundary to watch Newton orbits jump roots!", formula: "z_{n+1} = zₙ − (zₙ³ − 1)/(3zₙ²)" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "high_school_math",
    title: "Graph Garden",
    icon: "🌱",
    subtitle: "68 interactive labs across 8 units — from coordinate gardens to PhD analysis & frontiers.",
    help: "Tap squares, drag glowing handles right on the stage, and explore 8 units from Ages 3–6 all the way to PhD!",
    units,
    initialChapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }

  document.title = "High School Math · Graph Garden · Baby Apps";
})();
