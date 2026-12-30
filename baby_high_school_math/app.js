/* High School Math · Graph Garden — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );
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

  // 1. 3-6: Coordinate Garden (clickable 6x6 SVG coordinate map + directional hints)
  function mountCoordinateGarden(ctx) {
    const svg = ctx.svg("Coordinate garden 6 by 6 grid", "0 0 640 400");
    ctx.stage.append(svg);

    const gridOriginX = 114;
    const gridOriginY = 346;
    const cellSize = 54; // 6 * 54 = 324 -> x in [114, 438], y in [22, 346]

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

      // Garden frame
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

      // Axis labels 0..5
      for (let i = 0; i < 6; i++) {
        const [cx] = cellCenter(i, 0);
        const [, cy] = cellCenter(0, i);
        ctx.shape(
          legendLayer,
          "text",
          {
            x: cx,
            y: gridOriginY + 24,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 800,
            fill: "#0284c7",
          },
          i,
        );
        ctx.shape(
          legendLayer,
          "text",
          {
            x: gridOriginX - 24,
            y: cy + 5,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 800,
            fill: "#0f6e56",
          },
          i,
        );
      }
      ctx.shape(
        legendLayer,
        "text",
        {
          x: gridOriginX + 3 * cellSize,
          y: gridOriginY + 42,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "#0284c7",
        },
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
          fill: "#0f6e56",
          transform: `rotate(-90 ${gridOriginX - 58} ${gridOriginY - 3 * cellSize})`,
        },
        "Up (y) ↑",
      );

      // 6x6 clickable squares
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
          ctx.shape(cellG, "rect", {
            x: x0,
            y: y0,
            width: cellSize,
            height: cellSize,
            fill: "transparent",
          });
          ctx.shape(cellG, "rect", {
            x: x0 + 2,
            y: y0 + 2,
            width: cellSize - 4,
            height: cellSize - 4,
            rx: 10,
            fill: isHit ? "#d4f3e0" : isMiss ? "#fde9c6" : "var(--surface-low)",
            stroke: isHit ? "#15803d" : isMiss ? "#d97706" : "var(--line)",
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
              fill: isHit ? "#0f4d27" : isMiss ? "#662d04" : "var(--muted)",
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

      // Guide badge on right
      ctx.shape(markerLayer, "rect", {
        x: 468,
        y: 86,
        width: 140,
        height: 186,
        rx: 18,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(
        markerLayer,
        "text",
        {
          x: 538,
          y: 118,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--muted)",
        },
        "Target Address",
      );
      ctx.shape(
        markerLayer,
        "text",
        {
          x: 538,
          y: 162,
          "text-anchor": "middle",
          "font-size": 30,
          "font-weight": 900,
          fill: "#0f6e56",
        },
        `(${target[0]}, ${target[1]})`,
      );
      ctx.shape(
        markerLayer,
        "text",
        {
          x: 538,
          y: 196,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 700,
          fill: "#0284c7",
        },
        `${target[0]} across (x)`,
      );
      ctx.shape(
        markerLayer,
        "text",
        {
          x: 538,
          y: 218,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 700,
          fill: "#0f6e56",
        },
        `${target[1]} up (y)`,
      );
      ctx.shape(
        markerLayer,
        "text",
        {
          x: 538,
          y: 252,
          "text-anchor": "middle",
          "font-size": 22,
        },
        found ? "🌷✨" : "🌱",
      );

      addReadout(ctx, [
        ["Target Address", `(${target[0]}, ${target[1]})`],
        ["Across (x)", `${target[0]} steps right`, "#0284c7"],
        ["Up (y)", `${target[1]} steps up`, "#0f6e56"],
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

  // 2. 3-6: Chance Token Bag (clickable SVG bag & individual tokens + live probability bars)
  function mountChanceTokens(ctx) {
    const svg = ctx.svg("Chance token bag with live red and blue bars", "0 0 640 400");
    ctx.stage.append(svg);

    let redCount = 6;
    const total = 10;
    let draws = 0;
    let redHits = 0;
    let lastDraw = null;

    const bagLayer = ctx.shape(svg, "g", {});
    const barsLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function drawToken() {
      const hit = Math.random() < redCount / total;
      draws++;
      if (hit) redHits++;
      lastDraw = hit ? "red" : "blue";
      if (hit) ctx.sfx.chime();
      else ctx.sfx.pop();
      ctx.status(
        hit
          ? "🔴 Drew a red token and put it back!"
          : "🔵 Drew a blue token and put it back!",
        hit ? "good" : "",
      );
      render();
    }

    function render() {
      bagLayer.replaceChildren();
      barsLayer.replaceChildren();

      // Clickable drawstring bag
      const bagGroup = ctx.shape(bagLayer, "g", {
        class: "hsm-svg-btn chance-bag",
        role: "button",
        tabindex: 0,
        "aria-label": "Tap bag to draw a token",
      });
      ctx.shape(bagGroup, "path", {
        d: "M 92 78 L 248 78 L 222 114 L 118 114 Z",
        fill: "#fde9c6",
        stroke: "#b45309",
        "stroke-width": 2.5,
      });
      ctx.shape(bagGroup, "rect", {
        x: 56,
        y: 110,
        width: 228,
        height: 220,
        rx: 38,
        fill: "#fff7e8",
        stroke: "#b45309",
        "stroke-width": 3,
      });
      ctx.shape(
        bagGroup,
        "text",
        {
          x: 170,
          y: 140,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: "#662d04",
        },
        "Tap Bag or Token!",
      );

      // 10 clickable tokens arranged inside bag [76..264]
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
          fill: isRed ? "#ef4444" : "#3b82f6",
          stroke: "#ffffff",
          "stroke-width": 2.5,
        });
        ctx.shape(
          tokG,
          "text",
          {
            x: tx,
            y: ty + 4.5,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": 800,
            fill: "#ffffff",
            "pointer-events": "none",
          },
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

      // Last draw badge
      ctx.shape(bagLayer, "rect", {
        x: 78,
        y: 340,
        width: 184,
        height: 32,
        rx: 16,
        fill: lastDraw === "red" ? "#fee2e2" : lastDraw === "blue" ? "#dbeafe" : "var(--surface-low)",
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
          fill: lastDraw === "red" ? "#991b1b" : lastDraw === "blue" ? "#1e40af" : "var(--ink)",
        },
        lastDraw === "red"
          ? "Last Draw: 🔴 Red"
          : lastDraw === "blue"
            ? "Last Draw: 🔵 Blue"
            : "Tap bag to draw!",
      );

      // Theoretical vs Observed probability bars on the right [320..608]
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
      ctx.shape(
        barsLayer,
        "text",
        {
          x: 463,
          y: 84,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
        },
        "Expected vs. Observed P(Red)",
      );

      const theoPct = (redCount / total) * 100;
      const obsPct = draws ? (redHits / draws) * 100 : 0;
      const baseY = 300;
      const maxH = 180;

      // Grid lines
      for (const pct of [0, 50, 100]) {
        const yy = baseY - (pct / 100) * maxH;
        ctx.shape(barsLayer, "line", {
          x1: 356,
          y1: yy,
          x2: 580,
          y2: yy,
          stroke: "var(--line)",
          "stroke-dasharray": "4 4",
        });
        ctx.shape(
          barsLayer,
          "text",
          { x: 350, y: yy + 4, "text-anchor": "end", "font-size": 11, fill: "var(--muted)" },
          `${pct}%`,
        );
      }

      const theoH = (theoPct / 100) * maxH;
      const obsH = (obsPct / 100) * maxH;

      ctx.shape(barsLayer, "rect", {
        x: 392,
        y: baseY - theoH,
        width: 56,
        height: Math.max(4, theoH),
        rx: 10,
        fill: "#f87171",
        opacity: 0.85,
      });
      ctx.shape(
        barsLayer,
        "text",
        { x: 420, y: baseY - theoH - 8, "text-anchor": "middle", "font-size": 13, "font-weight": 800 },
        `${Math.round(theoPct)}%`,
      );
      ctx.shape(
        barsLayer,
        "text",
        { x: 420, y: baseY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 },
        "Expected",
      );

      ctx.shape(barsLayer, "rect", {
        x: 492,
        y: baseY - obsH,
        width: 56,
        height: Math.max(4, obsH),
        rx: 10,
        fill: "#0f6e56",
      });
      ctx.shape(
        barsLayer,
        "text",
        { x: 520, y: baseY - obsH - 8, "text-anchor": "middle", "font-size": 13, "font-weight": 800 },
        draws ? `${Math.round(obsPct)}%` : "—",
      );
      ctx.shape(
        barsLayer,
        "text",
        { x: 520, y: baseY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 },
        `Observed (${draws})`,
      );

      addReadout(ctx, [
        ["Bag Mix", `${redCount} Red · ${total - redCount} Blue`],
        ["Theoretical P(Red)", `${redCount}/${total} (${Math.round(theoPct)}%)`],
        ["Observed Draws", draws ? `${redHits}/${draws} (${Math.round(obsPct)}%)` : "0 draws yet"],
      ]);
    }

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
      ctx.btn("🎲 Draw 1", drawToken, { className: "hsm-btn-mint" }),
      ctx.btn("🎲 ×10 Draws", () => {
        for (let i = 0; i < 10; i++) {
          const hit = Math.random() < redCount / total;
          draws++;
          if (hit) redHits++;
          lastDraw = hit ? "red" : "blue";
        }
        ctx.sfx.chime();
        ctx.status(`Drew 10 tokens with replacement — ${redHits}/${draws} red so far!`);
        render();
      }, { className: "hsm-btn-violet" }),
    ]);

    ctx.status("Tap the bag or any token inside to draw and put it right back!");
    render();
  }

  // 3. 7-12: Linear Rules y = mx + b (3 draggable handles: b intercept, m slope, x point)
  function mountLinearRules(ctx) {
    const svg = ctx.svg("4-quadrant linear graph y = mx + b", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 320;
    const oy = 200;
    const sx = 44; // x in [-6, 6] -> [56, 584]
    const sy = 26; // y in [-6, 6] -> [44, 356]
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    let m = 1;
    let b = 1;
    let xPt = 2;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const lineLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handlesLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handlesLayer, ...toPx(0, b), {
      color: "#0284c7",
      r: 12,
      label: "b",
      attrs: { "aria-label": "Drag y-intercept b" },
      onDrag: {
        onMove: (_px, py) => {
          const nextB = clamp(Math.round(((oy - py) / sy) * 2) / 2, -4, 4);
          if (nextB !== b) {
            b = nextB;
            ctx.sfx.tone(240 + (b + 5) * 28, 0.08);
            render();
          }
        },
      },
    });

    const mHandle = ctx.handle(handlesLayer, ...toPx(3, m * 3 + b), {
      color: "#6d28d9",
      r: 12,
      label: "m",
      attrs: { "aria-label": "Drag slope handle m" },
      onDrag: {
        onMove: (px, py) => {
          const gx = clamp((px - ox) / sx, 1, 5);
          const gy = (oy - py) / sy;
          const nextM = clamp(Math.round(((gy - b) / gx) * 4) / 4, -2.5, 2.5);
          if (nextM !== m) {
            m = nextM;
            ctx.sfx.tone(300 + (m + 3) * 35, 0.08);
            render();
          }
        },
      },
    });

    const xHandle = ctx.handle(handlesLayer, ...toPx(xPt, m * xPt + b), {
      color: "#d97706",
      r: 13,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input point x" },
      onDrag: {
        onMove: (px) => {
          const nextX = clamp(Math.round(((px - ox) / sx) * 2) / 2, -5, 5);
          if (nextX !== xPt) {
            xPt = nextX;
            const yVal = m * xPt + b;
            ctx.sfx.tone(clamp(220 + (yVal + 6) * 25, 160, 720), 0.09);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      lineLayer.replaceChildren();

      for (let gx = -6; gx <= 6; gx++) {
        const [px] = toPx(gx, 0);
        ctx.shape(gridLayer, "line", {
          x1: px,
          y1: 38,
          x2: px,
          y2: 362,
          stroke: gx === 0 ? "var(--ink)" : "var(--line)",
          "stroke-width": gx === 0 ? 2 : 1,
          opacity: gx === 0 ? 0.55 : 0.7,
        });
        if (gx !== 0 && gx % 2 === 0) {
          ctx.shape(
            gridLayer,
            "text",
            { x: px, y: oy + 16, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" },
            gx,
          );
        }
      }
      for (let gy = -6; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        ctx.shape(gridLayer, "line", {
          x1: 48,
          y1: py,
          x2: 592,
          y2: py,
          stroke: gy === 0 ? "var(--ink)" : "var(--line)",
          "stroke-width": gy === 0 ? 2 : 1,
          opacity: gy === 0 ? 0.55 : 0.7,
        });
        if (gy !== 0 && gy % 2 === 0) {
          ctx.shape(
            gridLayer,
            "text",
            { x: ox - 12, y: py + 4, "text-anchor": "end", "font-size": 11, fill: "var(--muted)" },
            gy,
          );
        }
      }

      // Clipped line segment within [-6, 6] x [-6, 6]
      const segPts = [];
      for (let xx = -6; xx <= 6; xx += 0.25) {
        const yy = m * xx + b;
        if (yy >= -6.2 && yy <= 6.2) segPts.push(toPx(xx, clamp(yy, -6, 6)));
      }
      if (segPts.length >= 2) {
        ctx.shape(lineLayer, "path", {
          d: pathFromPoints(segPts),
          fill: "none",
          stroke: "#0f6e56",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
        });
      }

      // Slope rise/run triangle between (0, b) and (2, 2m+b)
      const [p0x, p0y] = toPx(0, clamp(b, -5.5, 5.5));
      const runX = 2;
      const [p1x, p1y] = toPx(runX, clamp(b, -5.5, 5.5));
      const [p2x, p2y] = toPx(runX, clamp(m * runX + b, -5.5, 5.5));
      ctx.shape(lineLayer, "polyline", {
        points: `${p0x},${p0y} ${p1x},${p1y} ${p2x},${p2y}`,
        fill: "none",
        stroke: "#6d28d9",
        "stroke-width": 2.2,
        "stroke-dasharray": "5 4",
      });

      const yAtX = m * xPt + b;
      const [hx, hy] = toPx(xPt, clamp(yAtX, -5.8, 5.8));
      const [bx, by] = toPx(0, b);
      const slopeX = 3;
      const [mx, my] = toPx(slopeX, clamp(m * slopeX + b, -5.5, 5.5));

      ctx.shape(lineLayer, "line", {
        x1: hx,
        y1: oy,
        x2: hx,
        y2: hy,
        stroke: "#d97706",
        "stroke-width": 1.8,
        "stroke-dasharray": "4 4",
      });

      moveHandle(bHandle, bx, by);
      moveHandle(mHandle, mx, my);
      moveHandle(xHandle, hx, hy);

      const signB = b >= 0 ? `+ ${fmt(b, 1)}` : `− ${fmt(Math.abs(b), 1)}`;
      ctx.status(`y = ${fmt(m, 2)}x ${signB}  →  at x = ${fmt(xPt, 1)}, y = ${fmt(yAtX, 2)}`);
      addReadout(ctx, [
        ["Equation", `y = ${fmt(m, 2)}x ${signB}`],
        ["Slope (m)", fmt(m, 2), "#6d28d9"],
        ["y-Intercept (b)", fmt(b, 1), "#0284c7"],
        ["Point (x, y)", `(${fmt(xPt, 1)}, ${fmt(yAtX, 2)})`, "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↗ Uphill (m=1)", () => {
        m = 1;
        b = 0;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("↘ Downhill (m=−1)", () => {
        m = -1;
        b = 2;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-amber" }),
      ctx.btn("— Flat (m=0)", () => {
        m = 0;
        b = 2;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-sky" }),
    ]);

    render();
  }

  // 4. 7-12: Function Transformations a·f(b(x−h)) + k
  function mountFunctionTransforms(ctx) {
    const svg = ctx.svg("Function transformations a f(x - h) + k", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 320;
    const oy = 212;
    const sx = 42;
    const sy = 26;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    let family = "quad"; // quad | abs | cubic
    let a = 1;
    let h = 1;
    let k = -1;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handlesLayer = ctx.shape(svg, "g", {});

    function evalBase(u) {
      if (family === "abs") return Math.abs(u);
      if (family === "cubic") return 0.25 * u * u * u;
      return 0.45 * u * u;
    }

    const vertexHandle = ctx.handle(handlesLayer, ...toPx(h, k), {
      color: "#0f6e56",
      r: 13,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag vertex shift (h, k)" },
      onDrag: {
        onMove: (px, py) => {
          const nextH = clamp(Math.round(((px - ox) / sx) * 2) / 2, -4, 4);
          const nextK = clamp(Math.round(((oy - py) / sy) * 2) / 2, -4, 4);
          if (nextH !== h || nextK !== k) {
            h = nextH;
            k = nextK;
            ctx.sfx.tone(280 + (k + 4) * 30, 0.07);
            render();
          }
        },
      },
    });

    const stretchHandle = ctx.handle(handlesLayer, ...toPx(h + 2, k + a * evalBase(2)), {
      color: "#dc5434",
      r: 12,
      label: "a",
      attrs: { "aria-label": "Drag vertical scale a" },
      onDrag: {
        onMove: (_px, py) => {
          const gy = (oy - py) / sy;
          const base = evalBase(2) || 1;
          const nextA = clamp(Math.round(((gy - k) / base) * 4) / 4, -2, 2);
          if (nextA !== a) {
            a = nextA;
            ctx.sfx.tone(320 + Math.abs(a) * 90, 0.07);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      curveLayer.replaceChildren();

      for (let gx = -6; gx <= 6; gx++) {
        const [px] = toPx(gx, 0);
        ctx.shape(gridLayer, "line", {
          x1: px,
          y1: 34,
          x2: px,
          y2: 366,
          stroke: gx === 0 ? "var(--ink)" : "var(--line)",
          "stroke-width": gx === 0 ? 2 : 1,
          opacity: gx === 0 ? 0.5 : 0.65,
        });
      }
      for (let gy = -5; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        ctx.shape(gridLayer, "line", {
          x1: 44,
          y1: py,
          x2: 596,
          y2: py,
          stroke: gy === 0 ? "var(--ink)" : "var(--line)",
          "stroke-width": gy === 0 ? 2 : 1,
          opacity: gy === 0 ? 0.5 : 0.65,
        });
      }

      // Parent ghost curve y = f(x)
      const parentPts = [];
      for (let xx = -6; xx <= 6; xx += 0.15) {
        const yy = evalBase(xx);
        if (yy >= -5.5 && yy <= 6.2) parentPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", {
        d: pathFromPoints(parentPts),
        fill: "none",
        stroke: "var(--muted)",
        "stroke-width": 2,
        "stroke-dasharray": "6 5",
        opacity: 0.65,
      });

      // Transformed curve y = a f(x - h) + k
      const transPts = [];
      for (let xx = -6; xx <= 6; xx += 0.12) {
        const yy = a * evalBase(xx - h) + k;
        if (yy >= -5.5 && yy <= 6.2) transPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", {
        d: pathFromPoints(transPts),
        fill: "none",
        stroke: "#0f6e56",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });

      const [vx, vy] = toPx(h, k);
      const axPos = clamp(h + 2, -5.5, 5.5);
      const ayPos = clamp(a * evalBase(axPos - h) + k, -5.2, 5.8);
      const [sxPt, syPt] = toPx(axPos, ayPos);

      ctx.shape(curveLayer, "line", {
        x1: vx,
        y1: oy,
        x2: vx,
        y2: vy,
        stroke: "#0f6e56",
        "stroke-dasharray": "4 4",
        opacity: 0.5,
      });

      moveHandle(vertexHandle, vx, vy);
      moveHandle(stretchHandle, sxPt, syPt);

      const fnSym = family === "abs" ? "|x" : family === "cubic" ? "(x" : "(x";
      const fnEnd = family === "abs" ? "|" : family === "cubic" ? ")³" : ")²";
      const hTxt = h === 0 ? "" : h > 0 ? ` − ${fmt(h, 1)}` : ` + ${fmt(-h, 1)}`;
      const kTxt = k === 0 ? "" : k > 0 ? ` + ${fmt(k, 1)}` : ` − ${fmt(-k, 1)}`;
      const formulaStr = `y = ${fmt(a, 2)}·${fnSym}${hTxt}${fnEnd}${kTxt}`;

      ctx.status(`Drag V to shift (${fmt(h, 1)}, ${fmt(k, 1)}) or drag a to flip/stretch!`);
      addReadout(ctx, [
        ["Formula", formulaStr],
        ["Scale / Flip (a)", fmt(a, 2), "#dc5434"],
        ["Shift (h, k)", `(${fmt(h, 1)}, ${fmt(k, 1)})`, "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "quad", label: "x² Parabola" },
          { value: "abs", label: "|x| V-Shape" },
          { value: "cubic", label: "x³ S-Curve" },
        ],
        family,
        (v) => {
          family = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↕ Flip (a = −a)", () => {
        a = a === 0 ? -1 : -a;
        ctx.sfx.whoosh();
        render();
      }, { className: "hsm-btn-amber" }),
      ctx.btn("↺ Reset", () => {
        a = 1;
        h = 0;
        k = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 5. HS: Unit Circle <-> sin/cos/tan Wave Unroller
  function mountUnitCircleWaves(ctx) {
    const svg = ctx.svg("Unit circle linked to sine cosine tangent waves", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 148;
    const cy = 196;
    const r = 98;
    const waveX0 = 286;
    const waveW = 312;

    let theta = Math.PI / 4; // 45 deg
    let waveMode = "both"; // sin | cos | both | tan

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const waveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const angleHandle = ctx.handle(handleLayer, cx + r * Math.cos(theta), cy - r * Math.sin(theta), {
      color: "#d97706",
      r: 14,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag angle theta around the unit circle" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(cy - py, px - cx);
          if (ang < 0) ang += Math.PI * 2;
          theta = ang;
          ctx.sfx.tone(240 + (Math.sin(theta) + 1) * 140, 0.05);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      waveLayer.replaceChildren();

      // Unit circle axes & circle
      ctx.shape(bgLayer, "circle", {
        cx,
        cy,
        r,
        fill: "var(--surface-lowest)",
        stroke: "var(--line-strong)",
        "stroke-width": 2.2,
      });
      ctx.shape(bgLayer, "line", { x1: cx - r - 16, y1: cy, x2: cx + r + 16, y2: cy, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: cx, y1: cy - r - 16, x2: cx, y2: cy + r + 16, stroke: "var(--line-strong)" });

      // Wave box axes [waveX0 .. waveX0 + waveW]
      ctx.shape(bgLayer, "rect", {
        x: waveX0,
        y: cy - r - 16,
        width: waveW,
        height: 2 * r + 32,
        rx: 14,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.5,
      });
      ctx.shape(bgLayer, "line", {
        x1: waveX0,
        y1: cy,
        x2: waveX0 + waveW,
        y2: cy,
        stroke: "var(--line-strong)",
      });
      for (const frac of [0.25, 0.5, 0.75, 1]) {
        const xx = waveX0 + frac * waveW;
        ctx.shape(bgLayer, "line", {
          x1: xx,
          y1: cy - r,
          x2: xx,
          y2: cy + r,
          stroke: "var(--line)",
          "stroke-dasharray": "4 4",
        });
      }
      ctx.shape(bgLayer, "text", { x: waveX0 + waveW * 0.5, y: cy + r + 32, "text-anchor": "middle", "font-size": 11.5, fill: "var(--muted)" }, "π (180°)");
      ctx.shape(bgLayer, "text", { x: waveX0 + waveW, y: cy + r + 32, "text-anchor": "end", "font-size": 11.5, fill: "var(--muted)" }, "2π (360°)");

      const px = cx + r * Math.cos(theta);
      const py = cy - r * Math.sin(theta);

      // Right triangle on unit circle
      ctx.shape(waveLayer, "line", { x1: cx, y1: cy, x2: px, y2: cy, stroke: "#0284c7", "stroke-width": 4 });
      ctx.shape(waveLayer, "line", { x1: px, y1: cy, x2: px, y2: py, stroke: "#0f6e56", "stroke-width": 4 });
      ctx.shape(waveLayer, "line", { x1: cx, y1: cy, x2: px, y2: py, stroke: "#d97706", "stroke-width": 2.8 });

      // Sine & Cosine curves unrolled from 0 to theta (with full faint preview)
      const sinFull = [];
      const cosFull = [];
      const sinActive = [];
      const cosActive = [];
      for (let i = 0; i <= 96; i++) {
        const t = (i / 96) * Math.PI * 2;
        const xx = waveX0 + (t / (Math.PI * 2)) * waveW;
        const ys = cy - r * Math.sin(t);
        const yc = cy - r * Math.cos(t);
        sinFull.push([xx, ys]);
        cosFull.push([xx, yc]);
        if (t <= theta + 0.04) {
          sinActive.push([xx, ys]);
          cosActive.push([xx, yc]);
        }
      }

      if (waveMode === "sin" || waveMode === "both") {
        ctx.shape(waveLayer, "path", { d: pathFromPoints(sinFull), fill: "none", stroke: "#0f6e56", "stroke-width": 1.6, opacity: 0.25 });
        ctx.shape(waveLayer, "path", { d: pathFromPoints(sinActive), fill: "none", stroke: "#0f6e56", "stroke-width": 3.8 });
      }
      if (waveMode === "cos" || waveMode === "both") {
        ctx.shape(waveLayer, "path", { d: pathFromPoints(cosFull), fill: "none", stroke: "#0284c7", "stroke-width": 1.6, opacity: 0.25 });
        ctx.shape(waveLayer, "path", { d: pathFromPoints(cosActive), fill: "none", stroke: "#0284c7", "stroke-width": 3.5, "stroke-dasharray": waveMode === "both" ? "7 4" : "" });
      }
      if (waveMode === "tan") {
        let seg = [];
        for (let i = 0; i <= 120; i++) {
          const t = (i / 120) * Math.PI * 2;
          const tv = Math.tan(t);
          if (Math.abs(tv) > 2.2) {
            if (seg.length > 1) ctx.shape(waveLayer, "path", { d: pathFromPoints(seg), fill: "none", stroke: "#6d28d9", "stroke-width": 3 });
            seg = [];
          } else {
            seg.push([waveX0 + (t / (Math.PI * 2)) * waveW, cy - (tv / 2.2) * r]);
          }
        }
        if (seg.length > 1) ctx.shape(waveLayer, "path", { d: pathFromPoints(seg), fill: "none", stroke: "#6d28d9", "stroke-width": 3 });
      }

      // Projection dashed connector from circle height to sine wave point
      const wx = waveX0 + (theta / (Math.PI * 2)) * waveW;
      const wySin = cy - r * Math.sin(theta);
      if (waveMode === "sin" || waveMode === "both") {
        ctx.shape(waveLayer, "line", { x1: px, y1: py, x2: wx, y2: wySin, stroke: "#0f6e56", "stroke-dasharray": "4 4", opacity: 0.65 });
        ctx.shape(waveLayer, "circle", { cx: wx, cy: wySin, r: 6, fill: "#0f6e56", stroke: "#fff", "stroke-width": 2 });
      }
      if (waveMode === "cos" || waveMode === "both") {
        ctx.shape(waveLayer, "circle", { cx: wx, cy: cy - r * Math.cos(theta), r: 5.5, fill: "#0284c7", stroke: "#fff", "stroke-width": 2 });
      }

      moveHandle(angleHandle, px, py);

      const deg = Math.round((theta * 180) / Math.PI);
      const sVal = Math.sin(theta);
      const cVal = Math.cos(theta);
      const tanStr = Math.abs(cVal) < 0.03 ? "undefined (∞)" : fmt(sVal / cVal, 2);

      ctx.status(`θ = ${deg}°  |  sin θ = ${fmt(sVal, 2)}  |  cos θ = ${fmt(cVal, 2)}`);
      addReadout(ctx, [
        ["Angle (θ)", `${deg}° (${fmt(theta / Math.PI, 2)}π rad)`],
        ["sin(θ) [height]", fmt(sVal, 3), "#0f6e56"],
        ["cos(θ) [width]", fmt(cVal, 3), "#0284c7"],
        ["tan(θ) [slope]", tanStr, "#6d28d9"],
        ["sin²θ + cos²θ", fmt(sVal * sVal + cVal * cVal, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "both", label: "sin + cos" },
          { value: "sin", label: "sin θ" },
          { value: "cos", label: "cos θ" },
          { value: "tan", label: "tan θ" },
        ],
        waveMode,
        (v) => {
          waveMode = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("30°", () => {
        theta = Math.PI / 6;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("45°", () => {
        theta = Math.PI / 4;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("90°", () => {
        theta = Math.PI / 2;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("180°", () => {
        theta = Math.PI;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 6. HS: 3D Double-Cone Conic Slicer
  function mountConicSlicer(ctx) {
    const svg = ctx.svg("Double-cone slicer morphing Circle Ellipse Parabola Hyperbola", "0 0 640 400");
    ctx.stage.append(svg);

    // Cone apex at (166, 200), half-angle alpha = 30 deg
    const apexX = 166;
    const apexY = 200;
    const coneHalfDeg = 30;
    let sliceDeg = 18; // 0 = circle, 0<beta<30 = ellipse, 30 = parabola, >30 = hyperbola

    const coneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function handleCoords(deg) {
      const rad = (deg * Math.PI) / 180;
      return [apexX + 94 * Math.cos(rad), apexY + 62 - 94 * Math.sin(rad)];
    }

    const tiltHandle = ctx.handle(handleLayer, ...handleCoords(sliceDeg), {
      color: "#d97706",
      r: 14,
      label: "∠",
      pulse: true,
      attrs: { "aria-label": "Tilt conic cutting plane angle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = Math.max(20, px - apexX);
          const dy = apexY + 62 - py;
          const deg = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 0, 72);
          if (deg !== sliceDeg) {
            sliceDeg = deg;
            ctx.sfx.tone(240 + sliceDeg * 5, 0.05);
            render();
          }
        },
      },
    });

    function conicKind(deg) {
      if (deg <= 2) return { name: "Circle", color: "#0f6e56", e: 0 };
      if (deg < coneHalfDeg - 2) {
        const e = Math.sin((deg * Math.PI) / 180) / Math.sin((coneHalfDeg * Math.PI) / 180);
        return { name: "Ellipse", color: "#0284c7", e };
      }
      if (deg <= coneHalfDeg + 2) return { name: "Parabola", color: "#d97706", e: 1 };
      const e = Math.sin((deg * Math.PI) / 180) / Math.sin((coneHalfDeg * Math.PI) / 180);
      return { name: "Hyperbola", color: "#6d28d9", e };
    }

    function render() {
      coneLayer.replaceChildren();
      curveLayer.replaceChildren();

      // Double cone outline (upper & lower nappes)
      const h = 132;
      const w = h * Math.tan((coneHalfDeg * Math.PI) / 180); // ~76
      ctx.shape(coneLayer, "polygon", {
        points: `${apexX},${apexY} ${apexX - w},${apexY - h} ${apexX + w},${apexY - h}`,
        fill: "#d9effd",
        "fill-opacity": 0.45,
        stroke: "var(--line-strong)",
        "stroke-width": 2,
      });
      ctx.shape(coneLayer, "polygon", {
        points: `${apexX},${apexY} ${apexX - w},${apexY + h} ${apexX + w},${apexY + h}`,
        fill: "#d4f3e5",
        "fill-opacity": 0.45,
        stroke: "var(--line-strong)",
        "stroke-width": 2,
      });
      ctx.shape(coneLayer, "ellipse", { cx: apexX, cy: apexY - h, rx: w, ry: 12, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(coneLayer, "ellipse", { cx: apexX, cy: apexY + h, rx: w, ry: 12, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.6 });

      // Tilted cutting plane through (apexX, apexY + 62)
      const info = conicKind(sliceDeg);
      const rad = (sliceDeg * Math.PI) / 180;
      const pCx = apexX;
      const pCy = apexY + 62;
      const dx = 112 * Math.cos(rad);
      const dy = 112 * Math.sin(rad);
      ctx.shape(coneLayer, "line", {
        x1: pCx - dx,
        y1: pCy + dy,
        x2: pCx + dx,
        y2: pCy - dy,
        stroke: info.color,
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });

      // Cross-section panel on right [318..604]
      const cx2 = 462;
      const cy2 = 200;
      ctx.shape(curveLayer, "rect", {
        x: 318,
        y: 52,
        width: 284,
        height: 296,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(curveLayer, "line", { x1: 334, y1: cy2, x2: 586, y2: cy2, stroke: "var(--line)" });
      ctx.shape(curveLayer, "line", { x1: cx2, y1: 68, x2: cx2, y2: 332, stroke: "var(--line)" });

      if (info.name === "Circle") {
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2, r: 78, fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2, r: 5.5, fill: "#dc5434" });
      } else if (info.name === "Ellipse") {
        const aLen = 104;
        const bLen = aLen * Math.sqrt(Math.max(0.18, 1 - info.e * info.e));
        const fDist = aLen * info.e;
        ctx.shape(curveLayer, "ellipse", { cx: cx2, cy: cy2, rx: aLen, ry: bLen, fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "circle", { cx: cx2 - fDist, cy: cy2, r: 5, fill: "#dc5434" });
        ctx.shape(curveLayer, "circle", { cx: cx2 + fDist, cy: cy2, r: 5, fill: "#dc5434" });
      } else if (info.name === "Parabola") {
        const pts = [];
        for (let u = -94; u <= 94; u += 4) {
          const yy = cy2 + 72 - (u * u) / 52;
          pts.push([cx2 + u, yy]);
        }
        ctx.shape(curveLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2 + 59, r: 5.5, fill: "#dc5434" });
      } else {
        const topBranch = [];
        const botBranch = [];
        const aHyp = 34;
        const bHyp = aHyp * Math.sqrt(Math.max(0.25, info.e * info.e - 1));
        for (let xOff = -88; xOff <= 88; xOff += 4) {
          const yOff = aHyp * Math.sqrt(1 + (xOff * xOff) / (bHyp * bHyp));
          if (cy2 - yOff >= 68) topBranch.push([cx2 + xOff, cy2 - yOff]);
          if (cy2 + yOff <= 332) botBranch.push([cx2 + xOff, cy2 + yOff]);
        }
        ctx.shape(curveLayer, "path", { d: pathFromPoints(topBranch), fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "path", { d: pathFromPoints(botBranch), fill: "none", stroke: info.color, "stroke-width": 4 });
        const fDist = clamp(aHyp * info.e, 38, 118);
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2 - fDist, r: 5, fill: "#dc5434" });
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2 + fDist, r: 5, fill: "#dc5434" });
      }

      ctx.shape(curveLayer, "text", { x: cx2, y: 82, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: info.color }, `${info.name} Cross-Section`);

      const [hx, hy] = handleCoords(sliceDeg);
      moveHandle(tiltHandle, hx, hy, info.color);

      ctx.status(`Slice angle β = ${sliceDeg}° (cone α = ${coneHalfDeg}°) → ${info.name}`);
      addReadout(ctx, [
        ["Conic Shape", info.name, info.color],
        ["Plane Tilt (β)", `${sliceDeg}° (vs α = ${coneHalfDeg}°)`],
        ["Eccentricity (e)", fmt(info.e, 2)],
        ["Red Dots", info.name === "Circle" ? "Center (F₁=F₂)" : "Foci (F)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⭕ Circle", () => {
        sliceDeg = 0;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("🥚 Ellipse", () => {
        sliceDeg = 18;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-sky" }),
      ctx.btn("🏹 Parabola", () => {
        sliceDeg = 30;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-amber" }),
      ctx.btn("⏳ Hyperbola", () => {
        sliceDeg = 54;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-violet" }),
    ]);

    render();
  }

  // 7. UG: Exponentials, Logarithms & y = x Mirror
  function mountExpLogMirror(ctx) {
    const svg = ctx.svg("Exponential y = b^x mirrored across y = x to log_b(x)", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 250;
    const oy = 250;
    const scale = 34; // x in [-3, 7], y in [-3, 6]
    const toPx = (x, y) => [ox + x * scale, oy - y * scale];

    let base = 2;
    let u = 1.5;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ptHandle = ctx.handle(handleLayer, ...toPx(u, Math.pow(base, u)), {
      color: "#0f6e56",
      r: 13,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag exponential sample point along y = b^x" },
      onDrag: {
        onMove: (px) => {
          const nextU = clamp(Math.round(((px - ox) / scale) * 4) / 4, -2, 2.5);
          if (nextU !== u) {
            u = nextU;
            ctx.sfx.tone(240 + Math.pow(base, u) * 35, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      curveLayer.replaceChildren();

      for (let gx = -5; gx <= 9; gx++) {
        const [px] = toPx(gx, 0);
        if (px < 40 || px > 600) continue;
        ctx.shape(gridLayer, "line", {
          x1: px,
          y1: 36,
          x2: px,
          y2: 362,
          stroke: gx === 0 ? "var(--ink)" : "var(--line)",
          "stroke-width": gx === 0 ? 2 : 1,
          opacity: gx === 0 ? 0.5 : 0.65,
        });
      }
      for (let gy = -3; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        if (py < 36 || py > 362) continue;
        ctx.shape(gridLayer, "line", {
          x1: 40,
          y1: py,
          x2: 600,
          y2: py,
          stroke: gy === 0 ? "var(--ink)" : "var(--line)",
          "stroke-width": gy === 0 ? 2 : 1,
          opacity: gy === 0 ? 0.5 : 0.65,
        });
      }

      // Mirror y = x
      ctx.shape(curveLayer, "line", {
        x1: toPx(-3, -3)[0],
        y1: toPx(-3, -3)[1],
        x2: toPx(6, 6)[0],
        y2: toPx(6, 6)[1],
        stroke: "var(--muted)",
        "stroke-width": 2,
        "stroke-dasharray": "6 5",
      });
      ctx.shape(curveLayer, "text", { x: toPx(5.2, 5.6)[0], y: toPx(5.2, 5.6)[1], "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, "y = x mirror");

      // Exponential y = b^x
      const expPts = [];
      for (let xx = -4.5; xx <= 4.5; xx += 0.08) {
        const yy = Math.pow(base, xx);
        if (yy <= 6.2) expPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(expPts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });

      // Logarithm y = log_b(x)
      const logPts = [];
      for (let xx = 0.06; xx <= 9.5; xx += 0.1) {
        const yy = Math.log(xx) / Math.log(base);
        if (yy >= -3.1 && yy <= 6.2) logPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(logPts), fill: "none", stroke: "#6d28d9", "stroke-width": 4 });

      const yVal = Math.pow(base, u);
      const [px1, py1] = toPx(u, clamp(yVal, -3, 6));
      const [px2, py2] = toPx(clamp(yVal, -4, 9.5), u);

      // Reflection connector
      ctx.shape(curveLayer, "line", { x1: px1, y1: py1, x2: px2, y2: py2, stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(curveLayer, "circle", { cx: px2, cy: py2, r: 7, fill: "#6d28d9", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(curveLayer, "text", { x: px2 + 10, y: py2 + 4, "font-size": 12, "font-weight": 800, fill: "#6d28d9" }, `(${fmt(yVal, 2)}, ${fmt(u, 2)})`);

      moveHandle(ptHandle, px1, py1);

      ctx.status(`P = (${fmt(u, 2)}, ${fmt(yVal, 2)}) on bˣ  ↔  (${fmt(yVal, 2)}, ${fmt(u, 2)}) on log_b(x)`);
      addReadout(ctx, [
        ["Base (b)", base === Math.E ? "e ≈ 2.72" : fmt(base, 1)],
        ["Exponential bˣ", `(${fmt(u, 2)}, ${fmt(yVal, 2)})`, "#0f6e56"],
        ["Logarithm log_b", `(${fmt(yVal, 2)}, ${fmt(u, 2)})`, "#6d28d9"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1.5", label: "b = 1.5" },
          { value: "2", label: "b = 2" },
          { value: String(Math.E), label: "b = e" },
          { value: "3", label: "b = 3" },
        ],
        String(base),
        (v) => {
          base = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 8. UG: Polar Roses, Lissajous & Parametric Curves
  function mountPolarLissajous(ctx) {
    const svg = ctx.svg("Polar rose and Lissajous parametric curves", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 320;
    const cy = 200;
    const R = 148;

    let mode = "rose"; // rose | lissajous
    let paramK = 3; // petals k or freq ratio a/b
    let phase = Math.PI / 4;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tunerHandle = ctx.handle(handleLayer, cx + R * Math.cos(phase), cy - R * Math.sin(phase), {
      color: "#6d28d9",
      r: 13,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag phase and petal parameter handle" },
      onDrag: {
        onMove: (px, py) => {
          phase = Math.atan2(cy - py, px - cx);
          ctx.sfx.tone(260 + (Math.cos(phase) + 1) * 120, 0.05);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      // Polar rings & axes
      for (const ring of [0.33, 0.66, 1]) {
        ctx.shape(bgLayer, "circle", {
          cx,
          cy,
          r: R * ring,
          fill: "none",
          stroke: "var(--line)",
          "stroke-dasharray": ring < 1 ? "4 4" : "",
        });
      }
      ctx.shape(bgLayer, "line", { x1: cx - R - 18, y1: cy, x2: cx + R + 18, y2: cy, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: cx, y1: cy - R - 18, x2: cx, y2: cy + R + 18, stroke: "var(--line-strong)" });

      const pts = [];
      if (mode === "rose") {
        const steps = 260;
        const maxT = Math.PI * 2;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * maxT;
          const rVal = R * Math.cos(paramK * (t - phase));
          pts.push([cx + rVal * Math.cos(t), cy - rVal * Math.sin(t)]);
        }
        ctx.shape(curveLayer, "path", {
          d: pathFromPoints(pts),
          fill: "#0f6e56",
          "fill-opacity": 0.14,
          stroke: "#0f6e56",
          "stroke-width": 3.5,
        });
        const petals = paramK % 2 === 0 ? paramK * 2 : paramK;
        ctx.status(`Polar Rose r = cos(${paramK}(θ − φ)) → ${petals} petals!`);
        addReadout(ctx, [
          ["Equation", `r = cos(${paramK}(θ − φ))`],
          ["Petals", `${petals} petals`],
          ["Rotation φ", `${Math.round((phase * 180) / Math.PI)}°`, "#6d28d9"],
        ]);
      } else {
        const aFreq = paramK;
        const bFreq = paramK === 2 ? 3 : paramK === 3 ? 4 : paramK === 4 ? 5 : 2;
        for (let i = 0; i <= 280; i++) {
          const t = (i / 280) * Math.PI * 2;
          const x = cx + R * Math.sin(aFreq * t + phase);
          const y = cy - R * Math.sin(bFreq * t);
          pts.push([x, y]);
        }
        ctx.shape(curveLayer, "path", {
          d: pathFromPoints(pts),
          fill: "none",
          stroke: "#0284c7",
          "stroke-width": 3.5,
        });
        ctx.status(`Lissajous (${aFreq}:${bFreq}) phase δ = ${Math.round((phase * 180) / Math.PI)}°`);
        addReadout(ctx, [
          ["Parametric", `x = sin(${aFreq}t + δ), y = sin(${bFreq}t)`],
          ["Freq Ratio", `${aFreq} : ${bFreq}`],
          ["Phase δ", `${Math.round((phase * 180) / Math.PI)}°`, "#6d28d9"],
        ]);
      }

      moveHandle(tunerHandle, cx + R * Math.cos(phase), cy - R * Math.sin(phase));
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "rose", label: "🌸 Polar Rose" },
          { value: "lissajous", label: "〰 Lissajous" },
        ],
        mode,
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "k = 2" },
          { value: "3", label: "k = 3" },
          { value: "4", label: "k = 4" },
          { value: "5", label: "k = 5" },
        ],
        String(paramK),
        (v) => {
          paramK = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 9. MS: ε–δ Limit Microscope
  function mountEpsilonDelta(ctx) {
    const svg = ctx.svg("Epsilon delta limit microscope", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 80;
    const oy = 330;
    const sx = 120; // x in [0, 4.2]
    const sy = 56; // y in [0, 5.2]
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    const x0 = 2.0;
    let eps = 0.8;
    let delta = 0.45;
    let jumpMode = false;

    const bandLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function f(x) {
      if (!jumpMode) return 0.55 * x * x + 0.4; // continuous at x=2 -> L = 2.6
      return x < x0 ? 0.55 * x * x + 0.1 : 0.55 * x * x + 1.1; // jump of 1.0 at x=2
    }

    const L = jumpMode ? 2.8 : f(x0);

    const deltaHandle = ctx.handle(handleLayer, toPx(x0 + delta, 0)[0], oy - 16, {
      color: "#0284c7",
      r: 13,
      label: "δ",
      pulse: true,
      attrs: { "aria-label": "Drag delta half-width window" },
      onDrag: {
        onMove: (px) => {
          const nextD = clamp(Math.round(((px - ox) / sx - x0) * 20) / 20, 0.05, 1.2);
          if (nextD !== delta) {
            delta = nextD;
            ctx.sfx.tone(240 + (1.3 - delta) * 220, 0.05);
            render();
          }
        },
      },
    });

    const epsHandle = ctx.handle(handleLayer, ox + 16, toPx(0, L + eps)[1], {
      color: "#d97706",
      r: 12,
      label: "ε",
      attrs: { "aria-label": "Drag epsilon target band height" },
      onDrag: {
        onMove: (_px, py) => {
          const nextE = clamp(Math.round(((oy - py) / sy - (jumpMode ? 2.8 : 2.6)) * 20) / 20, 0.2, 1.4);
          if (nextE !== eps) {
            eps = nextE;
            ctx.sfx.tone(300 + eps * 150, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      bandLayer.replaceChildren();
      curveLayer.replaceChildren();

      const LVal = jumpMode ? 2.8 : 2.6;

      // Axes
      ctx.shape(bandLayer, "line", { x1: ox, y1: 36, x2: ox, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(bandLayer, "line", { x1: ox, y1: oy, x2: 590, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });

      // Check whether all sampled points in (x0-delta, x0+delta) land inside (L-eps, L+eps)
      let inside = true;
      for (let i = -30; i <= 30; i++) {
        if (i === 0) continue;
        const xx = x0 + (i / 30) * delta;
        if (Math.abs(f(xx) - LVal) >= eps) {
          inside = false;
          break;
        }
      }

      // Epsilon horizontal band
      const [, yTop] = toPx(0, LVal + eps);
      const [, yBot] = toPx(0, Math.max(0, LVal - eps));
      ctx.shape(bandLayer, "rect", {
        x: ox,
        y: yTop,
        width: 500,
        height: Math.max(6, yBot - yTop),
        fill: "#fde9c6",
        "fill-opacity": 0.55,
      });

      // Delta vertical band
      const [xLeft] = toPx(x0 - delta, 0);
      const [xRight] = toPx(x0 + delta, 0);
      ctx.shape(bandLayer, "rect", {
        x: xLeft,
        y: 38,
        width: Math.max(6, xRight - xLeft),
        height: oy - 38,
        fill: inside ? "#d4f3e0" : "#ffe4d6",
        "fill-opacity": 0.55,
      });

      // Overlap box
      ctx.shape(bandLayer, "rect", {
        x: xLeft,
        y: yTop,
        width: Math.max(6, xRight - xLeft),
        height: Math.max(6, yBot - yTop),
        fill: "none",
        stroke: inside ? "#15803d" : "#dc5434",
        "stroke-width": 2.5,
      });

      // Plot function
      if (!jumpMode) {
        const pts = [];
        for (let xx = 0.1; xx <= 3.8; xx += 0.06) {
          const yy = f(xx);
          if (yy <= 5.2) pts.push(toPx(xx, yy));
        }
        ctx.shape(curveLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
      } else {
        const leftPts = [];
        const rightPts = [];
        for (let xx = 0.1; xx < x0; xx += 0.05) leftPts.push(toPx(xx, f(xx)));
        for (let xx = x0 + 0.02; xx <= 3.8; xx += 0.05) {
          const yy = f(xx);
          if (yy <= 5.2) rightPts.push(toPx(xx, yy));
        }
        ctx.shape(curveLayer, "path", { d: pathFromPoints(leftPts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
        ctx.shape(curveLayer, "path", { d: pathFromPoints(rightPts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
        const [jx, jy1] = toPx(x0, 0.55 * x0 * x0 + 0.1);
        const [, jy2] = toPx(x0, 0.55 * x0 * x0 + 1.1);
        ctx.shape(curveLayer, "circle", { cx: jx, cy: jy1, r: 5.5, fill: "#fff", stroke: "#0f6e56", "stroke-width": 2.5 });
        ctx.shape(curveLayer, "circle", { cx: jx, cy: jy2, r: 5.5, fill: "#0f6e56" });
      }

      moveHandle(deltaHandle, xRight, oy - 16);
      moveHandle(epsHandle, ox + 16, yTop);

      ctx.status(
        inside
          ? `✅ Continuous win! Every x within δ = ${fmt(delta, 2)} stays inside ε = ${fmt(eps, 2)}!`
          : jumpMode
            ? `⚠️ Jump gap! No matter how tiny δ gets, the jump escapes small ε!`
            : `❌ Too wide! Shrink δ below ${fmt(delta, 2)} so the curve fits inside the ε box.`,
        inside ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Tolerance ε", fmt(eps, 2), "#d97706"],
        ["Window δ", fmt(delta, 2), "#0284c7"],
        ["Proof Status", inside ? "Inside ε-box ✓" : "Escapes ε-box ✗", inside ? "#15803d" : "#dc5434"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "smooth", label: "Smooth Curve" },
          { value: "jump", label: "Jump Gap" },
        ],
        jumpMode ? "jump" : "smooth",
        (v) => {
          jumpMode = v === "jump";
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Shrink δ ÷ 2", () => {
        delta = clamp(Number((delta / 2).toFixed(2)), 0.05, 1.2);
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-sky" }),
      ctx.btn("Tighten ε", () => {
        eps = clamp(Number((eps - 0.15).toFixed(2)), 0.2, 1.4);
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 10. MS: Fourier Harmonic Wave Synthesizer
  function mountFourierSynth(ctx) {
    const svg = ctx.svg("Fourier harmonic wave synthesizer", "0 0 640 400");
    ctx.stage.append(svg);

    let preset = "square"; // square | sawtooth | triangle
    let maxN = 5;
    let enabled = [true, false, true, false, true, false, true];
    let probeX = Math.PI * 0.5;

    const waveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const specLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 56;
    const w = 528;
    const cy = 148;
    const amp = 78;

    function coeffsFor(mode) {
      const arr = [];
      for (let n = 1; n <= 7; n++) {
        if (mode === "square") arr.push(n % 2 === 1 ? 1 / n : 0);
        else if (mode === "sawtooth") arr.push((n % 2 === 1 ? 1 : -1) / n);
        else arr.push(n % 2 === 1 ? (n % 4 === 1 ? 1 : -1) / (n * n) : 0);
      }
      return arr;
    }

    function applyPreset(mode) {
      preset = mode;
      const c = coeffsFor(mode);
      enabled = c.map((v, i) => Math.abs(v) > 1e-6 && i + 1 <= maxN);
    }

    function evalWave(t) {
      const c = coeffsFor(preset);
      let sum = 0;
      for (let i = 0; i < 7; i++) {
        if (enabled[i]) sum += c[i] * Math.sin((i + 1) * t);
      }
      return sum;
    }

    const probeHandle = ctx.handle(handleLayer, x0 + (probeX / (Math.PI * 2)) * w, cy - amp * evalWave(probeX), {
      color: "#d97706",
      r: 12,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag time probe along Fourier wave" },
      onDrag: {
        onMove: (px) => {
          probeX = clamp(((px - x0) / w) * Math.PI * 2, 0, Math.PI * 2);
          ctx.sfx.tone(240 + (evalWave(probeX) + 1) * 140, 0.05);
          render();
        },
      },
    });

    const harmonicBtns = [];
    const hGrid = ctx.E("div", { class: "hsm-harmonic-grid" });
    for (let n = 1; n <= 7; n++) {
      const b = ctx.btn(`n=${n}`, () => {
        enabled[n - 1] = !enabled[n - 1];
        ctx.sfx.pop();
        render();
      });
      harmonicBtns.push(b);
      hGrid.append(b);
    }

    function render() {
      waveLayer.replaceChildren();
      specLayer.replaceChildren();

      const c = coeffsFor(preset);
      harmonicBtns.forEach((b, i) => {
        b.classList.toggle("is-active", enabled[i]);
        b.setAttribute("aria-pressed", String(enabled[i]));
      });

      // Wave box
      ctx.shape(waveLayer, "rect", {
        x: x0 - 10,
        y: 44,
        width: w + 20,
        height: 208,
        rx: 18,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      ctx.shape(waveLayer, "line", { x1: x0, y1: cy, x2: x0 + w, y2: cy, stroke: "var(--line-strong)" });

      // Ideal target outline
      const idealPts = [];
      for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * Math.PI * 2;
        let ideal = 0;
        if (preset === "square") ideal = t < Math.PI ? Math.PI / 4 : -Math.PI / 4;
        else if (preset === "sawtooth") ideal = (Math.PI - t) * 0.35;
        else ideal = Math.abs(((t / Math.PI) % 2) - 1) * -1.5 + 0.75;
        idealPts.push([x0 + (i / 140) * w, cy - amp * ideal]);
      }
      ctx.shape(waveLayer, "path", {
        d: pathFromPoints(idealPts),
        fill: "none",
        stroke: "var(--muted)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4",
        opacity: 0.55,
      });

      // Individual active harmonics faintly + summed wave
      const sumPts = [];
      for (let i = 0; i <= 160; i++) {
        const t = (i / 160) * Math.PI * 2;
        sumPts.push([x0 + (i / 160) * w, cy - amp * evalWave(t)]);
      }
      ctx.shape(waveLayer, "path", {
        d: pathFromPoints(sumPts),
        fill: "none",
        stroke: "#0f6e56",
        "stroke-width": 4,
      });

      const px = x0 + (probeX / (Math.PI * 2)) * w;
      const py = cy - amp * evalWave(probeX);
      moveHandle(probeHandle, px, py);

      // Harmonic spectrum bars at bottom [268..356]
      ctx.shape(specLayer, "rect", {
        x: x0 - 10,
        y: 266,
        width: w + 20,
        height: 92,
        rx: 16,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      for (let i = 0; i < 7; i++) {
        const bx = x0 + 28 + i * 70;
        const barH = Math.abs(c[i]) * 58;
        const active = enabled[i];
        ctx.shape(specLayer, "rect", {
          x: bx,
          y: 336 - Math.max(4, barH),
          width: 34,
          height: Math.max(4, barH),
          rx: 6,
          fill: active ? "#6d28d9" : "var(--line-strong)",
          opacity: active ? 0.88 : 0.35,
        });
        ctx.shape(
          specLayer,
          "text",
          { x: bx + 17, y: 351, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 },
          `n=${i + 1}`,
        );
      }

      const activeList = enabled
        .map((on, i) => (on ? `n=${i + 1}` : null))
        .filter(Boolean)
        .join(", ");

      ctx.status(`Active harmonics: ${activeList || "none"} — tap n=1..7 to sculpt the wave!`);
      addReadout(ctx, [
        ["Wave Target", preset[0].toUpperCase() + preset.slice(1)],
        ["Active Modes", activeList || "None", "#6d28d9"],
        ["Probe f(t)", fmt(evalWave(probeX), 3), "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "square", label: "Square" },
          { value: "sawtooth", label: "Sawtooth" },
          { value: "triangle", label: "Triangle" },
        ],
        preset,
        (v) => {
          applyPreset(v);
          render();
        },
      ),
    ]);
    ctx.controls.append(hGrid);

    applyPreset("square");
    render();
  }

  // 11. PhD: Spherical & Hyperbolic (cosh/sinh) Trig
  function mountSphericalHyperbolic(ctx) {
    const svg = ctx.svg("Hyperbolic catenary and spherical trigonometry", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "catenary"; // catenary | spherical
    let param = 1.6; // catenary parameter a OR spherical colatitude/sweep

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dragKnob = ctx.handle(handleLayer, 320, 220, {
      color: "#d97706",
      r: 14,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag hyperbolic sag or spherical arc handle" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "catenary") {
            const nextA = clamp(Math.round(((310 - py) / 72) * 10) / 10, 0.7, 2.8);
            if (nextA !== param) {
              param = nextA;
              ctx.sfx.tone(240 + param * 90, 0.05);
              render();
            }
          } else {
            const nextArc = clamp(Math.round(((px - 220) / 120) * 10) / 10, 0.5, 2.5);
            if (nextArc !== param) {
              param = nextArc;
              ctx.sfx.tone(240 + param * 90, 0.05);
              render();
            }
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      if (mode === "catenary") {
        const ox = 320;
        const baseY = 310;
        const sx = 68;
        const sy = 44;

        // Towers
        ctx.shape(drawLayer, "line", { x1: ox - 2 * sx, y1: 72, x2: ox - 2 * sx, y2: 342, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "line", { x1: ox + 2 * sx, y1: 72, x2: ox + 2 * sx, y2: 342, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

        // Catenary y = a cosh(x/a) shifted so endpoints match span
        const catPts = [];
        const parPts = [];
        const endH = param * Math.cosh(2 / param);
        for (let xx = -2; xx <= 2.01; xx += 0.08) {
          const yc = param * Math.cosh(xx / param);
          const yp = param + ((endH - param) / 4) * xx * xx;
          catPts.push([ox + xx * sx, clamp(baseY - yc * sy, 52, 342)]);
          parPts.push([ox + xx * sx, clamp(baseY - yp * sy, 52, 342)]);
        }

        ctx.shape(drawLayer, "path", {
          d: pathFromPoints(parPts),
          fill: "none",
          stroke: "var(--muted)",
          "stroke-width": 2.2,
          "stroke-dasharray": "6 5",
        });
        ctx.shape(drawLayer, "path", {
          d: pathFromPoints(catPts),
          fill: "none",
          stroke: "#0f6e56",
          "stroke-width": 4.5,
        });

        const midY = clamp(baseY - param * sy, 70, 320);
        moveHandle(dragKnob, ox, midY);

        const tensionRatio = Math.sinh(2 / param);
        ctx.status(`Catenary y = ${fmt(param, 1)}·cosh(x/${fmt(param, 1)}) vs dashed parabola`);
        addReadout(ctx, [
          ["Shape Law", `y = ${fmt(param, 1)} cosh(x/${fmt(param, 1)})`],
          ["Slope at Tower", `sinh(2/a) = ${fmt(tensionRatio, 2)}`, "#0f6e56"],
          ["Arc Identity", "cosh²u − sinh²u = 1"],
        ]);
      } else {
        const cx = 320;
        const cy = 200;
        const R = 136;

        ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "#d9effd", "fill-opacity": 0.35, stroke: "#0284c7", "stroke-width": 2.5 });
        ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R, ry: 34, fill: "none", stroke: "#0284c7", "stroke-dasharray": "5 4", opacity: 0.6 });

        // Spherical triangle from North Pole to two equator points separated by dLambda
        const dLam = clamp((param - 0.3) * 0.65, 0.25, 1.55); // radians
        const pole = [cx, cy - R];
        const leftEq = [cx - R * Math.sin(dLam * 0.6), cy + 28 * Math.cos(dLam * 0.4)];
        const rightEq = [cx + R * Math.sin(dLam * 0.6), cy + 28 * Math.cos(dLam * 0.4)];

        const leftArc = `M ${pole[0]} ${pole[1]} Q ${cx - R * 0.72 * Math.sin(dLam * 0.6)} ${cy - R * 0.25} ${leftEq[0]} ${leftEq[1]}`;
        const rightArc = `M ${pole[0]} ${pole[1]} Q ${cx + R * 0.72 * Math.sin(dLam * 0.6)} ${cy - R * 0.25} ${rightEq[0]} ${rightEq[1]}`;
        const eqArc = `M ${leftEq[0]} ${leftEq[1]} Q ${cx} ${cy + 36} ${rightEq[0]} ${rightEq[1]}`;

        ctx.shape(drawLayer, "path", { d: leftArc, fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
        ctx.shape(drawLayer, "path", { d: rightArc, fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
        ctx.shape(drawLayer, "path", { d: eqArc, fill: "none", stroke: "#6d28d9", "stroke-width": 4 });

        moveHandle(dragKnob, rightEq[0], rightEq[1]);

        const poleDeg = Math.round((dLam * 180) / Math.PI);
        const sumDeg = 90 + 90 + poleDeg;
        ctx.status(`Spherical triangle: 90° + 90° + ${poleDeg}° = ${sumDeg}° (excess +${poleDeg}°)`);
        addReadout(ctx, [
          ["Vertex Angles", `90° + 90° + ${poleDeg}°`],
          ["Angle Sum", `${sumDeg}° (> 180°!)`, "#6d28d9"],
          ["Spherical Excess", `${poleDeg}° = Area / R²`, "#0f6e56"],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "catenary", label: "⛓️ Hyperbolic Catenary" },
          { value: "spherical", label: "🌐 Spherical Trig" },
        ],
        mode,
        (v) => {
          mode = v;
          param = v === "catenary" ? 1.6 : 1.5;
          render();
        },
      ),
    ]);

    render();
  }

  // 12. PhD: Orthogonal Chebyshev & Legendre Polynomials
  function mountOrthogonalPolys(ctx) {
    const svg = ctx.svg("Orthogonal Chebyshev and Legendre polynomials with L2 overlap", "0 0 640 400");
    ctx.stage.append(svg);

    let basis = "chebyshev"; // chebyshev | legendre
    let degM = 2;
    let degN = 3;
    let probeX = 0.5;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const barLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const oy = 172;
    const sx = 210; // x in [-1, 1] -> [110, 530]
    const sy = 96; // y in [-1, 1] -> [76, 268]
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    function evalPoly(kind, n, x) {
      if (kind === "chebyshev") {
        if (n === 0) return 1;
        if (n === 1) return x;
        let t0 = 1;
        let t1 = x;
        for (let k = 2; k <= n; k++) {
          const t2 = 2 * x * t1 - t0;
          t0 = t1;
          t1 = t2;
        }
        return t1;
      }
      if (n === 0) return 1;
      if (n === 1) return x;
      let p0 = 1;
      let p1 = x;
      for (let k = 2; k <= n; k++) {
        const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      return p1;
    }

    function innerProduct(kind, m, n) {
      const steps = 200;
      let sum = 0;
      for (let i = 1; i < steps; i++) {
        const x = -1 + (2 * i) / steps;
        const w = kind === "chebyshev" ? 1 / Math.sqrt(Math.max(0.004, 1 - x * x)) : 1;
        sum += w * evalPoly(kind, m, x) * evalPoly(kind, n, x) * (2 / steps);
      }
      return Math.abs(sum) < 0.04 && m !== n ? 0 : sum;
    }

    const xProbe = ctx.handle(handleLayer, ...toPx(probeX, evalPoly(basis, degN, probeX)), {
      color: "#d97706",
      r: 12,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag x probe across interval [-1, 1]" },
      onDrag: {
        onMove: (px) => {
          const nx = clamp(Math.round(((px - ox) / sx) * 20) / 20, -1, 1);
          if (nx !== probeX) {
            probeX = nx;
            ctx.sfx.tone(260 + (evalPoly(basis, degN, probeX) + 1) * 120, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      barLayer.replaceChildren();

      // Plot frame
      ctx.shape(plotLayer, "rect", {
        x: 78,
        y: 48,
        width: 484,
        height: 244,
        rx: 18,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      ctx.shape(plotLayer, "line", { x1: ox - sx - 12, y1: oy, x2: ox + sx + 12, y2: oy, stroke: "var(--line-strong)" });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 64, x2: ox, y2: 278, stroke: "var(--line-strong)" });

      // Curves P_m and P_n
      const ptsM = [];
      const ptsN = [];
      for (let i = 0; i <= 140; i++) {
        const x = -1 + (2 * i) / 140;
        ptsM.push(toPx(x, evalPoly(basis, degM, x)));
        ptsN.push(toPx(x, evalPoly(basis, degN, x)));
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsM), fill: "none", stroke: "#0284c7", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsN), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });

      // Chebyshev nodes for degree n
      if (basis === "chebyshev" && degN > 0) {
        for (let k = 1; k <= degN; k++) {
          const rk = Math.cos(((2 * k - 1) * Math.PI) / (2 * degN));
          const [zx, zy] = toPx(rk, 0);
          ctx.shape(plotLayer, "circle", { cx: zx, cy: zy, r: 5.5, fill: "#6d28d9", stroke: "#fff", "stroke-width": 1.8 });
        }
      }

      const [hx, hy] = toPx(probeX, evalPoly(basis, degN, probeX));
      moveHandle(xProbe, hx, hy);

      // L2 inner product overlap bar [78..562, y: 306..364]
      const ip = innerProduct(basis, degM, degN);
      ctx.shape(barLayer, "rect", {
        x: 78,
        y: 306,
        width: 484,
        height: 54,
        rx: 14,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      const sym = basis === "chebyshev" ? "T" : "P";
      ctx.shape(
        barLayer,
        "text",
        { x: 96, y: 338, "font-size": 13.5, "font-weight": 800 },
        `⟨${sym}_${degM}, ${sym}_${degN}⟩ = ${fmt(ip, 2)}`,
      );
      const barFrac = clamp(Math.abs(ip) / 3.2, 0, 1);
      ctx.shape(barLayer, "rect", { x: 266, y: 324, width: 274, height: 18, rx: 9, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(barLayer, "rect", {
        x: 266,
        y: 324,
        width: Math.max(6, barFrac * 274),
        height: 18,
        rx: 9,
        fill: ip === 0 ? "#15803d" : "#0f6e56",
      });

      ctx.status(
        degM !== degN
          ? `Orthogonal! ⟨${sym}_${degM}, ${sym}_${degN}⟩ = 0.00 across [-1, 1]`
          : `Self-norm ⟨${sym}_${degN}, ${sym}_${degN}⟩ = ${fmt(ip, 2)}`,
        degM !== degN ? "good" : "",
      );
      addReadout(ctx, [
        ["Basis", basis === "chebyshev" ? "Chebyshev T_n(x)" : "Legendre P_n(x)"],
        ["Degrees (m, n)", `m = ${degM}, n = ${degN}`],
        [`${sym}_${degN}(${fmt(probeX, 2)})`, fmt(evalPoly(basis, degN, probeX), 3), "#0f6e56"],
        ["L² Inner Product", fmt(ip, 2), degM !== degN ? "#15803d" : "#0284c7"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "chebyshev", label: "Chebyshev T_n" },
          { value: "legendre", label: "Legendre P_n" },
        ],
        basis,
        (v) => {
          basis = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Cycle m", () => {
        degM = (degM + 1) % 5;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-sky" }),
      ctx.btn("Cycle n", () => {
        degN = (degN + 1) % 5;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  S.create({
    id: "high_school_math",
    title: "Graph Garden",
    icon: "🌱",
    subtitle: "Coordinates, linear rules, trig waves, conics & Fourier harmonics.",
    help: "Tap squares, drag glowing handles right on the stage, and switch tiers from 3–6 all the way to PhD!",
    chapters: [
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
          summary:
            "Every square in the garden has a two-number address (x, y). The first number tells how many steps across; the second tells how many steps up.",
          formula: "(x, y) = (across, up)",
          note: "Tap any square to stamp its coordinates and follow the arrow hints.",
        },
        mount: (ctx) => mountCoordinateGarden(wrapCtx(ctx)),
      },
      {
        id: "chance",
        tier: "3-6",
        icon: "🎲",
        title: "Chance Token Bag",
        prompt: "Tap the drawstring bag or any token to draw, put it back, and watch the bars race!",
        speech: {
          en: "Pull a token from the bag, put it back, and watch chance come alive!",
          fr: "Tire un jeton du sac, remets-le dedans et observe les chances !",
          zh: "从袋子里摸出一颗彩球再放回，观察概率条形图怎么变化！",
          yue: "喺袋入面抽一粒波再放返入去，睇下機會率點樣變化！",
        },
        biggerIdea: {
          summary:
            "Each token in the bag has the same chance of being picked. With replacement, a few draws can surprise you, while many draws settle close to the expected fraction.",
          formula: "P(Red) = Red Tokens / Total Tokens",
          note: "Change the red/blue mix and tap ×10 Draws to watch the Law of Large Numbers.",
        },
        mount: (ctx) => mountChanceTokens(wrapCtx(ctx)),
      },
      {
        id: "linear-graph",
        tier: "7-12",
        icon: "📈",
        title: "Linear Rules y = mx + b",
        prompt: "Drag b (start), m (slope), and x right on the 4-quadrant graph!",
        speech: {
          en: "Start at b and climb by slope m for every step across!",
          fr: "Pars de l'ordonnée b et monte selon la pente m à chaque pas !",
          zh: "从截距 b 出发，每向右走一步就按斜率 m 升高或下降！",
          yue: "由截距 b 出發，每向右行一步就跟住斜率 m 上落！",
        },
        biggerIdea: {
          summary:
            "A straight line obeys one steady rule: start at height b when x = 0, and add m to y each time x grows by 1.",
          formula: "y = m·x + b",
          note: "Negative m tilts the line downhill; m = 0 makes a flat horizontal line.",
        },
        mount: (ctx) => mountLinearRules(wrapCtx(ctx)),
      },
      {
        id: "function-transforms",
        tier: "7-12",
        icon: "✨",
        title: "Function Transformations",
        prompt: "Drag the vertex V and stretch knob a to morph the curve across the plane!",
        speech: {
          en: "Shift left, right, up, or down — then stretch or flip the whole curve upside down!",
          fr: "Décale la courbe dans le plan puis étire-la ou retourne-la !",
          zh: "拖动顶点平移整条曲线，再拉动缩放点把图像拉高或翻转！",
          yue: "拖動頂點移動成條曲線，再拉動縮放點拉高或者反轉佢！",
        },
        biggerIdea: {
          summary:
            "Every function family shares the same geometric skeleton: h slides horizontally, k slides vertically, and a scales or reflects across the axis.",
          formula: "y = a·f(x − h) + k",
          note: "Compare the solid transformed curve against the dashed parent f(x).",
        },
        mount: (ctx) => mountFunctionTransforms(wrapCtx(ctx)),
      },
      {
        id: "unit-circle-waves",
        tier: "hs",
        icon: "🌊",
        title: "Unit Circle & Trig Waves",
        prompt: "Drag θ around the unit circle to unroll live sine, cosine, and tangent waves!",
        speech: {
          en: "Spin around the circle and watch height unroll into a smooth sine wave!",
          fr: "Fais tourner l'angle sur le cercle trigonométrique et déroule les ondes sinus et cosinus !",
          zh: "沿单位圆转动角度 θ，把纵坐标展开成平滑的正弦和余弦波！",
          yue: "沿住單位圓轉動角度 θ，將高度展開成平滑嘅正弦同餘弦波！",
        },
        biggerIdea: {
          summary:
            "On a circle of radius 1, every point sits at (cos θ, sin θ). By Pythagoras, their squares always sum to 1, and plotting θ horizontally unrolls circular spin into waves.",
          formula: "sin²θ + cos²θ = 1,   tan θ = sin θ / cos θ",
          note: "Notice cos θ leads sin θ by 90° (π/2 radians).",
        },
        mount: (ctx) => mountUnitCircleWaves(wrapCtx(ctx)),
      },
      {
        id: "conic-slicer",
        tier: "hs",
        icon: "🔦",
        title: "Double-Cone Conic Slicer",
        prompt: "Tilt the cutting plane across the double cone to morph all four conics!",
        speech: {
          en: "Slice a double cone flat for a circle, tilt for an ellipse, match the slope for a parabola, or go steeper for a hyperbola!",
          fr: "Coupe le cône pour obtenir cercle, ellipse, parabole ou hyperbole !",
          zh: "倾斜截面角度，依次切出圆、椭圆、抛物线和双曲线！",
          yue: "傾斜截面角度，依次切出圓形、橢圓、拋物線同雙曲線！",
        },
        biggerIdea: {
          summary:
            "Apollonius discovered that circles, ellipses, parabolas, and hyperbolas are all shadows of one 3D cone cut at different tilt angles β relative to the cone angle α.",
          formula: "e = sin(β) / sin(α)   (e=0 circle, e<1 ellipse, e=1 parabola, e>1 hyperbola)",
          note: "Match β = 30° to hit the exact parabolic boundary.",
        },
        mount: (ctx) => mountConicSlicer(wrapCtx(ctx)),
      },
      {
        id: "exp-log-mirror",
        tier: "ug",
        icon: "🦋",
        title: "Exponentials & Log Mirror",
        prompt: "Drag P along bˣ and watch its inverse mirror across the y = x line!",
        speech: {
          en: "Exponentials and logarithms are mirror twins across the diagonal line y equals x!",
          fr: "L'exponentielle et le logarithme sont symétriques par rapport à la droite y = x !",
          zh: "指数函数与对数函数关于直线 y 等于 x 完美对称！",
          yue: "指數函數同對數函數關於直線 y 等於 x 完美對稱！",
        },
        biggerIdea: {
          summary:
            "Raising base b to exponent x multiplies rapidly; taking log_b swaps input and output, reflecting every point (u, bᵘ) into (bᵘ, u) across y = x.",
          formula: "y = bˣ  ⇔  x = log_b(y)",
          note: "Notice how bˣ passes through (0, 1) while log_b(x) always passes through (1, 0).",
        },
        mount: (ctx) => mountExpLogMirror(wrapCtx(ctx)),
      },
      {
        id: "polar-lissajous",
        tier: "ug",
        icon: "🌸",
        title: "Polar Roses & Lissajous",
        prompt: "Drag φ and tune k to bloom polar roses and Lissajous frequency knots!",
        speech: {
          en: "Spin radius and phase together to bloom geometric flowers and harmonic knots!",
          fr: "Fais varier la fréquence et la phase pour tracer des roses polaires et des courbes de Lissajous !",
          zh: "调节频率与相位角，在极坐标与参数平面中画出玫瑰线和李萨如图形！",
          yue: "調校頻率同相位角，畫出極座標玫瑰線同李薩如曲線！",
        },
        biggerIdea: {
          summary:
            "Odd k in r = cos(kθ) traces k petals once around π radians; even k creates 2k petals. Lissajous figures compare two perpendicular oscillations at integer frequency ratios.",
          formula: "r = cos(kθ),   x(t) = sin(a t + δ), y(t) = sin(b t)",
          note: "Drag the purple φ handle around the rim to rotate roses or shift Lissajous phase.",
        },
        mount: (ctx) => mountPolarLissajous(wrapCtx(ctx)),
      },
      {
        id: "epsilon-delta",
        tier: "ms",
        icon: "🔬",
        title: "ε–δ Limit Microscope",
        prompt: "Shrink the δ window inside the ε target band to prove continuity!",
        speech: {
          en: "Set any target tolerance epsilon, then squeeze delta until every point lands inside the box!",
          fr: "Choisis une tolérance epsilon, puis réduis delta pour enfermer la courbe dans le rectangle !",
          zh: "任意给定误差带 ε，缩小邻域半径 δ，让曲线完全落进目标方框！",
          yue: "先定誤差範圍 ε，再收細 δ 視窗，令曲線全部落入目標方框！",
        },
        biggerIdea: {
          summary:
            "Cauchy and Weierstrass turned vague 'getting close' into an exact game: for every vertical tolerance ε > 0, a continuous curve lets you find a horizontal window δ > 0.",
          formula: "∀ε > 0, ∃δ > 0 : 0 < |x − x₀| < δ ⇒ |f(x) − L| < ε",
          note: "Flip to Jump Gap to see why a break defeats small ε no matter how tiny δ becomes.",
        },
        mount: (ctx) => mountEpsilonDelta(wrapCtx(ctx)),
      },
      {
        id: "fourier-synthesizer",
        tier: "ms",
        icon: "🎹",
        title: "Fourier Wave Synthesizer",
        prompt: "Toggle harmonics n = 1..7 to sculpt smooth sines into sharp square & saw waves!",
        speech: {
          en: "Stack simple sine waves together to build sharp square cliffs and sawtooth ramps!",
          fr: "Additionne des harmoniques sinusoïdales pour sculpter des ondes carrées ou en dents de scie !",
          zh: "把不同频率的正弦谐波叠加起来，合成方波、锯齿波和三角波！",
          yue: "將唔同頻率嘅正弦諧波疊加埋一齊，合成方波、鋸齒波同三角波！",
        },
        biggerIdea: {
          summary:
            "Fourier proved any periodic signal breaks down into a sum of orthogonal sines and cosines. Higher frequencies sharpen corners while leaving tiny Gibbs ripples near jumps.",
          formula: "f(t) = Σ b_n sin(n t)   (Square: odd n, b_n = 1/n)",
          note: "Watch the purple frequency spectrum below update as you toggle modes.",
        },
        mount: (ctx) => mountFourierSynth(wrapCtx(ctx)),
      },
      {
        id: "spherical-hyperbolic",
        tier: "phd",
        icon: "🌐",
        title: "Spherical & Hyperbolic Trig",
        prompt: "Compare a hanging hyperbolic catenary cable with curved spherical triangles!",
        speech: {
          en: "Discover how hyperbolic cosine describes a hanging chain, while spherical triangles bulge past 180 degrees!",
          fr: "Compare la chaînette hyperbolique et les triangles sphériques dont les angles dépassent 180 degrés !",
          zh: "探索悬挂铁链的双曲余弦悬链线，以及球面上内角和超过一百八十度的三角形！",
          yue: "探索懸鏈線嘅雙曲餘弦，仲有球面上面內角和超過一百八十度嘅三角形！",
        },
        biggerIdea: {
          summary:
            "Hyperbolic functions satisfy cosh²u − sinh²u = 1 on the unit hyperbola (K = −1), whereas spherical trigonometry governs geodesics on positive-curvature globes (K = +1).",
          formula: "y = a cosh(x/a),   α + β + γ − π = Area / R²",
          note: "Notice how a parabola (dashed) cannot match the exact weight distribution of a catenary.",
        },
        mount: (ctx) => mountSphericalHyperbolic(wrapCtx(ctx)),
      },
      {
        id: "orthogonal-polynomials",
        tier: "phd",
        icon: "〰",
        title: "Orthogonal Polynomials",
        prompt: "Compare Chebyshev T_n and Legendre P_n nodes and watch their L² inner product vanish!",
        speech: {
          en: "Two distinct Chebyshev or Legendre polynomials cancel out completely when integrated together!",
          fr: "Deux polynômes de Tchebychev ou de Legendre de degrés différents sont orthogonaux sur [−1, 1] !",
          zh: "不同阶数的切比雪夫或勒让德多项式在区间上做内积，正负抵消刚好为零！",
          yue: "唔同階數嘅切比雪夫或者勒讓德多項式做內積，正負抵消啱啱好等於零！",
        },
        biggerIdea: {
          summary:
            "Chebyshev polynomials T_n(cos θ) = cos(nθ) cluster roots near ±1 to tame Runge oscillation, while Legendre polynomials P_n are orthogonal under the flat weight w(x) = 1.",
          formula: "∫₋₁¹ w(x) P_m(x) P_n(x) dx = 0   (m ≠ n)",
          note: "Cycle m and n until m ≠ n to watch the green L² overlap bar snap to 0.00.",
        },
        mount: (ctx) => mountOrthogonalPolys(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "High School Math · Graph Garden · Baby Apps";
})();
