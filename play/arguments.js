// Every source is a fictional clue inside the case. Children build an
// argument one decision at a time and can inspect any clue again.
(() => {
  const cases = {
    shade: {
      story: "Where should the playground bench go?",
      sources: [
        [
          "🌡️",
          "Thermometer",
          "At noon the sunny seat measured 38°C and the shaded seat 26°C.",
        ],
        ["🕛", "Notebook", "Both seats were measured on Monday at noon."],
        [
          "🍂",
          "Caretaker",
          "Leaves collect under the tree. I sweep there each Friday.",
        ],
      ],
      claim: "At noon on Monday, the shaded seat was cooler.",
      evidence: "The shaded seat measured 26°C and the sunny one 38°C.",
      reason:
        "Both readings came from the same time, so the temperature comparison is fairer.",
      objection: "Leaves need sweeping under the tree.",
      reply: "The caretaker already sweeps there on Fridays.",
      scope: "Measure both seats on more days.",
      falseClaim: "The shaded seat is coolest at every hour of the year.",
      falseEvidence: "Trees are my favorite color.",
      falseReason: "Monday is my favorite day.",
    },
    pears: {
      story: "Should pear slices join our picnic menu?",
      sources: [
        [
          "🗳️",
          "Ballots",
          "Six of eight children in our class chose pear slices.",
        ],
        [
          "🏫",
          "Class list",
          "Only our class voted. The other classes have not been asked.",
        ],
        [
          "🧺",
          "Picnic cook",
          "I can bring both pears and apples in separate bowls.",
        ],
      ],
      claim: "Most children who voted in our class chose pears.",
      evidence: "Six of the eight votes went to pears.",
      reason: "Six votes are more than half of eight.",
      objection: "Some children chose something else.",
      reply: "Offer a second bowl with apples.",
      scope: "Ask other classes before describing the whole school.",
      falseClaim: "Every child in the school prefers pears.",
      falseEvidence: "One pear is bigger than one apple.",
      falseReason: "Eight is an even number.",
    },
    pond: {
      story: "Did more frogs visit the pond this spring?",
      sources: [
        ["🐸", "Spring count", "We saw twelve frogs in one full hour."],
        ["⏱️", "Winter count", "We saw four frogs in only ten minutes."],
        [
          "🌧️",
          "Field note",
          "It rained during the spring count. The winter day was dry.",
        ],
      ],
      claim: "We recorded more sightings in the longer spring visit.",
      evidence:
        "There were twelve sightings in an hour and four in ten minutes.",
      reason: "Unequal watching times can change the number of sightings.",
      objection: "More sightings could come from looking longer.",
      reply: "Count for the same time on several comparable days.",
      scope: "Match the observation time and record the weather.",
      falseClaim: "The frog population definitely tripled.",
      falseEvidence: "The pond has an interesting name.",
      falseReason: "Every spring frog must be a new frog.",
    },
  };
  const essays = [
    [
      "Claim and evidence",
      "Choose the claim the clues support.",
      "claim",
      "falseClaim",
    ],
    [
      "Find the evidence",
      "Which clue belongs beside the claim?",
      "evidence",
      "falseEvidence",
    ],
    [
      "Build a warrant",
      "What connects the evidence to the claim?",
      "reason",
      "falseReason",
    ],
    [
      "Answer an objection",
      "Which response addresses the objection?",
      "reply",
      "falseReason",
    ],
    [
      "Narrow the conclusion",
      "What investigation would let us say more?",
      "scope",
      "falseEvidence",
    ],
  ];
  function readingBoard({ E, stage, feedback }, title, sources) {
    const note = E("p", {
      class: "case-note",
      role: "status",
      text: "Open a clue.",
    });
    const clues = E(
      "div",
      { class: "choices case-clues" },
      sources.map(([icon, name, text]) =>
        E(
          "button",
          {
            onclick: (e) => {
              note.textContent = text;
              for (const b of clues.children)
                b.setAttribute("aria-pressed", String(b === e.currentTarget));
              feedback.textContent = "";
            },
          },
          [E("span", { text: icon }), E("small", { text: name })],
        ),
      ),
    );
    stage.append(E("h2", { text: title }), clues, note);
  }
  for (const [name, prompt, field, wrong] of essays) {
    (Experiments.writing ||= []).push({
      name,
      play: (api, r) => {
        const c = Object.values(cases)[r % 3];
        readingBoard(api, c.story, c.sources);
        if (field === "reason" || field === "evidence")
          api.stage.append(api.E("p", { text: c.claim }));
        if (field === "reply")
          api.stage.append(api.E("p", { text: c.objection }));
        api.choose(prompt, [c[field], c[wrong]], c[field], c.reason);
      },
    });
  }
  const legal = [
    [
      "Apply a definition",
      "A park rule says ‘A wheeled toy may enter if carried.’ A child carries a tiny wagon.",
      [
        ["📜", "Rule", "A wheeled toy may enter if carried."],
        ["🛒", "Object", "The wagon is a toy with wheels."],
        ["👀", "Witness", "I saw the child carry it through the gate."],
      ],
      "Does this toy meet the rule?",
      "Yes, it was carried.",
      "No, wheels always stay out.",
      "Apply the condition in the rule to the fact at the gate.",
    ],
    [
      "Distinguish a precedent",
      "Last week the park allowed a carried toy scooter. Today a child rides a scooter through the gate.",
      [
        ["📖", "Earlier case", "The earlier scooter was carried."],
        ["🛴", "Today's case", "The child rode the scooter."],
        ["📜", "Rule", "A wheeled toy may enter if carried."],
      ],
      "Which difference matters under this rule?",
      "Riding versus carrying.",
      "The color of the wheels.",
      "An earlier decision is more persuasive when the facts relevant to the rule match.",
    ],
    [
      "Observation or inference",
      "A visitor thinks a fox opened the pantry.",
      [
        ["👣", "Print", "A muddy paw print lies beside the pantry."],
        ["🚪", "Door", "The door was open when the visitor arrived."],
        ["🦊", "Fox", "The visitor saw a fox outside later."],
      ],
      "Which statement is a direct observation?",
      "The door was open when the visitor arrived.",
      "The fox opened the door.",
      "An observation describes what someone perceived. A conclusion about who opened the door needs additional evidence.",
    ],
    [
      "Independent witnesses",
      "Two children report hearing the same bell.",
      [
        ["👂", "Owl", "I heard the bell myself."],
        ["💬", "Fox", "Owl told me the bell rang."],
        ["📝", "Record", "Both wrote the same sentence."],
      ],
      "How many independent hearers do we know of?",
      "One, Owl.",
      "Two, because there are two notes.",
      "Two reports can trace back to the same observation.",
    ],
    [
      "Review the record",
      "In a pretend US federal appeal, a party says the wrong rule was applied.",
      [
        [
          "📁",
          "Trial record",
          "The record contains the evidence and what happened at trial.",
        ],
        ["📜", "Brief", "The party explains the claimed legal error."],
        ["🧸", "New toy", "This toy was found after trial."],
      ],
      "Where does appellate review usually start?",
      "The trial record and the claimed error.",
      "A fresh jury trial using the toy.",
      "An appeal reviews the earlier proceedings and decision.",
    ],
    [
      "A rule with an exception",
      "A fictional library lends one toy per card, with a two-toy exception for paired puzzles.",
      [
        ["🪪", "Card", "The borrower has one card."],
        ["🧩", "Request", "The two pieces form one paired puzzle."],
        [
          "📖",
          "Written rule",
          "Paired puzzles qualify for the two-toy exception.",
        ],
      ],
      "Which part decides this request?",
      "The paired-puzzle exception.",
      "The ordinary limit by itself.",
      "Read the exception together with the general rule.",
    ],
  ];
  for (const [name, story, sources, prompt, yes, no, why] of legal) {
    (Experiments.law ||= []).push({
      name,
      play: (api) => {
        readingBoard(api, story, sources);
        api.choose(prompt, [yes, no], yes, why);
      },
    });
  }
  // Build a paragraph, then hear the complete argument in its chosen order.
  (Experiments.writing ||= []).push({
    name: "Compose a paragraph",
    play: (api, r) => {
      const { E, B, stage, solution, feedback, shuffle } = api,
        c = Object.values(cases)[r % 3],
        sentences = [c.claim, c.evidence, c.reason];
      const draft = [],
        tray = E("div", { class: "choices" }),
        paper = E("div", { class: "draft-paper", role: "status" });
      function paint() {
        paper.textContent = draft.join(" ") || "Your paragraph";
        tray.replaceChildren(
          ...pool.map((s) => {
            const b = E("button", {
              text: s,
              onclick: () => {
                draft.push(s);
                paint();
              },
            });
            b.disabled = draft.includes(s) || draft.length === 3;
            return b;
          }),
        );
        feedback.textContent =
          draft.length === 3
            ? draft.every((s, i) => s === sentences[i])
              ? "★ Claim, evidence, explanation. Read your paragraph aloud."
              : "Read it aloud. Does the evidence support the opening sentence?"
            : "Tap a sentence to put it on the paper.";
      }
      const pool = shuffle([...sentences, c.falseEvidence]);
      stage.append(
        E("h2", { text: c.story }),
        paper,
        tray,
        E("div", { class: "controls center" }, [
          E("button", {
            text: "Undo sentence",
            onclick: () => {
              draft.pop();
              paint();
            },
          }),
          E("button", {
            text: "🔊 Read draft",
            onclick: () => {
              B.stop();
              if (draft.length) B.speak(draft.join(" "));
            },
          }),
        ]),
      );
      solution(sentences.join(" "));
      paint();
    },
  });
})();
