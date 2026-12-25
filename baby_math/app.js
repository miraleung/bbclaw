(() => {
  const { el: E, shell } = BabyApps;
  const { main } = shell({
    title: "Number Playground",
    icon: "🔢",
    help: "Tap either stack to change its number. Tap the sign to switch games. Press play in the equation and watch the blocks move to the answer.",
  });
  let first = 3,
    second = 2,
    subtract = false;
  const row = E("div", { class: "tower-equation", dir: "ltr" });
  const left = E("button", {
    class: "number-stack",
    onclick: () => {
      first = (first + 1) % 11;
      if (subtract) second = Math.min(first, second);
      draw();
    },
  });
  const right = E("button", {
    class: "number-stack",
    onclick: () => {
      second = (second + 1) % ((subtract ? first : 10) + 1);
      draw();
    },
  });
  const sign = E("button", {
    class: "operation",
    onclick: () => {
      subtract = !subtract;
      if (subtract) second = Math.min(first, second);
      draw();
    },
  });
  const answer = E("button", {
    class: "number-stack answer-stack",
    onclick: play,
  });
  const hint = E("p", { class: "math-explanation", role: "status" });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  function tower(count, coral, extraClass = "") {
    return E(
      "span",
      { class: "tower " + extraClass, "aria-hidden": "true" },
      Array.from({ length: count }, (_, i) =>
        E("i", {
          class: i < coral ? "coral" : "aqua",
          style:
            "grid-row:" +
            (5 - (i % 5)) +
            ";grid-column:" +
            (1 + Math.floor(i / 5)),
        }),
      ),
    );
  }

  function draw() {
    left.setAttribute("aria-label", "Change first tower, " + first);
    right.setAttribute("aria-label", "Change second tower, " + second);
    left.replaceChildren(tower(first, first), String(first));
    right.replaceChildren(
      tower(second, 0, subtract ? "outlined" : ""),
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
    hint.textContent = "Tap the stacks to change the numbers.";
  }

  function animateFrom(source, destination, delay) {
    const from = source.getBoundingClientRect(),
      to = destination.getBoundingClientRect();
    return destination.animate(
      [
        { transform: `translate(${from.x - to.x}px,${from.y - to.y}px)` },
        { transform: "translate(0,0)" },
      ],
      { duration: 500, delay, fill: "backwards", easing: "ease-in-out" },
    );
  }

  function play() {
    draw();
    const total = subtract ? first - second : first + second;
    const fromLeft = [...left.querySelectorAll("i")],
      fromRight = [...right.querySelectorAll("i")];
    const pieces = tower(total, first);
    const number = E("span", { class: "answer-number", text: "?" });
    answer.replaceChildren(pieces, number);
    const result = () => {
      number.textContent = total;
      answer.setAttribute("aria-label", "Play equation again. Answer " + total);
      hint.textContent = subtract
        ? `${first} take away ${second} leaves ${total}.`
        : `${first} and ${second} together make ${total}.`;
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
          (subtract && second ? 560 : 0) + index * 22,
        ),
      );
    });
    Promise.allSettled(movement.map((animation) => animation.finished)).then(
      () => {
        if (number.isConnected) result();
      },
    );
  }
  row.append(left, sign, right, E("b", { text: "=" }), answer);
  main.append(row, hint);
  draw();
})();
