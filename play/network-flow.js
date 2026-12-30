// Integer capacities. A backwards residual move cancels earlier flow on
// its original edge. Each complete path preserves flow at the inner nodes.
(() => {
  const { svg, shape } = LessonKit;
  const baseEdges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [3, 5],
    [4, 5],
  ];
  const coordinates = [
    [45, 132],
    [172, 48],
    [172, 219],
    [350, 48],
    [350, 219],
    [485, 132],
  ];
  const letters = ["S", "A", "B", "C", "D", "T"];
  const start = 0,
    end = 5;
  const names = ["Start", "A", "B", "C", "D", "Finish"];

  function neighbours(capacity, amount, node) {
    return baseEdges.flatMap(([a, b], i) => {
      if (node === a && amount[i] < capacity[i])
        return [
          {
            from: a,
            to: b,
            edge: i,
            direction: 1,
            room: capacity[i] - amount[i],
          },
        ];
      if (node === b && amount[i] > 0)
        return [{ from: b, to: a, edge: i, direction: -1, room: amount[i] }];
      return [];
    });
  }

  function search(capacity, amount, initial = start, exclude = []) {
    const paths = new Map([[initial, []]]);
    for (const [node, path] of paths) {
      for (const move of neighbours(capacity, amount, node)) {
        if (!paths.has(move.to) && !exclude.includes(move.to))
          paths.set(move.to, [...path, move]);
      }
    }
    return paths;
  }

  function augment(amount, path) {
    const change = Math.min(...path.map((move) => move.room));
    for (const step of path) amount[step.edge] += step.direction * change;
  }

  function maximum(capacity, initial) {
    const result = initial.slice();
    let path = search(capacity, result).get(end);
    while (path) {
      augment(result, path);
      path = search(capacity, result).get(end);
    }
    return result;
  }

  const chapters = [
    ["algorithms", "Send as much flow as possible", "flow", "ug"],
    ["algorithms", "Undo part of a route", "reverse", "ug"],
    ["algorithms", "Show why no more flow fits", "proof", "ms"],
    ["algorithms", "Match helpers to jobs", "match", "ug"],
    ["internet", "Find a link capacity limit", "proof", "ug"],
    ["civil", "Share water across branches", "flow", "7-12"],
    ["combinatorics", "A matching and its certificate", "match", "ug"],
  ];

  for (const [subject, name, kind, tier] of chapters) {
    (Experiments[subject] ||= []).push({
      name,
      tier,
      play: ({ E, stage, solution, feedback }, round) => {
        const matching = kind === "match",
          reroute = kind === "reverse" || matching;
        const upper = 1 + (round % 3),
          lower = 2 + (round % 2);
        const capacity = reroute
          ? baseEdges.map(() => 1)
          : [lower + 2, upper + 1, lower + 1, upper, upper, lower, upper];
        // The preloaded S–A–C–T route prevents a second forward-only path.
        const initial = reroute
          ? [1, 0, 1, 0, 0, 1, 0]
          : baseEdges.map(() => 0);
        let amount = initial.slice(),
          path = [],
          cut = null;
        const limit = maximum(capacity, initial);
        const total = (usage) => usage[0] + usage[1];
        const optimum = total(limit);
        const board = svg("Choose stops on a directed network");
        board.setAttribute("viewBox", "0 0 530 272");
        board.classList.add("flow-network");
        const rails = shape(board, "g", { "aria-hidden": "true" });
        const title = E("h2");
        const counts = E("output", { class: "flow-readout" });
        const reset = E("button", {
          text: "↺ Start over",
          onclick: () => {
            amount = initial.slice();
            path = [];
            cut = null;
            paint();
          },
        });
        const undo = E("button", {
          text: "↶ Undo step",
          onclick: () => {
            path.pop();
            paint();
          },
        });
        function pick(node) {
          if (cut) {
            if (node === start || node === end) return;
            cut.has(node) ? cut.delete(node) : cut.add(node);
            paint();
            return;
          }
          const here = path.at(-1)?.to ?? start;
          const earlier = [start, ...path.map((move) => move.to)];
          const previous = earlier.indexOf(node);
          if (previous >= 0) {
            path = path.slice(0, previous);
            paint();
            return;
          }
          const move = neighbours(capacity, amount, here).find(
            (step) => step.to === node,
          );
          if (!move) {
            feedback.textContent =
              "Choose a connected stop with space to move.";
            return;
          }
          path.push(move);
          if (node === end) {
            augment(amount, path);
            path = [];
            if (total(amount) === optimum && ["proof", "match"].includes(kind))
              cut = new Set([start]);
          }
          paint();
        }
        const nodes = coordinates.map(([x, y], i) => {
          const group = shape(board, "g", {
            class: "flow-stop",
            role: "button",
            tabindex: 0,
            "aria-label": names[i],
          });
          shape(group, "circle", {
            cx: x,
            cy: y,
            r: 32,
            class: "board-touch-area",
          });
          shape(group, "circle", { cx: x, cy: y, r: 24 });
          if (matching && i >= 1 && i <= 4) {
            shape(
              group,
              "text",
              {
                x,
                y: i === 1 || i === 3 ? y - 28 : y + 36,
                "text-anchor": "middle",
                "font-size": 11,
                "font-weight": "bold",
                style: "fill:#253f36",
              },
              i <= 2 ? "Helper" : "Job",
            );
          }
          shape(
            group,
            "text",
            { x, y: y + 6, "text-anchor": "middle", "font-size": 19 },
            letters[i],
          );
          group.onclick = () => pick(i);
          group.onkeydown = (e) => {
            if (["Enter", " "].includes(e.key)) {
              e.preventDefault();
              pick(i);
            }
          };
          return group;
        });
        function drawEdge(from, to, highlight, secondary) {
          const [x, y] = coordinates[from],
            [nx, ny] = coordinates[to];
          const length = Math.hypot(nx - x, ny - y);
          const dx = (nx - x) / length,
            dy = (ny - y) / length;
          const offset = secondary ? 10 : 0;
          const ax = x + 28 * dx - offset * dy,
            ay = y + 28 * dy + offset * dx;
          const bx = nx - 29 * dx - offset * dy,
            by = ny - 29 * dy + offset * dx;
          const color = highlight
            ? "#276e5a"
            : secondary
              ? "#a45f7a"
              : "#6e877b";
          shape(rails, "line", {
            x1: ax,
            y1: ay,
            x2: bx,
            y2: by,
            stroke: color,
            "stroke-width": highlight ? 5 : 2.5,
            "stroke-dasharray": secondary ? "5 4" : "none",
          });
          shape(rails, "polygon", {
            points: [
              [bx, by],
              [bx - 9 * dx + 4 * dy, by - 9 * dy - 4 * dx],
              [bx - 9 * dx - 4 * dy, by - 9 * dy + 4 * dx],
            ]
              .map((point) => point.join(","))
              .join(" "),
            fill: color,
          });
          return [(x + nx) / 2, (y + ny) / 2, dy, dx];
        }
        function paint() {
          rails.replaceChildren();
          const visited = new Set([start, ...path.map((move) => move.to)]);
          const here = path.at(-1)?.to ?? start;
          const moves = neighbours(capacity, amount, here);
          const finished = total(amount) === optimum;
          title.textContent = cut
            ? "Put stops on either side. Find the smallest cut."
            : matching
              ? "Give helpers A and B jobs C and D."
              : reroute
                ? "Send a second delivery. Try a dashed arrow."
                : "How much can you send from S to T?";
          for (const [i, [a, b]] of baseEdges.entries()) {
            const across = cut?.has(a) && !cut.has(b);
            const selected = path.find((move) => move.edge === i);
            const [x, y, dy, dx] = drawEdge(
              a,
              b,
              across || selected?.direction === 1,
              false,
            );
            if (!cut && amount[i] > 0)
              drawEdge(b, a, selected?.direction === -1, true);
            const lx = x - 14 * dy,
              ly = y + 14 * dx;
            shape(rails, "rect", {
              x: lx - 17,
              y: ly - 9,
              width: 34,
              height: 18,
              rx: 4,
              fill: "#f4efdf",
            });
            shape(
              rails,
              "text",
              {
                x: lx,
                y: ly + 5,
                "text-anchor": "middle",
                "font-size": 13,
                style: "fill:#253f36",
              },
              cut ? capacity[i] : amount[i] + "/" + capacity[i],
            );
          }
          nodes.forEach((node, i) => {
            node.classList.toggle(
              "selected",
              cut ? cut.has(i) : visited.has(i),
            );
            node.classList.toggle(
              "reachable",
              !cut && !visited.has(i) && moves.some((move) => move.to === i),
            );
            node.setAttribute("aria-pressed", String((cut ?? visited).has(i)));
          });
          undo.disabled = !path.length;
          if (cut) {
            const value = baseEdges.reduce(
              (sum, [a, b], i) =>
                sum + (cut.has(a) && !cut.has(b) ? capacity[i] : 0),
              0,
            );
            counts.textContent =
              "Phase 2 (Min-Cut Proof) · Delivered " +
              total(amount) +
              " · Cut capacity " +
              value;
            const reachable = search(capacity, amount);
            solution(
              "Keep " +
                [...reachable.keys()].map((i) => letters[i]).join(", ") +
                " with S. Their outgoing capacity is " +
                optimum +
                ".\nA delivery can’t exceed any cut’s capacity. This cut and the delivery agree.",
            );
            if (value === optimum) LessonKit.B.sfx?.win();
            feedback.textContent =
              value === optimum
                ? "★ The cut proves that no more can fit."
                : "Tap a middle stop to group it with S or T until Cut capacity = " + optimum + ".";
            return;
          }
          counts.textContent =
            "Delivered " +
            total(amount) +
            " / " +
            optimum +
            " · " +
            (path.length
              ? "Path " + [...visited].map((i) => letters[i]).join(" → ")
              : "Start at S");
          if (finished) {
            solution(
              "Maximum: " +
                optimum +
                ". No path from S to T has room left in the residual network.",
            );
            feedback.textContent = "★ Every remaining route runs out of room.";
            return;
          }
          const finishPath = search(capacity, amount, here, [...visited]).get(
            end,
          );
          const hintPath = finishPath
            ? [...path, ...finishPath]
            : search(capacity, amount).get(end);
          const hasReverse = hintPath.some((move) => move.direction === -1);
          solution(
            (finishPath ? "Try " : "Tap S to clear the path. Try ") +
              "S → " +
              hintPath.map((move) => letters[move.to]).join(" → ") +
              ".\n" +
              (hasReverse
                ? "A dashed backwards step takes back a piece of the earlier route."
                : "Each path sends as much as its smallest remaining space allows."),
          );
          feedback.textContent =
            "Tap a lit stop. The solid arrows carry new flow. Dashed arrows let you take flow back.";
        }
        stage.append(
          title,
          board,
          counts,
          E("div", { class: "controls center" }, [undo, reset]),
        );
        paint();
      },
    });
  }
})();
