(() => {
  const cases = [
    {
      title: "Write a playground proposal",
      topic: "Where should the reading seats go?",
      reader: "Write for the playground committee.",
      notes: [
        [
          "🌡️",
          "Noon log",
          "On Monday at noon, the seat under the tree measured 26°C. The seat in the sun measured 38°C.",
          true,
        ],
        [
          "🧹",
          "Caretaker",
          "The caretaker can sweep around the tree on Friday. There is already a paved path to the sunny seat.",
          true,
        ],
        [
          "🎨",
          "Favorite color",
          "A classmate says green is the best color.",
          false,
        ],
      ],
      sections: ["Proposal", "Evidence", "Reason", "Response"],
      draft: [
        [
          "Try a shaded reading seat at lunchtime.",
          "Move every seat in the school under a tree.",
        ],
        [
          "The noon log showed 26°C in shade and 38°C in sun on Monday.",
          "A classmate likes green more than other colors.",
        ],
        [
          "This lunchtime comparison gives us a reason to try shade and measure it again.",
          "One reading proves the tree keeps seats cooler at every hour.",
        ],
        [
          "The caretaker could sweep the shaded spot on Fridays.",
          "Leaves are never worth thinking about.",
        ],
      ],
      update:
        "The committee says the ground under the tree is too soft for wheels after it rains. There is room for a seat on the paved edge beside the tree.",
      revise: 3,
      revision: [
        "Try a seat on the paved edge beside the tree so children using wheels can reach it after rain.",
        "Leave the seat under the tree and ask children to make their own way there.",
      ],
      why: "The proposal still uses shade and responds to the committee’s new access concern.",
    },
    {
      title: "Write a picnic recommendation",
      topic: "Which fruit should the picnic cook bring?",
      reader: "Write for the person packing the picnic.",
      notes: [
        [
          "🗳️",
          "Class ballots",
          "Six of eight children in this class chose pears. The other two chose apples.",
          true,
        ],
        [
          "🧺",
          "Cook",
          "The cook can bring each fruit in a separate bowl.",
          true,
        ],
        [
          "🍃",
          "Leaf drawing",
          "A poster shows a pear tree beside a fence.",
          false,
        ],
      ],
      sections: ["Recommendation", "Evidence", "Reason", "Response"],
      draft: [
        [
          "Bring pears for this class’s picnic, with apples as a choice too.",
          "Pack only pears for the whole school.",
        ],
        [
          "In our class, six children chose pears and two chose apples.",
          "A poster shows a pear tree.",
        ],
        [
          "This vote tells us what our class wants for the picnic.",
          "The votes prove everyone at the school likes pears best.",
        ],
        [
          "Separate bowls give children a choice of fruit.",
          "The other two children can each take two pears.",
        ],
      ],
      update:
        "Another class of eight voted too. Only two in that class chose pears, so the two classes together split evenly.",
      revise: 0,
      revision: [
        "Bring both fruits. The second class voted 2 for pears and 6 for apples. Together each fruit got 8 votes.",
        "Pack twice as many pears for both classes, since six chose pears in the first vote.",
      ],
      why: "The recommendation changes when the group and the total change. The first result still describes the first class.",
    },
    {
      title: "Explain a ramp result",
      topic: "Why did one sled go farther?",
      reader: "Write for the class science notebook.",
      notes: [
        [
          "🛷",
          "Trial log",
          "The sled from the taller ramp traveled 90 cm. The sled from the shorter ramp traveled 60 cm.",
          true,
        ],
        [
          "📍",
          "Start marks",
          "Both trials began at the chalk line. The same sled was used each time.",
          true,
        ],
        [
          "🟡",
          "Sticker",
          "There was a yellow sticker on the taller ramp.",
          false,
        ],
      ],
      sections: ["Finding", "Measurements", "Inference", "Next test"],
      draft: [
        [
          "The sled from the taller ramp traveled farther in these trials.",
          "Tall ramps make every sled go farther.",
        ],
        [
          "The trial log lists 90 cm for the taller ramp and 60 cm for the shorter ramp.",
          "The ramp with the yellow sticker looks faster.",
        ],
        [
          "The sled and the starting marks were kept the same. Something else could still have changed.",
          "Since we used the same sled, the height must explain all of the difference.",
        ],
        [
          "Repeat both trials and check that the other parts of the setup match.",
          "Repeat only the longer trip until it goes even farther.",
        ],
      ],
      update:
        "A photo shows the tall ramp ended on tile and the short ramp ended on carpet.",
      revise: 2,
      revision: [
        "The ramp height and the floor both changed. To test height, run both ramps again on the same floor.",
        "The floor was different, which proves ramp height had no effect.",
      ],
      why: "Two changes happened together. Repeat on the same floor to test the effect of ramp height.",
    },
    {
      title: "Tell the paper boat story",
      topic: "How does a stuck boat get moving again?",
      reader: "Tell the story to someone who has never seen the stream.",
      notes: [
        [
          "🍃",
          "At the bend",
          "A branch caught the paper boat beside the muddy bank.",
          true,
        ],
        [
          "🪵",
          "A narrow gap",
          "Mina found a long twig on the bank. With it, she could reach the boat.",
          true,
        ],
        ["🎒", "At home", "Mina has an empty school bag at home.", false],
      ],
      sections: [
        "Opening",
        "What happened",
        "What the character did",
        "Ending",
      ],
      draft: [
        [
          "Mina set a paper boat afloat in the little stream behind the garden.",
          "The boat sailed off. The end.",
        ],
        [
          "At the bend it caught on a branch and stopped.",
          "Mina thought about her school bag at home.",
        ],
        [
          "Mina picked up a twig and nudged the boat away from the branch.",
          "Mina clapped once and the branch vanished.",
        ],
        [
          "The boat turned into the current and floated under the bridge.",
          "There was an empty school bag at Mina’s house.",
        ],
      ],
      update:
        "A listener says the boat seems to sail away too quickly. Add a moment that lets the reader see how it gets clear.",
      revise: 2,
      revision: [
        "Mina slid the twig between the hull and the branch. She lifted the paper edge, and the current caught it again.",
        "Mina used the twig. Then the story ended.",
      ],
      why: "The added detail shows how Mina's action frees the boat before it floats away.",
    },
  ];

  for (const [caseIndex, project] of cases.entries()) {
    (Experiments.writing ||= []).push({
      name: project.title,
      tier: caseIndex === 2 ? "7-12" : "3-6",
      play: ({ E, B, stage, feedback, solution, shuffle }, round) => {
        const key = "writing-project-" + caseIndex;
        const saved = B.load(key);
        const valid =
          saved &&
          Array.isArray(saved.notes) &&
          saved.notes.every(
            (n) => Number.isInteger(n) && n >= 0 && n < project.notes.length,
          ) &&
          Array.isArray(saved.draft) &&
          saved.draft.length === 4 &&
          saved.draft.every((n) => n === null || n === 0 || n === 1) &&
          [null, 0, 1].includes(saved.revision) &&
          (saved.manuscript === null || typeof saved.manuscript === "string");
        let kept = new Set(valid ? saved.notes : []),
          choices = valid ? saved.draft.slice() : Array(4).fill(null);
        let revision = valid ? saved.revision : null,
          manuscript = valid ? saved.manuscript : null;
        const required = project.notes
          .map((note, i) => (note[3] ? i : -1))
          .filter((i) => i >= 0);
        const notebookReady = () =>
          kept.size === required.length && required.every((i) => kept.has(i));
        const readyToReview = () =>
          notebookReady() && choices.every((choice) => choice === 0);
        const publishReady = () => readyToReview() && revision === 0;
        let phase = publishReady()
          ? "page"
          : readyToReview()
            ? "revise"
            : notebookReady()
              ? "draft"
              : "notes";
        let activeNote = 0,
          slot = 0;
        const phaseOrder = [
          ["notes", "📚 Notes"],
          ["draft", "✏️ Draft"],
          ["revise", "🔍 Revise"],
          ["page", "📄 Read"],
        ];
        const tray = E("nav", {
          class: "writing-project-tabs",
          "aria-label": "Writing project steps",
        });
        const task = E("section", { class: "writing-project-stage" });
        const paper = E("textarea", {
          "aria-label": "Your finished writing",
          rows: 5,
        });
        const draftOrder = project.draft.map(() => shuffle([0, 1]));
        const revisionOrder = shuffle([0, 1]);
        const notesOrder = shuffle(project.notes.map((_, i) => i));
        function save() {
          B.save(key, {
            notes: [...kept],
            draft: choices,
            revision,
            manuscript,
          });
        }
        function bodyText() {
          const lines = project.draft.map(([line], i) =>
            i === project.revise ? project.revision[0] : line,
          );
          return (
            lines[0] + "\n\n" + lines.slice(1, 3).join(" ") + "\n\n" + lines[3]
          );
        }
        function choosePhase(view) {
          if (
            view === "notes" ||
            (view === "draft" && notebookReady()) ||
            (view === "revise" && readyToReview()) ||
            (view === "page" && publishReady())
          ) {
            phase = view;
            paint();
          }
        }
        function restart() {
          kept.clear();
          choices = Array(4).fill(null);
          revision = null;
          manuscript = null;
          activeNote = 0;
          slot = 0;
          phase = "notes";
          save();
          paint();
        }
        function tile(text, action, pressed = false) {
          return E("button", {
            text,
            onclick: action,
            "aria-pressed": String(pressed),
          });
        }
        function noteView() {
          const [, label, observation] = project.notes[activeNote];
          const cards = E(
            "div",
            { class: "choices writing-note-cards" },
            notesOrder.map((i) => {
              const [icon, name] = project.notes[i];
              return E(
                "button",
                {
                  "aria-pressed": String(i === activeNote),
                  onclick: () => {
                    activeNote = i;
                    paint();
                  },
                },
                [
                  E("span", { text: icon }),
                  E("small", { text: name + (kept.has(i) ? " ✓" : "") }),
                ],
              );
            }),
          );
          const toggle = tile(
            kept.has(activeNote) ? "Remove this note" : "Keep this note",
            () => {
              kept.has(activeNote)
                ? kept.delete(activeNote)
                : kept.add(activeNote);
              save();
              paint();
            },
            kept.has(activeNote),
          );
          const move = E("button", {
            text: "Open your draft →",
            class: "primary",
            onclick: () => choosePhase("draft"),
          });
          move.disabled = !notebookReady();
          task.append(
            E("h2", { text: project.topic }),
            cards,
            E("p", { class: "case-note", text: observation }),
            E("div", { class: "controls writing-note-actions" }, [
              E("button", {
                text: "🔊 Listen",
                "aria-label": "Read the " + label + " note",
                onclick: () => {
                  B.stop();
                  B.speak(observation);
                },
              }),
              toggle,
              move,
            ]),
          );
          solution(
            "Keep " +
              required.map((i) => project.notes[i][1]).join(" and ") +
              ".\nChoose details that help you write for this reader.",
          );
          feedback.textContent = notebookReady()
            ? "★ Your notes are ready."
            : "Open the illustrated notes. Keep the two that help with this piece.";
        }
        function draftView() {
          const sections = E(
            "div",
            { class: "choices writing-sections" },
            project.sections.map((name, i) =>
              tile(
                name + (choices[i] === null ? "" : " •"),
                () => {
                  slot = i;
                  paint();
                },
                slot === i,
              ),
            ),
          );
          const alternatives = E(
            "div",
            { class: "choices writing-lines" },
            draftOrder[slot].map((i) =>
              tile(
                project.draft[slot][i],
                () => {
                  choices[slot] = i;
                  save();
                  paint();
                },
                choices[slot] === i,
              ),
            ),
          );
          const review = E("button", {
            text: "Get reader feedback →",
            class: "primary",
            onclick: () => choosePhase("revise"),
          });
          review.disabled = !readyToReview();
          task.append(
            E("h2", {
              text: "Build your " + (caseIndex === 3 ? "story" : "draft"),
            }),
            sections,
            alternatives,
            review,
          );
          const current = choices[slot];
          feedback.textContent = readyToReview()
            ? "★ Your draft is ready for a reader."
            : current === 1
              ? "Revisit the notes. Choose a sentence that fits what they say."
              : "Write each part by tapping its title and then a sentence.";
          solution(project.sections[slot] + "\n" + project.draft[slot][0]);
        }
        function revisionView() {
          const options = E(
            "div",
            { class: "choices writing-lines" },
            revisionOrder.map((i) =>
              tile(
                project.revision[i],
                () => {
                  revision = i;
                  save();
                  paint();
                },
                revision === i,
              ),
            ),
          );
          const read = E("button", {
            text: "Open the finished page →",
            class: "primary",
            onclick: () => choosePhase("page"),
          });
          read.disabled = !publishReady();
          task.append(
            E("p", {
              class: "case-note",
              text: "Reader note · " + project.update,
            }),
            E("p", {
              class: "draft-paper",
              text: "Draft · " + project.draft[project.revise][0],
            }),
            options,
            read,
          );
          solution(project.revision[0] + "\n" + project.why);
          feedback.textContent = publishReady()
            ? "★ Your revision uses the new detail."
            : "Choose a revision that responds to the new note.";
        }
        function pageView() {
          if (manuscript === null) {
            manuscript = bodyText();
            save();
          }
          paper.value = manuscript;
          paper.oninput = () => {
            manuscript = paper.value;
            save();
          };
          const read = E("button", {
            text: "🔊 Read my page",
            onclick: () => {
              B.stop();
              B.speak(paper.value);
            },
          });
          const download = E("button", {
            text: "Save my page",
            onclick: () => {
              const file = new Blob(
                [project.topic + "\n\n" + paper.value + "\n"],
                { type: "text/plain" },
              );
              const path = URL.createObjectURL(file);
              const link = E("a", { href: path, download: "my-writing.txt" });
              link.click();
              setTimeout(() => URL.revokeObjectURL(path), 1000);
            },
          });
          task.append(
            E("h2", { text: project.topic }),
            paper,
            E("div", { class: "controls center" }, [read, download]),
          );
          solution(
            "Read the whole page aloud. Check whether each paragraph helps your reader follow what you saw, what you think, or what happens next.",
          );
          feedback.textContent =
            "★ Your page is ready. You can edit the words or save a copy.";
        }
        function paint() {
          tray.replaceChildren(
            ...phaseOrder.map(([view, label]) => {
              const button = tile(
                label,
                () => choosePhase(view),
                phase === view,
              );
              button.disabled =
                (view === "draft" && !notebookReady()) ||
                (view === "revise" && !readyToReview()) ||
                (view === "page" && !publishReady());
              return button;
            }),
          );
          task.replaceChildren();
          ({
            notes: noteView,
            draft: draftView,
            revise: revisionView,
            page: pageView,
          })[phase]();
        }
        stage.append(
          E("div", { class: "writing-project-heading" }, [
            E("p", { class: "writing-audience", text: project.reader }),
            E("button", {
              class: "writing-restart",
              "aria-label": "Start over",
              title: "Start over",
              text: "↺",
              onclick: restart,
            }),
          ]),
          tray,
          task,
        );
        paint();
      },
    });
  }
})();
