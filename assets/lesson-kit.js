/* Shared presentation helpers; each discovery app owns its mathematical model. */
window.LessonKit = (() => {
  const B = BabyApps,
    E = B.el;
  function create(config) {
    const { main } = B.shell(config);
    const challenge = E("p", {
      class: "discovery-prompt",
      role: "status",
      text: config.prompt,
    });
    const stage = E("section", {
      class: "discovery-stage",
      "aria-label": config.title + " activity",
    });
    const controls = E("div", { class: "lesson-controls" });
    const math = E("div", { class: "math-detail" });
    const explanation = E("details", { class: "panel grownup-math" }, [
      E("summary", { text: "Open the bigger idea · for older learners" }),
      E("p", { text: config.explanation }),
      math,
    ]);
    main.append(
      challenge,
      stage,
      controls,
      E("div", { class: "controls center" }, [
        E("button", {
          text: "🔊 Read the idea",
          onclick: () => B.speak(B.cleanSpeechText(challenge.textContent), "en-CA"),
        }),
      ]),
      explanation,
    );
    return {
      main,
      stage,
      controls,
      math,
      say: (text) => (challenge.textContent = text),
    };
  }
  function slider(label, min, max, value, onchange, step = 1) {
    const id = "slider-" + label.toLowerCase().replace(/[^a-z]+/g, "-"),
      output = E("output", { text: value }),
      input = E("input", {
        id,
        type: "range",
        min,
        max,
        step,
        value,
        "aria-label": label,
      });
    input.oninput = () => {
      output.textContent = input.value;
      onchange(Number(input.value));
    };
    return E("div", { class: "lesson-slider" }, [
      E("label", { for: id }, [document.createTextNode(label + " "), output]),
      input,
    ]);
  }
  function select(label, options, change) {
    const node = E("select", { "aria-label": label });
    Object.entries(options).forEach(([value, text]) =>
      node.append(E("option", { value, text })),
    );
    node.onchange = () => change(node.value);
    return node;
  }
  function svg(label) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    node.setAttribute("viewBox", "0 0 600 360");
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", label);
    node.classList.add("lesson-svg");
    return node;
  }
  function shape(parent, tag, attrs = {}, text) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (text !== undefined) n.textContent = text;
    parent.append(n);
    return n;
  }
  function handle(parent, x, y, opts = {}) {
    const {
      color = "var(--accent)",
      r = 12,
      label = "",
      pulse = false,
      attrs = {},
    } = opts;
    const g = shape(parent, "g", { class: "drag-handle", ...attrs });
    shape(g, "circle", {
      class: "drag-hit",
      cx: x,
      cy: y,
      r: 24,
      fill: "transparent",
    });
    shape(g, "circle", {
      class: "drag-halo" + (pulse ? " intro-pulse" : ""),
      cx: x,
      cy: y,
      r: r + 7,
      fill: color,
    });
    shape(g, "circle", {
      class: "drag-core",
      cx: x,
      cy: y,
      r,
      fill: "var(--surface)",
      stroke: color,
      "stroke-width": 3.5,
    });
    if (label) {
      shape(
        g,
        "text",
        {
          x,
          y: y + 6,
          "text-anchor": "middle",
          "font-size": r >= 16 ? 22 : 14,
          "pointer-events": "none",
        },
        label,
      );
    }
    return g;
  }
  function callout(parent, x, y, text, opts = {}) {
    const { dy = -28, width = Math.max(76, String(text).length * 7.8 + 18) } =
      opts;
    let cx = x;
    if (cx + width / 2 > 590) cx = 590 - width / 2;
    if (cx - width / 2 < 10) cx = 10 + width / 2;
    let cy = y + dy;
    if (cy < 20) cy = y + Math.abs(dy) + 10;
    const g = shape(parent, "g", { class: "svg-callout", "pointer-events": "none" });
    shape(g, "rect", {
      x: cx - width / 2,
      y: cy - 13,
      width,
      height: 24,
      rx: 12,
      fill: "var(--surface)",
      stroke: "var(--line-strong, var(--line))",
      "stroke-width": 1.5,
    });
    shape(
      g,
      "text",
      {
        class: "callout-text",
        x: cx,
        y: cy + 4,
        "text-anchor": "middle",
        "font-size": 12.5,
        "font-weight": 700,
        fill: "var(--ink)",
      },
      text,
    );
    return g;
  }
  function dots(count, icon = "🟡") {
    return E(
      "div",
      { class: "lesson-dots" },
      Array.from({ length: count }, () =>
        E("span", { text: icon, "aria-hidden": "true" }),
      ),
    );
  }
  function drag(graph, update) {
    graph.style.touchAction = "none";
    function move(e) {
      const ctm = graph.getScreenCTM();
      if (!ctm) return;
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
        ctm.inverse(),
      );
      update(point.x, point.y, e);
    }
    graph.onpointerdown = (e) => {
      graph.classList.add("is-dragging");
      graph.setPointerCapture?.(e.pointerId);
      move(e);
    };
    graph.onpointermove = (e) => {
      if (graph.hasPointerCapture?.(e.pointerId)) move(e);
    };
    const endDrag = () => graph.classList.remove("is-dragging");
    graph.addEventListener("pointerup", endDrag);
    graph.addEventListener("pointercancel", endDrag);
    graph.addEventListener("lostpointercapture", endDrag);
  }
  function setRange(ui, label, value) {
    const input = [...ui.controls.querySelectorAll("input")].find(
      (node) => node.getAttribute("aria-label") === label,
    );
    if (!input || !Number.isFinite(value)) return;
    const min = input.min === "" ? -Infinity : Number(input.min);
    const max = input.max === "" ? Infinity : Number(input.max);
    input.value = Math.max(min, Math.min(max, value));
    input.dispatchEvent(new Event("input"));
  }
  return { drag, setRange, handle, callout, B, E, create, slider, select, svg, shape, dots };
})();
