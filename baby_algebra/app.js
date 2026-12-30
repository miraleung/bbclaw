(() => {
  const { E, create, dots, svg, shape } = LessonKit;
  const ui = create({
    title: "Mystery Balance",
    icon: "⚖️",
    subtitle: "A hidden number. A fair little puzzle.",
    prompt: "Keep both sides equal to find the mystery.",
    help: "Identical boxes hide the same number of apples. Tap any 🍎 on a pan (or −🍎 from BOTH sides) to take 1 apple from BOTH pans and keep the scale level! Use ⚖️ Test 1-side tip to see what happens if you take from just one side.",
    explanation:
      "The balance represents an equation kx + a = b. Subtracting the same a from both sides preserves equality. Dividing both sides by the same nonzero k isolates x. Identical boxes represent the same unknown value; this model uses positive whole-number solutions.",
  });

  let hidden = 3,
    k = 2,
    a = 2,
    rhs = 8,
    revealed = false,
    shared = false,
    tilt = 0,
    testOneSideTip = false;

  const beam = svg("A balanced scale"),
    pans = E("div", { class: "split balance-pans" }),
    equation = E("p", { class: "lesson-equation" });
  ui.stage.append(beam, pans, equation);

  beam.classList.add("balance-beam");
  beam.setAttribute("viewBox", "0 0 600 180");
  const beamBar = shape(beam, "line", {
    x1: 100,
    y1: 90,
    x2: 500,
    y2: 90,
    stroke: "#236b57",
    "stroke-width": 14,
    "stroke-linecap": "round",
  });
  shape(beam, "polygon", {
    points: "300,100 250,170 350,170",
    fill: "#e6b65c",
  });
  shape(beam, "circle", { cx: 300, cy: 90, r: 20, fill: "#91c8af" });

  function updateTilt() {
    const deg = tilt * 12;
    beamBar.setAttribute("transform", `rotate(${deg} 300 90)`);
    beamBar.setAttribute("stroke", tilt ? "#cf4359" : "#236b57");
  }

  const remove = E("button", {
      class: "primary",
      text: "− 🍎 from BOTH sides",
      onclick: () => {
        if (a > 0) {
          a--;
          rhs--;
          tilt = 0;
          LessonKit.B.sfx?.pop();
          render();
        }
      },
    }),
    share = E("button", {
      text: "🧺 Share between boxes",
      onclick: () => {
        if (a === 0 && !shared) {
          rhs /= k;
          k = 1;
          shared = true;
          tilt = 0;
          LessonKit.B.sfx?.chime();
          render();
        }
      },
    }),
    open = E("button", {
      text: "📦 Open the mystery box",
      onclick: () => {
        revealed = true;
        tilt = 0;
        LessonKit.B.sfx?.win();
        render();
      },
    }),
    tipToggle = E("button", {
      text: "⚖️ Test 1-side tip",
      "aria-pressed": "false",
      onclick: () => {
        testOneSideTip = !testOneSideTip;
        tipToggle.setAttribute("aria-pressed", String(testOneSideTip));
        if (testOneSideTip && a > 0) {
          tilt = 1;
          updateTilt();
          LessonKit.B.sfx?.boing();
          ui.say("Tipped! Taking from only ONE side breaks balance. Tap again to level.");
        } else {
          tilt = 0;
          updateTilt();
          LessonKit.B.sfx?.pop();
          render();
        }
      },
    });

  function makeAppleButtons(count, isLeft) {
    return E(
      "div",
      { class: "lesson-dots algebra-apples" },
      Array.from({ length: count }, (_, idx) =>
        E("button", {
          type: "button",
          class: "algebra-apple",
          "aria-label": testOneSideTip
            ? `Test tipping ${isLeft ? "left" : "right"} apple ${idx + 1}`
            : `Tap ${isLeft ? "left" : "right"} apple ${idx + 1}`,
          style:
            "min-width:44px;min-height:44px;padding:4px 6px;border-radius:12px;font-size:22px;line-height:1;",
          text: "🍎",
          onclick: (event) => {
            event.stopPropagation();
            if (testOneSideTip && a > 0) {
              tilt = isLeft ? 1 : -1;
              updateTilt();
              LessonKit.B.sfx?.boing();
              ui.say(
                `Oops! Taking only from the ${isLeft ? "left" : "right"} tips the scale! Turn off 1-side tip or take −🍎 from BOTH sides.`,
              );
              return;
            }
            if (a > 0) {
              a--;
              rhs--;
              tilt = 0;
              LessonKit.B.sfx?.pop();
              render();
            } else if (k > 1) {
              share.click();
            } else {
              open.click();
            }
          },
        }),
      ),
    );
  }

  function render() {
    updateTilt();
    const leftPan = E(
      "div",
      {
        class: "lesson-basket",
        onclick: () => {
          if (a > 0) {
            tilt = 1;
            updateTilt();
            LessonKit.B.sfx?.boing();
            ui.say(
              "Oops! Taking from ONLY the left tips the scale! Tap an 🍎 or −🍎 from BOTH sides.",
            );
          } else if (k > 1) {
            share.click();
          } else {
            open.click();
          }
        },
      },
      [
        E("strong", { text: "Left side" }),
        dots(k, revealed ? "[" + hidden + "]" : "📦"),
        makeAppleButtons(a, true),
      ],
    );
    const rightPan = E(
      "div",
      {
        class: "lesson-basket",
        onclick: () => {
          if (a > 0) {
            tilt = -1;
            updateTilt();
            LessonKit.B.sfx?.boing();
            ui.say(
              "Oops! Taking from ONLY the right tips the scale! Tap an 🍎 or −🍎 from BOTH sides.",
            );
          } else if (k > 1) {
            share.click();
          } else {
            open.click();
          }
        },
      },
      [
        E("strong", { text: "Right side" }),
        makeAppleButtons(rhs, false),
      ],
    );
    pans.replaceChildren(leftPan, rightPan);
    equation.textContent =
      (k === 1 ? "📦" : k + " × 📦") + (a ? " + " + a : "") + " = " + rhs;
    remove.disabled = a === 0;
    share.disabled = a !== 0 || shared || k === 1;
    open.disabled = a !== 0 || k !== 1;
    ui.say(
      revealed
        ? "🌟 The box holds " + hidden + " apples!"
        : a
          ? "Tap an 🍎 on either pan to take 1 away from BOTH sides evenly."
          : k > 1
            ? "Tap a pan to share " +
              rhs +
              " apples equally between " +
              k +
              " boxes."
            : "One box equals " + rhs + " apples. Tap to open it!",
    );
    ui.math.textContent =
      k +
      "x + " +
      a +
      " = " +
      rhs +
      ". Both sides represent the same quantity.";
  }

  ui.controls.append(
    remove,
    share,
    open,
    tipToggle,
    E("button", {
      text: "🎲 New puzzle",
      onclick: () => {
        hidden = 1 + Math.floor(Math.random() * 5);
        k = 1 + Math.floor(Math.random() * 3);
        a = 1 + Math.floor(Math.random() * 4);
        rhs = k * hidden + a;
        shared = revealed = false;
        tilt = 0;
        LessonKit.B.sfx?.pop();
        render();
      },
    }),
  );
  render();
})();
