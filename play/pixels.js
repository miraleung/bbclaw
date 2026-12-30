// All boards have a dark border outside their four by four field. Evaluate
// the entire new frame from the old one before showing any updated cells.
(() => {
  const size = 4;
  const cells = Array.from({ length: size * size }, (_, i) => i);
  const sample = (bits, x, y) =>
    x >= 0 && y >= 0 && x < size && y < size ? (bits >> (y * size + x)) & 1 : 0;
  const name = (i) =>
    String.fromCharCode(65 + (i % size)) + (1 + Math.floor(i / size));
  function frame(input, rule, extra) {
    return cells.reduce((mask, i) => {
      const x = i % size,
        y = Math.floor(i / size);
      const get = (dx = 0, dy = 0) => sample(input, x + dx, y + dy);
      const other = sample(extra, x, y);
      return mask | ((rule(get, other, x, y) ? 1 : 0) << i);
    }, 0);
  }
  const cross = (g) => g() + g(-1, 0) + g(1, 0) + g(0, -1) + g(0, 1);
  const square = (g) =>
    [-1, 0, 1].reduce((sum, y) => sum + g(-1, y) + g(0, y) + g(1, y), 0);
  const lessons = [
    [
      "vision",
      "Grow a silhouette",
      "Grow the picture",
      "Each lit pixel also lights its four neighbors.",
      (g) => cross(g) > 0,
      "Cross-shaped dilation expands the foreground by one grid step.",
      false,
      "7-12",
    ],
    [
      "vision",
      "Shrink a silhouette",
      "Keep the inside",
      "A pixel survives only when its four neighbors and its center are lit.",
      (g) => cross(g) === 5,
      "Erosion removes boundary pixels. Here the border outside the frame is dark.",
      false,
      "7-12",
    ],
    [
      "vision",
      "Outline detector",
      "Trace the rim",
      "Keep a lit pixel if one of its four neighbors is dark.",
      (g) => g() && cross(g) < 5,
      "Subtract an erosion from the original foreground to extract its inner boundary.",
      false,
      "hs",
    ],
    [
      "vision",
      "Remove speckles",
      "Vote with neighbors",
      "Light a pixel when at least five of the nine nearby positions are lit.",
      (g) => square(g) >= 5,
      "A binary median filter rejects isolated bright specks and fills small dark holes.",
      false,
      "hs",
    ],
    [
      "graphics",
      "Shift a sprite",
      "Move one square right",
      "Each output square copies the square just to its left.",
      (g) => g(-1, 0),
      "Sampling the source at the inverse-transformed position avoids holes in a translated sprite.",
      false,
      "3-6",
    ],
    [
      "graphics",
      "Clip the picture",
      "Show the center window",
      "Keep only lit tiles in the middle four squares.",
      (g, o, x, y) => g() && x >= 1 && x <= 2 && y >= 1 && y <= 2,
      "Clipping limits drawing to a chosen region.",
      false,
      "3-6",
    ],
    [
      "graphics",
      "Stencil paint",
      "Paint through a stencil",
      "The yellow dots mark open holes. Color passes only through these holes.",
      (g, o) => g() && o,
      "A stencil test can mask which fragments reach a framebuffer.",
      true,
      "7-12",
    ],
    [
      "cad",
      "Carve a pocket",
      "Remove the cutter",
      "The yellow dots are the cutter. Any material there gets removed.",
      (g, o) => g() && !o,
      "On a slice through a solid, Boolean difference retains material outside the cutting tool.",
      true,
      "3-6",
    ],
    [
      "cad",
      "Join two parts",
      "Join two pieces",
      "Add your clay to the yellow base. Either piece can fill a square.",
      (g, o) => g() || o,
      "A union contains points that belong to either solid. Stacking slices gives a voxel model.",
      true,
      "3-6",
    ],
    [
      "cad",
      "Intersect parts",
      "Find the shared material",
      "Keep material only where your part and the yellow part overlap.",
      (g, o) => g() && o,
      "A solid intersection contains the points common to both inputs.",
      true,
      "7-12",
    ],
    [
      "boolean",
      "XOR mosaic",
      "Cancel pairs of lights",
      "At each yellow dot your switch is reversed. Elsewhere it works normally.",
      (g, o) => g() !== o,
      "XOR is addition modulo two. Applying the same mask twice restores the original picture.",
      true,
      "7-12",
    ],
    [
      "boolean",
      "Complement",
      "Fill the gaps",
      "Each light becomes dark, and each dark square lights up.",
      (g) => !g(),
      "Complement reverses membership in this finite set of grid cells.",
      false,
      "3-6",
    ],
    [
      "computation",
      "Life for one tick",
      "Run the garden for one tick",
      "Three neighbors wake a cell. A live cell with two neighbors also stays awake.",
      (g) => {
        const nearby = square(g) - g();
        return nearby === 3 || (g() && nearby === 2);
      },
      "A cellular automaton applies one local rule simultaneously to every cell.",
      false,
      "7-12",
    ],
    [
      "computation",
      "Parity automaton",
      "Cross the signals",
      "A cell lights when exactly one of its left and right neighbors is lit.",
      (g) => g(-1, 0) !== g(1, 0),
      "This is elementary cellular automaton rule 90, applied independently to each row.",
      false,
      "hs",
    ],
    [
      "biology",
      "Seed dispersal",
      "Grow in the garden",
      "A plant keeps its square and drops seeds one square downwind to the right.",
      (g) => g() || g(-1, 0),
      "This simplified dispersal model separates the direction of spread from the number of starting plants.",
      false,
      "3-6",
    ],
    [
      "civil",
      "Rain catchment map",
      "Collect water at drains",
      "A marked drain gets water if its own square or the square uphill receives rain.",
      (g, o) => o && (g() || g(0, -1)),
      "This one-step grid model routes runoff downhill. Catchment boundaries depend on the chosen flow directions.",
      true,
      "7-12",
    ],
    [
      "computers",
      "Bit mask",
      "Keep the flagged bits",
      "Only bits at the yellow marks can pass through the mask.",
      (g, o) => g() && o,
      "Bitwise AND can select several independent flags in one operation.",
      true,
      "7-12",
    ],
    [
      "linux",
      "File mode mask",
      "Make a permission mask",
      "Yellow marks are permission bits that the mask clears.",
      (g, o) => g() && !o,
      "New mode bits equal the requested bits AND the complement of the umask.",
      true,
      "hs",
    ],
    [
      "terminals",
      "Card comparison",
      "Find changed holes",
      "Light the squares where your card and the marked card disagree.",
      (g, o) => g() !== o,
      "A comparison mask marks differences position by position.",
      true,
      "7-12",
    ],
    [
      "web",
      "Paint layers",
      "Stack two picture layers",
      "Your lit tiles and the yellow tiles both paint the same color.",
      (g, o) => g() || o,
      "For opaque shapes of the same color the visible coverage is their union.",
      true,
      "3-6",
    ],
    [
      "geometry_lab",
      "Line symmetry",
      "Make an upright mirror pair",
      "Light a location when it or its reflected partner is lit.",
      (g, o, x) => g() || g(size - 1 - 2 * x, 0),
      "Reflection across the vertical midline pairs columns A with D and B with C.",
      false,
      "3-6",
    ],
  ];
  for (const [
    subject,
    nameOfChapter,
    title,
    ruleText,
    rule,
    idea,
    hasMask,
    tier,
  ] of lessons) {
    (Experiments[subject] ||= []).push({
      name: nameOfChapter,
      tier,
      play: ({ B, E, stage, solution, feedback, shuffle }, round) => {
        let start, goal, input, witness, extra;
        // Try structured patterns first, then varied puzzles.
        let found = false;
        function tryFlips(bits, mask, flips) {
          const next = flips.reduce((m, i) => m ^ (1 << i), bits);
          const output = frame(next, rule, mask);
          if (output === frame(bits, rule, mask)) return false;
          start = bits;
          extra = mask;
          goal = output;
          witness = flips;
          return true;
        }
        const structured = [0x0660, 0x0f00, 0x33cc, 0x55aa, 0x0e42, 0x6060, 0x1111];
        if (round % 2 === 0) {
          found = tryFlips(
            structured[round % structured.length],
            hasMask ? 0x55aa : 0,
            shuffle(cells).slice(0, 1 + (round % 2)),
          );
        }
        for (let attempt = 0; attempt < 32 && !found; attempt++) {
          found = tryFlips(
            Math.floor(Math.random() * 65536),
            hasMask ? 1 + Math.floor(Math.random() * 65534) : 0,
            shuffle(cells).slice(0, 1 + (round % 3)),
          );
        }
        if (!found) {
          for (const bits of [0, 65535, 0x55aa, 0x33cc, 0x0660]) {
            found = cells.some((i) =>
              tryFlips(bits, hasMask ? 0x55aa : 0, [i]),
            );
            if (found) break;
          }
        }
        if (!found) throw Error("No attainable picture for " + nameOfChapter);
        input = start;
        const board = E("div", { class: "pixel-board" }),
          preview = E("div", {
            class: "pixel-board mini",
            "aria-label": "Your output",
          }),
          target = E("div", {
            class: "pixel-board mini",
            "aria-label": "Target output",
          });
        const controls = cells.map((i) =>
          E("button", {
            "aria-label": "Tile " + name(i),
            onclick: () => {
              input ^= 1 << i;
              paint();
            },
          }),
        );
        controls.forEach((node, i) => {
          if (extra & (1 << i)) {
            node.classList.add("mask-bit");
            node.style.boxShadow = "inset 0 0 0 2.5px #f59e0b";
          }
        });
        board.append(...controls);
        const lights = cells.map(() => E("i"));
        preview.append(...lights);
        target.append(
          ...cells.map((i) => E("i", { class: goal & (1 << i) ? "lit" : "" })),
        );
        const diffNote = E("small", { style: "font-weight:700" });
        const figure = (label, panel) =>
          E("figure", {}, [E("figcaption", { text: label }), panel]);
        stage.append(
          E("h2", { text: title }),
          E("p", {
            text: ruleText + (hasMask ? " (Gold-bordered cells = mask)" : ""),
          }),
          E("div", { class: "pixel-lab" }, [
            figure("Tap a square", board),
            figure("You made", preview),
            figure("Make this", target),
          ]),
          E("div", { class: "controls center" }, [
            diffNote,
            E("button", {
              text: "Try from the start",
              onclick: () => {
                input = start;
                paint();
              },
            }),
          ]),
        );
        function paint(silent) {
          const result = frame(input, rule, extra);
          let diffs = 0;
          cells.forEach((i) => {
            controls[i].setAttribute(
              "aria-pressed",
              String(!!(input & (1 << i))),
            );
            controls[i].textContent = name(i);
            const lit = Boolean(result & (1 << i));
            const want = Boolean(goal & (1 << i));
            lights[i].className = lit ? "lit" : "";
            if (lit !== want) {
              diffs++;
              lights[i].style.outline = "2px solid #ef4444";
            } else {
              lights[i].style.outline = "";
            }
          });
          diffNote.textContent = diffs ? `${diffs} pixel${diffs === 1 ? "" : "s"} differ` : "0 pixels differ ✓";
          const won = result === goal;
          if (!silent) {
            if (won) B.sfx?.win();
            else B.sfx?.pop();
          }
          feedback.textContent = won
            ? "★ Both pictures match!"
            : "Change the first picture until the other two match.";
        }
        solution(
          "From the start, flip " + witness.map(name).join(", ") + ".\n" + idea,
        );
        paint(true);
      },
    });
  }
})();
