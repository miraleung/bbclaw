(() => {
  const { E, create, svg, shape } = LessonKit;
  const ui = create({
    title: "Data Garden",
    icon: "📊",
    subtitle: "Collect little numbers. Find their story.",
    prompt: "Tap a number to grow a data garden.",
    help: "Tap one through six to add a flower height. The chart counts how many of each height you collected. Mean shares the total height equally; median finds the middle after sorting. Roll 20 adds fair-die samples. At most 100 observations are kept.",
    explanation:
      "A data set has a distribution. The mean is sum/n; the median is the middle value after sorting, or the average of the two middle values. Population variance is the average squared distance from the mean. A fair six-sided die has expected value 3.5, but finite samples vary. More samples do not guarantee that each new mean is closer to 3.5.",
  });
  let data = [1, 2, 2, 4, 6];
  const graph = svg("Histogram of collected values"),
    summary = E("p", { class: "lesson-equation" }),
    list = E("p", { class: "lesson-note" });
  ui.stage.append(graph, summary, list);
  function render() {
    graph.replaceChildren();
    const counts = Array.from(
        { length: 6 },
        (_, i) => data.filter((n) => n === i + 1).length,
      ),
      max = Math.max(1, ...counts);
    counts.forEach((n, i) => {
      const x = 70 + i * 80,
        h = (n / max) * 230;
      shape(graph, "rect", {
        x,
        y: 290 - h,
        width: 50,
        height: h,
        rx: 8,
        fill: [
          "#e9ad86",
          "#e6c563",
          "#b9d688",
          "#89c9ab",
          "#8bb8dd",
          "#c6a7dd",
        ][i],
      });
      shape(
        graph,
        "text",
        { x: x + 25, y: 320, "text-anchor": "middle", "font-size": 22 },
        i + 1,
      );
      shape(
        graph,
        "text",
        { x: x + 25, y: 280 - h, "text-anchor": "middle", "font-size": 20 },
        n,
      );
    });
    if (!data.length) {
      summary.textContent = "Plant your first number!";
      list.textContent = "";
      ui.math.textContent = "An empty data set has no mean or median.";
      return;
    }
    const sorted = [...data].sort((a, b) => a - b),
      n = data.length,
      mean = data.reduce((a, b) => a + b, 0) / n,
      median =
        n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2,
      variance = data.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
    summary.textContent =
      "Fair share " + mean.toFixed(2) + " · Middle " + median;
    list.textContent =
      n +
      " flowers · Sorted heights: " +
      sorted.slice(0, 30).join(", ") +
      (n > 30 ? " …" : "");
    ui.say("Tap a column to plant a flower of that height.");
    ui.math.textContent = `n = ${n}\nMean = ${mean.toFixed(4)}; median = ${median}\nPopulation variance = ${variance.toFixed(4)}\nMinimum = ${sorted[0]}; maximum = ${sorted[n - 1]}`;
  }
  function plant(n) {
    data = [...data, n].slice(-100);
    render();
  }
  graph.onclick = (e) => {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      graph.getScreenCTM().inverse(),
    );
    const n = 1 + Math.floor((point.x - 55) / 80);
    if (n >= 1 && n <= 6) plant(n);
  };
  for (let n = 1; n <= 6; n++)
    ui.controls.append(
      E("button", {
        text: "🌷 " + n,
        "aria-label": "Add height " + n,
        onclick: () => plant(n),
      }),
    );
  ui.controls.append(
    E("button", {
      text: "🎲 Roll 20",
      onclick: () => {
        data = [
          ...data,
          ...Array.from(
            { length: 20 },
            () => 1 + Math.floor(Math.random() * 6),
          ),
        ].slice(-100);
        render();
      },
    }),
    E("button", {
      text: "↶ Undo last",
      onclick: () => {
        data.pop();
        render();
      },
    }),
    E("button", {
      text: "↺ Clear garden",
      onclick: () => {
        data = [];
        render();
      },
    }),
  );
  render();
})();
