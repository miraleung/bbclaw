// Predict a victim from the request history, then tap the actual shelf slot.
(() => {
  const games = [
    [
      "computers",
      "Cache shelf · oldest arrival",
      "fifo",
      "Clear the visitor who arrived first.",
    ],
    [
      "systems",
      "Page replacement · least recent",
      "lru",
      "Clear the visitor who has waited longest since its last turn.",
    ],
    [
      "algorithms",
      "Look-ahead eviction",
      "future",
      "Read the parade. Clear the visitor whose next turn is farthest away.",
    ],
    [
      "backend",
      "Cache popularity",
      "lfu",
      "Clear the least visited guest. For a tie, clear the earliest arrival.",
    ],
    [
      "linux",
      "Second-chance clock",
      "clock",
      "Start at the clock hand. Skip a starred guest once and rub off its star.",
    ],
  ];
  for (const [subject, name, policy, hint] of games) {
    (Experiments[subject] ||= []).push({
      name,
      play: ({ stage, E, solution, feedback, shuffle }, round) => {
        const animals = shuffle(["🐰", "🦊", "🐼", "🐸", "🐨"]);
        const parade = [
          0,
          1,
          2,
          0,
          3,
          1,
          4,
          ...shuffle([0, 1, 2, 3, 4]),
          0,
          3,
        ].map((i) => animals[i]);
        const slots = [];
        let time = 0,
          hand = 0,
          hits = 0,
          misses = 0;
        const track = E("p", { class: "guest-track" }),
          shelf = E("div", { class: "guest-shelf" }),
          note = E("p");
        const fresh = () => ({
          animal: parade[time],
          arrival: time,
          last: time,
          visits: 1,
          star: true,
        });
        function victims() {
          if (policy === "clock") {
            let i = hand;
            for (let n = 0; n < slots.length; n++, i = (i + 1) % slots.length)
              if (!slots[i].star) return [i];
            return [hand];
          }
          const score = (s) => {
            if (policy === "future") {
              const next = parade.indexOf(s.animal, time + 1);
              return next < 0 ? -Infinity : -next;
            }
            if (policy === "fifo") return s.arrival;
            if (policy === "lfu") return s.visits * parade.length + s.arrival;
            return s.last;
          };
          const values = slots.map(score);
          return values.flatMap((v, i) =>
            v === Math.min(...values) ? [i] : [],
          );
        }
        function advance() {
          while (time < parade.length) {
            const seen = slots.find((s) => s.animal === parade[time]);
            if (seen) {
              seen.last = time;
              seen.visits++;
              seen.star = true;
              hits++;
            } else if (slots.length < 3) {
              slots.push(fresh());
              misses++;
            } else break;
            time++;
          }
          paint();
        }
        function pick(i) {
          if (!victims().includes(i)) {
            feedback.textContent = hint;
            return;
          }
          if (policy === "clock") {
            while (slots[hand].star) {
              slots[hand].star = false;
              hand = (hand + 1) % slots.length;
            }
            hand = (i + 1) % slots.length;
          }
          slots[i] = fresh();
          time++;
          misses++;
          advance();
        }
        function paint() {
          const done = time === parade.length;
          track.textContent = done ? "🏁" : parade.slice(time).join(" ");
          shelf.replaceChildren(
            ...slots.map((s, i) => {
              const detail =
                policy === "lfu"
                  ? s.visits + " visits · in " + (s.arrival + 1)
                  : policy === "clock"
                    ? (i === hand ? "🕰️ " : "") + (s.star ? "★" : "○")
                    : policy === "fifo"
                      ? "Entered " + (s.arrival + 1)
                      : policy === "lru"
                        ? "Last turn " + (s.last + 1)
                        : "On shelf";
              const piece = E("button", { onclick: () => pick(i) }, [
                E("b", { text: s.animal }),
                E("small", { text: detail }),
              ]);
              piece.disabled = done;
              return piece;
            }),
          );
          note.textContent =
            "Already on shelf " +
            hits +
            " · arrivals needing a space " +
            misses;
          feedback.textContent = done ? "★ Everyone had a turn." : hint;
          solution(
            done
              ? note.textContent
              : "Make room for " +
                  parade[time] +
                  ". Move " +
                  victims()
                    .map((i) => slots[i].animal)
                    .join(" or ") +
                  ".\n" +
                  hint,
          );
        }
        stage.append(
          E("h2", { text: "Three spaces. Who makes room for the next guest?" }),
          track,
          shelf,
          note,
        );
        advance();
      },
    });
  }
})();
