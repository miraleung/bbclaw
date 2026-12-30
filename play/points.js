// Each problem has a lattice-point answer. The board accepts taps, drags and
// keyboard arrows in the same coordinate system used by the worked solution.
(() => {
  const minus = (a, b) => a.map((x, i) => x - b[i]),
    plus = (a, b) => a.map((x, i) => x + b[i]);
  const scale = (k, a) => a.map((x) => k * x),
    mid = (a, b) => scale(0.5, plus(a, b));
  const xy = (p) => "(" + p.join(", ") + ")";
  const lessons = [
    [
      "geometry_lab",
      "Complete a parallelogram",
      "Finish the parallelogram. Orange is the shared corner.",
      "🔶🔷🟢",
      ([a, b, c]) => plus(b, minus(c, a)),
      "Copy the orange-to-green side starting at blue.",
      "7-12",
    ],
    [
      "vectors",
      "Recover a displacement",
      "Place the arrow tip for the trip from orange to blue, starting at zero.",
      "🟠🔵",
      ([a, b]) => minus(b, a),
      "Subtract the start coordinates from the finish coordinates.",
      "7-12",
    ],
    [
      "graphics",
      "Between animation frames",
      "Place the actor halfway from the first frame to the next.",
      "🐈🐈",
      ([a, b]) => mid(a, b),
      "Linear interpolation at halfway gives equal weight to both frames.",
      "7-12",
    ],
    [
      "cad",
      "Opposite corner constraint",
      "Orange is a rectangle corner. Blue is its center. Place the opposite corner.",
      "🔶🔵",
      ([a, b]) => minus(scale(2, b), a),
      "The center bisects the diagonal. Continue the same distance past blue.",
      "7-12",
    ],
    [
      "learning",
      "One cluster update",
      "Move the cluster center to give the two samples the smallest total squared distance.",
      "🍎🍐",
      ([a, b]) => mid(a, b),
      "For two equal-weight samples, their mean minimizes the sum of squared distances.",
      "hs",
    ],
    [
      "statistics",
      "Weighted mean location",
      "Orange has one vote. Blue has three. Place their weighted mean.",
      "🟠🔵",
      ([a, b]) => scale(0.25, plus(a, scale(3, b))),
      "Add one orange location and three blue locations, then divide by four.",
      "hs",
    ],
    [
      "physical",
      "Center of mass",
      "Balance a light orange ball and a blue ball three times as heavy.",
      "🟠🔵",
      ([a, b]) => scale(0.25, plus(a, scale(3, b))),
      "A center of mass is a weighted average. The heavier ball pulls the balance point closer.",
      "hs",
    ],
    [
      "civil",
      "Resultant of two loads",
      "Two equal vertical loads press on the deck. Mark where their combined load acts in plan view.",
      "🧱🧱",
      ([a, b]) => mid(a, b),
      "Equal parallel loads have their resultant halfway between the load points, preserving total moment.",
      "hs",
    ],
    [
      "vision",
      "Track a moving feature",
      "The dot moves the same distance each tick. Orange came first. Where is the next dot?",
      "🟠🔵",
      ([a, b]) => plus(b, minus(b, a)),
      "A constant-velocity prediction adds the latest displacement to the latest position.",
      "7-12",
    ],
    [
      "linear_algebra",
      "Affine combination",
      "Place the point one quarter of the way from orange to blue.",
      "🟠🔵",
      ([a, b]) => scale(0.25, plus(scale(3, a), b)),
      "Weights three quarters and one quarter sum to one. Translating both endpoints translates the result equally.",
      "ug",
    ],
    [
      "complex_numbers",
      "Rotate a complex number",
      "Turn the star a quarter turn counterclockwise about zero.",
      "⭐",
      ([a]) => [-a[1], a[0]],
      "Multiplication by i maps (x, y) to (−y, x).",
      "hs",
    ],
    [
      "high_school_math",
      "Reflect across a diagonal",
      "Reflect the star across the line y = x.",
      "⭐",
      ([a]) => [a[1], a[0]],
      "Reflection across this diagonal exchanges the two coordinates.",
      "hs",
    ],
  ];
  for (const [subject, name, prompt, icons, compute, why, tier] of lessons) {
    (Experiments[subject] ||= []).push({
      name,
      tier,
      play: ({ stage, E, solution, feedback, shuffle }) => {
        const sites = [
          [-4, -4],
          [-4, 0],
          [-4, 4],
          [0, -4],
          [0, 0],
          [0, 4],
          [4, -4],
          [4, 0],
          [4, 4],
        ];
        // Enumerate distinct feasible setups, including integer quarter-points.
        const candidates = [];
        const same = (a, b) => a.every((v, i) => v === b[i]);
        for (const a of sites)
          for (const b of sites)
            for (const c of sites) {
              const points = [a, b, c].slice(0, [...icons].length);
              if (new Set(points.map(xy)).size !== points.length) continue;
              if (
                points.length === 3 &&
                (b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])
              )
                continue;
              const target = compute(points);
              if (
                target.every((n) => Number.isInteger(n) && Math.abs(n) <= 8) &&
                !points.some((p) => same(p, target))
              )
                candidates.push({ points, target });
            }
        const { points, target } = shuffle(candidates)[0];
        const g = LessonKit.svg(prompt),
          draw = (tag, attrs, text) => LessonKit.shape(g, tag, attrs, text);
        g.setAttribute("viewBox", "-180 -180 360 360");
        g.classList.add("coordinate-lab");
        const limit = Math.max(
            4,
            ...points.flat().map(Math.abs),
            ...target.map(Math.abs),
          ),
          unit = 152 / limit;
        for (let n = -limit; n <= limit; n++) {
          draw("path", {
            d: "M " + n * unit + " -156 v312 M -156 " + -n * unit + " h312",
            fill: "none",
            stroke: n ? "#c2d3c9" : "#516e64",
            "stroke-width": n ? 1 : 2,
          });
          if (n === -limit || n === limit || n === 0) {
            draw("text", { x: n * unit, y: 13, "text-anchor": "middle", "font-size": 10.5, fill: "#334155" }, String(n));
            if (n) draw("text", { x: -6, y: -n * unit + 4, "text-anchor": "end", "font-size": 10.5, fill: "#334155" }, String(n));
          }
        }
        if (subject === "high_school_math")
          draw("path", {
            d: "M-152 152L152 -152",
            stroke: "#9375ae",
            "stroke-dasharray": "5 3",
          });
        const dispArrow = draw("line", {
          x1: 0,
          y1: 0,
          x2: 0,
          y2: 0,
          stroke: "#24657a",
          "stroke-width": 3,
          "stroke-dasharray": subject === "vectors" ? "none" : "4 3",
          visibility: "hidden",
        });
        points.forEach(([x, y], i) =>
          draw(
            "text",
            {
              x: x * unit,
              y: -y * unit + 6,
              "text-anchor": "middle",
              "font-size": 18,
            },
            [...icons][i],
          ),
        );
        const marker = draw("circle", {
          r: 9,
          fill: "#43a0b955",
          stroke: "#24657a",
          "stroke-width": 3,
          visibility: "hidden",
        });
        let selected = [0, 0];
        function set(x, y) {
          selected = [x, y].map((v) =>
            Math.max(-limit, Math.min(limit, Math.round(v))),
          );
          marker.setAttribute("cx", unit * selected[0]);
          marker.setAttribute("cy", -unit * selected[1]);
          marker.setAttribute("visibility", "visible");
          dispArrow.setAttribute("x2", unit * selected[0]);
          dispArrow.setAttribute("y2", -unit * selected[1]);
          dispArrow.setAttribute("visibility", "visible");
          const ok = same(selected, target);
          if (ok) LessonKit.B.sfx?.win();
          else LessonKit.B.sfx?.pop();
          feedback.textContent = ok
            ? "★ " + why
            : "Your point " + xy(selected) + ". Try moving the ring.";
        }
        LessonKit.drag(g, (x, y) => set(x / unit, -y / unit));
        g.setAttribute("tabindex", "0");
        g.onkeydown = (e) => {
          const move = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, 1],
            ArrowDown: [0, -1],
          }[e.key];
          if (move) {
            e.preventDefault();
            set(...plus(selected, move));
          }
          if (e.key === "Enter") set(...selected);
        };
        stage.append(
          E("h2", { text: prompt }),
          g,
          E("output", {
            text: points.map((p, i) => [...icons][i] + " " + xy(p)).join("   "),
          }),
        );
        solution("Place the ring at " + xy(target) + ".\n" + why);
        feedback.textContent =
          "Tap or drag on the grid. Each square is one step.";
      },
    });
  }
})();
