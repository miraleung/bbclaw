window.Hands = {};

Hands.drawing = ({ B, E, row, stage, solution, feedback, select, exercises, markSolved }) => {
  const canvas = LessonKit.svg("Drawing paper");
  canvas.setAttribute("viewBox", "0 0 800 450");
  canvas.classList.add("paper");
  stage.append(canvas);

  const papers = [
    ["White", "#ffffff", "📄 White"],
    ["Cream", "#fff8e7", "📜 Cream"],
    ["Sky", "#dff2ff", "☁️ Sky"],
    ["Night", "#17253a", "🌙 Night"],
  ];
  const colorSwatches = [
    ["Cherry", "#e53935"],
    ["Orange", "#fb8c00"],
    ["Sun", "#facc15"],
    ["Leaf", "#22c55e"],
    ["Sky", "#0ea5e9"],
    ["Cobalt", "#2563eb"],
    ["Purple", "#8b5cf6"],
    ["Pink", "#ec4899"],
    ["White", "#ffffff"],
    ["Ink", "#1e293b"],
    ["Rainbow", "rainbow"],
    ["Eraser", "erase"],
  ];
  const stamps = ["⭐", "❤️", "🌸", "🦋", "☀️", "🌈", "🚀", "🐱"];

  let ink = "#2563eb",
    width = 12,
    paperIdx = Math.max(0, Math.min(papers.length - 1, Number(B.load("paintPaper", 0)) || 0)),
    mirrorMode = false,
    stampMode = false,
    stampIdx = 0,
    guideVisible = false,
    activeExIdx = 0,
    strokes = B.load("paintStrokes", []).slice(-180),
    redo = [],
    current = null,
    hue = 0;

  const mirrorPts = (pts) =>
    pts.map((pt) => {
      const [x, y] = pt.split(",").map(Number);
      return Math.round(800 - x) + "," + y;
    });

  const drawStrokeItem = (art, defs, s, idx, maskSeqRef) => {
    if (s.kind === "stamp") {
      maskSeqRef.activeMask = null;
      const sz = s.size || 52;
      LessonKit.shape(
        art,
        "text",
        { x: s.x, y: s.y + sz * 0.35, "text-anchor": "middle", "font-size": sz, "data-stroke": idx },
        s.glyph,
      );
      if (s.mirror) {
        LessonKit.shape(
          art,
          "text",
          { x: 800 - s.x, y: s.y + sz * 0.35, "text-anchor": "middle", "font-size": sz },
          s.glyph,
        );
      }
      return;
    }
    if (s.ink === "erase") {
      let mask = maskSeqRef.activeMask;
      if (!mask) {
        const id = "erase-mask-" + ++maskSeqRef.n;
        mask = LessonKit.shape(defs, "mask", {
          id,
          maskUnits: "userSpaceOnUse",
          x: 0,
          y: 0,
          width: 800,
          height: 450,
        });
        LessonKit.shape(mask, "rect", { x: 0, y: 0, width: 800, height: 450, fill: "#fff" });
        const wrapped = LessonKit.shape(canvas, "g", { mask: `url(#${id})` });
        while (art.firstChild) wrapped.append(art.firstChild);
        art.append(wrapped);
        maskSeqRef.activeMask = mask;
      }
      LessonKit.shape(mask, "polyline", {
        points: s.points.join(" "),
        fill: "none",
        stroke: "#000",
        "stroke-width": s.width * 1.4,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      if (s.mirror) {
        LessonKit.shape(mask, "polyline", {
          points: mirrorPts(s.points).join(" "),
          fill: "none",
          stroke: "#000",
          "stroke-width": s.width * 1.4,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
      }
      return;
    }
    maskSeqRef.activeMask = null;
    if (s.ink === "rainbow") {
      const g = LessonKit.shape(art, "g", { "data-stroke": idx });
      const baseHue = s.hue || 0;
      for (let i = 1; i < s.points.length; i++) {
        const [x1, y1] = s.points[i - 1].split(",").map(Number);
        const [x2, y2] = s.points[i].split(",").map(Number);
        const c = `hsl(${(baseHue + i * 10) % 360}, 92%, 52%)`;
        LessonKit.shape(g, "line", {
          x1, y1, x2, y2, stroke: c, "stroke-width": s.width, "stroke-linecap": "round",
        });
        if (s.mirror) {
          LessonKit.shape(g, "line", {
            x1: 800 - x1, y1, x2: 800 - x2, y2, stroke: c, "stroke-width": s.width, "stroke-linecap": "round",
          });
        }
      }
      if (s.points.length === 1) {
        const [x, y] = s.points[0].split(",").map(Number);
        const c = `hsl(${baseHue % 360}, 92%, 52%)`;
        LessonKit.shape(g, "circle", { cx: x, cy: y, r: s.width / 2, fill: c });
        if (s.mirror) LessonKit.shape(g, "circle", { cx: 800 - x, cy: y, r: s.width / 2, fill: c });
      }
      return;
    }
    LessonKit.shape(art, "polyline", {
      points: s.points.join(" "),
      fill: "none",
      stroke: s.ink,
      "stroke-width": s.width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "data-stroke": idx,
    });
    if (s.mirror) {
      LessonKit.shape(art, "polyline", {
        points: mirrorPts(s.points).join(" "),
        fill: "none",
        stroke: s.ink,
        "stroke-width": s.width,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "data-mirror": idx,
      });
    }
  };

  const drawGuideOverlay = (guideSpec) => {
    if (!guideVisible || !guideSpec) return;
    const g = LessonKit.shape(canvas, "g", {
      class: "draw-guide-layer",
      opacity: "0.42",
      style: "pointer-events:none",
    });
    const strokeCol = paperIdx === 3 ? "#7dd3fc" : "#64748b";
    if (guideSpec.kind === "dots" && Array.isArray(guideSpec.pts)) {
      guideSpec.pts.forEach(([x, y], i) => {
        if (i > 0) {
          const [px, py] = guideSpec.pts[i - 1];
          LessonKit.shape(g, "line", {
            x1: px, y1: py, x2: x, y2: y, stroke: strokeCol, "stroke-width": 3, "stroke-dasharray": "8 8",
          });
        }
        LessonKit.shape(g, "circle", {
          cx: x, cy: y, r: 9, fill: i === 0 ? "#22c55e" : "#f59e0b", stroke: strokeCol, "stroke-width": 2,
        });
      });
      if (guideSpec.closed && guideSpec.pts.length > 2) {
        const [x0, y0] = guideSpec.pts[0];
        const [xl, yl] = guideSpec.pts.at(-1);
        LessonKit.shape(g, "line", {
          x1: xl, y1: yl, x2: x0, y2: y0, stroke: strokeCol, "stroke-width": 3, "stroke-dasharray": "8 8",
        });
      }
    } else if (guideSpec.kind === "circle") {
      LessonKit.shape(g, "circle", {
        cx: guideSpec.cx || 400, cy: guideSpec.cy || 225, r: guideSpec.r || 120,
        fill: "none", stroke: strokeCol, "stroke-width": 4, "stroke-dasharray": "10 8",
      });
    } else if (guideSpec.kind === "pattern") {
      for (let i = 0; i < (guideSpec.count || 5); i++) {
        LessonKit.shape(g, "rect", {
          x: 110 + i * 125, y: 165, width: 80, height: 120, rx: 14,
          fill: "none", stroke: strokeCol, "stroke-width": 3, "stroke-dasharray": "8 8",
        });
      }
    } else if (guideSpec.kind === "path" && guideSpec.d) {
      LessonKit.shape(g, "path", {
        d: guideSpec.d, fill: "none", stroke: strokeCol, "stroke-width": 4, "stroke-dasharray": "10 8", "stroke-linecap": "round",
      });
    }
  };

  const paint = () => {
    canvas.replaceChildren();
    const defs = LessonKit.shape(canvas, "defs", {});
    LessonKit.shape(canvas, "rect", {
      x: 0,
      y: 0,
      width: 800,
      height: 450,
      fill: papers[paperIdx][1],
      class: "paper-bg",
    });
    drawGuideOverlay(activeGuide);
    const art = LessonKit.shape(canvas, "g", {});
    const maskSeqRef = { n: 0, activeMask: null };
    strokes.forEach((s, idx) => drawStrokeItem(art, defs, s, idx, maskSeqRef));
    if (mirrorMode) {
      LessonKit.shape(canvas, "line", {
        x1: 400,
        y1: 0,
        x2: 400,
        y2: 450,
        stroke: paperIdx === 3 ? "#7dd3fc" : "#94a3b8",
        "stroke-width": 2,
        "stroke-dasharray": "8 8",
        class: "mirror-guide",
      });
    }
  };

  const palette = E("div", { class: "swatches draw-swatches", role: "group", "aria-label": "Colors and tools" });
  const stampBar = E("div", { class: "swatches stamp-bar", role: "group", "aria-label": "Stamps", hidden: "" });

  const syncPalette = () => {
    for (const b of palette.children) {
      b.setAttribute("aria-pressed", String(!stampMode && b.dataset.ink === ink));
    }
    stampBar.hidden = !stampMode;
    stampBtn.setAttribute("aria-pressed", String(stampMode));
  };

  colorSwatches.forEach(([name, color]) => {
    const isRainbow = color === "rainbow";
    const isErase = color === "erase";
    const bg = isRainbow
      ? "linear-gradient(135deg,#ef4444,#facc15,#22c55e,#3b82f6,#a855f7)"
      : isErase
        ? "#e2e8f0"
        : color;
    const btn = E("button", {
      type: "button",
      class: "swatch-dot" + (isRainbow ? " rainbow-swatch" : isErase ? " erase-swatch" : ""),
      "data-ink": color,
      "aria-label": name,
      title: name,
      "aria-pressed": String(color === ink),
      style: `--swatch:${bg}`,
      text: isRainbow ? "🌈" : isErase ? "🧽" : "",
      onclick: () => {
        stampMode = false;
        ink = color;
        syncPalette();
      },
    });
    palette.append(btn);
  });

  stamps.forEach((glyph, i) => {
    const btn = E("button", {
      type: "button",
      class: "stamp-pick",
      "aria-label": "Stamp " + glyph,
      "aria-pressed": String(i === stampIdx),
      text: glyph,
      onclick: () => {
        stampIdx = i;
        for (const s of stampBar.children) s.setAttribute("aria-pressed", String(s === btn));
      },
    });
    stampBar.append(btn);
  });

  const point = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(canvas.getScreenCTM().inverse());
    return [Math.round(p.x), Math.round(p.y)];
  };

  const save = () =>
    B.save(
      "paintStrokes",
      strokes.slice(-180).map((s) =>
        s.kind === "stamp"
          ? { kind: "stamp", glyph: s.glyph, x: s.x, y: s.y, size: s.size, mirror: !!s.mirror }
          : { ink: s.ink, width: s.width, points: s.points, mirror: !!s.mirror, ...(s.hue != null ? { hue: s.hue } : {}) },
      ),
    );

  canvas.onpointerdown = (e) => {
    if (current) return;
    const [x, y] = point(e);
    if (stampMode) {
      const size = width <= 6 ? 38 : width >= 20 ? 74 : 54;
      strokes.push({ kind: "stamp", glyph: stamps[stampIdx], x, y, size, mirror: mirrorMode });
      if (strokes.length > 180) strokes.shift();
      redo = [];
      paint();
      save();
      if (activeExIdx > 0) markSolved?.(activeExIdx);
      B.sfx?.pop();
      return;
    }
    const start = x + "," + y;
    canvas.setPointerCapture(e.pointerId);
    hue = (hue + 28) % 360;
    current = {
      id: e.pointerId,
      ink,
      width,
      mirror: mirrorMode,
      hue: ink === "rainbow" ? hue : undefined,
      lastX: x,
      lastY: y,
      points: [start, start],
    };
    strokes.push(current);
    if (strokes.length > 180) strokes.shift();
    redo = [];
    paint();
  };

  canvas.onpointermove = (e) => {
    if (current?.id !== e.pointerId) return;
    const [x, y] = point(e);
    if (Math.hypot(x - current.lastX, y - current.lastY) < 3) return;
    current.lastX = x;
    current.lastY = y;
    current.points.push(x + "," + y);
    if (current.ink === "erase" || current.ink === "rainbow") {
      paint();
    } else {
      const idx = strokes.length - 1;
      const node = canvas.querySelector(`polyline[data-stroke="${idx}"]`);
      if (node) node.setAttribute("points", current.points.join(" "));
      if (current.mirror) {
        const mNode = canvas.querySelector(`polyline[data-mirror="${idx}"]`);
        if (mNode) mNode.setAttribute("points", mirrorPts(current.points).join(" "));
      }
    }
  };
  const finishStroke = (e) => {
    if (!current || (e && e.pointerId != null && current.id !== e.pointerId)) return;
    current = null;
    save();
    if (activeExIdx > 0) markSolved?.(activeExIdx);
  };
  canvas.onpointerup = finishStroke;
  canvas.onpointercancel = finishStroke;
  canvas.onlostpointercapture = () => finishStroke();

  const prompts = [
    ["Draw a snail", "🐌"],
    ["Draw a house", "🏠"],
    ["Draw a tree", "🌳"],
    ["Draw a butterfly", "🦋"],
    ["Draw a sun", "☀️"],
    ["Draw a boat", "⛵"],
    ["Mirror a wing", "🦋 · Turn on Mirror Symmetry and draw one butterfly wing!"],
    ["Draw near and far", "🌳 · Draw two trees. Make the farther tree smaller and higher on the page."],
    ["Show an overlap", "🍊🍐 · Draw one fruit in front. Stop the back fruit’s outline where the front one covers it."],
    ["Build an outline", "🐈 · Start with an oval body and a circle head. Join them into one outline."],
    ["Show light and shadow", "☀️ 📦 · Put a sun on one side of a cube. Shade the face pointing away."],
    ["Draw a repeating pattern", "🍃 · Try the Stamp tool to stamp a repeating pattern across the sky."],
  ];

  const EXTRA_DRAWING = [
    ["Draw a cheerful sun circle", "☀️ · Trace the center circle guide, then add 8 sunny rays!", { kind: "circle", cx: 400, cy: 225, r: 105 }],
    ["Connect 3 dots into a triangle", "🔺 · Start at the green dot and connect all 3 mountain corners.", { kind: "dots", pts: [[400, 90], [240, 350], [560, 350]], closed: true }],
    ["Connect 4 dots into a square", "🟦 · Trace the 4 equal corners of a sturdy house frame.", { kind: "dots", pts: [[260, 100], [540, 100], [540, 350], [260, 350]], closed: true }],
    ["Count & connect 5 star points", "⭐ · Trace from point to point across the 5-pointed star!", { kind: "dots", pts: [[400, 75], [485, 360], [245, 185], [555, 185], [315, 360]], closed: true }],
    ["Connect 6 dots into a honeycomb hexagon", "🐝 · Trace all 6 equal sides around the hive.", { kind: "dots", pts: [[400, 85], [520, 155], [520, 295], [400, 365], [280, 295], [280, 155]], closed: true }],
    ["Trace a spiral snail shell", "🐚 · Start inside and curve smoothly outward.", { kind: "path", d: "M 400 225 C 400 205 430 205 430 225 C 430 265 365 265 365 220 C 365 160 465 160 465 230 C 465 310 315 310 315 220" }],
    ["Build a 3-circle snowman", "⛄ · Stack big, medium, and small circles carefully.", { kind: "path", d: "M 400 300 m -70 0 a 70 70 0 1 0 140 0 a 70 70 0 1 0 -140 0 M 400 185 m -50 0 a 50 50 0 1 0 100 0 a 50 50 0 1 0 -100 0 M 400 105 m -34 0 a 34 34 0 1 0 68 0 a 34 34 0 1 0 -68 0" }],
    ["Trace a diamond kite", "🪁 · Connect top, right, bottom, left, then add a wavy tail!", { kind: "dots", pts: [[400, 75], [530, 195], [400, 365], [270, 195]], closed: true }],
    ["Draw wavy ocean swells", "🌊 · Sweep smooth repeating wave crests left to right.", { kind: "path", d: "M 90 240 Q 170 160 250 240 T 410 240 T 570 240 T 720 240" }],
    ["Draw a sailboat hull & triangle sail", "⛵ · Connect the deck, keel, and tall triangle sail.", { kind: "dots", pts: [[240, 290], [560, 290], [500, 360], [300, 360]], closed: true }],
    ["Draw a crescent moon", "🌙 · Curve two arcs sharing top and bottom tips.", { kind: "path", d: "M 440 95 C 310 120 310 330 440 355 C 375 310 375 140 440 95 Z" }],
    ["Copy an ABAB stamp pattern", "⭐❤️ · Stamp alternating Star and Heart tiles into the 5 slots!", { kind: "pattern", count: 5 }],
    ["Mirror a butterfly wing", "🦋 · Symmetry mode ON: draw the left wing and watch the right wing mirror!", { kind: "path", d: "M 400 175 C 300 75 190 120 230 225 C 185 310 300 365 400 280" }, true],
    ["Mirror a symmetrical castle gate", "🏰 · Symmetry mode ON: draw half an arch and tower on the left!", { kind: "dots", pts: [[220, 365], [220, 145], [310, 145], [310, 225], [400, 225]], closed: false }, true],
    ["Mirror a rocket ship", "🚀 · Symmetry mode ON: sketch the nose cone, fin, and thruster flame!", { kind: "dots", pts: [[400, 75], [340, 180], [340, 320], [280, 370], [360, 340]], closed: false }, true],
    ["Mirror a pine tree", "🌲 · Symmetry mode ON: draw zig-zag evergreen branches down one side!", { kind: "dots", pts: [[400, 70], [330, 165], [365, 165], [290, 260], [345, 260], [250, 355], [400, 355]], closed: false }, true],
    ["Mirror a blooming tulip", "🌷 · Symmetry mode ON: trace one petal and stem leaf!", { kind: "path", d: "M 400 250 C 310 240 295 130 340 100 L 400 155" }, true],
    ["Mirror a smiling cat face", "🐱 · Symmetry mode ON: draw one pointed ear, whisker, and cheek curve!", { kind: "dots", pts: [[400, 130], [310, 80], [275, 175], [305, 295], [400, 330]], closed: false }, true],
    ["Count 8 octagon stop-sign corners", "🛑 · Trace all 8 equal sides around the octagon.", { kind: "dots", pts: [[340, 90], [460, 90], [545, 175], [545, 295], [460, 380], [340, 380], [255, 295], [255, 175]], closed: true }],
    ["Pattern-copy ABC garden row", "🌸🦋☀️ · Stamp a repeating 3-step cycle across the 6 garden frames!", { kind: "pattern", count: 6 }],
    ["Draw nested concentric target rings", "🎯 · Draw a small, medium, and wide circle around the same center.", { kind: "circle", cx: 400, cy: 225, r: 145 }],
    ["Draw near and far mountains", "⛰️ · Big steep peak in front, smaller faded peak behind for depth!", { kind: "dots", pts: [[130, 360], [310, 135], [490, 360]], closed: false }],
    ["Show overlapping fruit", "🍐🍊 · Draw a complete front circle first, then tuck the second fruit behind it.", { kind: "circle", cx: 345, cy: 240, r: 90 }],
    ["Light and shadow on a cube", "☀️📦 · Draw the front square, slant 3 depth edges, and shade the far face!", { kind: "dots", pts: [[260, 175], [440, 175], [440, 355], [260, 355]], closed: true }],
    ["Draw a rainbow arch of 4 bands", "🌈 · Layer Cherry, Orange, Sun, and Sky arcs over the cloud line!", { kind: "path", d: "M 170 330 A 230 210 0 0 1 630 330" }],
  ];

  let activeGuide = null;

  const drawingBank = exercises
    ? exercises({
        seed: "hands-drawing",
        count: 50,
        makeExercise: (i) => {
          if (i === 0) {
            return {
              title: prompts[0][0],
              sol: prompts[0][1],
              guide: null,
              mirror: false,
            };
          }
          if (i < prompts.length) {
            const [t, s] = prompts[i];
            return {
              title: t,
              sol: s,
              guide: EXTRA_DRAWING[(i - 1) % EXTRA_DRAWING.length][2],
              mirror: t.toLowerCase().includes("mirror"),
            };
          }
          const extra = EXTRA_DRAWING[(i - prompts.length) % EXTRA_DRAWING.length];
          const variantNum = Math.floor((i - prompts.length) / EXTRA_DRAWING.length) + 1;
          const prefix = variantNum > 1 ? `Studio #${i + 1}: ` : "";
          return {
            title: prefix + extra[0],
            sol: extra[1] + (variantNum > 1 ? ` (Challenge #${i + 1})` : ""),
            guide: extra[2],
            mirror: Boolean(extra[3]),
          };
        },
        onSelect: (idx) => applyDrawingEx(idx),
      })
    : null;

  const guideBtn = E("button", {
    type: "button",
    text: "👁️ Guide",
    "aria-pressed": "false",
    onclick: () => {
      guideVisible = !guideVisible;
      guideBtn.setAttribute("aria-pressed", String(guideVisible));
      paint();
      B.sfx?.pop();
    },
  });

  const mirrorBtn = E("button", {
    type: "button",
    text: "🦋 Mirror",
    "aria-pressed": "false",
    onclick: () => {
      mirrorMode = !mirrorMode;
      mirrorBtn.setAttribute("aria-pressed", String(mirrorMode));
      paint();
      B.sfx?.pop();
    },
  });

  function applyDrawingEx(idx) {
    activeExIdx = idx;
    const item = Array.isArray(drawingBank) ? drawingBank[idx] : null;
    if (!item || idx === 0) {
      activeGuide = null;
      guideVisible = false;
      guideBtn.setAttribute("aria-pressed", "false");
      solution(prompts[0][1]);
      feedback.textContent = prompts[0][0];
      paint();
      return;
    }
    activeGuide = item.guide || null;
    guideVisible = Boolean(activeGuide);
    guideBtn.setAttribute("aria-pressed", String(guideVisible));
    if (item.mirror && !mirrorMode) {
      mirrorMode = true;
      mirrorBtn.setAttribute("aria-pressed", "true");
    }
    solution(item.sol);
    feedback.textContent = item.title;
    paint();
  }

  const pick = (i) => {
    solution(prompts[i][1]);
    feedback.textContent = prompts[i][0];
  };
  const stampBtn = E("button", {
    type: "button",
    text: "⭐ Stamp",
    "aria-pressed": "false",
    onclick: () => {
      stampMode = !stampMode;
      syncPalette();
      B.sfx?.pop();
    },
  });
  const paperBtn = E("button", {
    type: "button",
    "aria-label": "Paper tint",
    text: papers[paperIdx][2],
    onclick: () => {
      paperIdx = (paperIdx + 1) % papers.length;
      B.save("paintPaper", paperIdx);
      paperBtn.textContent = papers[paperIdx][2];
      paint();
      B.sfx?.pop();
    },
  });

  row.append(
    select("Drawing idea", prompts.map((p) => p[0]), pick),
    select("Brush width", ["Medium", "Thin", "Wide"], (i) => (width = [12, 5, 26][i])),
    mirrorBtn,
    guideBtn,
    stampBtn,
    paperBtn,
    E("button", {
      text: "Undo",
      onclick: () => {
        if (strokes.length) redo.push(strokes.pop());
        paint();
        save();
      },
    }),
    E("button", {
      text: "Redo",
      onclick: () => {
        if (redo.length) strokes.push(redo.pop());
        paint();
        save();
      },
    }),
    E("button", {
      text: "Fresh paper",
      onclick: () => {
        if (strokes.length) {
          redo = strokes.slice().reverse();
          strokes = [];
          paint();
          save();
        }
      },
    }),
    E("button", {
      text: "Save picture",
      onclick: () => {
        const paper = canvas.cloneNode(true);
        paper.querySelector(".mirror-guide")?.remove();
        paper.querySelector(".draw-guide-layer")?.remove();
        paper.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        const url = URL.createObjectURL(
          new Blob([new XMLSerializer().serializeToString(paper)], { type: "image/svg+xml" }),
        );
        E("a", { download: "my-drawing.svg", href: url }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
    }),
  );
  stage.append(palette, stampBar);
  paint();
  syncPalette();
  pick(0);
};

Hands.clock = ({ B, E, row, stage, solution, select, feedback, exercises, markSolved }) => {
  const clock = LessonKit.svg("Clock face. Tap a number to move the selected hand.");
  clock.setAttribute("viewBox", "0 0 320 320");
  const time = E("strong", { class: "clock-time" }),
    goal = E("h2");
  let hours = 3,
    minutes = 0,
    pm = false,
    use24 = false,
    hand = 0,
    level = 0,
    targetH,
    targetM,
    prevDragMin = null,
    matched = false,
    activeExIdx = 0;

  const format = (h, m) => {
    if (use24) {
      const h24 = (h % 12) + (pm ? 12 : 0);
      return String(h24).padStart(2, "0") + ":" + String(m).padStart(2, "0");
    }
    return h + ":" + String(m).padStart(2, "0");
  };
  const spokenTime = (h, m) =>
    m === 0
      ? `${h} o'clock`
      : m === 15
        ? `quarter past ${h}`
        : m === 30
          ? `half past ${h}`
          : m === 45
            ? `quarter to ${(h % 12) + 1}`
            : `${h} ${m < 10 ? "oh " + m : m}`;
  const spokenTimeFr = (h, m) => {
    const hr = h === 1 ? "1 heure" : `${h} heures`;
    const nextH = (h % 12) + 1;
    const nextHr = nextH === 1 ? "1 heure" : `${nextH} heures`;
    if (m === 0) return hr;
    if (m === 15) return `${hr} et quart`;
    if (m === 30) return `${hr} et demie`;
    if (m === 45) return `${nextHr} moins le quart`;
    return `${hr} ${m}`;
  };
  const zhNum = (n) => {
    const d = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
    if (n < 10) return d[n];
    if (n === 10) return "十";
    if (n < 20) return "十" + d[n - 10];
    return d[Math.floor(n / 10)] + "十" + (n % 10 ? d[n % 10] : "");
  };
  const spokenTimeZh = (h, m) => {
    const hr = (h === 2 ? "两" : zhNum(h)) + "点";
    if (m === 0) return hr + "整";
    if (m === 15) return hr + "一刻";
    if (m === 30) return hr + "半";
    return hr + (m < 10 ? "零" + zhNum(m) : zhNum(m)) + "分";
  };
  const spokenTimeYue = (h, m) => {
    const hr = (h === 2 ? "兩" : zhNum(h)) + "點";
    if (m === 0) return hr + "正";
    if (m === 30) return hr + "半";
    return hr + (m < 10 ? "零" + zhNum(m) : zhNum(m)) + "分";
  };
  const sayCurrentTime = () => {
    B.stop();
    B.speakMultilingual(
      {
        en: spokenTime(hours, minutes),
        fr: spokenTimeFr(hours, minutes),
        zh: spokenTimeZh(hours, minutes),
        yue: spokenTimeYue(hours, minutes),
      },
      "en",
    );
  };

  function draw() {
    clock.replaceChildren();
    LessonKit.shape(clock, "circle", {
      cx: 160,
      cy: 160,
      r: 150,
      fill: pm ? "#e4eef8" : "#fff6d8",
      stroke: pm ? "#5c8ab5" : "#dcb55c",
      "stroke-width": 4,
    });
    const end = (num, len) => [
      160 + len * Math.sin((num * Math.PI) / 6),
      160 - len * Math.cos((num * Math.PI) / 6),
    ];
    for (let m = 0; m < 60; m++) {
      const [x1, y1] = end(m / 5, m % 5 === 0 ? 140 : 144),
        [x2, y2] = end(m / 5, 148);
      LessonKit.shape(clock, "line", {
        x1,
        y1,
        x2,
        y2,
        stroke: m % 5 === 0 ? "#6b8288" : "#b8c6c9",
        "stroke-width": m % 5 === 0 ? 2.5 : 1.2,
      });
    }
    for (let i = 1; i <= 12; i++) {
      const [x, y] = end(i, 120);
      LessonKit.shape(
        clock,
        "text",
        { x, y: y + 9, "text-anchor": "middle", "font-size": 26, style: "fill:#294c55" },
        i,
      );
    }
    [
      [hours + minutes / 60, 73, "#407d96", 12],
      [minutes / 5, 107, "#e48363", 7],
    ].forEach(([n, len, color, w], handIdx) => {
      const [x, y] = end(n, len);
      LessonKit.shape(clock, "line", {
        x1: 160,
        y1: 160,
        x2: x,
        y2: y,
        stroke: color,
        "stroke-width": w,
        "stroke-linecap": "round",
        "data-hand": handIdx,
      });
      LessonKit.shape(clock, "circle", {
        cx: x,
        cy: y,
        r: 16,
        fill: color,
        stroke: "#fff",
        "stroke-width": 3,
        "data-hand": handIdx,
        style: "cursor:grab",
      });
      LessonKit.shape(clock, "circle", {
        cx: x,
        cy: y,
        r: 28,
        fill: "transparent",
        "data-hand": handIdx,
        style: "cursor:grab",
      });
    });
    time.textContent = format(hours, minutes) + (use24 ? "" : pm ? " PM 🌙" : " AM ☀️");
    const isMatch = hours === targetH && minutes === targetM;
    if (isMatch && !matched) {
      matched = true;
      B.sfx?.win();
      markSolved?.(activeExIdx);
    } else if (!isMatch) {
      matched = false;
    }
    feedback.textContent = isMatch
      ? "★ The hands match! " + spokenTime(hours, minutes) + "!"
      : "Drag either hand around the clock — minute hand automatically turns the hour hand past 12!";
  }

  const clockBank = exercises
    ? exercises({
        seed: "hands-clock",
        count: 50,
        makeExercise: (i, rng) => {
          if (i === 0) {
            return { level: 0, startH: 3, startM: 0, targetH: 7, targetM: 0, change: 0, label: "o'clock" };
          }
          if (i < 10) {
            const hrs = [1, 4, 9, 11, 2, 6, 8, 10, 12];
            const th = hrs[i - 1];
            return { level: 0, startH: (th % 12) + 1, startM: 0, targetH: th, targetM: 0, change: 0, label: "o'clock" };
          }
          if (i < 20) {
            const mins = [30, 15, 45, 30, 15, 45, 30, 45, 15, 30];
            const th = ((i - 7) % 12) + 1;
            const tm = mins[i - 10];
            return { level: 1, startH: (th % 12) + 1, startM: 0, targetH: th, targetM: tm, change: 0, label: "quarter-half" };
          }
          if (i < 30) {
            const tm = 5 * (1 + ((i * 7) % 11));
            const th = ((i * 5) % 12) + 1;
            return { level: 2, startH: (th % 12) + 1, startM: 0, targetH: th, targetM: tm, change: 0, label: "five-min" };
          }
          if (i < 40) {
            const startH = ((i * 3) % 12) + 1;
            const startM = i < 34 ? 0 : 5 * ((i * 5) % 12);
            const deltas = [60, 60, 25, -35, 95, 45, -20, 75, -50, 120];
            const change = deltas[i - 30];
            const sum = (startH * 60 + startM + change + 720) % 720;
            const th = Math.floor(sum / 60) || 12;
            const tm = sum % 60;
            return {
              level: change === 60 ? 3 : change === -35 ? 5 : change === 95 ? 6 : 4,
              startH,
              startM,
              targetH: th,
              targetM: tm,
              change,
              label: "elapsed",
            };
          }
          const th = ((i * 7) % 12) + 1;
          const tm = (i * 13 + rng.int(1, 4)) % 60;
          return { level: 7, startH: (th % 12) + 1, startM: (tm + 15) % 60, targetH: th, targetM: tm, change: 0, label: "exact" };
        },
        onSelect: (idx) => applyClockEx(idx),
      })
    : null;

  let levelMenu;
  function applyClockEx(idx) {
    activeExIdx = idx;
    const item = Array.isArray(clockBank) ? clockBank[idx] : null;
    if (!item) {
      challenge();
      return;
    }
    matched = false;
    level = item.level;
    if (levelMenu) levelMenu.value = String(level);
    hours = item.startH;
    minutes = item.startM;
    targetH = item.targetH;
    targetM = item.targetM;
    if (item.change === 60) {
      goal.textContent = "One hour after " + format(item.startH, item.startM);
      solution(
        format(targetH, targetM) +
          " (" +
          spokenTime(targetH, targetM) +
          ") · Move short hand 1 hour forward from " +
          format(item.startH, item.startM) +
          ".",
      );
    } else if (item.change !== 0) {
      goal.textContent =
        format(item.startH, item.startM) +
        " · " +
        Math.abs(item.change) +
        " minutes " +
        (item.change < 0 ? "earlier" : "later");
      solution(
        format(targetH, targetM) +
          " · Move " +
          Math.abs(item.change) +
          " minutes " +
          (item.change < 0 ? "back" : "forward") +
          ". Dragging past 12 automatically turns the short hour hand.",
      );
    } else {
      goal.textContent = "Make " + format(targetH, targetM);
      solution(
        format(targetH, targetM) +
          " (" +
          spokenTime(targetH, targetM) +
          ") · Short hand near " +
          targetH +
          ". Long hand at " +
          targetM +
          " min.",
      );
    }
    draw();
  }

  function challenge() {
    matched = false;
    let start = 1 + Math.floor(Math.random() * 12);
    targetM =
      level === 0
        ? 0
        : level === 1
          ? [15, 30, 45][Math.floor(Math.random() * 3)]
          : level === 7
            ? Math.floor(Math.random() * 60)
            : 5 * Math.floor(Math.random() * 12);
    targetH = level === 3 ? (start % 12) + 1 : start;
    if ((level < 4 || level > 6) && targetH === hours && targetM === minutes) {
      start = (start % 12) + 1;
      targetH = level === 3 ? (start % 12) + 1 : start;
    }
    if (level >= 4 && level <= 6) {
      const startM = 5 * Math.floor(Math.random() * 12);
      const change = level === 4 ? 25 : level === 5 ? -35 : 95;
      const sum = (start * 60 + startM + change + 720) % 720;
      targetH = Math.floor(sum / 60) || 12;
      targetM = sum % 60;
      hours = start;
      minutes = startM;
      goal.textContent =
        format(start, startM) + " · " + Math.abs(change) + " minutes " + (change < 0 ? "earlier" : "later");
      solution(
        format(targetH, targetM) +
          " · Count " +
          Math.abs(change) / 5 +
          " five-minute steps " +
          (change < 0 ? "back" : "forward") +
          ". Dragging past 12 automatically turns the short hour hand.",
      );
      draw();
      return;
    }
    goal.textContent = level === 3 ? "One hour after " + format(start, targetM) : "Make " + format(targetH, targetM);
    solution(
      format(targetH, targetM) +
        " (" +
        spokenTime(targetH, targetM) +
        ") · Short hand near " +
        targetH +
        ". Long hand at " +
        targetM +
        " min.",
    );
    draw();
  }

  LessonKit.drag(clock, (x, y, e) => {
    if (e.type === "pointerdown") {
      if (e.target.hasAttribute("data-hand")) {
        hand = Number(e.target.dataset.hand);
        handMenu.value = hand;
      }
      prevDragMin = minutes;
    }
    const angle = (Math.atan2(x - 160, 160 - y) + 2 * Math.PI) % (2 * Math.PI);
    if (hand === 0) {
      hours = Math.round((angle * 6) / Math.PI) % 12 || 12;
    } else {
      const newMin =
        level === 7 ? Math.round((angle * 30) / Math.PI) % 60 : (Math.round((angle * 6) / Math.PI) % 12) * 5;
      if (prevDragMin !== null) {
        if (prevDragMin >= 45 && newMin <= 15) {
          hours = (hours % 12) + 1;
          if (hours === 12) pm = !pm;
        } else if (prevDragMin <= 15 && newMin >= 45) {
          if (hours === 12) pm = !pm;
          hours = ((hours + 10) % 12) + 1;
        }
      }
      minutes = newMin;
      prevDragMin = newMin;
    }
    draw();
  });

  const handMenu = select("Move hand", ["Short hour hand", "Long minute hand"], (n) => (hand = n));
  const ampmBtn = E("button", {
    text: "☀️ AM / PM",
    onclick: () => {
      pm = !pm;
      draw();
    },
  });
  const h24Btn = E("button", {
    text: "24h",
    onclick: () => {
      use24 = !use24;
      h24Btn.setAttribute("aria-pressed", String(use24));
      draw();
    },
  });
  levelMenu = select(
    "Clock chapter",
    ["Hours", "Quarter hours", "Five minutes", "One hour later", "Travel forward", "Count backward", "Cross an hour", "Exact minutes"],
    (n) => {
      level = n;
      challenge();
    },
  );
  row.append(
    levelMenu,
    handMenu,
    ampmBtn,
    h24Btn,
    E("button", { text: "🔊 Say time", onclick: sayCurrentTime }),
    E("button", { text: "New time", onclick: challenge }),
  );
  stage.append(goal, clock, time);
  if (clockBank) applyClockEx(0);
  else challenge();
};

Hands.bricks = ({ B, E, row, stage, solution, feedback, select, exercises, markSolved }) => {
  const COLS = 10,
    ROWS = 8;
  const palette = [
    ["Empty", "#edf1ec", "⬜"],
    ["Red", "#e53935", "🟥"],
    ["Orange", "#fb8c00", "🟧"],
    ["Yellow", "#fdd835", "🟨"],
    ["Green", "#43a047", "🟩"],
    ["Blue", "#1e88e5", "🟦"],
    ["Purple", "#8e24aa", "🟪"],
    ["White", "#f8fafc", "⬜"],
    ["Brown", "#6d4c41", "🟫"],
  ];
  const plans = {
    "🦆 Duck": [
      "..........",
      ".....333..",
      "....338322",
      ".....333..",
      "..33333...",
      ".3333333..",
      "..33333...",
      "....2..2..",
    ],
    "🌈 Rainbow Arch": [
      "..111111..",
      ".12222221.",
      "1233333321",
      "1234444321",
      "1234554321",
      "1234664321",
      "1234..4321",
      "123....321",
    ],
    "🚗 Car": [
      "..........",
      "...5555...",
      "..577775..",
      ".11111111.",
      "3111111112",
      ".11111111.",
      "..88..88..",
      "..88..88..",
    ],
    "🏠 Cozy House": [
      "....11....",
      "...1111...",
      "..111111..",
      ".11111111.",
      "..333333..",
      "..353353..",
      "..338833..",
      "..338833..",
    ],
    "🤖 Robot": [
      "....33....",
      "...5555...",
      "..535535..",
      "...5555...",
      ".15511551.",
      ".1.5555.1.",
      "...5..5...",
      "..88..88..",
    ],
    "⛵ Sailboat": [
      "....7.....",
      "....77....",
      "....777...",
      "...7777...",
      "....8.....",
      ".11111111.",
      "..111111..",
      ".55555555.",
    ],
    "🏰 Castle": [
      ".6.6..6.6.",
      ".777..777.",
      ".77777777.",
      ".75777757.",
      ".77788777.",
      ".77788777.",
      ".77788777.",
      "4444444444",
    ],
    "🚀 Rocket": [
      "....11....",
      "...1111...",
      "...7777...",
      "...7557...",
      "...7777...",
      "..177771..",
      ".11111111.",
      "..23..32..",
    ],
    "🌉 Bridge": [
      "..1....1..",
      "..1....1..",
      ".111..111.",
      "1111111111",
      "..8....8..",
      "..8....8..",
      "5585555855",
      "5555555555",
    ],
    "🦕 Dinosaur": [
      "......444.",
      "......484.",
      "......44..",
      "..44444...",
      ".444444...",
      "4.44444...",
      "..44.44...",
      "..44.44...",
    ],
    "⚙️ Windmill": [
      "..3....3..",
      "...3..3...",
      "....11....",
      "...3113...",
      "..3.77.3..",
      "...7777...",
      "..778877..",
      "..778877..",
    ],
    "✨ Free Build": Array(ROWS).fill(".".repeat(COLS)),
  };
  const names = Object.keys(plans);
  const EXTRA_BRICKS = [
    ["❤️ Heart", ["..........", ".11....11.", "1111..1111", "1111111111", ".11111111.", "..111111..", "...1111...", "....11...."]],
    ["👑 Crown", ["..........", ".3..33..3.", ".3..33..3.", ".33333333.", ".31333313.", ".33355333.", ".33333333.", ".........."]],
    ["🦋 Butterfly", ["22......22", "232.88.232", "2332882332", ".22.88.22.", ".66.88.66.", "656.88.656", "66......66", ".........."]],
    ["🌲 Pine Tree", ["....44....", "...4444...", "..444444..", "...4444...", "..444444..", ".44444444.", "....88....", "....88...."]],
    ["🌷 Tulip", [".1..11..1.", ".11111111.", ".11211211.", "..111111..", "....44....", "..4.44.4..", "...4444...", "....44...."]],
    ["🐋 Whale", ["..........", "...5555...", "..555555..", ".55755555.", "55555555.5", ".777777755", "..777777..", "5555555555"]],
    ["🐙 Octopus", ["...6666...", "..666666..", "..676676..", "..666666..", "...6666...", ".6.6..6.6.", "6..6..6..6", ".........."]],
    ["🗼 Lighthouse", ["....11....", "...3773...", "...1111...", "...7777...", "...1111...", "...7777...", "..111111..", ".55555555."]],
    ["🚂 Train", ["......88..", "......8...", "..11..555.", ".11115575.", "1111155551", "1111111111", ".88..8..8.", ".........."]],
    ["🍄 Mushroom", ["..111111..", ".17111171.", "1111771111", "1171111711", "...7777...", "...7777...", "...7777...", "..444444.."]],
    ["🦉 Owl", [".8......8.", ".83333338.", ".83788738.", "..882288..", "..877778..", "..878878..", "...8888...", "..22..22.."]],
    ["🦊 Fox", [".2......2.", ".22....22.", "2222222222", "2782222872", "2222882222", ".22222222.", "..777777..", ".........."]],
    ["🎸 Guitar", ["......88..", "......8...", ".....88...", "....88....", "..228822..", ".22333322.", ".22333322.", "..222222.."]],
    ["⚓ Anchor", ["....55....", "....55....", "..555555..", "....55....", ".5..55..5.", ".55.55.55.", "..555555..", "...5555..."]],
    ["🏜️ Pyramid", ["....33....", "...3333...", "..332233..", ".33333333.", "3332222333", "2222222222", "..........", ".........."]],
    ["🏯 Pagoda", ["....11....", "..111111..", "...7777...", ".11111111.", "...7777...", "1111111111", "..88..88..", "..88..88.."]],
    ["🚁 Helicopter", [".77777777.", "....88....", "..55555...", ".577755555", ".55555..5.", "...8..8...", "..888888..", ".........."]],
    ["🏆 Trophy", [".33333333.", "3.333333.3", "3.333333.3", ".3.3333.3.", "...3333...", "....33....", "...3333...", "..888888.."]],
    ["❄️ Snowflake", ["7...55...7", ".7..55..7.", "..7.55.7..", "5555775555", "..7.55.7..", ".7..55..7.", "7...55...7", ".........."]],
    ["☀️ Sunburst", ["3...33...3", ".3......3.", "..333333..", "..332233..", "..332233..", "..333333..", ".3......3.", "3...33...3"]],
    ["🍎 Apple", ["....444...", "...4......", "..111111..", ".17111111.", ".11111111.", ".11111111.", "..111111..", "...1111..."]],
    ["💎 Gem", ["..555555..", ".57755775.", "5575555555", "5555555555", ".55555555.", "..555555..", "...5555...", "....55...."]],
    ["🌵 Cactus", ["....44....", ".4..44..4.", ".4..44..4.", ".44444444.", "....44....", "....44....", "....44....", "..222222.."]],
    ["🐢 Turtle", ["..........", "...4444...", "..442244..", "4444444444", "4.444444.4", "..44..44..", "..44..44..", ".........."]],
  ];
  function symGrid(seed) {
    const cols = [1, 2, 3, 4, 5, 6];
    const c1 = cols[seed % cols.length];
    const c2 = cols[(seed + 2) % cols.length];
    const c3 = cols[(seed + 4) % cols.length];
    const rows = [];
    for (let r = 0; r < ROWS; r++) {
      let half = "";
      for (let c = 0; c < 5; c++) {
        const bit = ((seed * 13 + r * 7 + c * 5) % 9) < 4 || (r >= 2 && r <= 5 && c >= 2);
        half += bit ? String((r + c) % 3 === 0 ? c1 : (r % 2 ? c2 : c3)) : ".";
      }
      rows.push(half + [...half].reverse().join(""));
    }
    return rows;
  }

  let planIdx = 0,
    activeExIdx = 0,
    planLabel = names[0],
    plan = plans[names[0]],
    board = Array(ROWS * COLS).fill(0),
    ink = 1,
    free = false,
    celebrated = false;

  const progressText = E("span", { class: "brick-step-label" }),
    progressFill = E("i"),
    progressBar = E("div", { class: "brick-progress", "aria-hidden": "true" }, [progressFill]),
    headerStrip = E("div", { class: "brick-status-bar" }, [progressText, progressBar]),
    grid = E("div", { class: "brick-grid", role: "grid", "aria-label": "10 by 8 Lego baseplate" }),
    swatchBar = E("div", { class: "brick-palette", role: "group", "aria-label": "Lego brick colors" });

  for (let code = 1; code < palette.length; code++) {
    const [name, hex] = palette[code];
    swatchBar.append(
      E("button", {
        type: "button",
        class: "brick-swatch",
        "data-color": String(code),
        "aria-label": name + " brick",
        title: name,
        "aria-pressed": String(code === ink),
        style: `--brick:${hex}`,
        onclick: () => {
          ink = code;
          for (const b of swatchBar.children) b.setAttribute("aria-pressed", String(Number(b.dataset.color) === ink));
          B.sfx?.pop();
        },
      }),
    );
  }

  function paint() {
    grid.replaceChildren();
    let total = 0,
      placed = 0,
      next = -1;
    for (let r = ROWS - 1; r >= 0; r--) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const g = plan[r][c];
        if (g !== ".") {
          total++;
          if (board[i]) placed++;
          else if (next < 0) next = i;
        }
      }
    }
    const done = !free && total > 0 && placed === total;
    grid.classList.toggle("is-complete", done);
    if (!free && next >= 0) {
      const nextCode = Number(plan[Math.floor(next / COLS)][next % COLS]);
      for (const b of swatchBar.children) {
        b.setAttribute("aria-pressed", String(Number(b.dataset.color) === nextCode));
      }
    } else if (free) {
      for (const b of swatchBar.children) {
        b.setAttribute("aria-pressed", String(Number(b.dataset.color) === ink));
      }
    }
    if (done && !celebrated) {
      celebrated = true;
      B.sfx?.win();
      markSolved?.(activeExIdx);
    } else if (!done) {
      celebrated = false;
    }

    if (free) {
      const count = board.filter(Boolean).length;
      progressText.textContent = `✨ Free Build · ${count} bricks`;
      progressBar.hidden = true;
      feedback.textContent = "Pick any Lego color below and tap studs to build!";
    } else {
      progressBar.hidden = false;
      progressText.textContent = done
        ? `★ ${planLabel} Complete! (${total}/${total})`
        : `Step ${placed} / ${total}`;
      progressFill.style.width = total ? `${Math.round((placed / total) * 100)}%` : "0%";
      feedback.textContent = done
        ? `★ Amazing! Your ${planLabel} is complete!`
        : "Tap the glowing stud (or any ghost brick) to snap it in!";
    }

    board.forEach((v, i) => {
      const r = Math.floor(i / COLS),
        c = i % COLS,
        g = plan[r][c],
        isGhost = !free && !v && g !== ".",
        isNext = i === next,
        colorHex = v ? palette[v][1] : palette[0][1],
        ghostHex = isGhost ? palette[Number(g)][1] : "transparent";
      const cls =
        "stud" +
        (v ? " placed" : "") +
        (v === 7 ? " light-brick" : "") +
        (isGhost ? " ghost-stud" : "") +
        (isNext ? " next-stud" : "");
      grid.append(
        E("button", {
          type: "button",
          class: cls,
          style: `--brick:${colorHex};--ghost:${ghostHex}`,
          text: isNext ? "＋" : "",
          "aria-label": `Row ${r + 1}, column ${c + 1}${v ? ", " + palette[v][0] + " brick" : isGhost ? ", place " + palette[Number(g)][0] + " brick" : ""}`,
          onclick: () => {
            if (free) {
              board[i] = v === ink ? 0 : ink;
              B.sfx?.pop();
            } else if (g !== ".") {
              board[i] = v ? 0 : Number(g);
              if (board[i]) B.sfx?.pop();
              else B.sfx?.whoosh();
            } else {
              B.sfx?.boing();
              return;
            }
            paint();
          },
        }),
      );
    });
  }

  function applyBlueprint(label, gridRows, isFree) {
    planLabel = label;
    plan = gridRows;
    free = Boolean(isFree);
    board = Array(ROWS * COLS).fill(0);
    celebrated = false;
    solution(
      free
        ? "Build any Lego creation you imagine on the 10×8 studded baseplate!"
        : label +
            "\n" +
            plan
              .map((r) => [...r].map((x) => (x === "." ? "▫️" : palette[Number(x)][2])).join(""))
              .join("\n"),
    );
    paint();
  }

  function start(i) {
    planIdx = i;
    applyBlueprint(names[i], plans[names[i]], names[i].includes("Free Build"));
  }

  const bricksBank = exercises
    ? exercises({
        seed: "hands-bricks",
        count: 50,
        makeExercise: (i) => {
          if (i < 11) {
            return { label: names[i], grid: plans[names[i]], free: false, menuIdx: i };
          }
          if (i < 11 + EXTRA_BRICKS.length) {
            const [lbl, gr] = EXTRA_BRICKS[i - 11];
            return { label: lbl, grid: gr, free: false, menuIdx: -1 };
          }
          if (i === 49) {
            return { label: "✨ Free Build", grid: plans["✨ Free Build"], free: true, menuIdx: 11 };
          }
          const symIdx = i - (11 + EXTRA_BRICKS.length) + 1;
          return {
            label: `💠 Symmetry Mosaic #${symIdx}`,
            grid: symGrid(symIdx + 3),
            free: false,
            menuIdx: -1,
          };
        },
        onSelect: (idx) => {
          activeExIdx = idx;
          const item = Array.isArray(bricksBank) ? bricksBank[idx] : null;
          if (!item) return;
          if (item.menuIdx >= 0) {
            planIdx = item.menuIdx;
            guideMenu.value = String(item.menuIdx);
          }
          applyBlueprint(item.label, item.grid, item.free);
        },
      })
    : null;

  const guideMenu = select("Building guide", names, start);
  const nextPlanBtn = E("button", {
    type: "button",
    text: "Next guide →",
    onclick: () => {
      const nextIdx = (planIdx + 1) % names.length;
      guideMenu.value = nextIdx;
      start(nextIdx);
    },
  });

  row.append(
    E("a", { class: "button", href: "?app=cad&chapter=Build+from+a+blueprint", text: "Build in 3D" }),
    guideMenu,
    nextPlanBtn,
    E("button", {
      type: "button",
      text: "Take apart",
      onclick: () => {
        board.fill(0);
        celebrated = false;
        B.sfx?.whoosh();
        paint();
      },
    }),
  );
  stage.append(headerStrip, grid, swatchBar);
  start(0);
};

Hands.alphabet = ({ E, B, row, stage, solution, select, feedback, shuffle, exercises, markSolved }) => {
  // Simple forgiving multi-stroke tracing guides in 200x200 space for A-Z and a-z
  const UPPER = {
    A: [[[100,28],[46,172]], [[100,28],[154,172]], [[64,124],[136,124]]],
    B: [[[56,28],[56,172]], [[56,28],[122,28],[144,50],[144,76],[122,98],[56,98]], [[56,98],[128,98],[150,122],[150,148],[128,172],[56,172]]],
    C: [[[150,52],[122,28],[84,28],[54,60],[54,140],[84,172],[122,172],[150,148]]],
    D: [[[56,28],[56,172]], [[56,28],[116,28],[152,64],[152,136],[116,172],[56,172]]],
    E: [[[58,28],[58,172]], [[58,28],[148,28]], [[58,100],[134,100]], [[58,172],[148,172]]],
    F: [[[58,28],[58,172]], [[58,28],[148,28]], [[58,100],[134,100]]],
    G: [[[150,52],[120,28],[82,28],[52,62],[52,138],[82,172],[128,172],[152,146],[152,106],[108,106]]],
    H: [[[54,28],[54,172]], [[146,28],[146,172]], [[54,100],[146,100]]],
    I: [[[100,28],[100,172]], [[64,28],[136,28]], [[64,172],[136,172]]],
    J: [[[130,28],[130,142],[104,172],[74,172],[54,148]]],
    K: [[[56,28],[56,172]], [[148,28],[56,104]], [[84,84],[150,172]]],
    L: [[[58,28],[58,172]], [[58,172],[148,172]]],
    M: [[[44,172],[44,28],[100,116],[156,28],[156,172]]],
    N: [[[52,172],[52,28],[148,172],[148,28]]],
    O: [[[100,28],[54,60],[54,140],[100,172],[146,140],[146,60],[100,28]]],
    P: [[[58,28],[58,172]], [[58,28],[124,28],[150,54],[150,82],[124,106],[58,106]]],
    Q: [[[100,28],[54,60],[54,140],[100,172],[146,140],[146,60],[100,28]], [[116,132],[158,176]]],
    R: [[[56,28],[56,172]], [[56,28],[122,28],[148,54],[148,80],[122,104],[56,104]], [[104,104],[152,172]]],
    S: [[[144,48],[114,28],[76,28],[56,52],[68,84],[134,114],[146,148],[120,172],[78,172],[54,150]]],
    T: [[[44,28],[156,28]], [[100,28],[100,172]]],
    U: [[[54,28],[54,136],[80,172],[120,172],[146,136],[146,28]]],
    V: [[[46,28],[100,172],[154,28]]],
    W: [[[34,28],[66,172],[100,82],[134,172],[166,28]]],
    X: [[[48,28],[152,172]], [[152,28],[48,172]]],
    Y: [[[48,28],[100,98]], [[152,28],[100,98]], [[100,98],[100,172]]],
    Z: [[[48,28],[152,28],[48,172],[152,172]]],
  };
  const LOWER = {
    a: [[[136,88],[104,70],[68,86],[64,134],[94,166],[136,150]], [[136,74],[136,168]]],
    b: [[[62,28],[62,168]], [[62,92],[106,74],[142,104],[142,142],[106,168],[62,150]]],
    c: [[[142,88],[110,72],[72,88],[64,126],[82,160],[118,168],[144,150]]],
    d: [[[138,88],[104,72],[64,96],[64,142],[100,168],[138,150]], [[138,28],[138,168]]],
    e: [[[64,122],[142,122],[136,86],[104,72],[68,90],[64,134],[88,166],[136,160]]],
    f: [[[134,38],[106,28],[88,52],[88,168]], [[60,88],[128,88]]],
    g: [[[138,88],[104,72],[66,94],[66,136],[102,154],[138,136]], [[138,74],[138,168],[114,190],[76,186]]],
    h: [[[64,28],[64,168]], [[64,104],[98,74],[134,88],[138,168]]],
    i: [[[100,76],[100,168]], [[100,44],[100,50]]],
    j: [[[112,76],[112,168],[90,190],[68,180]], [[112,44],[112,50]]],
    k: [[[64,28],[64,168]], [[138,76],[64,126]], [[94,108],[142,168]]],
    l: [[[100,28],[100,168]]],
    m: [[[42,76],[42,168]], [[42,100],[72,74],[98,94],[98,168]], [[98,100],[128,74],[156,94],[156,168]]],
    n: [[[62,76],[62,168]], [[62,102],[98,74],[136,92],[138,168]]],
    o: [[[100,72],[62,98],[62,142],[100,168],[138,142],[138,98],[100,72]]],
    p: [[[64,74],[64,190]], [[64,92],[106,74],[142,102],[142,140],[106,164],[64,148]]],
    q: [[[136,92],[98,74],[62,102],[62,140],[98,164],[136,148]], [[136,74],[136,190]]],
    r: [[[72,76],[72,168]], [[72,104],[104,74],[138,84]]],
    s: [[[136,86],[104,72],[72,82],[76,106],[128,128],[134,154],[102,168],[68,156]]],
    t: [[[96,38],[96,154],[124,168]], [[64,82],[132,82]]],
    u: [[[64,76],[64,144],[94,168],[136,148]], [[136,76],[136,168]]],
    v: [[[58,76],[100,168],[142,76]]],
    w: [[[40,76],[70,168],[100,104],[130,168],[160,76]]],
    x: [[[60,76],[140,168]], [[140,76],[60,168]]],
    y: [[[62,76],[100,146]], [[140,76],[82,190]]],
    z: [[[60,78],[140,78],[60,166],[140,166]]],
  };

  let language = "en",
    letter = "A",
    puzzle = 0,
    hideModel = false,
    traceLower = false,
    activeExIdx = 0;
  const lang = select("Alphabet language", ["English", "Français"], (i) => {
      language = i ? "fr" : "en";
      render();
    }),
    letters = E("div", { class: "letter-rail" });
  const first = (w) => BabyVocabulary.normalize(w[language]).charAt(0).toUpperCase();
  const speak = (s, word) => {
    B.stop();
    if (word) return B.speakMultilingual(word, language);
    B.speak(s, B.voiceLang(language));
  };

  function renderTrace(label, word) {
    const glyph = traceLower ? letter.toLowerCase() : letter;
    const guides = (traceLower ? LOWER[glyph] : UPPER[glyph]) || UPPER.A;
    let step = 0,
      trail = [];
    const svg = LessonKit.svg(`Trace the letter ${glyph}`);
    svg.setAttribute("viewBox", "0 0 200 200");
    svg.classList.add("trace-pad");

    const drawPad = () => {
      svg.replaceChildren();
      // Subtle ruled handwriting guide lines
      LessonKit.shape(svg, "line", { x1: 16, y1: 28, x2: 184, y2: 28, stroke: "#cbd5e1", "stroke-width": 1.5 });
      LessonKit.shape(svg, "line", { x1: 16, y1: 100, x2: 184, y2: 100, stroke: "#cbd5e1", "stroke-width": 1.5, "stroke-dasharray": "5 5" });
      LessonKit.shape(svg, "line", { x1: 16, y1: 172, x2: 184, y2: 172, stroke: "#cbd5e1", "stroke-width": 1.5 });

      guides.forEach((pts, i) => {
        const d = pts.map(([x, y], j) => (j ? "L" : "M") + x + " " + y).join(" ");
        LessonKit.shape(svg, "path", {
          d,
          fill: "none",
          stroke: i < step ? "#22c55e" : i === step ? "#f5b82e" : "#dbe4ea",
          "stroke-width": 20,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          opacity: i === step ? "0.45" : "0.9",
        });
        if (i === step) {
          LessonKit.shape(svg, "path", {
            d,
            fill: "none",
            stroke: "#d97706",
            "stroke-width": 3,
            "stroke-dasharray": "6 6",
            "stroke-linecap": "round",
          });
          const [sx, sy] = pts[0];
          if (pts.length >= 2) {
            const [nx, ny] = pts[1];
            const dx = nx - sx,
              dy = ny - sy,
              len = Math.hypot(dx, dy);
            if (len > 14) {
              const ux = dx / len,
                uy = dy / len,
                ax = sx + ux * Math.min(26, len * 0.65),
                ay = sy + uy * Math.min(26, len * 0.65);
              LessonKit.shape(svg, "polygon", {
                points: `${ax},${ay} ${ax - ux * 10 - uy * 6},${ay - uy * 10 + ux * 6} ${ax - ux * 10 + uy * 6},${ay - uy * 10 - ux * 6}`,
                fill: "#d97706",
              });
            }
          }
          LessonKit.shape(svg, "circle", { cx: sx, cy: sy, r: 10, fill: "#16a34a", stroke: "#fff", "stroke-width": 2.5 });
        }
      });
    };

    const sample = (x, y) => {
      const prev = trail.at(-1);
      if (prev) {
        const steps = Math.max(1, Math.ceil(Math.hypot(x - prev[0], y - prev[1]) / 8));
        for (let k = 1; k < steps; k++) {
          trail.push([prev[0] + ((x - prev[0]) * k) / steps, prev[1] + ((y - prev[1]) * k) / steps]);
        }
        LessonKit.shape(svg, "line", {
          x1: prev[0],
          y1: prev[1],
          x2: x,
          y2: y,
          stroke: "#2563eb",
          "stroke-width": 12,
          "stroke-linecap": "round",
        });
      }
      trail.push([x, y]);
    };

    LessonKit.drag(svg, (x, y, e) => {
      if (e.type === "pointerdown") trail = [];
      if (step < guides.length) sample(x, y);
    });
    svg.onpointercancel = () => {
      trail = [];
      drawPad();
    };
    svg.onpointerup = (e) => {
      if (step >= guides.length || !trail.length) return;
      const ctm = svg.getScreenCTM();
      if (ctm && e && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        const upPt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
        sample(upPt.x, upPt.y);
      }
      const target = guides[step];
      const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      // Densify target points for forgiving stroke coverage check
      const densify = (pts) => {
        const out = [];
        for (let i = 0; i < pts.length; i++) {
          out.push(pts[i]);
          if (i + 1 < pts.length) {
            const [x1, y1] = pts[i],
              [x2, y2] = pts[i + 1];
            const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 24));
            for (let k = 1; k < n; k++) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
          }
        }
        return out;
      };
      const matchesPath = (pts) => {
        const dense = densify(pts);
        let cursor = 0;
        return dense.every((p) => {
          while (cursor < trail.length && dist(trail[cursor], p) > 42) cursor++;
          return cursor < trail.length;
        });
      };
      const isClosedLoop = dist(target[0], target.at(-1)) < 2;
      const follows = matchesPath(target) || (isClosedLoop && matchesPath([...target].reverse()));
      const startOk = dist(trail[0], target[0]) < 46;
      const endOk = dist(trail.at(-1), target.at(-1)) < 46;
      trail = [];
      if (follows && startOk && endOk) {
        step++;
        drawPad();
        if (step === guides.length) {
          feedback.textContent = `★ Great tracing! ${glyph} · ${label}`;
          B.sfx?.win();
          markSolved?.(activeExIdx);
          speak(label, word);
        } else {
          feedback.textContent = `Nice stroke! Now trace stroke ${step + 1} of ${guides.length}.`;
          B.sfx?.pop();
        }
      } else {
        drawPad();
        feedback.textContent = !startOk
          ? "Start on the green dot and follow the gold path!"
          : "Trace all the way along the gold path!";
        B.sfx?.boing();
      }
    };

    const caseBtn = E("button", {
      type: "button",
      text: traceLower ? "Switch to " + letter : "Switch to " + letter.toLowerCase(),
      onclick: () => {
        traceLower = !traceLower;
        render();
      },
    });
    const resetBtn = E("button", {
      type: "button",
      text: "Trace again",
      onclick: () => {
        step = 0;
        trail = [];
        drawPad();
        feedback.textContent = "Start on the green dot!";
      },
    });
    stage.append(svg, E("div", { class: "controls center" }, [caseBtn, resetBtn]));
    drawPad();
    feedback.textContent = `Start on the green dot to trace ${glyph}!`;
  }

  function render() {
    const words = BabyVocabulary.words.filter((w) => first(w) === letter),
      word = shuffle(puzzle === 2 ? words.filter((w) => [...w[language]].length <= 9) : words)[0];
    const fallback = {
      fr: { W: ["🛤️", "wagon"], X: ["🎶", "xylophone"], Y: ["🛥️", "yacht"] },
      en: { X: ["🎶", "xylophone"] },
    };
    const [icon, label] = word ? [word.emoji, word[language]] : fallback[language]?.[letter] || ["🔤", letter];
    const pieces = shuffle([letter, ...shuffle([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter((c) => c !== letter)).slice(0, 2)]);
    const heading = E("h2", {
      text:
        puzzle === 0
          ? letter + " " + letter.toLowerCase() + " · " + label
          : puzzle === 1
            ? "＿" + label.slice(1)
            : puzzle === 3
              ? `✏️ Trace ${traceLower ? letter.toLowerCase() : letter} · ${label}`
              : hideModel
                ? "🔊 Listen & spell"
                : label,
    });
    if (puzzle === 3) {
      stage.replaceChildren(heading);
      renderTrace(label, word);
      solution(`Trace ${letter} / ${letter.toLowerCase()} · ${label}`);
      return;
    }
    stage.replaceChildren(E("button", { class: "alphabet-picture", text: icon, onclick: () => speak(label, word) }), heading);
    if (puzzle === 2) {
      const glyphs = [...label.toLocaleUpperCase(language)].filter((c) => /\p{L}/u.test(c)),
        placed = [];
      const paper = E("output", { class: "word-tiles" });
      const pool = E("div", { class: "spell-tiles" });
      function paintWord() {
        paper.textContent = glyphs.map((ch, i) => placed[i] || "＿").join(" ");
      }
      for (const ch of shuffle(glyphs))
        pool.append(
          E("button", {
            text: ch,
            onclick: (e) => {
              if (ch !== glyphs[placed.length]) {
                feedback.textContent =
                  language === "fr"
                    ? "Écoute le mot, puis regarde la lettre suivante."
                    : "Listen and look for the next letter.";
                B.sfx?.boing();
                return;
              }
              placed.push(ch);
              e.currentTarget.disabled = true;
              paintWord();
              if (placed.length === glyphs.length) {
                heading.textContent = label;
                feedback.textContent = "★ " + label;
                B.sfx?.win();
                markSolved?.(activeExIdx);
                speak(label, word);
              } else {
                B.sfx?.pop();
              }
            },
          }),
        );
      stage.append(paper, pool);
      paintWord();
    }
    if (puzzle === 1)
      stage.append(
        E(
          "div",
          { class: "choices" },
          pieces.map((c) =>
            E("button", {
              text: c,
              onclick: () => {
                if (c === letter) {
                  heading.textContent = letter + " · " + label;
                  feedback.textContent = "★ " + letter + " · " + label;
                  B.sfx?.win();
                  markSolved?.(activeExIdx);
                  speak(label, word);
                } else {
                  feedback.textContent = "Try another letter.";
                  B.sfx?.boing();
                  speak(c);
                }
              },
            }),
          ),
        ),
      );
    solution(letter + " · " + label);
    feedback.textContent = "";
  }
  for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
    letters.append(
      E("button", {
        text: c,
        style: "min-width:44px",
        onclick: () => {
          letter = c;
          render();
          speak(c);
        },
      }),
    );
  const blindBtn = E("button", {
    text: "🙈 Hard mode",
    onclick: () => {
      hideModel = !hideModel;
      blindBtn.setAttribute("aria-pressed", String(hideModel));
      render();
    },
  });
  const PHONICS = {
    A: "/æ/ apple", B: "/b/ ball", C: "/k/ cat", D: "/d/ dog", E: "/ɛ/ egg", F: "/f/ fish",
    G: "/g/ goat", H: "/h/ hat", I: "/ɪ/ igloo", J: "/dʒ/ jam", K: "/k/ kite", L: "/l/ lion",
    M: "/m/ moon", N: "/n/ nest", O: "/ɒ/ owl", P: "/p/ pear", Q: "/kw/ queen", R: "/r/ rain",
    S: "/s/ sun", T: "/t/ tree", U: "/ʌ/ umbrella", V: "/v/ violin", W: "/w/ whale",
    X: "/ks/ fox", Y: "/j/ yarn", Z: "/z/ zebra",
  };
  let gameMenu;
  const alphaBank = exercises
    ? exercises({
        seed: "hands-alphabet",
        count: 50,
        makeExercise: (i) => {
          const lettersAZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
          if (i === 0) {
            return { letter: "A", puzzle: 0, language: "en", traceLower: false, hideModel: false, cue: PHONICS.A };
          }
          if (i < 13) {
            const ch = lettersAZ[i];
            return { letter: ch, puzzle: i % 2 === 0 ? 0 : 1, language: "en", traceLower: false, hideModel: false, cue: PHONICS[ch] };
          }
          if (i < 26) {
            const ch = lettersAZ[i];
            return { letter: ch, puzzle: i % 3 === 0 ? 3 : 1, language: "en", traceLower: i % 2 === 1, hideModel: false, cue: PHONICS[ch] };
          }
          if (i < 38) {
            const ch = lettersAZ[(i * 3) % 26];
            return { letter: ch, puzzle: 2, language: i % 4 === 0 ? "fr" : "en", traceLower: false, hideModel: false, cue: PHONICS[ch] };
          }
          const ch = lettersAZ[(i * 5 + 3) % 26];
          return {
            letter: ch,
            puzzle: i % 2 === 0 ? 2 : 3,
            language: i % 3 === 0 ? "fr" : "en",
            traceLower: true,
            hideModel: i % 2 === 0,
            cue: PHONICS[ch],
          };
        },
        onSelect: (idx) => {
          activeExIdx = idx;
          const item = Array.isArray(alphaBank) ? alphaBank[idx] : null;
          if (!item) return;
          language = item.language;
          letter = item.letter;
          puzzle = item.puzzle;
          traceLower = item.traceLower;
          hideModel = item.hideModel;
          lang.value = language === "fr" ? "1" : "0";
          if (gameMenu) gameMenu.value = String(puzzle);
          blindBtn.setAttribute("aria-pressed", String(hideModel));
          render();
          if (idx > 0 && item.cue && !feedback.textContent) {
            feedback.textContent = `Phonics sound: ${item.cue}`;
          }
        },
      })
    : null;

  gameMenu = select("Letter game", ["Meet letters", "Find the first letter", "Build the word", "✏️ Trace the letter"], (i) => {
    puzzle = i;
    render();
  });
  row.append(
    lang,
    gameMenu,
    blindBtn,
    E("button", { text: "Another word", onclick: render }),
  );
  stage.parentNode.parentNode.append(letters);
  render();
};

Hands.hanzi = async ({ B, E, row, stage, solution, select, feedback, onCleanup, exercises, markSolved }) => {
  const groups = {
    起步汉字: [
      ["山", "⛰️", "高山"],
      ["水", "💧", "水滴"],
      ["木", "🌳", "木材"],
      ["火", "🔥", "火焰"],
      ["日", "☀️", "日光"],
      ["月", "🌙", "月球"],
      ["雨", "🌧️", "雨量"],
      ["田", "🌾", "田野"],
      ["河", "🏞️", "河流"],
      ["林", "🌲", "森林"],
      ["植", "🌱", "植物"],
      ["物", "🌿", "生物"],
      ["光", "🔆", "光线"],
      ["能", "🔋", "能量"],
      ["量", "⚖️", "测量"],
      ["科", "🔬", "科学"],
      ["学", "📚", "学习"],
      ["察", "🔎", "观察"],
      ["环", "🌍", "环境"],
      ["境", "🏞️", "环境"],
      ["温", "🌡️", "温度"],
      ["度", "📏", "角度"],
      ["流", "🌊", "流动"],
      ["想", "💭", "想象"],
    ],
    自然与环境: [
      ["风", "🌬️", "微风", "微风吹动树叶。"],
      ["云", "☁️", "云朵", "云朵遮住了太阳。"],
      ["雪", "❄️", "雪花", "雪花落在手套上。"],
      ["根", "🌱", "树根", "树根从土里吸收水分。"],
      ["芽", "🌿", "发芽", "豆子发芽了。"],
      ["叶", "🍃", "树叶", "秋天的树叶变黄了。"],
      ["种", "🌰", "种子", "把种子埋进湿土里。"],
      ["森", "🌲", "森林", "松鼠住在森林里。"],
      ["蝴", "🦋", "蝴蝶", "这只蝴蝶停在花上。"],
      ["蜂", "🐝", "蜜蜂", "蜜蜂从花上采蜜。"],
      ["鸟", "🦜", "鸟巢", "鸟巢藏在树枝之间。"],
      ["湖", "🌊", "湖泊", "雨水流进湖泊。"],
      ["球", "🌎", "地球", "地球绕着太阳转。"],
      ["岸", "🏞️", "河岸", "芦苇长在河岸旁边。"],
    ],
    科学与发明: [
      ["磁", "🧲", "磁铁", "磁铁能吸住一些金属。"],
      ["电", "💡", "电路", "合上开关，电路接通了。"],
      ["力", "⚖️", "力量", "用更大的力量可以推动箱子。"],
      ["验", "🔬", "实验", "我们用实验来检验猜想。"],
      ["观", "🔎", "观察", "我们观察豆苗长高了多少。"],
      ["测", "📏", "测量", "用尺子测量桌子的长度。"],
      ["角", "📐", "角度", "两条边张开，角度变大。"],
      ["形", "🔺", "图形", "三角形是一种有三条边的图形。"],
      ["数", "🔢", "数字", "用数字记录每天的温度。"],
      ["反", "✨", "反射", "镜子会反射光。"],
      ["热", "🌡️", "热量", "热量从较热的物体传向较冷的物体。"],
      ["蒸", "🌫️", "蒸发", "晒过的湿衣服变干，是因为水蒸发了。"],
      ["凝", "💧", "凝结", "水蒸气遇冷，可以凝结成小水滴。"],
      ["色", "🌈", "颜色", "雨后的彩虹有不同的颜色。"],
      ["轮", "🚲", "车轮", "圆圆的车轮可以滚动。"],
      ["器", "🛠️", "机器", "这台机器把纸裁成小方块。"],
      ["向", "🧭", "方向", "指南针能帮我们辨认方向。"],
      ["声", "🎵", "声音", "风吹过窗边，发出轻轻的声音。"],
    ],
    社区与生活: [
      ["桥", "🌉", "桥梁", "桥梁把河的两岸连起来。"],
      ["站", "🚉", "车站", "爷爷在车站等公共汽车。"],
      ["医", "🏥", "医院", "医院里有许多照顾病人的人。"],
      ["洁", "🧹", "清洁", "我们一起清洁教室。"],
      ["路", "🚌", "路线", "地图上画着公交车的路线。"],
      ["城", "🏙️", "城市", "城市里有许多条街道。"],
      ["管", "🚰", "水管", "水沿着水管流进房子里。"],
      ["校", "🏫", "学校", "学校里有一片小花园。"],
      ["市", "🛒", "市场", "我们在市场买了新鲜蔬菜。"],
      ["护", "🛡️", "保护", "我们可以保护小鸟的家。"],
      ["骑", "🚲", "骑车", "她戴上头盔去骑车。"],
      ["道", "🛣️", "道路", "穿过道路前，要先看两边。"],
    ],
    阅读与表达: [
      ["描", "🎨", "描写", "作者用几句话描写了下雨的样子。"],
      ["议", "💬", "讨论", "我们一起讨论故事的结尾。"],
      ["记", "📝", "记录", "他把观察到的变化记录下来。"],
      ["读", "📖", "阅读", "阅读时，我猜接下来会发生什么。"],
      ["故", "🎭", "故事", "奶奶讲了一个关于小狐狸的故事。"],
      ["象", "✨", "想象", "请想象自己站在月球上。"],
      ["疑", "🤔", "疑问", "我有一个疑问：鱼为什么能在水里呼吸？"],
      ["信", "🤝", "信任", "他们互相帮助，慢慢建立了信任。"],
      ["类", "🗂️", "分类", "我们按形状给积木分类。"],
      ["解", "🧩", "解释", "请解释你为什么选了这一块拼图。"],
      ["表", "🗣️", "表达", "他用自己的话表达想法。"],
      ["结", "🧠", "结论", "根据记录，我们得出了结论。"],
      ["章", "📚", "章节", "每个章节都有不同的内容。"],
      ["词", "📔", "词语", "我从故事里学会了一个新词语。"],
    ],
  };
  const topics = Object.keys(groups);
  let words = groups[topics[0]];
  let activeHanziEx = 0;
  let onSelectHanzi = null;
  const hanziFlat = [];
  topics.forEach((tName, tIdx) => {
    groups[tName].forEach((item, cIdx) => {
      hanziFlat.push({ tIdx, cIdx, ch: item[0], word: item[2] });
    });
  });
  const hanziBank = exercises
    ? exercises({
        seed: "hands-hanzi",
        count: 50,
        makeExercise: (i) => hanziFlat[i % hanziFlat.length],
        onSelect: (exIdx) => {
          activeHanziEx = exIdx;
          onSelectHanzi?.(exIdx);
        },
      })
    : null;
  const svg = LessonKit.svg("Trace the highlighted stroke from the green dot");
  svg.setAttribute("viewBox", "0 0 1024 1024");
  const title = E("h2"),
    example = E("p", { lang: "zh-CN" });
  stage.append(title, svg, example);
  let data;
  try {
    const res = await fetch("strokes.json");
    if (!res.ok) throw Error();
    data = await res.json();
  } catch {
    feedback.textContent = "Character data could not load. Reload to try again.";
    return () => {};
  }
  let idx = 0,
    stroke = 0,
    path = [],
    demoTimer = null;
  const clearDemo = () => {
    if (demoTimer !== null) {
      clearInterval(demoTimer);
      demoTimer = null;
    }
  };
  onCleanup?.(clearDemo);
  function draw() {
    const [ch, icon, w, sentence] = words[idx],
      s = data[ch];
    title.textContent = icon + " " + w;
    example.textContent = sentence || [s.simplified ? "简体：" + s.simplified : "", s.meaning].filter(Boolean).join(" · ");
    example.hidden = !example.textContent;
    example.lang = sentence ? "zh-CN" : "en";
    svg.replaceChildren();
    const g = LessonKit.shape(svg, "g", { transform: "translate(0 900) scale(1 -1)" });
    s.strokes.forEach((d, i) =>
      LessonKit.shape(g, "path", { d, fill: i < stroke ? "#367c69" : i === stroke ? "#ebba62" : "#d8dfdb" }),
    );
    if (stroke < s.medians.length) {
      const [x, y] = s.medians[stroke][0];
      LessonKit.shape(g, "circle", { cx: x, cy: y, r: 25, fill: "#21896d" });
    }
    feedback.textContent = stroke === s.strokes.length ? "★ 写好了！" : "从绿点开始，顺着金色笔画写。";
    solution(ch + " · " + w + " · " + s.strokes.length + " 笔");
  }
  function sample(x, y) {
    const next = [x, 900 - y],
      previous = path.at(-1);
    if (previous) {
      const count = Math.max(1, Math.ceil(Math.hypot(x - previous[0], next[1] - previous[1]) / 28));
      for (let i = 1; i < count; i++) path.push(previous.map((p, k) => p + ((next[k] - p) * i) / count));
      LessonKit.shape(svg, "line", {
        x1: previous[0],
        y1: 900 - previous[1],
        x2: x,
        y2: y,
        stroke: "#4887a3",
        "stroke-width": 23,
        "stroke-linecap": "round",
      });
    }
    path.push(next);
  }
  LessonKit.drag(svg, (x, y, e) => {
    if (e.type === "pointerdown") path = [];
    if (stroke < data[words[idx][0]].strokes.length) sample(x, y);
  });
  svg.onpointercancel = () => {
    path = [];
    draw();
  };
  svg.onpointerup = (e) => {
    const s = data[words[idx][0]],
      median = s.medians[stroke];
    if (!median || !path.length) return;
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    sample(point.x, point.y);
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let cursor = 0;
    const follows = median.every((p) => {
      while (cursor < path.length && dist(path[cursor], p) > 115) cursor++;
      return cursor < path.length;
    });
    const startOk = dist(path[0], median[0]) < 115,
      endOk = dist(path.at(-1), median.at(-1)) < 115;
    const reversed = !startOk && dist(path[0], median.at(-1)) < 115;
    let hint = "";
    if (follows && startOk && endOk) {
      stroke++;
      if (stroke === s.strokes.length) {
        B.sfx?.win();
        markSolved?.(activeHanziEx);
      } else B.sfx?.pop();
    } else if (reversed) hint = "方向反啦！从绿点开始往另一端写。";
    else if (!startOk) hint = "先从绿点下笔哦！Start on the green dot.";
    else if (!endOk) hint = "再顺着金色笔画写到末端！Trace all the way to the end.";
    else hint = "慢慢沿着金色笔画的路线写。Follow the gold stroke.";
    path = [];
    draw();
    if (hint) feedback.textContent = hint;
  };
  const characters = E("select", { "aria-label": "选择汉字", lang: "zh-CN" });
  function reset() {
    clearDemo();
    stroke = 0;
    path = [];
    draw();
  }
  characters.onchange = () => {
    idx = Number(characters.value);
    reset();
  };
  function topic(i) {
    words = groups[topics[i]];
    idx = 0;
    characters.replaceChildren(...words.map(([ch, icon, w], j) => E("option", { value: j, text: icon + " " + ch + " · " + w })));
    reset();
  }
  const topicsMenu = select("选择主题", topics, topic);
  const linkedWord = new URLSearchParams(location.search).get("word");
  const fromPicture = linkedWord && BabyVocabulary.words.find((w) => w.zh === linkedWord);
  const shelf = characterShelf(
    E,
    (ch, model) => {
      data[ch] = model;
      const entry = fromPicture?.zh.includes(ch)
        ? [ch, fromPicture.emoji, fromPicture.zh]
        : Object.values(groups)
            .flat()
            .find((item) => item[0] === ch) || [ch, "", ch];
      words = [entry];
      idx = 0;
      topicsMenu.selectedIndex = -1;
      characters.replaceChildren(E("option", { value: 0, text: ch }));
      reset();
    },
    fromPicture?.zh,
  );
  function demo() {
    clearDemo();
    const [ch] = words[idx],
      s = data[ch];
    if (!s) return;
    let step = 0,
      pt = 0;
    stroke = 0;
    draw();
    demoTimer = setInterval(() => {
      if (step >= s.strokes.length) {
        clearDemo();
        draw();
        return;
      }
      const med = s.medians[step] || [];
      if (pt < med.length) {
        draw();
        const g = svg.querySelector("g");
        const [mx, my] = med[pt++];
        LessonKit.shape(g, "circle", { cx: mx, cy: my, r: 34, fill: "#ef4444", opacity: "0.85", stroke: "#fff", "stroke-width": 6 });
      } else {
        step++;
        stroke = step;
        pt = 0;
        draw();
      }
    }, 140);
  }
  row.append(
    topicsMenu,
    characters,
    shelf,
    E("button", { text: "👁 演示", onclick: demo }),
    E("button", { text: "再写一次", onclick: reset }),
    E("button", {
      text: "🔊 读一读",
      onclick: () => {
        B.stop();
        B.speakChinese(words[idx][3] || words[idx][2]);
      },
    }),
  );
  onSelectHanzi = (exIdx) => {
    const item = Array.isArray(hanziBank) ? hanziBank[exIdx] : null;
    if (!item) return;
    topicsMenu.value = String(item.tIdx);
    topic(item.tIdx);
    idx = item.cIdx;
    characters.value = String(item.cIdx);
    reset();
  };

  topic(0);
  if (fromPicture) shelf.click();
  return clearDemo;
};
