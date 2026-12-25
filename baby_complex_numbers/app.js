(() => {
  const { E, create, svg, shape } = LessonKit;
  const ui = create({
    title: "Turning Numbers",
    icon: "🧭",
    subtitle: "A number that knows how to turn.",
    prompt: "Turn left. Turn again. Where will you land?",
    help: "Start one step to the right. Multiplying by i turns the arrow a quarter-turn counterclockwise. Four turns bring it home. Double stretches the arrow, and Half shrinks it. Flip mirrors it across the horizontal axis.",
    explanation:
      "A complex number a+bi is a point (a,b). Multiplication by i sends (a,b) to (−b,a), a 90° counterclockwise rotation. Thus i²=−1 and i⁴=1. Multiplication by a positive real number scales its magnitude. Complex conjugation sends a+bi to a−bi. These operations also describe rotations and oscillations.",
  });
  let re = 1,
    im = 0,
    turns = 0;
  const graph = svg("Complex number arrow on the real and imaginary axes"),
    equation = E("p", { class: "lesson-equation" });
  ui.stage.append(graph, equation);
  function render() {
    graph.replaceChildren();
    const scale = 30;
    shape(graph, "circle", {
      cx: 300,
      cy: 180,
      r: 30,
      fill: "none",
      stroke: "#91c8af",
      "stroke-width": 2,
    });
    shape(graph, "line", { x1: 120, y1: 180, x2: 480, y2: 180, class: "axis" });
    shape(graph, "line", { x1: 300, y1: 20, x2: 300, y2: 340, class: "axis" });
    [
      ["1", 340, 200],
      ["i", 285, 145],
      ["−1", 255, 200],
      ["−i", 280, 225],
    ].forEach(([label, x, y]) =>
      shape(
        graph,
        "text",
        { x, y, "text-anchor": "middle", "font-size": 24 },
        label,
      ),
    );
    const x = 300 + re * scale,
      y = 180 - im * scale;
    shape(graph, "line", {
      x1: 300,
      y1: 180,
      x2: x,
      y2: y,
      stroke: "#dca638",
      "stroke-width": 7,
    });
    shape(graph, "circle", { cx: x, cy: y, r: 12, fill: "#dca638" });
    equation.textContent =
      re.toFixed(2) + (im < 0 ? " − " : " + ") + Math.abs(im).toFixed(2) + "i";
    ui.say(
      turns && turns % 4 === 0
        ? "Four quarter-turns bring the direction home!"
        : "Drag the gold point. Try a quarter-turn.",
    );
    ui.math.textContent =
      "z = " +
      re +
      " + (" +
      im +
      ")i\nMagnitude |z| = " +
      Math.hypot(re, im).toFixed(3) +
      "\nThe drawing uses fixed unit spacing, so doubling makes the arrow twice as long.";
  }
  LessonKit.drag(graph, (x, y) => {
    const snap = (n) => Math.max(-4, Math.min(4, Math.round(n * 4) / 4));
    re = snap((x - 300) / 30);
    im = snap((180 - y) / 30);
    turns = 0;
    render();
  });
  ui.controls.append(
    E("button", {
      class: "primary",
      text: "↶ Quarter-turn · × i",
      onclick: () => {
        [re, im] = [-im, re];
        turns++;
        render();
      },
    }),
    E("button", {
      text: "↔ Double",
      onclick: () => {
        if (Math.hypot(re, im) < 4) {
          re *= 2;
          im *= 2;
          render();
        }
      },
    }),
    E("button", {
      text: "🤏 Half",
      onclick: () => {
        if (Math.hypot(re, im) > 0.125) {
          re /= 2;
          im /= 2;
          render();
        }
      },
    }),
    E("button", {
      text: "🪞 Flip",
      onclick: () => {
        im = -im;
        render();
      },
    }),
    E("button", {
      text: "↺ Start at 1",
      onclick: () => {
        re = 1;
        im = turns = 0;
        render();
      },
    }),
  );
  render();
})();
