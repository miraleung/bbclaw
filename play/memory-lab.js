// Predict a victim from the request history, then tap the actual shelf slot.
(() => {
  const games = [
    [
      "computers",
      "Cache shelf · oldest arrival",
      "fifo",
      "FIFO Rule: Evict the guest who loaded earliest (smallest Step #).",
      "7-12",
    ],
    [
      "systems",
      "Page replacement · least recent",
      "lru",
      "LRU Rule: Evict the guest idle the longest (oldest Last used Step #).",
      "ug",
    ],
    [
      "algorithms",
      "Look-ahead eviction",
      "future",
      "OPT Rule: Peek at the queue and evict whoever returns farthest in the future (or never).",
      "ug",
    ],
    [
      "backend",
      "Cache popularity",
      "lfu",
      "LFU Rule: Evict the guest with the fewest uses (tie-break: loaded earliest).",
      "ug",
    ],
    [
      "linux",
      "Second-chance clock",
      "clock",
      "Clock Rule: Sweep from 🕰️ Hand — ★ gets a 2nd chance (turns ○); first ○ is evicted.",
      "ms",
    ],
  ];

  const usesLabel = (n) => (n === 1 ? "1 use" : n + " uses");

  for (const [subject, name, policy, ruleText, tier] of games) {
    (Experiments[subject] ||= []).push({
      name,
      tier,
      play: ({ B, stage, E, solution, feedback, shuffle }) => {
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
        ].map((i) => animals[i]);
        const slots = [];
        let time = 0,
          hand = 0,
          hits = 0,
          misses = 0,
          lastEvent = "Shelf starts empty — first 3 guests walk right in!",
          lastHitSet = new Set(),
          wrongSlot = -1;

        const ruleBanner = E("p", {
          text: ruleText,
          style:
            "margin:0;padding:5px 10px;border-radius:12px;background:var(--surface-low);border:1px solid var(--line);font-size:13px;font-weight:700;color:var(--ink)",
        });
        const queueBar = E("div", {
          class: "guest-track",
          style:
            "display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px;padding:6px 10px;font-size:14px",
        });
        const ticker = E("p", {
          "aria-live": "polite",
          style:
            "margin:0;font-size:13px;font-weight:700;color:var(--muted);min-height:18px",
        });
        const shelf = E("div", { class: "guest-shelf" });
        const clockLegend =
          policy === "clock"
            ? E("p", {
                text: "★ = 2nd chance (skipped once) · ○ = ready to evict · 🕰️ = clock hand",
                style:
                  "margin:0;font-size:12px;font-weight:700;color:var(--muted)",
              })
            : null;
        const note = E("p", {
          style: "margin:0;font-size:13px;color:var(--muted);font-weight:600",
        });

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

        function advance(prefixEvents = []) {
          const hitAnimals = [];
          const hitIndices = new Set();
          while (time < parade.length) {
            const idx = slots.findIndex((s) => s.animal === parade[time]);
            if (idx >= 0) {
              const seen = slots[idx];
              seen.last = time;
              seen.visits++;
              seen.star = true;
              hits++;
              hitAnimals.push(seen.animal);
              hitIndices.add(idx);
            } else if (slots.length < 3) {
              slots.push(fresh());
              misses++;
            } else break;
            time++;
          }
          lastHitSet = hitIndices;
          const parts = [...prefixEvents];
          if (hitAnimals.length) {
            parts.push("⚡ Auto-hit: " + hitAnimals.join(" ") + " (+1)");
          }
          if (time < parade.length) {
            parts.push("Now " + parade[time] + " needs a shelf space");
          } else {
            parts.push("Queue complete!");
          }
          lastEvent = parts.join(" · ");
          paint();
        }

        function diagnoseWrong(i) {
          const chosen = slots[i];
          const vIdx = victims()[0];
          const target = slots[vIdx];
          if (policy === "lfu") {
            if (chosen.visits > target.visits) {
              return `${chosen.animal} has ${usesLabel(chosen.visits)}, while ${target.animal} only has ${usesLabel(target.visits)}. Evict the fewest uses!`;
            }
            return `${chosen.animal} and ${target.animal} tie at ${usesLabel(chosen.visits)} — ${target.animal} loaded earlier (Step #${target.arrival + 1} vs #${chosen.arrival + 1}).`;
          }
          if (policy === "fifo") {
            return `${chosen.animal} loaded at Step #${chosen.arrival + 1}, after ${target.animal} (Step #${target.arrival + 1}). Evict the oldest arrival!`;
          }
          if (policy === "lru") {
            return `${chosen.animal} was used more recently (Step #${chosen.last + 1}) than ${target.animal} (Step #${target.last + 1}). Evict the longest-idle guest!`;
          }
          if (policy === "future") {
            const cNext = parade.indexOf(chosen.animal, time + 1);
            const tNext = parade.indexOf(target.animal, time + 1);
            const cMsg = cNext < 0 ? "never returns" : "returns in +" + (cNext - time);
            const tMsg = tNext < 0 ? "never returns" : "returns in +" + (tNext - time);
            return `${chosen.animal} ${cMsg}, while ${target.animal} ${tMsg}. Keep who arrives sooner!`;
          }
          return `Follow 🕰️ Hand from ${slots[hand].animal}: ★ loses its star for a 2nd chance, and ${target.animal} is the first ○ to evict!`;
        }

        function pick(i) {
          if (time >= parade.length) return;
          if (!victims().includes(i)) {
            wrongSlot = i;
            feedback.textContent = diagnoseWrong(i);
            B.sfx?.boing();
            for (const b of shelf.querySelectorAll("button")) {
              b.classList.remove("try-again");
              b.style.borderStyle = "";
              b.style.borderColor = "";
            }
            const btn = shelf.children[i];
            if (btn) {
              btn.classList.add("try-again");
              btn.style.borderStyle = "dashed";
              btn.style.borderColor = "#c96d4b";
            }
            return;
          }
          wrongSlot = -1;
          const evicted = slots[i].animal;
          const incoming = parade[time];
          const events = [`Evicted ${evicted} → Loaded ${incoming}`];
          if (policy === "clock") {
            const cleared = [];
            while (slots[hand].star) {
              slots[hand].star = false;
              cleared.push(slots[hand].animal);
              hand = (hand + 1) % slots.length;
            }
            if (cleared.length) {
              events.unshift("🕰️ Swept ★→○ on " + cleared.join(" "));
            }
            hand = (i + 1) % slots.length;
          }
          slots[i] = fresh();
          time++;
          misses++;
          advance(events);
          if (time >= parade.length) B.sfx?.win();
          else B.sfx?.pop();
        }

        function paint() {
          const done = time === parade.length;
          if (done) {
            queueBar.replaceChildren(
              E("strong", { text: "🏁 Every guest in the parade has visited!" }),
            );
          } else {
            const upcoming = parade.slice(time + 1, time + 7);
            queueBar.replaceChildren(
              E("span", {
                text: "Step #" + (time + 1) + "/" + parade.length,
                style: "font-weight:800;color:var(--muted)",
              }),
              E("span", {
                text: "Arriving now → " + parade[time],
                style:
                  "padding:3px 10px;border-radius:999px;background:var(--yellow-soft,#FDECC8);color:var(--yellow-ink,#5E3405);font-weight:800;border:1.5px solid var(--accent)",
              }),
              ...(upcoming.length
                ? [
                    E("span", {
                      text: "Next: " + upcoming.join(" "),
                      style: "color:var(--muted);font-weight:600",
                    }),
                  ]
                : []),
            );
          }
          ticker.textContent = lastEvent;

          shelf.replaceChildren(
            ...slots.map((s, i) => {
              let detail = "";
              if (policy === "lfu") {
                const dots = "●".repeat(Math.min(5, s.visits));
                detail = `${dots} ${usesLabel(s.visits)} · Loaded #${s.arrival + 1}`;
              } else if (policy === "clock") {
                detail =
                  (i === hand ? "🕰️ Hand · " : "") +
                  (s.star ? "★ 2nd chance" : "○ Evictable");
              } else if (policy === "fifo") {
                detail = `Loaded #${s.arrival + 1}`;
              } else if (policy === "lru") {
                const ago = Math.max(0, time - s.last);
                detail = `Last used #${s.last + 1} (${ago} ago)`;
              } else {
                const nextIdx = parade.indexOf(s.animal, time + 1);
                detail =
                  nextIdx < 0
                    ? "Never returns"
                    : `Next in +${nextIdx - time} (#${nextIdx + 1})`;
              }
              const piece = E(
                "button",
                {
                  class: wrongSlot === i ? "try-again" : "",
                  onclick: () => pick(i),
                  style: lastHitSet.has(i)
                    ? "outline:2px solid var(--accent);outline-offset:-2px"
                    : "",
                },
                [
                  E("b", { text: s.animal }),
                  E("small", { text: detail }),
                ],
              );
              if (wrongSlot === i) {
                piece.style.borderStyle = "dashed";
                piece.style.borderColor = "#c96d4b";
              }
              piece.disabled = done;
              return piece;
            }),
          );

          note.textContent = `Cache hits: ${hits} · Evictions/loads: ${misses}`;
          feedback.textContent = done
            ? "★ Everyone had a turn! You kept the cache sharp with " +
              hits +
              " hits."
            : `Who leaves the shelf to make room for ${parade[time]}? Tap a slot!`;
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
                  ruleText,
          );
        }

        stage.append(
          E("h2", { text: "Three shelf spaces — pick who leaves next" }),
          ruleBanner,
          queueBar,
          ticker,
          shelf,
          ...(clockLegend ? [clockLegend] : []),
          note,
        );
        advance();
      },
    });
  }
})();
