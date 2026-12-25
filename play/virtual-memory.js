// A page holds four addresses. The same first page number in two processes
// can refer to different frames. Updating a mapping removes its cached copy.
(() => {
  const traceSets = [
    [
      "computers",
      "Find a byte through a page table",
      "translate",
      [
        [0, 2, 0],
        [1, 2, 0],
        [0, 10, 0],
      ],
    ],
    [
      "systems",
      "Same address, different page",
      "translate",
      [
        [0, 1, 0],
        [1, 1, 0],
        [0, 9, 0],
        [1, 9, 0],
      ],
    ],
    [
      "systems",
      "Try the translation cache",
      "cache",
      [
        [0, 0, 0],
        [0, 1, 0],
        [1, 0, 0],
        [1, 2, 0],
        [0, 0, 0],
      ],
    ],
    [
      "systems",
      "Bring a page in from disk",
      "fault",
      [
        [0, 5, 0],
        [1, 5, 0],
        [0, 1, 0],
      ],
    ],
    [
      "systems",
      "Save a dirty page before reuse",
      "dirty",
      [
        [0, 2, 7],
        [0, 5, 0],
        [0, 2, 0],
      ],
    ],
    [
      "linux",
      "Separate mapping and write permission",
      "fault",
      [
        [1, 9, 6],
        [1, 9, 0],
        [1, 4, 0],
      ],
    ],
  ];
  const animals = ["🦊 Fox", "🦉 Owl"];
  const pageName = (process, page) => animals[process] + " " + page;
  const frameName = (i) => String.fromCharCode(65 + i);
  for (const [id, name, mode, trace] of traceSets) {
    (Experiments[id] ||= []).push({
      name,
      play: ({ E, stage, solution, feedback }, round) => {
        let mapping,
          frames,
          disk,
          fast,
          cursor,
          state,
          faults,
          hits,
          writebacks,
          request,
          candidate,
          last;
        const ticket = E("button", { class: "memory-ticket", onclick: step });
        const translations = E("div", { class: "memory-maps" });
        const physical = E("div", { class: "memory-frames" });
        const actions = E("div", { class: "memory-actions" });
        const memo = E("button", { onclick: useCache });
        const store = E("button", {
          onclick: writeBack,
          text: "💾 Save dirty page",
        });
        const result = E("output", {
          class: "memory-result",
          "aria-live": "polite",
        });
        const reset = E("button", { text: "↺ Replay", onclick: restart });
        actions.append(memo, store, reset);
        function restart() {
          mapping = [
            [-1, -1, 0],
            [-1, -1, 0],
          ];
          frames = [
            { key: "shared", bytes: [0, 1, 2, 3], dirty: false },
            { key: "1:0", bytes: [5, 6, 7, 8], dirty: false },
            { key: "0:0", bytes: [1, 2, 3, 4], dirty: false },
            mode === "dirty"
              ? { key: "1:1", bytes: [2, 3, 4, 5], dirty: false }
              : null,
          ];
          mapping[0][0] = 2;
          mapping[1][0] = 1;
          if (mode === "dirty") mapping[1][1] = 3;
          disk = new Map([
            ["0:0", [1, 2, 3, 4]],
            ["0:1", [3, 4, 5, 6]],
            ["1:0", [5, 6, 7, 8]],
            ["1:1", [2, 3, 4, 5]],
          ]);
          fast = new Map();
          cursor = 0;
          faults = 0;
          hits = 0;
          writebacks = 0;
          state = "idle";
          candidate = -1;
          last = "Ready";
          paint();
        }
        function step() {
          if (state !== "idle" || cursor === trace.length) return;
          const [process, base, write] = trace[cursor];
          // Change only the offset so the same route works for several bytes.
          const address = 4 * Math.floor(base / 4) + ((base + round) % 4);
          request = {
            process,
            page: Math.floor(address / 4),
            offset: address % 4,
            address,
            write,
          };
          request.key = process + ":" + request.page;
          state = fast.has(request.key) ? "cache" : "table";
          last =
            "Find the mapping for " + pageName(process, request.page) + ".";
          paint();
        }
        function won() {
          return cursor === trace.length && state === "idle";
        }
        function done(message) {
          last = message;
          state = "idle";
          cursor++;
          candidate = -1;
          paint();
        }
        function useCache() {
          if (state !== "cache") return;
          hits++;
          state = "frame";
          candidate = fast.get(request.key);
          last =
            "Translation hit. Visit frame " +
            frameName(candidate) +
            " and keep the offset.";
          paint();
        }
        function mapEntry(process, page) {
          if (
            state !== "table" ||
            process !== request.process ||
            page !== request.page
          )
            return;
          if (request.write && page === 2) {
            done("Write denied. This shared page is read-only.");
            return;
          }
          candidate = mapping[process][page];
          if (candidate < 0) {
            state = "fault";
            faults++;
            last = "Page fault. Bring the disk page into a usable frame.";
          } else {
            state = "frame";
            remember(candidate);
            last =
              "Visit frame " + frameName(candidate) + " and keep the offset.";
          }
          paint();
        }
        function remember(frame) {
          if (fast.size === 2 && !fast.has(request.key))
            fast.delete(fast.keys().next().value);
          fast.set(request.key, frame);
        }
        function frameTap(index) {
          if (state === "frame") {
            if (index !== candidate) return;
            const byte = frames[index].bytes;
            if (request.write) {
              byte[request.offset] = request.write;
              frames[index].dirty = true;
            }
            done(
              frameName(index) +
                " · offset " +
                request.offset +
                " · " +
                (request.write ? "wrote " : "read ") +
                byte[request.offset],
            );
            return;
          }
          if (state !== "fault" || index === 0) return;
          if (mode === "dirty" && cursor === 1 && index !== 2) {
            last = "In this round the replacement policy chose frame C.";
            paint();
            return;
          }
          if (mode === "dirty" && cursor === 2 && index !== 1) {
            last = "In this round the replacement policy chose frame B.";
            paint();
            return;
          }
          candidate = index;
          if (frames[index]?.dirty) {
            state = "dirty";
            last = "Save the modified bytes before replacing this page.";
            paint();
            return;
          }
          pageIn();
        }
        function writeBack() {
          if (state !== "dirty") return;
          const old = frames[candidate];
          disk.set(old.key, old.bytes.slice());
          writebacks++;
          pageIn();
        }
        function pageIn() {
          const old = frames[candidate];
          if (old) {
            const [process, page] = old.key.split(":").map(Number);
            mapping[process][page] = -1;
            fast.delete(old.key);
          }
          frames[candidate] = {
            key: request.key,
            bytes: disk.get(request.key).slice(),
            dirty: false,
          };
          mapping[request.process][request.page] = candidate;
          remember(candidate);
          state = "frame";
          last = "Page loaded. Retry in frame " + frameName(candidate) + ".";
          paint();
        }
        function hint() {
          if (won()) return "The run is complete.";
          if (state === "idle") return "Tap the next address.";
          if (state === "cache") return "Tap the cached translation.";
          if (state === "table")
            return (
              "Tap page " +
              request.page +
              " under " +
              animals[request.process] +
              "."
            );
          if (state === "dirty") return "Tap Save dirty page.";
          if (state === "frame")
            return "Tap frame " + frameName(candidate) + ".";
          const suggested =
            mode === "dirty"
              ? cursor === 1
                ? 2
                : 1
              : frames.findIndex((frame, i) => i > 0 && !frame);
          return (
            "Tap frame " +
            frameName(suggested < 1 ? 1 : suggested) +
            " to load the page."
          );
        }
        function paint() {
          const highlighted = (p, n) =>
            state === "table" && request.process === p && request.page === n;
          translations.replaceChildren(
            ...mapping.map((pages, p) =>
              E("div", { class: "memory-map" }, [
                E("strong", { text: animals[p] }),
                ...pages.map((f, n) =>
                  E("button", {
                    text: n + " → " + (f >= 0 ? frameName(f) : "Disk"),
                    "aria-label": pageName(p, n),
                    class: highlighted(p, n) ? "memory-lit" : "",
                    onclick: () => mapEntry(p, n),
                  }),
                ),
              ]),
            ),
          );
          physical.replaceChildren(
            ...frames.map((frame, i) =>
              E(
                "button",
                {
                  "aria-label": "Frame " + frameName(i),
                  class:
                    state === "frame" && candidate === i ? "memory-lit" : "",
                  onclick: () => frameTap(i),
                },
                [
                  E("strong", {
                    text: "Frame " + frameName(i) + (frame?.dirty ? " ✱" : ""),
                  }),
                  E("small", {
                    text:
                      frame?.key === "shared"
                        ? "Shared"
                        : frame
                          ? animals[Number(frame.key[0])] + " " + frame.key[2]
                          : "Empty",
                  }),
                  E("small", { text: frame ? frame.bytes.join(" · ") : "—" }),
                ],
              ),
            ),
          );
          const [p, a, w] = trace[cursor] || trace.at(-1);
          const address = 4 * Math.floor(a / 4) + ((a + round) % 4);
          ticket.textContent = won()
            ? "✓ Finished"
            : state === "idle"
              ? animals[p] +
                " · " +
                (w ? "write" : "read") +
                " address " +
                address
              : animals[request.process] +
                " · page " +
                request.page +
                " · offset " +
                request.offset;
          ticket.disabled = state !== "idle" || won();
          memo.disabled = state !== "cache";
          memo.textContent =
            state === "cache"
              ? "⚡ Translation → " + frameName(fast.get(request.key))
              : "⚡ Cached translations";
          store.disabled = state !== "dirty";
          result.textContent =
            last +
            " · " +
            hits +
            " hits · " +
            faults +
            " faults · " +
            writebacks +
            " saves";
          feedback.textContent = won() ? "★ The run is complete." : hint();
          solution(
            hint() +
              "\nThe page table changes the page number into a frame number. The position inside the page stays the same." +
              (mode === "dirty"
                ? " Saving dirty bytes before reuse makes the new value survive an eviction."
                : ""),
          );
        }
        stage.append(
          E("h2", { text: "Follow an address to its byte." }),
          ticket,
          translations,
          physical,
          actions,
          result,
        );
        restart();
      },
    });
  }
})();
