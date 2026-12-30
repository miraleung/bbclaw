// Each row describes a real dependency. Jobs take one tick and two can run
// together. Live SVG dependency DAG + Gantt progress strip shows parallel beats.
(() => {
  const { shape } = LessonKit;
  const lessons = [
    [
      "computers",
      "Two execution lanes",
      "Compute (a+b) × (c+d), then store the result.",
      "➕ Left sum|➕ Right sum|✖️ Multiply:01|📦 Store:2",
      "Independent additions can run together. The product reads both results.",
      "ug",
    ],
    [
      "internet",
      "Load a page over two connections",
      "Fetch the page and its two pictures.",
      "📄 Get page|🔍 Parse page:0|🌷 Get flower:1|🐈 Get cat:1|🖼️ Show gallery:23",
      "Parsing discovers the picture addresses. Independent requests can overlap.",
      "hs",
    ],
    [
      "algorithms",
      "Merge four sorted piles",
      "Build one sorted pile from four tiny piles.",
      "🟧 Merge A+B|🟪 Merge C+D|🃏 Merge halves:01|🔍 Check order:2",
      "The last merge needs both sorted halves. Independent subproblems give parallel merge sort its shape.",
      "hs",
    ],
    [
      "distributed",
      "Join two replicas",
      "Publish a report that includes both updates.",
      "🦊 Fox edits|🦉 Owl edits|✉️ Send Fox:0|📨 Send Owl:1|📖 Join copies:23",
      "Concurrent edits need no order between them. The joined report causally follows both.",
      "ug",
    ],
    [
      "learning",
      "Keep the test set fresh",
      "Fit a model and evaluate it on unseen examples.",
      "🧺 Split data|🏋️ Train:0|🔒 Set test aside:0|🔍 Predict test:12|📊 Score:3",
      "The split precedes training. Test labels enter scoring after predictions have been made.",
      "hs",
    ],
    [
      "computation",
      "Evaluate a syntax tree",
      "Find the truth of (A AND B) OR (NOT C).",
      "🌿 Read A|🍀 Read B|🌱 Read C|🤝 AND:01|🔄 NOT:2|💡 OR:34",
      "An expression tree can be evaluated bottom up. Many legal evaluation orders give the same pure result.",
      "hs",
    ],
    [
      "vision",
      "Find a sloping edge",
      "Combine horizontal and vertical brightness changes.",
      "🖼️ Read image|↔️ Horizontal change:0|↕️ Vertical change:0|📐 Edge strength:12|🔍 Mark edges:3",
      "Two gradient components come from the same image. Their combined magnitude measures local contrast.",
      "hs",
    ],
    [
      "graphics",
      "Draw a shaded triangle",
      "Give each visible sample its color.",
      "📐 Project points|🎨 Prepare colors|🔺 Cover samples:0|🌈 Blend colors:12|🖼️ Paint:3",
      "Rasterization finds covered samples. Interpolation uses positions and vertex attributes.",
      "hs",
    ],
    [
      "cad",
      "Rebuild a solid",
      "Make a plate with a round hole.",
      "▭ Sketch plate|⭕ Sketch cutter|🧱 Extrude plate:0|🥫 Extrude cutter:1|🕳️ Subtract:23",
      "A feature depends on its inputs. Subtracting the cutter uses both completed solids.",
      "7-12",
    ],
    [
      "systems",
      "Wake a waiting task",
      "Run a reader while another job does arithmetic.",
      "📥 Request read|🧮 Compute|💾 Disk replies:0|⏰ Wake reader:2|📖 Use bytes:3",
      "A blocked reader cannot use pending bytes. Another runnable task can use a processor.",
      "hs",
    ],
    [
      "civil",
      "Compare beam designs",
      "Give two model beams the same test load.",
      "🌉 Build A|🌁 Build B|⚖️ Load A:0|⚖️ Load B:1|📏 Compare sag:23",
      "Equal spans and equal loads let deflection measurements answer a fair comparison.",
      "7-12",
    ],
    [
      "electricity",
      "Combine two branches",
      "Find the total current in a parallel circuit.",
      "🔋 Read voltage|🟠 Read R1|🔵 Read R2|🧮 Find I1:01|🧮 Find I2:02|➕ Add currents:34",
      "Both resistors see the supply voltage. Branch currents add at the junction.",
      "hs",
    ],
    [
      "web",
      "Lay out a page",
      "Turn markup and style into a picture.",
      "📄 Read markup|🎨 Read style|🌳 Build tree:0|🖌️ Match styles:12|📐 Layout:3|🖼️ Paint:4",
      "Layout needs the styled elements. Painting uses the sizes and positions supplied by layout.",
      "7-12",
    ],
    [
      "backend",
      "Join service replies",
      "Prepare one page from two separate services.",
      "📨 Request page|📚 Fetch books:0|🧸 Fetch toys:0|🧺 Join results:12|📤 Send page:3",
      "Fan-out starts independent requests. Fan-in waits for every result the response promises.",
      "hs",
    ],
    [
      "linux",
      "Build changed files",
      "Compile two source files and link one program.",
      "📄 Read file A|📃 Read file B|⚙️ Compile A:0|⚙️ Compile B:1|🔗 Link:23",
      "A build dependency graph permits parallel compilation. Linking consumes both object files.",
      "hs",
    ],
    [
      "terminals",
      "Process two card batches",
      "Bring both piles into one printed report.",
      "🗃️ Read pile A|🗂️ Read pile B|🔢 Count A:0|🔢 Count B:1|➕ Add:23|🖨️ Print:4",
      "Each batch can be counted independently. The combined total depends on both partial counts.",
      "7-12",
    ],
    [
      "geometry_lab",
      "Construct a perpendicular bisector",
      "Find a line equally far from two points.",
      "🔴 Mark A|🔵 Mark B|⭕ Equal arc at A:01|⭕ Equal arc at B:01|✏️ Join crossings:23",
      "Use the same radius, greater than half the distance AB. Both circle intersections are equally distant from A and B.",
      "hs",
    ],
    [
      "writing",
      "Test a comparative claim",
      "Write a paragraph comparing two accounts.",
      "📘 Read A|📙 Read B|🔎 Evidence A:0|🔍 Evidence B:1|⚖️ Compare:23|✏️ Qualify claim:4",
      "A comparison needs evidence from each account. Differences in the evidence limit the conclusion.",
      "7-12",
    ],
    [
      "music_theory",
      "Find a chord inversion",
      "Name a triad and its inversion from written pitches.",
      "🎼 Read pitches|🧱 Stack thirds:0|⬇️ Find bass:0|🌱 Identify root:1|🎹 Name inversion:23",
      "Stacking thirds identifies the root. The bass determines which chord member is lowest.",
      "hs",
    ],
    [
      "biology",
      "Compare seedling growth",
      "Compare the growth of two seedlings over one week.",
      "🌱 Start A|🌱 Start B|📏 Measure A:0|📏 Measure B:1|📊 Compare gains:23",
      "Record both starting heights. Comparing changes over the same interval controls for initial size.",
      "3-6",
    ],
    [
      "medicine",
      "Read a toy screening study",
      "Compare the toy detector to the reference labels.",
      "🧸 Gather toys|🔔 Run detector:0|🏷️ Read labels:0|🟢 Count hits:12|🟠 Count misses:12|📊 Find sensitivity:34",
      "Sensitivity is hits divided by hits plus misses. You need a reference label to count either.",
      "hs",
    ],
    [
      "law",
      "Apply a fictional park rule",
      "Decide a case using the rule and the record.",
      "📜 Read rule|👀 Read facts|🔎 Find condition:0|📝 Find observation:1|⚖️ Apply condition:23",
      "Give a reason connecting a relevant observation to the condition in the rule.",
      "7-12",
    ],
    [
      "physical",
      "Compare two speeds",
      "Compare average speeds over measured trips.",
      "📏 Distance A|⏱️ Time A|📐 Distance B|⌛ Time B|🚗 Speed A:01|🚙 Speed B:23|⚖️ Compare:45",
      "Divide each distance by its own elapsed time before comparing speeds.",
      "7-12",
    ],
    [
      "boolean",
      "Build a half adder",
      "Find the sum bit and carry bit for two inputs.",
      "🔴 Input A|🔵 Input B|💡 XOR sum:01|🟡 AND carry:01|🔢 Read result:23",
      "XOR gives the low bit. AND carries one into the next place when both inputs are one.",
      "7-12",
    ],
  ];

  const shortName = (lbl) => lbl.replace(/^[^\s]+\s+/, "");

  for (const [subject, name, goal, recipe, idea, tier] of lessons) {
    const jobs = recipe.split("|").map((token) => {
      const [label, deps = ""] = token.split(":");
      return { label, deps: [...deps].map(Number) };
    });
    const end = (1 << jobs.length) - 1;
    const ready = (mask, i) =>
      !(mask & (1 << i)) && jobs[i].deps.every((d) => mask & (1 << d));
    const cache = new Map([[end, []]]);
    function best(mask) {
      if (cache.has(mask)) return cache.get(mask);
      let shortest;
      const options = jobs.map((_, i) => i).filter((i) => ready(mask, i));
      for (const i of options) {
        for (const j of [i, ...options.filter((n) => n > i)]) {
          const batch = i === j ? [i] : [i, j];
          const trial = [batch, ...best(mask | (1 << i) | (1 << j))];
          if (!shortest || trial.length < shortest.length) shortest = trial;
        }
      }
      cache.set(mask, shortest);
      return shortest;
    }

    (Experiments[subject] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback, shuffle }) => {
        let mask = 0,
          ticks = 0,
          selected = [];
        const logBatches = [];
        const fastest = best(0).length;
        const order = shuffle(jobs.map((_, i) => i));

        const dagSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        dagSvg.setAttribute("viewBox", "0 0 600 95");
        dagSvg.setAttribute("role", "img");
        dagSvg.setAttribute("aria-label", "Dependency graph and parallel schedule");
        dagSvg.style.width = "100%";
        dagSvg.style.height = "min(13dvh, 88px)";

        const tiles = E("div", { class: "job-tiles" });
        const bench = E("div", {
          class: "job-bench",
          tabindex: 0,
          role: "button",
          "aria-label": "Run selected jobs",
        });

        function paintDag() {
          dagSvg.replaceChildren();
          const n = jobs.length;
          const coords = jobs.map((_, i) => [45 + (i * 270) / Math.max(1, n - 1), i % 2 ? 68 : 26]);
          jobs.forEach((job, i) => {
            job.deps.forEach((d) => {
              const doneDep = !!(mask & (1 << d));
              shape(dagSvg, "line", {
                x1: coords[d][0],
                y1: coords[d][1],
                x2: coords[i][0],
                y2: coords[i][1],
                stroke: doneDep ? "#15803d" : "#cbd5e1",
                "stroke-width": 2.5,
              });
            });
          });
          jobs.forEach((job, i) => {
            const [cx, cy] = coords[i];
            const done = !!(mask & (1 << i));
            const rdy = ready(mask, i);
            const sel = selected.includes(i);
            shape(dagSvg, "circle", {
              cx,
              cy,
              r: 14,
              fill: done ? "#D4F3E0" : sel ? "#FDE9C6" : rdy ? "#D9EFFD" : "var(--surface-low)",
              stroke: done ? "#15803d" : sel ? "#d97706" : rdy ? "#0284c7" : "#94a3b8",
              "stroke-width": 2.2,
            });
            shape(dagSvg, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 14 }, job.label.split(" ")[0]);
          });

          // Right-side Gantt Beat strip
          shape(dagSvg, "rect", { x: 356, y: 8, width: 230, height: 78, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
          shape(dagSvg, "text", { x: 471, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `Beat ${ticks} · Fastest: ${fastest}`);
          logBatches.slice(0, 5).forEach((batch, bIdx) => {
            const bx = 368 + bIdx * 42;
            batch.forEach((jIdx, lane) => {
              shape(dagSvg, "rect", { x: bx, y: 34 + lane * 22, width: 36, height: 18, rx: 5, fill: "#D4F3E0", stroke: "#15803d" });
              shape(dagSvg, "text", { x: bx + 18, y: 47 + lane * 22, "text-anchor": "middle", "font-size": 11 }, jobs[jIdx].label.split(" ")[0]);
            });
          });
        }

        function advance() {
          if (!selected.length) return;
          for (const i of selected) mask |= 1 << i;
          logBatches.push(selected.slice());
          ticks++;
          selected = [];
          paint();
          if (mask === end) B.sfx?.win();
          else B.sfx?.whoosh();
        }
        bench.onclick = advance;
        bench.onkeydown = (e) => {
          if (["Enter", " "].includes(e.key)) {
            e.preventDefault();
            advance();
          }
        };

        function select(i) {
          if (mask & (1 << i)) return;
          if (!ready(mask, i)) {
            B.sfx?.boing();
            feedback.textContent =
              "Locked 🔒 — first finish " +
              jobs[i].deps
                .filter((d) => !(mask & (1 << d)))
                .map((d) => shortName(jobs[d].label))
                .join(" and ") +
              "!";
            return;
          }
          if (selected.includes(i)) selected = selected.filter((j) => j !== i);
          else if (selected.length < 2) selected.push(i);
          B.sfx?.pop();
          paint();
        }

        function paint() {
          paintDag();
          tiles.replaceChildren(
            ...order.map((i) => {
              const job = jobs[i],
                done = !!(mask & (1 << i)),
                rdy = ready(mask, i);
              const missing = job.deps.filter((d) => !(mask & (1 << d)));
              const tile = E(
                "button",
                {
                  "aria-pressed": selected.includes(i),
                  style: !done && !rdy ? "opacity:0.68" : "",
                  onclick: () => select(i),
                },
                [
                  E("b", { text: job.label }),
                  E("small", {
                    text: done
                      ? "✓ Done"
                      : missing.length
                        ? "🔒 Needs: " + missing.map((d) => shortName(jobs[d].label)).join(" & ")
                        : "✓ Ready",
                  }),
                ],
              );
              tile.onpointerdown = (e) => {
                if (e.button !== 0) return;
                tile.setPointerCapture(e.pointerId);
                const x = e.clientX,
                  y = e.clientY;
                tile.onpointermove = (move) => {
                  tile.style.transform =
                    "translate(" +
                    (move.clientX - x) +
                    "px," +
                    (move.clientY - y) +
                    "px)";
                };
                const release = () => {
                  tile.style.transform = "";
                  tile.style.zIndex = "";
                  tile.onpointermove = null;
                };
                tile.style.zIndex = "1";
                tile.onpointercancel = release;
                tile.onpointerup = (up) => {
                  release();
                  const area = bench.getBoundingClientRect();
                  if (
                    up.clientX >= area.left &&
                    up.clientX <= area.right &&
                    up.clientY >= area.top &&
                    up.clientY <= area.bottom
                  ) {
                    tile.addEventListener(
                      "click",
                      (click) => click.stopImmediatePropagation(),
                      { capture: true, once: true },
                    );
                    if (!selected.includes(i)) select(i);
                  }
                };
              };
              tile.disabled = done;
              return tile;
            }),
          );
          bench.textContent = selected.length
            ? "▶ Run beat: " + selected.map((i) => jobs[i].label).join("  +  ")
            : "▶ Run beat (pick up to 2 ready tasks above)";
          feedback.textContent =
            mask === end
              ? "★ " +
                ticks +
                " beats · fastest " +
                fastest +
                ". " +
                idea
              : "Tap up to 2 ready tasks, then tap the green bar to run them together!";
        }

        stage.append(E("h2", { text: goal }), dagSvg, tiles, bench);
        solution(
          best(0)
            .map(
              (batch, i) =>
                i + 1 + ". " + batch.map((j) => jobs[j].label).join(" + "),
            )
            .join("\n") +
            "\n" +
            idea,
        );
        paint();
      },
    });
  }
})();
