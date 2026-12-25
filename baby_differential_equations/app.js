(() => {
  const { E, create, slider, select, svg, shape } = LessonKit;
  const ui = create({
    title: "Growing Garden",
    icon: "🌿",
    subtitle: "A little rule. A growing story.",
    prompt: "Take a small step. Grow a little more.",
    help: "Growth adds an amount proportional to the current size. Fading removes an amount proportional to the current size. Next step follows that rule. Compare the stepping plant with the smooth model. More, smaller steps make the approximation closer.",
    explanation:
      "A differential equation describes a rate of change. Here dy/dt = ky has exact solution y(t)=y₀eᵏᵗ. Euler’s method uses y_next = y + ky Δt. Positive k gives exponential growth; negative k gives decay. This is a mathematical toy model: real plants do not grow exponentially forever. Step sizes are restricted to keep the decay approximation nonnegative.",
  });
  let mode = "grow",
    rate = 0.5,
    steps = 8,
    tick = 0;
  const initial = 2,
    T = 3;
  const graph = svg("Stepped and exact growth comparison"),
    result = E("p", { class: "lesson-equation" });
  ui.stage.append(graph, result);
  const next = E("button", {
    class: "primary",
    text: "🌱 Next growing step",
    onclick: () => {
      tick = Math.min(steps, tick + 1);
      render();
    },
  });
  graph.onclick = () => next.click();
  function reset() {
    tick = 0;
    render();
  }
  function render() {
    graph.replaceChildren();
    const k = mode === "grow" ? rate : -rate,
      dt = T / steps,
      t = tick * dt,
      exact = initial * Math.exp(k * t),
      approx = initial * (1 + k * dt) ** tick,
      max = initial * Math.exp(rate * T),
      scale = 240 / Math.max(3, max);
    for (const [i, value, label, color] of [
      [0, approx, "Little steps", "#91c8af"],
      [1, exact, "Smooth model", "#e6b65c"],
    ]) {
      const x = 190 + i * 220,
        h = value * scale;
      shape(graph, "rect", {
        x: x - 40,
        y: 290 - h,
        width: 80,
        height: h,
        rx: 12,
        fill: color,
      });
      shape(
        graph,
        "text",
        { x, y: 280 - h, "text-anchor": "middle", "font-size": 30 },
        "🌿",
      );
      shape(
        graph,
        "text",
        { x, y: 325, "text-anchor": "middle", "font-size": 20 },
        label,
      );
    }
    result.textContent =
      "Step " + tick + " / " + steps + " · Size " + approx.toFixed(2);
    next.disabled = tick === steps;
    ui.say(
      mode === "grow"
        ? "Tap a plant to grow it. A bigger plant adds more each time."
        : "Tap a plant to watch it fade. A smaller plant loses less each time.",
    );
    ui.math.textContent = `dy/dt = ${k}y; y(0) = ${initial}\nΔt = ${dt.toFixed(3)}, t = ${t.toFixed(3)}\nEuler approximation = ${approx.toFixed(5)}\nExact value = ${exact.toFixed(5)}\nAbsolute error = ${Math.abs(exact - approx).toFixed(5)}`;
  }
  ui.controls.append(
    select("Growing rule", { grow: "🌱 Grow", decay: "🍂 Fade" }, (v) => {
      mode = v;
      reset();
    }),
    slider(
      "Rate",
      0.1,
      1,
      rate,
      (v) => {
        rate = v;
        reset();
      },
      0.1,
    ),
    slider("Small steps", 4, 40, steps, (v) => {
      steps = v;
      reset();
    }),
    next,
    E("button", { text: "↺ Start again", onclick: reset }),
  );
  render();
})();
