(() => {
  const { E, create, slider } = LessonKit;
  const ui = create({
    title: "Quantum Garden",
    icon: "✨",
    subtitle: "Little waves. Surprising chances.",
    prompt:
      "Tap blue to mix. Drag the gold arrow around its center, then mix again.",
    help: "Start with the blue outcome. Mix splits the amplitudes. Turn wave changes the phase of the gold amplitude. Mix again lets amplitudes interfere. Peek measures and leaves one outcome. Try H, H: blue is certain. Try H, a 180° turn, H: gold is certain. Reset starts a fresh experiment.",
    explanation:
      "A qubit has two complex amplitudes α and β, with |α|² + |β|² = 1. Their squared magnitudes give measurement probabilities. H maps (α,β) to ((α+β)/√2,(α−β)/√2). A phase operation multiplies β by eⁱθ. Relative phase changes interference when H is applied again. Measurement samples one outcome and collapses this model to that basis state. This is a classical simulation of one ideal qubit, not hardware and not a complete model of quantum physics.",
  });
  let state = [
      [1, 0],
      [0, 0],
    ],
    phase = 180,
    counts = [0, 0],
    history = ["Blue"];
  const bars = E("div"),
    waves = E("div", { class: "lesson-baskets" }),
    record = E("p", { class: "lesson-note" }),
    outcome = E("p", { class: "challenge-result", role: "status" });
  ui.stage.append(waves, bars, outcome, record);
  const magnitude = (z) => z[0] * z[0] + z[1] * z[1];
  function render() {
    bars.replaceChildren();
    waves.replaceChildren();
    ["🔵 Blue", "🟡 Gold"].forEach((label, i) => {
      const p = magnitude(state[i]);
      bars.append(
        E("div", { class: "probability-row" }, [
          E("span", { text: label }),
          E("div", { class: "probability-track" }, [
            E("div", {
              class: "probability-fill",
              style: "width:" + p * 100 + "%",
            }),
          ]),
          E("span", { text: Math.round(p * 100) + "%" }),
        ]),
      );
      const angle = (Math.atan2(state[i][1], state[i][0]) * 180) / Math.PI;
      waves.append(
        E("div", { class: "lesson-basket", "data-wave": i }, [
          E("strong", { text: label + " wave" }),
          E("span", {
            class: "amplitude-arrow",
            style:
              "display:block;font-size:58px;transform:rotate(" +
              -angle +
              "deg);opacity:" +
              (p < 1e-10 ? 0.15 : 1),
            text: "→",
          }),
          E("small", {
            text: p < 1e-10 ? "Quiet wave" : "Turn " + Math.round(angle) + "°",
          }),
        ]),
      );
    });
    record.textContent =
      "Path: " +
      history.slice(-12).join(" → ") +
      " · Peeks: " +
      counts[0] +
      " blue, " +
      counts[1] +
      " gold";
    ui.math.textContent =
      "α = " +
      state[0].map((v) => v.toFixed(3)).join(" + i × ") +
      "\nβ = " +
      state[1].map((v) => v.toFixed(3)).join(" + i × ") +
      "\nP(blue) = " +
      magnitude(state[0]).toFixed(4) +
      "; P(gold) = " +
      magnitude(state[1]).toFixed(4);
  }
  let phaseDrag = null;
  waves.style.touchAction = "none";
  waves.onpointerdown = (e) => {
    const piece = e.target.closest("[data-wave]");
    if (!piece) return;
    if (piece.dataset.wave === "0") {
      mix();
      return;
    }
    if (magnitude(state[1]) < 1e-10) {
      outcome.textContent = "Mix first to wake the gold arrow.";
      return;
    }
    const box = piece.querySelector(".amplitude-arrow").getBoundingClientRect();
    phaseDrag = {
      x: box.x + box.width / 2,
      y: box.y + box.height / 2,
      r: Math.sqrt(magnitude(state[1])),
    };
    waves.setPointerCapture(e.pointerId);
  };
  waves.onpointermove = (e) => {
    if (!phaseDrag || !waves.hasPointerCapture(e.pointerId)) return;
    const { x, y, r } = phaseDrag,
      rad = Math.atan2(y - e.clientY, e.clientX - x);
    state[1] = [r * Math.cos(rad), r * Math.sin(rad)];
    changed();
  };
  waves.onpointerup = () => {
    if (phaseDrag) {
      history.push("Aim gold");
      phaseDrag = null;
      render();
    }
  };
  waves.onpointercancel = () => {
    phaseDrag = null;
  };
  function changed() {
    counts = [0, 0];
    outcome.textContent = "";
    render();
  }
  function mix() {
    const [a, b] = state;
    state = [
      [(a[0] + b[0]) / Math.SQRT2, (a[1] + b[1]) / Math.SQRT2],
      [(a[0] - b[0]) / Math.SQRT2, (a[1] - b[1]) / Math.SQRT2],
    ];
    history.push("H");
    changed();
  }
  ui.controls.append(
    E("button", {
      class: "primary",
      text: "🌊 Mix waves · H",
      onclick: mix,
    }),
    slider("Wave turn", 0, 360, phase, (v) => (phase = v), 15),
    E("button", {
      text: "↻ Turn gold wave",
      onclick: () => {
        const angle = (phase * Math.PI) / 180,
          [r, i] = state[1];
        state[1] = [
          r * Math.cos(angle) - i * Math.sin(angle),
          r * Math.sin(angle) + i * Math.cos(angle),
        ];
        history.push("Turn " + phase + "°");
        changed();
      },
    }),
    E("button", {
      text: "👀 Peek once",
      onclick: () => {
        const i = Math.random() < magnitude(state[0]) ? 0 : 1;
        counts[i]++;
        state =
          i === 0
            ? [
                [1, 0],
                [0, 0],
              ]
            : [
                [0, 0],
                [1, 0],
              ];
        history.push("Peek");
        outcome.textContent =
          i === 0
            ? "🔵 Blue! After this peek, blue is certain."
            : "🟡 Gold! After this peek, gold is certain.";
        render();
      },
    }),
    E("button", {
      text: "🎲 Try 100 fresh copies",
      onclick: () => {
        counts = [0, 0];
        for (let i = 0; i < 100; i++)
          counts[Math.random() < magnitude(state[0]) ? 0 : 1]++;
        outcome.textContent =
          "100 copies prepared the same way: " +
          counts[0] +
          " blue, " +
          counts[1] +
          " gold.";
        render();
      },
    }),
    E("button", {
      text: "↺ Reset to blue",
      onclick: () => {
        state = [
          [1, 0],
          [0, 0],
        ];
        history = ["Blue"];
        changed();
      },
    }),
  );
  ui.math.parentNode.append(
    E("a", {
      href: "https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information",
      text: "Learn more: IBM Quantum — single systems",
    }),
  );
  render();
})();
