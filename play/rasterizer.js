(() => {
  const { svg, shape } = LessonKit;
  const rgb = (channels) =>
    "rgb(" + channels.map((value) => Math.round(value)).join(",") + ")";
  const mix = (front, back, alpha) =>
    front.map((v, i) => alpha * v + (1 - alpha) * back[i]);
  function weights([x, y], [[ax, ay], [bx, by], [cx, cy]]) {
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    const a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
    const b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
    return [a, b, 1 - a - b];
  }
  const colours = [
    [237, 107, 105],
    [68, 149, 219],
    [245, 191, 86],
  ];
  const triangles = [
    [
      [35, 229],
      [386, 226],
      [160, 23],
    ],
    [
      [32, 43],
      [388, 216],
      [50, 245],
    ],
    [
      [61, 230],
      [390, 135],
      [125, 24],
    ],
  ];
  const rasterLessons = [
    ["graphics", "Sample the inside of a triangle", "mix", "7-12"],
    ["graphics", "Interpolate colour from three corners", "centre", "ug"],
    ["graphics", "Follow a texture into the distance", "perspective", "ug"],
    ["graphics", "Why perspective correction bends the weights", "difference", "ms"],
    ["vision", "Find a partially covered pixel", "coverage", "hs"],
  ];
  for (const [id, name, kind, tier] of rasterLessons) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, feedback, solution }, round) => {
        const points = triangles[round % triangles.length];
        const depth = [1, 3, 5];
        const texture = [0, 1, 0.45];
        const perspective = kind === "perspective" || kind === "difference";
        const grid = Array.from({ length: 48 }, (_, i) => [
          51 + (i % 8) * 46,
          34 + Math.floor(i / 8) * 39,
        ]);
        const pixels = grid.map(([x, y], i) => {
          const w = weights([x, y], points),
            inside = w.every((n) => n >= 0);
          // Pixel coverage samples four fixed subpixel positions in this model.
          const sub = [
            [-12, -10],
            [12, -10],
            [-12, 10],
            [12, 10],
          ].map(([dx, dy]) =>
            weights([x + dx, y + dy], points).every((n) => n >= 0),
          );
          const adjusted = w.map((v, j) => v / depth[j]);
          const total = adjusted.reduce((sum, n) => sum + n, 0);
          const affine = w.reduce((sum, v, j) => sum + v * texture[j], 0);
          const correct =
            adjusted.reduce((sum, v, j) => sum + v * texture[j], 0) / total;
          const color = colours[0].map((_, channel) =>
            w.reduce((sum, v, j) => sum + v * colours[j][channel], 0),
          );
          return {
            i,
            x,
            y,
            w,
            inside,
            coverage: sub.filter(Boolean).length,
            affine,
            correct,
            color,
            label: "ABCDEFGH"[i % 8] + (1 + Math.floor(i / 8)),
          };
        });
        const usable = pixels.filter((p) => p.inside);
        const score = (p) =>
          kind === "centre"
            ? Math.max(...p.w) - Math.min(...p.w)
            : kind === "difference"
              ? -Math.abs(p.affine - p.correct)
              : kind === "perspective"
                ? Math.abs(p.correct - 0.5)
                : Math.abs(p.coverage - 2);
        const candidates =
          kind === "coverage"
            ? pixels.filter((p) => p.coverage > 0 && p.coverage < 4)
            : usable;
        const target =
          kind === "mix"
            ? usable.find((p) => p.w.every((x) => x > 0.13))
            : candidates.slice().sort((a, b) => score(a) - score(b))[0];
        const prompt = {
          mix: "Find the pixel with this mixed color.",
          centre: "Find the pixel with the most even mix.",
          perspective: "Find the pixel closest to the middle stripe.",
          difference: "Where does ignoring depth change the stripe most?",
          coverage:
            "Find a pixel with exactly two of its four sample spots inside.",
        }[kind];
        const graph = svg("Tap the pixel grid");
        graph.classList.add("raster-board");
        graph.setAttribute("viewBox", "0 0 438 264");
        const shapeLayer = shape(graph, "g", { "aria-hidden": "true" });
        const cellLayer = shape(graph, "g", {});
        const demo = E("output", { class: "pixel-readout" });
        const swatch = E("span", {
          class: "raster-swatch",
          "aria-hidden": "true",
        });
        if (kind === "mix") swatch.style.background = rgb(target.color);
        shape(shapeLayer, "polygon", {
          points: points.map((p) => p.join(",")).join(" "),
          fill: "#d9e4d7",
          stroke: "#8ba298",
          "stroke-width": 3,
        });
        const cells = pixels.map((p) => {
          const node = shape(cellLayer, "g", {
            role: "button",
            tabindex: 0,
            "aria-label": "Pixel " + p.label,
          });
          const rect = shape(node, "rect", {
            x: p.x - 22,
            y: p.y - 18,
            width: 44,
            height: 36,
            rx: 4,
            fill: "transparent",
            stroke: "#93aca4",
            "stroke-width": 1,
          });
          shape(
            node,
            "text",
            {
              x: p.x,
              y: p.y + 5,
              "text-anchor": "middle",
              "font-size": 13,
              style: "fill:#2e453d;pointer-events:none",
            },
            p.label,
          );
          node.onclick = () => inspect(p);
          node.onkeydown = (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inspect(p);
            }
          };
          return rect;
        });
        points.forEach(([x, y], i) => {
          shape(graph, "circle", {
            cx: x,
            cy: y,
            r: 11,
            fill: rgb(colours[i]),
            stroke: "#243e37",
            "stroke-width": 1.5,
            style: "pointer-events:none",
          });
          if (perspective)
            shape(
              graph,
              "text",
              {
                x: x + 13,
                y: y - 6,
                "font-size": 13,
                style: "pointer-events:none",
              },
              "Depth " + depth[i],
            );
        });
        const subDots = shape(graph, "g", { style: "pointer-events:none" });
        if (kind === "coverage") {
          for (const p of pixels) {
            if (p.coverage > 0 && p.coverage < 4) {
              for (const [dx, dy] of [[-12, -10], [12, -10], [-12, 10], [12, 10]]) {
                const insideSub = weights([p.x + dx, p.y + dy], points).every((n) => n >= 0);
                shape(subDots, "circle", {
                  cx: p.x + dx * 0.7,
                  cy: p.y + dy * 0.7,
                  r: 2.3,
                  fill: insideSub ? "#15803d" : "none",
                  stroke: "#475569",
                  "stroke-width": 1,
                });
              }
            }
          }
        }
        let active = null;
        function inspect(pixel) {
          if (active) cells[active.i].removeAttribute("data-picked");
          active = pixel;
          cells[pixel.i].setAttribute("data-picked", "");
          if (pixel.inside && !perspective)
            cells[pixel.i].setAttribute("fill", rgb(pixel.color));
          else if (pixel.inside && perspective) {
            const stripeV = Math.round(240 - pixel.correct * 170);
            cells[pixel.i].setAttribute("fill", `rgb(${stripeV},${stripeV + 10},${Math.min(255, stripeV + 25)})`);
          }
          const fmt = (v) => v.toFixed(2);
          demo.textContent =
            kind === "coverage"
              ? pixel.label + " · " + pixel.coverage + " of 4 spots covered"
              : !pixel.inside
                ? pixel.label + " · outside"
                : perspective
                  ? pixel.label +
                    " · Screen blend " +
                    fmt(pixel.affine) +
                    " · Depth-correct stripe " +
                    fmt(pixel.correct)
                  : pixel.label +
                    " · Red " +
                    Math.round(pixel.w[0] * 100) +
                    "% · Blue " +
                    Math.round(pixel.w[1] * 100) +
                    "% · Gold " +
                    Math.round(pixel.w[2] * 100) +
                    "%";
          const win =
            kind === "coverage"
              ? pixel.coverage === 2
              : kind === "mix"
                ? pixel.i === target.i
                : pixel.inside && score(pixel) <= score(target) + 1e-9;
          if (win) LessonKit.B.sfx?.win();
          else LessonKit.B.sfx?.pop();
          feedback.textContent = win
            ? "★ You found it."
            : "Tap another pixel to compare.";
        }
        stage.append(
          E("h2", { text: prompt }),
          ...(kind === "mix" ? [swatch] : []),
          graph,
          demo,
        );
        feedback.textContent = "Tap a square to inspect its sample.";
        solution(
          "Try " +
            target.label +
            ".\n" +
            (kind === "coverage"
              ? "Different sample positions in one pixel can straddle the edge."
              : perspective
                ? "Divide the screen weights by the vertex depths, then normalize. That gives the perspective-correct texture position."
                : "The three barycentric weights add to one. Each corner contributes its color in proportion to its weight."),
        );
      },
    });
  }

  // All tiles cover the same test pixel, with either depth or alpha blending.
  const cards = [
    { label: "Coral", color: [239, 112, 103], z: 2, alpha: 0.62 },
    { label: "Blue", color: [71, 153, 221], z: 4, alpha: 0.58 },
    { label: "Gold", color: [245, 193, 73], z: 7, alpha: 0.48 },
  ];
  const layers = [
    ["graphics", "Test every draw order with a depth buffer", "depth", "hs"],
    ["graphics", "Mix translucent layers in order", "alpha", "ug"],
    ["graphics", "Why two transparent layers do not commute", "swap", "ug"],
    ["web", "Build a stacking order", "alpha", "7-12"],
    ["cad", "Inspect layered depth", "depth", "7-12"],
  ];
  for (const [id, name, kind, tier] of layers) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, feedback, solution, shuffle }, round) => {
        const zbuf = kind === "depth";
        const targetOrder =
          kind === "swap"
            ? round % 2
              ? [1, 0]
              : [0, 1]
            : [
                [0, 2, 1],
                [1, 0, 2],
                [2, 1, 0],
              ][round % 3];
        let order = zbuf ? [] : targetOrder.slice().reverse();
        let consumed = new Set();
        const pile = E("div", { class: "paint-stack" });
        const testPixel = E("div", { class: "paint-pixel" });
        const stages = E("div", { class: "paint-stages" });
        const show = E("output", { class: "pixel-readout" });
        const reset = E("button", {
          text: zbuf ? "↺ Clear pixel" : "↺ Start over",
          onclick: () => {
            order = zbuf ? [] : targetOrder.slice().reverse();
            consumed.clear();
            paint();
          },
        });
        const blank = [245, 240, 222];
        const composite = (layers) =>
          layers.reduce(
            (back, i) => mix(cards[i].color, back, cards[i].alpha),
            blank,
          );
        const renderDepth = (layers) => {
          let depth = Infinity,
            color = blank;
          for (const i of layers)
            if (cards[i].z < depth) {
              depth = cards[i].z;
              color = cards[i].color;
            }
          return { color, depth };
        };
        const goal = rgb(zbuf ? cards[0].color : composite(targetOrder));
        let depthLog = "";
        function move(i) {
          if (zbuf) {
            if (consumed.has(i)) return;
            const stored = renderDepth(order).depth;
            const cz = cards[i].z;
            depthLog = stored === Infinity
              ? `Drew ${cards[i].label} (z=${cz})`
              : cz < stored
                ? `Replaced (z=${cz} < stored ${stored})`
                : `Rejected (z=${cz} > stored ${stored})`;
            consumed.add(i);
            order.push(i);
          } else order = [...order.filter((j) => i !== j), i];
          paint();
        }
        const pieces = cards
          .slice(0, kind === "swap" ? 2 : cards.length)
          .map((card, i) =>
            E(
              "button",
              {
                style: "--paint:" + rgb(card.color),
                "aria-label": card.label,
                onclick: () => move(i),
              },
              [
                E("span", { class: "paint-card", text: card.label }),
                E("small", {
                  text: zbuf
                    ? "Depth " + card.z
                    : Math.round(card.alpha * 100) + "% opacity",
                }),
              ],
            ),
          );
        pile.append(...shuffle(pieces));
        function paint(silent) {
          const drawn = zbuf ? renderDepth(order) : { color: composite(order) };
          const actual = rgb(drawn.color),
            matched = zbuf ? consumed.size === 3 : actual === goal;
          pieces.forEach((piece, i) => {
            piece.disabled = zbuf && consumed.has(i);
            piece.setAttribute("aria-pressed", String(order.at(-1) === i));
          });
          testPixel.style.background = actual;
          stages.replaceChildren(
            ...order.map((i) =>
              E("span", {
                text: cards[i].label,
                style: "border-color:" + rgb(cards[i].color),
              }),
            ),
          );
          show.textContent = zbuf
            ? (depthLog ? depthLog + " · " : "") +
              "Nearest stored depth " +
              (drawn.depth === Infinity ? "—" : drawn.depth)
            : "Back → front";
          if (!silent) {
            if (matched) LessonKit.B.sfx?.win();
            else LessonKit.B.sfx?.pop();
          }
          feedback.textContent = matched
            ? zbuf
              ? "★ The closest surface survived, even if another layer was drawn last."
              : "★ The mixes match."
            : "Tap the picture cards to change the pixel.";
          solution(
            zbuf
              ? "Draw Gold, Coral, Blue. Coral at depth 2 stays visible. Any order gives the same nearest opaque surface."
              : "Tap " +
                  targetOrder.map((i) => cards[i].label).join(", ") +
                  ". Later cards go in front.\nEach channel is front × opacity + back × the remaining fraction.",
          );
        }
        const title = zbuf
          ? "Draw all three surfaces. Which one stays visible?"
          : "Stack the layers until the two pixels match.";
        stage.append(
          E("h2", { text: title }),
          pile,
          E("div", { class: "paint-pair" }, [
            E("div", {}, [E("small", { text: "Your pixel" }), testPixel]),
            E("div", {}, [
              E("small", { text: "Goal" }),
              E("div", { class: "paint-pixel", style: "background:" + goal }),
            ]),
          ]),
          stages,
          show,
          reset,
        );
        paint(true);
      },
    });
  }
})();
