// Every source is a fictional clue inside the case. Children clip clues onto
// an Evidence-to-Claim Bridge SVG before choosing the warranted conclusion.
(() => {
  const { shape } = LessonKit;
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
      falseEvidence: "The caretaker sweeps leaves under the tree on Fridays.",
      falseReason: "Both seats are outside on the school playground.",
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
      falseEvidence: "The picnic cook owns two large serving bowls.",
      falseReason: "Only one class voted before the picnic.",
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
      falseClaim: "Three times as many frogs live at the pond in spring.",
      falseEvidence: "The winter sky stayed dry while we watched.",
      falseReason: "Twelve frogs is a larger count than four frogs.",
    },
  };
  const essays = [
    [
      "Claim and evidence",
      "Choose the claim the clues support.",
      "claim",
      "falseClaim",
      "3-6",
    ],
    [
      "Find the evidence",
      "Which clue belongs beside the claim?",
      "evidence",
      "falseEvidence",
      "3-6",
    ],
    [
      "Build a warrant",
      "What connects the evidence to the claim?",
      "reason",
      "falseReason",
      "7-12",
    ],
    [
      "Answer an objection",
      "Which response addresses the objection?",
      "reply",
      "falseReason",
      "7-12",
    ],
    [
      "Narrow the conclusion",
      "What investigation would let us say more?",
      "scope",
      "falseEvidence",
      "7-12",
    ],
  ];

  function readingBoard({ B, E, stage, feedback }, title, sources) {
    const opened = new Set();
    const bridgeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    bridgeSvg.setAttribute("viewBox", "0 0 600 84");
    bridgeSvg.setAttribute("role", "img");
    bridgeSvg.setAttribute("aria-label", "Evidence to claim bridge");
    bridgeSvg.style.width = "100%";
    bridgeSvg.style.height = "min(11.5dvh, 78px)";

    function paintBridge() {
      bridgeSvg.replaceChildren();
      shape(bridgeSvg, "rect", { x: 26, y: 18, width: 130, height: 48, rx: 12, fill: "#D9EFFD", stroke: "#0369a1", "stroke-width": 2 });
      shape(bridgeSvg, "text", { x: 91, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0b4166" }, `Clues (${opened.size}/${sources.length})`);
      shape(bridgeSvg, "line", { x1: 156, y1: 42, x2: 444, y2: 42, stroke: "#d97706", "stroke-width": 4 });
      sources.forEach(([icon], i) => {
        const cx = 220 + i * 80;
        const on = opened.has(i);
        shape(bridgeSvg, "circle", { cx, cy: 42, r: 17, fill: on ? "#FDE9C6" : "var(--surface-low)", stroke: on ? "#d97706" : "var(--line)", "stroke-width": 2 });
        shape(bridgeSvg, "text", { x: cx, y: 48, "text-anchor": "middle", "font-size": 16 }, on ? icon : "?");
      });
      shape(bridgeSvg, "rect", { x: 444, y: 18, width: 130, height: 48, rx: 12, fill: "#D4F3E0", stroke: "#15803d", "stroke-width": 2 });
      shape(bridgeSvg, "text", { x: 509, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f4d27" }, "Warranted Claim");
    }

    const note = E("p", {
      class: "case-note",
      role: "status",
      text: "Tap any clue card to clip it onto the bridge.",
    });
    const clues = E(
      "div",
      { class: "choices case-clues" },
      sources.map(([icon, name, text], i) =>
        E(
          "button",
          {
            onclick: (e) => {
              opened.add(i);
              B.sfx?.pop();
              paintBridge();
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
    paintBridge();
    stage.append(E("h2", { text: title }), bridgeSvg, clues, note);
  }

  for (const [name, prompt, field, wrong, tier] of essays) {
    (Experiments.writing ||= []).push({
      name,
      tier,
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
      "No, because it has wheels on the frame.",
      "Apply the condition in the rule to the fact at the gate.",
      "7-12",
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
      "Whether it was last week or today.",
      "An earlier decision is more persuasive when the facts relevant to the rule match.",
      "hs",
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
      "7-12",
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
      "hs",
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
      "hs",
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
      "The ordinary one-toy limit by itself.",
      "Read the exception together with the general rule.",
      "hs",
    ],
  ];
  for (const [name, story, sources, prompt, yes, no, why, tier] of legal) {
    (Experiments.law ||= []).push({
      name,
      tier,
      play: (api) => {
        readingBoard(api, story, sources);
        api.choose(prompt, [yes, no], yes, why);
      },
    });
  }

  (Experiments.writing ||= []).push({
    name: "Compose a paragraph",
    tier: "7-12",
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
                if (draft.length === 3) {
                  if (draft.every((line, i) => line === sentences[i])) B.sfx?.win();
                  else B.sfx?.boing();
                } else {
                  B.sfx?.pop();
                }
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
              B.sfx?.whoosh();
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
