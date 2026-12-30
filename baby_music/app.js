(() => {
  const B = BabyApps,
    E = B.el;
  const SVG_NS = "http://www.w3.org/2000/svg";
  function handIcon(side) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "hand-ico");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    // Left piano hand has pinky on left, thumb on right; right hand is mirrored.
    const drawHand = (mirror, tx = 0, scale = 1) => {
      const g = document.createElementNS(SVG_NS, "g");
      const transforms = [];
      if (tx) transforms.push(`translate(${tx},0)`);
      if (scale !== 1) transforms.push(`scale(${scale})`);
      if (mirror) transforms.push("translate(24,0) scale(-1,1)");
      if (transforms.length) g.setAttribute("transform", transforms.join(" "));
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute(
        "d",
        "M6 12V7.8a1.2 1.2 0 0 1 2.4 0V11M8.4 11V5.6a1.2 1.2 0 0 1 2.4 0V11M10.8 11V4.8a1.2 1.2 0 0 1 2.4 0V11M13.2 11V6.6a1.2 1.2 0 0 1 2.4 0V13.4l1.5-1.6a1.3 1.3 0 0 1 2.1 1.5l-2.3 4.3A4.8 4.8 0 0 1 12.7 20H10.5A4.5 4.5 0 0 1 6 15.5V12z",
      );
      g.append(path);
      return g;
    };
    if (side === "both") {
      svg.setAttribute("viewBox", "0 0 36 24");
      svg.append(drawHand(false, 0, 0.84), drawHand(true, 16, 0.84));
    } else {
      svg.append(drawHand(side === "right"));
    }
    return svg;
  }

  const octave = E("select", { id: "octave" });
  [3, 4, 5].forEach((n) =>
    octave.append(E("option", { value: n, text: "Octave " + n })),
  );
  octave.value = B.load("octave", 4);
  octave.onchange = () => {
    B.save("octave", Number(octave.value));
    if (typeof updateRail === "function") updateRail();
  };

  const handSplit = E("select", { id: "handSplit" }, [
    E("option", { value: "auto", text: "Middle C (Balanced)" }),
    E("option", { value: "low", text: "More Right Hand (Low split)" }),
    E("option", { value: "high", text: "More Left Hand (High split)" }),
  ]);
  const savedSplit = B.load("handSplit", "auto");
  if (["auto", "low", "high"].includes(savedSplit)) handSplit.value = savedSplit;

  const settings = E("div", {}, [
    E("label", { for: "octave", text: "Pitch" }),
    octave,
    E("label", { for: "handSplit", text: "Hand split point" }),
    handSplit,
  ]);

  const { main } = B.shell({
    title: "Little Piano",
    icon: "🎹",
    subtitle: "Play with Left Hand, Right Hand, or Both Hands together.",
    settings,
    help: "Blue keys on the left are for your Left Hand (bass). Rose keys on the right are for your Right Hand (melody). Choose Left, Right, or Both hands to practice songs with automatic accompaniment or play both hands together! Tap multiple keys at once for two-hand chords. On a computer keyboard, use A S D F G H J K (blacks W E T Y U) for Left Hand and Z X C V B N M , (blacks 1 2 4 5 6) for Right Hand. Dots mark notes in the selected key and scale.",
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

  // Two independent rows allow simultaneous Left Hand + Right Hand chords.
  // K and Z share the split C; each press keeps its own polyphonic voice ID.
  const lowerKeys = ["a", "w", "s", "e", "d", "f", "t", "g", "y", "h", "u", "j", "k"];
  const upperKeys = ["z", "1", "x", "2", "c", "v", "4", "b", "5", "n", "6", "m", ","];
  let keyboardNotes = new Map();
  let keyLabels = names.map(() => "");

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

  let handMode = "right"; // "left" | "right" | "both"

  function getSplitNote() {
    const isFour = Number(span.value) === 4;
    if (handSplit.value === "low") return isFour ? 12 : 5;
    if (handSplit.value === "high") return isFour ? 36 : 17;
    return isFour ? 24 : 12;
  }
  function noteMidi(note) {
    const centerC = (Number(span.value) / 2) * 12;
    return Math.max(
      24,
      Math.min(96, (Number(octave.value) + 1) * 12 + (note - centerC)),
    );
  }
  function noteOctave(note) {
    return Math.floor(noteMidi(note) / 12) - 1;
  }

  const leftRoleEl = E("span", { class: "hand-role", text: "Auto bass" });
  const leftNotesEl = E("strong", { class: "hand-notes", text: "—" });
  const leftBadge = E("div", { class: "hand-badge hand-left" }, [
    handIcon("left"),
    E("span", { text: "Left" }),
    leftRoleEl,
    leftNotesEl,
  ]);
  const orb = E("div", { class: "note-orb", "aria-live": "polite", text: "♪" });
  const rightNotesEl = E("strong", { class: "hand-notes", text: "—" });
  const rightRoleEl = E("span", { class: "hand-role", text: "Melody" });
  const rightBadge = E("div", { class: "hand-badge hand-right" }, [
    rightNotesEl,
    rightRoleEl,
    E("span", { text: "Right" }),
    handIcon("right"),
  ]);
  const handHud = E("div", { class: "hand-hud" }, [
    leftBadge,
    orb,
    rightBadge,
  ]);

  const railLeft = E("div", { class: "rail-left" }, [
    E("span", { class: "rail-tag", text: "L" }),
    E("span", { class: "rail-med", text: "· Left" }),
    E("span", { class: "rail-long", text: "Hand (Bass)" }),
  ]);
  const railRight = E("div", { class: "rail-right" }, [
    E("span", { class: "rail-tag", text: "R" }),
    E("span", { class: "rail-med", text: "· Right" }),
    E("span", { class: "rail-long", text: "Hand (Melody)" }),
  ]);
  const railSplit = E("span", { class: "rail-split", text: "Split · C4" });
  const handRail = E("div", { class: "hand-rail", "aria-hidden": "true" }, [
    railLeft,
    railRight,
    railSplit,
  ]);

  const piano = E("div", { class: "piano", "aria-label": "Piano keyboard" });
  const pianoTrack = E("div", { class: "piano-track" }, [handRail, piano]);
  const pianoViewport = E("div", { class: "piano-viewport" }, [pianoTrack]);

  let context;
  const sounds = new Map(),
    buttons = [],
    pointerNotes = new Map();

  function updateHandHud() {
    const lh = [];
    const rh = [];
    for (const s of sounds.values()) {
      const target = s.hand === "left" ? lh : rh;
      if (!target.includes(s.note)) target.push(s.note);
    }
    lh.sort((a, b) => a - b);
    rh.sort((a, b) => a - b);
    leftNotesEl.textContent = lh.length
      ? lh.map((n) => names[n]).join(" · ")
      : "—";
    rightNotesEl.textContent = rh.length
      ? rh.map((n) => names[n]).join(" · ")
      : "—";
    leftBadge.classList.toggle("active", lh.length > 0);
    rightBadge.classList.toggle("active", rh.length > 0);
  }

  function updateHandRoles() {
    if (handMode === "right") {
      leftRoleEl.textContent = "Auto bass";
      rightRoleEl.textContent = "Melody";
    } else if (handMode === "left") {
      leftRoleEl.textContent = "Bass";
      rightRoleEl.textContent = "Auto melody";
    } else {
      leftRoleEl.textContent = "Bass";
      rightRoleEl.textContent = "Melody";
    }
  }

  function start(note, id, opts = {}) {
    if (note < 0 || note >= buttons.length) return;
    stop(id);
    if (learning && !opts.fromSong) {
      handleLearnNote(note);
    }
    const split = getSplitNote();
    const isLeft = opts.hand ? opts.hand === "left" : note < split;
    const gainScale = opts.gainScale ?? 1;
    let osc = null,
      osc2 = null,
      gain = null;
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      context.resume();
      const midi = noteMidi(note),
        frequency = 440 * 2 ** ((midi - 69) / 12);
      gain = context.createGain();
      osc = context.createOscillator();
      osc2 = context.createOscillator();
      const g2 = context.createGain();
      osc.type = "triangle";
      osc.frequency.value = frequency;
      osc2.type = "sine";
      osc2.frequency.value = frequency * 2;
      g2.gain.value = isLeft ? 0.18 : 0.3;
      const peak = (isLeft ? 0.19 : 0.22) * gainScale;
      const sustain = (isLeft ? 0.08 : 0.09) * gainScale;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.linearRampToValueAtTime(peak, context.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.0002, sustain),
        context.currentTime + 0.35,
      );
      osc.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc2.start();
    } catch {
      B.status("Audio is unavailable in this browser.");
    }
    sounds.set(id, { osc, osc2, gain, note, hand: isLeft ? "left" : "right" });
    buttons[note].classList.add("playing");
    orb.textContent = names[note];
    orb.style.background = colors[note % 12];
    updateHandHud();
  }

  function stop(id) {
    const sound = sounds.get(id);
    if (!sound) return;
    sounds.delete(id);
    if (sound.gain && context) {
      try {
        sound.gain.gain.cancelScheduledValues(context.currentTime);
        sound.gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.04);
        sound.osc?.stop(context.currentTime + 0.2);
        sound.osc2?.stop(context.currentTime + 0.2);
      } catch {}
    }
    if (![...sounds.values()].some((s) => s.note === sound.note))
      buttons[sound.note].classList.remove("playing");
    updateHandHud();
  }

  const releasePointer = (e) => {
    if (!pointerNotes.has(e.pointerId)) return;
    stop("pointer" + e.pointerId);
    pointerNotes.delete(e.pointerId);
  };
  window.addEventListener("pointerup", releasePointer);
  window.addEventListener("pointercancel", releasePointer);

  let white = 0;
  names.forEach((name, i) => {
    const black = name.includes("♯");
    const key = E(
      "button",
      {
        class: "piano-key " + (black ? "black" : "white"),
        "aria-label": name,
        style: "--note-color:" + colors[i % 12],
      },
      [E("span", { text: name }), E("small", { text: "" })],
    );
    key.dataset.white = white;
    key.dataset.note = i;
    if (!black) white++;
    key.onpointerdown = (e) => {
      e.preventDefault();
      try {
        key.setPointerCapture(e.pointerId);
      } catch {}
      pointerNotes.set(e.pointerId, i);
      start(i, "pointer" + e.pointerId);
    };
    key.onpointermove = (e) => {
      if (!pointerNotes.has(e.pointerId)) return;
      const hit = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest?.(".piano-key");
      if (!hit || hit.hidden) return;
      const nextNote = Number(hit.dataset.note);
      if (!Number.isNaN(nextNote) && nextNote !== pointerNotes.get(e.pointerId)) {
        pointerNotes.set(e.pointerId, nextNote);
        start(nextNote, "pointer" + e.pointerId);
      }
    };
    key.onpointerup = releasePointer;
    key.onpointercancel = releasePointer;
    key.onlostpointercapture = releasePointer;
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

  function updateRail() {
    const limit = Number(span.value) * 12;
    const split = getSplitNote();
    let leftWhites = 0,
      rightWhites = 0;
    for (let i = 0; i <= limit; i++) {
      if (!names[i].includes("♯")) {
        if (i < split) leftWhites++;
        else rightWhites++;
      }
    }
    const totalWhites = leftWhites + rightWhites;
    const leftPct = (100 * leftWhites) / totalWhites;
    railLeft.style.flex = String(leftWhites);
    railRight.style.flex = String(rightWhites);
    railSplit.style.left = leftPct + "%";
    railSplit.textContent = "Split · " + names[split] + noteOctave(split);
    handRail.classList.toggle("rail-narrow-left", leftPct < 35);
    handRail.classList.toggle("rail-narrow-right", leftPct > 65);
  }

  function centerSplitInFourOct() {
    if (Number(span.value) !== 4) {
      pianoViewport.scrollLeft = 0;
      return;
    }
    const scrollNow = () => {
      const splitBtn = buttons[getSplitNote()];
      if (!splitBtn) return;
      const target = Math.max(
        0,
        splitBtn.offsetLeft - pianoViewport.clientWidth / 2 + splitBtn.offsetWidth / 2,
      );
      if (typeof pianoViewport.scrollTo === "function") {
        pianoViewport.scrollTo({ left: target, behavior: "instant" });
      } else {
        pianoViewport.scrollLeft = target;
      }
    };
    scrollNow();
    requestAnimationFrame(scrollNow);
  }

  function ensureKeysVisible(noteList) {
    if (Number(span.value) !== 4 || !noteList.length) return;
    const rects = noteList
      .map((n) => buttons[n])
      .filter((b) => b && !b.hidden);
    if (!rects.length) return;
    const minLeft = Math.min(...rects.map((b) => b.offsetLeft));
    const maxRight = Math.max(...rects.map((b) => b.offsetLeft + b.offsetWidth));
    const viewLeft = pianoViewport.scrollLeft;
    const viewRight = viewLeft + pianoViewport.clientWidth;
    if (minLeft >= viewLeft + 12 && maxRight <= viewRight - 12) return;
    const center = (minLeft + maxRight) / 2;
    const target = Math.max(0, center - pianoViewport.clientWidth / 2);
    if (typeof pianoViewport.scrollTo === "function") {
      pianoViewport.scrollTo({ left: target, behavior: "smooth" });
    } else {
      pianoViewport.scrollLeft = target;
    }
  }

  function layout() {
    const limit = Number(span.value) * 12;
    const whites = (limit * 7) / 12 + 1;
    const split = getSplitNote();
    const isFour = Number(span.value) === 4;
    const degrees =
      scale.value === "major" ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];

    const lowerBase = isFour ? Math.max(0, split - 12) : 0;
    const upperBase = isFour ? Math.min(limit - 12, split) : 12;
    keyboardNotes = new Map([
      ...lowerKeys.map((key, offset) => [key, lowerBase + offset]),
      ...upperKeys.map((key, offset) => [key, upperBase + offset]),
    ]);
    keyLabels = names.map((_, note) =>
      [...keyboardNotes]
        .filter(([, idx]) => idx === note)
        .map(([k]) => k.toUpperCase())
        .join(" / "),
    );

    piano.classList.toggle("four-oct", isFour);
    pianoTrack.classList.toggle("four-oct", isFour);

    buttons.forEach((key, i) => {
      key.hidden = i > limit;
      const hand = i < split ? "left" : "right";
      key.dataset.hand = hand;
      key.classList.toggle("split-start", i === split);
      key.classList.toggle(
        "scale-note",
        degrees.includes((i - Number(tonic.value) + 12) % 12),
      );
      const label = keyLabels[i];
      key.querySelector("small").textContent = label;
      key.setAttribute(
        "aria-label",
        label
          ? names[i] + ", keyboard " + label
          : names[i] + ", " + (hand === "left" ? "Left" : "Right") + " hand",
      );
      if (key.classList.contains("black")) {
        key.style.width = 60 / whites + "%";
        key.style.left = (100 * (key.dataset.white - 0.3)) / whites + "%";
      }
    });
    updateRail();
    updateHandHud();
  }

  [span, tonic, scale, handSplit].forEach(
    (node) =>
      (node.onchange = () => {
        if (node === handSplit) B.save("handSplit", handSplit.value);
        layout();
        if (node === span || node === handSplit) centerSplitInFourOct();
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
    if (note === undefined || buttons[note]?.hidden) return;
    e.preventDefault();
    if (!e.repeat) start(note, "key" + key);
  });
  document.addEventListener("keyup", (e) => stop("key" + e.key.toLowerCase()));

  // Each song has Right Hand melody (`notes`), rhythm (`beats`), and harmonized Left Hand bass (`lh`).
  const songs = {
    twinkle: {
      name: "⭐ Twinkle",
      notes: [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0],
      lh: [0, null, 4, null, 5, null, 4, 5, null, 0, null, 7, null, 0],
      beats: [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2],
    },
    mary: {
      name: "🐑 Mary’s little lamb",
      notes: [
        4, 2, 0, 2, 4, 4, 4, 2, 2, 2, 4, 7, 7, 4, 2, 0, 2, 4, 4, 4, 4, 2, 2, 4,
        2, 0,
      ],
      lh: [
        0, null, 4, null, 0, null, 4, 7, null, 7, 0, null, 4, 0, null, 4, null,
        0, null, 4, null, 7, null, null, 7, 0,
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
      lh: [
        0, null, 7, null, 0, 0, null, null, null, 7, 0, null, null, 4, null,
        null, 7, null, null, 0, null, null, 7, null, null, 7, 0,
      ],
      beats: [
        1.5, 1.5, 1, 0.5, 1.5, 1, 0.5, 1, 0.5, 2, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5,
        0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 0.5, 1, 0.5, 2,
      ],
    },
    frere: {
      name: "🔔 Frère Jacques",
      notes: [0, 2, 4, 0, 0, 2, 4, 0, 4, 5, 7, 4, 5, 7],
      lh: [0, 7, 0, null, 0, 7, 0, null, 0, 5, 7, 0, 5, 7],
      beats: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2],
    },
    ode: {
      name: "🎵 Ode to Joy",
      notes: [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2],
      lh: [0, null, 5, 4, 7, null, 0, 7, 0, null, 7, 0, 0, null, 7],
      beats: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 0.5, 2],
    },
    birthday: {
      name: "🎂 Happy Birthday",
      notes: [0, 0, 2, 0, 5, 4, 0, 0, 2, 0, 7, 5],
      lh: [0, null, 2, null, 5, 0, 0, null, 7, null, 0, 5],
      beats: [0.75, 0.25, 1, 1, 1, 2, 0.75, 0.25, 1, 1, 1, 2],
    },
    london: {
      name: "🌉 London Bridge",
      notes: [7, 9, 7, 5, 4, 5, 7, 2, 4, 5, 4, 5, 7],
      lh: [0, null, 0, null, 0, null, 0, 7, null, 7, 0, null, 0],
      beats: [1.5, 0.5, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1, 2],
    },
    jasmine: {
      name: "🌼 茉莉花 Jasmine Flower",
      notes: [4, 4, 7, 9, 12, 12, 9, 7, 7, 9, 7, 4, 2, 4, 7, 4],
      lh: [0, null, 7, null, 0, null, 9, 7, 0, null, 7, 0, 7, null, 0, 0],
      beats: [1, 0.5, 0.5, 1, 0.5, 0.5, 1, 2, 1, 0.5, 0.5, 1, 1, 1, 1, 2],
    },
  };

  const majorIntervals = [0, 2, 4, 5, 7, 9, 11];
  const minorIntervals = [0, 2, 3, 5, 7, 8, 10];
  function transposeToZone(cMajorSemi, hand) {
    if (cMajorSemi === null || cMajorSemi === undefined) return null;
    const oct = Math.floor(cMajorSemi / 12);
    const pc = ((cMajorSemi % 12) + 12) % 12;
    const deg = majorIntervals.indexOf(pc);
    const mapped =
      deg >= 0 && scale.value === "minor" ? minorIntervals[deg] : pc;
    const limit = Number(span.value) * 12;
    const split = getSplitNote();
    const raw = oct * 12 + mapped + Number(tonic.value);
    const minRh =
      limit - split >= 12 ? Math.ceil(split / 12) * 12 : Math.max(12, limit - 12);
    const maxLh = Math.min(minRh - 1, Math.max(11, split - 1));

    if (hand === "left") {
      const lhBase = Math.max(0, Math.floor((maxLh - 11) / 12)) * 12;
      let out = lhBase + raw;
      while (out > maxLh && out >= 12) out -= 12;
      while (out < 0) out += 12;
      return out;
    }

    let out = minRh + raw;
    while (out > limit && out - 12 >= minRh) out -= 12;
    while (out < minRh && out + 12 <= limit) out += 12;
    return out;
  }

  let songRh = [],
    songLh = [],
    songBeats = [];

  const steps = E("div", {
    class: "song-steps",
    "data-hand-mode": handMode,
  });

  function renderSteps() {
    steps.dataset.handMode = handMode;
    steps.replaceChildren(
      ...songRh.map((rh, i) => {
        const lh = songLh[i];
        return E("span", { class: "song-step" }, [
          E("b", { class: "step-rh", text: names[rh] }),
          E("i", {
            class: "step-lh",
            text: lh !== null ? names[lh] : "·",
          }),
        ]);
      }),
    );
  }

  function scrollStepIntoView(node) {
    if (!node) return;
    const target =
      node.offsetLeft - steps.clientWidth / 2 + node.offsetWidth / 2;
    steps.scrollLeft = Math.max(0, target);
  }

  const songChoice = E("select", { "aria-label": "Choose a song" });
  Object.entries(songs).forEach(([value, s]) =>
    songChoice.append(E("option", { value, text: s.name })),
  );

  let learning = false,
    learnIndex = 0,
    learnHit = { left: false, right: false };
  const autoTimers = new Set();

  function clearAutoTimers() {
    for (const t of autoTimers) clearTimeout(t);
    autoTimers.clear();
    stop("auto-lh");
    stop("auto-rh");
  }

  function nextLeftStep(from) {
    for (let i = from; i < songLh.length; i++) {
      if (songLh[i] !== null) return i;
    }
    return songLh.length;
  }

  function resetLearnHit() {
    if (learnIndex >= songRh.length) {
      learnHit = { left: true, right: true };
      return;
    }
    learnHit = {
      left: songLh[learnIndex] === null,
      right: false,
    };
  }

  function clearStepHighlights() {
    steps
      .querySelectorAll(".active, .current-step")
      .forEach((n) => n.classList.remove("active", "current-step"));
  }

  function clearNextNotes() {
    buttons.forEach((b) =>
      b.classList.remove("next-note", "next-left", "next-right"),
    );
  }

  function highlightLesson() {
    clearNextNotes();
    clearStepHighlights();
    if (!learning) return;
    if (handMode === "left") {
      learnIndex = nextLeftStep(learnIndex);
    }
    if (learnIndex >= songRh.length) {
      finishLesson();
      return;
    }
    const stepEl = steps.children[learnIndex];
    if (stepEl) {
      stepEl.classList.add("current-step");
      scrollStepIntoView(stepEl);
    }
    const rh = songRh[learnIndex];
    const lh = songLh[learnIndex];
    if (handMode === "right") {
      buttons[rh].classList.add("next-note", "next-right");
      ensureKeysVisible([rh]);
      B.status(
        "Right hand: tap the glowing " +
          names[rh] +
          " key" +
          (lh !== null ? " (Left hand plays " + names[lh] + ")" : "") +
          ".",
      );
    } else if (handMode === "left") {
      buttons[lh].classList.add("next-note", "next-left");
      ensureKeysVisible([lh]);
      B.status(
        "Left hand: tap the glowing " +
          names[lh] +
          " bass key (Right hand plays melody).",
      );
    } else {
      const visibleNotes = [];
      if (!learnHit.left && lh !== null) {
        buttons[lh].classList.add("next-note", "next-left");
        visibleNotes.push(lh);
      }
      if (!learnHit.right) {
        buttons[rh].classList.add("next-note", "next-right");
        visibleNotes.push(rh);
      }
      ensureKeysVisible(visibleNotes);
      if (!learnHit.left && !learnHit.right && lh !== null) {
        B.status("Both hands: play Left " + names[lh] + " + Right " + names[rh] + ".");
      } else if (!learnHit.right) {
        B.status("Right hand: tap the glowing " + names[rh] + " key.");
      } else if (!learnHit.left && lh !== null) {
        B.status("Left hand: tap the glowing " + names[lh] + " bass key.");
      }
    }
  }

  function finishLesson() {
    learning = false;
    practice.setAttribute("aria-pressed", "false");
    clearNextNotes();
    clearStepHighlights();
    const label =
      handMode === "both"
        ? "with both hands!"
        : handMode === "left"
          ? "Left Hand bass!"
          : "Right Hand melody!";
    B.status("🌟 Amazing! You played the whole " + label);
  }

  function scheduleAutoNote(voiceId, note, hand, gainScale, delayMs, durationMs) {
    const startTimer = setTimeout(() => {
      autoTimers.delete(startTimer);
      start(note, voiceId, { fromSong: true, hand, gainScale });
      const stopTimer = setTimeout(() => {
        autoTimers.delete(stopTimer);
        stop(voiceId);
      }, durationMs);
      autoTimers.add(stopTimer);
    }, delayMs);
    autoTimers.add(startTimer);
  }

  function handleLearnNote(note) {
    if (learnIndex >= songRh.length) return;
    const rh = songRh[learnIndex];
    const lh = songLh[learnIndex];
    const split = getSplitNote();

    if (handMode === "right") {
      if (note === rh) {
        if (lh !== null) {
          clearAutoTimers();
          const dur = Math.round((songBeats[learnIndex] || 1) * 520);
          scheduleAutoNote("auto-lh", lh, "left", 0.65, 0, dur);
        }
        learnIndex++;
        if (learnIndex >= songRh.length) finishLesson();
        else highlightLesson();
      } else if (note < split) {
        B.status("Nice bass! Tap the glowing Right " + names[rh] + " key.");
      } else {
        B.status("Try the glowing Right " + names[rh] + " key.");
      }
      return;
    }

    if (handMode === "left") {
      if (note === lh) {
        clearAutoTimers();
        const nextIdx = nextLeftStep(learnIndex + 1);
        let offsetMs = 0;
        for (let k = learnIndex; k < nextIdx; k++) {
          const dur = Math.round((songBeats[k] || 1) * 340);
          scheduleAutoNote("auto-rh", songRh[k], "right", 0.85, offsetMs, dur);
          offsetMs += dur + 55;
        }
        learnIndex = nextIdx;
        if (learnIndex >= songRh.length) finishLesson();
        else highlightLesson();
      } else if (note >= split) {
        B.status("Nice melody! Tap the glowing Left " + names[lh] + " bass key.");
      } else {
        B.status("Try the glowing Left " + names[lh] + " bass key.");
      }
      return;
    }

    // Both hands mode: accept simultaneous chord OR rolled Left+Right notes.
    let matched = false;
    if (!learnHit.left && lh !== null && note === lh) {
      learnHit.left = true;
      matched = true;
    } else if (!learnHit.right && note === rh) {
      learnHit.right = true;
      matched = true;
    }
    if (matched) {
      if (learnHit.left && learnHit.right) {
        learnIndex++;
        resetLearnHit();
        if (learnIndex >= songRh.length) finishLesson();
        else highlightLesson();
      } else {
        highlightLesson();
      }
    } else {
      const want = [];
      if (!learnHit.left && lh !== null) want.push("Left " + names[lh]);
      if (!learnHit.right) want.push("Right " + names[rh]);
      B.status("Try glowing " + want.join(" + ") + ".");
    }
  }

  function refreshSong() {
    stopSong();
    const raw = songs[songChoice.value];
    songRh = raw.notes.map((n) => transposeToZone(n, "right"));
    songLh = raw.lh.map((n) => transposeToZone(n, "left"));
    songBeats = raw.beats;
    renderSteps();
    learnIndex = handMode === "left" ? nextLeftStep(0) : 0;
    resetLearnHit();
    highlightLesson();
  }

  const practice = E("button", {
    text: "👆 Teach me",
    "aria-pressed": "false",
    onclick: () => {
      stopSong();
      learning = !learning;
      learnIndex = handMode === "left" ? nextLeftStep(0) : 0;
      resetLearnHit();
      practice.setAttribute("aria-pressed", String(learning));
      highlightLesson();
      if (!learning) updateIdleStatus();
    },
  });

  songChoice.onchange = refreshSong;

  let songTimer = null,
    songReleaseTimer = null,
    step = 0;

  function stopSong() {
    clearTimeout(songTimer);
    clearTimeout(songReleaseTimer);
    songTimer = null;
    songReleaseTimer = null;
    clearAutoTimers();
    stop("song-rh");
    stop("song-lh");
    clearStepHighlights();
  }

  function playSong() {
    stopSong();
    learning = false;
    practice.setAttribute("aria-pressed", "false");
    clearNextNotes();
    step = 0;
    function next() {
      if (step >= songRh.length) {
        stopSong();
        updateIdleStatus();
        return;
      }
      clearStepHighlights();
      const stepEl = steps.children[step];
      if (stepEl) {
        stepEl.classList.add("active");
        scrollStepIntoView(stepEl);
      }
      const rh = songRh[step];
      const lh = songLh[step];
      const duration = Math.round((songBeats?.[step] || 1) * 420);
      const rhGain = handMode === "left" ? 0.55 : 1.0;
      const lhGain = handMode === "right" ? 0.62 : 1.0;
      if (lh !== null) {
        start(lh, "song-lh", { fromSong: true, hand: "left", gainScale: lhGain });
      }
      start(rh, "song-rh", { fromSong: true, hand: "right", gainScale: rhGain });
      step++;
      songReleaseTimer = setTimeout(() => {
        stop("song-rh");
        if (step >= songRh.length || songLh[step] !== null) {
          stop("song-lh");
        }
      }, Math.max(80, duration - 40));
      songTimer = setTimeout(next, duration + 60);
    }
    next();
  }

  function updateIdleStatus() {
    if (handMode === "both") {
      B.status(
        "Both hands: Left (blue) A S D F G H J · Right (rose) Z X C V B N M ,",
      );
    } else if (handMode === "left") {
      B.status(
        "Left hand mode: play blue bass keys (A S D F G H J) · Right hand auto-plays melody in Teach me",
      );
    } else {
      B.status(
        "Left (blue): A S D F G H J · Right (rose): Z X C V B N M , · Teach me adds Left Hand bass!",
      );
    }
  }

  const handButtons = [
    ["left", "Left"],
    ["right", "Right"],
    ["both", "Both"],
  ].map(([mode, label]) => {
    const btn = E(
      "button",
      {
        type: "button",
        "data-hand-mode": mode,
        "aria-pressed": String(mode === handMode),
        onclick: () => setHandMode(mode),
      },
      [handIcon(mode), E("span", { text: label })],
    );
    return btn;
  });

  const handSwitcher = E(
    "div",
    { class: "hand-switcher", role: "group", "aria-label": "Hand mode" },
    handButtons,
  );

  function setHandMode(mode) {
    handMode = mode;
    handButtons.forEach((btn) =>
      btn.setAttribute("aria-pressed", String(btn.dataset.handMode === mode)),
    );
    steps.dataset.handMode = mode;
    updateHandRoles();
    stopSong();
    if (learning) {
      learnIndex = mode === "left" ? nextLeftStep(0) : 0;
      resetLearnHit();
      highlightLesson();
    } else {
      updateIdleStatus();
    }
  }

  refreshSong();
  updateHandRoles();

  main.append(
    E("div", { class: "controls center piano-toolbar" }, [
      handSwitcher,
      span,
      tonic,
      scale,
    ]),
    E("div", { class: "music-stage" }, [handHud, pianoViewport]),
    E("div", { class: "controls center song-toolbar" }, [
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
      text: "Left (blue): A S D F G H J · Right (rose): Z X C V B N M , · Teach me adds Left Hand bass!",
    }),
  );

  window.addEventListener("blur", () => {
    stopSong();
    pointerNotes.clear();
    [...sounds.keys()].forEach(stop);
  });
  window.addEventListener("pagehide", () => {
    stopSong();
    pointerNotes.clear();
    [...sounds.keys()].forEach(stop);
    context?.close();
  });
})();
