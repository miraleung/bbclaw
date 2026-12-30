// Entries are row-major. Column vectors pass through A first, then B.
(() => {
  const { E, svg, shape } = LessonKit;
  const colors = ["#c96346", "#287eab"];
  const point = (m, [x, y]) => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
  const column = (m, j) => [m[j], m[2 + j]];
  const determinant = (m) => m[0] * m[3] - m[1] * m[2];
  function product(b, a) {
    const [u, v] = [point(b, column(a, 0)), point(b, column(a, 1))];
    return [u[0], v[0], u[1], v[1]];
  }
  const pretty = (v) => "(" + v.join(", ") + ")";
  const same = (a, b) => a.every((n, i) => n === b[i]);
  const clamp = (n) => Math.max(-2, Math.min(2, Math.round(n)));
  function rotateValues(list) {
    return list[Math.floor(Math.random() * list.length)].slice();
  }
  const machines = [
    [1, 1, 0, 1],
    [0, -1, 1, 0],
    [2, 0, 0, 1],
    [1, 0, 1, 1],
    [-1, 0, 0, 1],
    [0, 1, 1, 0],
    [1, -1, 1, 1],
  ];
  function grid(label) {
    const g = svg(label);
    g.setAttribute("viewBox", "-120 -115 240 230");
    g.classList.add("matrix-plane");
    for (let i = -5; i <= 5; i++) {
      const stroke = i ? "#ccdbdc" : "#778f8c";
      shape(g, "line", { x1: i * 24, x2: i * 24, y1: -114, y2: 114, stroke });
      shape(g, "line", { x1: -120, x2: 120, y1: i * 24, y2: i * 24, stroke });
      if (i && Math.abs(i) <= 2) {
        shape(g, "text", { x: i * 24, y: 12, "text-anchor": "middle", "font-size": 9.5, fill: "#516e64" }, String(i));
        shape(g, "text", { x: -10, y: -i * 24 + 3, "text-anchor": "end", "font-size": 9.5, fill: "#516e64" }, String(i));
      }
    }
    return g;
  }
  function arrow(group, [x, y], color, r = 6) {
    const px = 24 * x,
      py = -24 * y;
    shape(group, "line", {
      x1: 0,
      y1: 0,
      x2: px,
      y2: py,
      stroke: color,
      "stroke-width": 3.5,
    });
    return shape(group, "circle", {
      cx: px,
      cy: py,
      r,
      fill: color,
      stroke: "white",
      "stroke-width": 2,
    });
  }
  function tile(group, m, outline = false) {
    const u = column(m, 0),
      v = column(m, 1);
    shape(group, "polygon", {
      points: [[0, 0], u, [u[0] + v[0], u[1] + v[1]], v]
        .map(([x, y]) => [24 * x, -24 * y].join(","))
        .join(" "),
      fill: outline ? "none" : "#f2c34966",
      stroke: outline ? "#778f8c" : "#a77413",
      "stroke-width": 2,
      "stroke-dasharray": outline ? "4 4" : "none",
    });
  }
  function editor(label, m, change) {
    const cells = m.map((value, i) => {
      const node = E("select", {
        "aria-label":
          label + " row " + (1 + (i >> 1)) + " column " + (1 + (i % 2)),
      });
      for (let n = -2; n <= 2; n++)
        node.append(E("option", { value: n, text: n }));
      node.value = value;
      node.onchange = () => {
        m[i] = Number(node.value);
        change();
      };
      return node;
    });
    return E("fieldset", { class: "matrix-array" }, [
      E("legend", { text: label }),
      ...cells,
    ]);
  }
  function graphInput(g, apply) {
    LessonKit.drag(g, (x, y, e) => apply([clamp(x / 24), clamp(-y / 24)], e));
    g.setAttribute("tabindex", "0");
  }
  function multiplication({ stage, solution, feedback }) {
    const a = rotateValues(machines),
      b = rotateValues(machines);
    let active = 0;
    const guesses = Array(4).fill(null);
    const picked = E("span", { class: "matrix-choice", role: "status" }),
      tray = E("div", { class: "choices" });
    const target = E("fieldset", { class: "matrix-array" }, [
      E("legend", { text: "B × A" }),
    ]);
    const slots = guesses.map((_, i) =>
      E("button", {
        "aria-label":
          "Fill product row " + (1 + (i >> 1)) + " column " + (1 + (i % 2)),
        onclick: () => {
          active = i;
          render();
        },
      }),
    );
    target.append(...slots);
    const change = () => {
      guesses.fill(null);
      render();
    };
    const left = editor("B", b, change),
      right = editor("A", a, change);
    const stages = E("div", { class: "machine-trip" });
    stage.append(
      E("h2", { text: "Send two arrows through both machines." }),
      stages,
      E("div", { class: "matrix-formula" }, [left, "×", right, "=", target]),
      picked,
      tray,
    );
    function render() {
      const answer = product(b, a),
        row = active >> 1,
        col = active % 2;
      const rowValues = b.slice(row * 2, row * 2 + 2),
        colValues = column(a, col);
      const u = col === 0 ? [1, 0] : [0, 1];
      stages.replaceChildren(
        ...[
          ["Start", u],
          ["Through A", colValues],
          ["Through B", point(b, colValues)],
        ].map(([name, v]) => {
          const g = grid(name + " " + pretty(v));
          // Large products need a wider view. Use the same scale in each panel.
          const extent = Math.max(
            5,
            ...answer.map(Math.abs),
            ...a.map(Math.abs),
          );
          g.setAttribute(
            "viewBox",
            [-25 * extent, -25 * extent, 50 * extent, 50 * extent].join(" "),
          );
          arrow(g, v, colors[col]);
          return E("figure", {}, [
            g,
            E("figcaption", { text: name + " " + pretty(v) }),
          ]);
        }),
      );
      [...left.querySelectorAll("select")].forEach((n, i) =>
        n.classList.toggle("operand", i >> 1 === row),
      );
      [...right.querySelectorAll("select")].forEach((n, i) =>
        n.classList.toggle("operand", i % 2 === col),
      );
      slots.forEach((s, i) => {
        s.textContent = guesses[i] ?? "?";
        s.setAttribute("aria-pressed", String(i === active));
      });
      const terms = rowValues
        .map(
          (v, i) =>
            v +
            " × " +
            (colValues[i] < 0 ? "(" + colValues[i] + ")" : colValues[i]),
        )
        .join(" + ");
      picked.textContent = "Pair the highlighted numbers: " + terms + " = ?";
      tray.replaceChildren(
        ...[answer[active] - 1, answer[active], answer[active] + 1]
          .sort(
            (x, y) =>
              (Math.abs(x * 17 + active * 3) % 13) -
              (Math.abs(y * 17 + active * 3) % 13),
          )
          .map((n) =>
            E("button", {
              text: String(n),
              onclick: () => {
                if (n !== answer[active]) {
                  feedback.textContent =
                    "Multiply each pair, then add the two pieces.";
                  return;
                }
                guesses[active] = n;
                const next = guesses.indexOf(null);
                feedback.textContent =
                  next < 0
                    ? "★ Both arrows arrived. You built the whole matrix!"
                    : "★ One landing place found.";
                if (next >= 0) active = next;
                render();
              },
            }),
          ),
      );
      solution(
        terms +
          " = " +
          answer[active] +
          "\nProduct rows\n" +
          answer.slice(0, 2).join("   ") +
          "\n" +
          answer.slice(2).join("   "),
      );
    }
    render();
  }
  function area({ stage, solution, feedback }, round) {
    const goals = [-2, 0, 3, -1, 2, 4, -4, 1],
      wanted = goals[round % goals.length],
      m = [1, 0, 0, 1];
    if (wanted === 1) m[3] = 2;
    let handle = 1;
    const g = grid(
        "Tap to place the selected corner or drag either colored dot",
      ),
      layer = shape(g, "g", {});
    const caption = E("output", { class: "matrix-readout" });
    const picks = colors.map((c, i) =>
      E("button", {
        text: i ? "Blue corner" : "Orange corner",
        style: "border-bottom:5px solid " + c,
        onclick: () => {
          handle = i;
          paint();
        },
      }),
    );
    const setting = editor("Corner coordinates", m, paint);
    stage.append(
      E("h2", {
        text:
          wanted === 0
            ? "Squash the tile into a line."
            : "Make " +
              Math.abs(wanted) +
              " unit squares of area" +
              (wanted < 0 ? " and flip the tile." : " with the original turn."),
      }),
      g,
      E("div", { class: "choices" }, picks),
      setting,
      caption,
    );
    function paint() {
      const d = determinant(m);
      layer.replaceChildren();
      tile(layer, [1, 0, 0, 1], true);
      tile(layer, m);
      colors.forEach(
        (c, i) =>
          (arrow(layer, column(m, i), c, i === handle ? 9 : 7).dataset.corner =
            i),
      );
      picks.forEach((p, i) =>
        p.setAttribute("aria-pressed", String(i === handle)),
      );
      setting.querySelectorAll("select").forEach((n, i) => (n.value = m[i]));
      caption.textContent =
        "Area " +
        Math.abs(d) +
        " · " +
        (d === 0 ? "flat" : d < 0 ? "flipped" : "original turn");
      feedback.textContent =
        d === wanted
          ? "★ The tile matches!"
          : "Tap a corner color, then a grid point.";
    }
    graphInput(g, (v, e) => {
      if (e.type === "pointerdown" && e.target.dataset.corner !== undefined)
        handle = Number(e.target.dataset.corner);
      m[handle] = v[0];
      m[handle + 2] = v[1];
      paint();
    });
    const values = [-2, -1, 0, 1, 2];
    const options = values.flatMap((x) => values.map((y) => [x, y]));
    let pair;
    for (const u of [
      [1, 0],
      [2, 0],
      [2, 1],
    ]) {
      const v = options.find(([x, y]) => u[0] * y - x * u[1] === wanted);
      if (v) {
        pair = [u, v];
        break;
      }
    }
    solution(
      "Orange " +
        pretty(pair[0]) +
        " · Blue " +
        pretty(pair[1]) +
        "\nSigned area = " +
        pair[0][0] +
        " × " +
        pair[1][1] +
        " − (" +
        pair[0][1] +
        " × " +
        pair[1][0] +
        ") = " +
        wanted,
    );
    paint();
  }
  function direction({ stage, solution, feedback }, round, task) {
    const presets = [
      [2, 1, 0, 1],
      [1, 0, 1, 2],
      [-1, 0, 0, 2],
      [1, 1, 1, 1],
      [1, 1, 0, 1],
    ];
    const m = presets[round % presets.length],
      g = grid("Choose a direction on the grid"),
      layer = shape(g, "g", {});
    const vectors = [
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
      [0, -1],
      [1, -1],
    ];
    let v = vectors.find((p) => !qualifies(p));
    const caption = E("output", { class: "matrix-readout" });
    function qualifies(p) {
      const q = point(m, p);
      if (task === "steady") return q[0] * p[1] === q[1] * p[0];
      const length2 = (a) => a[0] ** 2 + a[1] ** 2;
      return vectors.every(
        (other) =>
          length2(q) * length2(other) >= length2(point(m, other)) * length2(p),
      );
    }
    const witness = vectors.find(qualifies);
    const prompt =
      task === "steady"
        ? "Aim so both arrows share a line."
        : "Which of the eight compass arrows stretches most?";
    stage.append(
      E("h2", { text: prompt }),
      g,
      E(
        "div",
        { class: "compass" },
        vectors.map((p, i) =>
          E("button", {
            text: ["→", "↗", "↑", "↖", "←", "↙", "↓", "↘"][i],
            "aria-label": "Aim " + pretty(p),
            onclick: () => {
              v = p;
              paint();
            },
          }),
        ),
      ),
      caption,
    );
    function paint() {
      const out = point(m, v);
      layer.replaceChildren();
      shape(layer, "line", {
        x1: -100 * v[0],
        y1: 100 * v[1],
        x2: 100 * v[0],
        y2: -100 * v[1],
        stroke: "#82978c",
        "stroke-dasharray": "4 4",
      });
      arrow(layer, out, colors[1], 9);
      arrow(layer, v, colors[0], 5);
      const stretch = Math.hypot(...out) / Math.hypot(...v);
      caption.textContent =
        "Orange " +
        pretty(v) +
        " → blue " +
        pretty(out) +
        (task === "stretch" ? " · Stretch = " + stretch.toFixed(2) + "×" : "");
      const success = qualifies(v);
      if (success) LessonKit.B.sfx?.win();
      feedback.textContent = success
        ? task === "steady"
          ? "★ Same line! The eigenvalue is " +
            (v[0] ? out[0] / v[0] : out[1] / v[1]) +
            "."
          : "★ Biggest stretch among these eight directions."
        : "Turn the orange arrow. Watch where blue lands.";
    }
    graphInput(g, (p) => {
      if (!p.some(Boolean)) return;
      v = vectors.reduce(
        (best, d) => (dot(p, d) > dot(p, best) ? d : best),
        vectors[0],
      );
      paint();
    });
    function dot(p, d) {
      return (p[0] * d[0] + p[1] * d[1]) / Math.hypot(...d);
    }
    solution(
      "Aim " +
        pretty(witness) +
        ". It lands at " +
        pretty(point(m, witness)) +
        ".\n" +
        (task === "steady"
          ? "An eigenvector stays on its line, including when the arrow reverses or shrinks to zero."
          : "Compare output length divided by input length. Trying more angles approaches the largest singular value."),
    );
    paint();
  }
  function vectorPuzzle({ stage, solution, feedback }, round, kind) {
    const kernel = kind === "kernel";
    const matrices = kernel
      ? [
          [1, 1, 2, 2],
          [1, -2, -1, 2],
          [2, 1, 2, 1],
        ]
      : [
          [1, 1, 0, 1],
          [1, 0, 1, -1],
          [1, -1, 1, 0],
        ];
    const m = matrices[round % matrices.length];
    const hidden = kernel
      ? [m[1], -m[0]]
      : [
          [1, 2],
          [-2, 1],
          [2, -1],
        ][round % 3];
    const goal = point(m, hidden);
    const g = grid("Drag the orange input arrow to move its blue output");
    const layer = shape(g, "g", {});
    const readout = E("output", { class: "matrix-readout" });
    const inputs = [1, 0];
    const amounts = inputs.map((_, i) => {
      const field = E("select", { "aria-label": "Input " + (i ? "y" : "x") });
      for (let n = -2; n <= 2; n++)
        field.append(E("option", { value: n, text: n }));
      field.onchange = () => {
        inputs[i] = Number(field.value);
        paint();
      };
      return field;
    });
    function paint() {
      layer.replaceChildren();
      const arrival = point(m, inputs);
      arrow(layer, goal, "#875aa3", 13);
      arrow(layer, inputs, colors[0]);
      arrow(layer, arrival, colors[1]);
      amounts.forEach((s, i) => (s.value = inputs[i]));
      readout.textContent =
        pretty(inputs) + " → " + pretty(arrival) + " · target " + pretty(goal);
      feedback.textContent =
        same(arrival, goal) && inputs.some(Boolean)
          ? kernel
            ? "★ That arrow disappears into the center!"
            : "★ Found the coordinates!"
          : kernel
            ? "Find an arrow away from the center whose blue output lands right at the center."
            : "Bring the blue dot to the violet target.";
    }
    graphInput(g, ([x, y]) => {
      inputs[0] = x;
      inputs[1] = y;
      paint();
    });
    stage.append(
      E("h2", {
        text: kernel
          ? "Find an arrow that disappears."
          : "Find the recipe for the violet dot.",
      }),
      g,
      E("div", { class: "controls center" }, [
        E("label", { text: "Input x" }, [amounts[0]]),
        E("label", { text: "Input y" }, [amounts[1]]),
      ]),
      readout,
    );
    solution(
      "Input " +
        pretty(hidden) +
        " → " +
        pretty(goal) +
        "\n" +
        (kernel
          ? "The kernel is the whole set of inputs that map to zero. This rank-one machine collapses a whole line."
          : "The columns " +
            pretty(column(m, 0)) +
            " and " +
            pretty(column(m, 1)) +
            " are your new basis. The two input numbers tell you how many of each column arrow to add."),
    );
    paint();
  }
  function projection({ stage, solution, feedback }, round) {
    const [ux, uy, x, y] = [
      [1, 1, 3, 1],
      [1, -1, -3, 1],
      [1, 0, 1, 3],
      [0, 1, -3, -1],
      [1, 1, -3, 1],
    ][round % 5];
    const t = (ux * x + uy * y) / (ux ** 2 + uy ** 2);
    let guess = 0;
    const g = grid("Tap along the violet rail to move the blue dot"),
      layer = shape(g, "g", {});
    const readout = E("output", { class: "matrix-readout" });
    const choices = [-3, -2, -1, 0, 1, 2, 3].map((n) =>
      E("button", {
        text: String(n),
        onclick: () => {
          guess = n;
          paint();
        },
      }),
    );
    function paint() {
      layer.replaceChildren();
      shape(layer, "line", {
        x1: -100 * ux,
        y1: 100 * uy,
        x2: 100 * ux,
        y2: -100 * uy,
        stroke: "#875aa3",
        "stroke-width": 4,
      });
      const p = [guess * ux, guess * uy];
      shape(layer, "line", {
        x1: p[0] * 24,
        y1: -p[1] * 24,
        x2: x * 24,
        y2: -y * 24,
        stroke: "#ac7546",
        "stroke-width": 3,
        "stroke-dasharray": "4 4",
      });
      arrow(layer, [x, y], colors[0]);
      arrow(layer, p, colors[1], 9);
      choices.forEach((b, i) =>
        b.setAttribute("aria-pressed", String(guess === i - 3)),
      );
      readout.textContent =
        "Gap " + Math.hypot(x - p[0], y - p[1]).toFixed(2) + " blocks";
      feedback.textContent =
        guess === t
          ? "★ The shortest gap meets the rail at a right angle."
          : "Slide the blue dot until the dotted gap is as short as possible.";
    }
    LessonKit.drag(g, (gx, gy) => {
      guess = Math.max(
        -3,
        Math.min(
          3,
          Math.round((ux * gx - uy * gy) / (24 * (ux ** 2 + uy ** 2))),
        ),
      );
      paint();
    });
    stage.append(
      E("h2", { text: "Find the closest dot on the rail." }),
      g,
      E("div", { class: "compass" }, choices),
      readout,
    );
    solution(
      "Choose " +
        t +
        " for the blue point " +
        pretty([t * ux, t * uy]) +
        ".\nThis is an orthogonal projection. It minimizes squared distance over the entire line, the same idea used in least squares.",
    );
    paint();
  }
  const chapters = [
    { name: "Matrix multiplication", tier: "hs", play: multiplication },
    { name: "Signed area studio", tier: "ug", play: area },
    { name: "Eigenvector hunt", tier: "ug", play: (api, r) => direction(api, r, "steady") },
    { name: "Stretch compass", tier: "ug", play: (api, r) => direction(api, r, "stretch") },
    {
      name: "Find the kernel",
      tier: "ug",
      play: (api, r) => vectorPuzzle(api, r, "kernel"),
    },
    {
      name: "Change of basis",
      tier: "ug",
      play: (api, r) => vectorPuzzle(api, r, "basis"),
    },
    { name: "Orthogonal projection", tier: "ug", play: projection },
  ];
  const list = (Experiments.linear_algebra ||= []);
  const old = list.find(
    (c) => c.name === "Matrix multiplication",
  );
  if (old) old.name = "Follow a matrix product";
  list.unshift(...chapters);
})();
