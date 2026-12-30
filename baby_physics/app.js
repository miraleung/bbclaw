(() => {
  const { E, create, slider, svg, shape } = LessonKit;
  const ui = create({
    title: "Motion Lab",
    icon: "🛝",
    subtitle: "Two sleds. One ramp. A fair little race.",
    prompt: "Tap a sled to race. Drag the end of the ramp to tilt it.",
    help: "Change the ramp angle, gravity, friction, and the blue sled’s mass. Race a blue sled against a one-kilogram orange sled. Both use the same ramp and friction. Reset or change a control to start again.",
    explanation:
      "Ideal sliding sleds on a ramp: a = g max(0, sin θ − μ cos θ). Both sleds have the same friction coefficient. With no air resistance, mass cancels from the acceleration, so the different masses arrive together. Static and kinetic friction are represented by one simplified coefficient. This is a sliding model, not a rolling-ball model.",
  });
  let angle = 25,
    g = 9.8,
    mu = 0,
    mass = 4,
    time = 0,
    frame = null,
    last = 0;
  const drawing = svg("Two sleds on parallel ramps"),
    result = E("p", { class: "challenge-result", role: "status" });
  ui.stage.append(drawing, result);
  function acceleration() {
    return (
      g *
      Math.max(
        0,
        Math.sin((angle * Math.PI) / 180) -
          mu * Math.cos((angle * Math.PI) / 180),
      )
    );
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = null;
    time = 0;
    result.textContent = "";
    render();
  }
  function render() {
    drawing.replaceChildren();
    const a = acceleration(),
      distance = Math.min(5, 0.5 * a * time * time),
      ratio = distance / 5,
      drop = 190 * Math.sin((angle * Math.PI) / 180);
    for (let lane = 0; lane < 2; lane++) {
      const y = 65 + lane * 120;
      shape(drawing, "line", {
        x1: 60,
        y1: y,
        x2: 530,
        y2: y + drop,
        stroke: "#83a794",
        "stroke-width": 8,
      });
      shape(drawing, "circle", {
        cx: 530,
        cy: y + drop,
        r: 15,
        fill: "#f1c568",
        stroke: "#7a8056",
        "stroke-width": 3,
      });
      const x = 60 + 470 * ratio,
        yy = y + drop * ratio,
        deg = (Math.atan2(drop, 470) * 180) / Math.PI;
      shape(drawing, "rect", {
        x: x - 20,
        y: yy - 28,
        width: 40,
        height: 26,
        rx: 7,
        fill: lane ? "#e6b65c" : "#83c4c7",
        transform: `rotate(${deg.toFixed(1)} ${x} ${yy})`,
      });
      shape(
        drawing,
        "text",
        { x, y: yy - 38, "text-anchor": "middle", "font-size": 19 },
        lane ? "1 kg" : mass + " kg",
      );
    }
    ui.math.textContent = `Acceleration = ${a.toFixed(3)} m/s²\nDistance = ½at² = ${distance.toFixed(2)} m at t = ${time.toFixed(2)} s\nBlue net force = ${(mass * a).toFixed(2)} N; orange = ${a.toFixed(2)} N. Both have the same acceleration.`;
    if (distance === 5) {
      result.textContent = "🌟 Together! Different masses, same acceleration.";
      frame = null;
      return true;
    }
    return false;
  }
  function tick(now) {
    if (!last) last = now;
    time += Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!render()) frame = requestAnimationFrame(tick);
  }
  function race() {
    reset();
    if (acceleration() === 0) {
      result.textContent =
        "The sleds stay still. Try a steeper ramp or less friction.";
      return;
    }
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  let ramp = null;
  LessonKit.drag(drawing, (x, y, e) => {
    if (e.type === "pointerdown") {
      ramp =
        x > 455
          ? Number(y > 125 + 190 * Math.sin((angle * Math.PI) / 180))
          : null;
      if (ramp === null) race();
    }
    if (ramp !== null) {
      const sine = Math.max(0, Math.min(1, (y - 65 - 120 * ramp) / 190));
      LessonKit.setRange(
        ui,
        "Ramp angle",
        Math.round((Math.asin(sine) * 180) / Math.PI),
      );
    }
  });
  ui.controls.append(
    slider("Ramp angle", 5, 45, angle, (v) => {
      angle = v;
      reset();
    }),
    slider(
      "Gravity",
      1,
      20,
      g,
      (v) => {
        g = v;
        reset();
      },
      0.1,
    ),
    slider(
      "Friction",
      0,
      0.6,
      mu,
      (v) => {
        mu = v;
        reset();
      },
      0.05,
    ),
    slider("Blue mass", 1, 10, mass, (v) => {
      mass = v;
      reset();
    }),
    E("button", {
      class: "primary",
      text: "▶ Race the sleds",
      onclick: race,
    }),
    E("button", { text: "↺ Reset", onclick: reset }),
  );
  window.addEventListener("pagehide", () => cancelAnimationFrame(frame));
  render();
})();
