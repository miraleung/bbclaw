// Two durable counters represent opposite sides of one transfer. The log
// stores final values, so replaying a committed record is idempotent.
(() => {
  const lessons = [
    ["systems", "See a torn update", "torn"],
    ["systems", "Recover a committed transfer", "redo"],
    ["backend", "Retry after a crash halfway through", "redo"],
    ["linux", "Ignore an uncommitted journal entry", "discard"],
    ["systems", "Compare crash boundaries", "boundaries"],
  ];
  for (const [id, name, kind] of lessons) {
    (Experiments[id] ||= []).push({
      name,
      play: ({ E, stage, solution, feedback }, round) => {
        const origin = [4 + (round % 3), 1],
          amount = 2,
          destination = [origin[0] - amount, origin[1] + amount];
        let disk = origin.slice(),
          record = null,
          committed = false,
          crashed = false,
          ranRecovery = false;
        let boundarySeen = new Set();
        const grid = E("div", { class: "journal-grid" });
        const story = E("h2", {
          text:
            kind === "torn"
              ? "Find the crash that splits a two-part change."
              : kind === "redo"
                ? "Save the transfer, then recover after a crash."
                : kind === "discard"
                  ? "Crash before the log is committed. Can the old counters survive?"
                  : "Try a crash before and after confirmation.",
        });
        const counters = ["Left counter", "Right counter"].map((label, i) =>
          E(
            "button",
            {
              class: "journal-counter",
              onclick: () => {
                if (crashed || (kind !== "torn" && !committed)) return;
                disk[i] = destination[i];
                draw();
              },
            },
            [E("strong", { text: label }), E("span")],
          ),
        );
        const log = E(
          "button",
          {
            class: "journal-log",
            onclick: () => {
              record = destination.slice();
              draw();
            },
          },
          [E("strong", { text: "📋 Write log" }), E("small")],
        );
        const mark = E(
          "button",
          {
            class: "journal-mark",
            onclick: () => {
              committed = true;
              draw();
            },
          },
          [E("strong", { text: "🔏 Commit" }), E("small")],
        );
        const crash = E("button", {
          class: "journal-crash",
          text: "⚡ Crash",
          onclick: () => {
            crashed = true;
            draw();
          },
        });
        const recover = E("button", {
          class: "journal-recover",
          text: "🔧 Recover",
          onclick: () => {
            if (committed && record) disk = record.slice();
            ranRecovery = true;
            boundarySeen.add(committed ? "after" : "before");
            draw();
          },
        });
        const repeat = E("button", {
          class: "journal-repeat",
          text: "↺ Replay",
          onclick: () => {
            disk = origin.slice();
            record = null;
            committed = false;
            crashed = false;
            ranRecovery = false;
            draw();
          },
        });
        const live = E("output", { class: "journal-status" });
        function draw() {
          counters.forEach((tile, i) => {
            tile.disabled =
              crashed ||
              (kind !== "torn" && !committed) ||
              disk[i] === destination[i];
            tile.lastChild.textContent = "●".repeat(disk[i]) + " " + disk[i];
          });
          log.disabled = !!record || crashed || kind === "torn";
          mark.disabled = !record || committed || crashed;
          log.lastChild.textContent = record ? record.join(" + ") : "Empty";
          mark.lastChild.textContent = committed ? "Durable" : "Awaiting log";
          crash.disabled = crashed;
          recover.disabled = !crashed || kind === "torn";
          const same = disk.every((n, i) => n === destination[i]);
          const old = disk.every((n, i) => n === origin[i]);
          const split = !same && !old;
          const won =
            kind === "torn"
              ? split && crashed
              : kind === "redo"
                ? ranRecovery && committed && same
                : kind === "discard"
                  ? ranRecovery && !committed && old
                  : boundarySeen.size === 2;
          live.textContent =
            "Disk total " +
            disk.reduce((sum, n) => sum + n, 0) +
            " · " +
            (crashed ? (ranRecovery ? "Recovered" : "Stopped") : "Running") +
            (kind === "boundaries"
              ? " · Boundaries tried " + boundarySeen.size + " of 2"
              : "");
          feedback.textContent = won
            ? kind === "torn"
              ? "★ One counter changed and the other did not."
              : "★ The counters agree after recovery."
            : crashed
              ? kind === "torn"
                ? "Replay and crash after changing just one counter."
                : "Recover to read the durable log."
              : "Tap the pieces in the order you want to try.";
          const instructions =
            kind === "torn"
              ? "Tap one counter, then Crash."
              : kind === "redo"
                ? "Write log, Commit, tap one counter, Crash, then Recover."
                : kind === "discard"
                  ? "Write log, Crash before Commit, then Recover."
                  : "Crash and recover before committing. Replay, then write the log and commit before crashing and recovering again.";
          solution(
            instructions +
              "\n" +
              (kind === "torn"
                ? "Writing the two counters independently can leave only half the transfer after a crash."
                : "The commit mark follows the log data. Recovery replays only a committed log, and replay stores the same final values each time."),
          );
        }
        grid.append(...counters, log, mark, crash, recover);
        stage.append(story, grid, live, repeat);
        draw();
      },
    });
  }
})();
