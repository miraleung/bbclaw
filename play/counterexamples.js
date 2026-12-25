// Construct a witness to a false universal claim. A property only applies
// within its stated population, so an irrelevant object cannot refute it.
(() => {
  const cases = [
    [
      "writing",
      "Revise an overstatement",
      "Every bird in our notes flew during its observation.",
      "🐦 Bird",
      "🐿️ Squirrel",
      "Flew",
      "Only walked",
      "The notes include a bird that walked. Say “some birds flew” if the notes also show a flying bird.",
    ],
    [
      "law",
      "Find the rule violation",
      "In this pretend park, every wheeled toy at the gate must be carried.",
      "🛴 Wheeled toy",
      "🧸 Soft toy",
      "Carried",
      "Rolled",
      "Only wheeled toys fall under this rule. One rolled through the gate violates the condition.",
    ],
    [
      "boolean",
      "Disprove an implication",
      "Every orange switch that is on has its lamp lit.",
      "🟠 Switch on",
      "⚪ Switch off",
      "💡 Lit",
      "🌑 Dark",
      "An implication is false exactly when its condition holds and its conclusion fails.",
    ],
    [
      "computation",
      "Language inclusion witness",
      "Every string ending in A has an even number of B beads.",
      "🅰️ Ends in A",
      "🅱️ Ends in B",
      "Even B count",
      "Odd B count",
      "BA is one witness. It belongs to the first language and lies outside the second.",
    ],
    [
      "distributed",
      "Find a stale read",
      "Every read after a completed write returns the new value. There are no other writes.",
      "📨 After write",
      "⏳ Before write",
      "New value",
      "Old value",
      "A stale read after completion rules out a linearizable history in this one-write example.",
    ],
    [
      "backend",
      "Test an API contract",
      "Every accepted order has a receipt.",
      "✅ Accepted",
      "🚫 Rejected",
      "🧾 Receipt",
      "Empty inbox",
      "One accepted order without a receipt breaks the stated postcondition.",
    ],
    [
      "web",
      "Check an accessible name",
      "Every interactive icon in this mock page has an accessible name.",
      "🖱️ Interactive",
      "🌸 Decorative",
      "Named",
      "Unnamed",
      "An interactive icon with no accessible name fails this check. A decorative image has a different role.",
    ],
    [
      "learning",
      "Find a false negative",
      "The classifier finds every actual pear.",
      "🍐 Pear",
      "🍎 Apple",
      "Called pear",
      "Called apple",
      "A missed real pear is a false negative. It lowers recall even if false alarms are rare.",
    ],
    [
      "medicine",
      "Audit a toy screening claim",
      "The toy sorter flags every cracked block.",
      "🧱 Cracked",
      "🟫 Intact",
      "🚩 Flagged",
      "No flag",
      "A cracked block without a flag is a missed positive. A single miss disproves perfect sensitivity on this tray.",
    ],
    [
      "biology",
      "Check the notebook",
      "Every watered seed in this notebook sprouted.",
      "💧 Watered",
      "☀️ Dry",
      "🌱 Sprouted",
      "Still a seed",
      "A watered seed that stayed dormant disproves this claim about the observations. The cause needs another experiment.",
    ],
    [
      "civil",
      "Reject a design claim",
      "Every model bridge tested with three weights stayed straight.",
      "🧱 Three weights",
      "🪶 One weight",
      "Straight",
      "Bent",
      "A bent bridge under the specified load defeats the claim. A lighter test asks a different question.",
    ],
    [
      "vision",
      "Inspect a segmentation mask",
      "Every true leaf pixel was included in the mask.",
      "🍃 Leaf pixel",
      "🪵 Bark pixel",
      "Inside mask",
      "Outside mask",
      "A leaf pixel outside the predicted mask is a false negative in the segmentation.",
    ],
    [
      "internet",
      "Check a delivery promise",
      "Every acknowledged parcel has reached the destination in this toy protocol.",
      "📬 Acknowledged",
      "✉️ Unacknowledged",
      "Delivered",
      "Missing",
      "Acknowledgement alone proves delivery only when the protocol gives it that meaning.",
    ],
    [
      "algorithms",
      "Falsify a sorting claim",
      "Every output of this sorter is in ascending order.",
      "⚙️ Sorter output",
      "📥 Unsorted input",
      "1, 2, 3",
      "1, 3, 2",
      "The adjacent pair 3, 2 is an inversion. An inversion in the output disproves sortedness.",
    ],
    [
      "systems",
      "Audit a scheduler",
      "Every ready task in this trace runs within two ticks.",
      "🟢 Ready",
      "💤 Blocked",
      "Ran in time",
      "Still waiting",
      "A ready task waiting longer than the bound refutes the bound. A finite trace cannot establish starvation forever.",
    ],
    [
      "electricity",
      "Test an ideal lamp",
      "Every complete loop with a working cell and lamp lights up in this model.",
      "🔗 Complete loop",
      "✂️ Open loop",
      "💡 Lit",
      "Dark",
      "A dark complete loop contradicts the prediction. Check assumptions about the components and connections.",
    ],
    [
      "geometry_lab",
      "Test a shape classifier",
      "Every tile labeled square has four equal sides.",
      "🟪 Labeled square",
      "🔷 Other label",
      "Equal sides",
      "Unequal sides",
      "Unequal sides rule out a square. Equal sides alone do not establish four right angles.",
    ],
    [
      "music_theory",
      "Audit a major triad label",
      "Every chord labeled major here has a major third above its root.",
      "🎹 Major label",
      "🎹 Minor label",
      "4 semitones",
      "3 semitones",
      "A root-to-third distance of three semitones contradicts a major-triad label.",
    ],
    [
      "graphics",
      "Audit a depth test",
      "Every fragment farther than the stored depth fails this strict nearer-wins test.",
      "🏔️ Farther",
      "🌼 Nearer",
      "Discarded",
      "Painted",
      "A farther fragment that gets painted is a counterexample to the specified depth test.",
    ],
    [
      "cad",
      "Test a solid intersection",
      "Every voxel kept in the intersection belongs to both solids.",
      "🟩 Kept voxel",
      "⬜ Discarded",
      "In both",
      "Only in A",
      "An intersection contains only shared material. Keeping an A-only voxel violates the operation.",
    ],
    [
      "linux",
      "Check a file filter",
      "Every path printed by this filter ends in .txt.",
      "📄 Printed path",
      "📂 Skipped path",
      "note.txt",
      "photo.png",
      "One printed PNG falsifies the extension guarantee. This checks path text, without inspecting file contents.",
    ],
    [
      "computers",
      "Audit a memory trace",
      "Every read of cell A after its only write returns 7.",
      "📦 Read A",
      "📦 Read B",
      "Returned 7",
      "Returned 2",
      "A different value from the same cell contradicts the memory model when no intervening write occurred.",
    ],
    [
      "terminals",
      "Audit punched records",
      "Every card in this even-parity batch has an even number of holes.",
      "🗃️ In batch",
      "📦 Other batch",
      "Two holes",
      "Three holes",
      "An odd hole count violates even parity. Two flipped positions can preserve parity.",
    ],
    [
      "physical",
      "Test a constant-speed claim",
      "Every one-second interval in this toy's recorded run covered two squares.",
      "⏱️ One second",
      "⌛ Two seconds",
      "Two squares",
      "One square",
      "A single one-second interval covering one square contradicts the stated constant speed.",
    ],
  ];
  for (const [
    subject,
    name,
    claim,
    inside,
    outside,
    passes,
    fails,
    why,
  ] of cases) {
    (Experiments[subject] ||= []).push({
      name,
      play: ({ E, stage, feedback, solution, shuffle }) => {
        const records = shuffle([
          [inside, passes],
          [inside, fails],
          [outside, passes],
          [outside, fails],
        ]);
        const notebook = E("div", { class: "witness-page" });
        const clue = E("p", {
          text: "Tap the observation that breaks the claim.",
        });
        for (const [item, result] of records) {
          const card = E(
            "button",
            {
              onclick: () => {
                for (const sibling of notebook.children)
                  sibling.setAttribute(
                    "aria-pressed",
                    String(sibling === card),
                  );
                feedback.textContent =
                  item !== inside
                    ? "That observation is outside the group in the claim."
                    : result === passes
                      ? "That example fits the claim. Look for an exception."
                      : "★ " + why;
              },
            },
            [E("strong", { text: item }), E("span", { text: result })],
          );
          notebook.append(card);
        }
        stage.append(E("h2", { text: claim }), clue, notebook);
        solution(inside + " · " + fails + "\n" + why);
      },
    });
  }
})();
