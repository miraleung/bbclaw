// Six towns keep every candidate network small enough to check exhaustively.
// An edge is a two-way link. Costs are lengths, and walks use active links.
(() => {
  const points = [
    [65, 75],
    [220, 45],
    [395, 65],
    [95, 220],
    [255, 210],
    [435, 215],
  ];
  const edges = [
    [0, 1],
    [1, 2],
    [0, 3],
    [1, 3],
    [1, 4],
    [2, 4],
    [2, 5],
    [3, 4],
    [4, 5],
  ];
  const towns = ["A", "B", "C", "D", "E", "F"];
  const label = (i) => edges[i].map((n) => towns[n]).join("–");
  const has = (mask, i) => Boolean(mask & (1 << i));
  function distances(mask, weights, start) {
    const d = Array(points.length).fill(Infinity),
      visited = new Set();
    d[start] = 0;
    while (visited.size < points.length) {
      let best = -1;
      for (let i = 0; i < d.length; i++)
        if (!visited.has(i) && (best < 0 || d[i] < d[best])) best = i;
      if (!Number.isFinite(d[best])) break;
      visited.add(best);
      edges.forEach(([a, b], i) => {
        if (!has(mask, i)) return;
        const next = a === best ? b : b === best ? a : -1;
        if (next >= 0) d[next] = Math.min(d[next], d[best] + weights[i]);
      });
    }
    return d;
  }
  function model(mask, weights) {
    const on = edges.map((_, i) => i).filter((i) => has(mask, i));
    const shortest = distances(mask, weights, 0),
      hops = distances(
        mask,
        edges.map(() => 1),
        0,
      );
    return {
      on,
      cost: on.reduce((sum, i) => sum + weights[i], 0),
      towns: hops.filter(Number.isFinite).length,
      hops: hops[5],
      distance: shortest[5],
      safe:
        Number.isFinite(shortest[5]) &&
        on.every((i) =>
          Number.isFinite(distances(mask ^ (1 << i), weights, 0)[5]),
        ),
    };
  }
  const chapters = [
    [
      "algorithms",
      "Shortest delivery",
      "Reach F using the least total road length.",
      "distance",
      "Dijkstra's algorithm repeatedly settles the nearest unreached town. Positive lengths make its distance final.",
      "hs",
    ],
    [
      "algorithms",
      "Minimum spanning tree",
      "Connect all six towns at the lowest total cost.",
      "tree",
      "A cheapest spanning tree connects every town with five links. An extra link makes a cycle and costs more.",
      "hs",
    ],
    [
      "internet",
      "Hop count",
      "Carry the packet from A to F in the fewest hops.",
      "hops",
      "Breadth-first search visits towns in rings. Each new ring is one more hop from A.",
      "7-12",
    ],
    [
      "internet",
      "Failover routes",
      "Keep A connected to F even if any one road closes.",
      "safe",
      "Two edge-disjoint paths tolerate a single link failure. A bridge shared by both routes would break delivery.",
      "hs",
    ],
    [
      "distributed",
      "Replica reachability",
      "Connect exactly four towns to the copy in A.",
      "four",
      "Only replicas in the same connected component can exchange updates until a link is restored.",
      "7-12",
    ],
    [
      "distributed",
      "Fault-tolerant wiring",
      "Survive one broken link for the least total cost.",
      "cheapSafe",
      "Test every single-link failure before comparing costs. A cheaper network can be less resilient.",
      "ug",
    ],
    [
      "civil",
      "Connect the villages",
      "Build five roads so everyone can reach the park in A.",
      "span",
      "A connected network on six sites needs at least five links. This is a model of connectivity.",
      "7-12",
    ],
    [
      "systems",
      "One loop in a network",
      "Build one connected network with just one loop.",
      "cycle",
      "For a connected undirected graph, links minus sites plus one counts independent cycles.",
      "hs",
    ],
    [
      "backend",
      "Budgeted delivery",
      "Build a cheapest route from A to F without paying for unused links.",
      "distance",
      "End-to-end latency is the sum of the chosen hops in this simplified sequential model.",
      "hs",
    ],
    [
      "geometry_lab",
      "Euler walk",
      "Connect all 6 towns so every town has an even number of roads (return home tracing every road once).",
      "tour",
      "A connected graph admits a closed Euler tour when every vertex has even degree.",
      "hs",
    ],
    [
      "electricity",
      "Conducting paths",
      "Close a path from the source at A to the lamp at F.",
      "conduct",
      "In this ideal switch model, any continuous path connects the two terminals.",
      "3-6",
    ],
  ];
  for (const [subject, name, prompt, kind, idea, tier] of chapters) {
    (Experiments[subject] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }) => {
        const weights = edges.map(() => 1 + Math.floor(Math.random() * 5));
        const showWeights = ["distance", "tree", "cheapSafe"].includes(kind);
        const needF = ["distance", "hops", "safe", "cheapSafe", "conduct"].includes(kind);
        const all = (1 << edges.length) - 1;
        const allModels = Array.from({ length: all + 1 }, (_, m) =>
          model(m, weights),
        );
        const min = (fn, prop) =>
          Math.min(...allModels.filter(fn).map((m) => m[prop]));
        const bestTree = min((m) => m.towns === 6, "cost"),
          bestSafe = min((m) => m.safe, "cost");
        function won(m) {
          switch (kind) {
            case "tree":
              return m.towns === 6 && m.cost === bestTree;
            case "hops":
              return m.hops === allModels[all].hops && m.on.length === m.hops;
            case "safe":
              return m.safe;
            case "cheapSafe":
              return m.safe && m.cost === bestSafe;
            case "four":
              return m.towns === 4;
            case "span":
              return m.towns === 6 && m.on.length === 5;
            case "cycle":
              return m.towns === 6 && m.on.length === 6;
            case "tour":
              return (
                m.towns === 6 &&
                towns.every(
                  (_, v) =>
                    m.on.filter((i) => edges[i].includes(v)).length % 2 === 0,
                )
              );
            case "conduct":
              return Number.isFinite(m.distance);
            default:
              return (
                m.cost === allModels[all].distance && m.distance === m.cost
              );
          }
        }
        const witness = allModels
          .filter(won)
          .sort((a, b) => a.on.length - b.on.length || a.cost - b.cost)[0];
        let mask = 0;
        const drawing = LessonKit.svg(
          "Six towns. Tap a road to build or remove it.",
        );
        drawing.classList.add("road-map");
        drawing.setAttribute("viewBox", "0 0 500 275");
        drawing.setAttribute("role", "group");
        const roadNodes = edges.map(([a, b], i) => {
          const [x1, y1] = points[a],
            [x2, y2] = points[b],
            x = (x1 + x2) / 2,
            y = (y1 + y2) / 2;
          const group = LessonKit.shape(drawing, "g", {
            role: "button",
            tabindex: "0",
            "aria-label": "Road " + label(i) + (showWeights ? ", length " + weights[i] : ""),
          });
          LessonKit.shape(group, "line", {
            x1,
            x2,
            y1,
            y2,
            stroke: "transparent",
            "stroke-width": 28,
          });
          const path = LessonKit.shape(group, "line", {
            x1,
            x2,
            y1,
            y2,
            "stroke-width": 6,
            "stroke-linecap": "round",
          });
          if (showWeights) {
            LessonKit.shape(group, "circle", {
              cx: x,
              cy: y,
              r: 13,
              fill: "#fff6d4",
            });
            LessonKit.shape(
              group,
              "text",
              {
                x,
                y: y + 5,
                "text-anchor": "middle",
                "font-size": 15,
                style: "fill:#374739",
              },
              weights[i],
            );
          }
          group.onclick = () => {
            mask ^= 1 << i;
            paint();
          };
          group.onkeydown = (e) => {
            if (["Enter", " "].includes(e.key)) {
              e.preventDefault();
              group.onclick();
            }
          };
          return { group, path };
        });
        const dots = points.map(([x, y], i) => {
          const circle = LessonKit.shape(drawing, "circle", {
            cx: x,
            cy: y,
            r: 20,
            stroke: (i === 0 || (needF && i === 5)) ? "#b45309" : "#345c55",
            "stroke-width": (i === 0 || (needF && i === 5)) ? 3.5 : 2,
          });
          LessonKit.shape(
            drawing,
            "text",
            {
              x,
              y: y + 7,
              "font-size": 20,
              "text-anchor": "middle",
              style: "fill:#234037",
            },
            towns[i],
          );
          if (i === 0 || (needF && i === 5)) {
            LessonKit.shape(
              drawing,
              "text",
              {
                x,
                y: y - 24,
                "font-size": 11.5,
                "font-weight": "bold",
                "text-anchor": "middle",
                style: "fill:#92400e",
              },
              i === 0
                ? kind === "conduct" ? "🔋 Start" : "Start"
                : kind === "conduct" ? "💡 Goal" : "Goal",
            );
          }
          const degText = kind === "tour"
            ? LessonKit.shape(drawing, "text", {
                x: x + 22,
                y: y - 10,
                "font-size": 11.5,
                "font-weight": "bold",
                style: "fill:#1e293b",
              }, "0")
            : null;
          return { circle, degText };
        });
        const output = E("output", { class: "lab-output" });
        function diagnose(m) {
          if (kind === "tree" && m.towns === 6 && m.cost > bestTree)
            return `All 6 towns connected (cost ${m.cost}) — cheapest tree is ${bestTree}!`;
          if (kind === "distance" && Number.isFinite(m.distance)) {
            if (m.distance > allModels[all].distance)
              return `Route reaches F (cost ${m.distance}), but shortest path is ${allModels[all].distance}.`;
            if (m.cost > m.distance)
              return `Shortest path found (${m.distance}), now remove unused extra roads!`;
          }
          if (kind === "hops" && Number.isFinite(m.hops) && m.on.length > m.hops)
            return `F reached in ${m.hops} hops — trim extra roads so only ${m.hops} remain.`;
          if ((kind === "safe" || kind === "cheapSafe") && Number.isFinite(m.distance) && !m.safe) {
            const bridge = m.on.find((i) => !Number.isFinite(distances(mask ^ (1 << i), weights, 0)[5]));
            return bridge !== undefined
              ? `Bridge ${label(bridge)} is a single point of failure — add a backup loop!`
              : "Add a second independent path from A to F.";
          }
          if (kind === "cheapSafe" && m.safe && m.cost > bestSafe)
            return `Failover works (cost ${m.cost}) — cheapest resilient network costs ${bestSafe}!`;
          if (kind === "tour" && m.on.length > 0) {
            const odd = towns.filter((_, v) => m.on.filter((i) => edges[i].includes(v)).length % 2 !== 0);
            if (odd.length) return `Towns ${odd.join(", ")} have odd road counts — every visited town needs an even count!`;
            if (m.towns < 6) return `Even loop built, now connect all 6 towns (${m.towns}/6)!`;
          }
          return "Tap a dotted road to connect it. Tap it again to take it out.";
        }
        function paint(silent) {
          const m = allModels[mask],
            reachable = distances(mask, weights, 0);
          const ok = won(m);
          roadNodes.forEach(({ group, path }, i) => {
            const active = has(mask, i);
            group.setAttribute("aria-pressed", String(active));
            path.setAttribute("stroke", active ? "#317e85" : "#9ca9a4");
            path.setAttribute("stroke-dasharray", active ? "none" : "4 7");
          });
          dots.forEach(({ circle, degText }, i) => {
            circle.setAttribute(
              "fill",
              Number.isFinite(reachable[i]) ? "#b7e0b4" : "#ecebe2",
            );
            if (degText) {
              const deg = m.on.filter((e) => edges[e].includes(i)).length;
              degText.textContent = "d:" + deg;
              degText.style.fill = deg && deg % 2 === 0 ? "#15803d" : "#b91c1c";
            }
          });
          output.textContent =
            m.towns +
            " towns reached · " +
            m.on.length +
            " roads" +
            (showWeights ? " · cost " + m.cost : "");
          if (!silent) {
            if (ok) B.sfx?.win();
            else B.sfx?.pop();
          }
          feedback.textContent = ok
            ? "★ " + idea
            : diagnose(m);
        }
        stage.append(E("h2", { text: prompt }), drawing, output);
        solution(
          witness.on.map(label).join(", ") +
            "\n" +
            witness.on.length +
            " roads" +
            (showWeights ? " · cost " + witness.cost : "") +
            "\n" +
            idea,
        );
        paint(true);
      },
    });
  }
})();
