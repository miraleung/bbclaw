(() => {
  const B = BabyApps,
    E = B.el;
  const octave = E("select", { id: "octave" });
  [3, 4, 5].forEach((n) =>
    octave.append(E("option", { value: n, text: "Octave " + n })),
  );
  octave.value = B.load("octave", 4);
  octave.onchange = () => B.save("octave", Number(octave.value));
  const settings = E("div", {}, [
    E("label", { for: "octave", text: "Pitch" }),
    octave,
  ]);
  const { main } = B.shell({
    title: "Little Piano",
    icon: "🎹",
    subtitle: "Tap a rainbow key. Make a happy little melody.",
    settings,
    help: "Dots mark notes in the selected key and scale. Play with fingers or use A S D F G H J K for the white notes C D E F G A B C. W E T Y U play the black notes. Hold several notes together for a chord. Try the star song, then copy its notes. Changing octave makes the piano higher or lower. Choose one of three songs. Teach me lights the next key and waits until you play it. For the higher octave, use Z X C V B N M and comma for white keys. Use 1 2 4 5 6 for its black keys. These rows work in both ranges. No hidden shortcuts.",
  });
  const pitchClasses = [
    "C",
    "C♯",
    "D",
    "D♯",
    "E",
    "F",
    "F♯",
    "G",
    "G♯",
    "A",
    "A♯",
    "B",
    "C",
  ];
  const names = Array.from({ length: 49 }, (_, i) => pitchClasses[i % 12]);
  function menu(label, choices) {
    const node = E("select", { "aria-label": label });
    choices.forEach(([value, text]) =>
      node.append(E("option", { value, text })),
    );
    return node;
  }
  const span = menu("Keyboard range", [
    [2, "Two octaves"],
    [4, "Four octaves"],
  ]);
  const tonic = menu(
    "Key",
    pitchClasses.slice(0, 12).map((name, i) => [i, "Key of " + name]),
  );
  const scale = menu("Scale", [
    ["major", "Major"],
    ["minor", "Natural minor"],
  ]);
  // Two independent rows allow chords across octaves. K and Z share C5
  // (when the starting pitch is C4); each press still has its own voice ID.
  const lowerKeys = ["a","w","s","e","d","f","t","g","y","h","u","j","k"];
  const upperKeys = ["z","1","x","2","c","v","4","b","5","n","6","m",","];
  const keyboardNotes = new Map([
    ...lowerKeys.map((key,note)=>[key,note]),
    ...upperKeys.map((key,note)=>[key,note+12]),
  ]);
  const keyLabels=names.map((_,note)=>[...keyboardNotes].filter(([,i])=>i===note).map(([key])=>key.toUpperCase()).join(" / "));
  const colors = [
    "#ef8d7d",
    "#edb777",
    "#f2c560",
    "#e0d673",
    "#b9d688",
    "#89c9ab",
    "#83c4c7",
    "#8bb8dd",
    "#afa7dd",
    "#d4a2d1",
    "#e4acbd",
    "#eead95",
    "#ef8d7d",
  ];
  const orb = E("div", { class: "note-orb", "aria-live": "polite", text: "♪" }),
    piano = E("div", { class: "piano", "aria-label": "Piano keyboard" });
  let context;
  const sounds = new Map(),
    buttons = [],
    pointerNotes = new Map();
  function start(note, id) {
    stop(id);
    if (learning && id !== "song") {
      if (note === song[learnIndex]) {
        learnIndex++;
        if (learnIndex === song.length) {
          learning = false;
          practice.setAttribute("aria-pressed", "false");
          B.status("🌟 You played the whole melody!");
        }
        highlightLesson();
      } else B.status("Try the glowing " + names[song[learnIndex]] + " key.");
    }
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      context.resume();
      const baseOct =
          Number(span.value) === 4
            ? Math.min(Number(octave.value), 3)
            : Number(octave.value),
        midi = Math.min(96, baseOct * 12 + 12 + note),
        frequency = 440 * 2 ** ((midi - 69) / 12),
        gain = context.createGain(),
        osc = context.createOscillator(),
        osc2 = context.createOscillator(),
        g2 = context.createGain();
      osc.type = "triangle";
      osc.frequency.value = frequency;
      osc2.type = "sine";
      osc2.frequency.value = frequency * 2;
      g2.gain.value = 0.28;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.22, context.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.09, context.currentTime + 0.35);
      osc.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc2.start();
      sounds.set(id, { osc, osc2, gain, note });
      buttons[note].classList.add("playing");
      orb.textContent = names[note];
      orb.style.background = colors[note % 12];
    } catch {
      B.status("Audio is unavailable in this browser.");
    }
  }
  function stop(id) {
    const sound = sounds.get(id);
    if (!sound) return;
    sounds.delete(id);
    sound.gain.gain.cancelScheduledValues(context.currentTime);
    sound.gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.04);
    sound.osc.stop(context.currentTime + 0.2);
    sound.osc2?.stop(context.currentTime + 0.2);
    if (![...sounds.values()].some((s) => s.note === sound.note))
      buttons[sound.note].classList.remove("playing");
  }
  let white = 0;
  names.forEach((name, i) => {
    const black = name.includes("♯");
    const key = E(
      "button",
      {
        class: "piano-key " + (black ? "black" : "white"),
        "aria-label": name + ", keyboard " + keyLabels[i],
        style: "--note-color:" + colors[i % 12],
      },
      [
        E("span", { text: name }),
        E("small", { text: keyLabels[i] }),
      ],
    );
    key.dataset.white = white;
    if (!black) white++;
    key.onpointerdown = (e) => {
      e.preventDefault();
      key.setPointerCapture(e.pointerId);
      pointerNotes.set(e.pointerId, i);
      start(i, "pointer" + e.pointerId);
    };
    const release = (e) => {
      stop("pointer" + e.pointerId);
      pointerNotes.delete(e.pointerId);
    };
    key.onpointerup = release;
    key.onpointercancel = release;
    key.onlostpointercapture = release;
    // Assistive technology invokes click without a pointer event.
    key.onclick = (e) => {
      if (e.detail === 0 && !e.pointerType) {
        start(i, "accessible");
        setTimeout(() => stop("accessible"), 450);
      }
    };
    buttons.push(key);
    piano.append(key);
  });
  function layout() {
    const limit = Number(span.value) * 12;
    const whites = (limit * 7) / 12 + 1;
    const degrees =
      scale.value === "major" ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];
    piano.classList.toggle("four-oct", Number(span.value) === 4);
    buttons.forEach((key, i) => {
      key.hidden = i > limit;
      key.classList.toggle(
        "scale-note",
        degrees.includes((i - Number(tonic.value) + 12) % 12),
      );
      if (key.classList.contains("black")) {
        key.style.width = 60 / whites + "%";
        key.style.left = (100 * (key.dataset.white - 0.3)) / whites + "%";
      }
    });
  }
  [span, tonic, scale].forEach(
    (node) =>
      (node.onchange = () => {
        layout();
        if (typeof refreshSong === "function") refreshSong();
      }),
  );
  layout();
  document.addEventListener("keydown", (e) => {
    if (
      e.target.matches("input,select,textarea") ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    const key = e.key.toLowerCase();
    const note = keyboardNotes.get(key);
    if (note === undefined) return;
    e.preventDefault();
    if (!e.repeat) start(note, "key" + key);
  });
  document.addEventListener("keyup", (e) => stop("key" + e.key.toLowerCase()));
  const songs = {
    twinkle: {
      name: "⭐ Twinkle",
      notes: [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0],
      beats: [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2],
    },
    mary: {
      name: "🐑 Mary’s little lamb",
      notes: [
        4, 2, 0, 2, 4, 4, 4, 2, 2, 2, 4, 7, 7, 4, 2, 0, 2, 4, 4, 4, 4, 2, 2, 4,
        2, 0,
      ],
      beats: [
        1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
        1, 2,
      ],
    },
    row: {
      name: "⛵ Row your boat",
      notes: [
        0, 0, 0, 2, 4, 4, 2, 4, 5, 7, 12, 12, 12, 7, 7, 7, 4, 4, 4, 0, 0, 0, 7,
        5, 4, 2, 0,
      ],
      beats: [
        1.5, 1.5, 1, 0.5, 1.5, 1, 0.5, 1, 0.5, 2, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5,
        0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 0.5, 1, 0.5, 2,
      ],
    },
    frere: {
      name: "🔔 Frère Jacques",
      notes: [0, 2, 4, 0, 0, 2, 4, 0, 4, 5, 7, 4, 5, 7],
      beats: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2],
    },
    ode: {
      name: "🎵 Ode to Joy",
      notes: [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2],
      beats: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 0.5, 2],
    },
    birthday: {
      name: "🎂 Happy Birthday",
      notes: [0, 0, 2, 0, 5, 4, 0, 0, 2, 0, 7, 5],
      beats: [0.75, 0.25, 1, 1, 1, 2, 0.75, 0.25, 1, 1, 1, 2],
    },
    london: {
      name: "🌉 London Bridge",
      notes: [7, 9, 7, 5, 4, 5, 7, 2, 4, 5, 4, 5, 7],
      beats: [1.5, 0.5, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2],
    },
    jasmine: {
      name: "🌼 茉莉花 Jasmine Flower",
      notes: [4, 4, 7, 9, 12, 12, 9, 7, 7, 9, 7, 4, 2, 4, 7, 4],
      beats: [1, 0.5, 0.5, 1, 0.5, 0.5, 1, 2, 1, 0.5, 0.5, 1, 1, 1, 1, 2],
    },
  };
  const majorIntervals = [0, 2, 4, 5, 7, 9, 11];
  const minorIntervals = [0, 2, 3, 5, 7, 8, 10];
  function transposeNote(cMajorSemi) {
    const oct = Math.floor(cMajorSemi / 12);
    const pc = ((cMajorSemi % 12) + 12) % 12;
    const deg = majorIntervals.indexOf(pc);
    const mapped =
      deg >= 0 && scale.value === "minor" ? minorIntervals[deg] : pc;
    const limit = Number(span.value) * 12;
    let out = oct * 12 + mapped + Number(tonic.value);
    while (out > limit) out -= 12;
    return Math.max(0, out);
  }
  let song = songs.twinkle.notes.map(transposeNote),
    songBeats = songs.twinkle.beats;
  function refreshSong() {
    stopSong();
    const raw = songs[songChoice.value];
    song = raw.notes.map(transposeNote);
    songBeats = raw.beats;
    steps.replaceChildren(...song.map((n) => E("span", { text: names[n] })));
    learnIndex = 0;
    highlightLesson();
  }
  const songChoice = E("select", { "aria-label": "Choose a song" });
  Object.entries(songs).forEach(([value, song]) =>
    songChoice.append(E("option", { value, text: song.name })),
  );
  const practice = E("button", {
    text: "👆 Teach me",
    "aria-pressed": "false",
    onclick: () => {
      stopSong();
      learning = !learning;
      learnIndex = 0;
      practice.setAttribute("aria-pressed", String(learning));
      highlightLesson();
    },
  });
  let learning = false,
    learnIndex = 0;
  function highlightLesson() {
    buttons.forEach((b) => b.classList.remove("next-note"));
    if (learning) {
      buttons[song[learnIndex]].classList.add("next-note");
      B.status("Tap the glowing " + names[song[learnIndex]] + " key.");
    }
  }
  songChoice.onchange = refreshSong;
  let songTimer = null,
    step = 0;
  const steps = E(
    "div",
    { class: "song-steps" },
    song.map((n) => E("span", { text: names[n] })),
  );
  function stopSong() {
    clearTimeout(songTimer);
    songTimer = null;
    stop("song");
    steps
      .querySelectorAll(".active")
      .forEach((n) => n.classList.remove("active"));
  }
  function playSong() {
    stopSong();
    learning = false;
    practice.setAttribute("aria-pressed", "false");
    highlightLesson();
    step = 0;
    function next() {
      if (step >= song.length) {
        stopSong();
        return;
      }
      steps
        .querySelectorAll(".active")
        .forEach((n) => n.classList.remove("active"));
      steps.children[step].classList.add("active");
      start(song[step], "song");
      const duration = Math.round((songBeats?.[step] || 1) * 420);
      step++;
      songTimer = setTimeout(() => {
        stop("song");
        songTimer = setTimeout(next, 100);
      }, duration);
    }
    next();
  }
  main.append(
    E("div", { class: "controls center" }, [span, tonic, scale]),
    E("div", { class: "music-stage" }, [orb, piano]),
    E("div", { class: "controls center" }, [
      songChoice,
      practice,
      E("button", {
        class: "primary",
        text: "▶ Play song",
        onclick: playSong,
      }),
      E("button", { text: "■ Stop song", onclick: stopSong }),
    ]),
    steps,
    E("p", {
      id: "status",
      role: "status",
      class: "status",
      text: "Lower octave: A S D F G H J K · Upper octave: Z X C V B N M ,",
    }),
  );
  window.addEventListener("blur", () => {
    stopSong();
    [...sounds.keys()].forEach(stop);
  });
  window.addEventListener("pagehide", () => {
    stopSong();
    [...sounds.keys()].forEach(stop);
    context?.close();
  });
})();
