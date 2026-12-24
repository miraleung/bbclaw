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
    help: "Play with fingers or use A S D F G H J K for the white notes C D E F G A B C. W E T Y U play the black notes. Hold several notes together for a chord. Try the star song, then copy its notes. Changing octave makes the piano higher or lower. Choose one of three songs. Teach me lights the next key and waits until you play it. No hidden shortcuts.",
  });
  const names = [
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
  const keys = [
    "a",
    "w",
    "s",
    "e",
    "d",
    "f",
    "t",
    "g",
    "y",
    "h",
    "u",
    "j",
    "k",
  ];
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
      const frequency =
          440 * 2 ** ((Number(octave.value) * 12 + 12 + note - 69) / 12),
        gain = context.createGain(),
        osc = context.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.18, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.1, context.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start();
      sounds.set(id, { osc, gain, note });
      buttons[note].classList.add("playing");
      orb.textContent = names[note];
      orb.style.background = colors[note];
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
        "aria-label": name + ", keyboard " + keys[i].toUpperCase(),
        style: "--note-color:" + colors[i],
      },
      [E("span", { text: name }), E("small", { text: keys[i].toUpperCase() })],
    );
    if (black) key.style.left = (white / 8) * 100 - 3.65 + "%";
    else white++;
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
  document.addEventListener("keydown", (e) => {
    if (
      e.target.matches("input,select,textarea") ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    const i = keys.indexOf(e.key.toLowerCase());
    if (i >= 0) {
      e.preventDefault();
      if (!e.repeat) start(i, "key" + keys[i]);
    }
  });
  document.addEventListener("keyup", (e) => stop("key" + e.key.toLowerCase()));
  const songs = {
    twinkle: {
      name: "⭐ Twinkle",
      notes: [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0],
    },
    mary: {
      name: "🐑 Mary’s little lamb",
      notes: [
        4, 2, 0, 2, 4, 4, 4, 2, 2, 2, 4, 7, 7, 4, 2, 0, 2, 4, 4, 4, 4, 2, 2, 4,
        2, 0,
      ],
    },
    row: {
      name: "⛵ Row your boat",
      notes: [
        0, 0, 0, 2, 4, 4, 2, 4, 5, 7, 12, 12, 12, 7, 7, 7, 4, 4, 4, 0, 0, 0, 7,
        5, 4, 2, 0,
      ],
    },
  };
  let song = songs.twinkle.notes;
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
  songChoice.onchange = () => {
    stopSong();
    song = songs[songChoice.value].notes;
    steps.replaceChildren(...song.map((n) => E("span", { text: names[n] })));
    learnIndex = 0;
    highlightLesson();
  };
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
      const duration = [6, 13].includes(step) ? 900 : 450;
      step++;
      songTimer = setTimeout(() => {
        stop("song");
        songTimer = setTimeout(next, 100);
      }, duration);
    }
    next();
  }
  main.append(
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
      text: "White keys: A S D F G H J K · Black keys: W E T Y U",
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
