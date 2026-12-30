window.Experiments = (() => {
  const bank = (window.Experiments = window.Experiments || {});
  const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  function register(id, name, tierOrPlay, maybePlay) {
    const tier = typeof tierOrPlay === "string" ? tierOrPlay : undefined;
    const play = typeof tierOrPlay === "function" ? tierOrPlay : maybePlay;
    (bank[id] ||= []).push(tier ? { name, tier, play } : { name, play });
  }
  const { svg, shape: rawShape, handle, callout, drag } = LessonKit;
  function shape(parent, tag, attrs = {}, text) {
    const { onclick, ...rest } = attrs || {};
    const n = rawShape(parent, tag, rest, text);
    if (typeof onclick === "function") n.onclick = onclick;
    return n;
  }

  const numChoices = (val, altA, altB) => {
    const s = new Set([String(val)]);
    for (const c of [altA, altB, val + 1, Math.max(0, val - 1), val + 2, val + 3]) {
      if (s.size < 3) s.add(String(c));
    }
    return [...s];
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function makeBoardSvg(label, viewBox = "0 0 600 260") {
    const g = svg(label);
    g.setAttribute("viewBox", viewBox);
    return g;
  }

  // Shared helper for interactive SVG challenges that notify solution synchronously
  // and award win state with SFX on completion.
  function winBanner(feedback, B, text) {
    feedback.textContent = "★ " + text;
    B.sfx?.win();
  }

  // ── 1. GEOMETRY (?practice=geometry) ──────────────────────────────────────
  register("geometry", "Polygon angles", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const n = 4 + (round % 3); // 4, 5, or 6 corners
    const needDiags = n - 3;
    const cx = 185,
      cy = 132,
      R = 92;
    const pts = Array.from({ length: n }, (_, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
    });
    const diags = [];
    let pickedVertex = -1;

    const graph = makeBoardSvg("Convex polygon corner triangulator");
    const status = E("p", {
      style: "margin:0;font-weight:700;font-size:14px;color:var(--muted)",
    });

    const isAdjacent = (u, v) =>
      u === v || (u + 1) % n === v || (v + 1) % n === u;
    const hasDiag = (u, v) =>
      diags.some(([a, b]) => (a === u && b === v) || (a === v && b === u));

    // Check strict open-segment intersection on convex vertex indices
    function crosses(u, v) {
      const [lo, hi] = u < v ? [u, v] : [v, u];
      return diags.some(([a, b]) => {
        const [x, y] = a < b ? [a, b] : [b, a];
        if (x === lo || x === hi || y === lo || y === hi) return false;
        return (lo < x && x < hi && !(lo <= y && y <= hi)) ||
          (lo < y && y < hi && !(lo <= x && x <= hi));
      });
    }

    // Partition convex polygon [0..n-1] by non-crossing chords into faces
    function computeFaces() {
      let faces = [Array.from({ length: n }, (_, i) => i)];
      for (const [u, v] of diags) {
        const nextFaces = [];
        for (const f of faces) {
          const iu = f.indexOf(u),
            iv = f.indexOf(v);
          if (iu >= 0 && iv >= 0 && Math.abs(iu - iv) > 1 && !(Math.min(iu, iv) === 0 && Math.max(iu, iv) === f.length - 1)) {
            const lo = Math.min(iu, iv),
              hi = Math.max(iu, iv);
            nextFaces.push(f.slice(lo, hi + 1));
            nextFaces.push([...f.slice(hi), ...f.slice(0, lo + 1)]);
          } else {
            nextFaces.push(f);
          }
        }
        faces = nextFaces;
      }
      return faces;
    }

    function tryConnect(u, v) {
      if (diags.length >= needDiags) return;
      if (u === v) {
        pickedVertex = -1;
        paint();
        return;
      }
      if (isAdjacent(u, v)) {
        feedback.textContent = "Those two corners already share an outer edge! Pick a corner across the shape.";
        B.sfx?.boing();
        pickedVertex = -1;
        paint();
        return;
      }
      if (hasDiag(u, v)) {
        feedback.textContent = "You already sliced that diagonal! Try a different pair of corners.";
        B.sfx?.boing();
        pickedVertex = -1;
        paint();
        return;
      }
      if (crosses(u, v)) {
        feedback.textContent = "Oops — diagonals can't cross each other! Slice an unsplit corner.";
        B.sfx?.boing();
        pickedVertex = -1;
        paint();
        return;
      }
      diags.push([u, v]);
      pickedVertex = -1;
      paint();
      if (diags.length === needDiags) {
        winBanner(
          feedback,
          B,
          `${n} corners split cleanly into ${n - 2} triangles = ${(n - 2) * 180}°!`,
        );
      } else {
        B.sfx?.tone(380 + diags.length * 80);
        feedback.textContent = `Nice slice! Draw ${needDiags - diags.length} more diagonal${needDiags - diags.length === 1 ? "" : "s"}.`;
      }
    }

    function paint() {
      graph.replaceChildren();
      const faces = computeFaces();
      const triColors = ["#FDE9C6", "#D9EFFD", "#D4F3E0", "#EDE6FE"];
      let triCount = 0;

      faces.forEach((f) => {
        const isTri = f.length === 3;
        const color = isTri ? triColors[triCount++ % triColors.length] : "var(--surface-low)";
        shape(graph, "polygon", {
          points: f.map((idx) => pts[idx].map((v) => v.toFixed(1)).join(",")).join(" "),
          fill: color,
          stroke: "var(--accent)",
          "stroke-width": 2.5,
        });
        if (isTri) {
          const mx = f.reduce((s, idx) => s + pts[idx][0], 0) / 3;
          const my = f.reduce((s, idx) => s + pts[idx][1], 0) / 3;
          shape(
            graph,
            "text",
            {
              x: mx,
              y: my + 5,
              "text-anchor": "middle",
              "font-size": 14,
              "font-weight": 800,
              fill: "var(--ink)",
              "pointer-events": "none",
            },
            "180°",
          );
        }
      });

      for (const [u, v] of diags) {
        shape(graph, "line", {
          x1: pts[u][0],
          y1: pts[u][1],
          x2: pts[v][0],
          y2: pts[v][1],
          stroke: "#d97706",
          "stroke-width": 3.5,
          "stroke-dasharray": "6 3",
          "stroke-linecap": "round",
        });
      }

      pts.forEach(([x, y], i) => {
        const selected = i === pickedVertex;
        const validPartner =
          pickedVertex >= 0 &&
          !isAdjacent(pickedVertex, i) &&
          !hasDiag(pickedVertex, i) &&
          !crosses(pickedVertex, i);
        const g = shape(graph, "g", {
          role: "button",
          tabindex: 0,
          "aria-label": `Corner ${i + 1}`,
          style: "cursor:pointer",
          onclick: () => {
            if (diags.length >= needDiags) return;
            if (pickedVertex < 0) {
              pickedVertex = i;
              B.sfx?.pop();
              paint();
              feedback.textContent = `Corner ${i + 1} chosen — now tap a glowing opposite corner!`;
            } else {
              tryConnect(pickedVertex, i);
            }
          },
        });
        g.onkeydown = (e) => {
          if (["Enter", " "].includes(e.key)) {
            e.preventDefault();
            g.onclick();
          }
        };
        shape(g, "circle", { cx: x, cy: y, r: 22, fill: "transparent" });
        shape(g, "circle", {
          cx: x,
          cy: y,
          r: selected ? 14 : validPartner ? 12 : 10,
          fill: selected ? "#d97706" : validPartner ? "#15803d" : "var(--surface-lowest)",
          stroke: selected ? "#fff" : "var(--accent)",
          "stroke-width": 3,
        });
        shape(
          g,
          "text",
          {
            x,
            y: y + 4,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": 800,
            fill: selected || validPartner ? "#fff" : "var(--ink)",
            "pointer-events": "none",
          },
          String(i + 1),
        );
      });

      // Right-hand scoreboard panel
      shape(graph, "rect", {
        x: 348,
        y: 26,
        width: 234,
        height: 208,
        rx: 18,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 2,
      });
      shape(
        graph,
        "text",
        { x: 465, y: 60, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        `${n}-Sided Polygon`,
      );
      shape(
        graph,
        "text",
        { x: 465, y: 98, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" },
        `Diagonals: ${diags.length} / ${needDiags}`,
      );
      shape(
        graph,
        "text",
        { x: 465, y: 138, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--accent)" },
        `${triCount} / ${n - 2} triangles`,
      );
      shape(
        graph,
        "text",
        { x: 465, y: 178, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--ink)" },
        diags.length === needDiags
          ? `Total = ${(n - 2) * 180}°`
          : `So far: ${triCount * 180}°`,
      );
      shape(
        graph,
        "text",
        { x: 465, y: 212, "text-anchor": "middle", "font-size": 12.5, "font-weight": 600, fill: "var(--muted)" },
        diags.length === needDiags ? "Every triangle holds 180°!" : "Tap 2 opposite corners to slice",
      );

      status.textContent = `Diagonals drawn: ${diags.length} of ${needDiags} · Triangles formed: ${triCount}`;
    }

    const resetBtn = E("button", {
      text: "↺ Clear cuts",
      onclick: () => {
        diags.length = 0;
        pickedVertex = -1;
        feedback.textContent = "Tap two opposite corners to slice the polygon into triangles!";
        paint();
      },
    });

    stage.append(
      E("h2", { text: `Slice this ${n}-sided shape into 180° triangles` }),
      graph,
      status,
      E("div", { class: "controls center" }, [resetBtn]),
    );
    const fan = Array.from({ length: needDiags }, (_, k) => `1–${k + 3}`).join(", ");
    solution(
      `Connect non-crossing diagonals (for example ${fan}) to split the ${n}-gon into ${n - 2} triangles (${(n - 2) * 180}° total).\nA convex n-sided polygon always splits into n − 2 triangles.`,
    );
    feedback.textContent = "Tap one corner, then tap an opposite corner to slice a diagonal!";
    paint();
  });

  register("geometry", "Perimeter", "3-6", ({ E, B, stage, solution, feedback }, round) => {
    const sideLen = 2 + (round % 5);
    const n = 6,
      cx = 185,
      cy = 132,
      R = 90;
    const pts = Array.from({ length: n }, (_, i) => {
      const ang = -Math.PI / 6 + (i * 2 * Math.PI) / n;
      return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
    });
    const fenced = Array(n).fill(false);
    let turtlePos = pts[0];
    const graph = makeBoardSvg("Hexagon perimeter fence builder");

    function paint() {
      graph.replaceChildren();
      shape(graph, "polygon", {
        points: pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "),
        fill: "#E9F7EC",
        stroke: "var(--line)",
        "stroke-width": 2,
      });

      const doneCount = fenced.filter(Boolean).length;
      for (let i = 0; i < n; i++) {
        const [x1, y1] = pts[i],
          [x2, y2] = pts[(i + 1) % n];
        const mx = (x1 + x2) / 2,
          my = (y1 + y2) / 2;
        const on = fenced[i];
        const edgeG = shape(graph, "g", {
          role: "button",
          tabindex: 0,
          "aria-label": `Side ${i + 1}, length ${sideLen}`,
          style: "cursor:pointer",
          onclick: () => {
            if (fenced[i]) return;
            fenced[i] = true;
            turtlePos = [x2, y2];
            const nowDone = fenced.filter(Boolean).length;
            paint();
            if (nowDone === n) {
              winBanner(
                feedback,
                B,
                `Fence complete! 6 sides × ${sideLen} steps = ${6 * sideLen} steps all the way around.`,
              );
            } else {
              B.sfx?.tone(330 + nowDone * 55);
              feedback.textContent = `Fenced side ${i + 1} (+${sideLen} steps)! Tap ${n - nowDone} more side${n - nowDone === 1 ? "" : "s"}.`;
            }
          },
        });
        edgeG.onkeydown = (e) => {
          if (["Enter", " "].includes(e.key)) {
            e.preventDefault();
            edgeG.onclick();
          }
        };
        shape(edgeG, "line", {
          x1,
          y1,
          x2,
          y2,
          stroke: "transparent",
          "stroke-width": 26,
        });
        shape(edgeG, "line", {
          x1,
          y1,
          x2,
          y2,
          stroke: on ? "#b45309" : "#94a3b8",
          "stroke-width": on ? 7 : 4,
          "stroke-dasharray": on ? "none" : "8 6",
          "stroke-linecap": "round",
        });
        shape(edgeG, "rect", {
          x: mx - 14,
          y: my - 11,
          width: 28,
          height: 22,
          rx: 8,
          fill: on ? "#FDE9C6" : "var(--surface-lowest)",
          stroke: on ? "#b45309" : "var(--line-strong)",
          "stroke-width": 1.5,
        });
        shape(
          edgeG,
          "text",
          {
            x: mx,
            y: my + 4,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": 800,
            fill: "var(--ink)",
            "pointer-events": "none",
          },
          String(sideLen),
        );
      }

      pts.forEach(([x, y]) =>
        shape(graph, "circle", { cx: x, cy: y, r: 5, fill: "#78350f" }),
      );
      shape(
        graph,
        "text",
        { x: turtlePos[0], y: turtlePos[1] + 8, "text-anchor": "middle", "font-size": 24, "pointer-events": "none" },
        "🐢",
      );

      // Measuring tape panel
      const total = doneCount * sideLen;
      shape(graph, "rect", {
        x: 348,
        y: 26,
        width: 234,
        height: 208,
        rx: 18,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 2,
      });
      shape(
        graph,
        "text",
        { x: 465, y: 60, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" },
        "Fence Tape Measure",
      );
      shape(graph, "rect", { x: 374, y: 84, width: 182, height: 22, rx: 11, fill: "var(--surface-container)" });
      if (doneCount > 0) {
        shape(graph, "rect", {
          x: 374,
          y: 84,
          width: (182 * doneCount) / n,
          height: 22,
          rx: 11,
          fill: "#15803d",
        });
      }
      shape(
        graph,
        "text",
        { x: 465, y: 142, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "var(--accent)" },
        `${total} / ${6 * sideLen} steps`,
      );
      shape(
        graph,
        "text",
        { x: 465, y: 176, "text-anchor": "middle", "font-size": 13.5, "font-weight": 700, fill: "var(--muted)" },
        `${doneCount} of 6 sides fenced`,
      );
      shape(
        graph,
        "text",
        { x: 465, y: 206, "text-anchor": "middle", "font-size": 12.5, "font-weight": 600, fill: "var(--muted)" },
        `Each side = ${sideLen} steps`,
      );
    }

    stage.append(
      E("h2", { text: `Tap every dashed side (${sideLen} steps each) to fence the garden` }),
      graph,
    );
    solution(
      `Fence all 6 sides of length ${sideLen}: 6 × ${sideLen} = ${6 * sideLen} steps.\nPerimeter adds the length of every outer edge around the shape.`,
    );
    feedback.textContent = "Tap any dashed edge to walk the turtle and lay fence!";
    paint();
  });

  // ── 2. MULTIVARIABLE (30 − x² − y²) ───────────────────────────────────────
  register("multivariable", "Hill height", "ug", ({ E, B, stage, solution, feedback }, round) => {
    const a = 1 + (round % 3);
    const b = 1 + ((round >> 1) % 3);
    const targetH = 30 - a * a - b * b;
    let hx = 0,
      hy = 0,
      won = false,
      firstDraw = true;
    const graph = makeBoardSvg("Contour mountain map and side elevation profile", "0 0 600 280");
    const readout = E("p", {
      "aria-live": "polite",
      style: "margin:0;font-weight:800;font-size:14px",
    });

    const cx = 172,
      cy = 142,
      scale = 27;
    const px = (x) => cx + x * scale;
    const py = (y) => cy - y * scale;

    function paint() {
      graph.replaceChildren();
      const rings = [
        [4, "rgba(16, 185, 129, 0.10)"],
        [3.2, "rgba(16, 185, 129, 0.18)"],
        [2.4, "rgba(16, 185, 129, 0.26)"],
        [1.6, "rgba(16, 185, 129, 0.36)"],
        [0.8, "rgba(16, 185, 129, 0.48)"],
      ];
      for (const [r, fill] of rings) {
        shape(graph, "circle", {
          cx,
          cy,
          r: r * scale,
          fill,
          stroke: "var(--accent)",
          "stroke-opacity": 0.35,
          "stroke-width": 1.5,
        });
      }
      // Target contour ring at radius sqrt(a² + b²)
      const targetR = Math.hypot(a, b);
      shape(graph, "circle", {
        cx,
        cy,
        r: targetR * scale,
        fill: "none",
        stroke: "#d97706",
        "stroke-width": 2.2,
        "stroke-dasharray": "6 4",
      });
      // Axes with ticks
      shape(graph, "line", { x1: cx - 115, y1: cy, x2: cx + 115, y2: cy, stroke: "var(--line-strong)" });
      shape(graph, "line", { x1: cx, y1: cy - 115, x2: cx, y2: cy + 115, stroke: "var(--line-strong)" });
      for (const t of [-3, -2, -1, 1, 2, 3]) {
        shape(graph, "text", { x: px(t), y: cy + 13, "text-anchor": "middle", "font-size": 10, fill: "var(--muted)" }, String(t));
        shape(graph, "text", { x: cx - 10, y: py(t) + 3, "text-anchor": "end", "font-size": 10, fill: "var(--muted)" }, String(t));
      }
      // Peak marker
      shape(graph, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 15 }, "⛰️");
      // Target flag at (a, b)
      shape(graph, "circle", { cx: px(a), cy: py(b), r: 14, fill: "#FDE9C6", stroke: "#d97706", "stroke-width": 2 });
      shape(graph, "text", { x: px(a), y: py(b) + 6, "text-anchor": "middle", "font-size": 17 }, "🏁");
      shape(
        graph,
        "text",
        { x: px(a), y: py(b) - 18, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#92400e" },
        `(${a}, ${b})`,
      );

      // Uphill gradient arrow ∇h = (-2x, -2y)
      const len = Math.hypot(hx, hy);
      if (len > 0.18) {
        const factor = Math.min(0.85, len) / len;
        const ax = px(hx - hx * factor),
          ay = py(hy - hy * factor),
          ang = Math.atan2(ay - py(hy), ax - px(hx));
        shape(graph, "line", {
          x1: px(hx),
          y1: py(hy),
          x2: ax,
          y2: ay,
          stroke: "#eab308",
          "stroke-width": 5,
          "stroke-linecap": "round",
        });
        shape(graph, "polygon", {
          points: [
            [ax, ay],
            [ax - 12 * Math.cos(ang - 0.5), ay - 12 * Math.sin(ang - 0.5)],
            [ax - 12 * Math.cos(ang + 0.5), ay - 12 * Math.sin(ang + 0.5)],
          ]
            .map((p) => p.join(","))
            .join(" "),
          fill: "#eab308",
        });
      }

      const h = Math.max(0, 30 - hx * hx - hy * hy);
      handle(graph, px(hx), py(hy), {
        color: "#f97352",
        r: 15,
        label: "🐞",
        pulse: firstDraw,
      });
      callout(graph, px(hx), py(hy), `h = ${h.toFixed(1)}`, { dy: -26 });
      firstDraw = false;

      // Side elevation slice on the right (x=330..584, y=24..252)
      shape(graph, "rect", {
        x: 330,
        y: 22,
        width: 254,
        height: 234,
        rx: 18,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 2,
      });
      shape(
        graph,
        "text",
        { x: 457, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" },
        `Side profile at y = ${hy.toFixed(1)}`,
      );
      const sx = (u) => 457 + u * 26;
      const sy = (hv) => 232 - hv * 5.2;
      const slicePts = Array.from({ length: 33 }, (_, i) => {
        const xv = -4 + (i * 8) / 32;
        return [sx(xv), sy(Math.max(0, 30 - xv * xv - hy * hy))];
      });
      shape(graph, "polygon", {
        points: `${sx(-4)},${sy(0)} ${slicePts.map((p) => p.join(",")).join(" ")} ${sx(4)},${sy(0)}`,
        fill: "rgba(13, 122, 95, 0.18)",
      });
      shape(graph, "polyline", {
        points: slicePts.map((p) => p.join(",")).join(" "),
        fill: "none",
        stroke: "var(--accent)",
        "stroke-width": 3,
      });
      // Target altitude dashed line
      shape(graph, "line", {
        x1: 344,
        y1: sy(targetH),
        x2: 570,
        y2: sy(targetH),
        stroke: "#d97706",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });
      shape(
        graph,
        "text",
        { x: 568, y: sy(targetH) - 5, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#b45309" },
        `Goal h = ${targetH}`,
      );
      shape(graph, "circle", { cx: sx(hx), cy: sy(h), r: 7, fill: "#f97352", stroke: "#fff", "stroke-width": 2 });
      shape(
        graph,
        "text",
        { x: 457, y: 248, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" },
        `30 − (${hx.toFixed(1)})² − (${hy.toFixed(1)})² = ${h.toFixed(1)}`,
      );

      readout.textContent = `Hiker at (${hx.toFixed(1)}, ${hy.toFixed(1)}) · Height = ${h.toFixed(1)} · Goal (${a}, ${b}) → ${targetH}`;
    }

    drag(graph, (gx, gy, e) => {
      const nx = clamp((gx - cx) / scale, -3.8, 3.8);
      const ny = clamp((cy - gy) / scale, -3.8, 3.8);
      hx = Math.round(nx * 4) / 4;
      hy = Math.round(ny * 4) / 4;
      const dist = Math.hypot(hx - a, hy - b);
      if (dist <= 0.35) {
        hx = a;
        hy = b;
        if (!won) {
          won = true;
          winBanner(feedback, B, `Reached (${a}, ${b})! Height = 30 − ${a}² − ${b}² = ${targetH}.`);
        }
      } else if (e.type === "pointerdown") {
        B.sfx?.tone(220 + Math.max(0, 30 - hx * hx - hy * hy) * 14);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Walk the ladybug to (${a}, ${b}) and see height = 30 − x² − y²` }),
      graph,
      readout,
    );
    solution(
      `30 − ${a}² − ${b}² = ${targetH}\nSquare each distance from the peak (0, 0) and subtract both from 30.`,
    );
    feedback.textContent = `Drag the ladybug onto the 🏁 flag at (${a}, ${b})!`;
    paint();
  });

  register("multivariable", "Contour walk", "ug", ({ E, B, stage, solution, feedback }, round) => {
    const r = 2 + (round % 2);
    const h0 = 30 - r * r;
    let hx = r,
      hy = 0,
      maxAngle = 0,
      strayed = false,
      won = false;
    const trail = [[r, 0]];
    const graph = makeBoardSvg("Stay-level contour walk on hill", "0 0 600 280");
    const cx = 185,
      cy = 148,
      scale = 30;
    const px = (x) => cx + x * scale;
    const py = (y) => cy - y * scale;

    function paint() {
      graph.replaceChildren();
      for (const [ringR, op] of [[4, 0.08], [3, 0.16], [2, 0.25], [1, 0.36]]) {
        shape(graph, "circle", { cx, cy, r: ringR * scale, fill: `rgba(16,185,129,${op})`, stroke: "var(--line)" });
      }
      // Contour circle of radius r
      shape(graph, "circle", {
        cx,
        cy,
        r: r * scale,
        fill: "none",
        stroke: "#d97706",
        "stroke-width": 4,
        "stroke-dasharray": "7 5",
      });
      shape(graph, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 16 }, "⛰️");
      shape(graph, "circle", { cx: px(r), cy: py(0), r: 10, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2 });
      shape(graph, "text", { x: px(r), y: py(0) + 22, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ink)" }, `Start (${r},0)`);
      shape(graph, "circle", { cx: px(0), cy: py(r), r: 14, fill: "#FDE9C6", stroke: "#d97706", "stroke-width": 2 });
      shape(graph, "text", { x: px(0), y: py(r) + 6, "text-anchor": "middle", "font-size": 17 }, "🚩");
      shape(graph, "text", { x: px(0), y: py(r) - 18, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#92400e" }, `Goal (0,${r})`);

      if (trail.length > 1) {
        shape(graph, "polyline", {
          points: trail.map(([tx, ty]) => `${px(tx).toFixed(1)},${py(ty).toFixed(1)}`).join(" "),
          fill: "none",
          stroke: strayed ? "#dc2626" : "#eab308",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
        });
      }

      const hNow = 30 - hx * hx - hy * hy;
      const dh = hNow - h0;
      handle(graph, px(hx), py(hy), { color: "#f97352", r: 15, label: "🐞", pulse: trail.length === 1 });

      // Altimeter panel
      shape(graph, "rect", {
        x: 348,
        y: 26,
        width: 234,
        height: 222,
        rx: 18,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 2,
      });
      shape(graph, "text", { x: 465, y: 58, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, "Level Altimeter");
      shape(graph, "text", { x: 465, y: 92, "text-anchor": "middle", "font-size": 13.5, "font-weight": 700, fill: "var(--muted)" }, `Start height h₀ = ${h0}`);
      shape(graph, "text", { x: 465, y: 132, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: Math.abs(dh) > 2.2 ? "#dc2626" : "#15803d" }, `h = ${hNow.toFixed(1)}`);
      shape(graph, "text", { x: 465, y: 168, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Δh = ${dh >= 0 ? "+" : ""}${dh.toFixed(1)}`);
      shape(graph, "text", { x: 465, y: 204, "text-anchor": "middle", "font-size": 12.5, "font-weight": 600, fill: "var(--muted)" }, Math.abs(dh) <= 2.2 ? "Right on the level ring!" : "Too far off the ring!");
      shape(graph, "text", { x: 465, y: 228, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--accent)" }, "Contour lines keep Δh = 0");
    }

    drag(graph, (gx, gy) => {
      if (won) return;
      hx = clamp((gx - cx) / scale, -0.4, r + 1.2);
      hy = clamp((cy - gy) / scale, -0.4, r + 1.2);
      const hNow = 30 - hx * hx - hy * hy;
      const off = Math.abs(hNow - h0) > 2.2;
      if (off) {
        if (!strayed) B.sfx?.boing();
        strayed = true;
        feedback.textContent = `Hold on! Height shifted to ${hNow.toFixed(1)} — hug the dashed ring at height ${h0}!`;
      } else {
        strayed = false;
        feedback.textContent = `Staying level at height ${h0}! Keep following the ring to (0, ${r}).`;
      }
      trail.push([hx, hy]);
      if (trail.length > 60) trail.shift();
      const ang = Math.atan2(hy, hx);
      if (ang > maxAngle) maxAngle = ang;
      if (!off && Math.hypot(hx, hy - r) <= 0.45 && maxAngle > 0.6) {
        hx = 0;
        hy = r;
        won = true;
        winBanner(feedback, B, `Height changed by 0! Both (${r}, 0) and (0, ${r}) lie on the same level ring (h = ${h0}).`);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Walk along the equal-height ring from (${r}, 0) to (0, ${r})` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "↺ Reset trail",
          onclick: () => {
            hx = r;
            hy = 0;
            maxAngle = 0;
            strayed = false;
            won = false;
            trail.length = 0;
            trail.push([r, 0]);
            feedback.textContent = `Drag the ladybug along the dashed ring so height stays ${h0}!`;
            paint();
          },
        }),
      ]),
    );
    solution(
      `0 · Change in height is 0 along a contour.\nBoth (${r}, 0) and (0, ${r}) sit distance ${r} from the peak, so both have height ${h0}.`,
    );
    feedback.textContent = `Drag the ladybug along the dashed ring so height stays ${h0}!`;
    paint();
  });

  // ── 3. MATH (Ten-Frame Join & Separate) ───────────────────────────────────
  register("math", "Join", "3-6", ({ E, B, stage, solution, feedback, shuffle }, round) => {
    const a = 2 + (round % 4);
    const b = 1 + ((round >> 1) % 4);
    let placed = 0;
    const graph = makeBoardSvg("Ten-frame marble counter", "0 0 600 190");
    const choicesBox = E("div", { class: "choices" });
    let answered = false;

    function paint() {
      graph.replaceChildren();
      // Ten-frame 5x2
      const sx = 95,
        sy = 26,
        cell = 54;
      shape(graph, "rect", { x: sx - 8, y: sy - 8, width: 5 * cell + 16, height: 2 * cell + 16, rx: 16, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      for (let i = 0; i < 10; i++) {
        const col = i % 5,
          row = Math.floor(i / 5);
        const x = sx + col * cell + cell / 2,
          y = sy + row * cell + cell / 2;
        shape(graph, "rect", { x: sx + col * cell + 4, y: sy + row * cell + 4, width: cell - 8, height: cell - 8, rx: 10, fill: "var(--surface-lowest)", stroke: "var(--line)" });
        if (i < a) {
          shape(graph, "circle", { cx: x, cy: y, r: 16, fill: "#f97316", stroke: "#c2410c", "stroke-width": 2 });
        } else if (i < a + placed) {
          shape(graph, "circle", { cx: x, cy: y, r: 16, fill: "#2563eb", stroke: "#1d4ed8", "stroke-width": 2 });
        }
      }
      // Waiting blue marbles tray on the right
      const remaining = b - placed;
      shape(graph, "rect", { x: 400, y: 24, width: 175, height: 112, rx: 16, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2 });
      shape(graph, "text", { x: 487, y: 48, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0b4166" }, remaining ? `Tap blue marbles (${remaining})` : "All packed!");
      for (let k = 0; k < remaining; k++) {
        const bx = 434 + (k % 2) * 52,
          by = 82 + Math.floor(k / 2) * 34;
        const m = shape(graph, "circle", { cx: bx, cy: by, r: 15, fill: "#2563eb", stroke: "#fff", "stroke-width": 2, style: "cursor:pointer" });
        m.onclick = () => {
          placed++;
          B.sfx?.pop();
          paint();
        };
      }
      shape(graph, "text", { x: 300, y: 174, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `${a} orange + ${placed} blue packed = ${a + placed}`);
    }

    const total = a + b;
    for (const opt of shuffle(numChoices(total, total + 1, total - 1))) {
      choicesBox.append(
        E("button", {
          text: opt,
          onclick: (e) => {
            if (answered) return;
            if (Number(opt) === total) {
              placed = b;
              answered = true;
              paint();
              e.currentTarget.classList.add("won");
              winBanner(feedback, B, `${a} + ${b} = ${total} marbles together!`);
            } else {
              B.sfx?.boing();
              feedback.textContent = "Pack the blue marbles into the frame and count all the circles!";
            }
          },
        }),
      );
    }

    stage.append(
      E("h2", { text: `Pack ${b} blue marbles with the ${a} orange ones — how many in all?` }),
      graph,
      choicesBox,
    );
    solution(`${total} · ${a} + ${b} = ${total}`);
    feedback.textContent = "Tap the blue marbles to drop them in, then pick the total!";
    paint();
  });

  register("math", "Separate", "3-6", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 4);
    const b = 1 + ((round >> 1) % 4);
    const total = a + b;
    let given = 0;
    const graph = makeBoardSvg("Separate pears into a picnic basket", "0 0 600 190");

    function paint() {
      graph.replaceChildren();
      shape(graph, "rect", { x: 34, y: 20, width: 324, height: 120, rx: 16, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      shape(graph, "text", { x: 196, y: 44, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `On the table (${total - given} left)`);
      for (let i = 0; i < total; i++) {
        const col = i % 5,
          row = Math.floor(i / 5);
        const px = 68 + col * 62,
          py = 78 + row * 40;
        const stayed = i < total - given;
        if (stayed) {
          const p = shape(graph, "text", { x: px, y: py + 8, "text-anchor": "middle", "font-size": 28, style: "cursor:pointer" }, "🍐");
          p.onclick = () => {
            if (given >= b) return;
            given++;
            B.sfx?.whoosh();
            paint();
            if (given === b) {
              winBanner(feedback, B, `${total} − ${b} = ${a} pears stay on the table!`);
            } else {
              feedback.textContent = `Gave ${given} of ${b}. Tap ${b - given} more pear${b - given === 1 ? "" : "s"}!`;
            }
          };
        }
      }
      // Gift basket
      shape(graph, "rect", { x: 386, y: 20, width: 180, height: 120, rx: 16, fill: "#FDE9C6", stroke: "#b45309", "stroke-width": 2 });
      shape(graph, "text", { x: 476, y: 44, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#662D04" }, `Gift basket (${given} / ${b})`);
      for (let k = 0; k < given; k++) {
        shape(graph, "text", { x: 418 + (k % 3) * 44, y: 84 + Math.floor(k / 3) * 34, "text-anchor": "middle", "font-size": 24 }, "🍐");
      }
      shape(graph, "text", { x: 300, y: 170, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `${total} − ${given} = ${total - given} staying`);
    }

    stage.append(
      E("h2", { text: `Tap ${b} pears to put them in the gift basket — how many stay?` }),
      graph,
    );
    solution(`${a} · ${total} − ${b} = ${a}`);
    feedback.textContent = `Tap ${b} pears on the table to pack them away!`;
    paint();
  });

  // ── 4. FRACTIONS ──────────────────────────────────────────────────────────
  register("fractions", "Equal shares", "3-6", ({ E, B, stage, solution, feedback, shuffle }, round) => {
    const pizzas = 2 + (round % 3); // 2..4
    const cuts = 2 + ((round >> 1) % 3); // 2..4 slices per pizza
    let currentCuts = 1;
    let answered = false;
    const graph = makeBoardSvg("Pizza slicer", "0 0 600 190");
    const cutterRow = E("div", { class: "controls center" });
    const choiceRow = E("div", { class: "choices" });

    function drawPizza(cx, cy, r, slices) {
      shape(graph, "circle", { cx, cy, r, fill: "#fcd34d", stroke: "#b45309", "stroke-width": 4 });
      shape(graph, "circle", { cx, cy, r: r - 7, fill: "#fef08a", stroke: "#f97316", "stroke-width": 2 });
      if (slices > 1) {
        for (let s = 0; s < slices; s++) {
          const ang = (s * 2 * Math.PI) / slices - Math.PI / 2;
          shape(graph, "line", { x1: cx, y1: cy, x2: cx + r * Math.cos(ang), y2: cy + r * Math.sin(ang), stroke: "#9a3412", "stroke-width": 2.5 });
        }
      }
    }

    function paint() {
      graph.replaceChildren();
      const spacing = 540 / pizzas;
      for (let p = 0; p < pizzas; p++) {
        drawPizza(60 + spacing * (p + 0.5), 90, Math.min(58, spacing * 0.4), currentCuts);
      }
      shape(graph, "text", { x: 300, y: 175, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `${pizzas} pizzas × ${currentCuts} ${currentCuts === 1 ? "whole" : "slices each"} = ${pizzas * currentCuts} pieces`);
    }

    for (const k of [2, 3, 4]) {
      cutterRow.append(
        E("button", {
          text: `🍕 Cut into ${k}`,
          onclick: () => {
            currentCuts = k;
            B.sfx?.pop();
            paint();
            feedback.textContent = k === cuts ? "Great cuts! Now tap how many slices in all." : `Try cutting into ${cuts} equal slices per pizza!`;
          },
        }),
      );
    }

    const goal = pizzas * cuts;
    for (const opt of shuffle(numChoices(goal, goal + pizzas, goal - 1))) {
      choiceRow.append(
        E("button", {
          text: opt + " slices",
          onclick: (e) => {
            if (answered) return;
            if (Number(opt) === goal) {
              currentCuts = cuts;
              answered = true;
              paint();
              e.currentTarget.classList.add("won");
              winBanner(feedback, B, `${pizzas} pizzas × ${cuts} slices = ${goal} equal slices!`);
            } else {
              B.sfx?.boing();
              feedback.textContent = `First tap "Cut into ${cuts}", then count all slices!`;
            }
          },
        }),
      );
    }

    stage.append(
      E("h2", { text: `Cut each of the ${pizzas} pizzas into ${cuts} slices. How many slices?` }),
      graph,
      cutterRow,
      choiceRow,
    );
    solution(`${goal} · ${pizzas} pizzas × ${cuts} slices each = ${goal}`);
    feedback.textContent = `Tap "Cut into ${cuts}" to slice the pizzas, then pick the total!`;
    paint();
  });

  register("fractions", "Equivalent fractions", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const num = 1 + (round % 3);
    const den = num + 1 + ((round >> 1) % 3);
    let split = false;
    let lit = Array(den * 2).fill(false);
    for (let i = 0; i < num * 2; i++) lit[i] = false;
    const graph = makeBoardSvg("Aligned split-bar fraction matcher", "0 0 600 185");

    function paint() {
      graph.replaceChildren();
      const bx = 50,
        bw = 500;
      shape(graph, "text", { x: bx, y: 24, "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Goal bar: ${num} / ${den}`);
      for (let i = 0; i < den; i++) {
        const w = bw / den;
        shape(graph, "rect", {
          x: bx + i * w,
          y: 34,
          width: w - 2,
          height: 44,
          rx: 6,
          fill: i < num ? "#fbbf24" : "var(--surface-low)",
          stroke: "var(--ink)",
          "stroke-width": 1.5,
        });
      }

      const parts = split ? den * 2 : den;
      const litCount = lit.slice(0, parts).filter(Boolean).length;
      shape(graph, "text", { x: bx, y: 106, "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Your bar: ${litCount} / ${parts}`);
      for (let i = 0; i < parts; i++) {
        const w = bw / parts;
        const r = shape(graph, "rect", {
          x: bx + i * w,
          y: 116,
          width: w - 2,
          height: 48,
          rx: 6,
          fill: lit[i] ? "#34d399" : "var(--surface-low)",
          stroke: "var(--ink)",
          "stroke-width": 1.5,
          style: "cursor:pointer",
        });
        r.onclick = () => {
          lit[i] = !lit[i];
          const count = lit.slice(0, parts).filter(Boolean).length;
          paint();
          if (split && count === num * 2) {
            winBanner(feedback, B, `${num}/${den} matches ${num * 2}/${den * 2} — both shade the exact same width!`);
          } else {
            B.sfx?.pop();
          }
        };
      }
    }

    const splitBtn = E("button", {
      text: "✂️ Split every piece in 2",
      onclick: () => {
        split = !split;
        lit.fill(false);
        B.sfx?.whoosh();
        paint();
        feedback.textContent = split
          ? `Now tap ${num * 2} small pieces to match the gold bar above!`
          : "Tap Split to double the pieces!";
      },
    });

    stage.append(
      E("h2", { text: `Split the bar in two, then match ${num}/${den}` }),
      graph,
      E("div", { class: "controls center" }, [splitBtn]),
    );
    solution(`${num * 2} · ${num}/${den} = ${num * 2}/${den * 2} (double both top and bottom).`);
    feedback.textContent = `Tap "Split every piece in 2", then shade ${num * 2} pieces!`;
    paint();
  });

  // ── 5. LONG DIVISION ──────────────────────────────────────────────────────
  register("long_division", "Fair baskets", "3-6", ({ E, B, stage, solution, feedback }, round) => {
    const perBasket = 2 + (round % 4);
    const baskets = 2 + ((round >> 1) % 3);
    const total = perBasket * baskets;
    let roundsDealt = 0;
    const graph = makeBoardSvg("Apple dealing baskets", "0 0 600 190");

    function paint() {
      graph.replaceChildren();
      const left = total - roundsDealt * baskets;
      shape(graph, "rect", { x: 24, y: 18, width: 552, height: 52, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      shape(graph, "text", { x: 40, y: 49, "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Crate (${left} left): ` + "🍎".repeat(left));

      const bw = 540 / baskets;
      for (let b = 0; b < baskets; b++) {
        const bx = 30 + b * bw + 6;
        shape(graph, "rect", { x: bx, y: 86, width: bw - 12, height: 86, rx: 14, fill: "#FDE9C6", stroke: "#b45309", "stroke-width": 2 });
        shape(graph, "text", { x: bx + (bw - 12) / 2, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#662D04" }, `Basket ${b + 1}: ${roundsDealt}`);
        shape(graph, "text", { x: bx + (bw - 12) / 2, y: 148, "text-anchor": "middle", "font-size": 20 }, "🍎".repeat(roundsDealt));
      }
    }

    const dealBtn = E("button", {
      text: `🍎 Deal 1 apple to each basket (${baskets})`,
      onclick: () => {
        if (roundsDealt >= perBasket) return;
        roundsDealt++;
        paint();
        if (roundsDealt === perBasket) {
          winBanner(feedback, B, `${total} ÷ ${baskets} = ${perBasket} apples in each basket!`);
        } else {
          B.sfx?.pop();
          feedback.textContent = `Each basket has ${roundsDealt}. Keep dealing fairly!`;
        }
      },
    });

    stage.append(
      E("h2", { text: `Share ${total} apples equally across ${baskets} baskets` }),
      graph,
      E("div", { class: "controls center" }, [dealBtn]),
    );
    solution(`${perBasket} · ${baskets} baskets × ${perBasket} apples = ${total}.`);
    feedback.textContent = "Deal one fair round at a time until the crate is empty!";
    paint();
  });

  register("long_division", "Remainders", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const groupSize = 2 + (round % 3);
    const groups = 2 + ((round >> 1) % 3);
    const total = groupSize * groups + 1;
    let packed = 0,
      bowled = false;
    const graph = makeBoardSvg("Pack equal groups and catch the remainder", "0 0 600 190");

    function paint() {
      graph.replaceChildren();
      const left = total - packed * groupSize - (bowled ? 1 : 0);
      shape(graph, "rect", { x: 24, y: 16, width: 552, height: 50, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      shape(graph, "text", { x: 40, y: 46, "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Pile (${left} left): ` + "🍎".repeat(left));

      for (let g = 0; g < groups; g++) {
        const bx = 30 + g * 124;
        const full = g < packed;
        shape(graph, "rect", { x: bx, y: 82, width: 112, height: 84, rx: 14, fill: full ? "#D4F3E0" : "var(--surface-low)", stroke: full ? "#15803d" : "var(--line)", "stroke-width": 2 });
        shape(graph, "text", { x: bx + 56, y: 108, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Group ${g + 1} (${groupSize})`);
        shape(graph, "text", { x: bx + 56, y: 142, "text-anchor": "middle", "font-size": 18 }, full ? "🍎".repeat(groupSize) : "—");
      }

      const rx = 430;
      const bowl = shape(graph, "g", {
        role: "button",
        tabindex: 0,
        "aria-label": "Remainder bowl",
        style: "cursor:pointer",
        onclick: () => {
          if (packed < groups) {
            B.sfx?.boing();
            feedback.textContent = `Pack all full groups of ${groupSize} first!`;
            return;
          }
          if (!bowled) {
            bowled = true;
            paint();
            winBanner(feedback, B, `${total} = ${groups} × ${groupSize} + 1 leftover!`);
          }
        },
      });
      shape(bowl, "rect", { x: rx, y: 82, width: 146, height: 84, rx: 14, fill: bowled ? "#FDE9C6" : "#fff7ed", stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": bowled ? "none" : "5 4" });
      shape(bowl, "text", { x: rx + 73, y: 108, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#92400e" }, "Remainder bowl");
      shape(bowl, "text", { x: rx + 73, y: 144, "text-anchor": "middle", "font-size": 22 }, bowled ? "🍎 (1)" : "🥣");
    }

    stage.append(
      E("h2", { text: `Make groups of ${groupSize} from ${total} apples, then bowl the remainder` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: `📦 Pack group of ${groupSize}`,
          onclick: () => {
            if (packed >= groups) {
              B.sfx?.boing();
              feedback.textContent = "Not enough for a full group! Tap the Remainder bowl.";
              return;
            }
            packed++;
            B.sfx?.pop();
            paint();
            if (packed === groups) feedback.textContent = "Only 1 apple left! Tap the Remainder bowl.";
          },
        }),
      ]),
    );
    solution(`1 · ${total} = ${groups} × ${groupSize} + 1.`);
    feedback.textContent = `Pack full groups of ${groupSize}, then put the leftover in the bowl!`;
    paint();
  });

  // ── 6. ALGEBRA (Pan Balance) ──────────────────────────────────────────────
  register("algebra", "Mystery box", "3-6", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 4);
    const b = 1 + ((round >> 1) % 4);
    let leftExtra = b,
      rightStars = a + b;
    const graph = makeBoardSvg("Tilting pan balance scale", "0 0 600 205");

    function paint() {
      graph.replaceChildren();
      const leftW = a + leftExtra,
        rightW = rightStars;
      const tilt = clamp((rightW - leftW) * 4.5, -14, 14);
      // Fulcrum
      shape(graph, "polygon", { points: "300,140 278,192 322,192", fill: "#64748b" });
      const beam = shape(graph, "g", { transform: `rotate(${tilt} 300 136)` });
      shape(beam, "line", { x1: 110, y1: 136, x2: 490, y2: 136, stroke: "#475569", "stroke-width": 7, "stroke-linecap": "round" });
      // Left pan
      shape(beam, "rect", { x: 64, y: 74, width: 164, height: 58, rx: 12, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2 });
      shape(beam, "text", { x: 146, y: 108, "text-anchor": "middle", "font-size": 19, "font-weight": 800, fill: "var(--ink)" }, `📦` + (leftExtra ? ` + ${"⭐".repeat(leftExtra)}` : ""));
      // Right pan
      shape(beam, "rect", { x: 372, y: 74, width: 164, height: 58, rx: 12, fill: "#FDE9C6", stroke: "#b45309", "stroke-width": 2 });
      shape(beam, "text", { x: 454, y: 108, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--ink)" }, `${rightStars} × ⭐`);

      shape(graph, "text", { x: 300, y: 28, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, leftW === rightW ? (leftExtra === 0 ? `📦 = ${a} (Balanced!)` : "⚖️ Level & balanced!") : "⚠️ Scale tilted!");
    }

    stage.append(
      E("h2", { text: `Keep the scale balanced to find what's inside 📦: 📦 + ${b} = ${a + b}` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "⚖️ Take 1 ⭐ off BOTH pans",
          onclick: () => {
            if (leftExtra <= 0) return;
            leftExtra--;
            rightStars--;
            paint();
            if (leftExtra === 0 && rightStars === a) {
              winBanner(feedback, B, `📦 stands alone! Removing ${b} from both sides reveals 📦 = ${a}.`);
            } else {
              B.sfx?.pop();
              feedback.textContent = `Still balanced! Take ${leftExtra} more star${leftExtra === 1 ? "" : "s"} off both pans.`;
            }
          },
        }),
        E("button", {
          text: "↺ Reset scale",
          onclick: () => {
            leftExtra = b;
            rightStars = a + b;
            B.sfx?.whoosh();
            paint();
            feedback.textContent = "Take equal stars off both pans until 📦 is by itself!";
          },
        }),
      ]),
    );
    solution(`${a} · Take ${b} from both sides: ${a + b} − ${b} = ${a}.`);
    feedback.textContent = "Take 1 star off BOTH pans until 📦 is alone!";
    paint();
  });

  register("algebra", "Equal boxes", "7-12", ({ E, B, stage, solution, feedback, shuffle }, round) => {
    const inside = 2 + (round % 4);
    const boxes = 2 + ((round >> 1) % 3);
    const total = inside * boxes;
    let grouped = false;
    const graph = makeBoardSvg("Equal boxes balance", "0 0 600 190");
    const choicesBox = E("div", { class: "choices" });

    function paint() {
      graph.replaceChildren();
      shape(graph, "rect", { x: 24, y: 20, width: 256, height: 140, rx: 16, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2 });
      shape(graph, "text", { x: 152, y: 48, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#0b4166" }, `${boxes} identical boxes`);
      shape(graph, "text", { x: 152, y: 105, "text-anchor": "middle", "font-size": 32 }, "📦 ".repeat(boxes));

      shape(graph, "text", { x: 300, y: 100, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "var(--ink)" }, "=");

      shape(graph, "rect", { x: 320, y: 20, width: 256, height: 140, rx: 16, fill: "#FDE9C6", stroke: "#b45309", "stroke-width": 2 });
      shape(graph, "text", { x: 448, y: 48, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#662D04" }, grouped ? `${boxes} groups of ${inside}` : `${total} stars total`);
      if (grouped) {
        for (let g = 0; g < boxes; g++) {
          shape(graph, "text", { x: 448, y: 74 + g * 24, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "var(--ink)" }, `📦 → ${"⭐".repeat(inside)}`);
        }
      } else {
        shape(graph, "text", { x: 448, y: 105, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--ink)" }, `${total} × ⭐`);
      }
    }

    for (const opt of shuffle(numChoices(inside, inside + 1, inside - 1))) {
      choicesBox.append(
        E("button", {
          text: `${opt} per box`,
          onclick: (e) => {
            if (Number(opt) === inside) {
              grouped = true;
              paint();
              e.currentTarget.classList.add("won");
              winBanner(feedback, B, `Sharing ${total} across ${boxes} boxes puts ${inside} stars inside each box!`);
            } else {
              B.sfx?.boing();
              feedback.textContent = `Try tapping "Split into ${boxes} equal groups" first!`;
            }
          },
        }),
      );
    }

    stage.append(
      E("h2", { text: `${boxes} equal boxes hold ${total} stars. How many in 1 box?` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: `➗ Split both sides into ${boxes} equal groups`,
          onclick: () => {
            grouped = true;
            B.sfx?.pop();
            paint();
            feedback.textContent = "Now tap how many stars go into each box!";
          },
        }),
      ]),
      choicesBox,
    );
    solution(`${inside} · Share ${total} equally across ${boxes} boxes: ${total} ÷ ${boxes} = ${inside}.`);
    feedback.textContent = "Split the stars equally or pick how many fit in each box!";
    paint();
  });

  // ── 7. VECTORS ────────────────────────────────────────────────────────────
  register("vectors", "Tip to tail", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 3);
    const b = 1 + ((round >> 1) % 3);
    let tx = 0.5,
      ty = 2.2,
      won = false;
    const graph = makeBoardSvg("Tip-to-tail vector plane", "0 0 600 225");
    const ox = 68,
      oy = 154,
      sc = 56;
    const px = (x) => ox + x * sc;
    const py = (y) => oy - y * sc;

    function paint() {
      graph.replaceChildren();
      for (let i = 0; i <= 8; i++) {
        shape(graph, "line", { x1: px(i), y1: 20, x2: px(i), y2: 200, stroke: "var(--line)" });
        shape(graph, "text", { x: px(i), y: oy + 18, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, String(i));
      }
      for (let j = -1; j <= 3; j++) {
        shape(graph, "line", { x1: 40, y1: py(j), x2: 560, y2: py(j), stroke: j === 0 ? "var(--line-strong)" : "var(--line)" });
      }
      // Target star at (a+b, 0)
      shape(graph, "circle", { cx: px(a + b), cy: oy, r: 15, fill: "#FDE9C6", stroke: "#d97706", "stroke-width": 2 });
      shape(graph, "text", { x: px(a + b), y: oy + 6, "text-anchor": "middle", "font-size": 18 }, "⭐");

      // Arrow v1 from (0,0) to (a,0)
      shape(graph, "line", { x1: px(0), y1: oy, x2: px(a), y2: oy, stroke: "#2563eb", "stroke-width": 6, "stroke-linecap": "round" });
      shape(graph, "polygon", { points: `${px(a)},${oy} ${px(a) - 12},${oy - 7} ${px(a) - 12},${oy + 7}`, fill: "#2563eb" });
      shape(graph, "text", { x: px(a / 2), y: oy - 12, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#1d4ed8" }, `v₁ = +${a}`);

      // Draggable arrow v2 (length b) starting at (tx, ty)
      const x1 = px(tx),
        y1 = py(ty),
        x2 = px(tx + b),
        y2 = py(ty);
      shape(graph, "line", { x1, y1, x2, y2, stroke: "#ea580c", "stroke-width": 6, "stroke-linecap": "round" });
      shape(graph, "polygon", { points: `${x2},${y2} ${x2 - 12},${y2 - 7} ${x2 - 12},${y2 + 7}`, fill: "#ea580c" });
      shape(graph, "text", { x: (x1 + x2) / 2, y: y1 - 12, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#c2410c" }, `v₂ = +${b}`);
      handle(graph, x1, y1, { color: "#ea580c", r: 12, pulse: !won });
      if (won) {
        shape(graph, "text", { x: px((a + b) / 2), y: oy + 36, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#15803d" }, `Total = ${a} + ${b} = ${a + b}`);
      }
    }

    drag(graph, (gx, gy) => {
      if (won) return;
      tx = clamp((gx - ox) / sc, 0, 7);
      ty = clamp((oy - gy) / sc, -0.5, 2.6);
      if (Math.hypot(tx - a, ty) <= 0.4) {
        tx = a;
        ty = 0;
        won = true;
        winBanner(feedback, B, `Tail meets tip at ${a}, reaching ${a} + ${b} = ${a + b}!`);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Drag the orange arrow's tail onto the blue tip at ${a}` }),
      graph,
    );
    solution(`${a + b} · Put v₂'s tail at v₁'s tip (${a}, 0) to reach ${a + b}.`);
    feedback.textContent = `Drag the orange circle onto the tip of the blue arrow at (${a}, 0)!`;
    paint();
  });

  register("vectors", "Opposite arrows", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 3);
    const b = 1 + ((round >> 1) % 3);
    let leftArrows = 0;
    const graph = makeBoardSvg("Opposite arrows cancel", "0 0 600 195");

    function paint() {
      graph.replaceChildren();
      const net = a + b - leftArrows;
      shape(graph, "text", { x: 300, y: 32, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Right: ${a + b} →   ·   Left: ${leftArrows} ←   ·   Net: +${net}`);
      for (let i = 0; i <= a + b + 1; i++) {
        const x = 60 + i * 52;
        shape(graph, "line", { x1: x, y1: 118, x2: x, y2: 138, stroke: "var(--line-strong)" });
        shape(graph, "text", { x, y: 158, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--ink)" }, String(i));
      }
      shape(graph, "line", { x1: 60, y1: 128, x2: 60 + (a + b + 1) * 52, y2: 128, stroke: "var(--line-strong)", "stroke-width": 2 });
      // Target flag at a
      shape(graph, "text", { x: 60 + a * 52, y: 110, "text-anchor": "middle", "font-size": 22 }, "🚩");
      // Current boat
      shape(graph, "text", { x: 60 + Math.max(0, net) * 52, y: 92, "text-anchor": "middle", "font-size": 26 }, "⛵");
    }

    stage.append(
      E("h2", { text: `Wind blows ${a + b} right. Add ← wind to dock at ${a}!` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "➕ Add 1 ← opposing wind",
          onclick: () => {
            leftArrows++;
            paint();
            if (a + b - leftArrows === a) {
              winBanner(feedback, B, `${a + b} → and ${b} ← cancel in pairs, leaving ${a} steps from home!`);
            } else if (a + b - leftArrows < a) {
              B.sfx?.boing();
              feedback.textContent = "Overshot! Reset or remove an opposing wind.";
            } else {
              B.sfx?.pop();
            }
          },
        }),
        E("button", {
          text: "↺ Reset",
          onclick: () => {
            leftArrows = 0;
            B.sfx?.whoosh();
            paint();
            feedback.textContent = `Add ${b} leftward arrows to cancel back to ${a}!`;
          },
        }),
      ]),
    );
    solution(`${a} · ${a + b} right − ${b} left = ${a}.`);
    feedback.textContent = `Tap "+ Add 1 ←" until the sailboat docks on the flag at ${a}!`;
    paint();
  });

  register("vectors", "Dot product", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 3);
    const b = 1 + ((round >> 1) % 3);
    const targetDot = a * b;
    let wx = 0,
      wy = 2,
      won = false;
    const graph = makeBoardSvg("Interactive dot product wind projection", "0 0 600 245");
    const ox = 150,
      oy = 160,
      sc = 42;
    const px = (x) => ox + x * sc;
    const py = (y) => oy - y * sc;

    function paint() {
      graph.replaceChildren();
      for (let i = -2; i <= 5; i++) {
        shape(graph, "line", { x1: px(i), y1: 24, x2: px(i), y2: 215, stroke: i === 0 ? "var(--line-strong)" : "var(--line)" });
        if (i >= 0) shape(graph, "text", { x: px(i), y: oy + 16, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, String(i));
      }
      for (let j = -1; j <= 3; j++) {
        shape(graph, "line", { x1: 50, y1: py(j), x2: 375, y2: py(j), stroke: j === 0 ? "var(--line-strong)" : "var(--line)" });
      }
      // Wind u = (a, 0)
      shape(graph, "line", { x1: ox, y1: oy, x2: px(a), y2: oy, stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round" });
      shape(graph, "text", { x: px(a / 2), y: oy + 32, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0369a1" }, `Wind u = (${a}, 0)`);

      // Projection shadow of w onto x-axis
      shape(graph, "line", { x1: px(wx), y1: py(wy), x2: px(wx), y2: oy, stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "4 4" });
      shape(graph, "line", { x1: ox, y1: oy, x2: px(wx), y2: oy, stroke: "#eab308", "stroke-width": 8, "stroke-opacity": 0.45 });

      // Walker w
      shape(graph, "line", { x1: ox, y1: oy, x2: px(wx), y2: py(wy), stroke: "#ea580c", "stroke-width": 5, "stroke-linecap": "round" });
      handle(graph, px(wx), py(wy), { color: "#ea580c", r: 13, label: "w", pulse: !won });

      // Right gauge
      const dot = Math.round(a * wx);
      shape(graph, "rect", { x: 396, y: 24, width: 184, height: 194, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });
      shape(graph, "text", { x: 488, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Sail Thrust (u · w)");
      shape(graph, "text", { x: 488, y: 88, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `w = (${wx.toFixed(0)}, ${wy.toFixed(0)})`);
      shape(graph, "text", { x: 488, y: 128, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: dot === targetDot ? "#15803d" : "var(--accent)" }, `${dot} / ${targetDot}`);
      shape(graph, "text", { x: 488, y: 164, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `${a}×(${wx.toFixed(0)}) + 0×(${wy.toFixed(0)})`);
      shape(graph, "text", { x: 488, y: 194, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: "var(--muted)" }, wx === 0 ? "90° wind gives 0 thrust!" : `Shadow = ${wx.toFixed(0)}`);
    }

    drag(graph, (gx, gy) => {
      if (won) return;
      wx = Math.round(clamp((gx - ox) / sc, -1, 4));
      wy = Math.round(clamp((oy - gy) / sc, -1, 3));
      if (wx === b) {
        won = true;
        winBanner(feedback, B, `Dot product ${a} × ${b} + 0 × ${wy} = ${targetDot}! Only forward shadow counts.`);
      } else {
        B.sfx?.tone(260 + Math.max(0, a * wx) * 28);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Drag walker arrow w until Wind (${a}, 0) · w = ${targetDot}` }),
      graph,
    );
    solution(`${targetDot} · Drag w to x = ${b} (for example (${b}, 1)): ${a}×${b} + 0×1 = ${targetDot}.`);
    feedback.textContent = `Drag the orange handle horizontally until u · w hits ${targetDot}!`;
    paint();
  });

  // ── 8. STATISTICS (Mean / Median / Range) ─────────────────────────────────
  register("statistics", "Mean", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 3);
    const b = 1 + ((round >> 1) % 3);
    const counts = [a, a + b, a + 2 * b];
    const targetMean = a + b;
    let source = -1;
    const graph = makeBoardSvg("Level the berry bowls to find the mean", "0 0 600 205");

    function paint() {
      graph.replaceChildren();
      const maxH = a + 2 * b + 1;
      for (let i = 0; i < 3; i++) {
        const bx = 95 + i * 165;
        const h = (counts[i] / maxH) * 120;
        const sel = i === source;
        const col = shape(graph, "g", {
          role: "button",
          tabindex: 0,
          "aria-label": `Bowl ${i + 1}: ${counts[i]} berries`,
          style: "cursor:pointer",
          onclick: () => {
            if (counts.every((v) => v === targetMean)) return;
            if (source < 0) {
              if (!counts[i]) return;
              source = i;
              B.sfx?.pop();
              paint();
              feedback.textContent = `Bowl ${i + 1} selected — tap a shorter bowl to pour 1 berry!`;
            } else if (source === i) {
              source = -1;
              paint();
            } else {
              counts[source]--;
              counts[i]++;
              source = -1;
              paint();
              if (counts.every((v) => v === targetMean)) {
                winBanner(feedback, B, `All three bowls match at ${targetMean} berries — that's the mean!`);
              } else {
                B.sfx?.tone(440);
                feedback.textContent = "Poured 1 berry! Keep leveling until all 3 bowls are equal.";
              }
            }
          },
        });
        shape(col, "rect", { x: bx - 44, y: 24, width: 88, height: 136, rx: 14, fill: "var(--surface-low)", stroke: sel ? "#d97706" : "var(--line)", "stroke-width": sel ? 3.5 : 2 });
        shape(col, "rect", { x: bx - 36, y: 152 - h, width: 72, height: h, rx: 8, fill: counts.every((v) => v === targetMean) ? "#16a34a" : "#7c3aed" });
        shape(col, "text", { x: bx, y: 178, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Bowl ${i + 1}: ${counts[i]}`);
      }
      // Dashed mean guide
      const gy = 152 - (targetMean / maxH) * 120;
      shape(graph, "line", { x1: 40, y1: gy, x2: 560, y2: gy, stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "6 4" });
    }

    stage.append(
      E("h2", { text: "Level all three berry bowls to discover the mean" }),
      graph,
    );
    solution(`${targetMean} · Move ${b} berries from ${a + 2 * b} to ${a} so all three equal ${targetMean}.`);
    feedback.textContent = "Tap a tall bowl, then tap a shorter bowl to pour 1 berry over!";
    paint();
  });

  register("statistics", "Median", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 4);
    const b = 1 + ((round >> 1) % 3);
    const order = [a + b, a + 2 * b, a];
    let picked = -1;
    let won = false;
    const isSorted = () => order[0] <= order[1] && order[1] <= order[2];
    const row = E("div", { class: "choices" });

    function paint() {
      row.replaceChildren(
        ...order.map((val, i) =>
          E("button", {
            text: `${val} berries`,
            "aria-pressed": String(i === picked),
            class: won && i === 1 ? "won" : "",
            onclick: () => {
              if (won) return;
              if (isSorted()) {
                if (i === 1) {
                  won = true;
                  paint();
                  winBanner(feedback, B, `${val} is right in the middle of [${order.join(", ")}] — that's the median!`);
                } else {
                  B.sfx?.boing();
                  feedback.textContent = "They're sorted! Now tap the MIDDLE card to crown the median.";
                }
                return;
              }
              if (picked < 0) {
                picked = i;
                B.sfx?.pop();
                paint();
                feedback.textContent = "Now tap another card to swap them into order!";
              } else {
                [order[picked], order[i]] = [order[i], order[picked]];
                picked = -1;
                B.sfx?.whoosh();
                paint();
                feedback.textContent = isSorted()
                  ? "Sorted smallest to largest! Tap the middle number."
                  : "Keep swapping until they go smallest → largest!";
              }
            },
          }),
        ),
      );
    }

    stage.append(
      E("h2", { text: "Line them up from smallest to largest, then tap the middle one" }),
      row,
    );
    solution(`${a + b} · Ordered: ${a}, ${a + b}, ${a + 2 * b}. The middle is ${a + b}.`);
    feedback.textContent = "Tap two cards to swap them into smallest-to-largest order!";
    paint();
  });

  register("statistics", "Range", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 4);
    const b = 1 + ((round >> 1) % 3);
    const maxVal = a + 2 * b;
    let leftPos = a + b - 0.8,
      rightPos = a + b + 0.8,
      dragging = null,
      won = false;
    const graph = makeBoardSvg("Number line caliper for range", "0 0 600 185");
    const minTick = 1,
      maxTick = maxVal + 2;
    const px = (v) => 55 + ((v - minTick) / (maxTick - minTick)) * 490;

    function paint() {
      graph.replaceChildren();
      shape(graph, "line", { x1: 50, y1: 112, x2: 550, y2: 112, stroke: "var(--line-strong)", "stroke-width": 3 });
      for (let t = minTick; t <= maxTick; t++) {
        shape(graph, "line", { x1: px(t), y1: 105, x2: px(t), y2: 119, stroke: "var(--line-strong)" });
        shape(graph, "text", { x: px(t), y: 136, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, String(t));
      }
      for (const v of [a, a + b, maxVal]) {
        shape(graph, "circle", { cx: px(v), cy: 112, r: 9, fill: "#2563eb", stroke: "#fff", "stroke-width": 2 });
      }
      // Caliper bar
      shape(graph, "line", { x1: px(leftPos), y1: 68, x2: px(rightPos), y2: 68, stroke: "#d97706", "stroke-width": 5 });
      shape(graph, "line", { x1: px(leftPos), y1: 68, x2: px(leftPos), y2: 102, stroke: "#d97706", "stroke-width": 3 });
      shape(graph, "line", { x1: px(rightPos), y1: 68, x2: px(rightPos), y2: 102, stroke: "#d97706", "stroke-width": 3 });
      handle(graph, px(leftPos), 68, { color: "#0369a1", r: 12, label: "L" });
      handle(graph, px(rightPos), 68, { color: "#b45309", r: 12, label: "R" });
      shape(graph, "text", { x: 300, y: 34, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--ink)" }, `Caliper span: ${(rightPos - leftPos).toFixed(1)}`);
    }

    drag(graph, (gx, _gy, e) => {
      if (won) return;
      const val = clamp(minTick + ((gx - 55) / 490) * (maxTick - minTick), minTick, maxTick);
      if (e.type === "pointerdown") {
        dragging = Math.abs(val - leftPos) <= Math.abs(val - rightPos) ? "L" : "R";
      }
      if (dragging === "L") leftPos = Math.min(val, rightPos - 0.5);
      else rightPos = Math.max(val, leftPos + 0.5);

      if (Math.abs(leftPos - a) <= 0.35 && Math.abs(rightPos - maxVal) <= 0.35) {
        leftPos = a;
        rightPos = maxVal;
        won = true;
        winBanner(feedback, B, `Range = ${maxVal} − ${a} = ${2 * b} (from smallest to largest dot)!`);
      }
      paint();
    });

    stage.append(
      E("h2", { text: "Drag L to the smallest dot and R to the largest dot to measure the range" }),
      graph,
    );
    solution(`${2 * b} · ${maxVal} − ${a} = ${2 * b}`);
    feedback.textContent = "Drag both caliper handles onto the outer dots!";
    paint();
  });

  // ── 9. HIGH SCHOOL MATH ───────────────────────────────────────────────────
  register("high_school_math", "Linear rule", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 3);
    const b = 1 + ((round >> 1) % 3);
    const targetY = a * b + 1;
    let cy = 1,
      tested = false,
      won = false;
    const graph = makeBoardSvg("Gear function machine and linear plot", "0 0 600 235");
    const py = (y) => 205 - y * 13;

    function paint() {
      graph.replaceChildren();
      // Left function machine
      shape(graph, "rect", { x: 24, y: 24, width: 224, height: 186, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });
      shape(graph, "text", { x: 136, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Input x = ${b}`);
      shape(graph, "rect", { x: 56, y: 72, width: 160, height: 42, rx: 10, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2 });
      shape(graph, "text", { x: 136, y: 98, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#0b4166" }, `⚙️ × ${a}` + (tested ? ` → ${a * b}` : ""));
      shape(graph, "rect", { x: 56, y: 128, width: 160, height: 42, rx: 10, fill: "#FDE9C6", stroke: "#b45309", "stroke-width": 2 });
      shape(graph, "text", { x: 136, y: 154, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#662D04" }, `➕ + 1` + (tested ? ` → ${targetY}` : ""));

      // Right plot
      shape(graph, "rect", { x: 274, y: 18, width: 302, height: 202, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 2 });
      const px = (x) => 316 + x * 52;
      for (let x = 0; x <= 4; x++) {
        shape(graph, "line", { x1: px(x), y1: 28, x2: px(x), y2: 206, stroke: "var(--line)" });
        shape(graph, "text", { x: px(x), y: 218, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, String(x));
      }
      // Show previous points (0,1), (1, a+1)
      shape(graph, "circle", { cx: px(0), cy: py(1), r: 5, fill: "#64748b" });
      if (b > 1) shape(graph, "circle", { cx: px(1), cy: py(a + 1), r: 5, fill: "#64748b" });
      // Target vertical rail at x = b
      shape(graph, "line", { x1: px(b), y1: 28, x2: px(b), y2: 206, stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "4 4" });
      handle(graph, px(b), py(cy), { color: "#ea580c", r: 13, label: String(cy), pulse: !won });
      shape(graph, "text", { x: 425, y: 40, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Drag dot on x = ${b} to y = ${cy}`);
    }

    drag(graph, (_gx, gy) => {
      if (won) return;
      cy = Math.round(clamp((205 - gy) / 13, 0, 14));
      if (cy === targetY) {
        won = true;
        tested = true;
        winBanner(feedback, B, `x = ${b} goes through ×${a} (${a * b}) then +1 to land on ${targetY}!`);
      } else {
        B.sfx?.tone(260 + cy * 30);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Feed ${b} into (× ${a}) then (+ 1), and drag the output dot to the answer` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: `⚙️ Run machine preview`,
          onclick: () => {
            tested = true;
            B.sfx?.pop();
            paint();
            feedback.textContent = `Now drag the orange dot on x = ${b} up to ${targetY}!`;
          },
        }),
      ]),
    );
    solution(`${targetY} · ${b} × ${a} + 1 = ${targetY}`);
    feedback.textContent = `Drag the orange dot vertically on x = ${b} to the machine's output!`;
    paint();
  });

  register("high_school_math", "Square numbers", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 4);
    let side = 1,
      won = false;
    const graph = makeBoardSvg("Draggable square tile gnomon builder", "0 0 600 230");
    const ox = 120,
      oy = 20,
      cell = 34;

    function paint() {
      graph.replaceChildren();
      const colors = ["#FDE9C6", "#D9EFFD", "#D4F3E0", "#EDE6FE", "#FFE2D2"];
      for (let r = 0; r < side; r++) {
        for (let c = 0; c < side; c++) {
          const layer = Math.max(r, c);
          shape(graph, "rect", {
            x: ox + c * cell + 1,
            y: oy + r * cell + 1,
            width: cell - 2,
            height: cell - 2,
            rx: 5,
            fill: colors[layer % colors.length],
            stroke: "var(--ink)",
            "stroke-width": 1.2,
          });
        }
      }
      // Target outline
      shape(graph, "rect", {
        x: ox,
        y: oy,
        width: a * cell,
        height: a * cell,
        fill: "none",
        stroke: "#d97706",
        "stroke-width": 2.5,
        "stroke-dasharray": "6 4",
      });
      handle(graph, ox + side * cell, oy + side * cell, { color: "#d97706", r: 12, pulse: !won });
      shape(graph, "text", { x: 455, y: 88, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, `${side} × ${side} = ${side * side}`);
      shape(graph, "text", { x: 455, y: 124, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Goal: ${a} × ${a} = ${a * a}`);
      shape(graph, "text", { x: 455, y: 156, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--accent)" }, side > 1 ? `Last L-layer added +${2 * side - 1} tiles` : "Drag corner handle out!");
    }

    drag(graph, (gx, gy) => {
      if (won) return;
      const next = clamp(Math.round(Math.max(gx - ox, gy - oy) / cell), 1, 5);
      if (next !== side) {
        side = next;
        if (side === a) {
          won = true;
          winBanner(feedback, B, `${a} rows × ${a} columns = ${a * a} tiles!`);
        } else {
          B.sfx?.tone(300 + side * 65);
        }
        paint();
      }
    });

    stage.append(
      E("h2", { text: `Drag the corner handle to build a ${a} × ${a} square` }),
      graph,
    );
    solution(`${a * a} · ${a} rows × ${a} columns = ${a * a}`);
    feedback.textContent = `Drag the orange corner outward to match the ${a} × ${a} dashed square!`;
    paint();
  });

  // ── 10. CALCULUS ──────────────────────────────────────────────────────────
  register("calculus", "Slope", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const targetSlope = 2 + (round % 3);
    let rise = 2,
      run = 2,
      won = false;
    const graph = makeBoardSvg("Draggable skateboard ramp slope", "0 0 600 220");
    const ox = 85,
      oy = 186,
      sx = 70,
      sy = 24;

    function paint() {
      graph.replaceChildren();
      shape(graph, "line", { x1: ox, y1: oy, x2: ox + 5 * sx, y2: oy, stroke: "var(--line-strong)", "stroke-width": 2 });
      const hx = ox + run * sx,
        hy = oy - rise * sy;
      shape(graph, "polygon", { points: `${ox},${oy} ${hx},${oy} ${hx},${hy}`, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 3 });
      shape(graph, "text", { x: (ox + hx) / 2, y: oy + 18, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Run = ${run}`);
      shape(graph, "text", { x: hx + 12, y: (oy + hy) / 2, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Rise = ${rise}`);
      shape(graph, "text", { x: (ox + hx) / 2 - 12, y: (oy + hy) / 2 - 10, "font-size": 22 }, "🛹");
      handle(graph, hx, hy, { color: "#ea580c", r: 12, pulse: !won });
      const m = rise / run;
      shape(graph, "text", { x: 470, y: 80, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: Math.abs(m - targetSlope) < 0.01 ? "#15803d" : "var(--ink)" }, `Slope = ${m.toFixed(1)}`);
      shape(graph, "text", { x: 470, y: 115, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "var(--muted)" }, `Goal slope = ${targetSlope}`);
    }

    drag(graph, (gx, gy) => {
      if (won) return;
      run = clamp(Math.round((gx - ox) / sx), 1, 4);
      rise = clamp(Math.round((oy - gy) / sy), 1, 7);
      if (rise / run === targetSlope) {
        won = true;
        winBanner(feedback, B, `Rise ${rise} ÷ Run ${run} = slope ${targetSlope}!`);
      } else {
        B.sfx?.tone(260 + (rise / run) * 60);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Drag the ramp corner to build slope = ${targetSlope}` }),
      graph,
    );
    solution(`${targetSlope} · Rise ÷ Run = ${targetSlope} (for example rise ${targetSlope * 2}, run 2).`);
    feedback.textContent = `Drag the orange ramp tip until Rise ÷ Run = ${targetSlope}!`;
    paint();
  });

  register("calculus", "Area under a rate", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const speed = 2 + (round % 4);
    const secs = 1 + ((round >> 1) % 4);
    let strips = 0;
    const graph = makeBoardSvg("Riemann strips under constant velocity", "0 0 600 220");

    function paint() {
      graph.replaceChildren();
      const ox = 56,
        oy = 166,
        sw = 60,
        sh = 20;
      shape(graph, "line", { x1: ox, y1: oy, x2: ox + 300, y2: oy, stroke: "var(--line-strong)", "stroke-width": 2 });
      shape(graph, "line", { x1: ox, y1: 24, x2: ox, y2: oy, stroke: "var(--line-strong)", "stroke-width": 2 });
      for (let t = 0; t < strips; t++) {
        shape(graph, "rect", {
          x: ox + t * sw + 2,
          y: oy - speed * sh,
          width: sw - 4,
          height: speed * sh,
          rx: 5,
          fill: "#34d399",
          stroke: "#065f46",
          "stroke-width": 2,
        });
        shape(graph, "text", { x: ox + (t + 0.5) * sw, y: oy - (speed * sh) / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#064e3b" }, `+${speed}`);
      }
      shape(graph, "line", { x1: ox, y1: oy - speed * sh, x2: ox + secs * sw, y2: oy - speed * sh, stroke: "#0284c7", "stroke-width": 3, "stroke-dasharray": "5 4" });
      shape(graph, "text", { x: 465, y: 74, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, `Distance = ${strips * speed} m`);
      shape(graph, "text", { x: 465, y: 108, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `${strips} of ${secs} seconds filled`);
      // Live car track at bottom
      shape(graph, "line", { x1: 40, y1: 204, x2: 560, y2: 204, stroke: "var(--line-strong)", "stroke-width": 4 });
      const carX = 56 + (strips / secs) * 440;
      shape(graph, "text", { x: 500, y: 196, "font-size": 22 }, "🏁");
      shape(graph, "text", { x: carX, y: 198, "text-anchor": "middle", "font-size": 24 }, "🚗");
    }

    stage.append(
      E("h2", { text: `Drive at ${speed} m/s for ${secs} s — add each 1-second strip` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: `➕ Add 1-sec strip (+${speed} m)`,
          onclick: () => {
            if (strips >= secs) return;
            strips++;
            paint();
            if (strips === secs) {
              winBanner(feedback, B, `${secs} strips × ${speed} m/s = ${secs * speed} meters total!`);
            } else {
              B.sfx?.tone(340 + strips * 70);
            }
          },
        }),
      ]),
    );
    solution(`${speed * secs} · Each 1-second strip adds ${speed} meters: ${secs} × ${speed} = ${secs * speed}.`);
    feedback.textContent = `Tap "+ Add 1-sec strip" ${secs} time${secs === 1 ? "" : "s"} to drive to the flag!`;
    paint();
  });

  register("calculus", "Instantaneous speed", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 3);
    let h = 1.4,
      won = false;
    const graph = makeBoardSvg("Secant to tangent zoom on d(t) = t²", "0 0 600 225");
    const ox = 85,
      oy = 195,
      sx = 70,
      sy = 6.5;
    const px = (t) => ox + t * sx;
    const py = (d) => oy - d * sy;

    function paint() {
      graph.replaceChildren();
      shape(graph, "line", { x1: ox, y1: oy, x2: 430, y2: oy, stroke: "var(--line-strong)" });
      shape(graph, "line", { x1: ox, y1: 20, x2: ox, y2: oy, stroke: "var(--line-strong)" });
      const curvePts = Array.from({ length: 30 }, (_, i) => {
        const t = (i * 4.5) / 29;
        return `${px(t).toFixed(1)},${py(t * t).toFixed(1)}`;
      }).join(" ");
      shape(graph, "polyline", { points: curvePts, fill: "none", stroke: "var(--accent)", "stroke-width": 3 });

      const t2 = a + h;
      const d1 = a * a,
        d2 = t2 * t2;
      const secSlope = Math.abs(h) < 0.08 ? 2 * a : (d2 - d1) / h;
      // Secant/tangent line extended
      const l1 = a - 1.2,
        l2 = a + 1.5;
      shape(graph, "line", {
        x1: px(l1),
        y1: py(d1 + secSlope * (l1 - a)),
        x2: px(l2),
        y2: py(d1 + secSlope * (l2 - a)),
        stroke: Math.abs(h) < 0.15 ? "#16a34a" : "#d97706",
        "stroke-width": 3,
      });
      shape(graph, "circle", { cx: px(a), cy: py(d1), r: 8, fill: "#2563eb", stroke: "#fff", "stroke-width": 2 });
      handle(graph, px(t2), py(d2), { color: "#ea580c", r: 12, label: "Q", pulse: !won });

      shape(graph, "rect", { x: 422, y: 24, width: 162, height: 175, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
      shape(graph, "text", { x: 503, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Base t = ${a}`);
      shape(graph, "text", { x: 503, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Gap h = ${h.toFixed(2)}`);
      shape(graph, "text", { x: 503, y: 132, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: won ? "#15803d" : "var(--accent)" }, `Slope ${secSlope.toFixed(1)}`);
      shape(graph, "text", { x: 503, y: 168, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, won ? `Tangent = 2×${a} = ${2 * a}` : "Slide Q onto blue dot!");
    }

    drag(graph, (gx) => {
      if (won) return;
      const t2 = clamp((gx - ox) / sx, 0.4, 4.4);
      h = t2 - a;
      if (Math.abs(h) <= 0.14) {
        h = 0;
        won = true;
        winBanner(feedback, B, `As h → 0, the secant settles onto the tangent slope 2(${a}) = ${2 * a}!`);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Slide Q down onto t = ${a} on d(t) = t² to find the instant speed` }),
      graph,
    );
    solution(`${2 * a} · At time t = ${a}, the tangent slope of t² is 2t = ${2 * a}.`);
    feedback.textContent = `Drag the orange Q handle onto the blue dot at t = ${a}!`;
    paint();
  });

  // ── 11. DIFFERENTIALS ─────────────────────────────────────────────────────
  register("differentials", "Tiny prediction", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const slope = 2 + (round % 4);
    const stepGoal = 1 + ((round >> 1) % 3);
    const targetRise = slope * stepGoal;
    let h = 0,
      won = false;
    const graph = makeBoardSvg("Tangent line linear predictor", "0 0 600 220");
    const ox = 80,
      oy = 180,
      sx = 70,
      sy = 10;

    function paint() {
      graph.replaceChildren();
      shape(graph, "line", { x1: ox, y1: oy, x2: ox + 4.5 * sx, y2: oy, stroke: "var(--line-strong)" });
      shape(graph, "line", { x1: ox, y1: 24, x2: ox, y2: oy, stroke: "var(--line-strong)" });
      // Tangent line
      shape(graph, "line", { x1: ox, y1: oy, x2: ox + 4.2 * sx, y2: oy - slope * 4.2 * sy, stroke: "#2563eb", "stroke-width": 4 });
      const hx = ox + h * sx,
        hy = oy - slope * h * sy;
      shape(graph, "line", { x1: hx, y1: oy, x2: hx, y2: hy, stroke: "#0284c7", "stroke-width": 7 });
      handle(graph, hx, hy, { color: "#ea580c", r: 12, pulse: !won });
      shape(graph, "text", { x: 475, y: 80, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, `dy = ${(slope * h).toFixed(0)}`);
      shape(graph, "text", { x: 475, y: 115, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Slope ${slope} × step ${h} = ${slope * h}`);
      shape(graph, "text", { x: 475, y: 148, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#b45309" }, `Target step h = ${stepGoal} (rise ${targetRise})`);
    }

    drag(graph, (gx) => {
      if (won) return;
      h = clamp(Math.round((gx - ox) / sx), 0, 4);
      if (h === stepGoal) {
        won = true;
        winBanner(feedback, B, `Tangent rise = slope ${slope} × step ${stepGoal} = ${targetRise}!`);
      } else {
        B.sfx?.tone(280 + h * 70);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Drag step h to ${stepGoal} along slope ${slope} to read the predicted rise` }),
      graph,
    );
    solution(`${targetRise} · Predicted rise dy = slope × step = ${slope} × ${stepGoal} = ${targetRise}.`);
    feedback.textContent = `Drag the orange handle across to step h = ${stepGoal}!`;
    paint();
  });

  register("differentials", "Curve gap", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const stepGoal = 1 + (round % 3);
    const gapGoal = stepGoal * stepGoal;
    let h = 0.5,
      won = false;
    const graph = makeBoardSvg("Parabola vs tangent error h squared", "0 0 600 220");
    const ox = 80,
      oy = 185,
      sx = 78,
      sy = 14;

    function paint() {
      graph.replaceChildren();
      shape(graph, "line", { x1: ox, y1: oy, x2: 410, y2: oy, stroke: "var(--line-strong)" });
      const curve = Array.from({ length: 26 }, (_, i) => {
        const xv = (i * 3.6) / 25;
        return `${(ox + xv * sx).toFixed(1)},${(oy - xv * xv * sy).toFixed(1)}`;
      }).join(" ");
      shape(graph, "polyline", { points: curve, fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });
      const hx = ox + h * sx,
        hy = oy - h * h * sy;
      // Coral vertical error bar from tangent (y=0 at x0=0) up to h²
      shape(graph, "line", { x1: hx, y1: oy, x2: hx, y2: hy, stroke: "#dc2626", "stroke-width": 7 });
      handle(graph, hx, hy, { color: "#dc2626", r: 12, pulse: !won });
      const err = Math.round(h * h * 10) / 10;
      shape(graph, "text", { x: 485, y: 78, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "#dc2626" }, `Gap = ${err}`);
      shape(graph, "text", { x: 485, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Step h = ${h.toFixed(1)} → h² = ${err}`);
      shape(graph, "text", { x: 485, y: 146, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `Goal: h = ${stepGoal} (gap ${gapGoal})`);
    }

    drag(graph, (gx) => {
      if (won) return;
      h = Math.round(clamp((gx - ox) / sx, 0, 3.4) * 2) / 2;
      if (Math.abs(h - stepGoal) < 0.25) {
        h = stepGoal;
        won = true;
        winBanner(feedback, B, `At step h = ${stepGoal}, the curve sits h² = ${gapGoal} above its tangent!`);
      } else {
        B.sfx?.tone(300 + h * 70);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Drag step h to ${stepGoal} on y = x² and see the curve gap h²` }),
      graph,
    );
    solution(`${gapGoal} · In (x+h)² − (x²+2xh) = h² = ${stepGoal}² = ${gapGoal}.`);
    feedback.textContent = `Drag the red handle to step h = ${stepGoal}!`;
    paint();
  });

  // ── 12. DIFFERENTIAL EQUATIONS ────────────────────────────────────────────
  register("differential_equations", "Euler step", "ug", ({ E, B, stage, solution, feedback }, round) => {
    const startH = 2 + (round % 4);
    const rate = 1 + ((round >> 1) % 3);
    let stepped = false;
    const graph = makeBoardSvg("Slope field Euler stepper", "0 0 600 205");

    function paint() {
      graph.replaceChildren();
      const ox = 95,
        oy = 178,
        sx = 220,
        sy = 16;
      shape(graph, "line", { x1: ox, y1: oy, x2: ox + 280, y2: oy, stroke: "var(--line-strong)" });
      shape(graph, "line", { x1: ox, y1: 20, x2: ox, y2: oy, stroke: "var(--line-strong)" });
      // Slope field ticks
      for (let t = 0; t <= 1; t += 0.5) {
        for (let y = 2; y <= 8; y += 2) {
          const x0 = ox + t * sx,
            y0 = oy - y * sy;
          shape(graph, "line", { x1: x0 - 10, y1: y0 + (rate * sy) / 14, x2: x0 + 10, y2: y0 - (rate * sy) / 14, stroke: "#94a3b8", "stroke-width": 2 });
        }
      }
      const xStart = ox,
        yStart = oy - startH * sy;
      const xEnd = ox + sx,
        yEnd = oy - (startH + rate) * sy;
      shape(graph, "circle", { cx: xStart, cy: yStart, r: 8, fill: "#16a34a" });
      if (stepped) {
        shape(graph, "line", { x1: xStart, y1: yStart, x2: xEnd, y2: yEnd, stroke: "#d97706", "stroke-width": 4.5 });
        shape(graph, "circle", { cx: xEnd, cy: yEnd, r: 9, fill: "#d97706" });
      }
      shape(graph, "text", { x: 475, y: 80, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--ink)" }, stepped ? `Height = ${startH + rate}` : `Start = ${startH}`);
      shape(graph, "text", { x: 475, y: 114, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Rate = +${rate} per hour`);
    }

    stage.append(
      E("h2", { text: `Start at height ${startH} and grow ${rate}/hr — take 1 Euler step` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: `▶ Take 1 Euler step (+${rate})`,
          onclick: () => {
            if (stepped) return;
            stepped = true;
            paint();
            winBanner(feedback, B, `Euler step: ${startH} + (${rate} × 1 hr) = ${startH + rate}!`);
          },
        }),
      ]),
    );
    solution(`${startH + rate} · ${startH} + ${rate} = ${startH + rate}`);
    feedback.textContent = "Tap the button to follow the slope arrow for one hour!";
    paint();
  });

  register("differential_equations", "Multiplicative growth", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const start = 2 + (round % 3);
    let stepNum = 0;
    const graph = makeBoardSvg("Doubling sprout pond", "0 0 600 195");

    function paint() {
      graph.replaceChildren();
      const now = start * (1 << stepNum);
      shape(graph, "rect", { x: 24, y: 18, width: 326, height: 158, rx: 18, fill: "#D4F3E0", stroke: "#15803d", "stroke-width": 2 });
      shape(graph, "text", { x: 187, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#0f4d27" }, `Round ${stepNum}: ${now} sprouts`);
      for (let i = 0; i < now; i++) {
        const col = i % 6,
          row = Math.floor(i / 6);
        shape(graph, "text", { x: 54 + col * 52, y: 84 + row * 40, "text-anchor": "middle", "font-size": 24 }, "🌱");
      }
      // Mini exponential curve
      shape(graph, "rect", { x: 374, y: 18, width: 202, height: 158, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
      const vals = [start, start * 2, start * 4];
      for (let i = 0; i <= stepNum; i++) {
        const px = 415 + i * 60,
          py = 152 - vals[i] * 7.5;
        if (i > 0) shape(graph, "line", { x1: 415 + (i - 1) * 60, y1: 152 - vals[i - 1] * 7.5, x2: px, y2: py, stroke: "#15803d", "stroke-width": 3 });
        shape(graph, "circle", { cx: px, cy: py, r: 7, fill: "#15803d" });
        shape(graph, "text", { x: px, y: py - 12, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, String(vals[i]));
      }
    }

    stage.append(
      E("h2", { text: `Start with ${start} sprouts. Double twice to see multiplicative growth!` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "🌱 Grow ×2 (next round)",
          onclick: () => {
            if (stepNum >= 2) return;
            stepNum++;
            paint();
            if (stepNum === 2) {
              winBanner(feedback, B, `${start} → ${start * 2} → ${start * 4} sprouts after two doublings!`);
            } else {
              B.sfx?.pop();
              feedback.textContent = `Doubled once to ${start * 2}! Grow one more round.`;
            }
          },
        }),
      ]),
    );
    solution(`${start * 4} · ${start} → ${start * 2} → ${start * 4}`);
    feedback.textContent = "Tap Grow ×2 twice to watch exponential doubling!";
    paint();
  });

  // ── 13. COMBINATORICS ─────────────────────────────────────────────────────
  register("combinatorics", "Product rule", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const tops = 2 + (round % 2); // 2..3
    const bottoms = 2 + ((round >> 1) % 2); // 2..3
    const total = tops * bottoms;
    const filled = Array(total).fill(false);
    const grid = E("div", {
      style: `display:grid;grid-template-columns:repeat(${bottoms},minmax(0,1fr));gap:6px;width:min(100%,420px);margin:0 auto`,
    });
    const topIcons = ["👚", "👕", "🧥"];
    const botIcons = ["👖", "🩳", "👗"];

    function paint() {
      grid.replaceChildren();
      for (let r = 0; r < tops; r++) {
        for (let c = 0; c < bottoms; c++) {
          const idx = r * bottoms + c;
          const on = filled[idx];
          grid.append(
            E("button", {
              text: on ? `${topIcons[r]} + ${botIcons[c]}` : `Outfit ${r + 1},${c + 1}`,
              "aria-pressed": String(on),
              style: on ? "background:#D4F3E0;color:#0f4d27;font-weight:800" : "",
              onclick: () => {
                if (!filled[idx]) {
                  filled[idx] = true;
                  const count = filled.filter(Boolean).length;
                  paint();
                  if (count === total) {
                    winBanner(feedback, B, `${tops} tops × ${bottoms} bottoms = ${total} unique outfits!`);
                  } else {
                    B.sfx?.tone(350 + count * 45);
                    feedback.textContent = `${count} of ${total} outfits matched!`;
                  }
                }
              },
            }),
          );
        }
      }
    }

    stage.append(
      E("h2", { text: `Match ${tops} tops × ${bottoms} bottoms — tap every cell in the grid` }),
      grid,
    );
    solution(`${total} · ${tops} × ${bottoms} = ${total} combinations.`);
    feedback.textContent = `Tap all ${total} outfit cells to build the product grid!`;
    paint();
  });

  register("combinatorics", "Choose a pair", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const n = 3 + (round % 3); // 3..5 bears
    const totalPairs = (n * (n - 1)) / 2;
    const chords = new Set();
    let activeBear = -1;
    const graph = makeBoardSvg("Bear friendship chord circle", "0 0 600 220");
    const cx = 200,
      cy = 112,
      R = 78;
    const bearPos = Array.from({ length: n }, (_, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
    });

    function paint() {
      graph.replaceChildren();
      shape(graph, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--line)", "stroke-width": 2, "stroke-dasharray": "5 5" });
      for (const key of chords) {
        const [u, v] = key.split("-").map(Number);
        shape(graph, "line", { x1: bearPos[u][0], y1: bearPos[u][1], x2: bearPos[v][0], y2: bearPos[v][1], stroke: "#d97706", "stroke-width": 4, "stroke-linecap": "round" });
      }
      bearPos.forEach(([x, y], i) => {
        const sel = i === activeBear;
        const g = shape(graph, "g", {
          role: "button",
          tabindex: 0,
          "aria-label": `Bear ${i + 1}`,
          style: "cursor:pointer",
          onclick: () => {
            if (chords.size >= totalPairs) return;
            if (activeBear < 0) {
              activeBear = i;
              B.sfx?.pop();
              paint();
            } else if (activeBear === i) {
              activeBear = -1;
              paint();
            } else {
              const lo = Math.min(activeBear, i),
                hi = Math.max(activeBear, i);
              const key = `${lo}-${hi}`;
              if (chords.has(key)) {
                B.sfx?.boing();
                feedback.textContent = `Bear ${lo + 1} & Bear ${hi + 1} are already friends! Order doesn't double-count.`;
                activeBear = -1;
                paint();
                return;
              }
              chords.add(key);
              activeBear = -1;
              paint();
              if (chords.size === totalPairs) {
                winBanner(feedback, B, `${n} bears form ${totalPairs} unique pairs!`);
              } else {
                B.sfx?.tone(380 + chords.size * 50);
                feedback.textContent = `${chords.size} of ${totalPairs} pairs connected!`;
              }
            }
          },
        });
        shape(g, "circle", { cx: x, cy: y, r: 22, fill: sel ? "#FDE9C6" : "var(--surface-lowest)", stroke: sel ? "#d97706" : "var(--accent)", "stroke-width": 3 });
        shape(g, "text", { x, y: y + 7, "text-anchor": "middle", "font-size": 20, "pointer-events": "none" }, "🧸");
      });
      shape(graph, "text", { x: 455, y: 92, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, `${chords.size} / ${totalPairs} pairs`);
      shape(graph, "text", { x: 455, y: 126, "text-anchor": "middle", "font-size": 13.5, "font-weight": 700, fill: "var(--muted)" }, `${n} × (${n}−1) ÷ 2 = ${totalPairs}`);
    }

    stage.append(
      E("h2", { text: `Connect every unique pair among ${n} bears` }),
      graph,
    );
    solution(`${totalPairs} · ${n} × ${n - 1} ÷ 2 = ${totalPairs} pairs.`);
    feedback.textContent = "Tap two bears to connect a friendship chord!";
    paint();
  });

  // ── 14. COMPLEX NUMBERS ───────────────────────────────────────────────────
  register("complex_numbers", "Quarter turns", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const turnsGoal = 1 + (round % 3);
    let turns = 0;
    const labels = ["1", "i", "−1", "−i"];
    const graph = makeBoardSvg("Argand unit circle quarter turns", "0 0 600 220");
    const cx = 200,
      cy = 112,
      R = 76;

    function paint() {
      graph.replaceChildren();
      shape(graph, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--line-strong)", "stroke-width": 2 });
      shape(graph, "line", { x1: cx - 95, y1: cy, x2: cx + 95, y2: cy, stroke: "var(--line)" });
      shape(graph, "line", { x1: cx, y1: cy - 95, x2: cx, y2: cy + 95, stroke: "var(--line)" });
      // Target star
      const tAng = (-turnsGoal * Math.PI) / 2;
      shape(graph, "text", { x: cx + R * Math.cos(tAng), y: cy + R * Math.sin(tAng) + 7, "text-anchor": "middle", "font-size": 22 }, "⭐");

      const ang = (-turns * Math.PI) / 2;
      const vx = cx + R * Math.cos(ang),
        vy = cy + R * Math.sin(ang);
      shape(graph, "line", { x1: cx, y1: cy, x2: vx, y2: vy, stroke: "#7c3aed", "stroke-width": 5, "stroke-linecap": "round" });
      shape(graph, "circle", { cx: vx, cy: vy, r: 9, fill: "#7c3aed" });

      shape(graph, "text", { x: 455, y: 80, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--ink)" }, `${turns * 90}° (${labels[turns % 4]})`);
      shape(graph, "text", { x: 455, y: 116, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Goal: ${turnsGoal} × 90° = ${turnsGoal * 90}°`);
    }

    stage.append(
      E("h2", { text: `Start at 1 (0°). Multiply by i (${turnsGoal}×) to rotate ${turnsGoal * 90}°` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "↶ Multiply by i (+90°)",
          onclick: () => {
            if (turns >= turnsGoal) return;
            turns++;
            paint();
            if (turns === turnsGoal) {
              winBanner(feedback, B, `${turnsGoal} quarter-turns counterclockwise = ${turnsGoal * 90}° (${labels[turns % 4]})!`);
            } else {
              B.sfx?.tone(380 + turns * 90);
            }
          },
        }),
      ]),
    );
    solution(`${turnsGoal * 90} · Each quarter-turn adds 90°: ${turnsGoal} × 90 = ${turnsGoal * 90}°.`);
    feedback.textContent = "Tap Multiply by i to swing 90° counterclockwise!";
    paint();
  });

  register("complex_numbers", "Magnitude squared", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const a = 2 + (round % 3);
    const b = 1 + ((round >> 1) % 3);
    const mag2 = a * a + b * b;
    let zx = 1,
      zy = 1,
      won = false;
    const graph = makeBoardSvg("Argand plane magnitude squared", "0 0 600 225");
    const ox = 115,
      oy = 175,
      sc = 40;

    function paint() {
      graph.replaceChildren();
      for (let i = 0; i <= 5; i++) {
        shape(graph, "line", { x1: ox + i * sc, y1: 25, x2: ox + i * sc, y2: oy + 15, stroke: "var(--line)" });
        shape(graph, "text", { x: ox + i * sc, y: oy + 26, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, String(i));
      }
      for (let j = 0; j <= 4; j++) {
        shape(graph, "line", { x1: ox - 15, y1: oy - j * sc, x2: ox + 210, y2: oy - j * sc, stroke: "var(--line)" });
        if (j > 0) shape(graph, "text", { x: ox - 12, y: oy - j * sc + 4, "text-anchor": "end", "font-size": 11, fill: "var(--muted)" }, `${j}i`);
      }
      // Target star at (a, b)
      shape(graph, "text", { x: ox + a * sc, y: oy - b * sc + 7, "text-anchor": "middle", "font-size": 20 }, "⭐");
      // Triangle & square blocks
      const vx = ox + zx * sc,
        vy = oy - zy * sc;
      shape(graph, "polygon", { points: `${ox},${oy} ${vx},${oy} ${vx},${vy}`, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2.5 });
      shape(graph, "line", { x1: ox, y1: oy, x2: vx, y2: vy, stroke: "#7c3aed", "stroke-width": 4.5 });
      handle(graph, vx, vy, { color: "#7c3aed", r: 12, label: "z", pulse: !won });
      shape(graph, "text", { x: 465, y: 78, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--ink)" }, `|z|² = ${zx * zx + zy * zy}`);
      shape(graph, "text", { x: 465, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `${zx}² + ${zy}² = ${zx * zx} + ${zy * zy}`);
      shape(graph, "text", { x: 465, y: 146, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#b45309" }, `Target: z = ${a} + ${b}i (${mag2})`);
    }

    drag(graph, (gx, gy) => {
      if (won) return;
      zx = clamp(Math.round((gx - ox) / sc), 1, 4);
      zy = clamp(Math.round((oy - gy) / sc), 1, 3);
      if (zx === a && zy === b) {
        won = true;
        winBanner(feedback, B, `|${a} + ${b}i|² = ${a}² + ${b}² = ${mag2}!`);
      } else {
        B.sfx?.tone(260 + (zx * zx + zy * zy) * 14);
      }
      paint();
    });

    stage.append(
      E("h2", { text: `Drag z onto ${a} + ${b}i to compute |z|² = a² + b²` }),
      graph,
    );
    solution(`${mag2} · ${a}² + ${b}² = ${a * a} + ${b * b} = ${mag2}`);
    feedback.textContent = `Drag the purple z handle to (${a}, ${b}i)!`;
    paint();
  });

  // ── 15. QUANTUM ───────────────────────────────────────────────────────────
  register("quantum", "Equal outcomes", "hs", ({ E, B, stage, solution, feedback }, round) => {
    const arms = 2 + (round % 3); // 2..4
    const perArm = 1 + ((round >> 1) % 3); // 1..3
    const total = arms * perArm;
    let fires = 0;
    const graph = makeBoardSvg("Quantum equal-arm beam splitter", "0 0 600 195");

    function paint() {
      graph.replaceChildren();
      shape(graph, "circle", { cx: 300, cy: 32, r: 16, fill: "#ede9fe", stroke: "#7c3aed", "stroke-width": 2.5 });
      shape(graph, "text", { x: 300, y: 37, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#5b21b6" }, "ψ");
      const span = 440 / arms;
      for (let i = 0; i < arms; i++) {
        const bx = 80 + span * (i + 0.5);
        shape(graph, "line", { x1: 300, y1: 48, x2: bx, y2: 108, stroke: "#8b5cf6", "stroke-width": 3 });
        shape(graph, "rect", { x: bx - 40, y: 108, width: 80, height: 68, rx: 12, fill: "var(--surface-low)", stroke: "#7c3aed", "stroke-width": 2 });
        shape(graph, "text", { x: bx, y: 132, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Bin ${i + 1}: ${fires}`);
        shape(graph, "text", { x: bx, y: 160, "text-anchor": "middle", "font-size": 18 }, "🟣".repeat(fires));
      }
    }

    stage.append(
      E("h2", { text: `Split ${total} equal photons across ${arms} symmetric arms` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: `✨ Fire symmetric wave (+1 per bin)`,
          onclick: () => {
            if (fires >= perArm) return;
            fires++;
            paint();
            if (fires === perArm) {
              winBanner(feedback, B, `${total} photons split evenly across ${arms} outcomes → ${perArm} each!`);
            } else {
              B.sfx?.chime();
            }
          },
        }),
      ]),
    );
    solution(`${perArm} · ${total} ÷ ${arms} = ${perArm} per outcome.`);
    feedback.textContent = "Tap Fire symmetric wave to watch equal probabilities fill each bin!";
    paint();
  });

  register("quantum", "Interference", "ug", ({ E, B, stage, solution, feedback, onCleanup }, round) => {
    const amp = 2 + (round % 3);
    let phaseDeg = 0,
      tAnim = 0,
      won = false;
    const graph = makeBoardSvg("Two-path quantum phase interferometer", "0 0 600 225");

    let rafId = 0;
    function tick() {
      tAnim += 0.08;
      paint();
      rafId = requestAnimationFrame(tick);
    }

    function paint() {
      graph.replaceChildren();
      const phi = (phaseDeg * Math.PI) / 180;
      const sumAmp = Math.sqrt((1 + Math.cos(phi)) ** 2 + Math.sin(phi) ** 2) * 0.5; // 0..1

      const wavePath = (y0, ampPx, shift, color) => {
        const pts = Array.from({ length: 42 }, (_, i) => {
          const x = 40 + (i * 250) / 41;
          const y = y0 - Math.sin(i * 0.35 - tAnim + shift) * ampPx;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(" ");
        shape(graph, "polyline", { points: pts, fill: "none", stroke: color, "stroke-width": 3 });
      };

      shape(graph, "text", { x: 40, y: 26, "font-size": 12.5, "font-weight": 800, fill: "#2563eb" }, `Arm 1 (+${amp})`);
      wavePath(48, 16, 0, "#2563eb");

      shape(graph, "text", { x: 40, y: 88, "font-size": 12.5, "font-weight": 800, fill: "#7c3aed" }, `Arm 2 (phase ${phaseDeg}°)`);
      wavePath(112, 16, phi, "#7c3aed");

      // Sum detector wave
      shape(graph, "text", { x: 330, y: 26, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `Combined: ${Math.round(sumAmp * 100)}% bright`);
      wavePath(76, 22 * sumAmp, phi / 2, sumAmp < 0.08 ? "#64748b" : "#16a34a");
      const sx = 330;
      const sumPts = Array.from({ length: 36 }, (_, i) => {
        const x = sx + (i * 190) / 35;
        const y = 76 - Math.sin(i * 0.35 - tAnim + phi / 2) * (22 * sumAmp);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");
      shape(graph, "polyline", { points: sumPts, fill: "none", stroke: sumAmp < 0.08 ? "#64748b" : "#16a34a", "stroke-width": 4 });
      shape(graph, "circle", { cx: 552, cy: 76, r: 22, fill: sumAmp < 0.08 ? "#1e293b" : `rgba(250, 204, 21, ${0.25 + 0.75 * sumAmp})`, stroke: "var(--line-strong)", "stroke-width": 3 });
      shape(graph, "text", { x: 552, y: 82, "text-anchor": "middle", "font-size": 20 }, sumAmp < 0.08 ? "🌑" : "💡");

      // Phase slider bar inside SVG (y=178)
      shape(graph, "line", { x1: 80, y1: 180, x2: 520, y2: 180, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      shape(graph, "text", { x: 80, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, "0° (+a)");
      shape(graph, "text", { x: 300, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#d97706" }, "180° (−a)");
      shape(graph, "text", { x: 520, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--muted)" }, "360°");
      handle(graph, 80 + (phaseDeg / 360) * 440, 180, { color: "#7c3aed", r: 13, pulse: !won });
    }

    drag(graph, (gx) => {
      if (won) return;
      phaseDeg = Math.round(clamp(((gx - 80) / 440) * 360, 0, 360) / 15) * 15;
      if (Math.abs(phaseDeg - 180) <= 15) {
        phaseDeg = 180;
        won = true;
        winBanner(feedback, B, `Opposite amplitudes +${amp} and −${amp} cancel to 0! Destructive interference.`);
      }
      paint();
    });

    rafId = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(rafId));

    stage.append(
      E("h2", { text: `Shift Arm 2 out of phase with +${amp} to cancel the wave to 0` }),
      graph,
    );
    solution(`0 · Opposite amplitudes (+${amp} and −${amp} at 180°) cancel before probabilities are squared.`);
    feedback.textContent = "Drag the purple phase handle to 180° to extinguish the detector bulb!";
    paint();
  });

  // ── 16. PHYSICS ───────────────────────────────────────────────────────────
  register("physics", "Constant speed", "7-12", ({ E, B, stage, solution, feedback, onCleanup }, round) => {
    const speed = 2 + (round % 3);
    const goalTime = 1 + ((round >> 1) % 3);
    const goalDist = speed * goalTime;
    let timeSet = 1,
      carDist = 0,
      driving = false,
      rafId = 0;
    const graph = makeBoardSvg("Live toy car track at constant speed", "0 0 600 195");
    const ox = 56,
      sc = 32;

    onCleanup(() => cancelAnimationFrame(rafId));

    function paint() {
      graph.replaceChildren();
      shape(graph, "line", { x1: ox, y1: 124, x2: 560, y2: 124, stroke: "var(--line-strong)", "stroke-width": 4 });
      for (let m = 0; m <= 14; m += 2) {
        shape(graph, "line", { x1: ox + m * sc, y1: 118, x2: ox + m * sc, y2: 132, stroke: "var(--muted)" });
        shape(graph, "text", { x: ox + m * sc, y: 148, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, `${m}m`);
      }
      shape(graph, "text", { x: ox + goalDist * sc, y: 112, "text-anchor": "middle", "font-size": 24 }, "🏁");
      shape(graph, "text", { x: ox + carDist * sc, y: 114, "text-anchor": "middle", "font-size": 26 }, "🚗");
      shape(graph, "text", { x: 300, y: 38, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--ink)" }, `Speed: ${speed} m/s · Drive time: ${timeSet}s · Distance: ${carDist.toFixed(1)} m`);
    }

    function drive() {
      if (driving) return;
      driving = true;
      carDist = 0;
      const target = speed * timeSet;
      let t0 = performance.now();
      const dur = 650;
      function step(now) {
        const p = Math.min(1, (now - t0) / dur);
        carDist = target * p;
        paint();
        if (p < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          driving = false;
          if (Math.abs(target - goalDist) < 0.01) {
            winBanner(feedback, B, `${speed} m/s × ${goalTime} s = ${goalDist} metres!`);
          } else {
            B.sfx?.boing();
            feedback.textContent = `Stopped at ${target} m (goal is ${goalDist} m). Adjust time and try again!`;
          }
        }
      }
      rafId = requestAnimationFrame(step);
    }

    stage.append(
      E("h2", { text: `Car goes ${speed} m/s. Set time to ${goalTime}s to reach the flag!` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "− 1s",
          onclick: () => {
            if (!driving && timeSet > 1) {
              timeSet--;
              B.sfx?.pop();
              paint();
            }
          },
        }),
        E("button", {
          text: "+ 1s",
          onclick: () => {
            if (!driving && timeSet < 5) {
              timeSet++;
              B.sfx?.pop();
              paint();
            }
          },
        }),
        E("button", { text: "▶ Drive!", onclick: drive }),
      ]),
    );
    solution(`${goalDist} · Distance = ${speed} m/s × ${goalTime} s = ${goalDist} m.`);
    feedback.textContent = `Set the timer to ${goalTime}s and tap ▶ Drive!`;
    paint();
  });

  register("physics", "Net force", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const netGoal = 2 + (round % 3);
    const leftPush = 1 + ((round >> 1) % 3);
    let rightPush = leftPush;
    const graph = makeBoardSvg("Tug-of-war net force crate", "0 0 600 190");

    function paint() {
      graph.replaceChildren();
      const net = rightPush - leftPush;
      shape(graph, "text", { x: 300, y: 34, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Left push: ${leftPush} · Right push: ${rightPush} · Net: ${net >= 0 ? "+" + net : net}`);
      shape(graph, "text", { x: 145, y: 112, "text-anchor": "end", "font-size": 22 }, "⬅️".repeat(leftPush));
      shape(graph, "text", { x: 300, y: 118, "text-anchor": "middle", "font-size": 36 }, "📦");
      shape(graph, "text", { x: 355, y: 112, "font-size": 22 }, "➡️".repeat(rightPush));
      shape(graph, "text", { x: 300, y: 168, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Goal net rightward push: +${netGoal}`);
    }

    stage.append(
      E("h2", { text: `Add rightward pushers so net push = +${netGoal} against ${leftPush} left pushers` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "➕ Add → pusher",
          onclick: () => {
            if (rightPush < 8) {
              rightPush++;
              paint();
              if (rightPush - leftPush === netGoal) {
                winBanner(feedback, B, `${rightPush} right − ${leftPush} left = +${netGoal} net push!`);
              } else {
                B.sfx?.pop();
              }
            }
          },
        }),
        E("button", {
          text: "↺ Reset",
          onclick: () => {
            rightPush = leftPush;
            B.sfx?.whoosh();
            paint();
            feedback.textContent = `Balance starts at 0. Add ${netGoal} more → pushers!`;
          },
        }),
      ]),
    );
    solution(`${netGoal} · ${leftPush + netGoal} right − ${leftPush} left = ${netGoal}.`);
    feedback.textContent = `Tap "+ Add → pusher" until net push equals +${netGoal}!`;
    paint();
  });

  // ── 17. LOGIC (AND / XOR with ["0 (Off)", "1 (On)"]) ─────────────────────
  for (const gateType of ["AND", "XOR"]) {
    register("logic", gateType, gateType === "AND" ? "3-6" : "7-12", ({ E, B, stage, solution, feedback }, round) => {
      let swA = round % 2;
      let swB = (round >> 1) % 2;
      const evalGate = (x, y) => (gateType === "AND" ? x & y : x ^ y);
      const targetOut = evalGate(swA, swB);
      const graph = makeBoardSvg(`Interactive ${gateType} logic gate board`, "0 0 600 185");
      const choiceRow = E("div", { class: "choices" });
      let solved = false;

      function paint() {
        graph.replaceChildren();
        const lit = evalGate(swA, swB);
        // Wires
        shape(graph, "line", { x1: 110, y1: 58, x2: 260, y2: 76, stroke: swA ? "#eab308" : "#94a3b8", "stroke-width": 5 });
        shape(graph, "line", { x1: 110, y1: 128, x2: 260, y2: 110, stroke: swB ? "#eab308" : "#94a3b8", "stroke-width": 5 });
        shape(graph, "line", { x1: 350, y1: 93, x2: 470, y2: 93, stroke: lit ? "#eab308" : "#94a3b8", "stroke-width": 6 });
        // Switches
        for (const [label, val, y, toggle] of [
          ["Switch A", swA, 58, () => { swA ^= 1; }],
          ["Switch B", swB, 128, () => { swB ^= 1; }],
        ]) {
          const g = shape(graph, "g", {
            role: "button",
            tabindex: 0,
            "aria-label": `${label}: ${val}`,
            style: "cursor:pointer",
            onclick: () => {
              toggle();
              B.sfx?.pop();
              paint();
            },
          });
          shape(g, "rect", { x: 30, y: y - 22, width: 100, height: 44, rx: 12, fill: val ? "#FDE9C6" : "var(--surface-low)", stroke: val ? "#d97706" : "var(--line-strong)", "stroke-width": 2.5 });
          shape(g, "text", { x: 80, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `${label}: ${val}`);
        }
        // Gate
        shape(graph, "rect", { x: 255, y: 58, width: 100, height: 70, rx: 18, fill: "#E4E4FD", stroke: "#4f46e5", "stroke-width": 2.5 });
        shape(graph, "text", { x: 305, y: 99, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "#2b2287" }, gateType);
        // Lamp
        shape(graph, "circle", { cx: 495, cy: 93, r: 30, fill: lit ? "#fef08a" : "#e2e8f0", stroke: lit ? "#eab308" : "#64748b", "stroke-width": 3 });
        shape(graph, "text", { x: 495, y: 101, "text-anchor": "middle", "font-size": 26 }, lit ? "💡" : "🌑");
        shape(graph, "text", { x: 495, y: 145, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, lit ? "1 (On)" : "0 (Off)");
      }

      const initA = swA,
        initB = swB;
      const ansLabel = targetOut ? "1 (On)" : "0 (Off)";
      for (const opt of ["0 (Off)", "1 (On)"]) {
        choiceRow.append(
          E("button", {
            text: opt,
            onclick: (e) => {
              if (solved) return;
              if (opt === ansLabel) {
                solved = true;
                swA = initA;
                swB = initB;
                paint();
                e.currentTarget.classList.add("won");
                winBanner(
                  feedback,
                  B,
                  gateType === "AND"
                    ? `${initA} AND ${initB} = ${targetOut}. Both inputs must be 1 to light the lamp!`
                    : `${initA} XOR ${initB} = ${targetOut}. XOR lights up only when the two switches differ!`,
                );
              } else {
                B.sfx?.boing();
                feedback.textContent = "Test the switches on the circuit board or re-check the gate rule!";
              }
            },
          }),
        );
      }

      stage.append(
        E("h2", { text: `For ${initA} ${gateType} ${initB}, will the lamp show 0 (Off) or 1 (On)?` }),
        graph,
        choiceRow,
      );
      solution(
        `${ansLabel} · ${initA} ${gateType} ${initB} = ${targetOut}. ` +
          (gateType === "AND" ? "Both inputs must be on." : "XOR lights up when the switches differ."),
      );
      feedback.textContent = "Tap switches to explore, then pick 0 (Off) or 1 (On) for the prompt!";
      paint();
    });
  }

  // ── 18. PROGRAMMING ───────────────────────────────────────────────────────
  register("programming", "Loops", "3-6", ({ E, B, stage, solution, feedback }, round) => {
    const repGoal = 2 + (round % 3);
    const stepGoal = 1 + ((round >> 1) % 3);
    const targetTile = repGoal * stepGoal;
    let rep = 1,
      stepSize = 1,
      robotAt = 0;
    const graph = makeBoardSvg("Robot step-loop tile track", "0 0 600 170");

    function paint() {
      graph.replaceChildren();
      const maxT = Math.max(10, targetTile + 2);
      const tw = 520 / (maxT + 1);
      for (let i = 0; i <= maxT; i++) {
        const x = 40 + i * tw;
        const isStar = i === targetTile;
        shape(graph, "rect", { x: x + 2, y: 72, width: tw - 4, height: 48, rx: 8, fill: isStar ? "#FDE9C6" : "var(--surface-low)", stroke: isStar ? "#d97706" : "var(--line)", "stroke-width": 2 });
        shape(graph, "text", { x: x + tw / 2, y: 102, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, isStar ? "⭐" : String(i));
      }
      shape(graph, "text", { x: 40 + (Math.min(maxT, robotAt) + 0.5) * tw, y: 58, "text-anchor": "middle", "font-size": 26 }, "🤖");
      shape(graph, "text", { x: 300, y: 152, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `repeat ${rep} { step ${stepSize} } → lands on ${rep * stepSize} (star at ${targetTile})`);
    }

    stage.append(
      E("h2", { text: `Program the robot to hop ${repGoal} repeats of ${stepGoal} steps onto ⭐ (${targetTile})` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", { text: "Repeats +1", onclick: () => { rep = (rep % 4) + 1; B.sfx?.pop(); paint(); } }),
        E("button", { text: "Step size +1", onclick: () => { stepSize = (stepSize % 4) + 1; B.sfx?.pop(); paint(); } }),
        E("button", {
          text: "▶ Run loop",
          onclick: () => {
            robotAt = rep * stepSize;
            paint();
            if (robotAt === targetTile) {
              winBanner(feedback, B, `${rep} repeats × ${stepSize} steps = ${targetTile}!`);
            } else {
              B.sfx?.boing();
              feedback.textContent = `Landed on ${robotAt}, but the star is on ${targetTile}!`;
            }
          },
        }),
      ]),
    );
    solution(`${targetTile} · repeat ${repGoal} × step ${stepGoal} = ${targetTile}.`);
    feedback.textContent = "Tune Repeats and Step size, then tap ▶ Run loop!";
    paint();
  });

  register("programming", "Variables", "7-12", ({ E, B, stage, solution, feedback }, round) => {
    const startVal = 2 + (round % 4);
    const addVal = 1 + ((round >> 1) % 4);
    const goalVal = startVal + addVal;
    let x = startVal;
    const graph = makeBoardSvg("Memory variable box stepper", "0 0 600 170");

    function paint() {
      graph.replaceChildren();
      shape(graph, "rect", { x: 180, y: 26, width: 240, height: 112, rx: 18, fill: x === goalVal ? "#D4F3E0" : "#E4E4FD", stroke: x === goalVal ? "#15803d" : "#4f46e5", "stroke-width": 3 });
      shape(graph, "text", { x: 300, y: 60, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--muted)" }, "Variable box: x");
      shape(graph, "text", { x: 300, y: 110, "text-anchor": "middle", "font-size": 42, "font-weight": 900, fill: "var(--ink)" }, String(x));
      shape(graph, "text", { x: 300, y: 160, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `Goal: update x from ${startVal} to ${goalVal}`);
    }

    function apply(delta) {
      x += delta;
      paint();
      if (x === goalVal) {
        winBanner(feedback, B, `Updated box x to ${startVal} + ${addVal} = ${goalVal}!`);
      } else {
        B.sfx?.pop();
      }
    }

    stage.append(
      E("h2", { text: `Box x holds ${startVal}. Update x to ${goalVal} (+${addVal})` }),
      graph,
      E("div", { class: "controls center" }, [
        E("button", { text: "x = x + 1", onclick: () => apply(1) }),
        E("button", { text: "x = x + 2", onclick: () => apply(2) }),
        E("button", { text: "↺ Reset x", onclick: () => { x = startVal; B.sfx?.whoosh(); paint(); } }),
      ]),
    );
    solution(`${goalVal} · Read ${startVal}, add ${addVal}, store ${goalVal}.`);
    feedback.textContent = "Tap assignment chips to update the variable box!";
    paint();
  });

  // ── 19. FOLDED LIVE CATALOG LABS (music_theory, vision, writing, mandarin, alphabet) ──
  for (const { target, source, prefix, mode, tier } of [
    { target: "music_theory", source: "music_theory", prefix: "Ear check: ", mode: "music", tier: "3-6" },
    { target: "vision", source: "vision", prefix: "Sensor grid: ", mode: "camera", tier: "7-12" },
    { target: "writing", source: "writing", prefix: "Draft aloud: ", mode: "editor", tier: "3-6" },
    { target: "writing", source: "writing", prefix: "Read aloud: ", mode: "reader", tier: "7-12" },
  ]) {
    for (const c of PlayCatalog[source].chapters) {
      register(target, prefix + c.name, tier, ({ E, B, stage, choose, shuffle }, round) => {
        const missIdx = round % c.steps.length;
        const prompt =
          missIdx === 0
            ? `${c.goal} Which step starts first?`
            : `${c.goal} What happens right after "${c.steps[missIdx - 1]}"?`;
        const slotRow = E(
          "div",
          { class: "path" },
          c.steps.map((s, j) => E("span", { text: j === missIdx ? "?" : s })),
        );
        if (mode === "music" && window.BabySynth) {
          const freqs = [261.63, 329.63, 392.0];
          const playStrip = E("div", { class: "controls center" }, [
            E("button", {
              text: "🎹 Hear notes",
              onclick: () => window.BabySynth.playChord([freqs[missIdx], freqs[(missIdx + 1) % 3]], 0.45),
            }),
          ]);
          stage.append(slotRow, playStrip);
        } else if (mode === "camera") {
          const g = makeBoardSvg("4x4 camera pixel sensor", "0 0 600 120");
          for (let r = 0; r < 3; r++) {
            for (let col = 0; col < 4; col++) {
              const shade = (r + col + round) % 2 ? "#475569" : "#e2e8f0";
              shape(g, "rect", { x: 236 + col * 32, y: 12 + r * 32, width: 28, height: 28, rx: 5, fill: shade, stroke: "var(--line-strong)" });
            }
          }
          stage.append(g, slotRow);
        } else {
          stage.append(
            slotRow,
            E("div", { class: "controls center" }, [
              E("button", {
                text: "🔊 Read aloud",
                onclick: () => B.speak(B.cleanSpeechText(c.goal), "en-CA"),
              }),
            ]),
          );
        }
        const choices = c.steps.filter((_, j) =>
          missIdx === 0 ? true : j !== missIdx - 1,
        );
        choose(prompt, shuffle(choices), c.steps[missIdx], c.why);
      });
    }
  }

  for (const [target, prefix] of [
    ["mandarin", ""],
    ["writing", "Picture word clues: "],
    ["alphabet", "Picture letter hunt: "],
  ]) {
    for (const [language, label, langTag] of [
      ["en", "English", "en-CA"],
      ["fr", "French", "fr-CA"],
      ["zh", "Chinese", "zh-CN"],
    ]) {
      register(target, prefix + label + " picture hunt", "3-6", ({ E, B, stage, choose, shuffle, onListen }) => {
        const distinct = [
          ...new Map(BabyVocabulary.words.map((w) => [w.emoji, w])).values(),
        ];
        const [word, ...others] = shuffle(distinct).slice(0, 3);
        const speakWord = () => {
          B.stop();
          if (language === "zh") B.speakChinese(word.zh);
          else B.speak(word[language], langTag);
        };
        onListen(speakWord);
        stage.append(
          E("p", { class: "picture-example", text: word.emoji }),
          E("div", { class: "controls center" }, [
            E("button", {
              text: `🔊 Hear ${label} word`,
              onclick: speakWord,
            }),
          ]),
        );
        choose(
          "Listen and match the picture word!",
          [word, ...others].map((w) => w[language]),
          word[language],
          [word.en, word.fr, word.zh].join(" · "),
        );
      });
    }
  }

  // ── 20. LINEAR ALGEBRA (Interactive vector workbench + fixed buttons) ─────
  const linear = [
    ["Vectors", "Walk across, then up", "7-12"],
    ["Matrix columns", "Move the red unit arrow", "hs"],
    ["Follow a matrix product", "Stretch, then turn left", "hs"],
    ["Order matters", "Turn left, then stretch", "hs"],
    ["Determinant", "Stretch the unit square", "ug"],
    ["Eigenvectors", "Find a line that stays put", "ug"],
    ["Eigenvalues", "Stretch along a steady line", "ug"],
    ["Rank", "Flatten a house onto the floor", "ug"],
    ["Null space", "Find a walk that disappears", "ug"],
    ["Inverse", "Undo a stretch", "ug"],
    ["Projection", "Drop the dot onto the floor", "ug"],
    ["Coordinates in a different basis", "Measure with bigger footsteps", "ug"],
    ["Singular values", "Find the longest stretch", "ms"],
    ["Power iteration", "Watch a direction settle", "ms"],
    ["Least squares", "Find the closest point on the floor", "ug"],
    ["Jordan shear", "Repeat a sideways slide", "phd"],
  ];

  linear.forEach(([name, action, tier], index) =>
    register("linear_algebra", name, tier, ({ E, B, stage, choose, feedback }) => {
      const a = rand(2, 3),
        b = rand(1, 2),
        x = b,
        y = 1;
      const records = [
        [
          [[0, 0], [x, 0], [x, y]],
          "How many horizontal steps?",
          String(x),
          numChoices(x, x + 1, Math.max(0, x - 1)),
          "Read the first coordinate.",
        ],
        [
          [[1, 0], [a, 1]],
          "Where does the red unit arrow land? How far right?",
          String(a),
          numChoices(a, a + 1, a - 1),
          `The first column (${a}, 1) is the image of (1, 0).`,
        ],
        [
          [[x, y], [a * x, y], [-y, a * x]],
          "How high is the dot after both machines?",
          String(a * x),
          numChoices(a * x, a * x + 1, x),
          `First stretch x by ${a}, then rotate (u, v) to (−v, u). Matrix multiplication composes those two moves.`,
        ],
        [
          [[x, y], [-y, x], [-a * y, x]],
          "Turn first, stretch sideways second. How high now?",
          String(x),
          numChoices(x, a * x, x + 1),
          "The sideways stretch leaves height alone. Reversing matrix order changes the result.",
        ],
        [
          [[1, 1], [a, b]],
          "Stretch the unit square! How many unit tiles fit in the gold rectangle?",
          String(a * b),
          numChoices(a * b, a * b + 1, a + b),
          `det(diag(${a}, ${b})) = ${a} × ${b}. Its absolute value scales area.`,
        ],
        [
          [[1, 0], [a, 0]],
          "Stretch only across. Does the arrow stay on its horizontal line?",
          "Yes (1)",
          ["Yes (1)", "No (0)"],
          "Yes (1). Its length changes, but it stays on the same horizontal line — that makes it an eigenvector.",
        ],
        [
          [[x, 0], [a * x, 0]],
          "How many times longer is this arrow?",
          String(a),
          numChoices(a, a + 1, a - 1),
          `A v = ${a} v. The multiplier is the eigenvalue.`,
        ],
        [
          [[x, y], [x, 0]],
          "Everything lands on one line. How many independent directions survive?",
          "1",
          numChoices(1, 2, 0),
          "Rank counts independent output directions.",
        ],
        [
          [[0, b], [0, 0]],
          "Erase height. How far from home does an up-only walk land?",
          "0",
          numChoices(0, 1, b),
          "All vertical vectors map to zero. They form the null space.",
        ],
        [
          [[a * b, 0], [b, 0]],
          `Undo a ×${a} stretch. How far right is home base?`,
          String(b),
          numChoices(b, b + 1, a * b),
          `Divide ${a * b} by ${a} to reverse the stretch.`,
        ],
        [
          [[x, b], [x, 0]],
          "Drop straight down. How far right is the shadow?",
          String(x),
          numChoices(x, b + 1, 0),
          "Orthogonal projection onto the horizontal axis preserves x and removes y.",
        ],
        [
          [[a * b, 0], [b, 0]],
          `Switch to a ruler with footsteps ${a} tiles long. How many big steps?`,
          String(b),
          numChoices(b, b + 1, a * b),
          "The point stays still while its coordinates change in the bigger basis.",
        ],
        [
          [[1, 0], [a, 0]],
          `Stretch across ×${a} and up ×1. What is the longest stretch of a unit arrow?`,
          String(a),
          numChoices(a, a + 1, 1),
          "The largest singular value is the maximum length of the transformed unit vector.",
        ],
        [
          [[1, 1], [a, 1], [a * a, 1]],
          "Stretch twice. How far right after two trips?",
          String(a * a),
          numChoices(a * a, a * a + 1, a),
          "Repeated applications favor the dominant eigendirection.",
        ],
        [
          [[x, b], [x, 0]],
          "How far is the shortest perpendicular drop to the floor?",
          String(b),
          numChoices(b, b + 1, x + b),
          "The perpendicular residual is shorter than any slanted path to the floor.",
        ],
        [
          [[0, b], [b, b], [2 * b, b]],
          "Slide right by the current height twice. How far right?",
          String(2 * b),
          numChoices(2 * b, 2 * b + 1, b),
          "A shear adds y to x each time.",
        ],
      ];
      const [points, prompt, value, choiceList, why] = records[index];
      const graph = makeBoardSvg(name + " experiment", "0 0 600 245");
      const extent = Math.max(4, ...points.flat().map(Math.abs));
      const scale = Math.min(36, 175 / extent);
      const pos = ([px, py]) => [280 + scale * px, 175 - scale * py];
      let step = 0;
      let [vx, vy] = points[0];

      const advance = E("button", {
        text: `${action} (1/${points.length})`,
        onclick: () => {
          step = (step + 1) % points.length;
          [vx, vy] = points[step];
          B.sfx?.pop();
          paint();
        },
      });

      function describeLive() {
        if (index === 4) {
          return `Rectangle (${vx}, ${vy}) has area |${vx} × ${vy}| = ${Math.abs(vx * vy)} unit tiles.`;
        }
        if (index === 5) {
          return vy === 0 && vx !== 0
            ? `Vector (${vx}, 0) stretches to (${a * vx}, 0) — stays on the horizontal eigen-line!`
            : `Vector (${vx}, ${vy}) maps to (${a * vx}, ${vy}) — tilted off its original line. Drag to y = 0!`;
        }
        if (index === 6) {
          return `Input (${vx}, ${vy}) stretches horizontally to (${a * vx}, ${vy}) (×${a} along x).`;
        }
        if (index === 8) {
          return vx === 0
            ? `(${vx}, ${vy}) drops straight to (0, 0) — inside the null space!`
            : `(${vx}, ${vy}) drops to (${vx}, 0) — nonzero shadow. Drag onto the vertical axis (x=0)!`;
        }
        if (index === 10 || index === 14) {
          return `From (${vx}, ${vy}), perpendicular floor drop lands at (${vx}, 0) (distance ${Math.abs(vy)}).`;
        }
        if (index === 11) {
          const bigSteps = (vx / a).toFixed(2).replace(/\.?0+$/, "");
          return `At x = ${vx} with ruler unit ${a}: ${bigSteps} big steps.`;
        }
        if (index === 15) {
          return `At (${vx}, ${vy}), one horizontal shear adds y = ${vy} → (${vx + vy}, ${vy}).`;
        }
        return `Vector tip at (${vx}, ${vy}) — drag the arrow or tap a waypoint, then pick your answer below.`;
      }

      function paint() {
        graph.replaceChildren();
        for (let i = -extent; i <= extent; i++) {
          const [gx, gy] = pos([i, i]);
          shape(graph, "line", { x1: gx, x2: gx, y1: 12, y2: 228, stroke: i ? "#d7e2dc" : "#60766d", "stroke-width": i ? 1 : 2 });
          shape(graph, "line", { x1: 30, x2: 570, y1: gy, y2: gy, stroke: i ? "#d7e2dc" : "#60766d", "stroke-width": i ? 1 : 2 });
          if (i !== 0 && i % Math.max(1, Math.floor(extent / 4)) === 0) {
            shape(graph, "text", { x: gx, y: 192, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--muted)" }, String(i));
            shape(graph, "text", { x: 268, y: gy + 3, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, fill: "var(--muted)" }, String(i));
          }
        }

        // Chapter-specific geometric overlays
        if (index === 0) {
          const [zx, zy] = pos([vx, 0]);
          const [px, py] = pos([vx, vy]);
          shape(graph, "line", { x1: 280, y1: 175, x2: zx, y2: zy, stroke: "#d97706", "stroke-width": 3, "stroke-dasharray": "5 4" });
          shape(graph, "line", { x1: zx, y1: zy, x2: px, y2: py, stroke: "#0d7a5f", "stroke-width": 3, "stroke-dasharray": "5 4" });
        } else if (index === 4) {
          const [tx, ty] = pos([vx, vy]);
          const rx = Math.min(280, tx), ry = Math.min(175, ty);
          shape(graph, "rect", {
            x: rx,
            y: ry,
            width: Math.abs(tx - 280),
            height: Math.abs(175 - ty),
            fill: "#fbbe56",
            "fill-opacity": 0.48,
            stroke: "#b45309",
            "stroke-width": 2.5,
          });
        } else if (index === 5 || index === 6 || index === 12) {
          const [sx, sy] = pos([a * vx, vy]);
          if (index === 12) {
            shape(graph, "circle", { cx: 280, cy: 175, r: scale, fill: "none", stroke: "#94a3b8", "stroke-width": 2, "stroke-dasharray": "4 3" });
            shape(graph, "ellipse", { cx: 280, cy: 175, rx: a * scale, ry: scale, fill: "rgba(40,126,171,0.08)", stroke: "#287eab", "stroke-width": 2 });
          }
          shape(graph, "line", { x1: 280, y1: 175, x2: sx, y2: sy, stroke: "#d97706", "stroke-width": 4, "stroke-dasharray": "6 4", "stroke-linecap": "round" });
          shape(graph, "circle", { cx: sx, cy: sy, r: 5.5, fill: "#d97706" });
          shape(graph, "text", { x: sx + 8, y: sy - 6, "font-size": 11, "font-weight": 800, fill: "#92400e" }, `A·v=(${a * vx},${vy})`);
        } else if (index === 7 || index === 8 || index === 10 || index === 14) {
          const [px, py] = pos([vx, vy]);
          const [fx, fy] = pos([vx, 0]);
          shape(graph, "line", { x1: px, y1: py, x2: fx, y2: fy, stroke: "#c96346", "stroke-width": 3, "stroke-dasharray": "5 4" });
          if (index === 14) {
            shape(graph, "line", { x1: px, y1: py, x2: 280, y2: 175, stroke: "#94a3b8", "stroke-width": 2, "stroke-dasharray": "3 3" });
          }
          shape(graph, "circle", { cx: fx, cy: fy, r: 6.5, fill: "#0d7a5f" });
        } else if (index === 11) {
          const rulerStep = step === 0 ? 1 : a;
          for (let k = -extent; k <= extent; k += rulerStep) {
            const [rx] = pos([k, 0]);
            shape(graph, "line", { x1: rx, y1: 168, x2: rx, y2: 182, stroke: "#0369a1", "stroke-width": 2.5 });
          }
        } else if (index === 15) {
          const [sx, sy] = pos([vx + vy, vy]);
          shape(graph, "line", { x1: 280, y1: 175, x2: sx, y2: sy, stroke: "#d97706", "stroke-width": 3.5, "stroke-dasharray": "5 4" });
          shape(graph, "circle", { cx: sx, cy: sy, r: 5, fill: "#d97706" });
        }

        // Waypoint markers (clickable + keyboard accessible)
        points.forEach((pt, idx) => {
          const [wx, wy] = pos(pt);
          const isCur = pt[0] === vx && pt[1] === vy;
          const dot = shape(graph, "circle", {
            cx: wx,
            cy: wy,
            r: 8,
            fill: isCur ? "rgba(40,126,171,0.18)" : "rgba(100,116,139,0.2)",
            stroke: isCur ? "#287eab" : "#64748b",
            "stroke-width": 2,
            role: "button",
            tabindex: "0",
            "aria-label": `Move vector to (${pt[0]}, ${pt[1]})`,
            style: "cursor:pointer",
          });
          const pickWaypoint = (ev) => {
            ev?.stopPropagation?.();
            step = idx;
            [vx, vy] = pt;
            B.sfx?.pop();
            feedback.textContent = describeLive();
            paint();
          };
          dot.onclick = pickWaypoint;
          dot.onkeydown = (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              pickWaypoint(ev);
            }
          };
        });

        const [px, py] = pos([vx, vy]);
        const arrowColor = index === 1 && step === 0 ? "#c96346" : "#287eab";
        shape(graph, "line", { x1: 280, y1: 175, x2: px, y2: py, stroke: arrowColor, "stroke-width": 5.5, "stroke-linecap": "round" });
        handle(graph, px, py, { color: arrowColor, r: 10, pulse: step === 0 && vx === points[0][0] && vy === points[0][1] });
        shape(graph, "text", { x: 22, y: 34, "font-size": 19, "font-weight": 800, fill: "var(--ink)" }, `(${vx}, ${vy}) · step ${step + 1}/${points.length}`);
        if (index === 11) {
          const rulerStep = step === 0 ? 1 : a;
          shape(graph, "text", { x: 22, y: 58, "font-size": 13, "font-weight": 700, fill: "#0369a1" }, `Ruler unit = ${rulerStep} tile${rulerStep === 1 ? "" : "s"}`);
        }
        advance.textContent = `${action} (${step + 1}/${points.length})`;
      }

      drag(graph, (gx, gy, e) => {
        const nx = clamp(Math.round((gx - 280) / scale), -extent, extent);
        const ny = clamp(Math.round((175 - gy) / scale), -1, extent);
        if (nx !== vx || ny !== vy || e.type === "pointerdown") {
          vx = nx;
          vy = ny;
          const hitStep = points.findIndex(([px, py]) => px === vx && py === vy);
          if (hitStep >= 0) step = hitStep;
          B.sfx?.pop();
          feedback.textContent = describeLive();
          paint();
        }
      });

      stage.append(graph, E("div", { class: "controls center" }, [advance]));
      paint();
      choose(prompt, choiceList, value, why, () => {
        step = points.length - 1;
        [vx, vy] = points[step];
        paint();
      });
    }),
  );

  return bank;
})();
