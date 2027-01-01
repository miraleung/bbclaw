(() => {
  const E = BabyApps.el,
    nav = document.querySelector(".app-grid");

  const PLAY_META = {
    reader: {
      subject: "Stories & Reading",
      desc: "Curl up with illustrated tales in English, French, and Chinese.",
      tierLabel: "🌱 3–6 → 🧭 7–12",
      levels: ["3-6", "7-12"],
      keywords: "reading stories books phonics fairy tales fables bilingual mandarin french",
    },
    computers: {
      subject: "Computer Architecture",
      desc: "See how tiny switches, cubbies, and fetch-decode cycles think.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "cpu memory cache pipeline branch prediction hardware binary computer science PhD",
    },
    internet: {
      subject: "Computer Networks",
      desc: "Follow numbered postcards zipping across routers and servers.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "packets dns routing tcp congestion anycast networking internet PhD",
    },
    algorithms: {
      subject: "Algorithms",
      desc: "Sort shells, search fast, and find the shortest meadow trail.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "sorting binary search bfs recursion dynamic programming greedy graphs PhD",
    },
    distributed: {
      subject: "Distributed Systems",
      desc: "Keep shared boards, votes, and clocks in sync across homes.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "replication consensus quorum raft paxos crdt vector clocks byzantine PhD",
    },
    learning: {
      subject: "Machine Learning & AI",
      desc: "Train pattern finders with loss, gradients, and smart guesses.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "machine learning artificial intelligence neural network gradient descent backprop attention transformer PhD",
    },
    computation: {
      subject: "Theory of Computation",
      desc: "Build lamp machines, stacks, tapes, and puzzling reductions.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "automata turing machine stack sat complexity entropy reduction discrete math PhD",
    },
    vision: {
      subject: "Computer Vision",
      desc: "Paint pixel mosaics, spot edges, and measure stereo depth.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "pixels edges convolution stereo segmentation camera image processing PhD",
    },
    graphics: {
      subject: "3D Graphics",
      desc: "Project 3D teddy bears onto flat screens with rays and shadows.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "3d triangles rasterizer depth buffer ray tracing shadows antialiasing shaders PhD",
    },
    cad: {
      subject: "3D CAD & Solids",
      desc: "Pull flat squares into 3D solids, hinges, and carved tunnels.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "cad 3d modeling extrusion revolution mesh constraints assembly engineering PhD",
    },
    systems: {
      subject: "Operating Systems",
      desc: "Share one busy kitchen stove across files, pages, and locks.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "operating systems scheduling virtual memory paging files locks kernel deadlock PhD",
    },
    civil: {
      subject: "Civil Engineering",
      desc: "Lock wobbly frames into triangles and guide loads to earth.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "bridges trusses beams loads foundations drainage thermal expansion PhD",
    },
    electricity: {
      subject: "Circuits & Signals",
      desc: "Close bright loops, split parallel lanes, and tame currents.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "circuits voltage current resistance capacitance feedback ohms law signals PhD",
    },
    web: {
      subject: "Web Engineering",
      desc: "Dress pages in HTML, CSS colors, layouts, and tap events.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "html css javascript events dom layout accessibility rendering browser PhD",
    },
    backend: {
      subject: "Backend & Databases",
      desc: "Serve café orders safely with queues, indexes, and commits.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "database sql index b-tree transactions queues backpressure api server PhD",
    },
    linux: {
      subject: "Linux & OS",
      desc: "Hop through folders, pipe small tools, and check permissions.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "linux shell directories pipes permissions processes symlinks mounts unix PhD",
    },
    terminals: {
      subject: "Shell & Terminals",
      desc: "Punch bit cards, run batch jobs, and watch live echoes return.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "shell terminal cli tty echo punch cards hamming coding PhD",
    },
    geometry_lab: {
      subject: "Geometry & Topology",
      desc: "Measure turns, stretch rubber rings, and curve on round globes.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "geometry math angles triangles congruence similarity pythagoras geodesics topology curvature euler PhD",
    },
    writing: {
      subject: "Writing & Rhetoric",
      desc: "Order lively stories, weigh evidence, and sharpen every claim.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "writing essay rhetoric claims evidence counterargument revision synthesis PhD",
    },
    music_theory: {
      subject: "Music Theory",
      desc: "Clap steady pulses, pluck octaves, and stack sunny triads.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "music rhythm pulse octaves intervals triads chords harmonics acoustics PhD",
    },
    biology: {
      subject: "Biology & Genetics",
      desc: "Follow thirsty roots, solar leaves, DNA, and meadow webs.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "biology cells photosynthesis dna genetics hardy-weinberg osmosis ecology PhD",
    },
    medicine: {
      subject: "Medicine & Physiology",
      desc: "Ride fresh air, beating hearts, reflexes, and fair trials.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "medicine anatomy physiology heart lungs bayes pharmacokinetics action potential PhD",
    },
    law: {
      subject: "Law & Evidence",
      desc: "Match clues, question witnesses, and test fair playground rules.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "law evidence jury appeals precedent proof rhetoric logic PhD",
    },
    physical: {
      subject: "Physics",
      desc: "Glide hockey pucks, race marbles, and bounce laser clocks.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "physics mechanics inertia energy momentum waves heat relativity optics uncertainty PhD",
    },
    boolean: {
      subject: "Boolean & Digital Logic",
      desc: "Flip switches, wire AND/NOT gates, and solve logic clues.",
      tierLabel: "🌱 3–6 → 🔬 PhD",
      levels: ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      keywords: "boolean digital logic gates binary truth table unification resolution sat PhD",
    },
    drawing: {
      subject: "Drawing Studio",
      desc: "Splash bright crayons, mirror butterflies, and stamp stars.",
      tierLabel: "🌱 3–6 → 🧭 7–12",
      levels: ["3-6", "7-12"],
      keywords: "art paint draw colors mirror symmetry stamps creative",
    },
    clock: {
      subject: "Telling Time",
      desc: "Spin clock hands to tell time in English, French, and Chinese.",
      tierLabel: "🌱 3–6 → 🧭 7–12",
      levels: ["3-6", "7-12"],
      keywords: "clock time hours minutes math bilingual",
    },
    alphabet: {
      subject: "Alphabet & Phonics",
      desc: "Match cozy sounds, trace letters, and spell early words.",
      tierLabel: "🌱 3–6 → 🧭 7–12",
      levels: ["3-6", "7-12"],
      keywords: "letters abc phonics tracing spelling reading",
    },
    hanzi: {
      subject: "Chinese Characters",
      desc: "Brush stroke-by-stroke Chinese characters and look up meanings.",
      tierLabel: "🌱 3–6 → 🧭 7–12",
      levels: ["3-6", "7-12"],
      keywords: "chinese mandarin cantonese hanzi strokes characters calligraphy dictionary",
    },
    mandarin: {
      subject: "Mandarin Sentences",
      desc: "Piece together playful Chinese sentences and hear them spoken.",
      tierLabel: "🌱 3–6 → 🧭 7–12",
      levels: ["3-6", "7-12"],
      keywords: "chinese mandarin cantonese grammar sentences pinyin speaking",
    },
    bricks: {
      subject: "Block Building",
      desc: "Snap colorful bricks onto studded boards from cozy blueprints.",
      tierLabel: "🌱 3–6 → 🧭 7–12",
      levels: ["3-6", "7-12"],
      keywords: "blocks lego blueprints spatial building creative",
    },
  };

  const catalog = {
    reader: { title: "Story Shelf", icon: "📚", category: "Words" },
    ...PlayCatalog,
  };
  for (const [id, app] of Object.entries(catalog)) {
    const path =
      id === "reader" ? "baby_reader/index.html" : "play/index.html?app=" + id;
    const meta = PLAY_META[id];
    const children = [
      E("span", { class: "card-icon", "aria-hidden": true, text: app.icon }),
      E("h2", { text: app.title }),
    ];
    if (meta?.desc) children.push(E("p", { text: meta.desc }));
    nav.append(
      E("a", { class: "app-card", href: path, "data-id": id }, children),
    );
  }

  const cards = [...nav.children];
  const subjects = {
    editor: [
      "Words",
      "Writing",
      "🌱 3–6 → 🧭 7–12",
      ["3-6", "7-12"],
      "typing spelling phonics words mandarin cantonese french",
    ],
    emoji: [
      "Words",
      "Alphabet & Vocabulary",
      "🌱 3–6 → 🧭 7–12",
      ["3-6", "7-12"],
      "alphabet safari words animals english french mandarin cantonese",
    ],
    pictogram: [
      "Words",
      "Picture Words",
      "🌱 3–6 → 🧭 7–12",
      ["3-6", "7-12"],
      "pictures vocabulary words phrases english french chinese",
    ],
    translate: [
      "Words",
      "Translation & Dictionary",
      "🌱 3–6 → 🧭 7–12",
      ["3-6", "7-12"],
      "translate dictionary english french mandarin cantonese",
    ],
    camera: [
      "Words",
      "Camera OCR & Words",
      "🌱 3–6 → 🧭 7–12",
      ["3-6", "7-12"],
      "camera ocr photos read text translate",
    ],
    music: [
      "Music",
      "Piano & Theory",
      "🌱 3–6 → 📐 HS",
      ["3-6", "7-12", "hs"],
      "piano keyboard chords scales melody left right hands",
    ],
    math: [
      "Numbers",
      "Arithmetic",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math counting addition subtraction numberblocks place value modular arithmetic PhD",
    ],
    programming: [
      "Coding",
      "Block Coding",
      "🌱 3–6 → 📐 HS",
      ["3-6", "7-12", "hs"],
      "robot programming blocks loops variables functions",
    ],
    robotics: [
      "Coding",
      "Robotics Engineering",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "robotics engineering pid control arm kinematics a* slam kalman navigation PhD",
    ],
    coding: [
      "Coding",
      "Blocks, Python & Lisp",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "coding scratch blocks python lisp racket programming parentheses ast lambda PhD",
    ],
    vim: [
      "Coding",
      "Vim & Vim-Golf",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "vim modal editor hjkl vim-golf shortcuts coding text editing PhD",
    ],
    geometry: [
      "Numbers",
      "Geometry",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math geometry shapes polygons symmetry pythagoras compass trigonometry topology curvature PhD",
    ],
    long_division: [
      "Numbers",
      "Long Division",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math division remainders decimal polynomial division gcd euclidean PhD",
    ],
    fractions: [
      "Numbers",
      "Fractions & Ratios",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math fractions ratio percent decimal proportion slices farey p-adic PhD",
    ],
    high_school_math: [
      "Numbers",
      "High-School Math & Precalc",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math high school coordinates graphs linear probability precalc precalculus trig trigonometry quadratic polynomial logarithm conic PhD",
    ],
    algebra: [
      "Numbers",
      "Algebra",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math algebra equations balance variables quadratic polynomial logarithm systems galois rings PhD",
    ],
    calculus: [
      "Numbers",
      "Calculus",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math calculus derivative integral slope tangent riemann area lebesgue euler-lagrange PhD",
    ],
    physics: [
      "Science",
      "Physics",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "physics motion ramp friction force energy mechanics relativity PhD",
    ],
    logic: [
      "Coding",
      "Logic Gates",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "boolean digital logic gates AND OR XOR NAND NOR truth table PhD",
    ],
    quantum: [
      "Science",
      "Quantum Physics",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "quantum physics wave interference superposition qubit phase PhD",
    ],
    multivariable: [
      "Numbers",
      "Multivariable Calculus",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math multivariable calculus gradient contour partial derivatives hill PhD",
    ],
    differentials: [
      "Numbers",
      "Differentials & Taylor",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math differentials tangent taylor approximation error derivative forms stokes PhD",
    ],
    linear_algebra: [
      "Numbers",
      "Linear Algebra",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math linear algebra matrix determinant eigenvalue stretch shear rotation PhD",
    ],
    statistics: [
      "Numbers",
      "Statistics & Probability",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math statistics probability mean median variance histogram bayes normal distribution causal mcmc PhD",
    ],
    vectors: [
      "Numbers",
      "Vectors",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math vectors arrows addition magnitude dot product tensors PhD",
    ],
    complex_numbers: [
      "Numbers",
      "Complex Numbers",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math complex numbers imaginary argand plane polar euler rotation riemann zeta PhD",
    ],
    combinatorics: [
      "Numbers",
      "Combinatorics",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math combinatorics counting permutations combinations probability pascal ramsey PhD",
    ],
    differential_equations: [
      "Numbers",
      "Differential Equations",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "math differential equations ode pde exponential growth decay euler slope field PhD",
    ],
    circuits: [
      "Science",
      "Circuits & SPICE",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "circuits electronics diodes resistors voltage current spice PhD",
    ],
    electrical: [
      "Science",
      "Electrical Engineering",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "electrical engineering fields motors fourier filters rf smart grid PhD",
    ],
    mechanical: [
      "Science",
      "Mechanical Engineering",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "mechanical engineering levers gears trusses thermodynamics vibration fem PhD",
    ],
    civil: [
      "Science",
      "Civil Engineering",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "civil engineering structures bridges arches dams foundations seismic PhD",
    ],
    cars: [
      "Science",
      "Car Maintenance & EV",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "car maintenance repair engine brakes hybrid electric vehicles torque PhD",
    ],
    self_driving: [
      "Coding",
      "Self-Driving Cars",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "self-driving autonomous vehicles lidar sensors pure pursuit slam safety PhD",
    ],
    survival: [
      "Science",
      "Wilderness & Survival",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "basic survival skills water filter knots navigation fire thermoregulation PhD",
    ],
    rl: [
      "Coding",
      "Reinforcement Learning",
      "🌱 3–6 → 🔬 PhD",
      ["3-6", "7-12", "hs", "ug", "ms", "phd"],
      "reinforcement learning AI robot training mdp bellman q-learning ppo rlhf PhD",
    ],
  };

  let group = "All";
  let level = "all";

  const cleanTierRange = (raw) =>
    String(raw || "3–6 → PhD")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, "")
      .replace(/\s+/g, " ")
      .trim();

  cards.forEach((card) => {
    const href = card.getAttribute("href") || "";
    const slug = href.includes("mode=robotics")
      ? "robotics"
      : href.split("/")[0].replace("baby_", "");
    const id = card.dataset.id;
    const playMeta = id ? PLAY_META[id] : null;
    const staticMeta = subjects[slug];
    const [category, subject, tierLabel, levels, keywords] = staticMeta
      ? staticMeta
      : [
          catalog[id].category,
          playMeta?.subject || id.replaceAll("_", " "),
          playMeta?.tierLabel || "3–6 → PhD",
          playMeta?.levels || ["3-6", "7-12", "hs", "ug", "ms", "phd"],
          playMeta?.keywords || "",
        ];
    card.dataset.group = category;
    card.dataset.subject = subject;
    card.dataset.levels = levels.join(",");
    card.dataset.keywords = keywords;

    card.append(
      E("span", {
        class: "card-tier-foot",
        text: cleanTierRange(tierLabel),
      }),
    );
  });

  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const search = E("input", {
      type: "search",
      "aria-label": "Find an app",
      placeholder: "Find a subject, skill, or level (e.g. precalc, trig, operating systems, PhD)…",
    }),
    tabs = E("div", {
      class: "home-filters",
      role: "group",
      "aria-label": "App categories",
    }),
    levelTabs = E("div", {
      class: "home-level-filters",
      role: "group",
      "aria-label": "Filter by age or level",
    }),
    count = E("p", { class: "small-note", role: "status" });

  function filter() {
    const query = norm(search.value);
    let n = 0;
    cards.forEach((card) => {
      const groupMatch = group === "All" || card.dataset.group === group;
      const levelMatch =
        level === "all" ||
        (card.dataset.levels || "").split(",").includes(level);
      const haystack = norm(
        card.textContent +
          " " +
          card.dataset.subject +
          " " +
          (card.dataset.keywords || ""),
      );
      const searchMatch = !query || haystack.includes(query);
      card.hidden = !(groupMatch && levelMatch && searchMatch);
      if (!card.hidden) n++;
    });
    count.textContent = n
      ? n + " adventures"
      : "No matching apps. Try another subject or level.";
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
        type: "button",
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

  for (const [key, label] of [
    ["all", "All Levels"],
    ["3-6", "🌱 3–6"],
    ["7-12", "🧭 7–12"],
    ["hs", "📐 HS"],
    ["ug", "🎓 UG"],
    ["ms", "⚙️ MS"],
    ["phd", "🔬 PhD"],
  ])
    levelTabs.append(
      E("button", {
        type: "button",
        class: "level-pill",
        "data-level": key,
        text: label,
        "aria-pressed": key === level,
        onclick: (event) => {
          level = key;
          [...levelTabs.children].forEach((b) =>
            b.setAttribute("aria-pressed", String(b === event.currentTarget)),
          );
          filter();
        },
      }),
    );

  search.oninput = filter;
  const discovery = E("div", { class: "home-discovery" }, [
    search,
    tabs,
    levelTabs,
    count,
  ]);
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
