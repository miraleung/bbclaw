/* High School Math · Graph Garden — 18 interactive chapters from Ages 3–6 to PhD. */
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

  // 13. 7-12: Ellipse String, Whisper Gallery & Kepler Orbits
  function mountEllipseTwoPins(ctx) {
    const svg = ctx.svg("Ellipse two-pin string, whisper gallery, and Kepler orbit", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 320;
    const oy = 200;
    const sc = 36;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let c = 2.6;
    let a = 4.4;
    let phi = 0.85;
    let mode = "string"; // string | whisper | orbit
    let whisperT = -1;
    let orbitPlaying = true;
    let orbitMeanAnomaly = 0.5;
    let rafId = 0;
    let lastTs = 0;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const shapeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const dynLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const animLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function getB() {
      return Math.sqrt(Math.max(0.25, a * a - c * c));
    }

    // Sun sits at left focus F1(-c, 0): E=0 is (+a, 0) aphelion (slowest), E=pi is (-a, 0) perihelion (fastest).
    // Kepler's equation for left-focus Sun: M = E + ecc * sin(E), dM/dE = 1 + ecc * cos(E).
    function solveKepler(M, ecc) {
      let E = M;
      for (let i = 0; i < 6; i++) {
        const f = E + ecc * Math.sin(E) - M;
        const fp = 1 + ecc * Math.cos(E);
        E -= f / Math.max(0.1, fp);
      }
      return E;
    }

    const fHandle = ctx.handle(handleLayer, ...toPx(c, 0), {
      color: "var(--hsm-svg-coral)",
      r: 12,
      label: "F₂",
      attrs: { "aria-label": "Drag focal pin F2" },
      onDrag: {
        onMove: (px) => {
          const nextC = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.4, 3.6);
          if (nextC !== c) {
            c = nextC;
            if (a < c + 0.7) a = Math.min(4.5, Number((c + 0.7).toFixed(2)));
            ctx.sfx.tone(240 + c * 40, 0.05);
            render();
          }
        },
      },
    });

    const aHandle = ctx.handle(handleLayer, ...toPx(a, 0), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      label: "a",
      attrs: { "aria-label": "Drag semi-major string length a" },
      onDrag: {
        onMove: (px) => {
          const nextA = clamp(Math.round(((px - ox) / sc) * 10) / 10, Number((c + 0.7).toFixed(2)), 4.5);
          if (nextA !== a) {
            a = nextA;
            ctx.sfx.tone(280 + a * 35, 0.05);
            render();
          }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(a * Math.cos(phi), getB() * Math.sin(phi)), {
      color: "var(--hsm-svg-green)",
      r: 13,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P around the ellipse" },
      onDrag: {
        onMove: (px, py) => {
          const b = getB();
          phi = Math.atan2((oy - py) / (b * sc), (px - ox) / (a * sc));
          if (mode === "orbit") {
            const ecc = c / a;
            orbitMeanAnomaly = phi + ecc * Math.sin(phi);
          }
          ctx.sfx.tone(300 + (Math.sin(phi) + 1) * 90, 0.04);
          render();
        },
      },
    });

    function buildSectorPath(mStart, mEnd, ecc, b) {
      const steps = 20;
      const [fx, fy] = toPx(-c, 0);
      const pts = [[fx, fy]];
      for (let i = 0; i <= steps; i++) {
        const m = mStart + ((mEnd - mStart) * i) / steps;
        const E = solveKepler(m, ecc);
        pts.push(toPx(a * Math.cos(E), b * Math.sin(E)));
      }
      return (
        pts
          .map((pt, i) => (i === 0 ? "M " : "L ") + pt[0].toFixed(1) + " " + pt[1].toFixed(1))
          .join(" ") + " Z"
      );
    }

    function renderWhisperPulse(px, py, f1x, f1y, f2x, f2y, d1, d2) {
      animLayer.replaceChildren();
      if (mode !== "whisper" || whisperT < 0 || whisperT > 1) return;
      const split = d1 / (d1 + d2);
      let wx, wy;
      if (whisperT <= split) {
        const u = whisperT / Math.max(0.01, split);
        wx = f1x + (px - f1x) * u;
        wy = f1y + (py - f1y) * u;
      } else {
        const u = (whisperT - split) / Math.max(0.01, 1 - split);
        wx = px + (f2x - px) * u;
        wy = py + (f2y - py) * u;
      }
      ctx.shape(animLayer, "circle", { cx: wx, cy: wy, r: 9, fill: "#f59e0b", stroke: "#ffffff", "stroke-width": 2.5 });
      ctx.shape(animLayer, "circle", { cx: wx, cy: wy, r: 16, fill: "none", stroke: "var(--hsm-svg-amber)", "stroke-width": 2, opacity: 0.65 });
    }

    function renderDynamicState() {
      dynLayer.replaceChildren();
      const b = getB();
      const ecc = c / a;
      const [f1x, f1y] = toPx(-c, 0);
      const [f2x, f2y] = toPx(c, 0);
      const activeE = mode === "orbit" ? solveKepler(orbitMeanAnomaly, ecc) : phi;
      const pxMath = a * Math.cos(activeE);
      const pyMath = b * Math.sin(activeE);
      const [px, py] = toPx(pxMath, pyMath);
      const d1 = Math.hypot(pxMath + c, pyMath);
      const d2 = Math.hypot(pxMath - c, pyMath);

      ctx.shape(dynLayer, "line", {
        x1: f1x,
        y1: f1y,
        x2: px,
        y2: py,
        stroke: "var(--hsm-svg-amber)",
        "stroke-width": mode === "orbit" ? 2.5 : 3.2,
        "stroke-dasharray": mode === "whisper" ? "6 4" : "",
      });
      ctx.shape(dynLayer, "line", {
        x1: px,
        y1: py,
        x2: f2x,
        y2: f2y,
        stroke: "var(--hsm-svg-violet)",
        "stroke-width": mode === "orbit" ? 1.8 : 3.2,
        "stroke-dasharray": mode === "orbit" ? "4 4" : mode === "whisper" ? "6 4" : "",
        opacity: mode === "orbit" ? 0.55 : 1,
      });

      ctx.shape(
        dynLayer,
        "text",
        { x: (f1x + px) / 2 - 8, y: (f1y + py) / 2 - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-amber)" },
        `d₁=${fmt(d1, 2)}`,
      );
      if (mode !== "orbit") {
        ctx.shape(
          dynLayer,
          "text",
          { x: (f2x + px) / 2 + 8, y: (f2y + py) / 2 - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-violet)" },
          `d₂=${fmt(d2, 2)}`,
        );
      }

      if (mode === "whisper") {
        const nx = pxMath / (a * a);
        const ny = pyMath / (b * b);
        const nLen = Math.hypot(nx, ny) || 1;
        const tx = -ny / nLen;
        const ty = nx / nLen;
        ctx.shape(dynLayer, "line", {
          x1: px - tx * 46,
          y1: py + ty * 46,
          x2: px + tx * 46,
          y2: py - ty * 46,
          stroke: "var(--hsm-svg-green)",
          "stroke-width": 2.2,
          "stroke-dasharray": "4 3",
        });
        ctx.shape(dynLayer, "line", {
          x1: px,
          y1: py,
          x2: px - (nx / nLen) * 32,
          y2: py + (ny / nLen) * 32,
          stroke: "var(--hsm-svg-green)",
          "stroke-width": 2,
          opacity: 0.75,
        });
      }

      renderWhisperPulse(px, py, f1x, f1y, f2x, f2y, d1, d2);
      moveHandle(pHandle, px, py);
      return { d1, d2 };
    }

    function render() {
      bgLayer.replaceChildren();
      shapeLayer.replaceChildren();
      animLayer.replaceChildren();

      const b = getB();
      const ecc = c / a;

      // Subtle axes inside stage
      ctx.shape(bgLayer, "line", { x1: 60, y1: oy, x2: 580, y2: oy, stroke: "var(--line)" });
      ctx.shape(bgLayer, "line", { x1: ox, y1: 28, x2: ox, y2: 372, stroke: "var(--line)" });

      // Main ellipse
      ctx.shape(shapeLayer, "ellipse", {
        cx: ox,
        cy: oy,
        rx: a * sc,
        ry: b * sc,
        fill: mode === "orbit" ? "var(--hsm-svg-orbit-fill)" : "var(--hsm-svg-green)",
        "fill-opacity": 0.06,
        stroke: mode === "orbit" ? "var(--hsm-svg-sky)" : "var(--hsm-svg-green)",
        "stroke-width": 4,
      });

      const [f1x, f1y] = toPx(-c, 0);
      const [f2x, f2y] = toPx(c, 0);

      // Kepler equal-area sectors in orbit mode (ΔM = 0.64 -> Area = ½ * 0.64 * a * b = 0.32 * a * b)
      if (mode === "orbit") {
        ctx.shape(shapeLayer, "path", {
          d: buildSectorPath(-0.32, 0.32, ecc, b),
          fill: "var(--hsm-svg-sector-far)",
          "fill-opacity": 0.28,
          stroke: "var(--hsm-svg-amber)",
          "stroke-width": 1.6,
        });
        ctx.shape(shapeLayer, "path", {
          d: buildSectorPath(Math.PI - 0.32, Math.PI + 0.32, ecc, b),
          fill: "var(--hsm-svg-sector-near)",
          "fill-opacity": 0.24,
          stroke: "var(--hsm-svg-violet)",
          "stroke-width": 1.6,
        });
        ctx.shape(
          shapeLayer,
          "text",
          { x: ox + a * sc * 0.45, y: oy - 14, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-amber)" },
          "Slow (far)",
        );
        ctx.shape(
          shapeLayer,
          "text",
          { x: ox - a * sc * 0.72, y: oy - 22, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-violet)" },
          "Fast (near)",
        );
      }

      // Focus F1 pin / Sun
      ctx.shape(shapeLayer, "circle", { cx: f1x, cy: f1y, r: mode === "orbit" ? 13 : 7, fill: mode === "orbit" ? "#f59e0b" : "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2.2 });
      ctx.shape(
        shapeLayer,
        "text",
        { x: f1x, y: f1y + (mode === "orbit" ? 26 : 22), "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-coral)" },
        mode === "orbit" ? "☀️ Sun (F₁)" : mode === "whisper" ? "📣 F₁" : "F₁",
      );
      if (mode === "whisper") {
        ctx.shape(
          shapeLayer,
          "text",
          { x: f2x, y: f2y + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-sky)" },
          "👂 F₂",
        );
      }

      moveHandle(fHandle, f2x, f2y);
      moveHandle(aHandle, ...toPx(a, 0));
      const { d1, d2 } = renderDynamicState();

      const sectorArea = 0.32 * a * b;
      if (mode === "string") {
        ctx.status(`Taut string: d₁ + d₂ = ${fmt(d1, 2)} + ${fmt(d2, 2)} = ${fmt(d1 + d2, 2)} = 2a`);
      } else if (mode === "whisper") {
        ctx.status("Whisper from F₁ bounces off the curved wall straight into F₂!");
      } else {
        ctx.status(`Kepler's 2nd Law: Both swept wedges cover equal area ${fmt(sectorArea, 2)}!`);
      }

      addReadout(ctx, [
        ["String d₁ + d₂", `${fmt(d1 + d2, 2)} (= 2a)`, "var(--hsm-svg-green)"],
        ["Semi-axes (a, b)", `a = ${fmt(a, 2)}, b = ${fmt(b, 2)}`, "var(--hsm-svg-sky)"],
        ["Focus c & Ecc.", `c = ${fmt(c, 2)}, e = ${fmt(ecc, 2)}`, "var(--hsm-svg-coral)"],
        ...(mode === "orbit"
          ? [["Equal Sectors", `Area₁ = Area₂ = ${fmt(sectorArea, 2)}`, "var(--hsm-svg-violet)"]]
          : [["Pin Sum 2a", fmt(2 * a, 2)]]),
      ]);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (mode === "orbit" && orbitPlaying) {
        orbitMeanAnomaly = (orbitMeanAnomaly + dt * 1.15) % (Math.PI * 2);
        renderDynamicState();
      } else if (mode === "whisper" && whisperT >= 0) {
        whisperT += dt * 0.85;
        if (whisperT >= 1) {
          whisperT = -1;
          ctx.sfx.chime();
        }
        const b = getB();
        const [f1x, f1y] = toPx(-c, 0);
        const [f2x, f2y] = toPx(c, 0);
        const pxMath = a * Math.cos(phi);
        const pyMath = b * Math.sin(phi);
        const [px, py] = toPx(pxMath, pyMath);
        const d1 = Math.hypot(pxMath + c, pyMath);
        const d2 = Math.hypot(pxMath - c, pyMath);
        renderWhisperPulse(px, py, f1x, f1y, f2x, f2y, d1, d2);
      }

      if ((mode === "orbit" && orbitPlaying) || (mode === "whisper" && whisperT >= 0)) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    }

    function ensureLoop() {
      if (!rafId && ((mode === "orbit" && orbitPlaying) || (mode === "whisper" && whisperT >= 0))) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    });

    const whisperBtn = ctx.btn("📣 Send Whisper", () => {
      mode = "whisper";
      modeChips.setValue("whisper");
      whisperT = 0;
      ctx.sfx.pop();
      ensureLoop();
      render();
    }, { className: "hsm-btn-amber" });

    const orbitBtn = ctx.btn("⏸ Pause Orbit", () => {
      orbitPlaying = !orbitPlaying;
      orbitBtn.textContent = orbitPlaying ? "⏸ Pause Orbit" : "▶ Play Orbit";
      ctx.sfx.pop();
      ensureLoop();
    }, { className: "hsm-btn-sky" });

    const modeChips = ctx.chipGroup(
      [
        { value: "string", label: "🧵 Two-Pin String" },
        { value: "whisper", label: "🗣️ Whisper Gallery" },
        { value: "orbit", label: "🪐 Kepler Orbit" },
      ],
      mode,
      (v) => {
        mode = v;
        whisperT = v === "whisper" ? 0 : -1;
        orbitBtn.hidden = v !== "orbit";
        whisperBtn.hidden = v === "orbit";
        ensureLoop();
        render();
      },
    );

    orbitBtn.hidden = true;
    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [
      whisperBtn,
      orbitBtn,
      ctx.btn("⭕ Circle (c≈0)", () => {
        c = 0.4;
        a = 3.5;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 14. 7-12: Log Scales: Decibels, Richter Quakes & pH Chemistry
  function mountLogScalesWorld(ctx) {
    const svg = ctx.svg("Logarithmic scales bench for decibels, Richter earthquakes, and pH chemistry", "0 0 640 400");
    ctx.stage.append(svg);

    let bench = "db"; // db | richter | ph
    let exp10 = 2; // power of 10 in [0, 6]: 1x .. 10^6 x
    let animPhase = 0;
    let rafId = 0;
    let lastTs = 0;

    const instLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const animLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const compLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const trackLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 78;
    const trackX1 = 562;
    const trackY = 318;
    const expToX = (k) => trackX0 + (k / 6) * (trackX1 - trackX0);

    const intensityHandle = ctx.handle(handleLayer, expToX(exp10), trackY, {
      color: "var(--hsm-svg-amber)",
      r: 14,
      label: "10ˣ",
      pulse: true,
      attrs: { "aria-label": "Drag intensity across powers of 10" },
      onDrag: {
        onMove: (px) => {
          const nextK = clamp(Math.round((((px - trackX0) / (trackX1 - trackX0)) * 6) * 5) / 5, 0, 6);
          if (nextK !== exp10) {
            exp10 = nextK;
            ctx.sfx.tone(200 + exp10 * 65, 0.05);
            render();
          }
        },
      },
    });

    function formatMult(k) {
      const val = Math.pow(10, k);
      if (val < 10) return `${Number(val.toFixed(1))}×`;
      return `${Math.round(val).toLocaleString("en-US")}×`;
    }

    function phLiquidColor(ph) {
      if (ph >= 6.5) return "#0f6e56";
      if (ph >= 5.2) return "#16a34a";
      if (ph >= 4.0) return "#84cc16";
      if (ph >= 2.8) return "#f59e0b";
      if (ph >= 1.8) return "#ea580c";
      return "#dc2626";
    }

    function phTextColor(ph) {
      if (ph >= 6.5) return "var(--hsm-svg-green)";
      if (ph >= 4.5) return "var(--hsm-svg-green-strong)";
      if (ph >= 2.8) return "var(--hsm-svg-amber)";
      return "var(--hsm-svg-crimson)";
    }

    function benchMeta() {
      const mult = Math.pow(10, exp10);
      if (bench === "db") {
        const db = 10 * exp10;
        const labels = ["Threshold", "Leaves", "Whisper", "Library", "Rain", "Office", "Speech"];
        const cue = labels[clamp(Math.round(exp10), 0, 6)];
        return {
          title: "Sound Loudness (Decibels)",
          logName: "Loudness",
          logVal: `${fmt(db, 0)} dB`,
          stepTxt: "+10 dB per 10×",
          cue,
          multStr: formatMult(exp10),
          formatStep: (i) => `${i * 10} dB`,
          mult,
        };
      }
      if (bench === "richter") {
        const mag = 1 + exp10;
        const labels = ["Micro", "Tiny", "Light", "Moderate", "Strong", "Major", "Great"];
        const cue = labels[clamp(Math.round(exp10), 0, 6)];
        return {
          title: "Seismic Wave (Richter)",
          logName: "Magnitude",
          logVal: `M ${fmt(mag, 1)}`,
          stepTxt: "+1.0 M per 10×",
          cue,
          multStr: formatMult(exp10),
          formatStep: (i) => `M ${1 + i}`,
          mult,
        };
      }
      const ph = 7 - exp10;
      const labels = ["Pure Water", "Milk", "Coffee", "Tomato", "Orange", "Lemon", "Stomach"];
      const cue = labels[clamp(Math.round(exp10), 0, 6)];
      return {
        title: "Acidity [H⁺] (pH Scale)",
        logName: "pH Level",
        logVal: `pH ${fmt(ph, 1)}`,
        stepTxt: "−1.0 pH per 10×",
        cue,
        multStr: formatMult(exp10),
        formatStep: (i) => `pH ${7 - i}`,
        mult,
        ph,
      };
    }

    function renderAnim() {
      animLayer.replaceChildren();
      if (bench === "db") {
        const arcs = 1 + Math.round(exp10);
        for (let i = 0; i < arcs; i++) {
          const pulse = (animPhase * 1.6 + i * 0.25) % 1;
          const r = 24 + i * 20 + pulse * 14;
          const xArc = 110 + r * 0.85;
          if (xArc > 286) continue;
          ctx.shape(animLayer, "path", {
            d: `M ${112 + r * 0.45} ${141 - r * 0.58} Q ${128 + r * 0.72} 141 ${112 + r * 0.45} ${141 + r * 0.58}`,
            fill: "none",
            stroke: exp10 >= 4.5 ? "var(--hsm-svg-coral)" : "var(--hsm-svg-green)",
            "stroke-width": 2 + exp10 * 0.45,
            "stroke-linecap": "round",
            opacity: clamp(1 - pulse * 0.55, 0.25, 0.95),
          });
        }
      } else if (bench === "richter") {
        const amp = 4 + (exp10 / 6) * 50;
        const pts = [];
        for (let i = 0; i <= 64; i++) {
          const u = i / 64;
          const xx = 50 + u * 224;
          const env = Math.sin(u * Math.PI);
          const yy = 131 + Math.sin(u * 26 - animPhase * 8) * amp * env;
          pts.push([xx, clamp(yy, 76, 186)]);
        }
        ctx.shape(animLayer, "path", {
          d: pathFromPoints(pts),
          fill: "none",
          stroke: exp10 >= 4.5 ? "var(--hsm-svg-crimson)" : "var(--hsm-svg-amber)",
          "stroke-width": 3,
          "stroke-linecap": "round",
        });
      } else {
        const bubbleCount = 2 + Math.round(exp10);
        for (let i = 0; i < bubbleCount; i++) {
          const bx = 128 + ((i * 29) % 72);
          const by = 186 - ((animPhase * 45 + i * 19) % 74);
          ctx.shape(animLayer, "circle", { cx: bx, cy: by, r: 4, fill: "#ffffff", opacity: 0.72 });
        }
      }
    }

    function render() {
      instLayer.replaceChildren();
      compLayer.replaceChildren();
      trackLayer.replaceChildren();

      const info = benchMeta();

      // Left Instrument Box [24..304, 24..246]
      ctx.shape(instLayer, "rect", {
        x: 24,
        y: 24,
        width: 280,
        height: 222,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(
        instLayer,
        "text",
        { x: 164, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" },
        info.title,
      );

      if (bench === "db") {
        ctx.shape(instLayer, "polygon", {
          points: "54,126 78,126 106,98 106,184 78,156 54,156",
          fill: "var(--hsm-svg-sky)",
          stroke: "var(--ink)",
          "stroke-width": 2,
        });
        ctx.shape(
          instLayer,
          "text",
          { x: 164, y: 226, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--hsm-svg-sky)" },
          `${info.logVal} · ${info.cue}`,
        );
      } else if (bench === "richter") {
        ctx.shape(instLayer, "rect", {
          x: 42,
          y: 68,
          width: 244,
          height: 126,
          rx: 12,
          fill: "var(--surface-low)",
          stroke: "var(--line-strong)",
        });
        ctx.shape(instLayer, "line", { x1: 48, y1: 131, x2: 280, y2: 131, stroke: "var(--line)", "stroke-dasharray": "4 4" });
        ctx.shape(
          instLayer,
          "text",
          { x: 164, y: 226, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--hsm-svg-amber)" },
          `${info.logVal} · ${info.cue}`,
        );
      } else {
        const liqColor = phLiquidColor(info.ph);
        const lblColor = phTextColor(info.ph);
        ctx.shape(instLayer, "rect", {
          x: 112,
          y: 102,
          width: 104,
          height: 92,
          rx: 10,
          fill: liqColor,
          "fill-opacity": 0.78,
        });
        ctx.shape(instLayer, "path", {
          d: "M 104 68 L 112 76 L 112 194 Q 112 202 120 202 L 208 202 Q 216 202 216 194 L 216 76 L 224 68",
          fill: "none",
          stroke: "var(--ink)",
          "stroke-width": 3,
          "stroke-linecap": "round",
        });
        ctx.shape(
          instLayer,
          "text",
          { x: 164, y: 228, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: lblColor },
          `${info.logVal} · ${info.cue}`,
        );
      }

      renderAnim();

      // Right Comparison Card: Log Ladder vs Linear Explosion [318..616, 24..246]
      ctx.shape(compLayer, "rect", {
        x: 318,
        y: 24,
        width: 298,
        height: 222,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(
        compLayer,
        "text",
        { x: 467, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" },
        `Log Steps vs. Multipliers (schematic)`,
      );

      for (let i = 0; i <= 6; i++) {
        const yRow = 216 - i * 24;
        const active = Math.abs(exp10 - i) < 0.35;
        ctx.shape(compLayer, "rect", {
          x: 334,
          y: yRow - 14,
          width: 266,
          height: 20,
          rx: 7,
          fill: active ? "var(--hsm-amber)" : "transparent",
          stroke: active ? "var(--hsm-svg-amber)" : "none",
        });
        ctx.shape(
          compLayer,
          "text",
          { x: 344, y: yRow, "font-size": 11.5, "font-weight": active ? 900 : 700, fill: active ? "var(--hsm-amber-ink)" : "var(--hsm-svg-green)" },
          info.formatStep(i),
        );
        const barW = 14 + Math.pow(i / 6, 2.2) * 86;
        ctx.shape(compLayer, "rect", {
          x: 418,
          y: yRow - 10,
          width: barW,
          height: 11,
          rx: 5,
          fill: active ? "var(--hsm-svg-amber)" : "var(--hsm-svg-sky)",
          opacity: active ? 1 : 0.45,
        });
        ctx.shape(
          compLayer,
          "text",
          { x: 594, y: yRow, "text-anchor": "end", "font-size": 11, "font-weight": active ? 900 : 600, fill: active ? "var(--hsm-amber-ink)" : "var(--muted)" },
          `${Math.pow(10, i).toLocaleString("en-US")}×`,
        );
      }

      // Bottom Power-of-10 Track [24..616, 266..376]
      ctx.shape(trackLayer, "rect", {
        x: 24,
        y: 264,
        width: 592,
        height: 112,
        rx: 20,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
        "stroke-width": 1.8,
      });
      ctx.shape(
        trackLayer,
        "text",
        { x: 320, y: 288, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" },
        `Drag across powers of 10 (${info.stepTxt})`,
      );
      ctx.shape(trackLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(trackLayer, "line", { x1: trackX0, y1: trackY, x2: expToX(exp10), y2: trackY, stroke: "var(--hsm-svg-amber)", "stroke-width": 6, "stroke-linecap": "round" });

      const tickLabels = ["1×", "10×", "100×", "10³×", "10⁴×", "10⁵×", "10⁶×"];
      for (let i = 0; i <= 6; i++) {
        const tx = expToX(i);
        ctx.shape(trackLayer, "line", { x1: tx, y1: trackY - 10, x2: tx, y2: trackY + 10, stroke: "var(--ink)", "stroke-width": 2, opacity: 0.55 });
        ctx.shape(
          trackLayer,
          "text",
          { x: tx, y: trackY + 34, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: Math.abs(exp10 - i) < 0.25 ? "var(--hsm-svg-amber)" : "var(--ink)" },
          tickLabels[i],
        );
      }

      moveHandle(intensityHandle, expToX(exp10), trackY);

      ctx.status(`${info.multStr} linear intensity  →  ${info.logVal} (${info.stepTxt})`);
      addReadout(ctx, [
        ["Linear Intensity", info.multStr, "var(--hsm-svg-amber)"],
        [info.logName, `${info.logVal} (${info.cue})`, "var(--hsm-svg-green)"],
        ["Log Step Rule", info.stepTxt, "var(--hsm-svg-sky)"],
        ["Exponent log₁₀", fmt(exp10, 1)],
      ]);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      animPhase = (animPhase + dt * 0.8) % 100;
      renderAnim();
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "db", label: "🔊 Decibels" },
          { value: "richter", label: "🌋 Richter" },
          { value: "ph", label: "🧪 pH Acid" },
        ],
        bench,
        (v) => {
          bench = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("1×", () => { exp10 = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("10×", () => { exp10 = 1; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("100×", () => { exp10 = 2; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("1000×", () => { exp10 = 3; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("10⁵×", () => { exp10 = 5; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("10⁶×", () => { exp10 = 6; ctx.sfx.pop(); render(); }, { className: "hsm-btn-violet" }),
    ]);

    render();
  }

  // 15. HS: Parabola Focus, Directrix & Reflective Satellite Dish
  function mountParabolaFocusDish(ctx) {
    const svg = ctx.svg("Parabola focus, directrix equality, and reflective dish rays", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-parabola-clip" });
    ctx.shape(clip, "rect", { x: 34, y: 22, width: 572, height: 356, rx: 14 });

    const ox = 320;
    const oy = 212;
    const sc = 32; // x in [-9, 9], y in [-5, 5.5]
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let yF = 1.5;
    let yD = -1.5;
    let xP = 2.4;
    let showRays = true;
    let rayT = 0;
    let rafId = 0;
    let lastTs = 0;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-parabola-clip)", "pointer-events": "none" });
    const rayAnimLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-parabola-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function params() {
      const yV = (yF + yD) / 2;
      const p = (yF - yD) / 2; // guarded |p| >= 0.35
      return { yV, p };
    }

    function evalY(x) {
      const { yV, p } = params();
      return yV + (x * x) / (4 * p);
    }

    function clampXP(candX) {
      const { yV, p } = params();
      const maxSq = 4 * Math.abs(p) * (p > 0 ? Math.max(0.2, 5.2 - yV) : Math.max(0.2, yV + 4.8));
      const maxAbs = Math.min(7.5, Math.sqrt(maxSq));
      return clamp(candX, -maxAbs, maxAbs);
    }

    const fHandle = ctx.handle(handleLayer, ...toPx(0, yF), {
      color: "var(--hsm-svg-coral)",
      r: 13,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag parabola focus F" },
      onDrag: {
        onMove: (_px, py) => {
          let nextF = clamp(Math.round(((oy - py) / sc) * 10) / 10, -4.2, 5.0);
          if (Math.abs(nextF - yD) < 0.7) {
            nextF = nextF >= yD ? yD + 0.7 : yD - 0.7;
            if (nextF > 5.0) nextF = yD - 0.7;
            if (nextF < -4.2) nextF = yD + 0.7;
          }
          if (nextF !== yF) {
            yF = Number(nextF.toFixed(2));
            xP = clampXP(xP);
            ctx.sfx.tone(240 + Math.abs(yF - yD) * 55, 0.05);
            render();
          }
        },
      },
    });

    const dHandle = ctx.handle(handleLayer, ox - 205, toPx(0, yD)[1], {
      color: "var(--hsm-svg-amber)",
      r: 12,
      label: "d",
      attrs: { "aria-label": "Drag directrix height" },
      onDrag: {
        onMove: (_px, py) => {
          let nextD = clamp(Math.round(((oy - py) / sc) * 10) / 10, -4.6, 4.2);
          if (Math.abs(yF - nextD) < 0.7) {
            nextD = nextD <= yF ? yF - 0.7 : yF + 0.7;
            if (nextD < -4.6) nextD = yF + 0.7;
            if (nextD > 4.2) nextD = yF - 0.7;
          }
          if (nextD !== yD) {
            yD = Number(nextD.toFixed(2));
            xP = clampXP(xP);
            ctx.sfx.tone(220 + Math.abs(yF - yD) * 55, 0.05);
            render();
          }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(xP, evalY(xP)), {
      color: "var(--hsm-svg-green)",
      r: 13,
      label: "P",
      attrs: { "aria-label": "Drag point P along the parabola" },
      onDrag: {
        onMove: (px) => {
          const nextX = clampXP(Math.round(((px - ox) / sc) * 10) / 10);
          if (nextX !== xP) {
            xP = nextX;
            ctx.sfx.tone(280 + Math.abs(xP) * 45, 0.04);
            render();
          }
        },
      },
    });

    function renderRayAnim() {
      rayAnimLayer.replaceChildren();
      if (!showRays) return;
      const { p } = params();
      const [fx, fy] = toPx(0, yF);
      const skyY = p > 0 ? 28 : 372;
      const rayXs = [-4.2, -2.1, 0, 2.1, 4.2];
      for (const rx of rayXs) {
        const ry = evalY(rx);
        if (ry < -5.2 || ry > 5.8) continue;
        const [hx, hy] = toPx(rx, ry);
        const seg1 = Math.abs(hy - skyY);
        const seg2 = Math.hypot(fx - hx, fy - hy);
        const tot = seg1 + seg2 || 1;
        const split = seg1 / tot;
        let dotX, dotY;
        if (rayT <= split) {
          const u = rayT / Math.max(0.01, split);
          dotX = hx;
          dotY = skyY + (hy - skyY) * u;
        } else {
          const u = (rayT - split) / Math.max(0.01, 1 - split);
          dotX = hx + (fx - hx) * u;
          dotY = hy + (fy - hy) * u;
        }
        ctx.shape(rayAnimLayer, "circle", { cx: dotX, cy: dotY, r: 4.5, fill: "#f59e0b", stroke: "#ffffff", "stroke-width": 1.2 });
      }
    }

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      const { yV, p } = params();
      xP = clampXP(xP);
      const yP = evalY(xP);

      // Frame & grid
      ctx.shape(bgLayer, "rect", {
        x: 34,
        y: 22,
        width: 572,
        height: 356,
        rx: 14,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      for (let gx = -8; gx <= 8; gx += 2) {
        const [px] = toPx(gx, 0);
        ctx.shape(bgLayer, "line", { x1: px, y1: 24, x2: px, y2: 376, stroke: gx === 0 ? "var(--line-strong)" : "var(--line)", opacity: gx === 0 ? 0.8 : 0.5 });
      }
      for (let gy = -4; gy <= 5; gy += 2) {
        const [, py] = toPx(0, gy);
        ctx.shape(bgLayer, "line", { x1: 36, y1: py, x2: 604, y2: py, stroke: gy === 0 ? "var(--line-strong)" : "var(--line)", opacity: gy === 0 ? 0.8 : 0.5 });
      }

      // Directrix line
      const [, dirPy] = toPx(0, yD);
      ctx.shape(curveLayer, "line", {
        x1: 36,
        y1: dirPy,
        x2: 604,
        y2: dirPy,
        stroke: "var(--hsm-svg-amber)",
        "stroke-width": 2.8,
        "stroke-dasharray": "7 5",
      });
      ctx.shape(
        curveLayer,
        "text",
        { x: 590, y: clamp(dirPy - 8, 38, 368), "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-amber)" },
        `Directrix y = ${fmt(yD, 2)}`,
      );

      // Parabola curve
      const pts = [];
      for (let xx = -8.5; xx <= 8.5; xx += 0.14) {
        const yy = evalY(xx);
        if (yy >= -6 && yy <= 6.5) pts.push(toPx(xx, yy));
      }
      if (pts.length >= 2) {
        ctx.shape(curveLayer, "path", {
          d: pathFromPoints(pts),
          fill: "none",
          stroke: "var(--hsm-svg-green)",
          "stroke-width": 4.2,
          "stroke-linecap": "round",
        });
      }

      // Incoming parallel dish rays bouncing to Focus F
      const [fx, fy] = toPx(0, yF);
      if (showRays) {
        const skyY = p > 0 ? 28 : 372;
        const rayXs = [-4.2, -2.1, 0, 2.1, 4.2];
        for (const rx of rayXs) {
          const ry = evalY(rx);
          if (ry < -5.2 || ry > 5.8) continue;
          const [hx, hy] = toPx(rx, ry);
          ctx.shape(curveLayer, "line", {
            x1: hx,
            y1: skyY,
            x2: hx,
            y2: hy,
            stroke: "var(--hsm-svg-sky)",
            "stroke-width": 2,
            opacity: 0.7,
          });
          ctx.shape(curveLayer, "line", {
            x1: hx,
            y1: hy,
            x2: fx,
            y2: fy,
            stroke: "var(--hsm-svg-coral)",
            "stroke-width": 2.2,
            opacity: 0.8,
          });
        }
      }
      renderRayAnim();

      // Tangent at P + |PF| = d(P, directrix) segments
      const [px, py] = toPx(xP, yP);
      const slope = xP / (2 * p);
      const [tx1, ty1] = toPx(xP - 1.6, yP - slope * 1.6);
      const [tx2, ty2] = toPx(xP + 1.6, yP + slope * 1.6);
      ctx.shape(curveLayer, "line", { x1: tx1, y1: ty1, x2: tx2, y2: ty2, stroke: "var(--hsm-svg-violet)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });

      ctx.shape(curveLayer, "line", { x1: px, y1: py, x2: fx, y2: fy, stroke: "var(--hsm-svg-green)", "stroke-width": 3 });
      ctx.shape(curveLayer, "line", { x1: px, y1: py, x2: px, y2: dirPy, stroke: "var(--hsm-svg-amber)", "stroke-width": 3 });
      ctx.shape(curveLayer, "rect", {
        x: px - 8,
        y: p > 0 ? dirPy - 8 : dirPy,
        width: 8,
        height: 8,
        fill: "none",
        stroke: "var(--hsm-svg-amber)",
        "stroke-width": 1.8,
      });

      const dPF = Math.hypot(xP, yP - yF);
      const dPD = Math.abs(yP - yD);

      // Vertex marker
      const [vx, vy] = toPx(0, yV);
      ctx.shape(curveLayer, "circle", { cx: vx, cy: vy, r: 5, fill: "var(--hsm-svg-green)" });

      moveHandle(fHandle, fx, fy);
      moveHandle(dHandle, ox - 205, dirPy);
      moveHandle(pHandle, px, py);

      ctx.status(`|PF| = ${fmt(dPF, 2)} = d(P, directrix) = ${fmt(dPD, 2)}  (p = ${fmt(p, 2)})`);
      addReadout(ctx, [
        ["|PF| vs d(P, dir)", `${fmt(dPF, 2)} = ${fmt(dPD, 2)} ✓`, "var(--hsm-svg-green)"],
        ["Focal Length p", fmt(p, 2), "var(--hsm-svg-coral)"],
        ["Focus F", `(0, ${fmt(yF, 2)})`],
        ["Vertex V", `(0, ${fmt(yV, 2)})`],
      ]);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (showRays) {
        rayT = (rayT + dt * 0.55) % 1;
        renderRayAnim();
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    }

    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    });

    const raysBtn = ctx.btn("📡 Rays: ON", () => {
      showRays = !showRays;
      raysBtn.textContent = showRays ? "📡 Rays: ON" : "📡 Rays: OFF";
      raysBtn.classList.toggle("is-active", showRays);
      ctx.sfx.pop();
      if (showRays && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
      render();
    }, { className: "hsm-btn-sky", active: true });

    ctrlRow(ctx, [
      raysBtn,
      ctx.btn("🎯 Center V(0,0)", () => {
        yF = 1.5;
        yD = -1.5;
        xP = 2.4;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("↕ Flip Dish", () => {
        const { yV, p } = params();
        let nextF = Number((yV - p).toFixed(2));
        let nextD = Number((yV + p).toFixed(2));
        if (nextD > 4.2) {
          const shift = nextD - 4.2;
          nextD = 4.2;
          nextF = clamp(Number((nextF - shift).toFixed(2)), -4.2, 5.0);
        } else if (nextD < -4.6) {
          const shift = -4.6 - nextD;
          nextD = -4.6;
          nextF = clamp(Number((nextF + shift).toFixed(2)), -4.2, 5.0);
        }
        nextF = clamp(nextF, -4.2, 5.0);
        if (Math.abs(nextF - nextD) < 0.7) {
          nextD = clamp(nextF >= 0 ? nextF - 0.7 : nextF + 0.7, -4.6, 4.2);
        }
        yF = nextF;
        yD = nextD;
        xP = clampXP(xP);
        ctx.sfx.whoosh();
        render();
      }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 16. HS: Law of Sines & Law of Cosines
  function mountLawOfSinesCosines(ctx) {
    const svg = ctx.svg("Law of Sines circumcircle and Law of Cosines area balance", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-tri-clip" });
    ctx.shape(clip, "rect", { x: 18, y: 18, width: 392, height: 364, rx: 16 });

    const ox = 214;
    const oy = 200;
    const sc = 32;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];
    const toMath = (px, py) => ({
      x: clamp(Math.round(((px - ox) / sc) * 10) / 10, -5.2, 5.2),
      y: clamp(Math.round(((oy - py) / sc) * 10) / 10, -4.6, 4.6),
    });

    let A = { x: -2.8, y: -2.1 };
    let B = { x: 3.1, y: -2.1 };
    let C = { x: 0.7, y: 2.5 };

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const geoLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-tri-clip)", "pointer-events": "none" });
    const panelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function analyze(pA, pB, pC) {
      const a = Math.hypot(pB.x - pC.x, pB.y - pC.y);
      const b = Math.hypot(pA.x - pC.x, pA.y - pC.y);
      const c = Math.hypot(pA.x - pB.x, pA.y - pB.y);
      const area2 = Math.abs((pB.x - pA.x) * (pC.y - pA.y) - (pB.y - pA.y) * (pC.x - pA.x));
      if (a < 1.2 || b < 1.2 || c < 1.2 || area2 < 1.2) return null;

      const sinA = area2 / (b * c);
      const sinB = area2 / (a * c);
      const sinC = area2 / (a * b);
      if (sinA < 0.12 || sinB < 0.12 || sinC < 0.12) return null;

      const det = 2 * (pA.x * (pB.y - pC.y) + pB.x * (pC.y - pA.y) + pC.x * (pA.y - pB.y));
      if (Math.abs(det) < 0.5) return null;

      const a2 = pA.x * pA.x + pA.y * pA.y;
      const b2 = pB.x * pB.x + pB.y * pB.y;
      const c2 = pC.x * pC.x + pC.y * pC.y;
      const Ox = (a2 * (pB.y - pC.y) + b2 * (pC.y - pA.y) + c2 * (pA.y - pB.y)) / det;
      const Oy = (a2 * (pC.x - pB.x) + b2 * (pA.x - pC.x) + c2 * (pB.x - pA.x)) / det;
      const R = (a * b * c) / (2 * area2);
      if (!Number.isFinite(R) || R > 16) return null;

      const cosC = clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1);
      const angA = (Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c), -1, 1)) * 180) / Math.PI;
      const angB = (Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1)) * 180) / Math.PI;
      const angC = (Math.acos(cosC) * 180) / Math.PI;

      return { a, b, c, sinA, sinB, sinC, cosC, angA, angB, angC, Ox, Oy, R };
    }

    function tryMove(which, px, py) {
      const cand = toMath(px, py);
      const nA = which === "A" ? cand : A;
      const nB = which === "B" ? cand : B;
      const nC = which === "C" ? cand : C;
      const res = analyze(nA, nB, nC);
      if (!res) {
        ctx.status("Keep A, B, C spread apart (non-collinear) so 2R stays finite!", "warn");
        return;
      }
      A = nA;
      B = nB;
      C = nC;
      ctx.sfx.tone(240 + res.angC * 2.2, 0.04);
      render();
    }

    const hA = ctx.handle(handleLayer, ...toPx(A.x, A.y), {
      color: "var(--hsm-svg-green)",
      r: 13,
      label: "A",
      attrs: { "aria-label": "Drag triangle vertex A" },
      onDrag: { onMove: (px, py) => tryMove("A", px, py) },
    });
    const hB = ctx.handle(handleLayer, ...toPx(B.x, B.y), {
      color: "var(--hsm-svg-violet)",
      r: 13,
      label: "B",
      attrs: { "aria-label": "Drag triangle vertex B" },
      onDrag: { onMove: (px, py) => tryMove("B", px, py) },
    });
    const hC = ctx.handle(handleLayer, ...toPx(C.x, C.y), {
      color: "var(--hsm-svg-coral)",
      r: 13,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Drag triangle vertex C" },
      onDrag: { onMove: (px, py) => tryMove("C", px, py) },
    });

    function render() {
      bgLayer.replaceChildren();
      geoLayer.replaceChildren();
      panelLayer.replaceChildren();

      const t = analyze(A, B, C);
      if (!t) return;

      // Left circumcircle stage frame
      ctx.shape(bgLayer, "rect", {
        x: 18,
        y: 18,
        width: 392,
        height: 364,
        rx: 16,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });

      const [pxA, pyA] = toPx(A.x, A.y);
      const [pxB, pyB] = toPx(B.x, B.y);
      const [pxC, pyC] = toPx(C.x, C.y);
      const [pxO, pyO] = toPx(t.Ox, t.Oy);

      // Circumcircle + 2R diameter
      ctx.shape(geoLayer, "circle", {
        cx: pxO,
        cy: pyO,
        r: t.R * sc,
        fill: "var(--hsm-svg-orbit-fill)",
        "fill-opacity": 0.06,
        stroke: "var(--hsm-svg-sky)",
        "stroke-width": 2.4,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(geoLayer, "circle", { cx: pxO, cy: pyO, r: 4, fill: "var(--hsm-svg-sky)" });

      // Angle C classification
      const isObtuse = t.angC > 90.8;
      const isRight = Math.abs(t.angC - 90) <= 0.8;
      const cColor = isObtuse ? "var(--hsm-svg-crimson)" : isRight ? "var(--hsm-svg-sky)" : "var(--hsm-svg-green-strong)";

      // Angle C sector arc
      const angCA = Math.atan2(pyA - pyC, pxA - pxC);
      const angCB = Math.atan2(pyB - pyC, pxB - pxC);
      const rArc = 26;
      let diff = angCB - angCA;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const sx1 = pxC + rArc * Math.cos(angCA);
      const sy1 = pyC + rArc * Math.sin(angCA);
      const sx2 = pxC + rArc * Math.cos(angCA + diff);
      const sy2 = pyC + rArc * Math.sin(angCA + diff);
      ctx.shape(geoLayer, "path", {
        d: `M ${pxC} ${pyC} L ${sx1} ${sy1} A ${rArc} ${rArc} 0 ${Math.abs(diff) > Math.PI ? 1 : 0} ${diff > 0 ? 1 : 0} ${sx2} ${sy2} Z`,
        fill: cColor,
        "fill-opacity": 0.25,
      });

      // Triangle polygon & colored sides
      ctx.shape(geoLayer, "polygon", {
        points: `${pxA},${pyA} ${pxB},${pyB} ${pxC},${pyC}`,
        fill: cColor,
        "fill-opacity": 0.08,
      });
      ctx.shape(geoLayer, "line", { x1: pxB, y1: pyB, x2: pxC, y2: pyC, stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
      ctx.shape(geoLayer, "line", { x1: pxA, y1: pyA, x2: pxC, y2: pyC, stroke: "var(--hsm-svg-violet)", "stroke-width": 4 });
      ctx.shape(geoLayer, "line", { x1: pxA, y1: pyA, x2: pxB, y2: pyB, stroke: "var(--hsm-svg-coral)", "stroke-width": 4.5 });

      ctx.shape(geoLayer, "text", { x: (pxB + pxC) / 2 + 12, y: (pyB + pyC) / 2, "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-green)" }, `a=${fmt(t.a, 1)}`);
      ctx.shape(geoLayer, "text", { x: (pxA + pxC) / 2 - 14, y: (pyA + pyC) / 2, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-violet)" }, `b=${fmt(t.b, 1)}`);
      ctx.shape(geoLayer, "text", { x: (pxA + pxB) / 2, y: (pyA + pyB) / 2 + 18, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, `c=${fmt(t.c, 1)}`);
      ctx.shape(geoLayer, "text", { x: pxC, y: pyC - 20, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: cColor }, `∠C=${Math.round(t.angC)}°`);

      // Right Panel: Law of Cosines Area Balance [420..622, 18..382]
      ctx.shape(panelLayer, "rect", {
        x: 420,
        y: 18,
        width: 202,
        height: 364,
        rx: 16,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      ctx.shape(
        panelLayer,
        "text",
        { x: 521, y: 44, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--ink)" },
        "Law of Cosines Area",
      );
      ctx.shape(
        panelLayer,
        "text",
        { x: 521, y: 64, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: cColor },
        isObtuse ? "Obtuse ∠C (>90°): +Extra" : isRight ? "Right ∠C (90°): Zero!" : "Acute ∠C (<90°): −Trim",
      );

      const abSq = t.a * t.a + t.b * t.b;
      const corr = -2 * t.a * t.b * t.cosC; // negative when acute, positive when obtuse
      const cSq = t.c * t.c;
      const maxSq = Math.max(abSq, cSq, 25) * 1.1;
      const barMaxW = 166;

      // a² + b² bar
      ctx.shape(panelLayer, "text", { x: 436, y: 94, "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `a² + b² = ${fmt(abSq, 1)}`);
      ctx.shape(panelLayer, "rect", { x: 436, y: 102, width: clamp((abSq / maxSq) * barMaxW, 8, barMaxW), height: 22, rx: 7, fill: "var(--hsm-svg-sky)" });

      // Correction term −2ab cos C (green when acute/negative, red when obtuse/positive)
      const corrSign = corr >= 0 ? "+" : "−";
      ctx.shape(
        panelLayer,
        "text",
        { x: 436, y: 152, "font-size": 12, "font-weight": 800, fill: cColor },
        `−2ab cos C = ${corrSign}${fmt(Math.abs(corr), 1)}`,
      );
      ctx.shape(panelLayer, "rect", {
        x: 436,
        y: 160,
        width: clamp((Math.abs(corr) / maxSq) * barMaxW, 6, barMaxW),
        height: 22,
        rx: 7,
        fill: isObtuse ? "var(--hsm-svg-crimson)" : isRight ? "var(--hsm-svg-slate)" : "var(--hsm-svg-green-strong)",
      });

      // c² total bar
      ctx.shape(panelLayer, "text", { x: 436, y: 210, "font-size": 12.5, "font-weight": 900, fill: "var(--hsm-svg-coral)" }, `c² = ${fmt(cSq, 1)}`);
      ctx.shape(panelLayer, "rect", { x: 436, y: 218, width: clamp((cSq / maxSq) * barMaxW, 8, barMaxW), height: 24, rx: 7, fill: "var(--hsm-svg-coral)" });

      // Law of Sines equality box at bottom of right panel
      ctx.shape(panelLayer, "rect", { x: 432, y: 264, width: 178, height: 102, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(panelLayer, "text", { x: 521, y: 286, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--hsm-svg-sky)" }, "Law of Sines = 2R");
      ctx.shape(panelLayer, "text", { x: 521, y: 309, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--ink)" }, `a/sin A = ${fmt(t.a / t.sinA, 2)}`);
      ctx.shape(panelLayer, "text", { x: 521, y: 329, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--ink)" }, `b/sin B = ${fmt(t.b / t.sinB, 2)}`);
      ctx.shape(panelLayer, "text", { x: 521, y: 349, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-green)" }, `c/sin C = 2R = ${fmt(2 * t.R, 2)}`);

      moveHandle(hA, pxA, pyA);
      moveHandle(hB, pxB, pyB);
      moveHandle(hC, pxC, pyC, cColor);

      ctx.status(`a/sin A = b/sin B = c/sin C = 2R = ${fmt(2 * t.R, 2)}  |  ∠C = ${Math.round(t.angC)}°`);
      addReadout(ctx, [
        ["Law of Sines (2R)", fmt(2 * t.R, 2), "var(--hsm-svg-sky)"],
        ["Angle C", `${fmt(t.angC, 1)}° (${isObtuse ? "Obtuse" : isRight ? "Right" : "Acute"})`, cColor],
        ["a² + b²", fmt(abSq, 2)],
        ["−2ab cos C", `${corr >= 0 ? "+" : "−"}${fmt(Math.abs(corr), 2)}`, cColor],
        ["c² = a²+b²−2ab cosC", fmt(cSq, 2), "var(--hsm-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🟢 Acute ∠C", () => {
        A = { x: -2.8, y: -2.1 };
        B = { x: 3.1, y: -2.1 };
        C = { x: 0.7, y: 2.5 };
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("📐 Right 90°", () => {
        A = { x: -2.5, y: -2.0 };
        B = { x: 2.5, y: -2.0 };
        C = { x: 0.0, y: 0.5 };
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-sky" }),
      ctx.btn("🔴 Obtuse ∠C", () => {
        A = { x: -3.2, y: -2.1 };
        B = { x: 3.2, y: -2.1 };
        C = { x: 0.1, y: -0.6 };
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 17. UG: Hyperbola Asymptotes & Eccentricity
  function mountHyperbolaAsymptotes(ctx) {
    const svg = ctx.svg("Hyperbola branches, asymptotes, focal difference, and eccentricity gauge", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-hyper-clip" });
    ctx.shape(clip, "rect", { x: 30, y: 20, width: 580, height: 302, rx: 14 });

    const ox = 320;
    const oy = 171;
    const sc = 34;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let a = 2.0; // guarded >= 0.5
    let b = 1.6; // guarded >= 0.5
    let t = 0.75;
    let branch = 1; // +1 right, -1 left

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-hyper-clip)", "pointer-events": "none" });
    const gaugeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function clampTForBounds(candT) {
      const maxX = 7.4;
      const maxY = 3.8;
      const maxT_x = Math.acosh(Math.max(1, maxX / a));
      const maxT_y = Math.asinh(maxY / b);
      const lim = Math.min(1.5, maxT_x, maxT_y);
      return clamp(candT, -lim, lim);
    }

    function nudgePFromSmallAxes() {
      if (branch === 1 && (a <= 0.9 || b <= 0.9) && Math.abs(t) < 0.65) {
        t = clampTForBounds(t >= 0 ? 0.72 : -0.72);
      }
    }

    const aHandle = ctx.handle(handleLayer, ...toPx(a, 0), {
      color: "var(--hsm-svg-green)",
      r: 12,
      label: "a",
      attrs: { "aria-label": "Drag hyperbola vertex a" },
      onDrag: {
        onMove: (px) => {
          const nextA = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.5, 4.0);
          if (nextA !== a) {
            a = nextA;
            t = clampTForBounds(t);
            nudgePFromSmallAxes();
            ctx.sfx.tone(240 + a * 45, 0.05);
            render();
          }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, ...toPx(0, b), {
      color: "var(--hsm-svg-violet)",
      r: 12,
      label: "b",
      attrs: { "aria-label": "Drag hyperbola co-vertex b" },
      onDrag: {
        onMove: (_px, py) => {
          const nextB = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.5, 3.6);
          if (nextB !== b) {
            b = nextB;
            t = clampTForBounds(t);
            nudgePFromSmallAxes();
            ctx.sfx.tone(260 + b * 45, 0.05);
            render();
          }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(branch * a * Math.cosh(t), b * Math.sinh(t)), {
      color: "var(--hsm-svg-amber)",
      r: 13,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P along hyperbola branch" },
      onDrag: {
        onMove: (px, py) => {
          branch = px >= ox ? 1 : -1;
          const nextT = clampTForBounds(Math.asinh((oy - py) / (b * sc)));
          t = nextT;
          ctx.sfx.tone(290 + Math.abs(t) * 80, 0.04);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();
      gaugeLayer.replaceChildren();

      t = clampTForBounds(t);
      const c = Math.hypot(a, b);
      const e = c / a;

      // Graph box frame
      ctx.shape(bgLayer, "rect", {
        x: 30,
        y: 20,
        width: 580,
        height: 302,
        rx: 14,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      ctx.shape(bgLayer, "line", { x1: 36, y1: oy, x2: 604, y2: oy, stroke: "var(--line-strong)", opacity: 0.7 });
      ctx.shape(bgLayer, "line", { x1: ox, y1: 24, x2: ox, y2: 318, stroke: "var(--line-strong)", opacity: 0.7 });

      // Guide box [-a, a] x [-b, b]
      ctx.shape(curveLayer, "rect", {
        x: ox - a * sc,
        y: oy - b * sc,
        width: 2 * a * sc,
        height: 2 * b * sc,
        fill: "none",
        stroke: "var(--muted)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4",
      });

      // Asymptotes y = ±(b/a)x
      const xSpan = 9;
      const ySlope = (b / a) * xSpan;
      ctx.shape(curveLayer, "line", {
        x1: toPx(-xSpan, -ySlope)[0],
        y1: toPx(-xSpan, -ySlope)[1],
        x2: toPx(xSpan, ySlope)[0],
        y2: toPx(xSpan, ySlope)[1],
        stroke: "var(--hsm-svg-violet)",
        "stroke-width": 2,
        "stroke-dasharray": "6 5",
      });
      ctx.shape(curveLayer, "line", {
        x1: toPx(-xSpan, ySlope)[0],
        y1: toPx(-xSpan, ySlope)[1],
        x2: toPx(xSpan, -ySlope)[0],
        y2: toPx(xSpan, -ySlope)[1],
        stroke: "var(--hsm-svg-violet)",
        "stroke-width": 2,
        "stroke-dasharray": "6 5",
      });

      // Left & Right hyperbola branches
      const rightPts = [];
      const leftPts = [];
      for (let u = -2.2; u <= 2.2; u += 0.08) {
        const xx = a * Math.cosh(u);
        const yy = b * Math.sinh(u);
        rightPts.push(toPx(xx, yy));
        leftPts.push(toPx(-xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(rightPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
      ctx.shape(curveLayer, "path", { d: pathFromPoints(leftPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });

      // Foci F1, F2
      const [f1x, f1y] = toPx(-c, 0);
      const [f2x, f2y] = toPx(c, 0);
      ctx.shape(curveLayer, "circle", { cx: f1x, cy: f1y, r: 6, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(curveLayer, "circle", { cx: f2x, cy: f2y, r: 6, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(curveLayer, "text", { x: f1x, y: f1y + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, "F₁");
      ctx.shape(curveLayer, "text", { x: f2x, y: f2y + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, "F₂");

      // Point P + focal difference segments
      const pxMath = branch * a * Math.cosh(t);
      const pyMath = b * Math.sinh(t);
      const [px, py] = toPx(pxMath, pyMath);
      const d1 = Math.hypot(pxMath + c, pyMath);
      const d2 = Math.hypot(pxMath - c, pyMath);
      ctx.shape(curveLayer, "line", { x1: f1x, y1: f1y, x2: px, y2: py, stroke: "var(--hsm-svg-amber)", "stroke-width": 2.6 });
      ctx.shape(curveLayer, "line", { x1: f2x, y1: f2y, x2: px, y2: py, stroke: "var(--hsm-svg-sky)", "stroke-width": 2.6 });

      // Bottom Eccentricity Gauge [30..610, 330..382]
      ctx.shape(gaugeLayer, "rect", {
        x: 30,
        y: 330,
        width: 580,
        height: 52,
        rx: 14,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      ctx.shape(gaugeLayer, "line", { x1: 60, y1: 356, x2: 580, y2: 356, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const marks = [
        [60, "e=0 Circle", "var(--hsm-svg-green)"],
        [150, "e<1 Ellipse", "var(--hsm-svg-sky)"],
        [240, "e=1 Parabola", "var(--hsm-svg-amber)"],
        [430, "e>1 Hyperbola", "var(--hsm-svg-violet)"],
      ];
      for (const [mx, lbl, col] of marks) {
        ctx.shape(gaugeLayer, "circle", { cx: mx, cy: 356, r: 4.5, fill: col });
        ctx.shape(gaugeLayer, "text", { x: mx, y: 374, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: col }, lbl);
      }
      const markerX = clamp(240 + (e - 1) * 95, 250, 574);
      ctx.shape(gaugeLayer, "circle", { cx: markerX, cy: 356, r: 8, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(gaugeLayer, "text", { x: markerX, y: 344, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--hsm-svg-coral)" }, `e = ${fmt(e, 2)}`);

      moveHandle(aHandle, ...toPx(a, 0));
      moveHandle(bHandle, ...toPx(0, b));
      moveHandle(pHandle, px, py);

      ctx.status(`||PF₁| − |PF₂|| = |${fmt(d1, 2)} − ${fmt(d2, 2)}| = ${fmt(Math.abs(d1 - d2), 2)} = 2a`);
      addReadout(ctx, [
        ["||PF₁| − |PF₂||", `${fmt(Math.abs(d1 - d2), 2)} (= 2a)`, "var(--hsm-svg-green)"],
        ["Asymptotes", `y = ±(${fmt(b / a, 2)})x`, "var(--hsm-svg-violet)"],
        ["Eccentricity e=c/a", `${fmt(e, 2)} (> 1)`, "var(--hsm-svg-coral)"],
        ["Semi-axes (a, b)", `a = ${fmt(a, 2)}, b = ${fmt(b, 2)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚖️ Rectangular (a=b)", () => {
        a = 2.0;
        b = 2.0;
        t = clampTForBounds(0.65);
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-violet" }),
      ctx.btn("↔ Wide (a=3, b=1)", () => {
        a = 3.0;
        b = 1.0;
        t = clampTForBounds(0.65);
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("↕ Steep (a=1, b=2.5)", () => {
        a = 1.0;
        b = 2.5;
        t = clampTForBounds(0.65);
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 18. UG: Domain Lock & Inverse Mirror across y = x
  function mountPiecewiseInverseMirror(ctx) {
    const svg = ctx.svg("Domain restriction [L, R] and inverse reflection across y = x", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-inv-clip" });
    ctx.shape(clip, "rect", { x: 32, y: 20, width: 576, height: 360, rx: 14 });

    // Equal x/y scale so y = x is an exact 45-degree reflection line
    const ox = 286;
    const oy = 242;
    const sc = 36;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let preset = "quad"; // quad | cubic | wave
    let domL = -2.0;
    let domR = 2.0;
    let xP = 1.5;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-inv-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function evalF(x) {
      if (preset === "cubic") return 0.5 * x * x * x - 1.5 * x;
      if (preset === "wave") return 2.2 * Math.sin(x);
      return x * x;
    }

    function isOneToOne(L, R) {
      const steps = 100;
      let hasPos = false;
      let hasNeg = false;
      for (let i = 0; i < steps; i++) {
        const x1 = L + ((R - L) * i) / steps;
        const x2 = L + ((R - L) * (i + 1)) / steps;
        const dy = evalF(x2) - evalF(x1);
        if (dy > 1e-4) hasPos = true;
        if (dy < -1e-4) hasNeg = true;
        if (hasPos && hasNeg) return false;
      }
      return hasPos || hasNeg;
    }

    const lHandle = ctx.handle(handleLayer, ...toPx(domL, 0), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      label: "L",
      attrs: { "aria-label": "Drag left domain boundary L" },
      onDrag: {
        onMove: (px) => {
          const nextL = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, Number((domR - 0.4).toFixed(1)));
          if (nextL !== domL) {
            domL = nextL;
            xP = clamp(xP, domL, domR);
            ctx.sfx.tone(240 + (domL + 3) * 35, 0.05);
            render();
          }
        },
      },
    });

    const rHandle = ctx.handle(handleLayer, ...toPx(domR, 0), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      label: "R",
      attrs: { "aria-label": "Drag right domain boundary R" },
      onDrag: {
        onMove: (px) => {
          const nextR = clamp(Math.round(((px - ox) / sc) * 10) / 10, Number((domL + 0.4).toFixed(1)), 2.5);
          if (nextR !== domR) {
            domR = nextR;
            xP = clamp(xP, domL, domR);
            ctx.sfx.tone(260 + (domR + 3) * 35, 0.05);
            render();
          }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(xP, evalF(xP)), {
      color: "var(--hsm-svg-green)",
      r: 13,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P along locked domain" },
      onDrag: {
        onMove: (px) => {
          const nextX = clamp(Math.round(((px - ox) / sc) * 10) / 10, domL, domR);
          if (nextX !== xP) {
            xP = nextX;
            ctx.sfx.tone(280 + Math.abs(evalF(xP)) * 35, 0.04);
            render();
          }
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      xP = clamp(xP, domL, domR);
      const oneToOne = isOneToOne(domL, domR);

      // Background frame & axes
      ctx.shape(bgLayer, "rect", {
        x: 32,
        y: 20,
        width: 576,
        height: 360,
        rx: 14,
        fill: "var(--surface-lowest)",
        stroke: "var(--line)",
      });
      for (let gx = -6; gx <= 8; gx++) {
        const [px] = toPx(gx, 0);
        if (px < 36 || px > 604) continue;
        ctx.shape(bgLayer, "line", { x1: px, y1: 22, x2: px, y2: 378, stroke: gx === 0 ? "var(--ink)" : "var(--line)", opacity: gx === 0 ? 0.55 : 0.65 });
      }
      for (let gy = -3; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        if (py < 22 || py > 378) continue;
        ctx.shape(bgLayer, "line", { x1: 34, y1: py, x2: 606, y2: py, stroke: gy === 0 ? "var(--ink)" : "var(--line)", opacity: gy === 0 ? 0.55 : 0.65 });
      }

      // Shaded active domain strip [L, R]
      const [lx] = toPx(domL, 0);
      const [rx] = toPx(domR, 0);
      ctx.shape(curveLayer, "rect", {
        x: lx,
        y: 22,
        width: Math.max(4, rx - lx),
        height: 356,
        fill: oneToOne ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)",
        "fill-opacity": 0.14,
      });

      // Mirror diagonal y = x
      const [m1x, m1y] = toPx(-4, -4);
      const [m2x, m2y] = toPx(7, 7);
      ctx.shape(curveLayer, "line", { x1: m1x, y1: m1y, x2: m2x, y2: m2y, stroke: "var(--muted)", "stroke-width": 2.2, "stroke-dasharray": "6 5" });
      ctx.shape(curveLayer, "text", { x: toPx(5.1, 5.4)[0], y: toPx(5.1, 5.4)[1], "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, "y = x");

      // Full ghost f(x)
      const ghostPts = [];
      for (let xx = -3.2; xx <= 3.2; xx += 0.08) {
        ghostPts.push(toPx(xx, evalF(xx)));
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(ghostPts), fill: "none", stroke: "var(--muted)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.55 });

      // Locked domain f(x) & Reflected inverse (f(x), x)
      const fPts = [];
      const invPts = [];
      const nPts = 80;
      for (let i = 0; i <= nPts; i++) {
        const xx = domL + ((domR - domL) * i) / nPts;
        const yy = evalF(xx);
        fPts.push(toPx(xx, yy));
        invPts.push(toPx(yy, xx));
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(fPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(curveLayer, "path", {
        d: pathFromPoints(invPts),
        fill: "none",
        stroke: oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      // Sample point P(xP, f(xP)) and reflection Q(f(xP), xP)
      const yP = evalF(xP);
      const [px, py] = toPx(xP, yP);
      const [qx, qy] = toPx(yP, xP);

      // Vertical Line Test guide on reflected curve when not 1-to-1
      if (!oneToOne) {
        ctx.shape(curveLayer, "line", { x1: qx, y1: 24, x2: qx, y2: 376, stroke: "var(--hsm-svg-crimson)", "stroke-width": 1.8, "stroke-dasharray": "4 4", opacity: 0.75 });
      }

      ctx.shape(curveLayer, "line", { x1: px, y1: py, x2: qx, y2: qy, stroke: "var(--hsm-svg-amber)", "stroke-width": 2.2, "stroke-dasharray": "4 4" });
      ctx.shape(curveLayer, "circle", { cx: qx, cy: qy, r: 7, fill: oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(
        curveLayer,
        "text",
        { x: clamp(qx + 10, 44, 520), y: clamp(qy - 8, 38, 366), "font-size": 12, "font-weight": 800, fill: oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)" },
        `(${fmt(yP, 2)}, ${fmt(xP, 2)})`,
      );

      moveHandle(lHandle, lx, oy);
      moveHandle(rHandle, rx, oy);
      moveHandle(pHandle, px, py);

      const invName =
        preset === "quad"
          ? domL >= 0
            ? "f⁻¹(x) = √x"
            : domR <= 0
              ? "f⁻¹(x) = −√x"
              : "±√x (2 outputs!)"
          : preset === "wave"
            ? oneToOne
              ? "arcsin(x/2.2)"
              : "Multi-valued wave!"
            : oneToOne
              ? "Single-valued inverse!"
              : "Turns back (not 1-to-1)!";

      ctx.status(
        oneToOne
          ? `✅ 1-to-1 on [${fmt(domL, 1)}, ${fmt(domR, 1)}]! Reflection is a true function: ${invName}`
          : `⚠️ Fails Horizontal/Vertical Line Test on [${fmt(domL, 1)}, ${fmt(domR, 1)}] — drag L or R!`,
        oneToOne ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Domain Lock [L, R]", `[${fmt(domL, 1)}, ${fmt(domR, 1)}]`, "var(--hsm-svg-sky)"],
        ["Point (x, f(x))", `(${fmt(xP, 2)}, ${fmt(yP, 2)})`, "var(--hsm-svg-green)"],
        ["Reflected (y, x)", `(${fmt(yP, 2)}, ${fmt(xP, 2)})`, oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)"],
        ["Inverse Status", oneToOne ? `✅ ${invName}` : `❌ ${invName}`, oneToOne ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)"],
      ]);
    }

    function applyLock() {
      if (preset === "quad") {
        domL = 0;
        domR = 2.2;
      } else if (preset === "cubic") {
        domL = 1.0;
        domR = 2.4;
      } else {
        domL = -1.5;
        domR = 1.5;
      }
      xP = Number(((domL + domR) / 2).toFixed(1));
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "quad", label: "x²" },
          { value: "cubic", label: "0.5x³−1.5x" },
          { value: "wave", label: "2.2 sin(x)" },
        ],
        preset,
        (v) => {
          preset = v;
          domL = -2.0;
          domR = 2.0;
          xP = 1.2;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔒 Lock 1-to-1", () => {
        applyLock();
        ctx.sfx.chime();
        render();
      }, { className: "hsm-btn-mint" }),
      ctx.btn("🔓 Full [−2, 2]", () => {
        domL = -2.0;
        domR = 2.0;
        xP = 1.2;
        ctx.sfx.pop();
        render();
      }, { className: "hsm-btn-amber" }),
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
        id: "ellipse-two-pins",
        tier: "7-12",
        icon: "🛰️",
        title: "Ellipse String, Whisper & Orbits",
        prompt: "Pull the taut string around two pins, send a whisper across the dome, or watch a planet sweep equal areas!",
        speech: {
          en: "Keep the string tight between two pins to trace an ellipse, bounce a whisper from focus to focus, or launch a planet into orbit!",
          fr: "Garde la ficelle tendue entre deux punaises pour tracer une ellipse, fais rebondir un chuchotement ou lance une planète en orbite !",
          zh: "用一根拉紧的绳子绕着两个图钉画出椭圆，把悄悄话反弹到另一端，或观察行星等面积扫过轨道！",
          yue: "用一條拉緊嘅繩繞住兩粒圖釘畫出橢圓，將悄悄話彈去另一邊，或者睇下行星點樣掃過相等面積！",
        },
        biggerIdea: {
          summary:
            "Loop a string around two thumbtacks and run your pencil around the slack: the two pieces of string trade length back and forth, yet their sum never changes. That same gentle curve bounces whispers from one spot to the other and guides every planet around our Sun.",
          formula: "|PF₁| + |PF₂| = 2a,   x²/a² + y²/b² = 1,   b² = a² − c²",
          note: "In Kepler Orbit mode, equal time wedges sweep equal areas ΔA = ½ r² Δθ; near the Sun the planet races fast, and far away it glides slow.",
        },
        mount: (ctx) => mountEllipseTwoPins(wrapCtx(ctx)),
      },
      {
        id: "log-scales-world",
        tier: "7-12",
        icon: "🔊",
        title: "Log Scales: Sound, Quakes & pH",
        prompt: "Slide across powers of ten to tame giant sound waves, earthquakes, and sour chemistry!",
        speech: {
          en: "Slide from one to one million times stronger and see how ten-times jumps turn into tidy single steps!",
          fr: "Glisse de un à un million de fois plus fort et découvre comment les sauts par dix deviennent de simples marches !",
          zh: "从一倍滑到一百万倍，看看十倍暴涨怎么变成整齐的加法台阶！",
          yue: "由一倍拉到一百萬倍，睇下十倍增長點樣變成整齊嘅加法台階！",
        },
        biggerIdea: {
          summary:
            "When whispers roar into thunder or mild rainwater turns sour like lemon juice, plain numbers swell past millions. Logarithms count how many times you multiplied by 10, turning dizzying towers into neat, cozy steps.",
          formula: "ΔdB = 10·log₁₀(I/I₀),   M = log₁₀(A/A₀),   pH = −log₁₀[H⁺]",
          note: "Each ×10 step adds +10 dB, adds +1.0 on the Richter amplitude scale (released energy scales ~31.6× per step), and drops pH by −1.",
        },
        mount: (ctx) => mountLogScalesWorld(wrapCtx(ctx)),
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
        id: "parabola-focus-dish",
        tier: "hs",
        icon: "📡",
        title: "Parabola Focus, Directrix & Dish",
        prompt: "Move the glowing focus F, slide the directrix floor, and watch sunbeams bounce straight home!",
        speech: {
          en: "Every point on a parabola sits equally far from the focus dot and the flat directrix line, catching parallel beams right into the dish!",
          fr: "Chaque point de la parabole est à égale distance du foyer et de la directrice, concentrant tous les rayons au foyer !",
          zh: "抛物线上的每一点到焦点和准线的距离永远相等，能把平行光束全部反射聚集到焦点！",
          yue: "拋物線上每一點去到焦點同準線嘅距離永遠一樣，可以將平行光線全部反射集中去焦點！",
        },
        biggerIdea: {
          summary:
            "Picture a cozy campfire point F and a straight garden fence below it. A parabola traces the exact footpath that stays just as close to the warm fire as to the fence—and because of that perfect balance, every incoming starlight beam bounces straight to F.",
          formula: "|PF| = d(P, directrix),   y − k = x² / (4p)   (|p| ≥ 0.35)",
          note: "The tangent at P bisects the angle between the vertical incoming ray and segment PF, guaranteeing reflection directly onto F.",
        },
        mount: (ctx) => mountParabolaFocusDish(wrapCtx(ctx)),
      },
      {
        id: "law-of-sines-cosines",
        tier: "hs",
        icon: "📐",
        title: "Law of Sines & Cosines",
        prompt: "Drag corners A, B, and C inside the circle and watch obtuse angles grow an extra square!",
        speech: {
          en: "Pull the triangle corners inside the circle to see every side match its opposite sine and watch Pythagoras bend!",
          fr: "Déplace les sommets du triangle dans le cercle pour vérifier la loi des sinus et la correction de Pythagore !",
          zh: "拖动圆内的三角形顶点，看看对边与正弦之比如何永远等于直径，并观察勾股定理的修正项！",
          yue: "拖動圓形入面嘅三角形頂點，睇下對邊同正弦之比點樣永遠等於直徑，仲有畢氏定理嘅修正項！",
        },
        biggerIdea: {
          summary:
            "Right triangles obey a neat square rule, but lean a corner wide open or pinch it tight and Pythagoras needs a friendly helper. Meanwhile, the circumcircle holds every side in perfect lockstep with the sine of its opposite angle.",
          formula: "c² = a² + b² − 2ab·cos(C),   a/sin(A) = b/sin(B) = c/sin(C) = 2R",
          note: "When ∠C < 90° (acute), −2ab cos C is green and trims area off a² + b²; when ∠C > 90° (obtuse), cos C < 0 so −2ab cos C turns red and adds area.",
        },
        mount: (ctx) => mountLawOfSinesCosines(wrapCtx(ctx)),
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
        id: "hyperbola-asymptotes",
        tier: "ug",
        icon: "⏳",
        title: "Hyperbola Asymptotes & Eccentricity",
        prompt: "Stretch the box corners a and b to steer twin wings hugging the dashed asymptote X!",
        speech: {
          en: "Stretch a and b to bend the twin hyperbola wings and watch the distance difference stay locked at two a!",
          fr: "Étire a et b pour guider les deux branches le long des asymptotes et garder la différence des distances constante !",
          zh: "拖动实轴 a 和虚轴 b，看双曲线两翼贴紧渐近线，到两焦点的距离差始终等于二 a！",
          yue: "拖動實軸 a 同虛軸 b，睇住雙曲線兩翼貼緊漸近線，同兩個焦點嘅距離差永遠等於二 a！",
        },
        biggerIdea: {
          summary:
            "Instead of adding two string lengths like an ellipse, a hyperbola subtracts them—and as its twin wings race far out into space, they snuggle ever closer to two straight diagonal rails without ever touching.",
          formula: "x²/a² − y²/b² = 1,   y = ±(b/a)x,   ||PF₁| − |PF₂|| = 2a,   e = c/a > 1",
          note: "Since c = √(a² + b²) > a, eccentricity e = c/a is always strictly greater than 1.",
        },
        mount: (ctx) => mountHyperbolaAsymptotes(wrapCtx(ctx)),
      },
      {
        id: "piecewise-inverse-mirror",
        tier: "ug",
        icon: "🔁",
        title: "Domain Lock & Inverse Mirror",
        prompt: "Slide fences L and R across the curve until the diagonal reflection becomes a true function!",
        speech: {
          en: "Slide the left and right fences to lock a one-to-one piece so its reflection across y equals x is a true function!",
          fr: "Déplace les bornes L et R pour rendre la courbe bijective afin que son symétrique soit une vraie fonction !",
          zh: "滑动左右边界 L 和 R 锁住单调区间，让关于 y 等于 x 的镜像曲线变成真正的单值函数！",
          yue: "移動左右邊界 L 同 R 鎖住單調區間，令關於 y 等於 x 嘅鏡像曲線變成真正嘅單值函數！",
        },
        biggerIdea: {
          summary:
            "A U-shaped curve visits the same height twice—on the left hill and on the right hill. Flip it sideways across y = x and it stacks two answers on top of each other until you politely shut one gate with a domain fence!",
          formula: "f(x) = x² on [0, ∞)  ⇔  f⁻¹(x) = √x   (1-to-1 passes Horizontal Line Test)",
          note: "Restricting f(x) to a strictly monotonic interval [L, R] guarantees the reflected inverse passes the Vertical Line Test everywhere.",
        },
        mount: (ctx) => mountPiecewiseInverseMirror(wrapCtx(ctx)),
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
