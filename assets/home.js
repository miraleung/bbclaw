(() => {
  const cards = [...document.querySelectorAll(".app-card")],
    E = BabyApps.el;
  const subjects = {
    editor: ["Words", "Writing"],
    emoji: ["Words", "Alphabet"],
    pictogram: ["Words", "Pictures"],
    translate: ["Words", "Translation dictionary"],
    camera: ["Words", "Camera"],
    music: ["Music", "Piano"],
    math: ["Numbers", "Arithmetic"],
    programming: ["Coding", "Robot programming"],
    geometry: ["Numbers", "Geometry"],
    long_division: ["Numbers", "Long division"],
    fractions: ["Numbers", "Fractions"],
    high_school_math: [
      "Numbers",
      "High-school math coordinates graphs probability",
    ],
    algebra: ["Numbers", "Algebra"],
    calculus: ["Numbers", "Calculus"],
    physics: ["Science", "Physics"],
    logic: ["Coding", "Logic gates"],
    quantum: ["Science", "Quantum physics"],
    multivariable: ["Numbers", "Multivariable calculus"],
    differentials: ["Numbers", "Differentials"],
    linear_algebra: ["Numbers", "Linear algebra"],
    statistics: ["Numbers", "Statistics"],
    vectors: ["Numbers", "Vectors"],
    complex_numbers: ["Numbers", "Complex numbers"],
    combinatorics: ["Numbers", "Combinatorics"],
    differential_equations: ["Numbers", "Differential equations"],
  };
  let group = "All";
  cards.forEach((card) => {
    const slug = card.getAttribute("href").split("/")[0].replace("baby_", "");
    const [category, subject] = subjects[slug] || ["All", ""];
    card.dataset.group = category;
    card.dataset.subject = subject;
    const tag = E("span", { class: "subject-label", text: subject });
    card.querySelector("h2").before(tag);
  });
  const search = E("input", {
      type: "search",
      "aria-label": "Find an app",
      placeholder: "Find an adventure or subject…",
    }),
    tabs = E("div", { class: "home-filters", "aria-label": "App categories" }),
    count = E("p", { class: "small-note", role: "status" });
  function filter() {
    const text = search.value.trim().toLowerCase();
    let n = 0;
    cards.forEach((card) => {
      card.hidden =
        !(group === "All" || card.dataset.group === group) ||
        !(card.textContent + " " + card.dataset.subject)
          .toLowerCase()
          .includes(text);
      if (!card.hidden) n++;
    });
    count.textContent = n
      ? n + " adventures to explore"
      : "No matching apps. Try another subject.";
  }
  for (const [key, label] of Object.entries({
    All: "🌈 All",
    Words: "📖 Words",
    Numbers: "🔢 Numbers & shapes",
    Science: "🔬 Science",
    Coding: "🤖 Coding",
    Music: "🎹 Music",
  }))
    tabs.append(
      E("button", {
        text: label,
        "aria-pressed": key === group,
        onclick: (event) => {
          group = key;
          [...tabs.children].forEach((b) =>
            b.setAttribute("aria-pressed", String(b === event.currentTarget)),
          );
          filter();
        },
      }),
    );
  search.oninput = filter;
  const nav = document.querySelector(".app-grid");
  nav.before(E("div", { class: "home-discovery" }, [search, tabs, count]));
  filter();
})();
