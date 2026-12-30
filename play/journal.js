// Two durable counters represent opposite sides of one transfer.
// Persistent transfer banner, boundary checklist, and strict uncommitted-log check.
(() => {
  const lessons = [
    ["systems", "See a torn update", "torn", "ug"],
    ["systems", "Recover a committed transfer", "redo", "ug"],
    ["backend", "Retry after a crash halfway through", "redo", "ug"],
    ["linux", "Ignore an uncommitted journal entry", "discard", "ms"],
    ["systems", "Compare crash boundaries", "boundaries", "ms"],
  ];

  for (const [id, name, kind, tier] of lessons) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }, round) => {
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
                  ? "Write the log, crash BEFORE commit, and check that old counters survive."
                  : "Try a crash before AND after committing the log.",
        });
        const banner = E("p", {
          text: `Transfer goal: Move ${amount} from Left → Right (${origin.join(",")} → ${destination.join(",")})`,
          style:
            "margin:0;padding:4px 10px;border-radius:10px;background:var(--surface-low);border:1px solid var(--line);font-size:13px;font-weight:700;color:var(--ink)",
        });
        const checklist =
          kind === "boundaries"
            ? E("p", {
                style: "margin:0;font-size:13px;font-weight:800;color:var(--muted)",
              })
            : null;

        const counters = ["Left counter", "Right counter"].map((label, i) =>
          E(
            "button",
            {
              class: "journal-counter",
              onclick: () => {
                if (crashed || (kind !== "torn" && !committed)) return;
                disk[i] = destination[i];
                B.sfx?.pop();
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
              B.sfx?.pop();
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
              B.sfx?.chime();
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
            B.sfx?.boing();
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
            B.sfx?.whoosh();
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
          log.hidden = kind === "torn";
          mark.hidden = kind === "torn";
          recover.hidden = kind === "torn";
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
                  ? ranRecovery && !committed && !!record && old
                  : boundarySeen.size === 2;

          if (won) B.sfx?.win();

          if (checklist) {
            checklist.textContent = `${boundarySeen.has("before") ? "✓" : "⬜"} Crash before commit   ·   ${boundarySeen.has("after") ? "✓" : "⬜"} Crash after commit`;
          }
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
              ? "★ One counter changed and the other did not — that's a torn update!"
              : "★ The counters agree safely after recovery!"
            : crashed
              ? kind === "torn"
                ? "Replay and crash after changing just one counter."
                : kind === "discard" && !record
                  ? "Replay and tap 📋 Write log before crashing so you can test ignoring an uncommitted log!"
                  : "Tap 🔧 Recover to replay only a committed log."
              : "Tap the steps in the order you want to test.";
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
        stage.append(story, banner, ...(checklist ? [checklist] : []), grid, live, repeat);
        draw();
      },
    });
  }
})();
