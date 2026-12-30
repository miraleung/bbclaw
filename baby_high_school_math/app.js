(() => {
  const { E, create, slider, select, svg, shape, handle } = LessonKit;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const ui = create({
    title: "Graph Garden",
    icon: "🌱",
    subtitle: "Find a place. Grow a pattern. Explore a chance.",
    prompt: "Find the flower’s address.",
    help: "Addresses: walk across first, then up, and tap any square to check its (x, y) address. Patterns: drag the b, m, or x handles right on the graph. Chances: tap the bag or any token to draw and put it back.",
    explanation:
      "These are visual introductions to coordinates, linear functions, and probability, not a full high-school course. Coordinates are ordered pairs (x,y). A linear rule is y = mx + b. Independent draws with replacement have P(red) = red tokens / total tokens; small samples need not match the theoretical proportion.",
  });

  let mode = "coordinates",
    target = [2, 3],
    m = 1,
    b = 1,
    x = 2,
    red = 5,
    draws = 0,
    hits = 0,
    lastDraw = null,
    tappedCoords = new Map();

  const stage = E("div"),
    feedback = E("p", { class: "challenge-result", role: "status" });
  ui.stage.append(stage, feedback);

  const graphControls = E("div", { class: "lesson-controls" }, [
    slider("Growth per step", 0, 2, m, (v) => {
      m = v;
      render();
    }),
    slider("Starting height", 0, 3, b, (v) => {
      b = v;
      render();
    }),
    slider("Across", 0, 5, x, (v) => {
      x = v;
      render();
    }),
  ]);

  function drawToken() {
    const hit = Math.random() < red / 10;
    draws++;
    if (hit) hits++;
    lastDraw = hit ? "red" : "blue";
    if (hit) LessonKit.B.sfx?.chime();
    else LessonKit.B.sfx?.pop();
    render();
    feedback.textContent = hit ? "🔴 Drew a red token! (Put back in bag)" : "🔵 Drew a blue token! (Put back in bag)";
  }

  const chanceControls = E("div", { class: "lesson-controls" }, [
    slider("Red tokens", 0, 10, red, (v) => {
      red = v;
      draws = hits = 0;
      lastDraw = null;
      render();
    }),
    E("button", {
      text: "🎲 Draw & put back",
      onclick: drawToken,
    }),
  ]);

  ui.controls.append(
    select(
      "Garden activity",
      {
        coordinates: "🌷 Find an address",
        graph: "📈 Grow a pattern",
        chance: "🎲 Explore chance",
      },
      (v) => {
        mode = v;
        feedback.textContent = "";
        render();
      },
    ),
    E("button", {
      text: "🌷 New address",
      onclick: () => {
        mode = "coordinates";
        ui.controls.querySelector("select").value = mode;
        target = [Math.floor(Math.random() * 6), Math.floor(Math.random() * 6)];
        tappedCoords.clear();
        feedback.textContent = "";
        LessonKit.B.sfx?.pop();
        render();
      },
    }),
    graphControls,
    chanceControls,
  );

  const graphSvg = svg("Graph of a line");
  let activeHandle = null;

  LessonKit.drag(graphSvg, (pxVal, pyVal, event) => {
    if (mode !== "graph") return;
    if (event.type === "pointerdown") {
      const explicit = event.target?.closest?.("[data-handle]")?.dataset?.handle;
      if (explicit) {
        activeHandle = explicit;
      } else if (pxVal < 110) {
        activeHandle = "b";
      } else if (pxVal > 455) {
        activeHandle = "m";
      } else {
        activeHandle = "x";
      }
    }
    const yVal = (310 - pyVal) / 18;
    if (activeHandle === "b") {
      const nextB = clamp(Math.round(yVal), 0, 3);
      if (nextB !== b) {
        LessonKit.setRange(ui, "Starting height", nextB);
        LessonKit.B.sfx?.tone(260 + (m * x + nextB) * 28, 0.11);
      }
    } else if (activeHandle === "m") {
      const nextM = clamp(Math.round((yVal - b) / 5), 0, 2);
      if (nextM !== m) {
        LessonKit.setRange(ui, "Growth per step", nextM);
        LessonKit.B.sfx?.tone(260 + (nextM * x + b) * 28, 0.11);
      }
    } else {
      const nextX = clamp(Math.round((pxVal - 60) / 90), 0, 5);
      if (nextX !== x) {
        LessonKit.setRange(ui, "Across", nextX);
        LessonKit.B.sfx?.tone(260 + (m * nextX + b) * 28, 0.11);
      }
    }
    if (event.type === "pointerup" || event.type === "pointercancel") {
      activeHandle = null;
    }
  });

  function directionHint(xx, y) {
    const dirs = [];
    if (xx < target[0]) dirs.push("→ right");
    else if (xx > target[0]) dirs.push("← left");
    if (y < target[1]) dirs.push("↑ up");
    else if (y > target[1]) dirs.push("↓ down");
    return dirs.join(" & ");
  }

  function render() {
    graphControls.hidden = mode !== "graph";
    chanceControls.hidden = mode !== "chance";
    if (mode !== "graph") stage.replaceChildren();

    if (mode === "coordinates") {
      ui.say(
        "Go " +
          target[0] +
          " across, then " +
          target[1] +
          " up. Where will the flower grow?",
      );

      const board = E("div", {
        style:
          "display:grid;grid-template-columns:28px minmax(0,1fr);gap:6px;align-items:center;max-width:450px;margin:auto;",
      });
      const yAxis = E("div", {
        "aria-hidden": "true",
        style:
          "display:grid;grid-template-rows:repeat(6,1fr);height:100%;align-items:center;text-align:right;font-weight:800;font-size:13px;color:var(--muted);padding-right:4px;",
      });
      for (let y = 5; y >= 0; y--) {
        yAxis.append(E("span", { text: String(y) }));
      }

      const grid = E("div", { class: "coordinate-grid", style: "width:100%;max-width:none;margin:0;" });
      for (let y = 5; y >= 0; y--) {
        for (let xx = 0; xx < 6; xx++) {
          const key = xx + "," + y;
          const prev = tappedCoords.get(key);
          const btn = E("button", {
            type: "button",
            "aria-label": xx + " across, " + y + " up",
            text: prev === "hit" ? "🌷" : prev === "miss" ? `(${xx},${y})` : "·",
            style:
              prev === "hit"
                ? "background:var(--success-soft);border-color:var(--success);color:var(--success-ink);font-size:22px;min-height:44px;"
                : prev === "miss"
                  ? "background:var(--yellow-soft);border-color:var(--coral);color:var(--yellow-ink);font-size:12px;font-weight:800;min-height:44px;"
                  : "font-size:20px;min-height:44px;",
            onclick: (event) => {
              const cell = event.currentTarget;
              if (xx === target[0] && y === target[1]) {
                tappedCoords.set(key, "hit");
                cell.textContent = "🌷";
                cell.style.background = "var(--success-soft)";
                cell.style.borderColor = "var(--success)";
                cell.style.color = "var(--success-ink)";
                cell.style.fontSize = "22px";
                LessonKit.B.sfx?.win();
                feedback.textContent =
                  "🌟 You found (" + xx + ", " + y + ")!";
              } else {
                tappedCoords.set(key, "miss");
                cell.textContent = `(${xx},${y})`;
                cell.style.background = "var(--yellow-soft)";
                cell.style.borderColor = "var(--coral)";
                cell.style.color = "var(--yellow-ink)";
                cell.style.fontSize = "12px";
                cell.style.fontWeight = "800";
                LessonKit.B.sfx?.boing();
                feedback.textContent =
                  `Tapped (${xx}, ${y}) — head ${directionHint(xx, y)} toward (${target[0]}, ${target[1]})!`;
              }
            },
          });
          grid.append(btn);
        }
      }

      const xAxis = E("div", {
        "aria-hidden": "true",
        style:
          "grid-column:2;display:grid;grid-template-columns:repeat(6,1fr);text-align:center;font-weight:800;font-size:13px;color:var(--muted);padding-top:2px;",
      });
      for (let xx = 0; xx < 6; xx++) {
        xAxis.append(E("span", { text: String(xx) }));
      }

      board.append(yAxis, grid, xAxis);
      stage.append(
        board,
        E("p", {
          class: "lesson-note",
          text: "Start at bottom-left (0, 0): across (x) first, then up (y).",
        }),
      );
      ui.math.textContent =
        "Target coordinate: (" +
        target.join(", ") +
        "). The horizontal coordinate comes first.";
    } else if (mode === "graph") {
      ui.say("Start at " + b + ". Grow " + m + " for every step across.");
      const g = graphSvg;
      g.setAttribute("aria-label", "Graph of y equals " + m + " x plus " + b);
      g.replaceChildren();
      const px = (v) => 60 + v * 90,
        py = (v) => 310 - v * 18;
      for (let i = 0; i <= 5; i++) {
        shape(g, "line", {
          x1: px(i),
          y1: 40,
          x2: px(i),
          y2: 310,
          class: "grid-line",
        });
        shape(g, "text", { x: px(i), y: 340, "text-anchor": "middle" }, i);
      }
      for (let i = 0; i <= 15; i += 3) {
        shape(g, "line", {
          x1: 60,
          y1: py(i),
          x2: 520,
          y2: py(i),
          class: "grid-line",
        });
        shape(g, "text", { x: 35, y: py(i) + 5 }, i);
      }
      shape(g, "line", {
        x1: px(0),
        y1: py(b),
        x2: px(5),
        y2: py(m * 5 + b),
        stroke: "#236b57",
        "stroke-width": 5,
      });

      // Draggable handles directly on the SVG canvas: b (intercept), m (slope), and x (across)
      handle(g, px(0), py(b), {
        color: "#0284c7",
        r: 12,
        label: "b",
        attrs: { "data-handle": "b", "aria-label": "Drag starting height b" },
      });
      handle(g, px(5), py(m * 5 + b), {
        color: "#6d28d9",
        r: 12,
        label: "m",
        attrs: { "data-handle": "m", "aria-label": "Drag growth slope m" },
      });
      handle(g, px(x), py(m * x + b), {
        color: "#e5a018",
        r: 13,
        label: "x",
        pulse: true,
        attrs: { "data-handle": "x", "aria-label": "Drag across value x" },
      });

      let eq = stage.querySelector(".lesson-equation");
      if (g.parentNode !== stage) {
        eq = E("p", { class: "lesson-equation" });
        const note = E("p", {
          class: "lesson-note",
          text: "Drag b (start), m (slope), or x (across) right on the graph!",
        });
        stage.replaceChildren(g, eq, note);
      }
      eq.textContent = x + " across → " + (m * x + b) + " high";
      ui.math.textContent =
        "y = " +
        m +
        "x + " +
        b +
        "\nAt x = " +
        x +
        ", y = " +
        (m * x + b) +
        ".";
    } else {
      ui.say(red + " red tokens out of ten. What might we pick?");
      const makeTokenRow = (count, emoji, kind) =>
        E(
          "div",
          {
            style: "display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:4px 0;",
          },
          Array.from({ length: count }, (_, idx) =>
            E("button", {
              type: "button",
              "aria-label": `Draw ${kind} token ${idx + 1}`,
              text: emoji,
              style:
                "min-width:44px;min-height:44px;padding:4px 8px;border-radius:999px;font-size:22px;background:var(--surface-low);",
              onclick: (event) => {
                event.stopPropagation();
                drawToken();
              },
            }),
          ),
        );

      const bag = E(
        "div",
        {
          role: "button",
          tabindex: "0",
          class: "panel",
          style: "width:100%;cursor:pointer;text-align:center;",
          "aria-label": "Tap bag to draw a token",
          onclick: drawToken,
          onkeydown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              drawToken();
            }
          },
        },
        [makeTokenRow(red, "🔴", "red"), makeTokenRow(10 - red, "🔵", "blue")],
      );

      const lastPill = E("div", {
        style:
          "display:inline-flex;align-items:center;justify-content:center;gap:8px;margin:10px auto 0;padding:8px 16px;border-radius:999px;font-weight:800;font-size:16px;" +
          (lastDraw === "red"
            ? "background:#fee2e2;color:#991b1b;border:2px solid #ef4444;"
            : lastDraw === "blue"
              ? "background:#dbeafe;color:#1e40af;border:2px solid #3b82f6;"
              : "background:var(--surface-low);color:var(--muted);border:1.5px solid var(--line);"),
        text:
          lastDraw === "red"
            ? "Last draw: 🔴 Red token!"
            : lastDraw === "blue"
              ? "Last draw: 🔵 Blue token!"
              : "Tap the bag or any token to draw!",
      });

      stage.append(
        bag,
        E("div", { style: "text-align:center;" }, [lastPill]),
        E("p", {
          class: "lesson-equation",
          text: red * 10 + "% chance of red",
        }),
        E("p", {
          class: "lesson-note",
          text:
            hits +
            " red draws in " +
            draws +
            " tries. Every token goes back into the bag.",
        }),
      );
      ui.math.textContent =
        "P(red) = " +
        red +
        "/10 = " +
        red / 10 +
        ".\nObserved fraction: " +
        hits +
        "/" +
        draws +
        (draws ? " = " + (hits / draws).toFixed(3) : " (no draws yet)");
    }
  }
  render();
})();
