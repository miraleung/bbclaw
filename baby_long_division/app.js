(() => {
  const { E, create, slider, dots } = LessonKit;
  const ui = create({
    title: "Sharing Factory",
    icon: "🏭",
    subtitle: "Share the tens. Unpack. Share the ones.",
    prompt: "Let’s share 47 blocks between 3 friends.",
    help: "Choose blocks and friends, then tap Next step. A bundle holds ten blocks. Share whole bundles first, unpack leftover bundles into single blocks, then share the singles. Leftover singles are the remainder. Each friend gets the same amount.",
    explanation:
      "For a two-digit dividend N = 10t + u and divisor d, divide t by d. The remainder tens become ones: 10(t mod d) + u. Divide those ones by d. The quotient is 10 floor(t/d) + floor((10(t mod d)+u)/d), with final remainder N mod d.",
  });
  let n = 47,
    d = 3,
    step = 0;
  const labels = [
    "Pack tens",
    "Share tens",
    "Unpack leftovers",
    "Share ones",
    "See the answer",
  ];
  const progress = E("div", { class: "lesson-progress" }),
    baskets = E("div", { class: "lesson-baskets sharing-baskets" }),
    working = E("p", { class: "lesson-equation" });
  ui.stage.append(progress, working, baskets);
  const next = E("button", {
    class: "primary",
    text: "Next step →",
    onclick: () => {
      step = Math.min(4, step + 1);
      render();
    },
  });
  baskets.onclick = () => next.click();
  function render() {
    const tens = Math.floor(n / 10),
      ones = n % 10,
      tq = Math.floor(tens / d),
      tr = tens % d,
      available = tr * 10 + ones,
      oq = Math.floor(available / d),
      r = available % d;
    progress.replaceChildren(
      ...labels.map((label, i) =>
        E("button", {
          "aria-pressed": i === step,
          class: i === step ? "current" : "",
          text: label,
          onclick: () => {
            step = i;
            render();
          },
        }),
      ),
    );
    baskets.replaceChildren();
    if (step === 0) {
      baskets.append(
        E("div", { class: "lesson-basket" }, [
          E("strong", { text: tens + " bundles of 10" }),
          dots(tens, "📦"),
        ]),
        E("div", { class: "lesson-basket" }, [
          E("strong", { text: ones + " single blocks" }),
          dots(ones),
        ]),
      );
    } else {
      for (let i = 0; i < d; i++)
        baskets.append(
          E("div", { class: "lesson-basket" }, [
            E("strong", { text: "Friend " + (i + 1) }),
            dots(tq, "📦"),
            dots(step >= 3 ? oq : 0),
            E("p", {
              text: step >= 3 ? tq * 10 + oq + " blocks" : tq + " bundles",
            }),
          ]),
        );
      if (step < 3)
        baskets.append(
          E("div", { class: "lesson-basket waiting-blocks" }, [
            E("strong", {
              text: step === 1 ? "Waiting to share" : "Unpacked singles",
            }),
            step === 1 ? dots(tr, "📦") : dots(available),
            step === 1 ? dots(ones) : document.createTextNode(""),
          ]),
        );
      if (step >= 3 && r)
        baskets.append(
          E("div", { class: "lesson-basket" }, [
            E("strong", { text: r + " left over" }),
            dots(r),
          ]),
        );
    }
    const speech = [
      "We have " + tens + " bundles of ten and " + ones + " single blocks.",
      "Each friend gets " + tq + " bundles. " + tr + " bundles remain.",
      "Unpack " +
        tr +
        " bundles. Now there are " +
        available +
        " singles to share.",
      "Each friend gets " + oq + " more blocks. " + r + " remain.",
      "Each friend has " +
        Math.floor(n / d) +
        " blocks" +
        (r ? ", with " + r + " left over." : ". Nothing left over!"),
    ];
    ui.say(speech[step]);
    working.textContent =
      step === 4
        ? n +
          " ÷ " +
          d +
          " = " +
          Math.floor(n / d) +
          (r ? " remainder " + r : "")
        : n + " blocks → " + d + " friends";
    next.disabled = step === 4;
    ui.math.textContent = `Tens: ${tens} ÷ ${d} = ${tq}, remainder ${tr}\nBring down ${ones}: ${tr} × 10 + ${ones} = ${available}\nOnes: ${available} ÷ ${d} = ${oq}, remainder ${r}\nCheck: ${n} = ${d} × ${Math.floor(n / d)} + ${r}`;
  }
  ui.controls.append(
    slider("Blocks", 0, 99, n, (v) => {
      n = v;
      step = 0;
      render();
    }),
    slider("Friends", 1, 9, d, (v) => {
      d = v;
      step = 0;
      render();
    }),
    next,
    E("button", {
      text: "↺ Start again",
      onclick: () => {
        step = 0;
        render();
      },
    }),
  );
  render();
})();
