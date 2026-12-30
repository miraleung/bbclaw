(() => {
  const E = BabyApps.el,
    nav = document.querySelector(".app-grid");
  const catalog = {
    reader: { title: "Story Shelf", icon: "📚", category: "Words" },
    ...PlayCatalog,
  };
  for (const [id, app] of Object.entries(catalog)) {
    const path =
      id === "reader" ? "baby_reader/index.html" : "play/index.html?app=" + id;
    nav.append(
      E("a", { class: "app-card", href: path, "data-id": id }, [
        E("span", { class: "card-icon", "aria-hidden": true, text: app.icon }),
        E("h2", { text: app.title }),
      ]),
    );
  }
  const cards = [...nav.children];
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
    circuits: ["Science", "Circuits"],
    electrical: ["Science", "Electrical engineering"],
    mechanical: ["Science", "Mechanical engineering"],
    civil: ["Science", "Civil engineering"],
    cars: ["Science", "Car maintenance & repair"],
    self_driving: ["Coding", "Self-driving cars"],
    survival: ["Science", "Basic survival skills"],
    rl: ["Coding", "Reinforcement learning AI robot training"],
  };
  let group = "All";
  cards.forEach((card) => {
    const slug = card.getAttribute("href").split("/")[0].replace("baby_", "");
    const [category, subject] = subjects[slug] || [
      catalog[card.dataset.id].category,
      card.dataset.id.replaceAll("_", " "),
    ];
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
      ? n + " adventures"
      : "No matching apps. Try another subject.";
  }
  for (const [key, label] of Object.entries({
    All: "🌈 All",
    Words: "📖 Words",
    Numbers: "🔢 Numbers & shapes",
    Science: "🔬 Science",
    Coding: "🤖 Coding",
    Arts: "🎨 Make",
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
  const discovery = E("div", { class: "home-discovery" }, [search, tabs, count]);
  nav.before(discovery);
  filter();
  if (BabyApps.offline) {
    const offlineStatus = E("span", {
      class: "offline-home-status",
      role: "status",
      text: "",
    });
    const offlineBtn = E("button", {
      type: "button",
      class: "offline-home-btn",
      text: "⬇ Save all offline",
      hidden: "",
      onclick: async () => {
        offlineBtn.disabled = true;
        await BabyApps.offline.downloadAll({ persist: true });
        syncOffline();
      },
    });
    const wrap = E("div", { class: "offline-home-wrap" }, [
      offlineStatus,
      offlineBtn,
    ]);
    discovery.append(wrap);
    async function syncOffline(known = null) {
      const st = known || (await BabyApps.offline.getStatus());
      offlineStatus.textContent = BabyApps.offline.formatSummary(st);
      const complete =
        st.appReady && st.totalData > 0 && st.cachedData >= st.totalData;
      offlineBtn.hidden = !st.supported || !st.online || complete;
      offlineBtn.disabled = Boolean(st.warming);
      offlineBtn.textContent = st.warming
        ? "Saving offline…"
        : "⬇ Save all offline";
    }
    document.addEventListener("babyofflinestatus", (event) =>
      syncOffline(event.detail),
    );
    window.addEventListener("online", () => syncOffline());
    window.addEventListener("offline", () => syncOffline());
    syncOffline();
  }
})();
