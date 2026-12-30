// Ear clipping on small simple polygons. Only convex ears with an empty
// interior can be removed. Keeping vertex IDs lets the same edges be used
// for rendering, area totals, and minimum-length solutions.
(() => {
  const { svg, shape } = LessonKit;
  const polygonSets = [
    [
      [76, 80],
      [179, 33],
      [345, 52],
      [460, 145],
      [356, 233],
      [143, 221],
    ],
    [
      [74, 53],
      [417, 45],
      [409, 214],
      [273, 134],
      [205, 222],
      [78, 196],
    ],
    [
      [78, 153],
      [160, 44],
      [301, 35],
      [457, 124],
      [374, 233],
      [208, 212],
    ],
  ];
  const letters = "ABCDEF";
  const cross = (a, b, c) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTriangle = (a, b, c, p) =>
    cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  const triangleArea = (points, indices) =>
    Math.abs(cross(...indices.map((i) => points[i]))) / 2;
  function ears(points, boundary) {
    return boundary.flatMap((tip, index) => {
      const previous =
        boundary[(index + boundary.length - 1) % boundary.length];
      const next = boundary[(index + 1) % boundary.length];
      const ids = [previous, tip, next],
        vertices = ids.map((i) => points[i]);
      if (cross(...vertices) <= 0) return [];
      if (
        boundary.some(
          (i) => !ids.includes(i) && inTriangle(...vertices, points[i]),
        )
      )
        return [];
      const [a, b] = [points[previous], points[next]];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [
        { tip, ids, length, remainder: boundary.filter((i) => i !== tip) },
      ];
    });
  }
  function minimum(points, boundary, cache) {
    if (boundary.length === 3) return { length: 0, first: null };
    const key = boundary.join("");
    if (cache.has(key)) return cache.get(key);
    let best = null;
    for (const ear of ears(points, boundary)) {
      const length = ear.length + minimum(points, ear.remainder, cache).length;
      if (!best || length < best.length) best = { length, first: ear };
    }
    cache.set(key, best);
    return best;
  }
  const sets = [
    ["geometry_lab", "Cut a polygon into triangles", "convex", "7-12"],
    ["geometry_lab", "Clip ears from a concave polygon", "concave", "hs"],
    ["graphics", "Build a triangle mesh", "concave", "hs"],
    ["cad", "Save length on mesh seams", "minimum", "ug"],
    ["algorithms", "Optimize a triangulation", "minimum", "ug"],
  ];
  for (const [id, name, kind, tier] of sets) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, solution, feedback }, round) => {
        const points = polygonSets[kind === "concave" ? 1 : round % 3];
        const initial = points.map((_, i) => i),
          cache = new Map();
        const best = minimum(points, initial, cache).length;
        const area = points.reduce((acc, [x, y], i) => {
          const [nx, ny] = points[(i + 1) % points.length];
          return acc + (x * ny - nx * y) / 2;
        }, 0);
        let boundary = initial.slice(),
          cut = [],
          length = 0;
        const graph = svg("Tap a corner to cut off a triangle");
        graph.setAttribute("viewBox", "0 0 540 270");
        graph.classList.add("mesh-board");
        const illustrations = shape(graph, "g", { "aria-hidden": "true" });
        const dots = shape(graph, "g", {});
        const caption = E("output", { class: "mesh-readout" });
        const reset = E("button", {
          text: "↺ Start over",
          onclick: () => {
            boundary = initial.slice();
            cut = [];
            length = 0;
            paint();
          },
        });
        const highlight = ["#8fc7bc", "#eaa48c", "#afd0ed", "#e7ba6a"];
        function clip(i) {
          if (boundary.length <= 3) return;
          const ear = ears(points, boundary).find((e) => e.tip === i);
          if (!ear) {
            feedback.textContent =
              "That triangle would leave the shape or overlap another corner. Try a different corner.";
            return;
          }
          boundary = ear.remainder;
          cut.push(ear.ids);
          length += ear.length;
          paint();
          dots.querySelector("g")?.focus();
        }
        function paint() {
          illustrations.replaceChildren();
          const allTriangles = boundary.length === 3 ? [...cut, boundary] : cut;
          const coords = (indices) =>
            indices.map((i) => points[i].join(",")).join(" ");
          shape(illustrations, "polygon", {
            points: coords(boundary),
            fill: "#e5e8d2",
            stroke: "#517563",
            "stroke-width": 2,
          });
          cut.forEach((ids, i) =>
            shape(illustrations, "polygon", {
              points: coords(ids),
              fill: highlight[i],
              stroke: "#45675a",
              "stroke-width": 2,
            }),
          );
          dots.replaceChildren();
          const done = boundary.length === 3;
          boundary.forEach((i) => {
            const [x, y] = points[i];
            const dot = shape(dots, "g", {
              role: "button",
              tabindex: 0,
              "aria-label": "Corner " + letters[i],
            });
            shape(dot, "circle", {
              cx: x,
              cy: y,
              r: 28,
              class: "board-touch-area",
            });
            shape(dot, "circle", {
              cx: x,
              cy: y,
              r: 16,
              fill: "#fff9df",
              stroke: "#3c6457",
              "stroke-width": 2,
            });
            shape(
              dot,
              "text",
              {
                x,
                y: y + 5,
                "text-anchor": "middle",
                style: "fill:#263d34;pointer-events:none",
              },
              letters[i],
            );
            dot.onclick = () => clip(i);
            dot.onkeydown = (e) => {
              if ([" ", "Enter"].includes(e.key)) {
                e.preventDefault();
                clip(i);
              }
            };
          });
          const clipped = allTriangles.reduce(
            (sum, triangle) => sum + triangleArea(points, triangle),
            0,
          );
          caption.textContent =
            kind === "minimum"
              ? "Total seam length " +
                length.toFixed(1) +
                " · Shortest " +
                best.toFixed(1)
              : allTriangles.length +
                " of " +
                (points.length - 2) +
                " triangles · Area " +
                clipped +
                " / " +
                area;
          if (done) {
            solution(
              "Removing a triangle deletes one corner. At three corners there is one final triangle. A polygon with " +
                points.length +
                " corners gives " +
                (points.length - 2) +
                " triangles. Their areas add to " +
                area +
                ".",
            );
            feedback.textContent =
              kind === "minimum" && length > best + 1e-5
                ? "Your mesh works. A different set of seams uses less length. Try again."
                : "★ The triangles cover the whole polygon.";
          } else {
            const plan = minimum(points, boundary, cache);
            if (kind === "minimum" && length + plan.length > best + 1e-5) {
              solution(
                "Start over and clip corner " +
                  letters[minimum(points, initial, cache).first.tip] +
                  " first. The shortest seam total is " +
                  best.toFixed(1) +
                  ".",
              );
            } else {
              const ear =
                kind === "minimum" ? plan.first : ears(points, boundary)[0];
              solution(
                "Clip corner " +
                  letters[ear.tip] +
                  ". The next triangle is " +
                  ear.ids.map((i) => letters[i]).join("–") +
                  ".\n" +
                  (kind === "minimum"
                    ? "Compare the new seam plus the best result on the smaller polygon."
                    : "Cut through the inside and leave the other corners on the boundary."),
              );
            }
            feedback.textContent = "Tap a corner to peel off its triangle.";
          }
        }
        stage.append(
          E("h2", {
            text:
              kind === "minimum"
                ? "Make all the triangles with the shortest seams."
                : "Cut the shape into triangles.",
          }),
          graph,
          caption,
          reset,
        );
        paint();
      },
    });
  }
})();
