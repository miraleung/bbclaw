(() => {
  const { el: E, shell } = BabyApps;
  const { main } = shell({
    title: "Number Playground",
    icon: "🔢",
    help: "Tap either stack or use − / + to change its number. Tap the sign to switch between addition and subtraction. Press the yellow answer tile and watch the blocks hop from left to right!",
  });
  let first = 3,
    second = 2,
    subtract = false;
  // Numberblocks-inspired per-number palette (1..10)
  const palette = [
    "#b8c5c0",
    "#e84d4d",
    "#f2994a",
    "#f2c94c",
    "#53b86b",
    "#4ba3e3",
    "#6b6bd6",
    "#9b6bd6",
    "#e36ba8",
    "#7c8fa6",
    "#ffffff",
  ];
  function speakNum(n) {
    const entry = window.BabyVocabulary?.lookup(String(n))?.[0];
    BabyApps.stop();
    if (entry) BabyApps.speakMultilingual(entry, "en");
    else BabyApps.speak(String(n), "en-CA");
  }
  const row = E("div", { class: "tower-equation", dir: "ltr" });
  const left = E("button", {
    class: "number-stack",
    onclick: () => {
      first = (first + 1) % 11;
      if (subtract) second = Math.min(first, second);
      BabyApps.sfx?.pop();
      draw();
      speakNum(first);
    },
  });
  const right = E("button", {
    class: "number-stack",
    onclick: () => {
      second = (second + 1) % ((subtract ? first : 10) + 1);
      BabyApps.sfx?.pop();
      draw();
      speakNum(second);
    },
  });
  const stepBox = (label, onDec, onInc) =>
    E("div", { class: "stack-steppers" }, [
      E("button", {
        type: "button",
        "aria-label": "Decrease " + label,
        text: "−",
        onclick: onDec,
      }),
      E("button", {
        type: "button",
        "aria-label": "Increase " + label,
        text: "+",
        onclick: onInc,
      }),
    ]);
  const leftWrap = E("div", { class: "stack-col" }, [
    left,
    stepBox(
      "first tower",
      () => {
        first = Math.max(0, first - 1);
        if (subtract) second = Math.min(first, second);
        BabyApps.sfx?.pop();
        draw();
        speakNum(first);
      },
      () => {
        first = Math.min(10, first + 1);
        BabyApps.sfx?.pop();
        draw();
        speakNum(first);
      },
    ),
  ]);
  const rightWrap = E("div", { class: "stack-col" }, [
    right,
    stepBox(
      "second tower",
      () => {
        second = Math.max(0, second - 1);
        BabyApps.sfx?.pop();
        draw();
        speakNum(second);
      },
      () => {
        second = Math.min(subtract ? first : 10, second + 1);
        BabyApps.sfx?.pop();
        draw();
        speakNum(second);
      },
    ),
  ]);
  const sign = E("button", {
    class: "operation",
    onclick: () => {
      subtract = !subtract;
      if (subtract) second = Math.min(first, second);
      BabyApps.sfx?.whoosh();
      draw();
    },
  });
  const answer = E("button", {
    class: "number-stack answer-stack",
    onclick: play,
  });
  const hint = E("p", { class: "math-explanation", role: "status" });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  function tower(count, coral, extraClass = "", colorCount = count) {
    const baseColor = palette[Math.min(10, Math.max(0, colorCount))];
    return E(
      "span",
      { class: "tower " + extraClass, "aria-hidden": "true" },
      Array.from({ length: count }, (_, i) => {
        const isFirst = i < coral;
        const fill = extraClass === "outlined"
          ? ""
          : isFirst
            ? palette[Math.min(10, Math.max(1, coral))]
            : palette[Math.min(10, Math.max(1, count - coral || colorCount))];
        const block = E("i", {
          class:
            (isFirst ? "coral" : "aqua") +
            (i === count - 1 ? " top-face" : "") +
            (fill === "#ffffff" ? " ten-block" : ""),
          style:
            "grid-row:" +
            (5 - (i % 5)) +
            ";grid-column:" +
            (1 + Math.floor(i / 5)) +
            (fill ? ";background:" + fill : ""),
        });
        if (i === count - 1 && extraClass !== "outlined") block.textContent = "··";
        return block;
      }),
    );
  }

  function draw() {
    left.setAttribute("aria-label", "Change first tower, " + first);
    right.setAttribute("aria-label", "Change second tower, " + second);
    left.replaceChildren(tower(first, first, "", first), String(first));
    right.replaceChildren(
      tower(second, 0, subtract ? "outlined" : "", second),
      String(second),
    );
    sign.textContent = subtract ? "−" : "+";
    sign.setAttribute(
      "aria-label",
      subtract
        ? "Subtraction. Switch to addition"
        : "Addition. Switch to subtraction",
    );
    answer.setAttribute("aria-label", "Play equation");
    answer.replaceChildren(
      E("span", { class: "tower play-mark", "aria-hidden": "true", text: "▶" }),
      "?",
    );
    hint.textContent = "Tap the stacks or −/+ to change the numbers, then press ▶.";
  }

  function animateFrom(source, destination, delay) {
    const from = source.getBoundingClientRect(),
      to = destination.getBoundingClientRect();
    return destination.animate(
      [
        { transform: `translate(${from.x - to.x}px,${from.y - to.y}px)` },
        { transform: "translate(0,0)" },
      ],
      { duration: 480, delay, fill: "backwards", easing: "ease-in-out" },
    );
  }

  function play() {
    draw();
    const total = subtract ? first - second : first + second;
    const fromLeft = [...left.querySelectorAll("i")],
      fromRight = [...right.querySelectorAll("i")];
    const pieces = tower(total, subtract ? total : first, "", total);
    const number = E("span", { class: "answer-number", text: "?" });
    answer.replaceChildren(pieces, number);
    const result = () => {
      number.textContent = total;
      answer.setAttribute("aria-label", "Play equation again. Answer " + total);
      hint.textContent = subtract
        ? `${first} take away ${second} leaves ${total}.`
        : `${first} and ${second} together make ${total}.`;
      BabyApps.sfx?.win();
      speakNum(total);
    };
    if (reduce.matches) {
      result();
      return;
    }
    const movement = [];
    if (subtract) {
      fromLeft.slice(total).forEach((tile, index) => {
        fromRight[index].classList.remove("aqua");
        fromRight[index].classList.add("coral", "taken");
        tile.classList.add("ghost");
        movement.push(animateFrom(tile, fromRight[index], index * 35));
      });
    }
    const sources = subtract ? fromLeft : [...fromLeft, ...fromRight];
    [...pieces.children].forEach((tile, index) => {
      sources[index].classList.add("ghost");
      movement.push(
        animateFrom(
          sources[index],
          tile,
          (subtract && second ? 520 : 0) + index * 22,
        ),
      );
    });
    Promise.allSettled(movement.map((animation) => animation.finished)).then(
      () => {
        if (number.isConnected) result();
      },
    );
  }
  row.append(leftWrap, sign, rightWrap, E("b", { text: "=" }), answer);
  main.append(row, hint);
  draw();
})();
