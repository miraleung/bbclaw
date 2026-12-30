// A simply supported unit-span beam carries vertical point loads at studs
// 1..7. R_right = sum(load * stud) / 8; R_left = total load - R_right.
(() => {
  const { svg, shape } = LessonKit;
  const chapters = [
    [
      "civil",
      "Load the bridge",
      "Match the force on the right support.",
      "reaction",
      "hs",
    ],
    [
      "physical",
      "Balance the playground beam",
      "Make the two supports carry equal loads.",
      "balance",
      "3-6",
    ],
    [
      "algebra",
      "Solve the moment equation",
      "Find a missing distance from the right support force.",
      "missing",
      "7-12",
    ],
    [
      "statistics",
      "Move the weighted mean",
      "Move the loads until their weighted mean reaches the flag.",
      "mean",
      "hs",
    ],
    [
      "geometry_lab",
      "Centroid of point masses",
      "Place the center of mass at the violet flag.",
      "mean",
      "hs",
    ],
    [
      "linear_algebra",
      "Two support measurements",
      "Fit both support readings using the two movable weights.",
      "reaction",
      "ug",
    ],
  ];
  for (const [id, name, prompt, mode, tier] of chapters) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, solution, feedback, shuffle }, round) => {
        const mass = [1, mode === "balance" ? 2 : 2 + (round % 2)];
        const layouts = [];
        for (let a = 1; a <= 7; a++)
          for (let b = 1; b <= 7; b++) if (a !== b) layouts.push([a, b]);
        const moment = (p) => p[0] + mass[1] * p[1],
          total = mass[0] + mass[1];
        const witness = shuffle(
          layouts.filter((p) => mode !== "balance" || moment(p) === 4 * total),
        )[0];
        const target = moment(witness);
        const positions = shuffle(
          layouts.filter(
            (p) =>
              moment(p) !== target &&
              (mode !== "missing" || p[0] === witness[0]),
          ),
        )[0];
        let active = 1;
        const g = svg("Bridge with two weights and eight equal spaces");
        g.setAttribute("viewBox", "0 0 480 220");
        g.classList.add("beam-lab");
        const x = (i) => 40 + 50 * i;
        shape(g, "path", {
          d: "M40 160h400",
          stroke: "#856342",
          "stroke-width": 13,
        });
        [0, 8].forEach((i) =>
          shape(g, "polygon", {
            points: x(i) - 14 + ",187 " + x(i) + ",163 " + (x(i) + 14) + ",187",
            fill: "#508987",
          }),
        );
        for (let i = 0; i <= 8; i++)
          shape(
            g,
            "text",
            { x: x(i), y: 207, "text-anchor": "middle", "font-size": 14 },
            i,
          );
        const marker = (i) =>
          shape(g, "line", {
            x1: x(i),
            x2: x(i),
            y1: 38,
            y2: 157,
            stroke: "#8554a5",
            "stroke-width": 3,
            "stroke-dasharray": "4 4",
          });
        if (mode === "balance" || mode === "mean") marker(target / total);
        const layer = shape(g, "g", {}),
          readout = E("output");
        function move(i) {
          positions[active] = Math.min(7, Math.max(1, i));
          paint();
        }
        function paint(silent) {
          layer.replaceChildren();
          const right = moment(positions) / 8,
            left = total - right;
          [
            [0, left],
            [8, right],
          ].forEach(([i, force]) => {
            const len = Math.max(12, Math.round(force * 7));
            shape(layer, "line", {
              x1: x(i),
              x2: x(i),
              y1: 192 + len,
              y2: 192,
              stroke: "#0284c7",
              "stroke-width": 3,
            });
            shape(layer, "polygon", {
              points: `${x(i)},186 ${x(i) - 5},195 ${x(i) + 5},195`,
              fill: "#0284c7",
            });
          });
          positions.forEach((p, i) => {
            const group = shape(layer, "g", {
              role: "button",
              tabindex: 0,
              "data-load": i,
              "aria-label": "Weight " + mass[i] + ", stud " + p,
            });
            const y = i ? 120 : 71;
            shape(group, "line", {
              x1: x(p),
              x2: x(p),
              y1: y + 15,
              y2: 156,
              stroke: "#916b45",
              "stroke-width": 3,
            });
            shape(group, "rect", {
              x: x(p) - 20,
              y: y - 17,
              width: 40,
              height: 34,
              rx: 8,
              fill: i ? "#97cfd6" : "#fac88e",
              stroke: i === active ? "#2b605d" : "#8d9a8d",
              "stroke-width": 3,
            });
            shape(
              group,
              "text",
              {
                x: x(p),
                y: y + 5,
                "text-anchor": "middle",
                style: "fill:#253d38",
              },
              mass[i] + (mode === "missing" && i === 0 ? " 🔒" : ""),
            );
            group.onkeydown = (e) => {
              if (mode === "missing" && i === 0) return;
              if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
              e.preventDefault();
              active = i;
              move(p + (e.key === "ArrowLeft" ? -1 : 1));
              layer.children[i + 4].focus();
            };
          });
          readout.textContent =
            "Left support " +
            left +
            " · Right support " +
            right +
            (mode === "mean"
              ? " · Mean position " +
                Number((moment(positions) / total).toFixed(2))
              : "");
          const ok = moment(positions) === target;
          if (!silent) {
            if (ok) LessonKit.B.sfx?.win();
            else LessonKit.B.sfx?.pop();
          }
          feedback.textContent = ok
            ? "★ Both measurements fit."
            : "Drag a weight along the beam, or tap a numbered place.";
        }
        LessonKit.drag(g, (gx, gy, e) => {
          if (e.type === "pointerdown") {
            const piece = e.target.closest("[data-load]");
            if (piece) {
              const i = Number(piece.dataset.load);
              if (mode === "missing" && i === 0) {
                active = 1;
                return;
              }
              active = i;
            }
          }
          move(Math.round((gx - 40) / 50));
        });
        stage.append(
          E("h2", { text: prompt }),
          E("p", {
            text:
              mode === "mean"
                ? "Flag at " + target + "/" + total
                : mode === "balance"
                  ? "Aim for " + total / 2 + " on each support."
                  : "Left goal " +
                    (total - target / 8) +
                    " · Right goal " +
                    target / 8,
          }),
          g,
          readout,
        );
        solution(
          "Place weight 1 at " +
            witness[0] +
            " and weight " +
            mass[1] +
            " at " +
            witness[1] +
            ".\nThe sum of weight × position is " +
            target +
            ". Divide by eight for the right support, or by total weight for the center of mass.",
        );
        paint(true);
      },
    });
  }
})();
