(() => {
  const { E, create, slider } = LessonKit;
  const ui = create({
    title: "Outfit Factory",
    icon: "👕",
    subtitle: "Pick a top. Pick a hat. Make every outfit.",
    prompt: "How many different outfits can we make?",
    help: "Choose how many tops and hats are available. Each square is a different outfit. Tap each one to mark it as found. One top can go with every hat. Change the choices to start a fresh collection.",
    explanation:
      "The product rule counts independent choices: with m tops and n hats there are m×n ordered pairs. The grid is a Cartesian product. This is a foundation for combinatorics and sample spaces. It counts outfits with one top and one hat; it does not model permutations of a single set.",
  });
  let tops = 3,
    hats = 2,
    found = new Set();
  const topColors = ["#8bb8dd", "#e6b65c", "#c6a7dd", "#91c8af"],
    hatIcons = ["🧢", "🎩", "👑", "🎓"];
  const grid = E("div", { class: "outfit-grid" }),
    score = E("p", { class: "lesson-equation" });
  ui.stage.append(grid, score);
  function render() {
    grid.style.gridTemplateColumns = "repeat(" + hats + ",minmax(0,1fr))";
    grid.replaceChildren();
    for (let i = 0; i < tops; i++)
      for (let j = 0; j < hats; j++) {
        const key = i + "," + j;
        grid.append(
          E(
            "button",
            {
              class: "outfit-card" + (found.has(key) ? " found" : ""),
              "aria-label": "Top " + (i + 1) + " with hat " + (j + 1),
              "aria-pressed": found.has(key),
              onclick: () => {
                found.has(key) ? found.delete(key) : found.add(key);
                render();
              },
            },
            [
              E("span", { text: hatIcons[j] }),
              E("span", {
                text: "👕",
                style: "background:" + topColors[i] + ";border-radius:15px",
              }),
              E("small", { text: found.has(key) ? "✓ Found" : "Tap to find" }),
            ],
          ),
        );
      }
    score.textContent = found.size + " / " + tops * hats + " outfits found";
    ui.say(
      found.size === tops * hats
        ? "🌟 You found every outfit!"
        : "Each top can go with each hat. Tap every different pair.",
    );
    ui.math.textContent =
      tops +
      " tops × " +
      hats +
      " hats = " +
      tops * hats +
      " distinct outfits.";
  }
  ui.controls.append(
    slider("Tops", 1, 4, tops, (v) => {
      tops = v;
      found.clear();
      render();
    }),
    slider("Hats", 1, 4, hats, (v) => {
      hats = v;
      found.clear();
      render();
    }),
    E("button", {
      text: "↺ Find them again",
      onclick: () => {
        found.clear();
        render();
      },
    }),
  );
  render();
})();
