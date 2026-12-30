(() => {
  const { E, svg, shape } = LessonKit;
  const side = 4,
    indices = Array.from({ length: 16 }, (_, i) => i);
  const shades = [
    ["#edb75a", "#bc8139", "#d79942"],
    ["#77b4bd", "#427f92", "#5b99a7"],
    ["#e7937f", "#b86757", "#d07c67"],
    ["#ad9cce", "#7d6b9c", "#9380b4"],
  ];
  const plans = [
    ["Staircase", ["1000", "2100", "3210", "4321"]],
    ["Lookout", ["1001", "1221", "1221", "1001"]],
    ["Courtyard", ["2222", "2002", "2002", "2222"]],
    ["Twin towers", ["0000", "0303", "0101", "0111"]],
  ];
  const label = (i) => String.fromCharCode(65 + (i % side)) + (1 + (i >> 2));
  function atelier({ stage, solution, feedback }, round, kind) {
    const [title, rows] = plans[round % plans.length],
      target = rows.join("").split("").map(Number);
    let posts = indices.map(() => []),
      rotation = 0,
      brush = 0,
      history = [];
    const g = svg(
      "Three dimensional brick board. Tap a stud to stack a brick.",
    );
    g.setAttribute("viewBox", "0 0 450 360");
    g.setAttribute("role", "group");
    const level = E("output", { class: "matrix-readout" }),
      guide = E("div", { class: "blueprint" });
    const rotate = E("button", {
      text: "↻ Turn view",
      onclick: () => {
        rotation = (rotation + 1) % 4;
        paint();
      },
    });
    const undo = E("button", {
      text: "↶ Undo",
      onclick: () => {
        if (history.length) posts = history.pop();
        paint();
      },
    });
    const tools = ["One stud", "Two across", "Two down", "Lift one"].map(
      (name, i) =>
        E("button", {
          text: name,
          onclick: () => {
            brush = i;
            paint();
          },
        }),
    );
    const shadow = Array.from({ length: 4 }, (_, x) =>
      Math.max(...target.filter((_, i) => i % 4 === x)),
    );
    function goal() {
      return kind === "free"
        ? false
        : kind === "shadow"
          ? shadow.every(
              (h, x) =>
                Math.max(
                  ...posts.filter((_, i) => i % 4 === x).map((p) => p.length),
                ) === h,
            )
          : target.every((v, i) => v === posts[i].length);
    }
    function build(i) {
      const x = i % 4,
        y = i >> 2,
        height = posts[i].length;
      if ((brush === 3 && !height) || (brush !== 3 && height >= 4)) {
        feedback.textContent =
          brush === 3
            ? "That spot is empty."
            : "This tower is four bricks tall.";
        return;
      }
      let other = brush === 1 ? i + 1 : brush === 2 ? i + 4 : i;
      if (
        (brush === 1 && x === 3) ||
        (brush === 2 && y === 3) ||
        posts[other].length !== height
      ) {
        feedback.textContent =
          "A long brick needs two level studs. Try another spot.";
        return;
      }
      // Two-stud bricks carry one identity so lifting one end lifts the whole piece.
      const old = posts.map((p) => p.slice());
      if (brush === 3) {
        const piece = posts[i].at(-1);
        const occupied = posts.filter((p) => p.includes(piece));
        if (occupied.some((p) => p.at(-1) !== piece)) {
          feedback.textContent = "Lift the bricks on top of this piece first.";
          return;
        }
        occupied.forEach((p) => p.pop());
      } else {
        const piece = { color: (height + round) % 4 };
        posts[i].push(piece);
        if (other !== i) posts[other].push(piece);
      }
      history.push(old);
      paint();
    }
    function rotateXY(x, y) {
      for (let r = 0; r < rotation; r++) [x, y] = [3 - y, x];
      return [x, y];
    }
    function drawPost(i) {
      const [x, y] = rotateXY(i % side, i >> 2),
        cx = 220 + 45 * (x - y),
        base = 154 + 23 * (x + y);
      const group = shape(g, "g", {
        tabindex: 0,
        role: "button",
        "aria-label": "Stack " + label(i) + ", height " + posts[i].length,
      });
      const poly = (points, fill) =>
        shape(group, "polygon", {
          points: points
            .map(([x, y]) => [cx + x, base + y].join(","))
            .join(" "),
          fill,
          stroke: "#536c6266",
          "stroke-width": 1.5,
        });
      const roof = (z, fill) =>
        poly(
          [
            [0, -23 - z],
            [45, -z],
            [0, 23 - z],
            [-45, -z],
          ],
          fill,
        );
      roof(0, "#e6ecdc");
      posts[i].forEach((piece, layer) => {
        const z = (layer + 1) * 26,
          c = shades[piece.color];
        poly(
          [
            [-45, -z],
            [0, 23 - z],
            [0, 49 - z],
            [-45, 26 - z],
          ],
          c[1],
        );
        poly(
          [
            [0, 23 - z],
            [45, -z],
            [45, 26 - z],
            [0, 49 - z],
          ],
          c[2],
        );
        roof(z, c[0]);
      });
      const top = base - 26 * posts[i].length;
      shape(group, "ellipse", {
        cx,
        cy: top - 2,
        rx: 16,
        ry: 8,
        fill: "white",
        opacity: 0.58,
      });
      shape(
        group,
        "text",
        {
          x: cx,
          y: top + 4,
          "text-anchor": "middle",
          "font-size": 13,
          style: "fill:#29433b;pointer-events:none",
        },
        label(i),
      );
      group.onclick = () => build(i);
      group.onkeydown = (e) => {
        if (["Enter", " "].includes(e.key)) {
          e.preventDefault();
          build(i);
          g.querySelector('[aria-label^="Stack ' + label(i) + ',"]').focus();
        }
      };
    }
    function paint(silent) {
      g.replaceChildren();
      indices
        .slice()
        .sort((a, b) => {
          const depth = (i) =>
            rotateXY(i % side, i >> 2).reduce((a, b) => a + b);
          return depth(a) - depth(b);
        })
        .forEach(drawPost);
      if (kind === "shadow") {
        shape(g, "text", { x: 86, y: 268, "font-size": 14, "font-weight": "bold", style: "fill:#1e293b" }, "Front 👁️ ↗");
      }
      tools.forEach((n, i) =>
        n.setAttribute("aria-pressed", String(i === brush)),
      );
      undo.disabled = !history.length;
      const count = posts.reduce((n, p) => n + p.length, 0);
      level.textContent = "Volume " + count + " unit cubes";
      const ok = goal();
      if (!silent) {
        if (ok) LessonKit.B.sfx?.win();
        else LessonKit.B.sfx?.pop();
      }
      feedback.textContent = ok
        ? "★ Your construction matches!"
        : kind === "shadow"
          ? "Look along each column (front view arrow). Its tallest tower makes its shadow."
          : "Tap a stud to build. Turn the board to reach the back.";
      guide.replaceChildren(
        ...(kind === "shadow" ? shadow : target).map((v, i) =>
          E("span", {
            class:
              (kind === "shadow"
                ? Math.max(
                    ...posts.filter((_, j) => j % 4 === i).map((p) => p.length),
                  )
                : posts[i].length) === v
                ? "matched"
                : "",
            text: (kind === "shadow" ? "ABCD"[i] : label(i)) + " · " + v,
          }),
        ),
      );
    }
    stage.append(
      E("h2", {
        text:
          kind === "free"
            ? "Build your own solid."
            : kind === "shadow"
              ? "Match the four front-view heights."
              : "Build the " + title.toLowerCase() + ".",
      }),
      E("div", { class: "solid-workspace" }, [
        g,
        ...(kind === "free" ? [] : [guide]),
      ]),
      level,
      E("div", { class: "choices" }, tools),
      E("div", { class: "controls center" }, [rotate, undo]),
    );
    solution(
      kind === "free"
        ? "Try a two-stud brick, then stack a second layer across it. Rotate to see how the layers meet."
        : kind === "shadow"
          ? "One construction: build the front row to heights " +
            shadow.join(", ") +
            ". Towers behind them can be shorter."
          : "Build these heights from left to right in rows 1 to 4.\n" +
            rows.map((r) => r.split("").join("  ")).join("\n") +
            "\nEach level adds one unit of volume per covered stud.",
    );
    paint(true);
  }
  for (const [id, name, kind, tier] of [
    ["cad", "Build from a blueprint", "build", "3-6"],
    ["cad", "Orthographic shadow", "shadow", "7-12"],
    ["cad", "Free solid design", "free", "3-6"],
    ["geometry_lab", "Volume by layers", "build", "7-12"],
    ["graphics", "Silhouette reconstruction", "shadow", "hs"],
  ]) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: (api, round) => atelier(api, round, kind),
    });
  }
})();
